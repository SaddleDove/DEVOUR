/**
 * The assembled demon art table. Circle I sprites and the later-Circle roster both live
 * in roster.ts (the Circle I records there replaced the old in-file versions); this
 * module only keeps the historical import path used by the scenes and tools.
 */

import type { Sprite } from '../../render/surface';
import { ROSTER_SPRITES } from './roster';

export const DEVOUR_SPRITES: Record<string, Sprite[]> = { ...ROSTER_SPRITES };
