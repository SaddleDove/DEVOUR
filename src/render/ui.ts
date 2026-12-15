/**
 * Drawing UI out of pixels: ink panels, cavities, dither fades.
 * Nothing here knows about game rules; it only knows how the frame is made.
 */

import type { Lut } from './surface';
import { Surface, bayer, ditherOn } from './surface';
import { C } from './palette';

export function drawPanel(surface: Surface, x: number, y: number, w: number, h: number, lut: Lut): void {
  // A plate is a shadow with two rules, not a box with four. Closing all four sides
  // turns a menu into a card; leaving the right and bottom open lets it sit in the page.
  // Solid, not dithered: at 4x scale a 74% dither is a screen door, and thin text on top
  // of the ground behind it reads as broken pixels.
  surface.fillRect(x, y, w, h, lut[C.void]);
  // Ragged fringe. A black rectangle with a hairline on it is a card whether or not it
  // has corners; ink soaking into ash has an eaten edge, and two pixels of dither is
  // cheaper than a border and reads as shadow instead of chrome.
  for (let i = 0; i < w; i++) {
    if (bayer(x + i, y - 1) < 0.55) surface.px(x + i, y - 1, lut[C.void]);
    if (bayer(x + i, y + h) < 0.45) surface.px(x + i, y + h, lut[C.void]);
  }
  for (let j = 0; j < h; j++) {
    if (bayer(x - 1, y + j) < 0.5) surface.px(x - 1, y + j, lut[C.void]);
    if (bayer(x + w, y + j) < 0.35) surface.px(x + w, y + j, lut[C.void]);
  }
  surface.hline(x, y, w, lut[C.ink]);
  surface.vline(x, y, h, lut[C.ink]);
}

/** Empty organ cavity. Two cuts and a hole, never a framed cell. */
export function drawSlot(surface: Surface, x: number, y: number, lut: Lut): void {
  // An 18x18 bordered box, three in a row, is a toolbar. A cavity is an incision: a
  // rule above, a rule below, and the ends left open so the row reads as a body. The
  // interior is solid void — a dithered one read as a patch of television static.
  surface.fillRect(x + 1, y + 2, 14, 14, lut[C.void]);
  surface.hline(x, y + 1, 16, lut[C.coal]);
  surface.hline(x, y + 16, 16, lut[C.ink]);
  surface.px(x, y + 2, lut[C.slate]);
  surface.px(x + 15, y + 2, lut[C.slate]);
}

/** Dither a rectangle toward `tone`, `amount` 0..1. Used for fades and dimming. */
export function ditherRect(
  surface: Surface,
  x: number,
  y: number,
  w: number,
  h: number,
  amount: number,
  tone: number,
  lut: Lut,
): void {
  if (amount <= 0) return;
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(surface.w, x + w);
  const y1 = Math.min(surface.h, y + h);
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      if (!ditherOn(px, py, amount)) continue;
      surface.px(px, py, lut[tone]);
    }
  }
}
