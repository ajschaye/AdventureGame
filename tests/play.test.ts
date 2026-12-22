import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { generate } from '../src/engine/generate.ts';
import { getLevel, getSurprise, LEVELS, SPECS, TRAILS, WORLDS } from '../src/engine/levels.ts';
import { createGame, move, tick } from '../src/engine/rules.ts';
import { solve } from '../src/engine/solve.ts';
import type { Level, Spec, Trail } from '../src/engine/types.ts';
import { PACES, Session } from '../src/session/session.ts';
import { handClock, sharedCells, wantedCell } from './support.ts';

const shipped = WORLDS.flatMap((world) =>
  TRAILS.flatMap((trail) => Array.from({ length: LEVELS }, (_, i) => ({ name: `${world} ${trail} ${i + 1}`, trail, level: getLevel(world, trail, i + 1) }))),
);

test('play: never stuck', { timeout: 120_000 }, async () => {
  const crammed: Spec = { ...SPECS.big[8]!, blocks: 12, targets: 2, power: 2, gates: 2, patrols: 2, link: true };
  const boards: Level[] = [
    ...shipped.map((s) => s.level),
    ...Array.from({ length: 40 }, (_, seed) => generate(crammed, seed)),
    ...Array.from({ length: 40 }, (_, i) => generate(SPECS.big[5 + (i % 5)]!, 5000 + i)),
  ];
  const all = boards.filter((b) => b.gates.length === 2 && b.lanes.length > 0 && b.link !== null);
  expect(all.length, 'some boards have links, two gates and walkers at once').toBeGreaterThan(5);

  // `on` follows the solver, so that random play also gets deep into a level.
  const deed = fc.constantFrom('up', 'right', 'down', 'left', 'tick', 'on');
  // Not awaited, a failure would come after the test had passed.
  await fc.assert(
    fc.property(fc.constantFrom(...boards), fc.array(deed, { minLength: 20, maxLength: 70 }), (level, deeds) => {
      let state = createGame(level);
      for (const d of deeds) {
        const { state: next } = d === 'tick' ? tick(state) : move(state, d === 'on' ? (solve(state)?.[0] ?? 'up') : d);
        state = next;
        expect(sharedCells(state)).toEqual([]);
        expect(solve(state)).not.toBeNull();
      }
    }),
    { numRuns: 400, seed: 20251222 },
  );
});

/** Taps until the level is won, and returns how many it took. */
function tapToWin(level: Level, trail: Trail, most: number): number {
  const { clock, run } = handClock();
  const session = new Session(level, PACES[trail], clock);
  let bumped: number | null = null;
  session.on((e) => {
    if (e.type === 'called') bumped = e.gate;
    if (e.type === 'gateOpened') bumped = null;
  });
  let taps = 0;
  while (!session.getView().game.won && taps < most) {
    session.steer(wantedCell(session.getView().game, bumped));
    taps++;
    // Until the vehicle has stood still for a second, or a minute has gone by.
    for (let still = 0, all = 0; still < 1000 && all < 60_000; all += 100) {
      const before = session.getView().moves;
      run(100);
      expect(sharedCells(session.getView().game)).toEqual([]);
      still = before === session.getView().moves && session.getView().status !== 'arriving' ? still + 100 : 0;
      if (session.getView().game.won) break;
    }
  }
  const { won } = session.getView().game;
  session.dispose();
  return won ? taps : Infinity;
}

const MOST_TAPS = 20;

test('play: a child who only taps wins every shipped board', () => {
  const taps = Object.fromEntries(shipped.map(({ name, trail, level }) => [name, tapToWin(level, trail, MOST_TAPS)]));
  console.log('taps per board', JSON.stringify(taps));
  expect(Object.entries(taps).filter(([, n]) => n > MOST_TAPS)).toEqual([]);
});

test('play: a child who only taps wins 200 surprise boards', () => {
  const seeds = TRAILS.flatMap((trail) => Array.from({ length: 100 }, (_, i) => ({ trail, seed: i * 9973 })));
  const taps = seeds.map(({ trail, seed }) => ({ trail, seed, taps: tapToWin(getSurprise(trail, seed), trail, MOST_TAPS) }));
  console.log('most taps on a surprise board', Math.max(...taps.map((t) => t.taps)));
  expect(taps.filter((t) => t.taps > MOST_TAPS)).toEqual([]);
});
