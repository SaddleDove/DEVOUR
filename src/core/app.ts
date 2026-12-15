/**
 * App shell: one scene stack, one framebuffer, one input source. Scenes below the top
 * keep drawing when the one above them is an overlay (dialogue, devour, pause).
 */

import { Screen } from '../render/screen';
import { baseLut, type Lut } from '../render/palette';
import type { Surface } from '../render/surface';
import { Input } from './input';
import { audio } from '../audio/audio';

export interface Scene {
  readonly overlay?: boolean;
  enter?(app: App): void;
  exit?(app: App): void;
  update(dt: number, app: App): void;
  draw(surface: Surface, lut: Lut, app: App): void;
}

export class App {
  readonly screen: Screen;
  readonly input = new Input();
  readonly lut: Lut = baseLut();
  readonly stack: Scene[] = [];
  time = 0;
  private accumulator = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.screen = new Screen(canvas);
  }

  get surface(): Surface {
    return this.screen.surface;
  }

  get top(): Scene {
    return this.stack[this.stack.length - 1];
  }

  push(scene: Scene): void {
    this.stack.push(scene);
    scene.enter?.(this);
  }

  pop(): void {
    const scene = this.stack.pop();
    scene?.exit?.(this);
  }

  replace(scene: Scene): void {
    while (this.stack.length) this.pop();
    this.push(scene);
  }

  update(dt: number): void {
    this.time += dt;
    // Only the top scene updates; overlays are modal by design.
    this.top?.update(Math.min(dt, 0.05), this);
  }

  draw(): void {
    let from = this.stack.length - 1;
    while (from > 0 && this.stack[from].overlay) from--;
    for (let i = from; i < this.stack.length; i++) {
      this.stack[i].draw(this.surface, this.lut, this);
    }
    this.screen.present(this.lut);
  }

  run(): void {
    let last = performance.now();
    const frame = (now: number): void => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      this.accumulator += dt;
      // Fixed 60 Hz logic steps keep combat deterministic regardless of display rate.
      while (this.accumulator >= 1 / 60) {
        this.update(1 / 60);
        this.accumulator -= 1 / 60;
        this.input.endFrame(1 / 60);
      }
      this.draw();
      audio.beat(this.accumulator, 0);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}
