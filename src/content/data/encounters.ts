/** Circle I encounters. One demon per arena is the default; broods are explicit. */

import type { EncounterDef } from './demons';

const CIRCLE_I_ENCOUNTERS: Record<string, EncounterDef> = {
  acheron_charon: {
    id: 'acheron_charon',
    demons: [{ id: 'charon', count: 1 }],
    line: 'THE BANK IS CROWDED. THE BOAT IS NOT.',
  },
  limbo_seven: {
    id: 'limbo_seven',
    demons: [{ id: 'lustful_whirlwind', count: 2 }],
    line: 'THE WIND HAS BEEN CARRYING THEM SINCE BEFORE YOU WERE BORN.',
  },
  minos_chair: {
    id: 'minos_chair',
    demons: [{ id: 'minos', count: 1 }],
    line: 'HE HAS ALREADY DECIDED WHERE YOU GO.',
    boss: true,
  },
  whirlwind_descent: {
    id: 'whirlwind_descent',
    demons: [{ id: 'lustful_whirlwind', count: 2 }],
    line: 'NOTHING HERE STANDS STILL. NEITHER SHOULD YOU.',
  },
  cerberus_rain: {
    id: 'cerberus_rain',
    demons: [{ id: 'cerberus', count: 1 }],
    line: 'THREE THROATS. ONE HUNGER. THE SAME ONE YOU HAVE.',
    boss: true,
  },
  plutus_hoard: {
    id: 'plutus_hoard',
    demons: [{ id: 'plutus', count: 1 }],
    line: 'HE SITS ON IT. HE WILL NOT GET UP.',
  },
  phlegyas_crossing: {
    id: 'phlegyas_crossing',
    demons: [{ id: 'phlegyas', count: 1 }],
    line: 'THE OAR COMES DOWN FLAT, THE WAY A HAND COMES DOWN ON A TABLE.',
  },
  dis_furies: {
    id: 'dis_furies',
    demons: [
      { id: 'furies', count: 1 },
      { id: 'medusa', count: 1 },
    ],
    line: 'THEY CALL FOR HER. SHE IS ALREADY HERE.',
    boss: true,
  },
  wall_malebranche: {
    id: 'wall_malebranche',
    demons: [{ id: 'malebranche', count: 2 }],
    line: 'THEY ARGUE ABOUT WHO GETS THE FINGERS.',
  },
  pitch_geryon: {
    id: 'pitch_geryon',
    demons: [{ id: 'geryon', count: 1 }],
    line: 'AN HONEST FACE, AND THE DROP BEHIND IT.',
    boss: true,
  },
};

/** Circles II-IX arena lines. One arena per combat bestiary entry. */
const EXTRA_ARENAS: Array<[string, string, string, boolean?, number?]> = [
  // [encounter id, demon id, line, boss, count]
  ['enc_satan_cast_out', 'satan_cast_out', 'THE SKY IS STILL ABOVE YOU. IT WILL NOT STAY.', false, 1],
  ['enc_beelzebub', 'beelzebub', 'OPEN ANY DOOR AND I AM ALREADY INSIDE.', false, 1],
  ['enc_mammon', 'mammon', 'EVERYTHING HERE HAS A PRICE. YOU ARE STILL BEING COUNTED.', false, 1],
  ['enc_moloch', 'moloch', 'GIVE IT TO ME. IT WAS ALWAYS MINE.', false, 1],
  ['enc_belial', 'belial', 'YOU DO NOT REALLY WANT TO DO THIS. LET US TALK.', false, 1],
  ['enc_mulciber', 'mulciber', 'I BUILD WHAT I AM TOLD. I AM TOLD TO STOP YOU.', false, 1],
  ['enc_sin_death', 'sin_death', 'ONE OF US HOLDS. ONE OF US STRIKES.', true, 1],
  ['enc_satan_enthroned', 'satan_enthroned', 'BETTER TO REIGN HERE THAN SERVE ABOVE.', true, 1],
  ['enc_manager', 'manager', 'YOU HAVE NOT FILED THE PROPER FORM TO PASS.', false, 1],
  ['enc_jungles_throat', 'jungles_throat', 'THE EARTH SEEMED UNEARTHLY. IT STILL IS.', false, 1],
  ['enc_russian', 'russian', "I DON'T WANT TO CHANGE. NO, I WON'T.", false, 1],
  ['enc_ivory_queen', 'ivory_queen', 'EVERYTHING THAT ENTERS HERE IS WEIGHED IN IVORY.', true, 1],
  ['enc_kurtz', 'kurtz', 'YOU CAME A LONG WAY TO EAT A MAN. YOU ARE NOT EATING A MAN.', true, 1],
  ['enc_valentin', 'valentin', 'SHE WAS MY SISTER. YOU ARE ALL THE SAME SWORD.', false, 1],
  ['enc_mephistopheles', 'mephistopheles', 'I AM THE SPIRIT THAT ALWAYS DENIES. LET US NEGOTIATE.', true, 1],
  ['enc_juniper_child', 'juniper_child', 'MY MOTHER KILLED ME. MY FATHER ATE ME. I AM STILL SINGING.', false, 1],
  ['enc_earth_spirit', 'earth_spirit', 'I SWAY AND SURGE. YOU ARE SMALL WEATHER.', false, 1],
  ['enc_gretchen', 'gretchen', 'IS SHE SAVED? IS SHE NOT LOST?', false, 1],
  ['enc_brown_jenkin', 'brown_jenkin', 'IT KNOWS YOUR NAME. IT HAS ALWAYS KNOWN YOUR NAME.', false, 1],
  ['enc_migo', 'migo', 'YOUR BRAIN WILL TRAVEL WELL. WE HAVE A CYLINDER.', false, 1],
  ['enc_dagon', 'dagon', 'I THINK THE THING MUST HAVE BEEN FIFTEEN FEET HIGH.', false, 1],
  ['enc_hound', 'hound', 'IT IS ALWAYS TRACKING YOU. IT IS ALWAYS ALREADY HERE.', false, 1],
  ['enc_shoggoth', 'shoggoth', 'TEKELI-LI. TEKELI-LI.', false, 1],
  ['enc_cthulhu', 'cthulhu', 'THE DREAMER TURNS OVER.', true, 1],
  ['enc_werewolves', 'werewolves', 'THEY DO NOT HUNT ALONE. NEITHER DO YOU, NOW.', false, 2],
  ['enc_gothmog', 'gothmog', 'THE SHADOW ABOUT HIM IS WINGS AND FIRE.', false, 1],
  ['enc_ungoliant', 'ungoliant', 'SHE IS ONLY HUNGRIER.', true, 1],
  ['enc_glaurung', 'glaurung', 'YOUR EYES ARE SLOW. LET ME SHOW YOU WHAT THEY ARE FOR.', false, 1],
  ['enc_carcharoth', 'carcharoth', 'SOMETHING IN MY THROAT IS BURNING. COME AND SEE.', false, 1],
  ['enc_morgoth', 'morgoth', 'THE CROWN NEVER FIT ME. IT WILL FIT YOU.', true, 1],
  ['enc_sauron', 'sauron', 'YOU CANNOT HURT ME HERE. YOU CAN ONLY BE SEEN.', true, 1],
  ['enc_imp_perverse', 'imp_perverse', 'DO IT. YOU KNOW WHICH THING. YOU ALREADY WANT TO.', false, 1],
  ['enc_black_cat', 'black_cat', 'YOU HANGED ME ONCE. YOU DID NOT LOOK AFTER.', false, 1],
  ['enc_telltale_heart', 'telltale_heart', 'IT GREW LOUDER. LOUDER. LOUDER.', false, 1],
  ['enc_hop_frog', 'hop_frog', 'THEY DRESSED ME AS AN APE. I DRESSED THEM AS APES.', false, 1],
  ['enc_prospero', 'prospero', 'I BUILT SEVEN DOORS. SEVEN. IT WALKED.', true, 1],
  ['enc_jehan', 'jehan', 'MY BROTHER READ BOOKS. I JUST HELD THE KNIFE BETTER.', false, 1],
  ['enc_djali', 'djali', 'IT SPELLS NAMES. IT IS SPELLING YOURS.', false, 1],
  ['enc_chimeras', 'chimeras', 'I CAN SEE EVERYONE FROM HERE. I CAN SEE YOU FROM HERE.', false, 1],
  ['enc_quasimodo', 'quasimodo', 'THE BELLS ANSWERED ME. NO ONE ELSE EVER DID.', false, 1],
  ['enc_frollo', 'frollo', 'I READ THE BOOKS TO FIND OUT WHY I WAS LIKE THIS. THE BOOKS ASKED A PRICE.', true, 1],
];

const ROSTER_ENCOUNTERS: Record<string, EncounterDef> = Object.fromEntries(
  EXTRA_ARENAS.map(([id, demon, line, boss, count]) => [
    id,
    {
      id,
      demons: [{ id: demon, count: count ?? 1 }],
      line,
      boss,
    } satisfies EncounterDef,
  ]),
);

export const ENCOUNTERS: Record<string, EncounterDef> = {
  ...CIRCLE_I_ENCOUNTERS,
  ...ROSTER_ENCOUNTERS,
};
