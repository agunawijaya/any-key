/*
 * The three grids. Classic is the 1970s 10 by 10; the bigger marshes give
 * proportionally more tries (each creature's module says how many).
 */

export type GridSize = 10 | 15 | 20;

export const GRID_SIZES: { size: GridSize; name: string; blurb: string }[] = [
  { size: 10, name: "Classic", blurb: "10 by 10, as in the 1970s" },
  { size: 15, name: "Wide", blurb: "15 by 15, a few more tries" },
  { size: 20, name: "Big Marsh", blurb: "20 by 20, more tries still" },
];

export const isGridSize = (n: number): n is GridSize => n === 10 || n === 15 || n === 20;

/** Picks the entry for a grid size from a table of three. */
export const bySize = <T>(size: number, table: Record<GridSize, T>): T => table[isGridSize(size) ? size : 10];
