import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDA_DEFINITION } from '../src/automaton/definition.js';
import { validateDefinition } from '../src/automaton/validator.js';
import { createPDA, classifyOp } from '../src/automaton/pda.js';

const clone = () => structuredClone(PDA_DEFINITION);

test('a definição oficial é válida', () => {
  const r = validateDefinition(PDA_DEFINITION);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

test('requisito do professor: entre 5 e 10 estados (são 6)', () => {
  assert.equal(PDA_DEFINITION.states.length, 6);
});

test('M = (Q, Σ, Γ, δ, q0, Z0, F) tem os tamanhos esperados', () => {
  assert.equal(PDA_DEFINITION.sigma.length, 10);
  assert.equal(PDA_DEFINITION.gamma.length, 5);
  assert.equal(PDA_DEFINITION.transitions.length, 17);
  assert.equal(PDA_DEFINITION.initialState, 'q0');
  assert.deepEqual([...PDA_DEFINITION.finalStates], ['qf']);
  assert.equal(PDA_DEFINITION.initialStackSymbol, 'Z');
});

test('δ é determinística e sem movimentos λ', () => {
  const keys = PDA_DEFINITION.transitions.map((t) => `${t.from}|${t.read}|${t.pop}`);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(PDA_DEFINITION.transitions.every((t) => t.read !== '' && t.pop !== ''));
});

test('Z0 nunca é desempilhado em nenhuma transição', () => {
  for (const t of PDA_DEFINITION.transitions.filter((x) => x.pop === 'Z')) {
    assert.ok(t.push.endsWith('Z'), `${t.id} remove Z0`);
  }
});

test('operações de pilha: 8 push, 4 pop, 5 manutenção', () => {
  const count = { push: 0, pop: 0, keep: 0, replace: 0 };
  PDA_DEFINITION.transitions.forEach((t) => (count[classifyOp(t)] += 1));
  assert.deepEqual(count, { push: 8, pop: 4, keep: 5, replace: 0 });
});

test('o estado final não tem transições de saída', () => {
  assert.equal(PDA_DEFINITION.transitions.filter((t) => t.from === 'qf').length, 0);
});

// --- o validador realmente barra definições erradas ---

test('validador: detecta não determinismo', () => {
  const d = clone();
  d.transitions.push({ ...d.transitions[0], id: 'tX', to: 'q1' });
  const r = validateDefinition(d);
  assert.ok(r.errors.some((e) => e.includes('não determinismo')));
  assert.throws(() => createPDA(d));
});

test('validador: detecta Z0 desempilhado', () => {
  const d = clone();
  d.transitions.find((t) => t.id === 't17').push = '';
  assert.ok(validateDefinition(d).errors.some((e) => e.includes('Z0 não pode ser desempilhado')));
});

test('validador: detecta movimento λ', () => {
  const d = clone();
  d.transitions.push({ id: 'tL', from: 'q4', read: '', pop: 'J', to: 'q4', push: '', action: 'x' });
  assert.ok(validateDefinition(d).errors.some((e) => e.includes('λ')));
});

test('validador: detecta estado inalcançável e quantidade de estados fora de 5..10', () => {
  const d = clone();
  d.states = d.states.filter((s) => s.id !== 'q4').slice(0, 4);
  const r = validateDefinition(d);
  assert.ok(r.errors.some((e) => e.includes('entre 5 e 10')));

  const d2 = clone();
  d2.states.push({ id: 'qx', label: 'X', description: 'inventado' });
  assert.ok(validateDefinition(d2).errors.some((e) => e.includes('inalcançável')));
});

test('validador: detecta símbolo fora de Σ/Γ, símbolo decorativo e transição sem ação documentada', () => {
  const d = clone();
  d.transitions[0].read = 'z';
  assert.ok(validateDefinition(d).errors.some((e) => e.includes('∉ Σ')));

  const d2 = clone();
  d2.sigma.push({ symbol: 'x', kind: 'coletar', name: 'x', event: 'x' });
  assert.ok(validateDefinition(d2).errors.some((e) => e.includes('não é usado')));

  const d3 = clone();
  d3.transitions[0].action = '';
  assert.ok(validateDefinition(d3).errors.some((e) => e.includes('ação real')));
});

test('a definição é imutável (congelada)', () => {
  assert.throws(() => {
    'use strict';
    PDA_DEFINITION.transitions[0].push = 'XX';
  });
});
