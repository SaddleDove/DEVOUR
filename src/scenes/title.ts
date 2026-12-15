/**
 * Title. A black plain, a drowned gate, two bands of ground mist, and the word being
 * eaten from both ends and re-forming — the whole game in one loop.
 */

import type { Surface } from '../render/surface';
import type { Lut } from '../render/palette';
import { C } from '../render/palette';
import type { App, Scene } from '../core/app';
import { drawText, textWidth } from '../render/font';
import { drawVignette, drawGrain } from '../render/vignette';
import { drawMist } from '../game/render/mist';
import { bayer } from '../render/surface';
import { DEVOUR_SPRITES } from '../content/art/demons';
import {
  AUTOSAVE_SLOT,
  listSlots,
  newSave,
  readSlot,
  Run,
  slotLabel,
  type SlotInfo,
} from '../game/state';
import { ExploreScene } from './explore';
import { audio } from '../audio/audio';

const TITLE = 'DEVOUR';

interface Entry {
  label: string;
  slot: number;
  info?: SlotInfo;
}

export class TitleScene implements Scene {
  private t = 0;
  private choice = 0;
  private entries: Entry[] = [];
  private started = false;
  private notice = 0;

  enter(): void {
    this.entries = this.buildEntries();
    if (this.choice >= this.entries.length) this.choice = 0;
  }

  /**
   * Three manual slots and the autosave, all visible. The first version of this screen
   * started a new run in slot 0 on any keypress and never mentioned that a save file
   * existed, so a second session silently overwrote the first.
   */
  private buildEntries(): Entry[] {
    const out: Entry[] = [];
    const auto = readSlot(AUTOSAVE_SLOT);
    // A corrupt autosave is listed as UNREADABLE rather than hidden; picking it shows the
    // same notice as a corrupt manual slot instead of silently pretending it never was.
    if (auto.exists) {
      out.push({ label: `CONTINUE  ${slotLabel(auto)}`, slot: AUTOSAVE_SLOT, info: auto });
    }
    for (const info of listSlots()) {
      out.push({
        label: info.exists ? `${info.slot + 1}  ${slotLabel(info)}` : `${info.slot + 1}  EMPTY`,
        slot: info.slot,
        info,
      });
    }
    return out;
  }

  private start(app: App, entry: Entry): void {
    if (this.started) return;
    if (entry.info?.corrupt) {
      this.notice = 1.6;
      return;
    }
    this.started = true;
    audio.start();
    audio.setStage(0);
    const save = entry.info?.save ?? newSave({ slot: entry.slot });
    if (entry.info?.save) save.slot = entry.slot;
    app.replace(new ExploreScene(new Run(save)));
  }

  update(dt: number, app: App): void {
    this.t += dt;
    this.notice = Math.max(0, this.notice - dt);
    if (app.input.anyPressed && !audio.ready) {
      audio.start();
      audio.setStage(0);
    }
    const n = Math.max(1, this.entries.length);
    if (app.input.wasPressed('up')) {
      this.choice = (this.choice + n - 1) % n;
      audio.ui();
    }
    if (app.input.wasPressed('down')) {
      this.choice = (this.choice + 1) % n;
      audio.ui();
    }
    if (app.input.wasPressed('confirm')) {
      const entry = this.entries[this.choice];
      if (entry) this.start(app, entry);
    }
  }

  draw(surface: Surface, lut: Lut, app: App): void {
    surface.clear(lut[C.void]);

    // Ground: the plain starts below the middle and is only ever a dither. Above it is
    // the dark the gate is cut into.
    for (let y = 96; y < surface.h; y++) {
      const t = Math.max(0, Math.min(1, (y - 96) / 72));
      const density = t * t * 0.6;
      if (density < 0.02) continue;
      for (let x = 0; x < surface.w; x++) {
        if (bayer(x, y) < density) surface.px(x, y, lut[y > 150 ? 2 : 3]);
      }
    }

    // The gate. A horseshoe of masonry with light behind it — the light is a dither,
    // because in this game light is never a fill.
    const cx = 252;
    const cy = 92;
    const R = 46;
    for (let y = cy - R - 8; y < surface.h; y++) {
      for (let x = cx - R - 10; x <= cx + R + 10; x++) {
        const d = Math.hypot(x - cx, y - cy);
        const inPillar = y > cy ? Math.abs(x - cx) > R - 6 && Math.abs(x - cx) < R + 7 : Math.abs(d - R) < 7;
        if (inPillar) {
          const inner = y > cy ? Math.abs(x - cx) < R + 1 : d < R + 1;
          const angle = Math.atan2(y - cy, x - cx);
          const seam = ((angle + Math.PI * 3) % 0.42) < 0.035;
          surface.px(x, y, lut[seam ? 0 : inner ? 3 : 1]);
          continue;
        }
        const light = Math.hypot((x - cx) / (R - 5), (y - (cy + 10)) / 92);
        if (light < 1) {
          const dens = Math.max(0, (1 - light) * (1 - light) * 0.5);
          if (bayer(x, y) < dens) surface.px(x, y, lut[5]);
        }
      }
    }

    // Mist across the threshold, then the ferryman standing in it.
    drawMist(surface, this.t, { scroll: 0, density: 0.3, centre: 172, thickness: 92, tone: 5 });
    drawMist(surface, this.t * 0.7, { scroll: 40, density: 0.14, centre: 150, thickness: 70, tone: 4 });

    const ferry = DEVOUR_SPRITES.charon[0];
    if (ferry) surface.blit(ferry, cx - Math.round(ferry.w / 2) + 2, 170 - ferry.h, lut);

    // The bank in the foreground: one black bar with a lit lip, cut off by the frame.
    for (let x = 0; x < surface.w; x++) {
      const top = 176 + Math.round(Math.sin((x + 40) / 64) * 3);
      surface.fillRect(x, top, 1, surface.h - top, lut[C.void]);
      if (x % 3 !== 0) surface.px(x, top, lut[C.ink]);
    }
    // Boat gunwale crossing the bottom right, in front of the ferryman's feet.
    for (let x = 210; x < surface.w; x++) {
      const y = 158 + Math.round((x - 210) / 18);
      surface.px(x, y, lut[C.ink]);
      surface.px(x, y + 1, lut[C.void]);
    }

    // Watchers: eyes in the dark, never bodies.
    for (let i = 0; i < 6; i++) {
      const x = 12 + ((i * 61 + 17) % 220);
      const y = 14 + ((i * 29 + 9) % 52);
      const blink = (this.t * 0.4 + i * 0.9) % 7 < 6.6;
      const tone = blink ? 6 : 2;
      surface.px(x, y, lut[tone]);
      surface.px(x + 2, y, lut[tone]);
    }

    // Grain over the painted world only, before any type is set: running it last
    // speckled the title and the menu rows with missing pixels.
    drawGrain(surface, this.t * 20, 0.03);

    // Title, left, over the dark: eaten from the right end and re-formed.
    const scale = 4;
    const tracking = 4;
    const w = textWidth(TITLE, scale, tracking);
    const tx = 18;
    const ty = 30;
    drawText(surface, TITLE, tx, ty, {
      colour: lut[C.bone],
      scale,
      tracking,
      shadow: lut[C.void],
    });

    const cycle = (this.t % 9) / 9;
    const bite = Math.max(0, Math.sin(Math.max(0, cycle - 0.76) / 0.24 * Math.PI)) * 0.4;
    if (bite > 0.01) {
      const bx = tx + w + 2;
      const by = ty + 18;
      const r = 6 + bite * 54;
      for (let y = ty - 6; y < ty + 36; y++) {
        for (let x = tx - 8; x < tx + w + 12; x++) {
          const edge = (r - Math.hypot(x - bx, y - by)) / 5;
          if (edge <= 0) continue;
          if (edge < 1 && bayer(x * 3 + 5, y * 5 + 1) > edge) continue;
          surface.px(x, y, lut[C.void]);
        }
      }
    }

    // Rule and subtitle under the word.
    drawText(surface, 'NINE CIRCLES  ·  ONE HUNGER', tx + 2, ty + 42, {
      colour: lut[C.dust],
      tracking: 1,
      shadow: lut[C.void],
    });
    drawText(surface, 'CIRCLE I  ·  GRAY PLAIN', tx + 2, ty + 54, {
      colour: lut[C.slate],
      tracking: 1,
      shadow: lut[C.void],
    });

    // Menu, bottom left, small: a title screen is a page, not a dashboard. Three slots
    // and the autosave, laid out as lines of type rather than as cards.
    const entries = this.entries.length
      ? this.entries
      : [{ label: '1  EMPTY', slot: 0 } as Entry];
    const maxLabelW = surface.w - (tx + 2) - 8;
    // Fit by MEASURED pixel width, not character count: proportional glyphs + tracking
    // let a 40-char row run off the frame (HANDOFF P0-3).
    const fitLabel = (text: string): string => {
      if (textWidth(text, 1, 1) <= maxLabelW) return text;
      let cut = text;
      while (cut.length > 1 && textWidth(`${cut}..`, 1, 1) > maxLabelW) cut = cut.slice(0, -1);
      return `${cut}..`;
    };
    entries.forEach((entry, i) => {
      const selected = i === this.choice;
      const y = 112 + i * 12;
      const label = fitLabel(entry.label);
      drawText(surface, label, tx + 2, y, {
        colour: lut[selected ? C.chalk : C.slate],
        tracking: 1,
        // Slate on the dark bank and on the watcher-layer was unreadable without this.
        shadow: lut[C.void],
      });
      if (selected) surface.hline(tx + 2, y + 9, textWidth(label, 1, 1), lut[C.ink]);
    });

    if (this.notice > 0) {
      drawText(surface, 'THAT FILE IS NOT READABLE.', tx + 2, 161, {
        colour: lut[C.dust],
        shadow: lut[C.void],
      });
    }
    // The first-time player has no way to learn that E is the only verb in the game.
    // 171: the old 174 baseline put row 6 of the caps on y=180 and the bottom clipped.
    const hint = audio.ready ? 'ARROWS  CHOOSE     E  EVERYTHING' : 'PRESS ANY KEY';
    if (!audio.ready || Math.sin(this.t * 2.2) > -0.3) {
      drawText(surface, hint, tx + 2, 171, { colour: lut[C.ash], shadow: lut[C.void] });
    }

    drawVignette(surface, { starve01: 0.98, pulse: 0 });
    void app;
  }
}
