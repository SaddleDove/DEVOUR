/**
 * Tileable value noise for terrain texture. Small, periodic, deterministic — ground
 * is texture, not decoration, and texture has to loop without a seam.
 */

function hash2(x: number, y: number, seed: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Value noise over a `period`-tileable lattice. */
export function noise2(
  x: number,
  y: number,
  period: number,
  seed: number,
): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const tx = smooth(x - xi);
  const ty = smooth(y - yi);
  const wrap = (v: number) => ((v % period) + period) % period;
  const x0 = wrap(xi);
  const y0 = wrap(yi);
  const x1 = wrap(xi + 1);
  const y1 = wrap(yi + 1);
  const a = hash2(x0, y0, seed);
  const b = hash2(x1, y0, seed);
  const c = hash2(x0, y1, seed);
  const d = hash2(x1, y1, seed);
  const top = a + (b - a) * tx;
  const bot = c + (d - c) * tx;
  return top + (bot - top) * ty;
}

/** Two octaves, both tileable on the same period. */
export function fbm2(x: number, y: number, period: number, seed: number): number {
  const a = noise2(x, y, period, seed);
  const b = noise2(x * 2, y * 2, period * 2, seed + 91);
  return a * 0.68 + b * 0.32;
}

export function rand2(x: number, y: number, seed: number): number {
  return hash2(x, y, seed);
}
