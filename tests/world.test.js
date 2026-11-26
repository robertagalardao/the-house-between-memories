/**
 * Mundo ↔ PDA: portas bidirecionais, atalhos, inércia de fragmentos, emissão de símbolos,
 * alcançabilidade (R1), solvabilidade (R5) e espelho da pilha de lembranças.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDA_DEFINITION } from '../src/automaton/definition.js';
import { World, EMITTING_KINDS, reachableTiles } from '../src/game/world.js';
import { GameController } from '../src/game/controller.js';
import { WORLD_DATA } from '../src/data/rooms.js';
import { MEMORIES, PAGES, WORLD_MESSAGES } from '../src/data/narrative.js';
import { pda } from './helpers.js';
import { solveCozinha } from './solve.js';

const world = new World(WORLD_DATA, PDA_DEFINITION);
const fresh = () => new GameController({ world, pda, pages: PAGES, memories: MEMORIES, messages: WORLD_MESSAGES });

/** Leva o jogador a um tile qualquer (testes de lógica; a animação é da cena). */
const put = (g, map, x, y, facing = 'right') => { g.player = { map, x, y, facing }; };
const stepTo = (g, map, x, y, dir) => { put(g, map, x, y, dir); return g.move(dir); };

/**
 * Resolve o puzzle do Quarto pelo controlador (acende as 4 luzes). O fragmento está SELADO
 * até lá; esta é a mesma interação que o jogador faz (a navegação é testada em puzzle.test.js).
 */
export function solveQuarto(g) {
  for (const [x, y, facing] of [[6, 2, 'up'], [5, 2, 'up'], [8, 1, 'up'], [2, 10, 'right']]) {
    put(g, 'quarto', x, y, facing);
    assert.ok(g.interact(), `mecanismo em frente a (${x},${y})`);
  }
  assert.ok(g.puzzleSolved('quarto-luzes'));
  return g;
}

/** Resolve o puzzle, coleta F-Q1 e abre a porta D0 pelo controlador (primeira travessia). */
function collectAndOpen(g) {
  solveQuarto(g);
  const r1 = stepTo(g, 'quarto', 9, 5, 'right'); // F-Q1 está em (10,5)
  assert.equal(r1.kind, 'moved');
  put(g, 'quarto', 18, 6, 'right');
  const push = g.pushDoor('D0');
  assert.equal(push.kind, 'confirm');
  const opened = g.confirmPush('D0');
  assert.equal(opened.kind, 'opened');
  return g;
}

// ---------- validade dos dados ----------

test('o mundo oficial é válido', () => {
  assert.deepEqual(world.validate(), []);
});

test('o validador recusa dados inválidos', () => {
  const clone = () => structuredClone(WORLD_DATA);
  const check = (mut) => { const d = clone(); mut(d); return new World(d, PDA_DEFINITION).validate(); };

  // objeto exploratório com símbolo
  assert.ok(check((d) => { d.maps[0].objects.find((o) => o.id === 'bed').symbol = 'q'; }).some((e) => e.includes('não pode ter símbolo')));
  // símbolo de fragmento errado para o cômodo
  assert.ok(check((d) => { d.maps[0].objects.find((o) => o.id === 'F-Q1').symbol = 'c'; }).some((e) => e.includes('símbolo de coleta')));
  // porta que não liga cômodos consecutivos
  assert.ok(check((d) => { d.links[0].frontier = 2; }).some((e) => e.includes('deve ligar')));
  // spawn bloqueado
  assert.ok(check((d) => { d.maps[0].spawn = { x: 0, y: 0 }; }).some((e) => e.includes('spawn')));
  // segredo sem página
  assert.ok(check((d) => { d.maps[0].objects.find((o) => o.id === 'bed').secret = 'ZZ'; }).some((e) => e.includes('sem página')));
});

test('R8: atalhos não geram símbolo e só conectam ambientes já acessíveis', () => {
  const base = () => {
    const d = structuredClone(WORLD_DATA);
    d.links.push({
      id: 'S1', kind: 'shortcut', minState: 'q1', flag: 'X',
      a: { map: 'quarto', x: 19, y: 4, exit: { x: 18, y: 4 } },
      b: { map: 'cozinha', x: 0, y: 4, exit: { x: 1, y: 4 } },
    });
    return d;
  };
  assert.deepEqual(new World(base(), PDA_DEFINITION).validate(), []); // q1 alcança Quarto(0) e Cozinha(1)

  const early = base(); early.links.at(-1).minState = 'q0'; // q0 não alcança a Cozinha
  assert.ok(new World(early, PDA_DEFINITION).validate().some((e) => e.includes('R8')));

  const withSymbol = base(); withSymbol.links.at(-1).symbol = 'p';
  assert.ok(new World(withSymbol, PDA_DEFINITION).validate().some((e) => e.includes('não geram símbolo')));
});

test('R2: só fragmento, porta, pedestal e fotografias emitem símbolo', () => {
  assert.deepEqual([...EMITTING_KINDS].sort(), ['door', 'fragment', 'pedestal', 'photos']);
  for (const m of WORLD_DATA.maps) for (const o of m.objects) {
    if (!EMITTING_KINDS.has(o.kind)) assert.equal('symbol' in o, false, `${o.id} (${o.kind})`);
  }
});

// ---------- fases das portas: derivadas do estado ----------

test('R7: a fase da porta é derivada do estado do PDA', () => {
  const D0 = WORLD_DATA.links[0];
  assert.equal(world.doorPhase(D0, 'q0'), 'locked');
  for (const s of ['q1', 'q2', 'q3', 'q4', 'qf']) assert.equal(world.doorPhase(D0, s), 'open', s);
});

test('R7: porta fechada só é empurrada pelo lado do cômodo de origem', () => {
  const D0 = WORLD_DATA.links[0];
  assert.equal(world.canPush(D0, 'quarto', 'q0'), true);
  assert.equal(world.canPush(D0, 'cozinha', 'q0'), false); // lado de lá
  assert.equal(world.canPush(D0, 'quarto', 'q1'), false); // já aberta
});

test('porta fechada sem fragmento: Livre bloqueia sem alterar o PDA; Estrito rejeita', () => {
  const g = fresh();
  put(g, 'quarto', 18, 6, 'right');
  const before = g.session.config;
  const r = g.pushDoor('D0'); // δ(q0, p, Z0) indefinida: sem confirmação
  assert.equal(r.kind, 'blocked');
  assert.deepEqual(g.session.config, before);
  assert.equal(g.session.steps.length, 0);
  assert.equal(g.session.blocked.length, 1);

  const s = fresh(); s.setMode('strict');
  put(s, 'quarto', 18, 6, 'right');
  assert.equal(s.pushDoor('D0').kind, 'rejected');
  assert.equal(s.session.status, 'rejected');
});

// ---------- a regra pedida: primeira travessia gera p; retorno não ----------

test('primeira travessia gera `p` e muda o estado; exige confirmação uma única vez', () => {
  const g = solveQuarto(fresh());
  stepTo(g, 'quarto', 9, 5, 'right');
  assert.equal(g.session.config.stack, 'QZ');
  put(g, 'quarto', 18, 6, 'right');
  assert.equal(g.pushDoor('D0').kind, 'confirm');
  assert.equal(g.session.steps.length, 1); // a confirmação ainda não emitiu nada
  const r = g.confirmPush('D0');
  assert.equal(r.kind, 'opened');
  assert.deepEqual(g.session.config, { state: 'q1', stack: 'QZ' });
  assert.equal(g.session.input, 'qp');
});

test('R7: porta aberta atravessa nos DOIS sentidos, sem símbolo e sem alterar estado nem pilha', () => {
  const g = collectAndOpen(fresh());
  const before = structuredClone(g.session.config);
  const stepsBefore = g.session.steps.length;
  const blockedBefore = g.session.blocked.length;
  const word = g.session.input;

  for (let i = 0; i < 5; i++) {
    put(g, 'quarto', 18, 6, 'right');
    const go = g.move('right'); // Quarto -> Cozinha
    assert.equal(go.kind, 'traverse');
    assert.deepEqual(g.player, { map: 'cozinha', x: 1, y: 6, facing: 'right' });

    const back = g.move('left'); // Cozinha -> Quarto
    assert.equal(back.kind, 'traverse');
    assert.deepEqual(g.player, { map: 'quarto', x: 18, y: 6, facing: 'left' });
  }
  assert.deepEqual(g.session.config, before);
  assert.equal(g.session.steps.length, stepsBefore);
  assert.equal(g.session.blocked.length, blockedBefore);
  assert.equal(g.session.input, word);
  assert.equal(g.consistent(), true);
});

test('porta aberta não pode ser "empurrada" de novo (não há segundo `p`)', () => {
  const g = collectAndOpen(fresh());
  put(g, 'quarto', 18, 6, 'right');
  assert.equal(g.pushDoor('D0').kind, 'cannot-push');
  assert.equal(g.session.input, 'qp');
});

// ---------- fragmentos: janela de coleta e inércia ----------

test('fragmento do cômodo atual: push; pilha e lembranças espelham', () => {
  const g = solveQuarto(fresh());
  const r = stepTo(g, 'quarto', 9, 5, 'right');
  assert.equal(r.fragment.obj.id, 'F-Q1');
  assert.equal(r.fragment.memory.title, 'A casinha de janelas acesas');
  assert.equal(g.session.config.stack, 'QZ');
  assert.ok(g.collected.has('F-Q1'));
  assert.equal(g.consistent(), true);

  stepTo(g, 'quarto', 12, 10, 'left'); // F-Q2 em (13,10)... vindo da esquerda: (12,10)->(13,10)
  put(g, 'quarto', 12, 10, 'right');
  assert.equal(g.move('right').kind, 'moved');
  assert.equal(g.session.config.stack, 'QQZ');
  assert.equal(g.consistent(), true);
  assert.equal(g.memories.size, 2);
});

test('R4: depois de abrir a porta, os fragmentos do Quarto ficam inertes (Livre bloqueia, sem alterar o PDA)', () => {
  const g = collectAndOpen(fresh());
  const before = g.session.config;
  const f2 = world.maps.get('quarto').objects.find((o) => o.id === 'F-Q2');
  assert.equal(g.fragmentStatus(f2), 'dormant');
  const r = stepTo(g, 'quarto', 12, 10, 'right');
  assert.equal(r.kind, 'blocked');
  assert.match(r.result.message, /δ\(q1, q, Q\) é indefinida/);
  assert.deepEqual(g.session.config, before);
  assert.deepEqual(g.player, { map: 'quarto', x: 12, y: 10, facing: 'right' }); // não entrou no tile
  assert.equal(g.session.blocked.length, 1);
  assert.equal(g.consistent(), true);
});

test('R4: no modo Estrito, pisar num fragmento inerte REJEITA a execução', () => {
  const g = collectAndOpen(fresh());
  g.setMode('strict');
  const r = stepTo(g, 'quarto', 12, 10, 'right');
  assert.equal(r.kind, 'moved');
  assert.equal(r.rejected.kind, 'rejected');
  assert.equal(g.session.status, 'rejected');
  assert.equal(g.ended, true);
  assert.equal(g.move('left').kind, 'ended');
});

test('fragmento do cômodo seguinte: push em q1 (símbolo `c`)', () => {
  const g = collectAndOpen(fresh());
  solveCozinha(g);
  const r = stepTo(g, 'cozinha', 11, 7, 'down'); // F-C1 em (11,8), selado até o bolo ficar pronto
  assert.equal(r.fragment.obj.id, 'F-C1');
  assert.equal(g.session.config.stack, 'CQZ');
  assert.equal(g.session.input, 'qpc');
  assert.equal(g.consistent(), true);
});

// ---------- exploração nunca toca o PDA ----------

test('examinar segredos grava no Caderno e nunca chama o PDA', () => {
  const g = fresh();
  const snapshot = () => JSON.stringify([g.session.config, g.session.steps, g.session.blocked, g.session.input]);
  const before = snapshot();
  put(g, 'quarto', 3, 3, 'left'); // bed ocupa (1..2, 2..5)
  const r = g.interact();
  assert.equal(r.secretId, 'Q1');
  assert.equal(r.isNew, true);
  assert.equal(g.interact().isNew, false);
  assert.equal(g.notebookPages().length, 1);
  assert.equal(snapshot(), before);
});

test('túneis: mover pela boca do túnel e teleportar não toca o PDA', () => {
  const g = fresh();
  const before = JSON.stringify([g.session.config, g.session.steps, g.session.blocked]);
  const r = stepTo(g, 'quarto', 4, 4, 'left'); // boca sob a cama em (3,4)
  assert.equal(r.kind, 'moved');
  assert.equal(r.tunnel.id, 'tun-bed');
  g.teleportTo(r.tunnel.to);
  assert.deepEqual([g.player.x, g.player.y], [2, 9]); // dentro da tenda
  assert.equal(JSON.stringify([g.session.config, g.session.steps, g.session.blocked]), before);
});

test('colisão: paredes, móveis e a tenda (só entra pelo túnel) bloqueiam', () => {
  const g = fresh();
  assert.equal(stepTo(g, 'quarto', 1, 1, 'up').kind, 'wall');
  assert.equal(stepTo(g, 'quarto', 3, 3, 'left').kind, 'solid'); // cama
  assert.equal(stepTo(g, 'quarto', 6, 2, 'up').kind, 'solid'); // abajur em (6,1)
  assert.equal(stepTo(g, 'quarto', 6, 9, 'left').kind, 'moved'); // chão livre: (6,9) -> (5,9)
  assert.equal(stepTo(g, 'quarto', 5, 9, 'left').kind, 'solid'); // perímetro da tenda (coluna 4)
  assert.equal(stepTo(g, 'quarto', 3, 7, 'down').kind, 'solid'); // perímetro da tenda (linha 8)
});

// ---------- R1: só os cômodos permitidos são alcançáveis ----------

test('R1: em cada estado do PDA só os cômodos permitidos são alcançáveis', () => {
  const start = { map: 'quarto', x: 9, y: 9 };
  for (const s of PDA_DEFINITION.states.map((x) => x.id)) {
    const seen = reachableTiles(world, start, s);
    const rooms = new Set([...seen].map((k) => world.mapRoom(k.split(':')[0]).id));
    const allowed = new Set(world.data.rooms.filter((r) => world.isRoomAccessible(r.id, s)).map((r) => r.id));
    assert.deepEqual([...rooms].sort(), [...allowed].sort(), `estado ${s}`);
  }
});

test('R5′: sem segredos, em q0 o fragmento, a porta e todas as peças do puzzle são alcançáveis (túneis do próprio Quarto)', () => {
  const seen = reachableTiles(world, { map: 'quarto', x: 9, y: 9 }, 'q0', { tunnels: false });
  assert.ok(seen.has('quarto:10,5'), 'F-Q1');
  assert.ok(seen.has('quarto:18,6'), 'tile diante de D0');
  const withT = reachableTiles(world, { map: 'quarto', x: 9, y: 9 }, 'q0', { tunnels: true });
  for (const [x, y] of [[12, 9], [6, 2], [5, 2], [8, 1], [2, 10]]) assert.ok(withT.has(`quarto:${x},${y}`), `tile de interação (${x},${y})`);
  assert.equal(seen.has('quarto:2,10'), false, 'a lanterna só se alcança pelo túnel (mecânica do Quarto)');
});

test('a tenda só é alcançável pelo túnel (e a boca do túnel é alcançável sem segredos)', () => {
  const without = reachableTiles(world, { map: 'quarto', x: 9, y: 9 }, 'q0', { tunnels: false });
  const withT = reachableTiles(world, { map: 'quarto', x: 9, y: 9 }, 'q0', { tunnels: true });
  assert.equal(without.has('quarto:2,10'), false);
  assert.equal(withT.has('quarto:2,10'), true); // dentro da tenda (lanterna)
  assert.equal(without.has('quarto:3,4'), true); // boca do túnel
});

// ---------- R2 nos dados: toda interação emissora tem transição possível no seu cômodo ----------

test('cada fragmento tem transição de coleta definida no estado do seu cômodo', () => {
  for (const m of WORLD_DATA.maps) for (const o of m.objects.filter((x) => x.kind === 'fragment')) {
    const room = world.rooms.get(o.room);
    const stateId = PDA_DEFINITION.states[room.index].id;
    // topo possível ao chegar no cômodo: o fragmento do cômodo anterior ou Z0; testamos os dois topos de S
    const tops = room.index === 0 ? ['Z', 'Q'] : ['QCBJ'[room.index - 1], 'QCBJ'[room.index]];
    for (const top of tops) assert.ok(pda.canStep({ state: stateId, stack: top + 'Z' }, o.symbol).ok, `${o.id} com topo ${top}`);
  }
});

// ---------- reinício ----------

test('restart limpa PDA, lembranças e coleta; mantém o Caderno por padrão', () => {
  const g = collectAndOpen(fresh());
  put(g, 'quarto', 3, 3, 'left'); g.interact();
  g.restart();
  assert.deepEqual(g.session.config, { state: 'q0', stack: 'Z' });
  assert.equal(g.memories.size, 0);
  assert.equal(g.collected.size, 0);
  assert.equal(g.notebook.size, 1);
  g.restart({ keepNotebook: false });
  assert.equal(g.notebook.size, 0);
  assert.equal(g.consistent(), true);
});
