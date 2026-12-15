/**
 * Ground mist. Circle I's whole atmosphere lives in these bands: the plain is not
 * foggy in the distance, the fog is lying on the ground and you are walking through
 * it. Density is a dither field, never an alpha wash.
 */

import type { Surface } from '../../render/surface';
import { bayer } from '../../render/surface';
import { noise2 } from '../../render/noise';
import { PALETTE_RGBA } from '../../render/palette';

export interface MistOpts {
  /** Horizontal drift, in screen pixels. */
  scroll: number;
  /** 0..1 overall thickness. */
  density: number;
  /** Vertical placement of the band's centre, in screen pixels. */
  centre: number;
  /** Band height in pixels. */
  thickness: number;
  /** Base ash tone of the fog (5..8). */
  tone: number;
  /** Absolute palette index override (used by non-ash Circle themes). */
  thinTone?: number;
  /** Absolute palette index override. */
  thickTone?: number;
}

export function drawMist(surface: Surface, time: number, o: MistOpts): void {
  const { w, h, rgba } = surface;
  const half = Math.max(1, o.thickness / 2);
  const drift = o.scroll + time * 5;
  const tone = Math.max(4, Math.min(9, Math.round(o.tone)));
  const thin = PALETTE_RGBA[o.thinTone ?? tone];
  const thick = PALETTE_RGBA[o.thickTone ?? Math.min(9, tone + 1)];

  for (let y = 0; y < h; y++) {
    const dy = Math.abs(y - o.centre) / half;
    if (dy >= 1) continue;
    const fall = Math.pow(1 - dy, 2.2);
    for (let x = 0; x < w; x++) {
      const n =
        noise2((x + drift) / 86, y / 54, 256, 17) * 0.63 +
        noise2((x + drift * 1.8) / 31, (y + time * 2.5) / 22, 256, 41) * 0.37;
      const dens = (n - 0.42) * 3.4 * fall * o.density;
      // Below ~1/8 coverage the Bayer pattern stops reading as fog and starts reading
      // as a regular lattice of dots. Gate it — but ragged, with the fog's own noise in
      // the threshold, or the gate becomes a straight horizontal line across the frame.
      const gate = 0.13 + noise2(x / 71 + drift / 140, y / 43, 256, 91) * 0.12;
      if (dens < gate) continue;
      if (bayer(x, y) >= dens) continue;
      rgba[y * w + x] = dens > 0.62 ? thick : thin;
    }
  }
}
