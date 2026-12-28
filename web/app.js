import { EXERCICIOS } from './blocos.js';
import { importarCurso, juntarPartes, pedidoDeCorrecao } from './formato.js';
import * as dados from './armazenamento.js';

const ICONES = {
  voltar: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  aulas: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',
  importar: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  historico: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  manual: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
  curso: '<path d="m2 9 10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.5M22 9v6"/>',
};
const CORES = ['--verde', '--creme', '--roxo', '--limao', '--rosa', '--amarelo'];

const tela = document.getElementById('tela');
let estado;
let filtro = 'restantes';
let importacao = { texto: '', resultado: null };

// Cria elementos sem HTML: um texto vindo de um curso nunca vira código da página.
function el(marca, atributos = {}, ...filhos) {
  const e = document.createElement(marca);
  for (const [nome, valor] of Object.entries(atributos)) {
    if (nome === 'cor') e.style.setProperty('--cor', `var(${valor})`);
    else if (nome.startsWith('on')) e.addEventListener(nome.slice(2), valor);
    else if (nome in e && nome !== 'list') e[nome] = valor;
    else e.setAttribute(nome, valor);
  }
  e.append(...filhos.flat(Infinity).filter(f => f != null && f !== false));
  return e;
}
function icone(nome) {
  const e = el('span', { ariaHidden: 'true' });
  e.innerHTML = `<svg viewBox="0 0 24 24">${ICONES[nome]}</svg>`;
  return e;
}
const botao = (texto, onclick, classe = '') => el('button', { type: 'button', className: `caixa botao ${classe}`, onclick }, texto);
const contar = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const ir = destino => { location.hash = destino; };

const aulasDe = curso => curso.modulos.flatMap(m => m.aulas.map(a => ({ ...a, modulo: m.titulo, curso })));
const restantes = aulas => aulas.filter(a => !a.estudada).length;

// ---------- telas ----------

const TELAS = {
  '': inicio, aulas: () => aulas(), curso: id => aulas(estado.cursos.find(c => c.id === id)),
  importar: telaImportar, historico, manual,
};

async function mostrar({ manterPosicao = false } = {}) {
  try {
    estado = await dados.lerEstado();
    const [nome, id] = location.hash.slice(1).split('/');
    const conteudo = await (TELAS[nome] ?? inicio)(id && decodeURIComponent(id));
    const posicao = scrollY;
    tela.replaceChildren(...[conteudo].flat(Infinity).filter(Boolean));
    scrollTo(0, manterPosicao ? posicao : 0);
    if (!manterPosicao) tela.querySelector('h1')?.focus({ preventScroll: true });
  } catch (e) {
    if (!e.message || e instanceof TypeError) console.error(e);
    avisar(e.message);
  }
}

const topo = () => el('div', { className: 'topo' },
  el('button', { type: 'button', className: 'caixa quadrado', ariaLabel: 'Voltar ao início', onclick: () => ir('') }, icone('voltar')),
  'Hub de Estudos');
const titulo = texto => el('h1', { tabIndex: -1 }, texto);

function pasta({ nome, detalhe, figura, cor, progresso, onclick }) {
  return el('button', { type: 'button', className: 'caixa pasta', cor, onclick },
    el('span', { className: 'figura' }, icone(figura)),
    el('h3', {}, nome),
    el('p', { className: 'suave' }, detalhe),
    progresso !== undefined && barra(progresso));
}
function barra(parte) {
  const cheia = el('i');
  cheia.style.width = `${parte * 100}%`;
  return el('div', { className: 'barra' }, cheia);
}

function inicio() {
  const todas = estado.cursos.flatMap(aulasDe);
  const faltam = restantes(todas);
  const ultimo = estado.historico[0];
  return [
    el('div', { className: 'topo' }, el('img', { className: 'marca', src: '/icone.svg', alt: '' }), 'Hub de Estudos'),
    titulo('Peça à IA. Estude aqui.'),
    estado.ilegiveis.length > 0 && el('p', { className: 'texto' },
      `Não consegui ler ${contar(estado.ilegiveis.length, 'arquivo', 'arquivos')} da pasta dados/cursos: ${estado.ilegiveis.join(', ')}.`),
    el('div', { className: 'pastas menu' },
      pasta({ nome: 'Aulas restantes', figura: 'aulas', cor: '--verde', onclick: () => { filtro = 'restantes'; ir('aulas'); },
        detalhe: !todas.length ? 'Nenhum curso ainda' : faltam ? `Faltam ${faltam} de ${todas.length}` : 'Tudo estudado' }),
      pasta({ nome: 'Importar aulas', figura: 'importar', cor: '--amarelo', detalhe: 'Traga o curso que a IA criou', onclick: () => ir('importar') }),
      pasta({ nome: 'Histórico', figura: 'historico', cor: '--roxo', detalhe: ultimo ? `Último registro: ${dia(ultimo.quando).toLowerCase()}` : 'Ainda vazio', onclick: () => ir('historico') }),
      pasta({ nome: 'Exportar manual', figura: 'manual', cor: '--rosa', detalhe: 'Ensina a IA a criar cursos', onclick: () => ir('manual') })),
    el('h2', {}, 'Meus cursos'),
    estado.cursos.length
      ? el('div', { className: 'pastas' }, estado.cursos.map((c, i) => {
        const lista = aulasDe(c);
        const feitas = lista.length - restantes(lista);
        return pasta({ nome: c.titulo, figura: 'curso', cor: CORES[i % CORES.length], progresso: feitas / lista.length,
          detalhe: `${feitas} de ${contar(lista.length, 'aula estudada', 'aulas estudadas')}`, onclick: () => ir(`curso/${c.id}`) });
      }))
      : [passosDoManual(), el('div', { className: 'botoes' }, botao('Adicionar curso de exemplo', async () => {
        await dados.importar(await dados.lerTexto('/exemplo.md'));
        await mostrar();
        avisar('Curso de exemplo adicionado.');
      }))],
  ];
}

function aulas(curso) {
  if (location.hash.startsWith('#curso') && !curso) return [topo(), titulo('Este curso não existe mais.')];
  const cursos = curso ? [curso] : estado.cursos;
  const todas = cursos.flatMap(aulasDe);
  const faltam = restantes(todas);
  const visiveis = c => aulasDe(c).filter(a => filtro === 'todas' || !a.estudada);
  const opcao = (valor, texto) => el('button', { type: 'button', className: 'caixa botao', ariaPressed: String(filtro === valor),
    onclick: () => { filtro = valor; mostrar({ manterPosicao: true }); } }, texto);

  return [
    topo(), titulo(curso ? curso.titulo : 'Aulas restantes'),
    curso && el('p', { className: 'texto' }, curso.descricao),
    !todas.length
      ? [el('p', { className: 'texto' }, 'Você ainda não tem cursos.'), el('div', { className: 'botoes' }, botao('Importar aulas', () => ir('importar'), 'principal'))]
      : [
        el('div', { className: 'filtro' }, opcao('restantes', `Restantes (${faltam})`), opcao('todas', `Todas (${todas.length})`)),
        filtro === 'restantes' && !faltam && el('p', { className: 'texto' }, 'Você estudou todas as aulas daqui.'),
        cursos.map(c => {
          const lista = visiveis(c);
          return lista.length > 0 && [!curso && el('h2', {}, c.titulo), Object.values(Object.groupBy(lista, a => a.modulo)).map(grupo => [
            el('p', { className: 'modulo' }, grupo[0].modulo),
            el('ul', { className: 'lista' }, grupo.map(linhaDaAula)),
          ])];
        }),
      ],
    curso && el('div', { className: 'botoes' }, botao('Excluir curso', () => confirmar({
      titulo: 'Excluir este curso?',
      texto: `"${curso.titulo}" vai para a pasta dados/lixeira. Seu progresso fica guardado, caso você importe o curso de novo.`,
      acao: 'Excluir curso',
      fazer: async () => { await dados.excluirCurso(curso.id); ir(''); avisar('Curso excluído.'); },
    }), 'perigo')),
  ];
}

function linhaDaAula(aula) {
  const marcar = async estudada => {
    await dados.marcarAula(aula.curso.id, aula.modulo, aula.titulo, estudada);
    await mostrar({ manterPosicao: true });
  };
  return el('li', { className: `caixa aula ${aula.estudada ? 'feita' : ''}` },
    el('div', {}, el('strong', {}, aula.titulo), el('span', { className: 'suave' }, contar(aula.etapas, 'etapa', 'etapas'))),
    el('button', { type: 'button', className: 'caixa botao', ariaLabel: `${aula.estudada ? 'Desmarcar' : 'Marcar como estudada'}: ${aula.titulo}`,
      onclick: protegido(async () => {
        await marcar(!aula.estudada);
        avisar(aula.estudada ? 'Aula desmarcada.' : 'Aula marcada como estudada.', { texto: 'Desfazer', fazer: () => marcar(aula.estudada) });
      }) }, aula.estudada ? 'Desmarcar' : 'Já estudei'));
}

function telaImportar() {
  const campo = el('textarea', { className: 'caixa', value: importacao.texto, spellcheck: false, ariaLabel: 'Documento criado pela IA',
    placeholder: 'Cole aqui o documento que a IA criou, ou solte o arquivo .md nesta janela.',
    oninput: () => { importacao = { texto: campo.value, resultado: null }; painel.replaceChildren(); conferir.disabled = !campo.value.trim(); } });
  const arquivo = el('input', { type: 'file', accept: '.md,.txt,.markdown', hidden: true, onchange: () => receberArquivo(arquivo.files[0]) });
  const conferir = botao('Conferir curso', () => conferirTexto(campo.value), 'principal');
  conferir.disabled = !importacao.texto.trim();
  const painel = el('div', { ariaLive: 'polite' }, resultadoDaImportacao());
  return [
    topo(), titulo('Importar aulas'),
    el('p', { className: 'texto' }, 'O hub confere o documento antes. Se algo estiver errado, ele prepara o pedido de correção para a IA.'),
    campo, arquivo,
    el('div', { className: 'botoes' }, conferir, botao('Escolher arquivo', () => arquivo.click())),
    painel,
  ];
}

async function receberArquivo(arquivo) {
  if (arquivo) conferirTexto(await arquivo.text());
}
async function conferirTexto(texto) {
  importacao = { texto, resultado: importarCurso(texto) };
  if (location.hash !== '#importar') return ir('importar');
  await mostrar({ manterPosicao: true });
  tela.querySelector('.painel')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function resultadoDaImportacao() {
  const r = importacao.resultado;
  if (!r) return [];
  if (r.curso) {
    const lista = r.curso.modulos.flatMap(m => m.aulas);
    const exercicios = lista.flatMap(a => a.etapas).filter(e => EXERCICIOS.includes(e.blocos[0].tipo)).length;
    const existe = estado.cursos.some(c => c.titulo.toLowerCase() === r.curso.titulo.toLowerCase());
    return [el('section', { className: 'caixa painel' },
      el('h2', {}, r.curso.titulo),
      el('p', {}, `Tudo certo: ${[contar(r.curso.modulos.length, 'módulo', 'módulos'), contar(lista.length, 'aula', 'aulas'), contar(exercicios, 'exercício', 'exercícios')].join(', ')}.`),
      r.curso.modulos.map(m => [el('p', { className: 'modulo' }, m.titulo), m.aulas.map(a => el('p', {}, a.titulo))]),
      existe && el('p', { className: 'texto' }, 'Você já tem um curso com este título. O progresso das aulas iguais será mantido.'),
      el('div', { className: 'botoes' }, botao(existe ? 'Substituir curso' : 'Importar curso', protegido(async () => {
        const { id } = await dados.importar(importacao.texto, existe);
        importacao = { texto: '', resultado: null };
        filtro = 'todas';
        ir(`curso/${id}`);
        avisar(existe ? 'Curso atualizado.' : 'Curso importado.');
      }), 'principal')))];
  }

  const copiarCorrecao = botao('Copiar pedido de correção', () => copiar(pedidoDeCorrecao(r.erros), 'Pedido copiado. Cole na conversa com a IA.'), 'principal');
  const continuacao = r.cortado && el('textarea', { className: 'caixa', ariaLabel: 'Continuação do curso', placeholder: 'Cole aqui a continuação que a IA escreveu.' });
  return [el('section', { className: 'caixa painel' },
    el('h2', {}, r.cortado ? 'O curso veio cortado' : `O curso tem ${contar(r.erros.length, 'problema', 'problemas')}`),
    el('p', {}, r.cortado ? 'Peça à IA para continuar e cole a resposta abaixo. O hub junta as partes.' : 'Nada foi importado. Copie o pedido e cole na conversa com a IA.'),
    r.cortado
      ? [continuacao, el('div', { className: 'botoes' },
        botao('Juntar as partes', () => continuacao.value.trim() && conferirTexto(juntarPartes(importacao.texto, continuacao.value)), 'principal'),
        botao('Copiar pedido de continuação', () => copiar('Continue o curso, recomeçando pelo título da aula interrompida. Não repita o cabeçalho e termine com "::: fim".', 'Pedido copiado. Cole na conversa com a IA.')))]
      : el('div', { className: 'botoes' }, copiarCorrecao),
    el('ul', { className: 'lista' }, r.erros.map(e => el('li', { className: 'erro' },
      el('strong', {}, `Linha ${e.linha}${e.aula ? `, aula "${e.aula}"` : ''}: `), e.problema, el('p', {}, e.correcao)))))];
}

function historico() {
  const dias = Object.entries(Object.groupBy(estado.historico, h => dia(h.quando)));
  return [
    topo(), titulo('Histórico'),
    !dias.length && el('p', { className: 'texto' }, 'Seus estudos e cursos importados vão aparecer aqui.'),
    dias.map(([nome, itens]) => [
      el('h2', { className: 'dia' }, nome),
      itens.map(h => el('div', { className: 'acontecimento' },
        el('time', { dateTime: h.quando }, new Date(h.quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })),
        el('span', {}, h.texto))),
    ]),
  ];
}
function dia(quando) {
  const data = new Date(quando).toDateString();
  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);
  if (data === new Date().toDateString()) return 'Hoje';
  if (data === ontem.toDateString()) return 'Ontem';
  return new Date(quando).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function passosDoManual() {
  return el('ol', { className: 'passos' }, [
    ['Entregue o manual', 'Copie ou salve o manual e envie ao ChatGPT, Claude, Gemini ou outra IA.'],
    ['Peça seu curso', 'Diga o assunto, o que você já sabe e o quanto quer se aprofundar.'],
    ['Importe a resposta', 'Traga o documento para cá. O hub confere e organiza as aulas.'],
  ].map(([nome, texto]) => el('li', { className: 'caixa' }, el('h3', {}, nome), el('p', {}, texto))));
}

async function manual() {
  const texto = await dados.lerTexto('/manual.md');
  return [
    topo(), titulo('Exportar manual'),
    el('p', { className: 'texto' }, 'O manual ensina qualquer IA a escrever cursos no formato do hub.'),
    el('div', { className: 'botoes' },
      botao('Copiar manual', () => copiar(texto, 'Manual copiado. Cole em uma conversa nova com a IA.'), 'principal'),
      botao('Salvar arquivo', () => {
        const endereco = URL.createObjectURL(new Blob([texto], { type: 'text/markdown' }));
        el('a', { href: endereco, download: 'manual-hub-de-estudos.md' }).click();
        setTimeout(() => URL.revokeObjectURL(endereco), 10000);
        avisar('Manual salvo na sua pasta de downloads.');
      })),
    passosDoManual(),
    el('details', {}, el('summary', {}, 'Ler o manual'), el('pre', { tabIndex: 0 }, texto)),
  ];
}

// ---------- avisos ----------

let sumir;
function avisar(texto, acao) {
  const aviso = document.getElementById('aviso');
  aviso.replaceChildren(texto, ...(acao ? [el('button', { type: 'button', onclick: protegido(async () => { aviso.hidden = true; await acao.fazer(); }) }, acao.texto)] : []));
  aviso.hidden = false;
  clearTimeout(sumir);
  sumir = setTimeout(() => { aviso.hidden = true; }, 7000);
}
const protegido = fazer => async () => {
  try { await fazer(); } catch (e) { avisar(e.message); }
};
async function copiar(texto, aviso) {
  try {
    await navigator.clipboard.writeText(texto);
    avisar(aviso);
  } catch {
    avisar('Não consegui copiar. Clique na janela e tente de novo.');
  }
}
function confirmar({ titulo: nome, texto, acao, fazer }) {
  const dialogo = document.getElementById('dialogo');
  dialogo.replaceChildren(el('h2', { id: 'dialogo-titulo' }, nome), el('p', {}, texto),
    el('div', { className: 'botoes' },
      botao('Cancelar', () => dialogo.close()),
      botao(acao, protegido(async () => { dialogo.close(); await fazer(); }), 'perigo')));
  dialogo.showModal();
}

// ---------- início ----------

addEventListener('hashchange', () => mostrar());
addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('soltando'); });
addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('soltando'); });
addEventListener('drop', e => {
  e.preventDefault();
  document.body.classList.remove('soltando');
  receberArquivo(e.dataTransfer.files[0]);
});
dados.manterLigado();
mostrar();
