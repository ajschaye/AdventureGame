import { createGame, move, tick } from '../engine/rules.ts';
import { hintCells } from '../engine/solve.ts';
import type { Cell, Dir, GameEvent, Level, Obstruction, State } from '../engine/types.ts';
import type { Clock } from './clock.ts';
import { steerToward } from './steering.ts';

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
  big: { stepMs: 170, hintMs: 14000, patrolMs: 1000 },
};

export const ARRIVE_MS = 1200;
export const WIN_PAUSE_MS = 600;
export const REACT_MS = 700;
const BUMP_MS = 260;
const BUBBLE_MS = 1800;
const HINT_CELLS = 6;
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
  /** The target being finished right now. */
  readonly arriving: Cell | null;
  readonly hint: readonly Cell[];
  /** The vehicle is thinking of the thing it needs. */
  readonly bubble: boolean;
  /** Goes up with each accepted move. */
  readonly moves: number;
};

export type SessionEvent = GameEvent | { readonly type: 'settled'; readonly target: Cell } | { readonly type: 'winShown' };

export const reactionKey = (into: Obstruction): string =>
  into.kind === 'edge' || into.kind === 'gate' ? into.kind : `${into.kind}:${'index' in into ? into.index : into.cell}`;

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

  /** Drive toward a cell. */
  steer(cell: Cell): void {
    if (!this.accepts()) return;
    this.goal = cell;
    this.buffered = null;
    this.next();
  }

  /** One step. During a step it waits its turn. */
  press(dir: Dir): void {
    if (!this.accepts()) return;
    this.goal = null;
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
    if (this.view.status !== 'playing' || this.paused) return false;
    this.touch();
    return true;
  }

  /** Something happened, so the wait for the hint starts again. */
  private touch(): void {
    if (this.view.hint.length > 0) this.set({ hint: [] });
    this.after(this.pace.hintMs, 'hint', () => this.showIdleHint());
  }

  private showIdleHint(): void {
    if (this.view.status === 'playing') this.set({ hint: hintCells(this.view.game, HINT_CELLS) });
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
    if (this.goal === null) return;
    const way = steerToward(this.view.game, this.goal, this.view.facing);
    if (!way || way.blocked) this.goal = null;
    if (way) this.act(way.dir);
  };

  private act(dir: Dir): void {
    const { state, events } = move(this.view.game, dir);
    const first = events[0];
    if (!first) return;
    this.touch();
    const seen = { game: state, facing: dir, moves: this.view.moves + 1 };
    if (first.type === 'moved') {
      if (this.goal === state.vehicle) this.goal = null;
      const flowing = this.goal !== null || this.held.length > 0 || this.buffered !== null;
      this.set({ ...seen, flowing, bubble: this.view.bubble && state.power === 0 });
      this.rest(this.pace.stepMs);
    } else {
      this.goal = null;
      this.repeatAt = Infinity;
      if (first.type === 'arrived') this.arrive(first.target, seen);
      else if (first.type === 'bumped' || first.type === 'needsPower') {
        const key = first.type === 'bumped' ? reactionKey(first.into) : `target:${first.target}`;
        this.react(key);
        this.set({ ...seen, nudge: { dir, id: ++this.ids }, bubble: first.type === 'needsPower' });
        this.after(BUMP_MS, 'nudge', () => this.set({ nudge: null }));
        this.after(BUBBLE_MS, 'bubble', () => this.set({ bubble: false }));
        this.rest(BUMP_MS);
      }
    }
    for (const event of events) this.emit(event);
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

  private arrive(target: Cell, seen: Partial<View>): void {
    this.buffered = null;
    this.set({ ...seen, status: 'arriving', arriving: target, bubble: false, hint: [] });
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
