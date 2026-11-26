/**
 * Controlador do jogo — a ÚNICA ponte entre o mundo e o PDA.
 *
 * Lógica discreta (em tiles), sem canvas nem DOM, para ser testável em Node.
 * Garantias (testadas em tests/world.test.js):
 *   - atravessar uma porta ABERTA (nos dois sentidos) nunca chama o PDA;
 *   - só fragmento, porta-fronteira fechada, pedestal e fotografias emitem símbolo (R2);
 *   - interações exploratórias (examinar, túneis, atalhos) nunca chamam o PDA;
 *   - a pilha de lembranças é atualizada só quando o PDA aplica um passo.
 */
import { Session } from '../automaton/session.js';
import { DIRS } from './world.js';
import { MemoryStack } from './memories.js';
import { puzzleProgress, isPuzzleSolved } from './puzzles.js';

const INTERACTIVE = new Set(['examine', 'mechanism', 'pickup', 'receptor', 'oven', 'valve']);

export class GameController {
  #listeners = [];

  /**
   * @param {object} deps { world, pda, pages, memories, messages }
   */
  constructor({ world, pda, pages, memories, messages }) {
    this.world = world;
    this.pda = pda;
    this.pages = pages;
    this.memoryData = memories;
    this.messages = messages;
    this.session = new Session(pda);
    this.mode = 'free'; // 'free' | 'strict'
    this.memories = new MemoryStack();
    this.collected = new Set();
    this.confirmed = new Set();
    this.notebook = new Set();
    this.flags = new Set(); // flags de atalhos abertos (exploração; nunca tocam o PDA)
    this.mech = new Set(); // mecanismos de puzzle acionados (mundo; nunca tocam o PDA)
    this.clues = new Set(); // pistas de puzzle já lidas (Caderno)
    this.hand = null; // item nas mãos (ingrediente/livro): mundo, separado da pilha do PDA
    this.seq = new Map(); // progresso transitório de sequências (válvulas): puzzleId → n
    this.bake = 0; // segundos de forno acumulados (transitório)
    this.endingShown = false;
    this.player = this.#spawn();
  }

  // ---------- eventos ----------

  onChange(fn) { this.#listeners.push(fn); }
  #emit(event) { this.#listeners.forEach((fn) => fn(event)); }

  // ---------- consultas ----------

  get stateId() { return this.session.config.state; }
  get ended() { return this.session.status !== 'running'; }

  // ---------- puzzles (mundo; o PDA não participa) ----------

  puzzleSolved(puzzleId) {
    return isPuzzleSolved(this.world.puzzles.get(puzzleId), this.mech);
  }

  puzzleProgress(puzzleId) {
    return puzzleProgress(this.world.puzzles.get(puzzleId), this.mech);
  }

  /** Fragmentos de um cômodo com puzzle ficam SELADOS até o puzzle ser resolvido (decisão 1). */
  roomSealed(roomId) {
    const p = this.world.roomPuzzle(roomId);
    return Boolean(p) && !this.puzzleSolved(p.id);
  }

  /** Penumbra do cômodo, de 1 (escuro) a 0 (aceso). Só puzzles de luz escurecem o cômodo. */
  roomDim(roomId) {
    const p = this.world.roomPuzzle(roomId);
    if (!p?.dim) return 0;
    const { done, total } = this.puzzleProgress(p.id);
    return 1 - done / total;
  }

  /** Coletado ou selado: o fragmento não existe para o jogador (nem para o PDA). */
  #hidden(o) {
    if (o.kind === 'fragment') return this.collected.has(o.id) || this.roomSealed(o.room);
    if (o.kind === 'pickup' && o.hideWhen) return this.mech.has(o.hideWhen);
    return false;
  }

  /** Quantas válvulas da sequência já foram abertas (ou todas, se resolvido). */
  valvesOpen(puzzleId) {
    const p = this.world.puzzles.get(puzzleId);
    return this.puzzleSolved(puzzleId) ? p.sequence.length : (this.seq.get(puzzleId) ?? 0);
  }

  /** Decoração/objetos que acompanham o estado do puzzle (aceso, florido, aberto). */
  #decorate(o) {
    if (o.kind === 'mechanism') return { ...o, lit: this.mech.has(o.id) };
    if (o.kind === 'valve') {
      const p = this.world.puzzles.get(o.puzzle);
      return { ...o, lit: p.sequence.indexOf(o.id) < this.valvesOpen(o.puzzle) };
    }
    if (o.follows) {
      const v = this.world.maps.get(this.player.map).objects.find((x) => x.id === o.follows);
      const p = this.world.puzzles.get(v.puzzle);
      return { ...o, lit: p.sequence.indexOf(v.id) < this.valvesOpen(v.puzzle) };
    }
    if (o.kind === 'oven') {
      return { ...o, lit: this.mech.has(`${o.id}:on`), done: this.mech.has(o.id) };
    }
    if (o.kind === 'receptor') {
      return { ...o, lit: o.accepts.every((_, i) => this.mech.has(`${o.id}:${i}`)), count: o.accepts.filter((_, i) => this.mech.has(`${o.id}:${i}`)).length };
    }
    if (o.type === 'dollhouse') return { ...o, lit: this.litRooms() };
    return o;
  }

  /** Cômodos acesos na casa de bonecas do Sótão: um por tipo de lembrança já devolvido por inteiro. */
  litRooms() {
    if (this.world.stateIndex(this.stateId) < 4 && !this.session.accepted && this.stateId !== 'qf') return 0;
    const left = new Set(this.memories.items.map((m) => m.type));
    const returned = ['Q', 'C', 'B', 'J'].filter((t) => !left.has(t)).length;
    return returned + (this.stateId === 'qf' ? 1 : 0);
  }

  /** Objetos de um mapa que existem agora (fragmentos coletados ou selados somem). */
  visibleObjects(mapId) {
    return this.world.maps.get(mapId).objects
      .filter((o) => !this.#hidden(o))
      .map((o) => this.#decorate(o));
  }

  #objectsAt(mapId, x, y) {
    return this.world.objectsAt(mapId, x, y).filter((o) => !this.#hidden(o));
  }

  /** 'active' = o PDA aceita coletá-lo agora; 'dormant' = inerte (R4). */
  fragmentStatus(obj) {
    const room = this.world.rooms.get(obj.room);
    return this.world.stateIndex(this.stateId) === room.index ? 'active' : 'dormant';
  }

  doorPhase(link) { return this.world.doorPhase(link, this.stateId); }

  /** A pilha de lembranças espelha a do PDA? (invariante) */
  consistent() {
    return this.memories.matches(this.session.config.stack, this.pda.definition.initialStackSymbol);
  }

  #spawn() {
    const first = this.world.data.maps[0];
    return { map: first.id, x: first.spawn.x, y: first.spawn.y, facing: first.spawn.facing ?? 'down' };
  }

  // ---------- movimento ----------

  /**
   * Tenta andar um tile. Retorna o que aconteceu; NUNCA chama o PDA ao atravessar
   * uma porta aberta, usar atalho ou túnel.
   */
  move(dir) {
    const p = this.player;
    p.facing = dir;
    if (this.ended) return { kind: 'ended' };
    const { dx, dy } = DIRS[dir];
    const nx = p.x + dx;
    const ny = p.y + dy;
    const w = this.world;

    // ligações (portas e atalhos) ficam sobre paredes: tratadas antes
    const L = w.linkAt(p.map, nx, ny);
    if (L) {
      if (w.linkOpen(L.link, this.stateId, this.flags)) {
        const from = { map: p.map, x: p.x, y: p.y };
        p.map = L.other.map;
        p.x = L.other.exit.x;
        p.y = L.other.exit.y;
        // sem this.session.attempt: atravessar porta/atalho aberto não gera símbolo
        this.#emit({ type: 'traverse', link: L.link });
        return { kind: 'traverse', link: L.link, from, to: { map: p.map, x: p.x, y: p.y } };
      }
      return { kind: 'door-locked', link: L.link, pushable: w.canPush(L.link, p.map, this.stateId) };
    }

    if (w.isWallTile(p.map, nx, ny)) return { kind: 'wall' };

    const objs = this.#objectsAt(p.map, nx, ny);
    const blocker = objs.find((o) => w.objectBlocks(o, nx, ny));
    if (blocker) return { kind: 'solid', obj: blocker };

    const frag = objs.find((o) => o.kind === 'fragment' || o.kind === 'pedestal' || o.kind === 'photos');
    if (frag) {
      // No modo Livre, uma ação sem transição é BLOQUEADA e o jogador não entra no tile.
      if (this.mode === 'free' && !this.pda.canStep(this.session.config, frag.symbol).ok) {
        const result = this.session.attempt(frag.symbol, 'free');
        this.#emit({ type: 'blocked', result, obj: frag });
        const message = frag.kind === 'fragment' ? this.messages.inertFragment
        : frag.kind === 'pedestal' ? this.messages.pedestalBlocked : this.messages.photosBlocked;
      return { kind: 'blocked', obj: frag, result, message };
      }
      p.x = nx;
      p.y = ny;
      const result = this.session.attempt(frag.symbol, this.mode);
      if (result.kind === 'applied') {
        if (frag.kind === 'fragment') {
          this.collected.add(frag.id);
          this.#afterApplied(result.step, frag);
          this.#emit({ type: 'applied', result, obj: frag });
          return { kind: 'moved', fragment: { obj: frag, result, memory: this.memoryData[frag.id] ?? null } };
        }
        if (frag.kind === 'pedestal') {
          const returned = this.memories.top; // a lembrança que volta ao lugar (o pop a retira)
          this.#afterApplied(result.step, frag);
          this.#emit({ type: 'applied', result, obj: frag });
          return { kind: 'moved', pedestal: { obj: frag, result, memory: returned ? this.memoryData[returned.id] ?? null : null, returned } };
        }
        // fotografias: `f` levou o PDA ao estado final; o fim narrativo é exibido pela cena
        this.#afterApplied(result.step, frag);
        this.#emit({ type: 'applied', result, obj: frag });
        this.#emit({ type: 'ending' });
        return { kind: 'moved', ending: { obj: frag, result } };
      }
      // modo estrito: rejeição
      this.#emit({ type: 'rejected', result, obj: frag });
      return { kind: 'moved', rejected: result, obj: frag };
    }

    p.x = nx;
    p.y = ny;
    const tunnel = objs.find((o) => o.kind === 'tunnel');
    return tunnel ? { kind: 'moved', tunnel } : { kind: 'moved' };
  }

  /** Teletransporte de túnel (exploração: não toca o PDA). */
  teleportTo(to) {
    this.player.x = to.x;
    this.player.y = to.y;
  }

  // ---------- portas de fronteira ----------

  /**
   * O jogador terminou de empurrar uma porta FECHADA. Se o PDA aceitar `p`, é a
   * primeira travessia: pede confirmação uma vez por porta (decisão 2).
   */
  pushDoor(linkId) {
    const link = this.world.links.find((l) => l.id === linkId);
    if (this.ended) return { kind: 'ended' };
    if (!link || !this.world.canPush(link, this.player.map, this.stateId)) return { kind: 'cannot-push' };
    const can = this.pda.canStep(this.session.config, link.symbol).ok;
    if (can && !this.confirmed.has(link.id)) return { kind: 'confirm', link };
    return this.#applyDoor(link);
  }

  confirmPush(linkId) {
    const link = this.world.links.find((l) => l.id === linkId);
    this.confirmed.add(link.id);
    return this.#applyDoor(link);
  }

  #applyDoor(link) {
    const result = this.session.attempt(link.symbol, this.mode);
    if (result.kind === 'applied') {
      this.#afterApplied(result.step, null);
      this.#emit({ type: 'applied', result, link });
      return { kind: 'opened', link, result };
    }
    if (result.kind === 'blocked') {
      this.#emit({ type: 'blocked', result, link });
      return { kind: 'blocked', link, result, message: this.messages.doorBlocked };
    }
    this.#emit({ type: 'rejected', result, link });
    return { kind: 'rejected', link, result };
  }

  #afterApplied(step, frag) {
    if (step.op === 'push') this.memories.push({ id: frag?.id ?? null, type: step.stackAfter[0] });
    else if (step.op === 'pop') this.memories.pop();
  }

  // ---------- exploração (nunca toca o PDA) ----------

  /** O que há na frente do jogador para examinar (usado também pelo balão "E"). */
  interactionTarget() {
    const { dx, dy } = DIRS[this.player.facing];
    const tx = this.player.x + dx;
    const ty = this.player.y + dy;
    const L = this.world.linkAt(this.player.map, tx, ty);
    if (L) return this.world.linkOpen(L.link, this.stateId, this.flags) ? null : { kind: 'link', link: L.link };
    const obj = this.#objectsAt(this.player.map, tx, ty).find((o) => INTERACTIVE.has(o.kind));
    return obj ? { kind: 'object', obj } : null;
  }

  interact() {
    const target = this.interactionTarget();
    if (!target) return null;
    if (target.kind === 'link') {
      const room = this.world.mapRoom(this.player.map).id;
      const text = this.messages.doorLocked[room] ?? this.messages.doorLocked.default;
      return { kind: 'examine', title: null, lines: [text] };
    }
    const obj = target.obj;
    if (obj.kind === 'mechanism') return this.#useMechanism(obj);
    if (obj.kind === 'pickup') return this.#usePickup(obj);
    if (obj.kind === 'receptor') return this.#useReceptor(obj);
    if (obj.kind === 'oven') return this.#useOven(obj);
    if (obj.kind === 'valve') return this.#useValve(obj);
    if (obj.clue) {
      const clue = this.world.clues[obj.clue];
      const isNew = !this.clues.has(obj.clue);
      this.clues.add(obj.clue);
      if (isNew) this.#emit({ type: 'clue', id: obj.clue });
      return { kind: 'examine', obj, title: clue.title, lines: clue.lines, clueId: obj.clue, isNew };
    }
    if (obj.secret) {
      const page = this.pages[obj.secret];
      const isNew = !this.notebook.has(obj.secret);
      this.notebook.add(obj.secret);
      if (isNew) this.#emit({ type: 'page', id: obj.secret });
      return { kind: 'examine', obj, title: page.title, lines: page.lines, secretId: obj.secret, isNew };
    }
    return { kind: 'examine', obj, title: null, lines: obj.lines };
  }

  /**
   * Aciona um mecanismo de puzzle (acender uma luz). Só mexe no estado do MUNDO:
   * não emite símbolo, não chama a sessão e não altera a pilha.
   */
  #useMechanism(obj) {
    const puzzle = this.world.puzzles.get(obj.puzzle);
    const wasSolved = this.puzzleSolved(puzzle.id);
    const isNew = !this.mech.has(obj.id);
    this.mech.add(obj.id);
    const nowSolved = this.puzzleSolved(puzzle.id);
    const lines = [...(isNew ? obj.onLines : obj.againLines)];
    if (!wasSolved) {
      const { done, total } = this.puzzleProgress(puzzle.id);
      lines.push(`${puzzle.progressLabel}: ${done} de ${total}.`);
    }
    if (nowSolved && !wasSolved) lines.push(...puzzle.solvedLines);
    if (isNew) this.#emit({ type: 'mechanism', id: obj.id, puzzle: puzzle.id });
    const justSolved = nowSolved && !wasSolved;
    if (justSolved) this.#emit({ type: 'puzzle', id: puzzle.id });
    return { kind: 'examine', obj, title: null, lines, mechanism: { id: obj.id, isNew }, puzzleSolved: justSolved };
  }

  /** Registra a conclusão de um passo do puzzle (monótono) e avisa a interface. */
  #finishStep(puzzle, wasSolved) {
    const nowSolved = this.puzzleSolved(puzzle.id);
    const justSolved = nowSolved && !wasSolved;
    if (justSolved) this.#emit({ type: 'puzzle', id: puzzle.id });
    return justSolved;
  }

  /** Pega um item (um por vez). Fontes são inesgotáveis: trocar de item nunca trava o puzzle. */
  #usePickup(obj) {
    const same = this.hand === obj.item;
    this.hand = obj.item;
    this.#emit({ type: 'hand', item: this.hand });
    return { kind: 'examine', obj, title: null, lines: same ? obj.againLines : obj.takeLines };
  }

  /** Receptor (tigela, estante de seção): aceita o próximo item esperado. Nunca penaliza. */
  #useReceptor(obj) {
    const puzzle = this.world.puzzles.get(obj.puzzle);
    const wasSolved = this.puzzleSolved(puzzle.id);
    const count = obj.accepts.findIndex((_, i) => !this.mech.has(`${obj.id}:${i}`));
    if (count === -1) return { kind: 'examine', obj, title: null, lines: obj.doneLines };
    const expected = obj.accepts[count];
    if (!this.hand) return { kind: 'examine', obj, title: null, lines: obj.emptyLines };
    if (this.hand !== expected) return { kind: 'examine', obj, title: null, lines: obj.wrongLines };
    this.mech.add(`${obj.id}:${count}`);
    this.hand = null;
    this.#emit({ type: 'hand', item: null });
    this.#emit({ type: 'mechanism', id: `${obj.id}:${count}`, puzzle: puzzle.id });
    const justSolved = this.#finishStep(puzzle, wasSolved);
    const lines = [...(obj.okLines[count] ?? obj.okLines.at(-1))];
    if (!justSolved) {
      const { done, total } = this.puzzleProgress(puzzle.id);
      lines.push(`${puzzle.progressLabel}: ${done} de ${total}.`);
    } else lines.push(...puzzle.solvedLines);
    return { kind: 'examine', obj, title: null, lines, puzzleSolved: justSolved, mechanism: { id: obj.id, isNew: true } };
  }

  /** Forno: ligar (precisa da massa pronta), esperar sem abrir; abrir cedo só reinicia a espera. */
  #useOven(obj) {
    const puzzle = this.world.puzzles.get(obj.puzzle);
    const wasSolved = this.puzzleSolved(puzzle.id);
    if (this.mech.has(obj.id)) return { kind: 'examine', obj, title: null, lines: obj.doneLines };
    if (!obj.needs.every((id) => this.mech.has(id))) return { kind: 'examine', obj, title: null, lines: obj.notReadyLines };
    if (!this.mech.has(`${obj.id}:on`)) {
      this.mech.add(`${obj.id}:on`);
      this.bake = 0;
      this.#emit({ type: 'mechanism', id: `${obj.id}:on`, puzzle: puzzle.id });
      return { kind: 'examine', obj, title: null, lines: obj.onLines, mechanism: { id: obj.id, isNew: true } };
    }
    this.bake = 0; // abriu cedo: a espera recomeça (sem penalidade além da piada)
    this.#emit({ type: 'oven-reset' });
    return { kind: 'examine', obj, title: null, lines: obj.earlyLines, puzzleSolved: this.#finishStep(puzzle, wasSolved) };
  }

  /** O tempo passa no mundo (forno). Chamado pela cena a cada quadro; testes chamam com saltos. */
  advance(dt) {
    for (const o of this.world.data.maps.flatMap((m) => m.objects)) {
      if (o.kind !== 'oven' || this.mech.has(o.id) || !this.mech.has(`${o.id}:on`)) continue;
      this.bake += dt;
      if (this.bake >= o.seconds) {
        const puzzle = this.world.puzzles.get(o.puzzle);
        const wasSolved = this.puzzleSolved(puzzle.id);
        this.mech.add(o.id);
        this.#emit({ type: 'mechanism', id: o.id, puzzle: puzzle.id });
        this.#emit({ type: 'oven-done', obj: o });
        this.#finishStep(puzzle, wasSolved);
      }
    }
  }

  /** Válvulas do Jardim: na ordem certa abrem; fora de ordem, a água recua e recomeça (sem perda). */
  #useValve(obj) {
    const puzzle = this.world.puzzles.get(obj.puzzle);
    if (this.puzzleSolved(puzzle.id)) return { kind: 'examine', obj, title: null, lines: obj.againLines };
    const n = this.seq.get(puzzle.id) ?? 0;
    if (puzzle.sequence[n] !== obj.id) {
      this.seq.set(puzzle.id, 0);
      this.#emit({ type: 'valves-reset', puzzle: puzzle.id });
      return { kind: 'examine', obj, title: null, lines: puzzle.wrongLines, valveReset: true };
    }
    this.seq.set(puzzle.id, n + 1);
    const lines = [...obj.onLines];
    let justSolved = false;
    if (n + 1 === puzzle.sequence.length) {
      this.mech.add(`${puzzle.id}:done`);
      this.seq.delete(puzzle.id);
      this.#emit({ type: 'mechanism', id: `${puzzle.id}:done`, puzzle: puzzle.id });
      justSolved = this.#finishStep(puzzle, false);
      lines.push(...puzzle.solvedLines);
    } else lines.push(`${puzzle.progressLabel}: ${n + 1} de ${puzzle.sequence.length}.`);
    return { kind: 'examine', obj, title: null, lines, puzzleSolved: justSolved };
  }

  /** Pistas de puzzle já lidas, em ordem estável. */
  clueEntries() {
    return Object.keys(this.world.clues)
      .filter((id) => this.clues.has(id))
      .map((id) => ({ id, ...this.world.clues[id] }));
  }

  /** Páginas já encontradas, em ordem estável. */
  notebookPages() {
    return Object.keys(this.pages)
      .filter((id) => this.notebook.has(id))
      .map((id) => ({ id, ...this.pages[id] }));
  }

  // ---------- execução do PDA ----------

  setMode(mode) {
    if (mode !== 'free' && mode !== 'strict') throw new Error(`Modo inválido: ${mode}`);
    this.mode = mode;
    this.#emit({ type: 'mode', mode });
  }

  /** "Fim da entrada": aceita só se o estado atual é final; senão rejeita. */
  finishExecution() {
    const result = this.session.finish();
    this.#emit({ type: 'finished', result });
    return result;
  }

  // ---------- salvamento ----------

  /** Foto do progresso (JSON puro). O PDA é refeito reaplicando os símbolos aceitos. */
  snapshot() {
    return {
      v: 1,
      input: this.session.input,
      memories: this.memories.items,
      collected: [...this.collected], confirmed: [...this.confirmed], notebook: [...this.notebook],
      clues: [...this.clues], mech: [...this.mech], flags: [...this.flags], hand: this.hand,
      seq: [...this.seq], bake: this.bake, mode: this.mode, player: { ...this.player },
    };
  }

  /** Restaura uma foto. Retorna false (sem alterar nada) se ela não for coerente com o PDA. */
  restore(snap) {
    if (!snap || snap.v !== 1 || this.ended) return false;
    const probe = new Session(this.pda);
    for (const ch of Array.from(snap.input)) if (probe.attempt(ch, 'strict').kind !== 'applied') return false;
    const check = new MemoryStack();
    snap.memories.forEach((m) => check.push(m));
    if (!check.matches(probe.config.stack, this.pda.definition.initialStackSymbol)) return false;
    this.session.reset();
    for (const ch of Array.from(snap.input)) this.session.attempt(ch, 'strict');
    this.memories.clear();
    snap.memories.forEach((m) => this.memories.push(m));
    this.collected = new Set(snap.collected); this.confirmed = new Set(snap.confirmed);
    this.notebook = new Set(snap.notebook); this.clues = new Set(snap.clues);
    this.mech = new Set(snap.mech); this.flags = new Set(snap.flags);
    this.hand = snap.hand ?? null; this.seq = new Map(snap.seq ?? []); this.bake = snap.bake ?? 0;
    this.mode = snap.mode === 'strict' ? 'strict' : 'free';
    this.player = { ...snap.player };
    this.#emit({ type: 'restored' });
    return true;
  }

  /** Reinicia a partida. O Caderno é mantido por padrão (são descobertas, não progresso do PDA). */
  restart({ keepNotebook = true } = {}) {
    this.session.reset();
    this.memories.clear();
    this.collected.clear();
    this.confirmed.clear();
    this.flags.clear();
    this.hand = null;
    this.seq.clear();
    this.bake = 0;
    this.mech.clear(); // o progresso dos puzzles acompanha o do PDA; o Caderno (páginas e pistas) fica
    if (!keepNotebook) { this.notebook.clear(); this.clues.clear(); }
    this.player = this.#spawn();
    this.#emit({ type: 'reset' });
  }
}
