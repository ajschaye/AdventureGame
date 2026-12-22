import { memo, type CSSProperties, type ReactNode } from 'react';
import { step, xOf, yOf } from '../engine/grid.ts';
import { obstruction, patrolCell } from '../engine/rules.ts';
import type { Cell, Dir, Level, Piece, State } from '../engine/types.ts';
import type { View } from '../session/session.ts';
import { Art, Star } from '../themes/common.tsx';
import { thingOf, type Theme, type Thing } from '../themes/types.ts';
import { dirToScreen, toScreen, type Layout } from './layout.ts';

type BoardProps = {
  readonly view: View;
  readonly theme: Theme;
  readonly layout: Layout;
  readonly stepMs: number;
  /** Where the tutorial hand taps, or null. */
  readonly hand: Cell | null;
};

/**
 * Sprites are stacked by screen row, 10 to a row, so a tall thing stands in front of what is behind it. A target
 * stands half a row back, so its flames never hide a pickup or the vehicle in the row above.
 */
const LAYER = { ground: 0, target: -5, piece: 4, pickup: 6, vehicle: 7, above: 8 } as const;

export function Board({ view, theme, layout, stepMs, hand }: BoardProps) {
  const { game, reactions } = view;
  const { level } = game;
  const reacting = (key: string) => reactions.find((r) => r.key === key)?.id;
  const style = { left: layout.left, top: layout.top, width: layout.cols * layout.cell, height: layout.rows * layout.cell, '--cell': `${layout.cell}px`, '--step': `${stepMs}ms` } as CSSProperties;
  return (
    <div
      className="board"
      data-testid="board"
      data-status={view.status}
      data-power={game.power}
      data-gate={level.gate === null ? undefined : game.gateOpen ? 'open' : 'shut'}
      data-turned={layout.turned ? '' : undefined}
      data-vehicle={`${xOf(level, game.vehicle)},${yOf(level, game.vehicle)}`}
      style={style}
    >
      <Cells game={game} layout={layout} />
      {level.lanes.flat().map((c) => <Place key={c} layout={layout} cell={c} layer="ground"><Art><theme.LaneMark /></Art></Place>)}
      {level.button !== null && (
        <Place layout={layout} cell={level.button} layer="ground"><Art><theme.Button pressed={game.gateOpen} /></Art></Place>
      )}
      {level.pieces.map((piece, i) => (
        <PieceSprite key={piece.cell} piece={piece} theme={theme} layout={layout} reacting={reacting(`piece:${i}`)} />
      ))}
      {level.targets.map((cell, i) => {
        const look = view.arriving === cell ? 'arriving' : game.done.includes(cell) ? 'done' : 'waiting';
        return (
          <Place key={cell} layout={layout} cell={cell} layer="target">
            <Reacting id={reacting(`target:${cell}`)} act={look === 'done' ? 'bounce' : 'shake'}>
              <div className={`target ${look}`}><Art><theme.Target look={look} variant={i + level.start + level.blocked.length} /></Art></div>
            </Reacting>
          </Place>
        );
      })}
      {level.gate !== null && (
        <Place layout={layout} cell={level.gate} layer="piece">
          <Reacting id={reacting('gate')} act="shake"><div className={game.gateOpen ? 'gate open' : 'gate'}><Art><theme.Gate upright={runsAcross(level, layout, level.gate)} /></Art></div></Reacting>
        </Place>
      )}
      {level.pickups.map((cell) => (
        <Place key={cell} layout={layout} cell={cell} layer="pickup">
          <div className={`pickup ${game.pickups.includes(cell) ? '' : 'taken'} ${view.bubble ? 'hop' : ''}`}><Art><theme.Pickup /></Art></div>
        </Place>
      ))}
      {game.patrols.map((_, i) => (
        <PatrolSprite key={i} game={game} index={i} layout={layout} thing={theme.patrol} reacting={reacting(`patrol:${i}`)} />
      ))}
      {view.hint.map((cell, i) => (
        <Place key={`${cell}-${i}`} layout={layout} cell={cell} layer="above">
          <div className="hint" style={{ animationDelay: `${i * 160}ms` }}><Art><Star x={50} y={50} r={17} color="#fff3a0" /></Art></div>
        </Place>
      ))}
      <VehicleSprite view={view} theme={theme} layout={layout} />
      {hand !== null && (
        <Place layout={layout} cell={hand} layer="above"><div className={toScreen(layout, hand).y === layout.rows - 1 ? 'hand flipped' : 'hand'}><Art><Hand /></Art></div></Place>
      )}
    </div>
  );
}

/** Whether the way through a cell runs from side to side on the screen. */
function runsAcross(level: Level, layout: Layout, cell: Cell): boolean {
  const ways = (dirs: readonly Dir[]) =>
    dirs.filter((dir) => {
      const next = step(level, cell, dir);
      return next !== null && !level.blocked.includes(next) && !level.targets.includes(next);
    }).length;
  return ways(['left', 'right']) > ways(['up', 'down']) !== layout.turned;
}

function place(layout: Layout, cell: Cell, layer: keyof typeof LAYER, rows = 1): CSSProperties {
  const { x, y } = toScreen(layout, cell);
  const base = layer === 'ground' ? 0 : layer === 'above' ? 200 : (y + rows) * 10;
  return { transform: `translate3d(${x * layout.cell}px, ${y * layout.cell}px, 0)`, zIndex: base + LAYER[layer] };
}

function Place({ layout, cell, layer, children, className = '' }: { layout: Layout; cell: Cell; layer: keyof typeof LAYER; children: ReactNode; className?: string }) {
  return <div className={`sprite ${className}`} style={place(layout, cell, layer)}>{children}</div>;
}

/** Plays a bump. A new id starts it again from the beginning. */
function Reacting({ id, act, children }: { id: number | undefined; act: Thing['act']; children: ReactNode }) {
  return (
    <div key={id ?? 'still'} className={id === undefined ? 'thing' : `thing act-${act}`} data-reacting={id === undefined ? undefined : act}>
      {children}
    </div>
  );
}

const PieceSprite = memo(function PieceSprite({ piece, theme, layout, reacting }: { piece: Piece; theme: Theme; layout: Layout; reacting: number | undefined }) {
  const big = piece.kind === 'big';
  const thing = thingOf(theme, piece);
  // Turning the board moves which of the four cells is at the top left of the screen.
  const cell = piece.cells.reduce((a, b) => {
    const [p, q] = [toScreen(layout, a), toScreen(layout, b)];
    return q.x + q.y < p.x + p.y ? b : a;
  });
  return (
    <div className={big ? 'sprite big' : 'sprite'} data-thing={thing.name} style={place(layout, cell, 'piece', big ? 2 : 1)}>
      <Reacting id={reacting} act={thing.act}><Art size={big ? 2 : 1}><thing.Art /></Art></Reacting>
    </div>
  );
});

function PatrolSprite({ game, index, layout, thing, reacting }: { game: State; index: number; layout: Layout; thing: Thing; reacting: number | undefined }) {
  const lane = game.level.lanes[index]!;
  const { step } = game.patrols[index]!;
  const [a, b] = [toScreen(layout, lane[0]!), toScreen(layout, lane[1]!)];
  // On a lane that runs up and down, it looks right on the way out and left on the way back.
  const right = (b.x === a.x ? 1 : b.x - a.x) * step > 0;
  return (
    <Place layout={layout} cell={patrolCell(game, index)} layer="pickup" className="patrol">
      <Reacting id={reacting} act={thing.act}>
        <div className={right ? 'face' : 'face left'}><div className="waddle"><Art><thing.Art /></Art></div></div>
      </Reacting>
    </Place>
  );
}

function VehicleSprite({ view, theme, layout }: { view: View; theme: Theme; layout: Layout }) {
  const { game, nudge, facing } = view;
  const screenFacing = dirToScreen(layout.turned, facing);
  const { x, y } = toScreen(layout, game.vehicle);
  const bubble = y > 0 && screenFacing !== 'up' ? 'above' : x < layout.cols - 1 ? 'right' : 'left';
  return (
    <Place layout={layout} cell={game.vehicle} layer="vehicle" className={view.flowing ? 'vehicle flowing' : 'vehicle'}>
      <div key={screenFacing} className="turn">
        <div
          key={nudge?.id ?? 'still'}
          className={nudge ? `nudge ${dirToScreen(layout.turned, nudge.dir)}` : 'nudge'}
          data-testid="vehicle"
          data-nudge={nudge ? dirToScreen(layout.turned, nudge.dir) : undefined}
        >
          <div className={view.status === 'won' ? 'body cheer' : 'body'}><Art><theme.Vehicle facing={screenFacing} load={game.power} /></Art></div>
        </div>
      </div>
      {view.bubble && (
        <div className={`bubble ${bubble}`}><Art><theme.PowerIcon /></Art></div>
      )}
    </Place>
  );
}

type CellKind = 'open' | 'blocked' | 'target' | 'gate' | 'button' | 'power' | 'patrol';

function kindOf(level: Level, game: State, cell: Cell): CellKind {
  if (level.targets.includes(cell)) return 'target';
  if (cell === level.gate) return 'gate';
  if (cell === level.button) return 'button';
  if (game.pickups.includes(cell)) return 'power';
  const into = obstruction(game, cell);
  return into?.kind === 'patrol' ? 'patrol' : into ? 'blocked' : 'open';
}

/** One plain box for each cell, under the drawings. Tests and tools find the board through these. */
const Cells = memo(
  function Cells({ game, layout }: { game: State; layout: Layout }) {
    const { level } = game;
    return Array.from({ length: level.w * level.h }, (_, cell) => (
      <div key={cell} className="cell" data-cell={`${xOf(level, cell)},${yOf(level, cell)}`} data-kind={kindOf(level, game, cell)} style={place(layout, cell, 'ground')} />
    ));
  },
  (a, b) => a.layout === b.layout && a.game === b.game,
);

const Hand = () => (
  <g transform="translate(46 44) rotate(-14)">
    <circle className="tap-ring" cx={0} cy={0} r={26} fill="none" stroke="#fff" strokeWidth={7} />
    <g className="hand-press">
      <path d="M-8 6a8.500 8.500 0 0 1 17 0v22l22 5q11 3 9 14l-5 27q-2 9 -11 9H5q-7 0 -11 -6l-19 -26q-4 -7 2 -11t12 1l3 4z" fill="#fff" stroke="#3b4170" strokeWidth={5} strokeLinejoin="round" />
      <path d="M12 42v14M23 44v13" stroke="#c9d0ea" strokeWidth={4} strokeLinecap="round" />
    </g>
  </g>
);
