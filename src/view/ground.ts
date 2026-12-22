import { createRng, type Rng } from '../engine/rng.ts';
import type { Cell, Level } from '../engine/types.ts';
import { toScreen, type Layout, type Spot } from './layout.ts';

/** How far the world reaches past the stage on each side, in CSS pixels. */
export type Bleed = { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number };

/** The visible world in drawing units: 100 to a cell, with 0,0 at the board's top left corner. */
export type Ground = {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  /** Where the land meets the sky, or null when there is no room for sky. */
  readonly horizon: number | null;
};

export function groundOf({ cell, left, top, cols, rows }: Layout, stage: { width: number; height: number }, bleed: Bleed): Ground {
  const u = 100 / cell;
  const y0 = -(top + bleed.top) * u;
  return {
    x0: -(left + bleed.left) * u,
    y0,
    x1: Math.max(cols * 100, (stage.width - left + bleed.right) * u),
    y1: Math.max(rows * 100, (stage.height - top + bleed.bottom) * u),
    horizon: y0 < -95 ? Math.max(-150, y0 * 0.42 - 20) : null,
  };
}

/** The screen cells for which `test` is true. */
export function spots(level: Level, layout: Layout, test: (cell: Cell) => boolean): Spot[] {
  return [...Array(level.w * level.h).keys()].filter(test).map((cell) => toScreen(layout, cell));
}

/** The visible ground with a round-cornered hole where the board is, as an SVG path to fill by the even-odd rule. */
export const around = ({ x0, y0, x1, y1 }: Pick<Ground, 'x0' | 'y0' | 'x1' | 'y1'>, { cols, rows }: Layout): string => {
  const [out, r, w, h] = [22, 70, cols * 100, rows * 100];
  const hole = `M${r - out} ${-out}H${w + out - r}q${r} 0 ${r} ${r}V${h + out - r}q0 ${r} ${-r} ${r}H${r - out}q${-r} 0 ${-r} ${-r}V${r - out}q0 ${-r} ${r} ${-r}Z`;
  return `M${x0} ${y0}H${x1}V${y1}H${x0}Z${hole}`;
};

export type Decor = { readonly x: number; readonly y: number; readonly roll: number; readonly scale: number; readonly nearBoard: boolean };

/** Places for scenery on the land around the board, back to front. */
export function decor({ x0, y0, x1, y1, horizon }: Ground, { cols, rows }: Layout, seed: number): Decor[] {
  const rng = createRng(seed);
  const out: Decor[] = [];
  const first = rng();
  let count = 0;
  const top = horizon ?? y0 - 60;
  for (let row = Math.floor(top / 100); row <= Math.ceil(y1 / 100); row++) {
    for (let col = Math.floor(x0 / 100) - 1; col <= Math.ceil(x1 / 100); col++) {
      // Steps of the golden ratio spread the kinds out, where plain chance often puts three of one in a row.
      const roll = (first + ++count * 0.618034) % 1;
      const alone = rng();
      const x = col * 100 + 50 + jitter(rng, 26);
      const y = row * 100 + 78 + jitter(rng, 16);
      const scale = 0.85 + rng() * 0.45;
      const beside = row >= 0 && row < rows;
      if (beside && col >= 0 && col < cols) continue;
      if (y < top + 26) continue;
      // Crowded at the board's edge, and open country farther out.
      const away = Math.max(-col - 1, col - cols, -row - 1, row - rows);
      if (cols > 0 && away > 0 && alone < 0.5) continue;
      // Tall things just below the board would stand in front of its last row.
      out.push({ x: beside ? x + (col < 0 ? -30 : 30) : x, y: row === rows ? y + 26 : row === -1 ? Math.min(y, -26) : y, roll, scale, nearBoard: row === rows });
    }
  }
  return out;
}

export const jitter = (rng: Rng, by: number) => (rng() - 0.5) * 2 * by;
