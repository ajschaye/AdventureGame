/** Small building blocks for sounds. `at` is a time on the context's own clock. */
export type Out = { readonly ctx: BaseAudioContext; readonly to: AudioNode };

export type Tone = {
  readonly at: number;
  readonly freq: number;
  /** Slides to this pitch by the end. */
  readonly slide?: number;
  readonly dur: number;
  readonly gain: number;
  readonly type?: OscillatorType;
  readonly attack?: number;
};

export function tone({ ctx, to }: Out, { at, freq, slide, dur, gain, type = 'sine', attack = 0.008 }: Tone): void {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, at + dur);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(env).connect(to);
  osc.start(at);
  osc.stop(at + dur + 0.02);
}

export type Noise = {
  readonly at: number;
  readonly dur: number;
  readonly gain: number;
  readonly filter: BiquadFilterType;
  readonly freq: number;
  readonly slide?: number;
  readonly q?: number;
  readonly attack?: number;
};

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();

function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const made = noises.get(ctx);
  if (made) return made;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noises.set(ctx, buffer);
  return buffer;
}

export function noise({ ctx, to }: Out, { at, dur, gain, filter, freq, slide, q = 1, attack = 0.01 }: Noise): void {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx);
  source.loop = true;
  const shape = ctx.createBiquadFilter();
  shape.type = filter;
  shape.Q.value = q;
  shape.frequency.setValueAtTime(freq, at);
  if (slide) shape.frequency.exponentialRampToValueAtTime(slide, at + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  source.connect(shape).connect(env).connect(to);
  source.start(at, Math.random());
  source.stop(at + dur + 0.02);
}

/** A soft mallet note: the pitch and a quiet, short octave above it. */
export function mallet(out: Out, at: number, freq: number, gain: number, dur = 0.5): void {
  tone(out, { at, freq, dur, gain, type: 'sine' });
  tone(out, { at, freq: freq * 2, dur: dur * 0.4, gain: gain * 0.35, type: 'triangle' });
}

/** The pitch of a MIDI note number, where 60 is middle C. */
export const pitch = (note: number) => 440 * 2 ** ((note - 69) / 12);
