/**
 * Pixel art desenhada por código (sem imagens externas): paleta pastel, tudo em
 * coordenadas inteiras na resolução interna 320×192.
 */
import { TILE } from './camera.js';

export const C = {
  bg: '#2a2038',
  ink: '#4a3a63',
  outline: '#8c5f3c',
  woodDark: '#a8774f',
  wood: '#c89a6b',
  woodLight: '#dcb78a',
  paper: '#fffaf0',
  paperShade: '#e7d9bd',
  gold: '#ffd966',
  glow: '#ffe08a',
  skin: '#f6d5b5',
  hair: '#6b4a3a',
  dress: '#7fc8a9',
  dressDark: '#5fa88a',
  pink: '#f2a7b7',
  pinkLight: '#fbd5dc',
  blue: '#a9d6e5',
  blueLight: '#cfeaf3',
  lav: '#cdbfe8',
  mint: '#bfe8d8',
};

export const THEMES = {
  quarto: {
    floorA: '#e9d3ab', floorB: '#e4cba0', seam: '#cfb383', seam2: '#d6bc8e',
    wallFace: '#cdbfe8', wallStripe: '#c5b5e3', wallDot: '#e3d9f5', base: '#8f7bb5', baseHi: '#a893cc',
    wallTop: '#6d5a8f', wallTopHi: '#85729f', wallTopLo: '#57466f',
    vignette: 'rgba(40,25,70,0.42)', light: 'rgba(255,214,150,0.16)',
  },
  cozinha: {
    floorA: '#fbe3d6', floorB: '#f3d2bf', seam: '#e8c0aa', seam2: '#e8c0aa',
    wallFace: '#bfe8d8', wallStripe: '#b4dfce', wallDot: '#dff5ec', base: '#7fb8a4', baseHi: '#98c9b8',
    wallTop: '#5e8f80', wallTopHi: '#74a595', wallTopLo: '#4a7569',
    vignette: 'rgba(40,60,60,0.35)', light: 'rgba(255,230,170,0.14)',
  },
};

export const R = (ctx, x, y, w, h, color) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

// ---------- tiles ----------

export function drawFloorTile(ctx, th, tx, ty, kind) {
  const px = tx * TILE;
  const py = ty * TILE;
  if (kind === 'grass') {
    R(ctx, px, py, TILE, TILE, (tx + ty) % 2 ? th.floorA : th.floorB);
    const h = (tx * 73 + ty * 151) % 11;
    R(ctx, px + 2 + (h % 5), py + 3 + (h % 4), 1, 2, th.seam);
    R(ctx, px + 9 + (h % 4), py + 10 - (h % 3), 1, 2, th.seam);
    R(ctx, px + 12, py + 4 + (h % 3), 1, 1, th.seam2);
    return;
  }
  if (kind === 'checker') {
    R(ctx, px, py, TILE, TILE, (tx + ty) % 2 ? th.floorA : th.floorB);
    R(ctx, px, py, TILE, 1, th.seam);
    R(ctx, px, py, 1, TILE, th.seam);
    return;
  }
  R(ctx, px, py, TILE, TILE, (tx + ty) % 2 ? th.floorA : th.floorB);
  R(ctx, px, py + 7, TILE, 1, th.seam);
  R(ctx, px, py + 15, TILE, 1, th.seam);
  R(ctx, px + ((ty & 1) ? 5 : 11), py, 1, 7, th.seam2);
  R(ctx, px + ((ty & 1) ? 11 : 5), py + 8, 1, 7, th.seam2);
  R(ctx, px + 2, py + 2, 2, 1, 'rgba(255,255,255,0.25)');
}

/** Parede: mostra a "face" (papel de parede) se o tile abaixo é chão; senão, o topo escuro. */
export function drawWallTile(ctx, th, tx, ty, faceVisible, isLeftEdge, isRightEdge) {
  const px = tx * TILE;
  const py = ty * TILE;
  if (faceVisible) {
    R(ctx, px, py, TILE, TILE, th.wallFace);
    for (let i = 0; i < TILE; i += 4) R(ctx, px + i, py, 2, TILE - 3, th.wallStripe);
    R(ctx, px + ((tx * 5) % 12) + 2, py + 3, 1, 1, th.wallDot);
    R(ctx, px + ((tx * 7) % 12) + 1, py + 8, 1, 1, th.wallDot);
    R(ctx, px, py + 13, TILE, 3, th.base);
    R(ctx, px, py + 12, TILE, 1, th.baseHi);
    return;
  }
  R(ctx, px, py, TILE, TILE, th.wallTop);
  if (isLeftEdge) R(ctx, px + TILE - 3, py, 3, TILE, th.wallTopLo);
  if (isRightEdge) R(ctx, px, py, 3, TILE, th.wallTopLo);
  R(ctx, px, py, TILE, 1, th.wallTopHi);
}

// ---------- objetos ----------

const shadow = (ctx, x, y, w, h) => R(ctx, x + 1, y + h, w - 2, 2, 'rgba(60,40,90,0.22)');

export const OBJECT_DRAWERS = {
  rug(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE; const w = o.w * TILE; const h = o.h * TILE;
    R(ctx, x + 1, y, w - 2, h, C.pink);
    R(ctx, x, y + 1, w, h - 2, C.pink);
    R(ctx, x + 4, y + 4, w - 8, h - 8, C.pinkLight);
    R(ctx, x + 7, y + 7, w - 14, h - 14, C.pink);
    for (let i = 0; i < w - 14; i += 6) R(ctx, x + 8 + i, y + 9, 2, 1, C.pinkLight);
    for (let i = 0; i < w - 14; i += 6) R(ctx, x + 8 + i, y + h - 10, 2, 1, C.pinkLight);
    for (let i = 2; i < w - 2; i += 3) { R(ctx, x + i, y - 1, 1, 1, '#fff3e0'); R(ctx, x + i, y + h, 1, 1, '#fff3e0'); }
  },

  shelf(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE; const w = o.w * TILE;
    R(ctx, x, y, w, TILE, C.wood);
    R(ctx, x, y, w, 2, C.woodLight);
    R(ctx, x, y + 7, w, 1, C.woodDark);
    R(ctx, x, y + 15, w, 1, C.woodDark);
    // brinquedos: blocos, bola, trenzinho
    R(ctx, x + 3, y + 2, 5, 5, '#f28b82'); R(ctx, x + 4, y + 3, 1, 1, '#fff');
    R(ctx, x + 9, y + 3, 4, 4, '#a9d6e5');
    R(ctx, x + 14, y + 4, 3, 3, '#ffd966');
    R(ctx, x + 22, y + 3, 5, 4, '#8fcf9c'); R(ctx, x + 23, y + 6, 1, 1, C.ink); R(ctx, x + 26, y + 6, 1, 1, C.ink);
    R(ctx, x + 30, y + 4, 4, 3, '#cdbfe8');
    R(ctx, x + 38, y + 3, 6, 4, '#f4a6c0');
    R(ctx, x + 4, y + 10, 6, 5, '#fff3e0'); R(ctx, x + 14, y + 11, 8, 4, '#bfe6f5');
    R(ctx, x + 28, y + 10, 5, 5, '#f2a7b7'); R(ctx, x + 36, y + 11, 8, 4, '#ffd966');
  },

  lamp(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE;
    shadow(ctx, x + 3, y + 8, 10, 4);
    R(ctx, x + 5, y + 11, 6, 3, C.woodDark);
    R(ctx, x + 7, y + 5, 2, 7, C.woodDark);
    if (o.lit === false) {
      R(ctx, x + 3, y + 1, 10, 5, '#cbbfd9');
      R(ctx, x + 4, y + 1, 8, 1, '#ddd3e8');
      R(ctx, x + 3, y + 5, 10, 1, '#a99bbd');
      return;
    }
    R(ctx, x + 3, y + 1, 10, 5, C.glow);
    R(ctx, x + 4, y + 1, 8, 1, '#fff3c4');
    R(ctx, x + 3, y + 5, 10, 1, '#e8c25a');
  },

  /** Pisca-pisca na parede: um fio com lâmpadas coloridas. */
  strings(ctx, o, t) {
    const x = o.x * TILE; const y = o.y * TILE;
    const on = o.lit !== false;
    R(ctx, x, y + 2, TILE, 1, '#7a6a8f');
    R(ctx, x + 1, y + 3, 1, 1, '#7a6a8f'); R(ctx, x + 14, y + 3, 1, 1, '#7a6a8f');
    const cols = on ? ['#f28b82', '#ffd966', '#8fcf9c', '#a9d6e5'] : ['#bdb3cc', '#bdb3cc', '#bdb3cc', '#bdb3cc'];
    for (let i = 0; i < 4; i++) {
      const blink = on && Math.floor(t * 3 + i * 1.7) % 3 === 0;
      R(ctx, x + 1 + i * 4, y + 4 + (i % 2), 2, 3, blink ? '#fff3c4' : cols[i]);
    }
  },

  window(ctx, o, t) {
    const x = o.x * TILE; const y = o.y * TILE; const w = o.w * TILE;
    if (o.lit === false) {
      // cortina fechada: duas folhas rosa com dobras, cobrindo o vidro
      R(ctx, x, y, w, TILE - 2, '#fff3e0');
      R(ctx, x + 1, y + 1, w - 2, TILE - 4, '#f4a6c0');
      for (let i = 4; i < w - 2; i += 5) R(ctx, x + i, y + 1, 1, TILE - 4, '#e88aa8');
      R(ctx, x + w / 2 - 1, y + 1, 2, TILE - 4, '#d97a9a');
      R(ctx, x - 1, y + TILE - 3, w + 2, 2, C.woodDark);
      return;
    }
    R(ctx, x, y, w, TILE - 2, '#fff3e0');
    R(ctx, x + 3, y + 2, w - 6, 10, '#bfe6f5');
    R(ctx, x + 3, y + 2, w - 6, 3, '#d8f0fa');
    R(ctx, x + 18, y + 6, 9, 6, '#8fcf9c'); R(ctx, x + 20, y + 4, 5, 3, '#7fc08c'); // copa da árvore
    R(ctx, x + 22, y + 10, 2, 2, '#a8774f');
    R(ctx, x + 6, y + 4, 6, 2, '#fff'); R(ctx, x + 8, y + 3, 4, 1, '#fff'); // nuvem
    R(ctx, x + w / 2 - 1, y + 2, 2, 10, '#fff3e0'); // travessa
    R(ctx, x, y, 4, TILE - 3, '#f4a6c0'); R(ctx, x + w - 4, y, 4, TILE - 3, '#f4a6c0'); // cortinas
    R(ctx, x + 1, y, 1, TILE - 3, '#e88aa8'); R(ctx, x + w - 3, y, 1, TILE - 3, '#e88aa8');
    R(ctx, x - 1, y + TILE - 3, w + 2, 2, C.woodDark);
    const twinkle = Math.floor(t * 2) % 2;
    R(ctx, x + 12 + twinkle, y + 8, 1, 1, '#fff');
  },

  wardrobe(ctx, o) {
    const x = o.x * TILE; const y = 0; const w = o.w * TILE;
    R(ctx, x, y, w, 32, '#b98a62');
    R(ctx, x, y, w, 3, '#9a7048');
    R(ctx, x + 2, y + 5, w / 2 - 3, 24, '#c89a6b'); R(ctx, x + w / 2 + 1, y + 5, w / 2 - 3, 24, '#c89a6b');
    R(ctx, x + 4, y + 7, w / 2 - 7, 20, '#d6aa7b'); R(ctx, x + w / 2 + 3, y + 7, w / 2 - 7, 20, '#d6aa7b');
    R(ctx, x + w / 2 - 4, y + 15, 2, 5, C.gold); R(ctx, x + w / 2 + 2, y + 15, 2, 5, C.gold);
    R(ctx, x, y + 29, w, 3, '#8c5f3c');
  },

  bed(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE; const w = o.w * TILE; const h = o.h * TILE;
    shadow(ctx, x, y, w, h);
    R(ctx, x, y, w, h, C.woodDark);
    R(ctx, x + 2, y + 2, w - 4, h - 6, '#fff7ec');
    R(ctx, x + 4, y + 4, w - 8, 10, '#ffffff'); R(ctx, x + 4, y + 13, w - 8, 1, '#e8dfd0'); // travesseiro
    R(ctx, x + 2, y + 20, w - 4, h - 26, C.blue);
    R(ctx, x + 2, y + 20, w - 4, 3, C.blueLight);
    for (let i = 0; i < 4; i++) { R(ctx, x + 6 + i * 6, y + 30 + (i % 2) * 8, 2, 2, '#fff'); R(ctx, x + 8 + i * 5, y + 44 - (i % 2) * 6, 1, 1, '#fff'); }
    R(ctx, x, y + h - 6, w, 6, '#8c5f3c');
    R(ctx, x + w - 2, y + 30, 2, 26, '#8fbfd0'); // franja da colcha pendurada
  },

  mural(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE; const w = o.w * TILE;
    R(ctx, x, y, w, TILE - 2, C.woodDark);
    R(ctx, x + 1, y + 1, w - 2, TILE - 4, '#d6a96b');
    const sheets = [
      [3, '#fffaf0', '#ffe08a'], [14, '#fff3e0', '#8fcf9c'], [25, '#fffaf0', '#f2a7b7'], [36, '#fff3e0', '#a9d6e5'],
    ];
    sheets.forEach(([dx, bg, ic], i) => {
      R(ctx, x + dx, y + 2 + (i % 2), 8, 9, bg);
      R(ctx, x + dx + 2, y + 4 + (i % 2), 4, 4, ic);
      R(ctx, x + dx + 3, y + 1 + (i % 2), 2, 1, '#e65a5a');
    });
  },

  marks(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE;
    R(ctx, x, y, TILE, TILE, '#6d5a8f');
    R(ctx, x + 3, y, 10, TILE, C.wood);
    R(ctx, x + 3, y, 1, TILE, C.woodLight);
    [[2, 5], [5, 4], [8, 6], [11, 4], [13, 3]].forEach(([dy, len]) => R(ctx, x + 4, y + dy, len, 1, C.ink));
    R(ctx, x + 9, y + 1, 3, 1, '#e65a5a'); // marcação circulada
    R(ctx, x + 11, y + 14, 1, 1, '#e65a5a'); // o pontinho sem idade, no alto
  },

  desk(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE; const w = o.w * TILE;
    shadow(ctx, x, y, w, TILE);
    R(ctx, x, y, w, TILE, C.wood);
    R(ctx, x, y, w, 2, C.woodLight);
    R(ctx, x, y + 13, w, 3, C.woodDark);
    R(ctx, x + 5, y + 3, 10, 8, C.paper); R(ctx, x + 7, y + 5, 6, 1, C.pink); R(ctx, x + 7, y + 7, 5, 1, C.blue);
    R(ctx, x + 20, y + 6, 9, 1, C.gold); R(ctx, x + 29, y + 6, 1, 1, '#e65a5a');
    R(ctx, x + 34, y + 3, 10, 9, C.woodDark); R(ctx, x + 38, y + 7, 2, 2, C.gold);
  },

  chair(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE;
    shadow(ctx, x + 2, y + 3, 12, 10);
    R(ctx, x + 3, y + 1, 10, 3, '#8c5f3c');
    R(ctx, x + 3, y + 4, 10, 9, C.woodDark);
    R(ctx, x + 4, y + 5, 8, 7, '#f2a7b7');
    R(ctx, x + 6, y + 7, 3, 2, '#e88aa8');
  },

  lantern(ctx, o, t) {
    const x = o.x * TILE; const y = o.y * TILE;
    R(ctx, x + 5, y + 6, 6, 8, '#8c5f3c');
    if (o.lit === false) {
      R(ctx, x + 6, y + 7, 4, 5, '#6f6480');
      R(ctx, x + 6, y + 4, 4, 2, '#8c5f3c');
      R(ctx, x + 7, y + 2, 2, 2, C.woodDark);
      return;
    }
    R(ctx, x + 6, y + 7, 4, 5, C.glow);
    R(ctx, x + 6, y + 4, 4, 2, '#8c5f3c');
    R(ctx, x + 7, y + 2, 2, 2, C.woodDark);
    if (Math.floor(t * 3) % 2) R(ctx, x + 7, y + 8, 2, 2, '#fff3c4');
  },

  counter(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE; const w = o.w * TILE;
    R(ctx, x, y, w, TILE, '#e8d5c0');
    R(ctx, x, y, w, 3, '#f7ede2');
    R(ctx, x, y + 12, w, 4, '#b99a80');
    for (let i = 0; i < w; i += 32) R(ctx, x + i, y + 4, 1, 8, '#cdb598');
  },

  sign(ctx, o) {
    const x = o.x * TILE; const y = o.y * TILE;
    shadow(ctx, x + 3, y + 8, 10, 4);
    R(ctx, x + 7, y + 8, 2, 6, C.woodDark);
    R(ctx, x + 2, y + 1, 12, 8, C.paper);
    R(ctx, x + 2, y + 1, 12, 1, C.paperShade);
    R(ctx, x + 4, y + 3, 8, 1, C.ink); R(ctx, x + 4, y + 5, 6, 1, C.ink);
  },
};

// ---------- tenda ----------

export function drawTentFloor(ctx, o) {
  for (const t of o.interior) {
    R(ctx, t.x * TILE, t.y * TILE, TILE, TILE, '#f0b7c6');
    R(ctx, t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4, '#f6cdd8');
  }
}

export function drawTentRoof(ctx, o, alpha) {
  const x = o.x * TILE; const y = o.y * TILE; const w = o.w * TILE; const h = o.h * TILE;
  ctx.save();
  ctx.globalAlpha = alpha;
  R(ctx, x, y, w, h, '#f6c177');
  for (let i = 0; i < w; i += 8) R(ctx, x + i, y, 4, h, '#f4a259');
  R(ctx, x, y, w, 3, '#fbd9a0');
  R(ctx, x, y + h - 3, w, 3, '#c9763a');
  R(ctx, x + w / 2 - 8, y + 14, 16, h - 14, '#b86a30'); // abertura
  R(ctx, x + w / 2 - 1, y + 14, 2, h - 14, '#8c4f22');
  R(ctx, x + w / 2 - 2, y + 2, 4, 5, '#e65a5a'); // bandeirinha
  ctx.restore();
}

// ---------- túneis ----------

export function drawTunnelMouth(ctx, o, t) {
  const x = o.x * TILE; const y = o.y * TILE;
  R(ctx, x + 1, y + 4, 14, 10, '#3b2d50');
  R(ctx, x + 2, y + 3, 12, 1, '#3b2d50');
  R(ctx, x + 3, y + 5, 10, 2, '#4d3d66');
  const pulse = Math.floor(t * 2) % 2;
  R(ctx, x + 7 + pulse, y + 9, 1, 1, '#a893cc');
}

// ---------- fragmentos ----------

const STAR = [
  '....Y....', '....Y....', '...YYY...', 'YYYYYYYYY', '.YYYYYYY.', '..YYYYY..', '..YYYYY..', '.YYY.YYY.', '.YY...YY.',
];

export const FRAGMENT_ICONS = {
  casinha(ctx, x, y) {
    R(ctx, x + 3, y + 2, 10, 12, C.paper); R(ctx, x + 3, y + 2, 10, 1, C.paperShade);
    R(ctx, x + 5, y + 8, 6, 5, C.pink);
    R(ctx, x + 4, y + 7, 8, 1, C.woodDark); R(ctx, x + 5, y + 6, 6, 1, C.woodDark);
    R(ctx, x + 6, y + 5, 4, 1, C.woodDark); R(ctx, x + 7, y + 4, 2, 1, C.woodDark);
    R(ctx, x + 6, y + 9, 1, 1, C.glow); R(ctx, x + 9, y + 9, 1, 1, C.glow); R(ctx, x + 7, y + 11, 2, 2, '#fff');
  },
  boneco(ctx, x, y) {
    R(ctx, x + 5, y + 3, 6, 5, C.skin); R(ctx, x + 5, y + 3, 6, 1, C.wood);
    R(ctx, x + 6, y + 5, 1, 1, C.ink); R(ctx, x + 9, y + 5, 1, 1, '#a893cc');
    R(ctx, x + 4, y + 8, 8, 5, C.blue); R(ctx, x + 6, y + 10, 2, 2, '#f4a6c0');
    R(ctx, x + 3, y + 8, 1, 3, C.skin); R(ctx, x + 12, y + 8, 1, 3, C.skin);
    R(ctx, x + 5, y + 13, 2, 1, C.ink); R(ctx, x + 9, y + 13, 2, 1, C.ink);
  },
  estrela(ctx, x, y) {
    STAR.forEach((rowStr, j) => {
      [...rowStr].forEach((ch, i) => { if (ch === 'Y') R(ctx, x + 3 + i, y + 3 + j, 1, 1, j < 3 ? '#fff0a8' : C.gold); });
    });
  },
  colher(ctx, x, y) {
    R(ctx, x + 7, y + 2, 2, 9, C.wood);
    R(ctx, x + 6, y + 10, 4, 4, C.wood); R(ctx, x + 7, y + 11, 2, 2, C.woodLight);
  },
};

export function drawFragment(ctx, o, t, dormant) {
  const x = o.x * TILE;
  const bob = dormant ? 0 : Math.round(Math.sin(t * 2.2 + o.x) * 1.5);
  const y = o.y * TILE + bob;
  if (!dormant) {
    const a = 0.32 + 0.12 * Math.sin(t * 3 + o.y);
    const g = ctx.createRadialGradient(x + 8, y + 8, 1, x + 8, y + 8, 14);
    g.addColorStop(0, `rgba(255,224,138,${a})`);
    g.addColorStop(1, 'rgba(255,224,138,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 6, y - 6, 28, 28);
    shadow(ctx, x + 3, o.y * TILE + 11, 10, 3);
    (FRAGMENT_ICONS[o.type] ?? FRAGMENT_ICONS.estrela)(ctx, x, y);
    if (Math.floor(t * 2 + o.x) % 3 === 0) R(ctx, x + 12, y + 2, 1, 1, '#fff');
    return;
  }
  // adormecida: apagada, sem brilho, com um "z"
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.filter = 'grayscale(1)';
  (FRAGMENT_ICONS[o.type] ?? FRAGMENT_ICONS.estrela)(ctx, x, y);
  ctx.restore();
  const zf = Math.floor(t * 1.2) % 2;
  R(ctx, x + 11, y + 1 - zf, 3, 1, '#a893cc'); R(ctx, x + 12, y + 2 - zf, 1, 1, '#a893cc'); R(ctx, x + 11, y + 3 - zf, 3, 1, '#a893cc');
}

// ---------- portas ----------

/** side: 'east' | 'west' | 'north' | 'south' (de qual parede a porta faz parte). */
export function drawDoor(ctx, th, x, y, side, open, progress, hint, t) {
  const px = x * TILE; const py = y * TILE;
  R(ctx, px, py, TILE, TILE, th.wallTop);
  const frame = '#5a3f2a'; const leaf = '#8f6a4a'; const leafHi = '#a98258';
  const vertical = side === 'east' || side === 'west';
  if (vertical) {
    R(ctx, px + 1, py + 1, 14, 14, frame);
    if (open) {
      R(ctx, px + 3, py + 2, 10, 12, '#fff4d6');
      R(ctx, px + 4, py + 4, 8, 8, '#fffbe8');
      const leafX = side === 'east' ? px + 3 : px + 10;
      R(ctx, leafX, py + 2, 3, 12, leaf);
    } else {
      R(ctx, px + 3, py + 2, 10, 12, leaf);
      R(ctx, px + 4, py + 3, 8, 10, leafHi);
      R(ctx, px + 5, py + 4, 6, 3, leaf); R(ctx, px + 5, py + 9, 6, 3, leaf);
      // fechadura com a forma da lembrança que falta (casinha)
      const lx = side === 'east' ? px + 5 : px + 8;
      const glow = 0.6 + 0.4 * Math.sin(t * 3);
      ctx.save(); ctx.globalAlpha = 0.55 + 0.3 * glow;
      if (hint === 'colher') {
        R(ctx, lx + 1, py + 6, 2, 2, '#3b2d50'); R(ctx, lx + 1, py + 8, 1, 3, '#3b2d50'); R(ctx, lx + 1, py + 7, 1, 1, C.glow);
      } else if (hint === 'livro') {
        R(ctx, lx, py + 6, 4, 5, '#3b2d50'); R(ctx, lx + 1, py + 7, 1, 3, C.glow);
      } else if (hint === 'casinha') {
        R(ctx, lx + 1, py + 6, 1, 1, '#3b2d50'); R(ctx, lx, py + 7, 3, 1, '#3b2d50'); R(ctx, lx, py + 8, 3, 2, '#3b2d50');
        R(ctx, lx + 1, py + 7, 1, 1, C.glow);
      } else {
        R(ctx, lx, py + 6, 3, 4, '#3b2d50');
      }
      ctx.restore();
    }
  } else if (hint === 'corda') {
    // escada de corda: enrolada e presa no alto (fechada) ou pendurada até o chão (aberta)
    R(ctx, px, py, TILE, TILE, '#3d5a3a');
    R(ctx, px + 2, py + 1, 12, 14, open ? '#fff0c4' : '#2f4a2f');
    R(ctx, px + 4, py, 1, TILE, '#c9a56b'); R(ctx, px + 11, py, 1, TILE, '#c9a56b');
    if (open) for (let i = 2; i < TILE; i += 4) R(ctx, px + 4, py + i, 8, 1, '#a8774f');
    else { R(ctx, px + 4, py, 8, 3, '#c9a56b'); R(ctx, px + 5, py + 3, 6, 2, '#a8774f'); }
  } else {
    R(ctx, px + 1, py + 1, 14, 14, frame);
    R(ctx, px + 2, py + 3, 12, 10, open ? '#fff4d6' : leaf);
  }
  if (progress > 0 && !open) {
    // anel de progresso do empurrão
    const h = Math.round(14 * Math.min(1, progress));
    R(ctx, px + 1, py + 15 - h, 1, h, C.glow);
    R(ctx, px + 14, py + 15 - h, 1, h, C.glow);
  }
}

// ---------- jogador ----------

/**
 * @param facing 'up'|'down'|'left'|'right'; @param frame 0..3; @param scale 1 = normal
 */
export function drawPlayer(ctx, px, py, facing, frame, scale = 1, moving = false) {
  ctx.save();
  ctx.translate(Math.round(px + 8), Math.round(py + 15));
  ctx.scale(scale, scale);
  ctx.translate(-8, -15);
  const bob = moving && (frame === 1 || frame === 3) ? 1 : 0;
  const leg = moving ? (frame % 2 === 0 ? 0 : 1) : 0;
  R(ctx, 3, 13, 10, 2, 'rgba(60,40,90,0.25)');
  // pernas e sapatos
  R(ctx, 5, 11 - bob + (leg ? 1 : 0), 2, 3, '#6b5b95'); R(ctx, 9, 11 - bob + (leg ? 0 : 1), 2, 3, '#6b5b95');
  R(ctx, 5, 13 + (leg ? 0 : 0), 2, 1, C.ink); R(ctx, 9, 13, 2, 1, C.ink);
  // vestido
  R(ctx, 4, 6 - bob, 8, 6, C.dress);
  R(ctx, 3, 10 - bob, 10, 2, C.dress); R(ctx, 3, 11 - bob, 10, 1, C.dressDark);
  R(ctx, 4, 6 - bob, 8, 1, '#a3dcc3');
  // braços
  R(ctx, 3, 7 - bob, 1, 3, C.skin); R(ctx, 12, 7 - bob, 1, 3, C.skin);
  // cabeça
  R(ctx, 4, 1 - bob, 8, 6, C.skin);
  if (facing === 'up') {
    R(ctx, 3, 0 - bob, 10, 7, C.hair); R(ctx, 4, 6 - bob, 8, 1, C.hair);
  } else {
    R(ctx, 3, 0 - bob, 10, 3, C.hair);
    R(ctx, 3, 3 - bob, 1, 4, C.hair); R(ctx, 12, 3 - bob, 1, 4, C.hair);
    if (facing === 'down') { R(ctx, 6, 4 - bob, 1, 1, C.ink); R(ctx, 9, 4 - bob, 1, 1, C.ink); R(ctx, 7, 6 - bob, 2, 1, '#e88aa8'); }
    if (facing === 'left') { R(ctx, 5, 4 - bob, 1, 1, C.ink); R(ctx, 3, 3 - bob, 2, 4, C.hair); }
    if (facing === 'right') { R(ctx, 10, 4 - bob, 1, 1, C.ink); R(ctx, 11, 3 - bob, 2, 4, C.hair); }
  }
  ctx.restore();
}

// ---------- balão de interação ----------

const GLYPH_E = ['111', '100', '111', '100', '111'];

export function drawPrompt(ctx, x, y, t) {
  const bob = Math.round(Math.sin(t * 4) * 1);
  const bx = x - 5; const by = y - 14 + bob;
  R(ctx, bx, by, 11, 11, C.ink);
  R(ctx, bx + 1, by + 1, 9, 9, C.paper);
  GLYPH_E.forEach((r, j) => [...r].forEach((c, i) => { if (c === '1') R(ctx, bx + 4 + i, by + 3 + j, 1, 1, C.ink); }));
  R(ctx, bx + 4, by + 11, 3, 1, C.ink);
}
