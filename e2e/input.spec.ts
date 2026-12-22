import { distance, step } from '../src/engine/grid.ts';
import { getLevel } from '../src/engine/levels.ts';
import { createRng } from '../src/engine/rng.ts';
import { roadBetween } from '../src/engine/route.ts';
import { createGame } from '../src/engine/rules.ts';
import { solve } from '../src/engine/solve.ts';
import type { Dir } from '../src/engine/types.ts';
import { dirToScreen } from '../src/view/layout.ts';
import {
  boardOf, cellOf, expect, expectVehicle, fingers, glide, middleOf, name, openLevel, readGame, roundTheCorner, saved, TABLET, TABLET_TURNED, tapCell, test,
  watch, winLittleOne, type At,
} from './support.ts';

const AHEAD: Record<Dir, At> = { up: { x: 0, y: -1 }, right: { x: 1, y: 0 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 } };

test.use({ viewport: TABLET_TURNED, hasTouch: true });

test('inputs reach the vehicle [W]', async ({ page, browserName }) => {
  test.setTimeout(90_000);
  const level = getLevel('town', 'little', 3);
  const corner = roundTheCorner(level);
  expect(roadBetween(createGame(level), level.start, corner).length - 1).toBeGreaterThan(distance(level, level.start, corner));
  const firstDir = solve(createGame(level))![0]!;
  const oneStep = step(level, level.start, firstDir)!;
  const way = AHEAD[dirToScreen(true, firstDir)];
  const fresh = async () => {
    await openLevel(page, 'town', 'little', 3);
    await page.evaluate(() => window.addEventListener('pointercancel', () => (document.body.dataset['cancelled'] = ''), true));
    const vehicle = await middleOf(cellOf(page, level, level.start));
    // A swipe starts away from the vehicle, or it would be a drag.
    const away = await middleOf(cellOf(page, level, level.w + 1));
    return { vehicle, away, swiped: { x: away.x + way.x * 90, y: away.y + way.y * 90 }, corner: await middleOf(cellOf(page, level, corner)) };
  };
  const still = async () => {
    await expect(page.locator('body[data-cancelled]')).toHaveCount(0);
    const scrolled = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.scrollTop || e.scrollLeft).length + scrollX + scrollY);
    expect(scrolled, 'nothing scrolled').toBe(0);
  };
  const staysAt = async (cell: number) => {
    await expectVehicle(page, level, cell);
    await page.waitForTimeout(700);
    await expectVehicle(page, level, cell);
    await still();
  };

  await test.step('tap', async () => {
    await fresh();
    await tapCell(page, level, corner);
    await staysAt(corner);
  });
  await test.step('mouse drag', async () => {
    const at = await fresh();
    await page.mouse.move(at.vehicle.x, at.vehicle.y);
    await page.mouse.down();
    await glide(({ x, y }) => page.mouse.move(x, y), at.vehicle, at.corner);
    await page.mouse.up();
    await staysAt(corner);
  });
  await test.step('mouse swipe', async () => {
    const at = await fresh();
    await page.mouse.move(at.away.x, at.away.y);
    await page.mouse.down();
    await page.mouse.move(at.swiped.x, at.swiped.y);
    await page.mouse.up();
    await staysAt(oneStep);
  });
  await test.step('key', async () => {
    await fresh();
    await page.keyboard.press({ up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', left: 'ArrowLeft' }[dirToScreen(true, firstDir)]);
    await staysAt(oneStep);
  });
  if (browserName === 'chromium') {
    const touch = await fingers(page);
    await test.step('touch drag', async () => {
      const at = await fresh();
      await touch({ 1: at.vehicle });
      await glide((p) => touch({ 1: p }), at.vehicle, at.corner);
      await touch({});
      await staysAt(corner);
    });
    await test.step('touch swipe', async () => {
      const at = await fresh();
      await touch({ 1: at.away });
      await touch({ 1: at.swiped });
      await touch({});
      await staysAt(oneStep);
    });
  }
  await test.step('through a tunnel', async () => {
    const linked = getLevel('town', 'little', 4);
    const game = createGame(linked);
    const open = Array.from({ length: linked.w * linked.h }, (_, c) => c).filter((c) => !linked.blocked.includes(c) && !linked.targets.some((t) => t.cells.includes(c)));
    const past = open.find((c) => !linked.link!.includes(c) && roadBetween(game, linked.start, c).some((r) => linked.link!.includes(r)))!;
    const near = roadBetween(game, linked.start, past).find((c) => linked.link!.includes(c))!;
    await openLevel(page, 'town', 'little', 4);
    const seen = await watch(page);
    const farEnd = (await cellOf(page, linked, near).getAttribute('data-link'))!;
    await tapCell(page, linked, past);
    await expectVehicle(page, linked, past);
    expect((await seen()).map((s) => s.vehicle)).toContain(farEnd);
  });
});

test('rotate mid-step', async ({ page }) => {
  await page.setViewportSize(TABLET);
  const level = await openLevel(page, 'town', 'little', 3);
  await tapCell(page, level, level.pickups[0]!);
  await expect(boardOf(page)).toHaveAttribute('data-power', '1');
  const from = (await readGame(page, level)).vehicle;
  const game = { ...createGame(level), vehicle: from };
  const open = Array.from({ length: level.w * level.h }, (_, c) => c).filter((c) => !level.blocked.includes(c) && c !== level.targets[0]!.cell);
  const goal = open.sort((a, b) => roadBetween(game, from, b).length - roadBetween(game, from, a).length)[0]!;
  const road = roadBetween(game, from, goal);
  expect(road.length).toBeGreaterThan(4);

  const seen = await watch(page);
  await tapCell(page, level, goal);
  await expect(boardOf(page)).toHaveAttribute('data-vehicle', name(level, road[1]!));
  await page.setViewportSize(TABLET_TURNED);
  await expect(boardOf(page)).toHaveAttribute('data-turned', '');
  await expect(boardOf(page), 'it turned while the vehicle was on its way').not.toHaveAttribute('data-vehicle', name(level, goal));
  await expectVehicle(page, level, goal);
  const cells = (await seen()).map((s) => s.vehicle);
  expect(cells.filter((c, i) => c !== cells[i - 1]), 'each step once, on the way it had').toEqual(road.map((c) => name(level, c)));
  await expect(boardOf(page)).toHaveAttribute('data-power', '1');
  const box = (await boardOf(page).boundingBox())!;
  expect(box.x >= 0 && box.y >= 0 && box.x + box.width <= TABLET_TURNED.width && box.y + box.height <= TABLET_TURNED.height).toBe(true);
  await tapCell(page, level, road.at(-2)!);
  await expectVehicle(page, level, road.at(-2)!);
});

test('palm and long press', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can hold several fingers down');
  test.setTimeout(60_000);
  const level = getLevel('town', 'little', 3);
  const far = roundTheCorner(level);
  const road = roadBetween(createGame(level), level.start, far);
  const near = road[2]!;
  const touch = await fingers(page);
  const at = (cell: number) => middleOf(cellOf(page, level, cell));

  await test.step('a resting palm gives way to a new finger', async () => {
    await openLevel(page, 'town', 'little', 3);
    const palm = await at(level.blocked.find((c) => distance(level, c, level.start) > 2)!);
    const finger = await at(far);
    await touch({ 1: palm });
    await page.waitForTimeout(400);
    await touch({ 1: palm, 2: finger });
    await touch({ 1: palm });
    await expectVehicle(page, level, far);
    await touch({});
    await expectVehicle(page, level, far);
  });
  await test.step('a second touch does not take a drag away', async () => {
    await openLevel(page, 'town', 'little', 3);
    const [from, to, palm] = [await at(level.start), await at(near), await at(far)];
    await touch({ 1: from });
    await glide((p) => touch({ 1: p }), from, to);
    await touch({ 1: to, 2: palm });
    await page.waitForTimeout(400);
    await touch({ 1: to });
    await expectVehicle(page, level, near);
    await page.waitForTimeout(500);
    await expectVehicle(page, level, near);
    const last = await at(road[1]!);
    await glide((p) => touch({ 1: p }), to, last);
    await touch({});
    await expectVehicle(page, level, road[1]!);
  });
  await test.step('a long press drives there and opens nothing', async () => {
    await openLevel(page, 'town', 'little', 3);
    await page.evaluate(() => window.addEventListener('contextmenu', (e) => !e.defaultPrevented && (document.body.dataset['menu'] = '')));
    await touch({ 1: await at(far) });
    await page.waitForTimeout(1000);
    await touch({});
    await expectVehicle(page, level, far);
    expect(await page.evaluate(() => String(getSelection()))).toBe('');
    await expect(page.locator('body[data-menu]')).toHaveCount(0);
  });
  await test.step('a touch the system takes away stops the vehicle', async () => {
    await openLevel(page, 'town', 'little', 3);
    await touch({ 1: await at(far) });
    await expect(boardOf(page)).not.toHaveAttribute('data-vehicle', name(level, level.start));
    await touch({}, 'taken');
    await page.waitForTimeout(300);
    const stopped = await boardOf(page).getAttribute('data-vehicle');
    expect(stopped).not.toBe(name(level, far));
    await page.waitForTimeout(800);
    await expect(boardOf(page)).toHaveAttribute('data-vehicle', stopped!);
    await tapCell(page, level, far);
    await expectVehicle(page, level, far);
  });
});

test('mashing', async ({ page }) => {
  const level = await openLevel(page, 'town', 'little', 6);
  expect(level.pickups.length).toBeGreaterThan(0);
  const box = (await boardOf(page).boundingBox())!;
  const roll = createRng(6);
  for (let i = 0; i < 60 && (await page.getByTestId('win').count()) === 0; i++) {
    await page.touchscreen.tap(box.x + roll() * box.width, box.y + roll() * box.height);
  }
  await expect.poll(async () => (await readGame(page, level)).status).not.toBe('arriving');
  const game = await readGame(page, level);
  if (game.won) {
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('adventure-game:v1')!).wins)).toEqual({ 'town/little': [6] });
    return;
  }
  expect(level.blocked).not.toContain(game.vehicle);
  await tapCell(page, level, game.vehicle === level.start ? level.pickups[0]! : level.start);
  await expect.poll(async () => (await readGame(page, level)).vehicle).not.toBe(game.vehicle);
  expect(solve(await readGame(page, level))).not.toBeNull();
});

test.describe('with two looks', () => {
  test.use({ storageState: saved({ looks: { town: [1] } }) });

  test('double tap on the win screen', async ({ page }) => {
    test.setTimeout(60_000);
    await winLittleOne(page);
    const next = page.getByTestId('next');
    const place = await middleOf(next);
    await page.getByTestId('replay').tap();
    const level = getLevel('town', 'little', 1);
    await expectVehicle(page, level, level.start);

    const times = await page.evaluateHandle(() => {
      const at = { landed: 0, next: 0 };
      const look = () => {
        if (!at.landed && document.querySelector('[data-landed]')) at.landed = performance.now();
        if (!at.next && document.querySelector('[data-testid="next"]')) at.next = performance.now();
        else requestAnimationFrame(look);
      };
      look();
      return at;
    });
    await tapCell(page, level, level.targets[0]!.cell);
    await expect(page.getByTestId('win')).toBeVisible();
    // The child taps on where the arrow will be, until just before it is there.
    for (;;) {
      const { landed } = await times.jsonValue();
      if (landed && (await page.evaluate(() => performance.now())) - landed > 1500) break;
      await page.touchscreen.tap(place.x, place.y);
      await page.waitForTimeout(80);
    }
    await expect(page.getByTestId('win')).toBeVisible();
    await expect(next).toBeVisible();
    const { landed, next: shown } = await times.jsonValue();
    expect(shown - landed).toBeGreaterThanOrEqual(1950);

    expect(await next.evaluate((b) => getComputedStyle(b).touchAction)).toBe('manipulation');
    expect(await boardOf(page).evaluate((b) => getComputedStyle(b).touchAction)).toBe('none');
    expect(await page.locator('meta[name="viewport"]').getAttribute('content')).not.toMatch(/user-scalable|maximum-scale/);

    await page.touchscreen.tap(place.x, place.y);
    await page.touchscreen.tap(place.x, place.y);
    await expect(page).toHaveURL(/little\/2$/);
    await page.waitForTimeout(3000);
    await expect(page, 'one level on, not two').toHaveURL(/little\/2$/);
    await expect(page.getByTestId('vehicle')).toHaveAttribute('data-look', '0');
  });
});
