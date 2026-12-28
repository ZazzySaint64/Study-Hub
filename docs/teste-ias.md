# Teste do manual com IAs reais

**Pergunta do teste:** uma IA que nunca viu o hub consegue escrever um curso válido só com o manual?

**Critério, definido antes do resultado:** a fase 1 passa se duas IAs diferentes gerarem um curso válido na primeira tentativa ou após uma única correção.

## Como fazer

Repita com cada IA, sempre em uma **conversa nova**.

1. Anexe o arquivo `web/manual.md`. Se a IA não aceitar anexos, abra o arquivo, copie tudo e cole.
2. Na mesma mensagem, escreva exatamente:

   > Siga o manual. Quero um curso de Git para iniciante, com 2 módulos e 3 aulas em cada. Pode escrever direto, sem me fazer perguntas.

3. Salve a resposta na pasta `testes-ia`, com o nome da IA, como `chatgpt.md`.
   - Se ela criou um arquivo, baixe e renomeie.
   - Se respondeu em um bloco de código, use o botão de copiar do bloco, cole no Bloco de Notas e salve. No campo "Tipo", escolha "Todos os arquivos".
   - Não corrija nada à mão: os erros também são resultado.
4. Abra o `HubDeEstudos.exe`, entre em **Importar aulas** e escolha o arquivo.
   - **"Tudo certo!":** terminou.
   - **Tem problemas:** use **Copiar pedido de correção**, cole na mesma conversa e salve a nova resposta como `chatgpt-2.md`.
   - **Foi cortado:** peça a continuação e cole a resposta no campo que aparece.
5. Leia uma aula inteira e dê sua opinião: ensinou bem? Foi curto ou longo demais?

O pedido e o manual são iguais nas duas IAs para a comparação ser justa.

## Resultados da rodada 1, em 28/12/2026

| | ChatGPT | Gemini |
|---|---|---|
| Modelo | não informado | não informado |
| Assunto pedido | APIs com Python | Python intermediário |
| Problemas na 1ª tentativa | 48 mensagens, uma só causa | nenhum |
| Problemas após a correção | ainda não testado | não precisou |
| Foi cortado? | não | não |
| Opinião do Eric sobre a aula | pendente | pendente |
| Passou? | **pendente** | **sim** |

Os assuntos foram diferentes entre si e do pedido combinado. Isso não invalida o resultado do formato, mas impede comparar a qualidade das duas IAs.

**Causa no ChatGPT:** o arquivo tem marcas típicas do conversor Pandoc: linhas quebradas em 72 colunas, cabeçalho em ordem alfabética e `[x]` trocado por `\[x\]`. O curso pode ter sido escrito certo e estragado ao gerar o arquivo.

**Mudanças feitas:**

- O manual agora proíbe conversores e pede para conferir o arquivo criado.
- O conferidor reconhece esse caso e mostra um erro com a causa, em vez de 48.

**Conclusão:** falta repetir o ChatGPT em uma conversa nova, com o manual atualizado.
