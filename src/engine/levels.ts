import { generate } from './generate.ts';
import type { Level, Moment, Spec, Trail, World } from './types.ts';

export const WORLDS: readonly World[] = ['town', 'sea'];
export const TRAILS: readonly Trail[] = ['little', 'big'];
export const LEVELS = 10;

const spec = (w: number, h: number, blocks: number, big: number, targets: number, power: number, extra: Partial<Spec> = {}): Spec => ({
  w, h, blocks, big, targets, power, gates: 0, patrols: 0, link: false, finale: false, dressed: 0.75, ...extra,
});

const BIG_LATE = 0.5;

/** The whole difficulty curve. After a change here, run scripts/pick-seeds.ts and play the boards. */
export const SPECS: Readonly<Record<Trail, readonly Spec[]>> = {
  //   w  h  blocks 2x2 targets power
  little: [
    spec(4, 5, 7, 0, 1, 0),
    spec(4, 5, 8, 0, 1, 0),
    spec(5, 5, 9, 0, 1, 1),
    spec(5, 5, 9, 0, 1, 1, { link: true }),
    spec(5, 6, 10, 1, 1, 1),
    spec(5, 6, 10, 0, 2, 2),
    spec(5, 6, 10, 1, 2, 2, { patrols: 1 }),
    spec(5, 7, 12, 1, 2, 2, { link: true }),
    spec(5, 7, 11, 1, 2, 2, { patrols: 1 }),
    spec(6, 7, 12, 1, 1, 3, { finale: true }),
  ],
  big: [
    spec(5, 6, 9, 1, 1, 1),
    spec(5, 7, 12, 1, 2, 2, { link: true }),
    spec(6, 7, 14, 1, 2, 2, { patrols: 1 }),
    spec(6, 7, 14, 1, 1, 1, { gates: 1 }),
    spec(6, 7, 14, 1, 2, 2, { gates: 1 }),
    spec(6, 8, 16, 1, 3, 3, { link: true, patrols: 1, dressed: BIG_LATE }),
    spec(6, 8, 17, 1, 2, 2, { gates: 2, dressed: BIG_LATE }),
    spec(6, 8, 16, 1, 3, 3, { gates: 1, link: true, dressed: BIG_LATE }),
    spec(6, 8, 16, 1, 3, 3, { gates: 2, patrols: 1, dressed: BIG_LATE }),
    spec(6, 8, 15, 1, 1, 3, { gates: 2, patrols: 1, finale: true, dressed: BIG_LATE }),
  ],
};

/** The worlds take turns, so a child who plays both is still surprised. */
export const MOMENTS: Readonly<Record<World, Readonly<Record<Trail, readonly Moment[]>>>> = {
  town: {
    little: ['day', 'rain', 'day', 'day', 'night', 'day', 'party', 'day', 'rain', 'day'],
    big: ['day', 'day', 'night', 'day', 'rain', 'day', 'night', 'party', 'rain', 'day'],
  },
  sea: {
    little: ['day', 'night', 'day', 'day', 'rain', 'day', 'party', 'day', 'night', 'day'],
    big: ['day', 'day', 'rain', 'day', 'night', 'day', 'rain', 'party', 'night', 'day'],
  },
};

export const SEEDS: Readonly<Record<World, Readonly<Record<Trail, readonly number[]>>>> = {
  town: {
    little: [1004, 2000, 3003, 4001, 5005, 6016, 7012, 8015, 9010, 10008],
    big: [1001, 2005, 3007, 4004, 5002, 6011, 7003, 8023, 9020, 10009],
  },
  sea: {
    little: [1005, 2003, 3011, 4005, 5024, 6044, 7017, 8026, 9036, 10025],
    big: [1012, 2014, 3015, 4008, 5007, 6023, 7031, 8030, 9048, 10068],
  },
};

/** `level` counts from 1. */
export const getLevel = (world: World, trail: Trail, level: number): Level => ({
  ...generate(SPECS[trail][level - 1]!, SEEDS[world][trail][level - 1]!),
  moment: MOMENTS[world][trail][level - 1]!,
});

const SURPRISE_MOMENTS: readonly Moment[] = ['night', 'rain', 'party', 'day', 'night'];

/**
 * An endless board, in the style of levels 6 to 9. The same seed always gives the same board. Once a child has found
 * everything the presents hold, each one is a party.
 */
export const getSurprise = (trail: Trail, seed: number, party = false): Level => ({
  ...generate(SPECS[trail][5 + (seed % 4)]!, seed),
  moment: party ? 'party' : SURPRISE_MOMENTS[seed % 5]!,
});
