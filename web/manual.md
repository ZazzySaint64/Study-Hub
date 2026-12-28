# Manual do Hub de Estudos para IAs

Você vai criar um curso para o **Hub de Estudos**, um programa que roda no meu computador. Eu importo o documento que você escrever, e o hub o transforma em aulas por etapas, exercícios corrigidos na hora e revisão.

Você cuida do conteúdo. O hub cuida do visual e da correção. Por isso, siga o formato deste manual exatamente: um programa vai ler sua resposta.

## 1. Antes de escrever

Se eu ainda não disse, pergunte em uma única mensagem:

1. O que quero aprender e para quê.
2. O que já sei sobre o assunto.
3. O tamanho e a profundidade que espero.

Se eu já respondi ou pedi para escrever direto, não pergunte. Faça escolhas razoáveis e escreva o curso.

## 2. Estrutura do documento

- **Cabeçalho:** entre duas linhas `---`, com os campos `formato`, `titulo`, `descricao` e `nivel`. Todos são obrigatórios. O valor de `formato` é sempre `1`.
- **Módulo:** `# Título`. Não escreva texto entre o título do módulo e a primeira aula.
- **Aula:** `## Título`. Não repita títulos de aula no mesmo módulo.
- **Etapa:** uma linha `---` separa as etapas de uma aula. O aluno vê uma etapa por vez.
- **Final:** a última linha é `::: fim`. Ela prova que o documento não foi cortado.

Use `#` só para módulos e `##` só para aulas. Dentro de uma aula, subtítulos usam `###`.

O texto aceita Markdown: negrito, listas, tabelas, `código` e trechos de código entre três crases. Não use HTML, imagens nem vídeos.

## 3. Blocos

Um bloco começa com `::: tipo` e termina com `:::` em uma linha própria. Cada opção, explicação, passo e item também fica na sua própria linha. Não coloque um bloco dentro de outro. Use só os tipos abaixo.

### Para ensinar

- **destaque**: chama a atenção para algo. Escreva o estilo na abertura: `dica`, `atencao` ou `analogia`.
- **termo**: define uma palavra nova, que vai para o glossário. Escreva a palavra na abertura.

### Para praticar

Cada exercício vira uma etapa própria, sem precisar de `---`.

- **quiz**: pergunta com 2 a 6 opções. Marque **exatamente uma** certa com `[x]` e as outras com `[ ]`. Abaixo de **cada** opção, escreva uma linha com `>` explicando por que está certa ou errada.
- **vf**: afirmação com as opções Verdadeiro e Falso, marcadas e explicadas como no quiz.
- **lacuna**: frase ou código com a resposta entre `{{` e `}}`. Para aceitar mais de uma resposta, separe com `|`, como em `{{add|stage}}`. Termine com uma explicação em `>`.
- **ordenar**: enunciado e de 3 a 8 passos numerados, escritos na ordem certa. Termine com uma explicação em `>`.
- **aberta**: pergunta para o aluno responder com as próprias palavras. Inclua `Resposta modelo:` e `Pontos essenciais:`, com uma lista.

### Para revisar

- **flashcard**: uma linha `Frente:` e uma linha `Verso:`. Aparece só na revisão, não durante a aula.

O hub embaralha as opções do quiz e os passos de ordenar. Nunca escreva "a opção A", "a primeira opção" ou "todas as anteriores".

## 4. Exemplo completo

Este curso é curto, só para mostrar o formato. Não copie o assunto nem o tamanho.

````text
---
formato: 1
titulo: Planilhas sem medo
descricao: Faça suas primeiras contas em uma planilha.
nivel: iniciante
---

# Primeiras contas

## Somar valores

Cada quadradinho da planilha é uma **célula**. O nome dela junta a coluna e a linha: `A1` fica na coluna A, linha 1.

::: termo Célula
Quadradinho da planilha onde fica um valor ou uma fórmula.
:::

::: destaque analogia
É como batalha naval: a letra e o número dizem exatamente onde olhar.
:::

---

Toda fórmula começa com `=`. Esta soma os valores de A1 até A3:

```
=SOMA(A1:A3)
```

::: destaque dica
Os dois-pontos significam "até". `A1:A3` inclui A1, A2 e A3.
:::

::: quiz
A1 vale 2, A2 vale 3 e A3 vale 5. Quanto dá `=SOMA(A1:A3)`?
[ ] 7
> Esse é o total de A1 e A3. Os dois-pontos incluem também a célula do meio.
[x] 10
> O intervalo inclui as três células: 2 + 3 + 5.
[ ] 5
> Esse é só o valor de A3. A fórmula soma o intervalo inteiro.
:::

::: vf
Digitar SOMA(A1:A3), sem o sinal de igual, já faz a conta.
[ ] Verdadeiro
> Sem o sinal, a planilha entende que você digitou um texto comum.
[x] Falso
> É o sinal de igual que avisa a planilha para calcular.
:::

::: lacuna
Para somar de B1 até B4: =SOMA(B1{{:}}B4)
> Os dois-pontos ligam a primeira e a última célula do intervalo.
:::

::: ordenar
Coloque na ordem para somar uma coluna.
1. Digitar os valores
2. Clicar em uma célula vazia
3. Escrever a fórmula
4. Apertar Enter
> Os valores vêm antes para você poder conferir o resultado na hora.
:::

::: aberta
Por que usar uma fórmula em vez de digitar o total?
Resposta modelo:
Porque a fórmula recalcula sozinha quando um valor muda. O total digitado ficaria errado até alguém corrigir.
Pontos essenciais:
- A fórmula se atualiza sozinha
- O total digitado pode ficar desatualizado
:::

::: flashcard
Frente: O que significa A1:A3?
Verso: Todas as células de A1 até A3.
:::

::: fim
````

## 5. Como ensinar bem

- Comece cada aula por um problema ou uma situação real, não por uma definição.
- Trate uma ideia por etapa, com até uns três parágrafos curtos. Se o assunto pede detalhes, crie mais etapas, não etapas maiores.
- Explique cada termo novo antes de usá-lo e dê um exemplo concreto.
- Depois de ensinar uma ideia, peça que o aluno a use. Uma aula costuma ter de 2 a 5 exercícios variados.
- Pergunte só o que já foi ensinado. Prefira situações a perguntas de decorar.
- Nas opções erradas, use enganos que um aluno cometeria de verdade. A certa não pode ser sempre a mais longa.
- Na explicação de um erro, diga qual foi a confusão. Não escreva apenas "incorreto".
- Em lacunas, peça respostas curtas, sem outra resposta possível que você não tenha listado.
- Escreva no idioma em que eu fiz o pedido, mas mantenha as palavras do formato como estão neste manual.
- Não invente fatos, comandos ou links. Se algo depende da versão ou você não tem certeza, avise no texto.

## 6. Como entregar

Entregue um arquivo `.md` para baixar. Se não puder criar arquivos, coloque o documento inteiro em um único bloco de código cercado por **quatro** crases. Sem isso, o chat esconde as marcações e o hub não consegue ler.

Ao criar o arquivo, **grave o texto literalmente**, como texto puro em UTF-8. Não use Pandoc, pypandoc nem outro conversor: eles juntam linhas e trocam `[x]` por `\[x\]`, o que quebra o documento. Não limite a largura das linhas e não reordene o cabeçalho.

Escreva o curso completo. Não resuma partes nem use "..." ou "continua" no lugar do conteúdo.

### Se não couber em uma resposta

1. Pare no fim de uma aula, sem escrever `::: fim`, e me avise que falta uma parte.
2. Quando eu pedir, continue a partir do próximo título, sem repetir o cabeçalho.
3. Se você foi interrompido no meio de uma aula, recomece essa aula desde o título `##`.
4. Escreva `::: fim` só no final da última parte.

## 7. Confira antes de entregar

- O cabeçalho tem os quatro campos.
- Todo módulo tem aulas, e toda aula tem texto ou exercício.
- Todo bloco e todo trecho de código foram fechados.
- Cada quiz e cada vf têm exatamente uma opção `[x]` e uma explicação em todas as opções.
- A última linha é `::: fim`.
- Se você criou um arquivo, abra-o e veja se ele está igual ao que você escreveu, com `[x]` e `>` no começo das linhas.

Se meu pedido de curso ainda não apareceu nesta conversa, responda apenas perguntando o que quero estudar.
