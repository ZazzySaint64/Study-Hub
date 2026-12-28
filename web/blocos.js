// Lê e confere cada tipo de bloco "::: tipo ... :::".

export const semAcento = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const CERCA = /^\s*(`{3,}|~{3,})(.*)$/;
export const abreCerca = linha => linha.match(CERCA)?.[1] ?? null;
export const fechaCerca = (linha, cerca) => {
  const m = linha.match(CERCA);
  return Boolean(m) && m[1][0] === cerca[0] && m[1].length >= cerca.length && !m[2].trim();
};

const ESTILOS = ['dica', 'atencao', 'analogia'];
const OPCAO = /^\s*(?:[-*]\s+)?\[\s*([xX]?)\s*\]\s*(.+)$/;
const EXPLICACAO = /^\s*>\s?(.*)$/;
const PASSO = /^\s*\d+[.)]\s+(.+)$/;
const PONTO = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/;

const juntar = linhas => linhas.join('\n').trim();

// Cada leitor recebe os itens { texto, numero, codigo } e devolve os dados do bloco.
// "codigo" marca linhas dentro de ```, que nunca são interpretadas.
const LEITORES = {
  destaque({ itens, argumento, erro }) {
    const estilo = semAcento(argumento);
    if (!ESTILOS.includes(estilo))
      erro(`O destaque "${argumento}" não existe.`, 'Use "::: destaque dica", "::: destaque atencao" ou "::: destaque analogia".');
    const markdown = juntar(itens.map(l => l.texto));
    if (!markdown) erro('O destaque está vazio.', 'Escreva o texto do destaque dentro do bloco.');
    return { estilo, markdown };
  },

  termo({ itens, argumento, erro }) {
    const definicao = juntar(itens.map(l => l.texto));
    if (!argumento) erro('O termo está sem nome.', 'Escreva o nome na abertura, como em "::: termo Imagem".');
    if (!definicao) erro('O termo está sem definição.', 'Escreva a definição dentro do bloco.');
    return { nome: argumento, definicao };
  },

  quiz: contexto => lerOpcoes(contexto, 2, 6),
  vf: contexto => lerOpcoes(contexto, 2, 2),

  lacuna({ itens, erro }) {
    const { corpo, explicacao } = separarExplicacao(itens);
    const respostas = [...corpo.matchAll(/\{\{(.*?)\}\}/g)]
      .map(m => m[1].split('|').map(r => r.trim()).filter(Boolean));
    if (!respostas.length)
      erro('A lacuna não tem nenhum espaço marcado com {{ }}.', 'Marque a resposta no texto, como em "docker {{run}} nginx".');
    if (respostas.some(r => !r.length))
      erro('Há uma lacuna vazia.', 'Escreva a resposta entre as chaves, como em "{{run}}".');
    return { texto: corpo, respostas, explicacao };
  },

  ordenar({ itens, erro }) {
    const pergunta = [];
    const passos = [];
    const explicacao = [];
    for (const { texto, codigo } of itens) {
      const passo = !codigo && texto.match(PASSO);
      const porque = !codigo && texto.match(EXPLICACAO);
      if (passo) passos.push([passo[1]]);
      else if (porque) explicacao.push(porque[1]);
      else (passos.at(-1) ?? pergunta).push(texto);
    }
    exigirPergunta(pergunta, erro);
    if (passos.length < 3 || passos.length > 8)
      erro(`O exercício de ordenar tem ${passos.length} passos.`, 'Use de 3 a 8 passos numerados, já na ordem certa.');
    return { pergunta: juntar(pergunta), passos: passos.map(juntar), explicacao: juntar(explicacao) };
  },

  aberta({ itens, erro }) {
    const partes = separarPartes(itens, ['resposta modelo', 'pontos essenciais']);
    const modelo = juntar(partes['resposta modelo']);
    const pontos = [];
    for (const linha of partes['pontos essenciais']) {
      if (!linha.trim()) continue;
      const ponto = linha.match(PONTO);
      if (ponto || !pontos.length) pontos.push(ponto ? ponto[1] : linha.trim());
      else pontos[pontos.length - 1] += '\n' + linha.trim();
    }
    exigirPergunta(partes.inicio, erro);
    if (!modelo) erro('A pergunta aberta está sem resposta modelo.', 'Acrescente "Resposta modelo:" e a resposta na linha seguinte.');
    if (!pontos.length) erro('A pergunta aberta está sem pontos essenciais.', 'Acrescente "Pontos essenciais:" e uma lista com pelo menos um item.');
    return { pergunta: juntar(partes.inicio), modelo, pontos };
  },

  flashcard({ itens, erro }) {
    const partes = separarPartes(itens, ['frente', 'verso']);
    const frente = juntar(partes.frente);
    const verso = juntar(partes.verso);
    if (!frente) erro('O flashcard está sem frente.', 'Acrescente uma linha "Frente: ...".');
    if (!verso) erro('O flashcard está sem verso.', 'Acrescente uma linha "Verso: ...".');
    return { frente, verso };
  },
};

export const EXERCICIOS = ['quiz', 'vf', 'lacuna', 'ordenar', 'aberta'];

/** linhaInicial é a linha do "::: tipo"; linhas é o que vem entre ela e o ":::" final. */
export function lerBloco(tipo, argumento, linhas, linhaInicial) {
  const erros = [];
  const erro = (problema, correcao, linha = linhaInicial) => erros.push({ linha, problema, correcao });
  if (!Object.hasOwn(LEITORES, tipo)) {
    erro(`O bloco "${tipo}" não existe.`, `Use um destes tipos: ${Object.keys(LEITORES).join(', ')}.`);
    return { bloco: { tipo, linha: linhaInicial }, erros };
  }

  const itens = [];
  let cerca = null;
  linhas.forEach((texto, i) => {
    const abertura = cerca ? null : abreCerca(texto);
    itens.push({ texto, numero: linhaInicial + 1 + i, codigo: Boolean(cerca || abertura) });
    if (abertura) cerca = abertura;
    else if (cerca && fechaCerca(texto, cerca)) cerca = null;
  });
  // A IA às vezes escreve a pergunta na mesma linha da abertura: "::: quiz O que é...?"
  if (argumento && tipo !== 'destaque' && tipo !== 'termo')
    itens.unshift({ texto: argumento, numero: linhaInicial, codigo: false });

  return { bloco: { tipo, linha: linhaInicial, ...LEITORES[tipo]({ itens, argumento, erro }) }, erros };
}

function lerOpcoes({ itens, erro }, minimo, maximo) {
  const pergunta = [];
  const opcoes = [];
  for (const { texto, numero, codigo } of itens) {
    const opcao = !codigo && texto.match(OPCAO);
    const atual = opcoes.at(-1);
    const porque = !codigo && atual && texto.match(EXPLICACAO);
    if (opcao) opcoes.push({ numero, certa: Boolean(opcao[1]), texto: [opcao[2]], porque: [] });
    else if (porque) atual.porque.push(porque[1]);
    else if (atual) (atual.porque.length ? atual.porque : atual.texto).push(texto);
    else pergunta.push(texto);
  }

  exigirPergunta(pergunta, erro);
  const certas = opcoes.filter(o => o.certa).length;
  if (opcoes.length < minimo || opcoes.length > maximo)
    erro(`O exercício tem ${opcoes.length} opções.`,
      `Use ${minimo === maximo ? minimo : `de ${minimo} a ${maximo}`} opções, marcadas com [x] na certa e [ ] nas erradas.`);
  else if (certas !== 1)
    erro(certas ? `O exercício tem ${certas} opções certas.` : 'O exercício não tem nenhuma opção certa.',
      'Marque exatamente uma opção com [x].');
  for (const o of opcoes)
    if (!juntar(o.porque))
      erro(`A opção "${juntar(o.texto)}" está sem explicação.`, 'Escreva abaixo dela uma linha começando com ">" que explique o motivo.', o.numero);

  return {
    pergunta: juntar(pergunta),
    opcoes: opcoes.map(o => ({ texto: juntar(o.texto), certa: o.certa, porque: juntar(o.porque) })),
  };
}

function exigirPergunta(linhas, erro) {
  if (!juntar(linhas)) erro('O exercício está sem pergunta.', 'Escreva a pergunta ou o enunciado no começo do bloco.');
}

function separarExplicacao(itens) {
  const corpo = [];
  const explicacao = [];
  for (const { texto, codigo } of itens) {
    const porque = !codigo && texto.match(EXPLICACAO);
    if (porque) explicacao.push(porque[1]);
    else corpo.push(texto);
  }
  return { corpo: juntar(corpo), explicacao: juntar(explicacao) };
}

// Divide o bloco em partes que começam com "Nome:", aceitando também "**Nome:**".
function separarPartes(itens, nomes) {
  const partes = { inicio: [] };
  for (const nome of nomes) partes[nome] = [];
  let atual = partes.inicio;
  for (const { texto, codigo } of itens) {
    const m = !codigo && texto.match(/^\s*(?:\*\*)?([\p{L} ]+?)(?:\*\*)?\s*:(?:\*\*(?=\s|$))?\s*(.*)$/u);
    const nome = m && semAcento(m[1]);
    if (nomes.includes(nome)) {
      atual = partes[nome];
      atual.push(m[2]);
    } else atual.push(texto);
  }
  return partes;
}
