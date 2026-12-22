import { test as base, expect, type CDPSession, type Locator, type Page } from '@playwright/test';
import { distance } from '../src/engine/grid.ts';
import { getLevel } from '../src/engine/levels.ts';
import { roadBetween } from '../src/engine/route.ts';
import { createGame } from '../src/engine/rules.ts';
import type { Cell, Level, State, Trail, World } from '../src/engine/types.ts';
import type { Save } from '../src/save.ts';
import { wantedCell } from '../tests/support.ts';

export { expect };

/** Every test fails on a console error, an unhandled error or a failed request, unless it says that it causes one. */
export const test = base.extend<{ causesErrors: boolean; problems: string[] }>({
  causesErrors: [false, { option: true }],
  problems: [
    async ({ page, causesErrors }, use) => {
      const problems: string[] = [];
      page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
      page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
      // A page that reloads drops the requests it still had open, which is not a fault.
      page.on('requestfailed', (r) => r.failure()?.errorText !== 'net::ERR_ABORTED' && problems.push(`failed: ${r.url()}`));
      page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()}: ${r.url()}`));
      await use(problems);
      if (!causesErrors) expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export const PHONE = { width: 390, height: 664 };
export const TABLET = { width: 768, height: 1024 };
export const TABLET_TURNED = { width: 1024, height: 768 };
export const LAPTOP = { width: 1280, height: 720 };

/** Starts a test with this in storage. Unlike a script on each load, it is not put back on a reload. */
export const stored = (value: string) => ({
  cookies: [],
  origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'adventure-game:v1', value }] }],
});
export const saved = (save: Partial<Save>) => stored(JSON.stringify(save));

export const name = (level: Level, cell: Cell) => `${cell % level.w},${Math.floor(cell / level.w)}`;
export const boardOf = (page: Page) => page.getByTestId('board');
export const cellOf = (page: Page, level: Level, cell: Cell) => page.locator(`[data-cell="${name(level, cell)}"]`);

/** Opens an address as a fresh page, even when it is the one on screen. */
export async function open(page: Page, hash: string): Promise<void> {
  await page.goto('about:blank');
  await page.goto(`/#/${hash}`);
}

export async function openLevel(page: Page, world: World, trail: Trail, n: number): Promise<Level> {
  await open(page, `${world}/${trail}/${n}`);
  await expect(boardOf(page)).toHaveAttribute('data-status', 'playing');
  return getLevel(world, trail, n);
}

export type At = { readonly x: number; readonly y: number };

export async function middleOf(locator: Locator): Promise<At> {
  const box = (await locator.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Taps a cell by its place on the screen, as a finger does, whatever is drawn on top of it. */
export async function tapCell(page: Page, level: Level, cell: Cell): Promise<void> {
  const { x, y } = await middleOf(cellOf(page, level, cell));
  await page.touchscreen.tap(x, y);
}

export const expectVehicle = (page: Page, level: Level, cell: Cell) =>
  expect(boardOf(page)).toHaveAttribute('data-vehicle', name(level, cell));

/** The game as the page shows it. Walkers are left out, since the solver keeps off their lanes. */
export async function readGame(page: Page, level: Level): Promise<State & { status: string; glowing: string[] }> {
  const seen = await page.evaluate(() => {
    const board = document.querySelector<HTMLElement>('[data-testid="board"]')!;
    const cells = [...board.querySelectorAll<HTMLElement>('[data-cell]')].map((c) => ({ ...c.dataset }));
    return { ...board.dataset, cells } as { status: string; power: string; vehicle: string; cells: Record<string, string>[] };
  });
  const cell = new Map(seen.cells.map((c) => [c['cell']!, c]));
  const at = (c: Cell) => cell.get(name(level, c))!;
  const [x, y] = seen.vehicle.split(',').map(Number) as [number, number];
  const given = level.targets.map((t) => t.needs - Number(at(t.cell)['left']));
  return {
    ...createGame(level),
    vehicle: y * level.w + x,
    power: Number(seen.power),
    pickups: level.pickups.filter((c) => at(c)['kind'] === 'power'),
    given,
    open: level.gates.map((g) => at(g.cell)['gateState'] === 'open'),
    won: given.every((n, i) => n === level.targets[i]!.needs),
    status: seen.status,
    glowing: seen.cells.filter((c) => 'glow' in c).map((c) => c['cell']!),
  };
}

/** Plays as a child who only taps, until the last delivery. `seen` gets the game after each tap has had its effect. */
export async function tapToWin(page: Page, level: Level, seen: (game: State) => void = () => {}): Promise<void> {
  let bumped: number | null = null;
  for (let taps = 0; taps < 30; taps++) {
    const game = await readGame(page, level);
    seen(game);
    if (game.won) return;
    const effect = (g: Awaited<ReturnType<typeof readGame>>) => JSON.stringify([g.power, g.given, g.open, g.glowing]);
    const before = effect(game);
    const glowing = level.gates.findIndex((g) => game.glowing.includes(name(level, g.button)));
    if (glowing >= 0) bumped = glowing;
    if (bumped !== null && game.open[bumped]) bumped = null;
    await tapCell(page, level, wantedCell(game, bumped));
    await expect(async () => {
      const now = await readGame(page, level);
      expect(effect(now)).not.toBe(before);
      expect(now.won || now.status === 'playing').toBe(true);
    }).toPass({ timeout: 20_000, intervals: [50] });
  }
  throw new Error('not won after 30 taps');
}

export async function winLittleOne(page: Page): Promise<void> {
  await tapToWin(page, await openLevel(page, 'town', 'little', 1));
  await expect(page.getByTestId('win')).toBeVisible();
}

/** A cell with a wall in the straight way to it, so that a drive there has to go round. */
export function roundTheCorner(level: Level): Cell {
  const game = createGame(level);
  const cells = Array.from({ length: level.w * level.h }, (_, c) => c).filter(
    (c) => !level.blocked.includes(c) && !level.targets.some((t) => t.cells.includes(c)) && c !== level.start,
  );
  const detour = (c: Cell) => roadBetween(game, level.start, c).length - 1 - distance(level, level.start, c);
  return cells.sort((a, b) => detour(b) - detour(a))[0]!;
}

/** `nudges` counts them, because a second one can follow the first without a gap. */
type Seen = { vehicle: string; nudge: boolean; nudges: number; reacting: number };

/** Notes, once a frame, each change in what the page shows, so that nothing short is missed. */
export async function watch(page: Page): Promise<() => Promise<Seen[]>> {
  const notes = await page.evaluateHandle(() => {
    const list: Seen[] = [];
    let nudged: Element | null = null;
    let nudges = 0;
    const look = () => {
      const board = document.querySelector<HTMLElement>('[data-testid="board"]');
      if (board) {
        // Each nudge draws the vehicle anew.
        const nudge = board.querySelector('[data-nudge]');
        if (nudge && nudge !== nudged) nudges++;
        nudged = nudge;
        const now = { vehicle: board.dataset['vehicle']!, nudge: !!nudge, nudges, reacting: board.querySelectorAll('[data-reacting]').length };
        if (JSON.stringify(now) !== JSON.stringify(list.at(-1))) list.push(now);
      }
      requestAnimationFrame(look);
    };
    look();
    return list;
  });
  return () => notes.jsonValue();
}

/** Real touches in Chromium. Each call lists every finger that is down after it, or says that the system took them away. */
export async function fingers(page: Page): Promise<(points: Readonly<Record<number, At>>, taken?: 'taken') => Promise<void>> {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  let down: Readonly<Record<number, At>> = {};
  return async (points, taken) => {
    const listed = (all: Readonly<Record<number, At>>) => Object.entries(all).map(([id, { x, y }]) => ({ id: Number(id), x, y }));
    const touchPoints = listed(points);
    const lifted = listed(down).filter(({ id }) => !(id in points));
    const more = touchPoints.length > Object.keys(down).length;
    down = points;
    if (taken || touchPoints.length === 0) return void (await cdp.send('Input.dispatchTouchEvent', { type: taken ? 'touchCancel' : 'touchEnd', touchPoints: [] }));
    // While others stay down, a finger lifts only when the end of the touch names it.
    if (lifted.length > 0) return void (await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: lifted }));
    await cdp.send('Input.dispatchTouchEvent', { type: more ? 'touchStart' : 'touchMove', touchPoints });
  };
}

/**
 * A quick stroke. The game calls it a swipe only within 250 ms, so nothing here waits for an answer: on a slow machine
 * the answers alone take longer than that.
 */
export async function flick(finger: { down(at: At): Promise<unknown>; move(at: At): Promise<unknown>; up(): Promise<unknown> }, from: At, to: At): Promise<void> {
  await Promise.all([finger.down(from), finger.move(to), finger.up()]);
}

/** Moves one finger or the mouse along a straight line. */
export async function glide(move: (at: At) => Promise<void>, from: At, to: At, steps = 8): Promise<void> {
  for (let i = 1; i <= steps; i++) await move({ x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
}
