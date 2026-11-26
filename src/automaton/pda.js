/**
 * Motor do PDA (determinístico, sem movimentos λ).
 *
 * É código PURO: não conhece canvas, DOM, teclado nem o jogo. O modo aventura e o
 * modo roteiro usam exatamente este módulo (via Session, em session.js).
 *
 * Configuração: { state: 'q0', stack: 'Z' }  — pilha como string, TOPO À ESQUERDA.
 * Relação de passo: (q, aw, Xγ) ⊢ (q', w, αγ)  se δ(q, a, X) = (q', α).
 */
import { validateDefinition } from './validator.js';

export const REASON = Object.freeze({
  SYMBOL_NOT_IN_SIGMA: 'symbol-not-in-sigma',
  NO_TRANSITION: 'no-transition',
  END_IN_NON_FINAL: 'end-in-non-final',
});

/** Classifica a operação de pilha de uma transição. */
export function classifyOp(t) {
  const push = t.push ?? '';
  if (push === '') return 'pop';
  if (push === t.pop) return 'keep';
  if (push.length > t.pop.length && push.endsWith(t.pop)) return 'push';
  return 'replace';
}

export function createPDA(definition) {
  const check = validateDefinition(definition);
  if (!check.ok) {
    throw new Error(`Definição do PDA inválida:\n - ${check.errors.join('\n - ')}`);
  }

  const sigma = new Set(definition.sigma.map((s) => s.symbol));
  const finals = new Set(definition.finalStates);
  const table = new Map(
    definition.transitions.map((t) => [`${t.from}|${t.read}|${t.pop}`, t]),
  );

  const initialConfig = () => ({
    state: definition.initialState,
    stack: definition.initialStackSymbol,
  });

  const isFinalState = (state) => finals.has(state);

  /** Verifica (sem alterar nada) se o símbolo pode ser processado na configuração. */
  function canStep(config, symbol) {
    if (!sigma.has(symbol)) {
      return {
        ok: false,
        reason: REASON.SYMBOL_NOT_IN_SIGMA,
        symbol,
        message: `O símbolo "${symbol}" não pertence ao alfabeto Σ.`,
      };
    }
    const top = config.stack[0];
    const transition = table.get(`${config.state}|${symbol}|${top}`);
    if (!transition) {
      return {
        ok: false,
        reason: REASON.NO_TRANSITION,
        symbol,
        state: config.state,
        top,
        message: `Sem transição: δ(${config.state}, ${symbol}, ${top === definition.initialStackSymbol ? 'Z₀' : top}) é indefinida.`,
      };
    }
    return { ok: true, transition };
  }

  /** Aplica um passo. Função pura: devolve a nova configuração, não altera a antiga. */
  function step(config, symbol) {
    const c = canStep(config, symbol);
    if (!c.ok) return c;
    const t = c.transition;
    const next = { state: t.to, stack: (t.push ?? '') + config.stack.slice(1) };
    return {
      ok: true,
      transition: t,
      op: classifyOp(t),
      symbol,
      from: config.state,
      to: next.state,
      topBefore: config.stack[0],
      stackBefore: config.stack,
      stackAfter: next.stack,
      config: next,
    };
  }

  /** Verifica se todos os caracteres da palavra pertencem a Σ. */
  function validateWord(word) {
    const chars = Array.from(word);
    const i = chars.findIndex((ch) => !sigma.has(ch));
    return i === -1
      ? { ok: true }
      : { ok: false, invalidAt: i + 1, symbol: chars[i] };
  }

  return Object.freeze({
    definition,
    initialConfig,
    isFinalState,
    canStep,
    step,
    validateWord,
  });
}
