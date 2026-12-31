/*
 * The table: a grid of cells, a marble that rolls from cell to cell without
 * ever stopping, and the panes of glass it glances off. Everything the modes
 * have in common about where the marble goes is here, with nothing drawn and
 * nothing random.
 */

export const COLS = 20;
export const ROWS = 11;

export type Cell = { c: number; r: number };
/** One step along a row or a column; r runs down the table. */
export type Heading = readonly [number, number];
/** The two ways a pane can stand, named after the keys that stand it there. */
export type Lean = "/" | "\\";
export const LEANS: readonly Lean[] = ["/", "\\"];

/** Coloured glass, in the puzzles that use it. */
export type Tint = "red" | "yellow" | "blue";
/** What the marble can shine with: one glass, or two mixed. */
export type Hue = Tint | "orange" | "green" | "purple";

export type Side = 0 | 1;

export type Pane = Cell & {
  lean: Lean;
  /** Which of the glazier's designs it wears; only the picture cares. */
  look: number;
  knocks: number;
  tint?: Tint;
  /** Part of a puzzle: the player can't take it away. */
  fixed?: boolean;
  /** Duel: whose it is. */
  owner?: Side;
};

export type Rolling = Cell & { d: Heading };

export type Panes = Map<number, Pane>;

export const at = ({ c, r }: Cell) => c + r * COLS;
export const sameCell = (a: Cell, b: Cell) => a.c === b.c && a.r === b.r;
export const inside = (c: number, r: number) => c >= 0 && r >= 0 && c < COLS && r < ROWS;

/** How a marble leaves a pane. */
export const turn = ([dx, dy]: Heading, lean: Lean): Heading => (lean === "/" ? [0 - dy, 0 - dx] : [dy, dx]);

/** The next cell and the heading into it; at the rail the marble turns straight back. */
export function ahead({ c, r, d }: Rolling): Rolling {
  const heading: Heading = inside(c + d[0], r + d[1]) ? d : [0 - d[0], 0 - d[1]];
  return { c: c + heading[0], r: r + heading[1], d: heading };
}

/** Rolls on to the next cell and round whatever pane stands there. */
export function rollOn(marble: Rolling, panes: Panes): Rolling {
  const next = ahead(marble);
  const pane = panes.get(at(next));
  return pane ? { ...next, d: turn(next.d, pane.lean) } : next;
}

/** How many cells until the marble reaches `goal` if nobody touches the table, or Infinity. */
export function stepsTo(marble: Rolling, panes: Panes, goal: Cell, limit = 60): number {
  let m = marble;
  for (let steps = 1; steps <= limit; steps++) {
    m = rollOn(m, panes);
    if (sameCell(m, goal)) return steps;
  }
  return Infinity;
}

const MIXED: { [pair: string]: Hue } = { "red+yellow": "orange", "blue+yellow": "green", "blue+red": "purple" };

/** The marble's colour from the glass it last touched: one colour, or two different ones in a row, mixed. */
export function hueOf(tints: readonly Tint[]): Hue | null {
  const last = tints.at(-1);
  if (!last) return null;
  const before = tints.at(-2);
  return !before || before === last ? last : MIXED[[before, last].sort().join("+")];
}
