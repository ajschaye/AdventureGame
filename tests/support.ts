import { distance } from '../src/engine/grid.ts';
import { left, patrolCell } from '../src/engine/rules.ts';
import type { Cell, Gate, Level, Piece, State, Target } from '../src/engine/types.ts';
import type { Clock } from '../src/session/clock.ts';

/** A clock that only moves when the test says so. It runs in frames, as the real one does. */
export function handClock(): { clock: Clock; run: (ms: number) => void; running: () => boolean } {
  let onElapsed: ((ms: number) => void) | null = null;
  const clock: Clock = {
    start(listener) {
      onElapsed = listener;
      return () => void (onElapsed = null);
    },
  };
  const run = (ms: number) => {
    for (let left = ms; left > 0; left -= 20) onElapsed?.(Math.min(20, left));
  };
  return { clock, run, running: () => onElapsed !== null };
}

/**
 * Reads a small board from a picture.
 * `S` start, `.` open, `#` bare blocked, `o` obstacle, `T` target, `F` one of the finale's four cells, `P` pickup,
 * `1` and `2` gates, `a` and `b` their buttons, `L` a linked cell, `~` the lane of one walker.
 */
export function board(...rows: readonly string[]): Level {
  const w = rows[0]!.length;
  const marks = [...rows.join('')];
  const all = (mark: string): Cell[] => marks.flatMap((m, cell) => (m === mark ? [cell] : []));
  const targets: Target[] = all('T').map((cell) => ({ cell, cells: [cell], needs: 1 }));
  const finale = all('F');
  if (finale.length > 0) targets.push({ cell: finale[0]!, cells: finale, needs: 3 });
  const gates: Gate[] = (['1a', '2b'] as const).flatMap(([gate, button]) =>
    all(gate!).map((cell) => ({ cell, button: all(button!)[0]! })),
  );
  const [a, b] = all('L');
  const lane = all('~');
  return {
    w, h: rows.length, moment: 'day', start: all('S')[0]!, targets, pickups: all('P'),
    pieces: all('o').map((cell): Piece => ({ cell, cells: [cell], kind: 'obstacle', variant: 0 })),
    blocked: [...all('#'), ...all('o')].sort((x, y) => x - y),
    gates, link: a === undefined || b === undefined ? null : [a, b], lanes: lane.length > 0 ? [lane] : [], fallback: false, tries: 1,
  };
}

/** Walkers that stand where the vehicle is. There must never be one. */
export const sharedCells = (state: State): number[] =>
  state.patrols.flatMap((_, i) => (patrolCell(state, i) === state.vehicle ? [i] : []));

/**
 * What a child who only taps would tap next: the nearest thing to fetch when empty, else the nearest target that still
 * needs help. After a gate stopped the vehicle, that gate's own button. Near is as the crow flies, as a child sees it.
 */
export function wantedCell(state: State, bumpedGate: number | null): Cell {
  const { level, vehicle } = state;
  if (bumpedGate !== null && !state.open[bumpedGate]) return level.gates[bumpedGate]!.button;
  const wanted = state.power === 0 ? state.pickups : level.targets.flatMap((t, i) => (left(state, i) > 0 ? t.cells : []));
  return [...wanted].sort((a, b) => distance(level, vehicle, a) - distance(level, vehicle, b) || a - b)[0]!;
}
