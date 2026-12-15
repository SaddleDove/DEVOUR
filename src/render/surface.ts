/**
 * Indexed-pixel surface. Every pixel is a palette slot; there is no alpha blending
 * anywhere in the renderer (docs/07_ART_ASSET_RULES.md: alpha is 0 or 255).
 */

export interface Sprite {
  readonly w: number;
  readonly h: number;
  /** 0 = transparent, otherwise palette index + 1. */
  readonly px: Uint8Array;
  /** Optional footing anchor (pixels from left / from bottom). */
  readonly ax?: number;
  readonly ay?: number;
}

export type Lut = Uint32Array;

export interface BlitOpts {
  flipX?: boolean;
  /** Draw every opaque pixel at a fixed palette slot (silhouettes, hit flashes). */
  solid?: number;
  /** Skip pixels that are not in this set (used for stage-gated reveals). */
  only?: (index: number) => boolean;
}

export class Surface {
  readonly w: number;
  readonly h: number;
  readonly rgba: Uint32Array;

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.rgba = new Uint32Array(w * h);
  }

  clear(colour = 0): void {
    this.rgba.fill(colour >>> 0);
  }

  px(x: number, y: number, colour: number): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.rgba[y * this.w + x] = colour >>> 0;
  }

  fillRect(x: number, y: number, w: number, h: number, colour: number): void {
    const x0 = Math.max(0, x);
    const y0 = Math.max(0, y);
    const x1 = Math.min(this.w, x + w);
    const y1 = Math.min(this.h, y + h);
    if (x0 >= x1 || y0 >= y1) return;
    const row = new Uint32Array(x1 - x0).fill(colour >>> 0);
    for (let yy = y0; yy < y1; yy++) {
      this.rgba.set(row, yy * this.w + x0);
    }
  }

  hline(x: number, y: number, w: number, colour: number): void {
    this.fillRect(x, y, w, 1, colour);
  }

  vline(x: number, y: number, h: number, colour: number): void {
    this.fillRect(x, y, 1, h, colour);
  }

  blit(sprite: Sprite, x: number, y: number, lut: Lut, opts: BlitOpts = {}): void {
    const { w, h, px } = sprite;
    const dx = Math.round(x);
    const dy = Math.round(y);
    // `solid` bypasses the sprite-index check below, so clamp it to the LUT here too.
    // Without this an out-of-range override writes `undefined` into the framebuffer.
    const solid =
      opts.solid === undefined
        ? undefined
        : Math.max(0, Math.min(lut.length - 1, opts.solid | 0));
    const only = opts.only;

    for (let sy = 0; sy < h; sy++) {
      const ty = dy + sy;
      if (ty < 0 || ty >= this.h) continue;
      const rowBase = sy * w;
      const dstBase = ty * this.w;
      for (let sx = 0; sx < w; sx++) {
        const idx = px[rowBase + (opts.flipX ? w - 1 - sx : sx)];
        if (idx === 0 || idx > lut.length) continue;
        if (only && !only(idx - 1)) continue;
        const tx = dx + sx;
        if (tx < 0 || tx >= this.w) continue;
        this.rgba[dstBase + tx] = solid !== undefined ? lut[solid] : lut[idx - 1];
      }
    }
  }

  /** Copy a sub-rectangle of the surface into an ImageData view (row by row). */
  present(img: ImageData): void {
    img.data.set(new Uint8Array(this.rgba.buffer, this.rgba.byteOffset, this.rgba.byteLength));
  }
}

/* ------------------------------------------------------------------------- */
/* Ordered dithering. Everything reads from one shared 64x64 Bayer matrix so the
   screen has a single grain, not three competing ones.                      */
/* ------------------------------------------------------------------------- */

export const BAYER64 = (() => {
  // Recursive Bayer construction, order 6 (64x64), normalised to 0..4095.
  let m: number[][] = [[0]];
  for (let order = 0; order < 6; order++) {
    const n = m.length;
    const next: number[][] = Array.from({ length: n * 2 }, () => new Array(n * 2).fill(0));
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const v = m[y][x] * 4;
        next[y][x] = v;
        next[y][x + n] = v + 2;
        next[y + n][x] = v + 3;
        next[y + n][x + n] = v + 1;
      }
    }
    m = next;
  }
  const flat = new Uint16Array(64 * 64);
  for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) flat[y * 64 + x] = m[y][x];
  return flat;
})();

/** Threshold in 0..1 for pixel (x, y). Tiles seamlessly across the whole screen. */
export function bayer(x: number, y: number): number {
  const i = ((y & 63) << 6) | (x & 63);
  return (BAYER64[i] + 0.5) / 4096;
}

/** True when a dither of density `amount` (0..1) lights this pixel. */
export function ditherOn(x: number, y: number, amount: number): boolean {
  return bayer(x, y) < amount;
}

/**
 * Broken threshold. Ordered Bayer at half coverage is a woven screen, and at 4x integer
 * scale that screen is the most visible thing on the ground — the plain looked printed
 * on cloth. Mixing half the ordered ramp with half a coordinate hash keeps the smooth
 * coverage gradient but turns the weave into grain.
 */
export function grain(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  const noise = ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  return bayer(x, y) * 0.55 + noise * 0.45;
}
