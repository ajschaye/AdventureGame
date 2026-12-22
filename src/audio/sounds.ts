import type { World } from '../engine/types.ts';
import type { SoundName } from '../themes/types.ts';
import { mallet, noise, pitch, tone, type Out } from './synth.ts';

export type Cue = { readonly world: World; /** Counts up as more is carried, so each pickup sounds higher. */ readonly step: number };

type Sound = (out: Out, at: number, cue: Cue) => void;

const SCALE = [72, 76, 79, 84, 88];
const vary = (by: number) => 1 + (Math.random() - 0.5) * by;

function claps(out: Out, at: number, count: number, spacing: number): void {
  for (let i = 0; i < count; i++) {
    noise(out, { at: at + i * spacing + Math.random() * 0.03, dur: 0.09, gain: 0.16 * vary(0.6), filter: 'bandpass', freq: 1500 * vary(0.5), q: 1.4, attack: 0.002 });
  }
}

export const SOUNDS: Readonly<Record<SoundName, Sound>> = {
  step: (out, at, { world }) => {
    if (world === 'town') tone(out, { at, freq: 95 * vary(0.12), slide: 130, dur: 0.13, gain: 0.09, type: 'triangle' });
    else noise(out, { at, dur: 0.2, gain: 0.05, filter: 'bandpass', freq: 500 * vary(0.3), slide: 900, q: 0.8, attack: 0.06 });
  },
  horn: (out, at, { world }) => {
    if (world === 'town') {
      for (const [i, n] of [67, 72, 67, 72].entries()) tone(out, { at: at + i * 0.13, freq: pitch(n), dur: 0.15, gain: 0.09, type: 'square', attack: 0.015 });
    } else for (const i of [0, 0.22]) { mallet(out, at + i, pitch(84), 0.22, 0.7); mallet(out, at + i, pitch(91), 0.08, 0.5); }
  },
  pickup: (out, at, { step }) => {
    const root = SCALE[Math.min(step, SCALE.length) - 1] ?? 72;
    [0, 4, 7].forEach((up, i) => mallet(out, at + i * 0.06, pitch(root + up), 0.2, 0.45));
  },
  button: (out, at) => {
    tone(out, { at, freq: 170, slide: 90, dur: 0.12, gain: 0.3, type: 'triangle' });
    mallet(out, at + 0.09, pitch(79), 0.2);
  },
  gate: (out, at) => [67, 71, 74, 79, 83].forEach((n, i) => mallet(out, at + 0.15 + i * 0.09, pitch(n), 0.18, 0.7)),
  edge: (out, at) => tone(out, { at, freq: 150, slide: 85, dur: 0.14, gain: 0.26, type: 'sine' }),
  need: (out, at) => {
    tone(out, { at, freq: pitch(67), slide: pitch(71), dur: 0.16, gain: 0.16, type: 'triangle' });
    tone(out, { at: at + 0.17, freq: pitch(71), slide: pitch(77), dur: 0.24, gain: 0.16, type: 'triangle' });
  },
  arrive: (out, at, { world }) => {
    if (world === 'town') {
      noise(out, { at, dur: 1, gain: 0.2, filter: 'bandpass', freq: 900, slide: 2600, q: 0.7, attack: 0.08 });
      noise(out, { at: at + 0.45, dur: 0.75, gain: 0.13, filter: 'highpass', freq: 4200, attack: 0.15 });
    } else for (let i = 0; i < 10; i++) mallet(out, at + i * 0.085, pitch(72 + [0, 4, 7, 11, 12, 16, 19, 23, 24, 28][i]!), 0.1, 0.5);
  },
  happy: (out, at) => [72, 76, 79].forEach((n, i) => mallet(out, at + i * 0.08, pitch(n), 0.2, 0.5)),
  win: (out, at) => {
    const tune: [number, number][] = [[0, 72], [0.13, 72], [0.26, 72], [0.42, 76], [0.62, 74], [0.78, 76], [0.96, 79]];
    for (const [t, n] of tune) {
      mallet(out, at + t, pitch(n), 0.24, 0.5);
      tone(out, { at: at + t, freq: pitch(n - 12), dur: 0.22, gain: 0.07, type: 'square', attack: 0.012 });
    }
    for (const n of [72, 76, 79, 84]) mallet(out, at + 1.18, pitch(n), 0.16, 1.2);
    claps(out, at + 1.2, 22, 0.075);
  },
  pop: (out, at) => tone(out, { at, freq: 380, slide: 820, dur: 0.09, gain: 0.22, type: 'sine', attack: 0.004 }),
  no: (out, at) => {
    tone(out, { at, freq: 300, slide: 250, dur: 0.12, gain: 0.15, type: 'triangle' });
    tone(out, { at: at + 0.13, freq: 250, slide: 205, dur: 0.16, gain: 0.15, type: 'triangle' });
  },
  honk: (out, at) => {
    for (const t of [0, 0.17]) {
      tone(out, { at: at + t, freq: 330 * vary(0.08), slide: 240, dur: 0.14, gain: 0.1, type: 'sawtooth', attack: 0.012 });
      tone(out, { at: at + t, freq: 495 * vary(0.08), slide: 370, dur: 0.12, gain: 0.05, type: 'square', attack: 0.012 });
    }
  },
  cone: (out, at) => [0, 0.09, 0.17, 0.24].forEach((t, i) => tone(out, { at: at + t, freq: (i % 2 ? 420 : 520), slide: 300, dur: 0.1, gain: 0.17 - i * 0.03, type: 'triangle' })),
  ball: (out, at) => [0, 0.22, 0.38, 0.49].forEach((t, i) => tone(out, { at: at + t, freq: 200, slide: 430, dur: 0.13, gain: 0.26 - i * 0.05, type: 'sine' })),
  puddle: (out, at) => {
    noise(out, { at, dur: 0.32, gain: 0.2, filter: 'bandpass', freq: 1700, slide: 500, q: 0.8 });
    [0.05, 0.13, 0.22].forEach((t, i) => tone(out, { at: at + t, freq: 500 + i * 160, slide: 1000 + i * 200, dur: 0.08, gain: 0.12, type: 'sine' }));
  },
  rustle: (out, at) => [0, 0.1, 0.19].forEach((t) => noise(out, { at: at + t, dur: 0.12, gain: 0.12, filter: 'highpass', freq: 2600 * vary(0.3), attack: 0.03 })),
  thud: (out, at) => {
    tone(out, { at, freq: 190, slide: 80, dur: 0.18, gain: 0.32, type: 'triangle' });
    noise(out, { at, dur: 0.08, gain: 0.1, filter: 'lowpass', freq: 900 });
  },
  house: (out, at) => [[0, 76], [0.22, 72]].forEach(([t, n]) => mallet(out, at + t!, pitch(n!), 0.24, 0.8)),
  shark: (out, at) => {
    [0, 0.16].forEach((t) => tone(out, { at: at + t, freq: pitch(43), slide: pitch(44), dur: 0.14, gain: 0.2, type: 'sawtooth', attack: 0.02 }));
    tone(out, { at: at + 0.36, freq: 330, slide: 700, dur: 0.18, gain: 0.14, type: 'triangle' });
  },
  coconut: (out, at) => [0, 0.12].forEach((t, i) => tone(out, { at: at + t, freq: i ? 880 : 640, slide: i ? 700 : 480, dur: 0.09, gain: 0.28, type: 'sine', attack: 0.003 })),
  clam: (out, at) => {
    tone(out, { at, freq: 240, slide: 110, dur: 0.12, gain: 0.3, type: 'triangle' });
    [0.16, 0.24, 0.31, 0.39].forEach((t, i) => tone(out, { at: at + t, freq: 380 + i * 130, slide: 800 + i * 150, dur: 0.09, gain: 0.12, type: 'sine' }));
  },
  rock: (out, at) => {
    tone(out, { at, freq: 140, slide: 70, dur: 0.16, gain: 0.3, type: 'triangle' });
    noise(out, { at: at + 0.02, dur: 0.22, gain: 0.1, filter: 'bandpass', freq: 1200, slide: 600 });
  },
  bell: (out, at) => [0, 0.3].forEach((t) => { mallet(out, at + t, pitch(88), 0.18, 0.9); tone(out, { at: at + t, freq: pitch(95), dur: 0.5, gain: 0.05 }); }),
};
