/**
 * The devour window (docs/02 §4, 10 §5).
 *
 * Three unskippable holds. Then the cost, shown after the choice and not before. Then
 * the memory, which is the part the player will remember. There is no "cancel" once
 * the organ is chosen: the point of the screen is that it does not let you rehearse.
 */

import type { Surface } from '../render/surface';
import type { Lut } from '../render/palette';
import { C } from '../render/palette';
import { themeLut } from '../content/themes';
import type { App, Scene } from '../core/app';
import { drawText, wrapText } from '../render/font';
import { drawPanel, ditherRect } from '../render/ui';
import { bayer } from '../render/surface';
import type { Run } from '../game/state';
import type { DemonDef } from '../content/data/demons';
import type { PartDef } from '../content/data/parts';
import { PART_ICON } from '../content/art/ui';
import { MEMORY_BY_ID } from '../content/data/memories';
import { DEVOUR_SPRITES } from '../content/art/demons';
import { audio } from '../audio/audio';
import { readable } from '../render/textfx';

export interface DevourResult {
  partId?: string;
  refused?: boolean;
}

type Phase = 'hold' | 'resist' | 'choose' | 'cost' | 'memory';

/** Fraction of a bite that has been taken: columns fill left to right. */
function fillPx(bx: number, filled: number, index: number, current: number): boolean {
  if (index < current) return true;
  if (index > current) return false;
  const width = 30;
  return bx / width <= filled;
}

export interface DevourContext {
  demon: DemonDef;
  parts: PartDef[];
  onDone: (result: DevourResult) => void;
}

const HOLDS = 3;
const HOLD_SECONDS = 1.2;

/**
 * The player's hands, coming over the bottom edge. The palms are out of frame, which is
 * the whole trick: a hand you cannot see the end of belongs to you and to something
 * else at the same time.
 */
function drawCrawlingHands(surface: Surface, lut: Lut, t: number): void {
  for (const side of [-1, 1]) {
    const cornerX = side < 0 ? 12 : surface.w - 12;
    for (let f = 0; f < 4; f++) {
      const h = 22 + f * 7 + Math.sin(t * 1.4 + f * 0.9) * 3;
      const x0 = cornerX + side * (2 + f * 7);
      const inner = side < 0 ? 3 : -3;
      for (let y = 0; y < h; y++) {
        const lean = Math.round(side * (y / 8));
        const px = x0 + lean;
        const py = surface.h - 1 - y;
        if (py < 0) break;
        surface.px(px, py, lut[2]);
        surface.px(px + (side < 0 ? 1 : -1), py, lut[2]);
        surface.px(px + (side < 0 ? 2 : -2), py, lut[1]);
        if (y === Math.floor(h) - 1) surface.px(px + inner / 3, py, lut[4]);
        if (y % 7 === 3) surface.px(px, py, lut[1]);
        if (y % 7 === 5 && f % 2 === 0) surface.px(px + inner, py, lut[5]);
      }
    }
  }
}

export class DevourScene implements Scene {
  readonly overlay = true;
  private readonly run: Run;
  private readonly ctx: DevourContext;
  private phase: Phase = 'hold';
  private holdIndex = 0;
  private holdProgress = 0;
  private qte = 1;
  private chooseIndex = 0;
  private chosen: PartDef | null = null;
  private t = 0;
  private missed = 0;
  private closed = false;
  private app: App | null = null;

  constructor(run: Run, ctx: DevourContext) {
    this.run = run;
    this.ctx = ctx;
  }

  enter(app: App): void {
    this.app = app;
  }

  /**
   * The scene owns its own removal. A devour that returns a result but stays on top of
   * the stack freezes the whole game, because only the top scene updates — this is the
   * bug that made every run end at the first corpse.
   */
  private finish(result: DevourResult): void {
    if (this.closed) return;
    this.closed = true;
    this.app?.pop();
    this.ctx.onDone(result);
  }

  update(dt: number, app: App): void {
    this.t += dt;
    if (this.closed) return;

    if (this.missed > 0) {
      this.missed -= dt;
      if (this.missed <= 0) this.finish({ refused: true });
      return;
    }

    if (this.phase === 'hold') {
      const holding = app.input.isDown('devour');
      // ESC is bound to `pause` by the input map, so refusal has to listen for both
      // keys the on-screen hint can mean, or the one road to the `kept` ending is
      // unpressable.
      if (app.input.wasPressed('cancel') || app.input.wasPressed('pause')) {
        // Refusal is a real action with a real cost.
        audio.ui();
        this.finish({ refused: true });
        return;
      }
      if (holding) {
        if (this.holdProgress === 0) audio.inhale();
        this.holdProgress += dt / HOLD_SECONDS;
        if (this.holdProgress >= 1) {
          this.holdProgress = 0;
          this.holdIndex++;
          audio.gnaw();
          if (this.holdIndex >= HOLDS) {
            this.phase = this.ctx.demon.resistsDevour ? 'resist' : 'choose';
          }
        }
      } else if (this.holdProgress > 0) {
        // Releasing resets the current hold, never the ones already paid for.
        this.holdProgress = Math.max(0, this.holdProgress - dt * 2.4);
      }
      return;
    }

    if (this.phase === 'resist') {
      this.qte -= dt * (0.42 + this.ctx.demon.qteDifficulty * 0.6);
      if (app.input.wasPressed('confirm')) {
        const window = Math.abs(this.qte - 0.32) < 0.18;
        if (window) {
          audio.devour();
          this.phase = 'choose';
        } else {
          // Missing the window used to look exactly like refusing, and cost the same.
          audio.gnaw();
          this.missed = 0.7;
        }
        return;
      }
      if (this.qte <= 0) {
        this.missed = 0.7;
        return;
      }
      return;
    }

    if (this.phase === 'choose') {
      if (this.ctx.parts.length <= 1) {
        this.chosen = this.ctx.parts[0] ?? null;
        this.phase = this.chosen ? 'cost' : 'memory';
        return;
      }
      if (app.input.wasPressed('left') || app.input.wasPressed('up')) {
        this.chooseIndex = (this.chooseIndex + this.ctx.parts.length - 1) % this.ctx.parts.length;
        audio.ui();
      }
      if (app.input.wasPressed('right') || app.input.wasPressed('down')) {
        this.chooseIndex = (this.chooseIndex + 1) % this.ctx.parts.length;
        audio.ui();
      }
      if (app.input.wasPressed('confirm')) {
        this.chosen = this.ctx.parts[this.chooseIndex];
        audio.devour();
        this.phase = 'cost';
      }
      return;
    }

    if (this.phase === 'cost') {
      if (app.input.wasPressed('confirm')) {
        this.apply();
        this.phase = 'memory';
        this.t = 0;
      }
      return;
    }

    if (this.phase === 'memory') {
      if (app.input.wasPressed('confirm') || this.t > 9) {
        this.finish({ partId: this.chosen?.id });
      }
    }
  }

  private apply(): void {
    if (!this.chosen) return;
    this.run.devour(this.chosen.id, this.ctx.demon.id);
    audio.setStage(this.run.stage);
  }

  draw(surface: Surface, lut: Lut): void {
    // The world stays underneath, blacked out except for a hole over the body.
    ditherRect(surface, 0, 0, surface.w, surface.h, 0.9, C.void, lut);

    // The scene owns its UI palette. In Ice Hell every blood accent must freeze to ice;
    // relying on the caller's base LUT left warm red pixels in the bite and floor marks.
    const bloodLut: Lut = this.ctx.demon.circle === 9 ? themeLut(9) : lut;

    const cx = surface.w / 2;
    const cy = 80;

    // No halo. A radial light behind the body turned the screen into a badge with an
    // animal printed on it; the black does the framing, and the body is lit from the
    // viewer's side by one step. It is drawn only while a body is on screen: in the
    // cost and memory stages it was an unexplained grey smudge under the text.
    if (this.phase === 'hold' || this.phase === 'resist') {
      for (let y = 96; y < 132; y++) {
        for (let x = cx - 62; x < cx + 62; x++) {
          const d = Math.abs(x - cx) / 62;
          const depth = 1 - Math.abs(y - 118) / 16;
          if (depth <= 0) continue;
          if (bayer(x, y) < (1 - d) * depth * 0.26) surface.px(x, y, lut[3]);
        }
      }
    }

    if (this.phase === 'hold' || this.phase === 'resist') {
      const sprite = DEVOUR_SPRITES[this.ctx.demon.sprite]?.[0];
      if (sprite) {
        // Bosses are shown at 2x: the devour screen is the one place the creature is
        // the subject, and at native scale it reads as an inventory icon. Anything too
        // tall for the band under the title stays at 1x rather than colliding with it.
        const zoom = sprite.h * 2 <= 108 ? 2 : 1;
        const sw = sprite.w * zoom;
        const sh = sprite.h * zoom;
        const hx = Math.round(cx - sw / 2);
        const hy = 114 - sh;
        // Black mass, lit cut edge, in the demon's own Circle palette. Lifting every tone
        // turned the beast into grey foam; pushing the body down and the contour up gives
        // it the engraved edge instead.
        const map = [1, 2, 3, 4, 6, 7, 8];
        const themed = themeLut(this.ctx.demon.circle);
        const lit = new Uint32Array(64);
        for (let i = 0; i < 64; i++) {
          const j = i < map.length ? map[i] : i;
          lit[i] = themed[j] ?? 0;
        }
        // A pale pool of ash under the body: it grounds the creature, and the eye can
        // read the feet against the black without a halo washing out the silhouette.
        for (let y = 0; y < 8; y++) {
          for (let x = -4; x < sw + 4; x++) {
            const d = Math.hypot((x - sw / 2) / (sw / 2 + 4), (y - 2) / 8);
            if (d > 1) continue;
            if (bayer(hx + x, hy + sh + y - 2) < 0.3 * (1 - d)) {
              surface.px(hx + x, hy + sh + y - 2, lut[C.slate]);
            }
          }
        }
        for (let sy = 0; sy < sprite.h; sy++) {
          for (let sx = 0; sx < sprite.w; sx++) {
            const v = sprite.px[sy * sprite.w + sx];
            if (!v) continue;
            surface.fillRect(hx + sx * zoom, hy + sy * zoom, zoom, zoom, lit[v - 1]);
          }
        }
      }
      drawText(surface, this.ctx.demon.name, cx, 14, {
        colour: lut[C.bone],
        align: 'center',
        tracking: 3,
      });

      // Blood on the ground under the body, and the drips that put it there.
      // Sparse single-pixel blood accents only (40-41): the earlier 37/38/39 flood
      // put a red field under the body, which the art constitution forbids. These
      // indices theme-map to ice in Circle IX and stay two isolated tones in Circle I.
      const floorY = 114;
      for (let x = cx - 34; x <= cx + 34; x++) {
        const dy = Math.round(Math.abs(Math.sin(x * 0.21)) * 3);
        if (bayer(x, floorY + dy) < 0.18) surface.px(x, floorY + dy, bloodLut[40]);
      }
      for (let i = 0; i < 5; i++) {
        const dx = cx - 26 + i * 13;
        const len = 2 + ((i * 7 + Math.floor(this.t * 4)) % 4);
        for (let k = 0; k < len; k++) {
          if (bayer(dx, floorY - k) < 0.4) surface.px(dx, floorY - k, bloodLut[41]);
        }
      }

      drawCrawlingHands(surface, lut, this.t);

      if (this.phase === 'hold') {
        drawText(surface, 'HOLD  [E]  TO DEVOUR', cx, surface.h - 54, {
          colour: lut[C.chalk],
          align: 'center',
          tracking: 1,
        });
        // Three bites, not three rings: each one is a jaw closing, and it fills with
        // blood rather than with progress. Two tapered jaws with interlocking teeth
        // instead of the old solid 30x9 rectangle, which read as a progress bar.
        for (let i = 0; i < HOLDS; i++) {
          const w = 30;
          const x = cx - 49 + i * 34;
          const y = surface.h - 42;
          const mid = 4;
          const filled = i < this.holdIndex ? 1 : i === this.holdIndex ? this.holdProgress : 0;
          for (let bx = 0; bx < w; bx++) {
            const u = bx / (w - 1);
            const lens = Math.sin(u * Math.PI);
            const gap = 1 + Math.round(lens * 5);
            const on = fillPx(bx, filled, i, this.holdIndex);
            const col = bloodLut[on ? (filled >= 1 ? 41 : 40) : C.coal];
            surface.px(x + bx, y + mid - gap, col);
            surface.px(x + bx, y + mid + gap, col);
            if (bx % 4 === 2) {
              const th = 1 + Math.round(lens * 2);
              for (let k = 1; k <= th; k++) surface.px(x + bx, y + mid - gap + k, col);
            }
            if (bx % 4 === 0) {
              const th = 1 + Math.round(lens * 2);
              for (let k = 1; k <= th; k++) surface.px(x + bx, y + mid + gap - k, col);
            }
          }
        }
        drawText(surface, 'ESC  REFUSE', cx, surface.h - 22, {
          colour: lut[C.slate],
          align: 'center',
        });
      } else if (this.missed > 0) {
        drawText(surface, 'IT TURNS ITS THROAT AWAY. NOTHING COMES UP.', cx, surface.h - 40, {
          colour: lut[C.pale],
          align: 'center',
        });
      } else {
        drawText(surface, 'IT IS HOLDING ON. PRESS [ENTER] WHEN THE RING CLOSES.', cx, surface.h - 40, {
          colour: lut[C.pale],
          align: 'center',
        });
        const r = 30 + this.qte * 22;
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          surface.px(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), lut[C.chalk]);
        }
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          surface.px(Math.round(cx + Math.cos(a) * 30), Math.round(cy + Math.sin(a) * 30), lut[C.slate]);
        }
      }
      return;
    }

    if (this.phase === 'choose') {
      drawText(surface, 'TAKE ONE', cx, 26, {
        colour: lut[C.bone],
        align: 'center',
        tracking: 2,
      });
      this.ctx.parts.forEach((part, i) => {
        const selected = i === this.chooseIndex;
        // Centred on the screen, not on the first slot. The old formula put two cards at
        // 70 and 190 and left the whole composition 60px to the left of centre.
        const span = 120;
        const x = cx + (i - (this.ctx.parts.length - 1) / 2) * span;
        const y = 62;
        drawPanel(surface, x - 34, y - 6, 68, 84, lut);
        const icon = PART_ICON[part.overlay];
        if (icon) {
          // Integer origin: a 9px icon centred with x - 13.5 put every pixel on a .5,
          // and Surface.px drops non-integer coordinates, so three organ icons never
          // rendered in TAKE ONE (round 8, ui_devour_pick.png).
          const ix0 = Math.round(x - (icon.w * 3) / 2);
          const iy0 = Math.round(y);
          for (let iy = 0; iy < icon.h; iy++) {
            for (let ix = 0; ix < icon.w; ix++) {
              const v = icon.px[iy * icon.w + ix];
              if (!v) continue;
              for (let sy = 0; sy < 3; sy++) {
                for (let sx = 0; sx < 3; sx++) {
                  surface.px(ix0 + ix * 3 + sx, iy0 + iy * 3 + sy, lut[v - 1]);
                }
              }
            }
          }
        }
        const label = part.displayName;
        wrapText(label, 10).forEach((line, li) => {
          drawText(surface, line, x, y + 44 + li * 10, {
            colour: lut[selected ? C.chalk : C.ash],
            align: 'center',
          });
        });
        if (selected) {
          drawText(surface, '>', x - 40, y + 30, { colour: lut[C.chalk] });
          drawText(surface, '<', x + 32, y + 30, { colour: lut[C.chalk] });
        }
      });
      drawText(surface, 'LEFT / RIGHT   ENTER', cx, surface.h - 18, {
        colour: lut[C.slate],
        align: 'center',
      });
      return;
    }

    if (this.phase === 'cost' && this.chosen) {
      const part = this.chosen;
      drawText(surface, part.displayName, cx, 30, {
        colour: lut[C.bone],
        align: 'center',
        tracking: 2,
      });
      // Tastes run past 50 characters: one unwrapped centred line pushed both ends off
      // the 320 px frame, and the seven longest also orphaned "IT WILL TAKE:".
      const tasteLines = wrapText(readable(part.taste, true), 46);
      tasteLines.forEach((line, i) => {
        drawText(surface, line, cx, 46 + i * 10, {
          colour: lut[C.ash],
          align: 'center',
        });
      });
      const takeY = 46 + tasteLines.length * 10 + 6;
      drawText(surface, 'IT WILL TAKE:', cx, takeY, { colour: lut[C.pale], align: 'center' });
      const revokes = part.revokes;
      revokes.forEach((revoke, i) => {
        const label = revoke.toUpperCase().replace(/_/g, ' ');
        drawText(surface, label, cx, takeY + 14 + i * 12, { colour: lut[C.ash], align: 'center' });
      });
      drawText(surface, 'ENTER  ACCEPT', cx, surface.h - 18, {
        colour: lut[C.chalk],
        align: 'center',
      });
      return;
    }

    if (this.phase === 'memory') {
      // The memory arrives as static that resolves, one word at a time.
      const memory = MEMORY_BY_ID.get(this.chosen?.memoryFragment ?? '');
      const text = memory?.text ?? 'You remember something. It is not yours.';
      const rows = wrapText(text, 44);
      const reveal = Math.min(rows.join('').length, this.t * 38);
      let budget = Math.floor(reveal);
      rows.forEach((row, i) => {
        const slice = row.slice(0, Math.max(0, budget));
        budget -= row.length;
        drawText(surface, slice, cx, 64 + i * 11, {
          colour: lut[C.chalk],
          align: 'center',
          ghost: 0.94,
        });
      });
      // Noise crawls over the frame while the memory plays.
      for (let y = 0; y < surface.h; y += 2) {
        for (let x = (y % 4) * 2; x < surface.w; x += 6) {
          if (bayer(x, y + Math.floor(this.t * 30)) < 0.06) surface.px(x, y, lut[C.ink]);
        }
      }
      if (reveal >= rows.join('').length) {
        drawText(surface, 'ENTER', cx, surface.h - 16, { colour: lut[C.slate], align: 'center' });
      }
      return;
    }
  }
}
