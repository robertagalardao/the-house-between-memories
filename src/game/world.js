/**
 * Mundo do jogo — camada PURA (sem canvas, sem DOM, sem estado mutável).
 *
 * Só CONSULTA o autômato: tudo o que depende de progresso (cômodo acessível, porta
 * aberta) é DERIVADO do estado do PDA. Não existe variável de "porta aberta"
 * independente do autômato (docs/design-comodos.md, R1 e R7).
 */

import { PUZZLE_TYPES, puzzleParts, objectMechIds } from './puzzles.js';

/** Únicos tipos de objeto que emitem símbolo de entrada (R2). `mechanism` NÃO emite. */
export const EMITTING_KINDS = new Set(['fragment', 'door', 'pedestal', 'photos']);

export const DIRS = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

const inFootprint = (o, x, y) => {
  const w = o.w ?? 1;
  const h = o.h ?? 1;
  return x >= o.x && x < o.x + w && y >= o.y && y < o.y + h;
};

export class World {
  /**
   * @param data  { rooms, maps, links }
   * @param pdaDef definição formal do PDA (para a ordem dos estados e os símbolos)
   */
  constructor(data, pdaDef) {
    this.data = data;
    this.pdaDef = pdaDef;
    this.stateOrder = pdaDef.states.map((s) => s.id);
    this.rooms = new Map(data.rooms.map((r) => [r.id, r]));
    this.maps = new Map(data.maps.map((m) => [m.id, m]));
    this.links = data.links;
    this.puzzles = new Map((data.puzzles ?? []).map((p) => [p.id, p]));
    this.clues = data.clues ?? {};
  }

  /** O puzzle obrigatório de um cômodo (ou undefined). */
  roomPuzzle(roomId) {
    return [...this.puzzles.values()].find((p) => p.room === roomId);
  }

  // ---------- estado do PDA → mundo ----------

  stateIndex(stateId) {
    return this.stateOrder.indexOf(stateId);
  }

  mapRoom(mapId) {
    return this.rooms.get(this.maps.get(mapId).room);
  }

  /** Um cômodo é acessível se o estado do PDA já o alcançou. */
  isRoomAccessible(roomId, stateId) {
    return this.stateIndex(stateId) >= this.rooms.get(roomId).index;
  }

  /** Fase de uma porta de fronteira: derivada do estado, nunca armazenada. */
  doorPhase(link, stateId) {
    return this.stateIndex(stateId) > link.frontier ? 'open' : 'locked';
  }

  /** Uma ligação (porta ou atalho) está aberta para travessia? */
  linkOpen(link, stateId, flags = new Set()) {
    if (link.kind === 'door') return this.doorPhase(link, stateId) === 'open';
    return this.stateIndex(stateId) >= this.stateIndex(link.minState) && (!link.flag || flags.has(link.flag));
  }

  /** Só se empurra uma porta FECHADA e só pelo lado do cômodo de origem (a fronteira). */
  canPush(link, mapId, stateId) {
    return (
      link.kind === 'door' &&
      this.doorPhase(link, stateId) === 'locked' &&
      this.mapRoom(mapId).index === link.frontier
    );
  }

  /** Ligação cuja ponta está na célula (mapId, x, y). */
  linkAt(mapId, x, y) {
    for (const link of this.links) {
      for (const [end, other] of [['a', 'b'], ['b', 'a']]) {
        const e = link[end];
        if (e.map === mapId && e.x === x && e.y === y) return { link, end, here: e, other: link[other] };
      }
    }
    return null;
  }

  // ---------- geometria ----------

  inBounds(mapId, x, y) {
    const m = this.maps.get(mapId);
    return x >= 0 && y >= 0 && x < m.w && y < m.h;
  }

  isWallTile(mapId, x, y) {
    if (!this.inBounds(mapId, x, y)) return true;
    return this.maps.get(mapId).tiles[y][x] === '#';
  }

  objectsAt(mapId, x, y) {
    return this.maps.get(mapId).objects.filter((o) => inFootprint(o, x, y));
  }

  /** O objeto impede passar por (x, y)? */
  objectBlocks(obj, x, y) {
    if (obj.kind === 'tent') return !obj.interior.some((t) => t.x === x && t.y === y);
    return Boolean(obj.solid);
  }

  /** Tile bloqueado por parede ou objeto sólido (ignora ligações: veja linkAt). */
  isBlocked(mapId, x, y, extraObjects = null) {
    if (this.isWallTile(mapId, x, y)) return true;
    const objs = extraObjects ?? this.objectsAt(mapId, x, y);
    return objs.some((o) => this.objectBlocks(o, x, y));
  }

  // ---------- validação do mundo ----------

  /** Retorna lista de erros (vazia = mundo válido). */
  validate() {
    const errors = [];
    const err = (m) => errors.push(m);
    const def = this.pdaDef;
    const collectSymbols = def.sigma.filter((s) => s.kind === 'coletar').map((s) => s.symbol);

    const dups = (arr) => arr.filter((x, i) => arr.indexOf(x) !== i);
    dups(this.data.rooms.map((r) => r.id)).forEach((x) => err(`Cômodo duplicado: ${x}`));
    dups(this.data.maps.map((m) => m.id)).forEach((x) => err(`Mapa duplicado: ${x}`));

    for (const room of this.data.rooms) {
      if (room.index < 0 || room.index >= def.states.length) err(`Cômodo ${room.id}: índice fora dos estados do PDA.`);
    }

    const objectIds = [];
    for (const m of this.data.maps) {
      if (!this.rooms.has(m.room)) err(`Mapa ${m.id}: cômodo inexistente (${m.room}).`);
      if (m.tiles.length !== m.h || m.tiles.some((r) => r.length !== m.w)) err(`Mapa ${m.id}: dimensões não conferem com tiles.`);
      if (this.isBlocked(m.id, m.spawn.x, m.spawn.y)) err(`Mapa ${m.id}: spawn em tile bloqueado.`);

      for (const o of m.objects) {
        objectIds.push(o.id);
        if (!inBounds(m, o)) err(`Objeto ${o.id}: fora do mapa ${m.id}.`);
        const emits = EMITTING_KINDS.has(o.kind);
        if (!emits && 'symbol' in o) err(`Objeto ${o.id} (${o.kind}) não pode ter símbolo: só ${[...EMITTING_KINDS].join(', ')} emitem (R2).`);
        if (o.kind === 'fragment') {
          const room = this.rooms.get(o.room);
          if (!room) err(`Fragmento ${o.id}: cômodo inexistente (${o.room}).`);
          else {
            if (room.id !== m.room) err(`Fragmento ${o.id}: pertence a ${o.room} mas está no mapa de ${m.room}.`);
            if (o.symbol !== collectSymbols[room.index]) {
              err(`Fragmento ${o.id}: símbolo "${o.symbol}" ≠ símbolo de coleta do cômodo (${collectSymbols[room.index]}).`);
            }
          }
          if (this.isWallTile(m.id, o.x, o.y)) err(`Fragmento ${o.id}: dentro de parede.`);
        }
        if (o.kind === 'tunnel') {
          if (!o.to || this.isBlocked(m.id, o.to.x, o.to.y)) err(`Túnel ${o.id}: destino bloqueado ou ausente.`);
        }
        if (o.kind === 'examine' && !o.secret && !o.clue && !(o.lines?.length)) err(`Objeto ${o.id}: examinável sem texto.`);
        if (o.secret && !this.data.pages?.[o.secret]) err(`Objeto ${o.id}: segredo ${o.secret} sem página no caderno.`);
        if (o.clue && !this.clues[o.clue]) err(`Objeto ${o.id}: pista ${o.clue} inexistente.`);
        if (o.kind === 'receptor' && (!o.puzzle || !o.accepts?.length)) err(`Receptor ${o.id}: precisa de puzzle e accepts.`);
        if (o.kind === 'pickup' && !o.item) err(`Item ${o.id}: sem item.`);
        if (['receptor', 'pickup', 'oven', 'valve'].includes(o.kind) && o.puzzle && !this.puzzles.has(o.puzzle)) err(`Objeto ${o.id}: puzzle inexistente (${o.puzzle}).`);
        if (o.kind === 'pedestal' && !['Q', 'C', 'B', 'J'].includes(o.symbol)) err(`Pedestal ${o.id}: símbolo inválido (${o.symbol}).`);
        if (o.kind === 'photos' && o.symbol !== 'f') err(`Fotografias ${o.id}: o símbolo é "f".`);
        if (o.kind === 'mechanism') {
          if (!this.puzzles.has(o.puzzle)) err(`Mecanismo ${o.id}: puzzle inexistente (${o.puzzle}).`);
          if (!o.onLines?.length || !o.againLines?.length) err(`Mecanismo ${o.id}: faltam textos (onLines/againLines).`);
        }
      }
    }
    dups(objectIds).forEach((x) => err(`Objeto duplicado: ${x}`));

    this.#validatePuzzles(err);

    for (const link of this.links) {
      const ends = [link.a, link.b];
      for (const e of ends) {
        if (!this.maps.has(e.map)) { err(`Ligação ${link.id}: mapa inexistente (${e.map}).`); continue; }
        if (!this.isWallTile(e.map, e.x, e.y)) err(`Ligação ${link.id}: a ponta em ${e.map} deve estar sobre uma parede.`);
        if (this.isBlocked(e.map, e.exit.x, e.exit.y)) err(`Ligação ${link.id}: saída em ${e.map} está bloqueada.`);
      }
      if (ends.some((e) => !this.maps.has(e.map))) continue;
      const ia = this.mapRoom(link.a.map).index;
      const ib = this.mapRoom(link.b.map).index;

      if (link.kind === 'door') {
        if ('symbol' in link && link.symbol !== 'p') err(`Porta ${link.id}: o símbolo de passagem é "p".`);
        if (!(Math.min(ia, ib) === link.frontier && Math.max(ia, ib) === link.frontier + 1)) {
          err(`Porta ${link.id}: deve ligar os cômodos ${link.frontier} e ${link.frontier + 1} (liga ${ia} e ${ib}).`);
        }
      } else if (link.kind === 'shortcut') {
        // R8: atalhos nunca emitem símbolo e só conectam ambientes já acessíveis.
        if ('symbol' in link) err(`Atalho ${link.id}: atalhos não geram símbolo (R8).`);
        const min = this.stateIndex(link.minState);
        if (min < 0) err(`Atalho ${link.id}: estado mínimo inexistente (${link.minState}).`);
        else if (min < Math.max(ia, ib)) {
          err(`Atalho ${link.id}: estado mínimo ${link.minState} não alcança todos os cômodos ligados (R8).`);
        }
      } else {
        err(`Ligação ${link.id}: tipo desconhecido (${link.kind}).`);
      }
    }
    dups(this.links.map((l) => l.id)).forEach((x) => err(`Ligação duplicada: ${x}`));
    return errors;
  }

  /**
   * Puzzles (R3′, R5′, R9, R10): são de mundo, nunca emitem símbolo, e toda pista
   * obrigatória está em cômodo de índice ≤ o do puzzle (grafo de dependências acíclico).
   */
  #validatePuzzles(err) {
    const ids = [...this.puzzles.keys()];
    if (new Set(ids).size !== (this.data.puzzles ?? []).length) err('Puzzle duplicado.');
    const allObjects = this.data.maps.flatMap((m) => m.objects.map((o) => ({ ...o, mapRoom: m.room })));
    const roomsWithPuzzle = new Set();

    for (const p of this.puzzles.values()) {
      const room = this.rooms.get(p.room);
      if (!room) { err(`Puzzle ${p.id}: cômodo inexistente (${p.room}).`); continue; }
      if (roomsWithPuzzle.has(p.room)) err(`Puzzle ${p.id}: o cômodo ${p.room} já tem um puzzle obrigatório.`);
      roomsWithPuzzle.add(p.room);
      if (!PUZZLE_TYPES[p.type]) { err(`Puzzle ${p.id}: tipo desconhecido (${p.type}).`); continue; }

      const mine = allObjects.filter((x) => x.puzzle === p.id);
      for (const o of mine) {
        if (o.mapRoom !== p.room) err(`Puzzle ${p.id}: o objeto ${o.id} deve estar no cômodo do puzzle (R10).`);
      }
      if (p.type === 'sequence') {
        for (const vid of p.sequence ?? []) {
          const v = allObjects.find((x) => x.id === vid);
          if (!v || v.kind !== 'valve' || v.puzzle !== p.id) err(`Puzzle ${p.id}: ${vid} deve ser uma válvula deste puzzle.`);
        }
        if (!(p.sequence?.length >= 2)) err(`Puzzle ${p.id}: a sequência precisa de ao menos 2 válvulas.`);
      } else {
        const producible = new Set(mine.flatMap(objectMechIds));
        for (const part of puzzleParts(p)) {
          if (p.type === 'lights') {
            const o = allObjects.find((x) => x.id === part);
            if (!o) err(`Puzzle ${p.id}: peça inexistente (${part}).`);
            else if (o.kind !== 'mechanism' || o.puzzle !== p.id) err(`Puzzle ${p.id}: ${part} deve ser um mecanismo deste puzzle.`);
            else if (o.mapRoom !== p.room) err(`Puzzle ${p.id}: a peça ${part} deve estar no cômodo do puzzle (R10).`);
          } else if (!producible.has(part)) err(`Puzzle ${p.id}: nenhum objeto produz a peça ${part}.`);
        }
      }
      for (const cid of p.clues ?? []) {
        const holders = allObjects.filter((x) => x.clue === cid);
        if (!this.clues[cid]) err(`Puzzle ${p.id}: pista inexistente (${cid}).`);
        else if (!holders.length) err(`Puzzle ${p.id}: a pista ${cid} não está em nenhum objeto.`);
        for (const h of holders) {
          if (this.rooms.get(h.mapRoom).index > room.index) {
            err(`Puzzle ${p.id}: a pista ${cid} está num cômodo posterior (${h.mapRoom}); viola R10.`);
          }
        }
      }
    }
  }
}

function inBounds(m, o) {
  const w = o.w ?? 1;
  const h = o.h ?? 1;
  return o.x >= 0 && o.y >= 0 && o.x + w <= m.w && o.y + h <= m.h;
}

/**
 * Tiles alcançáveis a pé (busca em largura) a partir de um ponto, num dado estado do PDA.
 * Usada em testes (R1: só cômodos permitidos; R5: solvabilidade sem segredos).
 *
 * @param opts.tunnels   considerar túneis (exploração)
 * @param opts.flags     flags de atalhos abertos
 * @param opts.collected ids de fragmentos já coletados (não bloqueiam; só informativo)
 */
export function reachableTiles(world, start, stateId, { tunnels = true, flags = new Set() } = {}) {
  const key = (m, x, y) => `${m}:${x},${y}`;
  const seen = new Set([key(start.map, start.x, start.y)]);
  const queue = [start];
  while (queue.length) {
    const cur = queue.shift();
    const visit = (map, x, y) => {
      const k = key(map, x, y);
      if (!seen.has(k)) { seen.add(k); queue.push({ map, x, y }); }
    };
    for (const { dx, dy } of Object.values(DIRS)) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const link = world.linkAt(cur.map, nx, ny);
      if (link) {
        if (world.linkOpen(link.link, stateId, flags)) visit(link.other.map, link.other.exit.x, link.other.exit.y);
        continue;
      }
      if (world.isBlocked(cur.map, nx, ny)) continue;
      visit(cur.map, nx, ny);
      if (tunnels) {
        for (const o of world.objectsAt(cur.map, nx, ny)) {
          if (o.kind === 'tunnel') visit(cur.map, o.to.x, o.to.y);
        }
      }
    }
  }
  return seen;
}
