/**
 * Visão da definição formal: M = (Q, Σ, Γ, δ, q0, Z0, F) e a tabela δ, tudo derivado de
 * definition.js (a mesma fonte do motor e do arquivo JFLAP). Destaca a última transição usada.
 */
import { el } from './dom.js';
import { transitionRows, displaySymbol } from '../automaton/tables.js';

export class FormalView {
  constructor(root, definition) {
    this.def = definition;
    this.rows = new Map();
    const d = definition;
    root.classList.add('formal');

    const tuple = el('div', { class: 'tuple' },
      el('div', { class: 'tuple-title' }, 'M = (Q, Σ, Γ, δ, q₀, Z₀, F)'),
      el('ul', {},
        el('li', {}, el('b', {}, 'Q'), ` = { ${d.states.map((s) => s.id).join(', ')} }`),
        el('li', {}, el('b', {}, 'Σ'), ` = { ${d.sigma.map((s) => s.symbol).join(', ')} }`),
        el('li', {}, el('b', {}, 'Γ'), ` = { ${d.gamma.map((g) => g.display).join(', ')} }`),
        el('li', {}, el('b', {}, 'q₀'), ` = ${d.initialState}`),
        el('li', {}, el('b', {}, 'Z₀'), ` = ${displaySymbol(d, d.initialStackSymbol)}`),
        el('li', {}, el('b', {}, 'F'), ` = { ${d.finalStates.join(', ')} }`)),
      el('p', { class: 'muted' }, 'Aceitação: entrada totalmente consumida e estado final. Pilha com o topo à esquerda.'));

    const states = el('table', { class: 'ftable' },
      el('thead', {}, el('tr', {}, el('th', {}, 'Estado'), el('th', {}, 'Nome'), el('th', {}, 'Função'))),
      el('tbody', {}, d.states.map((s) => el('tr', {}, el('td', {}, el('code', {}, s.id)), el('td', {}, s.label), el('td', {}, s.description)))));

    const sigma = el('table', { class: 'ftable' },
      el('thead', {}, el('tr', {}, el('th', {}, 'Σ'), el('th', {}, 'Evento no jogo'))),
      el('tbody', {}, d.sigma.map((s) => el('tr', {}, el('td', {}, el('code', {}, s.symbol)), el('td', {}, `${s.name}. ${s.event}`)))));

    const delta = el('table', { class: 'ftable delta' },
      el('thead', {}, el('tr', {}, el('th', {}, '#'), el('th', {}, 'Transição'), el('th', {}, 'Pilha'), el('th', {}, 'Ação no jogo'))),
      el('tbody', {}, transitionRows(d).map((r) => {
        const tr = el('tr', { dataset: { t: r.id } },
          el('td', {}, r.id), el('td', {}, el('code', {}, r.notation)),
          el('td', {}, el('span', { class: `op op-${r.op}` }, r.opLabel)), el('td', {}, r.action));
        this.rows.set(r.id, tr);
        return tr;
      })));

    root.append(tuple, el('h4', {}, 'Função de transição δ'), delta, el('h4', {}, 'Estados'), states, el('h4', {}, 'Alfabeto de entrada Σ'), sigma);
  }

  highlight(id) {
    this.rows.forEach((tr, tid) => tr.classList.toggle('hl', tid === id));
    if (id) this.rows.get(id)?.scrollIntoView?.({ block: 'nearest' });
  }
}
