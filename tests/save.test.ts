import { afterEach, expect, test, vi } from 'vitest';
import { getSurprise } from '../src/engine/levels.ts';
import {
  EMPTY_SAVE, lookOf, LOOKS, nextLook, parseSave, readSave, winsOf, withOtherLook, withPresent, withSticker, withWin, writeSave, type Save,
} from '../src/save.ts';
import { THEMES } from '../src/themes/index.tsx';

afterEach(() => void vi.unstubAllGlobals());

function memory(): Storage {
  const kept = new Map<string, string>();
  return {
    get length() {
      return kept.size;
    },
    clear: () => kept.clear(),
    getItem: (key) => kept.get(key) ?? null,
    key: (i) => [...kept.keys()][i] ?? null,
    removeItem: (key) => void kept.delete(key),
    setItem: (key, value) => void kept.set(key, value),
  };
}

test('save: a good value survives a round trip', () => {
  vi.stubGlobal('localStorage', memory());
  expect(readSave()).toEqual(EMPTY_SAVE);
  let save: Save = { ...EMPTY_SAVE, trail: 'big', muted: true };
  save = withWin(withWin(withWin(save, 'town', 'little', 2), 'town', 'little', 1), 'town', 'big', 3);
  save = withSticker(save, 'town/little', 2, [0.25, 0.75]);
  save = withPresent(save, 'sea');
  writeSave(save);
  expect(readSave()).toEqual(save);
  expect([winsOf(save, 'town', 'little'), winsOf(save, 'town', 'big'), winsOf(save, 'sea', 'little')]).toEqual([[1, 2], [3], []]);
  expect(withWin(save, 'town', 'little', 2), 'a second win changes nothing').toBe(save);
});

test.each([
  ['nothing', null],
  ['garbage', '{oops'],
  ['a list', '[1,2]'],
  ['a number', '7'],
  ['wrong shapes', '{"trail":9,"muted":"yes","wins":[1],"looks":"all","wearing":null,"placed":{"town/little":[0.5,0.5]}}'],
  ['unknown names', '{"trail":"huge","wins":{"moon/little":[1]},"looks":{"moon":[1]},"shop":{}}'],
])('save: %s gives the defaults', (_, text) => {
  expect(parseSave(text)).toEqual(EMPTY_SAVE);
});

test('save: blocked storage is harmless', () => {
  const blocked = () => {
    throw new DOMException('blocked', 'SecurityError');
  };
  vi.stubGlobal('localStorage', { ...memory(), getItem: blocked, setItem: blocked } satisfies Storage);
  expect(readSave()).toEqual(EMPTY_SAVE);
  expect(() => writeSave(EMPTY_SAVE)).not.toThrow();
});

test('save: the first draft kept only trail, muted and wins, and they still count', () => {
  const save = parseSave('{"trail":"big","muted":true,"wins":{"town/little":[1,2,3],"sea/big":[1]}}');
  expect(save).toEqual({ ...EMPTY_SAVE, trail: 'big', muted: true, wins: { 'town/little': [1, 2, 3], 'sea/big': [1] } });
});

test('save: a bad part is dropped or pulled back, and the rest is kept', () => {
  const save = parseSave(JSON.stringify({
    trail: 'little', muted: false,
    wins: { 'town/little': [3, 1, 1, 99, 'x', 0], 'sea/little': 'all' },
    looks: { town: [2, 77, 1], sea: [1] },
    wearing: { town: 77, sea: 1 },
    placed: { 'town/little': { 1: [-4, 0.5], 3: [0.3, 9], 2: [0.5, 0.5], 40: [0.5, 0.5] }, 'sea/little': { 1: [0.5, 0.5] } },
  }));
  expect(save.wins).toEqual({ 'town/little': [1, 3] });
  expect(save.looks).toEqual({ town: [1, 2], sea: [1] });
  expect([lookOf(save, 'town'), lookOf(save, 'sea')]).toEqual([0, 1]);
  const page = save.placed['town/little']!;
  expect(Object.keys(page), 'only stickers that were won').toEqual(['1', '3']);
  for (const spot of Object.values(page)) for (const v of spot) expect(v >= 0.1 && v <= 0.9).toBe(true);
});

test.each(['town', 'sea'] as const)('save: each present in %s holds a look not yet found, and then it is a party', (world) => {
  let save = EMPTY_SAVE;
  const found: number[] = [];
  for (let look = nextLook(save, world); look !== null; look = nextLook(save, world)) {
    expect(found).not.toContain(look);
    expect(THEMES[world].looks[look], 'the look has a drawing').toBeDefined();
    found.push(look);
    save = withPresent(save, world);
    expect(lookOf(save, world), 'the vehicle wears it at once').toBe(look);
  }
  expect(found.length).toBeGreaterThanOrEqual(5);
  expect(THEMES[world].looks).toHaveLength(LOOKS);
  expect(withPresent(save, world)).toBe(save);
  expect(getSurprise('little', 3, true).moment).toBe('party');

  const worn = Array.from({ length: LOOKS }, () => lookOf((save = withOtherLook(save, world)), world));
  expect(new Set(worn).size, 'a tap goes round all of them').toBe(LOOKS);
});

test('save: a change starts from what another tab stored, and is kept when storage is full', async () => {
  const storage = memory();
  let full = false;
  const setItem = (key: string, value: string) => {
    if (full) throw new DOMException('full', 'QuotaExceededError');
    storage.setItem(key, value);
  };
  vi.stubGlobal('localStorage', { ...storage, setItem } satisfies Omit<Storage, 'length'>);
  // The shared copy is read once, when the module loads.
  vi.resetModules();
  const { getSave, updateSave } = await import('../src/save.ts');
  updateSave((s) => ({ ...s, muted: true }));
  writeSave(withWin(readSave(), 'town', 'little', 1));
  updateSave((s) => withWin(s, 'sea', 'big', 2));
  expect(readSave()).toEqual({ ...EMPTY_SAVE, muted: true, wins: { 'town/little': [1], 'sea/big': [2] } });

  full = true;
  updateSave((s) => withWin(s, 'sea', 'big', 3));
  updateSave((s) => withWin(s, 'sea', 'big', 4));
  expect(getSave().wins, 'this visit goes on without saving').toEqual({ 'town/little': [1], 'sea/big': [2, 3, 4] });
});
