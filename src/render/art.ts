/**
 * Pixel authoring.
 *
 * Every visual in this game is a grid of palette indices — there is no vector drawing
 * anywhere, no canvas shapes, no CSS. Art is authored as ASCII tone maps (an honest
 * substitute for Aseprite), compiled to index buffers, and composited like real
 * sprite sheets: base body, organ overlays, bite stamps, props, tiles.
 *
 * Characters in a tone map:
 *   '.' or ' '  transparent
 *   0-9         ramp slot 0..9   (dark -> light)
 *   a b         ramp slot 10,11  (only on 11/12-slot ramps)
 *   V ivory   W white   I ice   Y gold   M iron   R blood   G abyss   E ember
 */

import type { Sprite } from '../render/surface';
import { RAMPS, type RampName } from '../render/palette';

const ACCENT: Record<string, number> = {
  V: 58,
  Y: 59,
  I: 55,
  M: 62,
  W: 63,
  R: 40,
  G: 31,
  E: 18,
};

const RAMPS_BY_NAME = RAMPS;

export function art(ramp: RampName, rows: string): Sprite {
  const lines = rows
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);
  const w = Math.max(...lines.map((l) => l.length));
  const h = lines.length;
  const px = new Uint8Array(w * h);
  const base = RAMPS_BY_NAME[ramp].from;
  const len = RAMPS_BY_NAME[ramp].len;

  for (let y = 0; y < h; y++) {
    const line = lines[y];
    for (let x = 0; x < line.length; x++) {
      const ch = line[x];
      let index = 0;
      if (ch === '.') {
        index = 0;
      } else if (ch >= '0' && ch <= '9') {
        index = base + Math.min(len - 1, ch.charCodeAt(0) - 48);
      } else if (ch === 'a') {
        index = base + Math.min(len - 1, 10);
      } else if (ch === 'b') {
        index = base + Math.min(len - 1, 11);
      } else if (ch in ACCENT) {
        index = ACCENT[ch];
      } else {
        throw new Error(`art(): unknown tone '${ch}' at ${x},${y}`);
      }
      // '.' is the only transparent tone. Ramp slot 0 is a real colour (near-black).
      px[y * w + x] = ch === '.' ? 0 : index + 1;
    }
  }
  return { w, h, px };
}

/** Blank sprite of a given size, for building frames by composition. */
export function blank(w: number, h: number): Sprite {
  return { w, h, px: new Uint8Array(w * h) };
}

/**
 * Two pale points at the same height on a dark mass is the single strongest "mascot"
 * signal a sprite can carry: it is a pair of eyes on a toy. This dims the right-hand
 * point of any pair that sits close together on one row, so the face reads as one
 * caught reflection instead of two headlights. Used on the bestiary, not on the player.
 */
export function oneEye(spr: Sprite, gap = 7): Sprite {
  const out = clone(spr);
  for (let y = 0; y < out.h; y++) {
    let last = -99;
    for (let x = 0; x < out.w; x++) {
      const i = y * out.w + x;
      // A pale pixel, not "exactly palette slot 63". The old test only matched pure
      // white, which no sprite in the bestiary contains, so this pass never ran.
      if (out.px[i] < 9) continue;
      if (x - last <= gap) out.px[i] = 4;
      last = x;
    }
  }
  return out;
}

/** Draw `src` onto `dst` at (x, y). Later layers cover earlier ones. */
export function stamp(dst: Sprite, src: Sprite, x: number, y: number, flipX = false): Sprite {
  for (let sy = 0; sy < src.h; sy++) {
    const ty = y + sy;
    if (ty < 0 || ty >= dst.h) continue;
    for (let sx = 0; sx < src.w; sx++) {
      const tx = x + sx;
      if (tx < 0 || tx >= dst.w) continue;
      const v = src.px[sy * src.w + (flipX ? src.w - 1 - sx : sx)];
      if (v) dst.px[ty * dst.w + tx] = v;
    }
  }
  return dst;
}

export function clone(spr: Sprite): Sprite {
  return { ...spr, px: new Uint8Array(spr.px) };
}

/** Only the rows in [y0, y1] move; used for hems and breathing without redrawing. */
export function shiftBand(spr: Sprite, y0: number, y1: number, dx: number, dy: number): Sprite {
  const out = clone(spr);
  for (let y = y0; y <= y1; y++) {
    const sy = y;
    const ty = y + dy;
    if (ty < 0 || ty >= spr.h) continue;
    for (let x = 0; x < spr.w; x++) out.px[sy * spr.w + x] = 0;
  }
  for (let y = y0; y <= y1; y++) {
    const ty = y + dy;
    if (ty < 0 || ty >= spr.h) continue;
    for (let x = 0; x < spr.w; x++) {
      const tx = x + dx;
      if (tx < 0 || tx >= spr.w) continue;
      out.px[ty * spr.w + tx] = spr.px[y * spr.w + x];
    }
  }
  return out;
}

/**
 * Directional form shading: a one-pixel lift on the edges that face the light and a
 * one-pixel drop on the edges that turn away. A flat blob becomes a body with volume
 * without gaining a single new colour. Accent slots (58+) are left alone.
 */
export function form(spr: Sprite, lift = 2, drop = 1): Sprite {
  const out = clone(spr);
  const at = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= spr.w || y >= spr.h ? 0 : spr.px[y * spr.w + x];
  for (let y = 0; y < spr.h; y++) {
    for (let x = 0; x < spr.w; x++) {
      const i = y * spr.w + x;
      const v = spr.px[i];
      if (!v) continue;
      const c = v - 1;
      if (c > 11) continue;
      const up = at(x, y - 1) === 0;
      const left = at(x - 1, y) === 0;
      const right = at(x + 1, y) === 0;
      const down = at(x, y + 1) === 0;
      if (up || left) out.px[i] = Math.min(11, c + lift) + 1;
      else if (right || down) out.px[i] = Math.max(0, c - drop) + 1;
    }
  }
  return out;
}

/**
 * Top-left rim light: every silhouette pixel that faces the sky or the left is pushed
 * to `tone`. This is how a near-black figure stays readable on a pale plain without
 * gaining a cartoon outline.
 */
export function rimLight(spr: Sprite, tone: number): Sprite {
  const out = clone(spr);
  const at = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= spr.w || y >= spr.h ? 0 : spr.px[y * spr.w + x];
  for (let y = 0; y < spr.h; y++) {
    for (let x = 0; x < spr.w; x++) {
      if (!spr.px[y * spr.w + x]) continue;
      const leftOpen = at(x - 1, y) === 0;
      const topOpen = at(x, y - 1) === 0;
      const rightOpen = at(x + 1, y) === 0;
      const bottomOpen = at(x, y + 1) === 0;
      if ((leftOpen && !rightOpen) || (topOpen && !bottomOpen)) {
        out.px[y * spr.w + x] = tone + 1;
      }
    }
  }
  return out;
}

/**
 * Engraving hatch: a diagonal cut of one tone down through the interior of a shape,
 * and a rarer one-tone lift beside it. `form` only ever touches the contour, so a large
 * flat mass stays flat; this is what puts burin marks inside it. Accents (58+) and
 * anything already pale are left alone so eyes and teeth do not get striped.
 */
export function hatch(spr: Sprite, spacing = 4): Sprite {
  const out = clone(spr);
  for (let y = 0; y < spr.h; y++) {
    for (let x = 0; x < spr.w; x++) {
      const i = y * spr.w + x;
      const v = out.px[i];
      if (!v) continue;
      const c = v - 1;
      if (c > 4) continue;
      if ((x + y) % spacing === 0) out.px[i] = Math.max(1, c - 1) + 1;
      else if ((x - y + 4000) % (spacing * 4) === 0) out.px[i] = Math.min(6, c + 1) + 1;
    }
  }
  return out;
}
