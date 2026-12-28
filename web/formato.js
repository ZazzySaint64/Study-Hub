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

// Sinais de que um conversor (o ChatGPT costuma usar o Pandoc) reescreveu o arquivo.
const OPCAO_ESCAPADA = /\\\[\s*[xX]?\s*\\\]/;
const MAIOR_ESCAPADO = /\\>/;

const nomeDoCampo = linha => semAcento(linha?.match(CAMPO)?.[1] ?? '');

const separarLinhas = texto => texto.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);

const acharInicio = linhas =>
  linhas.findIndex((l, i) => SEPARADOR.test(l) && CAMPOS.includes(nomeDoCampo(linhas[i + 1])));

const cercaExterna = (linhas, inicio) => abreCerca(linhas[inicio - 1] ?? '');

// Onde o conteúdo acaba, sem contar a cerca que a IA pôs em volta do documento.
function acharFim(linhas, inicio, externa) {
  let cerca = null;
  let fimDentroDeCodigo = false;
  for (let n = inicio; n < linhas.length; n++) {
    if (cerca) {
      if (fechaCerca(linhas[n], cerca)) cerca = null;
      else if (FIM.test(linhas[n])) fimDentroDeCodigo = true;
    } else if (FIM.test(linhas[n])) return { indice: n, cortado: false };
    else cerca = abreCerca(linhas[n]);
  }
  // Há um fim, mas preso em código que nunca fechou: o problema é a cerca, não um corte.
  if (cerca && fimDentroDeCodigo) return { indice: linhas.length, cortado: false };

  let fim = linhas.length;
  while (fim > inicio && !linhas[fim - 1].trim()) fim--;
  if (externa && fim > inicio && fechaCerca(linhas[fim - 1], externa)) fim--;
  return { indice: fim, cortado: true };
}

// Um bloco aberto termina no próximo título ou bloco, para o erro não atingir o resto do curso.
// Um "#" só conta como título se o bloco não tiver fechamento: pode ser comentário de código.
function acharFimDoBloco(linhas, abertura, limite) {
  let cerca = null;
  let linhaCerca = 0;
  let titulo = 0;
  let n = abertura + 1;
  for (; n < limite; n++) {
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
  return { fim: titulo || n, fechado: false, ateOFim: n === limite, cercaAberta: !titulo && cerca ? linhaCerca : 0 };
}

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

  const linhas = separarLinhas(texto);
  if (OPCAO_ESCAPADA.test(texto) && MAIOR_ESCAPADO.test(texto)) {
    // As linhas foram juntadas: apontar cada bloco quebrado só esconderia a causa.
    erro(linhas.findIndex(l => OPCAO_ESCAPADA.test(l) || MAIOR_ESCAPADO.test(l)) + 1,
      'O documento passou por um conversor de texto, como o Pandoc, que juntou linhas e estragou as marcações.',
      'Grave o arquivo de novo como texto puro, sem conversor: uma marcação por linha e sem barra invertida antes de [ ], ] ou >.');
    return resultado(null);
  }

  const inicio = acharInicio(linhas);
  if (inicio < 0) {
    erro(1, 'Não encontrei o cabeçalho do curso.',
      'Comece o documento com --- e os campos formato, titulo, descricao e nivel, fechando com outro ---.');
    return resultado(null);
  }

  const curso = { modulos: [] };
  let i = lerCabecalho();
  const ultima = acharFim(linhas, i, cercaExterna(linhas, inicio));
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

  function erroDeCerca(linha) {
    erro(linha, 'Um trecho de código foi aberto e não foi fechado.', 'Feche o código com ``` em uma linha própria.');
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
          const { fim, fechado, cercaAberta } = acharFimDoBloco(linhas, i, ultima.indice);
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

/** Texto pronto para o usuário colar na IA que escreveu o curso. */
export function pedidoDeCorrecao(erros) {
  const lista = erros.map((e, i) =>
    `${i + 1}. Linha ${e.linha}${e.aula ? `, aula "${e.aula}"` : ''}: ${e.problema}\n   Como corrigir: ${e.correcao}`);
  return `O Hub de Estudos encontrou ${erros.length === 1 ? '1 problema' : `${erros.length} problemas`} no curso que você escreveu:

${lista.join('\n')}

Corrija e me devolva o documento completo, do cabeçalho até a linha "::: fim".
- Mude só o necessário para resolver os problemas acima.
- Mantenha o mesmo formato e o restante do conteúdo.
- Entregue um arquivo .md ou, se não for possível, um único bloco de código cercado por quatro crases.
- Se você não tiver o documento nesta conversa, me peça para enviá-lo.
`;
}

/**
 * Junta um curso cortado com a continuação escrita pela IA.
 * Se a continuação recomeça uma aula que já existe, vale a versão nova.
 */
export function juntarPartes(inicio, continuacao) {
  let b = separarLinhas(continuacao);
  if (acharInicio(b) >= 0) return continuacao; // a IA reescreveu o curso inteiro
  b = tirarCercaExterna(b);

  let a = separarLinhas(inicio);
  const cabecalho = acharInicio(a);
  const comeco = Math.max(cabecalho, 0);
  a = a.slice(comeco, acharFim(a, comeco, cercaExterna(a, cabecalho)).indice);
  if (/^#{1,2}\s*$/.test(a.at(-1) ?? '')) a.pop(); // título cortado antes da primeira letra

  const titulosB = acharTitulos(b);
  if (!titulosB.length) return [...a, ...b].join('\n');

  const titulosA = acharTitulos(a);
  const modulo = titulosA.findLast(t => t.nivel === 1);
  const ultimaComTexto = a.findLastIndex(l => l.trim());
  // Um título na última linha pode ter sido cortado no meio: "## Cont" e "## Containers".
  const mesmo = (antigo, novo) => {
    const [x, y] = [antigo.texto.toLowerCase(), novo.texto.toLowerCase()];
    return antigo.nivel === novo.nivel && (x === y || (antigo.linha === ultimaComTexto && y.startsWith(x)));
  };

  let primeiro = titulosB[0];
  let fimDeA = a.length;
  let repetido = false;
  if (modulo && mesmo(modulo, primeiro)) {
    repetido = true;
    if (modulo.linha === ultimaComTexto) fimDeA = modulo.linha;
    else primeiro = titulosB[1] ?? { linha: primeiro.linha + 1 };
  }
  if (primeiro.nivel === 2) {
    const aula = titulosA.find(t => t.linha > (modulo?.linha ?? -1) && mesmo(t, primeiro));
    if (aula) {
      repetido = true;
      fimDeA = aula.linha;
    }
  }

  // Uma linha só antes do título é conversa ("Continuando:"); mais que isso pode ser conteúdo.
  const antes = b.slice(0, titulosB[0].linha);
  const guardar = !repetido && antes.filter(l => l.trim()).length > 1;
  return [...a.slice(0, fimDeA), ...(guardar ? antes : []), ...b.slice(primeiro.linha)].join('\n');
}

function acharTitulos(linhas) {
  const titulos = [];
  let cerca = null;
  for (let n = 0; n < linhas.length; n++) {
    if (cerca) {
      if (fechaCerca(linhas[n], cerca)) cerca = null;
      continue;
    }
    if (ABRE_BLOCO.test(linhas[n]) && !FIM.test(linhas[n])) {
      const { fim, fechado, ateOFim } = acharFimDoBloco(linhas, n, linhas.length);
      if (ateOFim) break; // o corte caiu dentro deste bloco: um "#" aqui é conteúdo dele
      n = fechado ? fim : fim - 1;
      continue;
    }
    const titulo = linhas[n].match(TITULO);
    if (titulo) titulos.push({ linha: n, nivel: titulo[1].length, texto: titulo[2] });
    cerca = abreCerca(linhas[n]);
  }
  return titulos;
}

// Só é cerca externa se vier logo antes do primeiro título e também fechar no final.
function tirarCercaExterna(linhas) {
  const titulo = linhas.findIndex(l => TITULO.test(l));
  let n = titulo - 1;
  while (n >= 0 && !linhas[n].trim()) n--;
  const cerca = linhas[n]?.match(/^\s*(`{3,}|~{3,})\s*(?:markdown|md|text|txt)?\s*$/i)?.[1];
  if (!cerca) return linhas;
  const { indice, cortado } = acharFim(linhas, n + 1, cerca);
  if (!linhas.slice(indice).some(l => fechaCerca(l, cerca))) return linhas;
  return linhas.slice(n + 1, cortado ? indice : indice + 1);
}
