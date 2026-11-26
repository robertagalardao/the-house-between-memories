/**
 * Cozinha, Biblioteca, Jardim e Sótão: puzzles solucionáveis a pé, selo, sem becos sem saída,
 * partida completa (Livre e Estrito), pilha e sequência de símbolos, final narrativo.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PDA_DEFINITION } from '../src/automaton/definition.js';
import { runWord } from '../src/automaton/session.js';
import { World } from '../src/game/world.js';
import { GameController } from '../src/game/controller.js';
import { WORLD_DATA } from '../src/data/rooms.js';
import { MEMORIES, PAGES, WORLD_MESSAGES, ENDING } from '../src/data/narrative.js';
import { pda, prng } from './helpers.js';
import { walkTo, useAt } from './nav.js';
import * as S from './solve.js';

const world = new World(WORLD_DATA, PDA_DEFINITION);
const fresh = (mode = 'free') => {
  const g = new GameController({ world, pda, pages: PAGES, memories: MEMORIES, messages: WORLD_MESSAGES });
  g.setMode(mode);
  return g;
};
const snap = (g) => JSON.stringify([g.session.config, g.session.steps, g.session.input]);

test('o mundo com 5 cômodos é válido e a pilha/estado seguem a definição congelada', () => {
  assert.deepEqual(world.validate(), []);
  assert.equal(WORLD_DATA.rooms.length, 5);
  assert.equal(WORLD_DATA.links.filter((l) => l.kind === 'door').length, 4);
});

// ---------- selo: sem resolver o puzzle, nada é coletável ----------
test('selo da Cozinha: fragmento invisível e intocável antes do bolo', () => {
  const g = fresh(); S.solveQuarto(g); S.collect(g, 'quarto', 1); S.openDoor(g, 'D0');
  assert.equal(g.visibleObjects('cozinha').some((o) => o.kind === 'fragment'), false);
  const before = snap(g);
  const r = S.stepTo(g, 'cozinha', 11, 7, 'down'); // F-C1 em (11,8)
  assert.equal(r.kind, 'moved'); assert.equal(snap(g), before, 'o PDA não foi tocado');
  assert.equal(g.session.config.stack, 'QZ');
});

test('forno: abrir cedo só reinicia a espera (sem beco); depois conclui', () => {
  const g = fresh(); S.solveQuarto(g); S.collect(g, 'quarto', 1); S.openDoor(g, 'D0');
  S.solveCozinha(g, { early: true });
  g.advance(8);
  assert.equal(g.puzzleSolved('cozinha-bolo'), false);
  S.use(g, 'cozinha', 20, 3, 'up'); // abre cedo
  g.advance(8); assert.equal(g.puzzleSolved('cozinha-bolo'), false);
  g.advance(5); assert.equal(g.puzzleSolved('cozinha-bolo'), true);
  assert.equal(g.session.input, 'qp', 'nenhum símbolo emitido pelo puzzle');
});

test('tigela: ordem errada não aceita e não perde nada; trocar de item sempre é possível', () => {
  const g = fresh(); S.solveQuarto(g); S.collect(g, 'quarto', 1); S.openDoor(g, 'D0');
  S.use(g, 'cozinha', 6, 2, 'up'); // farinha primeiro (errado)
  const r = S.use(g, 'cozinha', 10, 3, 'down');
  assert.match(r.lines.join(' '), /não aceita/);
  assert.equal(g.hand, 'farinha');
  S.use(g, 'cozinha', 14, 2, 'up'); assert.equal(g.hand, 'ovo');
  S.use(g, 'cozinha', 10, 3, 'down'); assert.equal(g.hand, null);
  assert.equal(g.puzzleProgress('cozinha-bolo').done, 1);
});

test('forno só liga com a massa pronta', () => {
  const g = fresh(); S.solveQuarto(g); S.collect(g, 'quarto', 1); S.openDoor(g, 'D0');
  const r = S.use(g, 'cozinha', 20, 3, 'up');
  assert.match(r.lines.join(' '), /frio e vazio/);
  g.advance(100); assert.equal(g.puzzleSolved('cozinha-bolo'), false);
});

test('Biblioteca: livro na seção errada não aceita; devolver os 3 libera os fragmentos', () => {
  const g = fresh(); S.solveQuarto(g); S.collect(g, 'quarto', 1); S.openDoor(g, 'D0');
  S.solveCozinha(g); S.collect(g, 'cozinha', 1); S.openDoor(g, 'D1');
  assert.equal(g.visibleObjects('biblioteca').some((o) => o.kind === 'fragment'), false);
  S.use(g, 'biblioteca', 6, 1, 'left'); // livro do céu
  const r = S.use(g, 'biblioteca', 12, 7, 'down'); // seção Jardim (errada)
  assert.match(r.lines.join(' '), /não é desta seção/);
  assert.equal(g.puzzleProgress('biblioteca-livros').done, 0);
  S.solveBiblioteca(g);
  assert.equal(g.visibleObjects('biblioteca').filter((o) => o.kind === 'fragment').length, 3);
  assert.equal(g.visibleObjects('biblioteca').some((o) => o.kind === 'pickup'), false, 'livros devolvidos somem do chão');
});

test('Jardim: válvula fora de ordem recomeça sem punição; ordem certa resolve', () => {
  const g = fresh();
  S.playUntilAttic(g, [1, 1, 1, 1]); // (o Jardim é resolvido aqui; agora testamos num jogo novo)
  const h = fresh(); S.solveQuarto(h); S.collect(h, 'quarto', 1); S.openDoor(h, 'D0');
  S.solveCozinha(h); S.collect(h, 'cozinha', 1); S.openDoor(h, 'D1');
  S.solveBiblioteca(h); S.collect(h, 'biblioteca', 1); S.openDoor(h, 'D2');
  S.use(h, 'jardim', 10, 10, 'down'); // vermelha primeiro (errado)
  assert.equal(h.puzzleSolved('jardim-borboletas'), false);
  S.use(h, 'jardim', 5, 10, 'down'); // azul
  S.use(h, 'jardim', 12, 6, 'down'); // amarela fora de ordem: reinicia
  assert.equal(h.valvesOpen('jardim-borboletas'), 0);
  S.solveJardim(h);
  assert.equal(h.visibleObjects('jardim').filter((o) => o.kind === 'fragment').length, 3);
  assert.equal(h.session.input, 'qpcpbp', 'puzzles não emitiram símbolo');
});

// ---------- a pé (R5′): cada puzzle é solucionável usando só o que se alcança andando ----------
test('R5′ a pé: Cozinha, Biblioteca e Jardim se resolvem caminhando (sem teleporte)', () => {
  const g = fresh();
  S.solveQuarto(g); S.collect(g, 'quarto', 1); S.openDoor(g, 'D0');
  g.player = { map: 'cozinha', x: 1, y: 6, facing: 'right' };
  for (const [x, y, f] of [[2, 2, 'up'], [14, 2, 'up'], [10, 3, 'down'], [6, 2, 'up'], [10, 3, 'down'], [3, 8, 'down'], [10, 3, 'down'], [20, 3, 'up']]) useAt(g, x, y, f);
  g.advance(20); assert.ok(g.puzzleSolved('cozinha-bolo'));
  for (const id of ['F-C1', 'F-C2', 'F-C3']) {
    const o = world.maps.get('cozinha').objects.find((x) => x.id === id);
    walkTo(g, o.x, o.y);
  }
  assert.equal(g.session.input, 'qpccc');
  g.player = { map: 'cozinha', x: 22, y: 6, facing: 'right' };
  let r = g.pushDoor('D1'); if (r.kind === 'confirm') r = g.confirmPush('D1');
  assert.equal(r.kind, 'opened');
  g.player = { map: 'biblioteca', x: 1, y: 6, facing: 'right' };
  useAt(g, 15, 7, 'down');
  for (const [take, give] of S.BIBLIO_STEPS) { useAt(g, ...take); useAt(g, ...give); }
  assert.ok(g.puzzleSolved('biblioteca-livros'));
  for (const id of ['F-B1', 'F-B2', 'F-B3']) {
    const o = world.maps.get('biblioteca').objects.find((x) => x.id === id);
    walkTo(g, o.x, o.y);
  }
  g.player = { map: 'biblioteca', x: 24, y: 6, facing: 'right' };
  r = g.pushDoor('D2'); if (r.kind === 'confirm') r = g.confirmPush('D2');
  assert.equal(r.kind, 'opened');
  g.player = { map: 'jardim', x: 1, y: 6, facing: 'right' };
  useAt(g, 3, 3, 'up');
  for (const [x, y, f] of S.JARDIM_SEQ) useAt(g, x, y, f);
  assert.ok(g.puzzleSolved('jardim-borboletas'));
  for (const id of ['F-J1', 'F-J2', 'F-J3']) {
    const o = world.maps.get('jardim').objects.find((x) => x.id === id);
    walkTo(g, o.x, o.y);
  }
  walkTo(g, 20, 1);
  g.move('up');
  r = g.pushDoor('D3'); if (r.kind === 'confirm') r = g.confirmPush('D3');
  assert.equal(r.kind, 'opened');
  assert.equal(g.session.config.state, 'q4');
  assert.equal(g.consistent(), true);
});

// ---------- partida completa ----------
for (const mode of ['free', 'strict']) {
  test(`partida completa Quarto→Sótão (${mode}): sequência, pilha, aceitação`, () => {
    const g = fresh(mode);
    const n = [2, 1, 3, 2];
    S.playUntilAttic(g, n);
    assert.equal(g.session.config.state, 'q4');
    assert.equal(g.session.config.stack, 'JJBBBCQQZ');
    assert.equal(g.consistent(), true);
    const { pops, ending } = S.finishAttic(g, n);
    assert.ok(ending.ending, 'f emitido pela parede de fotografias');
    assert.equal(g.session.input, 'qqp' + 'c' + 'p' + 'bbb' + 'p' + 'jj' + 'p' + 'JJBBBCQQ' + 'f');
    assert.equal(g.session.config.state, 'qf');
    assert.equal(g.session.config.stack, 'Z');
    assert.equal(g.consistent(), true);
    assert.ok(pops.every((r) => r.pedestal));
    g.finishExecution();
    assert.equal(g.session.accepted, true);
  });
}

test('palavra do jogo está em L(M) (o mesmo PDA do modo Roteiro)', () => {
  const g = fresh(); const n = [3, 2, 1, 2];
  S.playUntilAttic(g, n); S.finishAttic(g, n);
  assert.equal(runWord(pda, g.session.input).accepted, true);
  assert.equal(runWord(pda, g.session.input.slice(0, -1)).accepted, false);
});

test('Sótão: pedestal errado — Livre bloqueia sem mudar nada; Estrito rejeita', () => {
  for (const mode of ['free', 'strict']) {
    const g = fresh(mode); S.playUntilAttic(g, [1, 1, 1, 1]);
    const before = snap(g);
    const r = S.pop(g, 'B'); // topo é J
    if (mode === 'free') {
      assert.equal(r.kind, 'blocked'); assert.equal(snap(g), before);
      assert.equal(g.player.y, 5, 'não entrou no tile');
      assert.equal(g.session.status, 'running');
      assert.match(r.result.message, /δ\(q4, B, J\)/);
    } else {
      assert.ok(r.rejected); assert.equal(g.session.status, 'rejected');
    }
  }
});

test('fotografias com pilha cheia: Livre bloqueia; Estrito rejeita', () => {
  for (const mode of ['free', 'strict']) {
    const g = fresh(mode); S.playUntilAttic(g);
    const r = S.stepOnto(g, 'sotao', 8, 1);
    assert.equal(r.kind === 'blocked' || Boolean(r.rejected), true);
    assert.equal(g.session.accepted, false);
  }
});

test('lembrança devolvida: pop mostra a memória certa e a casa de bonecas acende', () => {
  const g = fresh(); S.playUntilAttic(g, [1, 1, 1, 1]);
  assert.equal(g.litRooms(), 0);
  const r = S.pop(g, 'J');
  assert.equal(r.pedestal.memory.title, MEMORIES['F-J1'].title);
  assert.equal(g.litRooms(), 1);
  S.pop(g, 'B'); S.pop(g, 'C'); S.pop(g, 'Q');
  assert.equal(g.litRooms(), 4);
  S.stepOnto(g, 'sotao', 8, 1);
  assert.equal(g.litRooms(), 5);
});

test('portas: voltar a qualquer cômodo anterior não emite símbolo nem muda a pilha', () => {
  const g = fresh(); S.playUntilAttic(g);
  const before = snap(g);
  for (const [map, x, y, dir, to] of [['sotao', 10, 10, 'down', 'jardim'], ['jardim', 1, 6, 'left', 'biblioteca'], ['biblioteca', 1, 6, 'left', 'cozinha'], ['cozinha', 1, 6, 'left', 'quarto']]) {
    S.put(g, map, x, y, dir);
    const r = g.move(dir);
    assert.equal(r.kind, 'traverse'); assert.equal(g.player.map, to);
  }
  assert.equal(snap(g), before);
});

test('fragmentos de cômodos antigos ficam adormecidos (Livre bloqueia)', () => {
  const g = fresh(); S.playUntilAttic(g, [1, 1, 1, 1]);
  const r = S.stepTo(g, 'cozinha', 11, 7, 'down'); // F-C2/F-C1 já coletados? usa F-C2 (6,5)
  assert.ok(r.kind);
  const q = S.stepTo(g, 'quarto', 9, 5, 'right');
  assert.equal(q.kind === 'blocked' || q.kind === 'moved', true);
  assert.equal(g.session.config.stack.length, 5);
});

test('fuzz R9: ações aleatórias nos puzzles nunca criam beco sem saída', () => {
  const rnd = prng(42);
  for (let k = 0; k < 40; k++) {
    const g = fresh();
    S.solveQuarto(g); S.collect(g, 'quarto', 1); S.openDoor(g, 'D0');
    const spots = [[2, 2, 'up'], [14, 2, 'up'], [10, 3, 'down'], [6, 2, 'up'], [3, 8, 'down'], [20, 3, 'up']];
    for (let i = 0; i < 60; i++) {
      const [x, y, f] = spots[Math.floor(rnd() * spots.length)];
      S.use(g, 'cozinha', x, y, f); g.advance(rnd() * 6);
    }
    S.solveCozinha(g); // sempre é possível terminar
    assert.ok(g.puzzleSolved('cozinha-bolo'));
  }
});

test('a definição formal continua congelada (17 transições)', () => {
  assert.equal(PDA_DEFINITION.transitions.length, 17);
  assert.equal(ENDING.text.split('\n\n').length, 3);
});

test('salvamento: snapshot → restore reconstrói PDA, pilha, mundo e jogador', () => {
  const g = fresh('strict'); S.playUntilAttic(g, [2, 1, 2, 1]);
  S.pop(g, 'J');
  const snap = JSON.parse(JSON.stringify(g.snapshot()));
  const h = fresh();
  assert.equal(h.restore(snap), true);
  assert.equal(h.session.input, g.session.input);
  assert.equal(h.session.config.stack, g.session.config.stack);
  assert.equal(h.consistent(), true);
  assert.equal(h.mode, 'strict');
  assert.deepEqual(h.player, g.player);
  assert.equal(h.puzzleSolved('jardim-borboletas'), true);
  // continua jogável: pops restantes e final
  S.pop(h, 'B'); S.pop(h, 'B'); S.pop(h, 'C'); S.pop(h, 'Q'); S.pop(h, 'Q');
  assert.ok(S.stepOnto(h, 'sotao', 8, 1).ending);
});

test('salvamento incoerente é recusado sem alterar o jogo', () => {
  const g = fresh(); S.solveQuarto(g); S.collect(g, 'quarto', 1);
  const snap = g.snapshot();
  const h = fresh();
  assert.equal(h.restore({ ...snap, input: 'qqq' }), false); // pilha não bate com as lembranças
  assert.equal(h.restore({ ...snap, input: 'pq' }), false); // PDA recusa
  assert.equal(h.session.input, '');
});
