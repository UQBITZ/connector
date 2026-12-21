#!/usr/bin/env node
// PreToolUse exclusivo do subagente uqbitz-diagnostico. Bash só chega à
// execução quando o comando inteiro corresponde a uma leitura documentada.
// Não interpreta shell, não consulta ambiente, rede ou disco.

const IDENTIFICADOR = '[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?';

const PERMITIDOS = [
  /^uqbitz status --json$/,
  /^uqbitz projects show --json$/,
  new RegExp(`^uqbitz projects show ${IDENTIFICADOR} --json$`),
  new RegExp(`^uqbitz diagnose --project ${IDENTIFICADOR} --json$`),
  new RegExp(`^uqbitz logs --project ${IDENTIFICADOR}$`),
  new RegExp(`^uqbitz logs ${IDENTIFICADOR}$`),
  new RegExp(`^uqbitz deployments list --project ${IDENTIFICADOR} --json$`),
];

const MOTIVO =
  'O agente de diagnóstico só pode executar as leituras documentadas da CLI uqbitz. ' +
  '/ The diagnostic agent may only run the documented read-only uqbitz CLI commands.';

function negar() {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: MOTIVO },
    }),
  );
}

function decidir(entrada) {
  let evento;
  try {
    evento = JSON.parse(entrada);
  } catch {
    negar();
    return;
  }

  const comando = evento?.tool_name === 'Bash' ? evento.tool_input?.command : undefined;
  if (
    typeof comando !== 'string' ||
    /[^\x20-\x7e]/.test(comando) ||
    !PERMITIDOS.some((permitido) => permitido.test(comando))
  ) {
    negar();
  }
}

let entrada = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (pedaco) => (entrada += pedaco));
process.stdin.on('end', () => decidir(entrada));
