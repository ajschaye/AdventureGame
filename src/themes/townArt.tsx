import type { ReactNode } from 'react';
import type { Dir } from '../engine/types.ts';
import { Eyes, fill, Flower, Friend, FRIENDS, Shadow, Smile } from './common.tsx';
import type { TargetLook } from './types.ts';

function Wheel({ x, y = 74, r = 11 }: { x: number; y?: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#363b5c" />
      <circle cx={x} cy={y} r={r * 0.52} fill="#eef2ff" />
      <circle cx={x} cy={y} r={r * 0.2} fill="#9aa6c8" />
    </g>
  );
}

const Beacon = ({ x, y }: { x: number; y: number }) => (
  <g>
    <path d={`M${x - 6} ${y}v-5a6 6 0 0 1 12 0v5z`} fill="#4db8ff" />
    <path className="glow" d={`M${x - 6} ${y}v-5a6 6 0 0 1 12 0v5z`} fill="#d8f4ff" />
  </g>
);

/** The water tank shows how much the truck carries. */
function Tank({ x, y, load }: { x: number; y: number; load: number }) {
  const full = Math.min(1, load / 3);
  return (
    <g>
      <rect x={x} y={y} width={30} height={16} rx={8} fill="#7d1a30" opacity={0.55} />
      <rect className="tank" x={x + 2} y={y + 2} width={26} height={12} rx={6} fill={fill('blue')} style={{ transform: `scaleX(${full})`, transformOrigin: `${x + 2}px 0` }} />
      <rect x={x + 5} y={y + 4} width={14} height={2.6} rx={1.3} fill="#fff" opacity={0.55} />
    </g>
  );
}

function TruckSide({ load }: { load: number }) {
  return (
    <g>
      <Shadow y={83} rx={44} ry={8} />
      <g className="chassis">
        <path d="M5 72V44q0 -7 7 -7h46V26q0 -9 9 -9h11q8 0 11 7l7 17q2 4 2 9v22z" fill={fill('red')} />
        <path d="M5 60h93v12H5z" fill="#fff6ea" />
        <path d="M5 60h93v3H5z" fill="#ffd257" />
        <path d="M63 41V30q0 -6 6 -6h8q6 0 8 5l5 12z" fill={fill('glass')} />
        <Eyes x={77} y={35} r={6.2} gap={13} look={[0.7, 0.1]} />
        <Smile x={88} y={51} w={9} />
        <Tank x={16} y={42} load={load} />
        <g transform="rotate(-4 34 30)">
          <path d="M4 26h54M4 34h54" stroke="#f7f9ff" strokeWidth={3.6} strokeLinecap="round" />
          <path d="M11 26v8M20 26v8M29 26v8M38 26v8M47 26v8" stroke="#ccd6ee" strokeWidth={3} />
        </g>
        <Beacon x={72} y={17} />
        <rect x={93} y={64} width={8} height={9} rx={4} fill={fill('yellow')} />
        <circle cx={96} cy={55} r={3.6} fill="#fff3b0" />
        <path d="M10 41h36" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.35} />
      </g>
      <Wheel x={26} />
      <Wheel x={76} />
    </g>
  );
}

function TruckFront({ load }: { load: number }) {
  return (
    <g>
      <Shadow y={85} rx={33} ry={8} />
      <rect x={18} y={64} width={13} height={21} rx={6} fill="#363b5c" />
      <rect x={69} y={64} width={13} height={21} rx={6} fill="#363b5c" />
      <g className="chassis">
        <path d="M27 14h46" stroke="#f7f9ff" strokeWidth={5} strokeLinecap="round" />
        <rect x={17} y={17} width={66} height={61} rx={15} fill={fill('red')} />
        <rect x={24} y={25} width={52} height={27} rx={10} fill={fill('glass')} />
        <Eyes x={50} y={39} r={8.6} gap={23} look={[0, 0.5]} />
        <rect x={17} y={62} width={66} height={12} rx={6} fill="#fff6ea" />
        <circle cx={27} cy={60} r={6.4} fill="#fff3b0" stroke="#ffc23d" strokeWidth={2.4} />
        <circle cx={73} cy={60} r={6.4} fill="#fff3b0" stroke="#ffc23d" strokeWidth={2.4} />
        <Smile x={50} y={58} w={16} />
        {load > 0 && <path d="M50 65q6 7 0 9q-6 -2 0 -9z" fill="#36a6f5" />}
        <Beacon x={33} y={18} />
        <Beacon x={67} y={18} />
      </g>
    </g>
  );
}

function TruckBack({ load }: { load: number }) {
  return (
    <g>
      <Shadow y={85} rx={33} ry={8} />
      <rect x={18} y={64} width={13} height={21} rx={6} fill="#363b5c" />
      <rect x={69} y={64} width={13} height={21} rx={6} fill="#363b5c" />
      <g className="chassis">
        <Beacon x={33} y={15} />
        <Beacon x={67} y={15} />
        <rect x={17} y={14} width={66} height={64} rx={13} fill={fill('red')} />
        <path d="M26 20h48q4 0 4 4v3H22v-3q0 -4 4 -4z" fill="#ff9d8f" opacity={0.6} />
        <path d="M37 6v50M63 6v50" stroke="#f7f9ff" strokeWidth={4.4} strokeLinecap="round" />
        <path d="M37 14h26M37 24h26M37 34h26M37 44h26" stroke="#ccd6ee" strokeWidth={4} />
        <rect x={17} y={60} width={66} height={13} rx={6} fill="#fff6ea" />
        <Tank x={35} y={58.5} load={load} />
        <circle cx={25} cy={66} r={4.4} fill="#ff4f5e" />
        <circle cx={75} cy={66} r={4.4} fill="#ff4f5e" />
      </g>
    </g>
  );
}

export function Truck({ facing, load }: { facing: Dir; load: number }) {
  if (facing === 'up') return <TruckBack load={load} />;
  if (facing === 'down') return <TruckFront load={load} />;
  return <g transform={facing === 'left' ? 'matrix(-1 0 0 1 100 0)' : undefined}><TruckSide load={load} /></g>;
}

const HOUSES = [
  { wall: 'wallA', roof: ['#ff8a6b', '#e2545a'], door: '#3f8fe0' },
  { wall: 'wallC', roof: ['#7d8cf0', '#5a63c9'], door: '#ff8a5c' },
  { wall: 'wallB', roof: ['#4fc7a4', '#2b9a86'], door: '#8a63dd' },
  { wall: 'wallD', roof: ['#ffb84d', '#ee8a35'], door: '#e8506a' },
] as const;

/** A house with a face: worried while it burns, smiling once it is safe. */
export function Home({ look, variant }: { look: TargetLook; variant: number }) {
  const house = HOUSES[variant % HOUSES.length]!;
  const safe = look === 'done';
  return (
    <g>
      <Shadow y={84} rx={44} ry={9} />
      <rect x={12} y={24} width={76} height={60} rx={6} fill={fill(house.wall)} />
      <rect x={66} y={-14} width={12} height={26} rx={3} fill="#c9705f" />
      <path d="M50 -20q4 0 7 3l38 37q6 7 -3 8H8q-9 -1 -3 -8l38 -37q3 -3 7 -3z" fill={house.roof[0]} />
      <path d="M5 22q0 6 5 6h80q5 0 5 -6l-3 -4q-42 8 -84 0z" fill={house.roof[1]} />
      <path d="M22 14l24 -24" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.35} />
      {[31, 69].map((x) => (
        <g key={x}>
          <rect x={x - 11} y={33} width={22} height={20} rx={7} fill={safe ? '#fff3b8' : '#5b4a6e'} stroke="#fff" strokeWidth={3.4} />
        </g>
      ))}
      <Eyes x={50} y={43} r={6.6} gap={38} mood={safe ? 'happy' : 'worried'} />
      <path d="M37 84V68q0 -11 13 -11t13 11v16z" fill={safe ? '#6b3b32' : house.door} />
      {safe ? (
        <g transform="translate(50 86) scale(.62)"><g className="pop-in"><Friend kind={FRIENDS[variant % 4]!} /></g></g>
      ) : (
        <circle cx={58} cy={73} r={2.4} fill="#ffe27a" />
      )}
      {safe && (
        <g className="pop-in">
          <Flower x={18} y={78} r={9} />
          <Flower x={82} y={79} r={9} color="#ffb52e" heart="#fff" />
          <Flower x={27} y={84} r={6} color="#a98bff" />
        </g>
      )}
      {!safe && (
        <g className="fire">
          <Flame x={28} y={20} s={0.95} />
          <Flame x={73} y={22} s={0.85} late />
          <Flame x={50} y={2} s={1.25} late />
          <Flame x={86} y={62} s={0.55} />
          <Flame x={14} y={66} s={0.5} late />
        </g>
      )}
    </g>
  );
}

export function Flame({ x, y, s, late = false }: { x: number; y: number; s: number; late?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={late ? 'flame late' : 'flame'}>
        <path d="M0 12C-20 12 -23 -6 -14 -18Q-12 -10 -7 -11Q-9 -30 4 -42Q3 -28 12 -21Q14 -25 14 -29C24 -14 21 12 0 12z" fill={fill('flameOut')} />
        <path d="M0 11C-11 11 -12 0 -6 -8Q-4 -4 -1 -5Q-2 -14 3 -21Q4 -12 8 -8C13 0 10 11 0 11z" fill={fill('flameIn')} />
      </g>
    </g>
  );
}

export const Drop = () => (
  <g>
    <path d="M50 8Q80 42 76 60A26 26 0 0 1 24 60Q20 42 50 8z" fill={fill('drop')} stroke="#fff" strokeWidth={5} strokeLinejoin="round" />
    <path d="M34 56q0 12 10 17" stroke="#fff" strokeWidth={5.5} strokeLinecap="round" fill="none" opacity={0.85} />
  </g>
);

export const DropPickup = () => (
  <g>
    <Shadow y={82} rx={22} ry={6} o={0.3} />
    <g className="bob">
      <g transform="translate(9 0) scale(.82)">
        <Drop />
        <Eyes x={52} y={50} r={5.4} gap={17} />
        <Smile x={52} y={60} w={9} />
      </g>
    </g>
  </g>
);

/**
 * Two posts, two arms that swing open, and a lock with a face. Upright means the way through runs across the screen,
 * so the arms stand from top to bottom to bar it.
 */
export function GateFrame({ upright, post, arm }: { upright: boolean; post: ReactNode; arm: ReactNode }) {
  const posts = upright ? [[50, 16], [50, 100]] : [[6, 76], [94, 76]];
  return (
    <g>
      {posts.map(([x, y], i) => (upright && i === 1 ? null : <g key={i} transform={`translate(${x} ${y})`}>{post}</g>))}
      <g transform={upright ? 'rotate(90 50 50)' : undefined}>
        {[0, 1].map((side) => (
          <g key={side} className={side ? 'arm right' : 'arm'}>
            <g transform={side ? 'matrix(-1 0 0 1 100 0)' : undefined}>{arm}</g>
          </g>
        ))}
      </g>
      <g className="lock">
        <circle cx={50} cy={50} r={16} fill={fill('yellow')} stroke="#fff" strokeWidth={4} />
        <Eyes x={50} y={48} r={4.2} gap={12} />
        <path d="M45 57h10" stroke="#2c2f52" strokeWidth={2.6} strokeLinecap="round" />
      </g>
      {upright && <g transform={`translate(${posts[1]!.join(' ')})`}>{post}</g>}
    </g>
  );
}

export const Barrier = ({ upright }: { upright: boolean }) => (
  <GateFrame
    upright={upright}
    post={<>
      <ellipse cy={7} rx={13} ry={5} fill="#16305a" opacity={0.2} />
      <rect x={-7} y={-46} width={14} height={54} rx={6} fill={fill('steel')} />
      <circle cy={-48} r={9} fill="#ff5364" /><circle className="glow" cy={-48} r={9} fill="#ffd0c2" />
    </>}
    arm={<>
      <rect x={6} y={42} width={45} height={16} rx={7} fill="#fffaf2" />
      <path d="M15 42h9l-6 16h-9zM33 42h9l-6 16h-9z" fill="#ff5a63" />
    </>}
  />
);

export const Puddle = () => (
  <g>
    <path d="M12 66q-4 -16 14 -18q6 -15 25 -11q20 -8 29 9q16 5 10 20q-3 15 -24 13q-16 9 -31 1q-20 1 -23 -14z" fill="#4aa862" opacity={0.5} />
    <path d="M17 64q-3 -12 12 -14q6 -12 22 -8q17 -7 25 7q13 4 8 16q-3 12 -20 10q-14 8 -27 1q-17 1 -20 -12z" fill={fill('water')} />
    <path d="M28 55q8 -8 20 -6" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" fill="none" opacity={0.85} />
    <Eyes x={52} y={60} r={5} gap={17} />
    <Smile x={52} y={68} w={9} />
    <g className="drops" fill="#5cc6f8">
      <path d="M24 44q5 7 0 10q-5 -3 0 -10z" /><path d="M50 32q6 8 0 12q-6 -4 0 -12z" /><path d="M77 42q5 7 0 10q-5 -3 0 -10z" />
    </g>
  </g>
);

export const Log = () => (
  <g>
    <Shadow y={77} rx={42} ry={9} />
    <path d="M70 47q12 -8 10 -26" stroke="#94603f" strokeWidth={8} strokeLinecap="round" fill="none" />
    <circle cx={80} cy={20} r={13} fill={fill('treeA')} /><circle cx={91} cy={29} r={9} fill={fill('treeB')} />
    <rect x={9} y={43} width={80} height={33} rx={16} fill={fill('bark')} />
    <path d="M38 51h28M46 66h32" stroke="#7a4a2e" strokeWidth={3.2} strokeLinecap="round" opacity={0.6} />
    <ellipse cx={22} cy={59.5} rx={14} ry={16.5} fill="#f4d3a4" />
    <ellipse cx={22} cy={59.5} rx={8.5} ry={10.5} fill="none" stroke="#d59f6b" strokeWidth={2.6} />
    <Eyes x={56} y={55} r={5.2} gap={16} />
    <Smile x={56} y={64} w={8} />
    <g transform="translate(76 45)"><path d="M-3 0h7v-9h-7z" fill="#fff2dc" /><path d="M-10 -8q1 -12 11 -12t11 12z" fill="#ff6b6b" /><circle cx={-3} cy={-13} r={2} fill="#fff" /><circle cx={5} cy={-12} r={2} fill="#fff" /></g>
  </g>
);

export const Cone = () => (
  <g>
    <Shadow y={81} rx={36} ry={9} />
    <rect x={18} y={70} width={64} height={12} rx={6} fill="#e0602c" />
    <path d="M43 12q7 -6 14 0l16 60H27z" fill={fill('orange')} />
    <path d="M37.500 34h25l4 15h-33z" fill="#fff8ee" />
    <path d="M45 16l-11 46" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" opacity={0.4} />
    <Eyes x={50} y={41} r={5.6} gap={15} />
    <Smile x={50} y={57} w={11} open />
  </g>
);

export const Ball = () => (
  <g>
    <Shadow y={81} rx={27} ry={8} />
    <g className="ball">
      <circle cx={50} cy={49} r={31} fill={fill('ball')} />
      <path d="M50 18Q30 46 44 79Q18 72 19 47Q23 22 50 18z" fill="#ff6b7a" opacity={0.92} />
      <path d="M50 18Q74 40 66 75Q82 64 81 46Q76 21 50 18z" fill="#47b7f5" opacity={0.92} />
      <ellipse cx={39} cy={31} rx={9} ry={5} fill="#fff" opacity={0.55} transform="rotate(-30 39 31)" />
      <Eyes x={52} y={46} r={6} gap={17} />
      <Smile x={52} y={57} w={10} />
    </g>
  </g>
);

export function Goose({ hat = false }: { hat?: boolean }) {
  return (
    <g>
      <Shadow y={84} rx={31} ry={7} />
      <path d="M42 74v9h-7M57 74v9h-7" stroke="#ff9c33" strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M12 45q16 6 24 4L62 50q0 -18 -2 -27a15 15 0 0 1 29 -2q2 13 -4 27q-2 28 -35 28Q14 76 12 45z" fill={fill('goose')} />
      <g className="wing"><path d="M22 54q14 -8 32 -1q2 17 -12 18q-14 0 -20 -17z" fill="#e2e9fa" /><path d="M29 59q9 2 18 -1" stroke="#c3cfe8" strokeWidth={2.6} strokeLinecap="round" fill="none" /></g>
      <path className="beak" d="M86 20q14 0 14 6q-4 5 -14 4z" fill="#ff9c33" />
      <Eyes x={76} y={18} r={5} gap={12} look={[0.5, 0]} />
      <circle cx={70} cy={28} r={3.4} fill="#ffb1c4" opacity={0.8} />
      {hat ? <PartyHat x={73} y={7} /> : <path d="M62 38q12 7 25 1l1 7q-13 6 -26 0z" fill="#ff6f8f" />}
    </g>
  );
}

export const PartyHat = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y}) rotate(-8)`}>
    <path d="M-13 3L0 -29L13 3q-13 5 -26 0z" fill="#8b63e8" />
    <path d="M-9 -7l14 -8M-4 -19l6 -3M-11 1l21 -8" stroke="#ffe27a" strokeWidth={3.6} strokeLinecap="round" />
    <circle cx={0} cy={-30} r={5.4} fill="#ff6fa3" />
  </g>
);

export function Tree({ x, y, s = 1, tone = 'treeA' }: { x: number; y: number; s?: number; tone?: 'treeA' | 'treeB' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={3} cy={2} rx={24} ry={7} fill="#16305a" opacity={0.16} />
      <path d="M-5 2q2 -14 0 -26h10q-2 12 1 26z" fill={fill('bark')} />
      <g className="crown">
        <circle cx={-14} cy={-32} r={17} fill={fill(tone)} />
        <circle cx={15} cy={-31} r={16} fill={fill(tone)} />
        <circle cx={0} cy={-49} r={22} fill={fill(tone)} />
        <circle cx={0} cy={-34} r={18} fill={fill(tone)} />
      </g>
    </g>
  );
}

export function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={3} cy={2} rx={20} ry={6} fill="#16305a" opacity={0.16} />
      <rect x={-4} y={-14} width={8} height={16} rx={3} fill="#94603f" />
      <g className="crown">
        <path d="M0 -40q3 0 5 3l17 24q3 6 -4 6h-36q-7 0 -4 -6l17 -24q2 -3 5 -3z" fill="#2c9b77" />
        <path d="M0 -58q3 0 5 3l14 21q3 6 -4 6h-30q-7 0 -4 -6l14 -21q2 -3 5 -3z" fill="#3cb487" />
        <path d="M0 -75q3 0 4 3l11 18q3 5 -3 5h-24q-6 0 -3 -5l11 -18q1 -3 4 -3z" fill="#5acb98" />
      </g>
    </g>
  );
}

export function Bush({ x, y, s = 1, berries = true }: { x: number; y: number; s?: number; berries?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={0} cy={1} rx={29} ry={6} fill="#16305a" opacity={0.14} />
      <g className="crown">
        <circle cx={-15} cy={-10} r={13} fill={fill('bush')} /><circle cx={16} cy={-9} r={12} fill={fill('bush')} /><circle cx={0} cy={-16} r={17} fill={fill('bush')} />
        <path d="M-27 -4h54q-2 7 -9 6h-36q-8 1 -9 -6z" fill="#46ad66" />
        {berries && <g fill="#ff7a94"><circle cx={-13} cy={-13} r={3} /><circle cx={3} cy={-22} r={3} /><circle cx={12} cy={-9} r={3} /><circle cx={-2} cy={-8} r={3} /></g>}
      </g>
    </g>
  );
}

export const Grove = () => (<g><Tree x={32} y={62} s={0.95} tone="treeB" /><Pine x={73} y={67} s={0.95} /><Tree x={51} y={87} s={0.92} /><Flower x={20} y={84} r={6} color="#fff" /></g>);
export const Orchard = () => (
  <g>
    <Bush x={76} y={82} s={0.75} />
    <Tree x={43} y={80} s={1.3} />
    <g className="crown" fill="#ff5f6d"><circle cx={30} cy={34} r={4.6} /><circle cx={52} cy={22} r={4.6} /><circle cx={60} cy={40} r={4.6} /><circle cx={41} cy={46} r={4.6} /></g>
  </g>
);
export const Hedge = () => (<g><Bush x={34} y={56} s={0.95} berries={false} /><Bush x={66} y={66} s={1.05} /><Bush x={33} y={85} s={0.85} /></g>);
export const FlowerBed = () => (
  <g>
    <ellipse cx={50} cy={64} rx={41} ry={23} fill="#4aa862" />
    <ellipse cx={50} cy={61} rx={39} ry={21} fill="#a8694a" />
    <g className="crown">
      {([[28, 56, '#ff6fa3'], [47, 48, '#fff'], [68, 52, '#ffb52e'], [38, 68, '#a98bff'], [58, 66, '#ff7a6b'], [77, 66, '#fff']] as const).map(([x, y, c]) => (
        <g key={x}><path d={`M${x} ${y}v10`} stroke="#3aaf6d" strokeWidth={3.4} /><Flower x={x} y={y} r={11} color={c} heart={c === '#fff' ? '#ffc23d' : '#fff3b8'} /></g>
      ))}
    </g>
  </g>
);

function Windows({ xs, ys, w = 13, h = 15, lit = 1 }: { xs: readonly number[]; ys: readonly number[]; w?: number; h?: number; lit?: number }) {
  return (
    <g>
      {ys.flatMap((y, j) => xs.map((x, i) => (
        <rect key={`${x},${y}`} x={x} y={y} width={w} height={h} rx={4} fill={(i + j * 2) % 3 === lit ? '#fff0a8' : '#8fd2f2'} stroke="#fff" strokeWidth={2.6} />
      )))}
    </g>
  );
}

/** The 2x2 pieces are 200 units wide. */
export const ShopBlock = () => (
  <g>
    <ellipse cx={100} cy={180} rx={92} ry={14} fill="#16305a" opacity={0.16} />
    <rect x={98} y={2} width={82} height={174} rx={8} fill={fill('wallC')} />
    <path d="M92 6q0 -12 12 -12h70q12 0 12 12v8H92z" fill="#6c7be0" />
    <Windows xs={[110, 133, 156]} ys={[28, 56, 84]} />
    <rect x={16} y={52} width={92} height={126} rx={8} fill={fill('wallB')} />
    <path d="M10 56q0 -10 10 -12l38 -20q4 -2 8 0l38 20q10 2 10 12v6H10z" fill="#f2736d" />
    <Windows xs={[29, 55, 81]} ys={[74]} lit={0} />
    <path d="M14 108h96l7 20q0 9 -8 9t-9 -7q-1 7 -9 7t-9 -7q-1 7 -9 7t-9 -7q-1 7 -9 7t-9 -7q-1 7 -9 7t-9 -7q-1 7 -9 7t-9 -7z" fill="#fff" />
    <path d="M27 108h14l-2 22q-1 7 -9 7t-9 -7zM55 108h14l1 22q-1 7 -9 7t-9 -7zM84 108h13l5 22q-1 7 -9 7t-9 -7z" fill="#ff8f5c" />
    <rect x={24} y={142} width={42} height={30} rx={5} fill="#fff3cf" stroke="#fff" strokeWidth={3} />
    <circle cx={36} cy={163} r={7} fill="#d98d4f" /><circle cx={50} cy={163} r={7} fill="#e8a666" /><path d="M30 153q15 -8 28 0" stroke="#c97b42" strokeWidth={5} strokeLinecap="round" fill="none" />
    <path d="M74 178v-30q0 -6 6 -6h14q6 0 6 6v30z" fill="#7a4fcf" /><circle cx={94} cy={161} r={2.6} fill="#ffe27a" />
    <path d="M122 178v-34q0 -8 8 -8h18q8 0 8 8v34z" fill="#4b5ec4" /><path d="M139 137v41" stroke="#8fa2f2" strokeWidth={2} />
    <Bush x={174} y={182} s={0.8} /><Bush x={16} y={184} s={0.6} />
  </g>
);

export const SchoolBlock = () => (
  <g>
    <ellipse cx={100} cy={180} rx={94} ry={14} fill="#16305a" opacity={0.16} />
    <rect x={12} y={70} width={176} height={108} rx={9} fill={fill('wallA')} />
    <path d="M6 74q0 -12 12 -12h164q12 0 12 12v8H6z" fill="#3fb08f" />
    <rect x={67} y={22} width={66} height={156} rx={8} fill={fill('wallD')} />
    <path d="M100 -24q4 0 7 3l34 40q5 8 -4 8H63q-9 0 -4 -8l34 -40q3 -3 7 -3z" fill="#8f6be6" />
    <circle cx={100} cy={52} r={18} fill="#fff" stroke="#ffc23d" strokeWidth={5} />
    <path d="M100 41v11l8 5" stroke="#4a4f7c" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <Windows xs={[24, 45, 142, 163]} ys={[94, 128]} w={14} h={20} />
    <Windows xs={[79, 107]} ys={[84]} w={14} h={18} lit={0} />
    <path d="M80 178v-40q0 -10 10 -10h20q10 0 10 10v40z" fill="#ef6a5c" /><path d="M100 129v49" stroke="#ffb3a5" strokeWidth={2.6} />
    <circle cx={94} cy={156} r={2.4} fill="#ffe27a" /><circle cx={106} cy={156} r={2.4} fill="#ffe27a" />
    <Tree x={26} y={186} s={0.75} /><Tree x={176} y={188} s={0.7} tone="treeB" />
  </g>
);

export const Paws = () => (
  <g fill="#fff" opacity={0.42}>
    {[[28, 40], [52, 60], [76, 40]].map(([x, y]) => <path key={x} d={`M${x} ${y}l-7 -11l7 4l0 -7l5 7l6 -3l-4 10z`} />)}
  </g>
);

export const Helmet = () => (
  <g>
    <path d="M14 64q-6 -2 -4 8q40 18 80 0q2 -10 -4 -8z" fill="#c92c40" />
    <path d="M20 66q-4 -44 30 -46t30 46q-30 12 -60 0z" fill={fill('red')} />
    <path d="M50 14q7 0 7 10v18h-14V24q0 -10 7 -10z" fill="#ff9d8f" />
    <path d="M50 34q10 4 14 3q2 18 -14 25q-16 -7 -14 -25q4 1 14 -3z" fill={fill('gold')} stroke="#fff" strokeWidth={3} />
    <path d="M28 52q0 -18 11 -24" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.5} />
  </g>
);
