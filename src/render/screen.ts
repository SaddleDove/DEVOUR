/**
 * The screen. One 320x180 framebuffer, integer-scaled, nothing in between the game
 * and the player. 320x180 is the native resolution the art bible specifies for
 * backdrops, and every other asset class is a clean divisor of it.
 */

import { Surface } from './surface';
import type { Lut } from './surface';

export const NATIVE_W = 320;
export const NATIVE_H = 180;

export class Screen {
  readonly surface = new Surface(NATIVE_W, NATIVE_H);
  readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly buffer: HTMLCanvasElement;
  private readonly bctx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private scale = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('2D canvas unavailable');
    this.ctx = ctx;
    this.ctx.imageSmoothingEnabled = false;

    this.buffer = document.createElement('canvas');
    this.buffer.width = NATIVE_W;
    this.buffer.height = NATIVE_H;
    const bctx = this.buffer.getContext('2d', { alpha: false, willReadFrequently: false });
    if (!bctx) throw new Error('2D buffer unavailable');
    this.bctx = bctx;
    this.image = bctx.createImageData(NATIVE_W, NATIVE_H);

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize(): void {
    const dpr = 1; // integer scaling only: never let the OS resample a pixel.
    const availW = window.innerWidth * dpr;
    const availH = window.innerHeight * dpr;
    const scale = Math.max(1, Math.floor(Math.min(availW / NATIVE_W, availH / NATIVE_H)));
    if (scale === this.scale && this.canvas.width === NATIVE_W * scale) return;
    this.scale = scale;
    this.canvas.width = NATIVE_W * scale;
    this.canvas.height = NATIVE_H * scale;
    this.canvas.style.width = `${NATIVE_W * scale}px`;
    this.canvas.style.height = `${NATIVE_H * scale}px`;
    this.ctx.imageSmoothingEnabled = false;
  }

  present(_lut: Lut): void {
    this.surface.present(this.image);
    this.bctx.putImageData(this.image, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.buffer, 0, 0, this.canvas.width, this.canvas.height);
  }
}
