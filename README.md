# UQBITZ Connector

Plugin que ensina o seu assistente de IA a colocar um site no ar na
[UQBITZ](https://uqbitz.com): hospedagem, deploy, domínio, DNS, certificado e
e-mail — pelas tools do MCP da UQBITZ ou pela CLI `uqbitz`, com cotação e
confirmação humana antes de qualquer gasto.

> O primeiro site pede uma ida ao navegador e algumas confirmações; do segundo
> em diante é conversa e push.

## Instalar

Claude Code:

```
/plugin marketplace add UQBITZ/connector
/plugin install uqbitz@uqbitz
```

Gemini CLI (o primeiro comando no terminal; o segundo dentro do Gemini CLI,
que abre o navegador para você autorizar):

```
gemini extensions install https://github.com/UQBITZ/connector
/mcp auth uqbitz
```

Kimi Code CLI (os três comandos dentro do Kimi Code CLI; o último abre o
navegador para você autorizar):

```
/plugins install https://github.com/UQBITZ/connector
/reload
/mcp-config login uqbitz
```

Outras plataformas (Agent Plugins 1.0.0): o manifesto portátil é o
`plugin.json` da raiz; as skills ficam em `skills/`.

## Dois caminhos: MCP ou CLI

A skill sabe operar a UQBITZ de duas formas, com as mesmas regras:

- **Sem terminal**, pelas tools do servidor MCP da UQBITZ conectado ao seu
  assistente. A autorização abre no seu navegador, conduzida pelo cliente MCP.
  No Claude Code, o plugin já conecta o servidor MCP da UQBITZ (`.mcp.json`):
  a autorização abre no navegador na primeira conexão.
- **Com terminal**, pela CLI `uqbitz`. Para esse caminho, instale a CLI:
  `npm install -g @uqbitz/cli` (Node ≥ 20).

O assistente escolhe sozinho: se as tools do MCP da UQBITZ estão disponíveis na
sessão, usa o MCP; se há terminal com `uqbitz` no PATH, usa a CLI.

O hook de confirmação observa comandos `Bash`. Gastos confirmados e ações
destrutivas da CLI com `--confirm` passam pelo pedido de permissão. O mesmo
vale para sintaxe indireta ou dinâmica que possa ocultar essas ações. Comandos diretos classificáveis, como cotação e leitura, seguem o
fluxo normal. Pelo MCP, a trava de gasto é o par cotação → confirmação do
próprio servidor: ele só cobra numa confirmação com o `quoteId` de uma cotação
de mesmos parâmetros, e o assistente mostra a cotação e espera o seu "sim"
antes de confirmar.

## O que tem aqui

| Caminho | O quê |
|---|---|
| `.claude-plugin/` | manifesto nativo do Claude Code e o marketplace de um plugin só |
| `plugin.json` | manifesto Agent Plugins 1.0.0 |
| `.mcp.json` | o servidor MCP remoto da UQBITZ (`https://mcp.uqbitz.com/mcp`), sem credencial: a autorização é o OAuth do próprio servidor |
| `gemini-extension.json` | manifesto da extensão do Gemini CLI, com o mesmo servidor do `.mcp.json` e sem credencial |
| `kimi.plugin.json` | manifesto do plugin do Kimi Code CLI, com o mesmo servidor do `.mcp.json`, as skills de `skills/` e sem credencial |
| `skills/uqbitz-jornada/` | a skill em pt-BR: promessa, regras, never-list, falas obrigatórias e o passo a passo pela CLI e pelo MCP |
| `skills/uqbitz-journey/` | a mesma skill em inglês, para sessões em inglês |
| `commands/` | `/uqbitz:site` (começa o primeiro site e para na cotação) e `/uqbitz:status` (sessão, projetos e pendências, só leitura) |
| `agents/` | `uqbitz-diagnostico`: subagente que só lê diagnóstico, logs e deploys e devolve estado e hipótese |
| `hooks/` | hooks do Claude Code para confirmação de gastos e ações destrutivas, e para limitar o subagente de diagnóstico a comandos de leitura |
| `cenarios/` | um cenário por comando, subagente e hook, conferido pelo gate do repositório |

## O que o assistente nunca faz

Não apaga projeto, banco, domínio ou caixa; não restaura backup por cima do
site; não cancela nem rebaixa assinatura; não vê credencial; não aceita termos
por você; não gasta sem a sua confirmação. A chave que você autoriza carrega
`read` + `write`, nunca `admin`, e você a revoga quando quiser em
Configurações → Assistentes autorizados.

## Privacidade

Telemetria mínima, coletada no servidor pela API da UQBITZ (audit e
metering): uso por tool, assistente e desfecho (cotação confirmada, abandonada,
erro), sem conteúdo do cliente. O plugin não coleta nada localmente: o hook só
lê o comando que o assistente vai rodar e não grava nem envia nada. O
connector é gratuito; você paga hospedagem, domínio e e-mail.

## Licença

[Apache License 2.0](LICENSE.md). O uso da plataforma é regido pelos Termos de
Serviço (§14): https://uqbitz.com/pt/terms
