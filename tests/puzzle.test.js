/**
 * Puzzles obrigatórios (docs/puzzles-obrigatorios.md): selo (R3′), solvabilidade sem segredos (R5′),
 * monotonia/reversibilidade (R9), localidade das pistas (R10), Livre/Estrito preservados e
 * definição formal intacta.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PDA_DEFINITION } from '../src/automaton/definition.js';
import { World, reachableTiles } from '../src/game/world.js';
import { GameController } from '../src/game/controller.js';
import { WORLD_DATA } from '../src/data/rooms.js';
import { MEMORIES, PAGES, WORLD_MESSAGES } from '../src/data/narrative.js';
import { pda, prng } from './helpers.js';
import { walkTo, useAt, QUARTO_PLAN } from './nav.js';

const world = new World(WORLD_DATA, PDA_DEFINITION);
const fresh = () => new GameController({ world, pda, pages: PAGES, memories: MEMORIES, messages: WORLD_MESSAGES });
const put = (g, map, x, y, facing = 'right') => { g.player = { map, x, y, facing }; };
const snapshot = (g) => JSON.stringify([g.session.config, g.session.steps, g.session.blocked, g.session.input, g.session.status]);
const fragmentsIn = (g, map) => g.visibleObjects(map).filter((o) => o.kind === 'fragment');
const byId = (id) => QUARTO_PLAN.find((p) => p.id === id);

/** Solução completa a pé, a partir de onde o jogador estiver (só pistas e luzes; nenhum segredo). */
function solveOnFoot(g, order = ['desk', 'lamp', 'strings', 'window', 'lantern']) {
  for (const id of order) {
    const p = byId(id);
    useAt(g, p.x, p.y, p.facing);
  }
}

// ---------- definição formal intacta ----------

test('a definição formal do PDA é exatamente a aprovada (17 transições, Σ, Γ, Q, q0, Z0, F)', () => {
  const sha = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex');
  const d = PDA_DEFINITION;
  assert.equal(d.transitions.length, 17);
  assert.equal(
    sha(d.transitions.map((x) => [x.id, x.from, x.read, x.pop, x.to, x.push])),
    'f4464aad6dd8c601acfd24f6faa879f6f35764d4922c31897f04fda0b166f4e1',
  );
  assert.equal(
    sha([d.states.map((s) => s.id), d.sigma.map((s) => s.symbol), d.gamma.map((s) => s.symbol), d.initialState, d.finalStates, d.initialStackSymbol]),
    '28e1b438a87154f3c33ef06ca3e05e55ea5c96b59761a5efdeec7a08868e8bdd',
  );
});

// ---------- validação dos dados (R2, R10) ----------

test('o mundo oficial com puzzle é válido', () => {
  assert.deepEqual(world.validate(), []);
  assert.equal(world.roomPuzzle('quarto').id, 'quarto-luzes');
});

test('o validador recusa puzzles inválidos (R2, R10, peças, pistas)', () => {
  const check = (mut) => { const d = structuredClone(WORLD_DATA); mut(d); return new World(d, PDA_DEFINITION).validate(); };
  const obj = (d, id) => d.maps.flatMap((m) => m.objects).find((o) => o.id === id);

  // R10: a pista do puzzle do Quarto não pode estar num cômodo posterior (Cozinha)
  assert.ok(check((d) => { delete obj(d, 'desk').clue; obj(d, 'stool').clue = 'Q-P1'; }).some((e) => e.includes('viola R10')));
  // pista que não está em nenhum objeto
  assert.ok(check((d) => { delete obj(d, 'desk').clue; }).some((e) => e.includes('não está em nenhum objeto')));
  // R2: mecanismo nunca emite símbolo
  assert.ok(check((d) => { obj(d, 'lamp').symbol = 'q'; }).some((e) => e.includes('não pode ter símbolo')));
  // mecanismo sem puzzle e sem textos
  assert.ok(check((d) => { obj(d, 'lamp').puzzle = 'nao-existe'; }).some((e) => e.includes('puzzle inexistente')));
  assert.ok(check((d) => { delete obj(d, 'lamp').onLines; }).some((e) => e.includes('faltam textos')));
  // peça inexistente e peça que não é mecanismo do puzzle
  assert.ok(check((d) => { d.puzzles[0].lights.push('fantasma'); }).some((e) => e.includes('peça inexistente')));
  assert.ok(check((d) => { d.puzzles[0].lights.push('desk'); }).some((e) => e.includes('deve ser um mecanismo')));
  // objeto com pista inexistente
  assert.ok(check((d) => { obj(d, 'desk').clue = 'ZZ'; }).some((e) => e.includes('pista ZZ inexistente')));
  // dois puzzles no mesmo cômodo
  assert.ok(check((d) => { d.puzzles.push({ ...d.puzzles[0], id: 'outro' }); }).some((e) => e.includes('já tem um puzzle')));
});

// ---------- selo (R3′): sem contorno ----------

test('selo: antes do puzzle nenhum fragmento do Quarto existe; depois aparecem os três', () => {
  const g = fresh();
  assert.equal(g.roomSealed('quarto'), true);
  assert.equal(fragmentsIn(g, 'quarto').length, 0);
  solveOnFoot(g);
  assert.equal(g.roomSealed('quarto'), false);
  assert.deepEqual(fragmentsIn(g, 'quarto').map((o) => o.id).sort(), ['F-Q1', 'F-Q2', 'F-Q3']);
});

test('sem contorno: andar por TODOS os tiles alcançáveis nunca emite símbolo (Livre e Estrito)', () => {
  const tiles = [...reachableTiles(world, { map: 'quarto', x: 9, y: 9 }, 'q0', { tunnels: true })]
    .map((k) => k.split(':')[1].split(',').map(Number));
  assert.ok(tiles.length > 120, `tiles alcançáveis: ${tiles.length}`);
  for (const mode of ['free', 'strict']) {
    const g = fresh();
    g.setMode(mode);
    const before = snapshot(g);
    for (const [x, y] of tiles) {
      for (const dir of ['up', 'down', 'left', 'right']) {
        put(g, 'quarto', x, y, dir);
        const r = g.move(dir);
        assert.ok(['moved', 'wall', 'solid', 'door-locked'].includes(r.kind), `${mode} (${x},${y}) ${dir}: ${r.kind}`);
        assert.equal(r.fragment, undefined);
      }
    }
    assert.equal(snapshot(g), before, `${mode}: o PDA não mudou em nenhum passo`);
    assert.equal(g.stateId, 'q0');
    assert.equal(g.session.status, 'running');
  }
});

test('sem o puzzle a porta não cede: o próprio PDA recusa (δ(q0, p, Z) indefinida)', () => {
  const g = fresh();
  put(g, 'quarto', 18, 6, 'right');
  const r = g.pushDoor('D0');
  assert.equal(r.kind, 'blocked');
  assert.match(r.result.message, /δ\(q0, p, Z₀\) é indefinida/);
  assert.deepEqual(g.session.config, { state: 'q0', stack: 'Z' }, 'Livre: a configuração não muda');
  assert.equal(g.session.steps.length, 0);
  assert.equal(g.session.input, '');
  assert.equal(g.session.blocked.length, 1, 'o bloqueio fica registrado no histórico');
});

test('o puzzle não abre a porta nem emite símbolo: só a coleta e o `p` aceito pelo PDA', () => {
  const g = fresh();
  solveOnFoot(g);
  assert.equal(g.stateId, 'q0');
  assert.equal(g.session.steps.length, 0, 'resolver não emitiu símbolo');
  assert.equal(g.session.input, '');
  put(g, 'quarto', 18, 6, 'right');
  assert.equal(g.pushDoor('D0').kind, 'blocked', 'resolvido, mas sem fragmento a pilha ainda é Z₀: a porta segue fechada');
  walkTo(g, 9, 5);
  const r = g.move('right'); // F-Q1 em (10,5)
  assert.equal(r.fragment.obj.id, 'F-Q1');
  assert.equal(g.session.config.stack, 'QZ');
  put(g, 'quarto', 18, 6, 'right');
  assert.equal(g.pushDoor('D0').kind, 'confirm');
  assert.equal(g.confirmPush('D0').kind, 'opened');
  assert.equal(g.session.input, 'qp');
  assert.equal(g.consistent(), true);
});

// ---------- R5′: solucionável a pé, sem segredos ----------

test('R5′: o puzzle é solucionável a pé a partir do início, sem segredos, e leva a q1', () => {
  const g = fresh();
  solveOnFoot(g);
  assert.equal(g.notebook.size, 0, 'nenhum segredo foi usado');
  assert.deepEqual([...g.clues], ['Q-P1']);
  assert.equal(g.puzzleSolved('quarto-luzes'), true);
  walkTo(g, 9, 5);
  assert.equal(g.move('right').kind, 'moved');
  walkTo(g, 18, 6);
  g.move('right');
  assert.equal(g.pushDoor('D0').kind, 'confirm');
  assert.equal(g.confirmPush('D0').kind, 'opened');
  assert.deepEqual(g.session.config, { state: 'q1', stack: 'QZ' });
});

test('R5′: a ordem das luzes não importa (qualquer permutação resolve)', () => {
  const rnd = prng(7);
  for (let i = 0; i < 12; i++) {
    const lights = ['lamp', 'strings', 'window', 'lantern'];
    for (let k = lights.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [lights[k], lights[j]] = [lights[j], lights[k]]; }
    const g = fresh();
    solveOnFoot(g, lights);
    assert.equal(g.puzzleSolved('quarto-luzes'), true, lights.join(','));
  }
});

test('o puzzle exige o túnel: a lanterna só se alcança pelo túnel sob a cama', () => {
  const g = fresh();
  const without = reachableTiles(world, { map: 'quarto', x: 9, y: 9 }, 'q0', { tunnels: false });
  assert.equal(without.has('quarto:2,10'), false);
  for (const id of ['desk', 'lamp', 'strings', 'window']) { const p = byId(id); useAt(g, p.x, p.y, p.facing); }
  assert.equal(g.puzzleSolved('quarto-luzes'), false, 'sem a lanterna, 3 de 4: ainda selado');
  assert.equal(g.puzzleProgress('quarto-luzes').done, 3);
  assert.equal(fragmentsIn(g, 'quarto').length, 0);
});

test('feedback do puzzle: contagem a cada luz e mensagem ao resolver', () => {
  const g = fresh();
  const msgs = [];
  for (const id of ['lamp', 'strings', 'window', 'lantern']) {
    const p = byId(id);
    msgs.push(useAt(g, p.x, p.y, p.facing));
  }
  assert.deepEqual(msgs.map((m) => m.lines.at(-1)).slice(0, 2), ['Luzes acesas: 1 de 4.', 'Luzes acesas: 2 de 4.']);
  assert.equal(msgs[3].puzzleSolved, true);
  assert.ok(msgs[3].lines.includes('A casa acendeu.'));
  assert.equal(msgs.filter((m) => m.puzzleSolved).length, 1);
  assert.equal(g.roomDim('quarto'), 0);
  const h = fresh();
  assert.equal(h.roomDim('quarto'), 1);
  useAt(h, 6, 2, 'up');
  assert.equal(h.roomDim('quarto'), 0.75);
});

// ---------- R9: monótono e reversível ----------

test('R9: acender de novo não desfaz nada; o progresso nunca diminui', () => {
  const g = fresh();
  const p = byId('lamp');
  const first = useAt(g, p.x, p.y, p.facing);
  assert.equal(first.mechanism.isNew, true);
  const again = useAt(g, p.x, p.y, p.facing);
  assert.equal(again.mechanism.isNew, false);
  assert.equal(g.puzzleProgress('quarto-luzes').done, 1);
  assert.equal(g.mech.size, 1);
});

test('R9: ações aleatórias nunca tornam o puzzle insolúvel nem o desfazem (fuzz com semente)', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const rnd = prng(seed);
    const g = fresh();
    let lastDone = 0;
    let wasSolved = false;
    for (let i = 0; i < 2500; i++) {
      const roll = rnd();
      if (roll < 0.8) {
        const r = g.move(['up', 'down', 'left', 'right'][Math.floor(rnd() * 4)]);
        if (r.tunnel) g.teleportTo(r.tunnel.to);
      } else if (roll < 0.95) g.interact();
      else put(g, 'quarto', 1 + Math.floor(rnd() * 18), 1 + Math.floor(rnd() * 10), 'up'); // pulos de posição: ainda no mapa
      const { done } = g.puzzleProgress('quarto-luzes');
      assert.ok(done >= lastDone, `seed ${seed}, passo ${i}: progresso diminuiu`);
      lastDone = done;
      if (wasSolved) assert.equal(g.puzzleSolved('quarto-luzes'), true);
      wasSolved ||= g.puzzleSolved('quarto-luzes');
      if (!g.world.isBlocked('quarto', g.player.x, g.player.y) === false) put(g, 'quarto', 9, 9, 'up'); // saiu para tile inválido
    }
    // de onde estiver (dentro da tenda, no canto etc.), ainda dá para resolver
    if (g.world.isBlocked('quarto', g.player.x, g.player.y)) put(g, 'quarto', 9, 9, 'up');
    solveOnFoot(g);
    assert.equal(g.puzzleSolved('quarto-luzes'), true, `seed ${seed}`);
    assert.equal(g.consistent(), true);
  }
});

test('interagir com mecanismos e pistas nunca chama o PDA', () => {
  const g = fresh();
  const before = snapshot(g);
  solveOnFoot(g);
  assert.equal(snapshot(g), before);
  assert.equal(g.consistent(), true);
});

// ---------- Livre e Estrito preservados ----------

test('Estrito: o puzzle não rejeita nada; depois de resolvido, coletar e atravessar funcionam', () => {
  const g = fresh();
  g.setMode('strict');
  solveOnFoot(g);
  assert.equal(g.session.status, 'running');
  walkTo(g, 9, 5);
  const r = g.move('right');
  assert.equal(r.fragment.obj.id, 'F-Q1');
  assert.equal(g.session.status, 'running');
  walkTo(g, 18, 6);
  g.move('right');
  g.pushDoor('D0');
  assert.equal(g.confirmPush('D0').kind, 'opened');
  assert.equal(g.session.input, 'qp');
  assert.equal(g.session.status, 'running');
});

test('Livre e Estrito continuam demonstrando inércia: fragmento do Quarto depois de q1', () => {
  for (const mode of ['free', 'strict']) {
    const g = fresh();
    solveOnFoot(g);
    walkTo(g, 9, 5); g.move('right');
    walkTo(g, 18, 6); g.move('right'); g.pushDoor('D0'); g.confirmPush('D0');
    put(g, 'quarto', 12, 10, 'right');
    g.setMode(mode);
    const r = g.move('right'); // F-Q2 em (13,10), agora adormecido
    if (mode === 'free') {
      assert.equal(r.kind, 'blocked');
      assert.equal(g.session.status, 'running');
    } else {
      assert.equal(r.rejected.kind, 'rejected');
      assert.equal(g.session.status, 'rejected');
    }
  }
});

// ---------- reinício e pistas ----------

test('reiniciar: o puzzle e o selo voltam; o Caderno (pistas e páginas) é mantido por padrão', () => {
  const g = fresh();
  solveOnFoot(g);
  assert.equal(g.roomSealed('quarto'), false);
  g.restart();
  assert.equal(g.mech.size, 0);
  assert.equal(g.roomSealed('quarto'), true);
  assert.equal(fragmentsIn(g, 'quarto').length, 0);
  assert.equal(g.clueEntries().length, 1);
  g.restart({ keepNotebook: false });
  assert.equal(g.clueEntries().length, 0);
});

test('a pista da escrivaninha é gravada uma vez e pode ser relida', () => {
  const g = fresh();
  const events = [];
  g.onChange((e) => events.push(e.type));
  const a = useAt(g, 12, 9, 'up');
  assert.equal(a.clueId, 'Q-P1');
  assert.equal(a.isNew, true);
  assert.equal(a.lines.length, 4);
  const b = useAt(g, 12, 9, 'up');
  assert.equal(b.isNew, false);
  assert.equal(events.filter((t) => t === 'clue').length, 1);
  assert.equal(g.clueEntries()[0].title, 'O desenho da escrivaninha');
});
