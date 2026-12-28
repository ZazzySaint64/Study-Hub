import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const caminho = relativo => fileURLToPath(new URL(relativo, import.meta.url));
const conferir = (...args) => {
  const r = spawnSync(process.execPath, [caminho('../conferir.js'), ...args], { encoding: 'utf8' });
  assert.equal(r.stderr, '');
  return { saida: r.stdout, codigo: r.status };
};
const comArquivo = (conteudo, usar) => {
  const pasta = mkdtempSync(join(tmpdir(), 'hub com espaço '));
  try {
    const arquivo = join(pasta, 'meu curso.md');
    writeFileSync(arquivo, conteudo);
    usar(arquivo, join(pasta, 'meu curso-correcao.txt'));
  } finally {
    rmSync(pasta, { recursive: true });
  }
};
const exemplo = readFileSync(caminho('../exemplos/docker.md'), 'utf8');

test('curso certo mostra o resumo', () => {
  const { saida, codigo } = conferir(caminho('../exemplos/docker.md'));
  assert.equal(codigo, 0);
  for (const t of ['Docker em 4 aulas', '2 módulos', '4 aulas', '8 exercícios', '3 flashcards']) assert.ok(saida.includes(t), t + '\n' + saida);
});

test('curso com erro mostra a linha e grava o pedido de correção', () =>
  comArquivo(exemplo.replace('[x] Falso', '[ ] Falso'), (arquivo, correcao) => {
    const { saida, codigo } = conferir(arquivo);
    assert.equal(codigo, 1);
    assert.match(saida, /Linha \d+/);
    assert.ok(saida.includes('nenhuma opção certa'));
    assert.ok(saida.includes(correcao));
    assert.ok(readFileSync(correcao, 'utf8').includes('nenhuma opção certa'));
  }));

test('curso cortado orienta a pedir a continuação', () =>
  comArquivo(exemplo.slice(0, 2500), (arquivo, correcao) => {
    const { saida, codigo } = conferir(arquivo);
    assert.equal(codigo, 1);
    assert.match(saida, /continue/i);
    assert.equal(existsSync(correcao), false);
  }));

test('problemas de arquivo são explicados em português', () => {
  for (const [args, trecho] of [[[], 'Arraste'], [[''], 'Arraste'], [['nao-existe.md'], 'Não encontrei'], [[tmpdir()], 'pasta']]) {
    const { saida, codigo } = conferir(...args);
    assert.equal(codigo, 1);
    assert.ok(saida.includes(trecho), saida);
  }
});
