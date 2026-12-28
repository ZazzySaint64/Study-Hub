// Lê o documento escrito pela IA e o transforma em um curso.
// Não usa arquivos nem a tela: funciona igual no Node e no navegador.

import { EXERCICIOS, abreCerca, fechaCerca, lerBloco, semAcento } from './blocos.js';

const LIMITE_BYTES = 5 * 1024 * 1024;
const CAMPOS = ['formato', 'titulo', 'descricao', 'nivel'];

const CAMPO = /^\s*([\p{L}]+)\s*:\s*(.*)$/u;
const SEPARADOR = /^\s*-{3,}\s*$/;
const FIM = /^\s*:::\s*fim\s*$/i;
const ABRE_BLOCO = /^\s*:::\s*([\p{L}-]+)\s*(.*?)\s*$/u;
const FECHA_BLOCO = /^\s*:::\s*$/;
const TITULO = /^(#{1,2})\s+(.+?)\s*#*\s*$/;

const nomeDoCampo = linha => semAcento(linha?.match(CAMPO)?.[1] ?? '');

/** @returns {{ curso: object|null, erros: object[], cortado: boolean }} */
export function importarCurso(texto) {
  const erros = [];
  let aula = null;
  const erro = (linha, problema, correcao) =>
    erros.push({ linha, aula: aula?.titulo ?? null, problema, correcao });
  const resultado = (curso, cortado = false) => ({ curso: erros.length ? null : curso, erros, cortado });

  if (new TextEncoder().encode(texto).length > LIMITE_BYTES) {
    erro(1, 'O documento passa de 5 MB.', 'Divida o conteúdo em dois ou mais cursos.');
    return resultado(null);
  }

  const linhas = texto.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  const inicio = linhas.findIndex((l, i) => SEPARADOR.test(l) && CAMPOS.includes(nomeDoCampo(linhas[i + 1])));
  if (inicio < 0) {
    erro(1, 'Não encontrei o cabeçalho do curso.',
      'Comece o documento com --- e os campos formato, titulo, descricao e nivel, fechando com outro ---.');
    return resultado(null);
  }

  const curso = { modulos: [] };
  let i = lerCabecalho();
  const ultima = ultimaLinha();
  lerCorpo();
  return resultado(curso, ultima.cortado);

  function lerCabecalho() {
    const dados = {};
    let n = inicio + 1;
    for (; n < linhas.length && !SEPARADOR.test(linhas[n]); n++) {
      if (!linhas[n].trim()) continue;
      const campo = linhas[n].match(CAMPO);
      if (!campo) break;
      dados[semAcento(campo[1])] = campo[2].trim().replace(/^(["'])(.*)\1$/, '$2');
    }
    if (SEPARADOR.test(linhas[n] ?? '')) n++;
    else erro(n + 1, 'O cabeçalho não foi fechado.', 'Coloque uma linha com --- logo depois do último campo.');

    for (const campo of CAMPOS)
      if (!dados[campo]) erro(inicio + 1, `Falta o campo "${campo}" no cabeçalho.`, `Acrescente a linha "${campo}: ..." ao cabeçalho.`);
    if (dados.formato && dados.formato !== '1')
      erro(inicio + 1, `O formato "${dados.formato}" não é conhecido por este hub.`, 'Use "formato: 1".');

    Object.assign(curso, { formato: 1, titulo: dados.titulo, descricao: dados.descricao, nivel: dados.nivel });
    return n;
  }

  // Onde o conteúdo acaba, sem contar a cerca que a IA pôs em volta do documento.
  function ultimaLinha() {
    let cerca = null;
    let fimDentroDeCodigo = false;
    for (let n = i; n < linhas.length; n++) {
      if (cerca) {
        if (fechaCerca(linhas[n], cerca)) cerca = null;
        else if (FIM.test(linhas[n])) fimDentroDeCodigo = true;
      } else if (FIM.test(linhas[n])) return { indice: n, cortado: false };
      else cerca = abreCerca(linhas[n]);
    }
    // Há um fim, mas preso em código que nunca fechou: o problema é a cerca, não um corte.
    if (cerca && fimDentroDeCodigo) return { indice: linhas.length, cortado: false };

    let fim = linhas.length;
    while (fim > i && !linhas[fim - 1].trim()) fim--;
    const externa = abreCerca(linhas[inicio - 1] ?? '');
    if (externa && fim > i && fechaCerca(linhas[fim - 1], externa)) fim--;
    return { indice: fim, cortado: true };
  }

  function erroDeCerca(linha) {
    erro(linha, 'Um trecho de código foi aberto e não foi fechado.', 'Feche o código com ``` em uma linha própria.');
  }

  // Um bloco aberto termina no próximo título ou bloco, para o erro não atingir o resto do curso.
  // Um "#" só conta como título se o bloco não tiver fechamento: pode ser comentário de código.
  function acharFimDoBloco(abertura) {
    let cerca = null;
    let linhaCerca = 0;
    let titulo = 0;
    let n = abertura + 1;
    for (; n < ultima.indice; n++) {
      if (cerca) {
        if (fechaCerca(linhas[n], cerca)) cerca = null;
        continue;
      }
      if (FECHA_BLOCO.test(linhas[n])) return { fim: n, fechado: true };
      if (ABRE_BLOCO.test(linhas[n])) break;
      if (!titulo && TITULO.test(linhas[n])) titulo = n;
      cerca = abreCerca(linhas[n]);
      linhaCerca = n + 1;
    }
    return { fim: titulo || n, fechado: false, cercaAberta: !titulo && cerca ? linhaCerca : 0 };
  }

  function lerCorpo() {
    let modulo = null;
    let linhaModulo = 0;
    let linhaAula = 0;
    let blocos = []; // da etapa atual
    let trecho = []; // linhas de texto ainda não guardadas
    let linhaTrecho = 0;
    let cerca = null;
    let linhaCerca = 0;
    let avisouTextoFora = false;

    const guardarTexto = () => {
      const markdown = trecho.join('\n').trimEnd();
      if (markdown) blocos.push({ tipo: 'texto', linha: linhaTrecho, markdown });
      trecho = [];
    };
    const fecharEtapa = () => {
      guardarTexto();
      if (blocos.length) aula.etapas.push({ blocos });
      blocos = [];
    };
    const guardarBloco = bloco => {
      guardarTexto();
      if (bloco.tipo === 'flashcard') aula.flashcards.push(bloco);
      else if (EXERCICIOS.includes(bloco.tipo)) {
        fecharEtapa();
        aula.etapas.push({ blocos: [bloco] });
      } else blocos.push(bloco);
    };
    const fecharAula = () => {
      if (!aula) return;
      fecharEtapa();
      if (!aula.etapas.length && !ultima.cortado)
        erro(linhaAula, `A aula "${aula.titulo}" está vazia.`, 'Escreva um texto ou exercício na aula, ou remova o título. Só flashcards não bastam.');
      aula = null;
    };
    const fecharModulo = () => {
      fecharAula();
      if (modulo && !modulo.aulas.length && !ultima.cortado)
        erro(linhaModulo, `O módulo "${modulo.titulo}" não tem aulas.`, 'Acrescente pelo menos uma aula com "## Título da aula".');
    };

    for (; i < ultima.indice; i++) {
      const linha = linhas[i];
      const numero = i + 1;

      if (!cerca) {
        const titulo = linha.match(TITULO);
        if (titulo?.[1] === '#') {
          fecharModulo();
          modulo = { titulo: titulo[2], aulas: [] };
          linhaModulo = numero;
          curso.modulos.push(modulo);
          continue;
        }
        if (titulo) {
          fecharAula();
          if (!modulo) {
            erro(numero, `A aula "${titulo[2]}" aparece antes de um módulo.`, 'Coloque uma linha "# Título do módulo" antes da primeira aula.');
            modulo = { titulo: '', aulas: [] };
            curso.modulos.push(modulo);
          }
          if (modulo.aulas.some(a => a.titulo.toLowerCase() === titulo[2].toLowerCase()))
            erro(numero, `Há duas aulas com o mesmo título no módulo: "${titulo[2]}".`, 'Dê um título diferente para cada aula do módulo.');
          aula = { titulo: titulo[2], etapas: [], flashcards: [] };
          linhaAula = numero;
          modulo.aulas.push(aula);
          continue;
        }
        if (SEPARADOR.test(linha)) {
          if (aula) fecharEtapa();
          continue;
        }
        const abertura = aula && linha.match(ABRE_BLOCO);
        if (abertura) {
          const { fim, fechado, cercaAberta } = acharFimDoBloco(i);
          const tipo = semAcento(abertura[1]);
          if (fechado) {
            const { bloco, erros: doBloco } = lerBloco(tipo, abertura[2], linhas.slice(i + 1, fim), numero);
            for (const e of doBloco) erro(e.linha, e.problema, e.correcao);
            guardarBloco(bloco);
          } else {
            // Se foi o corte que deixou o bloco aberto, basta o aviso de corte.
            if (cercaAberta && !ultima.cortado) erroDeCerca(cercaAberta);
            else if (!cercaAberta && !(ultima.cortado && fim === ultima.indice))
              erro(numero, `O bloco "${tipo}" não foi fechado.`, 'Coloque uma linha com ::: depois do conteúdo do bloco.');
            guardarBloco({ tipo, linha: numero });
          }
          i = fechado ? fim : fim - 1;
          continue;
        }
        if (aula && FECHA_BLOCO.test(linha)) {
          erro(numero, 'Há um ::: solto, sem bloco aberto.', 'Remova a linha ou confira se a abertura do bloco está como "::: tipo".');
          continue;
        }
      }

      if (cerca) {
        if (fechaCerca(linha, cerca)) cerca = null;
      } else {
        cerca = abreCerca(linha);
        linhaCerca = numero;
      }

      if (aula) {
        if (!trecho.length) {
          if (!linha.trim()) continue;
          linhaTrecho = numero;
        }
        trecho.push(linha);
      } else if (modulo && linha.trim() && !avisouTextoFora) {
        avisouTextoFora = true;
        erro(numero, 'Há texto fora de uma aula.', 'Coloque o texto dentro de uma aula, depois de uma linha "## Título da aula".');
      }
    }

    if (cerca && !ultima.cortado) erroDeCerca(linhaCerca);
    fecharModulo();
    if (ultima.cortado)
      erro(ultima.indice, 'O documento terminou sem a linha "::: fim", então pode ter sido cortado.',
        'Peça a continuação à IA ou, se estiver completo, acrescente "::: fim" no final.');
    else if (!curso.modulos.length)
      erro(ultima.indice + 1, 'O curso não tem nenhum módulo.', 'Comece o conteúdo com "# Título do módulo" e "## Título da aula".');
    erros.sort((a, b) => a.linha - b.linha);
  }
}
