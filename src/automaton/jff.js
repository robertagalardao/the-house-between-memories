/**
 * Gerador do arquivo JFLAP (.jff) a partir da definição formal única.
 *
 * O arquivo é produzido SEMPRE a partir de definition.js (nunca editado à mão),
 * e os testes conferem que o .jff versionado é idêntico ao gerado.
 *
 * Formato (JFLAP 7.x, tipo "pda"): <state id name> + <transition from to read pop push>.
 * Campos vazios usam a forma <read/>, <pop/>, <push/> (λ). O símbolo inicial de
 * pilha do JFLAP é "Z", que é exatamente Z0 em definition.js.
 */

function esc(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const tag = (name, value) => (value === '' || value == null ? `<${name}/>` : `<${name}>${esc(value)}</${name}>`);

export function generateJff(def) {
  const idx = new Map(def.states.map((s, i) => [s.id, i]));
  const out = [];
  out.push('<?xml version="1.0" encoding="UTF-8" standalone="no"?>');
  out.push('<!--Gerado por tools/export.js a partir de src/automaton/definition.js. Não edite à mão.-->');
  out.push('<structure>');
  out.push('\t<type>pda</type>');
  out.push('\t<automaton>');
  out.push('\t\t<!--The list of states.-->');
  def.states.forEach((s, i) => {
    out.push(`\t\t<state id="${i}" name="${esc(s.id)}">`);
    out.push(`\t\t\t<x>${120 + i * 170}</x>`);
    out.push('\t\t\t<y>200.0</y>');
    out.push(`\t\t\t<label>${esc(s.label)}</label>`);
    if (s.id === def.initialState) out.push('\t\t\t<initial/>');
    if (def.finalStates.includes(s.id)) out.push('\t\t\t<final/>');
    out.push('\t\t</state>');
  });
  out.push('\t\t<!--The list of transitions.-->');
  def.transitions.forEach((t) => {
    out.push('\t\t<transition>');
    out.push(`\t\t\t<from>${idx.get(t.from)}</from>`);
    out.push(`\t\t\t<to>${idx.get(t.to)}</to>`);
    out.push(`\t\t\t${tag('read', t.read)}`);
    out.push(`\t\t\t${tag('pop', t.pop)}`);
    out.push(`\t\t\t${tag('push', t.push)}`);
    out.push('\t\t</transition>');
  });
  out.push('\t</automaton>');
  out.push('</structure>');
  return out.join('\n') + '\n';
}
