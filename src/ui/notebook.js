/**
 * Caderno de Lembranças: pistas dos puzzles (necessárias) e páginas (segredos opcionais).
 * Conjunto comum, sem ordem: NÃO é a pilha e nunca abre portas do PDA (R3′).
 */
import { el } from './dom.js';

export class Notebook {
  constructor(root, controller, roomNames) {
    this.root = root;
    this.c = controller;
    this.roomNames = roomNames;
    root.hidden = true;
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (e.code === 'Escape' || e.code === 'KeyC') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) this.close();
      }
    }, true);
  }

  get isOpen() { return !this.root.hidden; }

  toggle() { this.isOpen ? this.close() : this.open(); }
  close() { this.root.hidden = true; }

  open() {
    const pages = this.c.notebookPages();
    const clues = this.c.clueEntries();
    this.root.replaceChildren(el('div', { class: 'notebook-card', role: 'dialog', 'aria-modal': 'true' },
      el('div', { class: 'nb-head' },
        el('h3', {}, 'Caderno de Lembranças'),
        el('button', { class: 'btn', onclick: () => this.close() }, 'Fechar', el('kbd', {}, 'C'))),
      el('p', { class: 'muted' },
        'Pistas e páginas encontradas explorando a casa. Elas não alteram o PDA: só os fragmentos, empilhados e devolvidos em ordem, abrem passagens.'),
      clues.length
        ? el('div', { class: 'nb-section' },
          el('h4', { class: 'nb-title' }, 'Pistas'),
          el('div', { class: 'nb-pages' }, clues.map((p) => el('article', { class: 'nb-page clue' },
            el('div', { class: 'kicker' }, `${this.roomNames[p.room] ?? p.room} · pista`),
            el('h4', {}, p.title),
            p.lines.map((l) => el('p', {}, l))))))
        : null,
      pages.length
        ? el('div', { class: 'nb-section' }, el('h4', { class: 'nb-title' }, 'Páginas'), el('div', { class: 'nb-pages' }, pages.map((p) => el('article', { class: 'nb-page' },
          el('div', { class: 'kicker' }, this.roomNames[p.room] ?? p.room),
          el('h4', {}, p.title),
          p.lines.map((l) => el('p', {}, l))))))
        : (clues.length ? null : el('p', { class: 'empty' }, 'Nada anotado ainda. Examine os objetos (E): desenhos, bilhetes e luzes guardam pistas.')),
      el('div', { class: 'nb-count' }, `${clues.length} ${clues.length === 1 ? 'pista' : 'pistas'} · ${pages.length} ${pages.length === 1 ? 'página' : 'páginas'}`)));
    this.root.hidden = false;
  }
}
