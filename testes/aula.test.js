import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirLacunas, embaralhar, ordemInicial, pedidoParaIA, separarLacunas } from '../web/correcao.js';
import { paraHtml } from '../web/markdown.js';

test('lacuna ignora maiúsculas e espaços nas pontas e aceita alternativas', () => {
  const respostas = [['run'], ['nginx', 'httpd']];
  assert.deepEqual(conferirLacunas(respostas, [' RUN ', 'httpd']), [true, true]);
  assert.deepEqual(conferirLacunas(respostas, ['ru n', '']), [false, false]);
  assert.deepEqual(conferirLacunas(respostas, []), [false, false]);
});

test('lacunas viram marcas numeradas que sobrevivem ao Markdown', () => {
  const texto = separarLacunas('Use `docker {{run}}`:\n\n```\nimg {{a|b}}\n```');
  assert.doesNotMatch(texto, /run|\{\{/);
  assert.equal(paraHtml(texto).match(/\uE000\d+\uE001/g).length, 2);
});

test('embaralhar mantém os itens, e ordenar nunca começa resolvido', () => {
  assert.deepEqual(embaralhar([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
  for (let i = 0; i < 200; i++) assert.notDeepEqual(ordemInicial(3), [0, 1, 2]);
});

test('pedido para a IA leva pergunta, resposta, modelo e pontos', () => {
  const p = pedidoParaIA({ pergunta: 'P?', modelo: 'M', pontos: ['um', 'dois'] }, 'minha');
  for (const parte of ['P?', 'minha', 'M', '- um', '- dois']) assert.ok(p.includes(parte), parte);
});

test('curso não executa HTML, não carrega imagens e só aceita links http', () => {
  assert.doesNotMatch(paraHtml('<script>x</script> <img src=x onerror=y>'), /<script|<img/);
  assert.doesNotMatch(paraHtml('![foto](https://mal.example/a.png)'), /<img|mal\.example/);
  assert.match(paraHtml('![foto](https://mal.example/a.png)'), /foto/);
  for (const url of ['javascript:alert(1)', 'data:text/html,x', '/api/estado', '#importar', '//mal.example', 'JaVaScRiPt:x'])
    assert.doesNotMatch(paraHtml(`[x](${url})`), /<a/, url);
  assert.match(paraHtml('[x](https://python.org)'), /<a href="https:\/\/python\.org" target="_blank" rel="noopener noreferrer">/);
});
