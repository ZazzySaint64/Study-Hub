import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importarCurso, juntarPartes, pedidoDeCorrecao } from '../web/formato.js';

const doc = (corpo, fim = '::: fim') =>
  `---\nformato: 1\ntitulo: T\ndescricao: D\nnivel: iniciante\n---\n${corpo}\n${fim}`;
const AULA = '# M\n## A\n';

test('monta módulos, aulas e etapas', () => {
  const { curso, erros } = importarCurso(doc(AULA + 'um\n\n---\n\ndois\n## B\ntrês'));
  assert.deepEqual(erros, []);
  assert.deepEqual(curso.modulos[0].aulas.map(a => a.etapas.length), [2, 1]);
  assert.deepEqual(curso.modulos[0].aulas[0].etapas[0].blocos, [{ tipo: 'texto', linha: 9, markdown: 'um' }]);
});

test('ignora conversa e cerca em volta do documento', () => {
  const r = importarCurso('Claro! Aqui está:\n````\n' + doc(AULA + 'oi') + '\n````\nBons estudos!');
  assert.deepEqual(r.erros, []);
  assert.equal(r.curso.titulo, 'T');
});

test('não interpreta marcações dentro de código', () => {
  const { curso, erros } = importarCurso(doc(AULA + '```\n# x\n---\n::: quiz\n::: fim\n```\ndepois'));
  assert.deepEqual(erros, []);
  assert.equal(curso.modulos[0].aulas[0].etapas.length, 1);
  assert.match(curso.modulos[0].aulas[0].etapas[0].blocos[0].markdown, /depois$/);
});

test('título ### continua como texto da aula', () => {
  const { curso } = importarCurso(doc(AULA + '### Detalhe\noi'));
  assert.equal(curso.modulos[0].aulas[0].etapas[0].blocos[0].markdown, '### Detalhe\noi');
});

test('aceita BOM e quebras do Windows', () =>
  assert.deepEqual(importarCurso('\uFEFF' + doc(AULA + 'oi').replaceAll('\n', '\r\n')).erros, []));

test('avisa que foi cortado', () => {
  const r = importarCurso(doc(AULA + 'oi', ''));
  assert.equal(r.cortado, true);
  assert.equal(r.curso, null);
  assert.equal(r.erros.length, 1);
});

test('corte dentro de código gera só o aviso de corte', () => {
  const r = importarCurso(doc(AULA + '```\nnpm', ''));
  assert.equal(r.cortado, true);
  assert.equal(r.erros.length, 1);
});

const semCampo = campo => doc(AULA + 'oi').replace(new RegExp(`${campo}:.*\n`), '');
for (const [nome, texto, trecho] of [
  ['texto vazio', '', 'cabeçalho'],
  ['sem cabeçalho', AULA + 'oi\n::: fim', 'cabeçalho'],
  ['cabeçalho aberto', doc(AULA + 'oi').replace('iniciante\n---', 'iniciante'), 'cabeçalho'],
  ['sem formato', semCampo('formato'), 'formato'],
  ['sem título', semCampo('titulo'), 'titulo'],
  ['sem descrição', semCampo('descricao'), 'descricao'],
  ['sem nível', semCampo('nivel'), 'nivel'],
  ['formato desconhecido', doc(AULA + 'oi').replace('formato: 1', 'formato: 2'), 'formato'],
  ['nenhum módulo', doc('oi'), 'módulo'],
  ['aula antes de módulo', doc('## A\noi'), 'antes de'],
  ['módulo sem aulas', doc('# M'), 'não tem aulas'],
  ['texto fora de aula', doc('# M\nintrodução\n## A\noi'), 'fora de uma aula'],
  ['aula vazia', doc('# M\n## A\n## B\noi'), 'vazia'],
  ['aula repetida', doc('# M\n## A\noi\n## a\noi'), 'mesmo título'],
  ['código aberto', doc(AULA + '```\nx'), 'código'],
  ['maior que 5 MB', doc(AULA + 'é'.repeat(2.6 * 1024 * 1024)), '5 MB'],
]) test(`erro: ${nome}`, () => {
  const { curso, erros } = importarCurso(texto);
  assert.equal(curso, null);
  assert.equal(erros.length, 1, JSON.stringify(erros));
  assert.ok(erros[0].problema.includes(trecho), erros[0].problema);
  assert.ok(erros[0].correcao);
});

test('erro aponta a linha do texto colado e a aula', () => {
  const { erros } = importarCurso('Claro!\n\n' + doc(AULA + 'oi\n```\nx'));
  assert.equal(erros[0].linha, 12);
  assert.equal(erros[0].aula, 'A');
});

test('pedido traz linha, aula, problema e correção', () => {
  const p = pedidoDeCorrecao([
    { linha: 12, aula: 'Portas', problema: 'PROB', correcao: 'CORR' },
    { linha: 1, aula: null, problema: 'OUTRO', correcao: 'C2' },
  ]);
  for (const parte of ['2 problemas', '12', 'Portas', 'PROB', 'CORR', 'OUTRO', '::: fim']) assert.ok(p.includes(parte), parte);
  assert.ok(!p.includes('null'));
});

// Junta, importa sem erros e resume como { aula: texto da primeira etapa }.
const junto = (inicio, continuacao) => {
  const { curso, erros } = importarCurso(juntarPartes(inicio, continuacao));
  assert.deepEqual(erros, []);
  return curso.modulos.map(m => [m.titulo, ...m.aulas.map(a => `${a.titulo}: ${a.etapas[0].blocos[0].markdown}`)]);
};
const cortado = corpo => doc(corpo, '');

test('aula repetida na continuação substitui a cortada', () => assert.deepEqual(
  junto(cortado('# M\n## A\noi\n## B\npela met'), 'Continuando:\n```\n## B\ncompleta\n::: fim\n```'),
  [['M', 'A: oi', 'B: completa']]));

test('continuação com aula nova apenas acrescenta', () => assert.deepEqual(
  junto(cortado(AULA + 'oi'), '## B\nnova\n::: fim'), [['M', 'A: oi', 'B: nova']]));

test('continuação com módulo novo pode repetir título de aula', () => assert.deepEqual(
  junto(cortado('# M\n## Resumo\noi'), '# N\n## Resumo\ntchau\n::: fim'),
  [['M', 'Resumo: oi'], ['N', 'Resumo: tchau']]));

test('módulo repetido na continuação não duplica', () => assert.deepEqual(
  junto(cortado('# M\n## A\noi\n## B\npela'), '# M\n\n## B\ncompleta\n::: fim'),
  [['M', 'A: oi', 'B: completa']]));

test('título cortado no meio é substituído', () => assert.deepEqual(
  junto(cortado('# M\n## A\noi\n## Cont'), '## Containers\nx\n::: fim'),
  [['M', 'A: oi', 'Containers: x']]));

test('continuação que é um documento completo substitui tudo', () => {
  const completo = doc(AULA + 'oi');
  assert.equal(juntarPartes('resto', completo), completo);
});

test('cerca externa e fim precoce da primeira parte somem', () => {
  assert.deepEqual(junto('Aqui está:\n````markdown\n' + cortado(AULA + 'oi') + '\n````', '## B\nnova\n::: fim'), [['M', 'A: oi', 'B: nova']]);
  assert.deepEqual(junto(doc(AULA + 'oi') + '\nQuer que eu continue?', '## B\nnova\n::: fim'), [['M', 'A: oi', 'B: nova']]);
});

test('continuação sem repetir o título não perde conteúdo', () => {
  assert.deepEqual(junto(cortado(AULA + 'oi'), 'resto da aula\n::: fim'), [['M', 'A: oi\nresto da aula']]);
  assert.deepEqual(junto(cortado(AULA + 'oi'), 'linha 1\n\nlinha 2\n## B\nx\n::: fim'), [['M', 'A: oi\nlinha 1\n\nlinha 2', 'B: x']]);
});

test('comentário com # em código não é confundido com título ao juntar', () => assert.deepEqual(
  junto(cortado('# M\n## A\n```\n# B\n## B\n```\n## B\npela'), '## B\ncompleta\n::: fim'),
  [['M', 'A: ```\n# B\n## B\n```', 'B: completa']]));

test('três partes podem ser juntadas em sequência', () => {
  const duas = juntarPartes(cortado(AULA + 'oi'), '```\n## B\nx\n## C\npela\n```');
  assert.equal(importarCurso(duas).cortado, true);
  assert.deepEqual(junto(duas, '## C\ny\n::: fim'), [['M', 'A: oi', 'B: x', 'C: y']]);
});

test('corte em qualquer caractere é recuperado sem perda', () => {
  const inteiro = doc(['# Um', '## Imagem', 'texto', '', '```', '# comentário', '## outro', '```', '## Container',
    '::: quiz', 'P?', '[ ] a', '> n', '[x] b', '> s', ':::', '---', 'fim da aula',
    '# Dois', '## Imagem', '::: lacuna', '# instala', 'npm {{install}}', ':::', '## Final', 'tchau'].join('\n'));
  const semLinhas = texto => JSON.stringify(importarCurso(texto), (k, v) => (k === 'linha' ? undefined : v));
  const esperado = semLinhas(inteiro);
  assert.deepEqual(importarCurso(inteiro).erros, []);
  const titulos = ['# Um', '## Imagem', '## Container', '# Dois', '## Imagem', '## Final'];
  let posicao = 0;
  const inicios = titulos.map(t => (posicao = inteiro.indexOf(`\n${t}\n`, posicao) + 1));
  for (let corte = inicios[0] + 1; corte < inteiro.length - '::: fim'.length; corte++) {
    const recomeco = inicios.findLast(p => p < corte); // a IA recomeça do último título que escreveu
    const obtido = semLinhas(juntarPartes(inteiro.slice(0, corte), 'Continuando:\n````\n' + inteiro.slice(recomeco) + '\n````'));
    assert.equal(obtido, esperado, `corte depois de: ${JSON.stringify(inteiro.slice(0, corte).slice(-25))}`);
  }
});

test('documento passado por um conversor gera um erro só', () => {
  const r = importarCurso(doc(AULA + '::: termo API Interface entre\nsistemas. :::\n\n::: quiz\nP? \\[ \\] a \\> não \\[x\\]\nb \\> sim\n:::'));
  assert.equal(r.erros.length, 1);
  assert.match(r.erros[0].problema, /conversor/);
  assert.equal(r.erros[0].linha, 13);
});
