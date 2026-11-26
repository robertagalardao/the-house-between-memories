/**
 * Sessão de execução: acompanha UMA execução do PDA (configuração, histórico,
 * resultado). É a camada compartilhada pelo modo aventura e pelo modo roteiro.
 *
 * Dois modos de tentativa (a diferença é só o que acontece quando NÃO há transição):
 *   - 'strict' : a semântica formal. Sem transição ⇒ a execução é REJEITADA.
 *   - 'free'   : a tentativa é BLOQUEADA e a configuração do PDA não muda.
 *
 * Em ambos os modos, uma tentativa que tem transição é aplicada pelo mesmo
 * pda.step(). O modo livre nunca fabrica transições: só deixa de alimentar o PDA
 * com símbolos que ele não consegue processar.
 */
import { REASON } from './pda.js';

const MODES = ['strict', 'free'];

export class Session {
  #pda;
  #config;
  #steps;
  #blocked;
  #input;
  #status;
  #rejection;

  constructor(pda) {
    this.#pda = pda;
    this.reset();
  }

  reset() {
    this.#config = this.#pda.initialConfig();
    this.#steps = [];
    this.#blocked = [];
    this.#input = [];
    this.#status = 'running'; // 'running' | 'accepted' | 'rejected'
    this.#rejection = null;
  }

  get config() { return { ...this.#config }; }
  get steps() { return [...this.#steps]; }
  get blocked() { return [...this.#blocked]; }
  /** Símbolos entregues ao PDA (inclui o símbolo que causou rejeição, no modo estrito). */
  get input() { return this.#input.join(''); }
  get status() { return this.#status; }
  get rejection() { return this.#rejection ? { ...this.#rejection } : null; }
  get accepted() { return this.#status === 'accepted'; }

  /**
   * Tenta processar um símbolo.
   * Retorna { kind: 'applied' | 'blocked' | 'rejected' | 'ignored', ... }.
   */
  attempt(symbol, mode = 'strict') {
    if (!MODES.includes(mode)) throw new Error(`Modo desconhecido: ${mode}`);
    if (this.#status !== 'running') {
      return { kind: 'ignored', reason: 'session-finished', symbol };
    }

    const r = this.#pda.step(this.#config, symbol);

    if (r.ok) {
      const record = {
        index: this.#steps.length + 1,
        symbol,
        from: r.from,
        to: r.to,
        topBefore: r.topBefore,
        stackBefore: r.stackBefore,
        stackAfter: r.stackAfter,
        op: r.op,
        transitionId: r.transition.id,
        description: r.transition.action,
        rejected: false,
      };
      this.#steps.push(record);
      this.#input.push(symbol);
      this.#config = r.config;
      return { kind: 'applied', step: record };
    }

    if (mode === 'free') {
      const blocked = {
        symbol,
        afterStep: this.#steps.length,
        reason: r.reason,
        message: r.message,
        state: this.#config.state,
        stack: this.#config.stack,
      };
      this.#blocked.push(blocked);
      return { kind: 'blocked', ...blocked };
    }

    // modo estrito: rejeição imediata
    this.#input.push(symbol);
    this.#status = 'rejected';
    this.#rejection = {
      reason: r.reason,
      index: this.#input.length,
      symbol,
      message: r.message,
    };
    this.#steps.push({
      index: this.#steps.length + 1,
      symbol,
      from: this.#config.state,
      to: null,
      topBefore: this.#config.stack[0],
      stackBefore: this.#config.stack,
      stackAfter: this.#config.stack,
      op: null,
      transitionId: null,
      description: r.message,
      rejected: true,
    });
    return { kind: 'rejected', ...this.#rejection };
  }

  /**
   * Declara o fim da entrada. Aceita se, e somente se, a execução ainda está viva
   * e o estado atual é final (entrada consumida + estado final).
   */
  finish() {
    if (this.#status === 'running') {
      if (this.#pda.isFinalState(this.#config.state)) {
        this.#status = 'accepted';
      } else {
        this.#status = 'rejected';
        this.#rejection = {
          reason: REASON.END_IN_NON_FINAL,
          index: null,
          symbol: null,
          message: `A entrada terminou no estado ${this.#config.state}, que não é final.`,
        };
      }
    }
    return this.result;
  }

  get result() {
    return {
      status: this.#status,
      accepted: this.#status === 'accepted',
      rejection: this.rejection,
      input: this.input,
      finalConfig: this.config,
      steps: this.steps,
      blocked: this.blocked,
    };
  }
}

/**
 * Executa uma palavra completa no modo estrito: é a semântica formal
 * "w ∈ L(M)?". Palavra com símbolo ∉ Σ é recusada antes de qualquer passo.
 */
export function runWord(pda, word) {
  const session = new Session(pda);
  const v = pda.validateWord(word);
  if (!v.ok) {
    // w ∉ Σ*: rejeitada sem executar nenhum passo.
    return {
      word,
      status: 'rejected',
      accepted: false,
      rejection: {
        reason: REASON.SYMBOL_NOT_IN_SIGMA,
        index: v.invalidAt,
        symbol: v.symbol,
        message: `O símbolo "${v.symbol}" (posição ${v.invalidAt}) não pertence ao alfabeto Σ.`,
      },
      input: '',
      finalConfig: pda.initialConfig(),
      steps: [],
      blocked: [],
      failedAt: v.invalidAt,
    };
  }
  for (const ch of Array.from(word)) {
    if (session.attempt(ch, 'strict').kind === 'rejected') break;
  }
  const result = session.finish();
  return { word, ...result, failedAt: result.rejection?.index ?? null };
}
