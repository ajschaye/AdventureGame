import type { Cell, Dir } from '../engine/types.ts';

export type PointerGame = {
  cellAt(x: number, y: number): Cell;
  vehicle(): Cell;
  /** True when a press on this cell is on the vehicle or right beside it. */
  nearVehicle(cell: Cell): boolean;
  /** A tap or a press on a cell. */
  steer(cell: Cell): void;
  /** The finger moved on to another cell. */
  follow(cell: Cell): void;
  /** One step in a screen direction. */
  swipe(dir: Dir): void;
  tapVehicle(): void;
  /** The system took the pointer away, so nobody knows where the finger is. */
  stop(): void;
};

const TRAVEL = 24;
const HOLD_MS = 250;

type Press = {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly cell: Cell;
  readonly onVehicle: boolean;
  travelled: boolean;
  dragging: boolean;
  /** The last cell the drag steered to. */
  goal: Cell | null;
  now: { x: number; y: number };
};

/**
 * Taps, swipes and drags from one pointer. A pointer that has hardly moved yields to a newer one, so a resting palm
 * never shuts the child out. A pointer that is dragging keeps control. Letting go never stops the vehicle.
 */
export function listenToPointer(element: HTMLElement, game: PointerGame): () => void {
  let press: Press | null = null;
  let timer = 0;

  const drag = (p: Press) => {
    const first = !p.dragging && !p.travelled;
    p.dragging = true;
    const cell = game.cellAt(p.now.x, p.now.y);
    if (cell === p.goal) return;
    p.goal = cell;
    if (first) game.steer(cell);
    else game.follow(cell);
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || press?.travelled) return;
    clearTimeout(timer);
    const cell = game.cellAt(e.clientX, e.clientY);
    const onVehicle = cell === game.vehicle();
    const p: Press = {
      id: e.pointerId, x: e.clientX, y: e.clientY, cell, onVehicle, travelled: false, dragging: false,
      goal: onVehicle ? cell : null, now: { x: e.clientX, y: e.clientY },
    };
    press = p;
    element.setPointerCapture(e.pointerId);
    if (game.nearVehicle(cell)) drag(p);
    else timer = window.setTimeout(() => press === p && drag(p), HOLD_MS);
  };

  const moved = (e: PointerEvent) => {
    if (press?.id !== e.pointerId) return;
    press.now = { x: e.clientX, y: e.clientY };
    if (Math.hypot(e.clientX - press.x, e.clientY - press.y) >= TRAVEL) press.travelled = true;
    if (press.dragging) drag(press);
  };

  const up = (e: PointerEvent) => {
    if (press?.id !== e.pointerId) return;
    moved(e);
    const p = press;
    forget();
    if (!p.travelled && p.onVehicle) return game.tapVehicle();
    if (p.dragging) return;
    if (!p.travelled) return game.steer(p.cell);
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > Math.abs(dy)) game.swipe(dx > 0 ? 'right' : 'left');
    else game.swipe(dy > 0 ? 'down' : 'up');
  };

  const forget = () => {
    clearTimeout(timer);
    press = null;
  };
  const cancel = (e: PointerEvent) => {
    if (press?.id !== e.pointerId) return;
    forget();
    game.stop();
  };
  const prevent = (e: Event) => e.preventDefault();

  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', moved);
  element.addEventListener('pointerup', up);
  element.addEventListener('pointercancel', cancel);
  element.addEventListener('contextmenu', prevent);
  // Stops the magnifier and double-tap zoom on iPad. It must not be passive.
  element.addEventListener('touchstart', prevent, { passive: false });
  window.addEventListener('blur', forget);
  return () => {
    forget();
    element.removeEventListener('pointerdown', down);
    element.removeEventListener('pointermove', moved);
    element.removeEventListener('pointerup', up);
    element.removeEventListener('pointercancel', cancel);
    element.removeEventListener('contextmenu', prevent);
    element.removeEventListener('touchstart', prevent);
    window.removeEventListener('blur', forget);
  };
}
