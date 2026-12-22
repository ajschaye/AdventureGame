import { Eyes, fill, Flower, Palm, Shadow, Smile } from './common.tsx';
import { Animal, Friend } from './friends.tsx';
import { GateFrame, pairOf, PartyHat } from './townArt.tsx';
import type { TargetLook, VehicleProps } from './types.ts';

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

type Body = Omit<VehicleProps, 'facing'>;

function BoatSide({ load, look, driver }: Body) {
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
        <g transform="translate(48 9) scale(.46)"><Animal trail={driver} hat={look.hat} /></g>
        <Load x={14} y={50} load={load} />
        <path d="M4 50q20 6 46 6t47 -8q4 0 3 6q-6 28 -26 30H28Q10 82 2 55q-1 -5 2 -5z" fill={fill(look.paint)} />
        <path d="M4 50q20 6 46 6t47 -8q4 0 3 6l-1 4q-22 8 -49 8T3 59l-1 -4q-1 -5 2 -5z" fill="#fff6ea" />
        <Eyes x={77} y={65} r={6.2} gap={15} look={[0.6, 0]} />
        <Smile x={80} y={74} w={9} />
        <circle cx={29} cy={71} r={5.4} fill="#ffe27a" stroke="#fff" strokeWidth={2.4} /><circle cx={47} cy={73} r={5.4} fill="#ffe27a" stroke="#fff" strokeWidth={2.4} />
      </g>
      <path d="M2 82q8 -7 16 0t16 0t16 0t16 0t16 0t14 0" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.85} />
    </g>
  );
}

function BoatEnd({ load, look, driver, back }: Body & { back: boolean }) {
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
        <g transform="translate(27 5) scale(.46)"><Animal trail={driver} hat={look.hat} back={back} /></g>
        <Load x={24} y={52} load={load} />
        <path d="M15 50q35 11 70 0q6 -1 5 6q-5 29 -40 31Q15 85 10 56q-1 -7 5 -6z" fill={fill(look.paint)} />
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

export function Boat({ facing, ...body }: VehicleProps) {
  if (facing === 'up' || facing === 'down') return <BoatEnd {...body} back={facing === 'up'} />;
  return <g transform={facing === 'left' ? 'matrix(-1 0 0 1 100 0)' : undefined}><BoatSide {...body} /></g>;
}

export const ISLANDERS = ['monkey', 'parrot', 'penguin', 'frog'] as const;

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
          <circle cx={50} cy={16} r={4.5} fill="#fff" /><circle cx={50} cy={-10} r={22} fill="#fff" stroke="#ffd0e0" strokeWidth={3} />
          <Flower x={50} y={-9} r={15} />
        </g>
      )}
      {happy && (
        <g className="pop-in">
          <g transform="translate(50 46) scale(.54)"><Friend kind={ISLANDERS[variant % ISLANDERS.length]!} /></g>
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

export const Rope = ({ upright, pair }: { upright: boolean; pair: number }) => (
  <GateFrame
    upright={upright}
    pair={pair}
    post={<>
      <ellipse cy={6} rx={17} ry={6} fill="#fff" opacity={0.6} />
      <path d="M-12 6q0 -46 12 -54q12 8 12 54q-12 7 -24 0z" fill={fill(pairOf(pair).paint)} /><path d="M-10.500 -18h21l1 12h-23z" fill="#fff6ea" />
      <circle cy={-50} r={7} fill="#ffe27a" /><circle className="glow" cy={-50} r={7} fill="#fff" />
    </>}
    arm={<>
      <path d="M8 50H50" stroke="#d9a25f" strokeWidth={6} strokeLinecap="round" />
      <circle cx={18} cy={50} r={8} fill={pairOf(pair).main} /><circle cx={33} cy={50} r={8} fill="#fffaf2" />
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
      <g fill="#4b2c1d"><circle cx={36} cy={50} r={3.4} /><circle cx={48} cy={48} r={3.4} /><circle cx={43} cy={58} r={3.4} /></g>
    </g>
  </g>
);

export const Rocks = ({ plain = false }: { plain?: boolean }) => (
  <g>
    <ellipse cx={50} cy={74} rx={47} ry={16} fill="#fff" opacity={0.7} />
    <path d="M52 74Q50 22 70 20T94 74q-20 9 -42 0z" fill={fill('rock')} />
    <path d="M6 76Q8 34 32 32T64 78q-28 9 -58 -2z" fill={fill('rock')} />
    <path d="M18 54q5 -12 13 -13M68 32q5 -4 9 -3" stroke="#fff" strokeWidth={4.4} strokeLinecap="round" fill="none" opacity={0.6} />
    <path d="M10 68q12 6 20 2t30 6l2 4q-26 6 -56 -2z" fill="#4fbf98" />
    {!plain && <g transform="translate(76 20)"><path d="M-12 -2q2 -12 13 -12q3 -8 10 -5q5 3 2 10q-1 10 -13 10q-9 0 -12 -3z" fill="#fff" /><path d="M-11 -2q6 -8 15 -5q-2 9 -15 5z" fill="#b9c6e4" /><path d="M13 -15l8 2l-7 3z" fill="#ffb52e" /><circle cx={9} cy={-14} r={1.7} fill="#2c2f52" /></g>}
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
    <g className="spinner"><g transform="translate(50 46)">
      <circle r={36} fill="#fff" opacity={0.001} />
      {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M-13 0L0 -30L13 0z" fill="#ff8f5c" stroke="#ff8f5c" strokeWidth={12} strokeLinejoin="round" transform={`rotate(${a})`} />)}
      {[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`rotate(${a})`} fill="#ffd0a8"><circle cy={-25} r={3} /><circle cy={-15} r={3.6} /></g>)}
      <circle r={4} fill="#ffd0a8" />
    </g></g>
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

export const Crab = () => (
  <g>
    <Sandbar rx={42} ry={15} y={74} />
    <g className="crab">
      <path d="M30 66l-14 5M32 72l-11 8M70 66l14 5M68 72l11 8" stroke="#d9433f" strokeWidth={5} strokeLinecap="round" />
      <path d="M30 54Q18 50 16 38M70 54Q82 50 84 38" stroke="#ff7a5c" strokeWidth={7} strokeLinecap="round" fill="none" />
      <path className="claw" d="M16 40Q0 34 6 14L17 25L24 12Q34 28 16 40z" fill="#ff7a5c" /><path className="claw" d="M84 40Q100 34 94 14L83 25L76 12Q66 28 84 40z" fill="#ff7a5c" />
      <path d="M40 46V34M60 46V34" stroke="#ff7a5c" strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={50} cy={59} rx={28} ry={19} fill={fill('hull')} /><ellipse cx={42} cy={50} rx={10} ry={4} fill="#fff" opacity={0.35} />
      <Eyes x={50} y={31} r={7.4} gap={21} /><Smile x={50} y={60} w={15} open />
      <circle cx={33} cy={61} r={4} fill="#ffb49a" /><circle cx={67} cy={61} r={4} fill="#ffb49a" />
    </g>
  </g>
);

export const Turtle = () => (
  <g>
    <Sandbar rx={44} ry={14} y={76} />
    <g className="tuck">
      <ellipse cx={26} cy={74} rx={10} ry={7} fill="#7fd06f" /><ellipse cx={62} cy={75} rx={10} ry={7} fill="#7fd06f" /><path d="M12 64l-9 5l9 4z" fill="#7fd06f" />
      <path d="M66 62Q76 60 76 46" stroke="#8fdc7b" strokeWidth={14} strokeLinecap="round" fill="none" />
      <circle cx={78} cy={38} r={18} fill="#8fdc7b" /><Eyes x={82} y={34} r={5.6} gap={14} look={[0.4, 0]} /><Smile x={83} y={43} w={10} /><circle cx={69} cy={43} r={3.4} fill="#ff8fa3" opacity={0.6} />
    </g>
    <g className="shell">
      <path d="M9 68Q8 30 42 30T76 68q-33 10 -67 0z" fill={fill('leafDark')} /><path d="M7 66q35 11 71 0q3 9 -5 10q-30 7 -61 0q-8 -1 -5 -10z" fill="#ffe3a8" />
      <path d="M34 40h17l7 11l-7 11H34l-7 -11z" fill="#a5ecb0" opacity={0.75} /><path d="M20 47l-5 13M64 47l6 13M41 33v5" stroke="#a5ecb0" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
    </g>
  </g>
);

export const Octopus = () => (
  <g>
    <g className="ink" fill="#5b3fa8" opacity={0.85}><circle cx={18} cy={36} r={13} /><circle cx={6} cy={24} r={9} /><circle cx={84} cy={32} r={13} /><circle cx={96} cy={20} r={8} /></g>
    <ellipse cx={50} cy={80} rx={44} ry={11} fill="#fff" opacity={0.5} />
    <g className="octo">
      <path d="M32 58Q26 80 10 72M42 64Q42 88 26 86M58 64Q58 88 74 86M68 58Q74 80 90 72M50 64v22" stroke="#e46aa6" strokeWidth={11} strokeLinecap="round" fill="none" />
      <path d="M22 46Q20 10 50 10T78 46Q78 68 50 68T22 46z" fill={fill('pink')} /><ellipse cx={39} cy={22} rx={9} ry={5} fill="#fff" opacity={0.45} transform="rotate(-24 39 22)" />
      <Eyes x={50} y={42} r={7.6} gap={24} /><Smile x={50} y={54} w={13} open /><circle cx={30} cy={53} r={4} fill="#fff" opacity={0.45} /><circle cx={70} cy={53} r={4} fill="#fff" opacity={0.45} />
    </g>
    <path d="M10 86q8 -7 16 0t16 0t16 0t16 0t16 0" stroke="#fff" strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.85} />
  </g>
);

/** A whale with its mouth wide open. It swallows the boat, and its friend spouts it out. */
export const WhaleEnd = () => (
  <g>
    <g className="spout" fill="#d9f7ff"><path d="M42 6Q40 -20 20 -24Q36 -8 34 8zM58 6Q60 -20 80 -24Q64 -8 66 8zM45 6Q46 -32 50 -40Q54 -32 55 6z" /></g>
    <ellipse cx={50} cy={84} rx={50} ry={11} fill="#0b5c8c" opacity={0.22} />
    <path d="M4 70Q-4 6 50 4Q104 6 96 70Q92 90 50 90T4 70z" fill="#4a86d8" /><path d="M10 40Q18 10 48 9" stroke="#fff" strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.35} />
    <path d="M12 60Q12 34 50 34T88 60Q88 84 50 84T12 60z" fill="#8b2140" /><path d="M22 66Q30 54 50 54T78 66Q76 82 50 82T22 66z" fill="#ff8fa3" />
    <g fill="#fff"><rect x={33} y={36} width={13} height={12} rx={5} /><rect x={54} y={36} width={13} height={12} rx={5} /></g>
    <path d="M10 60Q12 33 50 33T90 60" stroke="#9cc6f7" strokeWidth={6} strokeLinecap="round" fill="none" /><circle cx={13} cy={42} r={5} fill="#ff8fa3" opacity={0.7} /><circle cx={87} cy={42} r={5} fill="#ff8fa3" opacity={0.7} />
    <Eyes x={50} y={23} r={7} gap={50} /><circle cx={50} cy={8} r={3.6} fill="#2c5ea8" />
    <path d="M0 84q8 -8 16 0t17 0t17 0t17 0t17 0t16 0" stroke="#fff" strokeWidth={4.4} strokeLinecap="round" fill="none" opacity={0.9} />
  </g>
);

/** The big sleeping island of the last level, on 200 by 200 units. Each delivery wakes one more part of it. */
export function BigIsle({ helped }: { helped: number }) {
  const [left, right, awake] = [helped >= 1, helped >= 2, helped >= 3];
  return (
    <g>
      <ellipse cx={100} cy={152} rx={99} ry={40} fill="#8ff0e2" opacity={0.75} /><ellipse cx={100} cy={150} rx={93} ry={34} fill="#fff" opacity={0.85} />
      <path d="M8 146Q24 70 100 70T192 146q-18 36 -92 36T8 146z" fill={fill('sand')} />
      <path d="M56 96Q70 24 86 14h28q16 10 30 82z" fill={fill(awake ? 'leaf' : 'stone')} /><path d="M84 15h32q8 14 8 22q-7 9 -12 0q-6 11 -12 1q-6 10 -12 0q-6 7 -12 -2q2 -12 8 -21z" fill={awake ? '#ff8fb3' : '#e6ebf6'} />
      <path d="M18 116Q30 72 100 80V104q-14 9 -26 1q-14 13 -28 4q-14 14 -28 7z" fill={fill(left ? 'leaf' : 'stone')} />
      <path d="M182 116Q170 72 100 80V104q14 9 26 1q14 13 28 4q14 14 28 7z" fill={fill(right ? 'leafDark' : 'stone')} />
      <g className={left ? '' : 'droop'}><Palm x={40} y={86} lean={-14} tall={64} dry={!left} /><Palm x={58} y={84} lean={6} tall={46} dry={!left} coconuts={left} /></g>
      <g className={right ? '' : 'droop'}><Palm x={160} y={86} lean={14} tall={62} dry={!right} /><Palm x={142} y={84} lean={-5} tall={46} dry={!right} coconuts={right} /></g>
      {awake ? <><Eyes x={100} y={128} r={12} gap={56} /><Smile x={100} y={140} w={24} open /></> : (
        <g fill="none" stroke="#2c2f52" strokeWidth={5.5} strokeLinecap="round"><path d="M61 126q11 10 22 0M117 126q11 10 22 0" /><path d="M94 146q6 -5 12 0" /></g>
      )}
      <circle cx={52} cy={142} r={7} fill="#ff8fa3" opacity={0.5} /><circle cx={148} cy={142} r={7} fill="#ff8fa3" opacity={0.5} />
      {!awake && (
        <g className="wish"><circle cx={118} cy={14} r={6} fill="#fff" /><circle cx={136} cy={-10} r={26} fill="#fff" stroke="#ffd0e0" strokeWidth={4} /><Flower x={136} y={-9} r={18} /></g>
      )}
      {left && <g className="pop-in"><Flower x={26} y={112} r={13} /><Flower x={48} y={104} r={11} color="#fff" heart="#ffc23d" /><g transform="translate(24 172) scale(.62)"><Friend kind="monkey" /></g></g>}
      {right && <g className="pop-in"><Flower x={174} y={112} r={13} color="#ffb52e" heart="#fff" /><Flower x={152} y={104} r={11} color="#a98bff" /><g transform="translate(177 172) scale(.62)"><Friend kind="penguin" /></g></g>}
      {awake && <g className="pop-in"><g transform="translate(100 22) scale(.7)"><Friend kind="parrot" hat="crown" /></g><Flower x={76} y={92} r={12} color="#ff8f5c" /><Flower x={100} y={98} r={13} /><Flower x={124} y={92} r={12} color="#fff" heart="#ffc23d" /><Flower x={82} y={176} r={9} color="#a98bff" /><Flower x={118} y={176} r={9} color="#ffb52e" heart="#fff" /></g>}
    </g>
  );
}

// Stickers

const Waves = () => <path d="M4 84q8 -8 16 0t16 0t16 0t16 0t16 0t12 0" stroke="#8fe0ff" strokeWidth={5} strokeLinecap="round" fill="none" />;

export const Submarine = () => (
  <g>
    <path d="M52 26V10h12" stroke="#f0a020" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" /><circle cx={66} cy={10} r={5} fill="#8fd8f5" />
    <path d="M36 34q0 -12 10 -12h14q10 0 10 12z" fill="#f0a020" /><path d="M10 42L-2 32v44l12 -10z" fill="#ff8f5c" />
    <rect x={5} y={32} width={91} height={48} rx={24} fill={fill('yellow')} /><path d="M7 62h87q-6 18 -23 18H29Q12 80 7 62z" fill="#f0a020" opacity={0.55} />
    <circle cx={30} cy={53} r={11} fill={fill('glass')} stroke="#fff" strokeWidth={4} /><circle cx={30} cy={56} r={5.5} fill="#ff8fb3" />
    <Eyes x={70} y={50} r={7.5} gap={20} look={[0.5, 0]} /><Smile x={72} y={62} w={13} open />
    <circle cx={92} cy={22} r={4} fill="#d9f7ff" /><circle cx={84} cy={12} r={3} fill="#d9f7ff" />
  </g>
);

export const Speedboat = () => (
  <g>
    <path d="M2 52l-10 -6M0 62l-12 0" stroke="#fff" strokeWidth={5} strokeLinecap="round" />
    <path d="M40 48L50 28h22q8 0 10 20z" fill={fill('glass')} /><g transform="translate(34 14) scale(.34)"><Animal trail="big" hat="sailor" /></g>
    <path d="M4 48h92q6 0 2 8q-10 26 -30 26H24Q8 82 4 48z" fill={fill('teal')} /><path d="M4 48h92q6 0 2 8l-1 3q-46 7 -91 0z" fill="#fff" />
    <Eyes x={72} y={66} r={5.6} gap={14} look={[0.6, 0]} /><Smile x={75} y={75} w={9} /><path d="M14 66l24 0M18 73h16" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.6} /><Waves />
  </g>
);

export const PirateShip = () => (
  <g>
    <path d="M34 54V-2M66 54V8" stroke="#855335" strokeWidth={5} strokeLinecap="round" />
    <path d="M14 6q22 7 42 0q5 18 0 34q-22 7 -42 0q5 -17 0 -34z" fill="#fff" /><path d="M54 16q14 5 28 0q4 12 0 24q-14 5 -28 0q3 -12 0 -24z" fill="#ff8f70" />
    <g transform="translate(35 23)"><circle cy={-2} r={8} fill="#39406b" /><path d="M-9 9l18 -6M-9 3l18 6" stroke="#39406b" strokeWidth={3.6} strokeLinecap="round" /><circle cx={-3} cy={-3} r={2} fill="#fff" /><circle cx={3} cy={-3} r={2} fill="#fff" /></g>
    <path className="flag" d="M34 -2l-16 -5l16 -6z" fill="#39406b" />
    <path d="M2 44h18v8h58v-8h18q4 0 2 6q-6 32 -26 32H26Q8 82 1 50q-1 -6 1 -6z" fill={fill('wood')} /><path d="M5 60h89" stroke="#7a4a2e" strokeWidth={3} opacity={0.5} />
    <Eyes x={74} y={62} r={6} gap={15} look={[0.6, 0]} /><Smile x={76} y={72} w={10} /><circle cx={24} cy={68} r={5} fill="#5a3422" /><circle cx={42} cy={69} r={5} fill="#5a3422" /><Waves />
  </g>
);

export const Whale = ({ horn = false }: { horn?: boolean }) => (
  <g>
    <path d="M44 24Q42 6 30 2M48 24Q50 6 62 2" stroke="#8fe0ff" strokeWidth={6} strokeLinecap="round" fill="none" />
    <path d="M14 50Q-2 42 0 26Q12 28 17 36Q24 26 34 30Q32 44 22 52z" fill="#2f6fbe" />
    <path d="M12 46Q24 58 34 40Q46 24 68 26Q98 30 97 58Q92 82 58 82Q18 82 12 46z" fill={fill(horn ? 'teal' : 'blue')} /><path d="M34 74Q62 74 96 60Q90 82 58 82Q44 82 34 74z" fill="#eaf8ff" />
    {horn && <path d="M84 34L100 2L93 38z" fill={fill('gold')} />}
    <Eyes x={76} y={50} r={6} gap={18} look={[0.4, 0]} /><Smile x={78} y={62} w={14} /><circle cx={60} cy={59} r={4.4} fill="#ff8fa3" opacity={0.7} /><Waves />
  </g>
);

export const Seahorse = () => (
  <g>
    <path d="M62 86Q36 98 34 80Q36 70 46 76" stroke="#ffb52e" strokeWidth={9} strokeLinecap="round" fill="none" />
    <path d="M42 40Q26 52 32 62Q40 60 46 54z" fill="#ff8f5c" /><path d="M42 22Q30 46 46 60Q62 72 58 88Q76 78 70 58Q64 46 70 34z" fill={fill('yellow')} />
    <path d="M54 52q8 12 9 22" stroke="#fff" strokeWidth={5} strokeDasharray="1 9" strokeLinecap="round" fill="none" />
    <path d="M36 14L34 2L44 8L50 -4L55 8L66 4L62 16z" fill="#ff8f5c" stroke="#ff8f5c" strokeWidth={3} strokeLinejoin="round" />
    <path d="M70 26h20q5 5 0 11H68z" fill="#ffc23d" /><circle cx={54} cy={27} r={20} fill={fill('yellow')} /><Eyes x={59} y={24} r={6.4} gap={17} look={[0.4, 0]} /><circle cx={50} cy={35} r={4} fill="#ff8fa3" opacity={0.7} /><path d="M70 38q7 4 12 1" stroke="#a0541c" strokeWidth={2.6} strokeLinecap="round" fill="none" />
  </g>
);
