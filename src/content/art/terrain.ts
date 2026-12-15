/**
 * Circle I terrain, baked in world space.
 *
 * Tiles are not generated per-tile: every pixel samples a continuous world-space
 * value field, so the ash has one grain instead of sixteen and the road runs across
 * tile borders. Per-tile noise reads as camouflage; that is the usual failure of cheap
 * tilesets and it is worth the extra cache to avoid it.
 *
 * The plain is built out of three tones, not one: broad drifts of pale ash drifting
 * over a darker floor, quantised with the shared Bayer grain. Flat colour is what made
 * the first pass look like a placeholder, and a single tone cannot carry a horizon.
 */

import type { Sprite } from '../../render/surface';
import { grain } from '../../render/surface';
import { noise2, rand2 } from '../../render/noise';
import type { TerrainKind } from '../../game/types';

const TS = 16;
const PERIOD = 4096;

function field(seed: number, gx: number, gy: number, scale: number): number {
  return noise2(gx / scale, gy / scale, PERIOD, seed);
}

/** Continuous ash value 0..1: broad drifts, mid patches, fine grain. */
function ashValue(seed: number, gx: number, gy: number): number {
  const broad = field(seed + 3, gx, gy, 210);
  const mid = field(seed + 17, gx, gy, 53);
  const fine = field(seed + 29, gx, gy, 13);
  return broad * 0.52 + mid * 0.33 + fine * 0.15;
}

/**
 * Quantise a continuous tone into palette slots. The fractional part becomes dither
 * density against the one shared 64x64 Bayer matrix, so tone changes are gradients
 * made of dots rather than visible bands.
 */
function shade(v: number, lo: number, hi: number, wx: number, wy: number): number {
  const t = lo + Math.max(0, Math.min(1, v)) * (hi - lo);
  const base = Math.floor(t);
  // Jitter the threshold hard. A clean Bayer threshold at 40-60% coverage reads as a
  // halftone screen laid over the world; a badly broken threshold reads as grit. The
  // jitter is what stops the plain looking like a printed swatch.
  const j = (rand2(wx, wy, 977) - 0.5) * 0.2;
  const fine = (rand2(wx, wy, 613) - 0.5) * 0.05;
  return grain(wx, wy) + j + fine < t - base ? base + 1 : base;
}

/** The gray plain: ash over ash, 1..4, in patches rather than a uniform weave. The
 *  plain is darker than the figures standing on it; the light in this circle is on
 *  people, not on the ground. */
export function plainPixel(seed: number, gx: number, gy: number): number {
  const fleck = rand2(gx, gy, seed + 131);
  if (fleck > 0.9997) return 4;
  if (fleck < 0.0012) return 0;
  const v = ashValue(seed, gx, gy);
  // Push the field toward its extremes before quantising. A smooth field hovers at 50%
  // coverage and the dither turns into an even weave; a contrast curve gives large flat
  // patches joined by narrow dithered seams, which is what ash drifts actually look like.
  // The curve stays gentle: ×5 pushed the drifts up into mid-grey cloud banks, and a
  // ground that is lighter than the figures standing on it reads as fog, not as a floor.
  const c = Math.max(0, Math.min(1, (v - 0.5) * 3.2 + 0.5));
  return shade(c, 1.9, 3.4, gx, gy);
}

/**
 * Trodden ash: compacted, and therefore paler than the plain it cuts through. The road
 * has to read as the lit way forward, not as a trench, so it sits two slots above the
 * ground it crosses.
 */
export function pathPixel(seed: number, gx: number, gy: number): number {
  const grit = rand2(gx, gy, seed + 211);
  // Grit and the occasional deep rut keep the road from becoming one pale ribbon.
  if (grit > 0.992) return 1;
  if (grit < 0.0015) return 5;
  const v = ashValue(seed + 61, gx, gy);
  const c = Math.max(0, Math.min(1, (v - 0.5) * 2.4 + 0.5));
  const wear = noise2(gx / 9, gy / 46, PERIOD, seed + 311) * 0.16;
  return shade(c * 0.9 + wear, 3.0, 4.6, gx, gy);
}

function gravelAt(seed: number, gx: number, gy: number): number {
  const g = rand2(gx, gy, seed + 11);
  if (g > 0.975) return 5;
  if (g > 0.9) return 1;
  return shade(ashValue(seed + 5, gx, gy), 1.6, 3.2, gx, gy);
}

function mudAt(seed: number, gx: number, gy: number): number {
  const n = field(seed + 3, gx, gy, 12);
  return shade(n, 0.9, 2.6, gx, gy);
}

function waterAt(seed: number, gx: number, gy: number, phase: number): number {
  const wave =
    Math.sin(gx / 9 + phase + Math.sin(gy / 6 + phase * 0.7)) * 0.5 +
    Math.sin(gy / 5 - phase * 0.8) * 0.3;
  const n = field(seed + 7, gx, gy, 14) * 0.5;
  const v = wave * 0.55 + n;
  // Still water: darkest at the bottom of the trough, a pale crest line that is one
  // pixel wide and never filled — a lit surface, not a light surface.
  return shade(v * 0.5 + 0.5, 0.6, 3.6, gx, gy);
}

function tarAt(seed: number, gx: number, gy: number, phase: number): number {
  const n = field(seed + 19, gx + phase * 7, gy - phase * 4, 9);
  const bubble = rand2(gx + Math.floor(phase), gy, seed + 401);
  if (bubble > 0.995) return 4;
  return shade(n, 0.4, 2.4, gx, gy);
}

/** Bakes 16x16 windows of the world fields, cached by kind/frame/tile. */
export class TerrainBaker {
  private readonly cache = new Map<string, Sprite>();
  readonly seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  tile(kind: TerrainKind, tx: number, ty: number, frame = 0, blend = 1): Sprite {
    const key = `${kind}:${frame}:${tx}:${ty}`;
    const hit = this.cache.get(key);
    if (hit) return hit;

    const px = new Uint8Array(TS * TS);
    const ox = tx * TS;
    const oy = ty * TS;
    for (let y = 0; y < TS; y++) {
      for (let x = 0; x < TS; x++) {
        const gx = ox + x;
        const gy = oy + y;
        let t: number;
        switch (kind) {
          case 'path':
            t = blend <= 0 ? plainPixel(this.seed, gx, gy) : pathPixel(this.seed, gx, gy);
            break;
          case 'gravel':
            t = gravelAt(this.seed, gx, gy);
            break;
          case 'mud':
            t = mudAt(this.seed, gx, gy);
            break;
          case 'water':
            t = waterAt(this.seed, gx, gy, frame * 1.4);
            break;
          case 'tar':
            t = tarAt(this.seed, gx, gy, frame * 0.5);
            break;
          case 'void':
            t = 1;
            break;
          default:
            t = plainPixel(this.seed, gx, gy);
        }
        px[y * TS + x] = t + 1;
      }
    }
    const spr: Sprite = { w: TS, h: TS, px };
    this.cache.set(key, spr);
    return spr;
  }
}
