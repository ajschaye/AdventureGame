import type { Cell, Dir, Level } from '../engine/types.ts';

/** How the board sits on the screen. The engine never knows that the view is turned. */
export type Layout = {
  readonly w: number;
  readonly h: number;
  /** In landscape the board is turned a quarter, so its long side runs across and the vehicle starts at the left. */
  readonly turned: boolean;
  readonly cols: number;
  readonly rows: number;
  /** The size of a cell, and the board's corner inside the stage, in CSS pixels. */
  readonly cell: number;
  readonly left: number;
  readonly top: number;
};

export type Spot = { readonly x: number; readonly y: number };

const MARGIN = 4;
/** Tall sprites on the top row need this much of a cell above it. */
const OVERHANG = 0.35;

export function fitBoard({ w, h }: Pick<Level, 'w' | 'h'>, width: number, height: number): Layout {
  const turned = width > height;
  const [cols, rows] = turned ? [h, w] : [w, h];
  const cell = Math.max(1, Math.floor(Math.min(width / cols, (height - 2 * MARGIN) / (rows + OVERHANG))));
  const spare = height - 2 * MARGIN - cell * (rows + OVERHANG);
  // Spare height goes mostly above the board, where the sky is.
  const top = MARGIN + cell * OVERHANG + spare * (turned ? 0.5 : 0.62);
  return { w, h, turned, cols, rows, cell, left: Math.round((width - cell * cols) / 2), top: Math.round(top) };
}

/** The screen column and row of an engine cell. */
export function toScreen({ w, h, turned }: Pick<Layout, 'w' | 'h' | 'turned'>, cell: Cell): Spot {
  const x = cell % w;
  const y = Math.floor(cell / w);
  return turned ? { x: h - 1 - y, y: x } : { x, y };
}

export function fromScreen({ w, h, turned }: Pick<Layout, 'w' | 'h' | 'turned'>, { x, y }: Spot): Cell {
  return turned ? (h - 1 - x) * w + y : y * w + x;
}

const TURNED: Readonly<Record<Dir, Dir>> = { up: 'right', right: 'down', down: 'left', left: 'up' };
const UNTURNED: Readonly<Record<Dir, Dir>> = { right: 'up', down: 'right', left: 'down', up: 'left' };

export const dirToScreen = (turned: boolean, dir: Dir): Dir => (turned ? TURNED[dir] : dir);
export const dirFromScreen = (turned: boolean, dir: Dir): Dir => (turned ? UNTURNED[dir] : dir);

/** The cell under a point on the stage, or the nearest one when the point is off the board. */
export function cellAt(layout: Layout, px: number, py: number): Cell {
  const clamp = (v: number, max: number) => Math.min(max, Math.max(0, Math.floor(v)));
  return fromScreen(layout, {
    x: clamp((px - layout.left) / layout.cell, layout.cols - 1),
    y: clamp((py - layout.top) / layout.cell, layout.rows - 1),
  });
}
