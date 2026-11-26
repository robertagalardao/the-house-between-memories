/**
 * Garante que definição formal, tabela de transições e arquivo JFLAP são o MESMO autômato.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDA_DEFINITION as def } from '../src/automaton/definition.js';
import { generateJff } from '../src/automaton/jff.js';
import { transitionRows } from '../src/automaton/tables.js';
import { buildArtifacts } from '../tools/export.js';
import { parseJff } from './helpers.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

test('os arquivos versionados em docs/ são idênticos aos gerados da definição', () => {
  for (const [rel, content] of Object.entries(buildArtifacts())) {
    assert.equal(read(rel), content, `${rel} está desatualizado — rode: npm run export`);
  }
});

test('o .jff gerado descreve exatamente os estados da definição', () => {
  const jff = parseJff(generateJff(def));
  assert.equal(jff.type, 'pda');
  assert.deepEqual(jff.states.map((s) => s.name), def.states.map((s) => s.id));
  assert.deepEqual(jff.states.map((s) => s.label), def.states.map((s) => s.label));
  assert.deepEqual(jff.states.filter((s) => s.initial).map((s) => s.name), [def.initialState]);
  assert.deepEqual(jff.states.filter((s) => s.final).map((s) => s.name), [...def.finalStates]);
});

test('o .jff versionado descreve exatamente as 17 transições de δ (mesmas leituras, topos e pushes)', () => {
  const jff = parseJff(read('docs/pda.jff'));
  const norm = (t) => `${t.from}|${t.read}|${t.pop}|${t.to}|${t.push}`;
  const fromJff = jff.transitions.map(norm).sort();
  const fromDef = def.transitions.map(norm).sort();
  assert.equal(fromJff.length, 17);
  assert.deepEqual(fromJff, fromDef);
});

test('o símbolo inicial de pilha do .jff (Z) é o Z0 da definição', () => {
  assert.equal(def.initialStackSymbol, 'Z');
  const jff = parseJff(read('docs/pda.jff'));
  // a única transição que consome o fundo e empilha a partir dele
  assert.ok(jff.transitions.some((t) => t.pop === 'Z' && t.push === 'QZ'));
});

test('λ no .jff aparece como campo vazio (<push/>) nas 4 transições de pop', () => {
  const xml = read('docs/pda.jff');
  assert.equal((xml.match(/<push\/>/g) ?? []).length, 4);
  assert.equal((xml.match(/<read\/>/g) ?? []).length, 0); // nenhum movimento λ de leitura
  assert.equal((xml.match(/<pop\/>/g) ?? []).length, 0);
});

test('o .jff é XML bem formado (tags balanceadas)', () => {
  const xml = read('docs/pda.jff');
  const stack = [];
  for (const m of xml.matchAll(/<(\/?)([a-z]+)([^>]*?)(\/?)>/g)) {
    const [, closing, name, , selfClosing] = m;
    if (selfClosing) continue;
    if (closing) assert.equal(stack.pop(), name, `fechamento inesperado </${name}>`);
    else stack.push(name);
  }
  assert.deepEqual(stack, []);
});

test('a tabela de transições da interface tem 1 linha por transição, na mesma ordem', () => {
  const rows = transitionRows(def);
  assert.equal(rows.length, def.transitions.length);
  rows.forEach((r, i) => {
    assert.equal(r.id, def.transitions[i].id);
    assert.equal(r.from, def.transitions[i].from);
    assert.equal(r.to, def.transitions[i].to);
  });
  assert.equal(rows[0].notation, 'δ(q0, q, Z₀) = (q0, QZ₀)');
  assert.equal(rows[12].notation, 'δ(q4, J, J) = (q4, ε)');
});

test('docs/transicoes.md lista todas as transições', () => {
  const md = read('docs/transicoes.md');
  transitionRows(def).forEach((r) => assert.ok(md.includes(r.notation), r.notation));
});
