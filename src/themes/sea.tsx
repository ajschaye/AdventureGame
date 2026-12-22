import { memo, type ReactNode } from 'react';
import type { Level, Trail } from '../engine/types.ts';
import { around, decor, spots, type Ground } from '../view/ground.ts';
import type { Layout } from '../view/layout.ts';
import { outline } from '../view/outline.ts';
import { Cloud, fill, Flower, Palm } from './common.tsx';
import { Standing } from './friends.tsx';
import {
  BigIsle, Bloom, BloomPickup, Boat, Chest, Clam, Coconut, Crab, Dolphin, Isle, ISLANDERS, Lighthouse, Octopus, PirateShip, Reef, Rocks, Rope,
  Seahorse, Shark, Speedboat, Starfish, Submarine, Turtle, Wakes, Whale, WhaleEnd,
} from './seaArt.tsx';
import { StarButton } from './town.tsx';
import type { Look, Theme } from './types.ts';

const SeaTerrain = memo(function SeaTerrain({ level, layout, ground }: { level: Level; layout: Layout; ground: Ground }) {
  const { x0, y0, x1, y1, horizon } = ground;
  const water = horizon ?? y0;
  const shoals = spots(level, layout, (c) => level.blocked.includes(c));
  // The first ring outside the board is shallow too, so the way through reads as deep water.
  const ring = [];
  for (let x = Math.floor(x0 / 100) - 1; x <= Math.ceil(x1 / 100); x++) {
    for (let y = Math.floor((horizon ?? y0) / 100); y <= Math.ceil(y1 / 100); y++) {
      if (x < 0 || y < 0 || x >= layout.cols || y >= layout.rows) ring.push({ x, y });
    }
  }
  const shallow = [...shoals, ...ring];
  const start = spots(level, layout, (c) => c === level.start)[0]!;
  return (
    <g>
      <rect x={x0} y={water} width={x1 - x0} height={y1 - water} fill="url(#sea-water)" />
      <path d={outline(shallow, -7, 40)} fill="#4fd0e8" opacity={0.5} />
      <path d={outline(shallow, 3, 36)} fill="#73e2e4" opacity={0.75} />
      <path d={outline(shallow, 14, 32)} fill="#a5f2e0" opacity={0.75} />
      <path d={outline(shallow, 9, 34)} fill="none" stroke="#fff" strokeWidth={3} strokeDasharray="34 22 12 26" strokeLinecap="round" opacity={0.75} />
      {horizon !== null && <SeaSky x0={x0} x1={x1} top={y0} horizon={horizon} />}
      <circle cx={start.x * 100 + 50} cy={start.y * 100 + 56} r={37} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="11 9" strokeLinecap="round" opacity={0.6} />
      {decor(ground, layout, level.start * 37 + level.w + level.blocked.length).map((d) => (
        <g key={`${d.x},${d.y}`} transform={`translate(${d.x} ${d.y})`}><Shallows roll={d.roll} s={d.scale} low={d.nearBoard} /></g>
      ))}
      {/* The shallows around the board are pale, so nothing out there looks like part of the game. */}
      <path d={around({ ...ground, y0: water }, layout)} fill="#b4f3e6" fillRule="evenodd" opacity={0.55} />
    </g>
  );
});

function Shallows({ roll, s, low }: { roll: number; s: number; low: boolean }) {
  const cell = (art: ReactNode, k = 0.9) => <g transform={`scale(${k * s}) translate(-50 -78)`}>{art}</g>;
  if (low) return roll < 0.5 ? <Islet s={s * 0.8} bare /> : <Coral s={s} />;
  if (roll < 0.34) return <Islet s={s * 1.15} />;
  if (roll < 0.5) return cell(<Rocks />);
  if (roll < 0.68) return cell(<Reef />);
  if (roll < 0.73) return cell(<Lighthouse />);
  if (roll < 0.9) return <Coral s={s} />;
  return null;
}

const Coral = ({ s }: { s: number }) => (
  <g transform={`scale(${s})`} strokeLinecap="round" fill="none" strokeWidth={8}>
    <path d="M-16 8v-20M-16 -2q-10 -2 -10 -13" stroke="#ff9aa5" /><path d="M14 10v-18M14 2q10 -2 10 -12" stroke="#ffbe7d" />
  </g>
);

const Islet = ({ s, bare = false }: { s: number; bare?: boolean }) => (
  <g transform={`scale(${s})`}>
    <ellipse cy={3} rx={46} ry={18} fill="#fff" opacity={0.7} /><ellipse rx={42} ry={15} fill={fill('sand')} />
    {bare ? <Flower x={8} y={-5} r={9} /> : <><Palm x={-8} y={0} lean={-9} tall={52} /><Palm x={14} y={3} lean={10} tall={40} /><Flower x={26} y={4} r={7} /></>}
  </g>
);

function SeaSky({ x0, x1, top, horizon }: { x0: number; x1: number; top: number; horizon: number }) {
  const w = x1 - x0;
  return (
    <g>
      <rect x={x0} y={top} width={w} height={horizon - top} fill="url(#sea-sky)" />
      <g transform={`translate(${x0 + w * 0.72} ${horizon - 34})`}><circle r={78} fill="#fff3c4" opacity={0.4} /><circle r={56} fill="#ffeaa0" opacity={0.6} /><circle r={38} fill="#ffd257" /></g>
      <path d={`M${x0 + w * 0.08} ${horizon + 1}q${w * 0.04} -44 ${w * 0.1} -40q${w * 0.03} -22 ${w * 0.08} 4q${w * 0.05} 4 ${w * 0.07} 36z`} fill="#8fc4e8" />
      <path d={`M${x0 + w * 0.42} ${horizon + 1}q${w * 0.05} -24 ${w * 0.13} -20t${w * 0.1} 20z`} fill="#a9d6f0" />
      <rect x={x0} y={horizon - 1} width={w} height={5} fill="#fff" opacity={0.55} />
      <path d={`M${x0 + w * 0.62} ${horizon + 13}h${w * 0.2}M${x0 + w * 0.67} ${horizon + 24}h${w * 0.1}`} stroke="#ffeaa0" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
    </g>
  );
}

const SeaWeather = () => (<><div className="waves" /><div className="waves second" /></>);

const SeaPostcard = ({ look, driver }: { look: Look; driver: Trail }) => (
  <g>
    <rect width={400} height={300} fill="url(#sea-sky)" />
    <circle cx={206} cy={104} r={62} fill="#fff3c4" opacity={0.45} /><circle cx={206} cy={104} r={40} fill="#ffd257" />
    <g className="cloud-a"><Cloud x={100} y={48} s={0.85} /></g>
    <g className="cloud-b"><Cloud x={236} y={34} s={0.55} o={0.9} /></g>
    <rect y={134} width={400} height={170} fill="url(#sea-water)" />
    <path d="M164 142h88M182 153h54" stroke="#ffeaa0" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
    <g transform="translate(236 92) scale(1.12)"><Isle look="done" variant={1} /></g>
    <path className="swell" d={swell(178)} fill="#2fb4e6" opacity={0.75} />
    <g transform="translate(212 168) scale(.6)"><Dolphin /></g>
    <g transform="translate(56 106) scale(1.34)" className="postcard-vehicle"><Boat facing="right" load={3} look={look} driver={driver} /></g>
    <path className="swell late" d={swell(226)} fill="#1f98d8" />
    <path className="swell" d={swell(256)} fill="#1784c7" />
  </g>
);

const swell = (y: number) => `M-60 ${y}${'q20 -12 40 0t40 0'.repeat(7)}V340H-60z`;

const SeaMap = ({ width, height, sky }: { width: number; height: number; sky: number }) => (
  <g>
    <rect width={width} height={height} fill="url(#sea-water)" />
    <rect width={width} height={sky} fill="url(#sea-sky)" />
    <circle cx={width * 0.76} cy={sky - 6} r={42} fill="#fff3c4" opacity={0.5} /><circle cx={width * 0.76} cy={sky - 6} r={27} fill="#ffd257" />
    <g className="cloud-a"><Cloud x={width * 0.26} y={sky * 0.4} s={0.5} /></g><g className="cloud-b"><Cloud x={width * 0.55} y={sky * 0.32} s={0.4} o={0.9} /></g>
    <path d={`M${width * 0.08} ${sky}q14 -30 40 -26q12 -14 30 2q20 4 28 24z`} fill="#8fc4e8" />
    <rect y={sky} width={width} height={height - sky} fill="url(#sea-water)" />
    <path d={`M${width * 0.68} ${sky + 9}h${width * 0.16}M${width * 0.72} ${sky + 17}h${width * 0.08}`} stroke="#ffeaa0" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
    {Array.from({ length: Math.ceil((width * height) / 22000) }, (_, i) => (
      <ellipse key={i} cx={(i * 0.618 * width) % width} cy={sky + 40 + ((i * 0.382 * height) % height)} rx={74} ry={26} fill="#7fe5e6" opacity={0.3} />
    ))}
  </g>
);

const SeaPage = ({ trail }: { trail: Trail }) =>
  trail === 'little' ? (
    <g>
      <rect width={400} height={300} fill="url(#sea-sky)" /><circle cx={318} cy={64} r={42} fill="#fff3c4" opacity={0.5} /><circle cx={318} cy={64} r={27} fill="#ffd257" />
      <Cloud x={92} y={42} s={0.8} /><Cloud x={216} y={30} s={0.55} o={0.9} />
      <path d="M150 112q18 -34 46 -28q14 -14 34 4q20 4 28 26z" fill="#8fc4e8" />
      <rect y={110} width={400} height={190} fill="url(#sea-water)" /><path d="M286 120h64M300 130h34" stroke="#ffeaa0" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
      <g stroke="#fff" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.55}>{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${(i * 83) % 380} ${134 + ((i * 29) % 80)}q6 -5 12 0t12 0`} />)}</g>
      <path d="M-10 238q80 -22 170 -4t250 -10v90H-10z" fill="#fff" opacity={0.8} /><path d="M-10 246q80 -22 170 -4t250 -10v90H-10z" fill={fill('sand')} />
      <Palm x={36} y={262} lean={16} tall={118} /><Palm x={372} y={262} lean={-16} tall={96} /><Flower x={78} y={284} r={9} /><Flower x={330} y={282} r={9} color="#ffb52e" heart="#fff" />
    </g>
  ) : (
    <g>
      <rect width={400} height={300} fill="url(#sea-deep)" />
      <path d="M60 0L20 230H90L110 0zM190 0L180 230H250L236 0zM310 0L340 230H400L356 0z" fill="#fff" opacity={0.09} />
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={(i * 109 + 24) % 400} cy={20 + ((i * 47) % 190)} r={3 + (i % 4) * 1.6} fill="none" stroke="#fff" strokeWidth={2} opacity={0.5} />)}
      <path d="M-10 246q70 -26 150 -6t270 -8v80H-10z" fill="#5fb7c9" /><path d="M-10 260q90 -22 190 -6t230 -6v70H-10z" fill={fill('sand')} />
      <g transform="translate(6 176) scale(.9)"><Reef /></g><g transform="translate(300 172) scale(1)"><Reef /></g><g transform="translate(214 196) scale(.62)"><Rocks plain /></g>
      <path d="M128 262q-12 -26 0 -46t0 -44M144 264q12 -20 2 -38t2 -36" stroke="#3fbf86" strokeWidth={8} strokeLinecap="round" fill="none" />
    </g>
  );

const LOOKS: readonly Look[] = [
  { name: 'coral and a sailor', paint: 'hull', hat: 'sailor' },
  { name: 'blue and a pirate', paint: 'blue', hat: 'pirate' },
  { name: 'pink and flowers', paint: 'pink', hat: 'flowers' },
  { name: 'green and a dinosaur', paint: 'green', hat: 'dino' },
  { name: 'gold and a viking', paint: 'gold', hat: 'viking' },
  { name: 'purple and a crown', paint: 'purple', hat: 'crown' },
  { name: 'rainbow and a party', paint: 'rainbow', hat: 'party' },
];

export const sea: Theme = {
  id: 'sea',
  name: 'Island Sea',
  Terrain: SeaTerrain,
  Weather: SeaWeather,
  Vehicle: Boat,
  looks: LOOKS,
  Target: Isle,
  Finale: BigIsle,
  Pickup: BloomPickup,
  PowerIcon: Bloom,
  Gate: Rope,
  Button: StarButton,
  LinkEnd: WhaleEnd,
  LaneMark: Wakes,
  patrol: { name: 'shark', Art: () => <Shark />, act: 'grin', sound: 'shark' },
  partyPatrol: { name: 'party shark', Art: () => <Shark hat />, act: 'grin', sound: 'shark' },
  big: [{ name: 'clam', Art: Clam, act: 'snap', sound: 'clam' }],
  obstacles: [
    { name: 'crab', Art: Crab, act: 'scuttle', sound: 'crab' },
    { name: 'turtle', Art: Turtle, act: 'hide', sound: 'turtle' },
    { name: 'coconut', Art: Coconut, act: 'bonk', sound: 'coconut' },
    { name: 'octopus', Art: Octopus, act: 'ink', sound: 'octopus' },
    { name: 'starfish', Art: Starfish, act: 'spin', sound: 'pop' },
  ],
  scenery: [
    { name: 'rocks', Art: Rocks, act: 'shake', sound: 'rock' },
    { name: 'reef', Art: Reef, act: 'rustle', sound: 'puddle' },
    { name: 'lighthouse', Art: Lighthouse, act: 'shake', sound: 'bell' },
  ],
  friends: ISLANDERS,
  stickers: {
    little: [
      { name: 'sailboat', Art: () => <g transform="translate(10 21) scale(.8)"><Boat facing="right" load={2} look={LOOKS[0]!} driver="little" /></g>, color: '#a9e8ff', sound: 'shipBell' },
      { name: 'monkey', Art: () => <Standing kind="monkey" />, color: '#c9f3a9', sound: 'happy' },
      { name: 'crab', Art: Crab, color: '#bdeeff', sound: 'crab' },
      { name: 'submarine', Art: Submarine, color: '#c3d9ff', sound: 'whoosh' },
      { name: 'parrot', Art: () => <Standing kind="parrot" small />, color: '#a5f0e4', sound: 'happy' },
      { name: 'octopus', Art: Octopus, color: '#fff0b8', sound: 'octopus' },
      { name: 'turtle', Art: Turtle, color: '#ffd9a0', sound: 'turtle' },
      { name: 'dolphin', Art: Dolphin, color: '#e4d7ff', sound: 'puddle' },
      { name: 'penguin', Art: () => <Standing kind="penguin" />, color: '#ffd0dc', sound: 'happy' },
      { name: 'whale', Art: () => <Whale />, color: '#fff0a8', sound: 'win' },
    ],
    big: [
      { name: 'speedboat', Art: Speedboat, color: '#ffe3a8', sound: 'whoosh' },
      { name: 'shark', Art: () => <Shark />, color: '#ffe08a', sound: 'shark' },
      { name: 'seahorse', Art: Seahorse, color: '#a9e8ff', sound: 'pickup' },
      { name: 'pirate frog', Art: () => <Standing kind="frog" hat="pirate" />, color: '#ffd0dc', sound: 'happy' },
      { name: 'party shark', Art: () => <g transform="translate(6 15) scale(.85)"><Shark hat /></g>, color: '#c9f3a9', sound: 'shark' },
      { name: 'pirate ship', Art: () => <g transform="translate(6 12) scale(.88)"><PirateShip /></g>, color: '#a5f0e4', sound: 'shipBell' },
      { name: 'captain penguin', Art: () => <Standing kind="penguin" hat="captain" />, color: '#ffd9a0', sound: 'happy' },
      { name: 'narwhal', Art: () => <Whale horn />, color: '#e4d7ff', sound: 'gulp' },
      { name: 'viking parrot', Art: () => <Standing kind="parrot" hat="viking" />, color: '#c3d9ff', sound: 'happy' },
      { name: 'treasure', Art: Chest, color: '#fff0a8', sound: 'win' },
    ],
  },
  particles: { stream: 'petals', steam: false, trail: 'wake', bump: 'splash' },
  sounds: { step: 'sail', horn: 'shipBell', arrive: 'petals', link: 'gulp' },
  lines: { fetch: 'Get the flowers!', deliver: 'Take them to the island!', win: ['Hooray! You did it!', 'Great sailing!', 'The island is so happy!'], present: 'Wow! Look at your boat!' },
  Postcard: SeaPostcard,
  MapGround: SeaMap,
  roadsideGap: 0.66,
  roadside: [
    { Art: () => <g transform="translate(50 74)"><Islet s={1} /></g>, size: 1.15 }, { Art: Rocks, size: 0.85 }, { Art: Reef, size: 0.85 }, { Art: Dolphin, size: 0.8 },
    { Art: () => <g transform="translate(50 74)"><Islet s={0.85} /></g>, size: 1.1 }, { Art: Lighthouse, size: 1.1 }, { Art: Reef, size: 0.75 }, { Art: () => <Whale />, size: 1.05 },
  ],
  Page: SeaPage,
};

export const SeaDefs = () => (
  <>
    <linearGradient id="sea-water" x1="0" y1="0" x2="0.15" y2="1"><stop offset="0" stopColor="#4cc9ee" /><stop offset="0.5" stopColor="#22a2df" /><stop offset="1" stopColor="#1b86cd" /></linearGradient>
    <linearGradient id="sea-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#58bdf5" /><stop offset="0.7" stopColor="#c4ecff" /><stop offset="1" stopColor="#ffeccb" /></linearGradient>
    <linearGradient id="sea-deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4cc3ea" /><stop offset="1" stopColor="#1c5fae" /></linearGradient>
  </>
);
