/**
 * THE NAMELESS — 32x46, soles on the bottom row.
 *
 * The first version was a bell: shoulders, a widening robe, two boots. It read as a
 * chess piece. This one is built the way the engravings that this game is copying are
 * built — a long thin body, arms hanging past the hip with air between arm and ribs,
 * a robe torn into strips, bare shins under it. Ratio is about five heads; anything
 * shorter reads as a mascot.
 *
 * Everything is a span per row so a row can be retuned without redrawing the figure.
 * Silhouette first, then `form` gives the volume, then `rimLight` puts the one light
 * source on the left edge, then folds and the hood void are painted in last.
 */

import { art, blank, shiftBand, clone, stamp } from '../../render/art';
import type { Sprite } from '../../render/surface';

export const PLAYER_W = 32;
export const PLAYER_H = 46;

type Spans = Array<[number, number]>;

/** Filled ranges per row. Gaps are the negative space that keeps the figure readable. */
const ROWS: Spans[] = [
  [[15, 17]],
  [[14, 18]],
  [[13, 19]],
  [[12, 20]],
  [[12, 20]],
  [[12, 20]],
  [[12, 20]],
  [[12, 20]],
  [[13, 19]],
  [[13, 19]],
  [[11, 21]],
  [[9, 23]],
  [[8, 24]],
  [[8, 24]],
  [[8, 24]],
  [[8, 24]],
  [[9, 23]],
  [[9, 23]],
  [[9, 23]],
  [[9, 23]],
  [[9, 23]],
  [[9, 23]],
  [[8, 24]],
  [[8, 10], [12, 20], [21, 23]],
  [[7, 10], [12, 20], [21, 24]],
  [[8, 11], [12, 20], [20, 23]],
  [[10, 22]],
  [[10, 21]],
  [[10, 21]],
  [[11, 20]],
  [[10, 20]],
  [[10, 19]],
  [[9, 20]],
  [[9, 19]],
  [[9, 20]],
  [[8, 19]],
  [[8, 19]],
  [[8, 18]],
  [[7, 18]],
  [[7, 17], [19, 20]],
  [[6, 9], [11, 14], [16, 18]],
  [[7, 9], [12, 15], [16, 18]],
  [[8, 9], [13, 15], [17, 18]],
  [[11, 14], [18, 20]],
  [[11, 14], [18, 21]],
  [[10, 14], [19, 21]],
];

function buildBase(): Sprite {
  const spr = blank(PLAYER_W, PLAYER_H);
  const filled = (x: number, y: number): boolean => spr.px[y * PLAYER_W + x] !== 0;
  const set = (x: number, y: number, tone: number): void => {
    if (x < 0 || x >= PLAYER_W || y < 0 || y >= PLAYER_H) return;
    spr.px[y * PLAYER_W + x] = tone + 1;
  };
  const paint = (x: number, y: number, tone: number): void => {
    if (x < 0 || x >= PLAYER_W || y < 0 || y >= PLAYER_H) return;
    if (!filled(x, y)) return;
    spr.px[y * PLAYER_W + x] = tone + 1;
  };

  // 1) Silhouette at cloth shadow tone (1); the lit planes are painted in over it.
  for (let y = 0; y < ROWS.length; y++) {
    for (const [l, r] of ROWS[y]) {
      for (let x = l; x <= r; x++) set(x, y, 1);
    }
  }

  // 2) Key light from the top-left. The body stays near-black (0-2) so the silhouette
  //    reads against grey ash; the lit cut is a narrow rim (3-6) on the left edge of each
  //    span, brightest on the upper body, and the right edge falls to 0. Pushing cloth
  //    mid-tones into 3-4 matched the ground tone and turned the figure into camouflage.
  for (let y = 0; y < ROWS.length; y++) {
    for (const [l, r] of ROWS[y]) {
      const w = r - l + 1;
      const rim = y <= 12 ? 6 : y <= 26 ? 5 : y <= 40 ? 4 : 3;
      for (let x = l; x <= r; x++) {
        const d = x - l;
        const e = r - x;
        if (w >= 6) {
          if (d === 0) set(x, y, rim);
          else if (d === 1) set(x, y, Math.max(2, rim - 2));
          else if (d === 2) set(x, y, 2);
          else if (e === 0) set(x, y, 0);
          else if (e === 1) set(x, y, 1);
          else set(x, y, 2);
        } else if (w >= 3) {
          if (d === 0) set(x, y, Math.max(3, rim - 1));
          else if (e === 0) set(x, y, 1);
          else set(x, y, 2);
        } else if (w === 2) {
          set(x, y, d === 0 ? Math.max(3, rim - 1) : 1);
        } else {
          set(x, y, 3);
        }
      }
    }
  }

  // 3) The hood. Crown and brim catch the key light; the face is a hole, not a face.
  const crown: Array<[number, number, number]> = [
    [15, 0, 6], [16, 0, 7], [17, 0, 4],
    [14, 1, 5], [15, 1, 6], [16, 1, 6], [17, 1, 5], [18, 1, 2],
    [13, 2, 5], [14, 2, 5], [15, 2, 4], [16, 2, 4], [17, 2, 3], [18, 2, 2], [19, 2, 1],
  ];
  for (const [x, y, t] of crown) paint(x, y, t);
  // Void: rows 3..8, one pixel inset top and bottom so the cloth hangs over the brow.
  for (let y = 3; y <= 8; y++) {
    const inset = y === 3 || y === 8 ? 1 : 0;
    for (let x = 13 + inset; x <= 19 - inset; x++) paint(x, y, 0);
  }
  // Hood rim: bright left edge running down beside the void, faint right edge.
  paint(12, 3, 5);
  paint(12, 4, 5);
  paint(12, 5, 4);
  paint(12, 6, 4);
  paint(12, 7, 3);
  paint(20, 3, 1);
  paint(20, 4, 1);
  paint(20, 5, 1);
  paint(20, 6, 1);
  paint(20, 7, 0);
  // One pale point. Two eyes make it a mask; one makes it look back.
  paint(15, 5, 8);
  paint(16, 6, 1);

  // 4) Mantle over the shoulders: a lit band with a ragged lower edge, bright on the
  //    left shoulder, falling to black on the right.
  for (let x = 11; x <= 21; x++) {
    const t = x <= 12 ? 6 : x <= 14 ? 4 : x <= 16 ? 3 : x <= 18 ? 2 : 1;
    paint(x, 11, t);
  }
  for (let x = 9; x <= 23; x++) {
    const t = x <= 11 ? 5 : x <= 14 ? 4 : x <= 16 ? 3 : x <= 19 ? 2 : x <= 21 ? 1 : 0;
    paint(x, 12, t);
  }
  for (let x = 8; x <= 24; x++) {
    const notch = x === 11 || x === 17 || x === 22;
    const t = notch ? 0 : x <= 10 ? 5 : x <= 13 ? 4 : x <= 15 ? 3 : x <= 18 ? 2 : x <= 20 ? 1 : 0;
    paint(x, 13, t);
  }

  // 5) Cloak body with three long creases. Each crease is a dark seam with a one-pixel
  //    lit ridge on its left; they start and stop so the cloth never becomes a ribcage.
  for (let y = 14; y <= 38; y++) {
    for (const [l, r] of ROWS[y]) {
      if (r - l < 10) continue;
      for (let x = l; x <= r; x++) {
        if (spr.px[y * PLAYER_W + x] === 0) continue;
        const rel = x - l;
        const fromR = r - x;
        const rim = y <= 26 ? 5 : 4;
        if (rel <= 1) paint(x, y, rel === 0 ? rim : Math.max(2, rim - 2));
        else if (fromR <= 1) paint(x, y, fromR === 0 ? 0 : 1);
        else paint(x, y, rel < (r - l) / 2 ? 2 : 1);
      }
    }
  }
  for (const [cx, y0, y1] of [
    [13, 15, 27],
    [16, 17, 34],
    [19, 21, 38],
  ] as const) {
    for (let y = y0; y <= y1; y++) {
      if (y % 5 === 0) continue;
      paint(cx, y, 0);
      if (y % 2 === 0) paint(cx + 1, y, 2);
      if (y % 3 === 0) paint(cx - 1, y, 3);
    }
  }
  // Belt rope and knot at the waist: a small lit horizontal break.
  for (let x = 10; x <= 19; x++) paint(x, 22, x <= 12 ? 4 : x <= 15 ? 3 : 1);
  paint(12, 23, 3);
  paint(12, 24, 2);

  // 6) Arms hanging past the hip with air between arm and ribs. Darken the sleeve's
  //    inner edge, keep the hand as a knot with lit knuckles.
  for (let y = 14; y <= 24; y++) {
    if (filled(11, y)) paint(11, y, 0);
    if (filled(21, y)) paint(21, y, 0);
    if (filled(8, y)) paint(8, y, y % 3 === 0 ? 2 : 3);
    if (filled(24, y)) paint(24, y, 0);
  }
  for (const x of [8, 9, 22, 23]) {
    paint(x, 23, 0);
    paint(x, 24, 0);
  }
  paint(8, 25, 4);
  paint(9, 25, 3);
  paint(23, 25, 3);
  paint(24, 25, 2);

  // 7) Ragged shoulder notches and sleeve openings: small cut-outs that break the coat.
  paint(11, 11, 0);
  paint(20, 12, 0);
  paint(7, 13, 0);
  paint(24, 13, 0);

  // 8) Torn hem: the lit left strips keep a 3 at the tip, the rest sinks to 1-2.
  paint(6, 40, 3);
  paint(7, 40, 2);
  paint(11, 40, 3);
  paint(12, 40, 2);
  paint(17, 40, 3);
  paint(18, 40, 2);
  for (let y = 41; y <= 42; y++) {
    for (let x = 0; x < PLAYER_W; x++) {
      if (!filled(x, y)) continue;
      const t = spr.px[y * PLAYER_W + x] - 1;
      if (t >= 3) paint(x, y, 2);
      else if (t === 0 && (x + y) % 2 === 0) paint(x, y, 1);
    }
  }

  // 9) Bare shins and feet, deliberately unlit; the left toe takes the one pale edge.
  for (let y = 43; y <= 45; y++) {
    for (let x = 0; x < PLAYER_W; x++) {
      if (filled(x, y)) paint(x, y, 1);
    }
  }
  paint(11, 43, 2);
  paint(18, 43, 2);
  paint(10, 45, 2);
  paint(19, 45, 2);

  return spr;
}

const BASE = buildBase();

function buildFrames(): { idle: Sprite[]; walk: Sprite[] } {
  const stance = clone(BASE);
  // Breathing: the chest rises one pixel, the hem stays nailed to the ground.
  const breathe = shiftBand(clone(BASE), 12, 21, 0, 1);
  const stepL = shiftBand(clone(BASE), 40, 45, -1, 0);
  const stepR = shiftBand(clone(BASE), 40, 45, 1, 0);
  const sway = shiftBand(clone(BASE), 0, 11, 1, 0);

  return {
    idle: [stance, breathe, stance, sway],
    walk: [stepL, sway, stance, stepR, sway, stance],
  };
}

export const BODY = buildFrames();

/* ------------------------------------------------------------------------- */
/* Organ overlays: full frames with an explicit offset onto the base rig.      */
/* ------------------------------------------------------------------------- */

export interface Overlay {
  sprite: Sprite;
  x: number;
  y: number;
}

export const OVERLAYS: Record<string, Overlay> = {
  // The left socket burns out into a vertical slit.
  eye: {
    x: 12,
    y: 4,
    sprite: art(
      'ash',
      `
00
VV
V1
00
`,
    ),
  },
  // Gills split open at the throat, under the jaw.
  throat: {
    x: 10,
    y: 10,
    sprite: art(
      'ash',
      `
0.0....0.0
.0.0..0.0
0.0....0.0
`,
    ),
  },
  // Fingers lengthen and curve backward over the hand.
  hand: {
    x: 21,
    y: 23,
    sprite: art(
      'ash',
      `
...00
..055
.0550
0550
.00
`,
    ),
  },
  // Shoulder blades pierce the cloak.
  wing: {
    x: 0,
    y: 7,
    sprite: art(
      'ash',
      `
...000...................000
..05550.................05550
..055550...............055550
..0555550.............0555550
..05555540...........04555550
..05555540...........04555550
...0555540...........0455550
....055540...........045550
.....05540...........04550
......0440...........0440
`,
    ),
  },
  // Abdomen swells and churns.
  belly: {
    x: 10,
    y: 22,
    sprite: art(
      'ash',
      `
..000000
.0112220
.0122200
..01110
`,
    ),
  },
  // Speech returns as a doubled echo: a second mouth under the first.
  voice: {
    x: 14,
    y: 7,
    sprite: art(
      'ash',
      `
00
V0
`,
    ),
  },
  // A second, wrong-coloured heart visible through the chest.
  heart: {
    x: 13,
    y: 20,
    sprite: art(
      'ash',
      `
.0000
0R220
0R200
.00
`,
    ),
  },
};

/** The seven wounds. Small, permanent, dentitions differ. */
export const BITES: Sprite[] = [
  art(
    'ash',
    `
.00.00
.00.00
`,
  ),
  art(
    'ash',
    `
.00.00
0.....0
.00.00
`,
  ),
  art(
    'ash',
    `
000000
.0.0.0
`,
  ),
];

export type BiteAnchor =
  | 'neck_left'
  | 'neck_right'
  | 'shoulder'
  | 'ribs'
  | 'thigh'
  | 'wrist'
  | 'jaw';

export const BITE_ANCHORS: Record<BiteAnchor, { x: number; y: number }> = {
  neck_left: { x: 11, y: 10 },
  neck_right: { x: 18, y: 10 },
  shoulder: { x: 7, y: 14 },
  ribs: { x: 18, y: 22 },
  thigh: { x: 11, y: 34 },
  wrist: { x: 23, y: 24 },
  jaw: { x: 13, y: 8 },
};

export function composePlayer(
  frame: Sprite,
  slots: Array<keyof typeof OVERLAYS>,
  bites: BiteAnchor[],
): Sprite {
  const out = clone(frame);
  for (const slot of slots) {
    const overlay = OVERLAYS[slot];
    if (overlay) stamp(out, overlay.sprite, overlay.x, overlay.y);
  }
  bites.forEach((anchor, i) => {
    const at = BITE_ANCHORS[anchor];
    stamp(out, BITES[i % BITES.length], at.x, at.y);
  });
  return out;
}

export const PLAYER_EMPTY = blank(PLAYER_W, PLAYER_H);
