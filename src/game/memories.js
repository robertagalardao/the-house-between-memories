/**
 * Pilha de lembranças — ESPELHO da pilha do PDA (decisão 1 do design).
 *
 * O PDA guarda só os TIPOS (Q, C, B, J). Aqui guardamos, em paralelo, QUAL fragmento
 * foi empilhado, para mostrar a lembrança certa na devolução. Ela só é atualizada
 * quando o PDA aplica um passo, e `matches` verifica que a sequência de tipos é
 * idêntica à pilha do PDA (um teste obrigatório).
 */
export class MemoryStack {
  #items = [];

  get items() { return [...this.#items]; }
  get size() { return this.#items.length; }
  get top() { return this.#items.at(-1) ?? null; }

  push(item) { this.#items.push(item); }
  pop() { return this.#items.pop() ?? null; }
  clear() { this.#items = []; }

  /** A sequência de tipos (topo à esquerda) mais o fundo Z0 é exatamente a pilha do PDA? */
  matches(pdaStack, bottom) {
    const types = this.#items.map((i) => i.type).reverse().join('');
    return types + bottom === pdaStack;
  }
}
