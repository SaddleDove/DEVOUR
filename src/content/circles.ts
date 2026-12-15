/**
 * Circles II-IX — 88 more rooms built from compact seeds.
 *
 * Every Circle is a single linear chain (back-exits allowed) with a carved road from the
 * bottom spawn to the top forward exit. Encounters sit on the road, forward exits are
 * gated by that room's encounter (or by `gateRoom` for quiet final rooms), and shrine /
 * relief positions are automatic. The layout is real rooms + real collision, not a menu.
 */

import type { Interactable, PropId, RoomSpec, ScatterSpec, TerrainKind } from '../game/types';
import { Rng } from '../core/rng';

type Extra = Omit<Interactable, 'x' | 'y' | 'kind'> & {
  /** [offset from room centre x, distance up from bottom edge] */
  pos: [number, number];
  kind?: Interactable['kind'];
};

interface Seed {
  name: string;
  sub: string;
  /** Bestiary id; creates encounter `enc_<enc>` and flag `circle<C>_r<N>`. */
  enc?: string;
  /** For an encounter-less final room: the room number whose encounter flag gates the exit. */
  gateRoom?: number;
  shrine?: boolean;
  relief?: boolean;
  san?: number;
  safe?: boolean;
  w?: number;
  h?: number;
  base?: TerrainKind;
  paint?: Array<{ kind: TerrainKind; rect: { x: number; y: number; w: number; h: number } }>;
  extras?: Extra[];
  wall?: string;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
const SWAYS = [2, -2, 3, -3, 1, -1, 0] as const;

const THEME_SCATTER: Record<
  number,
  { ground: PropId[]; dense: PropId[]; cluster: PropId[]; paints: TerrainKind[] }
> = {
  2: { ground: ['headstone_lean', 'skull', 'bones'], dense: ['brazier', 'spear', 'obelisk'], cluster: ['obelisk', 'brazier'], paints: ['tar'] },
  3: { ground: ['reed', 'bones', 'skull', 'reed'], dense: ['tentacle', 'obelisk', 'tree_small'], cluster: ['tentacle', 'obelisk'], paints: ['water', 'mud'] },
  4: { ground: ['berry_bush', 'bones', 'headstone_cross', 'berry_bush'], dense: ['juniper', 'berry_bush', 'stump'], cluster: ['juniper', 'berry_bush'], paints: ['water', 'mud'] },
  5: { ground: ['reed', 'bones', 'skull', 'tentacle'], dense: ['tentacle', 'obelisk'], cluster: ['tentacle', 'obelisk'], paints: ['water', 'tar'] },
  6: { ground: ['skull', 'bones', 'chain_post', 'spear'], dense: ['brazier', 'obelisk', 'spear'], cluster: ['brazier', 'obelisk'], paints: ['tar'] },
  7: { ground: ['mask', 'bones', 'chain_post', 'bench'], dense: ['mask', 'brazier', 'bench'], cluster: ['mask', 'brazier'], paints: ['water', 'tar'] },
  8: { ground: ['skull', 'bones', 'headstone_cross', 'column'], dense: ['gargoyle', 'column', 'crystal'], cluster: ['bell', 'column', 'gargoyle'], paints: ['water'] },
  9: { ground: ['crystal', 'bones', 'skull', 'crystal'], dense: ['crystal', 'obelisk'], cluster: ['crystal', 'obelisk'], paints: ['water'] },
};

const SEEDS: Record<number, Seed[]> = {
  2: [
    { name: 'THE FALLEN SHORE', sub: 'the sky is still above you, and it is falling', relief: true, extras: [{ pos: [4, 13], kind: 'sign', text: 'YOU HAVE FALLEN A LONG WAY. THE FIRE IS BELOW. KEEP GOING DOWN.' }] },
    { name: 'THE SHIELD AND SPEAR', sub: 'he guards a gate that is no longer there', enc: 'satan_cast_out' },
    { name: 'THE FIRST GENUFLECTION', sub: 'kneel, and it remembers what you were', shrine: true, extras: [{ pos: [0, 13], kind: 'sign', text: 'KNEEL. IT STORES WHAT YOU WERE.' }] },
    { name: 'PANDAEMONIUM FLOOR', sub: 'the hall is built from whatever was left', enc: 'beelzebub' },
    { name: 'THE MINT', sub: 'everything here has been weighed, including you', enc: 'mammon' },
    { name: 'THE ALTAR', sub: 'the bronze is warm before you touch it', enc: 'moloch' },
    { name: 'THE VELVET ROOM', sub: 'he has made himself easy to listen to', enc: 'belial', shrine: true },
    { name: 'THE SHAFT', sub: 'they built a way out and called it a way down', enc: 'mulciber' },
    { name: 'SIN AND DEATH AT THE GATES', sub: 'one holds the gate. one holds the key.', enc: 'sin_death' },
    { name: 'THE NINE DAYS', sub: 'they have not landed. they will never land.', extras: [{ pos: [4, 13], kind: 'sign', text: 'NINE DAYS FALLING. YOU HAVE BEEN HERE BEFORE.' }], wall: 'NINE DAYS. NINE NIGHTS. STILL FALLING.' },
    { name: 'THE THRONE', sub: 'better to reign here than serve above', enc: 'satan_enthroned', extras: [{ pos: [-5, 12], kind: 'npc', id: 'satan', speaker: 'SATAN', text: 'KNEEL AND I WILL GIVE YOU THE SECOND HALF OF YOUR HUNGER.' }] },
    { name: 'THE SECOND GENUFLECTION', sub: 'stand up. the floor remembers your knees.', shrine: true, gateRoom: 11 },
  ],
  3: [
    { name: 'OUTER STATION', sub: 'the fog has been expecting you', relief: true, extras: [{ pos: [4, 13], kind: 'sign', text: 'THE COMPANY OWNS THIS STATION. THE FOG OWNS THE COMPANY.' }] },
    { name: 'CHAIN GANG', sub: 'each man is the length of his neighbour', enc: 'manager' },
    { name: 'GROVE OF DEATH', sub: 'the grove does not want you. it has never wanted anyone.', shrine: true },
    { name: "THE QUARTERMASTER'S LEDGER", sub: 'every line is balanced in something that was alive', extras: [{ pos: [4, 13], kind: 'sign', text: 'THE LEDGER BALANCES. YOU DO NOT.' }] },
    { name: 'THE BOILER ROOM', sub: 'something in the pipes is still breathing', wall: 'THE PRESSURE IS A KIND OF PRAYER.' },
    { name: 'THE FOG BANK', sub: 'the path closes its teeth behind you', enc: 'jungles_throat' },
    { name: 'THE PILGRIM CAMP', sub: 'they carry a book and a rifle and no names', shrine: true },
    { name: 'THE RIVER BEND', sub: 'the water is going the wrong way', extras: [{ pos: [-4, 13], kind: 'sign', text: 'THE WATER IS GOING THE WRONG WAY. NOBODY SPEAKS OF IT.' }] },
    { name: "THE RUSSIAN'S HUT", sub: 'he knows the way and will not say it plainly', enc: 'russian' },
    { name: 'THE LONG REACH', sub: 'the river is longer going back', extras: [{ pos: [4, 13], kind: 'sign', text: 'YOU ARE CLOSER TO THE INNER STATION THAN YOU WERE YESTERDAY.' }] },
    { name: 'THE WHISPERING REEDS', sub: 'they are saying your name without vowels', extras: [{ pos: [4, 13], kind: 'sign', text: 'THEY ARE SAYING YOUR NAME WITHOUT VOWELS. YOU ALMOST ANSWER.' }] },
    { name: 'THE IVORY ROOM', sub: 'every wall is a tusk, and every tusk remembers the animal', enc: 'ivory_queen', shrine: true },
    { name: 'THE STOREHOUSE', sub: 'the shelves are full of things that were people', extras: [{ pos: [4, 13], kind: 'sign', text: 'EVERYTHING HERE WAS LABELLED ONCE. THE LABELS HAVE RUN.' }] },
    { name: 'THE HOUSE OF STICKS', sub: 'the house is made of what the forest dropped', extras: [{ pos: [4, 13], kind: 'sign', text: 'THE HOUSE IS MADE OF WHAT THE FOREST DROPPED. SO ARE YOU.' }] },
    { name: "KURTZ'S ROOM", sub: 'the horror has a voice, and it is almost yours', enc: 'kurtz' },
    { name: 'THE BED', sub: 'the bed is still warm. you were never in it.', shrine: true, gateRoom: 15 },
  ],
  4: [
    { name: 'THE BROKEN BARGAIN', sub: 'the paper is still wet where you signed', relief: true, extras: [{ pos: [4, 13], kind: 'sign', text: 'THE FINE PRINT IS IN A LANGUAGE YOU HAVE NOT LOST YET.' }] },
    { name: 'THE SLOPING ROAD', sub: 'every step down is cheaper than the last', enc: 'valentin' },
    { name: 'THE WHEAT FIELD', sub: 'the wheat moves although there is no wind', shrine: true, extras: [{ pos: [0, 13], kind: 'sign', text: 'THE WHEAT MOVES WITHOUT WIND. SOMETHING UNDER IT IS BREATHING.' }] },
    { name: "MEPHISTOPHELES' STUDY", sub: 'a chair is already pulled out for you', enc: 'mephistopheles', extras: [{ pos: [-5, 12], kind: 'npc', id: 'mephisto', speaker: 'MEPHISTOPHELES', text: 'SIT. WE HAVE THREE THINGS TO DISCUSS, AND YOU WILL LIKE THE FIRST ONE.' }] },
    { name: 'THE JUNIPER TREE ROOM', sub: "a child is singing in a voice that is not a child's", enc: 'juniper_child' },
    { name: 'THE DINNER TABLE', sub: 'the table is set for one more than there are chairs', enc: 'earth_spirit' },
    { name: 'THE JUNIPER TREE', sub: 'the tree is still growing. that is the trouble.', extras: [{ pos: [4, 9], kind: 'relief', id: 'juniper', text: 'THE TREE GIVES WITHOUT A CONTRACT. EAT.' }] },
    { name: 'THE WALPURGISNACHT', sub: 'the dancers have been dead for a long time and have not stopped', enc: 'gretchen', shrine: true },
    { name: 'THE BROKEN PEN', sub: 'something was written here, then unwritten', extras: [{ pos: [4, 13], kind: 'sign', text: 'SOMETHING WAS WRITTEN HERE, THEN UNWRITTEN. THE PEN IS STILL WARM.' }] },
    { name: 'THE COLD KITCHEN', sub: 'the fire is laid. the fire is not lit.', gateRoom: 8 },
  ],
  5: [
    { name: 'THE SHORE OF THE DREAM', sub: 'the water is warm and it knows your name', relief: true, san: 5, extras: [{ pos: [4, 13], kind: 'sign', text: 'THE WATER IS WARM AND IT KNOWS YOUR NAME.' }] },
    { name: 'THE SUNKEN STREET', sub: 'the street goes down on both sides', enc: 'brown_jenkin', san: 5 },
    { name: 'THE BODY OF THE GOD', sub: 'something enormous is breathing under the floor', enc: 'migo', san: 5 },
    { name: "THE DREAMER'S BED", sub: 'the bed is under the sea and the sea is under the bed', san: 10, extras: [{ pos: [4, 13], kind: 'sign', san: 10, once: true, id: 'V-4:mythos', text: 'A MYTHOS FRAGMENT: THE DREAMER DOES NOT DREAM THE WORLD. THE WORLD IS A POSITION HE TAKES IN HIS SLEEP. READING THIS COSTS YOU SOMETHING.' }] },
    { name: 'THE DROWNED CHOIR', sub: 'they are singing in a key that has no name', enc: 'dagon', san: 10 },
    { name: "THE HOUND'S LANE", sub: 'it has been sniffing since before you were born', enc: 'hound' },
    { name: 'THE LIBRARY OF LENGTH', sub: 'the books are longer inside than outside', shrine: true, extras: [{ pos: [-4, 13], kind: 'sign', san: 10, once: true, id: 'V-7:mythos_a', text: 'A MYTHOS FRAGMENT: BEFORE THE LIGHT THERE WAS A SOUND, AND THE SOUND WAS NOT A WORD, AND IT WAS PATIENT.' }, { pos: [4, 13], kind: 'sign', san: 10, once: true, id: 'V-7:mythos_b', text: 'A MYTHOS FRAGMENT: WHAT IS UNDER THE SEA IS NOT SLEEPING. IT IS LISTENING TO YOU READ.' }] },
    { name: 'THE CORAL STAIR', sub: 'each step is a rib', enc: 'shoggoth', san: 10 },
    { name: 'THE MARKET OF OBSIDIAN', sub: 'the merchant is wearing someone you trust', extras: [{ pos: [4, 13], kind: 'sign', text: 'THE MERCHANT IS WEARING SOMEONE YOU TRUST. HE WEARS THEM WELL.' }] },
    { name: 'THE WET CATHEDRAL', sub: 'the pews are full of water in the shape of people', san: 15, extras: [{ pos: [4, 13], kind: 'sign', text: 'THE PEWS ARE FULL OF WATER IN THE SHAPE OF PEOPLE. THEY ARE PRAYING TO YOU.' }] },
    { name: "R'LYEH RISING", sub: 'the angles are wrong and getting wronger', shrine: true, extras: [{ pos: [-4, 13], kind: 'sign', text: 'THE ANGLES ARE WRONG AND GETTING WRONGER. YOU ARE BEGINNING TO LIKE THEM.' }] },
    { name: "THE SLEEPER'S TURN", sub: 'it has turned over. the room tilted with it.', san: 10, extras: [{ pos: [4, 13], kind: 'sign', text: 'IT HAS TURNED OVER. THE ROOM TILTED WITH IT. YOU DID NOT FALL.' }] },
    { name: 'THE DREAMER WAKES', sub: 'the dreamer turns over', enc: 'cthulhu', san: 15 },
  ],
  6: [
    { name: 'THE GATES OF ANGBAND', sub: 'the werewolves kneel. it is the first time anything has knelt to you.', enc: 'werewolves', relief: true },
    { name: 'THE IRON HELM', sub: 'his dropped helmet, full of rainwater', extras: [{ pos: [4, 13], kind: 'sign', text: 'THE HELMET IS FULL OF RAINWATER. SOMETHING IS DRINKING FROM IT.' }] },
    { name: 'THE FORGE PITS', sub: 'something with a whip of fire is walking up the slag', enc: 'gothmog' },
    { name: 'THE CAGED SMITH', sub: 'he built the cage himself, to his own measure', extras: [{ pos: [4, 13], kind: 'sign', text: 'HE BUILT THE CAGE HIMSELF, TO HIS OWN MEASURE. HE IS STILL IN IT.' }] },
    { name: 'THE BLACK ANVIL', sub: 'the hammer is still falling. there is no hammer.', shrine: true },
    { name: 'THE WEB', sub: 'all the light is eaten. keep your hand on the wall.', enc: 'ungoliant' },
    { name: 'THE THRALL GALLERY', sub: 'they are making something in the shape of a crown', extras: [{ pos: [4, 13], kind: 'sign', text: 'THEY ARE MAKING SOMETHING IN THE SHAPE OF A CROWN. NOBODY HAS MEASURED A HEAD.' }] },
    { name: 'THE SILENT HALL', sub: 'even the fire holds its breath in here', extras: [{ pos: [4, 13], kind: 'sign', text: 'EVEN THE FIRE HOLDS ITS BREATH IN HERE.' }] },
    { name: 'THE PIT OF WORMS', sub: 'do not meet its eyes. it has already met yours.', enc: 'glaurung' },
    { name: 'THE IRON LIBRARY', sub: 'every book is a plate of metal and every word is a scar', shrine: true, extras: [{ pos: [-4, 13], kind: 'sign', text: 'EVERY BOOK IS A PLATE OF METAL. EVERY WORD IS A SCAR. ONE OF THEM IS YOUR NAME.' }] },
    { name: "CARCHAROTH'S CHAIN", sub: 'a Silmaril is burning in his throat', enc: 'carcharoth' },
    { name: 'THE COLD FORGE', sub: 'someone put the fire out with their hands', extras: [{ pos: [4, 13], kind: 'sign', text: 'SOMEONE PUT THE FIRE OUT WITH THEIR HANDS. THE HANDS ARE STILL HERE.' }] },
    { name: 'THE THRONE ROOM', sub: 'the crown never fitted him. it will fit you.', enc: 'morgoth' },
    { name: 'THE LIDLESS EYE', sub: 'you cannot hurt it here. you can only be seen.', enc: 'sauron' },
    { name: 'THE BROKEN CROWN', sub: 'he broke his own brow trying to make it fit', shrine: true, gateRoom: 14 },
  ],
  7: [
    { name: 'THE BLACK ROOM', sub: 'the clock is striking. the musicians have stopped.', relief: true, shrine: true, safe: true, extras: [{ pos: [0, 13], kind: 'sign', text: 'THE CLOCK IS STRIKING. THE MUSICIANS HAVE STOPPED. DO NOT JOIN THEM.' }] },
    { name: 'THE PURPLE ROOM', sub: 'something behind your eyes is asking you to lean', enc: 'imp_perverse' },
    { name: 'THE RED ROOM', sub: 'one eye. the left. it is sitting where you left it.', enc: 'black_cat' },
    { name: 'THE BLUE ROOM', sub: 'you can hear it through the floor. you can hear it through your ribs.', enc: 'telltale_heart' },
    { name: 'THE GREEN ROOM', sub: 'he is wearing a chain he never took off', enc: 'hop_frog', shrine: true },
    { name: 'THE ORANGE ROOM', sub: 'do not stand still. it only needs you to stop once.', extras: [{ pos: [4, 13], kind: 'sign', text: 'DO NOT STAND STILL. IT ONLY NEEDS YOU TO STOP ONCE.' }] },
    { name: 'THE WHITE ROOM', sub: 'the last door was always going to be white', enc: 'prospero', safe: true, extras: [{ pos: [-5, 12], kind: 'sign', id: 'iron_door', requires: 'circle7_r7', text: 'ONE MORE DOOR. KNOCK.' }] },
  ],
  8: [
    { name: 'THE PARVIS', sub: 'the crowd is looking up. the gargoyles are looking down.', relief: true, extras: [{ pos: [4, 13], kind: 'sign', text: 'THE CROWD IS LOOKING UP. THE GARGOYLES ARE LOOKING DOWN. ONE OF THEM IS LOOKING AT YOU.' }] },
    { name: 'THE WEST PORTAL', sub: 'the door is open. the hinge is warm.', shrine: true },
    { name: 'THE DARK AISLE', sub: 'he preaches to an empty nave about wanting', enc: 'jehan' },
    { name: 'THE NAVE', sub: 'the pews have been pushed back to make room for something', extras: [{ pos: [4, 13], kind: 'sign', text: 'THE PEWS HAVE BEEN PUSHED BACK TO MAKE ROOM FOR SOMETHING. IT IS NOT FINISHED ARRIVING.' }] },
    { name: 'THE ORGAN LOFT', sub: 'a goat is spelling names with wooden letters', enc: 'djali', shrine: true },
    { name: 'THE CHARNEL CRYPT', sub: 'the bones are stacked by size, and they are still being sorted', extras: [{ pos: [4, 13], kind: 'sign', text: 'THE BONES ARE STACKED BY SIZE. THEY ARE STILL BEING SORTED.' }] },
    { name: 'THE SOUTH TOWER', sub: 'they land, and the ledge seals', extras: [{ pos: [4, 13], kind: 'sign', text: 'THEY LAND, AND THE LEDGE SEALS. YOU HAVE ALREADY SEEN IT HAPPEN.' }] },
    { name: "THE KING'S GALLERY", sub: 'every king has the same face, and it is getting older', shrine: true, extras: [{ pos: [-4, 13], kind: 'sign', text: 'EVERY KING HAS THE SAME FACE. IT IS GETTING OLDER AS YOU WALK.' }] },
    { name: 'THE NORTH TOWER', sub: 'it can see everyone from here. it can see you from here.', enc: 'chimeras' },
    { name: 'THE NORTH STAIR', sub: 'the stair goes up on the way down', extras: [{ pos: [4, 13], kind: 'sign', text: 'THE STAIR GOES UP ON THE WAY DOWN. YOU HAVE BEEN CLIMBING FOR AN HOUR.' }] },
    { name: 'THE BELL', sub: 'the bell is the boss. the shadow is only holding the rope.', enc: 'quasimodo' },
    { name: 'THE PLATFORM', sub: 'he is holding her. the fall is already decided.', enc: 'frollo', shrine: true },
  ],
  9: [
    { name: 'THE WELL', sub: 'something enormous is lowering you on a rope of your own hunger', relief: true, w: 32, h: 40, base: 'ash', extras: [{ pos: [4, 14], kind: 'sign', text: 'SOMETHING ENORMOUS IS LOWERING YOU ON A ROPE OF YOUR OWN HUNGER.' }] },
    { name: 'COCYTUS', sub: 'the lake keeps everyone who refused to eat. their faces match your bite marks.', shrine: true, w: 44, h: 34, base: 'ash', extras: [{ pos: [4, 14], kind: 'sign', text: 'THE LAKE KEEPS EVERYONE WHO REFUSED TO EAT. THEIR FACES MATCH YOUR BITE MARKS.' }], paint: [{ kind: 'water', rect: { x: 0, y: 0, w: 5, h: 34 } }, { kind: 'water', rect: { x: 39, y: 0, w: 5, h: 34 } }] },
    { name: 'THE CENTRE', sub: 'he is half in the ice. the ice is winning, politely.', w: 32, h: 34, base: 'ash', extras: [{ pos: [0, 12], kind: 'npc', id: 'lucifer', speaker: 'LUCIFER', text: 'YOU CAME ALL THIS WAY. SIT DOWN. TALK TO ME.' }], paint: [{ kind: 'water', rect: { x: 0, y: 24, w: 32, h: 10 } }] },
  ],
};

interface Geom {
  key: string;
  circle: number;
  roman: string;
  index: number;
  n: number;
  seed: Seed;
  w: number;
  h: number;
  cx: number;
  sway: number;
  ey: number;
  flag: string;
  spawn: [number, number];
}

export function roomKey(circle: number, n: number): string {
  return `${ROMAN[circle]}-${n}`;
}

const GEOMS: Geom[] = [];
const GEOM_BY_KEY = new Map<string, Geom>();

for (let c = 2; c <= 9; c++) {
  const seeds = SEEDS[c];
  seeds.forEach((seed, i) => {
    const n = i + 1;
    const key = roomKey(c, n);
    const w = seed.w ?? 32 + ((c * 2 + i * 3) % 3) * 8;
    const h = seed.h ?? 32 + ((c + i) % 2) * 6;
    const cx = Math.floor(w / 2);
    const sway = SWAYS[(c * 2 + i * 3) % SWAYS.length];
    const ey = Math.max(8, Math.floor(h * 0.4));
    const g: Geom = {
      key,
      circle: c,
      roman: ROMAN[c],
      index: i,
      n,
      seed,
      w,
      h,
      cx,
      sway,
      ey,
      flag: `circle${c}_r${n}`,
      spawn: [cx, h - 4],
    };
    GEOMS.push(g);
    GEOM_BY_KEY.set(key, g);
  });
}

function hashKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function nextKeyOf(g: Geom): string | null {
  const seeds = SEEDS[g.circle];
  if (g.index + 1 < seeds.length) return roomKey(g.circle, g.n + 1);
  if (g.circle < 9) return roomKey(g.circle + 1, 1);
  return null;
}

function buildRoom(g: Geom): RoomSpec {
  const { seed, circle, w, h, cx, sway, ey, n, key } = g;
  const hash = hashKey(key);
  const rng = new Rng(hash);
  const scatterTheme = THEME_SCATTER[circle];

  // ---- auto side pools (never touch the road; road carving also overwrites tiles) ----
  const paint = [...(seed.paint ?? [])];
  if (!seed.paint && scatterTheme.paints.length) {
    for (let k = 0; k < 2; k++) {
      const kind = scatterTheme.paints[rng.int(scatterTheme.paints.length)];
      const pw = 4 + rng.int(4);
      const ph = 6 + rng.int(6);
      const side = rng.int(2);
      const x = side === 0 ? 1 : w - 1 - pw;
      const y = 5 + rng.int(Math.max(1, h - 12 - ph));
      paint.push({ kind, rect: { x, y, w: pw, h: ph } });
    }
  }

  // ---- scatter ----
  const scatter: ScatterSpec[] = [
    {
      ids: scatterTheme.ground,
      count: 10 + (n % 3) * 2,
      spacing: 3,
      seed: (hash ^ 0x1111) >>> 0,
      area: { x: 1, y: 1, w: w - 2, h: h - 2 },
    },
    {
      ids: scatterTheme.dense,
      count: 7,
      spacing: 4,
      seed: (hash ^ 0x2222) >>> 0,
      area: { x: 1, y: 2, w: w - 2, h: h - 6 },
    },
    {
      ids: scatterTheme.cluster,
      count: 4,
      spacing: 5,
      seed: (hash ^ 0x3333) >>> 0,
      area: { x: 2, y: 2, w: w - 4, h: Math.max(6, Math.floor(h * 0.35)) },
    },
    {
      ids: scatterTheme.ground,
      count: 8,
      spacing: 2,
      seed: (hash ^ 0x4444) >>> 0,
    },
  ];

  // ---- interactables ----
  const interactables: Interactable[] = [];
  if (seed.relief) {
    interactables.push({
      x: Math.max(2, Math.min(w - 3, cx - 4)),
      y: h - 8,
      kind: 'relief',
      id: `relief:${key}`,
      text: 'THE ONE WARM PLACE IN THIS CIRCLE. YOU EAT WITHOUT REMEMBERING HOW.',
    });
  }
  if (seed.shrine) {
    interactables.push({
      x: Math.max(2, Math.min(w - 3, cx + 4)),
      y: h - 8,
      kind: 'shrine',
      id: `${key}:shrine`,
    });
  }
  for (const e of seed.extras ?? []) {
    const { pos, kind, ...rest } = e;
    interactables.push({
      x: Math.max(2, Math.min(w - 3, cx + pos[0])),
      y: Math.max(3, Math.min(h - 3, h - pos[1])),
      kind: kind ?? 'sign',
      ...rest,
    });
  }

  // ---- encounters ----
  const encounters = seed.enc
    ? [
        {
          x: cx + sway,
          y: ey,
          radius: 3,
          encounter: `enc_${seed.enc}`,
          flag: g.flag,
          blocking: true,
        },
      ]
    : undefined;

  // ---- exits ----
  const exits: RoomSpec['exits'] = [];
  const nextKey = nextKeyOf(g);
  if (nextKey) {
    const next = GEOM_BY_KEY.get(nextKey)!;
    let gate: string | undefined;
    if (seed.enc) gate = g.flag;
    else if (seed.gateRoom) gate = `circle${circle}_r${seed.gateRoom}`;
    exits.push({
      x: cx - 1,
      y: 1,
      w: 3,
      h: 2,
      to: nextKey,
      at: next.spawn,
      gate,
    });
  }
  if (g.index > 0) {
    const prev = GEOM_BY_KEY.get(roomKey(circle, n - 1))!;
    exits.push({
      x: cx - 1,
      y: h - 2,
      w: 3,
      h: 2,
      to: prev.key,
      at: prev.spawn,
    });
  }

  return {
    id: key,
    circle,
    name: seed.name,
    subtitle: seed.sub,
    w,
    h,
    seed: hash,
    base: seed.base ?? (n % 3 === 1 ? 'mud' : n % 3 === 2 ? 'ash' : 'gravel'),
    paint: paint.length ? paint : undefined,
    roads: [
      {
        points: [
          [cx, h - 2],
          [cx + sway, h - 6],
          [cx + sway, ey],
          [cx, 3],
        ],
        width: 3.2,
      },
    ],
    scatter,
    exits,
    spawn: g.spawn,
    ambient: circle === 5 || circle === 8 ? 'wind' : 'none',
    wallText: seed.wall,
    interactables: interactables.length ? interactables : undefined,
    encounters,
    sanCost: seed.san,
    safe: seed.safe,
  };
}

export const CIRCLES_II_IX: RoomSpec[] = GEOMS.map(buildRoom);

/** All room ids of a circle in forward order. */
export function circleRoomIds(circle: number): string[] {
  return GEOMS.filter((g) => g.circle === circle).map((g) => g.key);
}

/** Spawn tile for each room, used by tests and transition helpers. */
export const ROOM_SPAWNS: Record<string, [number, number]> = Object.fromEntries(
  GEOMS.map((g) => [g.key, g.spawn]),
);
