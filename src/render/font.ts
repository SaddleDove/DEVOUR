/**
 * Hand-authored 5x9 bitmap font (5 px glyph cell, 6 px advance, 10 px line).
 *
 * Authored as ASCII art on purpose: the glyph sheet is the one piece of art in the
 * project you cannot generate from a mask compiler without it looking like a mask
 * compiler made it. Caps occupy rows 0-6, x-height rows 2-6, descenders 7-8.
 *
 * Fixed advance everywhere: the EYE corruption filter substitutes glyph by glyph, so
 * a proportional font would re-flow the text the moment the player loses reading.
 */

import type { Surface } from './surface';

export const GLYPH_W = 5;
export const GLYPH_H = 9;
export const ADVANCE = 6;
export const LINE_H = 10;

const RAW: Record<string, string> = {
  ' ': '.....',
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#',
  B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.###./#...#/#..../#..../#..../#...#/.###.',
  D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####',
  F: '#####/#..../#..../####./#..../#..../#....',
  G: '.###./#...#/#..../#.###/#...#/#...#/.###.',
  H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '#####/..#../..#../..#../..#../..#../#####',
  J: '..###/...#./...#./...#./...#./#..#./.##..',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#',
  L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#...#/#...#/#...#/#...#',
  N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.',
  P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#',
  R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.',
  T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.',
  V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#',
  X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..',
  Z: '#####/....#/...#./..#../.#.../#..../#####',
  a: '...../...../.###./....#/.####/#...#/.####',
  b: '#..../#..../####./#...#/#...#/#...#/####.',
  c: '...../...../.###./#..../#..../#..../.###.',
  d: '....#/....#/.####/#...#/#...#/#...#/.####',
  e: '...../...../.###./#...#/#####/#..../.###.',
  f: '..##./.#.../.#.../###../.#.../.#.../.#...',
  g: '...../...../.####/#...#/#...#/#...#/.####/....#/.###.',
  h: '#..../#..../#.##./##..#/#...#/#...#/#...#',
  i: '..#../...../.##../..#../..#../..#../.###.',
  j: '..#../...../..#../..#../..#../..#../..#../#.#../.#...',
  k: '#..../#..../#..#./#.#../##.../#.#../#..#.',
  l: '.##../..#../..#../..#../..#../..#../.###.',
  m: '...../...../##.#./#.#.#/#.#.#/#.#.#/#.#.#',
  n: '...../...../####./#...#/#...#/#...#/#...#',
  o: '...../...../.###./#...#/#...#/#...#/.###.',
  p: '...../...../####./#...#/#...#/#...#/####./#..../#....',
  q: '...../...../.####/#...#/#...#/#...#/.####/....#/....#',
  r: '...../...../#.##./##.../#..../#..../#....',
  s: '...../...../.####/#..../.###./....#/####.',
  t: '.#.../.#.../###../.#.../.#.../.#.../..##.',
  u: '...../...../#...#/#...#/#...#/#...#/.####',
  v: '...../...../#...#/#...#/#...#/.#.#./..#..',
  w: '...../...../#...#/#...#/#.#.#/#.#.#/.#.#.',
  x: '...../...../#...#/.#.#./..#../.#.#./#...#',
  y: '...../...../#...#/#...#/#...#/#...#/.####/....#/.###.',
  z: '...../...../#####/...#./..#../.#.../#####',
  0: '.###./#...#/#..##/#.#.#/##..#/#...#/.###.',
  1: '..#../.##../..#../..#../..#../..#../.###.',
  2: '.###./#...#/....#/...#./..#../.#.../#####',
  3: '####./....#/....#/.###./....#/....#/####.',
  4: '...#./..##./.#.#./#..#./#####/...#./...#.',
  5: '#####/#..../####./....#/....#/#...#/.###.',
  6: '..##./.#.../#..../####./#...#/#...#/.###.',
  7: '#####/....#/...#./..#../.#.../.#.../.#...',
  8: '.###./#...#/#...#/.###./#...#/#...#/.###.',
  9: '.###./#...#/#...#/.####/....#/...#./.##..',
  '.': '...../...../...../...../...../...../..#..',
  ',': '...../...../...../...../...../...../..#../.#...',
  ':': '...../...../...../..#../...../...../..#..',
  ';': '...../...../...../..#../...../...../..#../.#...',
  '!': '..#../..#../..#../..#../..#../...../..#..',
  '?': '.###./#...#/....#/...#./..#../...../..#..',
  "'": '..#../..#../...../...../...../...../.....',
  '"': '.#.#./.#.#./...../...../...../...../.....',
  '-': '...../...../...../.###./...../...../.....',
  '−': '...../...../...../.###./...../...../.....',
  '—': '...../...../...../#####/...../...../.....',
  '(': '...#./..#../.#.../.#.../.#.../..#../...#.',
  ')': '.#.../..#../...#./...#./...#./..#../.#...',
  '[': '..###/..#../..#../..#../..#../..#../..###',
  ']': '###../..#../..#../..#../..#../..#../###..',
  '/': '....#/....#/...#./..#../.#.../#..../#....',
  '\\': '#..../#..../.#.../..#../...#./....#/....#',
  '%': '##..#/##.#./...#./..#../.#.../#..##/...##',
  '+': '...../...../..#../.###./..#../...../.....',
  '=': '...../...../...../#####/...../#####/.....',
  '<': '...../...../...#./..#../.#.../..#../...#.',
  '>': '...../...../.#.../..#../...#./..#../.#...',
  '*': '...../...../#.#.#/.###./#.#.#/...../.....',
  '#': '...../.#.#./#####/.#.#./#####/.#.#./.....',
  '&': '.##../#..#./.##../#.#.#/#..#./#..#./.##.#',
  '@': '.###./#...#/#.###/#.#.#/#.###/#..../.###.',
  '_': '...../...../...../...../...../...../#####',
  '^': '..#../.###./#.#.#/...../...../...../.....',
  '·': '...../...../...../..#../...../...../.....',
  '~': '...../...../.#..#/#.#.#/#..#./...../.....',
  // Corruption glyphs (docs/09 §5). They must be the same width as everything else.
  '▓': '#.#.#/.#.#./#.#.#/.#.#./#.#.#/.#.#./#.#.#',
  '▒': '#...#/..#../.#.../....#/#...#/..#../.#...',
  '░': '#..../...#./..#../....#/.#.../#...#/.....',
};

interface Glyph {
  rows: string[];
}

const GLYPHS = new Map<string, Glyph>();

for (const [ch, raw] of Object.entries(RAW)) {
  const rows = raw.split('/').map((r) => r.padEnd(GLYPH_W, '.').slice(0, GLYPH_W));
  while (rows.length < GLYPH_H) rows.push('.....');
  if (rows.length > GLYPH_H) throw new Error(`glyph '${ch}' has ${rows.length} rows`);
  GLYPHS.set(ch, { rows });
}

export const FALLBACK_GLYPH: Glyph = GLYPHS.get('?')!;

export function hasGlyph(ch: string): boolean {
  return GLYPHS.has(ch);
}

export interface TextOpts {
  /** Palette index of the ink. */
  colour: number;
  scale?: number;
  /** 1px drop shadow one pixel down-right, in this palette index (0 = off). */
  shadow?: number;
  /** Clip everything past this many characters (typewriter reveal). */
  reveal?: number;
  /** Extra pixels between glyphs. */
  tracking?: number;
  /** Multiply-blend ink by a dither density; used for ghosts and disabled items. */
  ghost?: number;
  align?: 'left' | 'center' | 'right';
}

export function textWidth(str: string, scale = 1, tracking = 0): number {
  if (!str.length) return 0;
  return (str.length * (ADVANCE + tracking) - 1 - tracking) * scale;
}

/** Greedy word wrap to a character column count. */
export function wrapText(str: string, cols: number): string[] {
  const out: string[] = [];
  for (const paragraph of str.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      if (!line.length) {
        line = word;
      } else if (line.length + 1 + word.length <= cols) {
        line += ' ' + word;
      } else {
        out.push(line);
        line = word;
      }
      while (line.length > cols) {
        out.push(line.slice(0, cols));
        line = line.slice(cols);
      }
    }
    out.push(line);
  }
  return out;
}

function drawGlyph(
  surface: Surface,
  ch: string,
  x: number,
  y: number,
  ink: number,
  scale: number,
  ghost: number,
): void {
  const glyph = GLYPHS.get(ch) ?? FALLBACK_GLYPH;
  const packed = ink;
  for (let gy = 0; gy < GLYPH_H; gy++) {
    const row = glyph.rows[gy];
    for (let gx = 0; gx < GLYPH_W; gx++) {
      if (row[gx] !== '#') continue;
      if (ghost < 1) {
        // Ghosting is a dither, never an alpha blend.
        const t = ((gx * 3 + gy * 5 + x + y * 2) & 7) / 8;
        if (t >= ghost) continue;
      }
      if (scale === 1) {
        surface.px(x + gx, y + gy, packed);
      } else {
        surface.fillRect(x + gx * scale, y + gy * scale, scale, scale, packed);
      }
    }
  }
}

export function drawText(
  surface: Surface,
  str: string,
  x: number,
  y: number,
  opts: TextOpts,
): number {
  const scale = opts.scale ?? 1;
  const tracking = opts.tracking ?? 0;
  const ghost = opts.ghost ?? 1;
  const ink = opts.colour;
  const width = textWidth(str, scale, tracking);

  let cx = x;
  if (opts.align === 'center') cx = Math.round(x - width / 2);
  else if (opts.align === 'right') cx = Math.round(x - width);

  const limit = opts.reveal ?? Infinity;
  let drawn = 0;
  for (const ch of str) {
    if (drawn >= limit) break;
    if (opts.shadow) {
      drawGlyph(surface, ch, cx + scale, y + scale, opts.shadow, scale, ghost * 0.85);
    }
    drawGlyph(surface, ch, cx, y, ink, scale, ghost);
    cx += (ADVANCE + tracking) * scale;
    drawn++;
  }
  return cx;
}
