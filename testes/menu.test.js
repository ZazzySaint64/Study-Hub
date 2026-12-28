import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const exemplo = readFileSync(join(raiz, 'exemplos/docker.md'), 'utf8');

const comPasta = usar => {
  const pasta = mkdtempSync(join(tmpdir(), 'hub menu '));
  mkdirSync(join(pasta, 'testes-ia'));
  cpSync(join(raiz, 'exemplos'), join(pasta, 'exemplos'), { recursive: true });
  const menu = (teclas, ...args) => {
    const r = spawnSync(process.execPath, [join(raiz, 'menu.js'), ...args], {
      encoding: 'utf8', input: teclas.join('\n') + '\n', env: { ...process.env, HUB_PASTA: pasta }, timeout: 10000,
    });
    assert.equal(r.stderr, '');
    return r.stdout;
  };
  try { usar(menu, pasta); } finally { rmSync(pasta, { recursive: true }); }
};

test('confere todos os cursos da pasta e guarda no histórico', () => comPasta((menu, pasta) => {
  writeFileSync(join(pasta, 'testes-ia', 'ruim.md'), exemplo.replace('[x] Falso', '[ ] Falso'));
  writeFileSync(join(pasta, 'testes-ia', 'LEIA-ME.md'), 'ignorar');
  const saida = menu(['1', '', '0']);
  assert.match(saida, /ruim\.md/);
  assert.match(saida, /nenhuma opção certa/);
  assert.doesNotMatch(saida, /LEIA-ME/);
  assert.ok(existsSync(join(pasta, 'testes-ia', 'ruim-correcao.txt')));
  const historico = menu(['3', '', '0']);
  assert.match(historico, /ruim\.md.*1 problema/);
  assert.match(historico, /docker\.md.*tudo certo/);
}));

test('marca e desmarca aula como estudada', () => comPasta(menu => {
  assert.match(menu(['2', '1', '1', '', '', '0']), /Faltam 4 de 4 aulas[\s\S]*Faltam 3 de 4 aulas/);
  const depois = menu(['2', '1', '1', '', '', '0']);
  assert.match(depois, /\[x\] +1\. Imagem e container/);
  assert.match(depois, /Faltam 3 de 4 aulas[\s\S]*Faltam 4 de 4 aulas/);
  assert.match(menu(['3', '', '0']), /Estudou "Imagem e container"/);
}));

test('opção inválida e entrada encerrada não travam', () => comPasta(menu => {
  assert.match(menu(['9', '2', '99', '', '0']), /Escolha um número/);
  menu([]);
}));

test('arquivo arrastado é conferido e entra no histórico', () => comPasta((menu, pasta) => {
  assert.match(menu(['', '0'], join(pasta, 'exemplos', 'docker.md')), /Tudo certo/);
  assert.match(menu(['3', '', '0']), /docker\.md.*tudo certo/);
}));

test('histórico danificado é guardado à parte, não apagado', () => comPasta((menu, pasta) => {
  mkdirSync(join(pasta, 'dados'));
  writeFileSync(join(pasta, 'dados', 'menu.json'), '{quebrado');
  assert.match(menu(['3', '', '0']), /danificado/);
  const copia = readdirSync(join(pasta, 'dados')).find(n => n.includes('danificado'));
  assert.equal(readFileSync(join(pasta, 'dados', copia), 'utf8'), '{quebrado');
}));
