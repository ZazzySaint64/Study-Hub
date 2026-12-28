// Lê o documento escrito pela IA e o transforma em um curso.
// Não usa arquivos nem a tela: funciona igual no Node e no navegador.

const LIMITE_BYTES = 5 * 1024 * 1024;
const CAMPOS = ['formato', 'titulo', 'descricao', 'nivel'];

const CAMPO = /^\s*([\p{L}]+)\s*:\s*(.*)$/u;
const SEPARADOR = /^\s*-{3,}\s*$/;
const FIM = /^\s*:::\s*fim\s*$/i;
const CERCA = /^\s*(`{3,}|~{3,})(.*)$/;

const semAcento = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const nomeDoCampo = linha => semAcento(linha?.match(CAMPO)?.[1] ?? '');
const fechaCerca = (linha, cerca) => {
  const m = linha.match(CERCA);
  return Boolean(m) && m[1][0] === cerca[0] && m[1].length >= cerca.length && !m[2].trim();
};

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
      else cerca = linhas[n].match(CERCA)?.[1] ?? null;
    }
    // Há um fim, mas preso em código que nunca fechou: o problema é a cerca, não um corte.
    if (cerca && fimDentroDeCodigo) return { indice: linhas.length, cortado: false };

    let fim = linhas.length;
    while (fim > i && !linhas[fim - 1].trim()) fim--;
    const externa = linhas[inicio - 1]?.match(CERCA)?.[1];
    if (externa && fim > i && fechaCerca(linhas[fim - 1], externa)) fim--;
    return { indice: fim, cortado: true };
  }

  function lerCorpo() {
    let modulo = null;
    let linhaModulo = 0;
    let linhaAula = 0;
    let trecho = [];
    let linhaTrecho = 0;
    let cerca = null;
    let linhaCerca = 0;
    let avisouTextoFora = false;

    const fecharEtapa = () => {
      const markdown = trecho.join('\n').trimEnd();
      if (markdown) aula.etapas.push({ blocos: [{ tipo: 'texto', linha: linhaTrecho, markdown }] });
      trecho = [];
    };
    const fecharAula = () => {
      if (!aula) return;
      fecharEtapa();
      if (!aula.etapas.length && !ultima.cortado)
        erro(linhaAula, `A aula "${aula.titulo}" está vazia.`, 'Escreva o conteúdo da aula ou remova o título.');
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
        const titulo = linha.match(/^(#{1,2})\s+(.+?)\s*#*\s*$/);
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
      }

      if (cerca) {
        if (fechaCerca(linha, cerca)) cerca = null;
      } else {
        cerca = linha.match(CERCA)?.[1] ?? null;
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

    if (cerca && !ultima.cortado)
      erro(linhaCerca, 'Um bloco de código foi aberto e não foi fechado.', 'Feche o código com ``` em uma linha própria.');
    fecharModulo();
    if (ultima.cortado)
      erro(ultima.indice, 'O documento terminou sem a linha "::: fim", então pode ter sido cortado.',
        'Peça a continuação à IA ou, se estiver completo, acrescente "::: fim" no final.');
    else if (!curso.modulos.length)
      erro(ultima.indice + 1, 'O curso não tem nenhum módulo.', 'Comece o conteúdo com "# Título do módulo" e "## Título da aula".');
    erros.sort((a, b) => a.linha - b.linha);
  }
}
