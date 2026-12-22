import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { go, newSurprise, type Address } from '../address.ts';
import { duckMusic, play, speak } from '../audio/audio.ts';
import { getLevel, getSurprise, LEVELS } from '../engine/levels.ts';
import { distance, xOf, yOf } from '../engine/grid.ts';
import { hintCells } from '../engine/solve.ts';
import type { Cell, Level, State } from '../engine/types.ts';
import { listenToKeys } from '../input/keys.ts';
import { listenToPointer } from '../input/pointer.ts';
import { updateSave, withWin } from '../save.ts';
import { frameClock } from '../session/clock.ts';
import { ARRIVE_MS, PACES, Session, type SessionEvent } from '../session/session.ts';
import { THEMES } from '../themes/index.tsx';
import type { Thing } from '../themes/types.ts';
import { Board } from '../view/Board.tsx';
import { RoundButton, SoundButton } from '../view/controls.tsx';
import { HomeIcon } from '../view/Icons.tsx';
import { cellAt, dirFromScreen, dirToScreen, toScreen } from '../view/layout.ts';
import { Particles, reducedMotion } from '../view/particles.ts';
import { useStage } from '../view/useStage.ts';
import { Slots } from './Slots.tsx';
import { Win } from './Win.tsx';

export type PlayAddress = Extract<Address, { screen: 'play' | 'surprise' }>;

const AHEAD = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] } as const;

/** Levels that open with a hand showing where to tap. */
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
  const [level] = useState(() => (address.screen === 'play' ? getLevel(world, trail, address.level) : getSurprise(trail, address.seed)));
  const [session] = useState(() => new Session(level, PACES[trail], frameClock));
  const view = useSyncExternalStore(session.subscribe, session.getView);

  const worldRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particles | null>(null);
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
    const vehicle = () => session.getView().game.vehicle;
    const stopPointer = listenToPointer(worldRef.current!, {
      cellAt: cell,
      vehicle,
      nearVehicle: (c) => distance(level, c, vehicle()) <= 1,
      steer: (c) => session.steer(c),
      swipe: (dir) => session.press(dirFromScreen(turned(), dir)),
      tapVehicle: () => {
        play('horn', world);
        session.showHint();
      },
    });
    const stopKeys = listenToKeys({
      hold: (dir) => session.hold(dirFromScreen(turned(), dir)),
      release: (dir) => session.release(dirFromScreen(turned(), dir)),
    });
    return () => {
      stopPointer();
      stopKeys();
    };
  }, [session, level, world]);

  // Sound, sparkle and saving
  useEffect(
    () =>
      session.on((event) => {
        // Saved as soon as it is won, so leaving during the last spray keeps the sticker.
        if (event.type === 'won' && number !== null) updateSave((s) => withWin(s, world, trail, number));
        const thing = bumpedThing(event, level);
        playEvent(event, session.getView().game, thing);
        fly(event);
      }),
    // The listeners read the latest layout through refs.
    [session],
  );

  function bumpedThing(event: SessionEvent, { pieces }: Level): Thing | null {
    if (event.type !== 'bumped') return null;
    if (event.into.kind === 'patrol') return theme.patrol;
    if (event.into.kind !== 'piece') return null;
    const { kind, variant } = pieces[event.into.index]!;
    const things = kind === 'big' ? theme.big : kind === 'obstacle' ? theme.obstacles : theme.scenery;
    return things[variant % things.length]!;
  }

  function playEvent(event: SessionEvent, game: State, thing: Thing | null) {
    switch (event.type) {
      case 'moved':
        return play('step', world);
      case 'bumped':
        play('edge', world);
        if (thing) play(thing.sound, world, { delay: 0.05 });
        else if (event.into.kind === 'target') play('happy', world, { delay: 0.05 });
        else if (event.into.kind === 'gate') play('no', world, { delay: 0.05 });
        return;
      case 'needsPower':
        return play('need', world);
      case 'pickedUp':
        return play('pickup', world, { step: level.pickups.length - game.pickups.length, delay: 0.1 });
      case 'gateOpened':
        play('button', world, { delay: 0.1 });
        return play('gate', world, { delay: 0.2 });
      case 'arrived':
        play('arrive', world);
        return play('happy', world, { delay: 1 });
      case 'winShown':
        duckMusic(true);
        speak(theme.lines.win[(number ?? level.start) % theme.lines.win.length]!);
        return play('win', world);
    }
  }

  function fly(event: SessionEvent) {
    const air = particles.current;
    const now = latest.current;
    if (!air || !now) return;
    const size = now.layout.cell;
    const centre = (cell: Cell, lift = 0.5) => {
      const { x, y } = toScreen(now.layout, cell);
      return { x: now.left + now.layout.left + (x + 0.5) * size, y: now.top + now.layout.top + (y + lift) * size };
    };
    const { game } = session.getView();
    switch (event.type) {
      case 'moved': {
        const { x, y } = centre(event.from, 0.76);
        return air[theme.particles.trail](x, y, size);
      }
      case 'bumped': {
        const from = centre(game.vehicle);
        const [dx, dy] = AHEAD[dirToScreen(now.layout.turned, event.dir)];
        const [x, y] = [from.x + dx * size * 0.5, from.y + dy * size * 0.5];
        return theme.particles.bump === 'splash' ? air.splash(x, y, size) : air.puff(x, y, size);
      }
      case 'pickedUp':
      case 'gateOpened': {
        const { x, y } = centre(event.type === 'pickedUp' ? event.cell : level.gate!);
        return air.sparkle(x, y, size);
      }
      case 'arrived': {
        const to = centre(event.target, 0.35);
        air.stream(theme.particles.stream, centre(game.vehicle, 0.35), to, size, ARRIVE_MS * 0.7);
        if (theme.particles.steam) air.steam(to.x, to.y, size, ARRIVE_MS);
        return;
      }
      case 'winShown':
        air.confetti(now.width, now.height, reducedMotion() ? 700 : 2600);
        if (!reducedMotion()) air.fireworks(now.width, now.height, 2600);
    }
  }

  const hand = useMemo(() => {
    const taught: readonly number[] = TAUGHT[trail];
    if (number === null || !taught.includes(number)) return null;
    return firstCorner(level, session.getView().game);
  }, [level, session, trail, number]);

  const next = (): Address => {
    if (number === null) return newSurprise(world, trail);
    return number < LEVELS ? { screen: 'play', world, trail, level: number + 1 } : { screen: 'trail', world, trail };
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
              hand={view.moves === 0 ? hand : null}
            />
          )}
        </div>
        <canvas className="air" ref={canvasRef} aria-hidden />
      </div>
      <div className="hud">
        <RoundButton testId="home" label="Back to the trail" onPress={() => go({ screen: 'trail', world, trail })}><HomeIcon /></RoundButton>
        <Slots game={view.game} theme={theme} />
        <SoundButton />
      </div>
      {view.status === 'won' && (
        <Win
          theme={theme}
          sticker={theme.stickers[((number ?? level.start) - 1) % theme.stickers.length]!}
          gold={trail === 'big'}
          friend={theme.friends[(number ?? level.start) % theme.friends.length]!}
          onNext={() => go(next())}
          onReplay={onReplay}
        />
      )}
    </div>
  );
}

/** The end of the first straight run on the way to the next useful thing: one tap there works. */
function firstCorner(level: Level, game: State): Cell {
  const cells = hintCells(game, 6);
  const from = game.vehicle;
  const straight = (c: Cell) => xOf(level, c) === xOf(level, from) || yOf(level, c) === yOf(level, from);
  let end = cells[0] ?? from;
  for (const c of cells) {
    if (!straight(c)) break;
    end = c;
  }
  return end;
}
