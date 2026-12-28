import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importarCurso } from '../web/formato.js';

const doc = (corpo, fim = '::: fim') =>
  `---\nformato: 1\ntitulo: T\ndescricao: D\nnivel: iniciante\n---\n# M\n## A\n${corpo}\n${fim}`;
const LINHA = 9; // primeira linha da aula em doc()

const QUIZ = '::: quiz\nP?\n[ ] a\n> não\n[x] b\n> sim\n:::';
const FLASHCARD = '::: flashcard\nFrente: O que é?\nVerso: Um molde.\n:::';

const aulaDe = corpo => {
  const { curso, erros } = importarCurso(doc(corpo));
  assert.deepEqual(erros, []);
  return curso.modulos[0].aulas[0];
};
const bloco = corpo => aulaDe(corpo).etapas[0].blocos[0];

test('destaque', () => assert.deepEqual(
  bloco('::: destaque analogia\nImagem é a forma.\n:::'),
  { tipo: 'destaque', linha: LINHA, estilo: 'analogia', markdown: 'Imagem é a forma.' }));

test('termo', () => assert.deepEqual(
  bloco('::: termo Imagem Docker\nPacote pronto.\n:::'),
  { tipo: 'termo', linha: LINHA, nome: 'Imagem Docker', definicao: 'Pacote pronto.' }));

test('quiz', () => assert.deepEqual(bloco(QUIZ), {
  tipo: 'quiz', linha: LINHA, pergunta: 'P?',
  opcoes: [{ texto: 'a', certa: false, porque: 'não' }, { texto: 'b', certa: true, porque: 'sim' }],
}));

test('vf', () => assert.deepEqual(
  bloco('::: vf\nApagar apaga.\n[ ] Verdadeiro\n> Continua lá.\n[x] Falso\n> São separados.\n:::'), {
    tipo: 'vf', linha: LINHA, pergunta: 'Apagar apaga.',
    opcoes: [{ texto: 'Verdadeiro', certa: false, porque: 'Continua lá.' }, { texto: 'Falso', certa: true, porque: 'São separados.' }],
  }));

test('lacuna', () => assert.deepEqual(
  bloco('::: lacuna\ngit {{add|stage}} .\ngit {{commit}}\n> Prepara e grava.\n:::'), {
    tipo: 'lacuna', linha: LINHA, texto: 'git {{add|stage}} .\ngit {{commit}}',
    respostas: [['add', 'stage'], ['commit']], explicacao: 'Prepara e grava.',
  }));

test('ordenar', () => assert.deepEqual(
  bloco('::: ordenar\nOrdene.\n1. um\n2. dois\n3. três\n> Porque sim.\n:::'), {
    tipo: 'ordenar', linha: LINHA, pergunta: 'Ordene.', passos: ['um', 'dois', 'três'], explicacao: 'Porque sim.',
  }));

test('aberta', () => assert.deepEqual(
  bloco('::: aberta\nExplique.\nResposta modelo:\nA imagem é o molde.\nPontos essenciais:\n- Não roda\n- Gera vários\n:::'), {
    tipo: 'aberta', linha: LINHA, pergunta: 'Explique.', modelo: 'A imagem é o molde.', pontos: ['Não roda', 'Gera vários'],
  }));

test('flashcard', () => assert.deepEqual(aulaDe('oi\n' + FLASHCARD).flashcards,
  [{ tipo: 'flashcard', linha: LINHA + 1, frente: 'O que é?', verso: 'Um molde.' }]));

test('aceita variações comuns das IAs', () => {
  const q = bloco(':::Quiz\nP?\n- [ ] a\n> não\n- [X] b\n> sim\n> de verdade\n:::');
  assert.equal(q.tipo, 'quiz');
  assert.deepEqual(q.opcoes.map(o => [o.texto, o.certa]), [['a', false], ['b', true]]);
  assert.equal(q.opcoes[1].porque, 'sim\nde verdade');
  assert.equal(bloco('::: destaque atenção\noi\n:::').estilo, 'atencao');
  assert.equal(bloco('::: quiz P?\n[ ] a\n> n\n[x] b\n> s\n:::').pergunta, 'P?');
  const f = aulaDe('oi\n::: flashcard\n**Frente:** F\n**Verso:** **V**\n:::').flashcards[0];
  assert.deepEqual([f.frente, f.verso], ['F', '**V**']);
});

test('código dentro do bloco não vira marcação', () => {
  const codigo = '```\n# titulo\n[x] falso\n> saida\n1. nada\n:::\n```';
  const q = bloco(`::: quiz\nO que faz?\n${codigo}\n[ ] a\n> n\n[x] b\n> s\n:::`);
  assert.equal(q.pergunta, 'O que faz?\n' + codigo);
  assert.equal(q.opcoes.length, 2);
});

test('comentário com # dentro da lacuna não encerra o bloco', () =>
  assert.equal(bloco('::: lacuna\n# instala\nnpm {{install}}\n:::').texto, '# instala\nnpm {{install}}'));

test('exercício ganha etapa própria e flashcard não', () => {
  const aula = aulaDe('texto\n' + QUIZ + '\n' + FLASHCARD + '\ndepois');
  assert.deepEqual(aula.etapas.map(e => e.blocos.map(b => b.tipo)), [['texto'], ['quiz'], ['texto']]);
  assert.equal(aula.flashcards.length, 1);
});

test('destaque e termo ficam na mesma etapa do texto', () => {
  const aula = aulaDe('texto\n::: destaque dica\nd\n:::\n::: termo X\nx\n:::\nfim');
  assert.deepEqual(aula.etapas.map(e => e.blocos.map(b => b.tipo)), [['texto', 'destaque', 'termo', 'texto']]);
});

const opcoes = (n, certas = 1) => Array.from({ length: n }, (_, i) => `[${i < certas ? 'x' : ' '}] o${i}\n> p${i}`).join('\n');
const passos = n => Array.from({ length: n }, (_, i) => `${i + 1}. p${i}`).join('\n');
for (const [nome, corpo, trecho] of [
  ['quiz com 1 opção', `::: quiz\nP?\n${opcoes(1)}\n:::`, 'opções'],
  ['quiz sem opções', '::: quiz\nP?\n:::', 'opções'],
  ['quiz com 7 opções', `::: quiz\nP?\n${opcoes(7)}\n:::`, 'opções'],
  ['quiz sem certa', `::: quiz\nP?\n${opcoes(2, 0)}\n:::`, 'nenhuma opção certa'],
  ['quiz com duas certas', `::: quiz\nP?\n${opcoes(3, 2)}\n:::`, '2 opções certas'],
  ['quiz sem explicação', '::: quiz\nP?\n[x] a\n> s\n[ ] b\n:::', 'explicação'],
  ['quiz sem pergunta', `::: quiz\n${opcoes(2)}\n:::`, 'pergunta'],
  ['vf com 3 opções', `::: vf\nP\n${opcoes(3)}\n:::`, 'opções'],
  ['vf sem certa', `::: vf\nP\n${opcoes(2, 0)}\n:::`, 'nenhuma opção certa'],
  ['vf com duas certas', `::: vf\nP\n${opcoes(2, 2)}\n:::`, '2 opções certas'],
  ['vf sem explicação', '::: vf\nP\n[x] Verdadeiro\n[ ] Falso\n> n\n:::', 'explicação'],
  ['destaque desconhecido', '::: destaque curiosidade\noi\n:::', 'curiosidade'],
  ['destaque vazio', '::: destaque dica\n:::', 'vazio'],
  ['termo sem nome', '::: termo\noi\n:::', 'nome'],
  ['termo sem definição', '::: termo X\n:::', 'definição'],
  ['lacuna sem espaço', '::: lacuna\ngit add\n:::', '{{'],
  ['lacuna vazia', '::: lacuna\ngit {{ }}\n:::', 'vazia'],
  ['ordenar com 2 passos', `::: ordenar\nP\n${passos(2)}\n:::`, 'passos'],
  ['ordenar com 9 passos', `::: ordenar\nP\n${passos(9)}\n:::`, 'passos'],
  ['ordenar sem pergunta', `::: ordenar\n${passos(3)}\n:::`, 'pergunta'],
  ['aberta sem pergunta', '::: aberta\nResposta modelo: x\nPontos essenciais:\n- a\n:::', 'pergunta'],
  ['aberta sem modelo', '::: aberta\nP?\nPontos essenciais:\n- a\n:::', 'resposta modelo'],
  ['aberta sem pontos', '::: aberta\nP?\nResposta modelo: x\n:::', 'pontos essenciais'],
  ['flashcard sem frente', 'oi\n::: flashcard\nVerso: v\n:::', 'frente'],
  ['flashcard sem verso', 'oi\n::: flashcard\nFrente: f\n:::', 'verso'],
  ['tipo desconhecido', '::: video\nx\n:::', 'video'],
  ['bloco aberto antes de outro', '::: quiz\nP?\n' + QUIZ, 'não foi fechado'],
  ['bloco aberto antes de aula', '::: quiz\nP?\n## B\noi', 'não foi fechado'],
  ['fechamento solto', 'oi\n:::', 'solto'],
  ['código aberto no bloco', '::: destaque dica\n```\nx\n:::', 'código'],
  ['só flashcard na aula', FLASHCARD, 'vazia'],
]) test(`erro: ${nome}`, () => {
  const { curso, erros } = importarCurso(doc(corpo));
  assert.equal(curso, null);
  assert.equal(erros.length, 1, JSON.stringify(erros));
  assert.ok(erros[0].problema.includes(trecho), erros[0].problema);
  assert.ok(erros[0].correcao);
  assert.equal(erros[0].aula, 'A');
});

test('tipo desconhecido lista os tipos válidos', () => {
  const { correcao } = importarCurso(doc('::: video\nx\n:::')).erros[0];
  for (const t of ['destaque', 'termo', 'quiz', 'vf', 'lacuna', 'ordenar', 'aberta', 'flashcard']) assert.ok(correcao.includes(t));
});

test('opção sem explicação aponta a linha da opção', () =>
  assert.equal(importarCurso(doc('::: quiz\nP?\n[x] a\n> s\n[ ] b\n:::')).erros[0].linha, LINHA + 4));

test('um bloco com erro não esconde o erro do seguinte', () => {
  const ruim = '::: quiz\nP?\n[ ] a\n> x\n[ ] b\n> y\n:::';
  assert.equal(importarCurso(doc(ruim + '\n' + ruim)).erros.length, 2);
});

test('corte no meio de um bloco gera só o aviso de corte', () => {
  const r = importarCurso(doc('oi\n::: quiz\nP?\n[ ] a', ''));
  assert.equal(r.cortado, true);
  assert.equal(r.erros.length, 1);
});
