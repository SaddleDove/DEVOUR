/**
 * Run state and the save file.
 *
 * Two fields must never be aliased: BLOOD and STARVE. ASSIMILATION is monotonic and
 * `assimilationLocked` is write-once. The save-slot display name is derived from the
 * parts record, never stored as a key, so taking VOICE erases it everywhere at once
 * (docs/00 §5, docs/10 §3.3).
 */

import balance from '../../assets/data/balance.json';
import type { Slot } from './types';
import { PART_BY_ID, type PartDef, type Revoke } from '../content/data/parts';
import { DEMON_BY_ID } from '../content/data/demons';
import { ROOMS } from '../content/rooms';

export const BAL = balance as typeof balance;

export type Stage = 0 | 1 | 2 | 3 | 4;
export const STAGE_NAMES = ['MAN', 'EATER', 'BEAST', 'WRAITH', 'ABYSS'] as const;

export interface CorpseMarker {
  demonId: string;
  room: string;
  x: number;
  y: number;
}

export interface SaveState {
  version: 1;
  slot: number;
  /** Stable id of this lineage, so ABANDON only clears the autosave it belongs to. */
  runId?: string;
  /** Manual slot the player picked at the title; kept across autosaves. */
  homeSlot?: number;
  circle: number;
  room: string;
  x: number;
  y: number;
  assimilation: number;
  assimilationLocked: boolean;
  parts: string[];
  partOrder: string[];
  blood: number;
  starve: number;
  san: number;
  flags: Record<string, boolean>;
  counters: { self: number; debt: number; devours: number; refusals: number; doors?: number };
  memoryChain: Record<string, number>;
  shrinesConsumed: string[];
  corpses: CorpseMarker[];
  answered: number;
  playTime: number;
  checksum: string;
}

export interface NewRunOptions {
  slot: number;
  /** New Game+ keeps the lineage's assimilation — it is never reset. */
  assimilated?: number;
  locked?: boolean;
}

export function newSave(o: NewRunOptions): SaveState {
  return {
    version: 1,
    slot: o.slot,
    runId: `r${Date.now().toString(36)}${Math.floor(Math.random() * 0x7fffffff).toString(36)}`,
    homeSlot: o.slot >= 0 && o.slot <= 2 ? o.slot : undefined,
    circle: 1,
    room: 'I-1',
    x: 20,
    y: 36,
    assimilation: o.assimilated ?? 0,
    assimilationLocked: o.locked ?? false,
    parts: [],
    partOrder: [],
    blood: BAL.bloodMax,
    starve: BAL.starveMax,
    san: BAL.sanMax,
    flags: {},
    counters: { self: 0, debt: 0, devours: 0, refusals: 0, doors: 0 },
    memoryChain: {},
    shrinesConsumed: [],
    corpses: [],
    answered: 0,
    playTime: 0,
    checksum: '',
  };
}

export class Run {
  readonly save: SaveState;

  constructor(save: SaveState) {
    this.save = save;
  }

  /* ---------------- derived identity ---------------- */

  get hasVoice(): boolean {
    return this.save.parts.some((p) => PART_BY_ID.get(p)?.slot === 'voice');
  }

  /** The only name the world is allowed to show. Derived, never a key. */
  get displayName(): string {
    return this.hasVoice ? '——' : 'THE NAMELESS';
  }

  get stage(): Stage {
    const n = this.save.assimilation;
    const t = BAL.assimilationThresholds;
    if (n >= t[3]) return 4;
    if (n >= t[2]) return 3;
    if (n >= t[1]) return 2;
    if (n >= t[0]) return 1;
    return 0;
  }

  get stageName(): string {
    return STAGE_NAMES[this.stage];
  }

  /* ---------------- parts ---------------- */

  partInSlot(slot: Slot): PartDef | undefined {
    for (const id of this.save.parts) {
      const p = PART_BY_ID.get(id);
      if (p && p.slot === slot) return p;
    }
    return undefined;
  }

  parts(): PartDef[] {
    return this.save.parts.map((id) => PART_BY_ID.get(id)).filter((p): p is PartDef => !!p);
  }

  /** Stomach slots used by organs; a belly part expands capacity. */
  get stomachUsed(): number {
    return this.parts().reduce((n, p) => n + p.stomachSlots, 0);
  }

  get stomachCapacity(): number {
    // Base 3 + a belly's 5 = 8, exactly enough for one organ in every cavity including a
    // two-slot heart even under the all-devour route once the belly is taken.
    return BAL.stomachSlots + (this.partInSlot('belly') ? BAL.bellyBonusSlots : 0);
  }

  /** Every slot has been taken at least once (true-ending prerequisite). */
  get sevenParts(): boolean {
    return (['eye', 'throat', 'hand', 'wing', 'heart', 'belly', 'voice'] as Slot[]).every(
      (s) => this.save.flags[`seen_${s}`],
    );
  }

  get overfull(): boolean {
    return this.stomachUsed > this.stomachCapacity;
  }

  /**
   * The body rejects what it cannot hold: the most recently taken organ comes back up.
   * Assimilation and the counters do not go down — what was eaten was still eaten.
   */
  vomit(): PartDef | null {
    for (let i = this.save.parts.length - 1; i >= 0; i--) {
      const part = PART_BY_ID.get(this.save.parts[i]);
      if (!part || part.stomachSlots <= 0) continue;
      this.save.parts.splice(i, 1);
      // Remove the bite record that belongs to THIS organ, not simply the last one. The
      // two lists can drift apart after an overwrite, and a blind pop moved every wound
      // on the body one slot along.
      for (let k = this.save.partOrder.length - 1; k >= 0; k--) {
        if (this.save.partOrder[k].endsWith(`:${part.slot}`)) {
          this.save.partOrder.splice(k, 1);
          break;
        }
      }
      return part;
    }
    return null;
  }

  revokes(): Set<Revoke> {
    const set = new Set<Revoke>();
    for (const p of this.parts()) for (const r of p.revokes) set.add(r);
    return set;
  }

  has(revoke: Revoke): boolean {
    return this.parts().some((p) => p.revokes.includes(revoke));
  }

  /** Devouring is permanent and monotonic. There is deliberately no remove function —
   *  with one exception: the body can reject an organ it never had room for. */
  devour(partId: string, demonId: string): PartDef {
    const part = PART_BY_ID.get(partId);
    if (!part) throw new Error(`unknown part ${partId}`);
    const existing = this.partInSlot(part.slot);
    if (existing) {
      // Overwrite, never empty: the old organ is replaced by the new one. The bite order
      // has to be rewritten too, or it keeps pointing at the organ that is no longer
      // there and the wounds drift onto the wrong part of the body.
      this.save.parts = this.save.parts.filter((id) => id !== existing.id);
      const at = this.save.partOrder.findIndex((entry) => entry.endsWith(`:${part.slot}`));
      if (at >= 0) this.save.partOrder[at] = `${demonId}:${part.slot}`;
      else this.save.partOrder.push(`${demonId}:${part.slot}`);
    } else {
      this.save.partOrder.push(`${demonId}:${part.slot}`);
    }
    this.save.parts.push(partId);
    this.save.assimilation += 1;
    this.save.counters.devours += 1;
    // DEBT is what the body owes for being fed; SELF is what it paid to stay its own.
    this.save.counters.debt += 1;
    // A demon's own starveReward is the floor of what the meal is worth; the slot formula
    // covers records without one (story organs, Mephisto's second heart).
    const meal =
      BAL.devourRefillBase + BAL.devourRefillPerSlot * part.stomachSlots;
    const reward = DEMON_BY_ID.get(demonId)?.starveReward ?? 0;
    this.save.starve = Math.min(BAL.starveMax, this.save.starve + Math.max(meal, reward));
    this.save.blood = Math.min(BAL.bloodMax, this.save.blood + BAL.devourBloodRefill);
    if (part.memoryFragment) {
      const key = demonId;
      this.save.memoryChain[key] = 1;
    }
    // Full-game prerequisites. Slots seen, canonical hint and iron heart are flags so
    // old saves (which lack any new top-level fields) keep their checksum.
    this.save.flags[`seen_${part.slot}`] = true;
    if (this.sevenParts) this.save.flags.seven_parts = true;
    if (demonId === 'morgoth' && part.slot === 'heart') this.save.flags.heart_iron = true;
    return part;
  }

  /** Prospero's iron door counter (Circle VII ending MASQUE). */
  get ironDoors(): number {
    return this.save.counters.doors ?? 0;
  }

  addIronDoor(): number {
    this.save.counters.doors = (this.save.counters.doors ?? 0) + 1;
    return this.save.counters.doors;
  }

  refuseDevour(demonId: string, room: string, x: number, y: number): void {
    this.save.counters.refusals += 1;
    this.save.counters.self += 1;
    this.save.corpses.push({ demonId, room, x, y });
    this.addStarve(-BAL.refuseStarveCost);
  }

  /* ---------------- meters ---------------- */

  addStarve(delta: number): void {
    this.save.starve = Math.max(0, Math.min(BAL.starveMax, this.save.starve + delta));
  }

  addBlood(delta: number): void {
    this.save.blood = Math.max(0, Math.min(BAL.bloodMax, this.save.blood + delta));
  }

  get starving(): boolean {
    return this.save.starve <= 0;
  }

  get dead(): boolean {
    return this.save.blood <= 0;
  }

  get canRead(): boolean {
    return !this.has('read_text');
  }

  get canSpeak(): boolean {
    return !this.has('speak');
  }
}

/* ------------------------------------------------------------------------- */
/* Save IO. Checksum is a content hash so a hand-edited slot is detectably    */
/* corrupt; it is not a security measure and does not pretend to be one.      */
/* ------------------------------------------------------------------------- */

function checksumOf(save: SaveState): string {
  const body = { ...save, checksum: '' };
  const text = JSON.stringify(body);
  let h1 = 0x811c9dc5;
  let h2 = 0x1000193;
  for (let i = 0; i < text.length; i++) {
    h1 = Math.imul(h1 ^ text.charCodeAt(i), 16777619) >>> 0;
    h2 = (Math.imul(h2 + text.charCodeAt(i), 2654435761) ^ (h2 >>> 13)) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

const KEY_PREFIX = 'devour.slot.';

export interface SlotInfo {
  slot: number;
  exists: boolean;
  save?: SaveState;
  corrupt?: boolean;
  run?: Run;
}

export function writeSave(save: SaveState): void {
  save.checksum = checksumOf(save);
  localStorage.setItem(KEY_PREFIX + save.slot, JSON.stringify(save));
}

export function readSlot(slot: number): SlotInfo {
  const raw = localStorage.getItem(KEY_PREFIX + slot);
  if (!raw) return { slot, exists: false };
  try {
    const save = JSON.parse(raw) as SaveState;
    const valid = save.checksum === checksumOf(save);
    return { slot, exists: true, save, corrupt: !valid, run: valid ? new Run(save) : undefined };
  } catch {
    return { slot, exists: true, corrupt: true };
  }
}

export function listSlots(): SlotInfo[] {
  return [0, 1, 2].map((s) => readSlot(s));
}

export function clearSlot(slot: number): void {
  localStorage.removeItem(KEY_PREFIX + slot);
}

/** Autosave lives in its own slot so a manual slot is never overwritten silently. */
export const AUTOSAVE_SLOT = 9;

export function autosave(run: Run): void {
  const snap: SaveState = {
    ...run.save,
    slot: AUTOSAVE_SLOT,
    homeSlot: run.save.homeSlot ?? (run.save.slot >= 0 && run.save.slot <= 2 ? run.save.slot : undefined),
    checksum: '',
  };
  writeSave(snap);
}

/** Human-readable summary for the slot list. Name is derived; it may be gone. */
export function slotLabel(info: SlotInfo): string {
  if (!info.exists) return 'EMPTY';
  if (info.corrupt || !info.save) return 'UNREADABLE';
  const run = new Run(info.save);
  const where = ROOMS[info.save.room]?.name ?? info.save.room;
  return `${run.displayName}  ${run.stageName}  ${where}${info.slot === AUTOSAVE_SLOT ? '  (AUTO)' : ''}`;
}
