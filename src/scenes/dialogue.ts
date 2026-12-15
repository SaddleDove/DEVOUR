/**
 * Dialogue: a bottom panel with a name in a notch, a typewriter that can be skipped,
 * and a single blinking tick. Text is routed through the corruption filter upstream,
 * so this scene never decides what the player is allowed to read.
 */

import type { Surface } from '../render/surface';
import type { Lut } from '../render/palette';
import { C } from '../render/palette';
import type { App, Scene } from '../core/app';
import { drawText, wrapText } from '../render/font';
import { drawPanel } from '../render/ui';
import { audio } from '../audio/audio';

export interface DialogueLine {
  speaker?: string;
  text: string;
  /** Dim, centred, no speaker: used for wall text and memories. */
  style?: 'speech' | 'inscription' | 'memory';
}

export class DialogueScene implements Scene {
  readonly overlay = true;
  private lines: DialogueLine[];
  private index = 0;
  private revealed = 0;
  private done = false;
  private readonly onDone?: () => void;
  private t = 0;

  constructor(lines: DialogueLine[], onDone?: () => void) {
    this.lines = lines;
    this.onDone = onDone;
  }

  update(dt: number, app: App): void {
    this.t += dt;
    const line = this.lines[this.index];
    if (!line) {
      this.close(app);
      return;
    }
    const cols = line.style === 'inscription' ? 34 : 46;
    const wrapped = wrapText(line.text, cols);
    const total = wrapped.join('').length * 1.35 + 1;

    if (this.revealed < total) {
      this.revealed = Math.min(total, this.revealed + dt * 46);
    }

    if (app.input.wasPressed('confirm')) {
      if (this.revealed < total) {
        this.revealed = total;
      } else if (this.index < this.lines.length - 1) {
        this.index++;
        this.revealed = 0;
        audio.ui();
      } else {
        this.close(app);
      }
    }
  }

  private close(app: App): void {
    if (this.done) return;
    this.done = true;
    app.pop();
    this.onDone?.();
  }

  draw(surface: Surface, lut: Lut): void {
    const line = this.lines[this.index];
    if (!line) return;

    if (line.style === 'inscription') {
      this.drawInscription(surface, lut, line.text);
      return;
    }

    const wrapped = wrapText(line.text, 46);
    // The box grows with the text. A fixed 60px box held four rows; the ten-row
    // CHAIN_I_COMPLETE memory ran rows 5-10 past the bottom edge and down the screen
    // (round 8). Cap at h-8 so the panel never leaves the frame.
    const boxH = Math.min(surface.h - 8, Math.max(60, wrapped.length * 10 + 16));
    const boxY = surface.h - boxH - 4;
    const boxW = surface.w - 16;
    drawPanel(surface, 8, boxY, boxW, boxH, lut);

    if (line.speaker) {
      const nameW = line.speaker.length * 6 + 12;
      drawPanel(surface, 16, boxY - 10, nameW, 14, lut);
      drawText(surface, line.speaker, 22, boxY - 5, { colour: lut[C.bone] });
    }

    let budget = Math.floor(this.revealed);
    wrapped.forEach((row, i) => {
      const slice = row.slice(0, Math.max(0, budget));
      budget -= row.length;
      const y = boxY + 8 + i * 10;
      if (y > surface.h - 10) return;
      drawText(surface, slice, 18, y, {
        colour: lut[line.style === 'memory' ? C.pale : C.chalk],
        ghost: line.style === 'memory' ? 0.92 : 1,
      });
    });

    if (this.revealed >= wrapped.join('').length * 1.35) {
      const blink = Math.sin(this.t * 4) > 0;
      if (blink) {
        drawText(surface, '>', surface.w - 24, surface.h - 18, { colour: lut[C.ash] });
      }
    }
  }

  /** Stone inscription: carved, centred, wide leading. */
  private drawInscription(surface: Surface, lut: Lut, text: string): void {
    const rows = wrapText(text, 34);
    const boxH = rows.length * 12 + 16;
    const boxY = Math.round(surface.h / 2 - boxH / 2);
    drawPanel(surface, 28, boxY, surface.w - 56, boxH, lut);
    rows.forEach((row, i) => {
      drawText(surface, row, surface.w / 2, boxY + 9 + i * 12, {
        colour: lut[C.grey],
        align: 'center',
      });
    });
  }
}
