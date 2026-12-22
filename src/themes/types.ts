import type { ComponentType } from 'react';
import type { Dir, Level, Piece, Trail, World } from '../engine/types.ts';
import type { Ground } from '../view/ground.ts';
import type { Layout } from '../view/layout.ts';
import type { FriendKind, HatName } from './friends.tsx';

/** How a thing moves when it is touched or bumped. Each name is a CSS animation in styles/board.css. */
export type Act =
  | 'flap' | 'tumble' | 'bounce' | 'rustle' | 'grin' | 'bonk' | 'snap' | 'shake' | 'peek' | 'spout' | 'scuttle' | 'hide' | 'ink' | 'spin' | 'gulp';

export type SoundName =
  | 'drive' | 'sail' | 'siren' | 'shipBell' | 'spray' | 'petals' | 'pickup' | 'button' | 'gate' | 'edge' | 'need' | 'happy' | 'win' | 'pop' | 'no'
  | 'honk' | 'cone' | 'ball' | 'puddle' | 'rustle' | 'thud' | 'house' | 'shark' | 'coconut' | 'clam' | 'rock' | 'bell'
  | 'peek' | 'hydrant' | 'crab' | 'turtle' | 'octopus' | 'whoosh' | 'gulp' | 'call' | 'burst' | 'parade' | 'stick';

export type Thing = {
  readonly name: string;
  readonly Art: ComponentType;
  readonly act: Act;
  readonly sound: SoundName;
};

export type TargetLook = 'waiting' | 'arriving' | 'done';

export type Sticker = { readonly name: string; readonly Art: ComponentType; readonly color: string; readonly sound: SoundName };

/** A coat of paint for the vehicle, and a hat for its driver. */
export type Look = { readonly name: string; readonly paint: string; readonly hat: HatName };

export type ParticleStyle = {
  /** The stream from the vehicle to the target. */
  readonly stream: 'water' | 'petals';
  readonly steam: boolean;
  /** Behind the vehicle as it moves. */
  readonly trail: 'dust' | 'wake';
  readonly bump: 'dust' | 'splash';
};

export type VehicleProps = { readonly facing: Dir; readonly load: number; readonly look: Look; readonly driver: Trail };

/** One world. Everything that differs between Fire Town and Island Sea is in here. */
export type Theme = {
  readonly id: World;
  readonly name: string;
  readonly Terrain: ComponentType<{ level: Level; layout: Layout; ground: Ground }>;
  /** Moving layers between the terrain and the sprites. */
  readonly Weather: ComponentType;
  readonly Vehicle: ComponentType<VehicleProps>;
  /** The first is there from the start. The presents hold the others. */
  readonly looks: readonly Look[];
  readonly Target: ComponentType<{ look: TargetLook; variant: number }>;
  /** The 2x2 target of the last level, 200 units wide. `helped` counts deliveries, 0 to 3. */
  readonly Finale: ComponentType<{ helped: number }>;
  readonly Pickup: ComponentType;
  readonly PowerIcon: ComponentType;
  /** `upright` when the way through runs across the screen. `pair` picks the colour that it shares with its button. */
  readonly Gate: ComponentType<{ upright: boolean; pair: number }>;
  readonly Button: ComponentType<{ pressed: boolean; pair: number }>;
  readonly LinkEnd: ComponentType;
  readonly LaneMark: ComponentType;
  readonly patrol: Thing;
  /** The same one, dressed up. */
  readonly partyPatrol: Thing;
  readonly big: readonly Thing[];
  readonly obstacles: readonly Thing[];
  readonly scenery: readonly Thing[];
  readonly friends: readonly FriendKind[];
  /** Ten for each trail. */
  readonly stickers: Readonly<Record<Trail, readonly Sticker[]>>;
  readonly particles: ParticleStyle;
  readonly sounds: { readonly step: SoundName; readonly horn: SoundName; readonly arrive: SoundName; readonly link: SoundName };
  readonly lines: { readonly fetch: string; readonly deliver: string; readonly win: readonly string[]; readonly present: string };
  /** The scene on the title card. */
  readonly Postcard: ComponentType<Omit<VehicleProps, 'facing' | 'load'>>;
  /** The land behind the trail of levels. `sky` is its height, and everything is in CSS pixels. */
  readonly MapGround: ComponentType<{ width: number; height: number; sky: number }>;
  /** The room between two things beside the trail: 0.5 lets them just touch. */
  readonly roadsideGap: number;
  /** What fills the land beside the trail, most common first. */
  readonly roadside: readonly { readonly Art: ComponentType; readonly size: number }[];
  /** The page of the sticker book for each trail, 400 by 300 units. */
  readonly Page: ComponentType<{ trail: Trail }>;
};

const LISTS = { big: 'big', obstacle: 'obstacles', scenery: 'scenery' } as const;

/** What this world puts where the engine has a piece. */
export function thingOf(theme: Theme, { kind, variant }: Piece): Thing {
  const things = theme[LISTS[kind]];
  return things[variant % things.length]!;
}
