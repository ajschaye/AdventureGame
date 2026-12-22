import { distance, step } from '../src/engine/grid.ts';
import { getLevel } from '../src/engine/levels.ts';
import { createRng } from '../src/engine/rng.ts';
import { roadBetween } from '../src/engine/route.ts';
import { createGame } from '../src/engine/rules.ts';
import { solve } from '../src/engine/solve.ts';
import type { Cell, Dir } from '../src/engine/types.ts';
import { dirFromScreen, dirToScreen } from '../src/view/layout.ts';
import {
  boardOf, cellOf, expect, expectVehicle, fingers, flick, glide, middleOf, name, openLevel, readGame, roundTheCorner, saved, TABLET, TABLET_TURNED, tapCell, test,
  watch, winLittleOne, type At,
} from './support.ts';

const AHEAD: Record<Dir, At> = { up: { x: 0, y: -1 }, right: { x: 1, y: 0 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 } };
const ARROWS: Record<Dir, string> = { up: 'ArrowUp', right: 'ArrowRight', down: 'ArrowDown', left: 'ArrowLeft' };
const ahead = (from: At, screen: Dir, length: number): At => ({ x: from.x + AHEAD[screen].x * length, y: from.y + AHEAD[screen].y * length });

test.use({ viewport: TABLET_TURNED, hasTouch: true });

test('inputs reach the vehicle [W]', async ({ page, browserName }) => {
  const level = getLevel('town', 'little', 3);
  const corner = roundTheCorner(level);
  expect(roadBetween(createGame(level), level.start, corner).length - 1).toBeGreaterThan(distance(level, level.start, corner));
  const firstDir = solve(createGame(level))![0]!;
  const oneStep = step(level, level.start, firstDir)!;
  const way = dirToScreen(true, firstDir);
  const fresh = async () => {
    await openLevel(page, 'town', 'little', 3);
    await page.evaluate(() => window.addEventListener('pointercancel', () => (document.body.dataset['cancelled'] = ''), true));
    const vehicle = await middleOf(cellOf(page, level, level.start));
    const away = await middleOf(cellOf(page, level, level.w + 1));
    return { vehicle, away, swiped: ahead(away, way, 90), corner: await middleOf(cellOf(page, level, corner)) };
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
    // A short one that begins on the vehicle, where a press is also the start of a drag.
    const { vehicle } = await fresh();
    await page.mouse.move(vehicle.x, vehicle.y);
    const mouse = { down: () => page.mouse.down(), move: ({ x, y }: At) => page.mouse.move(x, y), up: () => page.mouse.up() };
    await flick(mouse, vehicle, ahead(vehicle, way, 30));
    await staysAt(oneStep);
  });
  await test.step('key', async () => {
    await fresh();
    await page.keyboard.press(ARROWS[way]);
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
      await flick(oneFinger(touch), at.away, at.swiped);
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

const oneFinger = (touch: Awaited<ReturnType<typeof fingers>>) => ({
  down: (at: At) => touch({ 1: at }),
  move: (at: At) => touch({ 1: at }),
  up: () => touch({}),
});

test('swipes and drags from the vehicle', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can be given real touches');
  const level = getLevel('town', 'little', 3);
  const touch = await fingers(page);
  const finger = oneFinger(touch);
  /** Does it on a fresh board, and returns where the vehicle ends and how often it bumped. */
  const after = async (gesture: (vehicle: At) => Promise<void>) => {
    await openLevel(page, 'town', 'little', 3);
    const seen = await watch(page);
    await gesture(await middleOf(cellOf(page, level, level.start)));
    await expect.poll(async () => (await seen()).length, 'the touch has an answer').toBeGreaterThan(1);
    await page.waitForTimeout(1000);
    const { vehicle, nudges } = (await seen()).at(-1)!;
    return { vehicle, nudges };
  };
  const stays = { vehicle: name(level, level.start), nudges: 1 };
  const isOpen = (cell: Cell | null) => cell !== null && !level.blocked.includes(cell);
  const ways = (['up', 'right', 'down', 'left'] as const).map((screen) => ({ screen, to: step(level, level.start, dirFromScreen(true, screen)) }));
  expect(ways.filter((w) => isOpen(w.to)), 'one way is open; the others are bare ground, an obstacle and the edge').toHaveLength(1);

  for (const { screen, to } of ways) {
    await test.step(`a short flick ${screen}`, async () => {
      expect(await after((from) => flick(finger, from, ahead(from, screen, 30)))).toEqual(isOpen(to) ? { vehicle: name(level, to!), nudges: 0 } : stays);
    });
  }
  const wall = ways.find((w) => w.to !== null && !isOpen(w.to) && !level.pieces.some((p) => p.cells.includes(w.to!)))!;
  await test.step('a drag held against a wall bumps once', async () => {
    const drag = async (from: At) => {
      const on = await middleOf(cellOf(page, level, wall.to!));
      await touch({ 1: from });
      await glide((p) => touch({ 1: p }), from, on);
      await page.waitForTimeout(700);
      await touch({});
    };
    expect(await after(drag)).toEqual(stays);
  });
  await test.step('a flick that begins on the wall beside it bumps once', async () => {
    const beside = async () => {
      const on = await middleOf(cellOf(page, level, wall.to!));
      await flick(finger, on, ahead(on, wall.screen, 30));
    };
    expect(await after(beside)).toEqual(stays);
  });
});

test('a second touch on a tunnel on the way through', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can be given real touches');
  // Each half of the ride is short, so the page's time moves only when the test says so.
  await page.clock.install();
  await page.addInitScript(() => {
    const heard = { notes: 0 };
    Object.assign(window, { heard });
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (this: OscillatorNode, when?: number) {
      if (this.context instanceof AudioContext) heard.notes++;
      start.call(this, when);
    };
  });
  const level = getLevel('town', 'little', 4);
  const game = createGame(level);
  const roadTo = (cell: Cell) => roadBetween(game, level.start, cell);
  const [near, far] = [...level.link!].sort((a, b) => roadTo(a).length - roadTo(b).length) as [Cell, Cell];
  const touch = await fingers(page);
  const finger = oneFinger(touch);
  const notes = () => page.evaluate(() => (window as unknown as { heard: { notes: number } }).heard.notes);
  const hint = page.locator('.hint');
  const until = async (selector: string) => {
    for (let i = 0; i < 300 && (await page.locator(selector).count()) === 0; i++) await page.clock.runFor(20);
    await expect(page.locator(selector)).toHaveCount(1);
  };
  /** Starts the drive to the tunnel on a fresh board. */
  const setOff = async () => {
    await page.clock.resume();
    await openLevel(page, 'town', 'little', 4);
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 500));
    const entrance = await middleOf(cellOf(page, level, near));
    await finger.down(entrance);
    await finger.up();
    return entrance;
  };
  const staysOut = async () => {
    await page.clock.runFor(3000);
    await expect(page.locator('.going-in, .going-out')).toHaveCount(0);
    await expectVehicle(page, level, far);
  };

  await test.step('going in: it is a tap on the vehicle, with its horn and the hint', async () => {
    const entrance = await setOff();
    await until('.going-in');
    await expect(hint).toHaveCount(0);
    const before = await notes();
    await finger.down(entrance);
    await finger.up();
    await expect(hint).not.toHaveCount(0);
    expect(await notes()).toBeGreaterThan(before);
    await staysOut();
  });
  await test.step('coming out: it stays out, and the same tap goes back once the ride is over', async () => {
    const entrance = await setOff();
    await until('.going-out');
    await finger.down(entrance);
    await finger.up();
    await expect(hint).toHaveCount(0);
    await staysOut();
    await finger.down(entrance);
    await finger.up();
    await page.clock.runFor(3000);
    await expectVehicle(page, level, near);
  });
  await test.step('a touch that begins just before it goes in', async () => {
    const entrance = await setOff();
    await until(`[data-testid="board"][data-vehicle="${name(level, roadTo(near).at(-2)!)}"]`);
    await finger.down(entrance);
    await until('.going-in');
    await finger.up();
    await staysOut();
  });
});

test('a key held while the board turns is let go', async ({ page }) => {
  await page.setViewportSize(TABLET);
  const level = await openLevel(page, 'town', 'little', 2);
  await page.keyboard.down(ARROWS.left);
  await expect(boardOf(page)).not.toHaveAttribute('data-vehicle', name(level, level.start));
  await page.setViewportSize(TABLET_TURNED);
  await expect(boardOf(page)).toHaveAttribute('data-turned', '');
  await page.keyboard.up(ARROWS.left);
  await page.waitForTimeout(1000);
  const { vehicle } = await readGame(page, level);
  // A key that is still held would take it back again, wherever it was when the key was let go.
  await page.keyboard.press(ARROWS[dirToScreen(true, 'right')]);
  await expectVehicle(page, level, vehicle + 1);
  await page.waitForTimeout(1500);
  await expectVehicle(page, level, vehicle + 1);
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
    // These touches never ask for a menu by themselves, and the other mouse button does.
    const { x, y } = await at(level.start);
    await page.mouse.click(x, y, { button: 'right' });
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
  const seen = await watch(page);
  for (let i = 0; i < 60 && (await page.getByTestId('win').count()) === 0; i++) {
    await page.touchscreen.tap(box.x + roll() * box.width, box.y + roll() * box.height);
  }
  await expect.poll(async () => (await readGame(page, level)).status).not.toBe('arriving');
  let game = await readGame(page, level);
  if (game.won) {
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('adventure-game:v1')!).wins)).toEqual({ 'town/little': [6] });
    return;
  }
  // The taps come too fast for it to run into anything, so it does that now, and has to play on after it.
  const nudges = (await seen()).at(-1)!.nudges;
  await tapCell(page, level, level.blocked.find((c) => !level.pieces.some((p) => p.cells.includes(c)))!);
  await expect.poll(async () => (await seen()).at(-1)!.nudges).toBeGreaterThan(nudges);
  game = await readGame(page, level);
  expect(level.blocked).not.toContain(game.vehicle);
  await tapCell(page, level, game.vehicle === level.start ? level.pickups[0]! : level.start);
  await expect.poll(async () => (await readGame(page, level)).vehicle).not.toBe(game.vehicle);
  expect(solve(await readGame(page, level))).not.toBeNull();
});

test.describe('with two looks', () => {
  test.use({ storageState: saved({ looks: { town: [1] } }) });

  test('double tap on the win screen', async ({ page }) => {
      await winLittleOne(page);
    const next = page.getByTestId('next');
    const place = await middleOf(next);
    await page.getByTestId('replay').tap();
    const level = getLevel('town', 'little', 1);
    await expectVehicle(page, level, level.start);

    const times = await page.evaluateHandle(() => {
      // Noted as each change is made, and not at the next frame, which may be late.
      const at = { landed: 0, next: 0 };
      new MutationObserver(() => {
        if (!at.landed && document.querySelector('[data-landed]')) at.landed = performance.now();
        if (!at.next && document.querySelector('[data-testid="next"]')) at.next = performance.now();
      }).observe(document.body, { subtree: true, childList: true, attributes: true });
      return at;
    });
    await tapCell(page, level, level.targets[0]!.cell);
    await expect(page.getByTestId('win')).toBeVisible();
    // The child taps on where the arrow will be, until just before it is there.
    for (;;) {
      const { landed } = await times.jsonValue();
      if (landed && (await page.evaluate(() => performance.now())) - landed > 1300) break;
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
