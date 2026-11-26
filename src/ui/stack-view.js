/**
 * Visualização da pilha: o topo fica em cima, Z₀ no fundo.
 * Mostra push (célula entra de cima) e pop (célula sai para cima).
 */
import { el } from './dom.js';
import { displaySymbol } from '../automaton/tables.js';

const GAP = 4;

export class StackView {
  #prev = null;

  constructor(root, definition) {
    this.root = root;
    this.def = definition;
    root.classList.add('stack-wrap');
    this.list = el('div', { class: 'stack' });
    root.append(this.list);
  }

  #cell(symbol, extra = '') {
    const g = this.def.gamma.find((x) => x.symbol === symbol);
    return el('div', {
      class: `cell s-${symbol} ${extra}`.trim(),
      title: g ? `${g.display}: ${g.name}` : symbol,
    }, displaySymbol(this.def, symbol));
  }

  /** @param stack string com o topo à esquerda (ex.: "QCZ") */
  render(stack) {
    const prev = this.#prev;
    this.#prev = stack;
    this.root.querySelectorAll('.ghost').forEach((g) => g.remove());
    this.list.replaceChildren();

    // DOM do fundo para o topo (a coluna é invertida por CSS, então o topo fica por cima)
    const symbols = Array.from(stack);
    const pushed = prev !== null && stack.length > prev.length ? stack.length - prev.length : 0;
    for (let i = symbols.length - 1; i >= 0; i--) {
      const isNew = i < pushed; // posições 0..pushed-1 são o topo recém-empilhado
      this.list.append(this.#cell(symbols[i], isNew ? 'in' : ''));
    }

    if (prev !== null && prev.length > stack.length) {
      const removed = Array.from(prev).slice(0, prev.length - stack.length);
      const topEl = this.list.lastElementChild;
      removed.reverse().forEach((sym, k) => {
        const ghost = this.#cell(sym, 'ghost out');
        const h = topEl.offsetHeight || 34;
        ghost.style.top = `${topEl.offsetTop - (k + 1) * (h + GAP)}px`;
        ghost.style.left = `${topEl.offsetLeft}px`;
        ghost.style.width = `${topEl.offsetWidth}px`;
        ghost.style.height = `${h}px`;
        this.root.append(ghost);
        setTimeout(() => ghost.remove(), 520);
      });
    }
  }
}
