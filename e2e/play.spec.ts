import { distance, neighbours, step } from '../src/engine/grid.ts';
import { getLevel, getSurprise } from '../src/engine/levels.ts';
import { roadBetween } from '../src/engine/route.ts';
import { createGame } from '../src/engine/rules.ts';
import { solve } from '../src/engine/solve.ts';
import type { Dir, Level } from '../src/engine/types.ts';
import { dirToScreen } from '../src/view/layout.ts';
import {
  boardOf, cellOf, expect, expectVehicle, LAPTOP, middleOf, name, open, openLevel, PHONE, readGame, saved, stored, TABLET_TURNED, tapCell, tapToWin, test,
  watch,
} from './support.ts';

const ARROWS: Record<Dir, string> = { up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', left: 'ArrowLeft' };
const LETTERS: Record<Dir, string> = { up: 'w', right: 'd', down: 's', left: 'a' };

test.describe('on a phone', () => {
  test.use({ viewport: PHONE, hasTouch: true });

  test('first play: title to second level [W]', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('world-town').tap();
    await expect(page.getByTestId('stop-1')).toHaveAttribute('data-state', 'next');
    await page.getByTestId('stop-1').tap();

    const first = getLevel('town', 'little', 1);
    await expect(boardOf(page)).toBeVisible();
    await expect(page.locator('[data-gate]'), 'a level without a gate says nothing of one').toHaveCount(0);
    const hand = page.locator('[data-hand]');
    const [x, y] = (await hand.getAttribute('data-hand'))!.split(',').map(Number) as [number, number];
    await tapCell(page, first, y * first.w + x);
    await expect(boardOf(page)).not.toHaveAttribute('data-vehicle', name(first, first.start));
    await tapToWin(page, first);

    // It waits for the child.
    await expect(page.getByTestId('next')).toBeVisible();
    await page.waitForTimeout(2500);
    await expect(page.getByTestId('win')).toBeVisible();

    // One tap: the map, the drive, and the next level by itself.
    await page.getByTestId('next').tap();
    await expect(page.getByTestId('trail')).toBeVisible();
    await expect(page).toHaveURL(/#\/town\/little\/2$/);
    const second = getLevel('town', 'little', 2);
    await expectVehicle(page, second, second.start);
    await tapCell(page, second, second.targets[0]!.cell);
    await expect(boardOf(page)).not.toHaveAttribute('data-vehicle', name(second, second.start));

    // The next visit.
    await page.getByTestId('home').tap();
    await expect(page.getByTestId('trail')).toBeVisible();
    await page.reload();
    await expect(page.getByTestId('stop-1')).toHaveAttribute('data-state', 'done');
    await expect(page.getByTestId('stop-2')).toHaveAttribute('data-state', 'next');
    await expect(page.getByTestId('stop-3')).toHaveAttribute('data-state', 'asleep');
    await page.getByTestId('home').tap();
    await page.getByTestId('trail-big').tap();
    await page.getByTestId('world-town').tap();
    await expect(page.getByTestId('stop-1')).toHaveAttribute('data-state', 'next');
    await expect(page.locator('[data-state="done"]')).toHaveCount(0);
    await page.goto('/#/');
    await page.reload();
    await expect(page.getByTestId('trail-big')).toHaveAttribute('aria-pressed', 'true');
  });

  test('the prize flies out of the last target helped', async ({ page }) => {
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (frames, options) {
        if (this.matches('.prize')) {
          const { x, y, width, height } = this.getBoundingClientRect();
          const [, dx, dy] = /translate\((.+)px, (.+)px\)/.exec(String((frames as Keyframe[])[0]!['transform']))!.map(Number) as [number, number, number];
          document.body.dataset['flight'] = JSON.stringify({ x: x + width / 2 + dx, y: y + height / 2 + dy });
        }
        return animate.call(this, frames, options);
      };
    });
    for (const last of [0, 1] as const) {
      const level = await openLevel(page, 'town', 'little', 6);
      expect(level.targets).toHaveLength(2);
      for (const [i, cell] of level.pickups.entries()) {
        await tapCell(page, level, cell);
        await expect(boardOf(page)).toHaveAttribute('data-power', String(i + 1));
      }
      for (const target of [level.targets[1 - last]!, level.targets[last]!]) {
        await expect(boardOf(page)).toHaveAttribute('data-status', 'playing');
        await tapCell(page, level, target.cell);
        await expect(cellOf(page, level, target.cell)).toHaveAttribute('data-left', '0');
      }
      await expect(page.locator('body[data-flight]')).toHaveCount(1);
      const from = JSON.parse((await page.locator('body').getAttribute('data-flight'))!);
      const house = await middleOf(cellOf(page, level, level.targets[last]!.cell));
      expect(Math.hypot(from.x - house.x, from.y - house.y), `number ${last + 1} in the level's list was last`).toBeLessThan(10);
      // Only a new sticker flies.
      await page.evaluate(() => localStorage.clear());
    }
  });

  test('leave mid-spray', async ({ page }) => {
    const level = await openLevel(page, 'town', 'little', 1);
    await tapCell(page, level, level.targets[0]!.cell);
    await expect(boardOf(page)).toHaveAttribute('data-status', 'arriving');
    await page.getByTestId('home').tap();
    await expect(page.getByTestId('trail')).toBeVisible();
    // Longer than the spray and the pause before the win screen.
    await page.waitForTimeout(3000);
    await expect(page.getByTestId('trail')).toBeVisible();
    await expect(page.getByTestId('win')).toHaveCount(0);
    await expect(page.getByTestId('stop-1')).toHaveAttribute('data-state', 'done');
    await page.reload();
    await page.getByTestId('stop-1').tap();
    await expectVehicle(page, level, level.start);
    await expect(boardOf(page)).toHaveAttribute('data-status', 'playing');
    await expect(cellOf(page, level, level.targets[0]!.cell)).toHaveAttribute('data-left', '1');
  });

  test.describe('with nine levels won', () => {
    test.use({ storageState: saved({ wins: { 'town/little': [1, 2, 3, 4, 5, 6, 7, 8, 9] } }) });

    test('finale and present', async ({ page }) => {
      await open(page, 'town/little');
      const present = page.getByTestId('stop-11');
      await expect(present).toHaveAttribute('data-state', 'asleep');
      await present.tap();
      await expect(present.locator('.locked-wobble')).toHaveCount(1);
      await expect(page).toHaveURL(/#\/town\/little$/);

      await page.getByTestId('stop-10').tap();
      await expect(boardOf(page)).toBeVisible();
      const left: number[] = [];
      await tapToWin(page, getLevel('town', 'little', 10), (game) => left.push(3 - game.given[0]!));
      expect([...new Set(left)]).toEqual([3, 2, 1, 0]);

      await page.getByTestId('next').tap();
      await expect(page.getByTestId('parade')).toBeVisible();
      await expect(page).toHaveURL(/surprise\/\d+$/);

      const blocked = () => page.locator('[data-kind="blocked"]').evaluateAll((cells) => cells.map((c) => (c as HTMLElement).dataset['cell']));
      await expect(boardOf(page)).toBeVisible();
      const before = await blocked();
      await page.reload();
      await expect(boardOf(page)).toBeVisible();
      expect(await blocked()).toEqual(before);
      expect(before.length).toBeGreaterThan(5);

      await tapToWin(page, getSurprise('little', Number(page.url().split('/').at(-1))));
      const win = page.getByTestId('win');
      await expect(win).toHaveAttribute('data-prize', 'look');
      const look = (await win.locator('[data-new-look]').getAttribute('data-new-look'))!;
      expect(Number(look), 'not the one from the start').toBeGreaterThan(0);
      await page.getByTestId('next').tap();

      const rider = page.getByTestId('trail-vehicle');
      await expect(rider).toHaveAttribute('data-look', look);
      await rider.tap();
      await expect(rider).toHaveAttribute('data-look', '0');
      await rider.tap();
      await expect(rider).toHaveAttribute('data-look', look);
      await page.reload();
      await expect(rider).toHaveAttribute('data-look', look);

      // A level won before: the look is there in play, and its sticker is not called new.
      const first = await openLevel(page, 'town', 'little', 1);
      await expect(page.getByTestId('vehicle')).toHaveAttribute('data-look', look);
      await tapToWin(page, first);
      await expect(win.locator('[data-sticker="1"]')).toBeVisible();
      await expect(win.locator('[data-new]')).toHaveCount(0);
    });
  });

  test.describe('with a broken save', () => {
    test.use({ storageState: stored('{"trail":{},"wins":[[') });

    test('no audio, no speech, corrupt save', async ({ page }) => {
      await page.addInitScript(() => {
        for (const gone of ['AudioContext', 'webkitAudioContext', 'speechSynthesis', 'SpeechSynthesisUtterance']) {
          Object.defineProperty(window, gone, { value: undefined, configurable: true });
        }
      });
      await page.goto('/');
      await page.getByTestId('world-town').tap();
      await page.getByTestId('stop-1').tap();
      await expect(boardOf(page)).toBeVisible();
      await tapToWin(page, getLevel('town', 'little', 1));
      await expect(page.getByTestId('win').locator('[data-new]')).toBeVisible();
    });
  });

  test.describe('when something breaks', () => {
    test.use({ causesErrors: true });

    test('crash screen', async ({ page, problems }) => {
      await page.addInitScript(() => {
        window.ResizeObserver = class {
          constructor() {
            throw new Error('broken on purpose');
          }
        } as unknown as typeof ResizeObserver;
      });
      await page.goto('/');
      await page.getByTestId('world-town').tap();
      await page.getByTestId('stop-1').tap();
      const rescue = page.getByTestId('rescue');
      await expect(rescue).toBeVisible();
      expect(problems.filter((p) => !p.includes('broken on purpose'))).toEqual([]);
      await rescue.tap();
      await page.getByTestId('world-sea').tap();
      await expect(page.getByTestId('trail')).toBeVisible();
    });
  });
});

test.describe('on a laptop', () => {
  test.use({ viewport: LAPTOP });

  test('sea: two gates', async ({ page }) => {
    const n = [7, 8, 9, 10].find((i) => {
      const l = getLevel('sea', 'big', i);
      return l.gates.length === 2 && l.lanes.length === 0;
    })!;
    const level = await openLevel(page, 'sea', 'big', n);
    const start = createGame(level);
    const gateCells = level.gates.map((g) => g.cell);
    const behind = level.targets.find((t) => roadBetween(start, level.start, t.cell).some((c) => gateCells.includes(c)))!;
    const { x, y } = await middleOf(cellOf(page, level, behind.cell));
    await page.mouse.click(x, y);
    await expect(page.locator('[data-glow]')).toHaveCount(1);
    const stopped = await readGame(page, level);
    const gate = level.gates.find((g) => g.button === level.gates.find((h) => stopped.glowing.includes(name(level, h.button)))?.button)!;
    expect(distance(level, stopped.vehicle, gate.cell), 'it stands at the gate').toBe(1);
    await expect(cellOf(page, level, gate.cell)).toHaveAttribute('data-gate-state', 'shut');
    await expect(boardOf(page)).toHaveAttribute('data-gate', 'shut');

    const turned = (await boardOf(page).getAttribute('data-turned')) !== null;
    expect(turned).toBe(true);
    const opened: number[] = [];
    for (let presses = 0; presses < 120; presses++) {
      const game = await readGame(page, level);
      game.open.forEach((isOpen, i) => {
        if (!isOpen || opened.includes(i)) return;
        expect(game.vehicle, 'a gate opens only at its own button').toBe(level.gates[i]!.button);
        opened.push(i);
      });
      if (game.won) break;
      const dir = dirToScreen(turned, solve(game)![0]!);
      await page.keyboard.press((presses % 2 ? LETTERS : ARROWS)[dir]);
      await expect(async () => {
        const now = await readGame(page, level);
        expect(now.status === 'playing' || now.won).toBe(true);
        expect([now.vehicle, now.given]).not.toEqual([game.vehicle, game.given]);
      }).toPass({ intervals: [30], timeout: 15_000 });
    }
    expect(opened).toEqual([0, 1]);
    await expect(boardOf(page)).toHaveAttribute('data-gate', 'open');
    await expect(page.getByTestId('win').locator('[data-sticker]')).toHaveAttribute('data-set', 'big');
  });
});

test.describe('on a tablet', () => {
  test.use({ viewport: TABLET_TURNED, hasTouch: true });

  test('bump shows', async ({ page }) => {
    // An open cell with a wall beside it: one with something on it, and one with nothing.
    const find = (dressed: boolean) => {
      for (let n = 1; n <= 10; n++) {
        const level: Level = getLevel('town', 'little', n);
        const pieces = level.pieces.filter((p) => p.kind === 'obstacle').flatMap((p) => p.cells);
        const all = level.pieces.flatMap((p) => p.cells);
        for (const wall of level.blocked.filter((c) => (dressed ? pieces.includes(c) : !all.includes(c)))) {
          if (level.lanes.length === 0 && neighbours(level, level.start).includes(wall)) return { n, level, wall };
        }
      }
      throw new Error('no such level');
    };
    const intoWall = async ({ level, wall }: ReturnType<typeof find>) => {
      const dir = (['up', 'right', 'down', 'left'] as const).find((d) => step(level, level.start, d) === wall)!;
      await page.keyboard.press(ARROWS[dirToScreen(true, dir)]);
    };

    const dressed = find(true);
    await openLevel(page, 'town', 'little', dressed.n);
    const seen = await watch(page);
    const { x, y } = await middleOf(cellOf(page, dressed.level, dressed.wall));
    await tapCell(page, dressed.level, dressed.wall);
    const reacting = page.locator('[data-thing]:has([data-reacting])');
    await expect(reacting).toHaveCount(1);
    const box = (await reacting.boundingBox())!;
    expect(x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height, 'the one that was tapped').toBe(true);
    await expect(reacting).toHaveCount(0);
    expect((await seen()).some((s) => s.nudge), 'a tap on it moves nothing').toBe(false);
    await expectVehicle(page, dressed.level, dressed.level.start);

    await intoWall(dressed);
    await expect.poll(async () => (await seen()).some((s) => s.nudge && s.reacting === 1)).toBe(true);
    await expect.poll(async () => (await seen()).at(-1)).toMatchObject({ nudge: false, reacting: 0 });
    await expectVehicle(page, dressed.level, dressed.level.start);

    const bare = find(false);
    await openLevel(page, 'town', 'little', bare.n);
    const seenBare = await watch(page);
    await intoWall(bare);
    await expect.poll(async () => (await seenBare()).some((s) => s.nudge)).toBe(true);
    await expect(page.locator('[data-nudge]')).toHaveCount(0);
    await expectVehicle(page, bare.level, bare.level.start);
  });
});
