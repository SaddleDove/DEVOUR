/**
 * Input. Keyboard only, by design: DEVOUR is a game you play with both hands on the
 * keyboard and no pointer. Every binding is an action, never a raw key, so the
 * devour window can remap HOLD to whatever the player has under their thumb.
 */

export type Action =
  | 'up'
  | 'down'
  | 'left'
  | 'right'
  | 'confirm'
  | 'cancel'
  | 'devour'
  | 'pause'
  | 'cycle';

const BINDINGS: Record<string, Action> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Enter: 'confirm',
  Space: 'confirm',
  KeyJ: 'confirm',
  KeyX: 'cancel',
  KeyK: 'cancel',
  Backspace: 'cancel',
  KeyE: 'devour',
  ShiftLeft: 'devour',
  Escape: 'pause',
  KeyP: 'pause',
  Tab: 'cycle',
};

export class Input {
  private readonly down = new Set<Action>();
  private readonly pressed = new Set<Action>();
  private readonly released = new Set<Action>();
  private readonly heldFor = new Map<Action, number>();
  /** Any key this frame, for "press anything" screens. */
  anyPressed = false;

  constructor(target: EventTarget = window) {
    target.addEventListener('keydown', (ev) => this.onKey(ev as KeyboardEvent, true));
    target.addEventListener('keyup', (ev) => this.onKey(ev as KeyboardEvent, false));
    window.addEventListener('blur', () => {
      this.down.clear();
      this.heldFor.clear();
    });
  }

  private onKey(ev: KeyboardEvent, isDown: boolean): void {
    const action = BINDINGS[ev.code];
    if (!action) return;
    ev.preventDefault();
    if (isDown) {
      if (!this.down.has(action)) {
        this.pressed.add(action);
        this.heldFor.set(action, 0);
      }
      this.down.add(action);
      this.anyPressed = true;
    } else {
      if (this.down.has(action)) this.released.add(action);
      this.down.delete(action);
      this.heldFor.delete(action);
    }
  }

  isDown(action: Action): boolean {
    return this.down.has(action);
  }

  wasPressed(action: Action): boolean {
    return this.pressed.has(action);
  }

  wasReleased(action: Action): boolean {
    return this.released.has(action);
  }

  heldSeconds(action: Action): number {
    return this.heldFor.get(action) ?? 0;
  }

  /** Horizontal axis -1/0/1. */
  get axisX(): number {
    return (this.down.has('right') ? 1 : 0) - (this.down.has('left') ? 1 : 0);
  }

  get axisY(): number {
    return (this.down.has('down') ? 1 : 0) - (this.down.has('up') ? 1 : 0);
  }

  /** Called once per frame, after the scene has read input. */
  endFrame(dt: number): void {
    this.pressed.clear();
    this.released.clear();
    this.anyPressed = false;
    for (const [action, t] of this.heldFor) this.heldFor.set(action, t + dt);
  }

  clear(): void {
    this.down.clear();
    this.pressed.clear();
    this.released.clear();
    this.heldFor.clear();
    this.anyPressed = false;
  }
}
