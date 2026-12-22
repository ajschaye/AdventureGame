import { memo, type CSSProperties, type ReactNode } from 'react';
import { step, xOf, yOf } from '../engine/grid.ts';
import { left, obstruction, patrolCell, targetAt } from '../engine/rules.ts';
import type { Cell, Dir, Level, Piece, State, Trail } from '../engine/types.ts';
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
  /** Which of the theme's looks the vehicle wears. */
  readonly look: number;
  readonly driver: Trail;
};

/**
 * Sprites are stacked by screen row, 10 to a row, so a tall thing stands in front of what is behind it. A target
 * stands half a row back, so its flames never hide the vehicle in the row above. At night the things that matter are
 * lifted above the dark.
 */
const LAYER = { ground: 0, back: -5, target: -5, piece: 4, pickup: 6, vehicle: 7, above: 8 } as const;
type Layer = keyof typeof LAYER;
const LIT: readonly Layer[] = ['back', 'target', 'pickup', 'vehicle'];
const DARK_Z = 150;
const ABOVE_Z = 400;

export function Board({ view, theme, layout, stepMs, hand, look, driver }: BoardProps) {
  const { game, reactions } = view;
  const { level } = game;
  const night = level.moment === 'night';
  const party = level.moment === 'party';
  const reacting = (key: string) => reactions.find((r) => r.key === key)?.id;
  const style = { left: layout.left, top: layout.top, width: layout.cols * layout.cell, height: layout.rows * layout.cell, '--cell': `${layout.cell}px`, '--step': `${stepMs}ms` } as CSSProperties;
  return (
    <div
      className="board"
      data-testid="board"
      data-status={view.status}
      data-power={game.power}
      data-gate={level.gates.length === 0 ? undefined : game.open.every(Boolean) ? 'open' : 'shut'}
      data-moment={level.moment === 'day' ? undefined : level.moment}
      data-turned={layout.turned ? '' : undefined}
      data-vehicle={at(level, game.vehicle)}
      style={style}
    >
      <Cells game={game} layout={layout} calling={view.calling} />
      {level.lanes.flat().map((c) => <Place key={c} layout={layout} cell={c} layer="ground"><Art><theme.LaneMark /></Art></Place>)}
      {level.gates.map(({ button }, i) => (
        <Place key={button} layout={layout} cell={button} layer={night ? 'back' : 'ground'} night={night}>
          <div className={view.calling === i ? 'button calling' : 'button'}><Art><theme.Button pressed={game.open[i]!} pair={i} /></Art></div>
        </Place>
      ))}
      {level.link?.map((cell) => (
        <Place key={cell} layout={layout} cell={cell} layer="back" night={night} className={view.passing?.cell === cell ? 'busy' : ''}>
          <Reacting id={reacting(`link:${cell}`)} act="gulp"><Art><theme.LinkEnd /></Art></Reacting>
        </Place>
      ))}
      {level.pieces.map((piece, i) => (
        <PieceSprite key={piece.cell} piece={piece} theme={theme} layout={layout} reacting={reacting(`piece:${i}`)} />
      ))}
      {level.targets.map((target, i) => {
        const arriving = view.arriving === i;
        const done = left(game, i) === 0;
        const state = arriving ? 'arriving' : done ? 'done' : 'waiting';
        const big = target.cells.length > 1;
        const helped = game.given[i]! - (arriving ? 1 : 0);
        return (
          <Place key={target.cell} layout={layout} cell={corner(layout, target.cells)} layer="target" rows={big ? 2 : 1} night={night} className={big ? 'big' : ''}>
            <Reacting id={reacting(`target:${i}`)} act={state === 'done' ? 'bounce' : 'shake'}>
              {big ? (
                <div className={`target finale ${state} helping-${arriving ? helped + 1 : 0}`}><Art size={2}><theme.Finale helped={helped} /></Art></div>
              ) : (
                <div className={`target ${state}`}><Art><theme.Target look={state} variant={i + level.start + level.blocked.length} /></Art></div>
              )}
            </Reacting>
          </Place>
        );
      })}
      {level.gates.map(({ cell }, i) => (
        <Place key={cell} layout={layout} cell={cell} layer={night ? 'pickup' : 'piece'} night={night}>
          <Reacting id={reacting(`gate:${i}`)} act="shake">
            <div className={game.open[i] ? 'gate open' : 'gate'}><Art><theme.Gate upright={runsAcross(level, layout, cell)} pair={i} /></Art></div>
          </Reacting>
        </Place>
      ))}
      {level.pickups.map((cell) => (
        <Place key={cell} layout={layout} cell={cell} layer="pickup" night={night}>
          <div className={`pickup ${game.pickups.includes(cell) ? '' : 'taken'} ${view.bubble ? 'hop' : ''}`}><Art><theme.Pickup /></Art></div>
        </Place>
      ))}
      {game.patrols.map((_, i) => (
        <PatrolSprite key={i} game={game} index={i} layout={layout} thing={party ? theme.partyPatrol : theme.patrol} reacting={reacting(`patrol:${i}`)} night={night} />
      ))}
      {night && <Dark view={view} layout={layout} />}
      {view.hint.map((cell, i) => (
        <Place key={`${cell}-${i}`} layout={layout} cell={cell} layer="above">
          <div className="hint" style={{ animationDelay: `${i * 130}ms` }}><Art><Star x={50} y={50} r={21} color="#fff" /><Star x={50} y={50} r={17} color="#ffcf3a" /></Art></div>
        </Place>
      ))}
      <VehicleSprite view={view} theme={theme} layout={layout} look={look} driver={driver} night={night} />
      {hand !== null && (
        <Place layout={layout} cell={hand} layer="above">
          <div className={toScreen(layout, hand).y === layout.rows - 1 ? 'hand flipped' : 'hand'} data-hand={at(level, hand)}><Art><Hand /></Art></div>
        </Place>
      )}
    </div>
  );
}

const at = (level: Level, cell: Cell) => `${xOf(level, cell)},${yOf(level, cell)}`;

/** Turning the board moves which cell of a 2x2 piece is at the top left of the screen. */
const corner = (layout: Layout, cells: readonly Cell[]): Cell =>
  cells.reduce((a, b) => {
    const [p, q] = [toScreen(layout, a), toScreen(layout, b)];
    return q.x + q.y < p.x + p.y ? b : a;
  });

/** Whether the way through a cell runs from side to side on the screen. */
function runsAcross(level: Level, layout: Layout, cell: Cell): boolean {
  const ways = (dirs: readonly Dir[]) =>
    dirs.filter((dir) => {
      const next = step(level, cell, dir);
      return next !== null && !level.blocked.includes(next) && targetAt(level, next) < 0;
    }).length;
  return ways(['left', 'right']) > ways(['up', 'down']) !== layout.turned;
}

function place(layout: Layout, cell: Cell, layer: Layer, rows = 1, night = false): CSSProperties {
  const { x, y } = toScreen(layout, cell);
  const base = layer === 'ground' ? 0 : layer === 'above' ? ABOVE_Z : (y + rows) * 10 + (night && LIT.includes(layer) ? DARK_Z + 10 : 0);
  return { transform: `translate3d(${x * layout.cell}px, ${y * layout.cell}px, 0)`, zIndex: base + LAYER[layer] };
}

type PlaceProps = { layout: Layout; cell: Cell; layer: Layer; children: ReactNode; className?: string; rows?: number; night?: boolean };

function Place({ layout, cell, layer, children, className = '', rows = 1, night = false }: PlaceProps) {
  const glow = night && (layer === 'target' || layer === 'pickup' || layer === 'back');
  return <div className={`sprite ${className} ${glow ? 'glowing' : ''}`} style={place(layout, cell, layer, rows, night)}>{children}</div>;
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
  return (
    <div className={big ? 'sprite big' : 'sprite'} data-thing={thing.name} style={place(layout, corner(layout, piece.cells), 'piece', big ? 2 : 1)}>
      <Reacting id={reacting} act={thing.act}><Art size={big ? 2 : 1}><thing.Art /></Art></Reacting>
    </div>
  );
});

type PatrolProps = { game: State; index: number; layout: Layout; thing: Thing; reacting: number | undefined; night: boolean };

function PatrolSprite({ game, index, layout, thing, reacting, night }: PatrolProps) {
  const lane = game.level.lanes[index]!;
  const { step, at: spot } = game.patrols[index]!;
  const away = patrolCell(game, index) === null;
  const [a, b] = [toScreen(layout, lane[0]!), toScreen(layout, lane[1]!)];
  // On a lane that runs up and down, it looks right on the way out and left on the way back.
  const right = (b.x === a.x ? 1 : b.x - a.x) * step > 0;
  return (
    <div className="sprite patrol" data-patrol={index} data-away={away ? '' : undefined} style={place(layout, lane[spot]!, 'pickup', 1, night)}>
      <Reacting id={reacting} act={thing.act}>
        <div className={away ? 'leaver away' : 'leaver'}>
          <div className={right ? 'face' : 'face left'}><div className="waddle"><Art><thing.Art /></Art></div></div>
        </div>
      </Reacting>
    </div>
  );
}

/** Night, with a pool of light that travels with the vehicle. */
function Dark({ view, layout }: { view: View; layout: Layout }) {
  return (
    <div className={view.passing ? 'sprite dark passing' : 'sprite dark'} style={{ ...place(layout, view.passing?.cell ?? view.game.vehicle, 'ground'), zIndex: DARK_Z }}>
      <div className="dark-sheet" />
    </div>
  );
}

type VehicleSpriteProps = { view: View; theme: Theme; layout: Layout; look: number; driver: Trail; night: boolean };

function VehicleSprite({ view, theme, layout, look, driver, night }: VehicleSpriteProps) {
  const { game, nudge, facing, passing } = view;
  const screenFacing = dirToScreen(layout.turned, facing);
  const cell = passing?.cell ?? game.vehicle;
  const { x, y } = toScreen(layout, cell);
  const bubble = y > 0 && screenFacing !== 'up' ? 'above' : x < layout.cols - 1 ? 'right' : 'left';
  const party = game.level.moment === 'party';
  // It drives into a link at the usual speed. Coming out, it is simply there.
  const motion = passing?.way === 'out' ? 'jumped' : view.flowing ? 'flowing' : '';
  return (
    <Place layout={layout} cell={cell} layer="vehicle" className={`vehicle ${motion}`} night={night}>
      <div key={passing?.way ?? 'driving'} className={passing ? `going-${passing.way}` : 'going'}>
        <div key={screenFacing} className="turn">
          <div
            key={nudge?.id ?? 'still'}
            className={nudge ? `nudge ${dirToScreen(layout.turned, nudge.dir)}` : 'nudge'}
            data-testid="vehicle"
            data-look={look}
            data-nudge={nudge ? dirToScreen(layout.turned, nudge.dir) : undefined}
          >
            <div className={view.status === 'won' ? 'body cheer' : 'body'}>
              <Art>
                {night && <Beam facing={screenFacing} />}
                <theme.Vehicle facing={screenFacing} load={game.power} look={{ ...theme.looks[look]!, ...(party ? { hat: 'party' as const } : {}) }} driver={driver} />
              </Art>
            </div>
          </div>
        </div>
      </div>
      {view.bubble && <div className={`bubble ${bubble}`}><Art><theme.PowerIcon /></Art></div>}
    </Place>
  );
}

/** Headlights, or the lantern at the front of the boat. */
const Beam = ({ facing }: { facing: Dir }) => (
  <g className="beam" transform={`rotate(${{ right: 0, down: 90, left: 180, up: -90 }[facing]} 50 55)`}>
    <path d="M86 50L215 4Q236 55 215 106L86 62z" fill="url(#beam)" />
  </g>
);

type CellKind = 'open' | 'blocked' | 'target' | 'gate' | 'button' | 'power' | 'patrol' | 'link';

function kindOf(level: Level, game: State, cell: Cell): CellKind {
  if (targetAt(level, cell) >= 0) return 'target';
  if (level.gates.some((g) => g.cell === cell)) return 'gate';
  if (level.gates.some((g) => g.button === cell)) return 'button';
  if (level.link?.includes(cell)) return 'link';
  if (game.pickups.includes(cell)) return 'power';
  const into = obstruction(game, cell);
  return into?.kind === 'patrol' ? 'patrol' : into ? 'blocked' : 'open';
}

/** What a cell says about itself, beyond its kind. */
function detailsOf(level: Level, game: State, cell: Cell, calling: number | null) {
  const gate = level.gates.findIndex((g) => g.cell === cell);
  const target = targetAt(level, cell);
  const far = level.link?.includes(cell) ? level.link[cell === level.link[0] ? 1 : 0] : null;
  return {
    'data-gate-state': gate < 0 ? undefined : game.open[gate] ? 'open' : 'shut',
    'data-glow': calling !== null && level.gates[calling]!.button === cell ? '' : undefined,
    'data-link': far === null ? undefined : at(level, far),
    'data-left': target < 0 ? undefined : left(game, target),
  };
}

/** One plain box for each cell, under the drawings. Tests and tools find the board through these. */
const Cells = memo(
  function Cells({ game, layout, calling }: { game: State; layout: Layout; calling: number | null }) {
    const { level } = game;
    return Array.from({ length: level.w * level.h }, (_, cell) => (
      <div
        key={cell}
        className="cell"
        data-cell={at(level, cell)}
        data-kind={kindOf(level, game, cell)}
        {...detailsOf(level, game, cell, calling)}
        style={place(layout, cell, 'ground')}
      />
    ));
  },
  (a, b) => a.layout === b.layout && a.game === b.game && a.calling === b.calling,
);

/** Balloons and bunting for a party, or rain. They hang in front of the world and never take a touch. */
export function MomentSky({ level, over }: { level: Level; over: boolean }) {
  if (level.moment === 'rain') {
    return (
      <div className={over ? 'rain over' : 'rain'} aria-hidden>
        <div className="rain-tint" /><div className="drops-far" /><div className="drops-near" />
        <svg className="rainbow" viewBox="0 0 200 110" preserveAspectRatio="xMidYMax slice">
          {['#ff6b6b', '#ffa63d', '#ffdf4d', '#57cf7a', '#45b2f5', '#a077ee'].map((c, i) => <path key={c} d={`M${10 + i * 6} 112a${90 - i * 6} ${90 - i * 6} 0 0 1 ${180 - i * 12} 0`} stroke={c} strokeWidth={6.4} fill="none" />)}
        </svg>
      </div>
    );
  }
  if (level.moment === 'party') {
    const colors = ['#ff6fa3', '#ffc93d', '#5cc6f8', '#8b63e8', '#57cf7a'];
    return (
      <div className="party-sky" aria-hidden>
        <div className="bunting" />
        {colors.map((c, i) => (
          <svg key={c} className="balloon" viewBox="-30 -40 60 130" style={{ left: `${6 + i * 21}%`, animationDelay: `${-i * 3.7}s`, animationDuration: `${15 + (i % 3) * 4}s` }}>
            <path d="M0 30q-9 20 0 38t-3 24" stroke="#fff" strokeWidth={2.4} fill="none" /><path d="M0 30l-6 8h12z" fill={c} /><ellipse rx={25} ry={31} fill={c} /><ellipse cx={-9} cy={-13} rx={6} ry={9} fill="#fff" opacity={0.5} />
          </svg>
        ))}
      </div>
    );
  }
  return null;
}

export const Hand = () => (
  <g transform="translate(46 44) rotate(-14)">
    <circle className="tap-ring" cx={0} cy={0} r={26} fill="none" stroke="#fff" strokeWidth={7} />
    <g className="hand-press">
      <path d="M-8 6a8.500 8.500 0 0 1 17 0v22l22 5q11 3 9 14l-5 27q-2 9 -11 9H5q-7 0 -11 -6l-19 -26q-4 -7 2 -11t12 1l3 4z" fill="#fff" stroke="#3b4170" strokeWidth={5} strokeLinejoin="round" />
      <path d="M12 42v14M23 44v13" stroke="#c9d0ea" strokeWidth={4} strokeLinecap="round" />
    </g>
  </g>
);
