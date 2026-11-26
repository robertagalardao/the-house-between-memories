/**
 * Navegação de teste: leva o jogador a um tile pelas MESMAS ações do jogo (g.move, túneis),
 * em vez de teletransportar. Serve para provar que um puzzle é solucionável a pé (R5′).
 */
import assert from 'node:assert/strict';
import { DIRS } from '../src/game/world.js';

const DIR_NAMES = Object.keys(DIRS);

/** Menor caminho (lista de direções) até (x,y) no mapa atual; null se inalcançável. */
export function pathTo(g, goal) {
  const { map } = g.player;
  const w = g.world;
  const visible = g.visibleObjects(map);
  const fragAt = (x, y) => visible.some((o) => o.kind === 'fragment' && o.x === x && o.y === y);
  const key = (x, y) => `${x},${y}`;
  const start = { x: g.player.x, y: g.player.y, path: [] };
  const seen = new Set([key(start.x, start.y)]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    if (cur.x === goal.x && cur.y === goal.y) return cur.path;
    for (const dir of DIR_NAMES) {
      const { dx, dy } = DIRS[dir];
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (w.linkAt(map, nx, ny)) continue; // portas ficam fora desta navegação
      if (w.isBlocked(map, nx, ny)) continue;
      const isGoal = nx === goal.x && ny === goal.y;
      if (fragAt(nx, ny) && !isGoal) continue; // não coleta fragmentos sem querer
      const tunnel = w.objectsAt(map, nx, ny).find((o) => o.kind === 'tunnel');
      const dest = tunnel ? tunnel.to : { x: nx, y: ny };
      const k = key(dest.x, dest.y);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push({ x: dest.x, y: dest.y, path: [...cur.path, dir] });
    }
  }
  return null;
}

/** Anda até (x,y) pelo caminho mais curto, usando g.move (e teleporte dos túneis). */
export function walkTo(g, x, y) {
  const path = pathTo(g, { x, y });
  assert.ok(path, `(${x},${y}) alcançável a partir de (${g.player.x},${g.player.y})`);
  for (const dir of path) {
    const r = g.move(dir);
    assert.equal(r.kind, 'moved', `passo ${dir}: ${r.kind}`);
    if (r.tunnel) g.teleportTo(r.tunnel.to);
  }
  return path.length;
}

/** Vai até (x,y), vira para `facing` (batendo no objeto sólido) e interage. */
export function useAt(g, x, y, facing) {
  walkTo(g, x, y);
  g.move(facing); // sólido/parede: só vira o jogador
  const r = g.interact();
  assert.ok(r, `nada para interagir em frente a (${x},${y}) olhando ${facing}`);
  return r;
}

/** As quatro interações do puzzle do Quarto, na ordem pedida (índices em PLAN). */
export const QUARTO_PLAN = [
  { id: 'desk', x: 12, y: 9, facing: 'up' },
  { id: 'lamp', x: 6, y: 2, facing: 'up' },
  { id: 'strings', x: 5, y: 2, facing: 'up' },
  { id: 'window', x: 8, y: 1, facing: 'up' },
  { id: 'lantern', x: 2, y: 10, facing: 'right' },
];
