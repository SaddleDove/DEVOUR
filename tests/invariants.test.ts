/**
 * Invariants. These are the rules the game was built on, expressed as checks so a later
 * edit cannot quietly break the run: a door that leads nowhere, a demon with no face, a
 * resource that turns out to be an alias of another.
 */

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PALETTE_HEX } from '../src/render/palette';
import { ROOMS, CIRCLE_BOUNDS } from '../src/content/rooms';
import { hasGlyph, wrapText, textWidth } from '../src/render/font';
import { MEMORIES, CHAIN_I_COMPLETE } from '../src/content/data/memories';
import { Room } from '../src/game/room';
import { DEMON_BY_ID } from '../src/content/data/demons';
import { PARTS, PART_BY_ID } from '../src/content/data/parts';
import { ENCOUNTERS } from '../src/content/data/encounters';
import { DEVOUR_SPRITES } from '../src/content/art/demons';
import { newSave, Run, BAL } from '../src/game/state';
import { devourQualified, endingForFinal } from '../src/scenes/ending';

/**
 * Number of endRound() ticks a battle actually takes, not ceil(enemy blood / player
 * damage): the player must cross the grid before striking, and those approach rounds
 * drain starve just like the killing rounds. The hunger budget used the flat estimate
 * and called a route safe that real play put within a few points of zero.
 */
function battleRoundCount(bodies: Array<{ hp: number; damage: number; range: number; move: number }>): number {
  const enemies = bodies.map((b, i) => ({
    hp: b.hp,
    damage: b.damage,
    range: b.range,
    move: b.move,
    x: 9 - (i % 2),
    y: 2 + Math.floor(i / 2) * 2,
  }));
  const player = { x: 1, y: 5 };
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
    Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  for (let round = 1; round <= 200; round++) {
    const alive = enemies.filter((e) => e.hp > 0);
    if (!alive.length) return round - 1;
    alive.sort((a, b) => b.damage / b.hp - a.damage / a.hp || a.hp - b.hp);
    const target = alive[0];
    if (dist(player, target) <= 1) {
      target.hp -= 12;
    } else {
      player.x += Math.max(-BAL.moveTiles, Math.min(BAL.moveTiles, target.x - player.x));
      player.y += Math.max(-BAL.moveTiles, Math.min(BAL.moveTiles, target.y - player.y));
    }
    for (const e of enemies) {
      if (e.hp <= 0) continue;
      if (dist(e, player) > e.range) {
        for (let s = 0; s < e.move && dist(e, player) > e.range; s++) {
          e.x += Math.sign(player.x - e.x);
          e.y += Math.sign(player.y - e.y);
        }
      }
    }
  }
  return 200;
}

describe('palette', () => {
  it('matches the locked master palette exactly', () => {
    const raw = readFileSync('assets/palettes/master_64.gpl', 'utf8');
    const hexes = raw
      .split(/\r?\n/)
      .map((line) => line.match(/#([0-9A-Fa-f]{6})\s*$/)?.[1])
      .filter((hex): hex is string => Boolean(hex))
      .map((hex) => `#${hex.toUpperCase()}`);
    expect(hexes.length).toBe(64);
    expect(hexes).toEqual(PALETTE_HEX.map((h) => h.toUpperCase()));
  });
});

describe('rooms', () => {
  it('every exit leads to a room that exists', () => {
    for (const room of Object.values(ROOMS)) {
      for (const exit of room.exits ?? []) {
        expect(ROOMS[exit.to], `${room.id} -> ${exit.to}`).toBeDefined();
      }
    }
  });

  it('every gated exit is opened by some encounter', () => {
    const encounterFlags = new Set(
      Object.values(ROOMS).flatMap((r) => (r.encounters ?? []).map((e) => e.flag)),
    );
    for (const room of Object.values(ROOMS)) {
      for (const exit of room.exits ?? []) {
        if (!exit.gate) continue;
        expect(encounterFlags.has(exit.gate), `${room.id} gate ${exit.gate}`).toBe(true);
      }
    }
  });

  it('every encounter names a real encounter and a real demon', () => {
    for (const room of Object.values(ROOMS)) {
      for (const zone of room.encounters ?? []) {
        const enc = ENCOUNTERS[zone.encounter];
        expect(enc, `${room.id}: ${zone.encounter}`).toBeDefined();
        for (const group of enc.demons) {
          expect(DEMON_BY_ID.get(group.id), `${zone.encounter} demon ${group.id}`).toBeDefined();
        }
      }
    }
  });

  it('every encounter is survivable on the real battle grid', () => {
    // Replays the engine's board, not a damage-per-round average: both sides start where
    // battle.ts places them (player 1,5; demons on the right two columns), the player
    // moves BAL.moveTiles OR attacks per turn, an enemy moves OR attacks, enemies at
    // range fire while the player closes, and regen ticks once per full round. The old
    // flat model assumed the player could strike from round one and called II-11's
    // satan_enthroned safe when the approach rounds alone cost ten hits.
    const GRID_W = 11;
    const GRID_H = 7;
    const PLAYER_DAMAGE = 12;
    const PLAYER_RANGE = 1;
    const PLAYER_MOVE = BAL.moveTiles;
    const PLAYER_HP = BAL.bloodMax;
    const REGEN = BAL.bloodRegenPerRound;
    type Body = { hp: number; damage: number; range: number; move: number; x: number; y: number; name: string };
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number =>
      Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

    const fight = (bodies: Body[]): number => {
      const enemies = bodies.map((b) => ({ ...b }));
      const player = { x: 1, y: 5, hp: PLAYER_HP };
      for (let round = 1; round <= 200; round++) {
        const alive = enemies.filter((e) => e.hp > 0);
        if (!alive.length) return player.hp;
        // Careful targeting: the body that deals the most damage per point of health
        // dies first; ties go to the smaller body so the incoming damage halves sooner.
        alive.sort((a, b) => b.damage / b.hp - a.damage / a.hp || a.hp - b.hp);
        const target = alive[0];
        if (dist(player, target) <= PLAYER_RANGE) {
          target.hp -= PLAYER_DAMAGE;
          if (enemies.every((e) => e.hp <= 0)) return player.hp;
        } else {
          const dx = target.x - player.x;
          const dy = target.y - player.y;
          player.x += Math.max(-PLAYER_MOVE, Math.min(PLAYER_MOVE, dx));
          player.y += Math.max(-PLAYER_MOVE, Math.min(PLAYER_MOVE, dy));
        }
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          if (dist(e, player) <= e.range) {
            player.hp -= e.damage;
            if (player.hp <= 0) return 0;
          } else {
            for (let s = 0; s < e.move; s++) {
              if (dist(e, player) <= e.range) break;
              const nx = e.x + Math.sign(player.x - e.x);
              const ny = e.y + Math.sign(player.y - e.y);
              if (nx === player.x && ny === player.y) break;
              e.x = nx;
              e.y = ny;
            }
          }
        }
        player.hp = Math.min(PLAYER_HP, player.hp + REGEN);
      }
      return 0;
    };

    for (const room of Object.values(ROOMS)) {
      for (const zone of room.encounters ?? []) {
        const enc = ENCOUNTERS[zone.encounter];
        const bodies: Body[] = [];
        let idx = 0;
        for (const group of enc.demons) {
          const demon = DEMON_BY_ID.get(group.id);
          if (!demon) continue;
          for (let i = 0; i < group.count; i++) {
            bodies.push({
              hp: demon.blood,
              damage: demon.damage,
              range: demon.range,
              move: demon.move,
              x: GRID_W - 2 - (idx % 2),
              y: Math.min(GRID_H - 2, Math.max(1, 2 + Math.floor(idx / 2) * 2)),
              name: demon.id,
            });
            idx++;
          }
        }
        const margin = fight(bodies);
        expect(
          margin,
          `${room.id}: ${zone.encounter} (${bodies.map((b) => b.name).join('+')}) left ${margin} blood`,
        ).toBeGreaterThan(0);
      }
    }
  });

  it('arrival tiles are walkable', () => {    for (const room of Object.values(ROOMS)) {
      for (const exit of room.exits ?? []) {
        const target = ROOMS[exit.to];
        if (!target) continue;
        const built = new Room(target);
        const [x, y] = exit.at;
        expect(built.isBlocked(x, y), `${room.id} -> ${exit.to} at ${x},${y}`).toBe(false);
      }
    }
  });

  it('the opening tile is walkable', () => {
    const save = newSave({ slot: 0 });
    const room = new Room(ROOMS[save.room]);
    expect(room.isBlocked(Math.floor(save.x), Math.floor(save.y))).toBe(false);
  });

  it('every spawn and arrival tile is walkable', () => {
    for (const room of Object.values(ROOMS)) {
      const built = new Room(room);
      if (room.spawn) {
        const [sx, sy] = room.spawn;
        expect(built.isBlocked(sx, sy), `${room.id} spawn ${sx},${sy}`).toBe(false);
      }
    }
  });

  it('the whole nine-Circle descent is one connected chain', () => {
    const seen = new Set<string>();
    const queue: string[] = ['I-1'];
    while (queue.length) {
      const id = queue.pop()!;
      if (seen.has(id)) continue;
      seen.add(id);
      for (const exit of ROOMS[id]?.exits ?? []) {
        if (ROOMS[exit.to]) queue.push(exit.to);
      }
      // The one non-door bridge: I-14's descent sign carries the player into Circle II.
      for (const it of ROOMS[id]?.interactables ?? []) {
        if (it.id === 'descent') queue.push('II-1');
      }
    }
    for (const room of Object.values(ROOMS)) {
      expect(seen.has(room.id), `${room.id} is unreachable from I-1`).toBe(true);
    }
    // IX-3 ends the descent: its only door is the back-exit into the ice lake, and no
    // room of Circle IX leads anywhere else.
    for (const room of Object.values(ROOMS).filter((r) => r.circle === 9)) {
      for (const exit of room.exits ?? []) {
        expect(ROOMS[exit.to]?.circle, `${room.id} -> ${exit.to} leaves the ice`).toBe(9);
      }
    }
    expect((ROOMS['IX-3'].exits ?? []).some((e) => ROOMS[e.to]?.circle === 9)).toBe(true);
    // Every later Circle has an entry room and a forward door. Circle I's bridge into
    // Circle II is the descent sign, not an exit tile.
    const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
    for (let c = 2; c <= 9; c++) {
      expect(ROOMS[`${ROMAN[c]}-1`], `missing entry room ${ROMAN[c]}-1`).toBeDefined();
    }
    expect(
      (ROOMS['I-14'].interactables ?? []).some((it) => it.id === 'descent'),
      'I-14 lost its descent sign',
    ).toBe(true);
    for (let c = 3; c <= 9; c++) {
      const forward = Object.values(ROOMS).some(
        (r) => r.circle === c - 1 && (r.exits ?? []).some((e) => ROOMS[e.to]?.circle === c),
      );
      expect(forward, `no forward door from Circle ${c - 1} to ${c}`).toBe(true);
    }
  });

  it('every encounter zone stands on walkable ground', () => {
    // The corpse marker of a refused demon is placed at the zone centre (battle.ts).
    for (const room of Object.values(ROOMS)) {
      const built = new Room(room);
      for (const zone of room.encounters ?? []) {
        expect(
          built.isBlocked(Math.round(zone.x), Math.round(zone.y)),
          `${room.id}: ${zone.encounter} at ${zone.x},${zone.y}`,
        ).toBe(false);
      }
    }
  });

  it('every exit can be walked to from the room spawn', () => {
    for (const room of Object.values(ROOMS)) {
      if (!room.spawn) continue;
      const built = new Room(room);
      const [sx, sy] = room.spawn;
      const seen = new Uint8Array(built.w * built.h);
      const queue: Array<[number, number]> = [[sx, sy]];
      seen[sy * built.w + sx] = 1;
      while (queue.length) {
        const [x, y] = queue.pop()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= built.w || ny >= built.h) continue;
          const i = ny * built.w + nx;
          if (seen[i] || built.isBlocked(nx, ny)) continue;
          seen[i] = 1;
          queue.push([nx, ny]);
        }
      }
      for (const exit of room.exits ?? []) {
        let reachable = false;
        for (let y = exit.y; y < exit.y + exit.h && !reachable; y++) {
          for (let x = exit.x; x < exit.x + exit.w && !reachable; x++) {
            if (seen[y * built.w + x]) reachable = true;
          }
        }
        expect(reachable, `${room.id}: exit to ${exit.to} is walled off`).toBe(true);
      }
    }
  });
});

describe('bestiary and body', () => {
  it('every demon has a sprite', () => {
    for (const demon of DEMON_BY_ID.values()) {
      expect(DEVOUR_SPRITES[demon.sprite], demon.id).toBeDefined();
    }
  });

  it('every multi-organ demon lists only real, distinct parts', () => {
    // The TAKE ONE screen (devour.ts) is live only when a demon carries 2+ organs.
    for (const demon of DEMON_BY_ID.values()) {
      const ids = demon.parts;
      expect(new Set(ids).size, `${demon.id} has duplicate parts`).toBe(ids.length);
      for (const id of ids) {
        expect(PART_BY_ID.get(id), `${demon.id}: unknown part ${id}`).toBeDefined();
      }
    }
    const multi = [...DEMON_BY_ID.values()].filter((d) => d.parts.length > 1);
    expect(multi.length, 'no demon carries two organs; TAKE ONE would be dead').toBeGreaterThan(0);
  });

  it('seven cavities plus ABYSS open the true ending', () => {
    const run = new Run(newSave({ slot: 0 }));
    const bySlot = new Map<string, (typeof PARTS)[number]>();
    for (const part of PARTS) if (!bySlot.has(part.slot)) bySlot.set(part.slot, part);
    for (const slot of ['eye', 'throat', 'hand', 'wing', 'heart', 'belly', 'voice']) {
      const part = bySlot.get(slot);
      expect(part, `no part fills slot ${slot}`).toBeDefined();
      run.devour(part!.id, part!.sourceDemon);
    }
    expect(run.sevenParts).toBe(true);
    expect(run.save.flags.seven_parts).toBe(true);
    // ABYSS is the last assimilation threshold (24); seven organs alone do not reach it.
    expect(devourQualified(run)).toBe(false);
    const abyssAt = BAL.assimilationThresholds[3];
    let ate = run.save.assimilation;
    for (const part of PARTS) {
      if (ate >= abyssAt) break;
      run.devour(part.id, part.sourceDemon);
      ate = run.save.assimilation;
    }
    expect(run.stage).toBe(4);
    expect(run.sevenParts).toBe(true);
    expect(devourQualified(run)).toBe(true);
    // The rooms actually offer enough organs to get there: count every encounter zone
    // (once per flag) and the parts of the demons that can be eaten in it.
    const flags = new Set<string>();
    let eatable = 0;
    for (const room of Object.values(ROOMS)) {
      for (const zone of room.encounters ?? []) {
        if (flags.has(zone.flag)) continue;
        flags.add(zone.flag);
        for (const group of ENCOUNTERS[zone.encounter]?.demons ?? []) {
          eatable += (DEMON_BY_ID.get(group.id)?.parts.length ?? 0) * group.count;
        }
      }
    }
    expect(eatable).toBeGreaterThanOrEqual(abyssAt);
  });

  it('the final-choice routing is a closed table', () => {
    const run = new Run(newSave({ slot: 0 }));
    expect(endingForFinal(run, 'kneel')).toBe('throne');
    expect(endingForFinal(run, 'rebel')).toBe('ascent');
    // Devour without eligibility falls back to the rebel branch.
    expect(endingForFinal(run, 'devour')).toBe('ascent');
    run.save.assimilation = 3;
    expect(endingForFinal(run, 'rebel')).toBe('throne');
    run.save.flags.heart_iron = true;
    run.save.assimilation = 0;
    expect(endingForFinal(run, 'rebel')).toBe('throne');
    // Morgoth's heart sets the iron-heart flag through the real devour path.
    const withHeart = new Run(newSave({ slot: 0 }));
    withHeart.devour('part_heart_morgoth', 'morgoth');
    expect(withHeart.save.flags.heart_iron).toBe(true);
    expect(endingForFinal(withHeart, 'rebel')).toBe('throne');
  });

  it('every part comes from a demon that exists and has an ability', () => {
    for (const part of PARTS) {
      expect(DEMON_BY_ID.get(part.sourceDemon), part.id).toBeDefined();
      expect(part.ability.damage).toBeGreaterThanOrEqual(0);
      expect(part.revokes.length + part.grants.length).toBeGreaterThan(0);
    }
  });

  it('assimilation only ever goes up', () => {
    const run = new Run(newSave({ slot: 0 }));
    const before = run.save.assimilation;
    run.devour('part_hand_charon', 'charon');
    expect(run.save.assimilation).toBe(before + 1);
    const after = run.save.assimilation;
    run.devour('part_throat_cerberus', 'cerberus');
    expect(run.save.assimilation).toBe(after + 1);
  });

  it('the bite order and the organs stay aligned', () => {
    // Two lists describe the same body: what you are made of, and where the wounds are.
    // An overwrite or a vomit that touches one and not the other moves every scar.
    const run = new Run(newSave({ slot: 0 }));
    const slotsOf = (entries: string[]): string =>
      entries.map((e) => e.slice(e.lastIndexOf(':') + 1)).sort().join(',');
    const check = () => {
      expect(run.save.partOrder.length).toBe(run.save.parts.length);
      // Not just lengths: the multiset of slots has to match, or a blind pop passes.
      expect(slotsOf(run.save.partOrder)).toBe(
        run.parts().map((p) => p.slot).sort().join(','),
      );
    };
    for (const part of PARTS.slice(0, 4)) {
      run.devour(part.id, part.sourceDemon);
      check();
    }
    run.devour(PARTS[0].id, PARTS[0].sourceDemon); // overwrite the same slot
    check();
    run.vomit();
    check();
  });

  it('blood and starve are separate resources', () => {    const run = new Run(newSave({ slot: 0 }));
    run.save.blood = 50;
    run.save.starve = 50;
    run.addStarve(-20);
    expect(run.save.blood).toBe(50);
    run.addBlood(-10);
    expect(run.save.starve).toBe(30);
  });

  it('taking the voice erases the name', () => {
    const run = new Run(newSave({ slot: 0 }));
    expect(run.displayName).toBe('THE NAMELESS');
    run.devour('part_voice_furies', 'furies');
    expect(run.hasVoice).toBe(true);
    expect(run.displayName).not.toBe('THE NAMELESS');
  });
});

describe('economy, reachability and layout', () => {
  it('a full-refusal run never starves on the way to Circle IX', () => {
    // Walks every room in forward order and fights every gated encounter on the real
    // battle grid (approach rounds included — battle.ts drains starve every endRound),
    // refuses every meal (refusal costs 1 starve), eats at every shrine and takes every
    // relief. The old ceil(blood/12) estimate undercounted the approach and called a
    // route safe that real play put near zero; this pins the true budget.
    let starve = BAL.starveMax;
    let lowest = starve;
    let lowestRoom = '';
    for (let c = 1; c <= 9; c++) {
      const bounds = CIRCLE_BOUNDS[c];
      const roman = bounds.first.split('-')[0];
      const last = Number(bounds.last.split('-')[1]);
      const drain = BAL.starvePerRoundByCircle[c - 1];
      for (let n = 1; n <= last; n++) {
        const id = `${roman}-${n}`;
        const room = ROOMS[id];
        const road = room.roads?.[0];
        if (road) {
          for (let i = 1; i < road.points.length; i++) {
            const [x0, y0] = road.points[i - 1];
            const [x1, y1] = road.points[i];
            starve -= Math.hypot(x1 - x0, y1 - y0) * BAL.starvePerTile;
          }
        }
        for (const zone of room.encounters ?? []) {
          const enc = ENCOUNTERS[zone.encounter];
          if (!enc) continue;
          const bodies: Array<{ hp: number; damage: number; range: number; move: number }> = [];
          for (const group of enc.demons) {
            const demon = DEMON_BY_ID.get(group.id);
            if (!demon) continue;
            for (let i = 0; i < group.count; i++) {
              bodies.push({ hp: demon.blood, damage: demon.damage, range: demon.range, move: demon.move });
            }
          }
          const rounds = battleRoundCount(bodies);
          starve -= rounds * drain + bodies.length * BAL.refuseStarveCost;
        }
        for (const it of room.interactables ?? []) {
          if (it.kind === 'shrine') starve = Math.min(BAL.starveMax, starve + BAL.shrineStarveGain);
          if (it.kind === 'relief' || it.id === 'juniper') starve = BAL.starveMax;
        }
        if (starve < lowest) {
          lowest = starve;
          lowestRoom = id;
        }
      }
    }
    expect(lowest, `full-refusal run starves at ${lowestRoom}`).toBeGreaterThan(0);
  });

  it('a zero-devour run is eligible for ASCENT', () => {
    const run = new Run(newSave({ slot: 0 }));
    expect(run.save.assimilation).toBe(0);
    expect(endingForFinal(run, 'rebel')).toBe('ascent');
  });

  it('every interactable can be reached from the room spawn', () => {
    for (const room of Object.values(ROOMS)) {
      const interactables = room.interactables ?? [];
      if (!interactables.length || !room.spawn) continue;
      const built = new Room(room);
      const [sx, sy] = room.spawn;
      const seen = new Uint8Array(built.w * built.h);
      const queue: Array<[number, number]> = [[sx, sy]];
      seen[sy * built.w + sx] = 1;
      while (queue.length) {
        const [x, y] = queue.pop()!;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= built.w || ny >= built.h) continue;
          const i = ny * built.w + nx;
          if (seen[i] || built.isBlocked(nx, ny)) continue;
          seen[i] = 1;
          queue.push([nx, ny]);
        }
      }
      for (const it of interactables) {
        const radius = it.radius ?? 1.7;
        let ok = false;
        for (let y = 0; y < built.h && !ok; y++) {
          for (let x = 0; x < built.w && !ok; x++) {
            if (!seen[y * built.w + x]) continue;
            if (Math.hypot(x - it.x, y - it.y) <= radius) ok = true;
          }
        }
        expect(ok, `${room.id}: interactable ${it.kind}/${it.id ?? ''} at ${it.x},${it.y} is unreachable`).toBe(true);
      }
    }
  });

  it('every player-facing string uses glyphs the font has', () => {
    const strings: string[] = [];
    for (const room of Object.values(ROOMS)) {
      if (room.name) strings.push(room.name);
      if (room.subtitle) strings.push(room.subtitle);
      if (room.wallText) strings.push(room.wallText);
      for (const it of room.interactables ?? []) {
        if (it.text) strings.push(it.text);
        if (it.speaker) strings.push(it.speaker);
      }
    }
    for (const demon of DEMON_BY_ID.values()) {
      strings.push(demon.name);
      if (demon.memory) strings.push(demon.memory);
      if (demon.notice) strings.push(demon.notice);
      for (const line of Object.values(demon.observation ?? {})) strings.push(line);
    }
    for (const enc of Object.values(ENCOUNTERS)) if (enc.line) strings.push(enc.line);
    for (const part of PARTS) {
      strings.push(part.displayName);
      strings.push(part.taste);
    }
    for (const memory of MEMORIES) strings.push(memory.text);
    strings.push(CHAIN_I_COMPLETE);
    const missing = new Set<string>();
    for (const text of strings) {
      for (const ch of text) {
        if (ch === '\n' || ch === ' ' || ch === '\t') continue;
        if (!hasGlyph(ch)) missing.add(ch);
      }
    }
    expect([...missing], `glyphs missing from font: ${[...missing].join(' ')}`).toEqual([]);
  });

  it('long text wraps inside its panel', () => {
    // Taste cards: 46 columns, 46 + rows*10 + revokes must stay above the footer (y 162).
    for (const part of PARTS) {
      const rows = wrapText(part.taste, 46);
      const takeY = 46 + rows.length * 10 + 6;
      const lastRevoke = takeY + 14 + Math.max(0, part.revokes.length - 1) * 12;
      expect(lastRevoke, `${part.id} cost card overruns the footer`).toBeLessThanOrEqual(152);
    }
    // Memory fragments: 44 columns in the dialogue box (grows to 180-8).
    for (const memory of MEMORIES) {
      const rows = wrapText(memory.text, 44);
      expect(rows.length * 10 + 16, `${memory.id} overflows the dialogue box`).toBeLessThanOrEqual(172);
    }
    expect(wrapText(CHAIN_I_COMPLETE, 46).length).toBeLessThanOrEqual(12);
    // Room names: fit by truncation in explore.ts (surface.w - 100 gutter, 6 px advance).
    for (const room of Object.values(ROOMS)) {
      if (!room.name) continue;
      const maxChars = Math.max(4, Math.floor((320 - 100) / 5) - 2);
      const shown = textWidth(room.name, 1, 0) > 220 ? `${room.name.slice(0, maxChars)}..` : room.name;
      expect(textWidth(shown, 1, 0)).toBeLessThanOrEqual(220);
    }
  });
});
