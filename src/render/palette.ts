/**
 * The locked 64-colour master palette (docs/06_ART_AUDIO_BIBLE.md §2).
 *
 * Order is load-bearing: sprite index buffers reference palette slots by number,
 * so this array must stay byte-identical to assets/palettes/master_64.gpl.
 * tests/palette.test.ts fails the build if the two ever drift apart.
 */

export const PALETTE_HEX: readonly string[] = [
  // Ramp A — ASH (Circle I, UI chrome, stone) 0..11
  '#0B0C0E', '#16181C', '#23262B', '#33373D', '#454A51', '#5A6068',
  '#71787F', '#8E959C', '#ABB1B7', '#C8CDD1', '#E3E6E8', '#F2F4F5',
  // Ramp B — EMBER (Circle II, VI, fire, Morgoth/Sauron) 12..22
  '#1A0A06', '#331208', '#551D09', '#7E2C0A', '#A83E0C', '#CC5518',
  '#E57724', '#F0963A', '#F7B45C', '#FBD08C', '#FEE7BC',
  // Ramp C — ABYSS (Circle III, V, damp, rot, cosmic green) 23..34
  '#04120C', '#08231A', '#0E382A', '#164C39', '#1F6349', '#2B7D5B',
  '#3A9870', '#4CB386', '#67CAA0', '#86DFBB', '#A8F0D4', '#C9FAE7',
  // Ramp D — BLOOD (Circle VII, pain, devour UI, wounds) 35..45
  '#1C0407', '#38090F', '#5A1018', '#7E1A22', '#A3242C', '#C43038',
  '#DE4A4E', '#EC6A6C', '#F48C8C', '#F9B0AE', '#FCD2D0',
  // Ramp E — ICE (Circle IX, cold, Lucifer, sanity loss) 46..57
  '#050A14', '#0A1524', '#122238', '#1B3150', '#26426B', '#335588',
  '#436AA6', '#5783BE', '#709CD0', '#8FB8DC', '#B0D4EC', '#D3EBF6',
  // Accents — ivory, gold, violet, verdigris, iron, white 58..63
  '#E8D9B5', '#C9973C', '#7B4FA8', '#2E7D6E', '#4A4A4A', '#FFFFFF',
];

export const ASH = { from: 0, to: 11 } as const;
export const EMBER = { from: 12, to: 22 } as const;
export const ABYSS = { from: 23, to: 34 } as const;
export const BLOOD = { from: 35, to: 45 } as const;
export const ICE = { from: 46, to: 57 } as const;

export const C = {
  void: 0,
  ink: 1,
  coal: 2,
  slate: 3,
  stone: 4,
  dust: 5,
  ash: 6,
  grey: 7,
  pale: 8,
  bone: 9,
  chalk: 10,
  paper: 11,
  ivory: 58,
  gold: 59,
  violet: 60,
  verdigris: 61,
  iron: 62,
  white: 63,
  blood: 40,
  ember: 18,
} as const;

export type RampName = 'ash' | 'ember' | 'abyss' | 'blood' | 'ice';

export type { Lut } from './surface';

export const RAMPS: Record<RampName, { from: number; len: number }> = {
  ash: { from: 0, len: 12 },
  ember: { from: 12, len: 11 },
  abyss: { from: 23, len: 12 },
  blood: { from: 35, len: 11 },
  ice: { from: 46, len: 12 },
};

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** Pack to the little-endian ABGR word layout used by ImageData. */
export function packRgba(r: number, g: number, b: number, a = 255): number {
  return ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

export const PALETTE_RGBA: readonly number[] = PALETTE_HEX.map((hex) => {
  const [r, g, b] = hexToRgb(hex);
  return packRgba(r, g, b, 255);
});

/** index -> RGBA word; slot 0 of a sprite buffer means "transparent". */
export function baseLut(): Uint32Array {
  const lut = new Uint32Array(64);
  for (let i = 0; i < 64; i++) lut[i] = PALETTE_RGBA[i];
  return lut;
}

/** Exact-match palette lookup, used when decoding baked PNGs back to indices. */
const RGB_TO_INDEX = new Map<number, number>();
for (let i = 0; i < PALETTE_RGBA.length; i++) {
  RGB_TO_INDEX.set(PALETTE_RGBA[i] & 0x00ffffff, i + 1);
}

export function paletteLookup(rgb: number): number {
  return RGB_TO_INDEX.get(rgb & 0x00ffffff) ?? 0;
}

/**
 * Palette remap used by the assimilation overlay system: at stage 3+ the base body
 * desaturates toward ASH and parts are pushed toward ABYSS.
 */
export function remapLut(mutate: (index: number) => number): Uint32Array {
  const lut = new Uint32Array(64);
  for (let i = 0; i < 64; i++) lut[i] = PALETTE_RGBA[Math.max(0, Math.min(63, mutate(i)))];
  return lut;
}
