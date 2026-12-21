#!/usr/bin/env node
// PreToolUse do Claude Code (matcher Bash): comando faturável ou ação destrutiva
// da CLI `uqbitz` com --confirm responde "ask", e o "sim" humano passa
// pelo pedido de permissão, não só pela conversa. Sintaxe de shell que não pode
// ser classificada com segurança também responde "ask". Outro tool, comando
// direto sem confirmação obrigatória, cotação sem --confirm ou stdin inválido não produzem
// saída. O hook só endurece, nunca libera.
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

const MOTIVO_SINTAXE =
  'Este comando Bash usa sintaxe indireta ou dinâmica que pode ocultar uma ação UQBITZ sujeita a confirmação; ' +
  'revise o comando antes de permitir. / This Bash command uses indirect or dynamic syntax that can hide ' +
  'a UQBITZ action that requires confirmation; review the command before allowing it.';

// Executam outro comando, interpretam código ou alteram como o executável é
// resolvido. Sem observar o argv final, o hook não pode provar que são inócuos.
const INDIRETOS = new Set([
  '.',
  'bash',
  'bun',
  'chroot',
  'command',
  'dash',
  'deno',
  'doas',
  'env',
  'eval',
  'exec',
  'find',
  'fish',
  'make',
  'nice',
  'node',
  'nohup',
  'npm',
  'perl',
  'pnpm',
  'python',
  'python3',
  'ruby',
  'sh',
  'source',
  'stdbuf',
  'sudo',
  'su',
  'time',
  'timeout',
  'xargs',
  'yarn',
  'zsh',
]);

/**
 * Tokeniza apenas uma forma segura e explícita de shell: palavras literais,
 * aspas, escapes e operadores de lista/pipeline. Expansões, redirecionamentos,
 * agrupamentos, globbing, comentários e gramática incompleta retornam null e
 * são tratados como ambíguos pelo chamador.
 */
function comandosDiretos(fonte) {
  const comandos = [];
  let args = [];
  let palavra = '';
  let temPalavra = false;
  let aspas = null;

  const terminarPalavra = () => {
    if (!temPalavra) return;
    args.push(palavra);
    palavra = '';
    temPalavra = false;
  };
  const terminarComando = () => {
    terminarPalavra();
    if (args.length > 0) comandos.push(args);
    args = [];
  };

  for (let i = 0; i < fonte.length; i++) {
    const atual = fonte[i];

    if (aspas === "'") {
      if (atual === "'") aspas = null;
      else palavra += atual;
      continue;
    }

    if (aspas === '"') {
      if (atual === '"') {
        aspas = null;
      } else if (atual === '$' || atual === '`') {
        return null;
      } else if (atual === '\\') {
        const proximo = fonte[i + 1];
        if (proximo === undefined) return null;
        if (proximo === '\n') i++;
        else if (['$', '`', '"', '\\'].includes(proximo)) palavra += fonte[++i];
        else palavra += atual;
      } else {
        palavra += atual;
      }
      continue;
    }

    if (atual === "'" || atual === '"') {
      aspas = atual;
      temPalavra = true;
    } else if (atual === '\\') {
      const proximo = fonte[i + 1];
      if (proximo === undefined) return null;
      temPalavra = true;
      if (proximo === '\n') i++;
      else palavra += fonte[++i];
    } else if (atual === ' ' || atual === '\t' || atual === '\r') {
      terminarPalavra();
    } else if (atual === '\n' || atual === ';' || atual === '|' || atual === '&') {
      terminarComando();
      const proximo = fonte[i + 1];
      if ((atual === '&' && proximo === '&') || (atual === '|' && proximo === '|')) i++;
      else if (proximo === ';' || proximo === '|' || proximo === '&') return null;
    } else if ('$`(){}<>*?[]#!'.includes(atual)) {
      return null;
    } else {
      palavra += atual;
      temPalavra = true;
    }
  }

  if (aspas !== null) return null;
  terminarComando();
  return comandos;
}

function indiceDoBinario(args) {
  let i = 0;
  while (i < args.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(args[i])) i++;
  return i;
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

function mencionaCli(token) {
  return /(^|[^A-Za-z0-9_-])uqbitz($|[^A-Za-z0-9_-])/.test(token) || token.includes('@uqbitz/cli');
}

function mencionaConfirmacao(token) {
  return token.includes('--confirm');
}

/** Retorna o motivo do ask, ou null quando o comando direto é classificável e não exige confirmação. */
function motivoPara(args) {
  const i = indiceDoBinario(args);
  const bin = args[i];
  if (bin === undefined) return null;

  if (bin === 'uqbitz' || bin.endsWith('/uqbitz')) {
    return motivoDaConfirmacao(args.slice(i + 1)) ?? null;
  }

  if (bin === 'npx' && /^@uqbitz\/cli(@\S+)?$/.test(args[i + 1] ?? '')) {
    return motivoDaConfirmacao(args.slice(i + 2)) ?? null;
  }

  const nome = bin.split('/').pop();
  if (INDIRETOS.has(nome) || args.slice(i).some(mencionaCli) || args.slice(i + 1).some(mencionaConfirmacao)) {
    return MOTIVO_SINTAXE;
  }
  return null;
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
  const comandos = comandosDiretos(comando);
  const motivo = comandos === null ? MOTIVO_SINTAXE : comandos.map(motivoPara).find(Boolean);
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
