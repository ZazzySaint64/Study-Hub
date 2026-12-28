---
formato: 1
titulo: Python Intermediário: Dados e Web
descricao: Eleve seu nível com Pandas para análise de dados e FastAPI para APIs modernas.
nivel: intermediario
---

# Análise de Dados com Pandas

## Filtragem e Transformação Vetorizada

Imagine que você recebeu uma planilha com 500 mil registros de vendas e precisa aplicar um desconto de 10% apenas nas compras acima de R$ 200 na região Sul. Fazer um loop `for` linha por linha em Python puro levaria segundos e deixaria o código verboso.

No **Pandas**, você resolve isso de uma vez usando **operações vetorizadas**, que aplicam a lógica na coluna inteira em linguagem C por baixo dos panos.

::: termo Vetorização
Técnica de aplicar uma operação a um conjunto inteiro de dados (como uma coluna) de uma só vez, sem escrever loops explícitos.
:::

::: destaque analogia
É como usar o "Localizar e Substituir" no editor de texto em vez de ler palavra por palavra e apagar manualmente.
:::

---

Para filtrar dados com múltiplas condições no Pandas, usamos os operadores bit a bit `&` (E) e `|` (OU), e **sempre** envolvemos cada condição entre parênteses.

```python
import pandas as pd

# Filtrando vendas acima de 200 na região Sul
filtro = (df["valor"] > 200) & (df["regiao"] == "Sul")
df_filtrado = df.loc[filtro].copy()

# Aplicando desconto de 10% de forma vetorizada
df_filtrado["valor_final"] = df_filtrado["valor"] * 0.9
```

::: destaque atencao
Usar `.copy()` após filtrar evita o famoso `SettingWithCopyWarning` quando você cria ou modifica colunas no novo DataFrame.
:::

::: quiz
Qual expressão filtra corretamente clientes com idade maior ou igual a 18 OU que tenham permissão especial em um DataFrame `df`?
[ ] `df[df["idade"] >= 18 or df["permissao"] == True]`
> O operador `or` do Python tenta avaliar a série inteira como um único booleano, gerando um `ValueError`. No Pandas, use `|`.
[ ] `df[df["idade"] >= 18 | df["permissao"] == True]`
> Faltam parênteses em torno de cada condição. O operador `|` tem precedência maior que `>=` e `==`.
[x] `df[(df["idade"] >= 18) | (df["permissao"] == True)]`
> Correto! Cada condição está entre parênteses e ligadas pelo operador vetorizado `|`.
:::

::: vf
No Pandas, o uso de `df.loc[linha, coluna]` é mais seguro para alterar valores do que encadear colchetes como `df[filtro]["coluna"] = valor`.
[x] Verdadeiro
> Encadear colchetes pode modificar uma cópia temporária em vez do DataFrame original. O `.loc` acessa os dados diretamente.
[ ] Falso
> O encadeamento de colchetes frequentemente causa o aviso `SettingWithCopyWarning` e falha silenciosamente em aplicar a mudança.
:::

::: lacuna
Para garantir que um DataFrame filtrado não gere avisos ao receber novas colunas, encadeamos o método `.{{copy}}()` após o filtro.
> O método `.copy()` cria um objeto independente na memória, separando o recorte do DataFrame original.
:::

::: flashcard
Frente: Por que não usar `and` e `or` ao filtrar DataFrames no Pandas?
Verso: Porque eles não funcionam com séries booleanas; no Pandas deve-se usar `&` e `|` com parênteses em cada condição.
:::

## Agregações com GroupBy e Apply

O gerente quer saber não apenas o total de vendas, mas o ticket médio, o maior pedido e a quantidade de vendas por categoria de produto.

No Pandas, o método `groupby()` segue o padrão **Split-Apply-Combine**: ele divide os dados em grupos, aplica uma função a cada grupo e combina os resultados em uma nova tabela.

```python
resumo = df.groupby("categoria").agg(
    total_vendas=("valor", "sum"),
    ticket_medio=("valor", "mean"),
    qtd_pedidos=("valor", "count")
)
```

::: termo Agregação
Processo de resumir múltiplos valores de um grupo em um único número representativo, como soma, média ou contagem.
:::

---

Quando você precisa de uma regra de negócio que não existe pronta (como classificar clientes em "Ouro", "Prata" ou "Bronze"), pode usar o `.agg()` com funções customizadas ou o método `.apply()`.

::: destaque dica
Prefira sempre funções nativas (`"sum"`, `"mean"`) ou `np.where` antes de recorrer ao `.apply(axis=1)`. O `.apply` por linha é basicamente um loop disfarçado e costuma ser mais lento em bases grandes.
:::

::: ordenar
Coloque na ordem as etapas conceituais do padrão executado pelo `groupby()` no Pandas.
1. Split (dividir os dados com base na chave escolhida)
2. Apply (calcular uma agregação ou transformação em cada grupo)
3. Combine (reunir os resultados em uma nova estrutura)
> Primeiro os registros são separados em baldes, depois cada balde é resumido e por fim tudo volta a ser uma tabela.
:::

::: quiz
Você tem um DataFrame com 2 milhões de linhas e precisa criar uma coluna que dobra o valor apenas se a coluna `ativo` for `True`. Qual abordagem é mais performática?
[ ] `df.apply(lambda row: row["valor"] * 2 if row["ativo"] else row["valor"], axis=1)`
> O `apply` com `axis=1` itera linha por linha em Python, o que é muito lento para 2 milhões de registros.
[x] `np.where(df["ativo"], df["valor"] * 2, df["valor"])`
> O `np.where` do NumPy é vetorizado e executa a condição na coluna inteira em código compilado, sendo ordens de magnitude mais rápido.
[ ] Um loop `for` usando `df.iterrows()`
> O `iterrows()` cria uma Series do Pandas para cada linha, sendo uma das formas mais lentas de iterar em um DataFrame.
:::

::: aberta
Qual a vantagem de usar `.agg(nome_coluna=("coluna", "funcao"))` em vez de chamar `.mean()` diretamente no `groupby()`?
Resposta modelo:
O `.agg()` com tuplas nomeadas permite aplicar várias estatísticas diferentes ao mesmo tempo em uma ou mais colunas e já define nomes limpos para as colunas resultantes, evitando índices multi-nível.
Pontos essenciais:
- Permite múltiplas agregações simultâneas
- Define nomes personalizados para as colunas de saída
- Evita cabeçalhos com múltiplos níveis (MultiIndex)
:::

::: flashcard
Frente: Quais são as três fases do `groupby()` no Pandas?
Verso: Split (dividir), Apply (aplicar) e Combine (combinar).
:::

# Desenvolvimento Web com FastAPI

## Rotas e Validação com Pydantic

Imagine que você está criando uma API para receber dados de novos produtos de um e-commerce. Sem validação, alguém pode enviar o preço como texto `"cem reais"` ou esquecer o nome do produto, quebrando seu banco de dados.

O **FastAPI** resolve isso combinando type hints do Python com o **Pydantic**: você define o formato esperado em uma classe e a API valida, converte os tipos e gera documentação automática.

::: termo Schema
Contrato de dados que define quais campos são obrigatórios, seus tipos e regras de validação em uma requisição ou resposta.
:::

```python
from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()

class Produto(BaseModel):
    nome: str
    preco: float = Field(gt=0, description="Preço deve ser maior que zero")
    em_estoque: bool = True

@app.post("/produtos")
def criar_produto(produto: Produto):
    return {"mensagem": "Criado", "dados": produto}
```

---

Se o cliente enviar um JSON com `preco: -10`, o FastAPI nem sequer executa a função `criar_produto`. Ele devolve automaticamente um erro HTTP `422 Unprocessable Entity` explicando exatamente qual campo falhou.

::: destaque dica
Você pode testar tudo direto no navegador acessando `/docs`. O FastAPI gera uma interface interativa do Swagger baseada nos seus modelos Pydantic.
:::

::: quiz
O que acontece se um cliente enviar um POST para `/produtos` com `{"nome": "Teclado", "preco": 150.0}` sem o campo `em_estoque`?
[ ] O FastAPI retorna erro 422 porque falta um campo obrigatório.
> O campo `em_estoque` tem um valor padrão (`True`), então ele é opcional no JSON de entrada.
[x] A requisição é aceita e `produto.em_estoque` assume o valor `True`.
> Quando um campo no `BaseModel` define um valor padrão, o Pydantic o preenche automaticamente se estiver ausente.
[ ] O Python lança um `KeyError` dentro da função `criar_produto`.
> Como o parâmetro é tipado com Pydantic, o acesso é via atributo e a validação ocorre antes da função rodar.
:::

::: lacuna
Para garantir no Pydantic que um número seja estritamente maior que zero usando `Field`, usamos o parâmetro {{gt}}=0.
> No Pydantic, `gt` significa "greater than" (maior que), enquanto `ge` significa "greater or equal" (maior ou igual).
:::

::: vf
O FastAPI exige que você escreva manualmente os blocos `if isinstance(preco, float)` dentro de cada rota para validar tipos de entrada.
[ ] Verdadeiro
> A validação manual é justamente o que o FastAPI elimina ao se integrar com o Pydantic.
[x] Falso
> O FastAPI usa as anotações de tipo e o Pydantic para validar e converter os dados antes de entrar na função da rota.
:::

::: flashcard
Frente: Qual código de status HTTP o FastAPI retorna automaticamente quando o JSON enviado não respeita o modelo Pydantic?
Verso: HTTP 422 (Unprocessable Entity).
:::

## Integração: Expondo Análises via API

Agora que você sabe processar dados com Pandas e criar rotas validadas com FastAPI, o próximo passo é juntar os dois mundos: construir um endpoint que recebe filtros da web e devolve métricas calculadas.

Ao retornar dados de um DataFrame em JSON, você precisa converter tipos do NumPy/Pandas (como `int64` ou `NaN`) para tipos nativos do Python, pois o serializador JSON padrão não conhece `NaN`.

```python
from fastapi import FastAPI, Query
import pandas as pd

app = FastAPI()

@app.get("/relatorio")
def obter_relatorio(regiao: str = Query(default="Sul")):
    df = pd.read_csv("vendas.csv")
    filtrado = df[df["regiao"] == regiao]
    
    return {
        "regiao": regiao,
        "total": float(filtrado["valor"].sum()),
        "registros": int(len(filtrado))
    }
```

::: destaque atencao
Em aplicações em produção com muitos acessos, não leia o arquivo CSV do disco a cada requisição. Carregue o DataFrame uma única vez na inicialização do servidor (ou consulte um banco de dados).
:::

---

Além de devolver totais, às vezes o front-end precisa da tabela inteira. Para isso, o método `df.to_dict(orient="records")` transforma cada linha em um dicionário Python dentro de uma lista, formato ideal para respostas JSON.

```python
# Substitui valores nulos por None antes de serializar
dados = filtrado.where(pd.notnull(filtrado), None)
return dados.to_dict(orient="records")
```

::: quiz
Qual parâmetro do método `to_dict()` transforma um DataFrame em uma lista de dicionários, onde cada dicionário representa uma linha?
[ ] `orient="index"`
> O formato `"index"` usa o índice do DataFrame como chave principal de um grande dicionário, o que é mais difícil de iterar no front-end.
[x] `orient="records"`
> Esse é o formato padrão de APIs REST: `[{"col1": val1, "col2": val2}, ...]`.
[ ] `orient="columns"`
> O formato `"columns"` agrupa os valores por coluna, não por registro.
:::

::: ordenar
Coloque na ordem o fluxo de uma requisição GET para um endpoint de relatório de dados no FastAPI.
1. O cliente envia a requisição com parâmetros de query (ex: `?regiao=Sul`)
2. O FastAPI valida os parâmetros de entrada
3. A função filtra e agrega os dados no DataFrame em memória
4. Os resultados são convertidos para tipos nativos/JSON e retornados ao cliente
> A validação ocorre na porta de entrada, seguida pelo processamento no Pandas e pela serialização na saída.
:::

::: aberta
Por que é recomendável converter o resultado de `df["valor"].sum()` com `float()` antes de retornar no dicionário de resposta do FastAPI?
Resposta modelo:
Porque o Pandas/NumPy retorna um tipo próprio (como `numpy.float64` ou `numpy.int64`). Convertê-lo para `float` ou `int` nativo do Python evita erros de serialização JSON.
Pontos essenciais:
- Pandas/NumPy usam tipos numéricos próprios
- A serialização JSON padrão espera tipos nativos do Python
- A conversão explícita evita erros de tipo na resposta
:::

::: flashcard
Frente: Por que não devemos ler um arquivo CSV grande dentro da função da rota a cada requisição?
Verso: Porque a leitura de disco repetida é lenta e gargala o servidor; o ideal é carregar os dados na inicialização ou usar um banco de dados.
:::

::: fim