/**
 * Diálogo modal (texto, cartão de lembrança e confirmação) e aviso rápido (toast).
 * Enquanto um diálogo está aberto, as teclas do jogo são ignoradas.
 */
import { el } from './dom.js';

export class Dialog {
  #resolve = null;
  #mode = null; // 'info' | 'confirm'

  constructor(root) {
    this.root = root;
    this.card = el('div', { class: 'dialog-card', role: 'dialog', 'aria-modal': 'true' });
    root.append(this.card);
    root.hidden = true;
    // registrado ANTES do teclado do jogo: consome as teclas enquanto estiver aberto
    window.addEventListener('keydown', (e) => this.#onKey(e), true);
  }

  get isOpen() { return !this.root.hidden; }

  #onKey(e) {
    if (!this.isOpen) return;
    const accept = e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space';
    if (!accept && e.code !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (accept) this.#close(true);
    else this.#close(this.#mode === 'confirm' ? false : true);
  }

  #open(content) {
    this.card.replaceChildren(...content);
    this.root.hidden = false;
    return new Promise((resolve) => { this.#resolve = resolve; });
  }

  #close(value) {
    this.root.hidden = true;
    const r = this.#resolve;
    this.#resolve = null;
    if (r) r(value);
  }

  /** Texto ou cartão de lembrança. */
  show({ kicker = null, title = null, lines = [], button = 'Continuar', kind = 'note' }) {
    this.#mode = 'info';
    this.card.className = `dialog-card ${kind}`;
    return this.#open([
      kicker && el('div', { class: 'kicker' }, kicker),
      title && el('h3', {}, title),
      ...lines.map((l) => el('p', {}, l)),
      el('div', { class: 'actions' },
        el('button', { class: 'btn primary', onclick: () => this.#close(true) }, button, el('kbd', {}, 'E'))),
    ].filter(Boolean));
  }

  /** Confirmação (E/Enter confirma, Esc cancela). Resolve true/false. */
  confirm({ title, text, yes = 'Confirmar', no = 'Cancelar' }) {
    this.#mode = 'confirm';
    this.card.className = 'dialog-card confirm';
    return this.#open([
      el('h3', {}, title),
      el('p', {}, text),
      el('div', { class: 'actions' },
        el('button', { class: 'btn', onclick: () => this.#close(false) }, no, el('kbd', {}, 'Esc')),
        el('button', { class: 'btn primary', onclick: () => this.#close(true) }, yes, el('kbd', {}, 'E'))),
    ]);
  }
}

export class Toast {
  #timer = null;

  constructor(root) { this.root = root; root.hidden = true; }

  show(text, { sub = null, kind = 'info', ms = 3200 } = {}) {
    this.root.className = `toast ${kind}`;
    this.root.replaceChildren(...[el('div', { class: 'toast-main' }, text), sub ? el('div', { class: 'toast-sub' }, sub) : null].filter(Boolean));
    this.root.hidden = false;
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => { this.root.hidden = true; }, ms);
  }
}
