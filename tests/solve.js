/**
 * Soluções por controlador (nível de lógica): fazem as MESMAS interações do jogador, sem animação.
 * A navegação a pé é provada separadamente (tests/rooms.test.js usa tests/nav.js).
 */
import assert from 'node:assert/strict';

export const put = (g, map, x, y, facing = 'right') => { g.player = { map, x, y, facing }; };
export const stepTo = (g, map, x, y, dir) => { put(g, map, x, y, dir); return g.move(dir); };

/** Interage com o objeto em frente a (x,y) olhando `facing`. */
export function use(g, map, x, y, facing) {
  put(g, map, x, y, facing);
  const r = g.interact();
  assert.ok(r, `nada para interagir a partir de ${map}(${x},${y}) ${facing}`);
  return r;
}

export function solveQuarto(g) {
  for (const [x, y, f] of [[6, 2, 'up'], [5, 2, 'up'], [8, 1, 'up'], [2, 10, 'right']]) use(g, 'quarto', x, y, f);
  assert.ok(g.puzzleSolved('quarto-luzes'));
}

export function solveCozinha(g, { early = false } = {}) {
  use(g, 'cozinha', 2, 2, 'up'); // despensa: a receita
  use(g, 'cozinha', 14, 2, 'up'); // ovo
  use(g, 'cozinha', 10, 3, 'down'); // tigela
  use(g, 'cozinha', 6, 2, 'up'); // farinha
  use(g, 'cozinha', 10, 3, 'down');
  use(g, 'cozinha', 3, 8, 'down'); // pote da estrela
  use(g, 'cozinha', 10, 3, 'down');
  use(g, 'cozinha', 20, 3, 'up'); // liga o forno
  if (early) return;
  g.advance(20);
  assert.ok(g.puzzleSolved('cozinha-bolo'));
}

export const BIBLIO_STEPS = [
  [[6, 1, 'left'], [10, 7, 'down']], // céu
  [[2, 11, 'left'], [12, 7, 'down']], // jardim
  [[18, 11, 'left'], [14, 7, 'down']], // receitas
];

export function solveBiblioteca(g) {
  use(g, 'biblioteca', 15, 7, 'down'); // ficha do catálogo
  for (const [take, give] of BIBLIO_STEPS) { use(g, 'biblioteca', ...take); use(g, 'biblioteca', ...give); }
  assert.ok(g.puzzleSolved('biblioteca-livros'));
}

export const JARDIM_SEQ = [[5, 10, 'down'], [10, 10, 'down'], [12, 6, 'down']]; // azul, vermelho, amarelo

export function solveJardim(g) {
  use(g, 'jardim', 3, 3, 'up'); // balanço: a ordem das borboletas
  for (const [x, y, f] of JARDIM_SEQ) use(g, 'jardim', x, y, f);
  assert.ok(g.puzzleSolved('jardim-borboletas'));
}

/** Pisa em (x,y) vindo de um vizinho livre. */
export function stepOnto(g, map, x, y) {
  const w = g.world;
  for (const [dx, dy, dir] of [[0, 1, 'up'], [0, -1, 'down'], [1, 0, 'left'], [-1, 0, 'right']]) {
    const fx = x + dx; const fy = y + dy;
    if (!w.isBlocked(map, fx, fy) && !w.linkAt(map, fx, fy)) return stepTo(g, map, fx, fy, dir);
  }
  throw new Error(`sem vizinho livre para pisar em ${map}(${x},${y})`);
}

const FRAGS = {
  quarto: ['F-Q1', 'F-Q2', 'F-Q3'],
  cozinha: ['F-C1', 'F-C2', 'F-C3'],
  biblioteca: ['F-B1', 'F-B2', 'F-B3'],
  jardim: ['F-J1', 'F-J2', 'F-J3'],
};

export function collect(g, room, n) {
  for (const id of FRAGS[room].slice(0, n)) {
    const o = g.world.maps.get(room).objects.find((x) => x.id === id);
    const r = stepOnto(g, room, o.x, o.y);
    assert.ok(r.fragment, `coletou ${id}: ${JSON.stringify(r.kind)}`);
  }
}

export const DOOR_AT = { D0: ['quarto', 18, 6, 'right'], D1: ['cozinha', 22, 6, 'right'], D2: ['biblioteca', 24, 6, 'right'], D3: ['jardim', 20, 1, 'up'] };

export function openDoor(g, id) {
  const [m, x, y, f] = DOOR_AT[id];
  put(g, m, x, y, f);
  let r = g.pushDoor(id);
  if (r.kind === 'confirm') r = g.confirmPush(id);
  assert.equal(r.kind, 'opened', `${id}: ${r.kind}`);
}

export const PEDESTAL_AT = { Q: [12, 4], C: [3, 4], B: [16, 4], J: [7, 4] };

/** Devolve uma lembrança no pedestal do tipo dado. */
export function pop(g, type) {
  const [x, y] = PEDESTAL_AT[type];
  put(g, 'sotao', x, y + 1, 'up');
  return g.move('up');
}

/** Partida completa com n = [n1,n2,n3,n4] fragmentos por cômodo; deixa o jogador no Sótão com a pilha cheia. */
export function playUntilAttic(g, n = [1, 1, 1, 1]) {
  solveQuarto(g); collect(g, 'quarto', n[0]); openDoor(g, 'D0');
  solveCozinha(g); collect(g, 'cozinha', n[1]); openDoor(g, 'D1');
  solveBiblioteca(g); collect(g, 'biblioteca', n[2]); openDoor(g, 'D2');
  solveJardim(g); collect(g, 'jardim', n[3]); openDoor(g, 'D3');
  return g;
}

export function finishAttic(g, n = [1, 1, 1, 1]) {
  const last = [];
  for (const [t, c] of [['J', n[3]], ['B', n[2]], ['C', n[1]], ['Q', n[0]]]) {
    for (let i = 0; i < c; i++) last.push(pop(g, t));
  }
  const r = stepOnto(g, 'sotao', 8, 1);
  return { pops: last, ending: r };
}

/** Solucionadores robustos: funcionam a partir de QUALQUER estado intermediário (prova de ausência de beco, R9). */
export function solveAnyCozinha(g) {
  const src = { ovo: [14, 2, 'up'], farinha: [6, 2, 'up'], 'pote-estrela': [3, 8, 'down'] };
  for (let i = 0; i < 3; i++) {
    const next = ['ovo', 'farinha', 'pote-estrela'].find((_, k) => !g.mech.has(`bowl:${k}`));
    if (!next) break;
    use(g, 'cozinha', ...src[next]);
    use(g, 'cozinha', 10, 3, 'down');
  }
  if (!g.mech.has('oven:on')) use(g, 'cozinha', 20, 3, 'up');
  g.advance(20);
}

export function solveAnyBiblioteca(g) {
  const todo = [['sec-ceu:0', ...BIBLIO_STEPS[0]], ['sec-jardim:0', ...BIBLIO_STEPS[1]], ['sec-cozinha:0', ...BIBLIO_STEPS[2]]];
  for (const [mech, take, give] of todo) {
    if (g.mech.has(mech)) continue;
    use(g, 'biblioteca', ...take);
    use(g, 'biblioteca', ...give);
  }
}

export function solveAnyJardim(g) {
  for (let t = 0; t < 2 && !g.puzzleSolved('jardim-borboletas'); t++) for (const [x, y, f] of JARDIM_SEQ) use(g, 'jardim', x, y, f);
}
