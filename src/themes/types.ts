import type { ComponentType } from 'react';
import type { Dir, Level, Piece, World } from '../engine/types.ts';
import type { Ground } from '../view/ground.ts';
import type { Layout } from '../view/layout.ts';
import type { FriendKind } from './common.tsx';

/** How a thing moves when it is bumped. Each name is a CSS animation in styles/board.css. */
export type Act = 'flap' | 'wobble' | 'bounce' | 'splash' | 'rustle' | 'grin' | 'bonk' | 'snap' | 'shake';

export type SoundName =
  | 'drive' | 'sail' | 'siren' | 'shipBell' | 'spray' | 'petals' | 'pickup' | 'button' | 'gate' | 'edge' | 'need' | 'happy' | 'win' | 'pop' | 'no'
  | 'honk' | 'cone' | 'ball' | 'puddle' | 'rustle' | 'thud' | 'house' | 'shark' | 'coconut' | 'clam' | 'rock' | 'bell';

export type Thing = {
  readonly name: string;
  readonly Art: ComponentType;
  readonly act: Act;
  readonly sound: SoundName;
};

export type TargetLook = 'waiting' | 'arriving' | 'done';

export type Sticker = { readonly name: string; readonly Art: ComponentType; readonly color: string; readonly sound: SoundName };

export type ParticleStyle = {
  /** The stream from the vehicle to the target. */
  readonly stream: 'water' | 'petals';
  readonly steam: boolean;
  /** Behind the vehicle as it moves. */
  readonly trail: 'dust' | 'wake';
  readonly bump: 'dust' | 'splash';
};

/** One world. Everything that differs between Fire Town and Island Sea is in here. */
export type Theme = {
  readonly id: World;
  readonly name: string;
  readonly Terrain: ComponentType<{ level: Level; layout: Layout; ground: Ground }>;
  /** Moving layers between the terrain and the sprites. */
  readonly Weather: ComponentType;
  readonly Vehicle: ComponentType<{ facing: Dir; load: number }>;
  readonly Target: ComponentType<{ look: TargetLook; variant: number }>;
  readonly Pickup: ComponentType;
  readonly PowerIcon: ComponentType;
  /** `upright` when the way through runs across the screen. */
  readonly Gate: ComponentType<{ upright: boolean }>;
  readonly Button: ComponentType<{ pressed: boolean }>;
  readonly LaneMark: ComponentType;
  readonly patrol: Thing;
  readonly big: readonly Thing[];
  readonly obstacles: readonly Thing[];
  readonly scenery: readonly Thing[];
  readonly friends: readonly FriendKind[];
  readonly stickers: readonly Sticker[];
  readonly particles: ParticleStyle;
  readonly sounds: { readonly step: SoundName; readonly horn: SoundName; readonly arrive: SoundName };
  readonly lines: { readonly fetch: string; readonly deliver: string; readonly win: readonly string[] };
  /** The scene on the title card. */
  readonly Postcard: ComponentType;
  /** The land behind the trail of levels. */
  readonly TrailScene: ComponentType;
};

const LISTS = { big: 'big', obstacle: 'obstacles', scenery: 'scenery' } as const;

/** What this world puts where the engine has a piece. */
export function thingOf(theme: Theme, { kind, variant }: Piece): Thing {
  const things = theme[LISTS[kind]];
  return things[variant % things.length]!;
}
