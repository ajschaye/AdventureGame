import type { Trail } from '../engine/types.ts';
import { Eyes, fill, Flower, Smile, Star } from './common.tsx';

/** The people of both worlds: the animals that drive, the friends that get rescued, and what they wear. */

export const HATS = ['helmet', 'sailor', 'captain', 'crown', 'party', 'dino', 'bunny', 'wizard', 'pirate', 'flowers', 'viking'] as const;
export type HatName = (typeof HATS)[number];

/** A hat for a head about 60 wide. 0,0 is where the middle of the brim sits. */
export function Hat({ name }: { name: HatName }) {
  switch (name) {
    case 'helmet':
      return (
        <g>
          <path d="M-27 -2Q-25 -30 0 -31T27 -2z" fill={fill('red')} />
          <path d="M-5 -34h10v32H-5z" fill="#ff9d8f" />
          <path d="M-34 0q-2 -7 7 -7h54q9 0 7 7q-34 8 -68 0z" fill="#c92c40" />
          <path d="M0 -24q7 3 9 2q2 13 -9 17q-11 -4 -9 -17q2 1 9 -2z" fill={fill('gold')} stroke="#fff" strokeWidth={2} />
        </g>
      );
    case 'sailor':
      return (
        <g>
          <path d="M-21 -8Q-32 -25 -13 -26Q0 -35 13 -26Q32 -25 21 -8z" fill="#fff" />
          <path d="M-24 1q-2 -11 4 -11h40q6 0 4 11q-24 7 -48 0z" fill="#f4f7ff" /><path d="M-24 -1q24 7 48 0" stroke="#3a7fe0" strokeWidth={4.5} fill="none" />
        </g>
      );
    case 'captain':
      return (
        <g>
          <path d="M-22 -8Q-36 -24 -14 -27Q0 -34 14 -27Q36 -24 22 -8z" fill="#fff" />
          <path d="M-23 -10h46v9h-46z" fill="#2b4a94" /><path d="M-22 0q22 -5 44 0q-6 10 -22 10T-22 0z" fill="#1d2f66" />
          <Star x={0} y={-14} r={7} color="#ffc93d" />
        </g>
      );
    case 'crown':
      return (
        <g>
          <path d="M-22 0L-26 -25L-12 -13L0 -31L12 -13L26 -25L22 0q-22 7 -44 0z" fill={fill('gold')} stroke="#ffe9a0" strokeWidth={2} strokeLinejoin="round" />
          <circle cx={-26} cy={-26} r={4} fill="#ff6fa3" /><circle cy={-32} r={4.6} fill="#5cc6f8" /><circle cx={26} cy={-26} r={4} fill="#ff6fa3" />
          <circle cy={-7} r={4} fill="#ff5364" /><circle cx={-13} cy={-6} r={3} fill="#5cc6f8" /><circle cx={13} cy={-6} r={3} fill="#5cc6f8" />
        </g>
      );
    case 'party':
      return (
        <g>
          <path d="M-17 1L0 -39L17 1q-17 6 -34 0z" fill="#8b63e8" />
          <path d="M-12 -10l17 -10M-6 -24l9 -4M-14 -1l28 -11" stroke="#ffe27a" strokeWidth={4.4} strokeLinecap="round" /><circle cy={-40} r={7} fill="#ff6fa3" />
        </g>
      );
    case 'dino':
      return (
        <g>
          <path d="M-26 2Q-28 -26 0 -27T26 2q-26 6 -52 0z" fill={fill('green')} />
          <path d="M-19 -16L-20 -34L-6 -25L0 -43L7 -25L21 -34L20 -16Q0 -28 -19 -16z" fill="#ffb52e" stroke="#ffb52e" strokeWidth={3} strokeLinejoin="round" />
          <circle cx={-12} cy={-9} r={3.4} fill="#d6ffd9" /><circle cx={10} cy={-12} r={2.6} fill="#d6ffd9" />
        </g>
      );
    case 'bunny':
      return (
        <g>
          {[-1, 1].map((side) => (
            <g key={side} transform={`rotate(${side * 13} 0 0)`}><ellipse cx={side * 11} cy={-25} rx={8} ry={23} fill="#fff" /><ellipse cx={side * 11} cy={-23} rx={4} ry={16} fill="#ffb3cf" /></g>
          ))}
          <path d="M-25 1Q-22 -9 0 -10T25 1" stroke="#ff6fa3" strokeWidth={6} strokeLinecap="round" fill="none" />
        </g>
      );
    case 'wizard':
      return (
        <g>
          <path d="M-20 -3Q-6 -22 -2 -46Q14 -40 20 -3z" fill="#4b5fd8" /><path d="M-34 1q0 -7 10 -7h48q10 0 10 7q-34 9 -68 0z" fill="#3546ad" />
          <Star x={3} y={-16} r={7} color="#ffe27a" /><Star x={1} y={-33} r={4} color="#fff" />
        </g>
      );
    case 'pirate':
      return (
        <g>
          <path d="M-35 1Q-33 -11 -18 -15Q-10 -34 0 -34T18 -15Q33 -11 35 1Q0 -9 -35 1z" fill="#39406b" />
          <path d="M-35 1Q0 -9 35 1" stroke="#ffd257" strokeWidth={4} strokeLinecap="round" fill="none" />
          <circle cy={-18} r={6.5} fill="#fff" /><path d="M-9 -8l18 -5M-9 -13l18 5" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" /><circle cx={-2.4} cy={-19} r={1.5} fill="#39406b" /><circle cx={2.4} cy={-19} r={1.5} fill="#39406b" />
        </g>
      );
    case 'flowers':
      return (
        <g>
          <path d="M-25 1Q-20 -13 0 -14T25 1" stroke="#3aaf6d" strokeWidth={6} strokeLinecap="round" fill="none" />
          <Flower x={-20} y={-6} r={9} /><Flower x={0} y={-15} r={12} color="#fff" heart="#ffc23d" /><Flower x={20} y={-6} r={9} color="#ffb52e" heart="#fff" />
        </g>
      );
    case 'viking':
      return (
        <g>
          <path d="M-22 -9Q-42 -13 -36 -35Q-29 -21 -17 -20zM22 -9Q42 -13 36 -35Q29 -21 17 -20z" fill="#fff6e0" />
          <path d="M-25 0Q-25 -29 0 -30T25 0q-25 7 -50 0z" fill={fill('steel')} /><path d="M-26 -5q26 8 52 0v7q-26 7 -52 0zM-4 -30h8v30h-8z" fill={fill('gold')} />
        </g>
      );
  }
}

/** The chick that drives on the Little trail and the fox that drives on the Big one, 100 units wide. */
export function Animal({ trail, hat, back = false }: { trail: Trail; hat?: HatName; back?: boolean }) {
  const face = trail === 'little' ? (
    <g>
      {!hat && <path d="M50 22q-7 -11 -1 -17q3 8 6 2q5 6 -1 15z" fill="#ff9c33" />}
      <circle cx={50} cy={55} r={36} fill={fill('yellow')} />
      <path d="M14 58q-8 12 4 17q8 0 8 -10zM86 58q8 12 -4 17q-8 0 -8 -10z" fill="#ffc23d" />
      {!back && <path d="M41 61q9 -7 18 0l-9 11z" fill="#ff8a2b" />}
    </g>
  ) : (
    <g>
      <path d="M18 40Q12 16 19 9Q35 11 44 26zM82 40Q88 16 81 9Q65 11 56 26z" fill="#f4742b" stroke="#f4742b" strokeWidth={3} strokeLinejoin="round" />
      <path d="M24 32Q21 20 24 17Q32 19 37 27zM76 32Q79 20 76 17Q68 19 63 27z" fill="#ffd0b0" />
      <circle cx={50} cy={55} r={36} fill={fill('orange')} />
      {!back && <><path d="M15 64Q27 54 40 61T50 67Q51 65 60 61T85 64Q76 91 50 91T15 64z" fill="#fff6ea" /><ellipse cx={50} cy={66} rx={5.4} ry={4} fill="#43304f" /><path d="M43 73q7 6 14 0" stroke="#43304f" strokeWidth={2.8} strokeLinecap="round" fill="none" /></>}
    </g>
  );
  return (
    <g>
      {face}
      <ellipse cx={37} cy={34} rx={12} ry={6} fill="#fff" opacity={0.4} transform="rotate(-24 37 34)" />
      {!back && <><Eyes x={50} y={50} r={7.5} gap={28} /><circle cx={26} cy={63} r={5} fill="#ff8fa3" opacity={0.6} /><circle cx={74} cy={63} r={5} fill="#ff8fa3" opacity={0.6} /></>}
      {hat && <g transform="translate(50 30)"><Hat name={hat} /></g>}
    </g>
  );
}

export const FRIENDS = ['cat', 'dog', 'bunny', 'bear', 'panda', 'pig', 'monkey', 'parrot', 'penguin', 'frog'] as const;
export type FriendKind = (typeof FRIENDS)[number];

/** Coat, pale parts and shirt. */
const COATS: Readonly<Record<FriendKind, readonly [string, string, string]>> = {
  cat: ['#ffb866', '#fff1dc', '#5b8def'], dog: ['#c98a5c', '#fff1dc', '#ef5f6b'], bunny: ['#f4ecff', '#ffc2d8', '#8b6be8'],
  bear: ['#a87350', '#f3d3ae', '#3fb585'], panda: ['#ffffff', '#f1f3fb', '#ff8f5c'], pig: ['#ffb3c8', '#ff8fae', '#47b7f5'],
  monkey: ['#a8714b', '#ffdcb4', '#ffb52e'], parrot: ['#ff6b5e', '#ffe27a', '#2f95ee'], penguin: ['#4a5684', '#ffffff', '#4a5684'],
  frog: ['#8fdc7b', '#d9f7b5', '#ff8fb3'],
};
const DARK = '#3b4064';

/** A whole friend, about 64 wide and 90 tall, standing with 0,0 between its feet. It throws both arms up. */
export function Friend({ kind, hat }: { kind: FriendKind; hat?: HatName }) {
  const [coat, pale, shirt] = COATS[kind];
  const limbs = kind === 'panda' ? DARK : kind === 'parrot' ? shirt : coat;
  const feet = kind === 'penguin' || kind === 'parrot' ? '#ffab33' : limbs;
  const ear = (side: 1 | -1) => {
    const x = side * 15;
    switch (kind) {
      case 'cat':
        return <path d={`M${side * 5} -82L${side * 21} -96L${side * 23} -72z`} fill={coat} stroke={coat} strokeWidth={3} strokeLinejoin="round" />;
      case 'pig':
        return <path d={`M${side * 6} -83L${side * 20} -92L${side * 21} -75z`} fill={pale} stroke={pale} strokeWidth={4} strokeLinejoin="round" />;
      case 'dog':
        return <ellipse cx={side * 21} cy={-64} rx={7} ry={14} fill="#8f5937" transform={`rotate(${side * -14} ${side * 21} -64)`} />;
      case 'bunny':
        return hat ? null : (
          <g transform={`rotate(${side * 9} ${x} -78)`}><ellipse cx={side * 9} cy={-94} rx={6.5} ry={19} fill={coat} /><ellipse cx={side * 9} cy={-93} rx={3} ry={13} fill={pale} /></g>
        );
      case 'panda':
        return <circle cx={side * 18} cy={-82} r={8.5} fill={DARK} />;
      case 'frog':
        return <circle cx={side * 11} cy={-84} r={9} fill={coat} />;
      case 'bear':
      case 'monkey': {
        const [ex, ey] = kind === 'bear' ? [17, -82] : [23, -66];
        return <g><circle cx={side * ex!} cy={ey} r={8.5} fill={coat} /><circle cx={side * ex!} cy={ey} r={4.5} fill={pale} /></g>;
      }
      default:
        return null;
    }
  };
  const [eyeY, eyeGap] = kind === 'frog' ? [-85, 22] : [-70, 18];
  return (
    <g>
      {[-1, 1].map((side) => (
        <g key={side}>
          <path d={`M${side * 8} -16v10`} stroke={limbs} strokeWidth={10} strokeLinecap="round" />
          <ellipse cx={side * 9.5} cy={-3.5} rx={8} ry={4.6} fill={feet} />
          <g className={side > 0 ? 'wave' : 'wave left-arm'}><path d={`M${side * 14} -37q${side * 13} -3 ${side * 17} -19`} stroke={limbs} strokeWidth={9} strokeLinecap="round" fill="none" /></g>
        </g>
      ))}
      <path d="M-17 -14q-3 -32 17 -32t17 32q-17 7 -34 0z" fill={shirt} />
      <path d="M-9 -13q-3 -22 9 -22t9 22q-9 4 -18 0z" fill={pale} opacity={kind === 'penguin' ? 1 : 0.7} />
      {ear(-1)}
      {ear(1)}
      <ellipse cx={0} cy={-65} rx={23} ry={20.5} fill={coat} />
      {kind === 'penguin' && <path d="M0 -76Q8 -84 15 -77Q22 -66 14 -54Q0 -45 -14 -54Q-22 -66 -15 -77Q-8 -84 0 -76z" fill="#fff" />}
      {kind === 'panda' && <><ellipse cx={-10} cy={-69} rx={8} ry={9} fill={DARK} transform="rotate(20 -10 -69)" /><ellipse cx={10} cy={-69} rx={8} ry={9} fill={DARK} transform="rotate(-20 10 -69)" /></>}
      <ellipse cx={-7} cy={-77} rx={9} ry={4} fill="#fff" opacity={0.25} />
      <Muzzle kind={kind} pale={pale} />
      {kind === 'parrot' && !hat && <path d="M-4 -84q-4 -14 -12 -15M0 -85q0 -14 2 -19M4 -84q6 -10 13 -10" stroke="#ffc23d" strokeWidth={4} strokeLinecap="round" fill="none" />}
      <Eyes x={0} y={eyeY!} r={5.4} gap={eyeGap} />
      <circle cx={-16} cy={-60} r={3.6} fill="#ff8fa3" opacity={0.6} /><circle cx={16} cy={-60} r={3.6} fill="#ff8fa3" opacity={0.6} />
      {hat && <g transform="translate(0 -79) scale(.74)"><Hat name={hat} /></g>}
    </g>
  );
}

function Muzzle({ kind, pale }: { kind: FriendKind; pale: string }) {
  if (kind === 'parrot' || kind === 'penguin') return <path d="M-8 -61q8 -8 16 0l-8 10z" fill="#ffab33" />;
  if (kind === 'frog') return <path d="M-13 -62q13 13 26 0" stroke="#2c6b46" strokeWidth={3} strokeLinecap="round" fill="none" />;
  return (
    <>
      <ellipse cx={0} cy={-57} rx={12} ry={9} fill={pale} />
      {kind === 'pig' ? <><circle cx={-4} cy={-60} r={2} fill="#c95f80" /><circle cx={4} cy={-60} r={2} fill="#c95f80" /></> : <ellipse cx={0} cy={-61} rx={3.4} ry={2.4} fill="#4a3550" />}
      <Smile x={0} y={-56} w={8} open />
    </>
  );
}

/** A friend on a square of 100, as on a sticker. */
export const Standing = ({ kind, hat, small = false }: { kind: FriendKind; hat?: HatName; small?: boolean }) => (
  <g transform={`translate(50 98) scale(${hat || small ? 0.88 : 1.02})`}><Friend kind={kind} hat={hat} /></g>
);
