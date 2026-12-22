import { memo, type ReactNode } from 'react';
import type { Level } from '../engine/types.ts';
import { decor, spots, type Ground } from '../view/ground.ts';
import type { Layout } from '../view/layout.ts';
import { outline } from '../view/outline.ts';
import { Cloud, fill, Flower, Friend, Palm } from './common.tsx';
import { Bloom, BloomPickup, Boat, Chest, Clam, Coconut, Dolphin, Isle, Lighthouse, Reef, Rocks, Rope, Shark, Starfish, Wakes } from './seaArt.tsx';
import { hills, StarButton } from './town.tsx';
import type { Theme } from './types.ts';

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
    </g>
  );
});

function Shallows({ roll, s, low }: { roll: number; s: number; low: boolean }) {
  const cell = (art: ReactNode, k = 0.9) => <g transform={`scale(${k * s}) translate(-50 -78)`}>{art}</g>;
  if (low) return roll < 0.5 ? <Islet s={s * 0.8} bare /> : <g opacity={0.8}><Coral s={s} /></g>;
  if (roll < 0.34) return <Islet s={s * 1.15} />;
  if (roll < 0.5) return cell(<Rocks />);
  if (roll < 0.68) return cell(<Reef />);
  if (roll < 0.73) return cell(<Lighthouse />);
  if (roll < 0.9) return <Coral s={s} />;
  return null;
}

const Coral = ({ s }: { s: number }) => (
  <g transform={`scale(${s})`} strokeLinecap="round" fill="none" strokeWidth={8} opacity={0.75}>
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

const SeaPostcard = () => (
  <g>
    <rect width={400} height={300} fill="url(#sea-sky)" />
    <circle cx={206} cy={104} r={62} fill="#fff3c4" opacity={0.45} /><circle cx={206} cy={104} r={40} fill="#ffd257" />
    <g className="cloud-a"><Cloud x={100} y={48} s={0.85} /></g>
    <g className="cloud-b"><Cloud x={236} y={34} s={0.55} o={0.9} /></g>
    <rect y={134} width={400} height={170} fill="url(#sea-water)" />
    <path d="M164 142h88M182 153h54" stroke="#ffeaa0" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
    <g transform="translate(236 92) scale(1.12)"><Isle look="done" variant={1} /></g>
    <g transform="translate(196 170) scale(.56)"><Dolphin /></g>
    <path className="swell" d={swell(178)} fill="#2fb4e6" opacity={0.75} />
    <g transform="translate(56 106) scale(1.34)" className="postcard-vehicle"><Boat facing="right" load={3} /></g>
    <path className="swell late" d={swell(226)} fill="#1f98d8" />
    <path className="swell" d={swell(256)} fill="#1784c7" />
  </g>
);

const swell = (y: number) => `M-60 ${y}${'q20 -12 40 0t40 0'.repeat(7)}V340H-60z`;

const SeaTrailScene = () => (
  <g>
    <rect width={400} height={400} fill="url(#sea-water)" />
    <rect width={400} height={64} fill="url(#sea-sky)" />
    <path d={hills(20, 160, 74, 70, 26)} fill="#8fc4e8" /><rect y={64} width={400} height={336} fill="url(#sea-water)" />
    {Array.from({ length: 14 }, (_, i) => <ellipse key={i} cx={(i * 113) % 400} cy={96 + ((i * 67) % 300)} rx={38} ry={13} fill="#7fe5e6" opacity={0.38} />)}
    <g stroke="#fff" strokeWidth={2.500} strokeLinecap="round" fill="none" opacity={0.5}>
      {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${(i * 83) % 390} ${88 + ((i * 59) % 304)}q5 -4 10 0t10 0`} />)}
    </g>
  </g>
);

export const sea: Theme = {
  id: 'sea',
  name: 'Island Sea',
  Terrain: SeaTerrain,
  Weather: SeaWeather,
  Vehicle: Boat,
  Target: Isle,
  Pickup: BloomPickup,
  PowerIcon: Bloom,
  Gate: Rope,
  Button: ({ pressed }) => <StarButton pressed={pressed} color="pink" />,
  LaneMark: Wakes,
  patrol: { name: 'shark', Art: () => <Shark hat />, act: 'grin', sound: 'shark' },
  big: [{ name: 'clam', Art: Clam, act: 'snap', sound: 'clam' }],
  obstacles: [
    { name: 'shark', Art: () => <Shark />, act: 'grin', sound: 'shark' },
    { name: 'coconut', Art: Coconut, act: 'bonk', sound: 'coconut' },
  ],
  scenery: [
    { name: 'rocks', Art: Rocks, act: 'shake', sound: 'rock' },
    { name: 'reef', Art: Reef, act: 'rustle', sound: 'puddle' },
    { name: 'lighthouse', Art: Lighthouse, act: 'wobble', sound: 'bell' },
    { name: 'starfish', Art: Starfish, act: 'bounce', sound: 'pop' },
  ],
  friends: ['monkey', 'parrot', 'turtle', 'crab'],
  stickers: [
    { name: 'sailboat', Art: () => <g transform="translate(10 21) scale(.8)"><Boat facing="right" load={2} /></g>, color: '#a9e8ff', sound: 'shipBell' },
    { name: 'flower', Art: Bloom, color: '#c9f3a9', sound: 'pickup' },
    { name: 'coconut', Art: () => <g transform="translate(8 14) scale(.86)"><Coconut /></g>, color: '#bdeeff', sound: 'coconut' },
    { name: 'shark', Art: () => <Shark />, color: '#ffe08a', sound: 'shark' },
    { name: 'starfish', Art: Starfish, color: '#a5f0e4', sound: 'pop' },
    { name: 'island', Art: () => <g transform="translate(12 24) scale(.76)"><Isle look="done" variant={0} /></g>, color: '#8fdcf7', sound: 'happy' },
    { name: 'clam', Art: () => <g transform="scale(.5)"><Clam /></g>, color: '#ffd0dc', sound: 'clam' },
    { name: 'turtle', Art: () => <g transform="translate(47 88) scale(1.15)"><Friend kind="turtle" /></g>, color: '#ffd9a0', sound: 'happy' },
    { name: 'dolphin', Art: Dolphin, color: '#e4d7ff', sound: 'puddle' },
    { name: 'treasure', Art: Chest, color: '#fff0a8', sound: 'win' },
  ],
  particles: { stream: 'petals', steam: false, trail: 'wake', bump: 'splash' },
  sounds: { step: 'sail', horn: 'shipBell', arrive: 'petals' },
  lines: { fetch: 'Get the flowers!', deliver: 'Take them to the island!', win: ['Hooray! You did it!', 'Great sailing!', 'The island is so happy!'] },
  Postcard: SeaPostcard,
  TrailScene: SeaTrailScene,
};

export const SeaDefs = () => (
  <>
    <linearGradient id="sea-water" x1="0" y1="0" x2="0.15" y2="1"><stop offset="0" stopColor="#4cc9ee" /><stop offset="0.5" stopColor="#22a2df" /><stop offset="1" stopColor="#1b86cd" /></linearGradient>
    <linearGradient id="sea-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#58bdf5" /><stop offset="0.7" stopColor="#c4ecff" /><stop offset="1" stopColor="#ffeccb" /></linearGradient>
  </>
);
