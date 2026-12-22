import { useState, type CSSProperties, type ReactNode } from 'react';
import { go, newSurprise } from '../address.ts';
import { play } from '../audio/audio.ts';
import { LEVELS } from '../engine/levels.ts';
import type { Trail, World } from '../engine/types.ts';
import { useSave, winsOf } from '../save.ts';
import { Art, fill, Star } from '../themes/common.tsx';
import { THEMES } from '../themes/index.tsx';
import { RoundButton, SoundButton } from '../view/controls.tsx';
import { HomeIcon } from '../view/Icons.tsx';
import { StickerBadge } from './StickerBadge.tsx';
import { Animal } from './Title.tsx';

type Point = readonly [number, number];

/** Where the ten stops and the surprise stand, as a percentage of the map. CSS picks the set that fits the screen. */
const TALL: readonly Point[] = [[17, 89], [48, 85], [80, 88], [83, 66], [51, 63], [18, 66], [18, 43], [50, 40], [82, 43], [70, 18], [31, 17]];
const WIDE: readonly Point[] = [[9, 72], [25, 78], [41, 71], [57, 78], [73, 71], [90, 74], [88, 31], [71, 25], [53, 32], [35, 25], [14, 29]];

const DECOR_TALL: readonly Point[] = [[33, 76], [50, 52], [80, 30], [16, 30]];
const DECOR_WIDE: readonly Point[] = [[17, 53], [49, 54], [66, 51], [33, 52]];

const SURPRISE = LEVELS + 1;

function curve(points: readonly Point[]): string {
  let d = `M${points[0]![0]} ${points[0]![1]}`;
  for (let i = 1; i < points.length; i++) {
    const [a, b, c, e] = [points[Math.max(0, i - 2)]!, points[i - 1]!, points[i]!, points[Math.min(points.length - 1, i + 1)]!];
    d += `C${b[0] + (c[0] - a[0]) / 5} ${b[1] + (c[1] - a[1]) / 5} ${c[0] - (e[0] - b[0]) / 5} ${c[1] - (e[1] - b[1]) / 5} ${c[0]} ${c[1]}`;
  }
  return d;
}

const spot = (tall: Point, wide: Point) => ({ '--tx': `${tall[0]}%`, '--ty': `${tall[1]}%`, '--wx': `${wide[0]}%`, '--wy': `${wide[1]}%` }) as CSSProperties;

export function TrailMap({ world, trail }: { world: World; trail: Trail }) {
  const theme = THEMES[world];
  const wins = winsOf(useSave(), world, trail);
  // The next stop is the first one not yet won. After the last, it is the surprise.
  const next = Array.from({ length: LEVELS }, (_, i) => i + 1).find((n) => !wins.includes(n)) ?? SURPRISE;
  const open = wins.includes(LEVELS);
  return (
    <main className={`screen trail ${world}`} data-testid="trail">
      <svg className="backdrop" viewBox="0 0 400 400" preserveAspectRatio="xMidYMin slice" aria-hidden><theme.TrailScene /></svg>
      <div className="hud">
        <RoundButton testId="home" label="Home" onPress={() => go({ screen: 'title' })}><HomeIcon /></RoundButton>
        <div className="who"><Animal trail={trail} /></div>
        <SoundButton />
      </div>
      <div className="map">
        {[{ points: TALL, name: 'tall' }, { points: WIDE, name: 'wide' }].map(({ points, name }) => (
          <svg key={name} className={`way ${name}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path d={curve(points)} className="way-edge" /><path d={curve(points)} className="way-top" /><path d={curve(points)} className="way-dash" />
          </svg>
        ))}
        {DECOR_TALL.map((tall, i) => {
          const thing = i === 0 ? theme.big[0]! : theme.scenery[i % theme.scenery.length]!;
          return <div key={i} className={i === 0 ? 'map-decor large' : 'map-decor'} style={spot(tall, DECOR_WIDE[i]!)}><Art size={i === 0 ? 2 : 1}><thing.Art /></Art></div>;
        })}
        {TALL.map((tall, i) => {
          const n = i + 1;
          const surprise = n === SURPRISE;
          const state = wins.includes(n) ? 'done' : n === next ? 'next' : surprise && open ? 'done' : 'asleep';
          return (
            <Stop
              key={n}
              n={n}
              state={state}
              style={spot(tall, WIDE[i]!)}
              label={surprise ? 'Surprise level' : `Level ${n}`}
              onOpen={() => go(surprise ? newSurprise(world, trail) : { screen: 'play', world, trail, level: n })}
            >
              {surprise ? <Gift awake={state !== 'asleep'} /> : state === 'done' ? <StickerBadge sticker={theme.stickers[i]!} gold={trail === 'big'} /> : <Disc n={n} awake={state === 'next'} />}
              {state === 'next' && <div className="parked"><Art><theme.Vehicle facing="right" load={1} /></Art></div>}
            </Stop>
          );
        })}
      </div>
    </main>
  );
}

type StopProps = { n: number; state: 'done' | 'next' | 'asleep'; style: CSSProperties; label: string; onOpen: () => void; children: ReactNode };

function Stop({ n, state, style, label, onOpen, children }: StopProps) {
  const [wiggles, setWiggles] = useState(0);
  return (
    <button
      type="button"
      className={`stop ${state}`}
      style={style}
      data-testid={`stop-${n}`}
      data-stop={n}
      data-state={state}
      aria-label={label}
      onClick={() => {
        if (state === 'asleep') {
          play('no');
          return setWiggles(wiggles + 1);
        }
        play('pop');
        onOpen();
      }}
    >
      <div key={wiggles} className={wiggles ? 'stop-art wiggle' : 'stop-art'}>{children}</div>
    </button>
  );
}

const Disc = ({ n, awake }: { n: number; awake: boolean }) => (
  <svg className="badge" viewBox="0 0 120 120" aria-hidden>
    <circle cx={60} cy={66} r={52} fill="#1c2f5c" opacity={0.2} />
    <circle cx={60} cy={60} r={54} fill="#fff" opacity={awake ? 1 : 0.75} />
    <circle cx={60} cy={60} r={44} fill={awake ? fill('orange') : '#b9c5dc'} />
    <path d="M27 46Q36 26 58 24" stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none" opacity={awake ? 0.7 : 0.4} />
    <text x={60} y={80} textAnchor="middle" className="number" fill="#fff" opacity={awake ? 1 : 0.85}>{n}</text>
  </svg>
);

const Gift = ({ awake }: { awake: boolean }) => (
  <svg className="badge" viewBox="0 0 120 120" aria-hidden opacity={awake ? 1 : 0.8}>
    <circle cx={60} cy={66} r={52} fill="#1c2f5c" opacity={0.2} />
    <circle cx={60} cy={60} r={54} fill="#fff" />
    <circle cx={60} cy={60} r={44} fill={awake ? fill('purple') : '#b9c5dc'} />
    <rect x={35} y={52} width={50} height={36} rx={6} fill={awake ? '#ff6fa3' : '#98a6c4'} /><rect x={31} y={42} width={58} height={16} rx={6} fill={awake ? '#ff8fb8' : '#a7b3cd'} />
    <path d="M55 42h10v46H55z" fill={awake ? '#ffe27a' : '#cfd8ea'} />
    <path d="M60 42Q38 40 42 28T60 42Q82 40 78 28T60 42z" fill="none" stroke={awake ? '#ffe27a' : '#cfd8ea'} strokeWidth={7} strokeLinejoin="round" />
    {awake && <Star x={92} y={26} r={11} color="#ffd257" />}
  </svg>
);
