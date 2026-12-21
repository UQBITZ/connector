#!/usr/bin/env node
// PreToolUse do Claude Code (matcher Bash): comando faturável ou ação destrutiva
// da CLI `uqbitz` com --confirm responde "ask", e o "sim" humano passa pelo
// pedido de permissão, não só pela conversa. Qualquer outro caso (outro tool,
// outro comando, revisão sem --confirm, stdin inválido): sem saída e exit 0, o
// fluxo normal de permissão segue. O hook só endurece, nunca libera.
// Sem rede, sem disco, sem ambiente: lê o stdin e escreve no stdout.

// Comandos com billable && requiresConfirmation em apps/cli/cli-manifest.json.
// scripts/check-connector-plugin.ts reprova divergência.
const FATURAVEIS = ['sites create', 'resize', 'domains register', 'domains transfer-in', 'email subscribe', 'db provision'];

// Ações não faturáveis cujo contrato exige decisão humana antes da execução.
const SUGESTOES_DESTRUTIVAS = ['ai suggestions approve', 'ai suggestions reject'];

// Opções globais da CLI que consomem o token seguinte.
const GLOBAIS_COM_VALOR = ['--api-url', '--profile'];

const MOTIVO_GASTO =
  'Gasto confirmado na UQBITZ: este comando cobra e precisa do "sim" da pessoa para esta cotação. ' +
  '/ Confirmed UQBITZ spend: this command charges money and needs the person\'s "yes" for this quote.';

const MOTIVO_SUGESTAO =
  'Ação destrutiva na UQBITZ: aprovar ou rejeitar esta sugestão precisa do "sim" da pessoa para este plano e esta ação. ' +
  '/ Destructive UQBITZ action: approving or rejecting this suggestion needs the person\'s "yes" for this plan and action.';

/** Argumentos da CLI depois do binário (`uqbitz …` ou `npx @uqbitz/cli …`), ou null. */
function argumentosDaCli(segmento) {
  const tokens = segmento
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/^['"]+|['"]+$/g, ''))
    .filter(Boolean);
  let i = 0;
  while (i < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[i])) i++;
  const bin = tokens[i];
  if (bin === 'uqbitz' || bin?.endsWith('/uqbitz')) return tokens.slice(i + 1);
  if (bin !== 'npx') return null;
  i++;
  while (i < tokens.length && tokens[i].startsWith('-')) i++;
  return /^@uqbitz\/cli(@\S+)?$/.test(tokens[i] ?? '') ? tokens.slice(i + 1) : null;
}

function motivoDaConfirmacao(args) {
  let i = 0;
  while (i < args.length && args[i].startsWith('-')) i += GLOBAIS_COM_VALOR.includes(args[i]) ? 2 : 1;
  const palavras = [];
  for (const t of args.slice(i)) {
    if (!/^[a-z][a-z-]*$/.test(t)) break;
    palavras.push(t);
  }
  const confirmada = args.some((t) => t === '--confirm' || t.startsWith('--confirm='));
  if (!confirmada) return;
  const corresponde = (comando) => {
    const prefixo = comando.split(' ');
    return prefixo.every((palavra, indice) => palavras[indice] === palavra);
  };
  if (FATURAVEIS.some(corresponde)) return MOTIVO_GASTO;
  if (SUGESTOES_DESTRUTIVAS.some(corresponde)) return MOTIVO_SUGESTAO;
}

function decidir(entrada) {
  let evento;
  try {
    evento = JSON.parse(entrada);
  } catch {
    return;
  }
  const comando = evento?.tool_name === 'Bash' ? evento.tool_input?.command : undefined;
  if (typeof comando !== 'string') return;
  const motivo = comando
    .split(/&&|\|\||[;|\n]/)
    .map(argumentosDaCli)
    .map((args) => (args === null ? undefined : motivoDaConfirmacao(args)))
    .find(Boolean);
  if (!motivo) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: motivo },
    }),
  );
}

let entrada = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (pedaco) => (entrada += pedaco));
process.stdin.on('end', () => decidir(entrada));
