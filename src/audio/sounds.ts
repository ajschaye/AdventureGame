import type { SoundName } from '../themes/types.ts';
import { mallet, noise, pitch, tone, type Out } from './synth.ts';

/** `count` goes up as more is carried, so each pickup sounds higher. */
type Sound = (out: Out, at: number, count: number) => void;

const SCALE = [72, 76, 79, 84, 88];
const vary = (by: number) => 1 + (Math.random() - 0.5) * by;

function claps(out: Out, at: number, count: number, spacing: number): void {
  for (let i = 0; i < count; i++) {
    noise(out, { at: at + i * spacing + Math.random() * 0.03, dur: 0.09, gain: 0.16 * vary(0.6), filter: 'bandpass', freq: 1500 * vary(0.5), q: 1.4, attack: 0.002 });
  }
}

export const SOUNDS: Readonly<Record<SoundName, Sound>> = {
  drive: (out, at) => tone(out, { at, freq: 95 * vary(0.12), slide: 130, dur: 0.13, gain: 0.09, type: 'triangle' }),
  sail: (out, at) => noise(out, { at, dur: 0.2, gain: 0.05, filter: 'bandpass', freq: 500 * vary(0.3), slide: 900, q: 0.8, attack: 0.06 }),
  siren: (out, at) => [67, 72, 67, 72].forEach((n, i) => tone(out, { at: at + i * 0.13, freq: pitch(n), dur: 0.15, gain: 0.09, type: 'square', attack: 0.015 })),
  shipBell: (out, at) => [0, 0.22].forEach((t) => {
    mallet(out, at + t, pitch(84), 0.22, 0.7);
    mallet(out, at + t, pitch(91), 0.08, 0.5);
  }),
  pickup: (out, at, count) => {
    const root = SCALE[Math.min(count, SCALE.length) - 1] ?? 72;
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
  spray: (out, at) => {
    noise(out, { at, dur: 1, gain: 0.2, filter: 'bandpass', freq: 900, slide: 2600, q: 0.7, attack: 0.08 });
    noise(out, { at: at + 0.45, dur: 0.75, gain: 0.13, filter: 'highpass', freq: 4200, attack: 0.15 });
  },
  petals: (out, at) => [72, 76, 79, 83, 84, 88, 91, 95, 96, 100].forEach((n, i) => mallet(out, at + i * 0.085, pitch(n), 0.1, 0.5)),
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
  peek: (out, at) => [0, 0.09, 0.2, 0.27].forEach((t, i) => tone(out, { at: at + t, freq: 900 + (i % 2) * 260, slide: 1300 + (i % 2) * 200, dur: 0.07, gain: 0.13, type: 'triangle' })),
  hydrant: (out, at) => {
    tone(out, { at, freq: 520, slide: 300, dur: 0.09, gain: 0.2, type: 'square', attack: 0.004 });
    noise(out, { at: at + 0.06, dur: 0.75, gain: 0.2, filter: 'bandpass', freq: 1400, slide: 3000, q: 0.6, attack: 0.05 });
  },
  crab: (out, at) => [0, 0.08, 0.16, 0.3, 0.38, 0.46].forEach((t, i) => tone(out, { at: at + t, freq: i % 2 ? 1250 : 980, slide: 700, dur: 0.045, gain: 0.17, type: 'square', attack: 0.002 })),
  turtle: (out, at) => {
    tone(out, { at, freq: 420, slide: 150, dur: 0.2, gain: 0.22, type: 'sine' });
    tone(out, { at: at + 0.5, freq: 180, slide: 460, dur: 0.2, gain: 0.18, type: 'sine' });
  },
  octopus: (out, at) => [0, 0.13, 0.26].forEach((t, i) => tone(out, { at: at + t, freq: 180 + i * 60, slide: 420 + i * 90, dur: 0.14, gain: 0.2, type: 'sine' })),
  whoosh: (out, at) => {
    noise(out, { at, dur: 0.45, gain: 0.17, filter: 'bandpass', freq: 400, slide: 2200, q: 0.9, attack: 0.12 });
    tone(out, { at, freq: 220, slide: 660, dur: 0.4, gain: 0.09, type: 'triangle' });
  },
  gulp: (out, at) => {
    tone(out, { at, freq: 420, slide: 110, dur: 0.24, gain: 0.3, type: 'sine' });
    [0.26, 0.34, 0.44].forEach((t, i) => tone(out, { at: at + t, freq: 300 + i * 120, slide: 640 + i * 160, dur: 0.08, gain: 0.12, type: 'sine' }));
  },
  call: (out, at) => [84, 88, 91, 96].forEach((n, i) => mallet(out, at + i * 0.09, pitch(n), 0.13, 0.4)),
  burst: (out, at) => {
    noise(out, { at, dur: 0.18, gain: 0.26, filter: 'bandpass', freq: 1500, slide: 500, q: 0.6, attack: 0.002 });
    [72, 76, 79, 84, 88, 91].forEach((n, i) => mallet(out, at + 0.04 + i * 0.055, pitch(n), 0.2, 0.7));
  },
  parade: (out, at) => {
    const tune = [72, 72, 76, 79, 79, 76, 72, 74, 74, 77, 81, 81, 79, 84];
    tune.forEach((n, i) => {
      mallet(out, at + i * 0.24, pitch(n), 0.22, 0.4);
      noise(out, { at: at + i * 0.24, dur: 0.06, gain: i % 2 ? 0.05 : 0.11, filter: 'highpass', freq: 3200, attack: 0.002 });
      if (i % 2 === 0) tone(out, { at: at + i * 0.24, freq: pitch(48), slide: pitch(43), dur: 0.14, gain: 0.2, type: 'triangle' });
    });
    claps(out, at + 3.2, 16, 0.08);
  },
  stick: (out, at) => {
    tone(out, { at, freq: 260, slide: 620, dur: 0.07, gain: 0.24, type: 'sine', attack: 0.003 });
    mallet(out, at + 0.06, pitch(84), 0.14, 0.3);
  },
};
