import type { World } from '../engine/types.ts';
import { mallet, noise, pitch, tone, type Out } from './synth.ts';

/** Each bar is a chord and a tune of eight half-beats, where null is a rest. */
type Bar = { readonly bass: number; readonly chord: readonly number[]; readonly tune: readonly (number | null)[] };
type Song = {
  readonly bpm: number;
  readonly swing: number;
  /** Short chords off the beat, or a gentle run of single notes. */
  readonly backing: 'chords' | 'run';
  /** How long each note of the tune rings, in seconds. */
  readonly ring: number;
  readonly bars: readonly Bar[];
};

const _ = null;
const C = [60, 64, 67];
const Am = [57, 60, 64];
const F = [57, 60, 65];
const G = [59, 62, 67];
const Bb = [58, 62, 65];
const Dm = [57, 62, 65];

const SONGS: Readonly<Record<World, Song>> = {
  town: {
    bpm: 108, swing: 0.12, backing: 'chords', ring: 0.45,
    bars: [
      { bass: 48, chord: C, tune: [76, _, 79, 76, 72, _, 74, _] },
      { bass: 45, chord: Am, tune: [76, _, 72, _, 69, _, _, 72] },
      { bass: 41, chord: F, tune: [77, _, 76, 77, 81, _, 79, _] },
      { bass: 43, chord: G, tune: [79, _, 74, _, 71, _, _, _] },
      { bass: 48, chord: C, tune: [76, _, 79, 76, 72, _, 74, 76] },
      { bass: 45, chord: Am, tune: [81, _, 79, _, 76, _, _, 74] },
      { bass: 41, chord: F, tune: [72, 74, 76, _, 77, _, 74, _] },
      { bass: 43, chord: G, tune: [74, _, 71, _, 72, _, _, _] },
    ],
  },
  sea: {
    bpm: 88, swing: 0, backing: 'run', ring: 1.1,
    bars: [
      { bass: 41, chord: F, tune: [77, _, _, 81, _, _, 84, _] },
      { bass: 46, chord: Bb, tune: [82, _, _, 81, _, 77, _, _] },
      { bass: 38, chord: Dm, tune: [74, _, _, 77, _, _, 81, _] },
      { bass: 48, chord: C, tune: [79, _, _, 76, _, _, _, _] },
      { bass: 41, chord: F, tune: [77, _, _, 81, _, _, 84, _] },
      { bass: 46, chord: Bb, tune: [86, _, _, 84, _, 82, _, _] },
      { bass: 48, chord: C, tune: [81, _, 79, _, 76, _, 79, _] },
      { bass: 41, chord: F, tune: [77, _, _, _, _, _, _, _] },
    ],
  },
};

/** Renders the whole loop once, so it costs nothing while playing. Notes that ring past the end wrap to the start. */
export async function renderSong(world: World): Promise<AudioBuffer> {
  const { bpm, bars, swing, backing, ring } = SONGS[world];
  const half = 60 / bpm / 2;
  const length = bars.length * 8 * half;
  const rate = 44100;
  const tail = 1.5;
  const ctx = new OfflineAudioContext(1, Math.ceil((length + tail) * rate), rate);
  const soft = ctx.createBiquadFilter();
  soft.type = 'lowpass';
  soft.frequency.value = 2600;
  soft.connect(ctx.destination);
  const out: Out = { ctx, to: soft };
  bars.forEach(({ bass, chord, tune }, b) => {
    const bar = b * 8 * half + 0.01;
    const time = (i: number) => bar + (i + (i % 2 ? swing : 0)) * half;
    for (const i of [0, 4]) tone(out, { at: time(i), freq: pitch(bass + (i ? 7 : 0)), dur: half * 3, gain: 0.3, type: 'triangle', attack: 0.02 });
    if (backing === 'chords') {
      for (const i of [2, 6]) for (const n of chord) tone(out, { at: time(i), freq: pitch(n), dur: 0.16, gain: 0.07, type: 'triangle' });
      for (const i of [1, 3, 5, 7]) noise(out, { at: time(i), dur: 0.05, gain: 0.03, filter: 'highpass', freq: 6000, attack: 0.004 });
    } else {
      [0, 1, 2, 1, 0, 1, 2, 1].forEach((n, i) => mallet(out, time(i), pitch(chord[n]!), 0.075, 0.7));
    }
    tune.forEach((n, i) => n !== null && mallet(out, time(i), pitch(n), 0.17, ring));
  });
  const full = await ctx.startRendering();
  const size = Math.round(length * rate);
  const loop = new AudioBuffer({ length: size, numberOfChannels: 1, sampleRate: rate });
  const from = full.getChannelData(0);
  const into = loop.getChannelData(0);
  for (let i = 0; i < from.length; i++) into[i % size]! += from[i]!;
  return loop;
}
