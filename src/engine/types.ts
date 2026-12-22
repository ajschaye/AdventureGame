export type World = 'town' | 'sea';
export type Trail = 'little' | 'big';
export type Dir = 'up' | 'right' | 'down' | 'left';

/** A cell is its index, counted row by row: y * w + x. */
export type Cell = number;

export type Spec = {
  readonly w: number;
  readonly h: number;
  /** Blocked cells in total, counting 4 for each 2x2 piece. */
  readonly blocks: number;
  readonly big: number;
  readonly targets: number;
  readonly power: number;
  readonly gate: boolean;
  readonly patrols: number;
};

/** Something solid on the board. The theme turns `variant` into a drawing. */
export type Piece = {
  /** The cell, or the top left cell of a 2x2 piece. */
  readonly cell: Cell;
  readonly cells: readonly Cell[];
  readonly kind: 'big' | 'obstacle' | 'scenery';
  readonly variant: number;
};

export type Level = {
  readonly w: number;
  readonly h: number;
  readonly start: Cell;
  readonly targets: readonly Cell[];
  readonly pickups: readonly Cell[];
  readonly pieces: readonly Piece[];
  /** Every cell a piece stands on, in order. */
  readonly blocked: readonly Cell[];
  readonly gate: Cell | null;
  readonly button: Cell | null;
  /** The three cells each patrol walks. */
  readonly lanes: readonly (readonly Cell[])[];
  /** True when the spec was too crowded and a simpler board was made instead. */
  readonly fallback: boolean;
  /** How many tries the board took. */
  readonly tries: number;
};

export type Patrol = { readonly at: number; readonly step: 1 | -1 };

export type State = {
  readonly level: Level;
  readonly vehicle: Cell;
  readonly power: number;
  /** Pickups still on the board. */
  readonly pickups: readonly Cell[];
  /** Targets already finished. */
  readonly done: readonly Cell[];
  readonly gateOpen: boolean;
  readonly patrols: readonly Patrol[];
  readonly won: boolean;
};

export type Obstruction =
  | { readonly kind: 'edge' }
  | { readonly kind: 'gate' }
  | { readonly kind: 'piece'; readonly index: number }
  | { readonly kind: 'patrol'; readonly index: number }
  | { readonly kind: 'target'; readonly cell: Cell };

export type GameEvent =
  | { readonly type: 'moved'; readonly from: Cell; readonly to: Cell; readonly dir: Dir }
  | { readonly type: 'bumped'; readonly dir: Dir; readonly into: Obstruction }
  | { readonly type: 'needsPower'; readonly dir: Dir; readonly target: Cell }
  | { readonly type: 'arrived'; readonly dir: Dir; readonly target: Cell }
  | { readonly type: 'pickedUp'; readonly cell: Cell; readonly power: number }
  | { readonly type: 'gateOpened' }
  | { readonly type: 'won' };

export type Result = { readonly state: State; readonly events: readonly GameEvent[] };
