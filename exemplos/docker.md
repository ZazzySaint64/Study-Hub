---
formato: 1
titulo: Docker em 4 aulas
descricao: Entenda o que são imagens e containers e rode seu primeiro site em um deles.
nivel: iniciante
---

# Primeiros passos

## Imagem e container

Você já instalou um programa que funcionava no PC de outra pessoa, mas não no seu? Quase sempre falta alguma peça: uma versão, um arquivo, uma configuração.

O **Docker** resolve isso entregando o programa junto com o que ele precisa para rodar.

---

São duas ideias principais:

- **Imagem:** o pacote pronto, guardado no PC. Sozinha, ela não faz nada.
- **Container:** o programa rodando, criado a partir de uma imagem.

::: destaque analogia
A imagem é a forma de bolo. O container é o bolo. Com uma forma só, você faz vários bolos, e jogar um bolo fora não estraga a forma.
:::

::: termo Imagem
Pacote pronto com um programa e o que ele precisa para rodar. Serve de molde para containers.
:::

::: termo Container
Programa em execução, isolado do resto do PC, criado a partir de uma imagem.
:::

::: quiz
Você criou três containers a partir da mesma imagem. O que existe no PC?
[ ] Três imagens e três containers
> A imagem é reaproveitada. O Docker não guarda uma cópia dela para cada container.
[x] Uma imagem e três containers
> O molde é um só, e cada container é criado a partir dele.
[ ] Uma imagem e um container
> Cada criação gera um container novo e separado dos outros.
:::

::: vf
Se você apagar um container, a imagem dele também é apagada.
[ ] Verdadeiro
> A imagem continua guardada. Dá para criar outro container com ela.
[x] Falso
> São coisas separadas: apagar o bolo não joga a forma fora.
:::

::: flashcard
Frente: Qual é a diferença entre imagem e container?
Verso: A imagem é o molde guardado. O container é o programa rodando, criado a partir dela.
:::

## Seu primeiro container

O comando para criar e ligar um container é `docker run`. Vamos usar o **nginx**, um programa que entrega páginas de sites:

```
docker run -d --name teste nginx
```

Lendo por partes:

- `run` cria e liga o container.
- `-d` deixa o container rodando em segundo plano e libera o terminal.
- `--name teste` dá um nome ao container.
- `nginx` é a imagem usada.

::: destaque dica
Se a imagem ainda não estiver no seu PC, o Docker a baixa antes de criar o container. Por isso, a primeira vez demora mais.
:::

---

Para ver o que está rodando, use:

```
docker ps
```

Containers parados não aparecem nessa lista. Para ver todos, acrescente `-a`:

```
docker ps -a
```

::: lacuna
docker {{run}} -d --name teste nginx
> `run` cria um container novo e já o liga.
:::

::: quiz
Você rodou `docker ps` e o container não apareceu. Qual é a melhor próxima ação?
[ ] Baixar a imagem de novo
> A lista vazia não diz nada sobre a imagem. O container pode apenas estar parado.
[x] Rodar `docker ps -a`
> Com `-a`, a lista inclui os containers parados e mostra se o seu existe.
[ ] Reinstalar o Docker
> Se o comando respondeu com uma lista, o Docker está funcionando.
:::

::: flashcard
Frente: O que o `-a` faz em `docker ps -a`?
Verso: Mostra todos os containers, incluindo os parados.
:::

# Uso no dia a dia

## Abrir o site no navegador

O container da aula anterior está rodando, mas o navegador não chega até ele. Isso acontece porque o container é isolado: por padrão, suas portas não ficam abertas para o PC.

::: termo Porta
Número que identifica por onde um programa recebe conexões. Sites costumam usar a porta 80.
:::

---

Para ligar uma porta do PC a uma porta do container, use `-p`:

```
docker run -d --name site -p 8080:80 nginx
```

A ordem é sempre **PC:container**. Aqui, a porta 8080 do seu PC leva à porta 80 do container.

Agora abra `http://localhost:8080` no navegador. Deve aparecer a página de boas-vindas do nginx.

::: destaque atencao
Uma porta do PC só pode ser usada por um programa de cada vez. Se a 8080 estiver ocupada, troque o primeiro número, como em `-p 8081:80`.
:::

::: lacuna
Para abrir o site em localhost:3000, use: docker run -d -p {{3000}}:80 nginx
> O primeiro número é a porta do PC, a que você digita no navegador.
:::

::: aberta
Explique, com suas palavras, o que significa `-p 8080:80`.
Resposta modelo:
Liga a porta 8080 do meu PC à porta 80 do container. Quando acesso localhost:8080, o pedido chega ao programa que está dentro do container.
Pontos essenciais:
- O primeiro número é a porta do PC
- O segundo número é a porta do container
- Sem isso, o navegador não alcança o programa
:::

## Parar e limpar

Containers parados continuam ocupando espaço. Para encerrar um deles, são dois passos:

```
docker stop site
docker rm site
```

- `stop` desliga o container, mas ele continua existindo.
- `rm` apaga o container parado.

::: destaque atencao
O que foi gravado só dentro do container se perde quando ele é apagado. Para guardar dados importantes, existem os volumes, um bom próximo assunto.
:::

---

A imagem continua no PC. Quando nenhum container a usa mais, dá para apagá-la:

```
docker rmi nginx
```

::: ordenar
Coloque na ordem, do começo ao fim da vida de um container.
1. Criar e ligar com `docker run`
2. Desligar com `docker stop`
3. Apagar o container com `docker rm`
4. Apagar a imagem com `docker rmi`
> A imagem fica por último porque o Docker não deixa removê-la normalmente enquanto um container a usa.
:::

::: vf
Depois de `docker stop site`, o container deixa de existir.
[ ] Verdadeiro
> Ele só foi desligado. Ainda aparece em `docker ps -a`.
[x] Falso
> `stop` apenas desliga. Quem apaga é o `docker rm`.
:::

::: flashcard
Frente: Qual é a diferença entre `docker rm` e `docker rmi`?
Verso: `rm` apaga um container. `rmi` apaga uma imagem.
:::

::: fim
