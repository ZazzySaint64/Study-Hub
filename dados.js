// Guarda cursos, progresso e histórico em arquivos comuns, na pasta "dados".

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { semAcento } from './web/blocos.js';
import { importarCurso } from './web/formato.js';

const LIMITE_HISTORICO = 500;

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
        return { historico: p.historico ?? [], estudadas: p.estudadas ?? {} };
      } catch {
        renameSync(arquivoProgresso, join(raiz, `progresso-danificado-${Date.now()}.json`));
      }
    }
    return { historico: [], estudadas: {} };
  }

  function gravarProgresso(progresso, acontecimento) {
    progresso.historico.push({ quando: new Date().toISOString(), texto: acontecimento });
    progresso.historico = progresso.historico.slice(-LIMITE_HISTORICO);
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

  return {
    estado() {
      const { historico, estudadas } = lerProgresso();
      const { cursos, ilegiveis } = lerCursos();
      return {
        cursos: cursos.map(c => ({
          id: c.id, titulo: c.titulo, descricao: c.descricao, nivel: c.nivel,
          modulos: c.modulos.map(m => ({
            titulo: m.titulo,
            aulas: m.aulas.map(a => ({
              titulo: a.titulo, etapas: a.etapas.length,
              estudada: Boolean(estudadas[c.id]?.includes(chave(m.titulo, a.titulo))),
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
      const curso = acharCurso(id);
      if (!curso.modulos.some(m => m.titulo === modulo && m.aulas.some(a => a.titulo === aula)))
        throw new Falha(404, { mensagem: 'Esta aula não existe mais.' });
      const progresso = lerProgresso();
      const outras = (progresso.estudadas[id] ?? []).filter(k => k !== chave(modulo, aula));
      progresso.estudadas[id] = estudada ? [...outras, chave(modulo, aula)] : outras;
      gravarProgresso(progresso, `${estudada ? 'Estudou' : 'Desmarcou'} "${aula}", de ${curso.titulo}`);
      return {};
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
