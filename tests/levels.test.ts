import { describe, expect, test } from 'vitest';
import { flood } from '../src/engine/grid.ts';
import { getLevel, getSurprise, LEVELS, SPECS, TRAILS, WORLDS } from '../src/engine/levels.ts';
import { createGame } from '../src/engine/rules.ts';
import { solve } from '../src/engine/solve.ts';
import type { Cell, Level } from '../src/engine/types.ts';

/** The board as a picture, with what stands where below it. A change to any of it shows in the snapshot. */
function picture(level: Level): string {
  const { w, h, pieces, gates, moment } = level;
  const marks = Array.from({ length: w * h }, () => '.');
  const mark = (sign: string, cells: readonly Cell[]) => cells.forEach((c) => (marks[c] = sign));
  mark('#', level.blocked);
  for (const { kind, cells } of pieces) mark({ big: 'B', obstacle: 'o', scenery: 's' }[kind], cells);
  mark('~', level.lanes.flat());
  mark('S', [level.start]);
  for (const t of level.targets) mark(t.needs > 1 ? 'F' : 'T', t.cells);
  mark('P', level.pickups);
  mark('L', level.link ?? []);
  gates.forEach((g, i) => (mark('12'[i]!, [g.cell]), mark('ab'[i]!, [g.button])));
  const rows = Array.from({ length: h }, (_, y) => marks.slice(y * w, (y + 1) * w).join(''));
  return [...rows, moment, pieces.map((p) => `${p.cell}:${p.variant}`).join(' ')].join('\n');
}

const mean = (all: readonly number[]) => all.reduce((sum, n) => sum + n, 0) / all.length;
const trails = WORLDS.flatMap((world) => TRAILS.map((trail) => ({ world, trail })));

describe.each(trails)('levels: the 40 shipped boards ($world $trail)', ({ world, trail }) => {
  const levels = Array.from({ length: LEVELS }, (_, i) => getLevel(world, trail, i + 1));

  test('match the snapshot', () => {
    expect(levels.map((level, i) => `${i + 1}\n${picture(level)}`).join('\n\n')).toMatchSnapshot();
  });

  test('hold what the table promises, and none is a fallback', () => {
    levels.forEach((level, i) => {
      const spec = SPECS[trail][i]!;
      const has = {
        fallback: level.fallback, targets: level.targets.length, power: level.pickups.length, gates: level.gates.length,
        patrols: level.lanes.length, link: level.link !== null, big: level.pieces.filter((p) => p.kind === 'big').length, blocks: level.blocked.length,
      };
      const { targets, power, gates, patrols, link, big, blocks } = spec;
      expect(has, `level ${i + 1}`).toEqual({ fallback: false, targets, power, gates, patrols, link, big, blocks });
      expect(level.w).toBeLessThanOrEqual(6);
      expect(level.h).toBeLessThanOrEqual(8);
    });
  });

  test('can be won, and get longer along the trail', () => {
    const steps = levels.map((level) => solve(createGame(level))?.length ?? NaN);
    expect(steps.filter(Number.isNaN)).toEqual([]);
    expect(mean(steps.slice(7)) / mean(steps.slice(0, 3))).toBeGreaterThanOrEqual(1.5);
  });

  test('end in a finale of three deliveries', () => {
    const { targets, pickups } = levels[9]!;
    expect(targets.map((t) => [t.cells.length, t.needs])).toEqual([[4, 3]]);
    expect(pickups).toHaveLength(3);
  });

  test('bring something new at least every third level', () => {
    const fun = levels.map((l) => [...(l.link ? ['toy'] : []), ...(l.moment === 'day' ? [] : [l.moment as string])]);
    const isNew = fun.map((now, i) => i > 0 && now.some((f) => !fun[i - 1]!.includes(f)));
    for (let i = 0; i + 3 <= LEVELS; i++) expect(isNew.slice(i, i + 3), `levels ${i + 1} to ${i + 3}`).toContain(true);
    const moments = levels.map((l) => l.moment);
    expect(moments).toEqual(expect.arrayContaining(['night', 'rain']));
    expect(moments.filter((m) => m === 'party')).toHaveLength(1);
  });
});

test('levels: Big gets its two gates and its room late on', () => {
  for (const world of WORLDS) {
    const late = [6, 7, 8, 9, 10].map((n) => getLevel(world, 'big', n));
    for (const level of late) expect(level.pieces.flatMap((p) => p.cells).length).toBeLessThanOrEqual(level.blocked.length / 2);
    const chained = late.slice(1).filter((l) => l.gates.length === 2);
    expect(chained.length).toBeGreaterThan(0);
    for (const level of chained) {
      const [first, second] = level.gates;
      const solid = [...level.blocked, ...level.targets.flatMap((t) => t.cells)];
      const reach = (shut: readonly Cell[]) => flood(level, level.start, (c) => !solid.includes(c) && !shut.includes(c));
      expect(reach([first!.cell, second!.cell]).has(first!.button)).toBe(true);
      expect(reach([first!.cell]).has(second!.button), 'the first gate hides the second button').toBe(false);
      expect(reach([second!.cell]).has(second!.button)).toBe(true);
    }
  }
});

test('levels: a surprise is like levels 6 to 9, and never a finale', () => {
  for (const trail of TRAILS) {
    const shapes = SPECS[trail].slice(5, 9).map((s) => JSON.stringify([s.w, s.h, s.targets, s.gates, s.patrols, s.link]));
    const boards = Array.from({ length: 40 }, (_, seed) => getSurprise(trail, seed * 7919)).filter((l) => !l.fallback);
    const seen = boards.map((l) => JSON.stringify([l.w, l.h, l.targets.length, l.gates.length, l.lanes.length, l.link !== null]));
    expect(new Set(seen)).toEqual(new Set(shapes));
    expect(boards.flatMap((l) => l.targets).filter((t) => t.needs !== 1)).toEqual([]);
  }
});
