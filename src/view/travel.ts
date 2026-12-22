import { formatAddress, go, type Address } from '../address.ts';
import { reducedMotion } from './particles.ts';

export type Point = { readonly x: number; readonly y: number };

const TRAVEL_MS = 520;

export function middleOf(element: Element): Point {
  const box = element.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/**
 * Goes to a screen. The new one is there at once and takes touches. A still picture of the old one lies on top of it
 * and zooms away, into `from` on the way to a board and out of it on the way back. So no frame is ever empty.
 */
export function travel(address: Address, way: 'in' | 'out', from: Point = { x: innerWidth / 2, y: innerHeight / 2 }): void {
  const root = document.getElementById('root');
  if (!root || formatAddress(address) === location.hash) return;
  const old = picture(root);
  old.style.transformOrigin = `${from.x}px ${from.y}px`;
  const leaving = reducedMotion()
    ? old.animate({ opacity: [1, 0] }, { duration: 180 })
    : old.animate({ transform: ['none', way === 'in' ? 'scale(2.6)' : 'scale(0.55)'], opacity: [1, 0.9, 0] }, { duration: TRAVEL_MS, easing: 'cubic-bezier(0.4, 0, 0.5, 1)' });
  leaving.onfinish = () => old.remove();
  leaving.oncancel = () => old.remove();
  go(address);
}

/** React has already let go of the real screen, with its timers. This copy only looks like it. */
function picture(root: HTMLElement): HTMLElement {
  for (const other of document.querySelectorAll('.old-screen')) other.remove();
  const old = document.createElement('div');
  old.className = 'old-screen';
  old.inert = true;
  old.setAttribute('aria-hidden', 'true');
  for (const child of root.children) if (!child.matches('svg')) old.append(child.cloneNode(true));
  for (const element of old.querySelectorAll('*')) {
    for (const name of element.getAttributeNames()) if (name.startsWith('data-') || name === 'aria-label') element.removeAttribute(name);
  }
  root.after(old);
  return old;
}
