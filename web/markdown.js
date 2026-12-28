// Transforma Markdown em HTML seguro. Cursos podem vir de estranhos.

import './vendor/markdown-it.min.js'; // define globalThis.markdownit

const md = globalThis.markdownit({ html: false }); // HTML do curso aparece como texto
md.validateLink = url => /^https?:\/\//i.test(url);
md.renderer.rules.image = (partes, i) => md.utils.escapeHtml(partes[i].content); // só a descrição
md.renderer.rules.link_open = (partes, i, opcoes, _, renderizador) => {
  partes[i].attrSet('target', '_blank');
  partes[i].attrSet('rel', 'noopener noreferrer');
  return renderizador.renderToken(partes, i, opcoes);
};

export const paraHtml = texto => md.render(texto);

/** Único lugar em que texto de um curso vira HTML da página. */
export function markdown(texto, marca = 'div') {
  const e = document.createElement(marca);
  e.className = 'md';
  e.innerHTML = texto.includes('\n') ? md.render(texto) : marca === 'span' ? md.renderInline(texto) : md.render(texto);
  return e;
}
