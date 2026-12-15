/**
 * World data types. Rooms are authored as layout scripts (terrain paint, road
 * waypoints, scatter rules, landmark props), not as thousand-line ASCII maps — the
 * script stays editable and the filler stays varied.
 */

export type TerrainKind = 'ash' | 'path' | 'mud' | 'gravel' | 'water' | 'tar' | 'void';

export type PropId =
  | 'headstone_round'
  | 'headstone_cross'
  | 'headstone_lean'
  | 'skull'
  | 'bones'
  | 'spear'
  | 'chain_post'
  | 'bench'
  | 'tree'
  | 'tree_small'
  | 'stump'
  | 'hand_ground'
  | 'arch'
  | 'brazier'
  | 'obelisk'
  | 'reed'
  | 'tentacle'
  | 'juniper'
  | 'mask'
  | 'column'
  | 'bell'
  | 'gargoyle'
  | 'crystal'
  | 'berry_bush';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PropSpec {
  id: PropId;
  x: number;
  y: number;
  flip?: boolean;
  seed?: number;
  /** Landmark props never appear from scatter. */
  solid?: boolean;
}

export interface PropInstance {
  id: PropId;
  x: number;
  y: number;
  flip: boolean;
}

export interface ScatterSpec {
  ids: PropId[];
  count: number;
  area?: Rect;
  /** Minimum tile distance between two scatter props. */
  spacing?: number;
  seed?: number;
}

export interface ExitSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  to: string;
  /** Where the player appears in the target room, and which way they face. */
  at: [number, number];
  label?: string;
  /** Refuse passage until this predicate holds. */
  gate?: string;
}

export interface Interactable {
  x: number;
  y: number;
  radius?: number;
  kind: 'text' | 'gate' | 'shrine' | 'npc' | 'sign' | 'relief';
  id?: string;
  text?: string;
  speaker?: string;
  /** Only shown once `flag` is set (or, with `unless`, only while it is not). */
  requires?: string;
  unless?: string;
  /** SAN cost of examining this once (Circle V texts). */
  san?: number;
  /** Fire once and remember it in the save flags. */
  once?: boolean;
}

export interface EncounterZone {
  x: number;
  y: number;
  radius: number;
  encounter: string;
  flag: string;
  /** Blocks the player: the zone cannot be walked past until resolved. */
  blocking?: boolean;
}

export interface RoomSpec {
  id: string;
  circle: number;
  name: string;
  /** Shown once, fading, when the player enters. */
  subtitle?: string;
  w: number;
  h: number;
  seed: number;
  base: TerrainKind;
  paint?: Array<{ kind: TerrainKind; rect: Rect }>;
  /** Carved road through the room, width in tiles. */
  roads?: Array<{ points: Array<[number, number]>; width: number }>;
  scatter?: ScatterSpec[];
  props?: PropSpec[];
  exits?: ExitSpec[];
  spawn: [number, number];
  /** Ambient behaviour hooks. */
  ambient?: 'crowd' | 'rain' | 'wind' | 'none';
  wallText?: string;
  interactables?: Interactable[];
  encounters?: EncounterZone[];
  /** Souls milling about in the vestibule; they are not interactable. */
  crowd?: number;
  /** SAN lost the first time this room is entered (Circle V). */
  sanCost?: number;
  /** Standing still is safe here (Circle VII's two safe rooms). */
  safe?: boolean;
}

export type Slot = 'eye' | 'throat' | 'hand' | 'wing' | 'heart' | 'belly' | 'voice';
