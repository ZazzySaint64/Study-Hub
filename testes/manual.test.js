import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importarCurso } from '../web/formato.js';

const ler = caminho => readFileSync(new URL(caminho, import.meta.url), 'utf8');
const TIPOS = ['aberta', 'destaque', 'flashcard', 'lacuna', 'ordenar', 'quiz', 'termo', 'texto', 'vf'];
const tiposUsados = curso => {
  const aulas = curso.modulos.flatMap(m => m.aulas);
  const blocos = aulas.flatMap(a => [...a.etapas.flatMap(e => e.blocos), ...a.flashcards]);
  return [...new Set(blocos.map(b => b.tipo))].sort();
};

test('curso de Docker é válido, tem 2 módulos, 4 aulas e todos os blocos', () => {
  const { curso, erros } = importarCurso(ler('../exemplos/docker.md'));
  assert.deepEqual(erros, []);
  assert.deepEqual(curso.modulos.map(m => m.aulas.length), [2, 2]);
  assert.deepEqual(tiposUsados(curso), TIPOS);
});

test('exemplo do manual passa na própria conferência e usa todos os blocos', () => {
  const exemplo = ler('../web/manual.md').match(/^````text\r?\n([\s\S]*?)^````/m)[1];
  const { curso, erros } = importarCurso(exemplo);
  assert.deepEqual(erros, []);
  assert.deepEqual(tiposUsados(curso), TIPOS);
});

test('manual explica cada bloco e cada destaque', () => {
  const manual = ler('../web/manual.md');
  for (const t of TIPOS.filter(t => t !== 'texto')) assert.ok(manual.includes(`**${t}**`), t);
  for (const e of ['dica', 'atencao', 'analogia']) assert.ok(manual.includes(`\`${e}\``), e);
});
