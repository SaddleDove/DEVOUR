/**
 * Circle I — GRAY PLAIN (docs/04).
 *
 * Rooms are layout scripts: a road carved by waypoints, graves and wood scattered with
 * spacing rules, landmarks placed by hand. Nothing is a thousand-line tile map, so a
 * room can be retuned without being redrawn.
 */

import type { RoomSpec } from '../game/types';
import { CIRCLES_II_IX } from './circles';

export const ROOM_I1: RoomSpec = {
  id: 'I-1',
  circle: 1,
  name: 'THE DARK WOOD',
  subtitle: 'a path that is not visible until you walk toward it',
  w: 40,
  h: 40,
  seed: 0x1a2b3c,
  base: 'ash',
  roads: [
    {
      points: [
        [20, 38],
        [17, 33],
        [21, 28],
        [17, 22],
        [22, 17],
        [19, 11],
        [20, 4],
      ],
      width: 2.4,
    },
  ],
  scatter: [
    { ids: ['tree', 'tree'], count: 12, spacing: 3, seed: 11, area: { x: 1, y: 1, w: 38, h: 7 } },
    { ids: ['tree_small', 'tree'], count: 9, spacing: 3, seed: 12, area: { x: 1, y: 8, w: 6, h: 30 } },
    { ids: ['tree_small', 'tree'], count: 9, spacing: 3, seed: 13, area: { x: 33, y: 8, w: 6, h: 30 } },
    { ids: ['tree', 'tree_small'], count: 8, spacing: 3, seed: 14, area: { x: 1, y: 33, w: 38, h: 6 } },
    {
      ids: ['headstone_round', 'headstone_cross', 'headstone_lean'],
      count: 6,
      spacing: 2,
      seed: 23,
      area: { x: 9, y: 13, w: 8, h: 9 },
    },
    {
      ids: ['headstone_round', 'headstone_cross', 'headstone_lean'],
      count: 6,
      spacing: 2,
      seed: 24,
      area: { x: 23, y: 15, w: 8, h: 9 },
    },
    { ids: ['skull', 'bones'], count: 9, spacing: 3, seed: 31 },
    { ids: ['stump'], count: 3, spacing: 5, seed: 47 },
  ],
  props: [
    { id: 'spear', x: 25, y: 11 },
    { id: 'bones', x: 13, y: 24 },
    { id: 'skull', x: 17, y: 31 },
    { id: 'hand_ground', x: 22, y: 33 },
    { id: 'hand_ground', x: 9, y: 18 },
  ],
  exits: [{ x: 18, y: 1, w: 4, h: 2, to: 'I-2', at: [12, 14] }],
  spawn: [20, 36],
  ambient: 'none',
  wallText: 'I CAME DOWN. I WAS HUNGRY. I THOUGHT THAT WAS A SYMPTOM.',
  interactables: [
    { x: 8, y: 30, kind: 'text', text: 'I CAME DOWN. I WAS HUNGRY.\nI THOUGHT THAT WAS A SYMPTOM.' },
  ],
};

export const ROOM_I2: RoomSpec = {
  id: 'I-2',
  circle: 1,
  name: 'THE GATE',
  subtitle: 'the inscription is above your head',
  w: 24,
  h: 16,
  seed: 0x2b3c4d,
  base: 'ash',
  roads: [{ points: [[12, 16], [12, 3]], width: 3 }],
  scatter: [
    { ids: ['headstone_round', 'headstone_lean'], count: 5, spacing: 2, seed: 5, area: { x: 1, y: 8, w: 7, h: 7 } },
    { ids: ['headstone_cross', 'headstone_round'], count: 5, spacing: 2, seed: 6, area: { x: 16, y: 8, w: 7, h: 7 } },
    { ids: ['tree_small'], count: 3, spacing: 3, seed: 7, area: { x: 1, y: 1, w: 6, h: 6 } },
    { ids: ['tree_small'], count: 3, spacing: 3, seed: 8, area: { x: 17, y: 1, w: 6, h: 6 } },
  ],
  props: [
    { id: 'arch', x: 12, y: 5 },
    { id: 'skull', x: 9, y: 9 },
    { id: 'hand_ground', x: 15, y: 11 },
  ],
  exits: [{ x: 10, y: 1, w: 4, h: 2, to: 'I-3', at: [24, 45] }],
  spawn: [12, 6],
  ambient: 'none',
  interactables: [
    { x: 12, y: 4, kind: 'gate', id: 'gate' },
    { x: 8, y: 6, kind: 'text', text: 'THE STONE IS COLD. IT HAS BEEN COLD FOR A LONG TIME.' },
  ],
};

export const ROOM_I3: RoomSpec = {
  id: 'I-3',
  circle: 1,
  name: 'THE VESTIBULE',
  subtitle: 'the indifferent',
  w: 48,
  h: 48,
  seed: 0x3c4d5e,
  base: 'ash',
  roads: [{ points: [[24, 48], [22, 30], [26, 18], [24, 2]], width: 3 }],
  scatter: [
    { ids: ['headstone_lean', 'headstone_cross'], count: 10, spacing: 4, seed: 15, area: { x: 2, y: 2, w: 44, h: 44 } },
    { ids: ['tree_small'], count: 6, spacing: 6, seed: 16, area: { x: 2, y: 2, w: 10, h: 44 } },
    { ids: ['bones', 'skull'], count: 14, spacing: 3, seed: 17 },
  ],
  exits: [{ x: 22, y: 1, w: 4, h: 2, to: 'I-4', at: [16, 28] }],
  spawn: [24, 45],
  ambient: 'crowd',
  crowd: 90,
  wallText: 'NOBODY HERE IS IN A HURRY. THAT IS THE WHOLE OF IT.',
  interactables: [
    { x: 26, y: 20, kind: 'npc', speaker: 'THE WOMAN', id: 'woman' },
    { x: 24, y: 2, kind: 'sign', text: 'THE CROWD DOES NOT END. IT ONLY CONTINUES.' },
    { x: 36, y: 38, kind: 'shrine', id: 'I-3:shrine' },
  ],
};

export const ROOM_I4: RoomSpec = {
  id: 'I-4',
  circle: 1,
  name: 'ACHERON BANK',
  subtitle: 'Charon does not look up',
  w: 32,
  h: 32,
  seed: 0x4d5e6f,
  base: 'ash',
  roads: [{ points: [[16, 32], [14, 24], [17, 16]], width: 3.2 }],
  paint: [{ kind: 'water', rect: { x: 0, y: 0, w: 32, h: 6 } }],
  scatter: [
    { ids: ['headstone_round', 'headstone_lean'], count: 12, spacing: 3, seed: 18, area: { x: 1, y: 7, w: 30, h: 24 } },
    { ids: ['tree_small', 'tree'], count: 5, spacing: 5, seed: 19, area: { x: 1, y: 8, w: 30, h: 22 } },
    { ids: ['bones', 'skull'], count: 12, spacing: 2, seed: 20 },
  ],
  exits: [{ x: 15, y: 6, w: 3, h: 2, to: 'I-5', at: [32, 60], gate: 'circle1_charon' }],
  spawn: [16, 28],
  ambient: 'none',
  encounters: [{ x: 16, y: 14, radius: 3, encounter: 'acheron_charon', flag: 'circle1_charon', blocking: true }],
  wallText: 'HE ASKED ME ONCE WHERE WE WERE GOING. I DID NOT KNOW THEN.',
};

export const ROOM_I5: RoomSpec = {
  id: 'I-5',
  circle: 1,
  name: 'LIMBO LAWN',
  subtitle: 'seven of them, sitting in the one lit place',
  w: 64,
  h: 64,
  seed: 0x5e6f70,
  base: 'mud',
  roads: [{ points: [[32, 64], [30, 46], [34, 30], [32, 2]], width: 3 }],
  paint: [{ kind: 'ash', rect: { x: 24, y: 20, w: 18, h: 12 } }],
  scatter: [
    { ids: ['tree', 'tree_small'], count: 16, spacing: 4, seed: 21, area: { x: 2, y: 2, w: 60, h: 60 } },
    { ids: ['bench'], count: 3, spacing: 4, seed: 22, area: { x: 26, y: 21, w: 14, h: 10 } },
    { ids: ['headstone_round'], count: 8, spacing: 3, seed: 23, area: { x: 4, y: 4, w: 56, h: 56 } },
  ],
  exits: [{ x: 31, y: 1, w: 3, h: 2, to: 'I-6', at: [16, 28], gate: 'circle1_limbo' }],
  spawn: [32, 60],
  ambient: 'none',
  encounters: [{ x: 32, y: 26, radius: 4, encounter: 'limbo_seven', flag: 'circle1_limbo', blocking: true }],
  interactables: [
    {
      x: 30,
      y: 24,
      kind: 'npc',
      speaker: 'HOMER',
      id: 'seven',
    },
    {
      x: 33,
      y: 36,
      kind: 'relief',
      id: 'relief:I-5',
      text: 'THE ONE LIT PLACE IN THE WOOD. YOU EAT WITHOUT REMEMBERING HOW, AND ARE FULL.',
    },
  ],
};

export const ROOM_I6: RoomSpec = {
  id: 'I-6',
  circle: 1,
  name: "MINOS' CHAIR",
  subtitle: 'he has been judging since before chairs',
  w: 32,
  h: 32,
  seed: 0x6f7081,
  base: 'ash',
  roads: [{ points: [[16, 32], [16, 8]], width: 4 }],
  scatter: [
    { ids: ['headstone_lean', 'headstone_cross'], count: 14, spacing: 2, seed: 24, area: { x: 1, y: 1, w: 30, h: 30 } },
  ],
  exits: [{ x: 15, y: 1, w: 3, h: 2, to: 'I-7', at: [24, 44], gate: 'circle1_minos' }],
  spawn: [16, 28],
  encounters: [{ x: 16, y: 10, radius: 3, encounter: 'minos_chair', flag: 'circle1_minos', blocking: true }],
  wallText: 'THEY NAILED ME HERE WITH A SINGLE NAIL.',
};

export const ROOM_I7: RoomSpec = {
  id: 'I-7',
  circle: 1,
  name: 'THE WHIRLWIND',
  subtitle: 'it has not stopped since the first death',
  w: 48,
  h: 48,
  seed: 0x708192,
  base: 'ash',
  roads: [{ points: [[24, 48], [20, 34], [28, 22], [24, 2]], width: 3 }],
  scatter: [
    { ids: ['tree_small'], count: 10, spacing: 5, seed: 25, area: { x: 2, y: 2, w: 44, h: 44 } },
    { ids: ['bones', 'skull'], count: 16, spacing: 3, seed: 26 },
    { ids: ['stump'], count: 6, spacing: 4, seed: 27 },
  ],
  exits: [{ x: 23, y: 1, w: 3, h: 2, to: 'I-8', at: [20, 36] }],
  spawn: [24, 44],
  ambient: 'wind',
  encounters: [{ x: 24, y: 24, radius: 3, encounter: 'whirlwind_descent', flag: 'circle1_whirlwind' }],
  interactables: [{ x: 30, y: 40, kind: 'shrine', id: 'I-7:shrine' }],
  wallText: 'AIR THAT HAS BEEN INSIDE TOO MANY MOUTHS.',
};

export const ROOM_I8: RoomSpec = {
  id: 'I-8',
  circle: 1,
  name: 'THE RAIN',
  subtitle: 'the rain is filthy',
  w: 40,
  h: 40,
  seed: 0x8192a3,
  base: 'mud',
  roads: [{ points: [[20, 40], [18, 26], [20, 8]], width: 3 }],
  paint: [{ kind: 'water', rect: { x: 0, y: 0, w: 40, h: 4 } }],
  scatter: [
    { ids: ['headstone_round', 'headstone_lean', 'headstone_cross'], count: 16, spacing: 2, seed: 28, area: { x: 1, y: 5, w: 38, h: 34 } },
    { ids: ['bones', 'skull'], count: 14, spacing: 2, seed: 29 },
  ],
  exits: [{ x: 19, y: 4, w: 3, h: 2, to: 'I-9', at: [16, 28], gate: 'circle1_cerberus' }],
  spawn: [20, 36],
  ambient: 'rain',
  encounters: [{ x: 20, y: 14, radius: 3, encounter: 'cerberus_rain', flag: 'circle1_cerberus', blocking: true }],
  wallText: 'THE MIDDLE HEAD IS THE OLDEST. IT REMEMBERS BEING A MAN.',
};

export const ROOM_I9: RoomSpec = {
  id: 'I-9',
  circle: 1,
  name: "PLUTUS' HOARD",
  subtitle: 'coins float in the black mud',
  w: 32,
  h: 32,
  seed: 0x92a3b4,
  base: 'mud',
  roads: [{ points: [[16, 32], [16, 6]], width: 3 }],
  scatter: [
    { ids: ['skull'], count: 18, spacing: 2, seed: 30, area: { x: 2, y: 2, w: 28, h: 28 } },
    { ids: ['bones'], count: 14, spacing: 2, seed: 31 },
    { ids: ['headstone_lean'], count: 6, spacing: 3, seed: 32 },
  ],
  exits: [{ x: 15, y: 1, w: 3, h: 2, to: 'I-10', at: [8, 12], gate: 'circle1_plutus' }],
  spawn: [16, 28],
  encounters: [{ x: 16, y: 12, radius: 3, encounter: 'plutus_hoard', flag: 'circle1_plutus', blocking: true }],
  wallText: 'COPPER PENNIES AND WARM GREASE.',
};

export const ROOM_I10: RoomSpec = {
  id: 'I-10',
  circle: 1,
  name: 'THE STYX',
  subtitle: 'he has been rowing since the first death',
  w: 96,
  h: 24,
  seed: 0xa3b4c5,
  base: 'ash',
  roads: [{ points: [[2, 12], [92, 12]], width: 4 }],
  paint: [
    { kind: 'water', rect: { x: 0, y: 0, w: 96, h: 4 } },
    { kind: 'water', rect: { x: 0, y: 20, w: 96, h: 4 } },
  ],
  scatter: [
    { ids: ['headstone_cross', 'headstone_round'], count: 20, spacing: 3, seed: 33, area: { x: 2, y: 5, w: 92, h: 14 } },
    { ids: ['spear'], count: 8, spacing: 4, seed: 34 },
  ],
  exits: [{ x: 93, y: 10, w: 3, h: 4, to: 'I-11', at: [12, 21], gate: 'circle1_phlegyas' }],
  spawn: [4, 12],  encounters: [{ x: 48, y: 12, radius: 4, encounter: 'phlegyas_crossing', flag: 'circle1_phlegyas', blocking: true }],
  interactables: [
    { x: 20, y: 12, kind: 'text', text: 'I WAS SET OVER THE MARSH. I LIKED THE SOUND THE OAR MADE. I STILL LIKE IT.' },
    { x: 12, y: 11, kind: 'shrine', id: 'I-10:shrine' },
  ],
};

export const ROOM_I11: RoomSpec = {
  id: 'I-11',
  circle: 1,
  name: 'THE GATES OF DIS',
  subtitle: 'they call for Medusa',
  w: 24,
  h: 24,
  seed: 0xb4c5d6,
  base: 'ash',
  roads: [{ points: [[12, 24], [12, 2]], width: 3 }],
  scatter: [
    { ids: ['headstone_lean', 'headstone_cross'], count: 12, spacing: 2, seed: 35, area: { x: 1, y: 1, w: 22, h: 22 } },
    { ids: ['bones'], count: 10, spacing: 2, seed: 36 },
  ],
  exits: [{ x: 11, y: 1, w: 3, h: 2, to: 'I-12', at: [16, 28], gate: 'circle1_dis' }],
  spawn: [12, 20],
  encounters: [{ x: 12, y: 10, radius: 3, encounter: 'dis_furies', flag: 'circle1_dis', blocking: true }],
  wallText: 'WE WERE TOLD TO GUARD THE GATE. NOBODY SAID FROM WHAT.',
};

export const ROOM_I12: RoomSpec = {
  id: 'I-12',
  circle: 1,
  name: 'THE WALL',
  subtitle: 'the pitch is behind them',
  w: 32,
  h: 32,
  seed: 0xc5d6e7,
  base: 'gravel',
  roads: [{ points: [[16, 32], [16, 2]], width: 3 }],
  paint: [{ kind: 'tar', rect: { x: 0, y: 0, w: 32, h: 5 } }],
  scatter: [
    { ids: ['headstone_cross'], count: 14, spacing: 2, seed: 37, area: { x: 1, y: 6, w: 30, h: 25 } },
    { ids: ['bones', 'skull'], count: 16, spacing: 2, seed: 38 },
  ],
  exits: [{ x: 15, y: 1, w: 3, h: 2, to: 'I-13', at: [24, 44], gate: 'circle1_wall' }],
  spawn: [16, 28],
  encounters: [{ x: 16, y: 14, radius: 3, encounter: 'wall_malebranche', flag: 'circle1_wall', blocking: true }],
  wallText: 'BOILED TAR.',
};

export const ROOM_I13: RoomSpec = {
  id: 'I-13',
  circle: 1,
  name: 'THE DEEP PITCH',
  subtitle: 'something with an honest face is coming up',
  w: 48,
  h: 48,
  seed: 0xd6e7f8,
  base: 'ash',
  roads: [{ points: [[24, 48], [22, 30], [26, 16]], width: 3 }],
  paint: [
    { kind: 'tar', rect: { x: 2, y: 4, w: 16, h: 12 } },
    { kind: 'tar', rect: { x: 30, y: 8, w: 14, h: 10 } },
  ],
  scatter: [
    { ids: ['headstone_lean'], count: 10, spacing: 3, seed: 39, area: { x: 2, y: 20, w: 44, h: 26 } },
    { ids: ['bones', 'skull'], count: 12, spacing: 3, seed: 40 },
  ],
  exits: [{ x: 23, y: 1, w: 3, h: 2, to: 'I-14', at: [8, 11], gate: 'circle1_geryon' }],
  spawn: [24, 44],
  encounters: [{ x: 24, y: 20, radius: 4, encounter: 'pitch_geryon', flag: 'circle1_geryon', blocking: true }],
  interactables: [{ x: 14, y: 34, kind: 'shrine', id: 'I-13:shrine' }],
  wallText: 'HONEY OVER A TRAPDOOR.',
};

export const ROOM_I14: RoomSpec = {
  id: 'I-14',
  circle: 1,
  name: 'THE DESCENT',
  subtitle: 'one room. one exit. no return.',
  w: 16,
  h: 16,
  seed: 0xe7f809,
  base: 'void',
  paint: [{ kind: 'ash', rect: { x: 4, y: 4, w: 8, h: 9 } }],
  scatter: [{ ids: ['skull'], count: 6, spacing: 2, seed: 41 }],
  spawn: [8, 12],
  interactables: [
    { x: 8, y: 6, kind: 'sign', id: 'descent', text: 'THE BACK OF SOMETHING ENORMOUS, AND THEN ELEVEN SECONDS OF NOTHING.' },
  ],
};

export const CIRCLE_I: RoomSpec[] = [
  ROOM_I1,
  ROOM_I2,
  ROOM_I3,
  ROOM_I4,
  ROOM_I5,
  ROOM_I6,
  ROOM_I7,
  ROOM_I8,
  ROOM_I9,
  ROOM_I10,
  ROOM_I11,
  ROOM_I12,
  ROOM_I13,
  ROOM_I14,
];

export const ALL_ROOMS: RoomSpec[] = [...CIRCLE_I, ...CIRCLES_II_IX];

export const ROOMS: Record<string, RoomSpec> = Object.fromEntries(
  ALL_ROOMS.map((r) => [r.id, r]),
);

/** First and last room ids per Circle. */
export const CIRCLE_BOUNDS: Record<number, { first: string; last: string }> = {
  1: { first: 'I-1', last: 'I-14' },
  2: { first: 'II-1', last: 'II-12' },
  3: { first: 'III-1', last: 'III-16' },
  4: { first: 'IV-1', last: 'IV-10' },
  5: { first: 'V-1', last: 'V-13' },
  6: { first: 'VI-1', last: 'VI-15' },
  7: { first: 'VII-1', last: 'VII-7' },
  8: { first: 'VIII-1', last: 'VIII-12' },
  9: { first: 'IX-1', last: 'IX-3' },
};
