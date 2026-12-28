// Confere um curso pelo terminal. No Windows, arraste o arquivo para o conferir.bat.

import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { EXERCICIOS } from './web/blocos.js';
import { importarCurso, pedidoDeCorrecao } from './web/formato.js';

process.exitCode = conferir(process.argv[2]);

function conferir(arquivo) {
  if (!arquivo) {
    console.log('Arraste o arquivo .md do curso para cima do conferir.bat.');
    return 1;
  }

  let texto;
  try {
    texto = readFileSync(arquivo, 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') console.log(`Não encontrei o arquivo: ${arquivo}`);
    else if (e.code === 'EISDIR') console.log('Isto é uma pasta. Arraste só o arquivo .md do curso.');
    else console.log(`Não consegui abrir o arquivo (${e.code}). Veja se ele está aberto em outro programa.`);
    return 1;
  }

  const { curso, erros, cortado } = importarCurso(texto);
  if (curso) {
    mostrarResumo(curso);
    return 0;
  }

  console.log(`O curso ainda não pode ser importado: ${contar(erros.length, 'problema', 'problemas')}.\n`);
  for (const e of erros) {
    console.log(`Linha ${e.linha}${e.aula ? ` (aula "${e.aula}")` : ''}: ${e.problema}`);
    console.log(`   ${e.correcao}\n`);
  }

  if (cortado) {
    console.log('Se a IA parou no meio, escreva para ela:');
    console.log('"Continue o curso, recomeçando pelo título da aula interrompida."');
    return 1;
  }

  const correcao = join(dirname(resolve(arquivo)), `${basename(arquivo, extname(arquivo))}-correcao.txt`);
  try {
    writeFileSync(correcao, pedidoDeCorrecao(erros));
    console.log(`Pedido de correção pronto para colar na IA:\n${correcao}`);
  } catch {
    console.log(`Não consegui gravar o arquivo de correção. Copie o texto abaixo para a IA:\n\n${pedidoDeCorrecao(erros)}`);
  }
  return 1;
}

function mostrarResumo(curso) {
  const aulas = curso.modulos.flatMap(m => m.aulas);
  const exercicios = aulas.flatMap(a => a.etapas).filter(e => EXERCICIOS.includes(e.blocos[0].tipo));
  const flashcards = aulas.flatMap(a => a.flashcards);
  console.log(`Tudo certo! "${curso.titulo}" está pronto para o hub.\n`);
  console.log([
    contar(curso.modulos.length, 'módulo', 'módulos'),
    contar(aulas.length, 'aula', 'aulas'),
    contar(exercicios.length, 'exercício', 'exercícios'),
    contar(flashcards.length, 'flashcard', 'flashcards'),
  ].join(', ') + '.\n');
  for (const modulo of curso.modulos) {
    console.log(modulo.titulo);
    for (const aula of modulo.aulas) console.log(`  - ${aula.titulo} (${contar(aula.etapas.length, 'etapa', 'etapas')})`);
  }
}

function contar(n, singular, plural) {
  return `${n} ${n === 1 ? singular : plural}`;
}
