export type World = 'town' | 'sea';
export type Trail = 'little' | 'big';
export type Dir = 'up' | 'right' | 'down' | 'left';

/** A cell is its index, counted row by row: y * w + x. */
export type Cell = number;

/** What a level looks like today. It never changes the rules. */
export type Moment = 'day' | 'night' | 'rain' | 'party';

export type Spec = {
  readonly w: number;
  readonly h: number;
  /** Blocked cells in total, counting 4 for each 2x2 piece. */
  readonly blocks: number;
  readonly big: number;
  readonly targets: number;
  readonly power: number;
  /** With two, the second button is behind the first gate. */
  readonly gates: 0 | 1 | 2;
  readonly patrols: number;
  /** A pair of linked cells: a tunnel in town, a whale at sea. */
  readonly link: boolean;
  /** One 2x2 target that takes three deliveries, in place of `targets`. */
  readonly finale: boolean;
  /** The share of blocked cells that something stands on. The rest are bare ground. */
  readonly dressed: number;
};

/** Something that stands on blocked cells. The theme turns `variant` into a drawing. */
export type Piece = {
  /** The cell, or the top left cell of a 2x2 piece. */
  readonly cell: Cell;
  readonly cells: readonly Cell[];
  readonly kind: 'big' | 'obstacle' | 'scenery';
  readonly variant: number;
};

export type Target = {
  /** The cell, or the top left cell of the 2x2 finale. */
  readonly cell: Cell;
  readonly cells: readonly Cell[];
  /** How many deliveries finish it. */
  readonly needs: number;
};

export type Gate = { readonly cell: Cell; readonly button: Cell };

export type Link = readonly [Cell, Cell];

export type Level = {
  readonly w: number;
  readonly h: number;
  readonly moment: Moment;
  readonly start: Cell;
  readonly targets: readonly Target[];
  readonly pickups: readonly Cell[];
  readonly pieces: readonly Piece[];
  /** Every blocked cell, dressed or bare, in order. */
  readonly blocked: readonly Cell[];
  /** In the order they open: the button of each is reachable once the gates before it are open. */
  readonly gates: readonly Gate[];
  /** Going in at one end brings the vehicle out at the other. */
  readonly link: Link | null;
  /** The three cells each patrol walks. */
  readonly lanes: readonly (readonly Cell[])[];
  /** True when the spec was too crowded and a simpler board was made instead. */
  readonly fallback: boolean;
  /** How many tries the board took. */
  readonly tries: number;
};

export type Patrol = {
  readonly at: number;
  readonly step: 1 | -1;
  /** Ticks until it comes back to its lane. While this is above 0 it is off the board. */
  readonly away: number;
};

export type State = {
  readonly level: Level;
  readonly vehicle: Cell;
  readonly power: number;
  /** Pickups still on the board. */
  readonly pickups: readonly Cell[];
  /** Deliveries made to each target, in the level's order. */
  readonly given: readonly number[];
  /** Whether each gate is open, in the level's order. */
  readonly open: readonly boolean[];
  readonly patrols: readonly Patrol[];
  readonly won: boolean;
};

export type Obstruction =
  | { readonly kind: 'edge' }
  /** A blocked cell with nothing on it. */
  | { readonly kind: 'ground'; readonly cell: Cell }
  | { readonly kind: 'gate'; readonly index: number }
  | { readonly kind: 'piece'; readonly index: number }
  | { readonly kind: 'patrol'; readonly index: number }
  | { readonly kind: 'target'; readonly index: number };

export type GameEvent =
  | { readonly type: 'moved'; readonly from: Cell; readonly to: Cell; readonly dir: Dir; /** The linked cell it drove into, when it came out at the other end. */ readonly via: Cell | null }
  | { readonly type: 'bumped'; readonly dir: Dir; readonly into: Obstruction }
  | { readonly type: 'needsPower'; readonly dir: Dir; readonly target: number }
  | { readonly type: 'arrived'; readonly dir: Dir; readonly target: number }
  | { readonly type: 'pickedUp'; readonly cell: Cell; readonly power: number }
  | { readonly type: 'gateOpened'; readonly gate: number }
  | { readonly type: 'won' };

export type Result = { readonly state: State; readonly events: readonly GameEvent[] };
