import type { Dir } from '../engine/types.ts';

const KEYS: Readonly<Record<string, Dir>> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
};

export type KeyGame = {
  /** Both take screen directions. */
  hold(dir: Dir): void;
  release(dir: Dir): void;
};

/** Arrow keys and WASD. The browser's own key repeat is ignored; the session repeats a held key itself. */
export function listenToKeys(game: KeyGame): () => void {
  const down = (e: KeyboardEvent) => {
    const dir = KEYS[e.code];
    if (!dir || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) game.hold(dir);
  };
  const up = (e: KeyboardEvent) => {
    const dir = KEYS[e.code];
    if (dir) game.release(dir);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}
