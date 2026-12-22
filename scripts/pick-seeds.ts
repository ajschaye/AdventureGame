// Prints a seed for each level, for SEEDS in src/engine/levels.ts. Run it with: node scripts/pick-seeds.ts
// The boards are all winnable; this picks ones whose shortest win is typical for the spec and grows along the trail.
import { generate } from '../src/engine/generate.ts';
import { createGame } from '../src/engine/rules.ts';
import { solve } from '../src/engine/solve.ts';
import { SPECS, TRAILS, WORLDS } from '../src/engine/levels.ts';

const SAMPLE = 400;
const mean = (all: readonly number[]) => all.reduce((sum, n) => sum + n, 0) / all.length;

for (const trail of TRAILS) {
  const samples = SPECS[trail].map((spec, level) =>
    Array.from({ length: SAMPLE }, (_, i) => {
      const seed = 1000 * (level + 1) + i;
      const board = generate(spec, seed);
      return { seed, fallback: board.fallback, tries: board.tries, steps: solve(createGame(board))?.length ?? NaN };
    }),
  );
  const means = samples.map((s) => mean(s.map((b) => b.steps)));
  // Levels whose means dip below the one before still have to feel a little longer.
  const goals = means.map((_, i) => Math.max(...means.slice(0, i + 1)) + i * 0.3);
  console.log(trail, 'fallbacks', samples.map((s) => s.filter((b) => b.fallback).length).join(' '), 'unsolved', samples.flat().filter((b) => Number.isNaN(b.steps)).length);
  console.log('  tries', samples.map((s) => mean(s.map((b) => b.tries)).toFixed(0)).join(' '));
  console.log('  mean', means.map((m) => m.toFixed(1)).join(' '));
  WORLDS.forEach((world, w) => {
    const picks = samples.map((s, level) => {
      const near = s.filter((b) => !b.fallback).sort((a, b) => Math.abs(a.steps - goals[level]!) - Math.abs(b.steps - goals[level]!) || a.seed - b.seed);
      return near[w]!;
    });
    const steps = picks.map((p) => p.steps);
    console.log(`  ${world}: [${picks.map((p) => p.seed).join(', ')}] steps ${steps.join(' ')}; last three over first three ${(mean(steps.slice(7)) / mean(steps.slice(0, 3))).toFixed(2)}`);
  });
}
