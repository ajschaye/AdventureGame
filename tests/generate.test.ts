import * as fc from 'fast-check';
import { expect, test } from 'vitest';
import { generate } from '../src/engine/generate.ts';
import { TRAILS, SPECS } from '../src/engine/levels.ts';
import { createGame } from '../src/engine/rules.ts';
import { solve } from '../src/engine/solve.ts';
import type { Level, Spec } from '../src/engine/types.ts';

const RUNS_PER_SPEC = 60;

function expectSound(level: Level, spec: Spec) {
  const { w, h, start, targets, pickups, pieces, blocked, gates, link, lanes } = level;
  expect([w, h]).toEqual([spec.w, spec.h]);

  const dressed = pieces.flatMap((p) => p.cells);
  expect(new Set(dressed).size, 'no two pieces overlap').toBe(dressed.length);
  expect(blocked, 'pieces stand on blocked cells').toEqual(expect.arrayContaining(dressed));
  if (!level.fallback) expect(new Set(blocked).size, 'as many blocked cells as the spec says').toBe(spec.blocks);

  const free = [start, ...pickups, ...gates.flatMap((g) => [g.cell, g.button]), ...(link ?? []), ...lanes.flat()];
  const special = [...free, ...targets.flatMap((t) => t.cells)];
  expect(new Set(special).size, 'nothing shares a cell').toBe(special.length);
  expect(special.filter((c) => blocked.includes(c)), 'nothing that matters is blocked').toEqual([]);
  expect([...special, ...blocked].filter((c) => !(c >= 0 && c < w * h)), 'all of it is on the board').toEqual([]);

  const squares = [...pieces.filter((p) => p.kind === 'big'), ...targets.filter((t) => t.cells.length > 1)];
  for (const { cell, cells } of squares) {
    expect(cell % w, 'a 2x2 does not wrap round the side').toBeLessThan(w - 1);
    expect(cells).toEqual([cell, cell + 1, cell + w, cell + w + 1]);
  }

  // Tall art covers the cell above it on the screen: (x, y-1) upright, and (x-1, y) when the view is turned.
  const tall = [...targets.map((t) => t.cells), ...gates.map((g) => [g.cell])];
  const covered = tall.flatMap((cells) =>
    cells.flatMap((c) => [c - w, c % w === 0 ? -1 : c - 1]).filter((c) => c >= 0 && !cells.includes(c)),
  );
  const mustShow = [...pickups, ...gates.map((g) => g.button), ...(link ?? [])];
  expect(mustShow.filter((c) => covered.includes(c)), 'nothing to find is hidden behind tall art').toEqual([]);

  expect(solve(createGame(level)), 'it can be won').not.toBeNull();
}

const specs = TRAILS.flatMap((trail) => SPECS[trail].map((spec, i) => ({ name: `${trail} ${i + 1}`, spec })));

test.each(specs)('generate: any spec and seed gives a sound board ($name)', { timeout: 60_000 }, async ({ spec }) => {
  // Not awaited, a failure would come after the test had passed.
  await fc.assert(
    fc.property(fc.integer({ min: 0, max: 0xffffffff }), (seed) => {
      const level = generate(spec, seed);
      expectSound(level, spec);
      expect(level.tries).toBeLessThanOrEqual(400);
      expect(generate(spec, seed)).toEqual(level);
    }),
    { numRuns: RUNS_PER_SPEC, seed: 20251222 },
  );
});

test('generate: a spec too crowded to satisfy still gives a playable board', { timeout: 60_000 }, () => {
  const roomy: Spec = { ...SPECS.big[9]!, finale: false, targets: 2, power: 2 };
  const crowded: Spec = { ...roomy, blocks: roomy.w * roomy.h };
  // Even the simple board has no room for this many things to fetch, so only the empty one is left.
  const hopeless: Spec = { ...roomy, power: roomy.w * roomy.h };
  for (let seed = 0; seed < 5; seed++) {
    for (const spec of [crowded, hopeless]) {
      const level = generate(spec, seed);
      expect(level.fallback).toBe(true);
      expect(level.tries).toBeLessThanOrEqual(400);
      expectSound(level, spec);
    }
  }
  expect(generate(hopeless, 1).targets).toHaveLength(1);
});
