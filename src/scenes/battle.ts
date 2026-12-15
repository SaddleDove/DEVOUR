/**
 * Combat. Turn-based, tile-based, one action and one move per turn.
 *
 * Observation states are not flavours of text: they are multipliers on what the enemy
 * does. A fed demon that reveres you will kneel and offer its throat; the same demon
 * at stage 0 will try to take yours.
 */

import type { Surface } from '../render/surface';
import { bayer } from '../render/surface';
import type { Lut } from '../render/palette';
import { C } from '../render/palette';
import type { App, Scene } from '../core/app';
import { drawText, wrapText } from '../render/font';
import { drawPanel, ditherRect } from '../render/ui';
import { PauseScene } from './pause';
import { TerrainBaker } from '../content/art/terrain';
import { themeLut } from '../content/themes';
import { drawVignette, drawGrain } from '../render/vignette';
import { BAL } from '../game/state';
import type { Run } from '../game/state';
import { Rng, hashString } from '../core/rng';
import { DEMON_BY_ID, type DemonDef } from '../content/data/demons';
import { ENCOUNTERS } from '../content/data/encounters';
import { PART_BY_ID, type PartDef, type StatusId } from '../content/data/parts';
import type { EncounterZone } from '../game/types';
import { DEVOUR_SPRITES } from '../content/art/demons';
import { BODY } from '../content/art/player';
import { DialogueScene } from './dialogue';
import { DevourScene } from './devour';
import { EndingScene } from './ending';
import { INTENT_ATTACK, INTENT_KNEEL, INTENT_WATCH } from '../content/art/ui';
import { BONES, SKULL, STUMP } from '../content/art/props';
import { audio } from '../audio/audio';

const TILE = 16;
const GRID_W = 11;
const GRID_H = 7;
const ORIGIN_X = 72;
const ORIGIN_Y = 30;

interface Unit {
  id: string;
  name: string;
  def?: DemonDef;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  damage: number;
  range: number;
  move: number;
  downed: boolean;
  devoured: boolean;
  statuses: Array<{ id: StatusId; rounds: number }>;
  isPlayer: boolean;
  shade: number;
}

type Mode = 'menu' | 'move' | 'target' | 'enemy' | 'resolved' | 'organ';

export interface BattleContext {
  roomId: string;
  zone: EncounterZone;
  onResolved: () => void;
}

const ACTIONS = ['STRIKE', 'MOVE', 'DEVOUR', 'ORGAN', 'WAIT'] as const;

/** Pairs of pale pixels in the dark around the field. The crowd is only ever this. */
const WATCHERS: ReadonlyArray<readonly [number, number]> = [
  [12, 30], [44, 16], [96, 8], [168, 6], [236, 12], [300, 24],
  [310, 78], [306, 132], [268, 166], [204, 174], [138, 172], [64, 170],
  [16, 120], [6, 72],
];

/** Same grain as everything else, exposed for the small one-off passes here. */
function ditherRectPixel(density: number, x: number, y: number): boolean {
  if (density <= 0.02) return false;
  if (density >= 0.98) return true;
  return bayer(x, y) < density;
}

/**
 * Blood is read off the ground, not off a bar in the air. Tiny ticks at the feet of a
 * standing thing also say who is nearly finished without a number.
 */
function drawBloodPips(
  surface: Surface,
  cx: number,
  cy: number,
  width: number,
  fraction: number,
  lut: Lut,
  cold = false,
): void {
  const n = 5;
  const f = Math.max(0, Math.min(1, fraction));
  const gap = Math.floor((width - n * 2) / (n - 1));
  for (let i = 0; i < n; i++) {
    const x = cx - Math.floor(width / 2) + i * (2 + gap);
    const on = i / n < f;
    // Blood pips use BLOOD in I-VIII; in IX they freeze into ICE (zero warm pixels).
    const onA = cold ? (f < 0.34 ? 51 : 55) : f < 0.34 ? 37 : C.blood;
    const onB = cold ? (f < 0.34 ? 50 : 54) : f < 0.34 ? 36 : 38;
    surface.px(x, cy, lut[on ? onA : C.coal]);
    surface.px(x + 1, cy, lut[on ? onB : C.ink]);
  }
}

export class BattleScene implements Scene {
  private readonly run: Run;
  private readonly ctx: BattleContext;
  private readonly encounterId: string;
  private rng: Rng;
  private units: Unit[] = [];
  private player!: Unit;
  private order: Unit[] = [];
  private turnIndex = 0;
  private mode: Mode = 'menu';
  private menuIndex = 0;
  private cursorX = 2;
  private cursorY = 6;
  private targetIndex = 0;
  private time = 0;
  private log: string[] = [];
  private round = 1;
  private flash = 0;
  private enemyDelay = 0;
  private starvedDeath = false;
  private abilities: PartDef[] = [];
  private organIndex = 0;
  private cooldowns: Record<string, number> = {};

  constructor(run: Run, encounterId: string, ctx: BattleContext) {
    this.run = run;
    this.encounterId = encounterId;
    this.ctx = ctx;
    // Seeded, so a fight plays the same way twice. The monster AI used Math.random for
    // petrification, stalling and reverence while the whole engine claims to be a fixed
    // 60Hz deterministic loop, which meant a reload could flip a won fight into a lost
    // one for reasons the player could not see.
    this.rng = new Rng(hashString(`${run.save.runId ?? 'run'}:${encounterId}`));
    this.setup();
  }

  private setup(): void {
    const def = ENCOUNTERS[this.encounterId];
    this.player = {
      id: 'player',
      name: this.run.displayName,
      hp: this.run.save.blood,
      maxHp: BAL.bloodMax,
      x: 1,
      y: 5,
      // Circle II's pride: accepting the seat strengthens every blow by 30%.
      damage: this.run.save.flags.pride ? 16 : 12,
      range: 1,
      move: this.run.has('precision') ? 2 : BAL.moveTiles,
      downed: false,
      devoured: false,
      statuses: [],
      isPlayer: true,
      shade: 0,
    };
    this.units = [this.player];

    let spawnIndex = 0;
    for (const group of def?.demons ?? []) {
      const demon = DEMON_BY_ID.get(group.id);
      if (!demon) continue;
      for (let i = 0; i < group.count; i++) {
        const x = GRID_W - 2 - (spawnIndex % 2);
        const y = 2 + Math.floor(spawnIndex / 2) * 2;
        this.units.push({
          id: `${demon.id}_${i}`,
          name: demon.name,
          def: demon,
          hp: demon.blood,
          maxHp: demon.blood,
          x,
          y: Math.min(GRID_H - 2, Math.max(1, y)),
          damage: demon.damage,
          range: demon.range,
          move: demon.move,
          downed: false,
          devoured: false,
          statuses: [],
          isPlayer: false,
          shade: 0,
        });
        spawnIndex++;
      }
    }

    const stage = this.run.stage;
    this.order = [this.player, ...this.units.filter((u) => !u.isPlayer)];
    this.turnIndex = 0;
    this.abilities = this.run.parts();

    const line = def?.line;
    if (line) this.log.push(line);
    if (stage >= 2) {
      this.log.push('THEY CAN SMELL WHAT YOU HAVE BECOME.');
    }
    // Circle VI DOMINION: at WRAITH+ the lesser Iron Crown demons begin awed.
    if (this.run.save.circle === 6 && stage >= 3) {
      let bent = 0;
      for (const u of this.demonUnits) {
        if (u.def && u.def.circle === 6 && u.def.tier !== 'boss') {
          if (!u.statuses.some((s) => s.id === 'DREAD')) u.statuses.push({ id: 'DREAD', rounds: 1 });
          bent++;
        }
      }
      if (bent > 0) this.log.push('THEY REMEMBER THE CROWN. THEY LOWER THEIR HEADS.');
    }
    void this.encounterId;
  }

  private get demonUnits(): Unit[] {
    return this.units.filter((u) => !u.isPlayer);
  }

  private current(): Unit {
    return this.order[this.turnIndex % this.order.length];
  }

  /** Read through a getter so a guard does not narrow `mode` for the rest of the turn. */
  private get settled(): boolean {
    return this.mode === 'resolved';
  }

  private advanceTurn(): void {
    // A resolved scene has no turns. Handing the turn back here let a player on zero
    // blood keep taking hits forever, and the ending scene never loaded.
    if (this.settled) return;
    let guard = 0;
    do {
      this.turnIndex = (this.turnIndex + 1) % this.order.length;
      guard++;
    } while (this.current().downed && guard < 20);

    if (this.turnIndex === 0) {
      this.round++;
      this.endRound();
      // A round-end can kill the player. Handing the turn back after that let a corpse
      // act, and a corpse that can reach a body can devour its way back to life.
      if (this.settled) return;
    }
    const unit = this.current();
    if (!unit.isPlayer) {
      this.mode = 'enemy';
    } else {
      this.mode = 'menu';
      this.cursorX = Math.round(this.player.x);
      this.cursorY = Math.round(this.player.y);
    }
  }

  private endRound(): void {
    // Starve drains every round; the circle sets the rate.
    this.run.addStarve(-BAL.starvePerRoundByCircle[this.run.save.circle - 1]);
    // BLOOD lives in one place. The unit and the save are the same number or they are
    // not a resource, they are a rumour.
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + BAL.bloodRegenPerRound);
    if (this.run.starving) {
      this.player.hp = Math.max(0, this.player.hp - BAL.starveZeroBloodDrain);
      if (this.player.hp <= 0) this.starvedDeath = true;
    }
    this.run.save.blood = this.player.hp;
    for (const id of Object.keys(this.cooldowns)) {
      this.cooldowns[id] = Math.max(0, this.cooldowns[id] - 1);
    }

    for (const unit of this.units) {
      for (const st of unit.statuses) {
        if (st.id === 'MELT') this.hurt(unit, 8, 'melt');
        if (st.id === 'GNAW') this.hurt(unit, BAL.gnawDamage, 'gnaw');
        st.rounds--;
      }
      unit.statuses = unit.statuses.filter((s) => s.rounds > 0);
      if (unit.isPlayer && unit.hp <= 0) {
        this.lose();
        return;
      }
    }
  }

  private hurt(unit: Unit, amount: number, _cause: string): void {
    unit.hp = Math.max(0, unit.hp - amount);
    unit.shade = 0.18;
    if (unit.isPlayer) this.run.save.blood = unit.hp;
    if (unit.hp <= 0) this.down(unit);
  }

  private down(unit: Unit): void {
    unit.downed = true;
    if (unit.isPlayer) {
      this.lose();
    } else {
      this.log.push(`${unit.name} GOES DOWN AND DOES NOT GET UP.`);
    }
  }

  private lose(): void {
    this.mode = 'resolved';
    audio.silence();
  }

  private distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
    const dx = Math.abs(Math.round(a.x) - Math.round(b.x));
    const dy = Math.abs(Math.round(a.y) - Math.round(b.y));
    return Math.max(dx, dy);
  }

  private occupied(x: number, y: number, except?: Unit): Unit | undefined {
    return this.units.find(
      (u) => !u.downed && u !== except && Math.round(u.x) === Math.round(x) && Math.round(u.y) === Math.round(y),
    );
  }

  private playerAct(app: App): void {
    if (this.mode === 'menu') {
      if (app.input.wasPressed('up')) {
        this.menuIndex = (this.menuIndex + ACTIONS.length - 1) % ACTIONS.length;
        audio.ui();
      }
      if (app.input.wasPressed('down')) {
        this.menuIndex = (this.menuIndex + 1) % ACTIONS.length;
        audio.ui();
      }
      if (app.input.wasPressed('confirm')) {
        const action = ACTIONS[this.menuIndex];
        if (action === 'WAIT') {
          this.log.push('YOU WAIT. THE ROOM DOES NOT.');
          this.advanceTurn();
        } else if (action === 'MOVE') {
          this.mode = 'move';
        } else if (action === 'STRIKE') {
          this.mode = 'target';
          this.targetIndex = 0;
        } else if (action === 'DEVOUR') {
          const downed = this.demonUnits.find(
            (u) => u.downed && !u.devoured && this.distance(u, this.player) <= 1,
          );
          if (!downed) {
            this.log.push('NOTHING AT YOUR FEET IS WORTH TAKING YET.');
          } else {
            this.startDevour(app, downed);
          }
        } else if (action === 'ORGAN') {
          // Rebuild from the run, not from the snapshot taken at setup: organs taken
          // mid-fight have to appear, and organs replaced mid-fight have to go.
          this.abilities = this.run.parts();
          if (!this.abilities.length) {
            this.log.push('YOU ARE STILL ONLY YOURSELF IN THERE.');
          } else {
            this.mode = 'organ';
            this.organIndex = 0;
          }
        }
      }
      return;
    }

    if (this.mode === 'organ') {
      const n = this.abilities.length;
      if (app.input.wasPressed('up')) {
        this.organIndex = (this.organIndex + n - 1) % n;
        audio.ui();
      }
      if (app.input.wasPressed('down')) {
        this.organIndex = (this.organIndex + 1) % n;
        audio.ui();
      }
      if (app.input.wasPressed('cancel')) {
        this.mode = 'menu';
        return;
      }
      if (app.input.wasPressed('confirm')) {
        const part = this.abilities[this.organIndex];
        if (part) this.useOrgan(part);
      }
      return;
    }

    if (this.mode === 'move') {
      if (app.input.wasPressed('up')) this.cursorY--;
      if (app.input.wasPressed('down')) this.cursorY++;
      if (app.input.wasPressed('left')) this.cursorX--;
      if (app.input.wasPressed('right')) this.cursorX++;
      this.cursorX = Math.max(0, Math.min(GRID_W - 1, this.cursorX));
      this.cursorY = Math.max(0, Math.min(GRID_H - 1, this.cursorY));
      if (app.input.wasPressed('confirm')) {
        const d = this.distance({ x: this.cursorX, y: this.cursorY }, this.player);
        if (d <= this.player.move && !this.occupied(this.cursorX, this.cursorY, this.player)) {
          this.player.x = this.cursorX;
          this.player.y = this.cursorY;
          audio.footstep();
          this.advanceTurn();
        } else {
          this.log.push('TOO FAR, OR SOMETHING IS ALREADY THERE.');
        }
      }
      if (app.input.wasPressed('cancel')) this.mode = 'menu';
      return;
    }

    if (this.mode === 'target') {
      const alive = this.demonUnits.filter((u) => !u.downed);
      // Cancel first. With nothing left alive this branch used to return before it could
      // read the key, which is a soft lock waiting for a new way to kill something.
      if (app.input.wasPressed('cancel') || !alive.length) {
        this.mode = 'menu';
        return;
      }
      if (app.input.wasPressed('left') || app.input.wasPressed('up')) {
        this.targetIndex = (this.targetIndex + alive.length - 1) % alive.length;
        audio.ui();
      }
      if (app.input.wasPressed('right') || app.input.wasPressed('down')) {
        this.targetIndex = (this.targetIndex + 1) % alive.length;
        audio.ui();
      }
      if (app.input.wasPressed('cancel')) this.mode = 'menu';
      if (app.input.wasPressed('confirm')) {
        const target = alive[this.targetIndex];
        if (!target) return;
        if (this.distance(target, this.player) > this.player.range) {
          this.log.push('OUT OF REACH.');
          return;
        }
        audio.hit();
        this.flash = 0.12;
        this.hurt(target, this.player.damage, 'strike');
        this.log.push(`YOU STRIKE ${target.name} FOR ${this.player.damage}.`);
        this.advanceTurn();
      }
    }
  }

  /**
   * Organs are the only reward this game gives, so they have to be the only thing that
   * changes how a fight can be fought. Each one is a verb with a price in blood; the
   * price is the point.
   */
  private useOrgan(part: PartDef): void {
    const ab = part.ability;
    const cd = this.cooldowns[ab.id] ?? 0;
    if (cd > 0) {
      this.log.push(`${ab.name} IS NOT READY. ${cd} ROUNDS.`);
      return;
    }
    if (this.player.hp <= ab.blood) {
      this.log.push('YOU HAVE NOT GOT THE BLOOD TO SPEND ON THAT.');
      return;
    }

    // Work out the targets BEFORE charging. An empty swing used to cost blood, a full
    // cooldown and a turn, which made the organs feel like traps.
    const alive = this.demonUnits.filter((u) => !u.downed);
    const inRange = alive.filter((u) => this.distance(u, this.player) <= ab.range);
    if (ab.kind !== 'shield' && inRange.length === 0) {
      this.log.push(`${ab.name} HAS NOTHING TO REACH FOR.`);
      return;
    }

    this.player.hp -= ab.blood;
    this.run.save.blood = this.player.hp;
    this.log.push(ab.line.toUpperCase());

    if (ab.kind === 'shield') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + ab.damage);
      this.run.save.blood = this.player.hp;
      this.log.push('WHAT IT OWNS CLOSES OVER YOU.');
    } else if (ab.kind === 'fear') {
      for (const u of inRange) {
        this.hurt(u, ab.damage, ab.id);
        u.statuses.push({ id: 'DREAD', rounds: ab.statusRounds ?? 1 });
      }
    } else if (ab.kind === 'cone') {
      // A cone and not a circle: the axis is taken from the NEAREST body, and anything
      // behind the player is out of it.
      const axis = [...inRange].sort(
        (a, b) => this.distance(a, this.player) - this.distance(b, this.player),
      )[0];
      for (const u of inRange) {
        if (u !== axis) {
          const ax = axis.x - this.player.x;
          const ay = axis.y - this.player.y;
          const ux = u.x - this.player.x;
          const uy = u.y - this.player.y;
          const dot = ax * ux + ay * uy;
          if (dot < 0) continue;
        }
        this.hurt(u, ab.damage, ab.id);
        if (ab.status) u.statuses.push({ id: ab.status, rounds: ab.statusRounds ?? 1 });
      }
    } else if (ab.kind === 'petrify') {
      const target = [...inRange].sort(
        (a, b) => this.distance(a, this.player) - this.distance(b, this.player),
      )[0];
      if (target) {
        this.hurt(target, ab.damage, ab.id);
        if (!target.downed && this.rng.chance(ab.chance ?? 0.5)) {
          target.statuses.push({ id: 'STONE', rounds: ab.statusRounds ?? 1 });
        }
      }
    } else if (ab.kind === 'strike') {
      // A single-target strike: damage and optional status, never a shove.
      const target = inRange[0];
      if (target) {
        this.hurt(target, ab.damage, ab.id);
        if (!target.downed && ab.status) {
          target.statuses.push({ id: ab.status, rounds: ab.statusRounds ?? 1 });
        }
      }
    } else {
      const target = inRange[0];
      if (target) {
        this.hurt(target, ab.damage, ab.id);
        if (!target.downed) {
          const toward = ab.kind === 'pull' ? 1 : -1;
          const steps = ab.kind === 'reposition' ? 1 : 2;
          for (let s = 0; s < steps; s++) {
            const nx = target.x + Math.sign(this.player.x - target.x) * toward;
            const ny = target.y + Math.sign(this.player.y - target.y) * toward;
            if (nx < 0 || ny < 0 || nx >= GRID_W || ny >= GRID_H) break;
            if (this.occupied(nx, ny, target)) break;
            target.x = nx;
            target.y = ny;
          }
        }
      }
    }

    this.cooldowns[ab.id] = ab.cooldown;
    this.advanceTurn();
  }

  private enemyAct(): void {
    const unit = this.current();
    if (unit.downed) {
      this.advanceTurn();
      return;
    }
    const stunned = unit.statuses.some((s) => s.id === 'STONE');
    const dread = unit.statuses.some((s) => s.id === 'DREAD');
    this.enemyDelay += 1 / 60;
    if (this.enemyDelay < 0.55) return;

    if (stunned) {
      this.log.push(`${unit.name} IS STONE. IT IS STILL LOOKING AT YOU.`);
      this.enemyDelay = 0;
      this.advanceTurn();
      return;
    }

    const stage = this.run.stage;
    const boss = unit.def?.tier === 'boss';
    // Stage 2: they stop rushing you. Something that will not close the distance is
    // worse than something that will, because you have to go to it.
    if (stage === 2 && !boss && this.distance(unit, this.player) <= unit.range && this.rng.chance(0.5)) {
      const bx = unit.x + Math.sign(unit.x - this.player.x);
      const by = unit.y + Math.sign(unit.y - this.player.y);
      if (!this.occupied(bx, by, unit) && bx >= 0 && by >= 0 && bx < GRID_W && by < GRID_H) {
        unit.x = bx;
        unit.y = by;
      }
      this.log.push(`${unit.name} KEEPS ITS DISTANCE AND WATCHES YOU BACK.`);
      this.enemyDelay = 0;
      this.advanceTurn();
      return;
    }

    const reverent = stage >= 3 && !boss;
    if (reverent && this.rng.chance(0.45)) {
      this.log.push(`${unit.name} LOWERS ITS HEAD AND WAITS FOR YOU.`);
      unit.statuses.push({ id: 'DREAD', rounds: 2 });
      this.enemyDelay = 0;
      this.advanceTurn();
      return;
    }

    if (dread) {
      this.log.push(`${unit.name} CANNOT BRING ITSELF TO MOVE.`);
      this.enemyDelay = 0;
      this.advanceTurn();
      return;
    }

    const d = this.distance(unit, this.player);
    if (d > unit.range) {
      const steps = unit.move;
      for (let s = 0; s < steps; s++) {
        const nx = unit.x + Math.sign(this.player.x - unit.x);
        const ny = unit.y + Math.sign(this.player.y - unit.y);
        if (!this.occupied(nx, ny, unit) && nx >= 0 && nx < GRID_W && ny >= 0 && ny < GRID_H) {
          if (this.distance(unit, this.player) <= unit.range) break;
          unit.x = nx;
          unit.y = ny;
        }
      }
      this.enemyDelay = 0;
      this.advanceTurn();
      return;
    }

    audio.hit();
    this.flash = 0.14;
    this.hurt(this.player, unit.damage, 'enemy');
    this.log.push(`${unit.name} HITS YOU FOR ${unit.damage}.`);
    this.enemyDelay = 0;
    this.advanceTurn();
  }

  private startDevour(app: App, target: Unit): void {
    const def = target.def;
    if (!def) return;
    const parts = def.parts.map((id) => PART_BY_ID.get(id)).filter((p): p is PartDef => !!p);
    target.devoured = true;
    app.push(
      new DevourScene(this.run, {
        demon: def,
        parts,
        onDone: (result) => {
          if (result.partId) {
            target.hp = 0;
            // The organ pays out in the run's blood; the unit is the same number, so it
            // has to be resynced or the next round-end wipes the refill.
            this.player.hp = Math.min(this.player.maxHp, this.run.save.blood);
            this.log.push('THE BODY STAYS. YOU TAKE WHAT YOU CAME FOR.');
            // Only hand the turn on if something is still standing. Advancing after the
            // last kill ran a second round-end, which drained hunger and healed a dead
            // fight.
            if (this.mode !== 'resolved' && this.demonUnits.some((u) => !u.downed)) {
              this.advanceTurn();
            }
          } else {
            // Room tiles, not arena tiles and not the stale save coordinate. The zone
            // centre is the room-road tile where the fight actually opened, so the
            // corpse is inside this room and on walkable ground (HANDOFF P1-3).
            this.run.refuseDevour(def.id, this.ctx.roomId, Math.round(this.ctx.zone.x), Math.round(this.ctx.zone.y));
            this.log.push('YOU LEAVE IT WHERE IT FELL. IT WILL STILL BE HERE.');
          }
        },
      }),
    );
  }

  private win(): void {
    this.mode = 'resolved';
    // Between fights the body puts itself back together, badly and without asking. Without
    // this the circle is a chain of fights you enter already dying, and the arithmetic
    // makes the later ones unwinnable no matter what the demon's health says.
    this.player.hp = this.player.maxHp;
    this.run.save.blood = this.player.hp;
  }

  update(dt: number, app: App): void {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    for (const unit of this.units) unit.shade = Math.max(0, unit.shade - dt);

    // A fight was the one modal state with no way out of it: a lost gate fight had to be
    // played to the end. The ledger opens over it like it does over the plain.
    if (this.mode !== 'resolved' && app.input.wasPressed('pause')) {
      app.push(new PauseScene(this.run));
      return;
    }

    if (this.mode === 'resolved') {
      if (this.run.dead) {
        // Starving to death in a fight is still starvation: explore.ts already sends
        // that to STARVED, battle used to call every death TAKEN.
        app.replace(new EndingScene(this.run, this.starvedDeath ? 'starved' : 'taken'));
        return;
      }
      const line = 'IT IS OVER. THE ROOM IS QUIETER NOW.';
      if (app.input.wasPressed('confirm')) {
        this.ctx.onResolved();
        app.pop();
        app.push(new DialogueScene([{ text: line, style: 'memory' }]));
      }
      return;
    }

    if (this.current().isPlayer) this.playerAct(app);
    else this.enemyAct();

    // Once every demon is down, the devour window opens itself: the game does not
    // make you walk over and press a button to do the thing it is named after.
    if (this.mode === 'menu' && this.demonUnits.length > 0 && this.demonUnits.every((u) => u.downed)) {
      const next = this.demonUnits.find((u) => !u.devoured);
      if (next) this.startDevour(app, next);
      else this.win();
    }
  }

  draw(surface: Surface, lut: Lut, _app: App): void {
    const circle = this.run.save.circle;
    const cold = circle === 9;
    const wlut = themeLut(circle);
    // Hero rim light: lift ash tones 4/5 by one, then pass everything through the Circle.
    const hero = new Uint32Array(64);
    for (let i = 0; i < 64; i++) hero[i] = wlut[i === 4 || i === 5 ? i + 1 : i];

    surface.clear(lut[C.void]);
    const time = this.time;

    // Floor: the same ash as the plain, at the same value. The figures are almost black,
    // so the ground is what has to carry them; darkening the field as well put the fight
    // in a coal cellar and made every silhouette a rumour.
    const baker = new TerrainBaker(this.run.save.room.charCodeAt(0) * 977 + this.encounterId.length);
    for (let y = -1; y <= 12; y++) {
      for (let x = -1; x <= 20; x++) {
        surface.blit(baker.tile('ash', x + 3, y + 5), x * TILE, y * TILE, wlut);
      }
    }

    // Let the ground dissolve outward instead of stopping at a frame. The lit part is
    // where the fight is; the rest goes into the dark the watchers stand in.
    const ax0 = ORIGIN_X - 12;
    const ay0 = ORIGIN_Y - 10;
    const ax1 = ORIGIN_X + GRID_W * TILE + 12;
    const ay1 = ORIGIN_Y + GRID_H * TILE + 10;
    for (let y = 0; y < surface.h; y++) {
      const ey = y < ay0 ? ay0 - y : y > ay1 ? y - ay1 : 0;
      for (let x = 0; x < surface.w; x++) {
        const ex = x < ax0 ? ax0 - x : x > ax1 ? x - ax1 : 0;
        const e = Math.hypot(ex, ey * 1.35);
        if (e <= 0) continue;
        const density = Math.min(1, (e / 46) ** 1.4);
        if (ditherRectPixel(density, x, y)) surface.px(x, y, wlut[C.void]);
      }
    }

    // The light the player is standing in is now the plain itself. The field is pale and
    // the figures are black; a second pool of lifted ground under the walker only put a
    // glowing band across his knees.
    {
      const cx = ORIGIN_X + this.player.x * TILE + TILE / 2;
      const cy = ORIGIN_Y + this.player.y * TILE + TILE + 6;
      for (let y = -12; y <= 12; y++) {
        for (let x = -26; x <= 26; x++) {
          const d = Math.hypot(x / 26, y / 12);
          if (d >= 1) continue;
          if (!ditherRectPixel((1 - d) * (1 - d) * 0.34, x + 3, y + 7)) continue;
          surface.px(cx + x, cy + y, wlut[7]);
        }
      }
    }

    // Floor litter. An empty arena is a table; bones and a stump make it a place where
    // something already happened.
    const debris = [
      [BONES, 2, 0],
      [SKULL, 6, 1],
      [STUMP, 1, 4],
      [BONES, 5, 6],
    ] as const;
    for (const [spr, gx, gy] of debris) {
      surface.blit(
        spr,
        ORIGIN_X + gx * TILE + 8 - Math.round(spr.w / 2),
        ORIGIN_Y + gy * TILE + TILE - spr.h,
        wlut,
      );
    }

    // Reach indicators.
    if (this.mode === 'move') {
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const d = this.distance({ x, y }, this.player);
          if (d === 0 || d > this.player.move) continue;
          if (this.occupied(x, y, this.player)) continue;
          ditherRect(surface, ORIGIN_X + x * TILE + 2, ORIGIN_Y + y * TILE + 2, TILE - 4, TILE - 4, 0.28, C.slate, wlut);
        }
      }
      this.drawBrackets(surface, wlut, ORIGIN_X + this.cursorX * TILE, ORIGIN_Y + this.cursorY * TILE);
    }

    const drawList = [...this.units].sort((a, b) => a.y - b.y);
    for (const unit of drawList) {
      const sx = ORIGIN_X + unit.x * TILE + TILE / 2;
      const sy = ORIGIN_Y + unit.y * TILE + TILE;

      // Ground the thing before drawing it. A demon standing on flat ash is a sticker;
      // a dark mound with two bones in it is a place where something is standing.
      {
        const gy = ORIGIN_Y + unit.y * TILE + TILE - 1;
        for (let y = -3; y <= 3; y++) {
          for (let x = -11; x <= 11; x++) {
            if ((x / 11) ** 2 + (y / 3) ** 2 > 1) continue;
            if (!ditherRectPixel(0.94, x + sx, y + gy)) continue;
            surface.px(sx + x, gy + y, wlut[0]);
          }
        }
      }
      if (unit.isPlayer) {
        const sprite = BODY.idle[Math.floor(time * 3) % BODY.idle.length];
        // Only the cut edge is lifted. Lifting the whole body turned the walker into a
        // pale ghost with a glowing hood; one step on the rim is enough to read him
        // against the ash without making him holy. `hero` is already Circle-themed.
        surface.blit(sprite, Math.round(sx - sprite.w / 2), Math.round(sy - sprite.h), hero);
      } else if (unit.def) {
        const sprite = DEVOUR_SPRITES[unit.def.sprite]?.[0];
        if (sprite) {
          const flip = unit.downed;
          surface.blit(sprite, Math.round(sx - sprite.w / 2), Math.round(sy - sprite.h + 6), wlut, {
            flipX: flip,
          });
          if (unit.shade > 0) {
            surface.blit(sprite, Math.round(sx - sprite.w / 2), Math.round(sy - sprite.h + 6), wlut, {
              solid: C.paper,
            });
          }
        }
      }
      if (!unit.isPlayer) {
        // Blood on the ground at the feet, and the thing the demon means to do.
        drawBloodPips(surface, sx, sy + 3, 18, unit.hp / unit.maxHp, wlut, cold);
        const top = sy - (DEVOUR_SPRITES[unit.def?.sprite ?? '']?.[0]?.h ?? 26) + 6;
        const intent = this.intentOf(unit);
        if (intent) surface.blit(intent, Math.round(sx - intent.w / 2), top - 14, wlut);
      } else {
        drawBloodPips(surface, sx, sy + 3, 18, unit.hp / unit.maxHp, wlut, cold);
      }
    }

    if (this.mode === 'target') {
      const alive = this.demonUnits.filter((u) => !u.downed);
      const target = alive[this.targetIndex];
      if (target) {
        this.drawBrackets(
          surface,
          wlut,
          ORIGIN_X + Math.round(target.x) * TILE,
          ORIGIN_Y + Math.round(target.y) * TILE,
        );
      }
    }

    // Watchers. Not bodies — only the eyes, because a body would need to be drawn and
    // the dark is doing that job better. They blink on their own clocks.
    for (let i = 0; i < WATCHERS.length; i++) {
      const [x, y] = WATCHERS[i];
      const t = (time * 0.55 + i * 0.79) % 6.2;
      const shut = t > 5.6;
      const tone = shut ? 3 : 8;
      surface.px(x, y, wlut[tone]);
      surface.px(x + 2, y, wlut[tone]);
      if (!shut && t < 0.4) surface.px(x + 1, y, wlut[6]);
    }

    // The same air as the plain: grain, then the closing dark. UI is drawn over it, so
    // the frame reads as one photograph rather than a picture with menus on top.
    drawGrain(surface, this.time * 24, 0.03);
    drawVignette(surface, {
      starve01: this.run.save.starve / BAL.starveMax,
      dread: 0.18,
    });

    // Top line: turn and round. Not a plate — a plate this size in the corner is a
    // banner, and there is nothing here to banner. The text sits straight on the air,
    // with its own shadow doing the separation.
    drawText(surface, `ROUND ${this.round}`, 6, 6, { colour: lut[C.dust], shadow: lut[C.void] });
    drawText(surface, this.run.stageName, 6, 16, { colour: lut[C.slate], shadow: lut[C.void] });
    surface.hline(6, 27, 22, lut[C.ink]);
    const turnName = this.current().downed ? '—' : this.current().name;
    drawText(surface, turnName, surface.w - 6, 6, {
      colour: lut[this.current().isPlayer ? C.bone : C.pale],
      align: 'right',
    });

    // Action menu, left of the arena, clear of it.
    const menuW = 62;
    const menuH = ACTIONS.length * 12 + 10;
    const menuY = surface.h - menuH - 10;
    drawPanel(surface, 3, menuY, menuW, menuH, lut);
    ACTIONS.forEach((action, i) => {
      const selected = i === this.menuIndex && this.mode === 'menu';
      drawText(surface, action, 13, menuY + 8 + i * 12, {
        colour: lut[selected ? C.chalk : C.dust],
      });
      if (selected) drawText(surface, '>', 7, menuY + 8 + i * 12, { colour: lut[C.chalk] });
    });

    // Organ list: the only reward the game gives, so it gets its own page. It sits in
    // the right column now — at x 3 it covered the three leftmost arena columns, which
    // is exactly where the player stands.
    if (this.mode === 'organ') {
      // 150 px wide with a dedicated footer line for the selected organ's blood cost:
      // at 134 px the name, cooldown and right-aligned "12 BLOOD" all landed on the
      // same glyphs (round 8). Rows hold 18 glyphs, so the longest ability name
      // (BLACK ENEMY'S CORE, 18) fits with its cooldown pinned to the right edge.
      const oh = this.abilities.length * 14 + 12 + 12;
      const oy = Math.max(4, surface.h - menuH - oh - 14);
      const ox = surface.w - 154;
      const panelW = 150;
      drawPanel(surface, ox, oy, panelW, oh, lut);
      const selectedPart = this.abilities[this.organIndex];
      this.abilities.forEach((part, i) => {
        const selected = i === this.organIndex;
        const cd = this.cooldowns[part.ability.id] ?? 0;
        const name = part.ability.name.length > 18 ? `${part.ability.name.slice(0, 16)}..` : part.ability.name;
        drawText(surface, name, ox + 8, oy + 6 + i * 14, {
          colour: lut[cd > 0 ? C.slate : selected ? C.chalk : C.dust],
        });
        if (cd > 0) {
          drawText(surface, `${cd}`, ox + panelW - 8, oy + 6 + i * 14, {
            colour: lut[C.slate],
            align: 'right',
          });
        }
        if (selected) {
          surface.hline(ox + 6, oy + 14 + i * 14, panelW - 12, lut[C.ink]);
        }
      });
      if (selectedPart) {
        const cd = this.cooldowns[selectedPart.ability.id] ?? 0;
        const footer = `${selectedPart.ability.blood} BLOOD  ${cd > 0 ? `${cd} ROUND` : 'READY'}`;
        surface.hline(ox + 6, oy + oh - 14, panelW - 12, lut[C.ink]);
        drawText(surface, footer, ox + 8, oy + oh - 11, { colour: lut[C.slate] });
      }
    }

    // Log, up to three lines, in its own plate at the bottom right. Two lines cut off
    // the start of the longest encounter lines (60 chars = three rows of 21).
    const logLines = wrapText(this.log[this.log.length - 1] ?? '', 21).slice(-3);
    drawPanel(surface, surface.w - 152, surface.h - 40, 148, 36, lut);
    logLines.forEach((line, i) => {
      drawText(surface, line, surface.w - 10, surface.h - 34 + i * 10, {
        colour: lut[C.ash],
        align: 'right',
      });
    });

    // Ability strip, stacked in the left column above the action menu. Laid out under
    // the arena it ran straight into the log plate and the two texts sat on each other.
    if (this.abilities.length) {
      this.abilities.slice(0, 3).forEach((part, i) => {
        const x = 5;
        const y = 34 + i * 19;
        surface.hline(x, y, 58, lut[C.coal]);
        surface.hline(x, y + 16, 58, lut[C.ink]);
        drawText(surface, part.slot.slice(0, 3).toUpperCase(), x + 3, y + 5, {
          colour: lut[C.grey],
        });
      });
    }

    if (this.mode === 'resolved') {
      ditherRect(surface, 0, 0, surface.w, surface.h, 0.35, C.void, lut);
      const rows = this.run.dead
        ? ['YOU HAVE BEEN TAKEN.', 'THERE IS NOTHING LEFT TO DEVOUR.']
        : ['THE ENCOUNTER ENDS.', 'PRESS ENTER.'];
      const h = rows.length * 12 + 14;
      drawPanel(surface, 60, 66, surface.w - 120, h, lut);
      rows.forEach((r, i) => {
        drawText(surface, r, surface.w / 2, 74 + i * 12, { colour: lut[C.bone], align: 'center' });
      });
    }

    if (this.flash > 0) {
      ditherRect(surface, ORIGIN_X, ORIGIN_Y, GRID_W * TILE, GRID_H * TILE, 0.2, C.paper, wlut);
    }


  }

  private intentOf(unit: Unit): typeof INTENT_ATTACK | null {
    // Reading an enemy is not free in this world: it is what the EYE costs you to have.
    if (!this.run.partInSlot('eye')) return null;
    if (unit.downed) return null;
    if (unit.statuses.some((s) => s.id === 'DREAD')) return INTENT_KNEEL;
    if (this.run.stage >= 3 && unit.def?.tier !== 'boss') return INTENT_WATCH;
    return INTENT_ATTACK;
  }

  private drawBrackets(surface: Surface, lut: Lut, x: number, y: number): void {
    const s = 5;
    const colour = lut[C.chalk];
    const x0 = x + 1;
    const y0 = y + 1;
    const x1 = x + TILE - 2;
    const y1 = y + TILE - 2;
    for (let i = 0; i < s; i++) {
      surface.px(x0 + i, y0, colour);
      surface.px(x0, y0 + i, colour);
      surface.px(x1 - i, y0, colour);
      surface.px(x1, y0 + i, colour);
      surface.px(x0 + i, y1, colour);
      surface.px(x0, y1 - i, colour);
      surface.px(x1 - i, y1, colour);
      surface.px(x1, y1 - i, colour);
    }
  }
}
