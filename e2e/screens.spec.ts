import type { Page } from '@playwright/test';
import { boardOf, expect, fingers, glide, middleOf, open, openLevel, PHONE, saved, TABLET, TABLET_TURNED, test, winLittleOne } from './support.ts';

const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const VIEWPORTS = [PHONE, { width: 844, height: 340 }, TABLET, TABLET_TURNED, { width: 1280, height: 720 }, { width: 360, height: 640 }];

type Box = { x: number; y: number; width: number; height: number };
const within = (a: Box, b: Box) => a.x >= b.x - 1 && a.y >= b.y - 1 && a.x + a.width <= b.x + b.width + 1 && a.y + a.height <= b.y + b.height + 1;
const apart = (a: Box, b: Box) => a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1;

/** Places that hold controls or show state. Everything else with a test id is something to press. */
const PLACES = ['title', 'trail', 'play', 'board', 'vehicle', 'slots', 'win', 'stickers-screen', 'scene'];

/** What is wrong with the controls on this screen: too small, off the page, or not a button. */
async function wrongControls(page: Page): Promise<string[]> {
  return page.evaluate((places) => {
    const wrong: string[] = [];
    for (const e of document.querySelectorAll<HTMLElement>('button, [data-testid]')) {
      const id = e.dataset['testid'] ?? e.className;
      if (places.includes(id)) continue;
      const { width, height, left, top, right, bottom } = e.getBoundingClientRect();
      if (e.tagName !== 'BUTTON') wrong.push(`${id} is a ${e.tagName}`);
      if (Math.min(width, height) < 55.9) wrong.push(`${id} is ${width.toFixed(1)}x${height.toFixed(1)}`);
      if (left < -1 || top < -1 || right > innerWidth + 1 || bottom > innerHeight + 1) wrong.push(`${id} is off the page`);
    }
    const { scrollHeight, scrollWidth } = document.documentElement;
    if (scrollHeight > innerHeight || scrollWidth > innerWidth) wrong.push(`the page is ${scrollWidth}x${scrollHeight}`);
    return wrong;
  }, PLACES);
}

test.describe('with a full book', () => {
  test.use({
    hasTouch: true,
    storageState: saved({ wins: { 'town/little': ALL, 'town/big': ALL }, placed: { 'town/little': { 1: [0.9, 0.9], 2: [0.1, 0.1], 3: [0.5, 0.5] } } }),
  });

  test('fits [W]', async ({ page }) => {
    const everywhere = async (screen: string, more: (viewport: { width: number; height: number }) => Promise<void> = async () => {}) => {
      for (const viewport of VIEWPORTS) {
        await page.setViewportSize(viewport);
        await test.step(`${screen} at ${viewport.width}x${viewport.height}`, async () => {
          // Things pop in and breathe, so each check waits for them to settle.
          await expect.soft(async () => expect(await wrongControls(page)).toEqual([])).toPass({ timeout: 4000 });
          await more(viewport);
        });
      }
    };
    for (const [screen, hash] of [['title', ''], ['trail', 'town/little'], ['stickers', 'stickers']] as const) {
      await open(page, hash);
      await expect(page.getByTestId(screen === 'stickers' ? 'stickers-screen' : screen)).toBeVisible();
      await everywhere(screen);
    }
    // 6 by 8 is the widest and the longest.
    for (const world of ['town', 'sea'] as const) {
      const level = await openLevel(page, world, 'big', 10);
      expect([level.w, level.h]).toEqual([6, 8]);
      await everywhere(`${world} big 10`, async (viewport) => {
        await expect(async () => {
          const board = (await boardOf(page).boundingBox())!;
          expect(within(board, { x: 0, y: 0, ...viewport }), 'the board is on the page').toBe(true);
          for (const part of await page.locator('.hud > *').all()) expect(apart(board, (await part.boundingBox())!), 'and clear of the buttons').toBe(true);
          expect((await page.locator('[data-cell="0,0"]').boundingBox())!.width).toBeGreaterThanOrEqual(44);
        }).toPass({ timeout: 4000 });
      });
    }
    await winLittleOne(page);
    await expect(page.getByTestId('next')).toBeVisible();
    await everywhere('win', async (viewport) => {
      await expect(async () => {
        for (const part of ['.win-card', '.podium', '.prize']) {
          expect(within((await page.locator(part).boundingBox())!, { x: 0, y: 0, ...viewport }), part).toBe(true);
        }
      }).toPass({ timeout: 4000 });
    });
  });

  test('no reading needed', async ({ page }) => {
    const check = async (screen: string, allowed: RegExp) => {
      const { words, nameless } = await page.evaluate(() => {
        const walker = document.createTreeWalker(document.getElementById('root')!, NodeFilter.SHOW_TEXT);
        const words: string[] = [];
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          if (n.parentElement!.closest('.old-screen, style, title, desc')) continue;
          if (n.textContent!.trim()) words.push(n.textContent!.trim());
        }
        const nameless = [...document.querySelectorAll('button')].filter((b) => !b.closest('.old-screen') && !b.getAttribute('aria-label')?.trim());
        return { words, nameless: nameless.map((b) => b.outerHTML.slice(0, 80)) };
      });
      expect(words.join(''), `words on ${screen}`).toMatch(allowed);
      expect(nameless, `buttons without a name on ${screen}`).toEqual([]);
    };
    await open(page, '');
    await expect(page.getByTestId('title')).toBeVisible();
    await check('the title', /^AdventureGame$/);
    await open(page, 'sea/little');
    await expect(page.getByTestId('trail')).toBeVisible();
    await check('the trail', /^(12345678910)?$/);
    await open(page, 'stickers');
    await expect(page.getByTestId('stickers-screen')).toBeVisible();
    await check('the sticker book', /^$/);
    await openLevel(page, 'town', 'big', 3);
    await check('a level', /^$/);
    await winLittleOne(page);
    await expect(page.getByTestId('next')).toBeVisible();
    await check('the win screen', /^$/);
  });
});

test.describe('with three stickers', () => {
  test.use({ viewport: TABLET_TURNED, hasTouch: true, storageState: saved({ wins: { 'town/little': [1, 2, 3], 'town/big': [1] } }) });

  test('sticker scene', async ({ page }) => {
    await open(page, 'stickers');
    const sticker = page.getByTestId('sticker-town-little-2');
    const scene = page.getByTestId('scene');
    const box = (await scene.boundingBox())!;
    const touch = await fingers(page);
    const from = await middleOf(sticker);
    // Into a corner, where a smaller page could cut it off.
    const to = { x: box.x + box.width * 0.93, y: box.y + box.height * 0.3 };
    await touch({ 1: from });
    await glide((p) => touch({ 1: p }), from, to);
    // The other hand touches the same sticker, moves and leaves. The first finger keeps it.
    const held = await middleOf(sticker);
    await touch({ 1: to, 2: held });
    await touch({ 1: to, 2: { x: held.x - 60, y: held.y } });
    await touch({ 1: to });
    await expect(sticker, 'it is still in the hand').not.toHaveAttribute('data-place');
    await touch({});
    await expect(sticker).toHaveAttribute('data-place', /^0\.\d+,0\.\d+$/);
    const place = (await sticker.getAttribute('data-place'))!;
    const [x, y] = place.split(',').map(Number) as [number, number];
    // The first finger let go at 0.93 across, and the edge of the page pulls it back to 0.9.
    expect(Math.hypot(x - 0.9, y - 0.3), 'it stays where the first finger let it go').toBeLessThan(0.02);

    await page.reload();
    for (const viewport of [TABLET_TURNED, TABLET, PHONE]) {
      await page.setViewportSize(viewport);
      await expect(sticker).toHaveAttribute('data-place', place);
      await expect(async () => expect(within((await sticker.boundingBox())!, (await scene.boundingBox())!)).toBe(true)).toPass({ timeout: 4000 });
    }
    await expect(page.locator('[data-sticker][data-set="little"]')).toHaveCount(10);
    const little = await page.locator('[data-sticker="1"]').innerHTML();
    await page.getByTestId('trail-big').tap();
    await expect(page.locator('[data-sticker][data-set="big"]')).toHaveCount(10);
    await expect(page.locator('[data-set="little"]')).toHaveCount(0);
    expect(await page.locator('[data-sticker="1"]').innerHTML(), 'a different drawing').not.toBe(little);
  });
});

test.describe('in two tabs', () => {
  test.use({ hasTouch: true });

  test('both keep what the other saved', async ({ page, context }) => {
    const other = await context.newPage();
    await open(other, 'town/little');
    await expect(other.getByTestId('stop-1')).toHaveAttribute('data-state', 'next');
    await winLittleOne(page);
    await expect(other.getByTestId('stop-1'), 'it shows without a reload').toHaveAttribute('data-state', 'done');
    await other.getByTestId('sound').tap();
    const kept = await other.evaluate(() => JSON.parse(localStorage.getItem('adventure-game:v1')!));
    expect(kept).toMatchObject({ muted: true, wins: { 'town/little': [1] } });
    await expect(page.getByTestId('win')).toBeVisible();
  });
});

test('sound, mute and tab', async ({ page }) => {
  await page.addInitScript(() => {
    const heard = { contexts: [] as AudioContext[], ears: [] as AnalyserNode[], spoken: [] as string[] };
    Object.assign(window, { heard });
    // An ear in front of the loudspeaker.
    const connect = AudioNode.prototype.connect as (this: AudioNode, to: AudioNode | AudioParam) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode | AudioParam) {
      if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) {
        const ear = new AnalyserNode(this.context, { fftSize: 2048 });
        heard.contexts.push(this.context);
        heard.ears.push(ear);
        connect.call(ear, to);
        return connect.call(this, ear);
      }
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
    // Browsers without a screen may have no voices, so here are two.
    const voice = (name: string, localService: boolean) => ({ name, localService, lang: 'en-US', default: false, voiceURI: name });
    const voices = [voice('Far away', false), voice('On the device', true)];
    class Words {
      voice: unknown = null;
      lang = '';
      rate = 1;
      pitch = 1;
      text: string;
      constructor(text: string) {
        this.text = text;
      }
    }
    const speechSynthesis = { getVoices: () => voices, cancel: () => {}, speak: (w: Words) => void heard.spoken.push((w.voice as { name: string }).name) };
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: Words });
    Object.defineProperty(window, 'speechSynthesis', { value: speechSynthesis });
  });
  type Heard = { heard: { contexts: AudioContext[]; ears: AnalyserNode[]; spoken: string[] } };
  /** The loudest moment of the next half second. */
  const loudness = () =>
    page.evaluate(async () => {
      let peak = 0;
      for (let i = 0; i < 25; i++) {
        for (const ear of (window as unknown as Heard).heard.ears) {
          const wave = new Float32Array(ear.fftSize);
          ear.getFloatTimeDomainData(wave);
          peak = Math.max(peak, ...wave.map(Math.abs));
        }
        await new Promise((r) => setTimeout(r, 20));
      }
      return peak;
    });
  const spoken = () => page.evaluate(() => (window as unknown as Heard).heard.spoken.splice(0));
  const state = () => page.evaluate(() => (window as unknown as Heard).heard.contexts.map((c) => c.state));
  const hide = (hidden: boolean) =>
    page.evaluate((h) => {
      Object.defineProperty(document, 'hidden', { value: h, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);

  await page.goto('/');
  await expect(page.getByTestId('title')).toBeVisible();
  expect(await loudness()).toBe(0);
  await page.getByTestId('world-town').click();
  await expect.poll(loudness).toBeGreaterThan(0.01);
  await page.getByTestId('stop-1').click();
  await expect(boardOf(page)).toBeVisible();
  expect(await spoken()).toEqual(['On the device']);

  await hide(true);
  await expect.poll(state).toEqual(['suspended']);
  await hide(false);
  await expect.poll(state).toEqual(['running']);

  await page.getByTestId('sound').click();
  await expect.poll(loudness).toBeLessThan(0.0005);
  await page.getByTestId('home').click();
  await page.getByTestId('stop-1').click();
  await expect(boardOf(page)).toBeVisible();
  expect(await loudness()).toBeLessThan(0.0005);
  expect(await spoken()).toEqual([]);

  await page.reload();
  await expect(page.getByTestId('sound')).toHaveAccessibleName('Turn sound on');
});
