import { useLayoutEffect, useState, type RefObject } from 'react';
import type { Level } from '../engine/types.ts';
import { groundOf, type Ground } from './ground.ts';
import { fitBoard, type Layout } from './layout.ts';

export type Stage = {
  readonly layout: Layout;
  readonly ground: Ground;
  /** The stage's top left corner and the whole world's size, in CSS pixels. */
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
};

/** Fits the board to the space beside the buttons, and again each time that space changes. */
export function useStage(world: RefObject<HTMLElement | null>, stage: RefObject<HTMLElement | null>, level: Level): Stage | null {
  const [fitted, setFitted] = useState<Stage | null>(null);
  // Measured before the first paint, so a level never shows an empty frame.
  useLayoutEffect(() => {
    const measure = () => {
      if (!world.current || !stage.current) return;
      const all = world.current.getBoundingClientRect();
      const box = stage.current.getBoundingClientRect();
      const layout = fitBoard(level, box.width, box.height);
      const bleed = { left: box.left - all.left, top: box.top - all.top, right: all.right - box.right, bottom: all.bottom - box.bottom };
      const next = { layout, ground: groundOf(layout, box, bleed), left: bleed.left, top: bleed.top, width: all.width, height: all.height };
      // The observer reports once at the start, when nothing has changed.
      setFitted((now) => (now && JSON.stringify(now) === JSON.stringify(next) ? now : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(world.current!);
    observer.observe(stage.current!);
    // Safari can turn the screen and report no change to the observer until something else draws.
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [world, stage, level]);
  return fitted;
}
