/**
 * Exploration. Walk, look, be looked at.
 *
 * The room is the level: props are collidable, the road is a mask in world space, and
 * every trigger (encounter, exit, inscription) lives in the room script rather than in
 * this file.
 */

import type { Sprite, Surface } from '../render/surface';
import type { Lut } from '../render/palette';
import { C } from '../render/palette';
import type { App, Scene } from '../core/app';
import { drawText, textWidth, wrapText } from '../render/font';
import { drawVignette, drawGrain } from '../render/vignette';
import { drawPanel, ditherRect } from '../render/ui';
import { Room } from '../game/room';
import { RoomView } from '../game/render/roomview';
import { drawHud } from '../game/render/hud';
import { BAL, autosave, type Run } from '../game/state';
import { ROOMS, CIRCLE_BOUNDS } from '../content/rooms';
import { ROOM_SPAWNS, circleRoomIds } from '../content/circles';
import { BODY, composePlayer, type BiteAnchor } from '../content/art/player';
import {
  CROWD_SOULS,
  SHRINE_MARK,
  SIGN_MARK,
  NPC_MARK,
  CORPSE,
  RELIEF_MARK,
  SATAN_MARK,
  MEPHISTO_MARK,
  LUCIFER_MARK,
} from '../content/art/props';
import { DialogueScene } from './dialogue';
import { BattleScene } from './battle';
import { EndingScene, endingForFinal, devourQualified } from './ending';
import { ChoiceScene } from './choice';
import { readable, staticText } from '../render/textfx';
import { audio } from '../audio/audio';
import { PauseScene } from './pause';
import { Rng, hashString } from '../core/rng';

/** Circle VII: ten seconds of no input outside a safe room costs this much blood. */
const TEN_SECOND_BLOOD_PENALTY = 8;

interface CrowdSoul {
  x: number;
  y: number;
  tx: number;
  ty: number;
  speed: number;
  bob: number;
}

export class ExploreScene implements Scene {
  readonly run: Run;
  roomId: string;
  room: Room;
  view: RoomView;

  private px: number;
  private py: number;
  private camX = 0;
  private camY = 0;
  private walkPhase = 0;
  private idleClock = 0;
  private stepTimer = 0;
  private nameTimer = 0;
  private vomitTimer = 0;
  private triggerCooldown = 0;
  private lockTimer = 0;
  private lies = 0;
  private crowd: CrowdSoul[] = [];
  /** Seeded from the room, never wall clock or Math.random: the crowd must replay identically. */
  private crowdRng = new Rng(1);
  private time = 0;
  private rainSeed = 0;
  /** Circle VII ten-second rule. */
  private stillClock = 0;
  /** Circle VIII revisited-room light shift. */
  private shiftFlash = 0;
  private entries = 0;

  constructor(run: Run) {
    this.run = run;
    this.roomId = run.save.room;
    if (!ROOMS[this.roomId]) {
      this.roomId = 'I-1';
      run.save.room = 'I-1';
    }
    this.room = new Room(ROOMS[this.roomId]);
    this.run.save.circle = this.room.spec.circle;
    this.run.save.flags[`visit1_${this.roomId}`] = true;
    this.view = new RoomView(this.room);
    this.px = run.save.x;
    this.py = run.save.y;
    this.nameTimer = 3.6;
    this.seedCrowd();
    this.updateCamera(true);
  }

  /** True when a soul would stand on a shrine/sign/NPC/relief marker. */
  private onMarker(fx: number, fy: number): boolean {
    for (const it of this.room.spec.interactables ?? []) {
      if (Math.hypot(it.x - fx, it.y - fy) < 2.2) return true;
    }
    return false;
  }

  private seedCrowd(): void {
    const n = this.room.spec.crowd ?? 0;
    this.crowdRng = new Rng((this.room.spec.seed ^ hashString(this.roomId)) >>> 0);
    const rng = this.crowdRng;
    for (let i = 0; i < n; i++) {
      let x = this.room.w / 2;
      let y = this.room.h / 2;
      // Rejection-sample walkable ground instead of dropping blocked souls on the room's
      // centre tile (which could be a wall or a prop). Markers are not in blockedTiles,
      // so exclude them here or a soul stands on top of a shrine and hides it.
      for (let attempt = 0; attempt < 40; attempt++) {
        const cx = 2 + rng.next() * (this.room.w - 4);
        const cy = 2 + rng.next() * (this.room.h - 4);
        if (!this.room.isBlocked(Math.floor(cx), Math.floor(cy)) && !this.onMarker(cx, cy)) {
          x = cx;
          y = cy;
          break;
        }
      }
      this.crowd.push({
        x,
        y,
        tx: x,
        ty: y,
        speed: 0.25 + rng.next() * 0.35,
        bob: rng.next() * 6,
      });
    }
  }

  private get canRead(): boolean {
    return this.run.canRead;
  }

  private updateCamera(snap = false): void {
    const targetX = this.px * 16 + 8 - 160;
    const targetY = this.py * 16 + 8 - 96;
    const maxX = Math.max(0, this.room.w * 16 - 320);
    const maxY = Math.max(0, this.room.h * 16 - 180);
    const cx = Math.max(0, Math.min(maxX, targetX));
    const cy = Math.max(0, Math.min(maxY, targetY));
    if (snap) {
      this.camX = cx;
      this.camY = cy;
    } else {
      this.camX += (cx - this.camX) * 0.22;
      this.camY += (cy - this.camY) * 0.22;
    }
  }

  private blocked(x: number, y: number): boolean {
    const half = 0.26;
    const footH = 0.18;
    const xs = [x - half, x + half];
    const ys = [y - footH, y + footH];
    for (const sx of xs) {
      for (const sy of ys) {
        if (this.room.isBlocked(Math.floor(sx), Math.floor(sy))) return true;
      }
    }
    // A blocking encounter is a wall with a mouth. The outer ring still opens the
    // fight; the inside of the ring is not walk-around-able.
    for (const zone of this.room.spec.encounters ?? []) {
      if (!zone.blocking) continue;
      if (this.run.save.flags[zone.flag]) continue;
      if (Math.hypot(zone.x - x, zone.y - y) < zone.radius - 0.65) return true;
    }
    return false;
  }

  private spawnOf(id: string): [number, number] {
    return ROOM_SPAWNS[id] ?? ROOMS[id]?.spawn ?? [8, 8];
  }

  private enterRoom(id: string, at?: [number, number]): void {
    const spec = ROOMS[id] ?? ROOMS['I-1'];
    const targetId = spec.id;
    const spawn = at ?? this.spawnOf(targetId);
    const flags = this.run.save.flags;
    const revisit = Boolean(flags[`visit1_${targetId}`]);
    this.entries++;

    this.roomId = targetId;
    this.room = new Room(spec);
    this.view = new RoomView(this.room);
    this.px = spawn[0];
    this.py = spawn[1];
    this.crowd = [];
    this.seedCrowd();
    this.run.save.room = targetId;
    this.run.save.x = spawn[0];
    this.run.save.y = spawn[1];
    this.run.save.circle = spec.circle;
    if (revisit) flags[`visit2_${targetId}`] = true;
    else flags[`visit1_${targetId}`] = true;
    this.nameTimer = 3.6;
    this.triggerCooldown = 0.6;
    this.stillClock = 0;
    this.updateCamera(true);

    // Circle VIII OBSESSION: returning to a room extracts a small toll and turns the light.
    if (spec.circle === 8 && revisit) {
      this.run.addStarve(-3);
      this.shiftFlash = 1;
      this.flash('THE CATHEDRAL TURNS AROUND YOU. IT TAKES A LITTLE.');
    }

    // Circle V SAN: the first sight of certain rooms costs sanity.
    if (spec.circle === 5 && spec.sanCost && !flags[`san_${targetId}`]) {
      flags[`san_${targetId}`] = true;
      this.run.save.san = Math.max(0, this.run.save.san - spec.sanCost);
    }

    autosave(this.run);
  }

  /** Leave a Circle I-VIII room for the first room of the next Circle (via the descent). */
  private descendTo(circle: number, app: App): void {
    const first = CIRCLE_BOUNDS[circle]?.first;
    if (!first) return;
    this.run.save.flags[`descent_${circle}`] = true;
    this.enterRoom(first, this.spawnOf(first));
    this.run.save.circle = circle;
    autosave(this.run);
    app.replace(new ExploreScene(this.run));
  }

  update(dt: number, app: App): void {
    this.time += dt;
    this.run.save.playTime += dt;
    this.nameTimer = Math.max(0, this.nameTimer - dt);
    // Timers belong to update: decrementing the toast in draw ran it on wall clock and
    // let it keep counting while a menu was open.
    this.toastTimer = Math.max(0, this.toastTimer - dt);
    this.triggerCooldown = Math.max(0, this.triggerCooldown - dt);
    this.lockTimer = Math.max(0, this.lockTimer - dt);
    this.idleClock += dt;

    if (app.input.wasPressed('pause')) {
      app.push(new PauseScene(this.run));
      return;
    }

    this.handleInteract(app);
    if (app.top !== this) return; // dialogue opened above us

    const dx = app.input.axisX;
    const dy = app.input.axisY;
    let moved = false;
    let distanceWalked = 0;
    this.shiftFlash = Math.max(0, this.shiftFlash - dt * 1.6);

    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      const speed = 3.0;
      const stepX = (dx / len) * speed * dt;
      const stepY = (dy / len) * speed * dt;
      if (!this.blocked(this.px + stepX, this.py)) {
        this.px += stepX;
        moved = true;
        distanceWalked += Math.abs(stepX);
      }
      if (!this.blocked(this.px, this.py + stepY)) {
        this.py += stepY;
        moved = true;
        distanceWalked += Math.abs(stepY);
      }
      this.walkPhase += dt * 7;
      this.stepTimer -= dt;
      // Hunger is charged per TILE walked, not per footstep timer: the old formula
      // spent 0.1 every 0.34s regardless of speed, nearly six times the documented
      // 0.05/tile and enough to starve a full-refusal run on a long straight road.
      this.run.addStarve(-BAL.starvePerTile * distanceWalked);
      if (this.stepTimer <= 0) {
        audio.footstep();
        this.stepTimer = 0.34;
      }
      this.stillClock = 0;
    } else {
      // STAND STILL is revoked by the storm wing: you drift even when you stop.
      if (this.run.has('stand_still')) {
        const drift = 0.45 * dt;
        if (!this.blocked(this.px + drift, this.py)) this.px += drift;
      }
      this.walkPhase += dt * 1.5;
      // Circle VII 10 SECONDS: outside the two safe rooms, ten seconds of no input
      // lets the Red Death take a step. It hits, and the room resets to its entrance.
      if (
        this.run.save.circle === 7 &&
        !this.room.spec.safe &&
        this.triggerCooldown <= 0 &&
        app.top === this
      ) {
        this.stillClock += dt;
        if (this.stillClock >= 10) {
          this.stillClock = 0;
          this.run.addBlood(-TEN_SECOND_BLOOD_PENALTY);
          audio.hit();
          if (this.run.dead) {
            app.replace(new EndingScene(this.run, 'taken'));
            return;
          }
          const [sx, sy] = this.room.spec.spawn;
          this.px = sx;
          this.py = sy;
          this.run.save.x = sx;
          this.run.save.y = sy;
          this.triggerCooldown = 1.2;
          this.updateCamera(true);
          this.flash('TEN SECONDS. THE RED DEATH WALKS. THE ROOM RESETS.');
        }
      }
    }

    if (moved) {
      this.run.save.x = this.px;
      this.run.save.y = this.py;
    }

    this.updateCamera();
    this.updateCrowd(dt);
    this.checkExits();
    if (this.checkSanZero(app)) return;
    this.checkEncounters(app);

    if (this.run.starving) {
      this.run.addBlood(-BAL.starveZeroBloodDrain * dt);
      if (this.run.dead) {
        app.replace(new EndingScene(this.run, 'starved'));
        return;
      }
    }

    // Too full is its own problem: the body spends blood digesting what it cannot hold,
    // and eventually it gives the surplus back. Without the second half, one belly organ
    // too few was a slow death sentence with no way out of it.
    if (this.run.overfull) {
      this.run.addBlood(-BAL.overfullPenalty * dt);
      this.vomitTimer += dt;
      if (this.vomitTimer >= BAL.overfullSecondsToVomit) {
        this.vomitTimer = 0;
        const given = this.run.vomit();
        if (given) {
          this.flash(`THE BODY GIVES BACK ${given.displayName}.`);
        } else {
          this.run.addStarve(-BAL.overfullPenalty * 8);
          this.flash('THE BODY REJECTS WHAT IT CANNOT HOLD.');
        }
      }
      if (this.run.dead) {
        app.replace(new EndingScene(this.run, 'taken'));
        return;
      }
    } else {
      this.vomitTimer = 0;
    }
  }

  private updateCrowd(dt: number): void {
    const rng = this.crowdRng;
    for (const soul of this.crowd) {
      const d = Math.hypot(soul.tx - soul.x, soul.ty - soul.y);
      if (d < 0.3 || rng.next() < 0.002) {
        const nx = Math.max(1, Math.min(this.room.w - 2, soul.x + (rng.next() - 0.5) * 14));
        const ny = Math.max(1, Math.min(this.room.h - 2, soul.y + (rng.next() - 0.5) * 14));
        if (this.room.isBlocked(Math.floor(nx), Math.floor(ny)) || this.onMarker(nx, ny)) {
          soul.tx = soul.x;
          soul.ty = soul.y;
        } else {
          soul.tx = nx;
          soul.ty = ny;
        }
      } else {
        const nx = (soul.tx - soul.x) / d;
        const ny = (soul.ty - soul.y) / d;
        soul.x += nx * soul.speed * dt;
        soul.y += ny * soul.speed * dt;
        soul.bob += dt * 2.2;
      }
    }
  }

  private checkExits(): void {
    if (this.triggerCooldown > 0) return;
    for (const exit of this.room.spec.exits ?? []) {
      const inX = this.px >= exit.x && this.px < exit.x + exit.w;
      const inY = this.py >= exit.y && this.py < exit.y + exit.h;
      if (!inX || !inY) continue;
      if (exit.gate && !this.run.save.flags[exit.gate]) {
        // Its own timer. The first version reused nameTimer and reset it to 0.01 every
        // frame, so standing against a locked door left the room's name printed on the
        // screen forever at 1% opacity.
        if (this.lockTimer <= 0) {
          this.lockTimer = 2.4;
          this.flash('SOMETHING HOLDS YOU BACK.');
        }
        return;
      }
      // Circle III THE MAP LIES: an ungated exit in a revisited Mist-Throat room may
      // lead to a different room you have ALREADY seen. It never skips a gate and never
      // strands the player in an unvisited room, so the chain stays completable.
      let to = exit.to;
      let at = exit.at;
      if (
        this.run.save.circle === 3 &&
        !exit.gate &&
        this.room.spec.circle === 3 &&
        this.run.save.flags[`visit1_${exit.to}`]
      ) {
        const known = circleRoomIds(3).filter(
          (id) =>
            id !== exit.to &&
            id !== this.roomId &&
            this.run.save.flags[`visit1_${id}`],
        );
        // A count the player can keep, not a hash. The old test mixed in the length of
        // the room id, so the lie pattern was fixed but unlearnable: two thirds of the
        // rooms had a five-letter id and the rest six, and nothing on screen ever said
        // which crossing you were on. Now every second door in Circle III lies, and the
        // toast says the number.
        this.lies += 1;
        if (known.length && this.lies % 2 === 0) {
          to = known[(this.lies / 2) % known.length];
          at = this.spawnOf(to);
          this.flash(`THE CORRIDOR LIES. THIS IS CROSSING ${this.lies}.`);
        }
      }
      this.enterRoom(to, at);
      return;
    }
  }

  /**
   * Circle V SAN. At zero the water offers to keep your shape; ACCEPT ends the run as
   * SHAGGOTH, HOLD YOUR SHAPE costs blood and leaves you at SAN 15. Returns true when a
   * modal prompt was opened so the caller can stop the rest of this frame.
   */
  private checkSanZero(app: App): boolean {
    if (this.run.save.circle !== 5) return false;
    if (this.run.save.san > 0) return false;
    if (this.run.save.flags.shaggoth_refused) return false;
    this.run.save.flags.shaggoth_refused = true;
    this.run.save.san = 0;
    app.push(
      new ChoiceScene({
        title: 'TEKELI-LI',
        text: 'THE WATER GETS INTO YOUR SHAPE. IT DOES NOT HURT. IT OFFERS TO KEEP YOU. YOU CAN FEEL YOUR EDGES GOING SOFT, AND SOMETHING SMALL IN THE WALL SAYING YOUR NAME.',
        closable: false,
        options: [
          {
            label: 'LET IT IN',
            hint: 'ENDING · SHAGGOTH',
            onSelect: (a) => a.replace(new EndingScene(this.run, 'shaggoth')),
          },
          {
            label: 'HOLD YOUR SHAPE',
            hint: 'IT COSTS 20 BLOOD',
            onSelect: (a) => {
              this.run.save.san = 15;
              this.run.addBlood(-20);
              if (this.run.dead) {
                a.replace(new EndingScene(this.run, 'taken'));
                return;
              }
              this.flash('YOU REMEMBER WHERE YOUR HANDS END. FOR NOW.');
            },
          },
        ],
      }),
    );
    return true;
  }

  private checkEncounters(app: App): void {
    if (this.triggerCooldown > 0) return;
    for (const zone of this.room.spec.encounters ?? []) {
      if (this.run.save.flags[zone.flag]) continue;
      const d = Math.hypot(zone.x - this.px, zone.y - this.py);
      if (d > zone.radius) continue;
      this.triggerCooldown = 1.2;
      app.push(
        new BattleScene(this.run, zone.encounter, {
          roomId: this.roomId,
          zone,
          onResolved: () => {
            this.run.save.flags[zone.flag] = true;
            autosave(this.run);
            this.triggerCooldown = 1.4;
          },
        }),
      );
      return;
    }
  }

  private available(it: { requires?: string; unless?: string }): boolean {
    const flags = this.run.save.flags;
    if (it.requires && !flags[it.requires]) return false;
    if (it.unless && flags[it.unless]) return false;
    return true;
  }

  /** Nearest available interactable inside its radius, if any. */
  private nearest(): { index: number; x: number; y: number } | null {
    const list = this.room.spec.interactables ?? [];
    let best: { index: number; x: number; y: number } | null = null;
    let bestD = Infinity;
    list.forEach((it, index) => {
      if (!this.available(it)) return;
      const r = it.radius ?? 1.7;
      const d = Math.hypot(it.x - this.px, it.y - this.py);
      if (d <= r && d < bestD) {
        bestD = d;
        best = { index, x: it.x, y: it.y };
      }
    });
    return best;
  }

  private flash(msg: string): void {
    this.toast = msg;
    this.toastTimer = 2.2;
  }

  private toast: string | null = null;
  private toastTimer = 0;

  private handleInteract(app: App): void {
    const near = this.nearest();
    if (!near) return;
    if (!app.input.wasPressed('devour')) return;
    const it = (this.room.spec.interactables ?? [])[near.index];
    if (!it) return;
    audio.ui();

    const flags = this.run.save.flags;
    const say = (text: string, speaker?: string, style?: 'speech' | 'inscription' | 'memory'): void => {
      app.push(new DialogueScene([{ speaker, text, style }]));
    };

    if (it.kind === 'gate') {
      if (!this.canRead && !this.run.partInSlot('eye')) {
        app.push(
          new DialogueScene(
            [
              { text: staticText(46, 5), style: 'inscription' },
              { text: staticText(38, 9), style: 'inscription' },
              { text: 'SOMEONE SCRATCHED UNDER IT, IN A DIFFERENT HAND: I DID. IT DID NOT HELP.' },
            ],
            undefined,
          ),
        );
      } else if (this.run.partInSlot('eye')) {
        app.push(
          new DialogueScene(
            [
              {
                text: 'PER ME SI VA NE LA CITTA DOLENTE\nPER ME SI VA NE L ETTERNO DOLORE\nPER ME SI VA TRA LA PERDUTA GENTE\nLASCIATE OGNI SPERANZA VOI CH ENTRATE',
                style: 'inscription',
              },
              { text: 'You can read it now. You can read nothing else.', style: 'memory' },
            ],
            undefined,
          ),
        );
      } else {
        app.push(
          new DialogueScene([
            { text: 'THE GATE READS YOU. YOU DO NOT READ IT.', style: 'inscription' },
          ]),
        );
      }
      return;
    }

    // Circle I's descent into II (HANDOFF P0-2): two-step confirm, never an accidental ending.
    if (it.id === 'descent') {
      app.push(
        new ChoiceScene({
          title: 'THE DESCENT',
          text: 'THE BACK OF SOMETHING ENORMOUS, AND THEN ELEVEN SECONDS OF NOTHING. BELOW IT THE SECOND CIRCLE IS BURNING. LET GO?',
          options: [
            {
              label: 'LET GO',
              hint: 'ENTER CIRCLE II · BURNING LADDER',
              onSelect: (a) => this.descendTo(2, a),
            },
            { label: 'HOLD ON', onSelect: () => {} },
          ],
        }),
      );
      return;
    }

    if (it.kind === 'shrine') {
      // Circle II's pride seals every shrine you meet after accepting the seat.
      if (flags.pride) {
        say('THE STONE IS SEALED. YOU DID NOT KNEEL, AND IT REMEMBERS.', undefined, 'inscription');
        return;
      }
      const id = it.id ?? `${this.roomId}:shrine`;
      if (this.run.save.shrinesConsumed.includes(id)) {
        say('THE STONE IS COLD AND THE COLD IS THE ONLY THING LEFT IN IT.', undefined, 'inscription');
        return;
      }
      this.run.addStarve(BAL.shrineStarveGain);
      this.run.save.shrinesConsumed.push(id);
      autosave(this.run);
      this.flash('SOMETHING IN THE STONE FEEDS YOU. IT DOES NOT ASK.');
      return;
    }

    // Full-starve relief, once per Circle (IV-7's Juniper Tree is its own one-shot).
    if (it.kind === 'relief' || it.id === 'juniper') {
      const isTree = it.id === 'juniper';
      const key = isTree ? 'juniper_feast' : `relief_done_${this.run.save.circle}`;
      if (flags[key]) {
        say('THE WARMTH IS ONLY A MEMORY NOW. IT DOES NOT COME BACK.', undefined, 'inscription');
        return;
      }
      this.run.addStarve(BAL.starveMax);
      flags[key] = true;
      autosave(this.run);
      this.flash(
        isTree
          ? 'THE TREE GIVES WITHOUT A CONTRACT. YOU ARE FULL.'
          : 'SOMETHING WARM FINDS YOU. YOU ARE FULL, AND YOU DO NOT REMEMBER HOW.',
      );
      return;
    }

    // Circle II: Satan offers the seat before the fight. Accepting skips the fight, seals
    // shrines, adds a debt and strengthens every strike by 30%.
    if (it.id === 'satan') {
      app.push(
        new ChoiceScene({
          title: 'THE THRONE',
          text: 'KNEEL AND I WILL GIVE YOU THE SECOND HALF OF YOUR HUNGER. THE STONE SHRINES WILL CLOSE TO YOU, AND YOUR BLOW WILL FALL LIKE MINE. OR REFUSE, AND TAKE IT FROM ME.',
          options: [
            {
              label: 'KNEEL',
              hint: 'PRIDE · EVERY LATER SHRINE SEALS · STRIKE +30%',
              onSelect: (a) => {
                flags.pride = true;
                flags.circle2_r11 = true;
                this.run.save.counters.debt += 1;
                this.triggerCooldown = 1.2;
                autosave(this.run);
                a.push(
                  new DialogueScene([
                    { speaker: 'SATAN', text: 'BETTER. IT FITS YOU BETTER THAN IT EVER FIT ME.', style: 'speech' },
                    { text: 'THE SEAT IS WARM. THE STAIRS ABOVE YOU ARE NOW ONLY STAIRS.', style: 'inscription' },
                  ]),
                );
              },
            },
            {
              label: 'REFUSE',
              hint: 'TAKE IT FROM HIM',
              onSelect: (a) => {
                a.push(new DialogueScene([{ speaker: 'SATAN', text: 'THEN TAKE IT FROM ME.', style: 'speech' }]));
              },
            },
          ],
        }),
      );
      return;
    }

    // Circle IV: Mephistopheles' three deals. He still guards the top of the room.
    if (it.id === 'mephisto') {
      const reply = (a: App, text: string): void => {
        autosave(this.run);
        a.push(new DialogueScene([{ speaker: 'MEPHISTOPHELES', text, style: 'speech' }]));
      };
      app.push(
        new ChoiceScene({
          title: 'THE STUDY',
          text: 'THREE THINGS ON THE TABLE. A FULL BELLY. A SECOND HEART. THE SMALL PRINT. YOU MAY ALSO GET UP AND WALK AWAY, BUT THEN YOU WILL HAVE TO WALK THROUGH ME.',
          options: [
            {
              label: 'A FULL BELLY',
              hint: 'STARVE TO 100 · ONE DEBT',
              onSelect: (a) => {
                this.run.addStarve(BAL.starveMax);
                this.run.save.counters.debt += 1;
                reply(a, 'EAT. NO, DO NOT THANK ME. THANKING IS IN THE SMALL PRINT.');
              },
            },
            {
              label: 'A SECOND HEART',
              hint: 'HEART · 25 BLOOD · HE TAKES YOUR NAME',
              onSelect: (a) => {
                if (this.run.partInSlot('heart')) {
                  reply(a, 'YOU ALREADY CARRY A HEART IN THAT CHEST. I DO NOT SELL SECONDS TO THE ALREADY FULL.');
                  return;
                }
                const cost = Math.min(25, Math.max(0, this.run.save.blood - 5));
                this.run.addBlood(-cost);
                this.run.devour('part_heart_mephisto', 'mephistopheles');
                flags.name_taken = true;
                audio.setStage(this.run.stage);
                reply(a, 'A SECOND HEART. IT BEATS FOR YOU. IT DOES NOT BEAT FOR ANYONE ELSE, AND IT HAS TAKEN YOUR NAME AS COLLATERAL.');
              },
            },
            {
              label: 'THE SMALL PRINT',
              hint: 'AT RANDOM: +30 STARVE OR −25 BLOOD',
              onSelect: (a) => {
                if (Math.random() < 0.5) {
                  this.run.addStarve(30);
                  reply(a, 'THE TYPE IS TINY. IT GIVES YOU SOMETHING AND TAKES SOMETHING SMALLER. TO-DAY IT GIVES.');
                } else {
                  this.run.addBlood(-Math.min(25, Math.max(0, this.run.save.blood - 10)));
                  reply(a, 'THE TYPE IS TINY. IT TAKES A LITTLE BLOOD AND CALLS IT INTEREST.');
                }
              },
            },
            { label: 'LEAVE THE CHAIR', hint: 'HE IS STILL WAITING AT THE TOP', onSelect: () => {} },
          ],
        }),
      );
      return;
    }

    // Circle VII: Prince Prospero's iron door, nine knocks, STAY -> MASQUE.
    if (it.id === 'iron_door') {
      const n = this.run.addIronDoor();
      autosave(this.run);
      if (n >= 9) {
        app.push(
          new ChoiceScene({
            title: 'THE NINTH DOOR',
            text: 'NINE TIMES YOU HAVE KNOCKED. THE DOOR OPENS ONTO THE SAME BALLROOM. THE MUSIC HAS NOT STOPPED. THE RED DEATH IS STANDING VERY STILL BESIDE YOU. STAY?',
            accent: 60,
            options: [
              {
                label: 'STAY',
                hint: 'ENDING · MASQUE',
                onSelect: (a) => a.replace(new EndingScene(this.run, 'masque')),
              },
              {
                label: 'LEAVE THE DOOR',
                hint: 'THE MUSIC FOLLOWS YOU',
                onSelect: () => this.flash('YOU TURN AWAY. THE MUSIC FOLLOWS YOU INTO THE NEXT ROOM.'),
              },
            ],
          }),
        );
      } else {
        say(`THE IRON DOOR. YOU KNOCK ${n} OF 9. SOMETHING ON THE OTHER SIDE KNOCKS BACK.`, undefined, 'inscription');
      }
      return;
    }

    // Circle IX: the three faces resolve the run.
    if (it.id === 'lucifer') {
      const qualified = devourQualified(this.run);
      if (qualified) {
        app.push(
          new ChoiceScene({
            title: 'THE THREE FACES',
            text: 'HE CALLS YOU BROTHER. HE OPENS HIS ARMS. THERE IS A PLACE FOR YOU INSIDE THEM, AND IT HAS ALWAYS BEEN YOURS. THE RED FACE LOOKS AWAY. THE BLACK FACE LICKS ITS LIPS.',
            options: [
              {
                label: 'DEVOUR HIM',
                hint: 'ENDING · DEVOUR',
                onSelect: (a) => a.replace(new EndingScene(this.run, 'devour')),
              },
              {
                label: 'REFUSE HIM',
                hint: 'SIT DOWN INSTEAD',
                onSelect: (a) => a.replace(new EndingScene(this.run, endingForFinal(this.run, 'rebel'))),
              },
            ],
          }),
        );
      } else if (flags.heart_iron) {
        app.push(
          new DialogueScene(
            [
              { speaker: 'LUCIFER', text: 'YOU CARRY HIS HEART. IT FITS YOU. I CAN HEAR IT BEATING FROM HERE.', style: 'speech' },
              { text: 'THE CROWN NEVER FIT HIM EITHER. YOU SIT DOWN BECAUSE THERE IS NOWHERE ELSE TO PUT YOUR HANDS. THE ICE IS VERY PATIENT.', style: 'inscription' },
            ],
            () => app.replace(new EndingScene(this.run, 'throne')),
          ),
        );
      } else {
        const low = this.run.save.assimilation <= 1;
        app.push(
          new ChoiceScene({
            title: 'THE THREE FACES',
            text: low
              ? 'THREE FACES TURN. ONE ASKS WHO YOU ARE. ONE ASKS WHAT YOU ATE. ONE HAS NOT SPOKEN. YOU ARE ALMOST NOTHING BUT YOURSELF, AND THE ICE HAS NOTICED.'
              : 'THREE FACES TURN. ONE ASKS WHO YOU ARE. ONE ASKS WHAT YOU ATE. THE THIRD OPENS ITS MOUTH AND YOUR OWN VOICE COMES OUT, ASKING FOR THE SEAT.',
            options: [
              {
                label: 'REBEL',
                hint: low ? 'ENDING · ASCENT' : 'ENDING · THE THRONE',
                onSelect: (a) => a.replace(new EndingScene(this.run, endingForFinal(this.run, 'rebel'))),
              },
              {
                label: 'KNEEL',
                hint: 'ENDING · THE THRONE',
                onSelect: (a) => a.replace(new EndingScene(this.run, 'throne')),
              },
            ],
          }),
        );
      }
      return;
    }

    if (it.kind === 'npc' && it.id === 'woman') {
      const lines = this.run.has('speak')
        ? [{ speaker: 'THE WOMAN', text: 'YOU OPEN YOUR MOUTH AND NOTHING THAT IS YOURS COMES OUT.', style: 'speech' as const }]
        : [
            { speaker: 'THE WOMAN', text: 'You are the one who came down on foot.', style: 'speech' as const },
            {
              speaker: 'THE WOMAN',
              text: 'They all come down. Nobody comes down twice. That is the only rule anybody told me, and I have been standing here long enough to doubt it.',
              style: 'speech' as const,
            },
            { speaker: 'THE WOMAN', text: 'Do not eat the ones who are still talking. It is rude, and it does not help.', style: 'speech' as const },
          ];
      app.push(new DialogueScene(lines));
      return;
    }

    if (it.kind === 'npc' && it.id === 'seven') {
      app.push(
        new DialogueScene([
          { speaker: 'HOMER', text: 'We are not punished. That is the punishment.', style: 'speech' },
          { speaker: 'HOMER', text: 'You will want to say something clever. Do not. We have heard it.', style: 'speech' },
        ]),
      );
      return;
    }

    // Mythos texts in Circle V cost SAN the first time they are read.
    if (it.san && this.canRead && !(it.once && it.id && flags[`used_${it.id}`])) {
      this.run.save.san = Math.max(0, this.run.save.san - it.san);
      if (it.id) flags[`used_${it.id}`] = true;
      audio.gnaw();
    }

    if (it.text) {
      const text = readable(it.text, this.canRead, 11);
      if (it.speaker) say(text, it.speaker, 'speech');
      else if (it.kind === 'sign') say(text, undefined, 'inscription');
      else say(text);
    }
  }

  /**
   * Things that are there but have no prop of their own: shrines, speakers, signs, and
   * the demons you refused. All of them used to be invisible tiles you had to walk into
   * by accident.
   */
  private marks(): Array<{ sprite: Sprite; x: number; y: number; shadow: number }> {
    const out: Array<{ sprite: Sprite; x: number; y: number; shadow: number }> = [];
    for (const it of this.room.spec.interactables ?? []) {
      if (!this.available(it)) continue;
      const named =
        it.kind === 'npc'
          ? it.id === 'satan'
            ? SATAN_MARK
            : it.id === 'mephisto'
              ? MEPHISTO_MARK
              : it.id === 'lucifer'
                ? LUCIFER_MARK
                : null
          : null;
      const sprite = named
        ? named
        : it.kind === 'shrine'
          ? SHRINE_MARK
          : it.kind === 'relief'
            ? RELIEF_MARK
            : it.kind === 'npc'
              ? NPC_MARK
              : it.kind === 'sign'
                ? SIGN_MARK
                : null;
      if (!sprite) continue;
      // The IBIS relief and the Juniper Tree get the warmer, low table mark.
      const relief = it.kind === 'relief' || it.id === 'juniper';
      out.push({ sprite: relief ? RELIEF_MARK : sprite, x: it.x, y: it.y, shadow: 10 });
    }
    const lakeside = this.roomId === 'IX-2';
    const hash = (i: number): number => {
      let v = (i + 1) * 2654435761;
      v ^= v >>> 15;
      v = Math.imul(v, 2246822519);
      v ^= v >>> 13;
      return (v >>> 0) / 4294967296;
    };
    // Something a body should never be laid on top of: solid props, water, interactables,
    // exits and the player's own spawn. COCYTUS spreads bodies over the whole lake and the
    // old 6-column grid put columns 0 and 5 inside the two water bands and overlapped the
    // shrine and sign.
    const forbidden = (fx: number, fy: number): boolean => {
      if (fx < 1 || fy < 1 || fx > this.room.w - 2 || fy > this.room.h - 2) return true;
      if (this.room.isBlocked(Math.floor(fx), Math.floor(fy))) return true;
      for (const it of this.room.spec.interactables ?? []) {
        if (Math.hypot(it.x - fx, it.y - fy) < 2.2) return true;
      }
      for (const ex of this.room.spec.exits ?? []) {
        if (fx >= ex.x - 1 && fx <= ex.x + ex.w + 1 && fy >= ex.y - 1 && fy <= ex.y + ex.h + 1) return true;
      }
      const sp = this.spawnOf(this.roomId);
      if (Math.hypot(sp[0] - fx, sp[1] - fy) < 1.8) return true;
      return false;
    };
    this.run.save.corpses.forEach((c, idx) => {
      if (!lakeside && c.room !== this.roomId) return;
      let x = c.x;
      let y = c.y;
      if (lakeside) {
        // Water bands sit at x 0..5 and w-5..w; keep the grid strictly between them.
        // Size the grid to the actual number of bodies: a fixed 5-column grid pushed
        // row 9+ past y=0 on a full refusal run (~54 bodies), where the clamp stacked
        // them on the top edge and inside the exit. More columns keep every row on
        // dry, walkable ground and clear of the shrine/sign/exit.
        const left = 8;
        const right = this.room.w - 8;
        const total = this.run.save.corpses.length;
        const cols = Math.max(6, Math.min(10, Math.ceil(Math.sqrt(total * (right - left) / 18))));
        const rows = Math.ceil(total / cols);
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const usable = this.room.h - 12; // leave the top and bottom margins clear
        const step = rows > 1 ? usable / rows : 0;
        x = left + col * ((right - left) / (cols - 1)) + (hash(idx) - 0.5) * 1.6;
        y = this.room.h - 6 - row * step + (hash(idx + 999) - 0.5) * Math.min(1, step * 0.3);
      }
      // Try the ideal spot, then a small deterministic ring of offsets; every candidate
      // must stay in bounds, off walls/water, and equal parts off interactables and exits.
      let fx = x;
      let fy = y;
      const offsets: Array<[number, number]> = [
        [0, 0],
        [1.4, 0],
        [-1.4, 0],
        [0, 1.4],
        [0, -1.4],
        [2.4, 1.2],
        [-2.4, -1.2],
        [1.8, -1.8],
        [-1.8, 1.8],
        [3.4, 0],
      ];
      for (const [ox, oy] of offsets) {
        const cx = x + ox + (hash(idx + 41) - 0.5) * 0.6;
        const cy = y + oy + (hash(idx + 73) - 0.5) * 0.6;
        const clash = out.some(
          (m) => m.sprite === CORPSE && Math.abs(m.x - cx) < 0.9 && Math.abs(m.y - cy) < 0.9,
        );
        if (!clash && !forbidden(cx, cy)) {
          fx = cx;
          fy = cy;
          break;
        }
      }
      // If the whole offset ring failed (a dense lake), walk a coarse deterministic
      // grid for the first free dry tile instead of clamping onto the exit or wall.
      if (forbidden(fx, fy)) {
        let found = false;
        for (let gy = 2; gy < this.room.h - 2 && !found; gy += 2) {
          for (let gx = 2; gx < this.room.w - 2 && !found; gx += 2) {
            const clash = out.some(
              (m) => m.sprite === CORPSE && Math.abs(m.x - gx) < 1.2 && Math.abs(m.y - gy) < 1.2,
            );
            if (!clash && !forbidden(gx, gy)) {
              fx = gx;
              fy = gy;
              found = true;
            }
          }
        }
      }
      // Last resort: never draw outside the room, even on a saturated board.
      fx = Math.max(0.5, Math.min(this.room.w - 0.5, fx));
      fy = Math.max(0.5, Math.min(this.room.h - 0.5, fy));
      out.push({ sprite: CORPSE, x: fx, y: fy, shadow: 14 });
    });
    return out;
  }

  draw(surface: Surface, lut: Lut, app: App): void {
    const wlut = this.view.wlut;
    const cold = this.room.spec.circle === 9;
    const frame = Math.floor(this.walkPhase * 0.5) % BODY.walk.length;
    const moving = app.input.axisX !== 0 || app.input.axisY !== 0;
    const sprite = moving ? BODY.walk[frame] : BODY.idle[Math.floor(this.idleClock * 1.4) % BODY.idle.length];

    const bites = this.run.save.partOrder.slice(0, 7).map((entry) => {
      const part = this.run.parts().find((p) => entry.endsWith(p.slot));
      return (part?.biteAnchor ?? 'ribs') as BiteAnchor;
    });
    const body = composePlayer(sprite, this.run.parts().map((p) => p.overlay), bites);

    const drawables = [
      { sprite: body, x: this.px, y: this.py, shadow: 12 },
      ...this.marks(),
      ...this.crowd.map((s, i) => ({
        sprite: CROWD_SOULS[i % CROWD_SOULS.length],
        x: s.x,
        y: s.y + Math.sin(s.bob) * 0.04,
        shadow: 8,
      })),
    ];

    this.view.draw(
      surface,
      Math.round(this.camX),
      Math.round(this.camY),
      this.time,
      drawables,
      lut,
      {
        x: Math.round(this.px * 16 + 8 - this.camX),
        y: Math.round(this.py * 16 + 14 - this.camY),
      },
    );

    if (this.room.spec.ambient === 'rain') this.drawRain(surface, wlut);
    if (this.room.spec.ambient === 'wind') this.drawWind(surface, wlut);

    // Circle VIII OBSESSION: on a revisit the room's light visibly shifts inward.
    if (this.shiftFlash > 0) {
      const a = this.shiftFlash * 0.22;
      ditherRect(surface, 0, 0, 46, surface.h, a, C.ink, wlut);
      ditherRect(surface, surface.w - 46, 0, 46, surface.h, a, C.ink, wlut);
      ditherRect(surface, 0, 0, surface.w, 24, a, C.ink, wlut);
      ditherRect(surface, 0, surface.h - 24, surface.w, 24, a, C.ink, wlut);
    }

    // Grain over the world, before the HUD and lettering: run last it chewed holes in the
    // room name and the blood line.
    drawGrain(surface, this.time * 24, 0.04);

    drawHud(surface, lut, this.run, Math.floor(this.idleClock * 4) % BODY.idle.length);

    // Room name, fading, top centre. No plate and no veil: a letterpressed word with a
    // one-pixel shadow sits on the ground better than a dithered banner does.
    if (this.nameTimer > 0 && this.room.spec.name) {
      const t = Math.min(1, this.nameTimer / 0.9);
      const name = this.canRead ? this.room.spec.name : readable(this.room.spec.name, false, 4);
      // Long room names used to run into the blood line at x 40..86 on row 22. Drop the
      // tracking, then push the centred name right so its left edge never crosses x=92.
      let tracking = 2;
      while (tracking > 0 && textWidth(name, 1, tracking) > surface.w - 100) tracking--;
      // A room name too long for the free gutter still truncates with two dots rather
      // than running under the HUD; the full subtitle carries the rest.
      const maxNameW = surface.w - 100;
      let shownName = name;
      if (textWidth(shownName, 1, 0) > maxNameW) {
        const maxChars = Math.max(4, Math.floor(maxNameW / 5) - 2);
        shownName = `${name.slice(0, maxChars)}..`;
      }
      const nameW = textWidth(shownName, 1, tracking);
      const nameX = Math.max(92 + nameW / 2, surface.w / 2);
      drawText(surface, shownName, nameX, 17, {
        colour: lut[C.bone],
        align: 'center',
        tracking,
        ghost: 0.55 + t * 0.45,
        shadow: lut[C.void],
      });
      surface.hline(surface.w / 2 - 30, 28, 60, lut[C.ink]);
      if (this.room.spec.subtitle) {
        const sub = this.canRead
          ? this.room.spec.subtitle
          : readable(this.room.spec.subtitle, false, 6);
        // Below the HUD block, not across it: the stomach cavities sit at y 30-47 and a
        // centred caption ran straight through them.
        wrapText(sub, 40).slice(0, 2).forEach((line, i) => {
          drawText(surface, line, surface.w / 2, 54 + i * 10, {
            colour: lut[C.dust],
            align: 'center',
            ghost: 0.75 + t * 0.25,
            shadow: lut[C.void],
          });
        });
      }
    }

    // Interaction prompt, drawn just above the player's head.
    const near = this.nearest();
    if (near && app.top === this) {
      const it = (this.room.spec.interactables ?? [])[near.index];
      const verb =
        it?.kind === 'gate'
          ? 'READ'
          : it?.kind === 'npc'
            ? 'LISTEN'
            : it?.kind === 'sign'
              ? 'LOOK'
              : it?.kind === 'relief' || it?.id === 'juniper'
                ? 'EAT'
                : it?.kind === 'shrine'
                  ? 'KNEEL'
                  : 'EXAMINE';
      const label = `[E] ${verb}`;
      const labelW = label.length * 6;
      const sx = Math.max(
        labelW / 2 + 4,
        Math.min(surface.w - labelW / 2 - 4, Math.round(this.px * 16 + 8 - this.camX)),
      );
      // Below the HUD block (stomach row ends at y 47) and below the room subtitle
      // (54..71). At 50 the prompt sat on the first subtitle line.
      const sy = Math.max(
        72,
        Math.min(surface.h - 18, Math.round(this.py * 16 - this.camY - 30)),
      );
      const left = Math.round(sx - labelW / 2);
      drawPanel(surface, left - 4, sy - 3, labelW + 8, 14, lut);
      drawText(surface, label, left, sy + 1, { colour: lut[C.chalk] });
    }

    if (this.toastTimer > 0) {
      const lines = wrapText(this.toast ?? '', 44);
      const w = Math.max(...lines.map((l) => l.length)) * 6 + 10;
      const h = lines.length * 10 + 10;
      // Below the room name AND subtitle (54..70): at y 58 a Circle VIII revisit toast
      // covered the subtitle it was printed with.
      drawPanel(surface, surface.w / 2 - w / 2, 76, w, h, lut);
      lines.forEach((line, i) => {
        drawText(surface, line, surface.w / 2, 81 + i * 10, { colour: lut[C.chalk], align: 'center' });
      });
    }

    const starve01 = this.run.save.starve / BAL.starveMax;
    const pulse = (this.time * (starve01 < 0.25 ? 1.15 : 0.55)) % 1;
    drawVignette(surface, { starve01, pulse });
    audio.beat(1 / 60, starve01 < 0.25 ? 1 - starve01 * 4 : 0);

    if (this.run.overfull) {
      // A dark wash, not a blood field: DESIGN keeps blood as a single-pixel accent,
      // never a full-screen colour. The warning word carries the blood accent alone.
      ditherRect(surface, 0, 0, surface.w, surface.h, 0.1, cold ? 48 : C.ink, lut);
      drawText(surface, 'TOO FULL', surface.w / 2, 8, {
        colour: lut[cold ? 55 : 41],
        align: 'center',
        shadow: lut[C.void],
      });
    }
  }

  private drawRain(surface: Surface, lut: Lut): void {
    this.rainSeed += 1;
    const drops = 90;
    for (let i = 0; i < drops; i++) {
      const seed = i * 2654435761;
      const x = (seed + Math.floor(this.time * 40)) % surface.w;
      const y = (seed * 7 + Math.floor(this.time * 420) + i * 37) % surface.h;
      const px = (x + (y % 3)) % surface.w;
      surface.px(px, y, lut[C.pale]);
      if (y + 1 < surface.h) surface.px(px - 1, y + 1, lut[C.grey]);
    }
  }

  private drawWind(surface: Surface, lut: Lut): void {
    for (let i = 0; i < 26; i++) {
      const y = (i * 29 + Math.floor(this.time * 60)) % surface.h;
      const x = (i * 53 + Math.floor(this.time * 260)) % (surface.w + 30) - 30;
      for (let k = 0; k < 6; k++) surface.px(x + k, y, lut[C.dust]);
    }
  }
}
