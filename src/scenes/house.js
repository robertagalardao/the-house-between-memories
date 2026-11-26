/**
 * Cena da casa: entrada (WASD), animação, câmera, empurrar portas, túneis e fades.
 * Toda decisão de regra é do GameController; esta cena só anima e desenha.
 */
import { TILE, computeCamera } from '../render/camera.js';
import { Renderer } from '../render/renderer.js';
import { typingInField } from '../ui/dom.js';
import { WORLD_MESSAGES } from '../data/narrative.js';

const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
};
const MOVE_TIME = 0.12; // s por tile
const PUSH_TIME = 0.45; // s empurrando a porta
const FADE_TIME = 0.2;
const CRAWL_TIME = 0.28;

export class HouseScene {
  /**
   * @param deps { canvas, controller, ui: { dialog, toast, notebook }, hooks: { onEnded, onRoom } }
   */
  constructor({ canvas, controller, ui, hooks }) {
    this.c = controller;
    this.ui = ui;
    this.hooks = hooks;
    this.renderer = new Renderer(canvas);
    this.paused = true; // a tela de título libera
    this.time = 0;
    this.held = [];
    this.lock = false; // exige soltar a tecla depois de bloqueio/porta
    this.push = null; // { link, t }
    this.anim = null; // { from, to, t, res }
    this.fade = null; // { phase, t, to }
    this.crawl = null; // { phase, t, tunnel }
    this.walkClock = 0;
    this.dimVis = null; // penumbra exibida (suavizada); null = ainda não sincronizada
    this.flash = 0; // clarão ao resolver um puzzle
    this.visual = { x: 0, y: 0 };
    this.#syncVisual();
    this.lastRoomKey = '';

    this.c.onChange((e) => {
      if (e.type === 'puzzle') this.flash = 1;
      if (e.type === 'oven-done') this.#ovenDone();
    });
    window.addEventListener('keydown', (e) => this.#keydown(e));
    window.addEventListener('keyup', (e) => this.#keyup(e));
    window.addEventListener('blur', () => { this.held = []; });
  }

  // ---------- entrada ----------

  #modalOpen() {
    return this.ui.dialog.isOpen || this.ui.notebook.isOpen || this.paused || document.body.classList.contains('overlay-open');
  }

  #keydown(e) {
    if (typingInField()) return;
    const dir = KEYS[e.code];
    if (dir) {
      e.preventDefault();
      this.held = this.held.filter((d) => d !== dir);
      this.held.push(dir);
      return;
    }
    if (e.repeat || this.#modalOpen()) return;
    if (e.code === 'KeyE' || ((e.code === 'Space' || e.code === 'Enter') && document.activeElement === document.body)) {
      e.preventDefault();
      this.#interact();
    } else if (e.code === 'KeyC') {
      this.ui.notebook.toggle();
    }
  }

  #keyup(e) {
    const dir = KEYS[e.code];
    if (dir) this.held = this.held.filter((d) => d !== dir);
  }

  /** Para os testes automatizados e para botões na tela: simula tecla. */
  pressKey(code) { this.#keydown({ code, repeat: false, preventDefault() {} }); }
  releaseKey(code) { this.#keyup({ code }); }

  #busy() {
    return this.anim || this.fade || this.crawl;
  }

  // ---------- interação (exploração; nunca toca o PDA) ----------

  async #interact() {
    if (this.#busy()) return;
    const r = this.c.interact();
    if (!r) return;
    const kicker = r.secretId ? (r.isNew ? 'Nova página no Caderno' : 'Página do Caderno')
      : r.clueId ? (r.isNew ? 'Pista anotada no Caderno' : 'Pista do Caderno') : null;
    await this.ui.dialog.show({
      kicker,
      title: r.title,
      lines: r.lines,
      kind: r.secretId ? 'page' : r.clueId ? 'page' : 'note',
    });
  }

  /** O forno apitou (a espera acontece no mundo, mesmo longe dele). */
  async #ovenDone() {
    const p = this.c.world.puzzles.get('cozinha-bolo');
    while (this.#busy() || this.ui.dialog.isOpen) await new Promise((r) => setTimeout(r, 200));
    await this.ui.dialog.show({ kicker: 'Plim!', title: p.title, lines: p.solvedLines, kind: 'note' });
  }

  // ---------- laço ----------

  start() {
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.tick(dt);
      this.draw();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  #syncVisual() {
    this.visual = { x: this.c.player.x * TILE, y: this.c.player.y * TILE };
  }

  tick(dt) {
    this.time += dt;
    if (!this.paused && !this.c.ended) this.c.advance(dt);
    this.flash = Math.max(0, this.flash - dt * 1.1);
    this.#updateFade(dt);
    this.#updateCrawl(dt);
    if (this.anim) this.#updateAnim(dt);

    if (this.#modalOpen() || this.#busy()) {
      if (this.#modalOpen()) this.push = null;
      return;
    }
    const dir = this.held.at(-1) ?? null;
    if (!dir) { this.push = null; this.lock = false; return; }
    if (this.lock) return;
    if (this.push && this.push.dir !== dir) this.push = null;

    const res = this.c.move(dir);
    switch (res.kind) {
      case 'moved': {
        this.push = null;
        this.anim = {
          from: { ...this.visual }, to: { x: this.c.player.x * TILE, y: this.c.player.y * TILE }, t: 0, res,
        };
        break;
      }
      case 'traverse':
        this.push = null;
        this.fade = { phase: 'out', t: 0, then: () => this.#syncVisual() };
        break;
      case 'door-locked': {
        if (!res.pushable) { this.ui.toast.show(WORLD_MESSAGES.doorLocked.default, { kind: 'info' }); this.lock = true; break; }
        if (!this.push || this.push.link !== res.link) this.push = { link: res.link, t: 0, dir };
        this.push.t += dt;
        if (this.push.t >= PUSH_TIME) {
          const link = this.push.link;
          this.push = null;
          this.lock = true;
          this.#resolvePush(link);
        }
        break;
      }
      case 'blocked':
        this.lock = true;
        this.ui.toast.show(res.message, { sub: res.result.message, kind: 'blocked' });
        break;
      default:
        this.push = null; // parede, sólido, partida encerrada
    }
  }

  #updateAnim(dt) {
    const a = this.anim;
    a.t += dt;
    const k = Math.min(1, a.t / MOVE_TIME);
    this.visual = { x: a.from.x + (a.to.x - a.from.x) * k, y: a.from.y + (a.to.y - a.from.y) * k };
    this.walkClock += dt;
    if (k < 1) return;
    this.anim = null;
    this.visual = { ...a.to };
    this.#arrive(a.res);
  }

  /** Efeitos ao chegar ao tile (lembrança, rejeição no Estrito, túnel). */
  async #arrive(res) {
    if (res.fragment) {
      const m = res.fragment.memory;
      if (m) await this.ui.dialog.show({ kicker: 'Lembrança', title: m.title, lines: m.lines, kind: 'memory' });
    } else if (res.pedestal) {
      const m = res.pedestal.memory;
      if (m) await this.ui.dialog.show({ kicker: 'A lembrança volta ao lugar', title: m.title, lines: m.lines, kind: 'memory' });
    } else if (res.ending) {
      this.hooks.onEnding();
    } else if (res.rejected) {
      this.hooks.onEnded();
    } else if (res.tunnel) {
      this.crawl = { phase: 'in', t: 0, tunnel: res.tunnel };
    }
  }

  async #resolvePush(link) {
    let r = this.c.pushDoor(link.id);
    if (r.kind === 'confirm') {
      const ok = await this.ui.dialog.confirm(WORLD_MESSAGES.confirmDoor);
      if (!ok) return;
      r = this.c.confirmPush(link.id);
    }
    if (r.kind === 'opened') this.ui.toast.show(WORLD_MESSAGES.doorOpened, { kind: 'ok', ms: 2200 });
    else if (r.kind === 'blocked') this.ui.toast.show(r.message, { sub: r.result.message, kind: 'blocked' });
    else if (r.kind === 'rejected') this.hooks.onEnded();
  }

  #updateFade(dt) {
    const f = this.fade;
    if (!f) return;
    f.t += dt;
    if (f.phase === 'out' && f.t >= FADE_TIME) {
      f.then?.();
      this.fade = { phase: 'in', t: 0 };
    } else if (f.phase === 'in' && f.t >= FADE_TIME) {
      this.fade = null;
    }
  }

  #updateCrawl(dt) {
    const c = this.crawl;
    if (!c) return;
    c.t += dt;
    if (c.phase === 'in' && c.t >= CRAWL_TIME) {
      this.c.teleportTo(c.tunnel.to);
      this.#syncVisual();
      this.crawl = { phase: 'out', t: 0, tunnel: c.tunnel };
    } else if (c.phase === 'out' && c.t >= CRAWL_TIME) {
      this.crawl = null;
    }
  }

  // ---------- desenho ----------

  draw() {
    const c = this.c;
    const p = c.player;
    const map = c.world.maps.get(p.map);
    const room = c.world.mapRoom(p.map);

    const key = `${map.name}|${c.stateId}`;
    if (key !== this.lastRoomKey) { this.lastRoomKey = key; this.hooks.onRoom(map, room); }

    const objects = c.visibleObjects(p.map);
    const tent = objects.find((o) => o.kind === 'tent');
    const tx = Math.round(this.visual.x / TILE);
    const ty = Math.round(this.visual.y / TILE);
    const insideTent = Boolean(tent?.interior.some((t) => t.x === tx && t.y === ty));

    const doors = [];
    for (const link of c.world.links) {
      for (const end of ['a', 'b']) {
        const e = link[end];
        if (e.map !== p.map) continue;
        const side = e.x === 0 ? 'west' : e.x === map.w - 1 ? 'east' : e.y === 0 ? 'north' : 'south';
        doors.push({
          x: e.x, y: e.y, side,
          open: c.world.linkOpen(link, c.stateId, c.flags),
          progress: this.push?.link === link ? this.push.t / PUSH_TIME : 0,
          hint: link.lockHint,
        });
      }
    }

    let scale = 1;
    if (this.crawl) {
      const k = Math.min(1, this.crawl.t / CRAWL_TIME);
      scale = this.crawl.phase === 'in' ? 1 - 0.45 * k : 0.55 + 0.45 * k;
    } else if (insideTent) scale = 0.7;

    const target = !this.#busy() && !this.#modalOpen() ? c.interactionTarget() : null;
    let prompt = null;
    if (target) {
      const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.facing];
      prompt = { x: p.x + d[0], y: p.y + d[1] };
    }

    const leaning = this.push ? 1 : 0;
    const frame = this.anim ? Math.floor(this.walkClock * 10) % 4 : 0;
    const cam = computeCamera(map.w, map.h, this.visual.x + 8, this.visual.y + 8);

    // penumbra: segue o alvo suavemente (as luzes "acendem" aos poucos)
    const dimTarget = c.roomDim(room.id);
    if (this.dimVis === null || this.lastDimRoom !== room.id) this.dimVis = dimTarget;
    this.lastDimRoom = room.id;
    this.dimVis += (dimTarget - this.dimVis) * Math.min(1, 0.06);
    if (Math.abs(dimTarget - this.dimVis) < 0.004) this.dimVis = dimTarget;

    let fade = 0;
    if (this.fade) fade = this.fade.phase === 'out' ? this.fade.t / FADE_TIME : 1 - this.fade.t / FADE_TIME;
    if (this.crawl) fade = Math.max(fade, 0.35);

    this.renderer.render({
      map,
      themeName: room.theme,
      objects,
      fragmentDormant: (o) => c.fragmentStatus(o) === 'dormant',
      doors,
      player: {
        x: this.visual.x + leaning * (p.facing === 'right' ? 1 : p.facing === 'left' ? -1 : 0),
        y: this.visual.y,
        facing: p.facing,
        frame,
        scale,
        moving: Boolean(this.anim),
      },
      camera: cam,
      prompt,
      time: this.time,
      fade,
      dim: this.dimVis,
      flash: this.flash,
      insideTent,
    });
  }

  /** Recoloca a visão depois de reiniciar a partida. */
  reset() {
    this.anim = null; this.fade = null; this.crawl = null; this.push = null; this.lock = false; this.held = [];
    this.dimVis = null; this.flash = 0;
    this.#syncVisual();
  }
}
