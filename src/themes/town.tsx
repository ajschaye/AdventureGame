import { memo } from 'react';
import type { Level } from '../engine/types.ts';
import { decor, spots, type Ground } from '../view/ground.ts';
import type { Layout, Spot } from '../view/layout.ts';
import { outline } from '../view/outline.ts';
import { Cloud, fill, Flower, Friend, Star } from './common.tsx';
import {
  Ball, Barrier, Bush, Cone, Drop, DropPickup, FlowerBed, Goose, Grove, Hedge, Helmet, Home, Log, Orchard, Paws, Pine,
  Puddle, SchoolBlock, ShopBlock, Tree, Truck,
} from './townArt.tsx';
import type { Theme } from './types.ts';

const TownTerrain = memo(function TownTerrain({ level, layout, ground }: { level: Level; layout: Layout; ground: Ground }) {
  const isRoad = (c: number) => !level.blocked.includes(c) && !level.targets.includes(c);
  const roads = spots(level, layout, isRoad);
  const has = new Set(roads.map(({ x, y }) => `${x},${y}`));
  const at = (x: number, y: number) => has.has(`${x},${y}`);
  const plaza = (x: number, y: number) => at(x, y) && at(x + 1, y) && at(x, y + 1) && at(x + 1, y + 1);
  const targets = spots(level, layout, (c) => level.targets.includes(c));
  const { x0, y0, x1, y1, horizon } = ground;
  const land = horizon ?? y0;

  const dashes = roads
    .flatMap(({ x, y }) => [
      at(x + 1, y) && !plaza(x, y) && !plaza(x, y - 1) ? `M${x * 100 + 66} ${y * 100 + 50}h68` : '',
      at(x, y + 1) && !plaza(x, y) && !plaza(x - 1, y) ? `M${x * 100 + 50} ${y * 100 + 66}v68` : '',
    ])
    .join('');
  // Flower beds stand apart, so a wide square does not turn into rows of dots.
  const beds: Spot[] = [];
  for (const spot of roads) {
    if (plaza(spot.x, spot.y) && beds.every((b) => Math.max(Math.abs(b.x - spot.x), Math.abs(b.y - spot.y)) > 1)) beds.push(spot);
  }
  const drives = targets.flatMap(({ x, y }) =>
    [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(([dx, dy]) => at(x + dx!, y + dy!)).map(([dx, dy]) => `M${x * 100 + 50} ${y * 100 + 58}L${(x + dx!) * 100 + 50 - dx! * 36} ${(y + dy!) * 100 + 50 - dy! * 36}`),
  ).join('');

  return (
    <g>
      <rect x={x0} y={land} width={x1 - x0} height={y1 - land} fill="url(#town-grass)" />
      {decor(ground, { ...layout, cols: 0, rows: 0 }, 5).filter((d) => d.roll < 0.55).map((d) => (
        <ellipse key={`${d.x}`} cx={d.x} cy={d.y} rx={70 * d.scale} ry={34 * d.scale} fill={d.roll < 0.28 ? '#b8ef95' : '#5fc47c'} opacity={0.4} />
      ))}
      {horizon !== null && <TownSky x0={x0} x1={x1} top={y0} horizon={horizon} />}
      <path d={outline(roads, 0, 36)} fill="#3f9f63" opacity={0.55} transform="translate(0 7)" />
      <path d={outline(roads, 3, 36)} fill="#fff4dd" />
      <path d={drives} stroke="#fff4dd" strokeWidth={48} strokeLinecap="round" />
      <path d={drives} stroke="#e9d3ae" strokeWidth={34} strokeLinecap="round" />
      <path d={outline(roads, 11, 30)} fill="#626b8d" />
      <path d={outline(roads, 11, 30)} fill="#737da1" transform="translate(0 5)" clipPath="url(#town-road)" />
      <clipPath id="town-road"><path d={outline(roads, 11, 30)} /></clipPath>
      <path d={dashes} stroke="#ffe08a" strokeWidth={6} strokeDasharray="14 13" strokeLinecap="round" />
      {beds.map(({ x, y }) => (
        <g key={`${x},${y}`} transform={`translate(${x * 100 + 100} ${y * 100 + 100})`}>
          <circle r={27} fill="#fff4dd" /><circle r={22} fill="#6fcb74" />
          <Flower x={-8} y={-6} r={9} /><Flower x={9} y={-3} r={8} color="#fff" heart="#ffc23d" /><Flower x={0} y={10} r={8} color="#ffb52e" />
        </g>
      ))}
      <StartPad {...spots(level, layout, (c) => c === level.start)[0]!} />
      {decor(ground, layout, level.start * 31 + level.w + level.blocked.length).map((d) => (
        <g key={`${d.x},${d.y}`} transform={`translate(${d.x} ${d.y})`}><Outskirts roll={d.roll} s={d.scale} low={d.nearBoard} /></g>
      ))}
    </g>
  );
});

function StartPad({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x * 100 + 50} ${y * 100 + 50})`} opacity={0.9}>
      <circle r={35} fill="none" stroke="#fff" strokeWidth={4} strokeDasharray="11 9" strokeLinecap="round" opacity={0.75} />
    </g>
  );
}

function Outskirts({ roll, s, low }: { roll: number; s: number; low: boolean }) {
  if (low) return roll < 0.5 ? <Bush x={0} y={0} s={s} berries={roll < 0.25} /> : <g><Flower x={-14} y={0} r={8} color="#fff" heart="#ffc23d" /><Flower x={8} y={6} r={9} color="#ff8fb3" /></g>;
  if (roll < 0.26) return <Tree x={0} y={0} s={s * 1.25} />;
  if (roll < 0.48) return <g><Tree x={-18} y={-8} s={s} tone="treeB" /><Bush x={22} y={4} s={s * 0.8} /></g>;
  if (roll < 0.68) return <g><Pine x={-15} y={0} s={s * 1.1} /><Pine x={18} y={8} s={s * 0.85} /></g>;
  if (roll < 0.82) return <Bush x={0} y={0} s={s * 1.1} />;
  if (roll < 0.92) return <g><Flower x={-18} y={-4} r={9} color="#fff" heart="#ffc23d" /><Flower x={4} y={6} r={10} color="#ff8fb3" /><Flower x={20} y={-10} r={8} color="#ffd257" heart="#fff" /></g>;
  return <g transform={`scale(${0.7 * s}) translate(-50 -80)`}><Cottage hue={Math.floor(roll * 1000) % 3} /></g>;
}

function Cottage({ hue }: { hue: number }) {
  const [wall, roof] = ([['wallA', '#f07a63'], ['wallC', '#6c7be0'], ['wallB', '#3fb08f']] as const)[hue]!;
  return (
    <g>
      <ellipse cx={50} cy={82} rx={46} ry={8} fill="#16305a" opacity={0.15} />
      <rect x={14} y={28} width={72} height={54} rx={6} fill={fill(wall)} />
      <path d="M50 -12q4 0 7 3l36 34q6 8 -3 8H10q-9 0 -3 -8l36 -34q3 -3 7 -3z" fill={roof} />
      <rect x={24} y={42} width={17} height={17} rx={5} fill="#8fd2f2" stroke="#fff" strokeWidth={3} />
      <path d="M54 82V60q0 -8 10 -8t10 8v22z" fill="#8a5a8f" />
    </g>
  );
}

/** Sky, sun, a far-off city and hills, drawn above the land. */
function TownSky({ x0, x1, top, horizon }: { x0: number; x1: number; top: number; horizon: number }) {
  const w = x1 - x0;
  const towers = Array.from({ length: Math.ceil(w / 46) + 1 }, (_, i) => ({ x: x0 + i * 46 - 12, h: 34 + ((i * 53) % 61), tone: i % 3 }));
  return (
    <g>
      <rect x={x0} y={top} width={w} height={horizon - top + 2} fill="url(#town-sky)" />
      <g transform={`translate(${x0 + w * 0.66} ${Math.max(top + 74, horizon - 120)})`}>
        <circle r={62} fill="#fff6c9" opacity={0.35} /><circle r={44} fill="#fff1a8" opacity={0.6} /><circle r={31} fill="#ffd75e" />
      </g>
      <g opacity={0.55}>
        {towers.map(({ x, h, tone }) => (
          <g key={x}>
            <rect x={x} y={horizon - 18 - h} width={40} height={h + 20} rx={6} fill={['#a9c9f2', '#bdb8f0', '#9fd6ee'][tone]} />
            <path d={`M${x + 10} ${horizon - 6 - h}h6m8 0h6m-20 14h6m8 0h6`} stroke="#fff" strokeWidth={6} opacity={0.6} />
          </g>
        ))}
      </g>
      <path d={hills(x0, x1, horizon - 26, 130, 26)} fill="#8fdc9a" />
      <path d={hills(x0 - 60, x1, horizon - 8, 170, 22)} fill="#74cf7d" />
    </g>
  );
}

export function hills(x0: number, x1: number, y: number, wide: number, tall: number): string {
  let d = `M${x0} ${y + 60}V${y}`;
  for (let x = x0, i = 0; x < x1; x += wide, i++) d += `q${wide / 2} ${-tall * (i % 2 ? 1.6 : 0.8)} ${wide} 0`;
  return `${d}V${y + 60}Z`;
}

const TownWeather = () => (
  <>
    <svg className="drift" viewBox="0 0 300 100" aria-hidden><path d="M30 60q0 -26 34 -26q14 -26 50 -16q44 -18 66 14q46 -4 50 26q-4 24 -60 20h-96q-42 2 -44 -18z" fill="#1d4d57" opacity={0.09} /></svg>
    <svg className="drift second" viewBox="0 0 300 100" aria-hidden><path d="M30 60q0 -26 34 -26q14 -26 50 -16q44 -18 66 14q46 -4 50 26q-4 24 -60 20h-96q-42 2 -44 -18z" fill="#1d4d57" opacity={0.07} /></svg>
  </>
);

export function StarButton({ pressed, color }: { pressed: boolean; color: 'red' | 'pink' }) {
  return (
    <g>
      <ellipse cx={50} cy={60} rx={38} ry={27} fill="#39406b" opacity={0.35} />
      <ellipse cx={50} cy={56} rx={37} ry={26} fill={fill('steel')} />
      <g className="plate" style={{ transform: `translateY(${pressed ? 5 : 0}px)` }}>
        <ellipse cx={50} cy={54} rx={29} ry={20} fill={pressed ? '#1c9a53' : color === 'red' ? '#c23148' : '#c9457a'} />
        {!pressed && <rect x={21} y={44} width={58} height={11} fill={color === 'red' ? '#c23148' : '#c9457a'} />}
        <ellipse cx={50} cy={pressed ? 52 : 43} rx={29} ry={20} fill={fill(pressed ? 'green' : color)} />
        <g transform={`translate(50 ${pressed ? 52 : 43}) scale(1 .7)`}><Star x={0} y={1} r={13} color="#fff6c2" /></g>
      </g>
    </g>
  );
}

const TownPostcard = () => (
  <g>
    <rect x={0} y={0} width={400} height={300} fill="url(#town-sky)" />
    <circle cx={176} cy={84} r={46} fill="#fff6c9" opacity={0.45} /><circle cx={176} cy={84} r={29} fill="#ffd75e" />
    <g className="cloud-a"><Cloud x={90} y={58} s={0.95} /></g>
    <g className="cloud-b"><Cloud x={226} y={38} s={0.6} o={0.9} /></g>
    <path d={hills(-40, 440, 178, 160, 62)} fill="#a4e5a4" transform="translate(0 -8)" />
    <g transform="translate(14 72) scale(.6)"><ShopBlock /></g>
    <Pine x={352} y={174} s={1.1} /><Tree x={384} y={184} s={1.1} />
    <path d="M0 176q110 -22 210 -4t190 -8v136H0z" fill="#7dd67f" />
    <g transform="translate(212 84) scale(1.28)"><Home look="waiting" variant={1} /></g>
    <Bush x={196} y={196} s={0.7} /><Bush x={362} y={204} s={0.9} />
    <path d="M-10 210q110 -16 210 -6t210 -6v110H-10z" fill="#fff4dd" /><path d="M-10 218q110 -16 210 -6t210 -6v100H-10z" fill="#737da1" />
    <path d="M-10 258q110 -16 210 -6t210 -6" stroke="#ffe08a" strokeWidth={6} strokeDasharray="22 18" strokeLinecap="round" fill="none" className="road-dash" />
    <g transform="translate(62 118) scale(1.32)" className="postcard-vehicle"><Truck facing="right" load={3} /></g>
  </g>
);

const TownTrailScene = () => (
  <g>
    <rect width={400} height={400} fill="url(#town-grass)" />
    <rect width={400} height={74} fill="url(#town-sky)" />
    <path d={hills(-20, 420, 72, 100, 22)} fill="#8fdc9a" />
    <path d="M0 76h400v324H0z" fill="url(#town-grass)" />
    {Array.from({ length: 16 }, (_, i) => <ellipse key={i} cx={(i * 97) % 400} cy={110 + ((i * 71) % 290)} rx={34} ry={13} fill={i % 2 ? '#b8ef95' : '#5fc47c'} opacity={0.42} />)}
  </g>
);

export const town: Theme = {
  id: 'town',
  name: 'Fire Town',
  Terrain: TownTerrain,
  Weather: TownWeather,
  Vehicle: Truck,
  Target: Home,
  Pickup: DropPickup,
  PowerIcon: Drop,
  Gate: Barrier,
  Button: ({ pressed }) => <StarButton pressed={pressed} color="red" />,
  LaneMark: Paws,
  patrol: { name: 'goose', Art: () => <Goose hat />, act: 'flap', sound: 'honk' },
  big: [
    { name: 'shops', Art: ShopBlock, act: 'shake', sound: 'house' },
    { name: 'school', Art: SchoolBlock, act: 'shake', sound: 'bell' },
  ],
  obstacles: [
    { name: 'goose', Art: () => <Goose />, act: 'flap', sound: 'honk' },
    { name: 'cone', Art: Cone, act: 'wobble', sound: 'cone' },
    { name: 'puddle', Art: Puddle, act: 'splash', sound: 'puddle' },
    { name: 'log', Art: Log, act: 'rustle', sound: 'thud' },
    { name: 'ball', Art: Ball, act: 'bounce', sound: 'ball' },
  ],
  scenery: [
    { name: 'grove', Art: Grove, act: 'rustle', sound: 'rustle' },
    { name: 'flowers', Art: FlowerBed, act: 'rustle', sound: 'rustle' },
    { name: 'orchard', Art: Orchard, act: 'rustle', sound: 'rustle' },
    { name: 'hedge', Art: Hedge, act: 'rustle', sound: 'rustle' },
  ],
  friends: ['cat', 'dog', 'bunny', 'bear'],
  stickers: [
    { name: 'fire truck', Art: () => <Truck facing="right" load={3} />, color: '#ffe08a', sound: 'siren' },
    { name: 'water drop', Art: Drop, color: '#d8f1ff', sound: 'pickup' },
    { name: 'cone', Art: Cone, color: '#c9f0ff', sound: 'cone' },
    { name: 'goose', Art: () => <Goose />, color: '#9be0a5', sound: 'honk' },
    { name: 'ball', Art: Ball, color: '#e4d7ff', sound: 'ball' },
    { name: 'house', Art: () => <g transform="translate(9 17) scale(.8)"><Home look="done" variant={0} /></g>, color: '#aee3ff', sound: 'happy' },
    { name: 'puddle', Art: Puddle, color: '#c9f3a9', sound: 'puddle' },
    { name: 'puppy', Art: () => <g transform="translate(47 90) scale(1.05)"><Friend kind="dog" /></g>, color: '#ffd0dc', sound: 'happy' },
    { name: 'party goose', Art: () => <g transform="translate(6 15) scale(.85)"><Goose hat /></g>, color: '#ffd9a0', sound: 'honk' },
    { name: 'fire helmet', Art: Helmet, color: '#fff0a8', sound: 'win' },
  ],
  particles: { stream: 'water', steam: true, trail: 'dust', bump: 'dust' },
  sounds: { step: 'drive', horn: 'siren', arrive: 'spray' },
  lines: { fetch: 'Get the water!', deliver: 'Put out the fire!', win: ['Hooray! You did it!', 'Great driving!', 'You saved the day!'] },
  Postcard: TownPostcard,
  TrailScene: TownTrailScene,
};

/** Paints that this world's scenery shares. */
export const TownDefs = () => (
  <>
    <linearGradient id="town-grass" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stopColor="#a5e88a" /><stop offset="1" stopColor="#63c97b" /></linearGradient>
    <linearGradient id="town-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5cc3f7" /><stop offset="1" stopColor="#d4f3ff" /></linearGradient>
  </>
);
