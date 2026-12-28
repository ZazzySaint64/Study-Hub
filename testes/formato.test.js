import { test } from 'node:test';
import assert from 'node:assert/strict';
import { importarCurso } from '../web/formato.js';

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
