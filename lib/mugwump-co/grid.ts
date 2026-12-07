/*
 * The hunting ground: a square of cells with (0, 0) in the south-west
 * corner, x growing east and y growing north, as in the 1970s programs.
 * Every clue is a pure function of two cells, so worlds can only change how
 * a clue looks, never what it says.
 */

export type Cell = { x: number; y: number };

export type Compass = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

export const sameCell = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y;

export function allCells(size: number): Cell[] {
  const cells: Cell[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) cells.push({ x, y });
  return cells;
}

export const distance = (a: Cell, b: Cell) => Math.hypot(a.x - b.x, a.y - b.y);

/** The distance a mugwump clue shows: rounded honestly to one decimal (the 1973 program cut it short instead). */
export const shownDistance = (a: Cell, b: Cell) => Math.round(distance(a, b) * 10) / 10;

/** Which way to walk from `from` to reach `to`; null when they are the same cell. */
export function compassTowards(from: Cell, to: Cell): Compass | null {
  const north = to.y > from.y ? "N" : to.y < from.y ? "S" : "";
  const east = to.x > from.x ? "E" : to.x < from.x ? "W" : "";
  return ((north + east) as Compass) || null;
}

const WORDS: Record<Compass, string> = { N: "north", NE: "north-east", E: "east", SE: "south-east", S: "south", SW: "south-west", W: "west", NW: "north-west" };

export const compassWords = (direction: Compass) => WORDS[direction];

/** Angle of a compass direction, in radians anticlockwise from east. */
export function compassAngle(direction: Compass): number {
  const order: Compass[] = ["E", "NE", "N", "NW", "W", "SW", "S", "SE"];
  return (order.indexOf(direction) * Math.PI) / 4;
}

/** The cells a hidden creature could still be in, given every pebble's ripple so far. */
export function ringCandidates(size: number, tosses: { at: Cell; shown: number }[]): Cell[] {
  return allCells(size).filter((cell) => tosses.every((t) => shownDistance(t.at, cell) === t.shown));
}

/** The cells a hurkle could still be in, given every weathervane reading so far. */
export function vaneCandidates(size: number, readings: { at: Cell; points: Compass | null }[]): Cell[] {
  return allCells(size).filter((cell) => readings.every((r) => compassTowards(r.at, cell) === r.points));
}

export const cellKey = (c: Cell) => `${c.x},${c.y}`;

export const inGrid = (size: number, c: Cell) => Number.isInteger(c.x) && Number.isInteger(c.y) && c.x >= 0 && c.y >= 0 && c.x < size && c.y < size;

/** The cells a creature can reach in one step: the eight around it, inside the grid. */
export function neighbours(size: number, c: Cell): Cell[] {
  const around: Cell[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const next = { x: c.x + dx, y: c.y + dy };
      if ((dx || dy) && inGrid(size, next)) around.push(next);
    }
  }
  return around;
}

/** Every cell within one step of `cells`, the cells themselves included: where a creature that may have moved can be now. */
export function widen(size: number, cells: Cell[]): Cell[] {
  const seen = new Map(cells.map((c) => [cellKey(c), c]));
  for (const c of cells) for (const n of neighbours(size, c)) if (!seen.has(cellKey(n))) seen.set(cellKey(n), n);
  return [...seen.values()];
}
