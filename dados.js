// Guarda cursos, progresso e histórico em arquivos comuns, na pasta "dados".

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { EXERCICIOS, semAcento } from './web/blocos.js';
import { importarCurso } from './web/formato.js';

const LIMITE_HISTORICO = 500;
const LIMITE_RESPOSTA = 50_000;
const RESULTADOS = ['certo', 'parcial', 'errado'];

export class Falha extends Error {
  constructor(status, corpo) {
    super(corpo.mensagem ?? `Falha ${status}`);
    this.status = status;
    this.corpo = corpo;
  }
}

export function abrirDados(pasta) {
  const raiz = join(pasta, 'dados');
  const pastaCursos = join(raiz, 'cursos');
  const arquivoProgresso = join(raiz, 'progresso.json');

  function lerProgresso() {
    const texto = lerSeExistir(arquivoProgresso);
    if (texto !== null) {
      try {
        const p = JSON.parse(texto);
        return { historico: p.historico ?? [], estudadas: p.estudadas ?? {}, aulas: p.aulas ?? {} };
      } catch {
        renameSync(arquivoProgresso, join(raiz, `progresso-danificado-${Date.now()}.json`));
      }
    }
    return { historico: [], estudadas: {}, aulas: {} };
  }

  function gravarProgresso(progresso, acontecimento) {
    if (acontecimento) {
      progresso.historico.push({ quando: new Date().toISOString(), texto: acontecimento });
      progresso.historico = progresso.historico.slice(-LIMITE_HISTORICO);
    }
    gravar(arquivoProgresso, JSON.stringify(progresso, null, 2));
  }

  function lerCursos() {
    const cursos = [];
    const ilegiveis = [];
    for (const nome of listar(pastaCursos).filter(n => n.endsWith('.md')).sort()) {
      const { curso } = importarCurso(readFileSync(join(pastaCursos, nome), 'utf8'));
      if (curso) cursos.push({ id: nome.slice(0, -3), ...curso });
      else ilegiveis.push(nome);
    }
    return { cursos, ilegiveis };
  }

  function acharCurso(id) {
    const curso = lerCursos().cursos.find(c => c.id === id);
    if (!curso) throw new Falha(404, { mensagem: 'Este curso não existe mais.' });
    return curso;
  }

  function acharAula({ curso: id, modulo, aula: titulo }) {
    const curso = acharCurso(id);
    const aula = curso.modulos.find(m => m.titulo === modulo)?.aulas.find(a => a.titulo === titulo);
    if (!aula) throw new Falha(404, { mensagem: 'Esta aula não existe mais.' });
    return { curso, aula };
  }

  // Muda o andamento de uma aula: etapa em que parou e respostas dos exercícios.
  function gravarAndamento({ curso, modulo, aula }, mudar) {
    const progresso = lerProgresso();
    const andamento = (progresso.aulas[curso] ??= {})[chave(modulo, aula)] ??= { etapa: 0, respostas: {} };
    mudar(andamento);
    andamento.quando = new Date().toISOString();
    gravarProgresso(progresso);
    return {};
  }

  return {
    estado() {
      const { historico, estudadas, aulas } = lerProgresso();
      const { cursos, ilegiveis } = lerCursos();
      return {
        cursos: cursos.map(c => ({
          id: c.id, titulo: c.titulo, descricao: c.descricao, nivel: c.nivel,
          modulos: c.modulos.map(m => ({
            titulo: m.titulo,
            aulas: m.aulas.map(a => ({
              titulo: a.titulo, etapas: a.etapas.length,
              estudada: Boolean(estudadas[c.id]?.includes(chave(m.titulo, a.titulo))),
              aberta: aulas[c.id]?.[chave(m.titulo, a.titulo)]?.quando ?? null,
            })),
          })),
        })),
        historico: historico.toReversed(),
        ilegiveis,
      };
    },

    importar({ texto, substituir }) {
      if (typeof texto !== 'string') throw new Falha(400, { mensagem: 'Faltou o texto do curso.' });
      const { curso, erros, cortado } = importarCurso(texto);
      if (!curso) throw new Falha(422, { mensagem: 'O curso tem problemas.', erros, cortado });
      const id = criarId(curso.titulo);
      const arquivo = join(pastaCursos, `${id}.md`);
      const existe = lerSeExistir(arquivo) !== null;
      if (existe && !substituir) throw new Falha(409, { mensagem: 'Já existe um curso com este título.' });
      gravar(arquivo, texto);
      gravarProgresso(lerProgresso(), `${existe ? 'Atualizou' : 'Importou'} "${curso.titulo}"`);
      return { id };
    },

    marcar({ curso: id, modulo, aula, estudada }) {
      const { curso } = acharAula({ curso: id, modulo, aula });
      const progresso = lerProgresso();
      const outras = (progresso.estudadas[id] ?? []).filter(k => k !== chave(modulo, aula));
      progresso.estudadas[id] = estudada ? [...outras, chave(modulo, aula)] : outras;
      gravarProgresso(progresso, `${estudada ? 'Estudou' : 'Desmarcou'} "${aula}", de ${curso.titulo}`);
      return {};
    },

    /** numero é a posição da aula no curso, começando em 0. */
    abrirAula(id, numero) {
      const curso = acharCurso(id);
      const aulas = curso.modulos.flatMap(m => m.aulas.map(a => ({ modulo: m.titulo, ...a })));
      const aula = /^\d+$/.test(numero) && aulas[numero];
      if (!aula) throw new Falha(404, { mensagem: 'Esta aula não existe mais.' });
      const { etapa = 0, respostas = {} } = lerProgresso().aulas[id]?.[chave(aula.modulo, aula.titulo)] ?? {};
      return {
        curso: { id, titulo: curso.titulo }, numero: Number(numero), total: aulas.length,
        proxima: aulas[Number(numero) + 1]?.titulo ?? null,
        modulo: aula.modulo, titulo: aula.titulo,
        etapas: aula.etapas.map(e => ({ blocos: e.blocos.map(b => (EXERCICIOS.includes(b.tipo) ? { ...b, id: idExercicio(b) } : b)) })),
        etapa: Math.min(etapa, aula.etapas.length - 1), respostas,
      };
    },

    irParaEtapa({ etapa, ...onde }) {
      const { aula } = acharAula(onde);
      if (!Number.isInteger(etapa) || etapa < 0 || etapa >= aula.etapas.length) throw new Falha(400, { mensagem: 'Etapa inválida.' });
      return gravarAndamento(onde, andamento => { andamento.etapa = etapa; });
    },

    responder({ exercicio, resposta, resultado, ...onde }) {
      if (!RESULTADOS.includes(resultado) || resposta === undefined) throw new Falha(400, { mensagem: 'Resposta inválida.' });
      if (JSON.stringify(resposta).length > LIMITE_RESPOSTA) throw new Falha(413, { mensagem: 'A resposta é longa demais.' });
      const { aula } = acharAula(onde);
      if (!aula.etapas.some(e => e.blocos.some(b => EXERCICIOS.includes(b.tipo) && idExercicio(b) === exercicio)))
        throw new Falha(404, { mensagem: 'Este exercício não existe mais.' });
      return gravarAndamento(onde, ({ respostas }) => {
        // Só a primeira tentativa decide se a pergunta vai para a revisão.
        const revisar = respostas[exercicio]?.revisar ?? resultado !== 'certo';
        respostas[exercicio] = { resposta, resultado, revisar };
      });
    },

    // O progresso fica guardado: se o curso for importado de novo, ele volta.
    excluir({ curso: id }) {
      const curso = acharCurso(id);
      const lixeira = join(raiz, 'lixeira');
      mkdirSync(lixeira, { recursive: true });
      renameSync(join(pastaCursos, `${id}.md`), join(lixeira, `${id}-${Date.now()}.md`));
      gravarProgresso(lerProgresso(), `Excluiu "${curso.titulo}"`);
      return {};
    },
  };
}

const chave = (modulo, aula) => `${modulo} > ${aula}`;

// Exercícios iguais têm o mesmo código, mesmo se mudarem de linha no documento.
function idExercicio({ linha, ...conteudo }) {
  return createHash('sha256').update(JSON.stringify(conteudo)).digest('hex').slice(0, 16);
}

// O código no final evita nomes vazios, repetidos ou reservados pelo Windows.
export function criarId(titulo) {
  const nome = semAcento(titulo).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'curso';
  return `${nome}-${createHash('sha256').update(titulo.toLowerCase()).digest('hex').slice(0, 8)}`;
}

function lerSeExistir(arquivo) {
  try {
    return readFileSync(arquivo, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
}

function listar(pasta) {
  try {
    return readdirSync(pasta);
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

// Grava ao lado e troca: se faltar energia no meio, o arquivo antigo continua inteiro.
function gravar(arquivo, texto) {
  mkdirSync(dirname(arquivo), { recursive: true });
  writeFileSync(`${arquivo}.tmp`, texto);
  renameSync(`${arquivo}.tmp`, arquivo);
}
