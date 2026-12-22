import { step } from './grid.ts';
import type { Cell, Dir, GameEvent, Level, Obstruction, Result, State } from './types.ts';

export function createGame(level: Level): State {
  return {
    level,
    vehicle: level.start,
    // A level with nothing to fetch starts with enough.
    power: Math.max(0, level.targets.length - level.pickups.length),
    pickups: level.pickups,
    done: [],
    gateOpen: level.gate === null,
    patrols: level.lanes.map(() => ({ at: 0, step: 1 })),
    won: false,
  };
}

export const patrolCell = (state: State, index: number): Cell => state.level.lanes[index]![state.patrols[index]!.at]!;

/** What stops the vehicle from standing on a cell, or null if it can. */
export function obstruction(state: State, cell: Cell | null): Obstruction | null {
  const { level } = state;
  if (cell === null) return { kind: 'edge' };
  if (level.targets.includes(cell)) return { kind: 'target', cell };
  if (cell === level.gate && !state.gateOpen) return { kind: 'gate' };
  if (level.blocked.includes(cell)) {
    return { kind: 'piece', index: level.pieces.findIndex((p) => p.cells.includes(cell)) };
  }
  const patrol = state.patrols.findIndex((_, i) => patrolCell(state, i) === cell);
  return patrol >= 0 ? { kind: 'patrol', index: patrol } : null;
}

export function move(state: State, dir: Dir): Result {
  if (state.won) return { state, events: [] };
  const { level, vehicle } = state;
  const to = step(level, vehicle, dir);
  const into = obstruction(state, to);

  if (into?.kind === 'target' && !state.done.includes(into.cell)) {
    const target = into.cell;
    if (state.power === 0) return { state, events: [{ type: 'needsPower', dir, target }] };
    const done = [...state.done, target];
    const won = done.length === level.targets.length;
    const events: GameEvent[] = [{ type: 'arrived', dir, target }];
    if (won) events.push({ type: 'won' });
    return { state: { ...state, power: state.power - 1, done, won }, events };
  }
  if (into || to === null) return { state, events: [{ type: 'bumped', dir, into: into ?? { kind: 'edge' } }] };

  const events: GameEvent[] = [{ type: 'moved', from: vehicle, to, dir }];
  let next: State = { ...state, vehicle: to };
  if (state.pickups.includes(to)) {
    next = { ...next, power: state.power + 1, pickups: state.pickups.filter((c) => c !== to) };
    events.push({ type: 'pickedUp', cell: to, power: next.power });
  }
  if (to === level.button && !state.gateOpen) {
    next = { ...next, gateOpen: true };
    events.push({ type: 'gateOpened' });
  }
  return { state: next, events };
}

/** Moves each patrol one cell along its lane. It turns round at the end, and in front of the vehicle. */
export function tick(state: State): Result {
  if (state.won || state.patrols.length === 0) return { state, events: [] };
  const patrols = state.patrols.map((patrol, i) => {
    const lane = state.level.lanes[i]!;
    const canGo = (at: number) => lane[at] !== undefined && lane[at] !== state.vehicle;
    for (const way of [patrol.step, -patrol.step as 1 | -1]) {
      if (canGo(patrol.at + way)) return { at: patrol.at + way, step: way };
    }
    return patrol;
  });
  return { state: { ...state, patrols }, events: [] };
}
