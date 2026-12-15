/**
 * Circle I parts. Every record carries BOTH halves of the transaction — what it
 * grants and what it takes away — in one object, so they can never desync
 * (docs/00 §5.2).
 */

import type { Slot } from '../../game/types';
import type { BiteAnchor } from '../art/player';
import { ROSTER } from './roster';

export type Revoke =
  | 'speak'
  | 'pact'
  | 'persuade'
  | 'read_text'
  | 'carry'
  | 'choose_direction'
  | 'stand_still'
  | 'drop'
  | 'gentle_touch'
  | 'silence'
  | 'reflection'
  | 'precision'
  | 'trust'
  | 'flee'
  | 'ascend'
  | 'look_up'
  | 'cleanliness'
  | 'sleep'
  | 'refuse'
  | 'free_will'
  | 'life'
  | 'wander'
  | 'own_memories'
  | 'initiative'
  | 'self_preservation'
  | 'breath'
  | 'mercy_kill'
  | 'unborrowed_will'
  | 'happiness'
  | 'certainty'
  | 'forgiveness'
  | 'waking'
  | 'your_edges'
  | 'land'
  | 'your_brain'
  | 'stillness'
  | 'digestion'
  | 'your_heartbeat'
  | 'own_face'
  | 'warmth'
  | 'darkness'
  | 'truth'
  | 'human_company'
  | 'silence_of_mind'
  | 'departure'
  | 'sight'
  | 'quiet'
  | 'laughter'
  | 'self_control'
  | 'praise'
  | 'handwriting'
  | 'compassion'
  | 'innocence'
  | 'family'
  | 'hunger_grown';

export type StatusId = 'MELT' | 'STONE' | 'RUIN' | 'BLIND' | 'CHARM' | 'DREAD' | 'FIXATE' | 'GNAW';

export type AbilityKind =
  | 'strike'
  | 'cone'
  | 'push'
  | 'pull'
  | 'petrify'
  | 'fear'
  | 'shield'
  | 'reposition';

export interface AbilityDef {
  id: string;
  name: string;
  kind: AbilityKind;
  range: number;
  blood: number;
  cooldown: number;
  damage: number;
  status?: StatusId;
  statusRounds?: number;
  chance?: number;
  line: string;
}

export interface PartDef {
  id: string;
  slot: Slot;
  sourceDemon: string;
  displayName: string;
  stomachSlots: number;
  grants: string[];
  revokes: Revoke[];
  biteAnchor: BiteAnchor;
  memoryFragment: string;
  taste: string;
  overlay: Slot;
  ability: AbilityDef;
}

const CIRCLE_I_PARTS: PartDef[] = [
  {
    id: 'part_hand_charon',
    slot: 'hand',
    sourceDemon: 'charon',
    displayName: 'THE OAR HAND',
    stomachSlots: 1,
    grants: ['ferry', 'drag_into_hazard'],
    revokes: ['carry'],
    biteAnchor: 'wrist',
    memoryFragment: 'mem_charon_01',
    taste: 'Like licking a boat. Salt, old wood, and the outside of a dead man.',
    overlay: 'hand',
    ability: {
      id: 'ferry',
      name: 'FERRY',
      kind: 'pull',
      range: 3,
      blood: 8,
      cooldown: 2,
      damage: 6,
      line: 'You reach across the distance and the distance gives.',
    },
  },
  {
    id: 'part_tail_minos',
    slot: 'hand',
    sourceDemon: 'minos',
    displayName: 'THE JUDGING TAIL',
    stomachSlots: 1,
    grants: ['judge', 'reassign'],
    revokes: ['choose_direction'],
    biteAnchor: 'shoulder',
    memoryFragment: 'mem_minos_01',
    taste: 'Like biting an old rope. Dust, and leather that was never alive.',
    overlay: 'hand',
    ability: {
      id: 'judge',
      name: 'JUDGE',
      kind: 'reposition',
      range: 6,
      blood: 10,
      cooldown: 3,
      damage: 0,
      line: 'You decide where it goes. It goes there.',
    },
  },
  {
    id: 'part_wing_whirlwind',
    slot: 'wing',
    sourceDemon: 'lustful_whirlwind',
    displayName: 'THE STORM WING',
    stomachSlots: 1,
    grants: ['gust'],
    revokes: ['stand_still'],
    biteAnchor: 'shoulder',
    memoryFragment: 'mem_whirlwind_01',
    taste: 'Air that has been inside too many mouths.',
    overlay: 'wing',
    ability: {
      id: 'gust',
      name: 'GUST',
      kind: 'push',
      range: 4,
      blood: 7,
      cooldown: 2,
      damage: 5,
      line: 'The wind takes it, and keeps it.',
    },
  },
  {
    id: 'part_throat_cerberus',
    slot: 'throat',
    sourceDemon: 'cerberus',
    displayName: 'ACID BREATH',
    stomachSlots: 1,
    grants: ['acid_breath'],
    revokes: ['speak', 'pact', 'persuade'],
    biteAnchor: 'neck_left',
    memoryFragment: 'mem_cerberus_01',
    taste: 'Sour, like a fruit bitten before it ripened.',
    overlay: 'throat',
    ability: {
      id: 'acid_breath',
      name: 'ACID BREATH',
      kind: 'cone',
      range: 3,
      blood: 12,
      cooldown: 3,
      damage: 18,
      status: 'MELT',
      statusRounds: 2,
      line: 'Three throats answer with one voice, and it is not yours.',
    },
  },
  {
    id: 'part_belly_plutus',
    slot: 'belly',
    sourceDemon: 'plutus',
    displayName: 'GRAVITY OF WEALTH',
    stomachSlots: 0,
    grants: ['gravity_of_wealth', 'extra_stomach'],
    revokes: ['drop'],
    biteAnchor: 'ribs',
    memoryFragment: 'mem_plutus_01',
    taste: 'Copper pennies and warm grease.',
    overlay: 'belly',
    ability: {
      id: 'gravity_of_wealth',
      name: 'GRAVITY OF WEALTH',
      kind: 'shield',
      range: 4,
      blood: 6,
      cooldown: 3,
      damage: 10,
      line: 'What it owns becomes what protects you.',
    },
  },
  {
    id: 'part_hand_phlegyas',
    slot: 'hand',
    sourceDemon: 'phlegyas',
    displayName: 'THE WRATHFUL HAND',
    stomachSlots: 1,
    grants: ['drag'],
    revokes: ['gentle_touch'],
    biteAnchor: 'wrist',
    memoryFragment: 'mem_phlegyas_01',
    taste: 'Rust, and a little old blood.',
    overlay: 'hand',
    ability: {
      id: 'drag',
      name: 'DRAG',
      kind: 'pull',
      range: 2,
      blood: 9,
      cooldown: 1,
      damage: 12,
      line: 'You take hold of it the way a river takes hold.',
    },
  },
  {
    id: 'part_voice_furies',
    slot: 'voice',
    sourceDemon: 'furies',
    displayName: 'THE WAIL',
    stomachSlots: 1,
    grants: ['wail'],
    revokes: ['silence'],
    biteAnchor: 'jaw',
    memoryFragment: 'mem_furies_01',
    taste: 'Like swallowing a scream that is not finished.',
    overlay: 'voice',
    ability: {
      id: 'wail',
      name: 'WAIL',
      kind: 'fear',
      range: 5,
      blood: 10,
      cooldown: 4,
      damage: 4,
      status: 'DREAD',
      statusRounds: 1,
      line: 'The scream leaves you and does not stop leaving.',
    },
  },
  {
    id: 'part_eye_medusa',
    slot: 'eye',
    sourceDemon: 'medusa',
    displayName: 'THE BOUND EYE',
    stomachSlots: 1,
    grants: ['gaze', 'see_intents'],
    revokes: ['reflection', 'read_text'],
    biteAnchor: 'jaw',
    memoryFragment: 'mem_medusa_01',
    taste: 'Nothing at all. The absence is the taste.',
    overlay: 'eye',
    ability: {
      id: 'gaze',
      name: 'GAZE',
      kind: 'petrify',
      range: 3,
      blood: 11,
      cooldown: 3,
      damage: 6,
      status: 'STONE',
      statusRounds: 1,
      chance: 0.55,
      line: 'You look at it, and it stops being able to look back.',
    },
  },
  {
    id: 'part_hand_malebranche',
    slot: 'hand',
    sourceDemon: 'malebranche',
    displayName: 'THE HOOK',
    stomachSlots: 1,
    grants: ['hook', 'disarm'],
    revokes: ['precision'],
    biteAnchor: 'wrist',
    memoryFragment: 'mem_malebranche_01',
    taste: 'Boiled tar.',
    overlay: 'hand',
    ability: {
      id: 'hook',
      name: 'HOOK',
      kind: 'pull',
      range: 4,
      blood: 8,
      cooldown: 2,
      damage: 14,
      line: 'The barb goes in and the line comes taut.',
    },
  },
  {
    id: 'part_wing_geryon',
    slot: 'wing',
    sourceDemon: 'geryon',
    displayName: 'CARRY DOWN',
    stomachSlots: 1,
    grants: ['carry_down', 'glide'],
    revokes: ['trust'],
    biteAnchor: 'shoulder',
    memoryFragment: 'mem_geryon_01',
    taste: 'Honey over a trapdoor.',
    overlay: 'wing',
    ability: {
      id: 'carry_down',
      name: 'CARRY DOWN',
      kind: 'reposition',
      range: 5,
      blood: 9,
      cooldown: 3,
      damage: 8,
      line: 'The honest face carries you, and lets go at the right height.',
    },
  },
];

/** Circles II-IX: generated from the single roster manifest so names/abilities stay in sync. */
const ROSTER_PARTS: PartDef[] = ROSTER.flatMap((d) =>
  d.parts.map((p) => ({
    id: p.id,
    slot: p.slot,
    sourceDemon: d.id,
    displayName: p.name,
    stomachSlots: p.stomachSlots,
    grants: p.grants,
    revokes: p.revokes as Revoke[],
    biteAnchor: p.anchor,
    memoryFragment: `mem_${d.id}_01`,
    taste: p.taste,
    overlay: p.slot,
    ability: p.ability,
  })),
);

export const PARTS: PartDef[] = [...CIRCLE_I_PARTS, ...ROSTER_PARTS];
export const PART_BY_ID = new Map(PARTS.map((p) => [p.id, p]));
