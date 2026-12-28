import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { criarServidor } from '../servidor.js';

const exemplo = readFileSync(new URL('../web/exemplo.md', import.meta.url), 'utf8');

const comHub = async usar => {
  const pasta = mkdtempSync(join(tmpdir(), 'hub servidor '));
  const servidor = criarServidor(pasta);
  await new Promise(r => servidor.listen(0, '127.0.0.1', r));
  const { port } = servidor.address();
  const pedir = (metodo, caminho, corpo, cabecalhos = {}) => new Promise((ok, falha) => {
    const r = request({ port, host: '127.0.0.1', method: metodo, path: caminho,
      headers: { ...(corpo === undefined ? {} : { 'content-type': 'application/json' }), ...cabecalhos } }, resposta => {
      let texto = '';
      resposta.on('data', d => (texto += d)).on('end', () => {
        let json; try { json = JSON.parse(texto); } catch { /* não é JSON */ }
        ok({ status: resposta.statusCode, texto, json });
      });
    });
    r.on('error', falha).end(corpo === undefined ? undefined : typeof corpo === 'string' ? corpo : JSON.stringify(corpo));
  });
  try { await usar(pedir, pasta); } finally { servidor.closeAllConnections(); servidor.close(); rmSync(pasta, { recursive: true }); }
};

test('começa vazio, importa e mostra o curso', () => comHub(async (pedir, pasta) => {
  assert.deepEqual((await pedir('GET', '/api/estado')).json, { cursos: [], historico: [], ilegiveis: [] });
  assert.equal((await pedir('POST', '/api/importar', { texto: exemplo })).status, 200);
  const { cursos, historico } = (await pedir('GET', '/api/estado')).json;
  assert.equal(cursos[0].titulo, 'Docker em 4 aulas');
  assert.deepEqual(cursos[0].modulos.map(m => m.aulas.length), [2, 2]);
  assert.equal(cursos[0].modulos[0].aulas[0].estudada, false);
  assert.match(historico[0].texto, /Importou "Docker em 4 aulas"/);
  assert.equal(readdirSync(join(pasta, 'dados', 'cursos')).length, 1);
}));

test('curso com erro é recusado e nada é gravado', () => comHub(async (pedir, pasta) => {
  const r = await pedir('POST', '/api/importar', { texto: exemplo.replace('[x] Falso', '[ ] Falso') });
  assert.equal(r.status, 422);
  assert.equal(r.json.erros.length, 1);
  assert.equal(existsSync(join(pasta, 'dados')), false);
}));

test('título repetido pede confirmação e a troca mantém o progresso', () => comHub(async pedir => {
  await pedir('POST', '/api/importar', { texto: exemplo });
  const [curso] = (await pedir('GET', '/api/estado')).json.cursos;
  const aula = { curso: curso.id, modulo: 'Primeiros passos', aula: 'Imagem e container' };
  assert.equal((await pedir('POST', '/api/aula', { ...aula, estudada: true })).status, 200);
  assert.equal((await pedir('POST', '/api/importar', { texto: exemplo })).status, 409);
  assert.equal((await pedir('POST', '/api/importar', { texto: exemplo, substituir: true })).status, 200);
  const estado = (await pedir('GET', '/api/estado')).json;
  assert.equal(estado.cursos.length, 1);
  assert.equal(estado.cursos[0].modulos[0].aulas[0].estudada, true);
  await pedir('POST', '/api/aula', { ...aula, estudada: false });
  assert.equal((await pedir('GET', '/api/estado')).json.cursos[0].modulos[0].aulas[0].estudada, false);
  assert.equal((await pedir('POST', '/api/aula', { ...aula, aula: 'não existe', estudada: true })).status, 404);
}));

test('excluir move o curso para a lixeira', () => comHub(async (pedir, pasta) => {
  await pedir('POST', '/api/importar', { texto: exemplo });
  const { id } = (await pedir('GET', '/api/estado')).json.cursos[0];
  assert.equal((await pedir('POST', '/api/excluir', { curso: '../../x' })).status, 404);
  assert.equal((await pedir('POST', '/api/excluir', { curso: id })).status, 200);
  assert.deepEqual((await pedir('GET', '/api/estado')).json.cursos, []);
  assert.equal(readdirSync(join(pasta, 'dados', 'lixeira')).length, 1);
}));

test('título estranho não escolhe onde gravar', () => comHub(async (pedir, pasta) => {
  for (const titulo of ['../../fora', 'CON', '日本語', 'a'.repeat(400)])
    assert.equal((await pedir('POST', '/api/importar', { texto: exemplo.replace(/^titulo:.*/m, `titulo: ${titulo}`) })).status, 200);
  const nomes = readdirSync(join(pasta, 'dados', 'cursos'));
  assert.equal(nomes.length, 4);
  for (const n of nomes) assert.match(n, /^[a-z0-9-]+-[0-9a-f]{8}\.md$/);
}));

test('recusa outros sites, outros hosts e corpo inválido', () => comHub(async pedir => {
  assert.equal((await pedir('GET', '/api/estado', undefined, { host: 'mal.example' })).status, 403);
  assert.equal((await pedir('POST', '/api/importar', { texto: exemplo }, { origin: 'https://mal.example' })).status, 403);
  assert.equal((await pedir('POST', '/api/importar', '{}', { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await pedir('POST', '/api/importar', '{quebrado')).status, 400);
  assert.equal((await pedir('POST', '/api/importar', {})).status, 400);
}));

test('entrega as telas e o manual, mas nada fora da pasta web', () => comHub(async pedir => {
  assert.match((await pedir('GET', '/')).texto, /<title>Hub de Estudos/);
  assert.match((await pedir('GET', '/manual.md')).texto, /^# Manual do Hub/);
  for (const c of ['/../package.json', '/%2e%2e/package.json', '/..%5cpackage.json', '/%', '/nada']) assert.equal((await pedir('GET', c)).status, 404, c);
}));

test('progresso danificado é guardado à parte, e curso ilegível não derruba o hub', () => comHub(async (pedir, pasta) => {
  mkdirSync(join(pasta, 'dados', 'cursos'), { recursive: true });
  writeFileSync(join(pasta, 'dados', 'progresso.json'), '{quebrado');
  writeFileSync(join(pasta, 'dados', 'cursos', 'mexido.md'), 'nada');
  const { status, json } = await pedir('GET', '/api/estado');
  assert.equal(status, 200);
  assert.deepEqual(json.ilegiveis, ['mexido.md']);
  const copia = readdirSync(join(pasta, 'dados')).find(n => n.includes('danificado'));
  assert.equal(readFileSync(join(pasta, 'dados', copia), 'utf8'), '{quebrado');
}));

const abrirPrimeira = async pedir => {
  await pedir('POST', '/api/importar', { texto: exemplo });
  const { id } = (await pedir('GET', '/api/estado')).json.cursos[0];
  const ler = async (n = 0) => (await pedir('GET', `/api/aula?curso=${id}&numero=${n}`)).json;
  const aula = await ler();
  return { id, ler, aula, chave: { curso: id, modulo: aula.modulo, aula: aula.titulo } };
};
const exerciciosDe = aula => aula.etapas.flatMap(e => e.blocos).filter(b => b.id);

test('abre a aula pelo número e guarda a etapa', () => comHub(async pedir => {
  const { id, ler, aula, chave } = await abrirPrimeira(pedir);
  assert.equal(aula.titulo, 'Imagem e container');
  assert.equal(aula.total, 4);
  assert.equal(aula.etapa, 0);
  assert.deepEqual(aula.respostas, {});
  assert.equal((await pedir('POST', '/api/etapa', { ...chave, etapa: 2 })).status, 200);
  assert.equal((await ler()).etapa, 2);
  const [primeira, segunda] = (await pedir('GET', '/api/estado')).json.cursos[0].modulos[0].aulas;
  assert.ok(primeira.aberta);
  assert.equal(segunda.aberta, null);
  for (const etapa of [-1, 99, 1.5, 'x', null]) assert.equal((await pedir('POST', '/api/etapa', { ...chave, etapa })).status, 400);
  for (const n of [-1, 99, 'x', '']) assert.equal((await pedir('GET', `/api/aula?curso=${id}&numero=${n}`)).status, 404);
}));

test('primeira resposta errada marca para revisão, mesmo acertando depois', () => comHub(async pedir => {
  const { ler, aula, chave } = await abrirPrimeira(pedir);
  const [um, dois] = exerciciosDe(aula);
  const responder = (exercicio, resposta, resultado) => pedir('POST', '/api/resposta', { ...chave, exercicio, resposta, resultado });
  await responder(um.id, 0, 'errado');
  await responder(um.id, 1, 'certo');
  await responder(dois.id, 1, 'certo');
  const { respostas } = await ler();
  assert.deepEqual(respostas[um.id], { resposta: 1, resultado: 'certo', revisar: true });
  assert.deepEqual(respostas[dois.id], { resposta: 1, resultado: 'certo', revisar: false });
  assert.equal((await responder('inventado', 1, 'certo')).status, 404);
  assert.equal((await responder(um.id, 1, 'talvez')).status, 400);
  assert.equal((await responder(um.id, 'a'.repeat(60000), 'certo')).status, 413);
}));

test('reimportar mantém respostas de exercícios iguais, e o histórico não enche', () => comHub(async pedir => {
  const { ler, aula, chave } = await abrirPrimeira(pedir);
  const [um] = exerciciosDe(aula);
  await pedir('POST', '/api/resposta', { ...chave, exercicio: um.id, resposta: 1, resultado: 'certo' });
  await pedir('POST', '/api/importar', { texto: exemplo.replace('nivel:', 'nivel:').replace('---\n\n#', '---\n\n\n\n#'), substituir: true });
  assert.ok((await ler()).respostas[um.id]);
  assert.equal((await pedir('GET', '/api/estado')).json.historico.length, 2);
}));
