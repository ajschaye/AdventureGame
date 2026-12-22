import { describe, expect, test } from 'vitest';
import { landing, neighbours } from '../src/engine/grid.ts';
import { getLevel, getSurprise, LEVELS, TRAILS, WORLDS } from '../src/engine/levels.ts';
import { roadBetween } from '../src/engine/route.ts';
import { createGame, patrolCell, targetAt } from '../src/engine/rules.ts';
import type { Cell, Level } from '../src/engine/types.ts';
import { ARRIVE_MS, LINK_MS, PACES, seenAt, Session, WIN_PAUSE_MS, type SessionEvent } from '../src/session/session.ts';
import { board, handClock, sharedCells } from './support.ts';

function start(level: Level, pace = PACES.little) {
  const { clock, run, running } = handClock();
  const session = new Session(level, pace, clock);
  const events: SessionEvent[] = [];
  session.on((e) => events.push(e));
  const count = (type: SessionEvent['type']) => events.filter((e) => e.type === type).length;
  return { session, run, running, events, count, view: session.getView, vehicle: () => session.getView().game.vehicle };
}

/** Longer than any drive across these small boards. */
const DRIVE_MS = 8000;

describe('steering: tap to route', () => {
  /** Steps to every cell, worked out here and not by the game's own search. */
  function stepsTo(level: Level): Map<Cell, number> {
    const steps = new Map([[level.start, 0]]);
    for (const [cell, n] of steps) {
      for (const into of neighbours(level, cell)) {
        if (level.blocked.includes(into) || targetAt(level, into) >= 0) continue;
        const to = landing(level, into);
        if (!steps.has(to)) steps.set(to, n + 1);
      }
    }
    return steps;
  }

  test.each([3, 4, 5, 8])('a tap drives the shortest real way to any cell (town little %i)', (n) => {
    const level = getLevel('town', 'little', n);
    for (const [cell, steps] of stepsTo(level)) {
      // A tap on one end of a link goes in there, and so comes out at the other.
      if (cell === level.start || level.link?.includes(cell)) continue;
      const { session, run, count, vehicle } = start(level);
      session.steer(cell);
      run(DRIVE_MS);
      expect([vehicle(), count('moved'), count('bumped')], `cell ${cell}`).toEqual([cell, steps, 0]);
    }
  });

  test('a link is used when it is shorter, and a tap on it goes through', () => {
    const level = board('SL.......', '.########', '.......L.', '########T');
    const past = start(level);
    past.session.steer(26);
    run(past);
    expect([past.vehicle(), past.count('moved')]).toEqual([26, 2]);
    const into = start(level);
    into.session.steer(1);
    run(into);
    expect([into.vehicle(), into.count('moved')]).toEqual([25, 1]);
  });

  test.each(['steer', 'follow'] as const)('on the way through a link, another touch on it never sends the vehicle back (%s)', (way) => {
    const level = board('SL.......', '.########', '.......L.', '########T');
    const [near, far] = level.link!;
    for (let ms = 0; ms < 2 * LINK_MS; ms += 20) {
      const { session, run, events, count, view } = start(level);
      session.steer(near);
      run(ms);
      const drawnAt = ms < LINK_MS ? near : far;
      expect(seenAt(view()), `drawn at ${ms} ms`).toBe(drawnAt);
      const before = view().reactions;
      session[way](near);
      expect(view().reactions, `an answer at ${ms} ms`).not.toEqual(before);
      run(DRIVE_MS);
      expect([seenAt(view()), count('moved'), count('emerged')], `touched at ${ms} ms`).toEqual([far, 1, 1]);
      // Once it is out, the same touch is a new wish.
      session[way](near);
      run(DRIVE_MS);
      expect([seenAt(view()), events.at(-1)], `back after ${ms} ms`).toEqual([near, { type: 'emerged', cell: near }]);
    }
  });

  test('on the way through a link, a touch further on is still followed', () => {
    const { session, run, vehicle } = start(board('SL.......', '.########', '.......L.', '########T'));
    session.steer(1);
    run(LINK_MS / 2);
    session.steer(26);
    run(DRIVE_MS);
    expect(vehicle()).toBe(26);
  });

  test('a target: stops beside it, or asks for what it needs', () => {
    const ready = start(board('S..T'));
    ready.session.steer(3);
    ready.run(3 * PACES.little.stepMs + 100);
    expect([ready.vehicle(), ready.count('arrived')]).toEqual([2, 1]);
    const empty = start(board('PS..T'));
    empty.session.steer(4);
    empty.run(3 * PACES.little.stepMs);
    expect([empty.vehicle(), empty.count('needsPower'), empty.view().bubble]).toEqual([3, 1, true]);
  });

  test.each(['steer', 'follow'] as const)('behind a shut gate: drives to the gate and bumps once (%s)', (way) => {
    const { session, run, events, count, vehicle, view } = start(board('S..1.T', '.a####'));
    session[way](4);
    run(1000);
    expect([vehicle(), count('bumped'), view().calling]).toEqual([2, 1, 0]);
    expect(events).toContainEqual({ type: 'called', gate: 0, road: [3, 2, 1, 7] });
    run(DRIVE_MS);
    expect(count('bumped')).toBe(1);
  });

  test('the first gate shows a way to its button that is not through the second', () => {
    const boards = [
      ...WORLDS.flatMap((world) => Array.from({ length: LEVELS }, (_, i) => getLevel(world, 'big', i + 1))),
      ...Array.from({ length: 100 }, (_, seed) => getSurprise('big', seed)),
    ].filter((b) => b.gates.length === 2);
    expect(boards.length).toBeGreaterThan(10);
    for (const level of boards) {
      const [first, second] = level.gates as [Level['gates'][0], Level['gates'][0]];
      const road = roadBetween(createGame(level), first.cell, first.button);
      expect(road.at(-1)).toBe(first.button);
      expect(road).not.toContain(second.cell);
    }
  });

  test('ground that no road reaches: a puff there, and a nudge toward it', () => {
    const { session, run, events, count, vehicle, view } = start(board('S.##', '..##', 'T...'));
    session.steer(3);
    expect(events).toEqual([{ type: 'noRoad', cell: 3 }]);
    expect(view().nudge?.dir).toBe('right');
    run(1000);
    expect([vehicle(), count('bumped'), view().nudge]).toEqual([0, 0, null]);
    session.steer(1);
    run(1000);
    expect(vehicle()).toBe(1);
  });

  test('a tap on any cell of any shipped board has an answer', () => {
    const silent: string[] = [];
    for (const world of WORLDS) for (const trail of TRAILS) for (let n = 1; n <= LEVELS; n++) {
      const level = getLevel(world, trail, n);
      for (let cell = 0; cell < level.w * level.h; cell++) {
        if (cell === level.start) continue;
        const { session, events } = start(level);
        session.steer(cell);
        if (events.length === 0) silent.push(`${world} ${trail} ${n}, cell ${cell}`);
      }
    }
    expect(silent).toEqual([]);
  });

  test('an obstacle does its trick, and the vehicle stays', () => {
    const { session, run, count, vehicle, view } = start(board('S.o', '..T'));
    session.steer(2);
    expect(view().reactions.map((r) => r.key)).toEqual(['piece:0']);
    run(DRIVE_MS);
    expect([vehicle(), count('played'), count('moved'), view().reactions.length]).toEqual([0, 1, 0, 0]);
  });

  test.each([['town', 7], ['town', 9], ['sea', 7], ['sea', 9]] as const)('walkers on the way change it, and the drive always ends (%s little %i)', (world, n) => {
    const level = getLevel(world, 'little', n);
    for (const cell of stepsTo(level).keys()) {
      if (cell === level.start || level.lanes.flat().includes(cell)) continue;
      for (const wait of [0, 1500, 3000]) {
        const { session, run, vehicle, view } = start(level);
        run(wait);
        session.steer(cell);
        run(20_000);
        const moves = view().moves;
        run(3000);
        expect([vehicle(), view().moves], `cell ${cell} after ${wait} ms`).toEqual([cell, moves]);
        expect(sharedCells(view().game)).toEqual([]);
      }
    }
  });

  test('a swipe or a key is one step', () => {
    const { session, run, vehicle } = start(board('S...T'));
    session.press('right');
    run(DRIVE_MS);
    expect(vehicle()).toBe(1);
  });

  const run = (s: { run: (ms: number) => void }) => s.run(DRIVE_MS);
});

describe('walker: a bump clears the way', () => {
  const corridor = board('S~~~.T');

  test('it reacts, leaves, and lets the vehicle through', () => {
    const { session, run, view, vehicle } = start(corridor);
    session.press('right');
    expect(view().reactions.map((r) => r.key)).toEqual(['patrol:0']);
    expect(patrolCell(view().game, 0)).toBeNull();
    run(300);
    expect(vehicle()).toBe(0);
    session.press('right');
    run(300);
    expect(vehicle()).toBe(1);
  });

  test('a drive that meets it goes on by itself', () => {
    const { session, run, count } = start(corridor);
    session.steer(5);
    run(DRIVE_MS);
    expect(count('winShown')).toBe(1);
  });

  test('it is back in about 4 seconds, and can be bumped again', () => {
    const { session, run, view, count } = start(corridor);
    for (const bumps of [1, 2]) {
      // It walks up and down, so the bump comes when it is next to the vehicle.
      for (let i = 0; i < 100 && patrolCell(view().game, 0) !== 1; i++) run(100);
      session.press('right');
      expect(count('bumped')).toBe(bumps);
      run(3600);
      expect(patrolCell(view().game, 0)).toBeNull();
      run(1700);
      expect(corridor.lanes[0]).toContain(patrolCell(view().game, 0));
    }
  });

  test('it waits while its lane is taken', () => {
    const { session, run, view, vehicle } = start(board('S~.T'));
    session.press('right');
    run(300);
    session.press('right');
    run(10_000);
    expect(vehicle()).toBe(1);
    expect(patrolCell(view().game, 0)).toBeNull();
    session.press('right');
    run(3000);
    expect(patrolCell(view().game, 0)).toBe(1);
  });
});

describe('session: input and time', () => {
  test('two quick presses give two steps', () => {
    const { session, run, vehicle } = start(board('S...T'));
    session.press('right');
    session.press('right');
    run(1000);
    expect(vehicle()).toBe(2);
  });

  test('one arrival gives one win, whatever is pressed meanwhile', () => {
    const { session, run, view, count, vehicle } = start(board('.ST'));
    const mash = () => {
      session.press('left');
      session.press('right');
      session.steer(0);
      session.hold('left');
    };
    session.press('right');
    expect(view().status).toBe('arriving');
    for (let i = 0; i < 40; i++) {
      mash();
      run(100);
    }
    expect(view().status).toBe('won');
    mash();
    run(5000);
    expect([vehicle(), count('arrived'), count('won'), count('winShown')]).toEqual([1, 1, 1, 1]);
  });

  test('nothing fires after leaving in the middle of the last spray', () => {
    const { session, run, running, view, events } = start(board('ST'));
    session.press('right');
    run(ARRIVE_MS / 2);
    session.dispose();
    const [seen, before] = [view(), events.length];
    expect(running()).toBe(false);
    run(ARRIVE_MS + WIN_PAUSE_MS + 5000);
    expect(view()).toBe(seen);
    expect(events).toHaveLength(before);
  });

  test('while hidden nothing goes on, and nothing jumps on return', () => {
    const { session, run, view } = start(board('S....T', '..~~~.'));
    run(1000);
    session.steer(4);
    session.pause();
    run(300);
    const { game } = view();
    run(60_000);
    expect(view().game).toBe(game);
    expect(view().hint).toEqual([]);
    session.resume();
    run(100);
    expect(view().game).toBe(game);
    run(200);
    expect(view().game.patrols, 'the walker goes on from where it was').not.toEqual(game.patrols);
    expect(view().game.vehicle, 'the old goal is forgotten').toBe(game.vehicle);
  });

  test('a held key goes on until it is let go, or the window loses focus', () => {
    const row = board('S.............T');
    const held = start(row);
    held.session.hold('right');
    held.run(1500);
    expect(held.vehicle()).toBeGreaterThan(3);
    held.session.release('right');
    held.run(300);
    const here = held.vehicle();
    held.run(3000);
    expect(held.vehicle()).toBe(here);

    for (const begin of [(s: Session) => s.hold('right'), (s: Session) => s.steer(13)]) {
      const { session, run, vehicle } = start(row);
      begin(session);
      run(500);
      session.clearInput();
      run(300);
      const stopped = vehicle();
      run(3000);
      expect(vehicle()).toBe(stopped);
      expect(stopped).toBeLessThan(6);
    }
  });

  test.each(['steer', 'follow'] as const)('a finger takes over from a key whose release never came (%s)', (way) => {
    const { session, run, vehicle, count } = start(board('T..S'));
    session.hold('right');
    run(2000);
    expect([vehicle(), count('bumped')]).toEqual([3, 1]);
    session[way](1);
    run(3000);
    expect([vehicle(), count('moved'), count('bumped')]).toEqual([1, 2, 1]);
  });

  test('a touch that has bumped does not bump again the same way when it is let go', () => {
    const { session, run, vehicle, count } = start(board('.S#', '...', 'T..'));
    session.steer(2);
    run(1000);
    session.swipe('right', true);
    run(1000);
    expect([vehicle(), count('bumped')]).toEqual([1, 1]);
    session.swipe('left', true);
    run(1000);
    expect([vehicle(), count('bumped')], 'another way is a new wish').toEqual([0, 1]);
  });

  test.each([['little', 7000], ['big', 14_000]] as const)('the hint comes on %s after %i ms', (trail, ms) => {
    const { session, run, view } = start(board('S.........T'), PACES[trail]);
    run(ms - 200);
    expect(view().hint).toEqual([]);
    run(300);
    expect(view().hint).toEqual([1, 2, 3, 4, 5, 6]);
    session.press('right');
    expect(view().hint).toEqual([]);
    run(ms - 200);
    expect(view().hint, 'a useful move starts the wait again').toEqual([]);
    run(300);
    expect(view().hint).toHaveLength(6);
  });

  test.each<[string, Level, (s: Session) => void]>([
    ['a target without its item', board('P.ST'), (s) => s.steer(3)],
    ['a shut gate', board('S1T', 'a..'), (s) => s.steer(1)],
    ['a wall by key', board('S.T'), (s) => s.press('up')],
    ['bare ground by key', board('S.T', '#..'), (s) => s.press('down')],
  ])('two tries that get nowhere bring help at once: %s', (_, level, tryIt) => {
    const { session, run, view } = start(level);
    tryIt(session);
    run(400);
    expect(view().hint).toEqual([]);
    tryIt(session);
    expect(view().hint.length).toBeGreaterThan(0);
  });

  test('two bumps into a walker bring help at once', () => {
    // At the pace of Big, so that the hint for a long wait does not come first.
    const { session, run, view, count } = start(board('S~~~.T', '......'), PACES.big);
    session.press('right');
    for (let i = 0; i < 250 && (i < 20 || patrolCell(view().game, 0) !== 1); i++) run(50);
    expect(view().hint).toEqual([]);
    session.press('right');
    expect(count('bumped')).toBe(2);
    expect(view().hint.length).toBeGreaterThan(0);
  });

  test('playing with an obstacle is not a try', () => {
    // With a way round it, because a level that cannot be won never has a hint.
    const { session, run, view } = start(board('So.T', '....'));
    for (let i = 0; i < 6; i++) {
      session.steer(1);
      run(400);
      session.press('right');
      run(400);
    }
    expect(view().hint).toEqual([]);
  });
});
