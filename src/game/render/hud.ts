/**
 * Head-up display. No health bar, no numbers: BLOOD is a line filling with the colour
 * of blood, STARVE is the screen itself, STOMACH is the row of cavities under the
 * portrait.
 *
 * The first version framed all of this in a nine-slice panel, which made a piece of
 * interface out of the one part of the screen that should feel like an incision. There
 * is no box now: two hairlines and the figure standing on them.
 */

import type { Surface } from '../../render/surface';
import { ditherOn } from '../../render/surface';
import type { Lut } from '../../render/palette';
import { C, remapLut } from '../../render/palette';
import { drawText } from '../../render/font';
import { drawSlot } from '../../render/ui';
import { PART_ICON } from '../../content/art/ui';
import type { Run } from '../state';
import { BAL } from '../state';
import { BODY, composePlayer, type BiteAnchor } from '../../content/art/player';
import { themeLut } from '../../content/themes';

/** The portrait is etched, not photographed: mid-grey body, dark creases, pale rim. */
const ETCH = remapLut((i) => {
  const map = [1, 3, 4, 5, 7, 6];
  return i < map.length ? map[i] : i;
});

export function drawHud(surface: Surface, lut: Lut, run: Run, frame: number): void {
  const cold = run.save.circle === 9;
  // IX ICE HELL: zero warm pixels, including the portrait's heart overlay and the blood
  // line. Re-map the etched portrait through the Circle IX palette and freeze the HUD red.
  let bodyLut: Lut = ETCH;
  if (cold) {
    const wl = themeLut(9);
    const toneMap = [1, 3, 4, 5, 7, 6];
    const out = new Uint32Array(64);
    for (let i = 0; i < 64; i++) out[i] = i < toneMap.length ? wl[toneMap[i]] : wl[i];
    bodyLut = out;
  }

  // Shadow veil behind the corner, feathered to nothing. Without it the portrait is a
  // black figure on a dark plain and the labels sit on moving ground.
  for (let y = 0; y < 56; y++) {
    for (let x = 0; x < 48; x++) {
      const d = Math.hypot((x - 20) / 30, (y - 24) / 32);
      const density = Math.max(0, 1 - d) * 1.35;
      if (density <= 0.03) continue;
      if (ditherOn(x + 7, y + 3, Math.min(0.9, density))) surface.px(x, y, lut[C.void]);
    }
  }

  const bites = run.save.partOrder.slice(0, 7).map((entry) => {
    const part = run.parts().find((p) => entry.endsWith(p.slot));
    return (part?.biteAnchor ?? 'ribs') as BiteAnchor;
  });
  const body = composePlayer(
    BODY.idle[frame % BODY.idle.length],
    run.parts().map((p) => p.overlay),
    bites,
  );
  surface.blit(body, 4, 2, cold ? bodyLut : ETCH);

  drawText(surface, run.stageName, 40, 8, { colour: lut[cold ? 56 : C.pale], tracking: 1 });

  // Circle V SAN is the only meter that gets a label: it has no blood-line analogue and
  // it is the Circle's whole rule. Read as length, not a number, like everything else.
  // It sits below the stomach row (y30-46, up to eight cavities) AND below the room's
  // two-line caption (y54/y64): y31 was painted over by cavities, y54 struck through
  // the caption for the first 3.6 seconds of every room.
  if (run.save.circle === 5) {
    drawText(surface, 'SAN', 40, 76, {
      colour: lut[30],
      tracking: 1,
      shadow: lut[C.void],
    });
    const sx = 64;
    const sw = 46;
    const san = Math.max(0, Math.min(1, run.save.san / BAL.sanMax));
    surface.hline(sx, 80, sw, lut[24]);
    const sf = Math.round(sw * san);
    if (sf > 0) {
      surface.hline(sx, 80, sf, lut[san < 0.34 ? 52 : 31]);
      surface.hline(sx, 81, Math.max(0, sf - 1), lut[san < 0.34 ? 51 : 29]);
    }
  }

  // BLOOD: a single line, dithered at the end so the amount is read as a length rather
  // than as a number. It darkens when it is nearly out. In IX it is an ice-blue thread.
  const blood = Math.max(0, Math.min(1, run.save.blood / BAL.bloodMax));
  const bx = 40;
  const by = 22;
  const bw = 46;
  surface.hline(bx, by, bw, lut[C.coal]);
  const filled = Math.round(bw * blood);
  if (filled > 0) {
    const a = cold ? (blood < 0.34 ? 51 : 55) : blood < 0.34 ? 37 : C.blood;
    const b = cold ? (blood < 0.34 ? 50 : 54) : blood < 0.34 ? 36 : 38;
    surface.hline(bx, by, filled, lut[a]);
    surface.hline(bx, by + 1, Math.max(0, filled - 1), lut[b]);
  }

  // Stomach cavities, on the same baseline as the portrait's feet. Spaced apart: at 15px
  // the three 16px cavities overlapped into one black bar with two notches in it.
  const slots = Math.max(3, run.stomachCapacity);
  const filledSlots = run.stomachUsed;
  for (let i = 0; i < slots; i++) {
    const x = 40 + i * 19;
    drawSlot(surface, x, 30, lut);
    if (i < filledSlots) {
      const part = run.parts()[i];
      const icon = part ? PART_ICON[part.overlay] : undefined;
      if (icon) surface.blit(icon, x + 1, 32, lut);
    }
  }
}
