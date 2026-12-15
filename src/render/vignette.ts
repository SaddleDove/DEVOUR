/**
 * STARVE is not a bar. It is the screen being eaten (docs/06 §7).
 *
 * The edge is deliberately toothed: a soft radial fade reads as "vignette", a Bayer
 * edge reads as "something is biting inward". This runs as a post pass over the
 * native 320x180 buffer, so the teeth are one screen-pixel wide, never resampled.
 */

import { bayer } from './surface';
import type { Surface } from './surface';
import { PALETTE_RGBA, paletteLookup } from './palette';

const W = 320;
const H = 180;

const DIST = new Float32Array(W * H);

let ready = false;

function build(): void {
  const cx = (W - 1) / 2;
  const cy = (H - 1) / 2;
  const maxD = Math.hypot(cx, cy);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (x - cx) / maxD;
      const dy = ((y - cy) / maxD) * 1.18;
      // Elliptical and slightly boxy: the dark presses harder from the left and right.
      DIST[y * W + x] = Math.pow(Math.hypot(dx * 1.06, dy), 0.96);
    }
  }
  ready = true;
}

export interface VignetteParams {
  /** 0 = starving to death, 1 = full belly. */
  starve01: number;
  /** Heartbeat phase 0..1, used to pulse the closing dark. */
  pulse?: number;
  /** 0..1 extra dread (devour, death, Circle VII). 0 = off. */
  dread?: number;
}

export function drawVignette(surface: Surface, p: VignetteParams): void {
  if (!ready) build();
  const starve = Math.max(0, Math.min(1, p.starve01));
  const dread = p.dread ?? 0;
  const pulse = p.pulse ?? 0;

  // Radius of clear vision, in normalised screen distance (1.0 = corner). Even at a
  // full belly the corners are not clean: this circle never shows a flat grey field.
  let radius = 0.60 + Math.pow(starve, 0.85) * 0.62 - dread * 0.22;
  if (starve < 0.16) radius -= Math.sin((starve / 0.16) * Math.PI) * 0.0;
  radius += Math.sin(pulse * Math.PI * 2) * (starve < 0.2 ? 0.02 : 0.006);

  const feather = 0.26;
  const ink = PALETTE_RGBA[0];
  const data = surface.rgba;

  for (let i = 0; i < W * H; i++) {
    const d = DIST[i];
    if (d <= radius) continue;
    const t = (d - radius) / feather + (bayer(i & 63, i >> 6) - 0.5) * 0.22;
    if (t >= 1) {
      data[i] = ink;
    } else if (t > 0 && bayer(i & 63, i >> 6) < t) {
      data[i] = ink;
    }
  }
}

/* ------------------------------------------------------------------------- */
/* Grain. A per-frame one-slot push up or down on a few percent of pixels.     */
/* This is the difference between "a clean low-res image" and "a photograph of  */
/* somewhere that should not be photographed".                                 */
/* ------------------------------------------------------------------------- */

function hash01(i: number, frame: number): number {
  let h = (i ^ (frame * 0x9e3779b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Ramp edges. Stepping across one turns a Circle I ash pixel into ember (11 -> 12) or an
 * Ice Hell pixel into warm blood (46 -> 45), so boundary slots keep their colour and the
 * grain only ever moves within a ramp that already exists on the frame.
 */
const RAMP_EDGES = new Set([0, 11, 12, 22, 23, 34, 35, 45, 46, 57, 58, 59, 60, 61, 62, 63]);

export function drawGrain(surface: Surface, frame: number, amount = 0.035): void {
  const data = surface.rgba;
  const f = Math.floor(frame);
  for (let i = 0; i < data.length; i++) {
    const n = hash01(i, f);
    if (n > amount) continue;
    const idx = paletteLookup(data[i]) - 1;
    if (idx < 0 || RAMP_EDGES.has(idx)) continue;
    const delta = n < amount * 0.45 ? -1 : 1;
    const next = idx + delta;
    if (RAMP_EDGES.has(next)) continue;
    data[i] = PALETTE_RGBA[Math.max(0, Math.min(63, next))];
  }
}
