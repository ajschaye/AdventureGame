import type { Cell, Dir, Link } from './types.ts';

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

type Linked = Size & { readonly link: Link | null };

/** Where a move ends: the next cell, or the far end when that cell is linked. */
export const landing = ({ link }: Pick<Linked, 'link'>, into: Cell): Cell =>
  link === null ? into : into === link[0] ? link[1] : into === link[1] ? link[0] : into;

/** Every cell the vehicle can stand on, from `from`, moving only into cells that `open` accepts. */
export function flood(board: Linked, from: Cell, open: (cell: Cell) => boolean): Set<Cell> {
  const seen = new Set([from]);
  // A Set visits items added while it is being read, so this is the whole search.
  for (const cell of seen) {
    for (const next of neighbours(board, cell)) if (open(next)) seen.add(landing(board, next));
  }
  return seen;
}

export const square = ({ w }: Size, cell: Cell): Cell[] => [cell, cell + 1, cell + w, cell + w + 1];

/**
 * The cells that tall art covers: the one above on the screen, both as the board is and when the view turns it a
 * quarter. Nothing a child has to find may stand there.
 */
export function shaded(size: Size, cells: readonly Cell[]): Cell[] {
  return cells
    .flatMap((c) => [step(size, c, 'up'), step(size, c, 'left')])
    .filter((c): c is Cell => c !== null && !cells.includes(c));
}
