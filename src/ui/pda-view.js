/**
 * Visão do PDA em tempo real: estado, símbolo processado, transição, entrada, pilha,
 * histórico e resultado. A MESMA classe mostra a sessão do modo aventura e a do
 * modo roteiro: ambas vêm do mesmo motor (src/automaton/pda.js).
 */
import { el } from './dom.js';
import { StackView } from './stack-view.js';
import { displayStack, displaySymbol } from '../automaton/tables.js';
import { classifyOp } from '../automaton/pda.js';

const OP = { push: 'empilha', pop: 'desempilha', keep: 'mantém', replace: 'substitui' };

/** Une passos aplicados (e a rejeição) com as tentativas bloqueadas, em ordem cronológica. */
export function buildTimeline(session) {
  const steps = session.steps;
  const blocked = session.blocked;
  const out = [];
  for (let k = 0; k <= steps.length; k++) {
    blocked.filter((b) => b.afterStep === k).forEach((b) => out.push({ kind: 'blocked', ...b }));
    if (k < steps.length) out.push({ kind: steps[k].rejected ? 'rejected' : 'applied', step: steps[k] });
  }
  return out;
}

export class PdaView {
  /**
   * @param root       elemento onde montar a visão
   * @param opts.session     Session a exibir
   * @param opts.definition  definição formal
   */
  constructor(root, { session, definition }) {
    this.root = root;
    this.session = session;
    this.def = definition;
    this.pending = ''; // parte ainda não processada da entrada (modo roteiro)
    this.override = null; // { status, text } para resultados sem execução (ex.: símbolo ∉ Σ)
    this.onTransition = null; // callback(transitionId|null) para destacar a tabela δ

    root.classList.add('pda');
    this.statesEl = el('div', { class: 'pda-states' });
    this.symEl = el('div', { class: 'pda-sym' });
    this.transEl = el('div', { class: 'pda-trans' });
    this.inputEl = el('div', { class: 'pda-input' });
    this.stackRoot = el('div');
    this.resultEl = el('div', { class: 'pda-result' });
    this.historyEl = el('ol', { class: 'pda-history' });

    root.append(
      this.statesEl,
      el('div', { class: 'pda-main' },
        el('div', { class: 'pda-col-stack' },
          el('div', { class: 'lbl' }, 'Pilha ', el('small', {}, '(topo ↑)')),
          this.stackRoot),
        el('div', { class: 'pda-col-info' },
          el('div', { class: 'lbl' }, 'Símbolo processado'),
          this.symEl,
          this.transEl,
          el('div', { class: 'lbl' }, 'Entrada'),
          this.inputEl)),
      this.resultEl,
      el('div', { class: 'lbl' }, 'Histórico de transições'),
      this.historyEl,
    );
    this.stack = new StackView(this.stackRoot, definition);
    this.#buildStates();
    this.render();
  }

  #buildStates() {
    this.statesEl.replaceChildren();
    this.def.states.forEach((s, i) => {
      if (i > 0) this.statesEl.append(el('span', { class: 'arrow' }, '›'));
      this.statesEl.append(
        el('div', {
          class: `state-chip${this.def.finalStates.includes(s.id) ? ' final' : ''}`,
          dataset: { id: s.id },
          title: s.description,
        }, el('b', {}, s.id), el('small', {}, s.label)),
      );
    });
  }

  #transitionText(step) {
    const t = this.def.transitions.find((x) => x.id === step.transitionId);
    return `δ(${step.from}, ${step.symbol}, ${displaySymbol(this.def, step.topBefore)}) = (${step.to}, ${t.push === '' ? 'ε' : displayStack(this.def, t.push)})`;
  }

  render() {
    const s = this.session;
    const cfg = s.config;

    this.statesEl.querySelectorAll('.state-chip').forEach((c) => {
      c.classList.toggle('current', c.dataset.id === cfg.state && s.status !== 'rejected');
      c.classList.toggle('dead', s.status === 'rejected' && c.dataset.id === cfg.state);
    });

    this.stack.render(cfg.stack);

    // entrada: processada + pendente
    const processed = s.input;
    this.inputEl.replaceChildren();
    const chars = Array.from(processed);
    chars.forEach((ch, i) => {
      const last = i === chars.length - 1;
      this.inputEl.append(el('span', { class: `ch${last ? ' last' : ''}${s.status === 'rejected' && last ? ' bad' : ''}` }, ch));
    });
    if (this.pending) this.inputEl.append(el('span', { class: 'ch pending' }, this.pending));
    if (!processed && !this.pending) this.inputEl.append(el('span', { class: 'ch placeholder' }, 'ε (vazia)'));

    // último evento
    const timeline = buildTimeline(s);
    const last = timeline.at(-1) ?? null;
    this.symEl.replaceChildren();
    this.transEl.replaceChildren();
    let hl = null;
    if (!last) {
      this.symEl.append(el('span', { class: 'big none' }, '—'));
      this.transEl.append(el('div', { class: 'muted' }, 'Nenhum símbolo processado ainda. Estado inicial q0, pilha Z₀.'));
    } else if (last.kind === 'applied') {
      const st = last.step;
      this.symEl.append(el('span', { class: 'big' }, st.symbol));
      this.transEl.append(
        el('code', {}, this.#transitionText(st)),
        el('div', { class: 'op-line' },
          el('span', { class: `op op-${st.op}` }, OP[st.op]),
          ` ${st.stackBefore.length === st.stackAfter.length ? 'topo ' + displaySymbol(this.def, st.topBefore) + ' consultado' : ''}`.trimEnd()),
        el('div', { class: 'muted' }, st.description));
      hl = st.transitionId;
    } else if (last.kind === 'blocked') {
      this.symEl.append(el('span', { class: 'big blocked' }, last.symbol));
      this.transEl.append(
        el('div', { class: 'op-line' }, el('span', { class: 'op op-blocked' }, 'bloqueado')),
        el('div', { class: 'muted' }, last.message),
        el('div', { class: 'muted' }, 'O PDA permaneceu na mesma configuração.'));
    } else {
      const st = last.step;
      this.symEl.append(el('span', { class: 'big bad' }, st.symbol));
      this.transEl.append(
        el('div', { class: 'op-line' }, el('span', { class: 'op op-rejected' }, 'rejeitado')),
        el('div', { class: 'muted' }, st.description));
    }
    if (this.onTransition) this.onTransition(hl);

    // resultado
    this.resultEl.className = 'pda-result';
    this.resultEl.replaceChildren();
    if (this.override) {
      this.resultEl.classList.add('rejected');
      this.resultEl.append(el('b', {}, 'REJEITADA'), el('span', {}, this.override.text));
    } else if (s.status === 'accepted') {
      this.resultEl.classList.add('accepted');
      this.resultEl.append(el('b', {}, 'ACEITA'), el('span', {}, `Entrada consumida e estado final ${cfg.state} alcançado.`));
    } else if (s.status === 'rejected') {
      this.resultEl.classList.add('rejected');
      this.resultEl.append(el('b', {}, 'REJEITADA'), el('span', {}, s.rejection?.message ?? ''));
    } else {
      this.resultEl.classList.add('running');
      this.resultEl.append(el('b', {}, 'EM EXECUÇÃO'), el('span', {}, `Estado ${cfg.state}, pilha ${displayStack(this.def, cfg.stack)}.`));
    }

    // histórico
    this.historyEl.replaceChildren();
    if (!timeline.length) this.historyEl.append(el('li', { class: 'empty' }, 'Sem transições ainda.'));
    timeline.forEach((e) => {
      if (e.kind === 'blocked') {
        this.historyEl.append(el('li', { class: 'h-blocked' },
          el('span', { class: 'n' }, '⛔'),
          el('span', { class: 'sym' }, e.symbol),
          el('span', { class: 'txt' }, e.message)));
        return;
      }
      const st = e.step;
      if (e.kind === 'rejected') {
        this.historyEl.append(el('li', { class: 'h-rejected' },
          el('span', { class: 'n' }, st.index),
          el('span', { class: 'sym' }, st.symbol),
          el('span', { class: 'txt' }, st.description)));
        return;
      }
      const op = classifyOp(this.def.transitions.find((t) => t.id === st.transitionId));
      this.historyEl.append(el('li', { class: 'h-ok', dataset: { t: st.transitionId } },
        el('span', { class: 'n' }, st.index),
        el('span', { class: 'sym' }, st.symbol),
        el('span', { class: 'txt' }, `${st.from} → ${st.to}`),
        el('span', { class: `op op-${op}` }, OP[op]),
        el('span', { class: 'stk' }, displayStack(this.def, st.stackAfter))));
    });
    this.historyEl.scrollTop = this.historyEl.scrollHeight;
  }
}
