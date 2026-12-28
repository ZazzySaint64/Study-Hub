// Único ponto em que as telas buscam e gravam dados.
// A demonstração online vai trocar este arquivo por um que usa o próprio navegador.

async function pedir(caminho, corpo) {
  let resposta;
  try {
    resposta = await fetch(caminho, corpo && {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo),
    });
  } catch {
    throw Object.assign(new Error('O hub foi encerrado. Feche esta janela e abra o programa de novo.'), { status: 0 });
  }
  const json = await resposta.json();
  if (!resposta.ok) throw Object.assign(new Error(json.mensagem), { status: resposta.status });
  return json;
}

export const lerEstado = () => pedir('/api/estado');
export const importar = (texto, substituir) => pedir('/api/importar', { texto, substituir });
export const marcarAula = (curso, modulo, aula, estudada) => pedir('/api/aula', { curso, modulo, aula, estudada });
export const abrirAula = (curso, numero) => pedir(`/api/aula?${new URLSearchParams({ curso, numero })}`);
export const irParaEtapa = (onde, etapa) => pedir('/api/etapa', { ...onde, etapa });
export const responder = (onde, exercicio, resposta, resultado) => pedir('/api/resposta', { ...onde, exercicio, resposta, resultado });
export const excluirCurso = curso => pedir('/api/excluir', { curso });
export const lerTexto = async caminho => (await fetch(caminho)).text();

// Enquanto esta conexão existir, o hub continua ligado.
export const manterLigado = () => new EventSource('/api/janela');
