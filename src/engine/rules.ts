import { landing, step } from './grid.ts';
import type { Cell, Dir, GameEvent, Level, Obstruction, Patrol, Result, State } from './types.ts';

/** How many ticks a patrol stays away after it is bumped: about 4 seconds. */
export const AWAY_TICKS = 4;

export function createGame(level: Level): State {
  const needs = level.targets.reduce((sum, t) => sum + t.needs, 0);
  return {
    level,
    vehicle: level.start,
    // A level with nothing to fetch starts with enough.
    power: Math.max(0, needs - level.pickups.length),
    pickups: level.pickups,
    given: level.targets.map(() => 0),
    open: level.gates.map(() => false),
    patrols: level.lanes.map(() => ({ at: 0, step: 1, away: 0 })),
    won: false,
  };
}

/** Deliveries a target still needs. */
export const left = ({ level, given }: State, target: number): number => level.targets[target]!.needs - given[target]!;

export const targetAt = (level: Level, cell: Cell): number => level.targets.findIndex((t) => t.cells.includes(cell));

/** The cell a patrol is on, or null while it is off the board. */
export function patrolCell({ level, patrols }: State, index: number): Cell | null {
  const { at, away } = patrols[index]!;
  return away > 0 ? null : level.lanes[index]![at]!;
}

/** What stops the vehicle from driving into a cell, or null if it can. */
export function obstruction(state: State, cell: Cell | null): Obstruction | null {
  const { level } = state;
  if (cell === null) return { kind: 'edge' };
  const target = targetAt(level, cell);
  if (target >= 0) return { kind: 'target', index: target };
  const gate = level.gates.findIndex((g) => g.cell === cell);
  if (gate >= 0 && !state.open[gate]) return { kind: 'gate', index: gate };
  if (level.blocked.includes(cell)) {
    const index = level.pieces.findIndex((p) => p.cells.includes(cell));
    return index >= 0 ? { kind: 'piece', index } : { kind: 'ground', cell };
  }
  const patrol = state.patrols.findIndex((_, i) => patrolCell(state, i) === cell);
  return patrol >= 0 ? { kind: 'patrol', index: patrol } : null;
}

/** Sends a patrol off the board for a while. */
export const shoo = (state: State, index: number): State => ({
  ...state,
  patrols: state.patrols.map((p, i) => (i === index && p.away === 0 ? { ...p, away: AWAY_TICKS } : p)),
});

export function move(state: State, dir: Dir): Result {
  if (state.won) return { state, events: [] };
  const { level, vehicle } = state;
  const into = step(level, vehicle, dir);
  const stop = obstruction(state, into);

  if (stop?.kind === 'target' && left(state, stop.index) > 0) {
    const target = stop.index;
    if (state.power === 0) return { state, events: [{ type: 'needsPower', dir, target }] };
    const given = state.given.map((n, i) => (i === target ? n + 1 : n));
    const won = level.targets.every((t, i) => given[i] === t.needs);
    const events: GameEvent[] = [{ type: 'arrived', dir, target }];
    if (won) events.push({ type: 'won' });
    return { state: { ...state, power: state.power - 1, given, won }, events };
  }
  if (stop || into === null) {
    const next = stop?.kind === 'patrol' ? shoo(state, stop.index) : state;
    return { state: next, events: [{ type: 'bumped', dir, into: stop ?? { kind: 'edge' } }] };
  }

  const to = landing(level, into);
  const events: GameEvent[] = [{ type: 'moved', from: vehicle, to, dir, via: to === into ? null : into }];
  let next: State = { ...state, vehicle: to };
  if (state.pickups.includes(to)) {
    next = { ...next, power: state.power + 1, pickups: state.pickups.filter((c) => c !== to) };
    events.push({ type: 'pickedUp', cell: to, power: next.power });
  }
  const gate = level.gates.findIndex((g) => g.button === to);
  if (gate >= 0 && !state.open[gate]) {
    next = { ...next, open: state.open.map((o, i) => o || i === gate) };
    events.push({ type: 'gateOpened', gate });
  }
  return { state: next, events };
}

/** Moves each patrol one cell along its lane. It turns round at the end, and in front of the vehicle. */
export function tick(state: State): Result {
  if (state.won || state.patrols.length === 0) return { state, events: [] };
  return { state: { ...state, patrols: state.patrols.map((p, i) => walk(state.level.lanes[i]!, p, state.vehicle)) }, events: [] };
}

function walk(lane: readonly Cell[], patrol: Patrol, vehicle: Cell): Patrol {
  const free = (at: number) => lane[at] !== undefined && lane[at] !== vehicle;
  if (patrol.away > 1) return { ...patrol, away: patrol.away - 1 };
  if (patrol.away === 1) {
    // It comes back as far from the vehicle as the lane allows, or waits until there is room.
    const spots = [0, lane.length - 1, patrol.at].filter(free);
    const apart = (at: number) => Math.abs(at - lane.indexOf(vehicle));
    const at = lane.includes(vehicle) ? spots.sort((a, b) => apart(b) - apart(a))[0] : spots.at(-1);
    return at === undefined ? patrol : { at, step: at === 0 ? 1 : at === lane.length - 1 ? -1 : patrol.step, away: 0 };
  }
  for (const way of [patrol.step, -patrol.step as 1 | -1]) {
    if (free(patrol.at + way)) return { at: patrol.at + way, step: way, away: 0 };
  }
  return patrol;
}
