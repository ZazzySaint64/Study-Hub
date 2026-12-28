// Menu do terminal: conferir cursos, ver aulas restantes e histórico.
// Provisório: as telas das fases 2 a 4 assumem este papel.

import { copyFileSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { conferir } from './conferir.js';
import { importarCurso } from './web/formato.js';

const RAIZ = process.env.HUB_PASTA || dirname(fileURLToPath(import.meta.url));
const DADOS = join(RAIZ, 'dados', 'menu.json');

const entrada = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
async function perguntar(texto) {
  process.stdout.write(texto);
  const { value, done } = await entrada.next();
  if (done) process.exit(0); // janela fechada
  return value.trim();
}
const pausar = () => perguntar('\nAperte Enter para voltar. ');

const dados = lerDados();
if (process.argv[2]) {
  conferirERegistrar(process.argv[2]);
  await pausar();
}
for (;;) {
  console.log('\n=== Hub de Estudos ===\n');
  console.log('1. Conferir os cursos da pasta testes-ia');
  console.log('2. Ver aulas restantes');
  console.log('3. Ver histórico');
  console.log('0. Sair\n');
  const opcao = await perguntar('Digite o número e aperte Enter: ');
  console.log();
  if (opcao === '0') process.exit(0);
  else if (opcao === '1') await conferirTodos();
  else if (opcao === '2') await verAulas();
  else if (opcao === '3') await verHistorico();
  else console.log('Escolha um número do menu.');
}

async function conferirTodos() {
  for (const arquivo of listarArquivos()) {
    console.log(`----- ${basename(arquivo)} -----`);
    conferirERegistrar(arquivo);
    console.log();
  }
  await pausar();
}

function conferirERegistrar(arquivo) {
  const { erros, cortado } = conferir(arquivo);
  if (!erros) return; // o arquivo nem abriu
  const resultado = cortado ? 'veio cortado'
    : erros.length ? `${erros.length} ${erros.length === 1 ? 'problema' : 'problemas'}` : 'tudo certo';
  registrar(`Conferiu ${basename(arquivo)}: ${resultado}`);
}

async function verAulas() {
  const cursos = listarArquivos().map(a => importarCurso(readFileSync(a, 'utf8')).curso).filter(Boolean);
  if (!cursos.length) {
    console.log('Ainda não há cursos válidos. Use a opção 1 para ver o que corrigir.');
    return pausar();
  }
  cursos.forEach((c, i) => console.log(`${i + 1}. ${c.titulo} (${resumo(c)})`));
  const curso = cursos[await perguntar('\nNúmero do curso, ou Enter para voltar: ') - 1];
  if (!curso) return;

  const aulas = curso.modulos.flatMap(m => m.aulas.map(a => ({ modulo: m.titulo, titulo: a.titulo })));
  for (;;) {
    console.log(`\n${curso.titulo}\n${resumo(curso)}.`);
    aulas.forEach((a, i) => {
      if (a.modulo !== aulas[i - 1]?.modulo) console.log(`\n${a.modulo}`);
      console.log(`  [${estudada(curso, a) ? 'x' : ' '}] ${String(i + 1).padStart(2)}. ${a.titulo}`);
    });
    const aula = aulas[await perguntar('\nNúmero da aula para marcar ou desmarcar, ou Enter para voltar: ') - 1];
    if (!aula) return;
    const lista = dados.estudadas[curso.titulo] ??= [];
    const posicao = lista.indexOf(chave(aula));
    if (posicao < 0) lista.push(chave(aula));
    else lista.splice(posicao, 1);
    registrar(`${posicao < 0 ? 'Estudou' : 'Desmarcou'} "${aula.titulo}", do curso ${curso.titulo}`);
  }
}

async function verHistorico() {
  if (!dados.historico.length) console.log('O histórico ainda está vazio.');
  for (const h of dados.historico.slice(-30).reverse())
    console.log(`${new Date(h.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}  ${h.texto}`);
  await pausar();
}

function chave(aula) {
  return `${aula.modulo} > ${aula.titulo}`;
}
function estudada(curso, aula) {
  return Boolean(dados.estudadas[curso.titulo]?.includes(chave(aula)));
}
function resumo(curso) {
  const aulas = curso.modulos.flatMap(m => m.aulas.map(a => ({ modulo: m.titulo, titulo: a.titulo })));
  const faltam = aulas.filter(a => !estudada(curso, a)).length;
  return faltam ? `Faltam ${faltam} de ${aulas.length} aulas` : `Todas as ${aulas.length} aulas estudadas`;
}

function listarArquivos() {
  return ['testes-ia', 'exemplos'].flatMap(pasta => {
    try {
      return readdirSync(join(RAIZ, pasta))
        .filter(n => /\.md$/i.test(n) && n !== 'LEIA-ME.md')
        .map(n => join(RAIZ, pasta, n));
    } catch {
      return []; // a pasta não existe
    }
  });
}

function lerDados() {
  const vazio = { historico: [], estudadas: {} };
  let texto;
  try {
    texto = readFileSync(DADOS, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return vazio;
    throw e;
  }
  try {
    return { ...vazio, ...JSON.parse(texto) };
  } catch {
    const copia = join(dirname(DADOS), `menu-danificado-${Date.now()}.json`);
    copyFileSync(DADOS, copia);
    console.log(`O histórico estava danificado. Comecei um novo e guardei o antigo em:\n${copia}`);
    return vazio;
  }
}

function registrar(texto) {
  dados.historico.push({ quando: new Date().toISOString(), texto });
  mkdirSync(dirname(DADOS), { recursive: true });
  // Grava ao lado e troca: se faltar energia no meio, o arquivo antigo continua inteiro.
  writeFileSync(`${DADOS}.tmp`, JSON.stringify(dados, null, 2));
  renameSync(`${DADOS}.tmp`, DADOS);
}
