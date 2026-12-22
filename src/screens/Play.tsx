import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Address } from '../address.ts';
import { duckMusic, play, speak } from '../audio/audio.ts';
import { distance } from '../engine/grid.ts';
import { getLevel, getSurprise } from '../engine/levels.ts';
import { hintCells } from '../engine/solve.ts';
import type { Cell, Level, Obstruction, State } from '../engine/types.ts';
import { listenToKeys } from '../input/keys.ts';
import { listenToPointer } from '../input/pointer.ts';
import { planJourney } from '../journey.ts';
import { getSave, lookOf, nextLook, updateSave, winsOf, withPresent, withWin } from '../save.ts';
import { frameClock } from '../session/clock.ts';
import { ARRIVE_MS, PACES, seenAt, Session, type SessionEvent } from '../session/session.ts';
import { THEMES } from '../themes/index.tsx';
import { thingOf, type Thing } from '../themes/types.ts';
import { Board, MomentSky } from '../view/Board.tsx';
import { RoundButton, SoundButton } from '../view/controls.tsx';
import { HomeIcon } from '../view/Icons.tsx';
import { cellAt, dirFromScreen, dirToScreen, toScreen } from '../view/layout.ts';
import { Particles, reducedMotion } from '../view/particles.ts';
import { travel, type Point } from '../view/travel.ts';
import { useStage, type Stage } from '../view/useStage.ts';
import { Slots } from './Slots.tsx';
import { Win, type Prize } from './Win.tsx';

export type PlayAddress = Extract<Address, { screen: 'play' | 'surprise' }>;

const AHEAD = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] } as const;

/** Levels with a hand that shows what to tap, until the first delivery. */
const TAUGHT = { little: [1, 3], big: [1] } as const;

/** A level. A new address or a replay starts a new visit, so nothing carries over from the last one. */
export function Play({ address }: { address: PlayAddress }) {
  const [visit, setVisit] = useState(0);
  return <Visit key={visit} address={address} onReplay={() => setVisit(visit + 1)} />;
}

function Visit({ address, onReplay }: { address: PlayAddress; onReplay: () => void }) {
  const { world, trail } = address;
  const theme = THEMES[world];
  const number = address.screen === 'play' ? address.level : null;
  const [level] = useState(() => (address.screen === 'play' ? getLevel(world, trail, address.level) : getSurprise(trail, address.seed, nextLook(getSave(), world) === null)));
  // A present changes the look at the moment of the win, but the child sees it only when the present opens.
  const [look] = useState(() => lookOf(getSave(), world));
  const [prize, setPrize] = useState<Prize | null>(null);
  const [session] = useState(() => new Session(level, PACES[trail], frameClock));
  const view = useSyncExternalStore(session.subscribe, session.getView);

  const worldRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particles | null>(null);
  /** The target of the latest delivery. The prize flies out of it. */
  const helped = useRef(0);
  const stage = useStage(worldRef, stageRef, level);
  const latest = useRef(stage);
  latest.current = stage;

  useEffect(() => {
    const flying = new Particles(canvasRef.current!);
    particles.current = flying;
    return () => flying.dispose();
  }, []);

  useEffect(() => {
    if (stage) particles.current?.resize(stage.width, stage.height);
  }, [stage]);

  useEffect(() => {
    speak(level.pickups.length > 0 ? theme.lines.fetch : theme.lines.deliver);
    const visible = () => (document.hidden ? session.pause() : session.resume());
    const blur = () => session.clearInput();
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('blur', blur);
      session.dispose();
      duckMusic(false);
    };
  }, [session, level, theme]);

  // Input
  useEffect(() => {
    const turned = () => latest.current?.layout.turned ?? false;
    const cell = (x: number, y: number): Cell => {
      const now = latest.current;
      const box = stageRef.current!.getBoundingClientRect();
      return now ? cellAt(now.layout, x - box.left, y - box.top) : level.start;
    };
    const stopPointer = listenToPointer(worldRef.current!, {
      cellAt: cell,
      vehicle: () => session.getView().game.vehicle,
      vehicleDistance: (c) => distance(level, c, seenAt(session.getView())),
      steer: (c) => session.steer(c),
      follow: (c) => session.follow(c),
      push: (c) => session.push(c),
      moves: () => session.getView().moves,
      swipe: (dir, bumped) => session.swipe(dirFromScreen(turned(), dir), bumped),
      stop: () => session.clearInput(),
      tapVehicle: () => {
        play(theme.sounds.horn);
        session.showHint();
      },
    });
    const stopKeys = listenToKeys({
      hold: (dir) => {
        const held = dirFromScreen(turned(), dir);
        session.hold(held);
        return () => session.release(held);
      },
    });
    return () => {
      stopPointer();
      stopKeys();
    };
  }, [session, level, theme]);

  // Sound, sparkle and saving
  useEffect(
    () =>
      session.on((event) => {
        if (event.type === 'arrived') helped.current = event.target;
        // Saved as soon as it is won, so leaving during the last spray keeps the sticker.
        if (event.type === 'won') win();
        const thing = touchedThing(event, level);
        playEvent(event, session.getView().game, thing);
        fly(event);
      }),
    // The listeners read the latest layout through refs.
    [session],
  );

  function win() {
    // The prize is chosen from the same save that it goes into.
    updateSave((save) => {
      if (number !== null) {
        setPrize({ kind: 'sticker', n: number, fresh: !winsOf(save, world, trail).includes(number) });
        return withWin(save, world, trail, number);
      }
      const found = nextLook(save, world);
      setPrize(found === null ? { kind: 'party', look } : { kind: 'look', look: found });
      return withPresent(save, world);
    });
  }

  function touchedThing(event: SessionEvent, { pieces }: Level): Thing | null {
    if (event.type !== 'bumped' && event.type !== 'played') return null;
    const into: Obstruction = event.into;
    if (into.kind === 'patrol') return theme.patrol;
    return into.kind === 'piece' ? thingOf(theme, pieces[into.index]!) : null;
  }

  function playEvent(event: SessionEvent, game: State, thing: Thing | null) {
    switch (event.type) {
      case 'moved':
        return play(event.via === null ? theme.sounds.step : theme.sounds.link);
      case 'bumped':
        play('edge');
        if (thing) play(thing.sound, { delay: 0.05 });
        else if (event.into.kind === 'target') play('happy', { delay: 0.05 });
        else if (event.into.kind === 'gate') play('no', { delay: 0.05 });
        return;
      case 'played':
        return play(thing?.sound ?? 'happy');
      case 'called':
        return play('call', { delay: 0.25 });
      case 'emerged':
        return play('whoosh');
      case 'noRoad':
        return play('edge');
      case 'needsPower':
        return play('need');
      case 'pickedUp':
        return play('pickup', { count: level.pickups.length - game.pickups.length, delay: 0.1 });
      case 'gateOpened':
        play('button', { delay: 0.1 });
        return play('gate', { delay: 0.2 });
      case 'arrived':
        return play(theme.sounds.arrive);
      case 'settled':
        return play('happy');
      case 'winShown':
        duckMusic(true);
        speak(number === null ? theme.lines.present : theme.lines.win[number % theme.lines.win.length]!);
        return play('win');
    }
  }

  function fly(event: SessionEvent) {
    const air = particles.current;
    const now = latest.current;
    if (!air || !now) return;
    const size = now.layout.cell;
    const centre = (cell: Cell, lift = 0.5) => centreOf(now, cell, lift);
    const { game } = session.getView();
    switch (event.type) {
      case 'moved': {
        const { x, y } = centre(event.from, 0.76);
        return air[theme.particles.trail](x, y, size);
      }
      case 'emerged':
      case 'noRoad': {
        const { x, y } = centre(event.cell);
        return theme.particles.bump === 'splash' ? air.splash(x, y, size) : air.puff(x, y, size);
      }
      case 'played': {
        if (event.into.kind !== 'target') return;
        const { x, y } = middle(now, level.targets[event.into.index]!.cells);
        return air.sparkle(x, y, size);
      }
      case 'called':
        return air.comet(event.road.map((c) => centre(c)), size);
      case 'bumped': {
        const from = centre(game.vehicle);
        const [dx, dy] = AHEAD[dirToScreen(now.layout.turned, event.dir)];
        const [x, y] = [from.x + dx * size * 0.5, from.y + dy * size * 0.5];
        return theme.particles.bump === 'splash' ? air.splash(x, y, size) : air.puff(x, y, size);
      }
      case 'pickedUp':
      case 'gateOpened': {
        const { x, y } = centre(event.type === 'pickedUp' ? event.cell : level.gates[event.gate]!.cell);
        return air.sparkle(x, y, size);
      }
      case 'arrived': {
        const { cells } = level.targets[event.target]!;
        const to = middle(now, cells, 0.35);
        const wide = size * (cells.length > 1 ? 1.8 : 1);
        air.stream(theme.particles.stream, centre(game.vehicle, 0.35), to, wide, ARRIVE_MS * 0.7);
        if (theme.particles.steam) air.steam(to.x, to.y, wide, ARRIVE_MS);
        return;
      }
      case 'winShown':
        air.confetti(now.width, now.height, reducedMotion() ? 700 : 2600);
        if (!reducedMotion()) air.fireworks(now.width, now.height, 2600);
    }
  }

  const { game } = view;
  const hand = useMemo(() => {
    const taught: readonly number[] = TAUGHT[trail];
    if (number === null || !taught.includes(number) || game.given.some((n) => n > 0)) return null;
    // The next thing worth a tap: what to fetch, and then where to bring it.
    return hintCells(game).at(-1) ?? null;
  }, [game, trail, number]);

  function onNext(button: Point) {
    if (number !== null) planJourney({ world, trail, from: number });
    travel({ screen: 'trail', world, trail }, 'out', button);
  }

  const prizeFrom = (): Point => {
    const now = latest.current;
    const box = worldRef.current?.getBoundingClientRect();
    if (!now || !box) return { x: 0, y: 0 };
    const { x, y } = middle(now, level.targets[helped.current]!.cells);
    return { x: box.x + x, y: box.y + y };
  };

  return (
    <div className={`play ${world}`} data-testid="play">
      <div className="world" ref={worldRef}>
        {stage && (
          <>
            <svg className="terrain" style={{ left: stage.left, top: stage.top }} width="1" height="1" aria-hidden>
              <g transform={`translate(${stage.layout.left} ${stage.layout.top}) scale(${stage.layout.cell / 100})`}>
                <theme.Terrain level={level} layout={stage.layout} ground={stage.ground} />
              </g>
            </svg>
            <div className="weather"><theme.Weather /></div>
          </>
        )}
        <div className="stage" ref={stageRef}>
          {stage && (
            // A new size starts a new board, so nothing slides across the screen when the tablet turns.
            <Board
              key={`${stage.layout.cell} ${stage.layout.turned} ${stage.layout.left} ${stage.layout.top}`}
              view={view}
              theme={theme}
              layout={stage.layout}
              stepMs={PACES[trail].stepMs}
              hand={view.status === 'playing' && !view.flowing && view.hint.length === 0 ? hand : null}
              look={look}
              driver={trail}
            />
          )}
        </div>
        <MomentSky level={level} over={game.won} />
      </div>
      <canvas className="air" ref={canvasRef} aria-hidden />
      <div className="hud">
        <RoundButton testId="home" label="Back to the trail" onPress={(at) => travel({ screen: 'trail', world, trail }, 'out', at)}><HomeIcon /></RoundButton>
        <Slots game={view.game} theme={theme} />
        <SoundButton />
      </div>
      {view.status === 'won' && prize && (
        <Win
          theme={theme}
          trail={trail}
          prize={prize}
          friend={theme.friends[(number ?? level.start) % theme.friends.length]!}
          from={prizeFrom()}
          onNext={onNext}
          onReplay={onReplay}
        />
      )}
    </div>
  );
}

/** The middle of a cell, in CSS pixels from the world's top left corner. */
function centreOf(stage: Stage, cell: Cell, lift = 0.5): Point {
  const { layout } = stage;
  const { x, y } = toScreen(layout, cell);
  return { x: stage.left + layout.left + (x + 0.5) * layout.cell, y: stage.top + layout.top + (y + lift) * layout.cell };
}

function middle(stage: Stage, cells: readonly Cell[], lift = 0.5): Point {
  const points = cells.map((c) => centreOf(stage, c, lift));
  const mean = (pick: (p: Point) => number) => points.reduce((sum, p) => sum + pick(p), 0) / points.length;
  return { x: mean((p) => p.x), y: mean((p) => p.y) };
}
