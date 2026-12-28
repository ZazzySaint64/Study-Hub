// Peças de tela usadas por todas as páginas.

const ICONES = {
  voltar: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  aulas: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',
  importar: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  historico: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  manual: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
  subir: '<path d="M12 20V5M6 11l6-6 6 6"/>',
  descer: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  curso: '<path d="m2 9 10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.5M22 9v6"/>',
};

// Cria elementos sem HTML: um texto vindo de um curso nunca vira código da página.
export function el(marca, atributos = {}, ...filhos) {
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
export function icone(nome) {
  const e = el('span', { ariaHidden: 'true' });
  e.innerHTML = `<svg viewBox="0 0 24 24">${ICONES[nome]}</svg>`;
  return e;
}
export const botao = (texto, onclick, classe = '') => el('button', { type: 'button', className: `caixa botao ${classe}`, onclick }, texto);
export const contar = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export function barra(parte) {
  const cheia = el('i');
  cheia.style.width = `${parte * 100}%`;
  return el('div', { className: 'barra' }, cheia);
}

// ---------- avisos ----------

let sumir;
export function avisar(texto, acao) {
  const aviso = document.getElementById('aviso');
  aviso.replaceChildren(texto, ...(acao ? [el('button', { type: 'button', onclick: protegido(async () => { aviso.hidden = true; await acao.fazer(); }) }, acao.texto)] : []));
  aviso.hidden = false;
  clearTimeout(sumir);
  sumir = setTimeout(() => { aviso.hidden = true; }, 7000);
}
export const protegido = fazer => async () => {
  try { await fazer(); } catch (e) { avisar(e.message); }
};
export async function copiar(texto, aviso) {
  try {
    await navigator.clipboard.writeText(texto);
    avisar(aviso);
  } catch {
    avisar('Não consegui copiar. Clique na janela e tente de novo.');
  }
}
export function confirmar({ titulo: nome, texto, acao, fazer }) {
  const dialogo = document.getElementById('dialogo');
  dialogo.replaceChildren(el('h2', { id: 'dialogo-titulo' }, nome), el('p', {}, texto),
    el('div', { className: 'botoes' },
      botao('Cancelar', () => dialogo.close()),
      botao(acao, protegido(async () => { dialogo.close(); await fazer(); }), 'perigo')));
  dialogo.showModal();
}
