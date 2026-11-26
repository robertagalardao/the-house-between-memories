/**
 * Pixel art dos demais cômodos (Cozinha, Biblioteca, Jardim, Sótão): temas, objetos e ícones
 * de lembranças. Só desenha; o estado (aceso, florido, quantos ingredientes) vem pronto do
 * controlador em `o.lit`, `o.count`, `o.done`.
 */
import { TILE } from './camera.js';
import { C, THEMES, R, OBJECT_DRAWERS, FRAGMENT_ICONS } from './draw.js';

Object.assign(THEMES, {
  biblioteca: {
    floorKind: 'planks',
    floorA: '#b98d62', floorB: '#b0845a', seam: '#8f6843', seam2: '#9c7550',
    wallFace: '#8a5a3c', wallStripe: '#7a4d32', wallDot: '#c9a56b', base: '#4f3222', baseHi: '#6a4630',
    wallTop: '#3a2619', wallTopHi: '#553826', wallTopLo: '#2a1a10',
    vignette: 'rgba(30,16,8,0.5)', light: 'rgba(255,200,120,0.18)',
  },
  jardim: {
    floorKind: 'grass',
    floorA: '#a9d98f', floorB: '#9fd185', seam: '#78b865', seam2: '#bfe8a8',
    wallFace: '#6faa5a', wallStripe: '#5f9a4c', wallDot: '#a8d98f', base: '#3f7a3a', baseHi: '#548f48',
    wallTop: '#3d7a3a', wallTopHi: '#559a4a', wallTopLo: '#2c5f2c',
    vignette: 'rgba(20,50,30,0.30)', light: 'rgba(255,240,170,0.12)',
  },
  sotao: {
    floorKind: 'planks',
    floorA: '#c9a47a', floorB: '#c19b70', seam: '#a37d55', seam2: '#ad8760',
    wallFace: '#a58fb8', wallStripe: '#9a83ae', wallDot: '#c9b8d8', base: '#6a5480', baseHi: '#7d6595',
    wallTop: '#4a3a63', wallTopHi: '#5f4d7c', wallTopLo: '#382b4d',
    vignette: 'rgba(30,18,55,0.5)', light: 'rgba(255,214,150,0.16)',
  },
});

const px = (o) => o.x * TILE;
const py = (o) => o.y * TILE;
const sh = (ctx, x, y, w) => R(ctx, x + 1, y, w - 2, 2, 'rgba(40,25,60,0.22)');

// ---------- ícones das lembranças ----------
Object.assign(FRAGMENT_ICONS, {
  pote(ctx, x, y) {
    R(ctx, x + 4, y + 4, 8, 9, '#dff2f7'); R(ctx, x + 4, y + 4, 8, 1, '#fff'); R(ctx, x + 3, y + 2, 10, 2, C.wood);
    R(ctx, x + 6, y + 8, 4, 4, '#fff'); R(ctx, x + 7, y + 1, 2, 1, C.gold); R(ctx, x + 6, y + 2, 4, 1, C.gold);
  },
  xicara(ctx, x, y) {
    R(ctx, x + 3, y + 6, 8, 6, '#fff'); R(ctx, x + 3, y + 6, 8, 1, '#e7d9bd'); R(ctx, x + 11, y + 7, 2, 3, '#fff');
    R(ctx, x + 12, y + 8, 1, 1, '#e7d9bd'); R(ctx, x + 4, y + 12, 6, 1, '#d9c9a8'); R(ctx, x + 5, y + 8, 3, 1, C.pink);
  },
  livro(ctx, x, y) {
    R(ctx, x + 3, y + 3, 10, 11, '#5f7fc0'); R(ctx, x + 3, y + 3, 10, 1, '#86a2d8');
    R(ctx, x + 4, y + 4, 1, 9, '#3e5a96'); R(ctx, x + 6, y + 6, 5, 1, C.paper); R(ctx, x + 6, y + 8, 4, 1, C.paper);
  },
  marcador(ctx, x, y) {
    R(ctx, x + 6, y + 2, 4, 11, '#f2a7b7'); R(ctx, x + 6, y + 13, 1, 1, '#f2a7b7'); R(ctx, x + 9, y + 13, 1, 1, '#f2a7b7');
    R(ctx, x + 7, y + 4, 2, 1, '#fff'); R(ctx, x + 7, y + 11, 2, 1, C.paperShade);
  },
  ficha(ctx, x, y) {
    R(ctx, x + 2, y + 4, 12, 9, C.paper); R(ctx, x + 2, y + 4, 12, 1, C.paperShade);
    R(ctx, x + 3, y + 6, 10, 1, '#d9b3b3'); R(ctx, x + 4, y + 8, 6, 1, C.ink); R(ctx, x + 4, y + 10, 8, 1, C.paperShade);
  },
  folha(ctx, x, y) {
    R(ctx, x + 5, y + 3, 6, 9, '#e6a24a'); R(ctx, x + 4, y + 5, 8, 5, '#e6a24a'); R(ctx, x + 7, y + 2, 2, 1, '#e6a24a');
    R(ctx, x + 7, y + 4, 1, 9, '#a86a22'); R(ctx, x + 5, y + 6, 1, 1, C.gold); R(ctx, x + 10, y + 8, 1, 1, C.gold);
  },
  pedra(ctx, x, y) {
    R(ctx, x + 4, y + 7, 8, 5, '#b9b3c4'); R(ctx, x + 5, y + 6, 6, 1, '#d4cfdc'); R(ctx, x + 5, y + 12, 6, 1, '#8f89a0');
    R(ctx, x + 6, y + 8, 2, 1, '#e6e1ee');
  },
  flor(ctx, x, y) {
    R(ctx, x + 7, y + 7, 2, 7, '#5f9e4a');
    R(ctx, x + 5, y + 4, 6, 4, C.gold); R(ctx, x + 6, y + 3, 4, 6, C.gold); R(ctx, x + 7, y + 5, 2, 2, '#c97b3a');
  },
});

// ---------- Cozinha ----------
Object.assign(OBJECT_DRAWERS, {
  footprints(ctx, o) {
    for (const [tx, ty] of o.pts) {
      const x = tx * TILE; const y = ty * TILE;
      if (o.big) {
        R(ctx, x + 3, y + 5, 6, 3, 'rgba(255,255,255,0.8)'); R(ctx, x + 4, y + 9, 5, 3, 'rgba(255,255,255,0.8)');
      } else {
        R(ctx, x + 5, y + 6, 3, 2, 'rgba(255,255,255,0.9)'); R(ctx, x + 6, y + 10, 2, 2, 'rgba(255,255,255,0.9)');
      }
    }
  },
  pantry(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    R(ctx, x, y, w, TILE, '#a8774f'); R(ctx, x, y, w, 2, '#dcb78a');
    R(ctx, x + 2, y + 3, w / 2 - 3, 12, '#8c5f3c'); R(ctx, x + w / 2 + 1, y + 3, w / 2 - 3, 12, '#8c5f3c');
    R(ctx, x + w / 2 - 3, y + 8, 2, 2, C.gold); R(ctx, x + w / 2 + 1, y + 8, 2, 2, C.gold);
    R(ctx, x + w / 2 - 2, y + 4, 4, 3, C.paper); R(ctx, x + w / 2 - 1, y + 5, 2, 1, '#e88aa8'); // cartão preso
  },
  'jar-farinha'(ctx, o) {
    const x = px(o); const y = py(o);
    R(ctx, x, y, TILE, TILE, '#e8d5c0'); R(ctx, x, y + 12, TILE, 4, '#b99a80');
    R(ctx, x + 4, y + 3, 8, 10, '#eef6f8'); R(ctx, x + 3, y + 2, 10, 2, C.wood); R(ctx, x + 5, y + 7, 6, 4, '#fff');
  },
  fridge(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    R(ctx, x + 1, y - 2, w - 2, 18, '#e6eef2'); R(ctx, x + 1, y - 2, w - 2, 2, '#fff');
    R(ctx, x + 1, y + 6, w - 2, 1, '#b8c6cc'); R(ctx, x + w - 6, y + 1, 2, 4, '#9aa8ae'); R(ctx, x + w - 6, y + 9, 2, 4, '#9aa8ae');
    R(ctx, x + 4, y + 2, 5, 4, '#f2a7b7'); // ímã
  },
  oven(ctx, o, t) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    R(ctx, x, y, w, 2 * TILE, '#d9dde0'); R(ctx, x, y, w, 3, '#fff');
    R(ctx, x + 4, y + 10, w - 8, 18, '#3b3a46'); R(ctx, x + 5, y + 11, w - 10, 16, o.lit ? '#ffb347' : '#555566');
    if (o.lit && !o.done) R(ctx, x + 7, y + 13, w - 14, 4, '#ffd98a');
    R(ctx, x + 6, y + 8, w - 12, 1, '#9aa0a6'); R(ctx, x + 6, y + 4, 2, 2, '#e65a5a'); R(ctx, x + 10, y + 4, 2, 2, '#e65a5a');
    if (o.done) { R(ctx, x + w / 2 - 4, y + 18, 8, 5, '#f6d7a8'); R(ctx, x + w / 2 - 3, y + 17, 6, 1, '#fff'); }
    if (o.lit && !o.done && Math.floor(t * 2) % 2) R(ctx, x + w / 2, y + 5, 1, 1, C.glow);
  },
  island(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    R(ctx, x, y, w, 2 * TILE, '#e8d5c0'); R(ctx, x, y, w, 3, '#f7ede2'); R(ctx, x, y + 26, w, 6, '#b99a80');
    // a tigela: fica mais cheia a cada ingrediente
    R(ctx, x + w / 2 - 8, y + 8, 16, 10, '#fff'); R(ctx, x + w / 2 - 8, y + 8, 16, 2, '#e7d9bd');
    const fills = ['#fff3c4', '#f6e7b0', '#f2d98f'];
    for (let i = 0; i < (o.count ?? 0); i++) R(ctx, x + w / 2 - 7 + i, y + 10 - i * 0, 14 - i * 2, 2 + i, fills[i]);
    R(ctx, x + w / 2 - 6, y + 18, 12, 2, '#d9c9a8');
  },
  'jar-estrela'(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    R(ctx, x, y + 4, w, 12, '#c89a6b'); R(ctx, x, y + 4, w, 2, '#dcb78a'); R(ctx, x + 2, y + 14, 2, 3, '#a8774f'); R(ctx, x + w - 4, y + 14, 2, 3, '#a8774f');
    R(ctx, x + 6, y - 2, 8, 8, '#dff2f7'); R(ctx, x + 5, y - 3, 10, 2, C.wood); R(ctx, x + 9, y - 2, 2, 2, C.gold); R(ctx, x + 8, y - 1, 4, 1, C.gold);
  },

  // ---------- Biblioteca ----------
  'rug-blue'(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE; const h = o.h * TILE;
    R(ctx, x + 2, y + 2, w - 4, h - 4, '#44609a'); R(ctx, x + 5, y + 5, w - 10, h - 10, '#5f7fc0'); R(ctx, x + 9, y + 9, w - 18, h - 18, '#44609a');
    for (let i = 4; i < w - 4; i += 6) { R(ctx, x + i, y, 1, 2, '#e8d9b0'); R(ctx, x + i, y + h - 2, 1, 2, '#e8d9b0'); }
  },
  catalog(ctx, o) {
    const x = px(o); const y = py(o);
    sh(ctx, x + 1, y + 14, 14);
    R(ctx, x + 1, y + 3, 14, 11, '#6a4630'); R(ctx, x + 1, y + 3, 14, 2, '#8a5a3c');
    for (let j = 0; j < 3; j++) { R(ctx, x + 3, y + 6 + j * 3, 10, 2, '#8a5a3c'); R(ctx, x + 7, y + 6 + j * 3, 2, 1, C.gold); }
    R(ctx, x + 4, y + 1, 8, 3, C.paper);
  },
  section(ctx, o) {
    const x = px(o); const y = py(o);
    R(ctx, x, y - 4, TILE, 20, '#6a4630'); R(ctx, x, y - 4, TILE, 2, '#8a5a3c');
    R(ctx, x + 1, y - 1, 14, 6, '#4f3222');
    const cols = { 'sec-ceu': '#4d6fb5', 'sec-jardim': '#5f9e6e', 'sec-cozinha': '#d9824f' }[o.id] ?? '#c9a56b';
    for (let i = 0; i < 6; i++) R(ctx, x + 2 + i * 2, y - 1, 2, 6, i === 2 && !o.lit ? '#2a1a10' : (i % 2 ? '#c9a56b' : '#a8774f'));
    R(ctx, x + 1, y + 7, 14, 7, cols); R(ctx, x + 4, y + 9, 8, 3, C.paper);
    if (o.lit) R(ctx, x + 6, y + 10, 4, 1, C.ink);
    // símbolo da seção na placa
    if (o.id === 'sec-ceu') R(ctx, x + 7, y + 8, 2, 2, C.gold);
    if (o.id === 'sec-jardim') { R(ctx, x + 7, y + 8, 2, 2, '#5f9e6e'); R(ctx, x + 8, y + 10, 1, 2, '#3f7a3a'); }
    if (o.id === 'sec-cozinha') { R(ctx, x + 7, y + 7, 2, 4, '#c89a6b'); R(ctx, x + 6, y + 6, 4, 2, '#c89a6b'); }
  },
  book(ctx, o) {
    const x = px(o); const y = py(o);
    sh(ctx, x + 2, y + 14, 12);
    R(ctx, x + 2, y + 6, 12, 8, '#8a5a3c'); R(ctx, x + 2, y + 6, 12, 1, '#a8774f');
    R(ctx, x + 3, y + 3, 10, 8, o.color); R(ctx, x + 3, y + 3, 10, 1, '#fff'); R(ctx, x + 4, y + 3, 1, 8, 'rgba(0,0,0,0.25)');
    R(ctx, x + 6, y + 6, 5, 1, C.paper); R(ctx, x + 6, y + 8, 4, 1, C.paper);
  },
  'big-table'(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    sh(ctx, x, y + 16, w);
    R(ctx, x, y + 2, w, 12, '#a8774f'); R(ctx, x, y + 2, w, 3, '#dcb78a'); R(ctx, x + 2, y + 14, 3, 3, '#6a4630'); R(ctx, x + w - 5, y + 14, 3, 3, '#6a4630');
    R(ctx, x + 6, y + 4, 8, 4, C.paper); R(ctx, x + w - 14, y + 5, 7, 3, '#e8a0a0');
  },
  stool(ctx, o) {
    const x = px(o); const y = py(o);
    sh(ctx, x + 3, y + 14, 10); R(ctx, x + 3, y + 6, 10, 3, '#c89a6b'); R(ctx, x + 4, y + 9, 2, 5, '#a8774f'); R(ctx, x + 10, y + 9, 2, 5, '#a8774f');
  },
  'lamp-lib'(ctx, o) {
    const x = px(o); const y = py(o);
    sh(ctx, x + 3, y + 14, 10); R(ctx, x + 5, y + 12, 6, 2, '#4f3222'); R(ctx, x + 7, y + 5, 2, 8, '#4f3222');
    R(ctx, x + 3, y + 2, 10, 4, '#5f8a6a'); R(ctx, x + 3, y + 2, 10, 1, '#7fb08a');
  },
  pile(ctx, o) {
    const x = px(o); const y = py(o);
    sh(ctx, x + 1, y + 14, 14);
    R(ctx, x + 2, y + 10, 12, 4, '#d9824f'); R(ctx, x + 3, y + 7, 10, 3, '#5f7fc0'); R(ctx, x + 4, y + 4, 8, 3, '#5f9e6e');
    R(ctx, x + 2, y + 10, 12, 1, '#f0a070'); R(ctx, x + 3, y + 7, 10, 1, '#86a2d8');
  },

  // ---------- Jardim ----------
  lake(ctx, o, t) {
    const x = px(o); const y = py(o); const w = o.w * TILE; const h = o.h * TILE;
    if (o.lit) {
      R(ctx, x + 2, y + 2, w - 4, h - 4, '#6fb7d9'); R(ctx, x, y + 6, w, h - 12, '#6fb7d9');
      R(ctx, x + 6, y + 6, w - 12, h - 12, '#8fd0ea');
      const k = Math.floor(t * 2) % 2;
      R(ctx, x + 14 + k * 2, y + 14, 6, 1, '#d4f0fa'); R(ctx, x + w - 30 - k * 2, y + h - 18, 8, 1, '#d4f0fa');
      for (const [sx, sy] of [[3, 3], [4, 2], [5, 2], [6, 1]]) R(ctx, x + sx * 14 - 6, y + sy * 12 - 4, 10, 6, '#b9b3c4'); // pedras surgem
    } else {
      R(ctx, x + 2, y + 2, w - 4, h - 4, '#b79a6a'); R(ctx, x, y + 6, w, h - 12, '#b79a6a');
      R(ctx, x + 8, y + 8, w - 16, h - 16, '#a68857');
      for (const [cx, cy] of [[14, 10], [40, 28], [70, 14], [28, 40]]) { R(ctx, x + cx, y + cy, 10, 1, '#7d6540'); R(ctx, x + cx + 4, y + cy + 1, 1, 5, '#7d6540'); }
    }
  },
  flowerbed(ctx, o, t) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    const col = { azul: ['#5f8fe0', '#a9c7f5'], vermelho: ['#e0504f', '#f5a3a0'], amarelo: ['#f2c94c', '#fbe9a0'] }[o.color];
    R(ctx, x, y + 6, w, 22, '#8a5a3c'); R(ctx, x, y + 6, w, 3, '#a8774f');
    R(ctx, x + 2, y + 9, w - 4, 17, o.lit ? '#4a2f1f' : '#9a7a4a');
    for (let i = 0; i < 5; i++) {
      const fx = x + 4 + i * 8; const sway = o.lit ? Math.round(Math.sin(t * 2 + i)) : 0;
      if (o.lit) {
        R(ctx, fx + 1, y + 10, 1, 8, '#5f9e4a');
        R(ctx, fx - 1 + sway, y + 6, 5, 4, col[0]); R(ctx, fx + sway, y + 5, 3, 6, col[0]); R(ctx, fx + 1 + sway, y + 7, 1, 2, col[1]);
        R(ctx, fx - 2, y + 18, 4, 1, '#5f9e4a');
      } else {
        R(ctx, fx + 1, y + 14, 1, 6, '#7a6a3a'); R(ctx, fx, y + 12, 3, 3, '#a89a68'); R(ctx, fx + 2, y + 13, 1, 1, '#7a6a3a');
      }
    }
    // faixa da cor do cano
    R(ctx, x, y + 28, w, 3, col[0]);
  },
  valve(ctx, o, t) {
    const x = px(o); const y = py(o);
    const col = { azul: '#5f8fe0', vermelho: '#e0504f', amarelo: '#f2c94c' }[o.color];
    sh(ctx, x + 2, y + 14, 12);
    R(ctx, x + 6, y + 8, 4, 7, col); R(ctx, x + 5, y + 14, 6, 2, '#7a7a86');
    R(ctx, x + 3, y + 5, 10, 3, '#7a7a86'); R(ctx, x + 7, y + 3, 2, 3, col);
    if (o.lit) { R(ctx, x + 7, y + 16 - 1, 2, 1, '#8fd0ea'); if (Math.floor(t * 4) % 2) R(ctx, x + 6, y + 2, 1, 1, '#d4f0fa'); }
  },
  swing(ctx, o, t) {
    const x = px(o); const y = py(o);
    R(ctx, x, y - 6, 3, 22, '#a8774f'); R(ctx, x + 29, y - 6, 3, 22, '#a8774f'); R(ctx, x, y - 6, 32, 3, '#c89a6b');
    const sway = Math.round(Math.sin(t * 1.5) * 2);
    R(ctx, x + 9 + sway, y - 3, 1, 14, '#e8d5c0'); R(ctx, x + 21 + sway, y - 3, 1, 14, '#e8d5c0');
    R(ctx, x + 8 + sway, y + 11, 15, 3, '#d9824f');
    R(ctx, x + 12 + sway, y + 3, 7, 5, C.paper); // o bilhete
  },
  tree(ctx, o, t) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    R(ctx, x + w / 2 - 5, y + 10, 10, 22, '#8a5a3c'); R(ctx, x + w / 2 - 5, y + 10, 3, 22, '#a8774f');
    R(ctx, x - 2, y - 14, w + 4, 22, '#4f9a4a'); R(ctx, x + 2, y - 18, w - 4, 8, '#4f9a4a'); R(ctx, x + 6, y - 12, 14, 6, '#6fb85f');
    R(ctx, x + w - 12, y - 6, 8, 5, '#6fb85f');
  },
  bench(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    sh(ctx, x, y + 15, w);
    R(ctx, x, y + 4, w, 4, '#c89a6b'); R(ctx, x, y + 9, w, 3, '#a8774f'); R(ctx, x + 2, y + 12, 3, 4, '#8a5a3c'); R(ctx, x + w - 5, y + 12, 3, 4, '#8a5a3c');
    R(ctx, x + 6, y + 8, 4, 1, '#5f9e4a');
  },

  // ---------- Sótão ----------
  dollhouse(ctx, o, t) {
    const x = px(o); const y = py(o); const w = o.w * TILE; const lit = o.lit ?? 0;
    sh(ctx, x, y + 3 * TILE - 2, w);
    R(ctx, x, y + 10, w, 36, '#d9a8a8'); R(ctx, x, y + 10, w, 2, '#ecc6c6');
    for (let i = 0; i < 10; i++) R(ctx, x + 2 + i * 6, y + 4 - (i < 5 ? i : 9 - i), 6, 7 + (i < 5 ? i : 9 - i) - 4, '#9a6a6a'); // telhado
    // cinco cômodos: 3 em cima, 2 embaixo; acendem na ordem em que as lembranças voltam
    const rooms = [[2, 14], [23, 14], [44, 14], [2, 31], [34, 31]];
    const sizes = [[19, 13], [19, 13], [18, 13], [30, 13], [28, 13]];
    rooms.forEach(([rx, ry], i) => {
      const on = i < lit;
      R(ctx, x + rx, y + ry, sizes[i][0], sizes[i][1], on ? '#ffe9a8' : '#5a4a6d');
      if (on) { R(ctx, x + rx + 2, y + ry + 2, 4, 4, '#fff6d0'); if (Math.floor(t * 2 + i) % 3 === 0) R(ctx, x + rx + 8, y + ry + 3, 1, 1, '#fff'); }
    });
    R(ctx, x + 31, y + 31, 2, 13, '#9a6a6a');
  },
  trunk(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    sh(ctx, x, y + 15, w);
    R(ctx, x, y + 3, w, 12, '#8a5a3c'); R(ctx, x, y + 3, w, 3, '#a8774f'); R(ctx, x, y + 8, w, 1, '#4f3222'); R(ctx, x + w / 2 - 2, y + 7, 4, 4, C.gold);
  },
  sheet(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE;
    sh(ctx, x, y + 2 * TILE - 1, w);
    R(ctx, x + 2, y + 6, w - 4, 26, '#f4eef8'); R(ctx, x + 4, y + 2, w - 8, 6, '#f4eef8'); R(ctx, x + 2, y + 28, w - 4, 4, '#dcd2e6');
    R(ctx, x + 8, y + 12, 1, 14, '#dcd2e6'); R(ctx, x + 18, y + 14, 1, 12, '#dcd2e6');
  },
  pedestal(ctx, o, t) {
    const x = px(o); const y = py(o);
    R(ctx, x + 1, y + 13, 14, 3, '#7d6595'); R(ctx, x + 3, y + 11, 10, 2, '#9a83ae'); R(ctx, x + 2, y + 15, 12, 1, 'rgba(40,25,60,0.3)');
    // a moldura da lembrança que vive aqui
    R(ctx, x + 1, y, 14, 12, '#c89a6b'); R(ctx, x + 2, y + 1, 12, 10, '#f4eef8');
    (FRAGMENT_ICONS[o.frame] ?? FRAGMENT_ICONS.estrela)(ctx, x - 1, y - 2);
    if (Math.floor(t * 1.5) % 4 === 0) R(ctx, x + 12, y + 2, 1, 1, '#fff');
  },
  photowall(ctx, o) {
    const x = px(o); const y = py(o); const w = o.w * TILE; const on = o.lit;
    R(ctx, x, y - 6, w, 24, on ? '#ffe9a8' : '#6a5480'); R(ctx, x, y - 6, w, 2, on ? '#fff6d0' : '#7d6595');
    for (let i = 0; i < 4; i++) {
      const fx = x + 3 + i * 15;
      R(ctx, fx, y - 3 + (i % 2) * 2, 11, 12, C.paper);
      R(ctx, fx + 1, y - 2 + (i % 2) * 2, 9, 9, on ? ['#f2a7b7', '#a9d6e5', '#bfe8d8', '#ffd966'][i] : '#8c7aa6');
    }
    R(ctx, x + 2, y + 12, w - 4, 2, on ? '#fff' : '#9a83ae');
  },
});
