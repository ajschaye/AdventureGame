import type { World } from '../engine/types.ts';
import { getSave, onSaveChange } from '../save.ts';
import type { SoundName } from '../themes/types.ts';
import { renderSong } from './music.ts';
import { SOUNDS } from './sounds.ts';
import { hush, say, warmVoices } from './speech.ts';

const MUSIC_GAIN = 0.2;
const DUCKED_GAIN = 0.05;

type Graph = { readonly ctx: AudioContext; readonly master: GainNode; readonly effects: AudioNode; readonly music: GainNode };

/** Null until the first touch or key, and for ever when the browser has no Web Audio. */
let graph: Graph | null = null;
let wanted: World | null = null;
let playing: { world: World; source: AudioBufferSourceNode } | null = null;
const songs = new Map<World, Promise<AudioBuffer>>();

const muted = () => getSave().muted;

function build(): Graph | null {
  try {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = muted() ? 0 : 1;
    master.connect(ctx.destination);
    // Many sounds at once, as when a child mashes, stay below clipping.
    const effects = ctx.createDynamicsCompressor();
    effects.connect(master);
    const music = ctx.createGain();
    music.gain.value = MUSIC_GAIN;
    music.connect(master);
    return { ctx, master, effects, music };
  } catch {
    return null;
  }
}

const quietly = (work: Promise<unknown> | undefined) => void work?.catch(() => {});

/** Browsers allow sound only from inside a touch or a key press, so this runs on each one. */
function unlock(): void {
  if (!graph) {
    graph = build();
    warmVoices();
  }
  if (!document.hidden && graph?.ctx.state !== 'running') quietly(graph?.ctx.resume());
  syncMusic();
}

export function listenForAudio(): () => void {
  const visible = () => {
    if (document.hidden) {
      hush();
      quietly(graph?.ctx.suspend());
    } else quietly(graph?.ctx.resume());
  };
  window.addEventListener('pointerup', unlock, true);
  window.addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', visible);
  const stop = onSaveChange(() => {
    if (muted()) hush();
    if (graph) graph.master.gain.setTargetAtTime(muted() ? 0 : 1, graph.ctx.currentTime, 0.015);
  });
  return () => {
    window.removeEventListener('pointerup', unlock, true);
    window.removeEventListener('keydown', unlock, true);
    document.removeEventListener('visibilitychange', visible);
    stop();
  };
}

export function play(name: SoundName, world: World = 'town', { step = 1, delay = 0 } = {}): void {
  if (!graph || muted()) return;
  SOUNDS[name]({ ctx: graph.ctx, to: graph.effects }, graph.ctx.currentTime + 0.005 + delay, { world, step });
}

export function speak(line: string): void {
  if (graph && !muted()) say(line);
}

/** Sets the music for the world on screen, or none. It starts after the first touch. */
export function setMusic(world: World | null): void {
  wanted = world;
  syncMusic();
}

export function duckMusic(ducked: boolean): void {
  graph?.music.gain.setTargetAtTime(ducked ? DUCKED_GAIN : MUSIC_GAIN, graph.ctx.currentTime, 0.12);
}

function syncMusic(): void {
  if (!graph || playing?.world === wanted) return;
  playing?.source.stop();
  playing = null;
  const world = wanted;
  if (!world) return;
  if (!songs.has(world)) songs.set(world, renderSong(world));
  quietly(
    songs.get(world)!.then((buffer) => {
      if (!graph || wanted !== world || playing) return;
      const source = graph.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(graph.music);
      source.start();
      playing = { world, source };
    }),
  );
}
