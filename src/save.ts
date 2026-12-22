import { useSyncExternalStore } from 'react';
import { LEVELS, TRAILS, WORLDS } from './engine/levels.ts';
import type { Trail, World } from './engine/types.ts';

const KEY = 'adventure-game:v1';

type WinKey = `${World}/${Trail}`;

export type Save = {
  readonly trail: Trail;
  readonly muted: boolean;
  /** The levels won on each trail of each world. */
  readonly wins: Readonly<Partial<Record<WinKey, readonly number[]>>>;
};

export const EMPTY_SAVE: Save = { trail: 'little', muted: false, wins: {} };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Reads whatever was stored. Anything it does not understand becomes the default. */
export function parseSave(text: string | null): Save {
  let data: unknown;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    return EMPTY_SAVE;
  }
  if (!isRecord(data)) return EMPTY_SAVE;
  const wins: Partial<Record<WinKey, number[]>> = {};
  for (const world of WORLDS) {
    for (const trail of TRAILS) {
      const key: WinKey = `${world}/${trail}`;
      const list = isRecord(data.wins) ? data.wins[key] : null;
      if (!Array.isArray(list)) continue;
      const levels = [...new Set(list)].filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= LEVELS);
      if (levels.length > 0) wins[key] = levels.sort((a, b) => a - b);
    }
  }
  return { trail: TRAILS.find((t) => t === data.trail) ?? EMPTY_SAVE.trail, muted: data.muted === true, wins };
}

export function readSave(): Save {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return EMPTY_SAVE;
  }
}

export function writeSave(save: Save): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Private browsing or a full disk: the game carries on without saving.
  }
}

export const winsOf = (save: Save, world: World, trail: Trail): readonly number[] => save.wins[`${world}/${trail}`] ?? [];

export function withWin(save: Save, world: World, trail: Trail, level: number): Save {
  const wins = winsOf(save, world, trail);
  if (wins.includes(level)) return save;
  return { ...save, wins: { ...save.wins, [`${world}/${trail}`]: [...wins, level].sort((a, b) => a - b) } };
}

// The one copy the app reads and writes.

let current = readSave();
const viewers = new Set<() => void>();

export const getSave = (): Save => current;

export function updateSave(change: (save: Save) => Save): void {
  const next = change(current);
  if (next === current) return;
  current = next;
  writeSave(next);
  for (const viewer of viewers) viewer();
}

export function onSaveChange(viewer: () => void): () => void {
  viewers.add(viewer);
  return () => viewers.delete(viewer);
}

export const useSave = (): Save => useSyncExternalStore(onSaveChange, getSave);
