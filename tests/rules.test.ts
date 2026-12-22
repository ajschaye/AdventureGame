import { expect, test } from 'vitest';
import { createGame, move } from '../src/engine/rules.ts';
import type { Dir, GameEvent, Level, State } from '../src/engine/types.ts';
import { board } from './support.ts';

/** Any write to the state, at any depth, throws. */
function frozen<T>(value: T): T {
  if (typeof value === 'object' && value !== null) Object.values(Object.freeze(value)).forEach(frozen);
  return value;
}

/** Plays the moves, and returns the last state with the events of the last move. */
function drive(level: Level, dirs: readonly Dir[], from: Partial<State> = {}): { state: State; events: readonly GameEvent[] } {
  let result: { state: State; events: readonly GameEvent[] } = { state: { ...createGame(level), ...from }, events: [] };
  for (const dir of dirs) result = move(frozen(result.state), dir);
  return result;
}

const types = (events: readonly GameEvent[]) => events.map((e) => e.type);

test('rules: an open cell is a move', () => {
  const { state, events } = drive(board('S..T'), ['right']);
  expect(state.vehicle).toBe(1);
  expect(events).toEqual([{ type: 'moved', from: 0, to: 1, dir: 'right', via: null }]);
});

test.each<[string, Level, Dir, string]>([
  ['the edge of the board', board('S.T'), 'left', 'edge'],
  ['bare blocked ground', board('S#', '.T'), 'right', 'ground'],
  ['an obstacle', board('So', '.T'), 'right', 'piece'],
  ['a shut gate', board('S1T', 'a..'), 'right', 'gate'],
  ['a walker', board('S~~~T'), 'right', 'patrol'],
])('rules: %s is a bump, and the vehicle stays', (_, level, dir, kind) => {
  const { state, events } = drive(level, [dir]);
  expect(events).toMatchObject([{ type: 'bumped', dir, into: { kind } }]);
  expect(state.vehicle).toBe(level.start);
});

test('rules: a target asks for its item, takes one, and is solid', () => {
  const level = board('PST.');
  const empty = drive(level, ['right']);
  expect(empty.events).toEqual([{ type: 'needsPower', dir: 'right', target: 0 }]);
  expect(empty.state.vehicle).toBe(1);

  const fetched = drive(level, ['left']);
  expect(types(fetched.events)).toEqual(['moved', 'pickedUp']);
  expect(fetched.state).toMatchObject({ power: 1, pickups: [] });

  const won = drive(level, ['left', 'right', 'right']);
  expect(types(won.events)).toEqual(['arrived', 'won']);
  expect(won.state).toMatchObject({ vehicle: 1, power: 0, won: true });
  expect(move(won.state, 'left')).toEqual({ state: won.state, events: [] });
});

test('rules: the win waits for the last target', () => {
  const one = drive(board('TST'), ['left']);
  expect(types(one.events)).toEqual(['arrived']);
  expect(one.state.won).toBe(false);
  const again = drive(board('TST'), ['left', 'left']);
  expect(again.events, 'a target that is done takes no more').toMatchObject([{ type: 'bumped', into: { kind: 'target' } }]);
  expect(again.state.power).toBe(1);
  expect(drive(board('TST'), ['left', 'right']).state.won).toBe(true);
});

test('rules: a button opens its own gate for good, and no other', () => {
  const level = board('bSa', '2.1', '..T');
  const pressed = drive(level, ['right']);
  expect(pressed.events).toMatchObject([{ type: 'moved' }, { type: 'gateOpened', gate: 0 }]);
  expect(pressed.state.open).toEqual([true, false]);
  const back = drive(level, ['right', 'left', 'right']);
  expect(types(back.events), 'pressing it again changes nothing').toEqual(['moved']);
  expect(drive(level, ['right', 'down']).state.vehicle, 'the way is free').toBe(5);
});

test('rules: linked cells lead to each other, both ways, and out again', () => {
  const level = board('SL#L.T');
  const through = drive(level, ['right']);
  expect(through.events).toEqual([{ type: 'moved', from: 0, to: 3, dir: 'right', via: 1 }]);
  expect(drive(level, ['right', 'right']).state.vehicle).toBe(4);
  expect(drive(level, ['right', 'right', 'left']).state.vehicle).toBe(1);
  expect(drive(level, ['right', 'right', 'left', 'left']).state.vehicle).toBe(0);
});

test('rules: the finale takes three deliveries', () => {
  const level = board('FF', 'FF', 'S.');
  expect(createGame(level).power).toBe(3);
  const given = [1, 2, 3].map((n) => drive(level, Array<Dir>(n).fill('up')));
  expect(given.map((g) => g.state.given)).toEqual([[1], [2], [3]]);
  expect(given.map((g) => types(g.events))).toEqual([['arrived'], ['arrived'], ['arrived', 'won']]);
});
