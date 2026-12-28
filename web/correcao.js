// Regras de correção dos exercícios, sem nada de tela.

const LACUNA = /\{\{(.*?)\}\}/g;
export const MARCA = /\uE000(\d+)\uE001/;

/** Troca cada {{resposta}} por uma marca, para o texto passar pelo Markdown sem revelar nada. */
export function separarLacunas(texto) {
  let n = 0;
  return texto.replace(LACUNA, () => `\uE000${n++}\uE001`);
}

const normalizar = s => s.trim().toLowerCase();

/** Diz, para cada lacuna, se o valor digitado é uma das respostas aceitas. */
export function conferirLacunas(respostas, valores) {
  return respostas.map((aceitas, i) => aceitas.some(a => normalizar(a) === normalizar(valores[i] ?? '')));
}

export function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** Ordem embaralhada de n passos, nunca a certa. */
export function ordemInicial(n) {
  const certa = [...Array(n).keys()];
  for (;;) {
    const ordem = embaralhar(certa);
    if (ordem.some((passo, i) => passo !== i)) return ordem;
  }
}

export function pedidoParaIA({ pergunta, modelo, pontos }, resposta) {
  return `Corrija minha resposta como um professor paciente. Diga o que acertei, o que faltou e o que está errado. Seja breve e não mude de assunto.

Pergunta:
${pergunta}

Minha resposta:
${resposta.trim() || '(deixei em branco)'}

Resposta modelo:
${modelo}

Pontos essenciais:
${pontos.map(p => `- ${p}`).join('\n')}`;
}
