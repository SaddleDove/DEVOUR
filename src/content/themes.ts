/**
 * Circle palettes. All world art is authored once in the ash ramp; each Circle passes it
 * through the same 12-slot map, so props, terrain, corpses and the player mutate together
 * without duplicating a single sprite. `themeLut` leaves accent slots (58+) alone, except
 * in Circle IX where every warm accent is remapped into ICE (docs/06 §2.7: zero warm pixels
 * in Ice Hell).
 */

import { PALETTE_RGBA, type Lut } from '../render/palette';

export interface CircleTheme {
  circle: number;
  numeral: string;
  name: string;
  /** Ash slot 0..11 -> palette index. */
  map: readonly number[];
  /** Ground mist thin/thick palette indices. */
  fog: readonly [number, number];
}

const ASH = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
// Circle II keeps the dark ash floor (0..4) and puts ember in the lit slots only, the same
// way BLOOD does: a full ember wash collapsed the frame to two values (round 9).
const EMBER = [0, 1, 2, 3, 4, 17, 18, 19, 20, 21, 22, 58] as const;
const ABYSS = [0, 1, 23, 24, 25, 26, 27, 28, 29, 30, 34, 58] as const;
// Circle IV and VII keep the ash plain and road (slots 0..4) so the silhouette and the
// lit way forward still read, and put the Circle's colour into the upper slots: rim
// lights, prop highlights, road grit (5..11). Mapping slots 2..5 onto blood 35..39 made
// the whole frame a flat crimson wash in which the player vanished (round 8).
const BLOOD = [0, 1, 2, 3, 38, 39, 40, 41, 42, 43, 44, 58] as const;
const RLYEH = [0, 1, 23, 24, 25, 26, 27, 28, 29, 30, 51, 56] as const;
const IRON = [0, 1, 2, 12, 13, 14, 15, 16, 17, 62, 21, 22] as const;
const MASQUE = [0, 1, 2, 3, 37, 38, 60, 39, 40, 41, 43, 58] as const;
const BELL = [0, 1, 2, 3, 4, 46, 47, 48, 49, 53, 9, 11] as const;
const ICE = [0, 1, 46, 47, 48, 49, 50, 51, 52, 53, 55, 57] as const;

export const THEMES: Record<number, CircleTheme> = {
  1: {
    circle: 1,
    numeral: 'I',
    name: 'GRAY PLAIN',
    map: ASH,
    fog: [4, 5],
  },
  2: {
    circle: 2,
    numeral: 'II',
    name: 'BURNING LADDER',
    map: EMBER,
    fog: [15, 16],
  },
  3: {
    circle: 3,
    numeral: 'III',
    name: 'MIST-THROAT',
    map: ABYSS,
    fog: [26, 28],
  },
  4: {
    circle: 4,
    numeral: 'IV',
    name: 'JUNIPER TREE',
    map: BLOOD,
    fog: [38, 39],
  },
  5: {
    circle: 5,
    numeral: 'V',
    name: "R'LYEH",
    map: RLYEH,
    fog: [27, 29],
  },
  6: {
    circle: 6,
    numeral: 'VI',
    name: 'IRON CROWN',
    map: IRON,
    fog: [14, 16],
  },
  7: {
    circle: 7,
    numeral: 'VII',
    name: 'MASQUE',
    map: MASQUE,
    fog: [38, 39],
  },
  8: {
    circle: 8,
    numeral: 'VIII',
    name: 'BELLTOWER',
    map: BELL,
    fog: [47, 49],
  },
  9: {
    circle: 9,
    numeral: 'IX',
    name: 'ICE HELL',
    map: ICE,
    fog: [49, 51],
  },
};

/** Warm -> cold accents for Circle IX: ember, blood, ivory, gold, violet, green, iron. */
const COLD_ACCENT: Record<number, number> = {};
for (let i = 12; i <= 22; i++) COLD_ACCENT[i] = 49 + ((i - 12) % 5);
for (let i = 35; i <= 45; i++) COLD_ACCENT[i] = 49 + ((i - 35) % 5);
COLD_ACCENT[58] = 56;
COLD_ACCENT[59] = 56;
COLD_ACCENT[60] = 52;
COLD_ACCENT[61] = 51;
COLD_ACCENT[62] = 50;
for (let i = 46; i <= 57; i++) COLD_ACCENT[i] = i;
COLD_ACCENT[63] = 63;

const LUT_CACHE = new Map<number, Lut>();

export function themeLut(circle: number): Lut {
  const c = Math.max(1, Math.min(9, circle | 0));
  const hit = LUT_CACHE.get(c);
  if (hit) return hit;
  const theme = THEMES[c];
  const lut = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    let idx = i;
    if (i < 12) idx = theme.map[i];
    else if (c === 9) idx = COLD_ACCENT[i] ?? theme.map[i < 12 ? i : 9];
    lut[i] = PALETTE_RGBA[idx];
  }
  LUT_CACHE.set(c, lut);
  return lut;
}

export function themeFor(circle: number): CircleTheme {
  return THEMES[Math.max(1, Math.min(9, circle | 0))] ?? THEMES[1];
}
