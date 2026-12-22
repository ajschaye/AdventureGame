import type { World } from '../engine/types.ts';
import { Defs } from './common.tsx';
import { sea, SeaDefs } from './sea.tsx';
import { town, TownDefs } from './town.tsx';
import type { Theme } from './types.ts';

export const THEMES: Readonly<Record<World, Theme>> = { town, sea };

/** The paints that every drawing refers to. Rendered once, at the top of the page. */
export const Paints = () => (
  <Defs>
    <TownDefs />
    <SeaDefs />
  </Defs>
);
