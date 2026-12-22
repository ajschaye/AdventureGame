import { useEffect, useState, type RefObject } from 'react';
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
  useEffect(() => {
    const measure = () => {
      if (!world.current || !stage.current) return;
      const all = world.current.getBoundingClientRect();
      const box = stage.current.getBoundingClientRect();
      const layout = fitBoard(level, box.width, box.height);
      const bleed = { left: box.left - all.left, top: box.top - all.top, right: all.right - box.right, bottom: all.bottom - box.bottom };
      setFitted({ layout, ground: groundOf(layout, box, bleed), left: bleed.left, top: bleed.top, width: all.width, height: all.height });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(world.current!);
    observer.observe(stage.current!);
    return () => observer.disconnect();
  }, [world, stage, level]);
  return fitted;
}
