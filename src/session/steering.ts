import { step, xOf, yOf } from '../engine/grid.ts';
import { obstruction } from '../engine/rules.ts';
import type { Cell, Dir, State } from '../engine/types.ts';

export type Steer = { readonly dir: Dir; readonly blocked: boolean };

/**
 * One step from the vehicle toward a goal cell: along the longer way first, then the other way if that is blocked.
 * Each step gets nearer, so it always ends, and it never finds a way round for the child.
 */
export function steerToward(state: State, goal: Cell, facing: Dir): Steer | null {
  const { level, vehicle } = state;
  const dx = xOf(level, goal) - xOf(level, vehicle);
  const dy = yOf(level, goal) - yOf(level, vehicle);
  const ways: { dir: Dir; far: number }[] = [];
  if (dx !== 0) ways.push({ dir: dx > 0 ? 'right' : 'left', far: Math.abs(dx) });
  if (dy !== 0) ways.push({ dir: dy > 0 ? 'down' : 'up', far: Math.abs(dy) });
  // On a tie, carry straight on.
  ways.sort((a, b) => b.far - a.far || Number(b.dir === facing) - Number(a.dir === facing));
  const first = ways[0];
  if (!first) return null;
  const free = ways.find(({ dir }) => canGo(state, step(level, vehicle, dir), goal));
  return { dir: (free ?? first).dir, blocked: !free };
}

/** A target counts as open when it is the goal, or when driving into it would finish it. */
function canGo(state: State, cell: Cell | null, goal: Cell): boolean {
  const into = obstruction(state, cell);
  if (into?.kind !== 'target') return into === null;
  return !state.done.includes(into.cell) && (into.cell === goal || state.power > 0);
}
