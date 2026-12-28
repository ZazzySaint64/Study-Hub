import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { appendFileSync, cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));

test('abrir o hub depois de uma atualização troca o servidor antigo pelo novo', { timeout: 20000 }, async () => {
  const pasta = mkdtempSync(join(tmpdir(), 'hub versao '));
  for (const nome of ['web', 'servidor.js', 'dados.js', 'package.json']) cpSync(join(raiz, nome), join(pasta, nome), { recursive: true });
  const abertos = [];
  const abrir = () => {
    const p = spawn(process.execPath, [join(pasta, 'servidor.js'), '--sem-janela'], { env: { ...process.env, HUB_PORTA: '47471' } });
    abertos.push(p);
    return p;
  };
  try {
    const antigo = abrir();
    const [linha] = await once(antigo.stdout, 'data');
    assert.match(String(linha), /:47471/);

    const repetido = abrir(); // mesma versão: reaproveita o que já está aberto
    assert.equal((await once(repetido, 'exit'))[0], 0);
    assert.equal(antigo.exitCode, null);

    appendFileSync(join(pasta, 'dados.js'), '\n// atualizado\n');
    const saiu = once(antigo, 'exit');
    const novo = abrir();
    const [linhaNova] = await once(novo.stdout, 'data');
    assert.match(String(linhaNova), /:47471/);
    assert.equal((await saiu)[0], 0);
  } finally {
    for (const p of abertos) if (p.exitCode === null) { p.kill(); await once(p, 'exit'); }
    rmSync(pasta, { recursive: true, maxRetries: 5 });
  }
});
