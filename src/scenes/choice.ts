/**
 * Modal choice card. One scene for every bargain in the descent: the two genuflections,
 * Mephistopheles' three deals, Prospero's iron door, the Shoggoth prompt and Lucifer's
 * three faces. It is a scene, not a DOM dialog: the world behind keeps its last frame.
 */

import type { Surface } from '../render/surface';
import type { Lut } from '../render/palette';
import { C } from '../render/palette';
import type { App, Scene } from '../core/app';
import { drawText, wrapText } from '../render/font';
import { drawPanel, ditherRect } from '../render/ui';
import { audio } from '../audio/audio';

export interface ChoiceOption {
  label: string;
  /** Optional second line shown under the selected option. */
  hint?: string;
  onSelect(app: App): void;
}

export interface ChoiceSpec {
  title: string;
  text: string;
  options: ChoiceOption[];
  /** Allow ESC / X to leave without choosing (default true). */
  closable?: boolean;
  /** Palette index for the title rule; defaults to ash bone. */
  accent?: number;
}

export class ChoiceScene implements Scene {
  readonly overlay = true;
  private readonly spec: ChoiceSpec;
  private index = 0;
  private t = 0;

  constructor(spec: ChoiceSpec) {
    this.spec = spec;
    this.index = 0;
  }

  update(dt: number, app: App): void {
    this.t += dt;
    const n = this.spec.options.length;
    if (app.input.wasPressed('up')) {
      this.index = (this.index + n - 1) % n;
      audio.ui();
    }
    if (app.input.wasPressed('down')) {
      this.index = (this.index + 1) % n;
      audio.ui();
    }
    if (app.input.wasPressed('cancel') && this.spec.closable !== false) {
      audio.ui();
      app.pop();
      return;
    }
    if (app.input.wasPressed('confirm')) {
      const opt = this.spec.options[this.index];
      if (!opt) return;
      audio.ui();
      app.pop();
      opt.onSelect(app);
    }
  }

  draw(surface: Surface, lut: Lut): void {
    ditherRect(surface, 0, 0, surface.w, surface.h, 0.58, C.void, lut);

    const cols = 42;
    const rows = wrapText(this.spec.text, cols);
    const opts = this.spec.options;
    const panelW = 300;
    const bodyH = rows.length * 10;
    // Option rows are 12px tight and the panel never exceeds 146px, so the hint line
    // below it stays on screen (168..175). At 168 a four-option card pushed the hint to
    // y 180+ and it was clipped by the frame (round 8).
    const panelH = Math.min(146, 32 + bodyH + 8 + opts.length * 12 + 6);
    const x = Math.round((surface.w - panelW) / 2);
    const y = Math.round((surface.h - panelH) / 2);
    drawPanel(surface, x, y, panelW, panelH, lut);

    const accent = lut[this.spec.accent ?? C.bone];
    drawText(surface, this.spec.title, surface.w / 2, y + 7, {
      colour: accent,
      align: 'center',
      tracking: 2,
    });
    surface.hline(surface.w / 2 - 32, y + 17, 64, lut[C.ink]);

    rows.forEach((row, i) => {
      drawText(surface, row, x + 16, y + 24 + i * 10, { colour: lut[C.chalk] });
    });

    const baseY = y + panelH - 8 - (opts.length - 1) * 12;
    opts.forEach((opt, i) => {
      const oy = baseY + i * 12;
      const selected = i === this.index;
      if (selected) {
        // A one-line undercurrent, not a filled button: the panel stays ink.
        surface.hline(x + 12, oy + 9, panelW - 24, lut[C.ink]);
        drawText(surface, '>', x + 14, oy, { colour: lut[C.chalk] });
      }
      drawText(surface, opt.label, x + 24, oy, {
        colour: lut[selected ? C.chalk : C.dust],
      });
    });

    const hintY = Math.min(surface.h - 12, y + panelH + 6);
    const hint = opts[this.index]?.hint;
    if (hint) {
      drawText(surface, hint, surface.w / 2, hintY, {
        colour: lut[C.slate],
        align: 'center',
        shadow: lut[C.void],
      });
    } else {
      const blink = Math.sin(this.t * 4) > -0.4;
      if (blink) {
        drawText(surface, 'W/S  CHOOSE    E  CONFIRM    X  LEAVE', surface.w / 2, hintY, {
          colour: lut[C.dust],
          align: 'center',
          shadow: lut[C.void],
        });
      }
    }
  }
}
