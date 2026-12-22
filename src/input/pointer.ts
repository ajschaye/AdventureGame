import type { Cell, Dir } from '../engine/types.ts';

export type PointerGame = {
  cellAt(x: number, y: number): Cell;
  /** The vehicle's cell in the game, to tell whether it has moved. */
  vehicle(): Cell;
  /** How many cells this one is from where the vehicle is drawn. */
  vehicleDistance(cell: Cell): number;
  /** A tap or a press on a cell. */
  steer(cell: Cell): void;
  /** The finger moved on to another cell. */
  follow(cell: Cell): void;
  /** The finger stays on a cell it moved to. */
  push(cell: Cell): void;
  /** Goes up with each step and each bump. */
  moves(): number;
  /** One step in a screen direction. `bumped` says that this press has already bumped into something. */
  swipe(dir: Dir, bumped: boolean): void;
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
  /** When it began, in the time of the events. */
  readonly at: number;
  travelled: boolean;
  dragging: boolean;
  /** The last cell the drag steered to. */
  goal: Cell | null;
  now: { x: number; y: number };
  /** The vehicle's cell when this press first steered it, or null while it has not. */
  from: Cell | null;
  /** The count of moves just before this press last steered, or null while it has not. */
  moves: number | null;
};

/**
 * Taps, swipes and drags from one pointer. A pointer that has hardly moved yields to a newer one, so a resting palm
 * never shuts the child out. A pointer that is dragging keeps control. Letting go never stops the vehicle.
 *
 * A press on or beside the vehicle drags at once. If it is let go soon, before the drag has done anything, it was a
 * swipe. So each gesture gets one answer.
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
    p.from ??= game.vehicle();
    p.moves = game.moves();
    if (first) return game.steer(cell);
    game.follow(cell);
    clearTimeout(timer);
    timer = window.setTimeout(() => press === p && game.push(cell), HOLD_MS);
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || press?.travelled) return;
    clearTimeout(timer);
    const cell = game.cellAt(e.clientX, e.clientY);
    const away = game.vehicleDistance(cell);
    const onVehicle = away === 0;
    const p: Press = {
      id: e.pointerId, x: e.clientX, y: e.clientY, cell, onVehicle, travelled: false, dragging: false,
      at: e.timeStamp, goal: onVehicle ? cell : null, now: { x: e.clientX, y: e.clientY }, from: null, moves: null,
    };
    press = p;
    element.setPointerCapture(e.pointerId);
    if (away <= 1) drag(p);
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
    if (!p.travelled) return p.dragging ? undefined : game.steer(p.cell);
    const bumped = p.moves !== null && game.moves() !== p.moves;
    if (p.dragging) {
      if (p.from !== null && game.vehicle() !== p.from) return;
      if (e.timeStamp - p.at > HOLD_MS) {
        if (bumped) return;
        if (p.goal !== null && p.goal !== p.cell) game.push(p.goal);
        else if (p.onVehicle) game.tapVehicle();
        return;
      }
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > Math.abs(dy)) game.swipe(dx > 0 ? 'right' : 'left', bumped);
    else game.swipe(dy > 0 ? 'down' : 'up', bumped);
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
