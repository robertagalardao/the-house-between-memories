/**
 * Utilitários de teste, INDEPENDENTES da tabela δ.
 * O oráculo da linguagem é escrito a partir da caracterização matemática de L(M),
 * não da implementação do motor — por isso serve para checá-lo.
 */
import { PDA_DEFINITION } from '../src/automaton/definition.js';
import { createPDA } from '../src/automaton/pda.js';
import { runWord } from '../src/automaton/session.js';

export const pda = createPDA(PDA_DEFINITION);
export const SIGMA = PDA_DEFINITION.sigma.map((s) => s.symbol);

export const accepts = (w) => runWord(pda, w).accepted;

/** q^n1 p c^n2 p b^n3 p j^n4 p J^n4 B^n3 C^n2 Q^n1 f */
export function makeWord(n1, n2, n3, n4) {
  return (
    'q'.repeat(n1) + 'p' + 'c'.repeat(n2) + 'p' + 'b'.repeat(n3) + 'p' + 'j'.repeat(n4) + 'p' +
    'J'.repeat(n4) + 'B'.repeat(n3) + 'C'.repeat(n2) + 'Q'.repeat(n1) + 'f'
  );
}

/** Oráculo: pertence a L = { q^n1 p c^n2 p b^n3 p j^n4 p J^n4 B^n3 C^n2 Q^n1 f | ni ≥ 1 } ? */
export function inL(word) {
  const m = /^(q+)p(c+)p(b+)p(j+)p(J+)(B+)(C+)(Q+)f$/.exec(word);
  if (!m) return false;
  const len = (i) => m[i].length;
  return len(1) === len(8) && len(2) === len(7) && len(3) === len(6) && len(4) === len(5);
}

/** PRNG determinístico (mulberry32) para testes reprodutíveis. */
export function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Extrai estados e transições de um .jff (sem dependências de XML). */
export function parseJff(xml) {
  const type = /<type>([^<]+)<\/type>/.exec(xml)?.[1];
  const states = [];
  for (const m of xml.matchAll(/<state id="(\d+)" name="([^"]*)">([\s\S]*?)<\/state>/g)) {
    states.push({
      id: m[1],
      name: m[2],
      initial: /<initial\s*\/>/.test(m[3]),
      final: /<final\s*\/>/.test(m[3]),
      label: /<label>([^<]*)<\/label>/.exec(m[3])?.[1] ?? null,
    });
  }
  const field = (body, name) => {
    if (new RegExp(`<${name}\\s*/>`).test(body)) return '';
    return new RegExp(`<${name}>([^<]*)</${name}>`).exec(body)?.[1] ?? null;
  };
  const nameOf = (id) => states.find((s) => s.id === id)?.name;
  const transitions = [];
  for (const m of xml.matchAll(/<transition>([\s\S]*?)<\/transition>/g)) {
    transitions.push({
      from: nameOf(field(m[1], 'from')),
      to: nameOf(field(m[1], 'to')),
      read: field(m[1], 'read'),
      pop: field(m[1], 'pop'),
      push: field(m[1], 'push'),
    });
  }
  return { type, states, transitions };
}
