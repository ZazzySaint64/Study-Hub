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
4. Arraste o arquivo para o `conferir.bat`.
   - **"Tudo certo!":** terminou.
   - **Tem problemas:** cole o conteúdo do `-correcao.txt` na mesma conversa e salve a nova resposta como `chatgpt-2.md`.
   - **Foi cortado:** peça a continuação e salve a resposta como `chatgpt-parte2.md`.
5. Leia uma aula inteira e dê sua opinião: ensinou bem? Foi curto ou longo demais?

O pedido e o manual são iguais nas duas IAs para a comparação ser justa.

## Resultados

| | IA 1 | IA 2 |
|---|---|---|
| Nome e modelo | | |
| Data | | |
| Entregou arquivo ou bloco de código | | |
| Problemas na 1ª tentativa | | |
| Problemas após a correção | | |
| Foi cortado? | | |
| Opinião do Eric sobre a aula | | |
| Passou? | | |

**Conclusão:** aguardando o teste.
