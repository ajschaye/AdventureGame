import { distance, flood, neighbours, square, xOf } from './grid.ts';
import { createRng, shuffle, type Rng } from './rng.ts';
import type { Cell, Level, Piece, Spec } from './types.ts';

const TRIES = 200;
const LANE = 3;
const OBSTACLE_SHARE = 0.6;

type Plan = Omit<Level, 'pieces' | 'fallback' | 'tries'> & { readonly bigs: readonly Cell[] };

/**
 * Makes a board that can always be won. Each part is checked before it is kept, so there is no loop that waits
 * for a count, and a spec that is too crowded gives a simpler board.
 */
export function generate(spec: Spec, seed: number): Level {
  const rng = createRng(seed);
  for (let i = 0; i < TRIES; i++) {
    const plan = attempt(spec, rng);
    if (plan) return finish(plan, seed, false, i + 1);
  }
  const simple: Spec = { ...spec, gate: false, patrols: 0, big: 0, blocks: Math.floor(spec.w * spec.h * 0.2) };
  for (let i = 0; i < TRIES; i++) {
    const plan = attempt(simple, rng);
    if (plan) return finish(plan, seed, true, TRIES + i + 1);
  }
  return finish(emptyPlan(spec), seed, true, TRIES * 2);
}

function emptyPlan({ w, h }: Spec): Plan {
  const start = startOf(w, h);
  return { w, h, start, targets: [start < w ? 0 : w >> 1], pickups: [], blocked: [], bigs: [], gate: null, button: null, lanes: [] };
}

const startOf = (w: number, h: number): Cell => (h - 1) * w + (w >> 1);

function attempt(spec: Spec, rng: Rng): Plan | null {
  const { w, h } = spec;
  const cells = [...Array(w * h).keys()];
  const start = startOf(w, h);

  const targets: Cell[] = [];
  const topRows = Math.max(2, Math.ceil(h / (spec.targets > 2 ? 2 : 3)));
  for (const c of shuffle(rng, cells.slice(0, topRows * w))) {
    if (targets.length === spec.targets) break;
    if (distance(spec, c, start) >= 3 && targets.every((t) => distance(spec, t, c) >= 2)) targets.push(c);
  }
  if (targets.length < spec.targets) return null;

  // Obstacles: tried once each, and kept only if the rest of the board stays in one piece.
  const isTarget = new Set(targets);
  const blocked = new Set<Cell>();
  const sound = (extra: readonly Cell[]) => {
    const open = (c: Cell) => !blocked.has(c) && !isTarget.has(c) && !extra.includes(c);
    return (
      flood(spec, start, open).size === cells.length - blocked.size - extra.length - targets.length &&
      targets.every((t) => neighbours(spec, t).some(open))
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
  for (const c of shuffle(rng, cells)) {
    if (blocked.size >= spec.blocks) break;
    if (c === start || isTarget.has(c) || blocked.has(c) || !sound([c])) continue;
    blocked.add(c);
  }
  if (blocked.size !== spec.blocks || bigs.length < spec.big) return null;

  const isOpen = (c: Cell) => !blocked.has(c) && !isTarget.has(c);
  const opens = cells.filter(isOpen);
  const used = new Set([start]);

  let gate: Cell | null = null;
  let button: Cell | null = null;
  let nearSide = new Set(opens);
  if (spec.gate) {
    const found = placeGate(spec, rng, start, targets, opens, isOpen);
    if (!found) return null;
    ({ gate, button, nearSide } = found);
    used.add(gate).add(button);
  }

  // Pickups: of four random cells, the one farthest from everything else.
  const pickups: Cell[] = [];
  for (let i = 0; i < spec.power; i++) {
    const choices = shuffle(rng, opens.filter((c) => !used.has(c) && distance(spec, c, start) >= 2)).slice(0, 4);
    const gap = (c: Cell) => Math.min(...[...used].map((u) => distance(spec, u, c)));
    const best = choices.sort((a, b) => gap(b) - gap(a))[0];
    if (best === undefined) return null;
    pickups.push(best);
    used.add(best);
  }

  const lanes: Cell[][] = [];
  for (let i = 0; i < spec.patrols; i++) {
    const lane = placeLane(spec, rng, { start, targets, opens, isOpen, used, lanes, gate, nearSide });
    if (!lane) return null;
    lanes.push(lane);
    for (const c of lane) used.add(c);
  }

  return { w, h, start, targets, pickups, blocked: [...blocked].sort((a, b) => a - b), bigs, gate, button, lanes };
}

/** A gate cuts the board in two, with a target beyond it and its button on the near side. */
function placeGate(
  spec: Spec,
  rng: Rng,
  start: Cell,
  targets: readonly Cell[],
  opens: readonly Cell[],
  isOpen: (c: Cell) => boolean,
): { gate: Cell; button: Cell; nearSide: Set<Cell> } | null {
  for (const gate of shuffle(rng, opens)) {
    if (gate === start) continue;
    const passable = (c: Cell) => isOpen(c) && c !== gate;
    const nearSide = flood(spec, start, passable);
    const farSide = opens.filter((c) => c !== gate && !nearSide.has(c));
    if (farSide.length < 3 || nearSide.size < 5) continue;
    if (targets.every((t) => neighbours(spec, t).some((c) => nearSide.has(c)))) continue;
    if (flood(spec, farSide[0]!, passable).size !== farSide.length) continue;
    const spots = [...nearSide].filter((c) => distance(spec, c, start) >= 2 && distance(spec, c, gate) >= 2);
    const button = shuffle(rng, spots)[0];
    if (button !== undefined) return { gate, button, nearSide };
  }
  return null;
}

type LaneInput = {
  start: Cell;
  targets: readonly Cell[];
  opens: readonly Cell[];
  isOpen: (c: Cell) => boolean;
  used: ReadonlySet<Cell>;
  lanes: readonly (readonly Cell[])[];
  gate: Cell | null;
  nearSide: ReadonlySet<Cell>;
};

/** A lane is kept only if the level can be won without driving on any lane, and every lane cell has a way off. */
function placeLane(spec: Spec, rng: Rng, input: LaneInput): Cell[] | null {
  const { start, targets, opens, isOpen, used, lanes, gate, nearSide } = input;
  const choices: Cell[][] = [];
  for (const c of opens) {
    for (const by of [1, spec.w]) {
      if (by === 1 && xOf(spec, c) > spec.w - LANE) continue;
      const lane = Array.from({ length: LANE }, (_, i) => c + i * by);
      if (lane.every((k) => k < spec.w * spec.h && isOpen(k) && !used.has(k))) choices.push(lane);
    }
  }
  for (const lane of shuffle(rng, choices)) {
    const onLane = new Set([...lanes.flat(), ...lane]);
    const free = (c: Cell) => isOpen(c) && !onLane.has(c);
    const beforeGate = (c: Cell) => free(c) && c !== gate;
    if (![...onLane].every((c) => neighbours(spec, c).some(beforeGate))) continue;
    if (!targets.every((t) => neighbours(spec, t).some(free))) continue;
    if (flood(spec, start, beforeGate).size !== [...nearSide].filter(beforeGate).length) continue;
    if (flood(spec, start, free).size !== opens.filter(free).length) continue;
    return lane;
  }
  return null;
}

/** Decides what stands where. It has its own random stream, so a change here never moves a board. */
function finish(plan: Plan, seed: number, fallback: boolean, tries: number): Level {
  const { bigs, ...board } = plan;
  const rng = createRng(seed ^ 0x9e3779b9);
  const covered = new Set(bigs.flatMap((c) => square(board, c)));
  const singles = shuffle(rng, board.blocked.filter((c) => !covered.has(c)));
  const obstacles = Math.round(singles.length * OBSTACLE_SHARE);
  const [firstBig, firstObstacle, firstScenery] = [rng, rng, rng].map((r) => Math.floor(r() * 60)) as [number, number, number];
  const pieces: Piece[] = [
    ...bigs.map((cell, i): Piece => ({ cell, cells: square(board, cell), kind: 'big', variant: firstBig + i })),
    // Counting up from a random start gives a mix, where separate rolls would often repeat.
    ...singles.map(
      (cell, i): Piece =>
        i < obstacles
          ? { cell, cells: [cell], kind: 'obstacle', variant: firstObstacle + i }
          : { cell, cells: [cell], kind: 'scenery', variant: firstScenery + i },
    ),
  ];
  return { ...board, pieces, fallback, tries };
}
