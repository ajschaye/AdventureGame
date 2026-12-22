import { useSyncExternalStore } from 'react';
import { LEVELS, TRAILS, WORLDS } from './engine/levels.ts';
import type { Trail, World } from './engine/types.ts';

export type Address =
  | { readonly screen: 'title' }
  | { readonly screen: 'stickers' }
  | { readonly screen: 'trail'; readonly world: World; readonly trail: Trail }
  | { readonly screen: 'play'; readonly world: World; readonly trail: Trail; readonly level: number }
  | { readonly screen: 'surprise'; readonly world: World; readonly trail: Trail; readonly seed: number };

export const MAX_SEED = 999_999;

/** Reads the part of the address after `#`. Anything unknown is the title. */
export function parseAddress(hash: string): Address {
  const [first, second, third, fourth, ...rest] = hash.replace(/^#?\/?/, '').split('/');
  if (first === 'stickers' && second === undefined) return { screen: 'stickers' };
  const world = WORLDS.find((w) => w === first);
  const trail = TRAILS.find((t) => t === second);
  if (!world || !trail || rest.length > 0) return { screen: 'title' };
  if (third === undefined) return { screen: 'trail', world, trail };
  if (third === 'surprise') {
    const seed = wholeNumber(fourth);
    return seed !== null && seed <= MAX_SEED ? { screen: 'surprise', world, trail, seed } : { screen: 'title' };
  }
  const level = fourth === undefined ? wholeNumber(third) : null;
  return level !== null && level >= 1 && level <= LEVELS ? { screen: 'play', world, trail, level } : { screen: 'title' };
}

const wholeNumber = (text: string | undefined): number | null => (text && /^\d{1,6}$/.test(text) ? Number(text) : null);

export function formatAddress(address: Address): string {
  switch (address.screen) {
    case 'title':
      return '#/';
    case 'stickers':
      return '#/stickers';
    case 'trail':
      return `#/${address.world}/${address.trail}`;
    case 'play':
      return `#/${address.world}/${address.trail}/${address.level}`;
    case 'surprise':
      return `#/${address.world}/${address.trail}/surprise/${address.seed}`;
  }
}

export function go(address: Address): void {
  location.hash = formatAddress(address);
}

export const newSurprise = (world: World, trail: Trail): Address => ({
  screen: 'surprise', world, trail, seed: Math.floor(Math.random() * (MAX_SEED + 1)),
});

const onHash = (viewer: () => void) => {
  window.addEventListener('hashchange', viewer);
  return () => window.removeEventListener('hashchange', viewer);
};

export const useHash = (): string => useSyncExternalStore(onHash, () => location.hash);
