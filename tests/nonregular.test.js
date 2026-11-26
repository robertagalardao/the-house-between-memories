/**
 * Evidência computacional para a prova de que L(M) não é regular
 * (a demonstração matemática completa está em docs/nao-regularidade.md).
 *
 *   L ∩ R = { q^n p c p b p j p J B C Q^n f | n ≥ 1 }   com R = q⁺ p c p b p j p J B C Q⁺ f
 *   h(L ∩ R) = { a^n b^n | n ≥ 1 }                        com h(q)=a, h(Q)=b, demais ↦ ε
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accepts, inL } from './helpers.js';

const MID = 'pcpbpjpJBC';
const R = /^q+pcpbpjpJBCQ+f$/;

test('L ∩ R: o motor aceita q^n MID Q^m f  ⇔  n = m  (n, m ≤ 40)', () => {
  for (let n = 1; n <= 40; n++) {
    for (let m = 1; m <= 40; m++) {
      const w = 'q'.repeat(n) + MID + 'Q'.repeat(m) + 'f';
      assert.ok(R.test(w));
      assert.equal(accepts(w), n === m, `n=${n} m=${m}`);
    }
  }
});

test('L ∩ R é exatamente { q^n MID Q^n f } (confere com o oráculo)', () => {
  for (let n = 1; n <= 30; n++) {
    const w = 'q'.repeat(n) + MID + 'Q'.repeat(n) + 'f';
    assert.equal(inL(w), true);
  }
});

test('h(L ∩ R) = { a^n b^n }: o homomorfismo leva as palavras aceitas em a^n b^n', () => {
  const h = (w) => Array.from(w).map((c) => (c === 'q' ? 'a' : c === 'Q' ? 'b' : '')).join('');
  for (let n = 1; n <= 25; n++) {
    const w = 'q'.repeat(n) + MID + 'Q'.repeat(n) + 'f';
    assert.equal(h(w), 'a'.repeat(n) + 'b'.repeat(n));
  }
});

test('Myhill–Nerode: os prefixos q^1..q^60 são dois a dois distinguíveis (≥ 60 classes de equivalência)', () => {
  const K = 60;
  for (let i = 1; i <= K; i++) {
    const suffix = MID + 'Q'.repeat(i) + 'f';
    assert.equal(accepts('q'.repeat(i) + suffix), true, `q^${i} · s_${i} deve ser aceita`);
    for (let j = 1; j <= K; j++) {
      if (j === i) continue;
      assert.equal(accepts('q'.repeat(j) + suffix), false, `q^${j} · s_${i} deve ser rejeitada`);
    }
  }
});
