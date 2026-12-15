/**
 * Circle I bestiary as combat records. Sources and reference artworks are copied from
 * docs/03 — every demon answers to a cited engraving, not to invention.
 */

import type { BiteAnchor } from '../art/player';
import { ROSTER } from './roster';

export type Tier = 'common' | 'elite' | 'boss';

export interface DemonDef {
  id: string;
  name: string;
  circle: number;
  tier: Tier;
  /** Sprite key in the demon art registry. */
  sprite: string;
  blood: number;
  damage: number;
  range: number;
  move: number;
  starveReward: number;
  resistsDevour: boolean;
  qteDifficulty: number;
  observation: { predatory: string; wary: string; reverent: string };
  parts: string[];
  memory: string;
  reference: string;
  /** Line it says when it notices you. */
  notice: string;
}

const CIRCLE_I_DEMONS: DemonDef[] = [
  {
    id: 'charon',
    name: 'CHARON',
    circle: 1,
    tier: 'common',
    sprite: 'charon',
    blood: 62,
    damage: 8,
    range: 1,
    move: 2,
    starveReward: 22,
    resistsDevour: false,
    qteDifficulty: 0.2,
    observation: {
      predatory: 'He has ferried every one of them. He will ferry you.',
      wary: 'He keeps the oar between you and him.',
      reverent: 'He holds out the oar, hilt first.',
    },
    parts: ['part_hand_charon'],
    memory: 'mem_charon_01',
    reference: 'Gustave Doré, The Arrival of Charon, 1861 (Inferno III)',
    notice: 'NOBODY CROSSES WITHOUT PAYING.',
  },
  {
    id: 'lustful_whirlwind',
    name: 'THE WHIRLWIND',
    circle: 1,
    tier: 'common',
    sprite: 'whirlwind',
    blood: 46,
    damage: 6,
    range: 2,
    move: 3,
    starveReward: 18,
    resistsDevour: false,
    qteDifficulty: 0.25,
    observation: {
      predatory: 'It does not notice you. It is busy.',
      wary: 'It slows when you come near, and waits.',
      reverent: 'It parts for you, and closes behind.',
    },
    parts: ['part_wing_whirlwind'],
    memory: 'mem_whirlwind_01',
    reference: 'Gustave Doré, The Whirlwind of the Lustful, 1861 (Inferno V)',
    notice: 'IT IS ALREADY GONE PAST.',
  },
  {
    id: 'minos',
    name: 'MINOS',
    circle: 1,
    tier: 'boss',
    sprite: 'minos',
    blood: 84,
    damage: 10,
    range: 2,
    move: 0,
    starveReward: 35,
    resistsDevour: true,
    qteDifficulty: 0.55,
    observation: {
      predatory: 'He is judging you. He has not stopped judging you.',
      wary: 'He coils his tail one more time around himself.',
      reverent: 'He has been waiting three thousand years for this.',
    },
    parts: ['part_tail_minos'],
    memory: 'mem_minos_01',
    reference: 'Gustave Doré, Minos, Judge of the Damned, 1861 (Inferno V)',
    notice: 'YOU WILL BE SENT WHERE YOU BELONG.',
  },
  {
    id: 'cerberus',
    name: 'CERBERUS',
    circle: 1,
    tier: 'boss',
    sprite: 'cerberus',
    blood: 96,
    damage: 12,
    range: 1,
    move: 2,
    starveReward: 45,
    resistsDevour: true,
    qteDifficulty: 0.55,
    observation: {
      predatory: 'Three throats open. Only one of them is barking.',
      wary: 'The middle head watches. The other two circle.',
      reverent: 'All three heads lower at once, which is worse.',
    },
    parts: ['part_throat_cerberus'],
    memory: 'mem_cerberus_01',
    reference: 'Gustave Doré, Cerberus, 1861 (Inferno VI)',
    notice: 'THE RAIN IS FILTHY. EAT ANYWAY.',
  },
  {
    id: 'plutus',
    name: 'PLUTUS',
    circle: 1,
    tier: 'elite',
    sprite: 'plutus',
    blood: 92,
    damage: 10,
    range: 1,
    move: 1,
    starveReward: 26,
    resistsDevour: false,
    qteDifficulty: 0.3,
    observation: {
      predatory: 'He counts what you are worth. He is disappointed.',
      wary: 'He sits on the hoard and will not get up.',
      reverent: 'He pushes a handful of coins toward you, which is his blood.',
    },
    parts: ['part_belly_plutus'],
    memory: 'mem_plutus_01',
    reference: 'Gustave Doré, Plutus, 1861 (Inferno VII)',
    notice: 'PAPE SATAN, PAPE SATAN ALEPPE.',
  },
  {
    id: 'phlegyas',
    name: 'PHLEGYAS',
    circle: 1,
    tier: 'elite',
    sprite: 'phlegyas',
    blood: 72,
    damage: 12,
    range: 1,
    move: 2,
    starveReward: 30,
    resistsDevour: false,
    qteDifficulty: 0.4,
    observation: {
      predatory: 'He rows toward you with the flat of the oar first.',
      wary: 'He watches the marsh, not you. He is listening for something.',
      reverent: 'He offers the oar. He has always wanted to stop rowing.',
    },
    parts: ['part_hand_phlegyas'],
    memory: 'mem_phlegyas_01',
    reference: 'Gustave Doré, Phlegyas Crossing the Styx, 1861 (Inferno VIII)',
    notice: 'I WAS SET OVER THE MARSH. I LIKED THE SOUND.',
  },
  {
    id: 'furies',
    name: 'THE FURIES',
    circle: 1,
    tier: 'elite',
    sprite: 'furies',
    blood: 40,
    damage: 5,
    range: 2,
    move: 3,
    starveReward: 24,
    resistsDevour: false,
    qteDifficulty: 0.35,
    observation: {
      predatory: 'They call for Medusa. They have been calling for a long time.',
      wary: 'They circle the tower without landing.',
      reverent: 'They land, one by one, and fold their wings like umbrellas.',
    },
    parts: ['part_voice_furies'],
    memory: 'mem_furies_01',
    reference: 'Gustave Doré, The Furies at the Gates of Dis, 1861 (Inferno IX)',
    notice: 'NOBODY SAID FROM WHAT.',
  },
  {
    id: 'medusa',
    name: 'MEDUSA',
    circle: 1,
    tier: 'elite',
    sprite: 'medusa',
    blood: 40,
    damage: 10,
    range: 3,
    move: 1,
    starveReward: 28,
    resistsDevour: false,
    qteDifficulty: 0.45,
    observation: {
      predatory: 'She keeps her head turned away and her hair doing the looking.',
      wary: 'The snakes look at you. She does not.',
      reverent: 'She unties the cloth herself, and offers it.',
    },
    parts: ['part_eye_medusa'],
    memory: 'mem_medusa_01',
    reference: 'Caravaggio, Medusa, c. 1597; Doré, Furies plate (Inferno IX)',
    notice: 'DO NOT LOOK AT ME. I MEAN IT KINDLY.',
  },
  {
    id: 'malebranche',
    name: 'THE MALEBRANCHE',
    circle: 1,
    tier: 'common',
    sprite: 'malebranche',
    blood: 38,
    damage: 9,
    range: 1,
    move: 3,
    starveReward: 24,
    resistsDevour: false,
    qteDifficulty: 0.3,
    observation: {
      predatory: 'It argues with the others about who gets your fingers.',
      wary: 'It keeps the hook up and the pitch between you.',
      reverent: 'It hooks nothing. It does not know what to do with its hands.',
    },
    parts: ['part_hand_malebranche'],
    memory: 'mem_malebranche_01',
    reference: 'Gustave Doré, The Malebranche Demons, 1861 (Inferno XXII)',
    notice: 'BARBARICCIA GIVES THE ORDER. WE MARCH.',
  },
  {
    id: 'geryon',
    name: 'GERYON',
    circle: 1,
    tier: 'boss',
    sprite: 'geryon',
    blood: 96,
    damage: 13,
    range: 2,
    move: 4,
    starveReward: 38,
    resistsDevour: false,
    qteDifficulty: 0.5,
    observation: {
      predatory: 'He has an honest face. He is using it.',
      wary: 'He hovers, and pretends he is not measuring the drop.',
      reverent: 'He lowers his back to you. This is the only honest thing he does.',
    },
    parts: ['part_wing_geryon'],
    memory: 'mem_geryon_01',
    reference: 'Gustave Doré, Geryon, 1861 (Inferno XVII)',
    notice: 'IT IS NOT FAR DOWN. I HAVE CARRIED HEAVIER.',
  },
];

/** Circles II-IX: 54 more records generated from the roster manifest. */
const ROSTER_DEMONS: DemonDef[] = ROSTER.map((d) => ({
  id: d.id,
  name: d.name,
  circle: d.circle,
  tier: d.tier,
  sprite: d.id,
  blood: d.blood,
  damage: d.damage,
  range: d.range,
  move: d.move,
  starveReward: d.starveReward,
  resistsDevour: d.resistsDevour,
  qteDifficulty: d.qteDifficulty,
  observation: {
    predatory: d.observation?.[0] ?? `${d.name} has already decided what to do with you.`,
    wary: d.observation?.[1] ?? `${d.name} keeps its distance and watches your hands.`,
    reverent: d.observation?.[2] ?? `${d.name} lowers itself, and waits to be taken.`,
  },
  parts: d.parts.map((p) => p.id),
  memory: `mem_${d.id}_01`,
  reference: d.reference,
  notice: d.notice,
}));

export const DEMONS: DemonDef[] = [...CIRCLE_I_DEMONS, ...ROSTER_DEMONS];
export const DEMON_BY_ID = new Map(DEMONS.map((d) => [d.id, d]));

export interface EncounterDef {
  id: string;
  demons: Array<{ id: string; count: number }>;
  /** Ambient line shown when combat opens. */
  line: string;
  /** Boss arenas use the denser frame. */
  boss?: boolean;
  /** Devour slot choices presented after the win. */
  biteAnchor?: BiteAnchor;
}
