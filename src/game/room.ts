/** Room runtime: turns a layout script into tiles, props and collision. */

import { Rng } from '../core/rng';
import type { PropInstance, RoomSpec, TerrainKind } from './types';
import type { Sprite } from '../render/surface';
import { PROPS } from './render/propregistry';

export interface PropInstanceFull extends PropInstance {
  sprite: Sprite;
  blocks: boolean;
  shadow: number;
}

export class Room {
  readonly spec: RoomSpec;
  readonly w: number;
  readonly h: number;
  readonly tiles: TerrainKind[];
  /** Per-tile road coverage 0..1, used to dither the road into the plain. */
  readonly roadness: Float32Array;
  /** Per-pixel road coverage at world resolution (0..255), for soft road edges. */
  readonly roadMask: Uint8Array;
  readonly props: PropInstanceFull[] = [];
  private readonly blockedTiles: Uint8Array;

  constructor(spec: RoomSpec) {
    this.spec = spec;
    this.w = spec.w;
    this.h = spec.h;
    this.tiles = new Array(spec.w * spec.h).fill(spec.base);
    this.roadness = new Float32Array(spec.w * spec.h);
    this.roadMask = new Uint8Array(spec.w * 16 * spec.h * 16);
    this.blockedTiles = new Uint8Array(spec.w * spec.h);

    for (const p of spec.paint ?? []) {
      for (let y = p.rect.y; y < p.rect.y + p.rect.h; y++) {
        for (let x = p.rect.x; x < p.rect.x + p.rect.w; x++) {
          if (x < 0 || y < 0 || x >= this.w || y >= this.h) continue;
          this.tiles[y * this.w + x] = p.kind;
        }
      }
    }

    for (const road of spec.roads ?? []) this.carveRoad(road.points, road.width, spec.seed);

    const rng = new Rng(spec.seed ^ 0x5bf03635);

    // Doors and arrival tiles are reserved. Scattering a headstone on the tile the
    // player enters by is not a difficulty curve, it is a trap.
    const reserved = new Uint8Array(this.w * this.h);
    const reserve = (x: number, y: number): void => {
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const rx = x + ox;
          const ry = y + oy;
          if (rx < 0 || ry < 0 || rx >= this.w || ry >= this.h) continue;
          reserved[ry * this.w + rx] = 1;
        }
      }
    };
    for (const exit of spec.exits ?? []) {
      for (let y = exit.y; y < exit.y + exit.h; y++) {
        for (let x = exit.x; x < exit.x + exit.w; x++) reserve(x, y);
      }
    }
    for (const it of spec.interactables ?? []) reserve(it.x, it.y);

    for (const sc of spec.scatter ?? []) {
      const area = sc.area ?? { x: 1, y: 1, w: this.w - 2, h: this.h - 2 };
      const r = new Rng(sc.seed ?? rng.int(1 << 30));
      const taken: Array<[number, number]> = [];
      let guard = 0;
      let placed = 0;
      while (placed < sc.count && guard++ < sc.count * 80) {
        const x = area.x + r.int(area.w);
        const y = area.y + r.int(area.h);
        const kind = this.terrainAt(x, y);
        if (kind === 'water' || kind === 'tar' || kind === 'void' || kind === 'path') continue;
        if (this.blockedTiles[y * this.w + x]) continue;
        if (reserved[y * this.w + x]) continue;
        // Never put a solid prop in the road: the way forward has to stay a way.
        if ((this.roadness[y * this.w + x] ?? 0) > 0.3) continue;
        const spacing = sc.spacing ?? 2;
        if (taken.some(([tx, ty]) => Math.abs(tx - x) < spacing && Math.abs(ty - y) < spacing)) {
          continue;
        }
        taken.push([x, y]);
        this.addProp(r.pick(sc.ids), x, y, r.next() > 0.5, r.int(1 << 20));
        placed++;
      }
    }

    for (const p of spec.props ?? []) this.addProp(p.id, p.x, p.y, p.flip ?? false, p.seed ?? 0);
  }

  private carveRoad(points: Array<[number, number]>, width: number, seed: number): void {
    const rng = new Rng(seed ^ 0x9e3779b9);
    const PW = this.w * 16;
    const PH = this.h * 16;
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 4;
      for (let s = 0; s <= steps; s++) {
        const t = steps === 0 ? 0 : s / steps;
        const cx = (x0 + (x1 - x0) * t) * 16 + 8 + (rng.next() - 0.5) * 10;
        const cy = (y0 + (y1 - y0) * t) * 16 + 8 + (rng.next() - 0.5) * 10;
        const rad = (width / 2) * 16 + (rng.next() - 0.5) * 6;

        for (let py = Math.floor(cy - rad); py <= Math.ceil(cy + rad); py++) {
          if (py < 0 || py >= PH) continue;
          for (let px = Math.floor(cx - rad); px <= Math.ceil(cx + rad); px++) {
            if (px < 0 || px >= PW) continue;
            const d = Math.hypot(px + 0.5 - cx, py + 0.5 - cy);
            const edge = rad - d;
            if (edge <= 0) continue;
            const i2 = py * PW + px;
            const cover = Math.min(255, Math.round((edge / 2.2) * 255));
            if (cover > this.roadMask[i2]) this.roadMask[i2] = cover;
            const idx = (py >> 4) * this.w + (px >> 4);
            this.tiles[idx] = 'ash';
            this.roadness[idx] = Math.max(this.roadness[idx], cover / 255);
          }
        }
      }
    }
  }

  private addProp(id: PropInstance['id'], x: number, y: number, flip: boolean, seed: number): void {
    const def = PROPS[id];
    if (!def) return;
    this.props.push({
      id,
      x,
      y,
      flip,
      sprite: def.sprite(seed),
      blocks: def.blocks,
      shadow: def.shadow,
    });
    if (def.blocks) {
      if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.blockedTiles[y * this.w + x] = 1;
    }
  }

  terrainAt(x: number, y: number): TerrainKind {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 'void';
    return this.tiles[y * this.w + x];
  }

  isBlocked(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return true;
    const idx = y * this.w + x;
    if (this.blockedTiles[idx]) return true;
    const kind = this.tiles[idx];
    return kind === 'water' || kind === 'tar' || kind === 'void';
  }
}
