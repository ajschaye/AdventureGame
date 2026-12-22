import { distance, flood, landing, neighbours, shaded, square, xOf } from './grid.ts';
import { createRng, shuffle, type Rng } from './rng.ts';
import type { Cell, Gate, Level, Link, Piece, Spec, Target } from './types.ts';

const TRIES = 200;
const LANE = 3;
const FINALE_NEEDS = 3;
/** Of the single cells that are dressed, how many do a trick. The rest are scenery. */
const OBSTACLE_SHARE = 0.65;

type Plan = Omit<Level, 'pieces' | 'fallback' | 'tries' | 'moment'> & { readonly bigs: readonly Cell[] };

/**
 * Makes a board that can always be won. Each part is checked before it is kept, so there is no loop that waits
 * for a count, and a spec that is too crowded gives a simpler board.
 */
export function generate(spec: Spec, seed: number): Level {
  const rng = createRng(seed);
  for (let i = 0; i < TRIES; i++) {
    const plan = attempt(spec, rng);
    if (plan) return finish(plan, spec, seed, false, i + 1);
  }
  const simple: Spec = { ...spec, gates: 0, link: false, patrols: 0, big: 0, blocks: Math.floor(spec.w * spec.h * 0.2) };
  for (let i = 0; i < TRIES; i++) {
    const plan = attempt(simple, rng);
    if (plan) return finish(plan, spec, seed, true, TRIES + i + 1);
  }
  return finish(emptyPlan(spec), spec, seed, true, TRIES * 2);
}

const single = (cell: Cell): Target => ({ cell, cells: [cell], needs: 1 });

function emptyPlan({ w, h }: Spec): Plan {
  const start = startOf(w, h);
  return { w, h, start, targets: [single(start < w ? 0 : w >> 1)], pickups: [], blocked: [], bigs: [], gates: [], link: null, lanes: [] };
}

const startOf = (w: number, h: number): Cell => (h - 1) * w + (w >> 1);

function attempt(spec: Spec, rng: Rng): Plan | null {
  const { w, h } = spec;
  const cells = [...Array(w * h).keys()];
  const start = startOf(w, h);

  const targets = placeTargets(spec, rng, cells, start);
  if (!targets) return null;
  const targetCells = targets.flatMap((t) => t.cells);
  const isTarget = new Set(targetCells);
  const underTargets = targets.flatMap((t) => shaded(spec, t.cells));

  // Obstacles: tried once each, and kept only if the rest of the board stays in one piece.
  const plain = { w, h, link: null };
  const blocked = new Set<Cell>();
  const beside = (t: Target) => t.cells.flatMap((c) => neighbours(spec, c));
  const sound = (extra: readonly Cell[]) => {
    const open = (c: Cell) => !blocked.has(c) && !isTarget.has(c) && !extra.includes(c);
    return (
      flood(plain, start, open).size === cells.length - blocked.size - extra.length - isTarget.size &&
      targets.every((t) => beside(t).some(open))
    );
  };
  if (!sound([])) return null;

  const bigs: Cell[] = [];
  for (const c of shuffle(rng, cells)) {
    if (bigs.length === spec.big) break;
    if (xOf(spec, c) === w - 1 || c >= cells.length - w) continue;
    const area = square(spec, c);
    if (area.some((k) => k === start || isTarget.has(k) || blocked.has(k)) || !sound(area)) continue;
    for (const k of area) blocked.add(k);
    bigs.push(c);
  }
  // The link blocks one more cell, the one it leads past.
  const blocks = spec.link ? spec.blocks - 1 : spec.blocks;
  for (const c of shuffle(rng, cells)) {
    if (blocked.size >= blocks) break;
    if (c === start || isTarget.has(c) || blocked.has(c) || !sound([c])) continue;
    blocked.add(c);
  }
  if (blocked.size !== blocks || bigs.length < spec.big) return null;

  const isOpen = (c: Cell) => !blocked.has(c) && !isTarget.has(c);
  const used = new Set([start]);
  /** Places that would be pointless to visit, so a pickup goes there. */
  const lonely: Set<Cell>[] = [];

  let link: Link | null = null;
  if (spec.link) {
    const found = placeLink(spec, rng, { start, targets, opens: cells.filter(isOpen), isOpen, avoid: underTargets });
    if (!found) return null;
    blocked.add(found.wall);
    link = found.link;
    for (const c of link) used.add(c);
    if (found.lonely) lonely.push(found.lonely);
  }
  const board = { w, h, link };
  const opens = cells.filter(isOpen);

  const found = placeGates(spec, rng, { board, start, targets, opens, isOpen, avoid: underTargets });
  if (!found) return null;
  const { gates } = found;
  lonely.push(...found.lonely);
  for (const { cell, button } of gates) used.add(cell).add(button);

  // Pickups: of four random cells, the one farthest from everything else.
  const covered = new Set([...underTargets, ...gates.flatMap((g) => shaded(spec, [g.cell]))]);
  const pickups: Cell[] = [];
  for (let i = 0; i < spec.power; i++) {
    const inside = lonely[i];
    const choices = shuffle(
      rng,
      opens.filter((c) => !used.has(c) && !covered.has(c) && distance(spec, c, start) >= 2 && (!inside || inside.has(c))),
    ).slice(0, 4);
    const gap = (c: Cell) => Math.min(...[...used].map((u) => distance(spec, u, c)));
    const best = choices.sort((a, b) => gap(b) - gap(a))[0];
    if (best === undefined) return null;
    pickups.push(best);
    used.add(best);
  }
  if (lonely.length > spec.power) return null;

  const lanes: Cell[][] = [];
  for (let i = 0; i < spec.patrols; i++) {
    const lane = placeLane(spec, rng, { board, start, targets, opens, isOpen, used, lanes, gates });
    if (!lane) return null;
    lanes.push(lane);
    for (const c of lane) used.add(c);
  }
  if (!neverStuck({ board, start, targets, opens, isOpen, lanes, gates })) return null;

  return { w, h, start, targets, pickups, blocked: [...blocked].sort((a, b) => a - b), bigs, gates, link, lanes };
}

function placeTargets(spec: Spec, rng: Rng, cells: readonly Cell[], start: Cell): Target[] | null {
  const { w, h } = spec;
  if (spec.finale) {
    const spots = cells.filter((c) => c < w * 2 && xOf(spec, c) < w - 1 && square(spec, c).every((k) => distance(spec, k, start) >= 3));
    const cell = shuffle(rng, spots)[0];
    return cell === undefined ? null : [{ cell, cells: square(spec, cell), needs: FINALE_NEEDS }];
  }
  const targets: Target[] = [];
  const topRows = Math.max(2, Math.ceil(h / (spec.targets > 2 ? 2 : 3)));
  for (const c of shuffle(rng, cells.slice(0, topRows * w))) {
    if (targets.length === spec.targets) break;
    if (distance(spec, c, start) >= 3 && targets.every((t) => distance(spec, t.cell, c) >= 2)) targets.push(single(c));
  }
  return targets.length < spec.targets ? null : targets;
}

type Board = { readonly w: number; readonly h: number; readonly link: Link | null };
type Around = {
  readonly start: Cell;
  readonly targets: readonly Target[];
  readonly opens: readonly Cell[];
  readonly isOpen: (c: Cell) => boolean;
  /** Cells that tall art covers. */
  readonly avoid: readonly Cell[];
};

const touches = (board: Board, target: Target, area: ReadonlySet<Cell>) =>
  target.cells.some((c) => neighbours(board, c).some((n) => area.has(n)));

/** Walls the board in two, and links the halves, so the way through is the only way across. */
function placeLink(spec: Spec, rng: Rng, { start, targets, opens, isOpen, avoid }: Around): { wall: Cell; link: Link; lonely: Set<Cell> | null } | null {
  const plain = { w: spec.w, h: spec.h, link: null };
  for (const wall of shuffle(rng, opens)) {
    if (wall === start) continue;
    const free = (c: Cell) => isOpen(c) && c !== wall;
    const near = flood(plain, start, free);
    const far = new Set(opens.filter((c) => c !== wall && !near.has(c)));
    if (near.size < 4 || far.size < 3) continue;
    if (flood(plain, [...far][0]!, free).size !== far.size) continue;
    // An end is driven into, never across, so the rest of its half has to hang together without it.
    const ends = (half: ReadonlySet<Cell>) =>
      shuffle(rng, [...half]).filter((end) => {
        if (end === start || avoid.includes(end) || distance(spec, end, start) < 2) return false;
        const rest = [...half].filter((c) => c !== end);
        const from = half.has(start) ? start : rest[0]!;
        const reached = flood(plain, from, (c) => half.has(c) && c !== end);
        return reached.size === rest.length && targets.every((t) => !touches(plain, t, half) || touches(plain, t, reached));
      });
    const [a] = ends(near);
    const b = a === undefined ? undefined : ends(far).find((c) => distance(spec, a, c) >= 3);
    if (a === undefined || b === undefined) continue;
    const needed = targets.some((t) => !touches(plain, t, near));
    return { wall, link: [a, b], lonely: needed ? null : far };
  }
  return null;
}

/** Each gate shuts off part of the board. The second one's button is behind the first. */
function placeGates(
  spec: Spec,
  rng: Rng,
  { board, start, targets, opens, isOpen, avoid }: Around & { board: Board },
): { gates: Gate[]; lonely: Set<Cell>[] } | null {
  if (spec.gates === 0) return { gates: [], lonely: [] };
  const ends: readonly Cell[] = board.link ?? [];
  const reach = (shut: readonly Cell[]) => flood(board, start, (c) => isOpen(c) && !shut.includes(c));
  const cuts = shuffle(rng, opens).filter((c) => {
    if (c === start || ends.includes(c)) return false;
    const hides = shaded(spec, [c]);
    return !hides.includes(start) && !ends.some((e) => hides.includes(e)) && reach([c]).size < opens.length - 1;
  });
  const buttonIn = (area: ReadonlySet<Cell>, gateCells: readonly Cell[], taken: readonly Cell[]) => {
    const hidden = [...avoid, ...gateCells.flatMap((g) => shaded(spec, [g]))];
    const spots = [...area].filter(
      (c) =>
        !hidden.includes(c) && !ends.includes(c) && !gateCells.includes(c) && !taken.includes(c) &&
        distance(spec, c, start) >= 2 && gateCells.every((g) => distance(spec, c, g) >= 2),
    );
    return shuffle(rng, spots)[0];
  };
  const minus = (all: Iterable<Cell>, ...less: (ReadonlySet<Cell> | Cell)[]) =>
    new Set([...all].filter((c) => !less.some((l) => (typeof l === 'number' ? l === c : l.has(c)))));
  // A gate has to matter: a target, or else a pickup, is only behind it.
  const lonelyIn = (area: Set<Cell>, before: ReadonlySet<Cell>) => (targets.some((t) => !touches(board, t, before)) ? [] : [area]);

  if (spec.gates === 1) {
    for (const cell of cuts) {
      const near = reach([cell]);
      const far = minus(opens, near, cell);
      if (near.size < 5 || far.size < 3) continue;
      const button = buttonIn(near, [cell], []);
      if (button !== undefined) return { gates: [{ cell, button }], lonely: lonelyIn(far, near) };
    }
    return null;
  }
  for (const first of cuts) {
    for (const second of cuts) {
      if (distance(spec, first, second) < 2) continue;
      const near = reach([first, second]);
      if (near.size < 5) continue;
      const middle = minus(reach([second]), near, first);
      if (middle.size < 3) continue;
      const far = minus(opens, near, middle, first, second);
      if (far.size < 3) continue;
      const one = buttonIn(near, [first, second], []);
      const two = buttonIn(middle, [first, second], []);
      if (one === undefined || two === undefined) continue;
      return { gates: [{ cell: first, button: one }, { cell: second, button: two }], lonely: lonelyIn(far, new Set([...near, ...middle])) };
    }
  }
  return null;
}

type LaneInput = Omit<Around, 'avoid'> & {
  readonly board: Board;
  readonly used: ReadonlySet<Cell>;
  readonly lanes: readonly (readonly Cell[])[];
  readonly gates: readonly Gate[];
};

/** A lane is kept only if the level can be won without driving on any lane, and every lane cell has a way off. */
function placeLane(spec: Spec, rng: Rng, input: LaneInput): Cell[] | null {
  const { opens, isOpen, used, lanes } = input;
  const choices: Cell[][] = [];
  for (const c of opens) {
    for (const by of [1, spec.w]) {
      if (by === 1 && xOf(spec, c) > spec.w - LANE) continue;
      const lane = Array.from({ length: LANE }, (_, i) => c + i * by);
      if (lane.every((k) => k < spec.w * spec.h && isOpen(k) && !used.has(k))) choices.push(lane);
    }
  }
  return shuffle(rng, choices).find((lane) => neverStuck({ ...input, lanes: [...lanes, lane] })) ?? null;
}

/**
 * Every move can be undone, and nothing is used up without need. So a board can be won from every cell the vehicle can
 * reach if, as each gate opens in turn, the vehicle can get to the next button and at last to everything, with all
 * lanes left out.
 */
function neverStuck({ board, start, targets, opens, isOpen, lanes, gates }: Omit<LaneInput, 'used'>): boolean {
  const onLane = new Set(lanes.flat());
  const free = (c: Cell) => isOpen(c) && !onLane.has(c);
  const gateCells = gates.map((g) => g.cell);
  const wayOff = (c: Cell) => neighbours(board, c).some((n) => free(n) && !gateCells.includes(n) && landing(board, n) !== c);
  if (![...onLane, ...(board.link ?? [])].every(wayOff)) return false;
  for (let shut = 0; shut <= gates.length; shut++) {
    const closing = gateCells.slice(shut);
    const withLanes = flood(board, start, (c) => isOpen(c) && !closing.includes(c));
    const without = flood(board, start, (c) => free(c) && !closing.includes(c));
    if (without.size !== [...withLanes].filter(free).length) return false;
    const next = gates[shut];
    if (next ? !without.has(next.button) : without.size !== opens.filter(free).length || !targets.every((t) => touches(board, t, without))) return false;
  }
  return true;
}

/** Decides what stands where. It has its own random stream, so a change here never moves a board. */
function finish(plan: Plan, spec: Spec, seed: number, fallback: boolean, tries: number): Level {
  const { bigs, ...board } = plan;
  const rng = createRng(seed ^ 0x9e3779b9);
  const taken = new Set(bigs.flatMap((c) => square(board, c)));
  // Things right above a target would be half hidden, so that ground is the first to stay bare.
  const hidden = new Set([...board.targets.flatMap((t) => shaded(board, t.cells)), ...board.gates.flatMap((g) => shaded(board, [g.cell]))]);
  const singles = shuffle(rng, board.blocked.filter((c) => !taken.has(c))).sort((a, b) => Number(hidden.has(a)) - Number(hidden.has(b)));
  const dressed = Math.min(singles.filter((c) => !hidden.has(c)).length, Math.max(0, Math.floor(board.blocked.length * spec.dressed) - taken.size));
  const obstacles = Math.ceil(dressed * OBSTACLE_SHARE);
  const [firstBig, firstObstacle, firstScenery] = [rng, rng, rng].map((r) => Math.floor(r() * 60)) as [number, number, number];
  const pieces: Piece[] = [
    ...bigs.map((cell, i): Piece => ({ cell, cells: square(board, cell), kind: 'big', variant: firstBig + i })),
    // Counting up from a random start gives a mix, where separate rolls would often repeat.
    ...singles.slice(0, dressed).map(
      (cell, i): Piece =>
        i < obstacles
          ? { cell, cells: [cell], kind: 'obstacle', variant: firstObstacle + i }
          : { cell, cells: [cell], kind: 'scenery', variant: firstScenery + i },
    ),
  ];
  return { ...board, moment: 'day', pieces, fallback, tries };
}
