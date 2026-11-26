/**
 * Visões textuais da definição formal (tabela de transições, resumo de M).
 * Usadas pela interface e pelo gerador de docs/transicoes.md.
 * Tudo é derivado de definition.js — nada é escrito à mão aqui.
 */
import { classifyOp } from './pda.js';

const OP_LABEL = { push: 'empilha', pop: 'desempilha', keep: 'mantém', replace: 'substitui' };

export function displaySymbol(def, symbol) {
  return def.gamma.find((g) => g.symbol === symbol)?.display ?? symbol;
}

export function displayStack(def, stack) {
  return Array.from(stack).map((s) => displaySymbol(def, s)).join('');
}

export function transitionRows(def) {
  return def.transitions.map((t) => {
    const op = classifyOp(t);
    const push = t.push === '' ? 'ε' : displayStack(def, t.push);
    return {
      id: t.id,
      from: t.from,
      read: t.read,
      pop: displaySymbol(def, t.pop),
      to: t.to,
      push,
      op,
      opLabel: OP_LABEL[op],
      notation: `δ(${t.from}, ${t.read}, ${displaySymbol(def, t.pop)}) = (${t.to}, ${push})`,
      action: t.action,
    };
  });
}

export function transitionsMarkdown(def) {
  const stateName = (id) => def.states.find((s) => s.id === id).label;
  const lines = [];
  lines.push('<!-- GERADO por tools/export.js a partir de src/automaton/definition.js. NÃO EDITE À MÃO. -->');
  lines.push('');
  lines.push(`# ${def.name} — definição formal`);
  lines.push('');
  lines.push('**M = (Q, Σ, Γ, δ, q₀, Z₀, F)**');
  lines.push('');
  lines.push(`- **Q** = { ${def.states.map((s) => s.id).join(', ')} }`);
  lines.push(`- **Σ** = { ${def.sigma.map((s) => s.symbol).join(', ')} }`);
  lines.push(`- **Γ** = { ${def.gamma.map((g) => g.display).join(', ')} }`);
  lines.push(`- **q₀** = ${def.initialState}`);
  lines.push(`- **Z₀** = ${displaySymbol(def, def.initialStackSymbol)} (caractere \`${def.initialStackSymbol}\` no JFLAP)`);
  lines.push(`- **F** = { ${def.finalStates.join(', ')} }`);
  lines.push('');
  lines.push('## Estados');
  lines.push('');
  lines.push('| Estado | Nome | Função lógica |');
  lines.push('|---|---|---|');
  def.states.forEach((s) => lines.push(`| ${s.id} | ${s.label} | ${s.description} |`));
  lines.push('');
  lines.push('## Alfabeto de entrada Σ');
  lines.push('');
  lines.push('| Símbolo | Tipo | Evento no jogo |');
  lines.push('|---|---|---|');
  def.sigma.forEach((s) => lines.push(`| \`${s.symbol}\` | ${s.kind} | ${s.name}: ${s.event} |`));
  lines.push('');
  lines.push('## Alfabeto da pilha Γ');
  lines.push('');
  lines.push('| Símbolo | Significado |');
  lines.push('|---|---|');
  def.gamma.forEach((g) => lines.push(`| ${g.display} | ${g.name}. ${g.description} |`));
  lines.push('');
  lines.push('## Função de transição δ');
  lines.push('');
  lines.push('Pilha escrita com o topo à esquerda. δ(estado, lido, topo) = (novo estado, string que substitui o topo).');
  lines.push('');
  lines.push('| # | Transição | Pilha | Ação real no jogo |');
  lines.push('|---|---|---|---|');
  transitionRows(def).forEach((r) =>
    lines.push(`| ${r.id} | ${r.notation} | ${r.opLabel} | ${r.action} |`),
  );
  lines.push('');
  lines.push(`Estados de origem/destino por nome: ${def.states.map((s) => `${s.id}=${stateName(s.id)}`).join(', ')}.`);
  lines.push('');
  lines.push('Configuração sem transição aplicável bloqueia (rejeição). Aceitação: entrada totalmente consumida em estado final.');
  lines.push('');
  return lines.join('\n');
}
