// Tela de aula: uma etapa por vez, com exercícios corrigidos na hora.

import * as dados from './armazenamento.js';
import { conferirLacunas, embaralhar, MARCA, ordemInicial, pedidoParaIA, separarLacunas } from './correcao.js';
import { markdown } from './markdown.js';
import { avisar, botao, contar, copiar, el, icone } from './ui.js';

const ir = destino => { location.hash = destino; };
const NOTAS = { dica: 'Dica', atencao: 'Atenção', analogia: 'Analogia' };

export function telaAula(aula) {
  const onde = { curso: aula.curso.id, modulo: aula.modulo, aula: aula.titulo };
  const exercicios = aula.etapas.flatMap((e, etapa) => e.blocos.filter(b => b.id).map(b => ({ id: b.id, etapa })));
  const palco = el('div', { className: 'leitura', tabIndex: -1 });
  let atual = aula.etapa;

  // Uma gravação por vez, na ordem em que as coisas aconteceram.
  let fila = Promise.resolve(true);
  const salvar = gravar => {
    fila = fila.then(gravar).then(() => true, e => { avisar(`Não consegui salvar. ${e.message}`); return false; });
    return fila;
  };
  const responder = (id, resposta, resultado) => {
    aula.respostas[id] = { resposta, resultado, revisar: aula.respostas[id]?.revisar ?? resultado !== 'certo' };
    salvar(() => dados.responder(onde, id, resposta, resultado));
  };

  function mostrarEtapa(numero, focar = true) {
    atual = numero;
    const ultima = numero === aula.etapas.length - 1;
    trocar([
      el('div', { className: 'etapas', role: 'img', ariaLabel: `Etapa ${numero + 1} de ${aula.etapas.length}` },
        aula.etapas.map((_, i) => el('i', { className: i <= numero ? 'vista' : '' }))),
      numero === 0 && el('h1', {}, aula.titulo),
      aula.etapas[numero].blocos.map(b => mostrarBloco(b, aula.respostas[b.id], responder)),
      el('div', { className: 'botoes' },
        numero > 0 && botao('Voltar', () => irPara(numero - 1)),
        ultima ? botao('Concluir aula', concluir, 'principal') : botao('Continuar', () => irPara(numero + 1), 'principal')),
    ], focar);
  }
  function irPara(numero) {
    salvar(() => dados.irParaEtapa(onde, numero));
    mostrarEtapa(numero);
  }
  function trocar(conteudo, focar = true) {
    palco.replaceChildren(...conteudo.flat(Infinity).filter(Boolean));
    if (!focar) return;
    scrollTo(0, 0);
    palco.focus({ preventScroll: true });
  }

  async function concluir() {
    const faltam = exercicios.filter(e => !aula.respostas[e.id]);
    if (faltam.length) {
      return trocar([
        el('h1', {}, faltam.length === 1 ? 'Falta 1 exercício' : `Faltam ${faltam.length} exercícios`),
        el('p', { className: 'texto' }, 'Responda para concluir a aula. Errar também conta: a explicação ajuda a fixar.'),
        el('div', { className: 'botoes' },
          faltam.map((e, i) => botao(`Ir para a etapa ${e.etapa + 1}`, () => irPara(e.etapa), i ? '' : 'principal'))),
      ]);
    }
    if (!await salvar(() => dados.marcarAula(onde.curso, onde.modulo, onde.aula, true))) return;
    salvar(() => dados.irParaEtapa(onde, 0)); // ao rever, a aula recomeça do início
    const certos = exercicios.filter(e => !aula.respostas[e.id].revisar).length;
    trocar([
      el('h1', {}, 'Aula concluída'),
      exercicios.length > 0 && el('p', { className: 'texto' },
        `Você acertou ${certos} de ${contar(exercicios.length, 'exercício', 'exercícios')} na primeira tentativa.`),
      el('div', { className: 'botoes' },
        aula.proxima && botao(`Próxima aula: ${aula.proxima}`, () => ir(`aula/${onde.curso}/${aula.numero + 1}`), 'principal'),
        botao('Voltar ao curso', () => ir(`curso/${onde.curso}`), aula.proxima ? '' : 'principal')),
    ]);
  }

  salvar(() => dados.irParaEtapa(onde, atual)); // registra que a aula foi aberta
  mostrarEtapa(atual, false);
  return [
    el('div', { className: 'topo' },
      el('button', { type: 'button', className: 'caixa quadrado', ariaLabel: 'Voltar ao curso', onclick: () => ir(`curso/${onde.curso}`) }, icone('voltar')),
      el('div', { className: 'migalha' }, aula.curso.titulo,
        el('span', { className: 'suave' }, `Aula ${aula.numero + 1} de ${aula.total}: ${aula.titulo}`))),
    palco,
  ];
}

function mostrarBloco(bloco, salva, responder) {
  if (bloco.tipo === 'texto') return el('div', { className: 'bloco' }, markdown(bloco.markdown));
  if (bloco.tipo === 'destaque')
    return el('aside', { className: `caixa bloco nota ${bloco.estilo}` }, el('strong', {}, NOTAS[bloco.estilo]), markdown(bloco.markdown));
  if (bloco.tipo === 'termo')
    return el('aside', { className: 'caixa bloco nota termo' }, el('strong', {}, bloco.nome), markdown(bloco.definicao));
  const enviar = (resposta, resultado) => responder(bloco.id, resposta, resultado);
  return el('section', { className: 'caixa exercicio', ariaLabel: 'Exercício' }, EXERCICIOS[bloco.tipo](bloco, salva, enviar));
}

const pergunta = texto => el('div', { className: 'pergunta' }, markdown(texto));
const situacao = texto => el('p', { className: 'situacao', role: 'status' }, texto);
const explicar = texto => texto && el('div', { className: 'explicacao' }, markdown(texto));

const EXERCICIOS = { quiz: escolha, vf: escolha, lacuna, ordenar, aberta };

function escolha({ tipo, pergunta: texto, opcoes }, salva, enviar) {
  const status = situacao('Escolha uma opção.');
  let resolvida = salva?.resultado === 'certo';
  const ordem = [...opcoes.keys()];
  const botoes = (tipo === 'vf' ? ordem : embaralhar(ordem)).map(i => {
    const b = el('button', { type: 'button', className: 'opcao', onclick: () => {
      if (!resolvida) {
        for (const { b: outro, i: n } of botoes) if (n !== i) limpar(outro);
        enviar(i, opcoes[i].certa ? 'certo' : 'errado');
        resolvida = opcoes[i].certa;
      }
      revelar(b, i);
    } }, markdown(opcoes[i].texto, 'span'));
    return { b, i };
  });
  const limpar = b => { b.classList.remove('certo', 'errado'); b.querySelector('.porque')?.remove(); };
  function revelar(b, i) {
    const { certa, porque } = opcoes[i];
    limpar(b);
    b.classList.add(certa ? 'certo' : 'errado');
    b.append(el('span', { className: 'porque' }, el('strong', {}, certa ? 'Certo!' : resolvida ? 'Errada.' : 'Ainda não.'), markdown(porque, 'span')));
    status.textContent = resolvida ? 'Resposta certa. Toque nas outras para ver por que estão erradas.' : 'Leia o motivo e tente outra.';
  }
  const anterior = botoes.find(x => x.i === salva?.resposta);
  if (anterior) revelar(anterior.b, anterior.i);
  return [pergunta(texto), el('div', { className: 'opcoes' }, botoes.map(x => x.b)), status];
}

function lacuna({ texto, respostas, explicacao }, salva, enviar) {
  const corpo = markdown(separarLacunas(texto));
  const campos = [];
  // Troca cada marca por um campo, inclusive dentro de código.
  const caminhante = document.createTreeWalker(corpo, NodeFilter.SHOW_TEXT);
  for (let no = caminhante.nextNode(); no; no = caminhante.nextNode()) {
    const marca = no.data.match(MARCA);
    if (!marca) continue;
    const resto = no.splitText(marca.index);
    resto.data = resto.data.slice(marca[0].length);
    const n = Number(marca[1]);
    campos[n] = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: false,
      size: Math.max(8, ...respostas[n].map(r => r.length + 2)), ariaLabel: `Lacuna ${n + 1}`,
      oninput: e => e.target.classList.remove('certo', 'errado'), onkeydown: e => { if (e.key === 'Enter') conferir(); } });
    resto.before(campos[n]);
  }

  const status = situacao(campos.length === 1 ? 'Complete a lacuna.' : 'Complete as lacunas.');
  const final = el('div');
  const ver = botao('Mostrar resposta', () => {
    campos.forEach((c, i) => { c.value = respostas[i][0]; c.classList.remove('certo', 'errado'); });
    status.textContent = 'Esta é a resposta.';
    final.replaceChildren(...[explicar(explicacao)].filter(Boolean));
  });
  ver.hidden = true;
  let resolvida = false;
  function conferir(gravar = true) {
    const valores = campos.map(c => c.value);
    if (valores.some(v => !v.trim())) { status.textContent = 'Preencha antes de conferir.'; return; }
    const certas = conferirLacunas(respostas, valores);
    campos.forEach((c, i) => { c.classList.toggle('certo', certas[i]); c.classList.toggle('errado', !certas[i]); c.ariaInvalid = String(!certas[i]); });
    const tudo = certas.every(Boolean);
    if (gravar && !resolvida) enviar(valores, tudo ? 'certo' : 'errado');
    resolvida ||= tudo;
    ver.hidden = tudo;
    status.textContent = tudo ? 'Certo!' : campos.length === 1 ? 'Ainda não. Tente outra vez.' : `Ainda não. ${certas.filter(Boolean).length} de ${certas.length} certas.`;
    final.replaceChildren(...[tudo && explicar(explicacao)].filter(Boolean));
  }
  if (Array.isArray(salva?.resposta)) {
    campos.forEach((c, i) => { c.value = salva.resposta[i] ?? ''; });
    conferir(false);
  }
  return [el('div', { className: 'pergunta lacunas' }, corpo), el('div', { className: 'botoes' }, botao('Conferir', () => conferir(), 'principal'), ver), status, final];
}

function ordenar({ pergunta: texto, passos, explicacao }, salva, enviar) {
  const certa = [...passos.keys()];
  const guardada = salva?.resposta;
  let ordem = Array.isArray(guardada) && certa.every(i => guardada.includes(i)) ? [...guardada] : ordemInicial(passos.length);
  let resolvida = salva?.resultado === 'certo';
  let conferida = Boolean(salva);
  const lista = el('ol', { className: 'opcoes' });
  const status = situacao('Use as setas para colocar na ordem certa.');
  const final = el('div');
  const conferir = botao('Conferir', () => {
    conferida = true;
    resolvida = ordem.every((p, i) => p === i);
    enviar(ordem, resolvida ? 'certo' : 'errado');
    desenhar();
  }, 'principal');
  const ver = botao('Mostrar resposta', () => {
    ordem = [...certa];
    conferida = false;
    desenhar();
    ver.hidden = true;
    status.textContent = 'Esta é a ordem certa.';
    final.replaceChildren(...[explicar(explicacao)].filter(Boolean));
  });

  function mover(i, para) {
    [ordem[i], ordem[para]] = [ordem[para], ordem[i]];
    conferida = false;
    desenhar();
    const setas = lista.children[para].querySelectorAll('button');
    (setas[para > i ? 1 : 0].disabled ? setas[para > i ? 0 : 1] : setas[para > i ? 1 : 0]).focus();
    status.textContent = `Passo movido para a posição ${para + 1}.`;
  }
  function desenhar() {
    lista.replaceChildren(...ordem.map((p, i) => {
      const seta = (nome, para, rotulo) => el('button', { type: 'button', disabled: para < 0 || para >= ordem.length,
        ariaLabel: `${rotulo}: ${passos[p]}`, onclick: () => mover(i, para) }, icone(nome));
      return el('li', { className: `passo ${conferida ? (p === i ? 'certo' : 'errado') : ''}` },
        markdown(passos[p], 'span'),
        conferida && !resolvida && el('small', {}, p === i ? 'No lugar' : 'Fora do lugar'),
        !resolvida && [seta('subir', i - 1, 'Subir'), seta('descer', i + 1, 'Descer')]);
    }));
    conferir.hidden = resolvida;
    ver.hidden = !conferida || resolvida;
    if (conferida) status.textContent = resolvida ? 'Certo! Esta é a ordem.' : 'Ainda não. Mova os passos fora do lugar.';
    final.replaceChildren(...[resolvida && explicar(explicacao)].filter(Boolean));
  }
  desenhar();
  return [pergunta(texto), lista, el('div', { className: 'botoes' }, conferir, ver), status, final];
}

function aberta(bloco, salva, enviar) {
  const rascunho = `rascunho:${bloco.id}`;
  const campo = el('textarea', { className: 'caixa', ariaLabel: 'Sua resposta', placeholder: 'Escreva com as suas palavras.', maxLength: 20000,
    value: localStorage.getItem(rascunho) ?? salva?.resposta ?? '', oninput: () => localStorage.setItem(rascunho, campo.value) });
  const status = situacao('');
  const NOMES = { certo: 'Acertei', parcial: 'Em parte', errado: 'Errei' };
  const notas = Object.entries(NOMES).map(([resultado, nome]) => {
    const b = botao(nome, () => {
      enviar(campo.value, resultado);
      localStorage.removeItem(rascunho);
      marcar(resultado);
    });
    b.dataset.resultado = resultado;
    return b;
  });
  const marcar = resultado => {
    for (const b of notas) {
      b.ariaPressed = String(b.dataset.resultado === resultado);
      b.classList.toggle('principal', b.dataset.resultado === resultado);
    }
    status.textContent = `Você marcou: ${NOMES[resultado]}.`;
  };
  const gabarito = el('div', { hidden: !salva },
    el('div', { className: 'modelo' },
      el('h3', {}, 'Resposta modelo'), markdown(bloco.modelo),
      el('h3', {}, 'Pontos essenciais'), el('ul', {}, bloco.pontos.map(p => el('li', {}, markdown(p, 'span'))))),
    el('p', { className: 'situacao' }, 'Compare com a sua. Como você foi?'),
    el('div', { className: 'botoes' }, notas),
    el('div', { className: 'botoes' }, botao('Copiar para a IA corrigir', () => copiar(pedidoParaIA(bloco, campo.value), 'Copiado. Cole em uma conversa com a IA.'))));
  const comparar = botao('Comparar resposta', () => {
    if (!campo.value.trim()) { status.textContent = 'Escreva sua resposta antes de comparar.'; return campo.focus(); }
    status.textContent = '';
    gabarito.hidden = false;
    comparar.hidden = true;
  }, 'principal');
  comparar.hidden = Boolean(salva);
  if (salva) marcar(salva.resultado);
  return [pergunta(bloco.pergunta), campo, el('div', { className: 'botoes' }, comparar), gabarito, status];
}
