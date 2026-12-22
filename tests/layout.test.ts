import { expect, test } from 'vitest';
import { DIRS, step } from '../src/engine/grid.ts';
import { getLevel } from '../src/engine/levels.ts';
import type { Dir } from '../src/engine/types.ts';
import { cellAt, dirFromScreen, dirToScreen, fitBoard, fromScreen, toScreen } from '../src/view/layout.ts';

const AHEAD: Record<Dir, readonly [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };

test.each([['portrait', 390, 600], ['landscape', 844, 340]] as const)('layout: cell and direction mapping (%s)', (_, width, height) => {
  const level = getLevel('sea', 'big', 10);
  const layout = fitBoard(level, width, height);
  expect(layout.turned).toBe(width > height);
  for (let cell = 0; cell < level.w * level.h; cell++) {
    const { x, y } = toScreen(layout, cell);
    expect(x >= 0 && x < layout.cols && y >= 0 && y < layout.rows).toBe(true);
    expect(fromScreen(layout, { x, y })).toBe(cell);
    expect(cellAt(layout, layout.left + (x + 0.5) * layout.cell, layout.top + (y + 0.5) * layout.cell)).toBe(cell);
    for (const dir of DIRS) {
      const screen = dirToScreen(layout.turned, dir);
      expect(dirFromScreen(layout.turned, screen)).toBe(dir);
      const next = step(level, cell, dir);
      if (next !== null) expect(toScreen(layout, next), `${dir} from ${cell}`).toEqual({ x: x + AHEAD[screen][0], y: y + AHEAD[screen][1] });
    }
  }
  const { x, y } = toScreen(layout, level.start);
  if (layout.turned) expect(x, 'the vehicle starts at the left').toBe(0);
  else expect(y, 'the vehicle starts at the bottom').toBe(layout.rows - 1);
});
