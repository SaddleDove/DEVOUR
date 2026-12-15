/**
 * Memory fragments. First person, present tense, at least one concrete object. These
 * are the only thing in the game that is not about you, which is why they are the only
 * thing that gets worse as you take more of them.
 */

import { ROSTER } from './roster';

export interface MemoryFragment {
  id: string;
  demon: string;
  text: string;
}

const CIRCLE_I_MEMORIES: MemoryFragment[] = [
  {
    id: 'mem_charon_01',
    demon: 'charon',
    text: 'My hands are cold from the pole. A boy is holding out a coin that is still warm from his pocket. I take it. It stays warm for an hour and then it is just a coin.',
  },
  {
    id: 'mem_whirlwind_01',
    demon: 'lustful_whirlwind',
    text: 'We were reading the same book, and neither of us turned the page, because turning it would have meant the other one had won.',
  },
  {
    id: 'mem_minos_01',
    demon: 'minos',
    text: 'I count the coils of my own tail to know how many times I have decided. I have lost count. I keep deciding. The law does not care that I am tired.',
  },
  {
    id: 'mem_cerberus_01',
    demon: 'cerberus',
    text: 'There are three of us in here and we all remember being fed by the same hand. We cannot agree on whether it was kind. We take turns being the one that barks.',
  },
  {
    id: 'mem_plutus_01',
    demon: 'plutus',
    text: 'The coins are not money. They are the weight of every hour somebody spent wanting them. I sit on the hours. They are warm. That is the whole of my pleasure.',
  },
  {
    id: 'mem_phlegyas_01',
    demon: 'phlegyas',
    text: 'I burned a temple because my daughter was inside it, and then I stood in the water to cool my hands, and the water was other people, and it was the first time in years I had been touched.',
  },
  {
    id: 'mem_furies_01',
    demon: 'furies',
    text: 'We do not hate the guilty. We are the shape guilt makes when it is left alone for long enough. When nobody comes to be punished we scream at each other, politely, in turn.',
  },
  {
    id: 'mem_medusa_01',
    demon: 'medusa',
    text: 'The cloth is not a blindfold. It is a kindness I tie myself so I can still hear people arrive. I have never once heard someone stay.',
  },
  {
    id: 'mem_malebranche_01',
    demon: 'malebranche',
    text: 'We have a roster. We have a leader. We have a joke about the hooks that we tell every century and laugh at every time, because the alternative is to notice where we are.',
  },
  {
    id: 'mem_geryon_01',
    demon: 'geryon',
    text: 'I have carried eleven thousand people down and every one of them thanked me on the way. The thanks is the part I keep. It is the only honest thing I own and I stole it.',
  },
];

/** Circles II-IX memories: one per bestiary record, keyed `mem_<demon>_01`. */
const ROSTER_MEMORIES: MemoryFragment[] = ROSTER.map((d) => ({
  id: `mem_${d.id}_01`,
  demon: d.id,
  text: d.memory,
}));

export const MEMORIES: MemoryFragment[] = [...CIRCLE_I_MEMORIES, ...ROSTER_MEMORIES];
export const MEMORY_BY_ID = new Map(MEMORIES.map((m) => [m.id, m]));

export const CHAIN_I_COMPLETE = `Six fragments, and they do not fit together. A pole. A book. A tail. Three names for one hand. The hours of wanting. Water that was other people.

None of them are yours. You have been carrying other people's memories since the wood, and now you have so many that you cannot find the one that is yours, and the worst part is that you have stopped looking.`;
