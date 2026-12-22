import { DIRS, step } from './grid.ts';
import { move } from './rules.ts';
import type { Cell, Dir, State } from './types.ts';

/**
 * The shortest list of moves that wins from here, or null if there is none. It never drives onto a lane cell,
 * so no patrol can spoil the answer. The generator gives every lane cell a way off, so this holds from a lane too.
 */
export function solve(state: State): Dir[] | null {
  if (state.won) return [];
  const { level } = state;
  const blocked = new Set(level.blocked);
  const lanes = new Set(level.lanes.flat());
  const allDone = (1 << level.targets.length) - 1;
  const bits = (cells: readonly Cell[], all: readonly Cell[]) =>
    all.reduce((mask, c, i) => (cells.includes(c) ? mask | (1 << i) : mask), 0);

  type Node = { cell: Cell; left: number; done: number; power: number; open: boolean; dir: Dir | null; from: Node | null };
  const key = (n: Node) => `${n.cell},${n.left},${n.done},${n.open}`;
  const first: Node = {
    cell: state.vehicle,
    left: bits(state.pickups, level.pickups),
    done: bits(state.done, level.targets),
    power: state.power,
    open: state.gateOpen,
    dir: null,
    from: null,
  };
  const seen = new Set([key(first)]);
  const queue = [first];
  for (const node of queue) {
    for (const dir of DIRS) {
      const to = step(level, node.cell, dir);
      if (to === null || blocked.has(to) || lanes.has(to) || (to === level.gate && !node.open)) continue;
      const next: Node = { ...node, dir, from: node };
      const target = level.targets.indexOf(to);
      if (target >= 0) {
        if (node.done & (1 << target) || node.power === 0) continue;
        next.done |= 1 << target;
        next.power--;
        if (next.done === allDone) return path(next);
      } else {
        next.cell = to;
        const pickup = level.pickups.indexOf(to);
        if (pickup >= 0 && next.left & (1 << pickup)) {
          next.left &= ~(1 << pickup);
          next.power++;
        }
        if (to === level.button) next.open = true;
      }
      const k = key(next);
      if (seen.has(k)) continue;
      seen.add(k);
      queue.push(next);
    }
  }
  return null;

  function path(node: Node): Dir[] {
    const out: Dir[] = [];
    for (let n: Node | null = node; n?.dir; n = n.from) out.unshift(n.dir);
    return out;
  }
}

/** The cells on the way to the next useful thing: a pickup, the button or a target. */
export function hintCells(state: State, max: number): Cell[] {
  const out: Cell[] = [];
  let now = state;
  for (const dir of solve(state) ?? []) {
    if (out.length === max) break;
    const { state: next, events } = move(now, dir);
    const event = events[0];
    if (event?.type === 'arrived') out.push(event.target);
    if (event?.type !== 'moved') break;
    out.push(event.to);
    if (events.length > 1) break;
    now = next;
  }
  return out;
}
