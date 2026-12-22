import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { newSurprise, type Address } from '../address.ts';
import { play } from '../audio/audio.ts';
import { LEVELS } from '../engine/levels.ts';
import type { Dir, Trail, World } from '../engine/types.ts';
import { takeJourney } from '../journey.ts';
import { lookOf, updateSave, useSave, winsOf, withOtherLook } from '../save.ts';
import { Art, fill } from '../themes/common.tsx';
import { Animal, Friend, type HatName } from '../themes/friends.tsx';
import { THEMES } from '../themes/index.tsx';
import type { Theme } from '../themes/types.ts';
import { RoundButton, SoundButton } from '../view/controls.tsx';
import { HomeIcon } from '../view/Icons.tsx';
import { Particles, reducedMotion } from '../view/particles.ts';
import { travel, type Point } from '../view/travel.ts';
import { StickerBadge } from './StickerBadge.tsx';
import { GiftBox } from './Win.tsx';

/** Where the ten stops and the present stand, as percentages of the map: upright, and on its side. */
const TALL: readonly (readonly [number, number])[] = [[17, 90], [49, 86], [81, 89], [83, 67], [51, 64], [18, 67], [18, 44], [50, 41], [82, 44], [72, 21], [30, 19]];
const WIDE: readonly (readonly [number, number])[] = [[9, 78], [25, 84], [41, 77], [57, 84], [73, 77], [90, 80], [88, 43], [71, 39], [53, 45], [35, 39], [14, 43]];

const SURPRISE = LEVELS + 1;

// After Next, in milliseconds: the vehicle sets off, drives, and the next level opens.
const SET_OFF_MS = 350;
const DRIVE_MS = 1050;
const ARRIVED_MS = 150;
const PARADE_MS = 4300;
const BURST_MS = 1500;

type Map = {
  readonly width: number;
  readonly height: number;
  readonly sky: number;
  readonly stop: number;
  readonly stops: readonly Point[];
  /** The road as points, `STEPS` for each stretch from one stop to the next. */
  readonly road: readonly Point[];
};

const STEPS = 14;

/** Lays the trail out in CSS pixels, below the buttons in portrait and beside them in landscape. */
function layOut(width: number, height: number, left: number, top: number): Map {
  const stop = Math.min(116, Math.max(64, Math.min(width, height) * 0.135));
  const wide = width > height;
  const stops = (wide ? WIDE : TALL).map(([x, y]) => ({ x: left + (x / 100) * (width - left), y: top + (y / 100) * (height - top) }));
  const road: Point[] = [stops[0]!];
  for (let i = 1; i < stops.length; i++) {
    const [a, b, c, d] = [stops[Math.max(0, i - 2)]!, stops[i - 1]!, stops[i]!, stops[Math.min(stops.length - 1, i + 1)]!];
    for (let s = 1; s <= STEPS; s++) {
      const t = s / STEPS;
      const at = (k: 'x' | 'y') =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      road.push({ x: at('x'), y: at('y') });
    }
  }
  return { width, height, sky: Math.max(54, Math.min(130, height * 0.13)), stop, stops, road };
}

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

type Decor = Point & { readonly index: number; readonly size: number };

/** Fills the land beside the trail, and keeps clear of the road, the stops and the homes. */
function plant({ width, height, sky, stop, stops, road }: Map, { roadside: kinds, roadsideGap }: Theme, homes: readonly Point[]): Decor[] {
  const placed: Decor[] = [];
  const gap = stop * 0.42;
  let n = 0;
  for (let y = sky + stop * 0.5; y < height + stop * 0.3; y += gap) {
    for (let x = 0; x < width + stop * 0.4; x += gap) {
      n++;
      const roll = Math.abs(Math.sin(n * 127.1 + 311.7)) * 1000;
      const spot = { x: x + ((roll * 7) % 1 - 0.5) * gap * 0.7, y: y + ((roll * 13) % 1 - 0.5) * gap * 0.6 };
      const fits = (size: number) =>
        road.every((p) => far(p, spot) > size * 0.36 + stop * 0.32) &&
        stops.every((p) => far(p, spot) > size * 0.4 + stop * 0.52) &&
        homes.every((p) => far(p, spot) > size * 0.38 + stop * 0.36) &&
        placed.every((p) => far(p, spot) > (p.size + size) * roadsideGap);
      // Where the next kind is too big or has a twin close by, the first other one that fits goes in.
      for (let i = 0; i < kinds.length; i++) {
        const index = (placed.length + i) % kinds.length;
        const size = kinds[index]!.size * stop * 0.92;
        if (!fits(size) || placed.some((p) => p.index === index && far(p, spot) < stop * 2.1)) continue;
        placed.push({ ...spot, index, size });
        break;
      }
    }
  }
  return placed.sort((a, b) => a.y - b.y);
}

const box = ({ x, y }: Point, size: number): CSSProperties => ({ left: x - size / 2, top: y - size / 2, width: size, height: size });

type Phase = 'still' | 'driving' | 'parade' | 'bursting';

export function TrailMap({ world, trail }: { world: World; trail: Trail }) {
  const theme = THEMES[world];
  const save = useSave();
  const wins = winsOf(save, world, trail);
  const look = lookOf(save, world);
  const screen = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [map, setMap] = useState<Map | null>(null);
  const [journey] = useState(() => takeJourney(world, trail));
  const [phase, setPhase] = useState<Phase>(journey ? 'driving' : 'still');

  useLayoutEffect(() => {
    const measure = () => {
      const { clientWidth, clientHeight } = screen.current!;
      const wide = clientWidth > clientHeight;
      const safe = getComputedStyle(screen.current!);
      setMap(layOut(clientWidth, clientHeight, wide ? 76 + (parseFloat(safe.paddingLeft) || 0) : 0, wide ? 0 : 68 + (parseFloat(safe.paddingTop) || 0)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // The next stop is the first one not yet won. After the last, it is the present.
  const next = Array.from({ length: LEVELS }, (_, i) => i + 1).find((n) => !wins.includes(n)) ?? SURPRISE;
  const parkedAt = journey ? journey.from + 1 : next;

  const enter = (n: number) => {
    const address: Address = n === SURPRISE ? newSurprise(world, trail) : { screen: 'play', world, trail, level: n };
    travel(address, 'in', map?.stops[n - 1]);
  };
  const enterLatest = useRef(enter);
  useLayoutEffect(() => void (enterLatest.current = enter));

  // After Next the map plays by itself, and then the next level opens.
  useEffect(() => {
    if (!journey) return;
    const timers: number[] = [];
    const after = (ms: number, run: () => void) => timers.push(window.setTimeout(run, ms));
    const drive = SET_OFF_MS + DRIVE_MS;
    after(SET_OFF_MS, () => play(theme.sounds.horn));
    if (journey.from < LEVELS) after(drive + ARRIVED_MS, () => enterLatest.current(journey.from + 1));
    else {
      after(drive, () => {
        setPhase('parade');
        play('parade');
      });
      after(drive + PARADE_MS, () => {
        setPhase('bursting');
        play('gate');
      });
      after(drive + PARADE_MS + BURST_MS * 0.6, () => play('burst'));
      after(drive + PARADE_MS + BURST_MS, () => enterLatest.current(SURPRISE));
    }
    return () => timers.forEach(clearTimeout);
  }, [journey, theme]);

  useEffect(() => {
    if (phase !== 'parade' || reducedMotion()) return;
    const air = new Particles(canvas.current!);
    const { clientWidth, clientHeight } = screen.current!;
    air.resize(clientWidth, clientHeight);
    air.confetti(clientWidth, clientHeight, PARADE_MS);
    return () => air.dispose();
  }, [phase]);

  const homes = useMemo(() => (map ? map.stops.slice(0, LEVELS).map((_, i) => homeOf(map, i)) : []), [map]);
  const decor = useMemo(() => (map ? plant(map, theme, homes) : []), [map, homes, theme]);

  return (
    <main className={`screen trail ${world}`} data-testid="trail" ref={screen}>
      {map && (
        <>
          <svg className="map-ground" width={map.width} height={map.height} aria-hidden>
            <theme.MapGround width={map.width} height={map.height} sky={map.sky} />
            {['edge', 'top', 'dash'].map((part) => <path key={part} className={`way-${part}`} d={`M${map.road.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`} />)}
          </svg>
          {decor.map((d) => {
            const { Art: Drawing } = theme.roadside[d.index]!;
            return <div key={`${d.x},${d.y}`} className="map-decor" style={box(d, d.size)}><Art><Drawing /></Art></div>;
          })}
          {homes.map((home, i) => wins.includes(i + 1) && (
            <div key={i} className="map-home" style={box(home, map.stop * 0.86)}><Art><theme.Target look="done" variant={i + 1} /></Art></div>
          ))}
          {map.stops.map((at, i) => {
            const n = i + 1;
            const surprise = n === SURPRISE;
            const state = wins.includes(n) ? 'done' : n === next ? 'next' : surprise && wins.includes(LEVELS) ? 'done' : 'asleep';
            return (
              <Stop key={n} n={n} state={state} style={box(at, map.stop)} label={surprise ? 'Surprise level' : `Level ${n}`} onOpen={() => enter(n)}>
                {surprise ? (
                  <div className={phase === 'bursting' ? 'gift bursting' : phase === 'parade' ? 'gift eager' : 'gift'}><GiftBox awake={state !== 'asleep'} /></div>
                ) : state === 'done' ? (
                  <StickerBadge sticker={theme.stickers[trail][i]!} />
                ) : (
                  <Disc n={n} awake={state === 'next'} />
                )}
              </Stop>
            );
          })}
          <Rider
            key={parkedAt}
            theme={theme}
            trail={trail}
            look={look}
            map={map}
            from={journey ? journey.from : null}
            to={parkedAt}
            onPress={() => {
              play(theme.sounds.horn);
              updateSave((s) => withOtherLook(s, world));
            }}
          />
          {(phase === 'parade' || phase === 'bursting') && <Parade theme={theme} map={map} />}
        </>
      )}
      <canvas ref={canvas} className="air" />
      <div className="hud">
        <RoundButton testId="home" label="Home" onPress={(at) => travel({ screen: 'title' }, 'out', at)}><HomeIcon /></RoundButton>
        <div className="who"><svg viewBox="-4 -14 108 112" aria-hidden><Animal trail={trail} /></svg></div>
        <SoundButton />
      </div>
      {phase !== 'still' && journey && (
        <button type="button" className="skip" data-testid="skip" aria-label="Go on" onClick={() => enter(journey.from + 1)} />
      )}
    </main>
  );
}

/** The rescued house or island stands behind its stop. */
const homeOf = ({ stops, stop }: Map, i: number): Point => ({ x: stops[i]!.x + stop * (i % 2 ? 0.42 : -0.3), y: stops[i]!.y - stop * 0.86 });

type RiderProps = { theme: Theme; trail: Trail; look: number; map: Map; from: number | null; to: number; onPress: () => void };

/** The vehicle beside its stop. It drives here from the last one after a win, and a tap changes its look. */
function Rider({ theme, trail, look, map, from, to, onPress }: RiderProps) {
  const button = useRef<HTMLButtonElement>(null);
  const [hops, setHops] = useState(0);
  const size = Math.max(60, map.stop * 0.95);
  const lift = map.stop * 0.5 + size * 0.42;
  const end = map.stops[to - 1]!;
  const start = from === null ? end : map.stops[from - 1]!;
  const [dx, dy] = [end.x - start.x, end.y - start.y];
  const facing: Dir = from === null ? 'right' : Math.abs(dx) > Math.abs(dy) * 0.6 ? (dx < 0 ? 'left' : 'right') : 'up';

  useLayoutEffect(() => {
    if (from === null || reducedMotion()) return;
    const stretch = map.road.slice((from - 1) * STEPS, (to - 1) * STEPS + 1);
    const drive = button.current!.animate(
      { transform: stretch.map((p) => `translate(${p.x - end.x}px, ${p.y - end.y}px)`) },
      { delay: SET_OFF_MS, duration: DRIVE_MS, easing: 'ease-in-out', fill: 'backwards' },
    );
    return () => drive.cancel();
  }, [map, from, to, end]);

  return (
    <button
      ref={button}
      type="button"
      className="rider"
      style={box({ x: end.x, y: end.y - lift }, size)}
      data-testid="trail-vehicle"
      data-look={look}
      aria-label={`Change the look: ${theme.looks[look]!.name}`}
      onClick={() => {
        setHops(hops + 1);
        onPress();
      }}
    >
      <div key={hops} className={hops ? 'rider-art hopping' : 'rider-art'}><Art><theme.Vehicle facing={facing} load={2} look={theme.looks[look]!} driver={trail} /></Art></div>
    </button>
  );
}

const HATS: readonly (HatName | undefined)[] = ['party', 'crown', undefined, 'party', 'flowers', 'party', undefined, 'wizard', 'party', 'pirate'];

/** The ten friends of this trail walk up the road and gather round the present. */
function Parade({ theme, map }: { theme: Theme; map: Map }) {
  const line = useRef<HTMLDivElement>(null);
  const size = map.stop * 0.92;
  const gift = map.stops.at(-1)!;
  const side = Math.min(map.width - size * 2.6, Math.max(size * 2.6, gift.x));
  useLayoutEffect(() => {
    if (reducedMotion()) return;
    const road = map.road.slice(6 * STEPS);
    const walks = [...line.current!.children].map((friend, i) => {
      const home = seat(i, side, gift, size, map);
      return friend.animate(
        { transform: [...road, home].map((p) => `translate(${p.x - home.x}px, ${p.y - home.y}px)`), opacity: [0, 1, ...road.slice(1).map(() => 1)] },
        { delay: i * 150, duration: PARADE_MS - 1900, easing: 'linear', fill: 'backwards' },
      );
    });
    return () => walks.forEach((walk) => walk.cancel());
  }, [map]);
  return (
    <div className="parade" data-testid="parade" ref={line}>
      {HATS.map((hat, i) => (
        <svg key={i} viewBox="-42 -112 84 116" style={{ ...box(seat(i, side, gift, size, map), size), zIndex: i < 5 ? 1 : 2 }} aria-hidden>
          <g className="jumper" style={{ animationDelay: `${-i * 170}ms` }}><Friend kind={theme.friends[(i + 1) % theme.friends.length]!} hat={hat} /></g>
        </svg>
      ))}
    </div>
  );
}

/** Two rows of five in front of the present. */
const seat = (i: number, middle: number, gift: Point, size: number, { stop }: Map): Point => ({
  x: middle + ((i % 5) - 2) * size * 0.74 + (i < 5 ? 0 : size * 0.3),
  y: gift.y + stop * 0.86 + (i < 5 ? 0 : size * 0.6),
});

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
      <div key={wiggles} className={wiggles ? 'stop-art locked-wobble' : 'stop-art'}>{children}</div>
    </button>
  );
}

const Disc = ({ n, awake }: { n: number; awake: boolean }) => (
  <svg className="badge" viewBox="0 0 120 120" aria-hidden>
    <circle cx={60} cy={66} r={52} fill="#1c2f5c" opacity={0.2} />
    <circle cx={60} cy={60} r={54} fill="#fff" opacity={awake ? 1 : 0.85} />
    <circle cx={60} cy={60} r={44} fill={awake ? fill('orange') : '#b9c5dc'} />
    <path d="M27 46Q36 26 58 24" stroke="#fff" strokeWidth={6} strokeLinecap="round" fill="none" opacity={awake ? 0.7 : 0.4} />
    <text x={60} y={80} textAnchor="middle" className="number" fill="#fff" opacity={awake ? 1 : 0.9}>{n}</text>
  </svg>
);
