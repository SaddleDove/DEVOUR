/**
 * End of a run: two failure screens (STARVE / BLOOD) and the five endings of the full
 * descent (docs/08). The last choice is read by `endingForFinal`, a pure function, so
 * every branch can be unit-tested without a DOM.
 */

import type { Surface } from '../render/surface';
import type { Lut } from '../render/palette';
import { C } from '../render/palette';
import type { App, Scene } from '../core/app';
import { drawText, wrapText } from '../render/font';
import type { Run } from '../game/state';
import { BODY, composePlayer, type BiteAnchor } from '../content/art/player';
import { CHAIN_I_COMPLETE } from '../content/data/memories';
import { TitleScene } from './title';
import { DialogueScene } from './dialogue';
import { drawVignette } from '../render/vignette';
import { drawMist } from '../game/render/mist';
import { themeFor, themeLut } from '../content/themes';
import { audio } from '../audio/audio';

export type EndingKind = 'starved' | 'taken' | 'ascent' | 'throne' | 'devour' | 'masque' | 'shaggoth';
export type FinalChoice = 'devour' | 'kneel' | 'rebel';

/** True ending eligibility: ABYSS stage (final assimilation threshold) and all seven cavities taken. */
export function devourQualified(run: Run): boolean {
  return run.stage >= 4 && run.sevenParts && Boolean(run.save.flags.seven_parts);
}

/**
 * The three faces at IX-3:
 *  - DEVOUR -> true ending (only offered when qualified)
 *  - KNEEL  -> THE THRONE
 *  - REBEL  -> THE ASCENT when assimilation <= 1 and no iron heart; otherwise the iron
 *              heart or the accumulated hunger drags you onto the seat (THE THRONE).
 */
export function endingForFinal(run: Run, choice: FinalChoice): EndingKind {
  if (choice === 'devour') return devourQualified(run) ? 'devour' : endingForFinal(run, 'rebel');
  if (choice === 'kneel') return 'throne';
  if (run.save.flags.heart_iron) return 'throne';
  if (run.save.assimilation <= 1) return 'ascent';
  return 'throne';
}

const TITLES: Record<EndingKind, string> = {
  starved: '— WOKE UP HUNGRY',
  taken: 'YOU WERE TAKEN',
  ascent: 'THE ASCENT',
  throne: 'THE THRONE',
  devour: 'DEVOUR',
  masque: 'THE MASQUE',
  shaggoth: 'TEKELI-LI',
};

const NOTES: Record<EndingKind, string> = {
  starved: 'THE PLAIN KEEPS WHAT IT IS GIVEN. YOU GAVE IT EVERYTHING.',
  taken: 'SOMETHING ELSE IS WEARING THE BODY NOW. IT IS STILL HUNGRY.',
  ascent: 'YOU ATE ALMOST NOTHING, AND WHAT YOU ATE DID NOT EAT YOU. THE ICE LETS YOU CLIMB OUT THE WAY YOU CAME — ON FOOT, WITH YOUR OWN NAME.',
  throne: 'THE CROWN NEVER FIT HIM EITHER. YOU SIT DOWN BECAUSE THERE IS NOWHERE ELSE TO PUT YOUR HANDS. THE ICE IS VERY PATIENT.',
  devour: 'HE CALLED YOU BROTHER. YOU ATE HIM ANYWAY. THE ICE GOES OUT LIKE A LAMP, AND SOMETHING IN THE DARK TURNS OVER AND SAYS YOUR NAME WITH ALL THREE MOUTHS.',
  masque: 'NINE TIMES YOU KNOCKED. THE DOOR OPENED ONTO THE SAME BALLROOM. YOU STAYED. THE CLOCK STRUCK ONE AND THE MUSICIANS DID NOT STOP.',
  shaggoth: 'YOUR SHAPE GETS INTO THE WATER. TEKELI-LI. SOMETHING SMALL IN THE WALL KEEPS YOUR NAME SAFE FOR YOU.',
};

const SCENE_CIRCLE: Record<EndingKind, number> = {
  starved: 1,
  taken: 7,
  ascent: 9,
  throne: 9,
  // The true ending happens on the ice at the centre of IX: it used to be filed under
  // VII and printed "CIRCLE VII · MASQUE" over DEVOUR.
  devour: 9,
  masque: 7,
  shaggoth: 5,
};

export class EndingScene implements Scene {
  private readonly run: Run;
  private readonly kind: EndingKind;
  private t = 0;
  private chainShown = false;

  constructor(run: Run, kind: EndingKind) {
    this.run = run;
    this.kind = kind;
  }

  private get finalEnding(): boolean {
    return this.kind === 'ascent' || this.kind === 'throne' || this.kind === 'devour' || this.kind === 'masque' || this.kind === 'shaggoth';
  }

  update(dt: number, app: App): void {
    this.t += dt;
    if (this.t < 1.2) return;
    if (app.input.wasPressed('confirm')) {
      if (this.finalEnding && !this.chainShown) {
        this.chainShown = true;
        const found = Object.keys(this.run.save.memoryChain).filter((id) => {
          // memoryChain is keyed by demon id; just count Circle I's ten.
          return ['charon', 'lustful_whirlwind', 'minos', 'cerberus', 'plutus', 'phlegyas', 'furies', 'medusa', 'malebranche', 'geryon'].includes(id);
        }).length;
        if (found >= 6) {
          app.replace(
            new DialogueScene([{ text: CHAIN_I_COMPLETE, style: 'memory' }], () => {
              app.replace(new TitleScene());
            }),
          );
          return;
        }
      }
      app.replace(new TitleScene());
    }
  }

  draw(surface: Surface, lut: Lut): void {
    const theme = themeFor(SCENE_CIRCLE[this.kind]);
    const wlut = themeLut(theme.circle);
    surface.clear(lut[C.void]);
    const cx = surface.w / 2;

    drawMist(surface, this.t * 0.6, {
      scroll: 0,
      density: 0.5,
      centre: surface.h + 20,
      thickness: 150,
      tone: 5,
      thinTone: theme.fog[0],
      thickTone: theme.fog[1],
    });

    drawText(surface, TITLES[this.kind], cx, 30, {
      colour: lut[C.chalk],
      align: 'center',
      tracking: 3,
      scale: 2,
      shadow: lut[C.void],
    });
    drawText(surface, `CIRCLE ${theme.numeral} · ${theme.name}`, cx, 52, {
      colour: lut[C.dust],
      align: 'center',
      tracking: 1,
      shadow: lut[C.void],
    });
    surface.hline(cx - 44, 64, 88, lut[C.ink]);

    const body = composePlayer(
      BODY.idle[Math.floor(this.t * 2) % BODY.idle.length],
      this.run.parts().map((p) => p.overlay),
      this.run.save.partOrder.slice(0, 7).map((entry) => {
        const part = this.run.parts().find((p) => entry.endsWith(p.slot));
        return (part?.biteAnchor ?? 'ribs') as BiteAnchor;
      }),
    );
    // A soft floor shadow so the figure sits in the scene rather than floating on it.
    // Under the feet (y 108-112), not at 126: there it sat on the STAGE row of the table.
    for (let y = -2; y <= 2; y++) {
      for (let x = -18; x <= 18; x++) {
        if ((x * x) / 324 + (y * y) / 4 > 1) continue;
        if ((x + y + 100) % 2 === 0) surface.px(Math.round(cx + x), 110 + y, wlut[1]);
      }
    }
    surface.blit(body, Math.round(cx - 16), 64, wlut);

    // Two columns, not padded strings. Hand-spacing with spaces never lines up because
    // the font is proportional in everything but its advance, and the four rows drifted
    // a few pixels apart depending on the name the player was carrying.
    const statRows: Array<[string, string]> = [
      ['NAME', this.run.displayName],
      ['STAGE', this.run.stageName],
      ['DEVOURED', `${this.run.save.counters.devours}    REFUSED ${this.run.save.counters.refusals}`],
      ['SELF', `${this.run.save.counters.self}    DEBT ${this.run.save.counters.debt}`],
    ];
    statRows.forEach(([label, value], i) => {
      // 9px pitch: at 10 the SELF/DEBT row's glyphs ran into the first chorus line at 150.
      const y = 114 + i * 9;
      drawText(surface, label, cx - 60, y, { colour: lut[C.slate], shadow: lut[C.void] });
      drawText(surface, value, cx - 8, y, {
        colour: lut[i === 0 ? C.chalk : C.ash],
        shadow: lut[C.void],
      });
    });

    // 52 columns is 311 px: the widest line the 320 px frame holds with both margins.
    // Lines start at 150 and end ink on 174, clear of the 180 px edge and of the figure.
    wrapText(NOTES[this.kind], 52).slice(0, 3).forEach((line, i) => {
      drawText(surface, line, cx, 150 + i * 9, {
        colour: lut[C.slate],
        align: 'center',
        shadow: lut[C.void],
      });
    });

    if (this.t > 1.4) {
      drawText(surface, 'ENTER  RETURN', surface.w - 8, 14, {
        colour: lut[C.dust],
        align: 'right',
        shadow: lut[C.void],
      });
    }

    // A stamp naming the ending type so two similar cold cards never read as one.
    if (this.finalEnding) {
      drawText(surface, `ENDING · ${this.kind.toUpperCase()}`, 8, 14, {
        colour: lut[C.dust],
        shadow: lut[C.void],
      });
    } else {
      drawText(surface, 'THE DESCENT ENDS HERE', 8, 14, {
        colour: lut[C.dust],
        shadow: lut[C.void],
      });
    }

    drawVignette(surface, { starve01: 1, pulse: 0, dread: 0.6 });
    if (this.kind === 'devour' && this.t < 2.2) audio.beat(1 / 60, 0.35);
  }
}
