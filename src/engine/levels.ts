import { generate } from './generate.ts';
import type { Level, Spec, Trail, World } from './types.ts';

export const WORLDS: readonly World[] = ['town', 'sea'];
export const TRAILS: readonly Trail[] = ['little', 'big'];
export const LEVELS = 10;

const spec = (w: number, h: number, blocks: number, big: number, targets: number, power: number, gate: boolean, patrols: number): Spec => ({
  w, h, blocks, big, targets, power, gate, patrols,
});

/** The whole difficulty curve. After a change here, run scripts/pick-seeds.ts and play the boards. */
export const SPECS: Readonly<Record<Trail, readonly Spec[]>> = {
  //        w  h  blocks 2x2 targets power gate patrols
  little: [
    spec(4, 5, 7, 0, 1, 0, false, 0),
    spec(4, 5, 8, 0, 1, 0, false, 0),
    spec(5, 5, 9, 0, 1, 1, false, 0),
    spec(5, 5, 9, 1, 1, 1, false, 0),
    spec(5, 6, 10, 1, 1, 1, false, 0),
    spec(5, 6, 10, 0, 2, 2, false, 0),
    spec(5, 6, 10, 1, 2, 2, false, 1),
    spec(5, 7, 11, 1, 2, 2, false, 0),
    spec(5, 7, 11, 1, 2, 2, false, 1),
    spec(6, 7, 13, 1, 3, 3, false, 1),
  ],
  big: [
    spec(5, 6, 9, 1, 1, 1, false, 0),
    spec(5, 7, 12, 1, 2, 2, false, 0),
    spec(6, 7, 14, 1, 2, 2, false, 1),
    spec(6, 7, 14, 1, 1, 1, true, 0),
    spec(6, 8, 17, 1, 2, 2, true, 0),
    spec(6, 8, 16, 1, 3, 3, false, 1),
    spec(7, 8, 19, 2, 3, 3, true, 1),
    spec(7, 9, 21, 2, 3, 3, true, 1),
    spec(7, 9, 22, 2, 3, 3, true, 2),
    spec(7, 9, 22, 3, 4, 4, true, 2),
  ],
};

export const SEEDS: Readonly<Record<World, Readonly<Record<Trail, readonly number[]>>>> = {
  town: {
    little: [1004, 2000, 3000, 4008, 5055, 6000, 7060, 8002, 9002, 10001],
    big: [1001, 2009, 3036, 4002, 5003, 6007, 7003, 8030, 9003, 10012],
  },
  sea: {
    little: [1005, 2003, 3003, 4010, 5062, 6044, 7064, 8021, 9048, 10005],
    big: [1012, 2012, 3039, 4007, 5004, 6024, 7037, 8034, 9032, 10015],
  },
};

/** `level` counts from 1. */
export const getLevel = (world: World, trail: Trail, level: number): Level =>
  generate(SPECS[trail][level - 1]!, SEEDS[world][trail][level - 1]!);

/** An endless board, in the style of the trail's second half. The same seed always gives the same board. */
export const getSurprise = (trail: Trail, seed: number): Level => generate(SPECS[trail][5 + (seed % 5)]!, seed);
