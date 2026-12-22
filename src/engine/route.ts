import { DIRS, landing, step } from './grid.ts';
import { obstruction, targetAt } from './rules.ts';
import type { Cell, Dir, State } from './types.ts';

type Leave = { readonly patrols: boolean; readonly gates: boolean };
type Leg = { readonly into: Cell; readonly dir: Dir };

/**
 * The shortest drive that ends by going into `goal`, or into any cell of a target. `leave` lists what it may ignore,
 * but the way to a button never leads through that button's own gate.
 */
function search(state: State, goal: Cell, leave: Leave): Leg[] | null {
  const { level } = state;
  const target = targetAt(level, goal);
  const goals: readonly Cell[] = target >= 0 ? level.targets[target]!.cells : [goal];
  type Node = { cell: Cell; leg: Leg | null; from: Node | null };
  const seen = new Set([state.vehicle]);
  const queue: Node[] = [{ cell: state.vehicle, leg: null, from: null }];
  for (const node of queue) {
    for (const dir of DIRS) {
      const into = step(level, node.cell, dir);
      if (into === null) continue;
      const next: Node = { cell: landing(level, into), leg: { into, dir }, from: node };
      if (goals.includes(into)) return legs(next);
      const stop = obstruction(state, into);
      if (stop && !(stop.kind === 'patrol' && leave.patrols) && !(stop.kind === 'gate' && leave.gates && level.gates[stop.index]!.button !== goal)) continue;
      if (goals.includes(next.cell)) return legs(next);
      if (seen.has(next.cell)) continue;
      seen.add(next.cell);
      queue.push(next);
    }
  }
  return null;

  function legs(node: Node): Leg[] {
    const out: Leg[] = [];
    for (let n: Node | null = node; n?.leg; n = n.from) out.unshift(n.leg);
    return out;
  }
}

/**
 * The next step of the real way to a cell. Past a shut gate the way leads into the gate, so the child sees what is in
 * the way. With `pushy`, or when there is no other way, it leads into a patrol, which then steps aside.
 */
export function wayTo(state: State, goal: Cell, pushy = false): Dir | null {
  const way =
    (pushy ? null : search(state, goal, { patrols: false, gates: false })) ??
    search(state, goal, { patrols: true, gates: false }) ??
    search(state, goal, { patrols: true, gates: true });
  return way?.[0]?.dir ?? null;
}

/** The road from one cell to another, for showing. Patrols do not count. It goes through a shut gate only when it must. */
export function roadBetween(state: State, from: Cell, to: Cell): Cell[] {
  const here = { ...state, vehicle: from };
  const allOpen = { ...here, open: state.open.map(() => true) };
  const way = search(here, to, { patrols: true, gates: false }) ?? search(allOpen, to, { patrols: true, gates: true });
  return [from, ...(way ?? []).map((leg) => leg.into)];
}
