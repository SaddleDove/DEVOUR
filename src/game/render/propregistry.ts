/**
 * Prop registry: how each authored prop behaves in the world (footprint, shadow,
 * and how a tree gets its own shape from its own seed).
 */

import type { Sprite } from '../../render/surface';
import {
  ARCH,
  BENCH,
  BONES,
  CHAIN_POST,
  HEADSTONE_CROSS,
  HEADSTONE_LEAN,
  HEADSTONE_ROUND,
  HAND_GROUND,
  SKULL,
  SPEAR,
  STUMP,
  deadTree,
  BRAZIER,
  OBELISK,
  REED,
  TENTACLE,
  JUNIPER,
  MASK,
  COLUMN,
  BELL,
  GARGOYLE,
  CRYSTAL,
  BERRY_BUSH,
} from '../../content/art/props';
import type { PropId } from '../types';

export interface PropDef {
  sprite(seed: number): Sprite;
  /** Tiles blocked by the prop's footprint. */
  blocks: boolean;
  shadow: number;
}

const fixed = (spr: Sprite): ((seed: number) => Sprite) => () => spr;

const TREE_CACHE = new Map<number, Sprite>();
const tree = (big: boolean) => (seed: number): Sprite => {
  const key = (big ? 1000 : 0) + (seed % 997);
  let spr = TREE_CACHE.get(key);
  if (!spr) {
    spr = big ? deadTree(seed, 54, 82) : deadTree(seed, 32, 46);    TREE_CACHE.set(key, spr);
  }
  return spr;
};

export const PROPS: Record<PropId, PropDef> = {
  headstone_round: { sprite: fixed(HEADSTONE_ROUND), blocks: true, shadow: 10 },
  headstone_cross: { sprite: fixed(HEADSTONE_CROSS), blocks: true, shadow: 9 },
  headstone_lean: { sprite: fixed(HEADSTONE_LEAN), blocks: true, shadow: 10 },
  skull: { sprite: fixed(SKULL), blocks: false, shadow: 6 },
  bones: { sprite: fixed(BONES), blocks: false, shadow: 8 },
  spear: { sprite: fixed(SPEAR), blocks: false, shadow: 4 },
  chain_post: { sprite: fixed(CHAIN_POST), blocks: true, shadow: 8 },
  bench: { sprite: fixed(BENCH), blocks: true, shadow: 12 },
  tree: { sprite: tree(true), blocks: true, shadow: 0 },
  tree_small: { sprite: tree(false), blocks: true, shadow: 0 },
  stump: { sprite: fixed(STUMP), blocks: true, shadow: 8 },
  hand_ground: { sprite: fixed(HAND_GROUND), blocks: false, shadow: 9 },
  arch: { sprite: fixed(ARCH), blocks: true, shadow: 0 },
  brazier: { sprite: fixed(BRAZIER), blocks: true, shadow: 10 },
  obelisk: { sprite: fixed(OBELISK), blocks: true, shadow: 12 },
  reed: { sprite: fixed(REED), blocks: false, shadow: 5 },
  tentacle: { sprite: fixed(TENTACLE), blocks: true, shadow: 12 },
  juniper: { sprite: fixed(JUNIPER), blocks: true, shadow: 12 },
  mask: { sprite: fixed(MASK), blocks: false, shadow: 7 },
  column: { sprite: fixed(COLUMN), blocks: true, shadow: 14 },
  bell: { sprite: fixed(BELL), blocks: true, shadow: 14 },
  gargoyle: { sprite: fixed(GARGOYLE), blocks: true, shadow: 10 },
  crystal: { sprite: fixed(CRYSTAL), blocks: true, shadow: 10 },
  berry_bush: { sprite: fixed(BERRY_BUSH), blocks: false, shadow: 8 },
};
