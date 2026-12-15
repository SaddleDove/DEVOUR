/**
 * Pause. A ledger, not a menu: what you are made of, what it cost, and three ways out.
 */

import type { Surface } from '../render/surface';
import type { Lut } from '../render/palette';
import { C } from '../render/palette';
import type { App, Scene } from '../core/app';
import { drawText, wrapText } from '../render/font';
import { drawPanel, ditherRect } from '../render/ui';
import { BAL, AUTOSAVE_SLOT, clearSlot, readSlot, writeSave, type Run } from '../game/state';
import { BODY, composePlayer, type BiteAnchor } from '../content/art/player';
import { audio } from '../audio/audio';
import { TitleScene } from './title';
import { themeLut } from '../content/themes';

export class PauseScene implements Scene {
  readonly overlay = true;
  private readonly run: Run;
  private index = 0;
  private toast = '';

  constructor(run: Run) {
    this.run = run;
  }

  private options = ['RESUME', 'SAVE', 'ABANDON RUN'];
  private confirming = false;

  update(_dt: number, app: App): void {
    if (app.input.wasPressed('pause')) {
      app.pop();
      return;
    }
    if (app.input.wasPressed('up')) {
      this.index = (this.index + this.options.length - 1) % this.options.length;
      this.confirming = false;
      audio.ui();
    }
    if (app.input.wasPressed('down')) {
      this.index = (this.index + 1) % this.options.length;
      this.confirming = false;
      audio.ui();
    }
    if (app.input.wasPressed('cancel')) {
      this.confirming = false;
      this.toast = '';
    }
    if (app.input.wasPressed('confirm')) {
      const choice = this.options[this.index];
      if (choice === 'RESUME') {
        app.pop();
      } else if (choice === 'SAVE') {
        // Manual saves keep the run's own slot. A run continued from the autosave
        // carries slot 9: writing there would let the next room entry overwrite the
        // save, so it goes to the first free or dead manual slot instead. If every
        // manual slot is live, refuse rather than silently clobber a save (round 8).
        let slot = this.run.save.slot;
        if (slot === AUTOSAVE_SLOT) {
          slot = -1;
          // A run that began in a manual slot goes back there, even after autosaving
          // and continuing: otherwise every manual save landed in the first empty slot
          // and a new run from slot 1 was written to slot 0.
          const home = this.run.save.homeSlot;
          if (home !== undefined && home >= 0 && home <= 2) {
            const info = readSlot(home);
            // Never overwrite a corrupt slot: the player may still want to see it.
            if (!info.exists || !info.corrupt) slot = home;
          }
          if (slot < 0) {
            for (const s of [0, 1, 2]) {
              const info = readSlot(s);
              // A corrupt slot counts as occupied; it is not silently reused.
              if (!info.exists) {
                slot = s;
                break;
              }
            }
          }
        }
        if (slot < 0) {
          this.toast = 'ALL THREE SLOTS ARE USED. ERASE ONE FROM THE TITLE.';
          audio.ui();
          return;
        }
        writeSave({ ...this.run.save, slot, homeSlot: slot, checksum: '' });
        this.run.save.slot = slot;
        this.run.save.homeSlot = slot;
        // Slots are shown 1-based on the title screen; the toast must match it.
        this.toast = `WRITTEN TO SLOT ${slot + 1}`;
        audio.ui();
      } else {
        // Leaving used to call autosave, which made ABANDON the safest way to save.
        // It now takes two presses and deletes the run it is abandoning.
        if (!this.confirming) {
          this.confirming = true;
          this.toast = 'PRESS E AGAIN. THE RUN IS ERASED AND NOT WRITTEN.';
          audio.ui();
          return;
        }
        // A run continued from the autosave carries slot 9 and remembers the manual slot
        // it came from. Clearing only the slot it is standing in left that manual file
        // untouched, so the run the player had just erased was still on the title screen.
        const home = this.run.save.homeSlot;
        if (this.run.save.slot !== AUTOSAVE_SLOT) clearSlot(this.run.save.slot);
        if (typeof home === 'number' && home !== AUTOSAVE_SLOT && home !== this.run.save.slot) {
          clearSlot(home);
        }
        // The autosave slot is shared by every lineage: only erase it when it actually
        // belongs to this run (or to an old save with no lineage id).
        const auto = readSlot(AUTOSAVE_SLOT);
        // A corrupt slot is occupied, not empty: never erase one we cannot parse or
        // checksum. Only a readable save with no lineage id (an old file) or a matching
        // runId counts as this run's autosave.
        const mine =
          auto.exists &&
          !auto.corrupt &&
          !!auto.save &&
          (!auto.save.runId ||
            !this.run.save.runId ||
            auto.save.runId === this.run.save.runId);
        if (!auto.exists || mine) clearSlot(AUTOSAVE_SLOT);
        app.replace(new TitleScene());
      }
    }
  }

  draw(surface: Surface, lut: Lut): void {
    ditherRect(surface, 0, 0, surface.w, surface.h, 0.72, C.void, lut);
    drawPanel(surface, 14, 10, surface.w - 28, surface.h - 20, lut);

    drawText(surface, 'THE LEDGER', surface.w / 2, 18, {
      colour: lut[C.bone],
      align: 'center',
      tracking: 2,
    });

    const cold = this.run.save.circle === 9;
    const body = composePlayer(
      BODY.idle[0],
      this.run.parts().map((p) => p.overlay),
      this.run.save.partOrder.slice(0, 7).map((entry) => {
        const part = this.run.parts().find((p) => entry.endsWith(p.slot));
        return (part?.biteAnchor ?? 'ribs') as BiteAnchor;
      }),
    );
    // In IX the portrait is passed through the ice palette so the heart overlay and
    // every warm accent stay cold, even in the ledger.
    let bodyLut: Lut = lut;
    if (cold) {
      const wl = themeLut(9);
      const out = new Uint32Array(64);
      for (let i = 0; i < 64; i++) out[i] = wl[i === 4 || i === 5 ? i + 1 : i];
      bodyLut = out;
    }
    surface.blit(body, 26, 32, bodyLut);

    const stats = [
      `${this.run.displayName}`,
      `${this.run.stageName}   ASSIMILATION ${this.run.save.assimilation}`,
      `BLOOD ${Math.round(this.run.save.blood)}   STARVE ${Math.round(this.run.save.starve)}`,
      `STOMACH ${this.run.stomachUsed}/${this.run.stomachCapacity}   SAN ${Math.round(this.run.save.san)}`,
    ];
    stats.forEach((line, i) => {
      drawText(surface, line, 66, 30 + i * 10, { colour: lut[i === 0 ? C.chalk : C.ash] });
    });
    surface.hline(26, 70, surface.w - 52, lut[C.ink]);

    const parts = this.run.parts();
    drawText(surface, 'WHAT YOU ARE MADE OF', 26, 76, { colour: lut[C.dust] });
    if (!parts.length) {
      // Two short lines in the left column: the old single line ran past x=196 and
      // struck through the RESUME item in the right column.
      wrapText('NOTHING YET. THAT IS STILL AN OPTION.', 26).forEach((line, i) => {
        drawText(surface, line, 26, 88 + i * 10, { colour: lut[C.slate] });
      });
    }
    parts.slice(0, 7).forEach((part, i) => {
      const y = 88 + i * 9;
      drawText(surface, part.slot.toUpperCase(), 26, y, { colour: lut[C.ash] });
      const name = part.displayName.length > 20 ? `${part.displayName.slice(0, 18)}..` : part.displayName;
      drawText(surface, name, 68, y, { colour: lut[C.pale] });
    });

    // Options live in the right column from 7 organs onward; the old 128px baseline ran
    // straight through the seventh part.
    const ox = 196;
    this.options.forEach((option, i) => {
      const selected = i === this.index;
      const label = option === 'ABANDON RUN' && this.confirming ? 'ERASE RUN' : option;
      const oy = 88 + i * 13;
      drawText(surface, label, ox + 8, oy, {
        colour: lut[selected ? C.chalk : C.dust],
      });
      if (selected) drawText(surface, '>', ox, oy, { colour: lut[C.chalk] });
    });

    const infoX = ox;
    // Every line stays under 108 px (18 glyphs): the panel's right edge is x=306 and the
    // old "CIRCLE 2 · BURNING LADDER" ran to x=357 in three of the nine Circles.
    const info: string[] = [
      `CIRCLE ${this.run.save.circle}`,
      `${this.currentCircleName}`,
      `ROOM ${this.run.save.room}`,
      `DOORS ${this.run.ironDoors}/9  DRAIN ${BAL.starvePerRoundByCircle[this.run.save.circle - 1]}`,
    ];
    // A rule between the menu and the ledger block. Without it the four info lines read
    // as the fourth to seventh menu items, which is a menu with nothing to pick.
    surface.hline(ox, 122, 104, lut[C.ink]);
    // SAN already sits in the stats block above. 9px line pitch: 7px stacked the glyph
    // rows on top of each other at 4x.
    info.slice(0, 4).forEach((line, i) => {
      drawText(surface, line, infoX, 128 + i * 9, { colour: lut[C.slate] });
    });

    if (this.toast) {
      // A centred 44-column toast crossed the right-hand info column (x 196+) and
      // pushed its second line past the panel foot. The lower-left band under the
      // organ list is empty: wrap there at 26 columns, left-aligned, so the toast
      // never touches the ledger regardless of message length.
      const lines = wrapText(this.toast, 26).slice(0, 2);
      lines.forEach((line, i) => {
        drawText(surface, line, 26, 150 + i * 10, { colour: lut[C.pale] });
      });
    }
  }

  private get currentCircleName(): string {
    const names = ['', 'GRAY PLAIN', 'BURNING LADDER', 'MIST-THROAT', 'JUNIPER TREE', "R'LYEH", 'IRON CROWN', 'MASQUE', 'BELLTOWER', 'ICE HELL'];
    return names[this.run.save.circle] ?? 'GRAY PLAIN';
  }
}
