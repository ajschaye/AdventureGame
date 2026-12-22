import type { Trail, World } from './engine/types.ts';

/** A win that the trail map has yet to show: the vehicle drives on from this level. */
export type Journey = { readonly world: World; readonly trail: Trail; readonly from: number };

let waiting: Journey | null = null;

export const planJourney = (journey: Journey): void => void (waiting = journey);

/** The journey for this map, handed over once. Any other map forgets it. */
export function takeJourney(world: World, trail: Trail): Journey | null {
  const journey = waiting;
  waiting = null;
  return journey?.world === world && journey.trail === trail ? journey : null;
}
