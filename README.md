# Hub de Estudos

**Peça um curso à IA. Estude no seu computador.**

O Hub de Estudos transforma um documento escrito por uma IA, como ChatGPT, Claude ou Gemini, em um curso com aulas em etapas e exercícios clicáveis. A IA escreve o curso uma vez. Depois disso, as aulas e a correção dos exercícios funcionam no seu PC, sem gastar tokens.

![Tela inicial do hub, com as pastas Aulas restantes, Importar aulas, Histórico e Exportar manual, e um curso em andamento](docs/imagens/inicio.png)

## Por que ele existe

O chat de uma IA é bom para conversar, mas é improvisado para dar aula. Não há opções clicáveis, o progresso se perde no meio da conversa e cada correção gasta tokens. O hub separa os papéis: a IA escreve, e o hub ensina.

## Instalar no Windows

1. [Baixe o projeto em .zip](https://github.com/ZazzySaint64/Study-Hub/archive/refs/heads/main.zip) e extraia a pasta inteira.
2. Abra o `instalar.bat` com dois cliques.
3. Quando ele terminar, abra o `HubDeEstudos.exe`, que aparece na mesma pasta.

> [!IMPORTANT]
> **O `instalar.bat` pode instalar o Node.js no seu computador.** O [Node.js](https://nodejs.org) é o programa gratuito que faz o hub funcionar. Se você já tem a versão 24 ou mais nova, nada é instalado. Se não tem, o instalador explica o que vai fazer e só continua se você responder `S`.

O que o `instalar.bat` faz:

- Confere se o Node.js 24 ou mais novo está no computador.
- Se faltar, pede sua permissão e instala o Node.js 24 oficial pelo winget, o instalador de programas do Windows.
- Cria o `HubDeEstudos.exe` com um compilador que já vem no Windows.

O Windows pode mostrar um aviso ao abrir o `instalar.bat`, porque ele veio da internet e não tem assinatura digital. O arquivo é um texto curto: você pode [ler o conteúdo](instalar.bat) antes de abrir.

Deixe o `HubDeEstudos.exe` dentro da pasta do projeto. Para abrir de outro lugar, crie um atalho.

## Como usar

1. **Exporte o manual.** No hub, abra **Exportar manual** e copie o texto. Ele ensina a IA a escrever no formato certo.
2. **Peça seu curso.** Cole o manual em uma conversa nova com a IA. Diga o assunto, o que você já sabe e o quanto quer se aprofundar.
3. **Importe a resposta.** Em **Importar aulas**, cole o documento ou escolha o arquivo. O hub confere tudo antes de aceitar.
4. **Estude.** Clique em **Começar curso**.

Se o documento tiver erros, o hub mostra a linha de cada um e prepara um pedido de correção para você colar na conversa com a IA. Se o curso vier cortado, ele junta as partes.

Quer só experimentar? Na primeira vez, clique em **Adicionar curso de exemplo**.

![Aula com uma pergunta de múltipla escolha respondida e a explicação da resposta certa](docs/imagens/aula.png)

## O que já funciona

- Aulas divididas em etapas, com destaques e definições de termos.
- Cinco tipos de exercício: múltipla escolha, verdadeiro ou falso, completar lacunas, colocar em ordem e pergunta aberta.
- Explicação para cada alternativa, inclusive as erradas.
- Botão para copiar uma resposta aberta e pedir a correção a uma IA. Só essa parte usa tokens, e só quando você quer.
- Aula retomada de onde você parou, aulas restantes e histórico.

**Próxima etapa:** revisão dos erros, flashcards e glossário. Os cursos já podem trazer flashcards, mas o hub ainda não os mostra.

## Seus dados

O hub funciona dentro do seu computador e não tem conta nem login. Cursos e progresso ficam na pasta `dados/`, que o Git ignora. Para fazer uma cópia de segurança, copie essa pasta.

## Para quem programa

O hub usa Node.js, HTML, CSS e JavaScript puros, sem `npm install` e sem etapa de build. A única biblioteca é o [markdown-it](https://github.com/markdown-it/markdown-it), que já vem no projeto com a [licença MIT dele](web/vendor/markdown-it.LICENSE.txt).

```sh
node servidor.js   # abre o hub sem precisar do .exe
npm test           # roda os testes
```

O hub foi feito e testado no Windows. No Linux e no macOS, `node servidor.js` tenta abrir o navegador padrão, mas isso ainda não foi testado.

| Caminho | O que tem |
| --- | --- |
| `servidor.js`, `dados.js` | Servidor local e gravação de cursos e progresso |
| `web/` | Telas, leitura do formato e correção dos exercícios |
| `web/manual.md` | Manual que ensina o formato à IA |
| `web/exemplo.md` | Curso de exemplo |
| `programa/` | Código do `HubDeEstudos.exe` |
| `testes/` | Testes automáticos |
| `docs/` | Desenho do projeto e decisões |

## Licença

[MIT](LICENSE). Você pode usar, modificar e distribuir o projeto, inclusive comercialmente, desde que mantenha o aviso de autoria e a licença.
