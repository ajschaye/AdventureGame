import type { Cell, Dir } from './types.ts';

export const DIRS: readonly Dir[] = ['up', 'right', 'down', 'left'];

type Size = { readonly w: number; readonly h: number };

export const xOf = ({ w }: Size, cell: Cell) => cell % w;
export const yOf = ({ w }: Size, cell: Cell) => Math.floor(cell / w);

/** The next cell in a direction, or null at the edge of the board. */
export function step({ w, h }: Size, cell: Cell, dir: Dir): Cell | null {
  const x = cell % w;
  const y = Math.floor(cell / w);
  switch (dir) {
    case 'up':
      return y > 0 ? cell - w : null;
    case 'right':
      return x < w - 1 ? cell + 1 : null;
    case 'down':
      return y < h - 1 ? cell + w : null;
    case 'left':
      return x > 0 ? cell - 1 : null;
  }
}

export function neighbours(size: Size, cell: Cell): Cell[] {
  return DIRS.map((dir) => step(size, cell, dir)).filter((c): c is Cell => c !== null);
}

export function distance(size: Size, a: Cell, b: Cell): number {
  return Math.abs(xOf(size, a) - xOf(size, b)) + Math.abs(yOf(size, a) - yOf(size, b));
}

/** Every cell reachable from `from` through cells that `open` accepts. */
export function flood(size: Size, from: Cell, open: (cell: Cell) => boolean): Set<Cell> {
  const seen = new Set([from]);
  // A Set visits items added while it is being read, so this is the whole search.
  for (const cell of seen) {
    for (const next of neighbours(size, cell)) if (open(next)) seen.add(next);
  }
  return seen;
}

export const square = ({ w }: Size, cell: Cell): Cell[] => [cell, cell + 1, cell + w, cell + w + 1];
