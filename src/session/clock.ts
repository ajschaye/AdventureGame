/** Reports elapsed time until it is stopped. Tests pass one they drive by hand. */
export type Clock = { start(onElapsed: (ms: number) => void): () => void };

/** A long gap is a hidden tab or a stall, so it counts as one short frame and nothing jumps. */
const MAX_FRAME = 100;

export const frameClock: Clock = {
  start(onElapsed) {
    let last: number | null = null;
    let id = requestAnimationFrame(function frame(now) {
      id = requestAnimationFrame(frame);
      const ms = last === null ? 0 : Math.min(MAX_FRAME, now - last);
      last = now;
      onElapsed(ms);
    });
    return () => cancelAnimationFrame(id);
  },
};
