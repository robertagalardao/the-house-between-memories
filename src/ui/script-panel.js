/**
 * Modo roteiro: o jogador digita uma sequência de símbolos e o MESMO motor PDA a
 * processa símbolo por símbolo (src/automaton/pda.js, via Session). Nada aqui conhece
 * a tabela δ: só entrega símbolos ao motor.
 */
import { el } from './dom.js';
import { PdaView } from './pda-view.js';
import { Session, runWord } from '../automaton/session.js';

export class ScriptPanel {
  #timer = null;

  constructor(root, { pda, definition, examples, onTransition }) {
    this.pda = pda;
    this.def = definition;
    this.examples = examples;
    this.session = new Session(pda);
    this.index = 0; // símbolos já entregues ao PDA
    this.expected = null;

    root.classList.add('script');
    this.input = el('input', {
      class: 'script-input', type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off',
      placeholder: 'ex.: qpcpbpjpJBCQf', 'aria-label': 'Sequência de símbolos',
    });
    this.input.addEventListener('input', () => this.#onEdit());
    this.msg = el('div', { class: 'script-msg' });
    this.compare = el('div', { class: 'script-compare', hidden: true });

    this.btnStep = el('button', { class: 'btn', onclick: () => this.step() }, 'Passo');
    this.btnRun = el('button', { class: 'btn primary', onclick: () => this.run() }, 'Executar tudo');
    this.btnReset = el('button', { class: 'btn', onclick: () => this.reset() }, 'Reiniciar');
    this.btnClear = el('button', { class: 'btn ghost', onclick: () => { this.input.value = ''; this.#onEdit(); this.input.focus(); } }, 'Limpar');

    const palette = el('div', { class: 'sigma-palette', 'aria-label': 'Alfabeto Σ' },
      definition.sigma.map((s) => el('button', {
        class: `sym-btn k-${s.kind}`, type: 'button', title: `${s.name}: ${s.event}`,
        onclick: () => { this.input.value += s.symbol; this.#onEdit(); this.input.focus(); },
      }, s.symbol)));

    this.viewRoot = el('div');
    this.view = new PdaView(this.viewRoot, { session: this.session, definition });
    this.view.onTransition = onTransition;

    const list = el('div', { class: 'examples' }, examples.map((ex) => el('article', { class: `example ${ex.expected}` },
      el('header', {},
        el('b', {}, `${ex.id} · ${ex.title}`),
        el('span', { class: `badge ${ex.expected}` }, ex.expected === 'accepted' ? 'aceita' : 'rejeitada')),
      el('code', { class: 'ex-word' }, ex.word),
      el('p', {}, ex.explanation),
      el('div', { class: 'ex-actions' },
        el('button', { class: 'btn small', onclick: () => this.load(ex) }, 'Carregar'),
        el('button', { class: 'btn small primary', onclick: () => { this.load(ex); this.run(); } }, 'Carregar e executar')))));

    root.append(
      el('p', { class: 'muted intro' },
        'Digite uma sequência ou use os botões de Σ. Cada símbolo é processado pelo mesmo motor PDA do modo aventura.'),
      this.input, palette,
      el('div', { class: 'btn-row' }, this.btnStep, this.btnRun, this.btnReset, this.btnClear),
      this.msg, this.compare, this.viewRoot,
      el('h4', {}, 'Exemplos prontos'), list);
    this.#refresh();
  }

  get word() { return this.input.value; }

  setWord(word) { this.input.value = word; this.#onEdit(); }

  load(example) {
    this.expected = example;
    this.input.value = example.word;
    this.#reset();
    this.#refresh();
  }

  #onEdit() {
    this.expected = null;
    this.#reset();
    this.#refresh();
  }

  #reset() {
    clearInterval(this.#timer);
    this.#timer = null;
    this.session.reset();
    this.index = 0;
    this.view.override = null;
    this.compare.hidden = true;
  }

  reset() { this.#reset(); this.#refresh(); }

  get chars() { return Array.from(this.word); }

  #validation() { return this.pda.validateWord(this.word); }

  #refresh() {
    const v = this.#validation();
    this.msg.className = 'script-msg';
    if (!v.ok) {
      this.msg.classList.add('invalid');
      this.msg.replaceChildren(
        `O símbolo `, el('code', {}, v.symbol === ' ' ? '␠' : v.symbol),
        ` (posição ${v.invalidAt}) não pertence ao alfabeto Σ. A palavra será rejeitada antes de qualquer passo.`);
    } else {
      this.msg.textContent = this.chars.length
        ? `${this.index} de ${this.chars.length} símbolos processados.`
        : 'Entrada vazia (ε): o PDA começa em q0 e q0 não é final.';
    }
    this.view.pending = this.chars.slice(this.index).join('');
    this.view.render();
  }

  /** Executa um símbolo; depois do último, o próximo passo declara o fim da entrada. */
  step() {
    const v = this.#validation();
    if (!v.ok) { this.#rejectInvalid(v); return false; }
    if (this.session.status !== 'running') return false;
    if (this.index < this.chars.length) {
      this.session.attempt(this.chars[this.index], 'strict');
      this.index += 1;
    } else {
      this.session.finish();
    }
    this.#refresh();
    this.#compareIfDone();
    return this.session.status === 'running';
  }

  run() {
    if (this.#timer) return;
    const v = this.#validation();
    if (!v.ok) { this.#rejectInvalid(v); return; }
    if (this.session.status !== 'running') this.#reset();
    this.#timer = setInterval(() => {
      const more = this.step();
      if (!more) { clearInterval(this.#timer); this.#timer = null; }
    }, 260);
  }

  #rejectInvalid(v) {
    // semântica formal: w ∉ Σ* é rejeitada sem executar nenhum passo (runWord)
    const r = runWord(this.pda, this.word);
    this.session.reset();
    this.index = 0;
    this.view.override = { text: r.rejection.message };
    this.view.pending = '';
    this.view.render();
    this.#compareIfDone(r);
  }

  #compareIfDone(precomputed = null) {
    const done = precomputed ?? (this.session.status !== 'running' ? this.session.result : null);
    if (!done || !this.expected) return;
    const ex = this.expected;
    const gotAccepted = precomputed ? precomputed.accepted : this.session.accepted;
    const gotReason = precomputed ? precomputed.rejection?.reason : this.session.rejection?.reason;
    const gotAt = precomputed ? precomputed.failedAt : this.session.rejection?.index ?? null;
    const ok = gotAccepted === (ex.expected === 'accepted') && (gotAccepted || (gotReason === ex.reason && gotAt === ex.failedAt));
    this.compare.hidden = false;
    this.compare.className = `script-compare ${ok ? 'ok' : 'diff'}`;
    this.compare.replaceChildren(
      el('b', {}, ok ? '✓ Resultado confere com o esperado' : '✗ Resultado diferente do esperado'),
      el('span', {}, ` Esperado: ${ex.expected === 'accepted' ? 'ACEITA' : 'REJEITADA'}${ex.failedAt ? ` (símbolo ${ex.failedAt})` : ''}.`));
  }
}
