import { DIRS, landing, step } from './grid.ts';
import { move, targetAt } from './rules.ts';
import type { Cell, Dir, State } from './types.ts';

/** More than any target needs, so the deliveries to every target fit in one number. */
const DIGIT = 4;

/**
 * The shortest list of moves that wins from here, or null if there is none. It never drives onto a lane cell,
 * so no patrol can spoil the answer. The generator gives every lane cell a way off, so this holds from a lane too.
 */
export function solve(state: State): Dir[] | null {
  if (state.won) return [];
  const { level } = state;
  const blocked = new Set(level.blocked);
  const lanes = new Set(level.lanes.flat());
  const asBits = (flags: readonly boolean[]) => flags.reduce((mask, on, i) => (on ? mask | (1 << i) : mask), 0);
  const worth = level.targets.map((_, i) => DIGIT ** i);
  const allGiven = level.targets.reduce((sum, t, i) => sum + t.needs * worth[i]!, 0);

  type Node = { cell: Cell; left: number; given: number; power: number; open: number; dir: Dir | null; from: Node | null };
  const key = (n: Node) => `${n.cell},${n.left},${n.given},${n.open}`;
  const first: Node = {
    cell: state.vehicle,
    left: asBits(level.pickups.map((c) => state.pickups.includes(c))),
    given: state.given.reduce((sum, n, i) => sum + n * worth[i]!, 0),
    power: state.power,
    open: asBits(state.open),
    dir: null,
    from: null,
  };
  const seen = new Set([key(first)]);
  const queue = [first];
  for (const node of queue) {
    for (const dir of DIRS) {
      const into = step(level, node.cell, dir);
      if (into === null || blocked.has(into) || lanes.has(into)) continue;
      const gate = level.gates.findIndex((g) => g.cell === into);
      if (gate >= 0 && !(node.open & (1 << gate))) continue;
      const next: Node = { ...node, dir, from: node };
      const target = targetAt(level, into);
      if (target >= 0) {
        const given = Math.floor(node.given / worth[target]!) % DIGIT;
        if (given === level.targets[target]!.needs || node.power === 0) continue;
        next.given += worth[target]!;
        next.power--;
        if (next.given === allGiven) return path(next);
      } else {
        next.cell = landing(level, into);
        const pickup = level.pickups.indexOf(next.cell);
        if (pickup >= 0 && next.left & (1 << pickup)) {
          next.left &= ~(1 << pickup);
          next.power++;
        }
        const pressed = level.gates.findIndex((g) => g.button === next.cell);
        if (pressed >= 0) next.open |= 1 << pressed;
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

/** The cells on the way to the next useful thing: a pickup, a button or a target. */
export function hintCells(state: State, max = Infinity): Cell[] {
  const out: Cell[] = [];
  let now = state;
  for (const dir of solve(state) ?? []) {
    if (out.length >= max) break;
    const { state: next, events } = move(now, dir);
    const event = events[0];
    if (event?.type === 'arrived') out.push(step(state.level, now.vehicle, dir)!);
    if (event?.type !== 'moved') break;
    if (event.via !== null) out.push(event.via);
    out.push(event.to);
    if (events.length > 1) break;
    now = next;
  }
  return out.slice(0, max);
}
