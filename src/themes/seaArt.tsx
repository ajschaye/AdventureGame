import type { Dir } from '../engine/types.ts';
import { Eyes, fill, Flower, Friend, Palm, Shadow, Smile } from './common.tsx';
import { GateFrame, PartyHat } from './townArt.tsx';
import type { TargetLook } from './types.ts';

const FLOWERS = ['#ff6fa3', '#ffb52e', '#ffffff', '#a98bff'] as const;

const Ripple = ({ y = 82, rx = 44, o = 0.5 }: { y?: number; rx?: number; o?: number }) => (
  <g fill="none" stroke="#fff" strokeLinecap="round" opacity={o}>
    <ellipse cx={50} cy={y} rx={rx} ry={rx * 0.24} strokeWidth={3} />
  </g>
);

/** The flowers on deck show how many the boat carries. */
const Load = ({ x, y, load }: { x: number; y: number; load: number }) => (
  <g>
    {Array.from({ length: Math.min(4, load) }, (_, i) => (
      <Flower key={i} x={x + i * 11 - (i > 2 ? 20 : 0)} y={y - (i > 2 ? 9 : i % 2 ? 3 : 0)} r={9} color={FLOWERS[i]} heart={i === 2 ? '#ffc23d' : '#fff3b8'} />
    ))}
  </g>
);

function BoatSide({ load }: { load: number }) {
  return (
    <g>
      <ellipse cx={50} cy={82} rx={46} ry={9} fill="#0b5c8c" opacity={0.22} />
      <g className="chassis">
        <rect x={45} y={-22} width={6} height={74} rx={3} fill={fill('wood')} />
        <g className="sail">
          <path d="M53 -18Q92 4 88 44Q70 50 53 46z" fill={fill('sail')} />
          <path d="M53 6Q78 8 87.500 26Q88 32 88 36Q72 22 53 22z" fill="#ff8f70" />
          <path d="M43 -12Q16 14 14 42Q30 48 43 45z" fill={fill('yellow')} />
          <path d="M57 -8Q70 2 76 14" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" fill="none" opacity={0.8} />
        </g>
        <path className="flag" d="M48 -22q-9 -6 -19 -1q5 5 2 10q9 -4 17 0z" fill="#ff5f7a" />
        <Load x={17} y={50} load={load} />
        <path d="M4 50q20 6 46 6t47 -8q4 0 3 6q-6 28 -26 30H28Q10 82 2 55q-1 -5 2 -5z" fill={fill('hull')} />
        <path d="M4 50q20 6 46 6t47 -8q4 0 3 6l-1 4q-22 8 -49 8T3 59l-1 -4q-1 -5 2 -5z" fill="#fff6ea" />
        <Eyes x={77} y={65} r={6.2} gap={15} look={[0.6, 0]} />
        <Smile x={80} y={74} w={9} />
        <circle cx={29} cy={71} r={5.4} fill="#ffe27a" stroke="#fff" strokeWidth={2.4} /><circle cx={47} cy={73} r={5.4} fill="#ffe27a" stroke="#fff" strokeWidth={2.4} />
      </g>
      <path d="M2 82q8 -7 16 0t16 0t16 0t16 0t16 0t14 0" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.85} />
    </g>
  );
}

function BoatEnd({ load, back }: { load: number; back: boolean }) {
  return (
    <g>
      <ellipse cx={50} cy={83} rx={36} ry={9} fill="#0b5c8c" opacity={0.22} />
      <g className="chassis">
        <rect x={47} y={-26} width={6} height={80} rx={3} fill={fill('wood')} />
        <g className="sail">
          <path d="M55 -20Q84 8 85 42Q70 49 55 45z" fill={fill('sail')} />
          <path d="M55 8Q74 14 81.500 28L84 40Q72 26 55 26z" fill="#ff8f70" />
          <path d="M45 -14Q22 14 17 41Q31 48 45 45z" fill={fill('yellow')} />
          <path d="M59 -9Q70 3 75 16" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" fill="none" opacity={0.8} />
        </g>
        <path className="flag" d="M50 -26q9 -7 19 -1q-5 5 -2 10q-9 -4 -17 0z" fill="#ff5f7a" />
        <Load x={33} y={51} load={load} />
        <path d="M15 50q35 11 70 0q6 -1 5 6q-5 29 -40 31Q15 85 10 56q-1 -7 5 -6z" fill={fill('hull')} />
        <path d="M15 50q35 11 70 0q6 -1 5 6l-.6 3q-39 12 -78.800 0L10 56q-1 -7 5 -6z" fill="#fff6ea" />
        {back ? (
          <g><path d="M34 70q16 5 32 0" stroke="#c43347" strokeWidth={3} strokeLinecap="round" fill="none" /><rect x={46} y={66} width={8} height={20} rx={4} fill={fill('wood')} /></g>
        ) : (
          <><Eyes x={50} y={69} r={7.4} gap={22} look={[0, 0.4]} /><Smile x={50} y={77} w={11} /></>
        )}
      </g>
      <path d="M8 84q7 -7 14 0t14 0t14 0t14 0t14 0t14 0" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.85} />
    </g>
  );
}

export function Boat({ facing, load }: { facing: Dir; load: number }) {
  if (facing === 'up' || facing === 'down') return <BoatEnd load={load} back={facing === 'up'} />;
  return <g transform={facing === 'left' ? 'matrix(-1 0 0 1 100 0)' : undefined}><BoatSide load={load} /></g>;
}

/** An island with a face: sleepy and bare at first, smiling and in bloom once it has flowers. */
export function Isle({ look, variant }: { look: TargetLook; variant: number }) {
  const happy = look === 'done';
  return (
    <g>
      <ellipse cx={50} cy={70} rx={49} ry={24} fill="#8ff0e2" opacity={0.75} />
      <ellipse cx={50} cy={68} rx={45} ry={20} fill="#fff" opacity={0.8} />
      <path d="M8 66Q14 28 50 28t42 38q-8 19 -42 19T8 66z" fill={fill('sand')} />
      <path d="M17 50Q26 25 50 25t33 25q-9 7 -17 1q-8 8 -16 1q-9 7 -17 0q-8 5 -16 -2z" fill={fill(happy ? 'leaf' : 'stone')} />
      <g className={happy ? '' : 'droop'}>
        <Palm x={34} y={36} lean={-10} tall={50} dry={!happy} />
        <Palm x={65} y={36} lean={10} tall={42} coconuts={false} dry={!happy} />
      </g>
      <Eyes x={50} y={62} r={6.4} gap={24} mood={happy ? 'happy' : 'worried'} />
      {happy ? <Smile x={50} y={69} w={12} open /> : <circle cx={50} cy={74} r={3.4} fill="#c98e63" />}
      {look === 'waiting' && (
        <g className="wish">
          <circle cx={64} cy={-12} r={5} fill="#fff" /><circle cx={50} cy={-36} r={24} fill="#fff" />
          <circle cx={50} cy={-36} r={24} fill="none" stroke="#ffd0e0" strokeWidth={3} />
          <Flower x={50} y={-35} r={16} />
        </g>
      )}
      {happy && (
        <g className="pop-in">
          <g transform="translate(50 42) scale(.6)"><Friend kind={(['monkey', 'parrot', 'turtle', 'crab'] as const)[variant % 4]!} /></g>
          <Flower x={18} y={56} r={10} /><Flower x={83} y={55} r={10} color="#ffb52e" heart="#fff" />
          <Flower x={29} y={42} r={8} color="#fff" heart="#ffc23d" /><Flower x={73} y={42} r={8} color="#a98bff" />
          <Flower x={22} y={74} r={7} color="#ff8f5c" /><Flower x={78} y={75} r={7} />
          <Flower x={24} y={-12} r={8} color="#ff6fa3" /><Flower x={76} y={-5} r={8} color="#fff" heart="#ffc23d" />
        </g>
      )}
    </g>
  );
}

export const Bloom = () => (
  <g>
    <circle cx={50} cy={50} r={44} fill="#fff" opacity={0.001} />
    <Flower x={50} y={50} r={40} color="#ff6fa3" heart="#ffe27a" />
    {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M50 40V24" stroke="#ffd0e0" strokeWidth={4} strokeLinecap="round" transform={`rotate(${a} 50 50)`} />)}
    <circle cx={50} cy={50} r={13} fill={fill('yellow')} />
  </g>
);

export const BloomPickup = () => (
  <g>
    <g className="ripple-ring"><Ripple y={76} rx={34} o={0.7} /></g>
    <path d="M14 72q2 -15 36 -15t36 15q-4 14 -36 14T14 72zM50 72l26 9" fill="#3fbf86" stroke="#2b9a70" strokeWidth={2.4} />
    <path d="M22 70q4 -8 24 -8" stroke="#a6f0be" strokeWidth={3.6} strokeLinecap="round" fill="none" />
    <g className="bob">
      <g transform="translate(13 2) scale(.74)">
        <Bloom />
        <Eyes x={50} y={48} r={4.6} gap={12} />
        <Smile x={50} y={55} w={7} />
      </g>
    </g>
  </g>
);

export const Rope = ({ upright }: { upright: boolean }) => (
  <GateFrame
    upright={upright}
    post={<>
      <ellipse cy={6} rx={17} ry={6} fill="#fff" opacity={0.6} />
      <path d="M-12 6q0 -46 12 -54q12 8 12 54q-12 7 -24 0z" fill={fill('red')} /><path d="M-10.500 -18h21l1 12h-23z" fill="#fff6ea" />
      <circle cy={-50} r={7} fill="#ffe27a" /><circle className="glow" cy={-50} r={7} fill="#fff" />
    </>}
    arm={<>
      <path d="M8 50H50" stroke="#d9a25f" strokeWidth={6} strokeLinecap="round" />
      <circle cx={18} cy={50} r={8} fill={fill('orange')} /><circle cx={33} cy={50} r={8} fill="#fffaf2" />
    </>}
  />
);

export function Shark({ hat = false }: { hat?: boolean }) {
  return (
    <g>
      <ellipse cx={50} cy={80} rx={44} ry={9} fill="#0b5c8c" opacity={0.2} />
      <g className="shark">
        <path className="tail" d="M16 58Q2 44 4 30Q18 36 26 52z" fill="#6f92c0" />
        <path d="M40 26Q46 2 62 0Q60 14 68 28z" fill="#6f92c0" />
        <path d="M12 62Q24 22 62 24Q96 27 97 56Q90 80 54 80Q26 80 12 62z" fill={fill('shark')} />
        <path d="M34 72Q60 70 96 58Q88 80 54 80Q42 79 34 72z" fill="#f2f8ff" />
        <path d="M28 60q14 14 6 24q-18 -4 -20 -18z" fill="#6f92c0" />
        <Eyes x={71} y={43} r={7} gap={18} look={[0.3, 0.1]} />
        <g className="grin">
          <path d="M55 58q18 8 34 -3q-1 17 -17 17q-14 0 -17 -14z" fill="#8b2140" />
          <path d="M57 59l5 7l5 -5l5 6l5 -7l5 5l4 -8q-14 7 -29 2z" fill="#fff" />
        </g>
        <circle cx={52} cy={53} r={4} fill="#ff9fb5" opacity={0.55} />
        {hat && <PartyHat x={62} y={22} />}
      </g>
      <path d="M4 80q8 -8 16 0t16 0t16 0t16 0t16 0t12 0" stroke="#fff" strokeWidth={4.4} strokeLinecap="round" fill="none" opacity={0.85} />
    </g>
  );
}

const Sandbar = ({ rx = 45, ry = 20, y = 70 }: { rx?: number; ry?: number; y?: number }) => (
  <g>
    <ellipse cx={50} cy={y + 3} rx={rx + 3} ry={ry + 2} fill="#fff" opacity={0.75} />
    <ellipse cx={50} cy={y} rx={rx} ry={ry} fill={fill('sand')} />
  </g>
);

export const Coconut = () => (
  <g>
    <Sandbar />
    <Palm x={77} y={70} lean={7} tall={66} />
    <Shadow x={42} y={78} rx={25} ry={7} />
    <g className="coco">
      <circle cx={41} cy={52} r={27} fill={fill('coconut')} />
      <path d="M22 40q7 -10 17 -12M52 72q9 -4 12 -13M34 76q-9 -4 -13 -13" stroke="#5a3422" strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.6} />
      <path d="M41 25q-9 -12 -20 -7q8 9 20 7q3 -14 16 -13q-2 11 -16 13z" fill="#56c777" />
      <Eyes x={43} y={50} r={6.4} gap={18} />
      <Smile x={43} y={61} w={11} open />
    </g>
  </g>
);

export const Rocks = () => (
  <g>
    <ellipse cx={50} cy={74} rx={47} ry={16} fill="#fff" opacity={0.7} />
    <path d="M52 74Q50 22 70 20T94 74q-20 9 -42 0z" fill={fill('rock')} />
    <path d="M6 76Q8 34 32 32T64 78q-28 9 -58 -2z" fill={fill('rock')} />
    <path d="M18 54q5 -12 13 -13M68 32q5 -4 9 -3" stroke="#fff" strokeWidth={4.4} strokeLinecap="round" fill="none" opacity={0.6} />
    <path d="M10 68q12 6 20 2t30 6l2 4q-26 6 -56 -2z" fill="#4fbf98" />
    <g transform="translate(76 20)"><path d="M-12 -2q2 -12 13 -12q3 -8 10 -5q5 3 2 10q-1 10 -13 10q-9 0 -12 -3z" fill="#fff" /><path d="M-11 -2q6 -8 15 -5q-2 9 -15 5z" fill="#b9c6e4" /><path d="M13 -15l8 2l-7 3z" fill="#ffb52e" /><circle cx={9} cy={-14} r={1.7} fill="#2c2f52" /></g>
  </g>
);

export const Reef = () => (
  <g>
    <ellipse cx={50} cy={72} rx={45} ry={17} fill="#fff" opacity={0.45} />
    <g className="crown">
      <path d="M28 76V48M28 62q-13 -2 -13 -18M28 56q12 -2 11 -17" stroke="#ff7f8e" strokeWidth={10} strokeLinecap="round" fill="none" />
      <path d="M70 78V42M70 62q15 -3 15 -20M70 54q-13 -2 -12 -19" stroke="#ffa24d" strokeWidth={10} strokeLinecap="round" fill="none" />
      <path d="M50 80q-6 -20 2 -34" stroke="#a07ff0" strokeWidth={10} strokeLinecap="round" fill="none" />
      <circle cx={52} cy={42} r={8} fill="#c3a4ff" />
    </g>
    <path d="M14 80q18 -10 36 -2t36 -1q4 10 -36 10T14 80z" fill="#7fe5d2" />
    <Star5 x={48} y={76} />
  </g>
);

const Star5 = ({ x, y, r = 11 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 72, 144, 216, 288].map((a) => <path key={a} d={`M${-r * 0.36} 0L0 ${-r}L${r * 0.36} 0z`} fill="#ff8f5c" stroke="#ff8f5c" strokeWidth={r * 0.34} strokeLinejoin="round" transform={`rotate(${a})`} />)}
  </g>
);

export const Starfish = () => (
  <g>
    <Sandbar y={72} rx={40} ry={14} />
    <g transform="translate(50 46)">
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M-13 0L0 -35L13 0z" fill="#ff8f5c" stroke="#ff8f5c" strokeWidth={12} strokeLinejoin="round" transform={`rotate(${a})`} />)}
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} cy={-27} r={3} fill="#ffd0a8" transform={`rotate(${a})`} />)}
    </g>
    <Eyes x={50} y={43} r={6.4} gap={18} /><Smile x={50} y={53} w={11} open />
  </g>
);

export const Lighthouse = () => (
  <g>
    <ellipse cx={50} cy={76} rx={44} ry={15} fill="#fff" opacity={0.7} />
    <path d="M12 76q6 -20 24 -18q14 -8 28 0q18 0 24 18q-34 14 -76 0z" fill={fill('rock')} />
    <path d="M36 64L41 -4h18l5 68q-14 6 -28 0z" fill="#fffaf2" />
    <path d="M40 14h20l1.500 18h-23zM37.500 46h25l1.500 18q-14 6 -28 0z" fill="#ff6b6b" />
    <rect x={37} y={-9} width={26} height={7} rx={3} fill="#4b5e94" /><rect x={42} y={-24} width={16} height={16} rx={4} fill="#fff0a0" /><path className="glow" d="M42 -24h16v16h-16z" fill="#fff" />
    <path d="M37 -23q13 -20 26 0z" fill="#ff6b6b" />
    <path d="M44 62v-10q0 -6 6 -6t6 6v11z" fill="#4b5e94" />
  </g>
);

/** The giant clam covers 2x2 cells, 200 units wide. */
export const Clam = () => (
  <g>
    <ellipse cx={100} cy={160} rx={92} ry={26} fill="#fff" opacity={0.6} />
    <ellipse cx={100} cy={156} rx={84} ry={22} fill={fill('sand')} />
    <path d="M24 128q-22 -8 -12 -24M176 132q20 -6 12 -26M186 128q14 2 12 -14" stroke="#ff7f8e" strokeWidth={9} strokeLinecap="round" fill="none" />
    <g className="clam-top">
      <path d="M22 104Q6 74 28 60Q30 34 58 36Q74 14 100 24Q126 14 142 36Q170 34 172 60Q194 74 178 104Q140 122 100 122T22 104z" fill={fill('clam')} />
      <path d="M100 112V34M76 110Q64 70 66 42M124 110Q136 70 134 42M52 106Q34 84 34 66M148 106Q166 84 166 66" stroke="#7a4fcf" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.45} />
      <path d="M44 62q8 -14 20 -16" stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.6} />
      <Eyes x={100} y={76} r={12} gap={36} look={[0, 0.4]} />
    </g>
    <path d="M24 108q76 26 152 0q-6 26 -76 28T24 108z" fill="#8b2f66" />
    <circle cx={100} cy={122} r={14} fill={fill('pearl')} /><circle cx={95} cy={117} r={4} fill="#fff" />
    <path d="M18 112q22 24 82 25t82 -25q10 34 -26 46q-56 16 -112 0Q8 146 18 112z" fill={fill('clam')} />
    <path d="M100 166V140M66 163L58 137M134 163L142 137M38 152L30 128M162 152L170 128" stroke="#7a4fcf" strokeWidth={5} strokeLinecap="round" opacity={0.4} />
    <circle cx={62} cy={92} r={6} fill="#ff8fb3" opacity={0.7} /><circle cx={138} cy={92} r={6} fill="#ff8fb3" opacity={0.7} />
  </g>
);

export const Wakes = () => (
  <g fill="none" stroke="#fff" strokeWidth={4.4} strokeLinecap="round" opacity={0.5}>
    <path d="M22 42q9 -8 18 0t18 0M44 64q9 -8 18 0t18 0" />
  </g>
);

export const Dolphin = () => (
  <g>
    <path d="M10 74Q14 26 54 22Q80 20 90 44Q98 46 97 52Q84 56 76 50Q56 40 40 54Q28 64 24 78Q30 84 26 90Q18 88 15 82Q8 86 3 82Q3 76 10 74z" fill={fill('blue')} />
    <path d="M88 50Q66 34 44 50Q32 60 26 74Q34 46 58 42Q74 40 88 50z" fill="#eaf8ff" />
    <path d="M48 24Q50 8 64 4Q62 16 68 24zM54 46q-2 16 -14 20q-2 -12 4 -20z" fill="#2f86dc" />
    <Eyes x={75} y={36} r={4.6} gap={12} /><path d="M80 49q7 3 12 1" stroke="#2c2f52" strokeWidth={2.4} strokeLinecap="round" fill="none" />
    <path d="M4 90q9 -7 18 0t18 0t18 0t18 0t18 0" stroke="#8fe0ff" strokeWidth={5} strokeLinecap="round" fill="none" />
  </g>
);

export const Chest = () => (
  <g>
    <Shadow y={82} rx={38} />
    <path d="M16 46h68v28q0 8 -8 8H24q-8 0 -8 -8z" fill={fill('wood')} />
    <path d="M12 26q4 -14 38 -14t38 14l-4 12H16z" fill={fill('bark')} />
    <g fill={fill('gold')}><circle cx={32} cy={42} r={9} /><circle cx={50} cy={37} r={10} /><circle cx={67} cy={42} r={9} /><circle cx={42} cy={46} r={8} /><circle cx={59} cy={46} r={8} /></g>
    <path d="M14 48h72v9H14z" fill="#7a4a2e" /><path d="M24 50h9v32h-9zM67 50h9v32h-9z" fill="#ffd257" />
    <rect x={41} y={49} width={18} height={17} rx={5} fill={fill('gold')} stroke="#fff" strokeWidth={2.4} /><circle cx={50} cy={57} r={3} fill="#7a4a2e" />
    <Eyes x={50} y={73} r={4} gap={12} />
  </g>
);
