/**
 * Câmera (função pura): resolução interna fixa de 320×192 (20×12 tiles de 16 px).
 * Mapas menores que a tela ficam centralizados; maiores seguem o jogador com limites.
 */
export const TILE = 16;
export const VIEW_W = 320;
export const VIEW_H = 192;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** @param px,py centro do jogador em pixels do mapa. Retorna o canto superior esquerdo da câmera. */
export function computeCamera(mapW, mapH, px, py) {
  const mw = mapW * TILE;
  const mh = mapH * TILE;
  const x = mw <= VIEW_W ? -(VIEW_W - mw) / 2 : clamp(px - VIEW_W / 2, 0, mw - VIEW_W);
  const y = mh <= VIEW_H ? -(VIEW_H - mh) / 2 : clamp(py - VIEW_H / 2, 0, mh - VIEW_H);
  return { x: Math.round(x), y: Math.round(y) };
}
