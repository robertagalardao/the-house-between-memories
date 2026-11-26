/**
 * Vivacidade: de TODA configuração alcançável existe uma continuação que leva à aceitação.
 *
 * A prova (docs/vivacidade-pda.md) vale para pilhas de qualquer tamanho. Estes testes
 * conferem cada passo dela de forma independente da tabela δ:
 *   1. a família S de configurações é fechada por δ (invariante);
 *   2. a estratégia σ(estado, topo) é total sobre S e cada símbolo dela tem transição;
 *   3. σ termina em (qf, Z0) em no máximo |pilha| + 12 passos;
 *   4. o mesmo vale em caminhadas aleatórias PROFUNDAS (pilhas com centenas de símbolos),
 *      sem o limite de profundidade 8 usado na análise por busca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pda, SIGMA, prng } from './helpers.js';

/** S, descrita por forma (pilha com o topo à esquerda, fundo Z). */
const SHAPE = {
  q0: /^Q*Z$/,
  q1: /^C*Q+Z$/,
  q2: /^B*C+Q+Z$/,
  q3: /^J*B+C+Q+Z$/,
  q4: /^J*B*C*Q*Z$/,
  qf: /^Z$/,
};
const inS = (c) => SHAPE[c.state]?.test(c.stack) ?? false;

/** Estratégia de aceitação: função só de (estado, topo). */
const SIGMA_STRATEGY = {
  q0: { Z: 'q', Q: 'p' },
  q1: { Q: 'c', C: 'p' },
  q2: { C: 'b', B: 'p' },
  q3: { B: 'j', J: 'p' },
  q4: { J: 'J', B: 'B', C: 'C', Q: 'Q', Z: 'f' },
};

/** Executa σ até qf. Retorna o número de passos, ou lança se σ travar. */
function runStrategy(config) {
  let c = config;
  let steps = 0;
  while (c.state !== 'qf') {
    const sym = SIGMA_STRATEGY[c.state]?.[c.stack[0]];
    assert.ok(sym, `σ indefinida em (${c.state}, ${c.stack[0]})`);
    const r = pda.step(c, sym);
    assert.ok(r.ok, `δ indefinida para o símbolo de σ em (${c.state}, ${sym}, ${c.stack[0]})`);
    c = r.config;
    steps += 1;
    assert.ok(steps < 100000, 'σ não terminou');
  }
  assert.equal(c.stack, 'Z');
  return steps;
}

/** Enumera membros da família S com parâmetros pequenos. */
function* enumerateS(max = 4) {
  const rep = (ch, n) => ch.repeat(n);
  for (let k = 0; k <= max; k++) yield { state: 'q0', stack: rep('Q', k) + 'Z' };
  for (let a = 1; a <= max; a++) for (let m = 0; m <= max; m++) {
    yield { state: 'q1', stack: rep('C', m) + rep('Q', a) + 'Z' };
  }
  for (let a = 1; a <= max; a++) for (let b = 1; b <= max; b++) for (let m = 0; m <= max; m++) {
    yield { state: 'q2', stack: rep('B', m) + rep('C', b) + rep('Q', a) + 'Z' };
  }
  for (let a = 1; a <= 3; a++) for (let b = 1; b <= 3; b++) for (let c = 1; c <= 3; c++) for (let m = 0; m <= 3; m++) {
    yield { state: 'q3', stack: rep('J', m) + rep('B', c) + rep('C', b) + rep('Q', a) + 'Z' };
  }
  for (let i = 0; i <= 3; i++) for (let j = 0; j <= 3; j++) for (let k = 0; k <= 3; k++) for (let l = 0; l <= 3; l++) {
    yield { state: 'q4', stack: rep('J', i) + rep('B', j) + rep('C', k) + rep('Q', l) + 'Z' };
  }
  yield { state: 'qf', stack: 'Z' };
}

test('a configuração inicial pertence a S', () => {
  assert.ok(inS(pda.initialConfig()));
});

test('S é fechada por δ: todo passo definido a partir de um membro de S cai em S', () => {
  let members = 0;
  let steps = 0;
  for (const c of enumerateS(5)) {
    members++;
    assert.ok(inS(c), `${c.state} ${c.stack} deveria estar em S`);
    for (const sym of SIGMA) {
      const r = pda.step(c, sym);
      if (!r.ok) continue;
      steps++;
      assert.ok(inS(r.config), `(${c.state},${c.stack}) --${sym}--> (${r.config.state},${r.config.stack}) sai de S`);
    }
  }
  // cobertura medida: 551 configurações e 786 passos definidos (valores determinísticos)
  assert.ok(members >= 551, `membros de S verificados: ${members}`);
  assert.ok(steps >= 786, `passos verificados: ${steps}`);
});

test('σ é total sobre S e cada símbolo de σ tem transição em δ', () => {
  for (const c of enumerateS(5)) {
    if (c.state === 'qf') continue;
    const sym = SIGMA_STRATEGY[c.state]?.[c.stack[0]];
    assert.ok(sym, `σ indefinida em (${c.state}, ${c.stack[0]})`);
    assert.ok(pda.step(c, sym).ok, `δ(${c.state}, ${sym}, ${c.stack[0]}) indefinida`);
  }
});

test('σ leva toda configuração de S a (qf, Z0) em no máximo |pilha| + 12 passos', () => {
  let worst = 0;
  for (const c of enumerateS(5)) {
    if (c.state === 'qf') continue;
    const steps = runStrategy(c);
    assert.ok(steps <= c.stack.length + 12, `${c.state} ${c.stack}: ${steps} passos`);
    worst = Math.max(worst, steps - c.stack.length);
  }
  assert.equal(worst, 12); // o pior caso é a configuração inicial: 13 passos com pilha de tamanho 1
  assert.equal(runStrategy(pda.initialConfig()), 13);
});

test('toda configuração alcançável (busca em largura, pilha ≤ 14) está em S e é aceitável', () => {
  const key = (c) => `${c.state}|${c.stack}`;
  const start = pda.initialConfig();
  const seen = new Map([[key(start), start]]);
  const queue = [start];
  while (queue.length) {
    const c = queue.shift();
    for (const sym of SIGMA) {
      const r = pda.step(c, sym);
      if (!r.ok || r.config.stack.length > 14 || seen.has(key(r.config))) continue;
      seen.set(key(r.config), r.config);
      queue.push(r.config);
    }
  }
  assert.ok(seen.size > 2000);
  for (const c of seen.values()) {
    assert.ok(inS(c), `${c.state} ${c.stack} fora de S`);
    runStrategy(c);
  }
});

test('caminhadas aleatórias PROFUNDAS (pilhas de centenas de símbolos): sempre em S e sempre aceitáveis', () => {
  const rnd = prng(1234);
  let maxStack = 0;
  for (let w = 0; w < 200; w++) {
    let c = pda.initialConfig();
    // viés forte para empilhar: só ~1% dos passos escolhe livremente (abrir passagem, devolver, f)
    for (let i = 0; i < 3000; i++) {
      const options = SIGMA.filter((s) => pda.step(c, s).ok);
      if (!options.length) break; // qf
      const collect = options.filter((s) => 'qcbj'.includes(s));
      const pool = collect.length && rnd() < 0.99 ? collect : options;
      c = pda.step(c, pool[Math.floor(rnd() * pool.length)]).config;
      assert.ok(inS(c));
      maxStack = Math.max(maxStack, c.stack.length);
      if (i % 400 === 399) {
        assert.ok(runStrategy(c) <= c.stack.length + 12);
      }
    }
    assert.ok(runStrategy(c) <= c.stack.length + 12);
  }
  assert.ok(maxStack > 200, `pilha máxima observada: ${maxStack}`);
});
