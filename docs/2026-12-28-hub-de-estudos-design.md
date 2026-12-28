# Hub de Estudos: desenho do projeto

Data: 28/12/2026. Situação: aprovado pelo Eric em 28/12/2026. Nome provisório.

Itens marcados com **[proposta]** foram definidos pelo Claude e ainda não foram discutidos um a um. Os demais foram decididos com o Eric ou apresentados a ele durante o planejamento.

## 1. Intenção

O chat de uma IA serve para conversar, mas é improvisado para dar aula: não há exercícios clicáveis, e cada correção gasta tokens.

O hub separa os papéis. A IA escreve o curso uma vez. O hub transforma o documento em aulas, exercícios corrigidos na hora e revisão, no PC do usuário e sem gastar tokens.

Fluxo:

1. O hub exporta um manual que ensina o formato à IA.
2. O usuário entrega o manual ao ChatGPT, Claude, Grok ou outra IA e pede um curso.
3. A IA devolve um documento no formato do hub.
4. O usuário importa o documento. O hub confere e publica o curso.

## 2. Objetivos e limites

**Objetivos**

- Interface agradável e intuitiva para aprender.
- Funcionar com qualquer IA capaz de seguir o manual.
- Guardar cursos e progresso em arquivos que o usuário controla.
- Virar um repositório público no GitHub, com demonstração online.
- Ensinar o Eric durante a construção: cada fase explica o que foi feito e por quê.

**Fora da versão 1**

- IA embutida no hub.
- Contas de usuário e sincronização entre computadores.
- Executar código, vídeos e diagramas. Diagramas são o primeiro acréscimo previsto.
- Instalador de desktop.
- Busca e configurações. Os dois ícones aparecem no rascunho visual, mas saem da versão 1. **[proposta]**

**O que seria um fracasso, mesmo funcionando**

- Erro de importação que não diz o que corrigir.
- Perder progresso.
- Precisar editar o documento à mão com frequência.
- Virar um textão com botões.

## 3. Abordagens avaliadas

| Decisão | Escolha | Alternativas | Motivo |
|---|---|---|---|
| Como roda | Site local com mini servidor Node.js | Arquivo HTML único; programa de desktop | Dados em arquivos normais; dá para evoluir para desktop |
| Formato | Markdown com blocos marcados | JSON; HTML | IA escreve bem, pessoa lê, erro fica localizado e o visual é sempre do hub |
| Pergunta aberta | Autoavaliação + "copiar para a IA" | Só autoavaliação; sem perguntas abertas | Só gasta token quando o usuário quer |
| Visual | Neobrutalismo com pastas | Caderno, Bancada, Trilha | Escolha do Eric, por imagem de referência |
| Aula | Etapa por etapa | Lado a lado | Foco em uma coisa por vez |

Referência visual: `referencia-visual.html`, nesta pasta. Vale a opção "Aula 2: etapa por etapa".

## 4. O documento do curso

### Estrutura

- Cabeçalho com `formato`, `titulo`, `descricao` e `nivel`.
- `#` é módulo, `##` é aula e `---` separa etapas. **[proposta]**
- Cada exercício ocupa uma etapa própria, mesmo se a IA esquecer o `---`. **[proposta]**
- A última linha é `::: fim`. Sem ela, o hub sabe que a resposta foi cortada. **[proposta]**

### Exemplo com todos os blocos

A sintaxe detalhada abaixo é **[proposta]**.

````text
---
formato: 1
titulo: Docker do zero
descricao: Entenda e use containers no dia a dia.
nivel: iniciante
---

# Primeiros passos

## Imagem e container

Uma **imagem** é um molde. Um **container** nasce dela.

::: destaque analogia
Imagem é a forma de bolo. Container é o bolo.
:::

::: termo Imagem
Pacote pronto com o programa e tudo que ele precisa.
:::

---

Este comando cria e liga um container:

```
docker run -d nginx
```

::: quiz
Você rodou esse comando três vezes. O que existe no PC?
[ ] Três imagens e três containers
> A imagem é baixada uma vez só.
[x] Uma imagem e três containers
> O molde é um só, e cada comando criou um container.
:::

::: vf
Apagar um container apaga a imagem.
[ ] Verdadeiro
> A imagem continua guardada.
[x] Falso
> São coisas separadas.
:::

::: lacuna
docker {{run}} -d nginx
> `run` cria e liga o container.
:::

::: ordenar
Coloque os passos na ordem.
1. Baixar a imagem
2. Criar o container
3. Acessar o programa
> Sem a imagem, não há de onde criar o container.
:::

::: aberta
Explique a diferença entre imagem e container.
Resposta modelo:
A imagem é o molde. O container é a execução criada a partir dele.
Pontos essenciais:
- Imagem não roda
- Uma imagem gera vários containers
:::

::: flashcard
Frente: O que é uma imagem?
Verso: Um molde para criar containers.
:::

::: fim
````

### Regras de cada bloco

- **destaque:** tipos `dica`, `atencao` e `analogia`.
- **termo:** aparece na aula e no glossário do curso.
- **quiz:** 2 a 6 opções, exatamente uma certa, explicação em todas.
- **vf:** duas opções, uma certa, explicação nas duas.
- **lacuna:** uma ou mais lacunas; `{{a|b}}` aceita respostas alternativas. A comparação ignora maiúsculas e espaços nas pontas.
- **ordenar:** 3 a 8 passos, escritos na ordem certa.
- **aberta:** resposta modelo e pelo menos um ponto essencial.
- **flashcard:** frente e verso.

O hub embaralha as opções do quiz e os passos de ordenar, porque IAs tendem a repetir a posição da resposta certa. Dentro de blocos de código, nada é interpretado como marcação.

## 5. O manual para a IA

O botão principal copia o manual. Também dá para baixá-lo como `.md`. O manual contém:

1. O que é o hub e qual é o papel da IA.
2. Instrução para perguntar objetivo, nível e profundidade antes de escrever, caso o usuário não tenha informado.
3. As regras do formato e um exemplo completo e válido.
4. Orientação didática: etapas curtas, um conceito por vez, exercício após conceito, explicação útil também nas respostas erradas.
5. Como entregar: arquivo `.md` para baixar ou, se não for possível, um único bloco de código cercado por quatro crases. Sem isso, o chat pode formatar o texto e esconder as marcações.
6. O que fazer se o curso não couber em uma resposta: parar entre aulas e continuar quando o usuário pedir.
7. Uma lista de conferência final.

## 6. Importação e conferência

- Entrada por colagem ou escolha de arquivo, com limite de 5 MB.
- O hub remove a cerca de código externa, se ela vier junto.
- Se faltar `::: fim`, o hub oferece um campo para colar a continuação e juntar as partes.
- Cada erro mostra linha, aula, problema e correção esperada, em português.
- O botão **"Copiar pedido de correção"** gera um texto para a IA com todos os erros.
- Com erro, nada é importado. O texto colado continua na tela.
- Sem erro, uma prévia mostra módulos, aulas e exercícios antes da confirmação.
- Título repetido pergunta se é para substituir. O progresso das aulas e exercícios iguais é mantido.

## 7. Telas e comportamento

- **Início:** importar, copiar manual, continuar curso, pastas dos cursos e revisão. Sem cursos, explica os três passos e oferece o curso de exemplo.
- **Curso:** módulos, aulas, progresso e excluir curso, com confirmação.
- **Aula:** barra de etapas, Voltar e Continuar. Reabre na etapa em que parou.
- **Revisar erros:** mostra só a pergunta; a teoria fica atrás do botão "Ver aula".
- **Flashcards:** virar o cartão e marcar "lembrei" ou "não lembrei".
- **Glossário:** termos em ordem alfabética, por curso.

**Regras de aprendizagem [proposta]**

- Dá para tentar de novo até acertar, mas a primeira tentativa errada envia a pergunta à revisão.
- A pergunta sai da revisão quando é acertada lá.
- Na pergunta aberta, o usuário marca "acertei", "em parte" ou "errei". As duas últimas vão para a revisão.
- A aula termina ao chegar ao fim com todos os exercícios respondidos.
- O botão "copiar para a IA" inclui pergunta, resposta do usuário, resposta modelo, pontos essenciais e um pedido de correção.

**Visual:** borda preta grossa, sombra dura, pastas coloridas e fundo calmo na leitura. Certo e errado aparecem com texto, não só com cor. Tudo funciona pelo teclado e em telas estreitas. Textos, ícones e telas são próprios, sem copiar o app da imagem.

## 8. Parte técnica [proposta]

- Node.js 24, sem etapa de compilação e sem `npm install`: o usuário abre `iniciar.bat`. Um `iniciar.sh` atende Mac e Linux.
- HTML, CSS e JavaScript puros. A biblioteca `markdown-it` transforma Markdown em página e vai junto no projeto, assim como a fonte Hanken Grotesk, para funcionar sem internet.
- O leitor e o conferidor do formato são um módulo único, usado pela tela, pelos testes e pela demonstração.
- As telas falam com uma camada de armazenamento que tem duas versões: arquivos, pelo servidor local, e navegador, para a demonstração online.
- `dados/cursos/*.md` guarda os cursos e `dados/progresso.json`, o progresso. Backup é copiar a pasta `dados`, que fica fora do Git.
- A gravação usa arquivo temporário seguido de troca, para uma queda de energia não corromper o progresso.

**Segurança:** cursos podem vir de estranhos.

- HTML dentro do curso aparece como texto e nunca é executado.
- Imagens externas não são carregadas. Links aceitam só `http` e `https`.
- O servidor atende apenas o próprio PC e recusa pedidos vindos de outros sites.
- O hub cria os nomes dos arquivos; o documento não escolhe onde gravar.

**Testes:** leitor e conferidor testados com o recurso nativo do Node. Um teste garante que o exemplo do manual passa na própria conferência. O fluxo completo é verificado no navegador.

## 9. Fases

Cada fase termina com algo para o Eric testar, uma explicação em português simples e o painel de progresso atualizado.

1. **O contrato:** formato, leitor, conferidor e manual. Teste real em pelo menos duas IAs antes de construir as telas.
2. **O hub básico:** servidor, armazenamento, início e importação.
3. **A aula:** etapas e todos os exercícios.
4. **A revisão:** erros, flashcards e glossário.
5. **O lançamento:** curso de exemplo, demonstração online, README, licença e publicação, com autorização do Eric.

A fase 1 vem primeiro porque é a maior incerteza: se as IAs não seguirem o formato, é melhor descobrir antes de fazer as telas.

## 10. Escolhas para conferir

- Interface e palavras do formato em português na versão 1. O conteúdo do curso pode estar em qualquer idioma.
- README em inglês e português, para alcançar mais gente.
- Licença MIT, que permite usar e modificar mantendo o crédito.
- A pessoa precisa ter o Node.js instalado para usar a versão local.
