/**
 * Headless screen review. Boots each scene against a stub App and writes the native
 * 320x180 frame at 4x, so the pixel result can be inspected without a browser.
 */

import { writeFileSync, mkdirSync } from 'node:fs';
import { Surface } from '../src/render/surface';
import { baseLut, PALETTE_RGBA } from '../src/render/palette';
import { drawText } from '../src/render/font';
import { encodePng, upscale } from './png';
import type { App } from '../src/core/app';
import { TitleScene } from '../src/scenes/title';
import { ExploreScene } from '../src/scenes/explore';
import { BattleScene } from '../src/scenes/battle';
import { DevourScene } from '../src/scenes/devour';
import { ChoiceScene } from '../src/scenes/choice';
import { PauseScene } from '../src/scenes/pause';
import { EndingScene } from '../src/scenes/ending';
import { newSave, Run } from '../src/game/state';
import { DEMON_BY_ID } from '../src/content/data/demons';
import { PART_BY_ID } from '../src/content/data/parts';
import type { PartDef } from '../src/content/data/parts';
import { ENCOUNTERS } from '../src/content/data/encounters';
import { DEVOUR_SPRITES } from '../src/content/art/demons';
import { ROOMS } from '../src/content/rooms';
import { ROOM_SPAWNS } from '../src/content/circles';
import { DialogueScene } from '../src/scenes/dialogue';
import { CHAIN_I_COMPLETE } from '../src/content/data/memories';

class MemoryStorage {
  private map = new Map<string, string>();
  getItem(k: string): string | null {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, v);
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
}

(globalThis as unknown as { localStorage: MemoryStorage }).localStorage = new MemoryStorage();

const lut = baseLut();
mkdirSync('.shots', { recursive: true });

const stubInput = {
  axisX: 0,
  axisY: 0,
  anyPressed: false,
  isDown: () => false,
  wasPressed: () => false,
  wasReleased: () => false,
  heldSeconds: () => 0,
  endFrame: () => undefined,
  clear: () => undefined,
};

const stubApp = {
  input: stubInput,
  lut,
  time: 0,
  stack: [],
} as unknown as App;

function save(name: string, surface: Surface, zoom = 4): void {
  const big = upscale(surface.w, surface.h, surface.rgba, zoom);
  writeFileSync(`.shots/${name}.png`, encodePng(big.w, big.h, big.pixels));
  console.log(`.shots/${name}.png  ${big.w}x${big.h}`);
}

function shotTitle(): void {
  const surface = new Surface(320, 180);
  const scene = new TitleScene();
  scene.enter?.();
  // 7.4 s into the nine-second loop: the word is half eaten.
  for (let t = 0; t < 440; t++) scene.update(1 / 60, stubApp);
  scene.draw(surface, lut, stubApp);
  save('ui_title', surface);
}

function shotExplore(room: string, name: string, prep?: (run: Run) => void): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  run.save.room = room;
  // Stand on the room's real spawn. Leaving the default [8,8] put the player outside
  // or inside walls in three later-Circle shots (round 8).
  const spawn = ROOM_SPAWNS[room] ?? ROOMS[room]?.spawn ?? [8, 8];
  run.save.x = spawn[0];
  run.save.y = spawn[1];
  prep?.(run);
  const scene = new ExploreScene(run);
  scene.update(1 / 60, stubApp);
  scene.draw(surface, lut, stubApp);
  save(name, surface);
}

function shotBattle(): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  const scene = new BattleScene(run, 'acheron_charon', {
    roomId: 'I-4',
    zone: { x: 16, y: 14, radius: 3, encounter: 'acheron_charon', flag: 'circle1_charon', blocking: true },
    onResolved: () => undefined,
  });
  for (let i = 0; i < 10; i++) scene.update(1 / 60, stubApp);
  scene.draw(surface, lut, stubApp);
  save('ui_battle', surface);
}

function shotBattleCircle(circle: number, room: string, encounter: string, flag: string, name: string): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  run.save.circle = circle;
  run.save.room = room;
  run.save.assimilation = circle >= 6 ? 5 : 1;
  const scene = new BattleScene(run, encounter, {
    roomId: room,
    zone: { x: 16, y: 12, radius: 3, encounter, flag, blocking: true },
    onResolved: () => undefined,
  });
  for (let i = 0; i < 10; i++) scene.update(1 / 60, stubApp);
  scene.draw(surface, lut, stubApp);
  save(name, surface);
}

function shotDevour(): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  run.save.assimilation = 4;
  const demon = DEMON_BY_ID.get('cerberus')!;
  const parts = demon.parts.map((id) => PART_BY_ID.get(id)).filter((p): p is PartDef => !!p);
  const scene = new DevourScene(run, { demon, parts, onDone: () => undefined });
  scene.update(1 / 60, stubApp);
  scene.draw(surface, lut);
  save('ui_devour', surface);
  void ENCOUNTERS;
}

/**
 * The two-card pick for a boss that carries two organs. Cerberus has one part, so the
 * old shots never exercised the TAKE ONE screen. Holds through the three bites, then
 * presses confirm as Ungoliant's resist ring enters its window.
 */
function shotDevourPick(): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  const demon = DEMON_BY_ID.get('ungoliant')!;
  const parts = demon.parts.map((id) => PART_BY_ID.get(id)).filter((p): p is PartDef => !!p);
  const state = { hold: true, confirm: false };
  const input = {
    ...stubInput,
    isDown: (action: string) => action === 'devour' && state.hold,
    wasPressed: (action: string) => action === 'confirm' && state.confirm,
  };
  const app = { ...(stubApp as object), input } as unknown as App;
  const scene = new DevourScene(run, { demon, parts, onDone: () => undefined });
  const inner = scene as unknown as { phase: string; qte: number };
  for (let i = 0; i < 400; i++) {
    state.hold = inner.phase === 'hold';
    state.confirm = inner.phase === 'resist' && inner.qte > 0.2 && inner.qte < 0.36;
    scene.update(1 / 60, app);
    if (inner.phase === 'choose') break;
  }
  scene.draw(surface, lut);
  save('ui_devour_pick', surface);
}

function shotChoice(): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  run.save.assimilation = 2;
  run.save.circle = 9;
  const scene = new ChoiceScene({
    title: 'THE THREE FACES',
    text: 'THREE FACES TURN. ONE ASKS WHO YOU ARE. ONE ASKS WHAT YOU ATE. THE THIRD OPENS ITS MOUTH AND YOUR OWN VOICE COMES OUT, ASKING FOR THE SEAT.',
    options: [
      { label: 'REBEL', hint: 'ENDING · THE THRONE', onSelect: () => undefined },
      { label: 'KNEEL', hint: 'ENDING · THE THRONE', onSelect: () => undefined },
    ],
  });
  scene.draw(surface, lut);
  save('ui_choice', surface);
}

function shotPause(): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  run.save.circle = 5;
  run.save.room = 'V-7';
  run.save.san = 42;
  run.save.flags.pride = true;
  run.save.counters.doors = 4;
  run.devour('part_throat_cerberus', 'cerberus');
  run.devour('part_hand_charon', 'charon');
  const scene = new PauseScene(run);
  scene.draw(surface, lut);
  save('ui_pause', surface);
}

/** The cost card for the longest taste string: proves wrapping keeps it in the frame. */
function shotDevourCost(): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  const demon = DEMON_BY_ID.get('charon')!;
  const parts = demon.parts.map((id) => PART_BY_ID.get(id)).filter((p): p is PartDef => !!p);
  const scene = new DevourScene(run, { demon, parts, onDone: () => undefined });
  const inner = scene as unknown as { phase: string; chosen: PartDef | null };
  inner.phase = 'cost';
  inner.chosen = parts[0];
  scene.draw(surface, lut);
  save('ui_devour_cost', surface);
}

/** A ten-row memory line in the dialogue box: proves the box grows instead of clipping. */
function shotDialogue(): void {
  const surface = new Surface(320, 180);
  const scene = new DialogueScene([{ text: CHAIN_I_COMPLETE, style: 'memory' }]);
  scene.update(10, stubApp);
  scene.draw(surface, lut);
  save('ui_dialogue', surface);
}

function shotEnding(): void {
  const surface = new Surface(320, 180);
  const run = new Run(newSave({ slot: 0 }));
  run.save.circle = 9;
  run.save.room = 'IX-3';
  run.save.assimilation = 9;
  run.devour('part_throat_cerberus', 'cerberus');
  run.devour('part_hand_charon', 'charon');
  const scene = new EndingScene(run, 'devour');
  for (let i = 0; i < 100; i++) scene.update(1 / 60, stubApp);
  scene.draw(surface, lut);
  save('ui_ending', surface);
}

function shotBestiary(): void {
  const surface = new Surface(320, 180);
  surface.clear(PALETTE_RGBA[0]);
  const keys = Object.keys(DEVOUR_SPRITES);
  console.log(`sheet keys: ${keys.join(', ')}`);
  keys.forEach((key, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const cellX = col * 64;
    const cellY = row * 90;
    const spr = DEVOUR_SPRITES[key][0];
    if (!spr) return;
    const x = cellX + Math.round((64 - spr.w) / 2);
    const y = cellY + 86 - spr.h;
    surface.blit(spr, x, y, lut);
    // 64 px cell at 6 px glyph advance = 10 characters. Full keys are printed above.
    drawText(surface, sheetLabel(key), cellX + 32, cellY + 4, {
      colour: PALETTE_RGBA[5],
      align: 'center',
    });
  });
  save('sheet', surface);
}

/** 64 px cell holds 10 glyphs; clip with two dots rather than mid-word. */
function sheetLabel(key: string): string {
  const up = key.toUpperCase();
  return up.length > 10 ? `${up.slice(0, 8)}..` : up;
}

function shotBestiaryCircles(filter: (circle: number) => boolean, name: string): void {
  const surface = new Surface(320, 180);
  surface.clear(PALETTE_RGBA[0]);
  // Every later-Circle demon in one frame: 5 columns x 2 rows, cell 64x88. The old 36px
  // rows put 58-60px sprites above the top edge, so sheet_c2..c9 showed half bodies and
  // could not be used to judge 1x silhouettes (round 8). At most 9 demons per Circle.
  const keys = Object.keys(DEVOUR_SPRITES).filter((key) => {
    const d = DEMON_BY_ID.get(key);
    return d ? filter(d.circle) : false;
  });
  console.log(`${name} keys: ${keys.join(', ')}`);
  keys.forEach((key, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const cellX = col * 64;
    const cellY = 2 + row * 88;
    const spr = DEVOUR_SPRITES[key][0];
    if (!spr) return;
    const x = cellX + Math.round((64 - spr.w) / 2);
    const y = cellY + 82 - spr.h;
    surface.blit(spr, x, y, lut);
    drawText(surface, sheetLabel(key), cellX + 32, cellY + 2, {
      colour: PALETTE_RGBA[5],
      align: 'center',
    });
  });
  save(name, surface);
}

shotTitle();
shotExplore('I-1', 'ui_explore_i1');
shotExplore('I-3', 'ui_explore_i3');
shotExplore('II-11', 'ui_explore_ii11');
shotExplore('IV-4', 'ui_explore_iv4');
shotExplore('V-7', 'ui_explore_v7', (run) => {
  run.save.san = 55;
  run.save.assimilation = 1;
});
shotExplore('VII-7', 'ui_explore_vii7', (run) => {
  run.save.flags.circle7_r7 = true;
  run.save.counters.doors = 3;
});
shotExplore('VIII-12', 'ui_explore_viii12', (run) => {
  run.save.assimilation = 3;
});
shotExplore('IX-2', 'ui_explore_ix2', (run) => {
  // A full refusal run leaves ~54 bodies. Seed that many so the screenshot proves the
  // COCYTUS grid spreads them over the lake instead of stacking them on the exit row.
  const keys = [...DEMON_BY_ID.keys()];
  for (let i = 0; i < 54; i++) {
    run.save.corpses.push({
      demonId: keys[i % keys.length] ?? 'charon',
      room: `I-${(i % 14) + 1}`,
      x: 16,
      y: 14,
    });
  }
});
shotExplore('IX-3', 'ui_explore_ix3', (run) => {
  run.save.assimilation = 9;
});
shotBattle();
shotBattleCircle(4, 'IV-4', 'enc_mephistopheles', 'circle4_r4', 'ui_battle_iv');
shotBattleCircle(6, 'VI-13', 'enc_morgoth', 'circle6_r13', 'ui_battle_vi');
shotDevour();
shotDevourCost();
shotDevourPick();
shotDialogue();
shotChoice();
shotPause();
shotEnding();
shotBestiary();
for (let c = 2; c <= 9; c++) {
  shotBestiaryCircles((circle) => circle === c, `sheet_c${c}`);
}
