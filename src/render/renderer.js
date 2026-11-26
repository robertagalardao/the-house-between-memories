/**
 * Renderizador do mapa (Canvas 2D). Só DESENHA o que a cena entrega; não conhece o PDA.
 * Resolução interna 320×192, ampliada pelo CSS com image-rendering: pixelated.
 */
import { TILE, VIEW_W, VIEW_H, computeCamera } from './camera.js';
import './draw-rooms.js'; // registra temas e objetos dos demais cômodos
import {
  C, THEMES, R, OBJECT_DRAWERS, drawFloorTile, drawWallTile, drawTentFloor, drawTentRoof,
  drawTunnelMouth, drawFragment, drawDoor, drawPlayer, drawPrompt,
} from './draw.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.vignettes = new Map();
  }

  #vignette(themeName) {
    if (!this.vignettes.has(themeName)) {
      const c = document.createElement('canvas');
      c.width = VIEW_W; c.height = VIEW_H;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.35, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.62);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, THEMES[themeName].vignette);
      g.fillStyle = grad;
      g.fillRect(0, 0, VIEW_W, VIEW_H);
      this.vignettes.set(themeName, c);
    }
    return this.vignettes.get(themeName);
  }

  /**
   * @param f.map        definição do mapa
   * @param f.themeName  'quarto' | 'cozinha'
   * @param f.objects    objetos visíveis do mapa
   * @param f.fragmentDormant (obj) => boolean
   * @param f.doors      [{x,y,side,open,progress,hint}]
   * @param f.player     {x,y,facing,frame,scale,moving} em pixels do mapa (x,y = canto do tile)
   * @param f.camera     {x,y} (opcional; se ausente, calculada pelo jogador)
   * @param f.prompt     {x,y} em tiles, ou null
   * @param f.time       segundos
   * @param f.fade       0..1 (preto)
   * @param f.dim        0..1 penumbra do cômodo (puzzle das luzes)
   * @param f.flash      0..1 clarão ao resolver um puzzle
   */
  render(f) {
    const { ctx } = this;
    const th = THEMES[f.themeName];
    const { map } = f;
    const cam = f.camera ?? computeCamera(map.w, map.h, f.player.x + 8, f.player.y + 8);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.translate(-cam.x, -cam.y);

    // --- chão e paredes ---
    const floorKind = th.floorKind ?? (f.themeName === 'cozinha' ? 'checker' : 'planks');
    const x0 = Math.max(0, Math.floor(cam.x / TILE));
    const x1 = Math.min(map.w - 1, Math.ceil((cam.x + VIEW_W) / TILE));
    const y0 = Math.max(0, Math.floor(cam.y / TILE));
    const y1 = Math.min(map.h - 1, Math.ceil((cam.y + VIEW_H) / TILE));
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (map.tiles[ty][tx] === '#') {
          const below = ty + 1 < map.h && map.tiles[ty + 1][tx] !== '#';
          drawWallTile(ctx, th, tx, ty, below, tx === 0, tx === map.w - 1);
        } else {
          drawFloorTile(ctx, th, tx, ty, floorKind);
        }
      }
    }

    // --- camada de chão: tapetes, interior da tenda, bocas de túnel, portas ---
    for (const o of f.objects) if (o.layer === 'floor') OBJECT_DRAWERS[o.type]?.(ctx, o, f.time);
    const tent = f.objects.find((o) => o.kind === 'tent');
    if (tent) drawTentFloor(ctx, tent);
    for (const o of f.objects) if (o.kind === 'tunnel') drawTunnelMouth(ctx, o, f.time);
    for (const d of f.doors) drawDoor(ctx, th, d.x, d.y, d.side, d.open, d.progress, d.hint, f.time);

    // --- entidades ordenadas por profundidade (y da base) ---
    const entities = [];
    for (const o of f.objects) {
      if (o.layer === 'floor' || o.kind === 'tent' || o.kind === 'tunnel') continue;
      const h = o.h ?? 1;
      entities.push({ y: (o.y + h) * TILE, draw: () => this.#drawObject(o, f) });
    }
    if (!f.player.hidden) {
      entities.push({
        y: f.player.y + TILE,
        draw: () => drawPlayer(ctx, f.player.x, f.player.y, f.player.facing, f.player.frame, f.player.scale ?? 1, f.player.moving),
      });
    }
    entities.sort((a, b) => a.y - b.y).forEach((e) => e.draw());

    // --- por cima: teto da tenda (translúcido quando o jogador está dentro) ---
    if (tent) drawTentRoof(ctx, tent, f.insideTent ? 0.28 : 1);

    // --- penumbra do cômodo (puzzle das luzes): escurece tudo; só as luzes acesas clareiam ---
    if (f.dim > 0) {
      ctx.fillStyle = `rgba(22,14,48,${(0.52 * f.dim).toFixed(3)})`;
      ctx.fillRect(cam.x, cam.y, VIEW_W, VIEW_H);
    }

    // --- luz suave (objetos com `lit` ausente, como o abajur de um cômodo sem puzzle, contam como acesos) ---
    for (const o of f.objects) {
      if (o.lit === false) continue;
      if (o.type === 'lamp' || o.type === 'lantern') this.#glow(o, f.time, th, o.type === 'lantern' ? 30 : 60);
      else if (o.type === 'strings') this.#glow(o, f.time, th, 34);
      else if (o.type === 'window' && o.lit) this.#glow({ x: o.x + 0.5, y: o.y + 1.2 }, f.time, th, 64, 'rgba(190,215,255,0.22)');
    }

    if (f.prompt) drawPrompt(ctx, f.prompt.x * TILE + 8, f.prompt.y * TILE, f.time);

    // --- vinheta e fade (em coordenadas de tela) ---
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.#vignette(f.themeName), 0, 0);
    if (f.flash > 0) { // clarão quando um puzzle é resolvido
      ctx.fillStyle = `rgba(255,236,170,${(0.45 * f.flash).toFixed(3)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
    if (f.fade > 0) {
      ctx.globalAlpha = Math.min(1, f.fade);
      ctx.fillStyle = '#1b1427';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.globalAlpha = 1;
    }
  }

  #drawObject(o, f) {
    const { ctx } = this;
    if (o.kind === 'fragment') {
      drawFragment(ctx, o, f.time, f.fragmentDormant(o));
      return;
    }
    const draw = OBJECT_DRAWERS[o.type];
    if (draw) draw(ctx, o, f.time);
  }

  #glow(o, t, th, radius, color = null) {
    const { ctx } = this;
    const cx = o.x * TILE + 8;
    const cy = o.y * TILE + 8;
    const flick = 1 + Math.sin(t * 5 + o.x) * 0.03;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * flick);
    g.addColorStop(0, color ?? th.light);
    g.addColorStop(1, color ? 'rgba(190,215,255,0)' : 'rgba(255,214,150,0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }
}

export { R };
