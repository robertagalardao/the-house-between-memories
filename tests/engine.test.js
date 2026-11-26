import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDA_DEFINITION } from '../src/automaton/definition.js';
import { REASON } from '../src/automaton/pda.js';
import { Session, runWord } from '../src/automaton/session.js';
import { findDeadConfigurations } from '../src/automaton/analysis.js';
import { EXAMPLES } from '../src/data/examples.js';
import { pda, SIGMA, accepts, makeWord, inL, prng } from './helpers.js';

// ---------- exemplos da interface ----------

for (const ex of EXAMPLES) {
  test(`exemplo ${ex.id} (${ex.title}): ${ex.expected}`, () => {
    const r = runWord(pda, ex.word);
    assert.equal(r.accepted, ex.expected === 'accepted');
    assert.equal(r.rejection?.reason ?? null, ex.reason);
    assert.equal(r.failedAt, ex.failedAt);
    if (ex.expected === 'accepted') {
      assert.deepEqual(r.finalConfig, { state: 'qf', stack: 'Z' });
    }
  });
}

test('os exemplos exercitam as 17 transições do autômato', () => {
  const used = new Set();
  for (const ex of EXAMPLES.filter((e) => e.expected === 'accepted')) {
    runWord(pda, ex.word).steps.forEach((s) => used.add(s.transitionId));
  }
  const all = PDA_DEFINITION.transitions.map((t) => t.id);
  assert.deepEqual(all.filter((id) => !used.has(id)), []);
});

test('traço do exemplo A: estados, símbolos e pilha passo a passo', () => {
  const r = runWord(pda, 'qpcpbpjpJBCQf');
  const trace = r.steps.map((s) => `${s.from}-${s.symbol}->${s.to}:${s.stackAfter}`);
  assert.deepEqual(trace, [
    'q0-q->q0:QZ', 'q0-p->q1:QZ', 'q1-c->q1:CQZ', 'q1-p->q2:CQZ',
    'q2-b->q2:BCQZ', 'q2-p->q3:BCQZ', 'q3-j->q3:JBCQZ', 'q3-p->q4:JBCQZ',
    'q4-J->q4:BCQZ', 'q4-B->q4:CQZ', 'q4-C->q4:QZ', 'q4-Q->q4:Z', 'q4-f->qf:Z',
  ]);
  assert.deepEqual(r.steps.map((s) => s.op), [
    'push', 'keep', 'push', 'keep', 'push', 'keep', 'push', 'keep', 'pop', 'pop', 'pop', 'pop', 'keep',
  ]);
});

test('palavra vazia é rejeitada (q0 não é final)', () => {
  const r = runWord(pda, '');
  assert.equal(r.accepted, false);
  assert.equal(r.rejection.reason, REASON.END_IN_NON_FINAL);
});

test('nada pode vir depois de "f" (qf não tem saída)', () => {
  assert.equal(accepts('qpcpbpjpJBCQf'), true);
  const r = runWord(pda, 'qpcpbpjpJBCQff');
  assert.equal(r.accepted, false);
  assert.equal(r.failedAt, 14);
});

test('entradas inválidas: símbolo ∉ Σ, maiúsculas trocadas, espaços', () => {
  assert.equal(runWord(pda, 'qpx').rejection.reason, REASON.SYMBOL_NOT_IN_SIGMA);
  assert.equal(runWord(pda, 'qpx').steps.length, 0);
  assert.equal(runWord(pda, 'qp cpbpjpJBCQf').rejection.reason, REASON.SYMBOL_NOT_IN_SIGMA); // espaço ∉ Σ
  assert.equal(accepts('QPCPBPJPjbcqf'), false); // caixa trocada
});

// ---------- motor × oráculo independente ----------

test('motor == oráculo: aceita exatamente L(M) para todos os (n1..n4) em 1..4', () => {
  for (let a = 1; a <= 4; a++) for (let b = 1; b <= 4; b++) for (let c = 1; c <= 4; c++) for (let d = 1; d <= 4; d++) {
    const w = makeWord(a, b, c, d);
    assert.equal(inL(w), true);
    assert.equal(accepts(w), true, w);
  }
});

test('motor == oráculo: busca exaustiva de todas as palavras com até 5 símbolos', () => {
  let count = 0;
  const walk = (prefix, depth) => {
    assert.equal(accepts(prefix), inL(prefix), prefix);
    count++;
    if (depth === 5) return;
    for (const s of SIGMA) walk(prefix + s, depth + 1);
  };
  walk('', 0);
  assert.ok(count > 100000);
});

test('motor == oráculo: mutações de 1 símbolo (remover, inserir, trocar) em palavras aceitas', () => {
  let checked = 0;
  const bases = [[3, 1, 2, 1], [1, 3, 1, 2]];
  for (const a of [1, 2]) for (const b of [1, 2]) for (const c of [1, 2]) for (const d of [1, 2]) bases.push([a, b, c, d]);
  for (const [a, b, c, d] of bases) {
    const w = makeWord(a, b, c, d);
    for (let i = 0; i <= w.length; i++) {
      if (i < w.length) {
        const del = w.slice(0, i) + w.slice(i + 1);
        assert.equal(accepts(del), inL(del), `del ${del}`); checked++;
      }
      for (const s of SIGMA) {
        const ins = w.slice(0, i) + s + w.slice(i);
        assert.equal(accepts(ins), inL(ins), `ins ${ins}`); checked++;
        if (i < w.length) {
          const sub = w.slice(0, i) + s + w.slice(i + 1);
          assert.equal(accepts(sub), inL(sub), `sub ${sub}`); checked++;
        }
      }
    }
  }
  assert.ok(checked > 5000);
});

test('motor == oráculo: palavras aleatórias com blocos de contagens independentes (quase-acertos)', () => {
  const rnd = prng(2026);
  const n = () => 1 + Math.floor(rnd() * 4);
  let accepted = 0;
  for (let i = 0; i < 20000; i++) {
    const w =
      'q'.repeat(n()) + 'p' + 'c'.repeat(n()) + 'p' + 'b'.repeat(n()) + 'p' + 'j'.repeat(n()) + 'p' +
      'J'.repeat(n()) + 'B'.repeat(n()) + 'C'.repeat(n()) + 'Q'.repeat(n()) + 'f';
    const got = accepts(w);
    assert.equal(got, inL(w), w);
    if (got) accepted++;
  }
  assert.ok(accepted > 50, 'a amostra precisa conter casos aceitos');
});

test('motor == oráculo: palavras totalmente aleatórias sobre Σ', () => {
  const rnd = prng(7);
  for (let i = 0; i < 30000; i++) {
    const len = Math.floor(rnd() * 30);
    let w = '';
    for (let k = 0; k < len; k++) w += SIGMA[Math.floor(rnd() * SIGMA.length)];
    assert.equal(accepts(w), inL(w), w);
  }
});

// ---------- sessão: modos estrito e livre ----------

test('modo estrito: tentativa inválida rejeita e a sessão para', () => {
  const s = new Session(pda);
  assert.equal(s.attempt('q', 'strict').kind, 'applied');
  const r = s.attempt('c', 'strict'); // em q0 com topo Q: δ(q0,c,Q) indefinida
  assert.equal(r.kind, 'rejected');
  assert.equal(r.reason, REASON.NO_TRANSITION);
  assert.equal(s.status, 'rejected');
  assert.equal(s.attempt('p', 'strict').kind, 'ignored');
  assert.equal(s.finish().accepted, false);
  assert.equal(s.input, 'qc');
});

test('modo livre: tentativa inválida é bloqueada SEM alterar a configuração', () => {
  const s = new Session(pda);
  const before = s.config;
  const r = s.attempt('p', 'free'); // δ(q0,p,Z) indefinida
  assert.equal(r.kind, 'blocked');
  assert.deepEqual(s.config, before);
  assert.equal(s.steps.length, 0);
  assert.equal(s.input, '');
  assert.equal(s.blocked.length, 1);
  assert.equal(s.status, 'running');
});

test('modo livre: bloqueios não impedem concluir o jogo; sequência efetiva == palavra aceita pelo modo estrito', () => {
  const s = new Session(pda);
  const noisy = ['p', 'q', 'B', 'p', 'c', 'q', 'p', 'c', 'p', 'J', 'b', 'p', 'j', 'x', 'p', 'J', 'B', 'C', 'Q', 'f'];
  noisy.forEach((sym) => s.attempt(sym, 'free'));
  const result = s.finish();
  assert.equal(result.accepted, true);
  assert.ok(result.blocked.length > 0);
  // a palavra efetivamente processada é aceita pelo mesmo motor no modo estrito
  assert.equal(runWord(pda, result.input).accepted, true);
  assert.deepEqual(runWord(pda, result.input).finalConfig, result.finalConfig);
});

test('modo livre: finish() em estado não final rejeita (encerrar roteiro cedo)', () => {
  const s = new Session(pda);
  'qpcp'.split('').forEach((x) => s.attempt(x, 'free'));
  const r = s.finish();
  assert.equal(r.accepted, false);
  assert.equal(r.rejection.reason, REASON.END_IN_NON_FINAL);
});

test('modo desconhecido é erro de programação', () => {
  assert.throws(() => new Session(pda).attempt('q', 'turbo'));
});

test('reset() reinicia a execução', () => {
  const s = new Session(pda);
  s.attempt('q', 'strict');
  s.reset();
  assert.deepEqual(s.config, { state: 'q0', stack: 'Z' });
  assert.equal(s.steps.length, 0);
  assert.equal(s.status, 'running');
});

test('step() é puro: não altera a configuração recebida', () => {
  const c = Object.freeze({ state: 'q0', stack: 'Z' });
  const r = pda.step(c, 'q');
  assert.equal(r.config.stack, 'QZ');
  assert.equal(c.stack, 'Z');
});

// ---------- ausência de becos sem saída (importante para o modo livre) ----------

test('de toda configuração alcançável (pilha ≤ 8) ainda é possível chegar à aceitação', () => {
  const r = findDeadConfigurations(pda, { judgeDepth: 8 });
  assert.equal(r.reachesFinal, true);
  assert.deepEqual(r.dead, []);
  assert.ok(r.judgedCount >= 200, `poucas configurações julgadas: ${r.judgedCount}`);
});
