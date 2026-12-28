---
descricao: Aprenda a consumir uma API REST, interpretar respostas e
  realizar operações HTTP com Python por meio de exercícios e de um
  pequeno projeto.
formato: 1
nivel: iniciante com fundamentos de programação e HTTP
titulo: APIs na prática com Python
---

# Primeiros passos com uma API real

## O que acontece quando um programa conversa com outro

Imagine que você está criando um aplicativo de tarefas e quer buscar uma
lista de tarefas que fica em outro sistema. Em vez de acessar
diretamente o banco de dados desse sistema, seu programa faz uma
solicitação pela internet. O outro sistema recebe o pedido e devolve uma
resposta.

Essa conversa segue regras combinadas. Uma **API** é uma interface que
define como um programa pode solicitar dados ou serviços de outro
programa. Neste curso, vamos trabalhar com APIs HTTP no estilo REST,
usando Python.

::: termo API Interface que permite que sistemas diferentes se
comuniquem por meio de regras e operações definidas. :::

::: destaque analogia Pense em uma API como o atendente de um
restaurante: você faz um pedido seguindo o cardápio, o atendente leva o
pedido à cozinha e traz uma resposta. Você não precisa entrar na cozinha
nem conhecer seu funcionamento interno. :::

------------------------------------------------------------------------

Vamos usar a API de testes **JSONPlaceholder**, disponível em
`https://jsonplaceholder.typicode.com`. Ela oferece dados fictícios e
permite praticar requisições sem criar uma conta ou configurar um
servidor.

Um **endpoint** é um endereço específico da API que representa um
recurso ou uma operação. Por exemplo, `/posts` é o endpoint usado para
consultar publicações.

::: termo Endpoint Endereço de uma API que identifica o recurso ou a
operação que queremos acessar. :::

::: destaque dica Uma API pode ter muitos endpoints. Leia a documentação
para descobrir quais existem, que dados recebem e o que devolvem. :::

::: quiz
Qual endereço representa o endpoint de publicações da JSONPlaceholder?
\[ \] `https://typicode.com` \> Esse endereço não identifica o recurso
de publicações da API usada na aula. \[x\]
`https://jsonplaceholder.typicode.com/posts` \> O caminho `/posts`
identifica o recurso de publicações. \[ \]
`https://jsonplaceholder.typicode.com/users/posts` \> Esse caminho não é
o endpoint de publicações apresentado nesta aula.
:::

## Sua primeira requisição GET

Vamos fazer uma consulta simples. Primeiro, instale a biblioteca
`requests` no terminal:

``` bash
python -m pip install requests
```

Depois, crie um arquivo chamado `consulta.py`:

``` python
import requests

url = "https://jsonplaceholder.typicode.com/posts"

resposta = requests.get(url)

print(resposta.status_code)
print(resposta.json())
```

`requests.get()` envia uma requisição HTTP do tipo GET. A variável
`resposta` guarda o retorno do servidor. O método `.json()` converte o
conteúdo JSON recebido em estruturas do Python, como listas e
dicionários.

::: termo Requisição Pedido enviado por um cliente a um servidor para
consultar ou executar alguma operação. :::

::: termo JSON Formato de texto usado para representar dados
estruturados. Em Python, objetos JSON costumam virar dicionários e
listas. :::

::: destaque atencao Não confunda `resposta` com os dados diretamente.
`resposta` é um objeto da biblioteca Requests; `resposta.json()` é o
conteúdo convertido para Python. :::

------------------------------------------------------------------------

Execute o arquivo. Você deverá ver o código de status e uma lista de
publicações. Cada publicação contém campos como `userId`, `id`, `title`
e `body`.

Para visualizar apenas o título da primeira publicação, use:

``` python
dados = resposta.json()
print(dados[0]["title"])
```

A lista começa no índice `0`, por isso `dados[0]` acessa o primeiro
item. Como esse item é um dicionário, usamos `["title"]` para acessar
seu título.

::: lacuna
Para converter o corpo JSON de uma resposta Requests em dados Python,
usamos `resposta.{{json()}}`. \> O método `json()` interpreta o conteúdo
JSON recebido e retorna estruturas Python.
:::

::: aberta
Qual é a diferença entre a variável `resposta` e o resultado de
`resposta.json()`? Resposta modelo: `resposta` é o objeto de resposta
HTTP, que contém informações como status e cabeçalhos. `resposta.json()`
retorna o conteúdo JSON convertido para estruturas Python. Pontos
essenciais: - `resposta` representa a resposta HTTP. - `.json()`
converte o corpo JSON em dados Python. - Podemos acessar listas e
dicionários depois da conversão.
:::

::: flashcard
Frente: O que é um endpoint? Verso: Um endereço que identifica um
recurso ou operação da API.
:::

::: flashcard
Frente: O que `requests.get()` faz? Verso: Envia uma requisição HTTP GET
para consultar um recurso.
:::

# Entendendo as respostas

## Códigos de status

Imagine que seu programa consulta uma publicação que não existe. O
servidor precisa informar se conseguiu atender ao pedido. Para isso, a
resposta HTTP inclui um **código de status**.

Alguns códigos comuns:

  Código   Significado
  -------- -------------------------------------
  `200`    Solicitação concluída com sucesso
  `201`    Recurso criado com sucesso
  `400`    Solicitação inválida
  `401`    Autenticação necessária ou inválida
  `403`    Acesso proibido
  `404`    Recurso não encontrado
  `500`    Erro interno do servidor

::: termo Código de status Número enviado pelo servidor para indicar o
resultado de uma requisição HTTP. :::

::: destaque dica Em geral, códigos `2xx` indicam sucesso, `4xx` indicam
problemas na solicitação ou na autorização do cliente, e `5xx` indicam
falhas no servidor. :::

------------------------------------------------------------------------

Podemos verificar o status antes de tentar usar os dados:

``` python
import requests

url = "https://jsonplaceholder.typicode.com/posts/1"
resposta = requests.get(url)

if resposta.status_code == 200:
    publicacao = resposta.json()
    print(publicacao["title"])
else:
    print("A consulta falhou:", resposta.status_code)
```

O endereço `/posts/1` consulta a publicação de identificador 1. A
condição verifica se o servidor respondeu com sucesso antes de acessar o
título.

::: quiz
Seu programa recebe o status `404`. O que isso normalmente significa? \[
\] A requisição criou um recurso. \> A criação bem-sucedida costuma ser
indicada pelo status 201. \[x\] O recurso solicitado não foi encontrado.
\> O status 404 indica que o servidor não encontrou o recurso
solicitado. \[ \] A API respondeu com sucesso. \> Um sucesso comum de
consulta é indicado pelo status 200.
:::

## Parâmetros para filtrar resultados

Nem sempre queremos receber todos os dados. Podemos enviar **parâmetros
de consulta** para filtrar ou limitar o resultado. Na JSONPlaceholder,
por exemplo, podemos consultar publicações de um usuário específico.

``` python
import requests

url = "https://jsonplaceholder.typicode.com/posts"
parametros = {"userId": 1}

resposta = requests.get(url, params=parametros)
publicacoes = resposta.json()

print(publicacoes)
```

O Requests transforma o dicionário `parametros` em parte da URL, usando
a estrutura de consulta. É equivalente a acessar `/posts?userId=1`.

::: termo Parâmetro de consulta Informação enviada na URL, normalmente
depois de `?`, para filtrar, ordenar ou limitar uma consulta. :::

------------------------------------------------------------------------

Experimente trocar o valor de `userId` para `2`. A API deverá devolver
publicações associadas a esse usuário.

Também podemos enviar mais de um parâmetro:

``` python
parametros = {
    "userId": 1,
    "id": 1
}

resposta = requests.get(url, params=parametros)
```

Os nomes e valores aceitos dependem da API. Não presuma que qualquer
parâmetro funcionará: confira a documentação do serviço.

::: lacuna
Para enviar parâmetros de consulta com Requests, passamos o dicionário
pelo argumento `{{params}}` de `requests.get()`. \> O argumento `params`
monta a parte de consulta da URL a partir dos valores fornecidos.
:::

::: vf
O parâmetro `userId` funciona em qualquer API, mesmo que sua
documentação não o mencione. \[ \] Verdadeiro \> Os parâmetros aceitos
são definidos por cada API. Um parâmetro desconhecido pode ser ignorado
ou causar erro. \[x\] Falso \> Cada API define seus próprios parâmetros
e regras.
:::

## Cabeçalhos e autenticação

Algumas APIs precisam de informações adicionais para processar uma
requisição. Essas informações podem ser enviadas em **cabeçalhos HTTP**.
Um cabeçalho pode indicar o formato esperado ou enviar uma credencial de
acesso.

``` python
import requests

url = "https://jsonplaceholder.typicode.com/posts"
cabecalhos = {
    "Accept": "application/json"
}

resposta = requests.get(url, headers=cabecalhos)
print(resposta.status_code)
```

O cabeçalho `Accept` informa que o cliente prefere receber JSON. Nem
toda API exige esse cabeçalho, e cada serviço pode definir suas próprias
regras.

::: termo Cabeçalho HTTP Campo enviado junto da requisição ou resposta
para transportar informações adicionais, como formato de conteúdo e
autenticação. :::

------------------------------------------------------------------------

Em APIs protegidas, pode ser necessário enviar um **token**, uma
credencial que identifica ou autoriza o acesso. Um padrão comum é usar o
cabeçalho `Authorization`:

``` python
cabecalhos = {
    "Authorization": "Bearer SEU_TOKEN"
}

resposta = requests.get(url, headers=cabecalhos)
```

`SEU_TOKEN` é apenas um marcador: você precisaria substituí-lo por uma
credencial válida fornecida pelo serviço. A JSONPlaceholder não exige
esse token para os exemplos deste curso.

::: destaque atencao Nunca publique tokens reais em repositórios, prints
ou mensagens. Em projetos, prefira carregar segredos de variáveis de
ambiente e não os deixar escritos diretamente no código. :::

::: aberta
Por que uma API pode exigir um cabeçalho `Authorization`? Resposta
modelo: Para receber uma credencial que permita ao servidor verificar se
o cliente tem autorização para acessar determinado recurso. Pontos
essenciais: - O cabeçalho pode transportar um token. - O servidor
verifica a credencial. - O acesso depende das regras da API.
:::

# Enviando dados para uma API

## Criando um recurso com POST

Até agora, apenas consultamos dados. Mas APIs também podem receber
informações. O método HTTP **POST** é frequentemente usado para enviar
dados e criar um recurso.

Na JSONPlaceholder, podemos simular a criação de uma publicação:

``` python
import requests

url = "https://jsonplaceholder.typicode.com/posts"

nova_publicacao = {
    "title": "Aprendendo APIs",
    "body": "Minha primeira publicação enviada com Python",
    "userId": 1
}

resposta = requests.post(url, json=nova_publicacao)

print(resposta.status_code)
print(resposta.json())
```

O argumento `json` envia o dicionário como JSON no corpo da requisição.
A resposta simulada costuma trazer um identificador para o novo item.

::: termo Corpo da requisição Parte da requisição que transporta os
dados enviados ao servidor, como os campos de uma nova publicação. :::

::: destaque atencao A JSONPlaceholder simula operações de escrita. Ela
pode responder como se tivesse criado o recurso, mas não persiste a
alteração como um banco de dados real. :::

------------------------------------------------------------------------

Observe a diferença entre os dois exemplos:

-   `requests.get(url)` consulta dados.
-   `requests.post(url, json=dados)` envia dados para criação ou
    processamento.

O método correto depende do contrato da API. POST não significa
obrigatoriamente "criar" em todos os serviços; consulte a documentação.

::: quiz
Qual trecho envia o dicionário `nova_publicacao` no corpo da requisição
como JSON? \[ \] `requests.get(url, params=nova_publicacao)` \> `params`
envia valores na URL para consulta, não no corpo JSON de criação. \[x\]
`requests.post(url, json=nova_publicacao)` \> O argumento `json` envia o
dicionário como JSON no corpo da requisição POST. \[ \]
`print(nova_publicacao.json())` \> Um dicionário Python não possui esse
método; além disso, isso não envia uma requisição.
:::

## Atualizando e removendo recursos

Outros métodos HTTP comuns são PUT, PATCH e DELETE. Eles são usados,
respectivamente, para substituir um recurso, atualizar parte dele e
solicitar sua remoção.

Na JSONPlaceholder, podemos praticar essas operações:

``` python
import requests

url = "https://jsonplaceholder.typicode.com/posts/1"

dados_atualizados = {
    "id": 1,
    "title": "Título atualizado",
    "body": "Texto atualizado",
    "userId": 1
}

resposta_put = requests.put(url, json=dados_atualizados)
print(resposta_put.status_code)

alteracao_parcial = {
    "title": "Somente o título mudou"
}

resposta_patch = requests.patch(url, json=alteracao_parcial)
print(resposta_patch.status_code)

resposta_delete = requests.delete(url)
print(resposta_delete.status_code)
```

PUT costuma representar a substituição do recurso; PATCH, uma alteração
parcial; DELETE, uma solicitação de remoção. O comportamento exato
depende da implementação da API.

::: termo PUT Método HTTP normalmente usado para substituir a
representação de um recurso. :::

::: termo PATCH Método HTTP normalmente usado para atualizar
parcialmente um recurso. :::

::: termo DELETE Método HTTP usado para solicitar a remoção de um
recurso. :::

------------------------------------------------------------------------

Uma regra importante: não faça requisições de escrita em sistemas reais
sem entender o efeito. Uma chamada DELETE, por exemplo, pode remover
dados de verdade. Use ambientes de teste quando estiver aprendendo.

::: ordenar
Coloque as ações em ordem para enviar uma nova publicação com POST. 1.
Importar a biblioteca `requests` 2. Definir a URL do endpoint 3. Montar
um dicionário com os dados 4. Chamar `requests.post(url, json=dados)` 5.
Verificar o status e examinar a resposta \> Primeiro preparamos a
ferramenta, o destino e os dados; depois enviamos a requisição e
verificamos o resultado.
:::

::: flashcard
Frente: Para que serve POST? Verso: Enviar dados; é frequentemente usado
para criar recursos.
:::

::: flashcard
Frente: Qual a diferença geral entre PUT e PATCH? Verso: PUT substitui o
recurso; PATCH altera parte dele.
:::

# Um cliente de API mais confiável

## Lidando com falhas e tempo limite

Uma API pode estar fora do ar, demorar para responder ou devolver um
erro. Seu programa não deve presumir que toda requisição funcionará.

O Requests permite configurar um **timeout**, que limita quanto tempo o
programa espera pela resposta. Também podemos tratar problemas de
conexão:

``` python
import requests

url = "https://jsonplaceholder.typicode.com/posts/1"

try:
    resposta = requests.get(url, timeout=5)
    resposta.raise_for_status()
    publicacao = resposta.json()
    print(publicacao["title"])

except requests.exceptions.Timeout:
    print("A API demorou demais para responder.")

except requests.exceptions.HTTPError as erro:
    print("A API retornou um erro HTTP:", erro)

except requests.exceptions.RequestException as erro:
    print("Falha na requisição:", erro)
```

`raise_for_status()` gera uma exceção quando a resposta indica erro
HTTP, como 404 ou 500. Os blocos `except` permitem tratar diferentes
tipos de falha sem encerrar o programa inesperadamente.

::: termo Timeout Limite de tempo de espera por uma operação. Em uma
requisição HTTP, evita que o programa espere indefinidamente. :::

::: destaque dica Defina um timeout em requisições de rede. Sem ele, uma
operação pode ficar esperando por muito tempo em determinadas situações.
:::

------------------------------------------------------------------------

O tratamento de erros não substitui a verificação dos dados. Mesmo com
status de sucesso, a resposta pode não ter o campo que seu código
espera. Por isso, valide os dados antes de usá-los.

Por exemplo:

``` python
dados = resposta.json()

if "title" in dados:
    print(dados["title"])
else:
    print("A resposta não contém um título.")
```

::: vf
Se uma requisição retorna status 404, `raise_for_status()` pode gerar
uma exceção HTTP. \[x\] Verdadeiro \> `raise_for_status()` sinaliza
respostas HTTP de erro, incluindo 404. \[ \] Falso \> O método não
considera apenas erros de servidor; respostas de erro do cliente, como
404, também são sinalizadas.
:::

## Organizando o código em uma função

Quando usamos a mesma lógica várias vezes, vale a pena colocá-la em uma
função. Assim, o código fica mais fácil de reutilizar e testar.

``` python
import requests

def buscar_publicacao(publicacao_id):
    url = f"https://jsonplaceholder.typicode.com/posts/{publicacao_id}"

    try:
        resposta = requests.get(url, timeout=5)
        resposta.raise_for_status()
        return resposta.json()

    except requests.exceptions.RequestException as erro:
        print("Não foi possível consultar a API:", erro)
        return None

publicacao = buscar_publicacao(1)

if publicacao is not None:
    print(publicacao["title"])
```

A função recebe o identificador, monta a URL, consulta a API e devolve
os dados. Se ocorrer uma falha de requisição, retorna `None`, que usamos
para identificar que não há resultado disponível.

------------------------------------------------------------------------

Agora tente mudar a chamada para `buscar_publicacao(2)` e depois para
`buscar_publicacao(999999)`. Observe como o programa se comporta em cada
caso. A API de testes pode responder com um objeto vazio ou uma resposta
de erro, conforme o endpoint e a implementação.

::: lacuna
Para transformar uma resposta HTTP de erro em uma exceção no Requests,
chamamos `resposta.{{raise_for_status()}}`. \> Esse método permite
tratar erros HTTP usando blocos try/except.
:::

::: aberta
Por que é melhor colocar a consulta dentro de uma função como
`buscar_publicacao()`? Resposta modelo: Porque podemos reutilizar a
lógica passando identificadores diferentes, evitando repetir código e
facilitando a manutenção. Pontos essenciais: - A função recebe um
identificador. - A lógica de requisição fica em um único lugar. - O
resultado pode ser reutilizado pelo restante do programa.
:::

# Projeto prático: explorador de publicações

## Planejando o pequeno projeto

Agora vamos juntar o que aprendemos. Você vai criar um programa de
terminal que consulta publicações da JSONPlaceholder e permite buscar
uma publicação pelo identificador ou listar publicações de um usuário.

O programa terá duas funções principais: `buscar_publicacao(id)` e
`listar_por_usuario(user_id)`. Ambas devem consultar a API, tratar
falhas e devolver os dados para o restante do programa.

::: destaque dica Comece fazendo cada função funcionar separadamente.
Depois crie o menu do terminal. Dividir o problema em partes menores
facilita encontrar erros. :::

------------------------------------------------------------------------

A função de busca por identificador pode seguir este modelo:

``` python
import requests

BASE_URL = "https://jsonplaceholder.typicode.com"

def buscar_publicacao(publicacao_id):
    try:
        resposta = requests.get(
            f"{BASE_URL}/posts/{publicacao_id}",
            timeout=5
        )
        resposta.raise_for_status()
        return resposta.json()
    except requests.exceptions.RequestException as erro:
        print("Erro ao consultar publicação:", erro)
        return None
```

Para listar publicações por usuário, use o endpoint `/posts` e envie
`userId` pelo argumento `params`. Lembre-se de retornar
`resposta.json()` quando a consulta funcionar.

## Montando o menu

O menu deve oferecer duas opções: buscar uma publicação pelo ID ou
listar as publicações de um usuário. Para começar, você pode usar este
esqueleto:

``` python
def menu():
    print("1 - Buscar publicação por ID")
    print("2 - Listar publicações por usuário")
    print("0 - Sair")

    return input("Escolha: ")

while True:
    escolha = menu()

    if escolha == "1":
        identificador = input("ID da publicação: ")
        # Chame buscar_publicacao e mostre o título e o corpo.

    elif escolha == "2":
        usuario = input("ID do usuário: ")
        # Chame listar_por_usuario e percorra a lista.

    elif escolha == "0":
        print("Até mais!")
        break

    else:
        print("Opção inválida.")
```

Complete os trechos comentados. Converta os identificadores para inteiro
se isso fizer sentido para sua implementação e cuide de entradas
inválidas.

------------------------------------------------------------------------

Quando listar várias publicações, percorra a lista com um `for`. Cada
item é um dicionário. Você pode exibir o ID e o título de cada
publicação:

``` python
for publicacao in publicacoes:
    print(publicacao["id"], "-", publicacao["title"])
```

::: aberta
Implemente a função `listar_por_usuario(user_id)`. Ela deve consultar
`/posts` usando `params`, definir timeout, tratar erros e retornar uma
lista de publicações. Qual é a sequência de ações que sua função precisa
executar? Resposta modelo: Montar a URL, enviar uma requisição GET com
`params={"userId": user_id}` e `timeout=5`, verificar erros HTTP,
converter a resposta com `.json()` e retornar os dados. Se ocorrer uma
falha, tratar a exceção e retornar `None`. Pontos essenciais: - Usar GET
no endpoint `/posts`. - Enviar `userId` por `params`. - Definir
timeout. - Tratar erros e converter o JSON. - Retornar os dados para o
menu.
:::

## Revisão do projeto e próximos desafios

Antes de considerar o projeto pronto, teste pelo menos estes cenários:
um ID de publicação existente, um ID que não exista, um usuário com
publicações e uma entrada que não seja numérica. Verifique também se o
programa continua funcionando depois de uma falha de conexão.

Como desafio extra, acrescente uma terceira opção para criar uma
publicação com POST. Peça título e texto ao usuário, monte um dicionário
e envie-o com `requests.post(..., json=dados)`. Mostre o status e a
resposta recebida.

::: destaque atencao A JSONPlaceholder é uma API de demonstração. As
operações de criação, atualização e remoção são simuladas e não devem
ser usadas como prova de persistência de dados. :::

::: quiz
Qual conjunto de práticas torna seu cliente de API mais confiável? \[ \]
Confiar que toda resposta será válida e acessar os campos diretamente.
\> A API pode falhar ou devolver dados inesperados; isso pode causar
erros no programa. \[x\] Definir timeout, tratar exceções, verificar
status e validar os dados recebidos. \> Essas práticas ajudam a lidar
com falhas de rede, erros HTTP e respostas inesperadas. \[ \] Repetir a
mesma requisição sem limite até receber uma resposta. \> Repetições sem
controle podem sobrecarregar o serviço e deixar o programa preso.
:::

::: flashcard
Frente: Para que serve `timeout` no Requests? Verso: Limita o tempo de
espera por uma resposta da requisição.
:::

::: flashcard
Frente: O que `raise_for_status()` faz? Verso: Gera uma exceção quando a
resposta indica erro HTTP.
:::

::: flashcard
Frente: Como enviar filtros na URL com Requests? Verso: Passe um
dicionário pelo argumento `params`.
:::

::: flashcard
Frente: Como enviar um dicionário como JSON em POST? Verso: Use
`requests.post(url, json=dados)`.
:::

::: fim
