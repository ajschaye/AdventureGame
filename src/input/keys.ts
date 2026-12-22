import type { Dir } from '../engine/types.ts';

const KEYS: Readonly<Record<string, Dir>> = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
};

export type KeyGame = {
  /** Takes a screen direction, and gives back what lets that key go. The board may turn while a key is down. */
  hold(dir: Dir): () => void;
};

/** Arrow keys and WASD. The browser's own key repeat is ignored; the session repeats a held key itself. */
export function listenToKeys(game: KeyGame): () => void {
  const releases = new Map<string, () => void>();
  const letGo = (code: string) => {
    releases.get(code)?.();
    releases.delete(code);
  };
  const down = (e: KeyboardEvent) => {
    const dir = KEYS[e.code];
    if (!dir || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (e.repeat) return;
    letGo(e.code);
    releases.set(e.code, game.hold(dir));
  };
  const up = (e: KeyboardEvent) => letGo(e.code);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}
