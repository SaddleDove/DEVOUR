/**
 * Circles II-IX demon art + Circle I silhouette upgrades.
 *
 * Everything is still authored in the ash ramp and finished the same way as Circle I:
 * a near-black body, burin cuts, a hard sky-facing rim. The Circle palette is applied
 * by whichever screen blits the sprite (explore, battle, devour), so the same body
 * reads as ember in II, bone in IV, iron in VI, violet in VII and ice in IX.
 *
 * 54 bestiary records get a sprite here (even the undevourable ones); all ten Circle I
 * sprites are replaced below so the active version of every Circle I demon lives in
 * this file (HANDOFF P1-1).
 */

import { blank, form, rimLight, stamp } from '../../render/art';
import type { Sprite } from '../../render/surface';
import { rand2 } from '../../render/noise';

const W = 63; // white
const V = 58; // ivory
const Y = 59; // gold
const I = 55; // ice (Circle IX only, whose theme is ice)
// Accent that follows the Circle palette: raw index 10 is the ash highlight, which the
// theme maps to ember in II, abyss green in V, iron in VI, violet in VII, ice in IX.
// Raw ember 18 / abyss 31 / iron 62 used to draw a second light source in every Circle.
const E = 10;
const R = 40; // blood
const G = 10; // theme-mapped highlight (was raw abyss accent 31)
const VOID = 0;

/* ------------------------------- primitives ------------------------------- */

function put(spr: Sprite, x: number, y: number, tone: number): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= spr.w || iy >= spr.h) return;
  spr.px[iy * spr.w + ix] = Math.max(1, Math.min(12, tone + 1));
}

/** Write a raw palette index (accent) into the sprite. Applied AFTER `finish`. */
function raw(spr: Sprite, x: number, y: number, index: number): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= spr.w || iy >= spr.h) return;
  spr.px[iy * spr.w + ix] = index + 1;
}

function clear(spr: Sprite, x: number, y: number): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || iy < 0 || ix >= spr.w || iy >= spr.h) return;
  spr.px[iy * spr.w + ix] = 0;
}

function discS(spr: Sprite, cx: number, cy: number, rx: number, ry: number, tone: number): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (x < 0 || y < 0 || x >= spr.w || y >= spr.h) continue;
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
      put(spr, x, y, tone);
    }
  }
}

function ring(spr: Sprite, cx: number, cy: number, rx: number, ry: number, thick: number, tone: number): void {
  for (let y = Math.floor(cy - ry - thick); y <= Math.ceil(cy + ry + thick); y++) {
    for (let x = Math.floor(cx - rx - thick); x <= Math.ceil(cx + rx + thick); x++) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
      const band = Math.abs(d - 1) * Math.min(rx, ry);
      if (band <= thick) put(spr, x, y, tone);
    }
  }
}

function limbS(spr: Sprite, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, tone: number): void {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    const r = Math.max(0.45, (w0 + (w1 - w0) * t) / 2);
    discS(spr, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r, tone);
  }
}

function lineS(spr: Sprite, x0: number, y0: number, x1: number, y1: number, tone: number): void {
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    put(spr, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, tone);
  }
}

function triS(
  spr: Sprite,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  tone: number,
): void {
  const minY = Math.max(0, Math.floor(Math.min(ay, by, cy)));
  const maxY = Math.min(spr.h - 1, Math.ceil(Math.max(ay, by, cy)));
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edge = (x0: number, y0: number, x1: number, y1: number): void => {
      if ((y0 <= y && y1 >= y) || (y1 <= y && y0 >= y)) {
        xs.push(y1 === y0 ? x0 : x0 + ((x1 - x0) * (y - y0)) / (y1 - y0));
        if (y1 === y0) xs.push(x1);
      }
    };
    edge(ax, ay, bx, by);
    edge(bx, by, cx, cy);
    edge(cx, cy, ax, ay);
    if (!xs.length) continue;
    for (let x = Math.round(Math.min(...xs)); x <= Math.round(Math.max(...xs)); x++) put(spr, x, y, tone);
  }
}

function box(spr: Sprite, x0: number, y0: number, x1: number, y1: number, tone: number): void {
  for (let y = Math.round(y0); y <= Math.round(y1); y++) {
    for (let x = Math.round(x0); x <= Math.round(x1); x++) put(spr, x, y, tone);
  }
}

/** Even-odd polygon fill. Membranes, robes, blades, jaws: anything a triangle cannot hold. */
function poly(spr: Sprite, pts: Pt[], tone: number): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(spr.h - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.round(xs[k]);
      const xb = Math.round(xs[k + 1]);
      for (let x = xa; x <= xb; x++) put(spr, x, y, tone);
    }
  }
}

/**
 * A broken burin crease along a curve: a near-black cut with a one-pixel lit lip on its
 * left, interrupted so it reads as an engraved fold rather than a pinstripe.
 */
function crease(spr: Sprite, ctrl: Pt[], cut = 0, lip = 5, gapEvery = 9, off = 1): void {
  const pts = curvePts(ctrl, 4);
  for (let i = 0; i < pts.length; i++) {
    if (i % gapEvery >= gapEvery - 2) continue;
    const ix = Math.round(pts[i][0]);
    const iy = Math.round(pts[i][1]);
    if (ix < 1 || iy < 0 || ix >= spr.w - 1 || iy >= spr.h) continue;
    const at = iy * spr.w + ix;
    if (!spr.px[at]) continue;
    spr.px[at] = cut + 1;
    const li = at - off;
    if (spr.px[li]) spr.px[li] = lip + 1;
  }
}

/**
 * A bat wing as a fan of rib-tipped membrane panels. Between consecutive finger tips
 * the trailing edge is pulled back toward the root, so the silhouette has real scallops
 * and torn-looking points instead of the straight triangle that reads as a cartoon bat.
 */
function wingFan(
  spr: Sprite,
  rx: number,
  ry: number,
  tips: Pt[],
  notch: number,
  tone: number,
  rib: number,
): void {
  for (let i = 0; i + 1 < tips.length; i++) {
    const a = tips[i];
    const b = tips[i + 1];
    const mx = (a[0] + b[0]) / 2;
    const my = (a[1] + b[1]) / 2;
    const px = mx + (rx - mx) * notch;
    const py = my + (ry - my) * notch;
    poly(spr, [[rx, ry], a, [px, py], b], tone);
  }
  for (const t of tips) lineS(spr, rx, ry, t[0], t[1], rib);
}

function taper(
  spr: Sprite,
  y0: number,
  y1: number,
  cx0: number,
  cx1: number,
  w0: number,
  w1: number,
  tone: number,
): void {
  const span = Math.max(1, y1 - y0);
  for (let y = y0; y <= y1; y++) {
    const t = (y - y0) / span;
    const cx = cx0 + (cx1 - cx0) * t;
    const w = w0 + (w1 - w0) * t;
    for (let x = Math.round(cx - w / 2); x <= Math.round(cx + w / 2); x++) put(spr, x, y, tone);
  }
}

type Pt = [number, number];

/** Catmull-Rom through the control points. Used for tails, whips, tentacles, serpents. */
function curvePts(ctrl: Pt[], per = 7): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)];
    const p1 = ctrl[i];
    const p2 = ctrl[i + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    for (let s = 0; s < per; s++) {
      const t = s / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      out.push([x, y]);
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

function strokeCurve(spr: Sprite, pts: Pt[], w0: number, w1: number, tone: number, skipHead = 0, skipTail = 0): void {
  const start = skipHead;
  const end = Math.max(start, pts.length - skipTail);
  for (let i = start; i < end; i++) {
    const t = (i - start) / Math.max(1, end - start - 1);
    const r = Math.max(0.45, (w0 + (w1 - w0) * t) / 2);
    discS(spr, pts[i][0], pts[i][1], r, r, tone);
  }
}

/** The house finish: black body, burin cuts, one-step rim. Accents go on afterwards. */
function finish(spr: Sprite, seed = 1): Sprite {
  for (let i = 0; i < spr.px.length; i++) {
    const v = spr.px[i];
    if (!v) continue;
    const c = v - 1;
    if (c >= 2 && c <= 6) spr.px[i] = c;
  }
  const out = form(spr, 1, 1);
  for (let y = 0; y < out.h; y++) {
    for (let x = 0; x < out.w; x++) {
      const i = y * out.w + x;
      const v = out.px[i];
      if (!v) continue;
      const c = v - 1;
      if (c > 3) continue;
      if (rand2(x, y, 1471 + seed * 97) < 0.48) continue;
      if ((x + y * 2) % 5 === 0) out.px[i] = Math.max(1, c - 1) + 1;
    }
  }
  // Rim at tone 5, not 6: on the thin 32-46px sprites a 6 read as a drawn outer outline.
  return rimLight(out, 5);
}

/** Tattered wing: two overlapping triangles, three ribs, random bites out of the trailing edge. */
function batWing(
  spr: Sprite,
  x0: number,
  y0: number,
  dir: number,
  span: number,
  drop: number,
  tone: number,
  seed: number,
  ragged = true,
): void {
  const tipX = x0 + dir * span;
  const tipY = y0 - drop;
  const midX = x0 + dir * span * 0.38;
  const midY = y0 + drop * 0.42;
  triS(spr, x0, y0, tipX, tipY, midX, midY, tone);
  triS(spr, x0, y0, midX, midY, x0 + dir * span * 0.2, y0 + drop * 0.86, tone - 1 < 1 ? 1 : tone - 1);
  lineS(spr, x0, y0, tipX, tipY, tone + 2);
  lineS(spr, x0, y0, midX, midY, tone + 1);
  const minX = Math.max(0, Math.floor(Math.min(x0, tipX, midX)));
  const maxX = Math.min(spr.w - 1, Math.ceil(Math.max(x0, tipX, midX)));
  const minY = Math.max(0, Math.floor(tipY));
  const maxY = Math.min(spr.h - 1, Math.ceil(y0 + drop));
  if (ragged) {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        if (y < y0 + drop * 0.28) continue;
        if (rand2(x, y, seed) < 0.26) clear(spr, x, y);
      }
    }
    // Three torn wedges along the trailing edge.
    for (let k = 0; k < 3; k++) {
      const tx = x0 + dir * span * (0.3 + k * 0.2);
      const ty = y0 + drop * (0.78 - k * 0.12);
      triS(spr, tx, ty, tx - dir * 3, ty + 5, tx + dir * 2, ty - 3, 0);
    }
  }
}

function featherWing(spr: Sprite, x0: number, y0: number, dir: number, span: number, drop: number, seed: number): void {
  batWing(spr, x0, y0, dir, span, drop, 2, seed, false);
  for (let k = 0; k < 4; k++) {
    const t = 0.3 + k * 0.16;
    lineS(spr, x0, y0, x0 + dir * span * (1 - t * 0.25), y0 - drop * 0.7 + k * 2.5, 3);
  }
  for (let y = y0 - drop; y < y0 + drop * 0.8; y++) {
    for (let x = x0; x < x0 + dir * span * 0.95; x++) {
      if (x < 0 || x >= spr.w || y < 0 || y >= spr.h) continue;
      if (spr.px[y * spr.w + x] && rand2(x, y, seed + 5) < 0.16) clear(spr, x, y);
    }
  }
}

function eyeW(spr: Sprite, x: number, y: number, index = W): void {
  raw(spr, x, y, index);
  raw(spr, x + 1, y, index);
}

function fireWhip(spr: Sprite, x0: number, y0: number, dir: number, len: number, index = E): void {
  const pts = curvePts(
    [
      [x0, y0],
      [x0 + dir * 9, y0 - 5],
      [x0 + dir * 14, y0 + 6],
      [x0 + dir * 9, y0 + 16],
      [x0 + dir * 15, y0 + len],
    ],
    8,
  );
  // A whip of ash and old rope, not a string of bright beads: a thin continuous stroke
  // (tone 3, lit on the upper edge with tone 5), the same value zone as the body.
  void index;
  strokeCurve(spr, pts, 2.2, 1.2, 3);
  for (let i = 2; i < pts.length; i += 3) put(spr, pts[i][0] - 0.6, pts[i][1] - 0.6, 5);
  const tip = pts[pts.length - 1];
  discS(spr, tip[0], tip[1], 1.4, 1.4, 3);
}

/* ------------------------------ WINGED FALLEN ----------------------------- */

interface WingedOpts {
  w?: number;
  h?: number;
  seed?: number;
  span?: number;
  drop?: number;
  pairs?: number;
  ragged?: boolean;
  crown?: number | null;
  bloated?: boolean;
  whip?: boolean;
  spear?: boolean;
  beard?: boolean;
  feather?: boolean;
  horns?: boolean;
}

function makeWinged(o: WingedOpts = {}): Sprite {
  const w = o.w ?? 46;
  const h = o.h ?? 56;
  const seed = o.seed ?? 3;
  const spr = blank(w, h);
  const cx = Math.floor(w / 2);
  const headY = 13;
  const shoulderY = 24;
  const span = o.span ?? 17;
  const drop = o.drop ?? 20;
  // Not a mirror: one wing is shorter and hangs lower, the head sits off the spine.
  const asym = seed % 2 ? 1 : -1;
  const hx = cx + asym;

  const pairs = o.pairs ?? 1;
  for (let p = pairs - 1; p >= 0; p--) {
    const s = span * (p === 0 ? 1 : 0.68);
    const d = drop * (p === 0 ? 1 : 0.62);
    for (const side of [-1, 1]) {
      const short = side === asym ? 0.74 : 1;
      const sag = side === asym ? 1.12 : 1;
      if (o.feather) featherWing(spr, cx + side * 5, shoulderY - 3 - p * 2, side, s * short, d * sag, seed + side * 9 + p);
      else batWing(spr, cx + side * 5, shoulderY - 3 - p * 2, side, s * short, d * sag, p === 0 ? 2 : 1, seed + side * 9 + p, o.ragged ?? true);
    }
  }

  // Robe / body: the two shoulders are not the same height.
  taper(spr, shoulderY - 1, h - 4, cx, cx, 11, 17, 3);
  discS(spr, cx + asym * 1.5, shoulderY - (asym > 0 ? 0.8 : 0), 8.5, 4, 3);
  // Ragged hem.
  for (let x = cx - 9; x <= cx + 9; x++) {
    const cut = 2 + Math.floor(rand2(x, 1, seed) * 4);
    for (let k = 0; k < cut; k++) clear(spr, x, h - 4 - k);
  }
  if (o.bloated) {
    discS(spr, cx - 2, h * 0.62, 11, 10, 3);
    discS(spr, cx - 10, h * 0.66, 5, 6, 2);
    discS(spr, cx + 7, h * 0.66, 6, 7, 2);
    // swollen veins
    lineS(spr, cx - 5, h * 0.55, cx - 7, h * 0.7, 4);
    lineS(spr, cx + 4, h * 0.57, cx + 6, h * 0.72, 4);
    // dangling insect legs: Beelzebub must not read as the same winged figure as Satan
    for (const side of [-1, 1]) {
      limbS(spr, cx + side * 6, 31, cx + side * 15, 38, 2.6, 1.4, 3);
      limbS(spr, cx + side * 15, 38, cx + side * 13, 48, 1.8, 0.9, 2);
      limbS(spr, cx + side * 4, 35, cx + side * 9, 46, 2.2, 1, 2);
    }
  } else {
    // folds down the robe
    lineS(spr, cx - 4, shoulderY + 5, cx - 6, h - 8, 2);
    lineS(spr, cx + 3, shoulderY + 6, cx + 5, h - 9, 2);
  }

  // Arms.
  limbS(spr, cx - 7, shoulderY + 1, cx - 12, shoulderY + 11, 4, 3, 3);
  limbS(spr, cx - 12, shoulderY + 11, cx - 13, shoulderY + 5, 3, 3, 3);
  discS(spr, cx - 13, shoulderY + 4, 2, 2, 3);
  if (o.whip) {
    limbS(spr, cx + 7, shoulderY + 1, cx + 12, shoulderY - 2, 4, 3, 3);
    discS(spr, cx + 12, shoulderY - 3, 2, 2, 3);
  } else {
    limbS(spr, cx + 7, shoulderY + 1, cx + 12, shoulderY + 11, 4, 3, 3);
    limbS(spr, cx + 12, shoulderY + 11, cx + 13, shoulderY + 16, 3, 3, 3);
    discS(spr, cx + 13, shoulderY + 17, 2, 2, 3);
  }

  if (o.spear) {
    limbS(spr, cx - 14, h - 6, cx - 12, 7, 2.2, 1.8, 2);
    triS(spr, cx - 12, 2, cx - 15, 10, cx - 9, 10, 4);
    // a pennant of smoke
    lineS(spr, cx - 11, 9, cx - 18, 14, 2);
    lineS(spr, cx - 18, 14, cx - 15, 18, 2);
  }

  // Neck and head, turned off-centre.
  taper(spr, headY + 3, shoulderY, hx, cx, 4, 6, 3);
  discS(spr, hx, headY, 4.8, 5.2, 3);
  // hollow eye band, filled with raw W after finish
  discS(spr, hx, headY, 3.2, 1.2, 1);
  if (o.beard) {
    triS(spr, hx - 2, headY + 4, hx + 2, headY + 4, hx, headY + 11, 3);
    lineS(spr, hx, headY + 5, hx, headY + 9, 4);
  }
  if (o.bloated) {
    // antennae / feelers: the fly half of the Lord of Flies
    strokeCurve(spr, curvePts([[hx - 2, headY - 4], [hx - 7, headY - 9], [hx - 12, headY - 8]], 5), 2, 0.8, 2);
    strokeCurve(spr, curvePts([[hx + 2, headY - 4], [hx + 6, headY - 10], [hx + 11, headY - 10]], 5), 2, 0.8, 2);
  }
  if (o.horns !== false) {
    for (const side of [-1, 1]) {
      // one horn broken shorter
      const len = side === asym ? 0.7 : 1;
      limbS(spr, hx + side * 3, headY - 3, hx + side * 7, headY - 3 - 5 * len, 2.6, 1.8, 3);
      limbS(spr, hx + side * 7, headY - 3 - 5 * len, hx + side * 9, headY - 3 - 10 * len, 1.8, 0.8, 3);
    }
  }

  if (o.crown != null) {
    // Crown on the brow, tilted with the head: three points plus a band.
    lineS(spr, hx - 4, headY - 4, hx + 4, headY - 4, 4);
    for (const dx of [-4, 0, 4]) lineS(spr, hx + dx, headY - 4, hx + dx * 0.8, headY - 9, 4);
  }

  const out = finish(spr, seed);
  // One bright eye and one guttering ember: two equal points read as a mascot.
  eyeW(out, hx - 3, headY, W);
  raw(out, hx + 1, headY, 5);
  raw(out, hx + 2, headY, 5);
  // Mouth slit.
  raw(out, hx - 1, headY + 3, VOID);
  raw(out, hx, headY + 3, VOID);
  if (o.crown != null) {
    for (const dx of [-4, 0, 4]) raw(out, hx + dx * 0.8, headY - 9, o.crown);
    raw(out, hx - 2, headY - 4, o.crown);
    raw(out, hx + 2, headY - 4, o.crown);
  }
  if (o.whip) fireWhip(out, hx + 12, shoulderY - 4, 1, Math.min(20, h - shoulderY - 2), E);
  return out;
}

/* -------------------------------- ENTHRONED ------------------------------- */

interface EnthronedOpts {
  w?: number;
  h?: number;
  seed?: number;
  variant: 'satan' | 'moloch' | 'morgoth' | 'lucifer';
}

function makeEnthroned(o: EnthronedOpts): Sprite {
  const w = o.w ?? 54;
  const h = o.h ?? 58;
  const seed = o.seed ?? 2;
  const spr = blank(w, h);
  const cx = Math.floor(w / 2);
  const variant = o.variant;
  // Theme-mapped highlight (ice stays ice in IX, its own Circle); gold 59 is Charon's alone.
  const accent = variant === 'lucifer' ? I : E;
  // Mirror broken: the head and crown sit off the spine, and the wings are unequal.
  const hx =
    cx + (variant === 'satan' ? 2 : variant === 'morgoth' ? -2 : variant === 'moloch' ? 3 : 0);

  // Throne back: pillars and a crocketed arch. Moloch is a furnace-idol with no throne,
  // so his silhouette is a squat bell, not another copy of Satan enthroned.
  if (variant !== 'moloch') {
    const pw = 5;
    for (const side of [-1, 1]) {
      taper(spr, 14, h - 3, cx + side * 19, cx + side * 19, pw + 1, pw, 2);
      discS(spr, cx + side * 19, 13, 4, 4, 2);
      // spire
      triS(spr, cx + side * 19 - 3, 12, cx + side * 19 + 3, 12, cx + side * 21, 3, 2);
      lineS(spr, cx + side * 19, 30, cx + side * 15, 34, 3);
    }
    for (let a = 0; a <= Math.PI; a += 0.035) {
      const rx = Math.cos(a) * 19;
      const ry = Math.sin(a) * 13;
      discS(spr, cx + rx, 16 - ry + 2, 1.9, 1.9, 2);
      if (a % 0.35 < 0.04) triS(spr, cx + rx - 2, 16 - ry, cx + rx + 2, 16 - ry, cx + rx, 16 - ry - 6, 2);
    }
  } else {
    // Smoke flues: one tall and curling, one broken short. Equal flues made the idol
    // read as a mirrored front image at 1x.
    strokeCurve(spr, curvePts([[cx - 12, 16], [cx - 18, 9], [cx - 13, 2], [cx - 8, 4]], 5), 4, 1.4, 2);
    strokeCurve(spr, curvePts([[cx + 14, 19], [cx + 17, 13], [cx + 14, 9]], 5), 3.4, 1.2, 2);
  }

  // Wings folded behind a seated figure.
  if (variant !== 'moloch') {
    for (const side of [-1, 1]) {
      const short = side === 1 ? 0.8 : 1;
      batWing(spr, cx + side * 8, 26, side, (variant === 'lucifer' ? 18 : 16) * short, 24, 1, seed + side * 13, true);
    }
  }

  // Seated mass: torso, knees, feet.
  if (variant === 'lucifer') {
    // frozen lower body: a broad berg instead of legs
    for (let i = 0; i < 7; i++) {
      const x = cx - 18 + i * 6;
      triS(spr, x - 4, h - 2, x + 4, h - 2, x + (i % 2 ? 2 : -1), 44 + (i % 3) * 3, 3);
    }
  } else {
    for (const side of [-1, 1]) {
      discS(spr, cx + side * 9, 44, 6.5, 6, 3);
      taper(spr, 44, h - 4, cx + side * 9, cx + side * 9, 7, 6, 2);
      discS(spr, cx + side * 9, h - 3, 4.5, 2.2, 3);
      // armrest
      lineS(spr, cx + side * 16, 36, cx + side * 10, 36, 3);
      lineS(spr, cx + side * 15, 36, cx + side * 15, 44, 2);
    }
  }
  if (variant === 'moloch') {
    // A leaning furnace: the belly hangs to one side of the spine.
    discS(spr, cx + 3, 38, 15, 11, 3); // bronze belly
    discS(spr, cx - 7, 40, 6, 7, 2); // collapsed left flank
  } else {
    taper(spr, 24, 45, cx, cx, 19, 22, 3);
    discS(spr, cx, 26, 15, 5, 3);
  }
  if (variant === 'morgoth') {
    // huge black shield / breastplate
    discS(spr, cx, 35, 13, 12, 2);
    ring(spr, cx, 35, 13, 12, 1.6, 4);
    lineS(spr, cx - 8, 30, cx + 8, 40, 4);
    lineS(spr, cx + 8, 30, cx - 8, 40, 4);
  }
  if (variant === 'lucifer') {
    discS(spr, cx, 36, 17, 13, 3);
    taper(spr, 23, 30, cx, cx, 21, 16, 3);
    // Facets of the frozen torso: three distinct value zones (black, body, lit planes)
    // instead of one undifferentiated mass.
    lineS(spr, cx - 11, 33, cx - 6, 44, 4);
    lineS(spr, cx - 11, 33, cx - 13, 38, 5);
    lineS(spr, cx + 2, 31, cx + 8, 45, 4);
    lineS(spr, cx + 2, 31, cx, 27, 5);
    lineS(spr, cx - 3, 38, cx + 2, 46, 2);
  }

  // Arms on the rests (or Moloch's extra pair). Moloch's left arm hangs broken:
  // unequal reach is the cheapest way to kill a mirrored silhouette.
  for (const side of [-1, 1]) {
    if (variant === 'moloch' && side === -1) {
      limbS(spr, cx - 14, 26, cx - 17, 38, 4.4, 3, 3);
      discS(spr, cx - 17, 39, 2.2, 2, 3);
    } else {
      limbS(spr, cx + side * 14, 26, cx + side * 18, 34, 5, 4, 3);
      limbS(spr, cx + side * 18, 34, cx + side * 11, 39, 4, 3, 3);
      discS(spr, cx + side * 10, 40, 2.6, 2.2, 3);
    }
  }
  if (variant === 'moloch') {
    limbS(spr, cx + 11, 25, cx + 17, 19, 4, 3, 3);
    discS(spr, cx + 17, 18, 2.4, 2.4, 3);
    limbS(spr, cx - 10, 24, cx - 13, 21, 3, 2.2, 3); // stub, broken short
    // Furnace mouth off-axis with the belly, teeth uneven.
    discS(spr, cx + 4, 40, 7, 5, 0);
    for (let i = 0; i < 6; i++) {
      const tx = cx - 1 + i * 2;
      triS(spr, tx, 44, tx + 2, 44, tx + 1, 36 + ((i * 3) % 5), 0);
    }
  }
  if (variant === 'lucifer') {
    // huge clawed hands gripping the berg
    for (const side of [-1, 1]) {
      discS(spr, cx + side * 18, 46, 4, 3, 3);
      for (let k = -1; k <= 1; k++) lineS(spr, cx + side * 18, 47, cx + side * (18 + k * 2), 52, 4);
    }
  }

  // Heads.
  const heads: Array<{ x: number; y: number; r: number; eye: number }> =
    variant === 'lucifer'
      ? [
          { x: cx + 2, y: 17, r: 5.6, eye: I },
          { x: cx - 11, y: 22, r: 4.6, eye: I },
          { x: cx + 10, y: 20, r: 4.8, eye: W },
        ]
      : [{ x: hx, y: variant === 'moloch' ? 18 : 16, r: variant === 'morgoth' ? 5.8 : 5.2, eye: W }];
  if (variant === 'lucifer') {
    for (const hd of heads) {
      taper(spr, hd.y + hd.r - 1, 30, hd.x, cx + (hd.x - cx) * 0.4, 5, 7, 3);
    }
  }
  for (const hd of heads) {
    discS(spr, hd.x, hd.y, hd.r + 0.6, hd.r + 0.8, 3);
    discS(spr, hd.x, hd.y, hd.r - 0.8, 1.3, 1);
  }

  // Crowns and horns.
  if (variant === 'satan') {
    lineS(spr, hx - 5, 11, hx + 5, 11, 4);
    for (const dx of [-5, -1.5, 2, 5]) {
      lineS(spr, hx + dx, 11, hx + dx * 0.85, 4.5, 4);
    }
    for (const side of [-1, 1]) {
      limbS(spr, hx + side * 4, 12, hx + side * 8, 7, 2.2, 1.2, 3);
    }
  } else if (variant === 'morgoth') {
    // crooked iron crown, one side broken
    lineS(spr, hx - 7, 10, hx + 5, 12, 4);
    for (const dx of [-6, -2, 2]) lineS(spr, hx + dx, 11, hx + dx * 0.9, 4, 4);
    lineS(spr, hx + 5, 12, hx + 8, 15, 4);
    for (const side of [-1, 1]) limbS(spr, hx + side * 5, 14, hx + side * 10, 8, 3, 1.2, 3);
  } else if (variant === 'moloch') {
    // Uneven crown spikes: the leftmost is snapped down, the others climb to the right.
    const spikes: Array<[number, number]> = [
      [-6, 10], [-3, 6], [0, 4], [3, 3], [6, 1],
    ];
    for (const [dx, ty] of spikes) triS(spr, hx + dx - 2, 13, hx + dx + 2, 13, hx + dx * 1.1, ty, 4);
  } else {
    // Lucifer: horns on all three faces, the middle one tallest.
    for (const hd of heads) {
      for (const side of [-1, 1]) {
        limbS(spr, hd.x + side * (hd.r - 1), hd.y - hd.r + 2, hd.x + side * (hd.r + 2), hd.y - hd.r - 6, 2, 1, 3);
      }
    }
  }

  const out = finish(spr, seed);
  for (const hd of heads) {
    raw(out, hd.x - 2, hd.y, hd.eye);
    raw(out, hd.x + 2, hd.y, 5);
    raw(out, hd.x - 1, hd.y + Math.round(hd.r - 1.5), VOID);
    raw(out, hd.x, hd.y + Math.round(hd.r - 1.5), VOID);
  }
  if (variant === 'satan') {
    for (const dx of [-5, -1.5, 2, 5]) raw(out, hx + dx * 0.85, 4.5, accent);
    raw(out, hx - 1, 11, accent);
    raw(out, hx + 1, 11, accent);
  } else if (variant === 'morgoth') {
    for (const dx of [-6, -2, 2]) raw(out, hx + dx * 0.9, 4, accent);
    raw(out, hx, 11, accent);
    raw(out, hx - 1, 11, accent);
    raw(out, hx + 1, 11, accent);
    // a dull rust-coloured flaw behind the shield, not a burning heart
    raw(out, cx, 34, 6);
    raw(out, cx - 1, 35, E);
    raw(out, cx + 1, 34, 6);
  } else if (variant === 'moloch') {
    // furnace fire: theme-mapped highlight, a short uneven flare off-centre
    for (let i = 0; i < 4; i++) {
      raw(out, cx + i * 2, 42 - (i % 2), E);
      if (i % 2 === 0) raw(out, cx + 1 + i * 2, 41, E);
    }
    for (const [dx, ty] of [[-6, 10], [-3, 6], [0, 4], [3, 3], [6, 1]] as const) {
      raw(out, hx + dx * 1.1, ty, accent);
    }
  } else {
    // Lucifer: crown of ice on the middle head + frozen tears
    for (let dx = -5; dx <= 5; dx += 2) raw(out, cx + 2 + dx, 8 - Math.abs(dx) * 0.4, accent);
    raw(out, cx + 1, 10, accent);
    raw(out, cx + 3, 10, accent);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) raw(out, cx + side * (14 + k * 2), 48 + (k % 2) * 2, I);
    }
  }
  return out;
}

/* --------------------------------- BEASTS --------------------------------- */

interface BeastOpts {
  w?: number;
  h?: number;
  seed?: number;
  variant: 'wolf' | 'hound' | 'goat' | 'cat' | 'poodle';
  glow?: boolean;
  collar?: boolean;
  howl?: boolean;
}

function makeBeast(o: BeastOpts): Sprite {
  const variant = o.variant;
  if (variant === 'cat') return makeCat(o.seed ?? 1);
  if (variant === 'poodle') return makePoodle(o.seed ?? 1);

  const w = o.w ?? (variant === 'goat' ? 32 : 46);
  const h = o.h ?? (variant === 'goat' ? 32 : 34);
  const seed = o.seed ?? 1;
  const spr = blank(w, h);
  const cx = Math.floor(w / 2);
  const bodyY = variant === 'goat' ? 18 : 19;
  const ground = h - 2;
  const lean = variant === 'hound' ? 1 : 0;

  // Tail behind the body.
  if (variant === 'wolf') {
    strokeCurve(spr, curvePts([[cx - 11, 16], [cx - 16, 12], [cx - 18, 15], [cx - 17, 9]], 5), 5, 2, 3);
    discS(spr, cx - 17, 8, 2.6, 2.6, 3);
  } else if (variant === 'hound') {
    strokeCurve(spr, curvePts([[cx - 10, 17], [cx - 16, 15], [cx - 19, 19], [cx - 20, 22]], 5), 2.5, 1, 3);
  } else {
    lineS(spr, cx - 9, 16, cx - 13, 11, 3);
    discS(spr, cx - 13, 10, 2, 2, 4);
  }

  // Legs: four columns, the rear pair angled back.
  for (const [x, off] of [
    [cx - 9, -2],
    [cx - 4, 0],
    [cx + 4, 1],
    [cx + 8, 2],
  ] as const) {
    limbS(spr, x, bodyY + 3, x + off, ground - 1, 4, variant === 'hound' ? 2.6 : 3.4, 2);
    discS(spr, x + off + 1, ground - 1, 2.6, 1.6, 3);
  }

  // Body: chest deeper than rump for wolf/hound, barrel for goat.
  discS(spr, cx, bodyY, variant === 'goat' ? 10 : 12, variant === 'goat' ? 5.5 : 6.6, 3);
  discS(spr, cx + 5, bodyY - 1 + lean, 7, 6.2, 3);
  // ribs / muscle
  for (let i = 0; i < 3; i++) lineS(spr, cx - 5 + i * 4, bodyY - 2, cx - 7 + i * 4, bodyY + 3, 2);

  // Neck and head. A howling wolf lifts its muzzle to the sky. Carcharoth (glow) is
  // bigger, lower-headed and bristling, with jaws open around the Silmaril: same
  // family, different silhouette from the werewolves.
  if (o.glow) {
    for (let k = 0; k < 5; k++) {
      triS(spr, cx - 10 + k * 5, bodyY - 5, cx - 6 + k * 5, bodyY - 4, cx - 8 + k * 5, bodyY - 10 - (k % 2), 2);
    }
  }
  const headX = cx + (variant === 'goat' ? 7 : o.glow ? 13 : 11);
  const headY = variant === 'goat' ? 13 : o.howl ? 10 : o.glow ? 12 : 10;
  limbS(spr, cx + 5, bodyY - 2, headX - 1, headY + 2, 7, 5.4, 3);
  discS(spr, headX, headY, o.glow ? 6.2 : 5.2, o.glow ? 5.4 : 4.8, 3);

  if (variant === 'goat') {
    // upward-curving horns and a beard
    for (const side of [-1, 1]) {
      strokeCurve(spr, curvePts([[headX + side * 2, headY - 4], [headX + side * 5, headY - 9], [headX + side * 3, headY - 13]], 5), 2.4, 0.8, 4);
    }
    taper(spr, headY + 4, headY + 10, headX + 2, headX + 2, 3.4, 1, 3);
    taper(spr, headY + 1, headY + 4, headX + 5, headX + 8, 3.6, 2.4, 3);
    // bell
    discS(spr, headX + 3, headY + 8, 1.8, 1.8, 4);
  } else if (variant === 'hound') {
    // long drooping ears
    triS(spr, headX - 3, headY - 3, headX + 1, headY - 4, headX - 4, headY + 5, 2);
    // lean muzzle, slightly open
    taper(spr, headY + 1, headY + 3, headX + 4, headX + 10, 4.6, 2.8, 3);
    lineS(spr, headX + 5, headY + 4, headX + 9, headY + 5, 3);
  } else {
    // wolf ears and long muzzle
    if (o.howl) {
      triS(spr, headX - 3, headY - 2, headX + 1, headY - 3, headX - 1, headY - 10, 3);
      triS(spr, headX + 1, headY - 3, headX + 5, headY - 1, headX + 4, headY - 9, 3);
      taper(spr, headY - 5, headY - 1, headX + 4, headX + 7, 4.2, 2.8, 3);
    } else {
      triS(spr, headX - 4, headY - 2, headX, headY - 4, headX - 3, headY - 9, 3);
      triS(spr, headX + 1, headY - 4, headX + 5, headY - 2, headX + 3, headY - 9, 3);
      taper(spr, headY + 1, headY + 2, headX + 4, headX + 11, 4.6, 2.6, 3);
      lineS(spr, headX + 5, headY + 4, headX + 10, headY + 4, 3);
      if (o.glow) {
        // A second, lower jaw dropped wide around the throat.
        triS(spr, headX + 3, headY + 6, headX + 9, headY + 7, headX + 4, headY + 11, 3);
      }
    }
  }

  if (o.collar) {
    lineS(spr, cx + 2, bodyY - 5, cx + 7, bodyY - 1, 4);
    for (let k = 0; k < 3; k++) {
      discS(spr, cx + 7 + k * 2, bodyY + 1 + k * 2, 1.2, 1.4, 4);
    }
  }
  if (o.glow) {
    discS(spr, cx + 3, bodyY + 1, 3.2, 3, 0);
  }

  const out = finish(spr, seed);
  const eyeX = variant === 'goat' ? headX - 1 : variant === 'hound' ? headX - 1 : headX;
  const eyeY = variant === 'goat' ? headY - 1 : headY - 1;
  if (variant === 'hound') {
    raw(out, eyeX, eyeY, W);
  } else {
    eyeW(out, eyeX - 1, eyeY, W);
  }
  if (variant === 'goat') {
    raw(out, headX + 3, headY + 8, 11);
  }
  if (o.glow) {
    // Carcharoth's throat: a small Silmaril caught between the jaws, not a floodlight.
    raw(out, cx + 2, bodyY + 1, V);
    raw(out, cx + 3, bodyY + 1, W);
    raw(out, cx + 2, bodyY + 2, V);
  }
  return out;
}

/** The Black Cat: sitting, one eye gone, tail curled round its feet. */
function makeCat(seed: number): Sprite {
  const w = 28;
  const h = 32;
  const spr = blank(w, h);
  const cx = 13;

  // Tail curling around the base.
  strokeCurve(spr, curvePts([[cx - 6, 28], [cx - 12, 26], [cx - 11, 20], [cx - 7, 17]], 6), 3, 1.6, 3);
  // Haunches: leaner than a pet, with a raised shoulder ridge.
  discS(spr, cx - 1, 23, 7.6, 6.4, 3);
  lineS(spr, cx - 4, 17, cx - 5, 25, 4);
  // Upright chest.
  taper(spr, 12, 27, cx + 2, cx, 7, 10, 3);
  // Front legs.
  limbS(spr, cx - 2, 20, cx - 2, 29, 3, 2.4, 3);
  limbS(spr, cx + 3, 20, cx + 3, 29, 3, 2.4, 3);
  discS(spr, cx - 2, 29, 2, 1.3, 3);
  discS(spr, cx + 3, 29, 2, 1.3, 3);
  // Head: narrow skull, tall ears.
  discS(spr, cx + 1, 10, 4.4, 4.2, 3);
  triS(spr, cx - 4, 8, cx - 1, 4, cx - 1, 9, 3);
  triS(spr, cx + 1, 3, cx + 4, 8, cx + 3, 9, 3);
  // Muzzle.
  discS(spr, cx + 3, 12, 2, 1.7, 3);

  const out = finish(spr, seed);
  // One eye. The other socket is simply dark.
  eyeW(out, cx, 10, W);
  discS(out, cx + 4, 10, 1.2, 1.2, 1);
  raw(out, cx + 4, 12, VOID);
  raw(out, cx + 5, 13, W); // a whisker catches the light
  raw(out, cx + 6, 12, W);
  return out;
}

/** The black poodle: small, pommed, and pleased with itself. */
function makePoodle(seed: number): Sprite {
  const w = 30;
  const h = 28;
  const spr = blank(w, h);
  const cx = 12;
  // Poms behind.
  discS(spr, cx - 9, 10, 3, 3, 4);
  discS(spr, cx - 6, 18, 3.4, 3.4, 4);
  // Body and legs.
  discS(spr, cx, 17, 8, 5.6, 3);
  discS(spr, cx - 5, 15, 4.4, 4, 4);
  discS(spr, cx + 4, 14, 4.4, 4, 4);
  for (const x of [cx - 5, cx - 1, cx + 3, cx + 6]) {
    limbS(spr, x, 20, x, 26, 3, 2.4, 3);
    discS(spr, x, 25, 2, 1.6, 4);
  }
  // Neck, collar, narrow dog head. No top-knot pom: that ball on the crown was the
  // last cartoon note in the roster, a toy poodle rather than a hellhound's cousin.
  limbS(spr, cx + 5, 14, cx + 9, 8, 4.2, 3.6, 4);
  lineS(spr, cx + 7, 11, cx + 10, 13, 5);
  discS(spr, cx + 10, 7, 4, 3.6, 4);
  discS(spr, cx + 14, 9, 2.4, 2, 3);
  taper(spr, 6, 9, cx + 12, cx + 17, 4.4, 2.6, 3);
  // hackles down the spine
  for (let k = 0; k < 4; k++) triS(spr, cx - 6 + k * 3, 12, cx - 3 + k * 3, 12, cx - 5 + k * 3, 8 + (k % 2), 3);

  const out = finish(spr, seed);
  raw(out, cx + 12, 7, W);
  raw(out, cx + 17, 11, VOID);
  raw(out, cx + 16, 12, W);
  return out;
}

/* ---------------------------------- ROBED --------------------------------- */

interface RobedOpts {
  w?: number;
  h?: number;
  seed?: number;
  variant: 'manager' | 'mammon' | 'belial' | 'earth' | 'pharaoh' | 'orator' | 'queen';
}

function makeRobed(o: RobedOpts): Sprite {
  const v = o.variant;
  const w = o.w ?? (v === 'earth' ? 50 : v === 'queen' ? 44 : v === 'orator' ? 36 : 38);
  const h = o.h ?? (v === 'orator' ? 56 : 54);
  const seed = o.seed ?? 1;
  const spr = blank(w, h);
  const cx = Math.floor(w / 2);
  // Head off the spine: the robed figures were strict mirror images (round 8).
  const hx = cx + (seed % 2 ? 2 : -2);
  const headY = v === 'mammon' ? 15 : 12;
  const shoulderY = 21;

  // Back layer: collars, capes, branch antlers, tusks.
  if (v === 'manager') {
    // stiff high collar: two vertical boards behind the head, one taller and bent
    triS(spr, cx - 9, shoulderY, cx - 6, 3, cx - 3, shoulderY, 2);
    triS(spr, cx + 9, shoulderY, cx + 7, 7, cx + 3, shoulderY, 2);
    lineS(spr, cx - 7, 8, cx - 4, shoulderY, 4);
    lineS(spr, cx + 7, 9, cx + 4, shoulderY, 4);
  } else if (v === 'belial') {
    // flared high collar with an ivory edge, one wing of it higher
    for (const side of [-1, 1]) {
      const ext = side === -1 ? 13 : 10;
      const tip = side === -1 ? 3 : 6;
      triS(spr, cx + side * 4, shoulderY - 1, cx + side * ext, tip, cx + side * 9, shoulderY + 8, 2);
      lineS(spr, cx + side * 4, shoulderY - 1, cx + side * ext, tip, 4);
    }
  } else if (v === 'earth') {
    // antler-branches and a ring of tide behind the shoulders
    for (const side of [-1, 1]) {
      const pts = curvePts([[cx + side * 5, shoulderY - 5], [cx + side * 10, 7], [cx + side * 17, 2], [cx + side * 15, -1]], 6);
      strokeCurve(spr, pts, 3.2, 1, 3);
      lineS(spr, cx + side * 12, 4, cx + side * 18, 5, 3);
      lineS(spr, cx + side * 14, 2, cx + side * 11, 0, 3);
    }
    ring(spr, cx, 32, 21, 9, 1.6, 3);
  } else if (v === 'queen') {
    // fan of ivory tusks behind head and shoulders, unequal reach
    for (let i = 0; i < 7; i++) {
      const ang = -Math.PI + 0.25 + (i / 6) * (Math.PI - 0.6);
      const reach = 17 + (i % 2 ? 4 : 1) + i * 0.4;
      const x1 = cx + Math.cos(ang) * reach;
      const y1 = 22 + Math.sin(ang) * reach;
      const pts = curvePts([[cx + Math.cos(ang) * 6, 20], [cx + Math.cos(ang) * 14, 12 + Math.sin(ang) * 10], [x1, y1]], 5);
      strokeCurve(spr, pts, 3.5, 1, 4);
    }
  } else if (v === 'pharaoh') {
    // tall double crown, leaning to the head's side
    triS(spr, cx - 8, 10, cx + 8, 10, hx - 5, 0, 3);
    triS(spr, cx - 2, 10, cx + 6, 10, hx + 4, 2, 2);
    lineS(spr, cx - 8, 10, cx + 8, 10, 4);
    // crook staff
    limbS(spr, cx + 14, 12, cx + 14, h - 4, 2.2, 2, 3);
    strokeCurve(spr, curvePts([[cx + 14, 12], [cx + 15, 7], [cx + 11, 7]], 5), 2, 2, 3);
  } else if (v === 'orator') {
    // a thin halo of stake-tips behind his shoulders, uneven lengths
    for (let i = -2; i <= 2; i++) {
      lineS(spr, cx + i * 4, shoulderY + 2, cx + i * 8, 1 + Math.abs(i) * 2 + (i > 0 ? 2 : 0), 2);
    }
  }

  // Robe / lower body.
  if (v === 'earth') {
    // roots take the place of a hem
    taper(spr, shoulderY, h - 10, cx, cx, 16, 20, 3);
    for (const dx of [-14, -8, 0, 8, 14] as const) {
      strokeCurve(spr, curvePts([[cx + dx * 0.5, h - 12], [cx + dx * 0.9, h - 7], [cx + dx, h - 2]], 4), 5, 1.2, 3);
    }
  } else {
    const hemW = v === 'queen' ? 24 : v === 'mammon' ? 19 : 19;
    taper(spr, shoulderY, h - 4, cx, cx + (v === 'mammon' ? -2 : 0), 11, hemW, 3);
    // folds
    for (let i = -2; i <= 2; i++) lineS(spr, cx + i * 2, shoulderY + 8, cx + i * 4, h - 7, 2);
    // ragged hem
    for (let x = cx - Math.floor(hemW / 2); x <= cx + Math.floor(hemW / 2); x++) {
      const cut = 1 + Math.floor(rand2(x, 2, seed) * 3);
      for (let k = 0; k < cut; k++) clear(spr, x, h - 4 - k);
    }
  }
  discS(spr, cx - 2, shoulderY + (seed % 2 ? 0.6 : -0.4), 8.4, 4, 3);
  if (v === 'queen') {
    // train of the gown
    triS(spr, cx + 6, h - 10, cx + 12, h - 10, cx + 12, h - 2, 2);
    discS(spr, cx, 30, 7, 8, 3);
  }
  if (v === 'mammon') {
    // hunched back and a heap of coins
    discS(spr, cx - 5, 25, 10, 9, 3);
    for (let i = 0; i < 15; i++) {
      discS(spr, cx - 15 + rand2(i, 1, seed) * 30, h - 5 + rand2(i, 2, seed) * 3, 2.4, 1.6, 4);
    }
  }
  // The robe's shoulder is uneven: one side sits lower and carries the hem across.
  discS(spr, cx - 2, shoulderY + (seed % 2 ? 0.6 : -0.4), 8.4, 4, 3);

  // Arms and accessories.
  if (v === 'manager') {
    // ledger held before the body, hands at the edges
    limbS(spr, cx - 7, shoulderY + 2, cx - 11, shoulderY + 10, 3.4, 2.6, 3);
    limbS(spr, cx + 7, shoulderY + 2, cx + 11, shoulderY + 10, 3.4, 2.6, 3);
    box(spr, cx - 8, shoulderY + 7, cx + 8, shoulderY + 18, 2);
    box(spr, cx - 6, shoulderY + 9, cx + 6, shoulderY + 16, 5);
    for (let k = 0; k < 3; k++) lineS(spr, cx - 4, shoulderY + 11 + k * 2, cx + 4, shoulderY + 11 + k * 2, 3);
  } else if (v === 'mammon') {
    // scales: a pole with two pans
    limbS(spr, cx - 13, shoulderY + 4, cx - 13, shoulderY + 16, 3.4, 2.6, 3);
    lineS(spr, cx - 16, shoulderY + 9, cx - 5, shoulderY + 8, 3);
    for (const px of [cx - 16, cx - 5]) {
      lineS(spr, px, shoulderY + 9, px, shoulderY + 13, 3);
      discS(spr, px, shoulderY + 14, 3, 1.6, 4);
    }
    // other arm reaching into the heap
    limbS(spr, cx + 6, shoulderY + 3, cx + 13, shoulderY + 14, 3.6, 2.6, 3);
    discS(spr, cx + 13, shoulderY + 15, 2.2, 2, 3);
  } else if (v === 'belial') {
    // hands at the chest, one higher than the other
    limbS(spr, cx - 7, shoulderY + 2, cx - 3, shoulderY + 9, 3.4, 2.6, 3);
    limbS(spr, cx + 7, shoulderY + 3, cx + 2, shoulderY + 13, 3.4, 2.6, 3);
    discS(spr, cx - 1, shoulderY + 10, 3, 2.4, 4);
  } else if (v === 'earth') {
    // one arm raised, one trailing into the tide
    limbS(spr, cx - 8, shoulderY + 1, cx - 15, shoulderY - 4, 4, 3, 3);
    limbS(spr, cx - 15, shoulderY - 4, cx - 19, shoulderY - 9, 3, 2, 3);
    limbS(spr, cx + 8, shoulderY + 2, cx + 15, shoulderY + 9, 4, 3, 3);
    lineS(spr, cx + 15, shoulderY + 9, cx + 20, shoulderY + 12, 3);
  } else if (v === 'queen') {
    // one hand holds a tusk sceptre, the other rests at the waist
    limbS(spr, cx - 8, shoulderY + 2, cx - 12, shoulderY + 10, 3.4, 2.6, 3);
    limbS(spr, cx + 8, shoulderY + 2, cx + 11, shoulderY + 9, 3.4, 2.6, 3);
    limbS(spr, cx + 13, h - 6, cx + 11, 10, 2.8, 1.2, 4);
    discS(spr, cx + 13, h - 6, 2.2, 2.2, 3);
  } else if (v === 'pharaoh') {
    limbS(spr, cx + 8, shoulderY + 2, cx + 14, shoulderY + 4, 3.4, 2.6, 3);
    limbS(spr, cx - 8, shoulderY + 2, cx - 11, shoulderY + 12, 3.4, 2.6, 3);
  } else if (v === 'orator') {
    // arms spread in oratory, the left one thrown higher
    for (const side of [-1, 1]) {
      limbS(spr, cx + side * 6, shoulderY + 1, cx + side * 12, shoulderY + 7, 3.2, 2.4, 3);
      limbS(spr, cx + side * 12, shoulderY + 7, cx + side * 15, shoulderY - (side === -1 ? 6 : 1), 2.6, 2, 3);
      discS(spr, cx + side * 15, shoulderY - (side === -1 ? 7 : 2), 2, 2, 3);
    }
  }

  // Neck and head, turned off-centre.
  taper(spr, headY + 3, shoulderY, hx, cx, 4, 6, 3);
  discS(spr, hx, headY, 4.4, 4.8, 3);
  discS(spr, hx, headY, 3, 1.1, 1);

  if (v === 'pharaoh') {
    // headdress band
    lineS(spr, hx - 6, headY - 3, hx + 6, headY - 3, 4);
    for (const side of [-1, 1]) lineS(spr, hx + side * 5, headY - 3, hx + side * 6, headY + 8, 4);
  }
  if (v === 'queen') {
    // crown points
    for (let i = -2; i <= 2; i++) lineS(spr, hx + i * 2.4, headY - 4, hx + i * 2.8, headY - 10 - (2 - Math.abs(i)) * 2, 4);
  }
  if (v === 'earth') {
    // hair of rootlets
    for (let i = -3; i <= 3; i++) lineS(spr, hx + i * 1.8, headY - 4, hx + i * 3, headY + 8, 2);
  }
  if (v === 'orator') {
    // hollow mouth
    discS(spr, hx, headY + 3, 1.8, 1.4, 0);
  }

  const out = finish(spr, seed);
  const eyeIdx = W;
  eyeW(out, hx - 2, headY, eyeIdx);
  raw(out, hx + 1, headY, 5);
  raw(out, hx + 2, headY, 5);
  if (v === 'manager') {
    raw(out, cx - 1, shoulderY + 13, 10);
    raw(out, cx + 1, shoulderY + 15, 10);
  } else if (v === 'mammon') {
    // Four specks of theme highlight, not ten gold particles: gold 59 is Charon's alone.
    for (let i = 0; i < 4; i++) raw(out, cx - 10 + rand2(i, 5, seed) * 20, h - 5 + rand2(i, 6, seed) * 2, 11);
    raw(out, cx - 14, shoulderY + 13, 11);
    raw(out, cx - 5, shoulderY + 14, 11);
  } else if (v === 'belial') {
    raw(out, hx - 1, shoulderY + 6, V);
    raw(out, hx, shoulderY + 7, V);
    raw(out, hx + 1, shoulderY + 8, V);
  } else if (v === 'earth') {
    for (let k = 0; k < 4; k++) raw(out, hx - 3 + k * 2, headY + 5, 10);
    raw(out, cx + 19, shoulderY + 12, W);
  } else if (v === 'queen') {
    for (let i = 0; i < 7; i++) {
      const ang = -Math.PI + 0.25 + (i / 6) * (Math.PI - 0.6);
      const reach = 17 + (i % 2 ? 4 : 1) + i * 0.4;
      raw(out, cx + Math.cos(ang) * reach, 22 + Math.sin(ang) * reach, V);
    }
    for (let i = -2; i <= 2; i++) raw(out, hx + i * 2.8, headY - 10 - (2 - Math.abs(i)) * 2, V);
    raw(out, cx + 11, 12, V);
    raw(out, cx + 11, 13, V);
  } else if (v === 'pharaoh') {
    raw(out, hx - 5, 1, V);
    raw(out, hx + 4, 2, V);
    raw(out, cx + 14, 6, 10);
    raw(out, cx + 11, 7, 10);
  } else if (v === 'orator') {
    raw(out, hx - 4, headY - 1, V);
    raw(out, hx + 4, headY - 1, V);
  }
  return out;
}

/* ------------------------- extra builders: helpers ------------------------ */

function clearDisc(spr: Sprite, cx: number, cy: number, rx: number, ry: number): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1) continue;
      clear(spr, x, y);
    }
  }
}

/* -------------------- extra builders: Circles II-IV ----------------------- */

/** The Nine-Day Fallen: a diagonal tumble of three winged bodies, none landed. */
function makeFallingCrowd(seed: number): Sprite {
  const w = 46;
  const h = 52;
  const spr = blank(w, h);
  const bodies: Array<[number, number, number]> = [
    [33, 13, 1],
    [22, 26, -1],
    [12, 39, 1],
  ];
  for (let i = 0; i < bodies.length; i++) {
    const [bx, by, dir] = bodies[i];
    const s = seed + i * 11;
    batWing(spr, bx + 2, by, dir, 12 - i * 1.5, 13 - i, 2, s, true);
    batWing(spr, bx - 2, by, -dir, 10 - i, 12 - i, 1, s + 3, true);
    discS(spr, bx, by + 2, 3.2, 4.6, 3);
    discS(spr, bx + dir * 1.5, by + 7, 2.4, 2.6, 3);
    limbS(spr, bx - 1, by + 5, bx - 3 * dir, by + 12, 2, 1, 2);
    limbS(spr, bx + 1, by + 5, bx + 3 * dir, by + 11, 2, 1, 2);
    lineS(spr, bx + dir * 2, by - 4, bx + dir * 5, Math.max(0, by - 12 + i * 2), 1);
    lineS(spr, bx - dir, by - 4, bx - dir, Math.max(0, by - 9 + i), 1);
  }
  const out = finish(spr, seed);
  for (const [bx, by] of [[33, 14], [20, 28], [13, 41]] as const) raw(out, bx, by, W);
  for (let k = 0; k < 5; k++) raw(out, 8 + k * 7, 8 + ((k * 9) % 30), E);
  return out;
}

/** Sin and Death: the serpent woman with the key, the hooded shadow with the spear. */
function makeSinDeath(seed: number): Sprite {
  const w = 54;
  const h = 58;
  const spr = blank(w, h);
  const cx = 27;
  // SIN (left): woman above, serpent below, tail coiling across the floor.
  discS(spr, cx - 13, 12, 3.6, 4.2, 3);
  triS(spr, cx - 16, 8, cx - 10, 8, cx - 15, 3, 3);
  taper(spr, 16, 30, cx - 13, cx - 14, 8, 10, 3);
  limbS(spr, cx - 17, 19, cx - 22, 26, 3, 2, 3);
  limbS(spr, cx - 9, 19, cx - 5, 25, 3, 2, 3);
  const tail = curvePts(
    [[cx - 14, 29], [cx - 13, 39], [cx - 2, 45], [cx + 10, 50], [cx + 18, 44], [cx + 14, 36], [cx + 6, 39]],
    6,
  );
  strokeCurve(spr, tail, 9, 2.2, 3);
  discS(spr, cx + 5, 38, 2.6, 2.2, 3);
  // The key, held out in her left hand.
  limbS(spr, cx - 23, 17, cx - 21, 30, 1.6, 1.2, 4);
  ring(spr, cx - 23, 15, 2.6, 2.6, 1, 4);
  discS(spr, cx - 21, 30, 1.4, 1.4, 4);
  lineS(spr, cx - 21, 27, cx - 18, 27, 4);
  lineS(spr, cx - 21, 24, cx - 18, 24, 4);
  // DEATH (right): tall, lean, hooded, holding a spear.
  discS(spr, cx + 14, 13, 3.4, 4.4, 3);
  taper(spr, 5, 13, cx + 15, cx + 14, 1, 6, 2);
  taper(spr, 17, 46, cx + 14, cx + 13, 9, 13, 2);
  for (let x = cx + 7; x <= cx + 19; x++) {
    const cut = 1 + Math.floor(rand2(x, 1, seed + 4) * 4);
    for (let k = 0; k < cut; k++) clear(spr, x, 46 - k);
  }
  limbS(spr, cx + 10, 21, cx + 5, 27, 3, 2, 3);
  limbS(spr, cx + 18, 21, cx + 22, 29, 3, 2, 3);
  limbS(spr, cx + 19, h - 4, cx + 20, 3, 2, 1.6, 3);
  triS(spr, cx + 20, 1, cx + 17, 8, cx + 23, 8, 4);
  batWing(spr, cx + 16, 22, 1, 8, 12, 2, seed + 7, true);
  const out = finish(spr, seed);
  raw(out, cx - 14, 12, W);
  raw(out, cx - 13, 12, W);
  raw(out, cx + 13, 13, W);
  raw(out, cx + 6, 40, V);
  raw(out, cx + 8, 39, V);
  raw(out, cx - 23, 13, 11);
  return out;
}

/** Mulciber: the smith, hunched over an anvil with a hammer raised. */
function makeSmith(seed: number): Sprite {
  const w = 46;
  const h = 52;
  const spr = blank(w, h);
  const cx = 22;
  // Anvil block at the front-left.
  box(spr, cx - 21, 40, cx - 9, 45, 3);
  triS(spr, cx - 22, 45, cx - 8, 45, cx - 15, 49, 3);
  box(spr, cx - 18, 49, cx - 12, h - 2, 2);
  // Body: hunched over the work, right shoulder heavy.
  discS(spr, cx + 2, 28, 9, 12, 3);
  discS(spr, cx + 7, 20, 7, 5.5, 3);
  taper(spr, 26, h - 4, cx + 2, cx + 1, 22, 16, 3);
  limbS(spr, cx - 4, 40, cx - 8, 49, 6, 4, 2);
  limbS(spr, cx + 8, 41, cx + 11, 49, 6, 4, 2);
  discS(spr, cx - 9, 49, 4, 2, 3);
  discS(spr, cx + 12, 49, 4, 2, 3);
  // Head low between the shoulders, facing the work.
  discS(spr, cx - 3, 14, 4.4, 4.6, 3);
  // Left arm with tongs reaching into the glow.
  limbS(spr, cx - 4, 21, cx - 12, 26, 6, 3.4, 3);
  limbS(spr, cx - 12, 26, cx - 16, 34, 3.4, 2.4, 3);
  lineS(spr, cx - 16, 34, cx - 20, 39, 2);
  lineS(spr, cx - 15, 35, cx - 18, 39, 2);
  // Right arm raised with the hammer.
  limbS(spr, cx + 10, 19, cx + 15, 12, 5, 3.4, 3);
  limbS(spr, cx + 15, 12, cx + 16, 6, 3.4, 2.6, 3);
  discS(spr, cx + 16, 5, 2.2, 2.2, 3);
  limbS(spr, cx + 12, 4, cx + 22, 8, 2.2, 2.2, 2);
  box(spr, cx + 19, 2, cx + 25, 8, 3);
  discS(spr, cx - 14, 42, 4, 2.4, 2);
  const out = finish(spr, seed);
  raw(out, cx - 5, 14, W);
  for (let k = 0; k < 6; k++) raw(out, cx - 18 + k * 2, 39 - (k % 2), E);
  raw(out, cx - 12, 38, W);
  raw(out, cx + 22, 3, E);
  return out;
}

/** The Russian: fur cap, square beard, patched coat, and the map he hides badly. */
function makeRussian(seed: number): Sprite {
  const w = 34;
  const h = 52;
  const spr = blank(w, h);
  const cx = 16;
  // Fur cap with ear flaps.
  discS(spr, cx, 8, 6.5, 3.2, 3);
  triS(spr, cx - 6, 8, cx - 4, 16, cx - 7, 16, 3);
  triS(spr, cx + 6, 8, cx + 4, 16, cx + 7, 16, 3);
  // Head and the big square beard.
  discS(spr, cx, 12, 3.8, 4.2, 3);
  triS(spr, cx - 4, 14, cx + 4, 14, cx, 25, 3);
  lineS(spr, cx, 15, cx, 22, 2);
  // Narrow patched coat.
  taper(spr, 17, 47, cx, cx + 1, 12, 14, 3);
  limbS(spr, cx - 3, 46, cx - 4, 50, 4, 3, 2);
  limbS(spr, cx + 3, 46, cx + 5, 50, 4, 3, 2);
  // Left arm holds the unfolded map.
  limbS(spr, cx - 7, 21, cx - 11, 29, 3.6, 2.6, 3);
  box(spr, cx - 16, 27, cx - 4, 38, 2);
  box(spr, cx - 14, 29, cx - 6, 36, 4);
  lineS(spr, cx - 12, 32, cx - 8, 32, 2);
  lineS(spr, cx - 11, 34, cx - 7, 33, 2);
  // Right arm hanging.
  limbS(spr, cx + 7, 21, cx + 10, 33, 3.6, 2.6, 3);
  discS(spr, cx + 10, 35, 2, 2.4, 3);
  // Ragged coat hem.
  for (let x = cx - 7; x <= cx + 7; x++) {
    const cut = 1 + Math.floor(rand2(x, 3, seed) * 3);
    for (let k = 0; k < cut; k++) clear(spr, x, 47 - k);
  }
  const out = finish(spr, seed);
  raw(out, cx - 1, 11, W);
  for (const [px, py] of [[cx - 2, 24], [cx + 3, 30], [cx - 1, 27], [cx + 1, 20]]) raw(out, px, py, V);
  raw(out, cx - 15, 28, V);
  raw(out, cx - 13, 36, V);
  return out;
}

/** The Jungle's Throat: hanging canopy, a vertical maw, vines, and teeth. */
function makeThroat(seed: number): Sprite {
  const w = 48;
  const h = 46;
  const spr = blank(w, h);
  const cx = 24;
  // Canopy of vines and leaves hanging from the top edge.
  for (let i = 0; i < 13; i++) {
    const x = 3 + i * 3.4;
    const len = 10 + ((i * 7 + 3) % 12);
    lineS(spr, x, 0, x + (i % 2 ? 1.5 : -1.5), len, 2);
    discS(spr, x + (i % 2 ? 1.5 : -1.5), len, 2.4, 1.8, 3);
    if (i % 2 === 0) discS(spr, x, len * 0.55, 2.6, 1.6, 3);
  }
  // Pointed leaves breaking the top/side silhouette: not a round hanging blob.
  for (const [lx, ly, dx, dy] of [[2, 16, 7, 2], [46, 14, -7, 3], [6, 29, 6, 4], [42, 28, -6, 4], [16, 5, -2, 9], [32, 4, 3, 9]] as const) {
    triS(spr, lx, ly - 3, lx, ly + 3, lx + dx, ly + dy, 3);
  }
  // The throat: a vertical maw under the canopy.
  discS(spr, cx, 27, 15, 14, 2);
  discS(spr, cx, 28, 9, 11, 0);
  ring(spr, cx, 27, 12, 12, 1.8, 3);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + 0.4 + (i / 5) * (Math.PI - 0.8);
    triS(spr, cx + Math.cos(a) * 13, 27 + Math.sin(a) * 13, cx + Math.cos(a) * 15, 27 + Math.sin(a) * 15, cx + Math.cos(a) * 19, 27 + Math.sin(a) * 19, 3);
  }
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.95 + (i / 8) * Math.PI * 1.3;
    const tx = cx + Math.cos(a) * 12;
    const ty = 27 + Math.sin(a) * 12;
    const ix = cx + Math.cos(a) * 6.5;
    const iy = 27 + Math.sin(a) * 6.5;
    triS(spr, tx - 2, ty, tx + 2, ty, ix, iy, 4);
  }
  // Vines reaching out both sides and curling.
  const vines: Array<Pt[]> = [
    [[4, 12], [-1, 20], [3, 28]],
    [[43, 10], [48, 18], [44, 25]],
    [[9, 34], [4, 39], [8, 43]],
    [[39, 33], [44, 38], [40, 43]],
  ];
  for (const ctrl of vines) strokeCurve(spr, curvePts(ctrl, 5), 3, 1, 3);
  discS(spr, cx, 43, 13, 3, 2);
  const out = finish(spr, seed);
  for (let i = 0; i < 5; i++) raw(out, cx - 4 + i * 2, 25 + (i % 2), V);
  raw(out, cx - 5, 33, G);
  raw(out, cx + 3, 20, G);
  return out;
}

/** The severed heads on stakes: three poles, three heads, one of them looking at you. */
function makeStakes(seed: number): Sprite {
  const w = 46;
  const h = 48;
  const spr = blank(w, h);
  const heads: Array<{ x: number; top: number; tilt: number; face: number }> = [
    { x: 11, top: 14, tilt: -2, face: 1 },
    { x: 23, top: 8, tilt: 1, face: -1 },
    { x: 36, top: 17, tilt: 2, face: 1 },
  ];
  for (const hd of heads) {
    limbS(spr, hd.x, hd.top + 7, hd.x + hd.tilt, h - 2, 2.4, 1.8, 2);
    discS(spr, hd.x + hd.face * 1.4, hd.top, 4.2, 4.8, 3);
    limbS(spr, hd.x + hd.face, hd.top + 4, hd.x, hd.top + 8, 4, 2.6, 3);
    triS(spr, hd.x + hd.face, hd.top - 3, hd.x + hd.face * 5, hd.top - 1, hd.x + hd.face * 5, hd.top + 2, 3);
    lineS(spr, hd.x + hd.face * 2, hd.top + 3, hd.x + hd.face * 5, hd.top + 3, 2);
    lineS(spr, hd.x - hd.face * 2, hd.top - 4, hd.x - hd.face * 4, hd.top - 7, 2);
    lineS(spr, hd.x, hd.top - 5, hd.x - hd.face, hd.top - 8, 2);
  }
  for (let i = 0; i < 8; i++) lineS(spr, 2 + i * 5.5, h - 2, 1 + i * 5.5 + (i % 3), h - 6 - (i % 2), 2);
  const out = finish(spr, seed);
  raw(out, 10, 15, W);
  raw(out, 24, 9, W);
  raw(out, 37, 18, W);
  raw(out, 11, 19, R);
  raw(out, 23, 14, R);
  raw(out, 36, 22, R);
  raw(out, 26, 11, V);
  raw(out, 27, 11, V);
  return out;
}

/** Mephistopheles: lean, caped, horned, holding out a contract with a red seal. */
function makeMephisto(seed: number): Sprite {
  const w = 42;
  const h = 56;
  const spr = blank(w, h);
  const cx = 21;
  // High collar rising behind the neck.
  for (const side of [-1, 1]) {
    triS(spr, cx + side * 4, 22, cx + side * 11, 4, cx + side * 9, 24, 2);
    lineS(spr, cx + side * 4, 21, cx + side * 11, 4, 4);
  }
  // Cape falling behind, heavier on the left.
  triS(spr, cx - 11, 14, cx - 16, 48, cx - 2, 40, 2);
  triS(spr, cx + 10, 14, cx + 13, 42, cx + 2, 38, 2);
  // Lean torso and slim legs with pointed shoes.
  taper(spr, 20, 34, cx, cx + 1, 13, 8, 3);
  limbS(spr, cx - 2, 33, cx - 5, 50, 4, 2.4, 3);
  limbS(spr, cx + 3, 33, cx + 7, 50, 4, 2.4, 3);
  triS(spr, cx - 7, 50, cx - 1, 50, cx - 9, 54, 2);
  triS(spr, cx + 5, 50, cx + 10, 50, cx + 13, 53, 2);
  // Left arm extended with the contract.
  limbS(spr, cx - 5, 23, cx - 12, 28, 3.6, 2.6, 3);
  limbS(spr, cx - 12, 28, cx - 16, 22, 2.8, 2.2, 3);
  // A hand-sized sheet, not a 7x5 white block that read as the brightest thing on screen.
  box(spr, cx - 20, 17, cx - 16, 23, 2);
  box(spr, cx - 19, 18, cx - 17, 22, 5);
  // Right arm behind the back.
  limbS(spr, cx + 6, 23, cx + 10, 32, 3.6, 2.6, 2);
  // Head, horns, pointed beard.
  discS(spr, cx, 13, 4.4, 4.8, 3);
  for (const side of [-1, 1]) {
    limbS(spr, cx + side * 3, 10, cx + side * 6, 5, 2.2, 1, 3);
    limbS(spr, cx + side * 6, 5, cx + side * 7, 2, 1.2, 0.8, 3);
  }
  triS(spr, cx - 2, 17, cx + 2, 17, cx - 1, 24, 3);
  lineS(spr, cx - 1, 13, cx - 4, 15, 2);
  const out = finish(spr, seed);
  raw(out, cx - 1, 12, W);
  raw(out, cx + 1, 12, 5);
  raw(out, cx - 18, 19, 4);
  raw(out, cx - 18, 21, 4);
  raw(out, cx - 17, 20, R);
  return out;
}

/** Gretchen's shade: narrow veiled woman, hands clasped on a dried white flower. */
function makeMaiden(seed: number): Sprite {
  const w = 30;
  const h = 52;
  const spr = blank(w, h);
  const cx = 15;
  // Long hair or veil behind.
  taper(spr, 8, 30, cx - 1, cx - 3, 12, 16, 2);
  strokeCurve(spr, curvePts([[cx - 5, 14], [cx - 9, 26], [cx - 4, 34]], 5), 4, 1.4, 2);
  strokeCurve(spr, curvePts([[cx + 5, 14], [cx + 9, 25], [cx + 5, 31]], 5), 3, 1.2, 2);
  // Narrow gown, straight column with a small ragged hem.
  taper(spr, 21, 47, cx, cx, 10, 11, 3);
  for (let x = cx - 6; x <= cx + 6; x++) {
    const cut = 1 + Math.floor(rand2(x, 4, seed) * 3);
    for (let k = 0; k < cut; k++) clear(spr, x, 47 - k);
  }
  lineS(spr, cx - 2, 27, cx - 3, 45, 2);
  lineS(spr, cx + 2, 28, cx + 3, 44, 2);
  // Head, slightly tilted, veil over the brow.
  discS(spr, cx, 12, 4.2, 4.8, 3);
  discS(spr, cx, 8.5, 5, 2.6, 2);
  // Arms clasped on the flower.
  limbS(spr, cx - 5, 23, cx - 2, 31, 3, 2.2, 3);
  limbS(spr, cx + 5, 23, cx + 2, 31, 3, 2.2, 3);
  discS(spr, cx, 31, 2.4, 1.8, 3);
  lineS(spr, cx, 31, cx + 1, 24, 2);
  discS(spr, cx + 1, 23, 1.8, 1.6, 4);
  const out = finish(spr, seed);
  raw(out, cx - 2, 12, W);
  raw(out, cx - 1, 12, W);
  raw(out, cx, 22, V);
  raw(out, cx + 2, 22, V);
  raw(out, cx + 1, 24, V);
  return out;
}

/** The Juniper Tree Child: a small child with feathers for hands and a bird's feet. */
function makeBirdChild(seed: number): Sprite {
  const w = 32;
  const h = 42;
  const spr = blank(w, h);
  const cx = 15;
  // Tail feathers.
  for (let k = 0; k < 3; k++) triS(spr, cx + 2, 30, cx + 9, 32 + k * 2, cx + 3, 36 + k, 2);
  // Short feather tufts where the arms should be: a child, not an angel silhouette.
  featherWing(spr, cx - 4, 21, -1, 5, 8, seed + 1);
  featherWing(spr, cx + 4, 21, 1, 5, 7, seed + 2);
  // Thin child's torso.
  taper(spr, 18, 32, cx, cx, 8, 6, 3);
  // One leg is a child's, both end in claws.
  limbS(spr, cx - 2, 30, cx - 4, 39, 3, 1.8, 3);
  limbS(spr, cx + 2, 30, cx + 3, 39, 3, 1.8, 3);
  for (const dx of [-1, 0, 1]) lineS(spr, cx - 4, 39, cx - 5 + dx, 41, 2);
  for (const dx of [-1, 0, 1]) lineS(spr, cx + 3, 39, cx + 2 + dx, 41, 2);
  // Head with a feather tuft and a beak-like nose.
  discS(spr, cx, 11, 4.4, 4.6, 3);
  lineS(spr, cx - 1, 7, cx - 3, 2, 3);
  lineS(spr, cx + 1, 7, cx + 3, 3, 3);
  triS(spr, cx - 2, 11, cx - 2, 14, cx - 7, 13, 4);
  for (let k = 0; k < 4; k++) lineS(spr, cx - 6 + k * 4, 18, cx - 7 + k * 4, 14, 3);
  const out = finish(spr, seed);
  raw(out, cx + 1, 11, W);
  raw(out, cx - 1, 21, R);
  raw(out, cx, 22, R);
  raw(out, cx + 1, 21, R);
  raw(out, cx - 10, 24, V);
  return out;
}

/** Wagner's Homunculus: a stoppered flask, a little figure floating in the light. */
function makeVial(seed: number): Sprite {
  const w = 22;
  const h = 38;
  const spr = blank(w, h);
  const cx = 11;
  box(spr, cx - 2, 1, cx + 2, 4, 3);
  taper(spr, 5, 13, cx, cx, 5, 6, 2);
  // Angular apothecary's jar with cut shoulders, not a round cartoon flask.
  poly(spr, [[cx - 5, 13], [cx + 5, 13], [cx + 7, 18], [cx + 7, 31], [cx + 4, 35], [cx - 4, 35], [cx - 7, 31], [cx - 7, 18]], 2);
  poly(spr, [[cx - 4, 14], [cx + 4, 14], [cx + 5, 18], [cx + 5, 30], [cx + 3, 33], [cx - 3, 33], [cx - 5, 30], [cx - 5, 18]], 1);
  lineS(spr, cx - 4, 13, cx + 4, 13, 4);
  lineS(spr, cx - 5, 18, cx - 5, 30, 4);
  for (let x = cx - 7; x <= cx + 7; x++) {
    const y = 21 + Math.round(Math.sin(x * 0.5));
    lineS(spr, x, y, x, 33, 2);
  }
  for (let x = cx - 7; x <= cx + 7; x++) clear(spr, x, 25 + Math.round(Math.sin(x * 0.7)));
  // The homunculus curled inside the glass.
  discS(spr, cx, 24, 2.8, 3.2, 4);
  discS(spr, cx, 20, 2.2, 2.2, 4);
  limbS(spr, cx - 2, 26, cx - 4, 30, 1.8, 1.2, 4);
  limbS(spr, cx + 2, 26, cx + 4, 30, 1.8, 1.2, 4);
  const out = finish(spr, seed);
  raw(out, cx, 20, W);
  for (const [x, y] of [[cx - 4, 17], [cx + 3, 16], [cx - 3, 28], [cx + 4, 27], [cx, 33], [cx - 5, 22]]) {
    raw(out, x, y, V);
  }
  return out;
}

/** Valentin's ghost: plumed hat, long coat, a rapier, and the wound that closed years ago. */
function makeGhostDuelist(seed: number): Sprite {
  const w = 36;
  const h = 52;
  const spr = blank(w, h);
  const cx = 17;
  // Long coat tails trailing left.
  triS(spr, cx - 2, 22, cx - 14, 47, cx + 2, 44, 2);
  triS(spr, cx + 4, 22, cx + 10, 42, cx - 1, 43, 3);
  // Torso leaning into the thrust.
  taper(spr, 18, 34, cx, cx + 2, 12, 9, 3);
  limbS(spr, cx - 1, 32, cx - 7, 49, 4.4, 2.6, 3);
  limbS(spr, cx + 4, 32, cx + 9, 48, 4.4, 2.6, 3);
  triS(spr, cx - 11, 49, cx - 5, 49, cx - 12, 51, 2);
  triS(spr, cx + 7, 48, cx + 13, 48, cx + 15, 50, 2);
  // Head and plumed hat.
  discS(spr, cx, 11, 4.2, 4.6, 3);
  discS(spr, cx, 7, 7, 2.2, 3);
  strokeCurve(spr, curvePts([[cx + 4, 6], [cx + 10, 3], [cx + 13, 6], [cx + 9, 9]], 5), 3, 1, 3);
  // Raised rapier arm.
  limbS(spr, cx + 6, 20, cx + 13, 15, 3.6, 2.6, 3);
  limbS(spr, cx + 13, 15, cx + 16, 10, 2.6, 2, 3);
  lineS(spr, cx + 15, 11, cx + 21, 1, 2);
  lineS(spr, cx + 12, 12, cx + 18, 9, 2);
  discS(spr, cx + 16, 9, 1.6, 1.6, 4);
  // Other hand clutching the old wound.
  limbS(spr, cx - 6, 21, cx - 4, 27, 3.4, 2.4, 3);
  discS(spr, cx - 3, 27, 2.2, 2, 3);
  lineS(spr, cx - 6, 16, cx - 3, 21, 4);
  lineS(spr, cx + 6, 16, cx + 3, 21, 4);
  const out = finish(spr, seed);
  raw(out, cx - 1, 11, W);
  raw(out, cx - 3, 26, R);
  raw(out, cx - 2, 28, R);
  raw(out, cx - 3, 30, R);
  raw(out, cx + 18, 4, R);
  raw(out, cx + 19, 3, R);
  raw(out, cx + 20, 2, V);
  return out;
}

/* ---------------------- extra builders: Circles V-VI ---------------------- */

/** Cthulhu: great wings, a boneless head, and a beard of tentacles. */
function makeCthulhu(seed: number): Sprite {
  const w = 58;
  const h = 60;
  const spr = blank(w, h);
  const cx = 29;
  // Great ragged wings behind, uneven.
  batWing(spr, cx - 6, 26, -1, 22, 20, 2, seed + 1, true);
  batWing(spr, cx + 6, 25, 1, 22, 18, 2, seed + 2, true);
  // Hunched torso, broad at the shoulders.
  discS(spr, cx, 34, 15, 14, 3);
  for (const side of [-1, 1]) {
    limbS(spr, cx + side * 11, 27, cx + side * 17, 38, 6, 4, 3);
    limbS(spr, cx + side * 17, 38, cx + side * 16, 47, 4, 3, 3);
    for (let k = -1; k <= 1; k++) lineS(spr, cx + side * 16, 47, cx + side * (16 + k * 2), 52, 3);
  }
  // Folded lower mass.
  discS(spr, cx - 8, 51, 6, 5, 2);
  discS(spr, cx + 8, 51, 6, 5, 2);
  discS(spr, cx, 46, 10, 8, 3);
  // Head: a hairless dome.
  discS(spr, cx, 18, 9, 10, 3);
  lineS(spr, cx - 7, 15, cx + 7, 15, 2);
  // Tentacle beard curling down and outward.
  const tentacles: Array<Pt[]> = [
    [[cx - 6, 24], [cx - 11, 30], [cx - 9, 38]],
    [[cx - 3, 25], [cx - 5, 34], [cx - 1, 42], [cx - 4, 46]],
    [[cx, 26], [cx + 2, 35], [cx - 1, 43], [cx + 2, 49]],
    [[cx + 4, 25], [cx + 7, 34], [cx + 4, 42], [cx + 7, 45]],
    [[cx + 7, 23], [cx + 12, 30], [cx + 10, 38]],
  ];
  for (let i = 0; i < tentacles.length; i++) {
    strokeCurve(spr, curvePts(tentacles[i], 5), 3.4 - i * 0.25, 1, 3);
  }
  strokeCurve(spr, curvePts([[cx - 8, 21], [cx - 14, 24], [cx - 15, 30]], 4), 2.4, 0.8, 3);
  strokeCurve(spr, curvePts([[cx + 8, 21], [cx + 14, 24], [cx + 15, 30]], 4), 2.4, 0.8, 3);
  const out = finish(spr, seed);
  raw(out, cx - 4, 18, W);
  raw(out, cx - 3, 18, W);
  raw(out, cx + 3, 19, V);
  for (const [x, y] of [[cx - 8, 30], [cx + 9, 40], [cx - 2, 37]]) raw(out, x, y, V);
  return out;
}

/** Shoggoth: a rolling heap of protoplasm with too many eyes and a beak. */
function makeShoggoth(seed: number): Sprite {
  const w = 50;
  const h = 46;
  const spr = blank(w, h);
  const cx = 25;
  discS(spr, cx, 39, 22, 6, 2);
  discS(spr, cx - 9, 32, 11, 9, 3);
  discS(spr, cx + 8, 33, 12, 9, 3);
  discS(spr, cx - 2, 26, 12, 9, 3);
  discS(spr, cx + 12, 23, 7, 8, 3);
  // Pseudopod rising on the left and curling over.
  strokeCurve(spr, curvePts([[cx - 15, 33], [cx - 21, 25], [cx - 18, 14], [cx - 10, 10], [cx - 4, 13]], 6), 8, 2, 3);
  // Another lashing right.
  strokeCurve(spr, curvePts([[cx + 16, 34], [cx + 22, 27], [cx + 20, 20]], 5), 6, 1.5, 2);
  discS(spr, cx - 6, 24, 4, 3, 4);
  discS(spr, cx + 4, 28, 5, 3.4, 4);
  discS(spr, cx - 17, 18, 2.6, 2.4, 4);
  // Ragged mouth opening.
  // Rising crest of pseudopods breaking the dome silhouette (not a smooth heap).
  triS(spr, cx - 8, 22, cx - 2, 25, cx - 23, 7, 3);
  triS(spr, cx + 2, 22, cx + 7, 26, cx + 24, 12, 2);
  triS(spr, cx - 4, 24, cx + 2, 26, cx - 10, 2, 3);
  discS(spr, cx + 4, 36, 6, 4, 0);
  for (let i = 0; i < 5; i++) {
    triS(spr, cx - 1 + i * 2.4, 33, cx + 1 + i * 2.4, 33, cx + i * 2.4, 37, 4);
  }
  const out = finish(spr, seed);
  const eyes: Array<[number, number]> = [
    [cx - 9, 26], [cx - 8, 26], [cx + 1, 22], [cx + 13, 20], [cx + 14, 20],
    [cx - 15, 30], [cx + 9, 30], [cx - 3, 38], [cx + 18, 26], [cx + 11, 17], [cx - 17, 25],
  ];
  for (let i = 0; i < eyes.length; i++) raw(out, eyes[i][0], eyes[i][1], i % 3 === 0 ? W : V);
  for (let i = 0; i < 4; i++) raw(out, cx + 1 + i * 2, 34, V);
  return out;
}

/** Hastur, the King in Yellow: a tall ragged king, crown, pallid mask, pipes. */
function makeKingInYellow(seed: number): Sprite {
  const w = 36;
  const h = 58;
  const spr = blank(w, h);
  const cx = 18;
  // Ragged mantle torn into hanging strips rather than a bell.
  discS(spr, cx, 22, 12, 5, 3);
  const strips: Array<[number, number, number]> = [
    [-11, 26, 44], [-7, 25, 48], [-3, 24, 42], [2, 25, 50], [6, 25, 46], [10, 26, 41],
  ];
  for (const [dx, y0, y1] of strips) {
    taper(spr, y0, y1, cx + dx, cx + dx * 0.8, 4.5, 2.2, 2);
    triS(spr, cx + dx * 0.8 - 1.5, y1, cx + dx * 0.8 + 1.5, y1, cx + dx * 0.8, y1 + 4, 2);
  }
  // Narrow inner body.
  taper(spr, 22, 46, cx, cx, 8, 6, 3);
  // Veiled head with a pallid mask.
  discS(spr, cx, 13, 4.4, 5, 3);
  triS(spr, cx - 5, 10, cx + 5, 10, cx, 2, 2);
  for (const dx of [-4, -1.5, 1.5, 4]) lineS(spr, cx + dx, 9, cx + dx * 1.2, 1, 3);
  // Arms: one brings the pipes to the face, one hanging.
  limbS(spr, cx - 7, 23, cx - 13, 29, 3.4, 2.4, 3);
  limbS(spr, cx + 6, 23, cx + 9, 30, 3.4, 2.4, 3);
  for (let k = 0; k < 4; k++) {
    lineS(spr, cx - 1 + k * 1.2, 16, cx - 9 - k * 1.5, 27 + k, 2);
  }
  discS(spr, cx - 10, 28, 2, 2, 3);
  const out = finish(spr, seed);
  raw(out, cx - 1, 13, W);
  raw(out, cx + 2, 13, V);
  raw(out, cx, 16, VOID);
  raw(out, cx + 1, 16, VOID);
  // Pipe highlights.
  for (const [x, y] of [[cx - 4, 20], [cx - 6, 23], [cx - 8, 26], [cx - 5, 21]]) raw(out, x, y, V);
  // Mantle edges and crown follow the Circle theme (raw 10): gold 59 is reserved for
  // Charon's lantern. In Circle V this maps to the abyss/violet accent, never warm gold.
  for (const [dx, y0] of [[-11, 30], [-7, 34], [-3, 30], [2, 36], [6, 32], [10, 30]] as const) {
    raw(out, cx + dx * 0.85, y0, E);
  }
  for (const dx of [-4, -1.5, 1.5, 4]) raw(out, cx + dx * 1.2, 1, E);
  return out;
}

/** Dagon: a fish-headed giant with a dorsal crest, finned forearms and a coiling tail. */
function makeDagon(seed: number): Sprite {
  const w = 48;
  const h = 58;
  const spr = blank(w, h);
  const cx = 24;
  // Dorsal crest behind the head.
  for (let k = 0; k < 4; k++) {
    triS(spr, cx - 4 + k * 4, 16, cx + k * 4, 16, cx + 1 + k * 4, 3 + (k % 2) * 2, 2);
  }
  // Fish head, tilted, with long jaws.
  discS(spr, cx + 2, 20, 9, 8.5, 3);
  taper(spr, 20, 28, cx + 4, cx + 5, 15, 8, 3);
  taper(spr, 15, 18, cx + 6, cx + 12, 8, 6, 3);
  triS(spr, cx - 10, 23, cx - 2, 25, cx - 8, 30, 2);
  for (let i = 0; i < 5; i++) {
    triS(spr, cx - 10 + i * 3, 21, cx - 8 + i * 3, 21, cx - 9 + i * 3, 25, 4);
    triS(spr, cx - 9 + i * 3, 28, cx - 7 + i * 3, 28, cx - 8 + i * 3, 24, 4);
  }
  // Massive shoulders and torso.
  taper(spr, 26, 46, cx + 1, cx, 24, 18, 3);
  discS(spr, cx, 28, 12, 6, 3);
  // Finned forearms.
  for (const side of [-1, 1]) {
    limbS(spr, cx + side * 11, 28, cx + side * 16, 37, 6, 4, 3);
    limbS(spr, cx + side * 16, 37, cx + side * 15, 45, 4, 3, 3);
    for (let k = 0; k < 3; k++) {
      lineS(spr, cx + side * (15 + k * 2), 38 + k * 2, cx + side * (20 + k), 40 + k * 2, 2);
    }
    for (let k = -1; k <= 1; k++) lineS(spr, cx + side * 15, 45, cx + side * (15 + k * 2), 50, 3);
  }
  // Lower body: a thick fish tail coiling on the floor.
  strokeCurve(spr, curvePts([[cx, 45], [cx - 8, 51], [cx + 4, 55], [cx + 14, 52], [cx + 15, 47]], 5), 12, 2.4, 3);
  triS(spr, cx + 13, 50, cx + 16, 58, cx + 20, 49, 2);
  for (let k = 0; k < 3; k++) lineS(spr, cx - 2 + k * 3, 28, cx - 3 + k * 3, 35, 2);
  const out = finish(spr, seed);
  raw(out, cx + 6, 18, W);
  raw(out, cx + 7, 18, W);
  raw(out, cx + 6, 19, W);
  raw(out, cx - 2, 20, V);
  for (let i = 0; i < 4; i++) raw(out, cx - 9 + i * 3, 22, V);
  raw(out, cx + 12, 52, V);
  return out;
}

/** The Mi-Go: a fungal crab-thing with uneven wings and a brain cylinder held out. */
function makeMigo(seed: number): Sprite {
  const w = 44;
  const h = 48;
  const spr = blank(w, h);
  const cx = 20;
  // Two unequal membrane wings.
  batWing(spr, cx - 3, 20, -1, 15, 18, 2, seed + 1, true);
  batWing(spr, cx + 3, 19, 1, 17, 17, 2, seed + 2, true);
  // Hunched thorax and abdomen.
  discS(spr, cx, 22, 8, 9, 3);
  discS(spr, cx - 2, 31, 6, 6, 2);
  // Fungal head with feelers.
  discS(spr, cx + 2, 13, 4.6, 4.4, 3);
  strokeCurve(spr, curvePts([[cx, 10], [cx - 5, 6], [cx - 8, 8]], 5), 2, 0.8, 3);
  strokeCurve(spr, curvePts([[cx + 3, 9], [cx + 7, 4], [cx + 11, 5]], 5), 2, 0.8, 3);
  // Crab-like legs hanging below, uneven.
  const legs: Array<[number, number, number, number]> = [
    [cx - 5, 28, cx - 12, 37], [cx - 4, 33, cx - 9, 44],
    [cx + 3, 33, cx + 4, 45], [cx + 6, 29, cx + 12, 41], [cx, 34, cx - 1, 46],
  ];
  for (const [x0, y0, x1, y1] of legs) {
    limbS(spr, x0, y0, (x0 + x1) / 2 + 2, (y0 + y1) / 2, 2.4, 1.4, 3);
    limbS(spr, (x0 + x1) / 2 + 2, (y0 + y1) / 2, x1, y1, 1.4, 0.9, 2);
  }
  // Right arm stretches out with the brain cylinder.
  limbS(spr, cx + 6, 18, cx + 14, 22, 3.2, 2.2, 3);
  limbS(spr, cx + 14, 22, cx + 18, 19, 2.4, 2, 3);
  box(spr, cx + 15, 8, cx + 22, 18, 2);
  lineS(spr, cx + 15, 8, cx + 22, 8, 4);
  lineS(spr, cx + 15, 18, cx + 22, 18, 4);
  discS(spr, cx + 18.5, 13, 2.2, 2.6, 0);
  // Left arm tucked.
  limbS(spr, cx - 6, 19, cx - 11, 26, 2.8, 2, 2);
  const out = finish(spr, seed);
  raw(out, cx + 1, 12, W);
  for (const [x, y] of [[cx + 17, 12], [cx + 18, 13], [cx + 19, 13], [cx + 20, 14]]) raw(out, x, y, V);
  raw(out, cx - 12, 26, V);
  return out;
}

/** Brown Jenkin: small, rat-shaped, wrong, and holding your name in its teeth. */
function makeBrownJenkin(seed: number): Sprite {
  const w = 26;
  const h = 30;
  const spr = blank(w, h);
  const cx = 12;
  // Long naked tail curling up behind.
  strokeCurve(spr, curvePts([[cx - 7, 22], [cx - 12, 18], [cx - 10, 11], [cx - 14, 6]], 6), 2.4, 0.9, 3);
  // Hunched body.
  discS(spr, cx - 2, 20, 8, 6, 3);
  // Pointed snout.
  triS(spr, cx + 2, 17, cx + 4, 23, cx + 12, 22, 3);
  lineS(spr, cx + 6, 21, cx + 11, 22, 2);
  // Big ragged ears.
  triS(spr, cx - 3, 13, cx + 1, 16, cx - 2, 5, 3);
  triS(spr, cx + 2, 13, cx + 5, 16, cx + 6, 7, 2);
  // Small clawed arms.
  limbS(spr, cx + 1, 21, cx + 4, 25, 2, 1.4, 3);
  limbS(spr, cx - 3, 22, cx - 4, 26, 2, 1.4, 3);
  // Feet.
  discS(spr, cx - 5, 26, 3, 1.6, 3);
  discS(spr, cx + 1, 26, 2.6, 1.6, 3);
  const out = finish(spr, seed);
  raw(out, cx + 2, 17, W);
  for (let k = 0; k < 4; k++) raw(out, cx + 6 + k * 1.6, 21 + (k % 2), V);
  raw(out, cx - 9, 14, V);
  return out;
}

/** Azathoth: a blind nucleus at the centre, ringed by a court of pipes and flutes. */
function makeAzathoth(seed: number): Sprite {
  const w = 54;
  const h = 48;
  const spr = blank(w, h);
  const cx = 27;
  // The blind mass: two lobes, not three stacked balls, so the rim stays irregular.
  discS(spr, cx - 3, 30, 14, 10, 3);
  discS(spr, cx + 8, 28, 8, 8, 3);
  // No eyes: only a vertical seam and a slack mouth.
  lineS(spr, cx, 25, cx, 35, 2);
  discS(spr, cx - 1, 37, 3.4, 2, 0);
  // Broken crown of pipes radiating around it: long, short, bent, never a uniform fan.
  const pipeEnds: Array<[number, number]> = [];
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + 0.12 + (i / 10) * (Math.PI - 0.24);
    const x0 = cx + Math.cos(a) * 11;
    const y0 = 28 + Math.sin(a) * 9;
    const len = i % 2 === 0 ? 9 + (i % 3) * 3 : 4 + (i % 4) * 2;
    const bend = i % 3 === 0 ? 0.18 : i % 3 === 1 ? -0.12 : 0;
    const x1 = x0 + Math.cos(a + bend) * len;
    const y1 = y0 + Math.sin(a + bend) * len;
    limbS(spr, x0, y0, x1, y1, 2.6, 1.3, 2);
    discS(spr, x1, y1, 1.8, 1.5, 4);
    discS(spr, (x0 + x1) / 2, (y0 + y1) / 2, 0.9, 0.9, 0);
    pipeEnds.push([x1, y1]);
  }
  // Two skinny attendants at the base.
  for (const side of [-1, 1]) {
    taper(spr, 36, 45, cx + side * 19, cx + side * 20, 5, 4, 2);
    discS(spr, cx + side * 19, 35, 2.4, 2.4, 3);
    lineS(spr, cx + side * 19, 38, cx + side * 13, 34, 2);
  }
  const out = finish(spr, seed);
  for (let i = 0; i < pipeEnds.length; i += 2) raw(out, pipeEnds[i][0], pipeEnds[i][1], V);
  raw(out, cx - 19, 35, W);
  raw(out, cx + 19, 35, V);
  return out;
}

/** Sauron: no body, one lidless eye in a ring of flame above a crown-tower. */
function makeSauron(seed: number): Sprite {
  const w = 42;
  const h = 52;
  const spr = blank(w, h);
  const cx = 21;
  // The eye sits off-axis and the tower leans away from it: a centred, mirrored eye
  // read as a symmetric front portrait, which the art rules forbid. Nothing here is
  // drawn on both sides of a single axis.
  const ex = cx + 2;
  taper(spr, 28, h - 2, cx + 1, cx - 2, 14, 22, 2);
  // Uneven crown points: three on one side, two on the other, at different heights.
  const spikes: Array<[number, number, number]> = [
    [12, 34, 16], [17, 30, 15], [25, 32, 13], [30, 28, 17], [34, 33, 14],
  ];
  for (const [sx, sy, ty] of spikes) triS(spr, sx - 3, sy, sx + 3, sy, sx + 1, ty, 2);
  // The great eye, high and to the right.
  discS(spr, ex, 19, 10, 7.5, 3);
  ring(spr, ex, 19, 10.5, 8, 1.8, 4);
  lineS(spr, ex - 8, 19, ex, 12, 4);
  lineS(spr, ex, 12, ex + 8, 19, 4);
  lineS(spr, ex - 8, 19, ex - 1, 26, 3);
  lineS(spr, ex + 1, 26, ex + 8, 19, 3);
  discS(spr, ex + 1, 19, 2.4, 6, 0);
  // Flame crown only over the upper arc, with uneven lengths — not a full halo.
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + 0.45 + (i / 6) * (Math.PI - 0.9);
    const x0 = ex + Math.cos(a) * 10;
    const y0 = 19 + Math.sin(a) * 7.5;
    const x1 = ex + Math.cos(a) * (14 + (i % 4) * 2);
    const y1 = 19 + Math.sin(a) * (12 + (i % 3) * 3);
    triS(spr, x0 - 2, y0 + 1, x0 + 2, y0 + 1, x1, y1, 3);
  }
  // Black rain / smoke columns, uneven spacing and tilt.
  for (const [rx, ry, tilt] of [[4, 36, -2], [11, 40, 2], [20, 37, -1], [29, 41, 2], [37, 38, -2]]) {
    lineS(spr, rx, h - 6, rx + tilt, ry, 1);
  }
  const out = finish(spr, seed);
  for (let y = 15; y <= 23; y++) raw(out, ex + (y % 2), y, y % 3 === 0 ? W : E);
  raw(out, ex, 19, E);
  raw(out, ex + 2, 19, E);
  raw(out, ex - 3, 18, E);
  raw(out, ex + 3, 21, E);
  return out;
}

/** Ungoliant: a bulbous spider with crooked high knees and too many eyes. */
function makeSpider(seed: number): Sprite {
  const w = 52;
  const h = 46;
  const spr = blank(w, h);
  const cx = 27;
  // Bulbous abdomen behind and above.
  discS(spr, cx - 4, 14, 13, 11, 3);
  // Cephalothorax lower right.
  discS(spr, cx + 8, 26, 8, 7, 3);
  // Eight legs, four a side, crooked at the high knee.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const rootX = cx + side * (4 + k * 2.5);
      const rootY = 24 + k * 2;
      const kneeX = rootX + side * (6 + k * 1.5);
      const kneeY = 10 + k * 4;
      const footX = kneeX + side * (2 + k);
      const footY = 34 + k * 2;
      limbS(spr, rootX, rootY, kneeX, kneeY, 4, 2.4, 3);
      limbS(spr, kneeX, kneeY, footX, footY, 2.4, 0.9, 2);
      discS(spr, kneeX, kneeY, 1.8, 1.8, 3);
    }
  }
  lineS(spr, cx - 6, 25, cx - 9, 40, 1.4);
  for (const [x0, y0, x1, y1] of [[2, 6, 16, 20], [50, 4, 36, 18], [4, 32, 20, 28]] as const) {
    lineS(spr, x0, y0, x1, y1, 1);
  }
  for (const dx of [-2, 2]) triS(spr, cx + 12 + dx - 1, 29, cx + 12 + dx + 1, 29, cx + 12 + dx, 35, 4);
  const out = finish(spr, seed);
  const eyes: Array<[number, number, number]> = [
    [cx + 6, 24, W], [cx + 8, 23, W], [cx + 10, 25, V], [cx + 7, 27, W], [cx + 11, 23, V],
  ];
  for (const [x, y, c] of eyes) raw(out, x, y, c);
  raw(out, cx + 12, 31, R);
  raw(out, cx + 13, 32, R);
  return out;
}

/** Glaurung: the wingless dragon, a long S-coil with the head raised. */
function makeDragon(seed: number): Sprite {
  const w = 48;
  const h = 50;
  const spr = blank(w, h);
  const spine = curvePts(
    [[6, 44], [16, 40], [30, 43], [40, 36], [36, 27], [24, 24], [18, 30], [26, 34], [36, 30], [40, 20], [34, 12], [26, 10]],
    8,
  );
  strokeCurve(spr, spine, 11, 5, 3);
  strokeCurve(spr, curvePts([[6, 44], [2, 47]], 4), 5, 1, 2);
  // Blade tip on the tail breaks the coil outline.
  triS(spr, 3, 44, 8, 41, 0, 49, 2);
  // Head raised at the upper right, snout pointing left/up.
  discS(spr, 26, 9, 6.5, 5.5, 3);
  taper(spr, 6, 10, 22, 13, 8, 5, 3);
  triS(spr, 10, 10, 20, 12, 14, 16, 2);
  lineS(spr, 12, 11, 18, 12, 3);
  for (let k = 0; k < 4; k++) triS(spr, 13 + k * 2, 11, 15 + k * 2, 12, 14 + k * 2, 14, 4);
  strokeCurve(spr, curvePts([[28, 5], [34, 1], [39, 3]], 5), 3, 0.8, 3);
  strokeCurve(spr, curvePts([[30, 8], [37, 6], [41, 8]], 5), 2.6, 0.8, 2);
  // Small forelegs, clutching.
  limbS(spr, 28, 22, 25, 30, 4, 2, 3);
  limbS(spr, 25, 30, 22, 33, 2, 1.2, 3);
  for (let k = -1; k <= 1; k++) lineS(spr, 22, 33, 21 + k * 2, 37, 3);
  limbS(spr, 34, 22, 38, 29, 3.4, 1.8, 3);
  for (let k = -1; k <= 1; k++) lineS(spr, 38, 29, 37 + k * 2, 33, 3);
  // Dorsal spines along the back: denser and taller so the coil is not a smooth worm.
  for (let i = 14; i < spine.length; i += 6) {
    const p = spine[i];
    const tall = 6 + (i % 12 === 0 ? 3 : 0);
    triS(spr, p[0] - 2.4, p[1] - 4, p[0] + 2.4, p[1] - 4, p[0] + 1, p[1] - tall, 2);
  }
  const out = finish(spr, seed);
  raw(out, 24, 8, W);
  raw(out, 25, 8, E);
  raw(out, 16, 8, E);
  raw(out, 18, 8, E);
  for (const [x, y] of [[16, 39], [24, 41], [32, 39], [38, 34]]) raw(out, x, y, V);
  return out;
}

/* -------------------- extra builders: Circles VII-VIII -------------------- */

/** The Red Death: a tall narrow shrouded figure with a mask and a long trailing hem. */
function makeReaper(seed: number): Sprite {
  const w = 34;
  const h = 58;
  const spr = blank(w, h);
  const cx = 17;
  // Tall narrow shroud, leaning forward, trailing back rather than flaring.
  taper(spr, 14, 48, cx, cx - 1, 10, 13, 3);
  strokeCurve(spr, curvePts([[cx - 5, 48], [cx - 12, 54], [cx - 17, 55]], 5), 6, 1.5, 2);
  for (let x = cx - 8; x <= cx + 4; x++) {
    const cut = 1 + Math.floor(rand2(x, 5, seed) * 4);
    for (let k = 0; k < cut; k++) clear(spr, x, 48 - k);
  }
  lineS(spr, cx - 3, 26, cx - 4, 46, 2);
  lineS(spr, cx + 2, 28, cx + 2, 45, 2);
  // Tall pointed cowl and a pale mask-like wedge inside it.
  discS(spr, cx, 12, 4.4, 5, 3);
  triS(spr, cx - 4, 9, cx + 4, 9, cx + 1, 0, 2);
  discS(spr, cx + 1, 13, 3, 3.8, 2);
  // One arm extended forward with a long skeletal hand, one hanging.
  limbS(spr, cx - 4, 22, cx - 10, 28, 3.4, 2.2, 3);
  limbS(spr, cx - 10, 28, cx - 13, 26, 2.4, 2, 3);
  for (let k = -1; k <= 1; k++) lineS(spr, cx - 13, 26, cx - 15, 23 + k * 2, 2);
  limbS(spr, cx + 4, 22, cx + 7, 34, 3.4, 2.2, 3);
  const out = finish(spr, seed);
  raw(out, cx + 1, 13, W);
  raw(out, cx + 2, 13, V);
  // Four single specks, not a cluster of eight.
  raw(out, cx - 5, 45, R);
  raw(out, cx + 1, 46, R);
  raw(out, cx - 10, 53, R);
  raw(out, cx, 20, R);
  raw(out, cx - 14, 24, V);
  return out;
}

/** Prince Prospero: masked, caped, dancing with a dagger. */
function makeProspero(seed: number): Sprite {
  const w = 38;
  const h = 54;
  const spr = blank(w, h);
  const cx = 18;
  // Wide masquerade cape, heavier on one side.
  triS(spr, cx - 8, 18, cx - 17, 49, cx + 1, 44, 2);
  triS(spr, cx + 8, 18, cx + 16, 48, cx, 44, 2);
  taper(spr, 17, 38, cx, cx + 1, 11, 9, 3);
  limbS(spr, cx - 1, 36, cx - 6, 51, 4.4, 2.6, 3);
  limbS(spr, cx + 3, 36, cx + 8, 50, 4.4, 2.6, 3);
  triS(spr, cx - 9, 51, cx - 3, 51, cx - 10, 53, 2);
  triS(spr, cx + 6, 50, cx + 12, 50, cx + 14, 52, 2);
  // Raised arm with the dagger, other hand open.
  limbS(spr, cx + 6, 20, cx + 12, 14, 3.6, 2.6, 3);
  limbS(spr, cx + 12, 14, cx + 15, 9, 2.6, 2, 3);
  lineS(spr, cx + 15, 9, cx + 17, 1, 2);
  lineS(spr, cx + 13, 10, cx + 18, 8, 2);
  limbS(spr, cx - 6, 20, cx - 12, 27, 3.4, 2.4, 3);
  discS(spr, cx - 13, 28, 2.2, 2.4, 3);
  // High collar and feather.
  lineS(spr, cx - 6, 14, cx - 3, 19, 4);
  lineS(spr, cx + 6, 14, cx + 3, 19, 4);
  strokeCurve(spr, curvePts([[cx + 3, 7], [cx + 9, 3], [cx + 11, 6]], 4), 2.4, 1, 3);
  // Head and half-mask.
  discS(spr, cx, 12, 4.2, 4.6, 3);
  discS(spr, cx, 11, 4.6, 2.4, 4);
  const out = finish(spr, seed);
  for (const [x, y] of [
    [cx - 4, 10], [cx - 3, 9], [cx - 2, 9], [cx - 1, 9], [cx, 9], [cx + 1, 9], [cx + 2, 9], [cx + 3, 10],
  ]) {
    raw(out, x, y, V);
  }
  raw(out, cx - 2, 11, W);
  raw(out, cx + 2, 11, VOID);
  raw(out, cx + 17, 3, R);
  raw(out, cx + 16, 5, R);
  raw(out, cx - 13, 27, R);
  raw(out, cx + 17, 1, W);
  return out;
}

/** The Ebony Clock: a grandfather clock with the hands at midnight. */
function makeClock(seed: number): Sprite {
  const w = 30;
  const h = 58;
  const spr = blank(w, h);
  const cx = 15;
  // Plinth with feet.
  box(spr, cx - 11, h - 6, cx + 11, h - 2, 3);
  box(spr, cx - 12, h - 5, cx - 7, h - 1, 2);
  box(spr, cx + 7, h - 5, cx + 12, h - 1, 2);
  // Ebony case.
  taper(spr, 20, h - 7, cx, cx, 15, 20, 2);
  box(spr, cx - 12, 2, cx + 12, 20, 2);
  // Pediment and finials.
  triS(spr, cx - 13, 4, cx + 13, 4, cx, 0, 3);
  lineS(spr, cx - 12, 3, cx - 12, 0, 4);
  lineS(spr, cx + 12, 3, cx + 12, 0, 4);
  // Dial.
  ring(spr, cx, 11, 8.5, 8.5, 1.8, 4);
  discS(spr, cx, 11, 6.5, 6.5, 1);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    put(spr, cx + Math.cos(a) * 5, 11 + Math.sin(a) * 5, 3);
  }
  // Hands at midnight.
  lineS(spr, cx, 11, cx, 5, 4);
  lineS(spr, cx, 11, cx - 4, 11, 4);
  discS(spr, cx, 11, 1.4, 1.4, 5);
  // Waist window with the pendulum.
  box(spr, cx - 5, 27, cx + 5, 45, 1);
  lineS(spr, cx, 27, cx + 1, 40, 4);
  discS(spr, cx + 1, 41, 3, 3, 4);
  // Case trim.
  lineS(spr, cx - 7, 21, cx - 8, 50, 3);
  lineS(spr, cx + 7, 21, cx + 8, 50, 3);
  const out = finish(spr, seed);
  for (let k = 0; k < 12; k += 3) {
    const a = (k / 12) * Math.PI * 2;
    raw(out, cx + Math.cos(a) * 5, 11 + Math.sin(a) * 5, V);
  }
  raw(out, cx - 1, 8, W);
  raw(out, cx, 5, R);
  raw(out, cx, 6, R);
  return out;
}

/** The Tell-Tale Heart: an anatomical heart on the floorboards, still beating. */
function makeHeart(seed: number): Sprite {
  const w = 36;
  const h = 38;
  const spr = blank(w, h);
  const cx = 18;
  // A small dark stain under it instead of a full floorboard mat, which read as a bag.
  for (let x = 4; x < 32; x += 5) lineS(spr, x, 34, x + 2, 34, 1);
  // Two asymmetrical ventricles with pointed auricles at the top.
  discS(spr, cx - 4, 23, 9, 10, 3);
  discS(spr, cx + 5, 22, 7.6, 9.4, 3);
  triS(spr, cx - 11, 18, cx - 4, 15, cx - 8, 25, 3);
  triS(spr, cx + 6, 15, cx + 12, 19, cx + 10, 26, 3);
  triS(spr, cx - 11, 27, cx + 3, 31, cx - 6, 34, 3);
  // Aorta, pulmonary artery, vena cava (two short stubs, not a handle).
  strokeCurve(spr, curvePts([[cx - 1, 13], [cx - 2, 8], [cx + 3, 6]], 5), 4.4, 3.2, 3);
  strokeCurve(spr, curvePts([[cx + 4, 14], [cx + 8, 10], [cx + 11, 12]], 5), 3, 2, 2);
  strokeCurve(spr, curvePts([[cx + 9, 15], [cx + 12, 21], [cx + 10, 27]], 5), 3, 2, 2);
  // Coronary arteries.
  strokeCurve(spr, curvePts([[cx, 14], [cx - 2, 22], [cx - 7, 29]], 5), 1.8, 1, 4);
  strokeCurve(spr, curvePts([[cx - 2, 22], [cx + 4, 26], [cx + 7, 31]], 5), 1.6, 1, 4);
  // Severed tubes weeping onto the boards.
  lineS(spr, cx - 8, 30, cx - 9, 36, 2);
  lineS(spr, cx + 12, 29, cx + 13, 35, 2);
  const out = finish(spr, seed);
  for (const [x, y] of [
    [cx - 4, 20], [cx - 3, 21], [cx + 4, 18], [cx + 5, 19], [cx - 7, 26],
    [cx + 2, 27], [cx - 9, 34], [cx + 13, 34], [cx + 13, 36],
  ]) {
    raw(out, x, y, R);
  }
  raw(out, cx - 2, 20, W);
  raw(out, cx - 1, 20, V);
  return out;
}

/** Hop-Frog: a hunched jester with bells, a grin, and a chain. */
function makeJester(seed: number): Sprite {
  const w = 32;
  const h = 48;
  const spr = blank(w, h);
  const cx = 16;
  // Crooked legs.
  limbS(spr, cx - 2, 31, cx - 7, 43, 4.4, 2.4, 3);
  limbS(spr, cx - 7, 43, cx - 5, 46, 2.4, 2, 3);
  limbS(spr, cx + 2, 31, cx + 6, 42, 4.4, 2.4, 3);
  limbS(spr, cx + 6, 42, cx + 10, 45, 2.4, 2, 3);
  triS(spr, cx - 8, 46, cx - 2, 46, cx - 8, 47, 2);
  triS(spr, cx + 8, 45, cx + 14, 44, cx + 12, 47, 2);
  // Hunched little torso with a pointed tunic skirt.
  discS(spr, cx, 24, 7, 8, 3);
  for (const dx of [-6, -2, 2, 6]) triS(spr, cx + dx - 2, 29, cx + dx + 2, 29, cx + dx, 35, 2);
  // Raised arm with the chain, the other at his side.
  limbS(spr, cx + 6, 20, cx + 12, 13, 3.4, 2.4, 3);
  discS(spr, cx + 13, 12, 2.2, 2.2, 3);
  strokeCurve(spr, curvePts([[cx + 13, 12], [cx + 18, 18], [cx + 16, 26], [cx + 20, 32]], 6), 2.4, 1, 3);
  for (let k = 0; k < 5; k++) discS(spr, cx + 15 + (k % 2) * 3, 15 + k * 4, 1.4, 1.4, 4);
  limbS(spr, cx - 6, 21, cx - 8, 29, 3.2, 2.2, 3);
  // Cap with three floppy points and bells.
  discS(spr, cx, 12, 4.4, 4.8, 3);
  strokeCurve(spr, curvePts([[cx - 2, 8], [cx - 6, 3], [cx - 9, 5]], 5), 2.6, 1, 3);
  strokeCurve(spr, curvePts([[cx, 8], [cx + 1, 2], [cx + 4, 1]], 5), 2.6, 1, 3);
  strokeCurve(spr, curvePts([[cx + 2, 8], [cx + 7, 5], [cx + 9, 8]], 5), 2.6, 1, 3);
  lineS(spr, cx - 1, 15, cx + 2, 15, 2);
  const out = finish(spr, seed);
  raw(out, cx - 1, 12, W);
  raw(out, cx - 9, 5, 11);
  raw(out, cx + 4, 1, 11);
  raw(out, cx + 9, 8, 11);
  raw(out, cx, 15, R);
  raw(out, cx + 1, 15, R);
  return out;
}

/** The Imp of the Perverse: a small horned thing pointing down at your hand. */
function makeImp(seed: number): Sprite {
  const w = 28;
  const h = 42;
  const spr = blank(w, h);
  const cx = 13;
  strokeCurve(spr, curvePts([[cx - 4, 24], [cx - 10, 28], [cx - 12, 20], [cx - 8, 14]], 6), 2.4, 0.9, 3);
  triS(spr, cx - 10, 12, cx - 5, 14, cx - 9, 9, 2);
  discS(spr, cx, 21, 6, 7, 3);
  limbS(spr, cx - 3, 25, cx - 6, 33, 3.4, 2, 3);
  limbS(spr, cx - 6, 33, cx - 4, 38, 2, 1.4, 3);
  limbS(spr, cx + 3, 25, cx + 7, 32, 3.4, 2, 3);
  limbS(spr, cx + 7, 32, cx + 6, 37, 2, 1.4, 3);
  // The long arm pointing down.
  limbS(spr, cx + 4, 17, cx + 10, 22, 3, 2, 3);
  limbS(spr, cx + 10, 22, cx + 12, 31, 2.4, 1.8, 3);
  limbS(spr, cx + 12, 31, cx + 13, 37, 1.8, 1, 3);
  limbS(spr, cx - 4, 18, cx - 7, 25, 3, 2, 2);
  // Head with horns and ears.
  discS(spr, cx + 1, 11, 4.4, 4.6, 3);
  for (const side of [-1, 1]) {
    limbS(spr, cx + 1 + side * 3, 8, cx + 1 + side * 5, 3, 2, 1, 3);
    limbS(spr, cx + 1 + side * 5, 3, cx + 1 + side * 6, 1, 1, 0.8, 3);
    triS(spr, cx + 1 + side * 4, 11, cx + 1 + side * 4, 14, cx + 1 + side * 7, 12, 2);
  }
  const out = finish(spr, seed);
  raw(out, cx, 10, W);
  raw(out, cx + 3, 10, 5);
  raw(out, cx + 1, 13, R);
  raw(out, cx + 13, 38, W);
  return out;
}

/** Quasimodo: a hunchback hauling a bell rope, the bell hanging above him. */
function makeHunchback(seed: number): Sprite {
  const w = 40;
  const h = 54;
  const spr = blank(w, h);
  const cx = 19;
  // The great misshapen hump rising over the left shoulder.
  discS(spr, cx - 4, 19, 11.5, 12, 3);
  discS(spr, cx - 8, 13, 6.5, 6, 3);
  // Hunched torso.
  taper(spr, 24, 47, cx + 1, cx, 20, 15, 3);
  for (let x = cx - 8; x <= cx + 8; x++) {
    const cut = 1 + Math.floor(rand2(x, 6, seed) * 4);
    for (let k = 0; k < cut; k++) clear(spr, x, 47 - k);
  }
  // Twisted legs, one shorter.
  limbS(spr, cx - 4, 41, cx - 7, 50, 5, 3.4, 2);
  limbS(spr, cx + 5, 42, cx + 8, 49, 5, 3.4, 2);
  discS(spr, cx - 9, 51, 4, 2, 3);
  discS(spr, cx + 10, 50, 4, 2, 3);
  // Head slung low in front, right of the hump.
  discS(spr, cx + 6, 22, 4.8, 4.4, 3);
  lineS(spr, cx + 3, 18, cx + 10, 19, 2);
  triS(spr, cx + 3, 25, cx + 9, 25, cx + 5, 29, 3);
  // Arm reaching up to the bell rope, the other hanging heavy.
  limbS(spr, cx + 7, 29, cx + 14, 23, 4, 2.6, 3);
  limbS(spr, cx + 14, 23, cx + 17, 14, 2.6, 2, 3);
  discS(spr, cx + 17, 13, 2, 2, 3);
  limbS(spr, cx - 2, 28, cx + 1, 39, 3.6, 2.4, 3);
  discS(spr, cx + 2, 41, 2.4, 2.6, 3);
  // Rope up to the bell in the top-right corner.
  lineS(spr, cx + 17, 12, cx + 18, 4, 2);
  triS(spr, cx + 12, 6, cx + 24, 6, cx + 18, 1, 3);
  discS(spr, cx + 18, 5, 6, 2, 3);
  discS(spr, cx + 18, 8, 1.6, 1.6, 4);
  const out = finish(spr, seed);
  raw(out, cx + 5, 21, W);
  raw(out, cx + 8, 22, 5);
  raw(out, cx + 13, 8, V);
  raw(out, cx + 16, 9, V);
  raw(out, cx + 20, 9, V);
  return out;
}

/** Claude Frollo: hooded cleric with an open book and a quill writing on the air. */
function makeCleric(seed: number): Sprite {
  const w = 36;
  const h = 54;
  const spr = blank(w, h);
  const cx = 17;
  // Long narrow cassock, straight not bell.
  taper(spr, 16, 48, cx, cx + 1, 10, 13, 3);
  for (let x = cx - 6; x <= cx + 7; x++) {
    const cut = 1 + Math.floor(rand2(x, 7, seed) * 3);
    for (let k = 0; k < cut; k++) clear(spr, x, 48 - k);
  }
  for (let k = -1; k <= 1; k++) lineS(spr, cx + k * 3, 26, cx + k * 4, 46, 2);
  // Pointed cowl and shoulders.
  discS(spr, cx, 22, 8, 4, 3);
  discS(spr, cx, 11, 4.6, 5.2, 3);
  triS(spr, cx - 5, 9, cx + 5, 9, cx, 0, 2);
  discS(spr, cx, 12, 3.2, 4, 2);
  // Left arm holds an open book.
  limbS(spr, cx - 6, 22, cx - 11, 30, 3.4, 2.4, 3);
  box(spr, cx - 17, 28, cx - 5, 38, 2);
  lineS(spr, cx - 11, 28, cx - 11, 38, 3);
  box(spr, cx - 16, 30, cx - 12, 36, 5);
  box(spr, cx - 10, 30, cx - 6, 36, 5);
  for (let k = 0; k < 3; k++) {
    lineS(spr, cx - 15, 32 + k * 2, cx - 13, 32 + k * 2, 2);
    lineS(spr, cx - 9, 32 + k * 2, cx - 7, 32 + k * 2, 2);
  }
  // Right arm raised, writing on the air with a quill.
  limbS(spr, cx + 6, 22, cx + 12, 18, 3.4, 2.4, 3);
  limbS(spr, cx + 12, 18, cx + 15, 13, 2.4, 2, 3);
  strokeCurve(spr, curvePts([[cx + 15, 13], [cx + 18, 8], [cx + 17, 3]], 5), 2.4, 0.8, 3);
  lineS(spr, cx + 20, 5, cx + 22, 2, 3);
  lineS(spr, cx + 19, 8, cx + 23, 5, 3);
  const out = finish(spr, seed);
  raw(out, cx + 1, 11, W);
  for (const [x, y] of [
    [cx - 15, 30], [cx - 14, 31], [cx - 13, 30], [cx - 9, 30], [cx - 8, 31], [cx - 7, 30],
    [cx - 14, 36], [cx - 8, 36],
  ]) {
    raw(out, x, y, V);
  }
  raw(out, cx + 17, 4, V);
  return out;
}

/** The Gargoyle Choir: three hunched stone gargoyles perched on a parapet. */
function makeGargoyles(seed: number): Sprite {
  const w = 50;
  const h = 42;
  const spr = blank(w, h);
  // A broken parapet: one pier under each gargoyle with gaps between, not a solid slab
  // across the whole width (which made the choir one rectangular mass).
  const specs: Array<{ x: number; dir: number; h: number }> = [
    { x: 10, dir: -1, h: 0 },
    { x: 25, dir: 1, h: 3 },
    { x: 40, dir: -1, h: 1 },
  ];
  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const bx = sp.x;
    const by = 20 - sp.h;
    box(spr, bx - 7, 33, bx + 7, 37, 3);
    lineS(spr, bx - 6, 35, bx - 1, 35, 2);
    box(spr, bx - 5, 38, bx + 5, 41, 2);
    if (i < specs.length - 1) lineS(spr, bx + 8, 40, specs[i + 1].x - 8, 40, 1);
    batWing(spr, bx - sp.dir, by + 2, -sp.dir, 8, 11, 2, seed + i * 5, true);
    batWing(spr, bx + sp.dir, by, sp.dir, 7, 10, 2, seed + i * 5 + 2, true);
    discS(spr, bx, by + 5, 5, 6, 3);
    discS(spr, bx + sp.dir * 2, by + 11, 4.6, 3.4, 3);
    discS(spr, bx + sp.dir * 3, by - 2, 3.8, 3.6, 3);
    limbS(spr, bx + sp.dir * 2, by - 4, bx + sp.dir * 5, by - 8, 2, 1, 3);
    limbS(spr, bx + sp.dir * 4, by - 4, bx + sp.dir * 7, by - 7, 2, 1, 3);
    triS(spr, bx + sp.dir * 4, by, bx + sp.dir * 8, by + 1, bx + sp.dir * 6, by + 3 + (i % 2), 3);
    limbS(spr, bx + sp.dir * 3, by + 7, bx + sp.dir * 4, 32, 2.4, 2, 3);
    strokeCurve(spr, curvePts([[bx - sp.dir * 4, by + 10], [bx - sp.dir * 8, by + 8], [bx - sp.dir * 8, by + 2]], 4), 2.4, 1, 2);
    if (i === 1) discS(spr, bx, 36, 2.4, 2, 0);
  }
  const out = finish(spr, seed);
  for (const sp of specs) raw(out, sp.x + sp.dir * 4, 20 - sp.h - 2, W);
  raw(out, 25, 39, V);
  raw(out, 26, 40, V);
  return out;
}

/** Jehan Frollo: a lean, grinning youth with a soft cap and a knife behind his back. */
function makeRogue(seed: number): Sprite {
  const w = 32;
  const h = 50;
  const spr = blank(w, h);
  const cx = 15;
  // Short half-cloak over the left shoulder.
  triS(spr, cx - 6, 17, cx - 13, 38, cx - 1, 34, 2);
  // Lean torso and hose legs, slouched on one hip.
  taper(spr, 17, 32, cx, cx + 1, 10, 8, 3);
  limbS(spr, cx - 2, 31, cx - 6, 46, 4.2, 2.6, 3);
  limbS(spr, cx - 6, 46, cx - 8, 48, 2.6, 2.4, 3);
  limbS(spr, cx + 3, 31, cx + 6, 45, 4.2, 2.6, 3);
  limbS(spr, cx + 6, 45, cx + 10, 47, 2.6,2.4, 3);
  // Soft cap with a feather.
  discS(spr, cx, 11, 4.2, 4.6, 3);
  discS(spr, cx, 7, 6.4, 2.4, 3);
  strokeCurve(spr, curvePts([[cx + 3, 6], [cx + 8, 2], [cx + 11, 4]], 4), 2.4, 0.8, 3);
  // Arm behind the back with the knife.
  limbS(spr, cx - 5, 20, cx - 10, 27, 3.2, 2.2, 3);
  limbS(spr, cx - 10, 27, cx - 8, 34, 2.2, 1.8, 3);
  lineS(spr, cx - 8, 34, cx - 11, 42, 2);
  // Other arm half raised.
  limbS(spr, cx + 5, 20, cx + 11, 24, 3.2, 2.2, 3);
  limbS(spr, cx + 11, 24, cx + 12, 19, 2.2, 1.8, 3);
  // Noose loop at the belt.
  ring(spr, cx + 5, 33, 2.4, 2.4, 1, 3);
  lineS(spr, cx - 5, 15, cx - 2, 19, 4);
  lineS(spr, cx + 5, 15, cx + 2, 19, 4);
  const out = finish(spr, seed);
  raw(out, cx, 11, W);
  raw(out, cx, 14, R);
  raw(out, cx + 1, 14, R);
  raw(out, cx - 11, 41, R);
  raw(out, cx + 7, 4, V);
  raw(out, cx - 9, 37, V);
  return out;
}

/* ----------------------- extra builders: Circle IX ------------------------ */

/** The Three Faces: one body, three heads — red, between red and yellow, black with a mirror. */
function makeThreeFaces(seed: number): Sprite {
  const w = 48;
  const h = 54;
  const spr = blank(w, h);
  const cx = 24;
  // Massive shoulders and chest, sunk into the ice.
  discS(spr, cx, 41, 20, 9, 3);
  taper(spr, 28, 48, cx, cx, 26, 30, 3);
  for (let i = 0; i < 6; i++) {
    const x = 3 + i * 8;
    triS(spr, x - 4, 53, x + 4, 53, x + (i % 2 ? 2 : -1), 44 + (i % 3) * 2, 2);
  }
  const heads: Array<{ x: number; y: number; r: number; tilt: number }> = [
    { x: cx - 13, y: 19, r: 5.2, tilt: -1 },
    { x: cx + 1, y: 14, r: 5.8, tilt: 0 },
    { x: cx + 14, y: 20, r: 5.2, tilt: 1 },
  ];
  for (const hd of heads) {
    taper(spr, hd.y + hd.r - 1, 36, hd.x, cx + (hd.x - cx) * 0.35, 6, 9, 3);
    discS(spr, hd.x, hd.y, hd.r + 0.6, hd.r + 0.8, 3);
    triS(spr, hd.x - hd.r * 0.6, hd.y + hd.r * 0.3, hd.x + hd.r * 0.6, hd.y + hd.r * 0.3, hd.x + hd.tilt * 2, hd.y + hd.r + 2.4, 3);
  }
  // Left thorned crown, middle plume, right bare.
  for (let k = 0; k < 3; k++) {
    triS(spr, cx - 17 + k * 3, 15, cx - 14 + k * 3, 16, cx - 16 + k * 3, 7 + (k % 2) * 2, 2);
    limbS(spr, cx - 1 + k * 3, 9, cx - 2 + k * 4, 2 + (k % 2), 2, 1, 3);
  }
  // The black face's hand raising a mirror.
  limbS(spr, cx + 18, 34, cx + 19, 27, 3.4, 2.4, 3);
  discS(spr, cx + 19, 18, 3.4, 4.4, 4);
  ring(spr, cx + 19, 18, 3.4, 4.4, 1, 5);
  limbS(spr, cx + 19, 21, cx + 18, 27, 2.4, 2, 3);
  const out = finish(spr, seed);
  raw(out, cx - 15, 18, W);
  raw(out, cx - 14, 18, W);
  raw(out, cx, 13, W);
  raw(out, cx + 1, 13, V);
  raw(out, cx - 15, 23, V);
  raw(out, cx - 13, 23, V);
  raw(out, cx, 19, V);
  raw(out, cx + 2, 19, V);
  raw(out, cx + 14, 24, VOID);
  // Red face.
  for (const [x, y] of [[cx - 16, 15], [cx - 13, 14], [cx - 17, 20], [cx - 12, 21]]) raw(out, x, y, R);
  // Face between red and the third hue: ice 55 so the bestiary's base LUT never shows
  // a warm gold 59 here; Circle IX's cold remap leaves ice as ice.
  for (const [x, y] of [[cx, 10], [cx + 3, 10], [cx - 2, 16], [cx + 4, 17], [cx + 1, 9]]) raw(out, x, y, I);
  // Mirror glints.
  raw(out, cx + 17, 15, V);
  raw(out, cx + 17, 16, W);
  raw(out, cx + 21, 17, V);
  return out;
}

/** The Previous Nameless: half-eaten, leaning out of the ice, the bite marks match yours. */
function makePilgrim(seed: number): Sprite {
  const w = 32;
  const h = 54;
  const spr = blank(w, h);
  const cx = 15;
  // Torso leaning forward out of the ice.
  taper(spr, 14, 44, cx + 1, cx, 11, 13, 3);
  for (let x = cx - 6; x <= cx + 7; x++) {
    const cut = 1 + Math.floor(rand2(x, 8, seed) * 4);
    for (let k = 0; k < cut; k++) clear(spr, x, 44 - k);
  }
  // One arm reaching down, one hanging with a missing finger.
  limbS(spr, cx - 5, 21, cx - 11, 30, 3.6, 2.4, 3);
  limbS(spr, cx - 11, 30, cx - 12, 39, 2.4, 1.8, 3);
  for (let k = -1; k <= 1; k++) lineS(spr, cx - 12, 39, cx - 13 + k, 43, 2);
  limbS(spr, cx + 6, 21, cx + 10, 31, 3.6, 2.4, 3);
  limbS(spr, cx + 10, 31, cx + 9, 39, 2.4, 1.8, 3);
  // Head, mostly eaten away on one side.
  discS(spr, cx, 12, 4.4, 5, 3);
  clear(spr, cx + 4, 10);
  clear(spr, cx + 4, 11);
  clear(spr, cx + 5, 12);
  clear(spr, cx - 4, 9);
  clear(spr, cx - 5, 13);
  clear(spr, cx - 3, 7);
  // Bite marks: chunks missing from shoulder, ribs, hip, hand.
  clearDisc(spr, cx - 6, 22, 3, 2.6);
  clearDisc(spr, cx + 4, 27, 3.4, 3);
  clearDisc(spr, cx - 2, 36, 3, 2.4);
  clearDisc(spr, cx + 8, 38, 2.6, 2.4);
  // Ice around the feet.
  for (let i = 0; i < 5; i++) {
    const x = 2 + i * 7;
    triS(spr, x - 4, 53, x + 4, 53, x + (i % 2 ? 2 : -1), 46 + (i % 3) * 2, 2);
  }
  const out = finish(spr, seed);
  raw(out, cx - 1, 12, W);
  // Three specks of blood, one per wound edge.
  for (const [x, y] of [[cx - 8, 23], [cx + 2, 28], [cx - 3, 37]]) {
    raw(out, x, y, R);
  }
  raw(out, 6, 49, I);
  raw(out, 21, 50, I);
  raw(out, 27, 48, I);
  return out;
}

/* ---------------------- Circle I replacements (P1-1) ---------------------- */

/** Charon: a leaning ferryman in a cowled cloak, pole and gold lantern, low hull. */
function makeCharon(): Sprite {
  const w = 36;
  const h = 60;
  const spr = blank(w, h);

  // The pole: one continuous leaning shaft, planted past the gunwale.
  limbS(spr, 30, 2, 33, 54, 2, 2.6, 2);
  // Small crook at the top, so the pole is a ferryman's pole and not a spear.
  lineS(spr, 30, 2, 28, 2, 2);
  put(spr, 28, 3, 2);

  // Cowl and cloak authored as spans: narrow hood with a forward peak, shoulders wide
  // and hunched away from the pole, cloak falling almost to the gunwale.
  const CLOAK: Array<[number, number, number]> = [
    [4, 15, 17], [5, 13, 18], [6, 12, 19], [7, 11, 20], [8, 10, 20], [9, 10, 21],
    [10, 9, 21], [11, 9, 21], [12, 9, 21], [13, 9, 21], [14, 9, 22], [15, 8, 23],
    [16, 8, 23], [17, 8, 24], [18, 8, 24], [19, 8, 23], [20, 8, 23], [21, 8, 23],
    [22, 8, 22], [23, 9, 22], [24, 9, 22], [25, 9, 21], [26, 9, 21], [27, 9, 21],
    [28, 9, 21], [29, 9, 21], [30, 9, 20], [31, 9, 20], [32, 8, 20], [33, 8, 20],
    [34, 8, 20], [35, 8, 20], [36, 8, 20], [37, 7, 20], [38, 7, 20], [39, 7, 20],
    [40, 7, 20], [41, 7, 20], [42, 6, 20], [43, 6, 20], [44, 6, 20], [45, 6, 20],
    [46, 6, 19], [47, 6, 19], [48, 7, 18],
  ];
  for (const [y, l, r] of CLOAK) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 3;
      if (d < 2) f = 5;
      else if (d < 4) f = 4;
      if (dr < 1) f = 0;
      else if (dr < 4) f = 2;
      put(spr, x, y, f);
    }
  }
  // Cowl opening: hollow, slightly pointed at the brow, one eye inside.
  const COWL: Array<[number, number, number]> = [
    [8, 13, 16], [9, 12, 17], [10, 11, 17], [11, 11, 17], [12, 11, 17], [13, 12, 16],
  ];
  for (const [y, l, r] of COWL) for (let x = l; x <= r; x++) spr.px[y * w + x] = 1;

  // Broken folds down the cloak: near-black cut with a one-pixel lit lip.
  crease(spr, [[13, 16], [12, 25], [13, 34], [11, 44]], 0, 5, 11);
  crease(spr, [[19, 18], [20, 27], [19, 36], [20, 45]], 0, 4, 13);
  crease(spr, [[16, 24], [15, 33], [16, 42]], 0, 4, 9);

  // Ragged tatters hanging into the bottom of the hull.
  for (let x = 6; x <= 19; x++) {
    const len = 1 + Math.floor(rand2(x, 2, 7) * 3.4);
    if (rand2(x, 4, 11) < 0.25) continue;
    for (let k = 0; k < len; k++) {
      put(spr, x, 49 + k, x < 9 ? 4 : x > 17 ? 1 : 3);
    }
  }

  // One arm reaching out to the pole, hand closed high on the shaft, an elbow in it.
  limbS(spr, 21, 19, 26, 21, 4.2, 3.2, 3);
  lineS(spr, 21, 18.2, 25.6, 20.2, 5);
  limbS(spr, 26, 21, 31, 22, 3.2, 2.6, 3);
  discS(spr, 31.4, 22, 2.4, 2.2, 4);
  put(spr, 30, 21, 5);
  put(spr, 30, 23, 5);
  put(spr, 31.4, 21.4, 5);

  // Lantern: bracket and ring off the pole, cap, dark cage, lit rim.
  limbS(spr, 31, 26, 27, 27, 2, 1.6, 2);
  lineS(spr, 27, 27, 27, 29, 2);
  put(spr, 27, 29, 4);
  box(spr, 25, 29, 29, 30, 4);
  box(spr, 24, 31, 29, 37, 3);
  box(spr, 25, 32, 28, 36, 0);
  lineS(spr, 24, 31, 29, 31, 4);
  put(spr, 24, 34, 4);
  put(spr, 29, 33, 2);

  // Low curved hull: raised prow on the left, dark strakes, the gunwale the one lit edge.
  for (let y = 50; y <= 58; y++) {
    const inset = Math.max(0, y - 50) * 1.25;
    const l = Math.round(1 + inset);
    const r = Math.round(w - 2 - inset * 0.9);
    for (let x = l; x <= r; x++) put(spr, x, y, y >= 54 && x < l + (r - l) * 0.4 ? 1 : 2);
  }
  poly(spr, [[1, 50], [1, 45], [3, 47], [4, 50]], 3);
  put(spr, 1, 46, 5);
  put(spr, 1, 47, 4);
  put(spr, 2, 48, 4);
  lineS(spr, 1, 50, w - 2, 50, 5);
  lineS(spr, 2, 51, w - 3, 51, 4);

  const out = finish(spr, 1);
  raw(out, 12, 10, 10);
  raw(out, 13, 10, 5);
  // Lantern flame: gold and ivory only, never ember in Circle I.
  raw(out, 27, 33, Y);
  raw(out, 26, 34, Y);
  raw(out, 27, 34, V);
  raw(out, 28, 35, Y);
  raw(out, 26, 35, Y);
  for (const [x, y] of [[5, 50], [14, 50], [22, 50]] as const) raw(out, x, y, 8);
  raw(out, 1, 46, 7);
  raw(out, 30, 3, 6);
  return out;
}

/** The Whirlwind: a funnel of turning air and caught souls, readable as one shape. */
function makeWhirlwindNew(): Sprite {
  const w = 36;
  const h = 48;
  const spr = blank(w, h);

  // Funnel core: wide at the mouth, swaying in a slow S, narrowing to a foot that
  // never touches the ground.
  const CORE: Array<[number, number, number]> = [
    [4, 5, 31], [5, 4, 32], [6, 5, 31], [7, 6, 30], [8, 7, 29], [9, 8, 29],
    [10, 8, 28], [11, 9, 27], [12, 9, 27], [13, 10, 26], [14, 10, 26], [15, 11, 25],
    [16, 11, 25], [17, 11, 26], [18, 10, 26], [19, 10, 25], [20, 11, 25], [21, 12, 24],
    [22, 12, 24], [23, 12, 25], [24, 11, 25], [25, 11, 24], [26, 12, 24], [27, 13, 23],
    [28, 13, 23], [29, 13, 24], [30, 12, 24], [31, 12, 23], [32, 13, 23], [33, 13, 22],
    [34, 14, 22], [35, 14, 21], [36, 14, 22], [37, 14, 21], [38, 15, 21], [39, 15, 20],
    [40, 15, 21], [41, 15, 20], [42, 16, 20], [43, 16, 20], [44, 16, 20],
  ];
  for (const [y, l, r] of CORE) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      // The shading itself spirals: diagonal lit bands and black grooves wrap the cone,
      // so the spin is in the form, not painted on as stripes.
      const s = Math.sin((x - 18) * 0.42 - y * 0.3 + 0.6);
      let f = 2;
      if (s > 0.55) f = 4;
      else if (s > 0.15) f = 3;
      else if (s < -0.55) f = 0;
      if (d < 2) f = Math.max(f, 4);
      if (dr < 1) f = 0;
      put(spr, x, y, f);
      if (s > 0.93 && d > 2 && dr > 2) put(spr, x, y, 5);
    }
  }

  // The mouth: a black ellipse seen from below, with one lit front lip.
  discS(spr, 18, 5.5, 10.5, 2.2, 0);
  for (let x = 6; x <= 30; x++) {
    const t = (x - 18) / 13;
    if (Math.abs(t) >= 1) continue;
    const y = Math.round(6.2 + Math.sqrt(1 - t * t) * 2.2);
    put(spr, x, y, 5);
    put(spr, x, y + 1, 3);
  }

  // Wind claws: short crescents tearing off the silhouette along the spin direction,
  // thick where they leave the body and pointed in the air.
  const CLAWS: Pt[][] = [
    [[7, 9], [4, 7], [1, 4]],
    [[10, 20], [6, 18], [2, 15]],
    [[12, 30], [8, 28], [5, 25]],
    [[14, 39], [11, 37], [8, 34]],
    [[28, 14], [31, 12], [34, 8]],
    [[25, 24], [29, 22], [33, 19]],
    [[22, 34], [26, 32], [29, 29]],
    [[21, 42], [24, 41], [27, 39]],
  ];
  for (const ctrl of CLAWS) {
    const pts = curvePts(ctrl, 5);
    strokeCurve(spr, pts, 3, 1.2, 3);
    for (let i = 0; i < pts.length - 2; i += 2) put(spr, pts[i][0], pts[i][1] - 1, 5);
  }

  // Two caught souls on the outside of the funnel, and one half-swallowed by the mouth
  // whose arm is still reaching out over the lip.
  discS(spr, 5, 16, 2, 2.2, 3);
  strokeCurve(spr, curvePts([[6, 18], [9, 21], [7, 24]], 4), 2.8, 1.2, 3);
  limbS(spr, 4, 15, 1, 12, 1.8, 1.2, 3);
  discS(spr, 31, 29, 2, 2.2, 3);
  strokeCurve(spr, curvePts([[32, 27], [34, 24], [33, 21]], 4), 2.8, 1.2, 3);
  limbS(spr, 30, 30, 27, 32, 1.8, 1.2, 3);
  discS(spr, 20, 6.6, 2.2, 1.7, 3);
  put(spr, 21, 6, 4);
  limbS(spr, 22, 6, 26, 4, 1.8, 1.2, 4);

  // Foot: two low curls sweeping out instead of a flat disc base.
  const footL = curvePts([[18, 44], [14, 45], [10, 46], [6, 45]], 4);
  strokeCurve(spr, footL, 3.4, 1.2, 3);
  const footR = curvePts([[18, 44], [22, 45], [26, 46], [30, 44]], 4);
  strokeCurve(spr, footR, 3.2, 1.2, 2);
  for (let i = 0; i < footL.length; i += 3) put(spr, footL[i][0], footL[i][1] - 1, 4);

  const out = finish(spr, 1);
  raw(out, 5, 16, 10);
  raw(out, 30, 29, 6);
  raw(out, 26, 4, 5);
  return out;
}

/** Plutus: hunched wolf-headed hoarder crouched on his heap, one pale eye. */
function makePlutusNew(): Sprite {
  const w = 42;
  const h = 54;
  const spr = blank(w, h);

  // The heap: a domed mound of coins with a bumpy, scalloped crown and rounded base,
  // never a straight bar across the bottom of the sprite. No gold in Circle I.
  for (let x = 2; x <= 40; x++) {
    const t = (x - 2) / 38;
    const top = Math.round(50.5 - Math.sin(t * Math.PI) * 4 - Math.abs(Math.sin(x * 0.9)) * 1.6);
    for (let y = Math.max(45, top); y <= 53; y++) {
      if (y === 53 && (x < 7 || x > 35)) continue;
      put(spr, x, y, y <= top + 1 ? 3 : 2);
    }
  }
  // Coin edges: overlapping small rings, brighter near the top of the pile.
  for (let i = 0; i < 34; i++) {
    const cx = 4 + rand2(i, 3, 7) * 34;
    const cy = 47 + rand2(i, 5, 11) * 5.2;
    const r = 1.2 + rand2(i, 7, 13) * 1.2;
    discS(spr, cx, cy, r, r * 0.75, 3);
    put(spr, cx - r * 0.4, cy - r * 0.5, 6);
    put(spr, cx + r * 0.3, cy + r * 0.4, 1);
  }
  for (const [cx, cy] of [[9, 46], [22, 45], [33, 46]] as const) {
    discS(spr, cx, cy, 2.2, 1.3, 4);
    put(spr, cx - 1, cy - 1, 7);
  }

  // Body: hunched high at the shoulders, haunches settled on the hoard.
  const BODY: Array<[number, number, number]> = [
    [18, 17, 25], [19, 15, 27], [20, 14, 28], [21, 13, 29], [22, 13, 30], [23, 12, 31],
    [24, 12, 31], [25, 13, 32], [26, 13, 32], [27, 14, 33], [28, 14, 33], [29, 15, 33],
    [30, 15, 34], [31, 16, 34], [32, 16, 35], [33, 17, 35], [34, 17, 35], [35, 17, 35],
    [36, 16, 35], [37, 15, 35], [38, 14, 35], [39, 13, 36], [40, 12, 36], [41, 12, 36],
    [42, 13, 36], [43, 15, 35], [44, 15, 35], [45, 15, 35], [46, 16, 35], [47, 18, 34],
  ];
  for (const [y, l, r] of BODY) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 3;
      if (d < 3) f = 5;
      else if (d < 6) f = 4;
      if (dr < 1) f = 0;
      else if (dr < 4) f = 2;
      put(spr, x, y, f);
    }
  }
  // Spine: ragged dorsal tufts along the hunch, each lit on its upper-left.
  for (let i = 0; i < 6; i++) {
    const x = 15 + i * 3;
    const y = 18 + Math.round(i * 0.9);
    poly(spr, [[x - 2, y + 1], [x - 1, y - 3], [x + 2, y - 1]], 3);
    put(spr, x - 1, y - 3, 5);
    put(spr, x, y - 2, 4);
  }
  // Ribs under the hide: four curved cuts with lit lips.
  for (let i = 0; i < 4; i++) {
    const y = 26 + i * 3;
    for (let x = 16; x <= 23 - Math.floor(i * 0.5); x++) {
      if ((x + i) % 5 === 3) continue;
      const yy = y + Math.round((x - 16) * 0.2);
      put(spr, x, yy, 0);
      put(spr, x, yy - 1, 5);
    }
  }

  // Hind legs folded under the haunch, wide paws planted on the coins.
  limbS(spr, 17, 36, 11, 42, 6.5, 4.4, 3);
  lineS(spr, 16.4, 36.4, 10.2, 41.6, 5);
  limbS(spr, 11, 42, 12, 46, 3.6, 2.8, 3);
  discS(spr, 10, 47, 3.6, 1.9, 3);
  for (const tx of [8, 11, 14]) put(spr, tx, 48, 4);
  limbS(spr, 32, 38, 36, 43, 6, 4.2, 3);
  limbS(spr, 36, 43, 33, 46, 3.4, 2.8, 3);
  discS(spr, 31, 47, 3.6, 1.9, 3);
  for (const tx of [29, 32, 35]) put(spr, tx, 48, 4);

  // Long arms hanging past the knees, clawed hands spread on the pile.
  limbS(spr, 14, 24, 8, 33, 5.4, 3.6, 3);
  lineS(spr, 13.4, 25, 7.4, 33, 5);
  limbS(spr, 8, 33, 6, 41, 3.6, 2.6, 3);
  lineS(spr, 7.4, 33.4, 5.4, 41, 4);
  discS(spr, 6, 43, 2.4, 2.2, 4);
  for (const [tx, ty, dx] of [[4, 44, -1.5], [6, 45, -0.5], [8, 44, 0.8]] as const) {
    lineS(spr, tx, ty, tx + dx, ty + 3, 4);
  }
  limbS(spr, 31, 25, 37, 33, 5.2, 3.6, 3);
  lineS(spr, 30.6, 25.6, 36.4, 33, 4);
  limbS(spr, 37, 33, 38, 41, 3.6, 2.6, 3);
  lineS(spr, 36.4, 34, 37.4, 41, 4);
  discS(spr, 38, 43, 2.4, 2.2, 4);
  for (const [tx, ty, dx] of [[36, 45, -0.5], [38, 45, 0.5], [40, 44, 1]] as const) {
    lineS(spr, tx, ty, tx + dx, ty + 3, 4);
  }

  // Wolf skull in profile facing left: cranium, two upright ears, long muzzle, open jaw.
  poly(spr, [[22.5, 6], [24, 0.6], [26.8, 5.4]], 3);
  put(spr, 24, 1.4, 5);
  put(spr, 25, 3, 4);
  poly(spr, [[18.4, 6], [18.6, 0.4], [21.4, 5]], 3);
  put(spr, 19, 1.2, 5);
  put(spr, 19.6, 3, 4);
  // Cranium and muzzle, top plane lit.
  poly(spr, [[23.6, 4.2], [18, 4.4], [13.4, 6.4], [9, 8.4], [4.4, 10.4], [3.2, 12.6], [6, 13.4], [14.5, 13.2], [20.5, 12.6], [24.6, 10.4], [25.4, 7]], 3);
  lineS(spr, 22.6, 5, 13.6, 6.6, 5);
  lineS(spr, 13.4, 6.6, 4.6, 10.6, 5);
  put(spr, 22, 6, 4);
  put(spr, 18, 6, 4);
  put(spr, 12, 8, 4);
  // Nose: dark pad with a wet point.
  poly(spr, [[4.8, 10.2], [3, 11.6], [3.2, 13.2], [5.2, 12.6]], 1);
  put(spr, 4, 11, 5);
  // Mouth cavity and hanging lower jaw.
  poly(spr, [[15.5, 13.2], [5, 13.2], [5.4, 15.4], [15.5, 15.2]], 0);
  poly(spr, [[16, 14.2], [9, 14.6], [5.4, 15.8], [6, 17.4], [10, 17.6], [15.6, 16.6], [18.6, 15.6]], 3);
  lineS(spr, 8, 16.4, 14, 16.2, 4);
  put(spr, 10, 16.8, 3);
  // Teeth: upper fangs down, lower teeth up.
  for (const tx of [6, 9.4, 12.6]) {
    put(spr, tx, 13.4, 7);
    put(spr, tx, 14.4, 5);
  }
  for (const tx of [7.4, 10.8]) {
    put(spr, tx, 14.8, 6);
    put(spr, tx, 15.6, 4);
  }
  // Brow ridge, dark eye socket, cheek bones.
  lineS(spr, 12.6, 8.4, 19.6, 7.6, 1);
  put(spr, 12.6, 7.8, 5);
  for (let x = 15; x <= 18; x++) put(spr, x, 9, 1);
  put(spr, 16, 9, 7);
  put(spr, 19, 10, 4);
  put(spr, 17, 11, 4);
  // Ruff: matted fur where the skull joins the hump.
  for (const [x, y0, y1] of [[20, 12, 17], [22, 11, 17], [24, 10, 16], [26, 12, 17]] as const) {
    lineS(spr, x, y0, x + 2, y1, x < 23 ? 4 : 3);
  }
  discS(spr, 22, 16, 5, 3.4, 3);

  const out = finish(spr, 1);
  raw(out, 16, 9, 10);
  raw(out, 17, 9, 5);
  raw(out, 4, 11, 6);
  raw(out, 19, 1, 6);
  raw(out, 24, 1, 6);
  raw(out, 9, 46, 7);
  raw(out, 22, 45, 7);
  raw(out, 33, 46, 7);
  raw(out, 15, 49, 6);
  raw(out, 28, 50, 6);
  return out;
}

/** Phlegyas: hooded oarsman waist-deep in the marsh, a big diagonal oar, clean ripples. */
function makePhlegyasNew(): Sprite {
  const w = 40;
  const h = 58;
  const spr = blank(w, h);

  // Reeds behind the figure: two-pixel stalks (lit face, dark face) with narrow seed
  // heads. One-pixel stalks vanished into the marsh once the finish ran.
  for (const [rx, top, bend] of [[2, 28, 2], [6, 36, 1], [33, 24, -2], [37, 33, -1]] as const) {
    for (let y = top + 4; y <= 50; y++) {
      const t = (y - top) / (50 - top);
      const x = Math.round(rx + bend * (1 - t) * 1.2);
      put(spr, x, y, 5);
      put(spr, x + 1, y, 2);
    }
    const hx = Math.round(rx + bend * 0.2);
    for (let k = 0; k < 6; k++) {
      put(spr, hx, top + k, k === 0 ? 5 : 4);
      put(spr, hx + 1, top + k, k < 4 ? 3 : 2);
    }
    put(spr, hx + 2, top + 2, 2);
    put(spr, hx - 1, top + 2, 4);
  }

  // The hooded body, authored as row spans so the silhouette stays exact: narrow at the
  // cowl, wide at the shoulders, flaring slightly into the water.
  const BODY: Array<[number, number, number]> = [
    [4, 15, 17], [5, 14, 19], [6, 13, 20], [7, 12, 21], [8, 11, 21], [9, 11, 22],
    [10, 10, 22], [11, 10, 23], [12, 10, 23], [13, 10, 23], [14, 10, 24], [15, 10, 24],
    [16, 10, 25], [17, 10, 25], [18, 10, 25], [19, 10, 25], [20, 10, 24], [21, 10, 24],
    [22, 10, 24], [23, 10, 24], [24, 10, 24], [25, 10, 23], [26, 10, 23], [27, 10, 23],
    [28, 10, 23], [29, 10, 23], [30, 10, 24], [31, 10, 24], [32, 9, 24], [33, 9, 25],
    [34, 9, 25], [35, 9, 25], [36, 9, 26], [37, 9, 26], [38, 9, 26], [39, 9, 26],
    [40, 9, 26], [41, 9, 26], [42, 9, 27], [43, 9, 27], [44, 9, 27], [45, 10, 27],
    [46, 10, 27], [47, 10, 28], [48, 10, 28], [49, 10, 28],
  ];
  for (const [y, l, r] of BODY) {
    // Lit left plane, mid ash body, near-black right core: three values on one cloth.
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 3;
      if (d < 2) f = 5;
      else if (d < 4) f = 4;
      if (dr < 1) f = 0;
      else if (dr < 4) f = 2;
      put(spr, x, y, f);
    }
  }
  // Cowl opening: pointed at the brow, hollow, one eye inside (set after finish).
  const COWL: Array<[number, number, number]> = [
    [8, 14, 17], [9, 13, 19], [10, 12, 20], [11, 12, 20], [12, 12, 20], [13, 13, 20],
    [14, 13, 19],
  ];
  for (const [y, l, r] of COWL) for (let x = l; x <= r; x++) spr.px[y * w + x] = 1;
  // Hood rim highlight on the light side, and the cowl's heavy fold.
  crease(spr, [[12, 6], [11, 11], [12, 15]], 0, 5, 12);

  // Broken folds down the wet robe: cut with a lit lip, never continuous stripes.
  crease(spr, [[14, 17], [13, 25], [14, 34], [12, 44]], 0, 5, 11);
  crease(spr, [[21, 20], [22, 28], [21, 37], [23, 45]], 0, 4, 13);
  crease(spr, [[17, 23], [16, 31], [17, 40]], 0, 4, 9);

  // Hanging arm on the light side, kept off the robe so the silhouette has air in it.
  limbS(spr, 11, 19, 7, 28, 4, 3, 3);
  limbS(spr, 7, 28, 7, 35, 3, 2.2, 3);
  discS(spr, 7, 35, 1.8, 2, 3);
  lineS(spr, 6, 37, 5, 40, 3);
  lineS(spr, 7, 37, 7, 41, 3);
  lineS(spr, 8, 37, 9, 40, 3);

  // The oar: a three-pixel shaft (lit edge, mid, shadow) leaning across the body to a
  // broad paddle blade that breaks the water on the left, mostly clear of the robe.
  for (let i = 0; i <= 62; i++) {
    const t = i / 62;
    const x = 36 - 17 * t;
    const y = 2 + 31 * t;
    put(spr, x + 1, y, 1);
    put(spr, x, y, 3);
    put(spr, x - 1, y, 5);
  }
  poly(spr, [[18.5, 32.5], [21.5, 34], [20, 40.5], [14, 45.5], [6.5, 45.5], [5, 42], [12, 37.5]], 6);
  // Shadowed right third, dark edge, lit spine: the blade is a lit object in front of a
  // black robe, not a stripe printed on it.
  poly(spr, [[20, 35.5], [20, 40.5], [14.5, 45], [11, 44], [16.5, 39]], 4);
  lineS(spr, 21.5, 34, 20, 40.5, 0);
  lineS(spr, 20, 40.5, 14, 45.5, 0);
  lineS(spr, 14, 45.5, 6.5, 45.5, 0);
  lineS(spr, 17, 35, 9, 43.5, 7);
  put(spr, 8, 44, 7);
  put(spr, 13, 39, 7);

  // Hands closed on the shaft, knuckles over the wood.
  limbS(spr, 22, 19, 27, 23, 4, 3.2, 3);
  limbS(spr, 27, 23, 25, 21, 3.4, 2.6, 3);
  discS(spr, 25, 21, 2.4, 2.2, 4);
  put(spr, 24, 20, 5);
  put(spr, 25, 20, 5);
  limbS(spr, 24, 29, 21, 30, 3.4, 2.6, 3);
  discS(spr, 19.5, 30, 2.3, 2.1, 4);
  put(spr, 18, 29, 5);
  put(spr, 18, 31, 5);

  const out = finish(spr, 1);

  // The marsh is painted after the finish so the waterline is not rim-lit into a bright
  // band. No solid box: a ragged dark pool under the hem, then separate two-row ripples
  // with lit crests, so the bottom reads as standing water rather than a plinth.
  const POOL: Array<[number, number, number]> = [
    [47, 12, 26], [48, 10, 28], [49, 9, 29], [50, 8, 29], [51, 9, 28], [52, 10, 27],
    [53, 12, 25], [54, 15, 22],
  ];
  for (const [py, l, r] of POOL) {
    for (let x = l; x <= r; x++) {
      if (rand2(x, py, 211) < 0.18) continue;
      put(out, x, py, py <= 49 ? 0 : 1);
    }
  }
  const RIPPLES: Array<[number, number, number, number]> = [
    [47, 2, 6, 4], [47, 29, 34, 5], [48, 34, 37, 4],
    [50, 20, 24, 4], [50, 31, 36, 4],
    [52, 3, 7, 3], [52, 15, 19, 4], [53, 27, 30, 3],
    [54, 7, 11, 3], [54, 21, 24, 2], [55, 33, 37, 3],
    [56, 2, 5, 2], [56, 14, 18, 3], [57, 26, 30, 2],
  ];
  for (const [ry, x0, x1, tone] of RIPPLES) {
    for (let x = x0; x <= x1; x++) {
      put(out, x, ry, tone);
      put(out, x, ry + 1, 0);
    }
  }
  // Rings breaking around the submerged blade and the hem.
  for (let k = 0; k < 7; k++) put(out, 5 + k, 47 + Math.round(Math.sin((k / 6) * Math.PI)), 5);
  for (let k = 0; k < 4; k++) put(out, 16 + k, 48 + Math.round(Math.sin((k / 3) * Math.PI)), 4);
  for (let k = 0; k < 4; k++) put(out, 27 + k, 48 + Math.round(Math.sin((k / 3) * Math.PI)), 4);

  raw(out, 15, 11, 10);
  raw(out, 16, 11, 5);
  raw(out, 29, 4, 7);
  raw(out, 6, 36, 6);
  raw(out, 11, 45, 6);
  return out;
}

/** Medusa: tall narrow veiled woman turned left, her hair doing the looking. */
function makeMedusaNew(): Sprite {
  const w = 32;
  const h = 58;
  const spr = blank(w, h);

  // Snakes first, behind the head: each is its own curve with a head, separated by air,
  // never a ring of identical spikes.
  const SNAKES: Array<{ ctrl: Pt[]; w0: number; w1: number; eye?: [number, number, number] }> = [
    // The big one, arching up and over to the right, head turned back toward her.
    { ctrl: [[17, 10], [21, 4], [26, 2], [29, 6], [26, 9]], w0: 4, w1: 2.4, eye: [26, 8, 6] },
    // Left: rearing out to the side, mouth open.
    { ctrl: [[11, 10], [8, 5], [4, 6], [4, 10]], w0: 3.4, w1: 2.2, eye: [4, 9, 5] },
    // Two uneven stalks on top.
    { ctrl: [[13, 8], [12, 3], [15, 1], [18, 3]], w0: 3, w1: 1.8, eye: [18, 3, 4] },
    { ctrl: [[15, 8], [19, 2], [22, 2]], w0: 2.8, w1: 1.6, eye: [22, 2, 4] },
    // Two loose curls falling onto the shoulders.
    { ctrl: [[11, 12], [7, 14], [6, 18], [9, 19]], w0: 2.8, w1: 1.6 },
    { ctrl: [[17, 13], [21, 17], [20, 21], [18, 22]], w0: 2.8, w1: 1.6 },
  ];
  for (const sn of SNAKES) {
    const pts = curvePts(sn.ctrl, 5);
    strokeCurve(spr, pts, sn.w0, sn.w1, 3);
    // Light along the upper-left of every coil so the hair has volume, not just mass.
    for (let i = 0; i < pts.length; i += 3) put(spr, pts[i][0] - 0.8, pts[i][1] - 0.8, 5);
    const tip = sn.ctrl[sn.ctrl.length - 1];
    discS(spr, tip[0], tip[1], 1.8, 1.6, 3);
    put(spr, tip[0] - 1, tip[1] - 1, 5);
    if (sn.eye) put(spr, sn.eye[0], sn.eye[1], sn.eye[2]);
  }
  // Forked tongue from the big snake's head.
  put(spr, 24, 9, 2);
  put(spr, 23, 8, 2);
  put(spr, 23, 10, 2);

  // Head: oval, turned left in profile, with a nose that breaks the silhouette.
  discS(spr, 14.2, 12, 3.5, 4.2, 3);
  poly(spr, [[11.5, 10.5], [8.8, 12.4], [11.4, 13.8]], 4);
  put(spr, 13, 15.6, 3);
  // Tied wet cloth over the brow, its loose end trailing right in the wind.
  for (let x = 11; x <= 17; x++) {
    put(spr, x, 9, 5);
    put(spr, x, 10, 4);
  }
  put(spr, 10, 10, 5);
  put(spr, 18, 9, 4);
  for (let k = 0; k < 7; k++) {
    put(spr, 18 + k, 10 - Math.round(Math.sin(k * 0.6) * 1.6), k % 3 === 0 ? 4 : 3);
    if (k > 2) put(spr, 18 + k, 11 - Math.round(Math.sin(k * 0.6) * 1.6), 2);
  }
  put(spr, 18, 16, 3);
  put(spr, 19, 17, 3);
  put(spr, 20, 18, 2);

  // Long neck.
  const NECK: Array<[number, number, number]> = [
    [16, 13, 16], [17, 12, 17], [18, 12, 17], [19, 12, 18], [20, 12, 18],
  ];
  for (const [y, l, r] of NECK) {
    for (let x = l; x <= r; x++) put(spr, x, y, x === l ? 5 : x === r ? 1 : 3);
  }

  // The gown: authored as row spans with a real S-curve (shoulder, waist, hip, hem).
  const BODY: Array<[number, number, number]> = [
    [19, 11, 19], [20, 10, 21], [21, 9, 22], [22, 9, 22], [23, 10, 21], [24, 10, 21],
    [25, 11, 20], [26, 11, 20], [27, 11, 19], [28, 11, 19], [29, 11, 19], [30, 11, 19],
    [31, 11, 20], [32, 11, 21], [33, 10, 22], [34, 10, 22], [35, 10, 22], [36, 10, 22],
    [37, 9, 22], [38, 9, 23], [39, 9, 23], [40, 8, 23], [41, 8, 24], [42, 8, 24],
    [43, 7, 24], [44, 7, 25], [45, 7, 25], [46, 6, 25], [47, 6, 26], [48, 6, 26],
    [49, 5, 26], [50, 5, 27], [51, 5, 27], [52, 4, 27],
  ];
  for (const [y, l, r] of BODY) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 3;
      if (d < 2) f = 5;
      else if (d < 4) f = 4;
      if (dr < 1) f = 0;
      else if (dr < 3) f = 2;
      put(spr, x, y, f);
    }
  }
  // Broken folds following the drape.
  crease(spr, [[14, 23], [13, 32], [14, 42], [12, 51]], 0, 5, 11);
  crease(spr, [[19, 24], [20, 33], [19, 43], [21, 50]], 0, 4, 13);
  crease(spr, [[16, 36], [17, 44], [16, 51]], 0, 4, 9);

  // Tattered hem: separate strips of uneven length, not a straight cut with random nibbles.
  for (let x = 4; x <= 27; x++) {
    const len = 1 + Math.floor(rand2(x, 7, 19) * 4);
    if (rand2(x, 2, 23) < 0.28) continue;
    for (let k = 0; k < len; k++) {
      put(spr, x, 53 + k, x % 4 === 0 ? 2 : 3);
    }
  }

  // Left arm hanging clear of the gown, long fingers open.
  limbS(spr, 11, 21, 7.5, 30, 3.6, 2.6, 3);
  lineS(spr, 10, 22, 7, 30, 4);
  limbS(spr, 7.5, 30, 7, 39, 2.6, 2, 3);
  discS(spr, 7, 41, 1.8, 1.9, 3);
  lineS(spr, 6, 42, 5, 45, 3);
  lineS(spr, 7, 42, 7, 46, 3);
  lineS(spr, 8, 42, 9, 45, 3);

  // Right arm bent, hand resting on the snake at her hip.
  limbS(spr, 21, 21, 25, 29, 3.6, 2.6, 3);
  lineS(spr, 22, 22, 25, 28, 4);
  limbS(spr, 25, 29, 23, 34, 2.6, 2, 3);
  discS(spr, 22.5, 35, 2, 1.8, 4);

  // A snake wound round her waist, lit against the black gown, head lifting at her hip.
  const waist = curvePts([[9, 38], [13, 35], [17, 38], [21, 35], [24, 36]], 5);
  strokeCurve(spr, waist, 4.2, 2.8, 4);
  strokeCurve(spr, waist, 1.6, 1, 1, 2, 2);
  for (let i = 0; i < waist.length; i += 2) put(spr, waist[i][0] - 0.4, waist[i][1] - 1.2, 6);
  discS(spr, 25.5, 35.5, 2, 1.7, 4);
  put(spr, 25, 34.5, 6);
  put(spr, 28, 34, 2);
  put(spr, 29, 33, 2);
  put(spr, 29, 36, 2);

  // A heavy serpent-coil around the hem breaks the tall hooded column that read like
  // Charon and Phlegyas; head raised at the right, tail trailing left.
  const coil = curvePts([[1, 53], [7, 49], [14, 54], [22, 48], [28, 53], [31, 50]], 6);
  strokeCurve(spr, coil, 5.2, 2.4, 3);
  for (let i = 0; i < coil.length; i += 3) put(spr, coil[i][0], coil[i][1] - 1.6, 5);
  discS(spr, 31, 49, 2.2, 2, 3);
  put(spr, 32, 48, 5);
  put(spr, 33, 47, 2);
  put(spr, 34, 50, 2);

  const out = finish(spr, 1);
  // The one pale point: her eye, looking out through the gap in the wet cloth.
  raw(out, 12, 11, 10);
  raw(out, 11, 11, 5);
  raw(out, 13, 13, 5);
  raw(out, 15, 19, 6);
  return out;
}

/** Geryon: winged, lion-pawed, serpent-tailed, with a small calm face in profile. */
function makeGeryonNew(): Sprite {
  const w = 46;
  const h = 58;
  const spr = blank(w, h);

  // Wings first, behind everything: left raised high and taut, right folded lower, with
  // scalloped trailing edges and lit finger ribs instead of two mirrored triangles.
  wingFan(spr, 18, 22, [[2, 4], [3, 13], [7, 21], [11, 26]], 0.3, 3, 6);
  wingFan(spr, 25, 22, [[43, 10], [42, 21], [35, 29]], 0.32, 2, 5);
  // Torn notch out of the folded wing's trailing edge.
  for (const [x, y] of [[36, 29], [37, 28], [38, 28], [38, 27], [39, 27], [39, 26], [40, 25], [41, 24]] as const) {
    clear(spr, x, y);
  }
  // Painted hide on the membranes: a few soft eye-spots, uneven on the two wings.
  for (const [gx, gy, gr] of [[8, 11, 1.6], [13, 13, 1.3], [6, 16, 1.2], [34, 18, 1.4], [35, 21, 1.1]] as const) {
    discS(spr, gx, gy, gr, gr, 4);
  }

  // Serpent tail, drawn before the torso so the hip overlaps its root.
  const tail = curvePts([[28, 35], [35, 36], [40, 40], [42, 46], [40, 52], [34, 55], [27, 55], [21, 53]], 6);
  strokeCurve(spr, tail, 7, 2.4, 3);
  // Lit dorsal edge, dark belly groove, and spots along the hide.
  for (let i = 1; i < tail.length; i++) {
    const t = i / (tail.length - 1);
    const w = (6.4 - 3.8 * t) / 2 + 0.5;
    put(spr, tail[i][0] - 0.3, tail[i][1] - w, 5);
    if (i % 5 < 3) put(spr, tail[i][0] + 0.3, tail[i][1] + w - 0.4, 0);
  }
  for (let i = 7; i < tail.length - 4; i += 4) {
    put(spr, tail[i][0] + (i % 8 === 0 ? 1 : -1), tail[i][1] - 1, 4);
  }
  // Barbed spade at the tip.
  poly(spr, [[22, 53], [16, 51], [18, 54], [15, 56], [19, 56], [23, 56]], 4);
  put(spr, 19, 53, 5);
  put(spr, 18, 54, 6);

  // Torso: broad at the chest, narrow at the waist. Three values like the cloth.
  const BODY: Array<[number, number, number]> = [
    [19, 17, 26], [20, 14, 29], [21, 13, 30], [22, 12, 31], [23, 12, 31], [24, 12, 32],
    [25, 13, 32], [26, 13, 32], [27, 13, 31], [28, 14, 31], [29, 14, 30], [30, 15, 30],
    [31, 15, 30], [32, 15, 29], [33, 16, 29], [34, 16, 28], [35, 16, 28], [36, 17, 28],
  ];
  for (const [y, l, r] of BODY) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 3;
      if (d < 2) f = 5;
      else if (d < 4) f = 4;
      if (dr < 1) f = 0;
      else if (dr < 4) f = 2;
      put(spr, x, y, f);
    }
  }
  // Chest planes and ribs cut with a burin.
  crease(spr, [[17, 23], [16, 27], [17, 31], [18, 34]], 0, 5, 11);
  crease(spr, [[26, 22], [27, 26], [26, 30]], 0, 4, 9);
  for (let i = 0; i < 3; i++) {
    const y = 26 + i * 3;
    for (let x = 17; x <= 23; x++) {
      if ((x + i) % 4 === 3) continue;
      put(spr, x, y, 0);
      put(spr, x, y - 1, 5);
    }
  }

  // Forelegs: lion shoulders, tapered wrists, wide three-toed paws with claws.
  limbS(spr, 13, 24, 10, 35, 6.5, 4.4, 3);
  limbS(spr, 10, 35, 12, 44, 4.4, 3.4, 3);
  lineS(spr, 11, 26, 8.5, 35, 5);
  lineS(spr, 8.6, 35, 10.6, 43, 5);
  discS(spr, 9.5, 47, 1.9, 2, 4);
  discS(spr, 12, 47, 1.9, 2.2, 4);
  discS(spr, 14.5, 47, 1.9, 2, 4);
  for (const [tx, ty, dx] of [[9, 49, -1], [12, 49, 0], [15, 49, 1]] as const) {
    lineS(spr, tx, ty, tx + dx, ty + 2, 5);
  }
  limbS(spr, 30, 24, 32, 35, 6.5, 4.4, 3);
  limbS(spr, 32, 35, 30, 44, 4.4, 3.4, 3);
  lineS(spr, 28.5, 26, 30.5, 35, 4);
  lineS(spr, 31.2, 35, 29.4, 43, 4);
  discS(spr, 26.5, 47, 1.9, 2, 4);
  discS(spr, 29, 47, 1.9, 2.2, 4);
  discS(spr, 31.5, 47, 1.9, 2, 4);
  for (const [tx, ty, dx] of [[26, 49, -1], [29, 49, 0], [32, 49, 1]] as const) {
    lineS(spr, tx, ty, tx + dx, ty + 2, 4);
  }

  // Neck, then the small human head in 3/4 profile, turned left and far too calm.
  taper(spr, 15, 20, 20, 20.5, 6, 8, 3);
  lineS(spr, 18, 16, 18, 20, 5);
  const HEAD: Array<[number, number, number]> = [
    [6, 20, 22], [7, 18, 23], [8, 17, 24], [9, 16, 24], [10, 16, 24], [11, 16, 23],
    [12, 16, 22], [13, 17, 22], [14, 18, 21], [15, 19, 21],
  ];
  for (const [y, l, r] of HEAD) {
    for (let x = l; x <= r; x++) put(spr, x, y, x >= 21 ? 2 : x === l ? 5 : 4);
  }
  // Dark hair combed back over the crown.
  for (let x = 19; x <= 24; x++) put(spr, x, 6 + (x > 22 ? 1 : 0), 2);
  for (let y = 7; y <= 11; y++) {
    put(spr, 24 - (y > 9 ? 1 : 0), y, 1);
    put(spr, 23 - (y > 9 ? 1 : 0), y, 2);
  }
  // Brow, shadowed eye socket, nose, mouth, chin.
  put(spr, 17, 9, 3);
  put(spr, 18, 9, 2);
  put(spr, 19, 9, 2);
  for (let x = 17; x <= 20; x++) put(spr, x, 10, 2);
  put(spr, 16, 11, 5);
  put(spr, 15, 12, 4);
  put(spr, 16, 12, 4);
  for (let x = 17; x <= 20; x++) put(spr, x, 13, 4);
  put(spr, 17, 13, 1);
  put(spr, 18, 13, 1);
  put(spr, 19, 15, 4);
  put(spr, 20, 15, 3);

  // Mane: short strokes falling from the neck over the shoulders, breaking the edge.
  for (const [x, y0, y1] of [[14, 17, 21], [16, 18, 22], [18, 19, 23], [21, 19, 22], [23, 18, 22], [25, 17, 21], [27, 16, 20], [29, 17, 20]] as const) {
    lineS(spr, x, y0, x + (x < 20 ? -1 : 1), y1, x < 21 ? 4 : 3);
  }

  const out = finish(spr, 1);
  raw(out, 18, 10, 10);
  raw(out, 19, 10, 4);
  raw(out, 16, 12, 5);
  raw(out, 2, 3, 6);
  raw(out, 33, 45, 5);
  return out;
}

/* ------------------------------- exported table --------------------------- */

/** Minos: the judge. Three uneven horns, a bowed skull, ribs, a pointing finger and a
 * thick barbed tail that has already decided which coil you get. */
function makeMinosNew(): Sprite {
  const w = 42;
  const h = 56;
  const spr = blank(w, h);

  // Three horns with real thickness at the root, lit along the upper edge: one long
  // sweep off the left temple, one crown horn, one snapped stub on the right.
  const HORN_L = curvePts([[13, 8], [9, 5], [6, 3], [3, 1]], 5);
  strokeCurve(spr, HORN_L, 4.2, 0.9, 3);
  for (let i = 0; i < HORN_L.length - 2; i += 2) put(spr, HORN_L[i][0] - 0.5, HORN_L[i][1] - 1.4, 5);
  const HORN_M = curvePts([[16, 6], [17, 3], [20, 0]], 5);
  strokeCurve(spr, HORN_M, 3.2, 0.9, 3);
  for (let i = 0; i < HORN_M.length - 1; i += 2) put(spr, HORN_M[i][0] - 0.8, HORN_M[i][1], 5);
  const HORN_R = curvePts([[21, 8], [25, 6], [28, 4]], 5);
  strokeCurve(spr, HORN_R, 3.4, 1.1, 3);
  for (let i = 0; i < HORN_R.length - 1; i += 2) put(spr, HORN_R[i][0], HORN_R[i][1] - 1, 5);

  // Tail behind the robe: thick at the hip, coiling low to the right, ending in a barb
  // that rises back up like a scorpion's.
  const tail = curvePts([[26, 38], [31, 39], [36, 42], [38, 47], [37, 51], [33, 54], [28, 54], [25, 52]], 6);
  strokeCurve(spr, tail, 5, 2.2, 3);
  for (let i = 1; i < tail.length; i++) {
    const t = i / (tail.length - 1);
    const r = (4.4 - 2.6 * t) / 2 + 0.5;
    put(spr, tail[i][0] - 0.2, tail[i][1] - r, 5);
    if (i % 4 < 2) put(spr, tail[i][0] + 0.2, tail[i][1] + r - 0.4, 0);
  }
  for (let i = 6; i < tail.length - 3; i += 4) put(spr, tail[i][0] + (i % 8 === 2 ? 1 : -1), tail[i][1], 4);
  const sting = curvePts([[25, 52], [23, 49], [22, 45]], 5);
  strokeCurve(spr, sting, 3.2, 0.8, 4);
  for (let i = 0; i < sting.length; i += 2) put(spr, sting[i][0] - 1, sting[i][1], 5);
  lineS(spr, 23, 47, 26, 45, 3);

  // Robe body: hunched shoulders, pinched waist, narrow flaring hem.
  const BODY: Array<[number, number, number]> = [
    [17, 15, 20], [18, 13, 23], [19, 11, 25], [20, 10, 26], [21, 10, 26], [22, 10, 25],
    [23, 10, 25], [24, 11, 24], [25, 11, 24], [26, 11, 24], [27, 11, 24], [28, 11, 24],
    [29, 12, 23], [30, 12, 23], [31, 12, 23], [32, 12, 24], [33, 12, 24], [34, 12, 24],
    [35, 12, 24], [36, 11, 24], [37, 11, 25], [38, 11, 25], [39, 10, 25], [40, 10, 26],
    [41, 10, 26], [42, 9, 26], [43, 9, 27], [44, 9, 27], [45, 8, 27], [46, 8, 28],
    [47, 8, 28], [48, 7, 28], [49, 7, 28], [50, 7, 29], [51, 6, 29], [52, 6, 29],
    [53, 6, 29],
  ];
  for (const [y, l, r] of BODY) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 3;
      if (d < 2) f = 5;
      else if (d < 4) f = 4;
      if (dr < 1) f = 0;
      else if (dr < 4) f = 2;
      put(spr, x, y, f);
    }
  }
  // Ribs, not robe folds: five shallow cuts sloping down to the right, broken, each with
  // a lit lip above it.
  for (let i = 0; i < 5; i++) {
    const y = 25 + i * 3;
    for (let x = 13; x <= 19 - Math.floor(i * 0.4); x++) {
      if ((x + i) % 5 === 3) continue;
      const yy = y + Math.round((x - 13) * 0.18);
      put(spr, x, yy, 0);
      put(spr, x, yy - 1, 5);
    }
  }
  crease(spr, [[14, 40], [13, 45], [14, 51]], 0, 5, 9);
  crease(spr, [[21, 40], [22, 46], [21, 52]], 0, 4, 11);
  crease(spr, [[18, 44], [17, 49]], 0, 4, 7);
  // Ragged hem strips.
  for (let x = 6; x <= 29; x++) {
    const len = 1 + Math.floor(rand2(x, 4, 17) * 3);
    if (rand2(x, 1, 29) < 0.25) continue;
    for (let k = 0; k < len; k++) put(spr, x, 54 + k, x % 3 === 0 ? 2 : 3);
  }

  // One arm hanging, hand open and long-fingered, clear of the robe.
  limbS(spr, 11, 21, 7, 28, 4, 3, 3);
  lineS(spr, 10, 22, 6.6, 28, 5);
  limbS(spr, 7, 28, 7, 36, 3, 2.2, 3);
  lineS(spr, 6.4, 29, 6.4, 36, 5);
  discS(spr, 7, 38, 1.8, 1.8, 3);
  lineS(spr, 6, 39, 5, 42, 3);
  lineS(spr, 7, 39, 7, 43, 3);

  // One arm judging: bent elbow, closed fist, one finger extended straight out to the
  // right, clear of the tail by a hand's width of air.
  limbS(spr, 25, 21, 29, 25, 4, 3, 3);
  lineS(spr, 24.5, 22, 28, 25, 4);
  limbS(spr, 29, 25, 33, 28, 3.4, 2.8, 3);
  lineS(spr, 29, 24.5, 32.5, 27, 4);
  discS(spr, 34, 29, 2.2, 2.2, 4);
  lineS(spr, 35, 29, 38, 28, 6);
  put(spr, 39, 28, 6);
  put(spr, 35, 31, 3);
  put(spr, 36, 31, 3);
  put(spr, 33, 31, 3);
  put(spr, 35, 27, 5);

  // Long thin neck.
  const NECK: Array<[number, number, number]> = [[16, 15, 19], [17, 14, 20], [18, 14, 20]];
  for (const [y, l, r] of NECK) {
    for (let x = l; x <= r; x++) put(spr, x, y, x === l ? 5 : x === r ? 2 : 3);
  }

  // Skull tipped down and forward, gaunt in 3/4 profile facing left.
  const HEAD: Array<[number, number, number]> = [
    [6, 14, 20], [7, 13, 21], [8, 12, 21], [9, 11, 21], [10, 10, 21], [11, 10, 20],
    [12, 11, 20], [13, 11, 19], [14, 12, 18], [15, 13, 18],
  ];
  for (const [y, l, r] of HEAD) {
    for (let x = l; x <= r; x++) {
      let f = 3;
      if (x <= l + 1) f = 4;
      if (x >= r - 2) f = 2;
      put(spr, x, y, f);
    }
  }
  for (let x = 10; x <= 16; x++) put(spr, x, 9, 4);
  for (let x = 11; x <= 15; x++) put(spr, x, 10, 1);
  put(spr, 12, 11, 1);
  put(spr, 13, 11, 1);
  put(spr, 15, 11, 4);
  put(spr, 10, 11, 4);
  put(spr, 10, 12, 3);
  for (let x = 11; x <= 15; x++) put(spr, x, 13, 4);
  put(spr, 12, 14, 1);
  put(spr, 13, 14, 1);
  for (let y = 7; y <= 11; y++) put(spr, 21, y, 2);

  // Long thin beard under the chin, wispy, blown slightly left.
  const BEARD = curvePts([[15, 15], [14, 19], [13, 23], [14, 26]], 4);
  strokeCurve(spr, BEARD, 3, 1, 3);
  for (let i = 0; i < BEARD.length; i += 3) put(spr, BEARD[i][0] - 1, BEARD[i][1], 4);
  put(spr, 14, 27, 4);

  const out = finish(spr, 1);
  raw(out, 12, 10, 10);
  raw(out, 13, 10, 5);
  raw(out, 10, 12, 5);
  raw(out, 39, 28, 7);
  raw(out, 22, 44, 7);
  return out;
}

/** A hound's head in profile, facing left, 17x14: gaunt skull, long muzzle, open jaw. */
function houndHeadNew(variant: 0 | 1 | 2): Sprite {
  const W = 17;
  const H = 14;
  const spr = blank(W, H);
  // Cranium: small, high, set back.
  discS(spr, 11.4, 4.4, 3.8, 3.1, 3);
  // Upper jaw and muzzle, long and low.
  poly(spr, [[11, 2.6], [7, 3.2], [2.6, 4.8], [0.4, 6], [0.6, 7.6], [3, 7.8], [11, 7.4]], 3);
  // Nose tip: dark, with one wet point.
  put(spr, 0, 6, 1);
  put(spr, 0, 7, 1);
  put(spr, 1, 5, 5);
  // Open mouth: a black wedge, deeper at the hinge.
  poly(spr, [[10.5, 7.2], [1, 7.6], [1.2, 9], [10.5, 9.2]], 0);
  // Lower jaw, dropped.
  poly(spr, [[10.8, 8.8], [4, 8.6], [1.6, 9.4], [2, 10.8], [5.5, 11.2], [11, 10.8]], 3);
  put(spr, 3, 10, 5);
  put(spr, 7, 10, 4);
  // Teeth: upper fangs pointing down, lower teeth pointing up, none of them pure white.
  for (const tx of [2, 5, 8]) {
    put(spr, tx, 7.4, 5);
    put(spr, tx, 8.4, 4);
  }
  for (const tx of [3.5, 6.5, 9.5]) {
    put(spr, tx, 9.2, 4);
    put(spr, tx, 8.6, 5);
  }
  // Ears laid back along the skull, short and wide rather than deer-antler spikes; the
  // rear one is torn short on the torn-jaw head.
  poly(spr, [[10, 3], [8.6, 1.4], [12.4, 1.8]], 2);
  poly(spr, [[13.2, 3.2], [14.2, 1.4], [15.6, 3.6]], 2);
  put(spr, 12, 1.8, 4);
  put(spr, 15, 1.8, 3);
  if (variant === 2) clear(spr, 15, 1);
  // Brow and hollow cheek.
  lineS(spr, 6.6, 4.2, 13, 3.4, 1);
  put(spr, 7, 3.4, 4);
  put(spr, 9, 8, 1);
  put(spr, 10, 8.4, 1);
  put(spr, 8, 5.6, 4);
  // Eye socket: one head still sees, one is sewn shut, one is only a scar.
  for (let x = 9; x <= 11; x++) {
    put(spr, x, 4, 1);
    put(spr, x, 5, 1);
  }
  if (variant === 0) {
    put(spr, 10, 5, 7);
  } else if (variant === 1) {
    put(spr, 9, 4, 4);
    put(spr, 11, 6, 4);
    put(spr, 11, 4, 4);
    put(spr, 9, 6, 4);
  } else {
    put(spr, 9, 4, 4);
    put(spr, 11, 5, 4);
    put(spr, 10, 6, 4);
  }
  // Neck stub.
  for (let y = 5; y <= 10; y++) {
    for (let x = 15; x < W; x++) put(spr, x, y, 2);
  }
  if (variant === 2) {
    // The lower jaw is torn away on one side; a strip of gum hangs where it was.
    clear(spr, 2, 10);
    clear(spr, 3, 10);
    clear(spr, 2, 11);
    clear(spr, 3, 11);
    clear(spr, 6, 11);
    clear(spr, 7, 11);
    strokeCurve(spr, curvePts([[6, 9.6], [6.6, 11], [5.6, 12.6]], 4), 2.2, 1, 4);
    put(spr, 5, 12, 5);
  }
  return spr;
}

/** Cerberus: one starved body, three gaunt heads, three paws on the ground. */
function makeCerberusNew(): Sprite {
  const w = 56;
  const h = 48;
  const spr = blank(w, h);

  // Tail behind the hip: a whip arcing up the far right edge with a ragged tuft, clear
  // of the third head.
  const tail = curvePts([[43, 26], [47, 24], [51, 22], [54, 17], [55, 10], [54, 5]], 5);
  strokeCurve(spr, tail, 3.2, 1.2, 3);
  for (let i = 0; i < tail.length; i += 2) put(spr, tail[i][0] - 0.8, tail[i][1], 5);
  poly(spr, [[54, 5], [51, 4], [53, 2], [55, 1], [55, 4], [55, 7]], 3);
  put(spr, 53, 2, 4);
  put(spr, 55, 3, 4);

  // Far hind leg: hanging limp off the ground, not carrying weight. Drawn before the
  // torso so its root disappears into the hip.
  limbS(spr, 43, 28, 46, 34, 3.6, 2.4, 2);
  limbS(spr, 46, 34, 45, 37, 2.4, 2, 2);
  discS(spr, 45, 38, 2.2, 1.5, 2);
  put(spr, 44, 39, 3);
  put(spr, 46, 39, 3);

  // Torso: deep chest at the shoulder, cut back hard at the belly.
  const TORSO: Array<[number, number, number]> = [
    [20, 22, 36], [21, 20, 39], [22, 19, 41], [23, 18, 42], [24, 17, 43], [25, 16, 43],
    [26, 16, 43], [27, 17, 42], [28, 18, 40], [29, 19, 38], [30, 20, 36], [31, 21, 35],
    [32, 22, 34], [33, 23, 33],
  ];
  for (const [y, l, r] of TORSO) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 2;
      if (d < 3) f = 4;
      else if (d < 6) f = 3;
      if (dr < 1) f = 0;
      put(spr, x, y, f);
    }
  }
  discS(spr, 21, 23, 5.5, 4, 3);
  discS(spr, 40, 25, 4.8, 3.4, 3);
  // Spine: separate vertebrae standing up along the back, lit on their left faces.
  for (let x = 22; x <= 42; x += 4) {
    const y = 20 + Math.round(Math.sin(x * 0.24) * 1.2);
    poly(spr, [[x - 2, y + 1], [x, y - 2.4], [x + 2, y + 1]], 3);
    put(spr, x, y - 2, 5);
    put(spr, x - 1, y, 4);
  }
  // Ribs through the hide: four curved cuts on the near flank with lit lips.
  for (let i = 0; i < 4; i++) {
    const x0 = 25 + i * 4;
    crease(spr, [[x0, 23], [x0 + 1.8, 27], [x0, 31]], 0, 4, 9);
  }
  put(spr, 42, 24, 4);
  put(spr, 42, 25, 5);
  put(spr, 42, 26, 4);

  // Grounded legs: thick at the shoulder, thin at the wrist, elbows bent the wrong way.
  limbS(spr, 20, 29, 16, 37, 5.4, 3.4, 3);
  lineS(spr, 19.4, 30, 15.4, 37, 4);
  limbS(spr, 16, 37, 18, 42, 3.2, 2.4, 3);
  lineS(spr, 15.4, 37.5, 17.4, 42, 4);
  limbS(spr, 27, 30, 26, 38, 5, 3.2, 3);
  lineS(spr, 26.4, 31, 25.4, 38, 4);
  limbS(spr, 26, 38, 27, 43, 3, 2.2, 3);
  limbS(spr, 38, 29, 37, 36, 5.4, 3.4, 3);
  lineS(spr, 37.2, 30, 36.4, 36, 4);
  limbS(spr, 37, 36, 40, 40, 3.2, 2.4, 3);
  limbS(spr, 40, 40, 38, 43, 2.4, 2.2, 3);
  // Paws: splayed toes with claws, only for the three weight-bearing legs.
  const paw = (px: number, py: number, dir: number, tone: number): void => {
    discS(spr, px, py, 3.4, 2, tone);
    for (let k = -1; k <= 1; k++) {
      const tx = px + k * 2.4;
      discS(spr, tx, py + 1, 1.2, 1.4, tone + 1);
      lineS(spr, tx + dir * 0.6, py + 2, tx + dir * 1.6, py + 3, 4);
    }
  };
  paw(17, 44, -1, 3);
  paw(26, 44, -1, 3);
  paw(39, 44, -1, 3);

  // Three necks spring from one knot of shoulders, fanning out to the heads, each
  // meeting the back of its skull rather than the jaw.
  limbS(spr, 20, 23, 13, 25, 8, 6, 3);
  limbS(spr, 26, 21, 30, 15, 8, 6, 3);
  limbS(spr, 35, 22, 43, 17, 7, 5.6, 2);
  // Ruff of matted mane where the necks meet the chest.
  discS(spr, 16, 25, 4, 3.2, 2);
  discS(spr, 24, 23, 5, 3.6, 2);
  discS(spr, 33, 23, 4.2, 3.2, 2);
  for (const [tx, ty] of [[14, 27], [18, 28], [22, 27], [27, 27], [31, 26], [35, 26]] as const) {
    put(spr, tx, ty, 4);
  }

  // Three heads last, so their silhouettes cut the necks cleanly: low left, high
  // centre, and the torn-jawed one turned away above the back at upper right.
  stamp(spr, houndHeadNew(0), 0, 16);
  stamp(spr, houndHeadNew(1), 16, 2);
  stamp(spr, houndHeadNew(2), 34, 7);

  const out = finish(spr, 1);
  raw(out, 10, 21, 10);
  raw(out, 9, 21, 5);
  raw(out, 45, 39, 4);
  return out;
}

/** The Furies: three winged sisters, blood on their hands, hair that moves on its own. */
function makeFuriesNew(): Sprite {
  const w = 48;
  const h = 56;
  const spr = blank(w, h);

  // One snake of the hair: a wavering stem rising from the scalp with a small head.
  const snake = (x0: number, y0: number, len: number, bend: number, dir: number): void => {
    const ctrl: Pt[] = [];
    for (let k = 0; k <= 4; k++) {
      const t = k / 4;
      ctrl.push([x0 + Math.sin(t * Math.PI * 1.35 + bend) * 2.6 * dir, y0 - t * len]);
    }
    const pts = curvePts(ctrl, 4);
    strokeCurve(spr, pts, 3, 1.4, 3);
    const hx = pts[pts.length - 1][0];
    const hy = pts[pts.length - 1][1];
    discS(spr, hx, hy, 1.7, 1.5, 3);
    put(spr, hx - 1, hy - 1, 5);
  };

  // Wings behind everything: the sisters' are lower and clipped; the centre's are
  // deliberately unequal, left raised and taut, right drooping with a torn trailing edge.
  wingFan(spr, 11, 26, [[0, 19], [1, 28], [5, 33]], 0.15, 3, 5);
  wingFan(spr, 37, 27, [[47, 23], [46, 32], [42, 36]], 0.15, 3, 5);
  wingFan(spr, 19, 22, [[0, 9], [1, 19], [5, 26], [9, 30]], 0.15, 4, 7);
  wingFan(spr, 29, 22, [[47, 8], [46, 19], [41, 28]], 0.15, 3, 6);
  for (const [x, y] of [[40, 30], [41, 29], [41, 28], [42, 27], [43, 27], [43, 26]] as const) clear(spr, x, y);
  for (const [x, y] of [[43, 34], [44, 33], [44, 32]] as const) clear(spr, x, y);

  // The two sisters behind: lower, turned in toward the middle, each with her own
  // snakes and an arm reaching out of the dark.
  const sister = (cx: number, headY: number, shoulderY: number, hemY: number, base: number): void => {
    for (let y = shoulderY; y <= hemY; y++) {
      const t = (y - shoulderY) / Math.max(1, hemY - shoulderY);
      const half = 4.5 + t * 3 + Math.sin(t * Math.PI) * 0.8;
      const l = Math.round(cx - half);
      const r = Math.round(cx + half);
      for (let x = l; x <= r; x++) {
        let f = base;
        if (x <= l + 1) f = base + 2;
        if (x >= r - 1) f = base - 1;
        put(spr, x, y, f);
      }
    }
    for (let x = Math.round(cx - 8); x <= Math.round(cx + 7); x++) {
      if (rand2(x, 3, 31) < 0.3) continue;
      const len = 1 + Math.floor(rand2(x, 5, 37) * 4);
      for (let k = 0; k < len; k++) put(spr, x, hemY + 1 + k, 2);
    }
    for (let y = headY + 3; y < shoulderY; y++) {
      for (let x = Math.round(cx - 2); x <= Math.round(cx + 2); x++) put(spr, x, y, 2);
    }
    discS(spr, cx, headY, 3.4, 4, 3);
    put(spr, cx - 1, headY + 4, 3);
    put(spr, cx, headY + 4, 3);
    for (let x = Math.round(cx - 2); x <= Math.round(cx + 1); x++) put(spr, x, headY - 1, 1);
    snake(cx - 2, headY - 3, 5, 0.4, -1);
    snake(cx + 1, headY - 4, 7, 1.1, 1);
    snake(cx + 3, headY - 2, 4, 2.0, 1);
    const dir = cx < 24 ? -1 : 1;
    limbS(spr, cx + dir * 4, shoulderY + 3, cx + dir * 8, shoulderY + 11, 3, 2, 3);
    discS(spr, cx + dir * 8.5, shoulderY + 12, 1.6, 1.6, 3);
  };
  // Sisters further out and the middle body pulled in below the waist: at x12/x36 the
  // three gowns overlapped into one dark mass with three heads (round 8).
  sister(8, 19, 25, 46, 2);
  sister(40, 21, 27, 47, 2);

  // The middle sister: taller, with a body that is really there.
  const BODY: Array<[number, number, number]> = [
    [19, 20, 28], [20, 18, 30], [21, 17, 31], [22, 17, 31], [23, 18, 31], [24, 18, 31],
    [25, 18, 31], [26, 18, 30], [27, 18, 30], [28, 19, 30], [29, 19, 29], [30, 19, 29],
    [31, 20, 29], [32, 20, 29], [33, 20, 30], [34, 19, 30], [35, 19, 31], [36, 18, 31],
    [37, 18, 32], [38, 18, 32], [39, 17, 32], [40, 17, 33], [41, 17, 33], [42, 18, 32],
    [43, 18, 33], [44, 18, 33], [45, 17, 33], [46, 17, 34], [47, 17, 34], [48, 16, 34],
    [49, 16, 35], [50, 16, 35], [51, 15, 35], [52, 15, 36], [53, 15, 36],
  ];
  for (const [y, l, r] of BODY) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 3;
      if (d < 2) f = 5;
      else if (d < 4) f = 4;
      if (dr < 1) f = 0;
      else if (dr < 4) f = 2;
      put(spr, x, y, f);
    }
  }
  crease(spr, [[21, 25], [20, 34], [20, 44], [18, 51]], 0, 5, 11);
  crease(spr, [[27, 26], [28, 35], [27, 44], [29, 51]], 0, 4, 13);
  // Ragged hem cut by a slow wave: long torn strips rather than random confetti.
  for (let x = 13; x <= 37; x++) {
    const len = 1 + Math.round((Math.sin(x * 0.62 + 0.4) + 1) * 1.4);
    for (let k = 0; k < len; k++) put(spr, x, 54 + k, x % 4 === 0 ? 2 : 3);
  }

  // Arms out to both sides, hands open, long fingers.
  limbS(spr, 19, 23, 15, 30, 4, 2.8, 3);
  lineS(spr, 18.5, 23.5, 14.6, 30, 5);
  limbS(spr, 15, 30, 12, 36, 2.8, 2, 3);
  discS(spr, 11, 37, 1.8, 1.8, 4);
  lineS(spr, 10, 38, 8, 40, 3);
  lineS(spr, 11, 38, 10, 41, 3);
  lineS(spr, 12, 38, 13, 40, 3);
  limbS(spr, 30, 23, 34, 30, 4, 2.8, 3);
  lineS(spr, 29.6, 23.5, 33.4, 30, 4);
  limbS(spr, 34, 30, 37, 36, 2.8, 2, 3);
  discS(spr, 38, 37, 1.8, 1.8, 4);
  lineS(spr, 39, 38, 41, 40, 3);
  lineS(spr, 38, 38, 39, 41, 3);
  lineS(spr, 37, 38, 36, 40, 3);

  // Middle head: gaunt face turned slightly left, black eye sockets, snake hair longer
  // and more varied than either sister's.
  discS(spr, 24, 12, 3.8, 4.4, 3);
  put(spr, 22, 16, 3);
  put(spr, 23, 16, 3);
  put(spr, 25, 16, 3);
  for (let x = 21; x <= 27; x++) put(spr, x, 11, 1);
  put(spr, 21, 10, 4);
  put(spr, 20, 12, 4);
  put(spr, 26, 13, 2);
  for (let y = 14; y <= 18; y++) {
    for (let x = 22; x <= 25; x++) put(spr, x, y, 2);
  }
  snake(21, 9, 7, 0.3, -1);
  snake(23, 8, 11, 0.9, -1);
  snake(25, 8, 9, 1.5, 1);
  snake(27, 9, 12, 2.1, 1);
  snake(29, 10, 6, 2.7, 1);

  const out = finish(spr, 1);
  // Three eyes, ordered loud to quiet: three equal bright points read as a choir.
  raw(out, 22, 11, 10);
  raw(out, 23, 11, 5);
  raw(out, 11, 18, 8);
  raw(out, 35, 20, 6);
  // Blood on the hands and the hem: single pixels only, never a field.
  raw(out, 8, 40, R);
  raw(out, 41, 40, R);
  raw(out, 19, 52, R);
  raw(out, 24, 54, R);
  raw(out, 30, 53, R);
  return out;
}

/** The Malebranche: a wiry hook-clawed devil of the pitch, wings spread, one crook. */
function makeMalebrancheNew(): Sprite {
  const w = 38;
  const h = 56;
  const spr = blank(w, h);

  // Wings: big, unequal, membranes with scalloped trailing edges and lit finger ribs.
  wingFan(spr, 15, 19, [[1, 3], [0, 13], [3, 21], [7, 26]], 0.15, 4, 7);
  wingFan(spr, 23, 19, [[37, 6], [37, 16], [33, 23], [29, 27]], 0.15, 3, 6);
  for (const [x, y] of [[31, 26], [32, 25], [32, 24], [33, 24], [34, 23]] as const) clear(spr, x, y);

  // Tail behind the legs and the hook: thin, with a barbed spade tip.
  const tail = curvePts([[21, 35], [26, 42], [30, 44], [34, 42], [35, 38]], 5);
  strokeCurve(spr, tail, 3, 1.4, 3);
  for (let i = 0; i < tail.length; i += 2) put(spr, tail[i][0], tail[i][1] - 1, 5);
  poly(spr, [[35, 38], [32, 36], [34, 40], [32, 42], [36, 41], [37, 37]], 4);
  put(spr, 35, 37, 6);

  // Torso: narrow, ribs showing through, waist pinched.
  const BODY: Array<[number, number, number]> = [
    [15, 15, 23], [16, 13, 24], [17, 13, 24], [18, 13, 25], [19, 13, 25], [20, 14, 24],
    [21, 14, 24], [22, 14, 24], [23, 14, 24], [24, 14, 24], [25, 14, 24], [26, 15, 23],
    [27, 15, 23], [28, 15, 23], [29, 16, 22], [30, 16, 22], [31, 16, 22], [32, 15, 23],
    [33, 15, 23], [34, 16, 22],
  ];
  for (const [y, l, r] of BODY) {
    for (let x = l; x <= r; x++) {
      const d = x - l;
      const dr = r - x;
      let f = 3;
      if (d < 2) f = 5;
      else if (d < 3) f = 4;
      if (dr < 1) f = 0;
      else if (dr < 3) f = 2;
      put(spr, x, y, f);
    }
  }
  // Ribs: four broken cuts across the chest, lit lips above.
  for (let i = 0; i < 4; i++) {
    const y = 19 + i * 3;
    for (let x = 15; x <= 21 - Math.floor(i * 0.4); x++) {
      if ((x + i) % 5 === 3) continue;
      const yy = y + Math.round((x - 15) * 0.2);
      put(spr, x, yy, 0);
      put(spr, x, yy - 1, 5);
    }
  }
  crease(spr, [[18, 23], [17, 28], [18, 32]], 0, 5, 9);

  // Left arm: hanging, bent at the elbow, three long claw fingers.
  limbS(spr, 15, 17, 10, 24, 4, 3, 3);
  lineS(spr, 14.4, 17.6, 9.4, 24, 5);
  limbS(spr, 10, 24, 8, 32, 3, 2.2, 3);
  lineS(spr, 9.4, 24.4, 7.4, 32, 5);
  discS(spr, 8, 34, 2, 1.9, 4);
  for (const [tx, ty] of [[6, 35], [8, 35], [10, 35]] as const) {
    lineS(spr, tx, ty, tx - 1 + (tx - 8) * 0.4, ty + 4, 4);
  }

  // Right arm: raised, hand gripping the haft of the hook.
  limbS(spr, 23, 17, 27, 21, 4, 3, 3);
  lineS(spr, 22.4, 17.6, 26.4, 21, 4);
  limbS(spr, 27, 21, 29, 26, 3, 2.6, 3);

  // Legs: digitigrade, wide stance, cloven hooves.
  limbS(spr, 16, 32, 12, 39, 5.4, 3.6, 3);
  lineS(spr, 15.4, 32.6, 11.2, 39, 5);
  limbS(spr, 12, 39, 14, 46, 3.6, 2.6, 3);
  lineS(spr, 11.4, 39.4, 13.4, 46, 4);
  limbS(spr, 21, 32, 24, 39, 5.4, 3.6, 3);
  lineS(spr, 20.6, 32.6, 23.4, 39, 4);
  limbS(spr, 24, 39, 22, 46, 3.6, 2.6, 3);
  lineS(spr, 23.4, 39.4, 21.4, 46, 4);
  const hoof = (cx: number, cy: number, tone: number): void => {
    discS(spr, cx - 1.8, cy, 1.8, 2.2, tone);
    discS(spr, cx + 1.8, cy, 1.8, 2.2, tone);
    put(spr, cx - 1.2, cy + 1, tone + 1);
    put(spr, cx + 1.2, cy + 1, tone + 1);
    clear(spr, cx, cy - 2);
    clear(spr, cx, cy - 1);
  };
  hoof(13, 49, 3);
  hoof(22, 49, 3);

  // Head: gaunt, horned, chin like a hook, jagged grin.
  discS(spr, 19, 10, 4, 4.4, 3);
  poly(spr, [[17, 13], [21, 13], [19, 16.5]], 3);
  const hornR = curvePts([[21, 7], [24, 4], [27, 1]], 5);
  strokeCurve(spr, hornR, 3.2, 0.9, 3);
  for (let i = 0; i < hornR.length - 1; i += 2) put(spr, hornR[i][0], hornR[i][1] - 1, 5);
  poly(spr, [[16.4, 7], [14, 5.4], [15.4, 5], [17, 6.4]], 3);
  put(spr, 15, 5, 5);
  poly(spr, [[15.6, 10], [11.4, 9], [15, 12]], 3);
  put(spr, 13, 9.6, 4);
  lineS(spr, 15, 8.4, 21, 8, 1);
  put(spr, 16, 8, 5);
  for (let x = 16; x <= 19; x++) put(spr, x, 9.4, 1);
  put(spr, 17, 9.4, 7);
  for (let x = 16; x <= 21; x++) put(spr, x, 12, 1);
  put(spr, 16, 12, 6);
  put(spr, 18, 12, 6);
  put(spr, 20, 12, 6);
  put(spr, 19, 13, 4);

  // The hook: a dark halo first so it reads as iron in front of the wing, then the lit
  // haft, then a broad crook with a barb at the point.
  for (let y = 38; y >= 21; y--) {
    const x = 30 + (38 - y) * 0.06;
    put(spr, x + 2, y, 0);
    put(spr, x - 1, y, 6);
    put(spr, x, y, 4);
    put(spr, x + 1, y, 1);
  }
  const crook = curvePts([[31, 22], [32, 16], [31, 12], [27, 11], [24, 14], [23, 19], [24, 23]], 6);
  strokeCurve(spr, crook, 5.6, 3.4, 0);
  strokeCurve(spr, crook, 3.8, 2.2, 5);
  for (let i = 0; i < crook.length; i += 2) put(spr, crook[i][0] - 0.8, crook[i][1] - 0.7, 6);
  for (let i = 2; i < crook.length; i += 2) put(spr, crook[i][0] + 0.8, crook[i][1] + 0.8, 1);
  // Barb at the point of the crook, opening upward toward the shank.
  poly(spr, [[24, 23], [28, 19], [26.5, 23.5]], 6);
  put(spr, 28, 18, 7);
  put(spr, 24, 22, 6);
  // Grip: knuckles closed over the haft.
  discS(spr, 29.6, 26, 2.4, 2.2, 4);
  put(spr, 28.6, 25, 5);
  put(spr, 28.6, 27, 5);
  put(spr, 30.6, 25, 3);

  const out = finish(spr, 1);
  raw(out, 17, 9, 10);
  raw(out, 18, 9, 5);
  raw(out, 12, 9, 5);
  raw(out, 23, 24, 6);
  raw(out, 35, 37, 6);
  return out;
}

export const ROSTER_SPRITES: Record<string, Sprite[]> = {
  // Circle I replacements (HANDOFF P1-1).
  charon: [makeCharon()],
  whirlwind: [makeWhirlwindNew()],
  minos: [makeMinosNew()],
  cerberus: [makeCerberusNew()],
  plutus: [makePlutusNew()],
  phlegyas: [makePhlegyasNew()],
  furies: [makeFuriesNew()],
  medusa: [makeMedusaNew()],
  malebranche: [makeMalebrancheNew()],
  geryon: [makeGeryonNew()],

  // Circle II — Burning Ladder.
  satan_cast_out: [makeWinged({ seed: 11, w: 54, h: 60, span: 20, drop: 19, horns: true })],
  satan_enthroned: [makeEnthroned({ variant: 'satan', seed: 21 })],
  beelzebub: [makeWinged({ seed: 13, w: 48, h: 58, span: 14, drop: 22, pairs: 2, bloated: true, horns: false })],
  moloch: [makeEnthroned({ variant: 'moloch', seed: 23 })],
  belial: [makeRobed({ variant: 'belial', seed: 25 })],
  mammon: [makeRobed({ variant: 'mammon', seed: 27 })],
  nine_day_fallen: [makeFallingCrowd(41)],
  sin_death: [makeSinDeath(42)],
  mulciber: [makeSmith(43)],

  // Circle III — Mist-Throat.
  kurtz: [makeRobed({ variant: 'orator', seed: 31 })],
  manager: [makeRobed({ variant: 'manager', seed: 33 })],
  russian: [makeRussian(44)],
  jungles_throat: [makeThroat(45)],
  ivory_queen: [makeRobed({ variant: 'queen', seed: 37 })],
  severed_heads: [makeStakes(46)],

  // Circle IV — Juniper Tree.
  mephistopheles: [makeMephisto(47)],
  black_poodle: [makeBeast({ variant: 'poodle', seed: 43 })],
  gretchen: [makeMaiden(48)],
  juniper_child: [makeBirdChild(49)],
  earth_spirit: [makeRobed({ variant: 'earth', seed: 47 })],
  homunculus: [makeVial(50)],
  valentin: [makeGhostDuelist(51)],

  // Circle V — R'lyeh.
  cthulhu: [makeCthulhu(52)],
  nyarlathotep: [makeRobed({ variant: 'pharaoh', seed: 51 })],
  shoggoth: [makeShoggoth(53)],
  hastur: [makeKingInYellow(54)],
  dagon: [makeDagon(55)],
  migo: [makeMigo(56)],
  hound: [makeBeast({ variant: 'hound', seed: 57 })],
  brown_jenkin: [makeBrownJenkin(57)],
  azathoth: [makeAzathoth(58)],

  // Circle VI — Iron Crown.
  morgoth: [makeEnthroned({ variant: 'morgoth', seed: 61 })],
  sauron: [makeSauron(59)],
  gothmog: [makeWinged({ seed: 63, w: 56, h: 58, span: 18, drop: 19, whip: true, horns: true })],
  ungoliant: [makeSpider(60)],
  glaurung: [makeDragon(61)],
  werewolves: [makeBeast({ variant: 'wolf', seed: 67, howl: true })],
  carcharoth: [makeBeast({ variant: 'wolf', seed: 69, glow: true, w: 48, h: 38 })],

  // Circle VII — Masque.
  red_death: [makeReaper(62)],
  prospero: [makeProspero(63)],
  ebony_clock: [makeClock(64)],
  black_cat: [makeBeast({ variant: 'cat', seed: 73 })],
  telltale_heart: [makeHeart(65)],
  hop_frog: [makeJester(66)],
  imp_perverse: [makeImp(67)],

  // Circle VIII — Belltower.
  quasimodo: [makeHunchback(68)],
  frollo: [makeCleric(69)],
  gargoyle_choir: [makeGargoyles(70)],
  chimeras: [makeWinged({ seed: 81, w: 42, h: 54, span: 16, drop: 18, horns: true })],
  djali: [makeBeast({ variant: 'goat', seed: 83 })],
  jehan: [makeRogue(71)],

  // Circle IX — Ice Hell.
  lucifer: [makeEnthroned({ variant: 'lucifer', seed: 91 })],
  three_faces: [makeThreeFaces(72)],
  previous_nameless: [makePilgrim(73)],
};
