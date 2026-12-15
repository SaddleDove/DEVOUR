/**
 * Room renderer. Terrain, then everything that stands on it sorted by its footing,
 * then mist. All of it is pre-baked pixel sprites blitted through the palette LUT.
 */

import type { Lut, Sprite } from '../../render/surface';
import { Surface, ditherOn, bayer } from '../../render/surface';
import type { Room } from '../room';
import { TerrainBaker, pathPixel } from '../../content/art/terrain';
import { drawMist } from './mist';
import { themeFor, themeLut } from '../../content/themes';

export interface Drawable {
  sprite: Sprite;
  /** World tile position; the sprite's bottom is centred on the tile. */
  x: number;
  y: number;
  flip?: boolean;
  /** Contact shadow width in pixels, 0 = none. */
  shadow?: number;
}

interface Sortable {
  sprite: Sprite;
  px: number;
  py: number;
  flip: boolean;
  sortY: number;
  shadow: number;
  order: number;
}

function shadowEllipse(surface: Surface, cx: number, cy: number, width: number, lut: Lut): void {
  const rx = width / 2;
  const ry = Math.max(1, width / 9);
  for (let y = Math.floor(-ry); y <= ry; y++) {
    for (let x = Math.floor(-rx); x <= rx; x++) {
      const d = Math.hypot(x / rx, y / ry);
      if (d > 1) continue;
      const density = (1 - d) * 0.55;
      const px = Math.round(cx + x);
      const py = Math.round(cy + y);
      if (px < 0 || py < 0 || px >= surface.w || py >= surface.h) continue;
      if (!ditherOn(px, py, density)) continue;
      surface.px(px, py, lut[d < 0.55 ? 1 : 2]);
    }
  }
}

/**
 * The one light in Circle I is whatever the walker is carrying. A pool of lifted ash
 * around the feet puts the figure inside the frame instead of pasted on it; without
 * it every room is uniformly lit and reads as a map.
 */
function lightPool(surface: Surface, cx: number, cy: number, lut: Lut): void {
  // A patch, not a lantern. A wide pool under the walker turned the plain into a lit
  // stage and the figure into a spotlight performer; at 46x29 the ellipse was the
  // brightest thing in the room. This barely lifts the ash under the hem.
  const rx = 19;
  const ry = 10;
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      const d = Math.hypot(x / rx, y / ry);
      if (d >= 1) continue;
      const px = cx + x;
      const py = cy + y;
      if (px < 0 || py < 0 || px >= surface.w || py >= surface.h) continue;
      const fall = (1 - d) * (1 - d);
      const density = fall * 0.16;
      if (!ditherOn(px, py, density)) continue;
      surface.px(px, py, lut[3]);
    }
  }
}

export class RoomView {
  readonly baker: TerrainBaker;
  readonly room: Room;
  /** Circle palette for every pixel of the world (terrain, props, actors, mist). */
  readonly wlut: Lut;
  readonly theme = themeFor(1);
  private roadTone: Uint8Array | null = null;

  constructor(room: Room) {
    this.room = room;
    this.baker = new TerrainBaker(room.spec.seed);
    this.theme = themeFor(room.spec.circle);
    this.wlut = themeLut(room.spec.circle);
  }

  private buildRoadTone(): void {
    const worldW = this.room.w * 16;
    const worldH = this.room.h * 16;
    const tex = new Uint8Array(worldW * worldH);
    for (let wy = 0; wy < worldH; wy++) {
      for (let wx = 0; wx < worldW; wx++) {
        const i = wy * worldW + wx;
        if (this.room.roadMask[i]) tex[i] = pathPixel(this.room.spec.seed, wx, wy);
      }
    }
    this.roadTone = tex;
  }

  private tileSprite(tx: number, ty: number, time: number): Sprite {
    const kind = this.room.terrainAt(tx, ty);
    let frame = 0;
    if (kind === 'water') frame = Math.floor(time * 2.2) % 4;
    else if (kind === 'tar') frame = Math.floor(time * 1.1) % 4;
    const blend =
      tx >= 0 && ty >= 0 && tx < this.room.w && ty < this.room.h
        ? this.room.roadness[ty * this.room.w + tx]
        : 1;
    return this.baker.tile(kind, tx, ty, frame, blend);
  }

  draw(
    surface: Surface,
    camX: number,
    camY: number,
    time: number,
    actors: readonly Drawable[],
    lut: Lut,
    focus?: { x: number; y: number },
  ): void {
    // The Circle palette owns the world; `lut` is accepted for API compatibility with
    // callers that pass the UI palette, but terrain, props, actors and mist all blit
    // through the Circle's own map. This is what makes IX cold even when the player
    // carries a blood part overlay.
    const wlut = this.wlut;
    void lut;
    const fog = this.theme.fog;
    const tw = 16;
    const firstTx = Math.floor(camX / tw);
    const firstTy = Math.floor(camY / tw);
    const lastTx = Math.ceil((camX + surface.w) / tw);
    const lastTy = Math.ceil((camY + surface.h) / tw);

    for (let ty = firstTy; ty <= lastTy; ty++) {
      for (let tx = firstTx; tx <= lastTx; tx++) {
        const sprite = this.tileSprite(tx, ty, time);
        surface.blit(sprite, tx * tw - camX, ty * tw - camY, wlut);
      }
    }

    // The road is a world-space mask, not a tile type: its edges dither into the
    // plain one pixel at a time instead of stepping along the tile grid.
    if (!this.roadTone) this.buildRoadTone();
    const roadTone = this.roadTone!;
    const mask = this.room.roadMask;
    const worldW = this.room.w * tw;
    const worldH = this.room.h * tw;
    const y0 = Math.max(0, camY);
    const y1 = Math.min(worldH, camY + surface.h);
    const x0 = Math.max(0, camX);
    const x1 = Math.min(worldW, camX + surface.w);
    for (let wy = y0; wy < y1; wy++) {
      const sy = wy - camY;
      for (let wx = x0; wx < x1; wx++) {
        const wi = wy * worldW + wx;
        const cover = mask[wi];
        if (!cover) continue;
        if (bayer(wx, wy) * 255 >= cover) continue;
        surface.px(wx - camX, sy, wlut[roadTone[wi]]);
      }
    }

    const items: Sortable[] = [];
    let order = 0;

    if (focus) lightPool(surface, focus.x, focus.y, wlut);

    for (const p of this.room.props) {
      items.push({
        sprite: p.sprite,
        px: Math.round(p.x * tw + tw / 2 - p.sprite.w / 2),
        py: Math.round((p.y + 1) * tw - p.sprite.h),
        flip: p.flip,
        sortY: (p.y + 1) * tw,
        shadow: p.shadow,
        order: order++,
      });
    }
    for (const a of actors) {
      items.push({
        sprite: a.sprite,
        px: Math.round(a.x * tw + tw / 2 - a.sprite.w / 2),
        py: Math.round((a.y + 1) * tw - a.sprite.h),
        flip: a.flip ?? false,
        sortY: (a.y + 1) * tw + 0.5,
        shadow: a.shadow ?? 12,
        order: order++,
      });
    }
    items.sort((a, b) => a.sortY - b.sortY || a.order - b.order);

    for (const it of items) {
      const sx = it.px - camX;
      const sy = it.py - camY;
      if (sx > surface.w || sy > surface.h || sx + it.sprite.w < 0 || sy + it.sprite.h < 0) continue;
      if (it.shadow) shadowEllipse(surface, sx + it.sprite.w / 2, sy + it.sprite.h - 2, it.shadow, wlut);
      surface.blit(it.sprite, sx, sy, wlut, { flipX: it.flip });
    }

    // Mist sits low on the ground and drifts across everything standing in it. Two
    // bands, both thin: a full-screen wash of pale dither erased the floor and made the
    // room read as an aquarium.
    drawMist(surface, time, {
      scroll: -camX * 0.35,
      density: 0.3,
      centre: surface.h + 44,
      thickness: 120,
      tone: 4,
      thinTone: fog[0],
      thickTone: fog[1],
    });
    drawMist(surface, time * 1.23, {
      scroll: -camX * 0.6 + 90,
      density: 0.13,
      centre: surface.h + 14,
      thickness: 78,
      tone: 5,
      thinTone: fog[0],
      thickTone: fog[1],
    });

    // Depth: the plain dissolves upward into distance and drops downward into the dark
    // the camera is standing in. Two soft ramps, no bands: a hard horizontal stripe of
    // dither reads as a monitor artefact, not as air.
    for (let y = 0; y < surface.h; y++) {
      const top = Math.max(0, 1 - y / 54);
      const bottom = Math.max(0, (y - (surface.h - 46)) / 46);
      const density = top * top * 0.3 + bottom * bottom * 0.3;
      if (density < 0.16) continue;
      for (let x = 0; x < surface.w; x++) {
        if (!ditherOn(x, y, density)) continue;
        surface.px(x, y, wlut[y > surface.h / 2 ? 1 : 2]);
      }
    }
  }
}
