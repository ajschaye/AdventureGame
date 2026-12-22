import { useSyncExternalStore } from 'react';
import { LEVELS, TRAILS, WORLDS } from './engine/levels.ts';
import type { Trail, World } from './engine/types.ts';

const KEY = 'adventure-game:v1';

export type TrailKey = `${World}/${Trail}`;

/** Where a sticker stands on its page, as fractions of the page's width and height. */
export type Spot = readonly [number, number];

export type Save = {
  readonly trail: Trail;
  readonly muted: boolean;
  /** The levels won on each trail of each world. */
  readonly wins: Readonly<Partial<Record<TrailKey, readonly number[]>>>;
  /** The looks found in presents. Look 0 is there from the start, so it is not in the list. */
  readonly looks: Readonly<Partial<Record<World, readonly number[]>>>;
  /** The look each vehicle wears. */
  readonly wearing: Readonly<Partial<Record<World, number>>>;
  /** Stickers put on a page of the book, by their number. */
  readonly placed: Readonly<Partial<Record<TrailKey, Readonly<Record<number, Spot>>>>>;
};

/** How many looks each world has, the first one included. */
export const LOOKS = 7;

/** Keeps the whole sticker on its page. */
const EDGE = 0.1;

export const EMPTY_SAVE: Save = { trail: 'little', muted: false, wins: {}, looks: {}, wearing: {}, placed: {} };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const inside = (v: number) => Math.min(1 - EDGE, Math.max(EDGE, v));
export const onPage = ([x, y]: Spot): Spot => [inside(x), inside(y)];

/** The whole numbers from 1 to `max` in whatever was stored, in order. */
function numbers(list: unknown, max: number): number[] {
  if (!Array.isArray(list)) return [];
  return [...new Set(list)].filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= max).sort((a, b) => a - b);
}

function spots(stored: unknown, won: readonly number[]): Record<number, Spot> {
  const out: Record<number, Spot> = {};
  if (!isRecord(stored)) return out;
  for (const n of won) {
    const spot = stored[n];
    if (Array.isArray(spot) && spot.length === 2 && spot.every((v) => Number.isFinite(v))) out[n] = onPage([spot[0], spot[1]]);
  }
  return out;
}

/** Reads whatever was stored. Anything it does not understand becomes the default, and the rest is kept. */
export function parseSave(text: string | null): Save {
  let data: unknown;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    return EMPTY_SAVE;
  }
  if (!isRecord(data)) return EMPTY_SAVE;
  const part = (name: string): Record<string, unknown> => (isRecord(data[name]) ? data[name] : {});
  const wins: Partial<Record<TrailKey, number[]>> = {};
  const placed: Partial<Record<TrailKey, Record<number, Spot>>> = {};
  const looks: Partial<Record<World, number[]>> = {};
  const wearing: Partial<Record<World, number>> = {};
  for (const world of WORLDS) {
    const found = numbers(part('looks')[world], LOOKS - 1);
    if (found.length > 0) looks[world] = found;
    const worn = found.find((n) => n === part('wearing')[world]);
    if (worn !== undefined) wearing[world] = worn;
    for (const trail of TRAILS) {
      const key: TrailKey = `${world}/${trail}`;
      const levels = numbers(part('wins')[key], LEVELS);
      if (levels.length > 0) wins[key] = levels;
      const stuck = spots(part('placed')[key], levels);
      if (Object.keys(stuck).length > 0) placed[key] = stuck;
    }
  }
  return { trail: TRAILS.find((t) => t === data.trail) ?? EMPTY_SAVE.trail, muted: data.muted === true, wins, looks, wearing, placed };
}

export function readSave(): Save {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return EMPTY_SAVE;
  }
}

/** Says whether it worked. In private browsing or on a full disk the game carries on without saving. */
export function writeSave(save: Save): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export const winsOf = (save: Save, world: World, trail: Trail): readonly number[] => save.wins[`${world}/${trail}`] ?? [];

export function withWin(save: Save, world: World, trail: Trail, level: number): Save {
  const wins = winsOf(save, world, trail);
  if (wins.includes(level)) return save;
  return { ...save, wins: { ...save.wins, [`${world}/${trail}`]: [...wins, level].sort((a, b) => a - b) } };
}

export const lookOf = (save: Save, world: World): number => save.wearing[world] ?? 0;

/** The look the next present holds, or null once a child has them all. */
export function nextLook(save: Save, world: World): number | null {
  const found = save.looks[world] ?? [];
  for (let n = 1; n < LOOKS; n++) if (!found.includes(n)) return n;
  return null;
}

/** Opens a present: the new look is found, and the vehicle wears it at once. */
export function withPresent(save: Save, world: World): Save {
  const look = nextLook(save, world);
  if (look === null) return save;
  return {
    ...save,
    looks: { ...save.looks, [world]: [...(save.looks[world] ?? []), look].sort((a, b) => a - b) },
    wearing: { ...save.wearing, [world]: look },
  };
}

/** The next of the looks that have been found, round and round. */
export function withOtherLook(save: Save, world: World): Save {
  const all = [0, ...(save.looks[world] ?? [])];
  const next = all[(all.indexOf(lookOf(save, world)) + 1) % all.length]!;
  return next === lookOf(save, world) ? save : { ...save, wearing: { ...save.wearing, [world]: next } };
}

/** Puts a sticker on its page, or takes it off again with null. */
export function withSticker(save: Save, key: TrailKey, n: number, spot: Spot | null): Save {
  const { [n]: _, ...others } = save.placed[key] ?? {};
  return { ...save, placed: { ...save.placed, [key]: spot ? { ...others, [n]: onPage(spot) } : others } };
}

// The copy this tab shows. Another tab may have saved since, so each change starts from what is stored.

let current = readSave();
/** False while the last write failed, because this copy then holds more than the stored one. */
let stored = true;
const viewers = new Set<() => void>();

/** The newest save, from whichever tab. */
function latest(): Save {
  try {
    return stored && localStorage.getItem(KEY) !== null ? readSave() : current;
  } catch {
    return current;
  }
}

function show(save: Save): void {
  if (save === current) return;
  current = save;
  for (const viewer of viewers) viewer();
}

export const getSave = (): Save => current;

export function updateSave(change: (save: Save) => Save): void {
  const before = latest();
  const next = change(before);
  if (next !== before) stored = writeSave(next);
  show(next);
}

// Only other tabs' writes arrive here.
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => e.key === KEY && show(latest()));

export function onSaveChange(viewer: () => void): () => void {
  viewers.add(viewer);
  return () => viewers.delete(viewer);
}

export const useSave = (): Save => useSyncExternalStore(onSaveChange, getSave);
