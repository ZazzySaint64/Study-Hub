// Entrega as telas do hub ao navegador, só dentro deste PC.

import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Falha, abrirDados } from './dados.js';

const RAIZ = dirname(fileURLToPath(import.meta.url));
const WEB = join(RAIZ, 'web');
const PORTA = Number(process.env.HUB_PORTA) || 4747;
const LIMITE_CORPO = 12 * 1024 * 1024; // um curso de 5 MB cresce ao virar JSON
const TIPOS = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.md': 'text/markdown',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
};

// Muda quando o código do servidor muda. Lida ao ligar, então revela um hub aberto que ficou velho.
const VERSAO = ['servidor.js', 'dados.js', 'web/formato.js', 'web/blocos.js']
  .reduce((h, nome) => h.update(readFileSync(join(RAIZ, nome))), createHash('sha256')).digest('hex');

/** aoMudarJanelas recebe quantas janelas do hub estão abertas. */
export function criarServidor(pasta = RAIZ, aoMudarJanelas = () => {}, aoEncerrar = () => {}) {
  const dados = abrirDados(pasta);
  const encerrar = () => { setTimeout(aoEncerrar, 100); return {}; }; // dá tempo de responder
  const acoes = { '/api/encerrar': encerrar, '/api/importar': dados.importar, '/api/aula': dados.marcar, '/api/etapa': dados.irParaEtapa, '/api/resposta': dados.responder, '/api/excluir': dados.excluir };
  let janelas = 0;

  return createServer(async (pedido, resposta) => {
    const responder = (status, corpo, tipo = 'application/json') => {
      resposta.writeHead(status, {
        'content-type': `${tipo}; charset=utf-8`,
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
      });
      resposta.end(tipo === 'application/json' ? JSON.stringify(corpo) : corpo);
    };

    try {
      const porta = pedido.socket.localPort;
      const hosts = [`127.0.0.1:${porta}`, `localhost:${porta}`];
      const origem = pedido.headers.origin;
      if (!hosts.includes(pedido.headers.host) || (origem && !hosts.some(h => origem === `http://${h}`)))
        throw new Falha(403, { mensagem: 'Pedido recusado.' });
      const [caminho, busca] = pedido.url.split('?');

      if (pedido.method === 'POST' && Object.hasOwn(acoes, caminho)) {
        if (!pedido.headers['content-type']?.startsWith('application/json'))
          throw new Falha(415, { mensagem: 'Formato de pedido desconhecido.' });
        return responder(200, acoes[caminho](await lerCorpo(pedido)));
      }
      if (pedido.method !== 'GET') throw new Falha(405, { mensagem: 'Pedido desconhecido.' });
      if (caminho === '/api/estado') return responder(200, dados.estado());
      if (caminho === '/api/aula') {
        const p = new URLSearchParams(busca);
        return responder(200, dados.abrirAula(p.get('curso'), p.get('numero') ?? ''));
      }
      if (caminho === '/api/ola') return responder(200, { hub: 'hub-estudos', pasta, versao: VERSAO });
      if (caminho === '/api/janela') {
        // Fica aberto enquanto a janela existir. É assim que o hub sabe quando encerrar.
        resposta.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
        resposta.write(':\n\n');
        aoMudarJanelas(++janelas);
        resposta.on('close', () => aoMudarJanelas(--janelas));
        return;
      }
      const { conteudo, tipo } = lerTela(caminho);
      responder(200, conteudo, tipo);
    } catch (e) {
      if (!(e instanceof Falha)) registrarErro(pasta, e);
      if (!resposta.headersSent) responder(e.status ?? 500, e.corpo ?? { mensagem: 'O hub teve um problema. Os detalhes estão em dados/erros.log.' });
    }
  });
}

function lerTela(caminho) {
  try {
    const arquivo = join(WEB, caminho === '/' ? 'index.html' : decodeURIComponent(caminho));
    const tipo = TIPOS[extname(arquivo)];
    if (tipo && arquivo.startsWith(WEB + sep)) return { conteudo: readFileSync(arquivo), tipo };
  } catch { /* não existe ou o endereço é inválido */ }
  throw new Falha(404, { mensagem: 'Página não encontrada.' });
}

async function lerCorpo(pedido) {
  const partes = [];
  let tamanho = 0;
  for await (const parte of pedido) {
    tamanho += parte.length;
    if (tamanho > LIMITE_CORPO) throw new Falha(413, { mensagem: 'O documento é grande demais.' });
    partes.push(parte);
  }
  try {
    const corpo = JSON.parse(Buffer.concat(partes).toString('utf8'));
    if (corpo && typeof corpo === 'object') return corpo;
  } catch { /* cai na falha abaixo */ }
  throw new Falha(400, { mensagem: 'Pedido inválido.' });
}

function registrarErro(pasta, erro) {
  try {
    mkdirSync(join(pasta, 'dados'), { recursive: true });
    appendFileSync(join(pasta, 'dados', 'erros.log'), `${new Date().toISOString()} ${erro.stack}\n`);
  } catch { /* sem onde registrar */ }
}

function abrirJanela(endereco) {
  const candidatos = process.platform === 'win32'
    ? [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean)
      .flatMap(p => [join(p, 'Microsoft/Edge/Application/msedge.exe'), join(p, 'Google/Chrome/Application/chrome.exe')])
    : [];
  const navegador = candidatos.find(existsSync);
  // Com --app, o Edge e o Chrome abrem uma janela própria, sem abas nem barra de endereço.
  const [programa, args] = navegador ? [navegador, [`--app=${endereco}`, '--window-size=1240,860']]
    : process.platform === 'win32' ? ['explorer.exe', [endereco]]
    : [process.platform === 'darwin' ? 'open' : 'xdg-open', [endereco]];
  spawn(programa, args, { detached: true, stdio: 'ignore' })
    .on('error', () => console.log(`Abra no navegador: ${endereco}`)).unref();
}

async function iniciar() {
  const abrir = !process.argv.includes('--sem-janela');
  let encerrar;
  const agendar = segundos => {
    clearTimeout(encerrar);
    encerrar = setTimeout(() => process.exit(0), segundos * 1000);
  };
  const servidor = criarServidor(RAIZ, janelas => {
    if (janelas) clearTimeout(encerrar);
    else if (abrir) agendar(8); // tempo para um recarregamento da página
  }, () => process.exit(0));
  const pronto = () => {
    const endereco = `http://127.0.0.1:${servidor.address().port}`;
    console.log(`Hub de Estudos em ${endereco}`);
    if (!abrir) return;
    abrirJanela(endereco);
    agendar(60);
  };

  let tentativas = 0;
  servidor.on('error', async e => {
    if (e.code !== 'EADDRINUSE') throw e;
    const endereco = `http://127.0.0.1:${PORTA}`;
    const pedir = (caminho, opcoes) => fetch(endereco + caminho, { signal: AbortSignal.timeout(2000), ...opcoes })
      .then(r => (r.ok ? r.json() : null)).catch(() => null);
    const outro = await pedir('/api/ola');
    const meu = outro?.hub === 'hub-estudos' && outro.pasta === RAIZ;
    if (meu && outro.versao === VERSAO) {
      if (abrir) abrirJanela(endereco); // o hub já está aberto: só mostra outra janela
      return;
    }
    // Um hub aberto antes de uma atualização dá lugar a este.
    const saindo = meu && await pedir('/api/encerrar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
    if ((saindo || tentativas) && tentativas++ < 20) return setTimeout(() => servidor.listen(PORTA, '127.0.0.1'), 200);
    servidor.listen(0, '127.0.0.1');
  });
  servidor.once('listening', pronto);
  servidor.listen(PORTA, '127.0.0.1');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.on('uncaughtException', e => {
    registrarErro(RAIZ, e);
    process.exit(1);
  });
  iniciar();
}
