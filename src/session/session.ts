import { DIRS, step, xOf, yOf } from '../engine/grid.ts';
import { roadBetween, wayTo } from '../engine/route.ts';
import { createGame, left, move, obstruction, shoo, tick } from '../engine/rules.ts';
import { hintCells } from '../engine/solve.ts';
import type { Cell, Dir, GameEvent, Level, Obstruction, State } from '../engine/types.ts';
import type { Clock } from './clock.ts';

export type Status = 'playing' | 'arriving' | 'won';

export type Pace = {
  /** How long one step takes. */
  readonly stepMs: number;
  /** How long without input before the hint shows. */
  readonly hintMs: number;
  readonly patrolMs: number;
};

export const PACES: Readonly<Record<'little' | 'big', Pace>> = {
  little: { stepMs: 220, hintMs: 7000, patrolMs: 1300 },
  big: { stepMs: 170, hintMs: 14000, patrolMs: 1200 },
};

export const ARRIVE_MS = 1200;
/** The saved place has the screen to itself for this long. */
export const WIN_PAUSE_MS = 1000;
export const REACT_MS = 700;
const BUMP_MS = 260;
const BUBBLE_MS = 1800;
const HINT_CELLS = 6;
/** Going in at one end of a link, and then coming out at the other, take this long each. */
export const LINK_MS = 420;
/** How long a button calls for attention after its gate stopped the vehicle. */
const CALL_MS = 3200;
/** After this many tries that got nowhere, help comes at once. */
const TRIES_BEFORE_HELP = 2;
/** A key held this much longer than a step starts to repeat, so a slow press is still one step. */
const HOLD_EXTRA_MS = 90;

export type Reaction = { readonly key: string; readonly id: number };

/** Everything the screen draws. A new object each time something changes. */
export type View = {
  readonly game: State;
  readonly status: Status;
  readonly facing: Dir;
  /** True while more steps follow this one, so the vehicle keeps an even speed. */
  readonly flowing: boolean;
  readonly nudge: { readonly dir: Dir; readonly id: number } | null;
  readonly reactions: readonly Reaction[];
  /** The target being helped right now, by its place in the level's list. */
  readonly arriving: number | null;
  /** While the vehicle goes through a link: the end it is at, and which way. */
  readonly passing: { readonly cell: Cell; readonly way: 'in' | 'out' } | null;
  /** The gate whose button is calling. */
  readonly calling: number | null;
  readonly hint: readonly Cell[];
  /** The vehicle is thinking of the thing it needs. */
  readonly bubble: boolean;
  /** Goes up with each accepted move. */
  readonly moves: number;
};

/** Where the vehicle is drawn. The game puts it at the far end of a link as soon as it goes in at the near one. */
export const seenAt = (view: View): Cell => view.passing?.cell ?? view.game.vehicle;

export type SessionEvent =
  | GameEvent
  | { readonly type: 'settled'; readonly target: number } | { readonly type: 'winShown' }
  /** Something was touched and did its trick, with the vehicle staying where it is. */
  | { readonly type: 'played'; readonly into: Obstruction }
  /** A shut gate shows the way to its button. */
  | { readonly type: 'called'; readonly gate: number; readonly road: readonly Cell[] }
  /** No road leads to this cell. */
  | { readonly type: 'noRoad'; readonly cell: Cell }
  /** Out at the far end of a link. */
  | { readonly type: 'emerged'; readonly cell: Cell };

export const reactionKey = (into: Obstruction): string =>
  'index' in into ? `${into.kind}:${into.index}` : into.kind;

type Task = { readonly name: string; readonly at: number; readonly run: () => void };

/**
 * One visit to one level. It owns the game, the input and the only clock, so after `dispose()` nothing can fire.
 */
export class Session {
  private view: View;
  private now = 0;
  private tasks: Task[] = [];
  private paused = false;
  private busy = false;
  private goal: Cell | null = null;
  /** What the finger is held against. The vehicle tries it once, after it has gone as far as it can. */
  private against: Cell | null = null;
  /** Steps taken toward the goal. A walker that keeps changing the way must not send the vehicle back and forth. */
  private steps = 0;
  /** Tries in a row that got nowhere. */
  private tries = 0;
  private buffered: Dir | null = null;
  private held: Dir[] = [];
  private repeatAt = 0;
  private ids = 0;
  private readonly viewers = new Set<() => void>();
  private readonly listeners = new Set<(event: SessionEvent) => void>();
  private readonly pace: Pace;
  private stopClock: (() => void) | null;

  constructor(level: Level, pace: Pace, clock: Clock) {
    this.pace = pace;
    this.view = {
      game: createGame(level),
      status: 'playing',
      facing: 'up',
      flowing: false,
      nudge: null,
      reactions: [],
      arriving: null,
      passing: null,
      calling: null,
      hint: [],
      bubble: false,
      moves: 0,
    };
    this.stopClock = clock.start((ms) => this.advance(ms));
    this.after(pace.patrolMs, 'patrol', this.patrol);
    this.touch();
  }

  readonly getView = (): View => this.view;

  readonly subscribe = (viewer: () => void): (() => void) => {
    this.viewers.add(viewer);
    return () => this.viewers.delete(viewer);
  };

  on(listener: (event: SessionEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  dispose(): void {
    this.stopClock?.();
    this.stopClock = null;
    this.tasks = [];
    this.viewers.clear();
    this.listeners.clear();
  }

  // Input

  /** A tap or a press: drive there, or play with what stands there. */
  steer(cell: Cell): void {
    if (!this.accepts()) return;
    this.held = [];
    this.against = null;
    const { game } = this.view;
    const into = cell === game.vehicle ? null : obstruction(game, cell);
    if (into && (into.kind === 'piece' || into.kind === 'patrol' || (into.kind === 'target' && left(game, into.index) === 0))) {
      this.react(reactionKey(into));
      if (into.kind === 'patrol') this.set({ game: shoo(game, into.index) });
      return this.emit({ type: 'played', into });
    }
    this.aim(cell);
  }

  /** A finger that moves on: follow it, and pass over anything that is only to play with. */
  follow(cell: Cell): void {
    if (!this.accepts()) return;
    this.held = [];
    this.against = null;
    const into = obstruction(this.view.game, cell);
    if (into && into.kind !== 'gate' && into.kind !== 'target') return;
    this.aim(cell);
  }

  /** A finger that stays on something `follow` passes over: go up to it, and bump into it once. */
  push(cell: Cell): void {
    if (!this.accepts()) return;
    const into = obstruction(this.view.game, cell);
    if (!into || into.kind === 'gate' || into.kind === 'target') return;
    this.against = cell;
    this.next();
  }

  private aim(cell: Cell): void {
    // Already on its way through, so a second tap on the link is not a wish to go back.
    if (this.view.passing && this.view.game.level.link?.includes(cell)) {
      this.goal = null;
      this.buffered = null;
      return this.react(`link:${cell}`);
    }
    if (cell !== this.goal) this.steps = 0;
    this.goal = cell;
    this.buffered = null;
    this.next();
  }

  /**
   * One step by finger. A finger takes over from any key, because a key can be let go without the page hearing. If the
   * same touch has just bumped that way, it has had its answer.
   */
  swipe(dir: Dir, bumped = false): void {
    this.held = [];
    if (bumped && dir === this.view.facing) return;
    this.press(dir);
  }

  /** One step. During a step it waits its turn. */
  press(dir: Dir): void {
    if (!this.accepts()) return;
    this.goal = null;
    this.against = null;
    this.buffered = dir;
    this.next();
  }

  /** A key goes down: one step now, and more while it stays down. */
  hold(dir: Dir): void {
    this.held = [...this.held.filter((d) => d !== dir), dir];
    this.repeatAt = this.now + this.pace.stepMs + HOLD_EXTRA_MS;
    this.press(dir);
  }

  release(dir: Dir): void {
    this.held = this.held.filter((d) => d !== dir);
  }

  /** Forget every key and goal, because the page can no longer tell when they end. */
  clearInput(): void {
    this.goal = null;
    this.against = null;
    this.buffered = null;
    this.held = [];
  }

  showHint(): void {
    if (!this.accepts()) return;
    this.set({ hint: hintCells(this.view.game, HINT_CELLS) });
  }

  pause(): void {
    this.paused = true;
    this.clearInput();
  }

  resume(): void {
    this.paused = false;
  }

  // Time

  private advance(ms: number): void {
    if (this.paused || !this.stopClock) return;
    const end = this.now + ms;
    for (;;) {
      const due = this.tasks.reduce<Task | null>((a, b) => (b.at <= end && (!a || b.at < a.at) ? b : a), null);
      if (!due) break;
      this.tasks = this.tasks.filter((t) => t !== due);
      this.now = Math.max(this.now, due.at);
      due.run();
    }
    this.now = end;
  }

  /** A second task with the same name replaces the first. */
  private after(ms: number, name: string, run: () => void): void {
    this.tasks = this.tasks.filter((t) => t.name !== name);
    this.tasks.push({ name, at: this.now + ms, run });
  }

  private readonly patrol = (): void => {
    if (this.view.game.won) return;
    const { state } = tick(this.view.game);
    if (state !== this.view.game) this.set({ game: state });
    this.after(this.pace.patrolMs, 'patrol', this.patrol);
  };

  // Moves

  private accepts(): boolean {
    return this.view.status === 'playing' && !this.paused;
  }

  /** The vehicle got somewhere, so the wait for the hint starts again. */
  private touch(): void {
    if (this.view.hint.length > 0) this.set({ hint: [] });
    this.after(this.pace.hintMs, 'hint', () => this.showIdleHint());
  }

  private showIdleHint(): void {
    if (this.view.status === 'playing') this.showHint();
  }

  /** Takes the next step, if one is wanted and the vehicle is free. */
  private readonly next = (): void => {
    if (this.busy || this.view.status !== 'playing') return;
    if (this.buffered) {
      const dir = this.buffered;
      this.buffered = null;
      return this.act(dir);
    }
    const key = this.held.at(-1);
    if (key) {
      if (this.now >= this.repeatAt) return this.act(key);
      return this.after(this.repeatAt - this.now, 'repeat', this.next);
    }
    if (this.goal === null) {
      if (this.against !== null) this.pushOn(this.against);
      return;
    }
    const { game } = this.view;
    const patience = game.level.w * game.level.h;
    const dir = this.goal === game.vehicle ? null : wayTo(game, this.goal, this.steps++ > patience);
    if (dir) return this.act(dir);
    const { goal } = this;
    this.goal = null;
    if (goal !== game.vehicle) this.noRoad(goal);
  };

  private pushOn(cell: Cell): void {
    const { level, vehicle } = this.view.game;
    this.against = null;
    const dir = DIRS.find((d) => step(level, vehicle, d) === cell);
    if (dir) this.act(dir);
    else this.steer(cell);
  }

  /** Ground that no road reaches: the vehicle leans that way, so the touch still has an answer. */
  private noRoad(cell: Cell): void {
    const { level, vehicle } = this.view.game;
    const [dx, dy] = [xOf(level, cell) - xOf(level, vehicle), yOf(level, cell) - yOf(level, vehicle)];
    const dir: Dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.set({ facing: dir });
    this.nudge(dir);
    this.emit({ type: 'noRoad', cell });
    this.rest(BUMP_MS);
  }

  private nudge(dir: Dir): void {
    this.set({ flowing: false, nudge: { dir, id: ++this.ids } });
    this.after(BUMP_MS, 'nudge', () => this.set({ nudge: null }));
  }

  private act(dir: Dir): void {
    const { state, events } = move(this.view.game, dir);
    const first = events[0];
    if (!first) return;
    const seen = { game: state, facing: dir, moves: this.view.moves + 1 };
    if (events.some((e) => e.type === 'pickedUp' || e.type === 'gateOpened' || e.type === 'arrived')) this.tries = 0;
    if (first.type === 'moved') {
      this.touch();
      if (this.goal === first.to || this.goal === first.via) this.goal = null;
      const flowing = this.goal !== null || this.held.length > 0 || this.buffered !== null;
      this.set({ ...seen, flowing, bubble: this.view.bubble && state.power === 0 });
      if (first.via === null) this.rest(this.pace.stepMs);
      else this.pass(first.via, first.to);
    } else if (first.type === 'arrived') {
      this.touch();
      this.goal = null;
      this.against = null;
      this.repeatAt = Infinity;
      this.arrive(first.target, seen);
    } else if (first.type === 'bumped' || first.type === 'needsPower') {
      this.bump(dir, first, seen);
    }
    for (const event of events) this.emit(event);
  }

  private bump(dir: Dir, event: Extract<GameEvent, { type: 'bumped' | 'needsPower' }>, seen: Partial<View>): void {
    const into: Obstruction = event.type === 'bumped' ? event.into : { kind: 'target', index: event.target };
    // A bump on the way to ground beside the road is not a mistake. Neither is one into something to play with.
    const blocked = into.kind === 'patrol' || into.kind === 'gate' || event.type === 'needsPower' || (this.goal === null && into.kind !== 'piece');
    if (blocked) this.tries++;
    // A bumped patrol steps aside, so the vehicle can go on.
    if (into.kind !== 'patrol') this.goal = null;
    this.repeatAt = Infinity;
    this.react(reactionKey(into));
    this.set({ ...seen, bubble: event.type === 'needsPower' });
    this.nudge(dir);
    this.after(BUBBLE_MS, 'bubble', () => this.set({ bubble: false }));
    if (into.kind === 'gate') this.call(into.index);
    if (blocked && this.tries >= TRIES_BEFORE_HELP) this.showHint();
    this.rest(BUMP_MS);
  }

  private call(gate: number): void {
    const { game } = this.view;
    this.set({ calling: gate });
    this.after(CALL_MS, 'call', () => this.set({ calling: null }));
    const { cell, button } = game.level.gates[gate]!;
    this.emit({ type: 'called', gate, road: roadBetween(game, cell, button) });
  }

  /** Through a link: in at one end, and out at the other. */
  private pass(via: Cell, to: Cell): void {
    this.busy = true;
    this.set({ passing: { cell: via, way: 'in' } });
    this.react(`link:${via}`);
    this.after(LINK_MS, 'pass', () => {
      this.set({ passing: { cell: to, way: 'out' } });
      this.react(`link:${to}`);
      this.emit({ type: 'emerged', cell: to });
      this.after(LINK_MS, 'pass', () => {
        this.set({ passing: null });
        this.busy = false;
        this.next();
      });
    });
  }

  private rest(ms: number): void {
    this.busy = true;
    this.after(ms, 'rest', () => {
      this.busy = false;
      this.next();
    });
  }

  private react(key: string): void {
    const id = ++this.ids;
    this.set({ reactions: [...this.view.reactions.filter((r) => r.key !== key), { key, id }] });
    this.after(REACT_MS, `react ${key}`, () => this.set({ reactions: this.view.reactions.filter((r) => r.id !== id) }));
  }

  private arrive(target: number, seen: Partial<View>): void {
    this.buffered = null;
    this.set({ ...seen, status: 'arriving', arriving: target, flowing: false, bubble: false, hint: [], calling: null });
    this.after(ARRIVE_MS, 'arrive', () => {
      this.emit({ type: 'settled', target });
      if (!this.view.game.won) {
        this.set({ status: 'playing', arriving: null });
        return this.touch();
      }
      this.set({ arriving: null });
      this.after(WIN_PAUSE_MS, 'win', () => {
        this.set({ status: 'won' });
        this.emit({ type: 'winShown' });
      });
    });
  }

  private set(change: Partial<View>): void {
    this.view = { ...this.view, ...change };
    for (const viewer of this.viewers) viewer();
  }

  private emit(event: SessionEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}
