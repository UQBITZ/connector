---
description: Começa a jornada do primeiro site na UQBITZ — sessão, perguntas e cotação, parando antes de qualquer gasto.
argument-hint: "[nome do site]"
---

Comece a jornada do site na UQBITZ seguindo a skill `uqbitz-jornada` (em
sessão em inglês, a `uqbitz-journey`). Leia antes `references/jornada.md` da
skill. Nome sugerido pela pessoa: $ARGUMENTS

1. **Sessão**: rode `uqbitz status --json`. Sem sessão (`NO_SESSION`), rode
   `uqbitz login --assistant "Claude Code"`, **pare** e entregue o link (e o
   código curto) à pessoa. Só siga quando a autorização estiver concluída.
2. **Perguntas**: pergunte o que o comando pergunta — quem edita o conteúdo,
   se há login, carrinho ou dados, se já existe código. Site em código é o
   padrão; WordPress só se a pessoa pedir.
3. **Cotação**: rode a cotação, sem a flag de confirmação. Com
   `stage: needs_input`, faça as perguntas que faltam e cote de novo.

```bash
uqbitz sites create --name "<nome>" --editor dev --has-data no --has-code yes --json
```

4. **Pare na cotação.** Mostre as opções com o custo mensal de cada uma, a
   recorrência e os documentos em `requiresConsent`. Daqui em diante siga o
   protocolo cotar → revisar → confirmar da skill: a confirmação só acontece
   depois do "sim" explícito da pessoa para esta cotação, com os termos aceitos
   por ela. Este comando não confirma gasto.
