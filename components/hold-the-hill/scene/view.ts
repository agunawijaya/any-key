/*
 * Where the field lands on the canvas. The game keeps the 1982 program's
 * world: 320 columns across, heights counted up from the bottom of a
 * 200-row screen. The diorama spreads the columns over the whole width and
 * stretches the heights a little less than the CGA screen did, so the
 * tallest hill the program can make still leaves sky above it for the arcs.
 */

export const COLUMNS = 320;

/** The tallest ground the field generator can make (a 98-unit shelf over the 15-unit floor, or a 140-unit peak), plus room for the shells. */
const SKY_ROOM = 172;

export type HillView = {
  /** CSS pixels. */
  width: number;
  height: number;
  /** Pixels per column and per unit of height. */
  sx: number;
  sy: number;
  /** Screen y of height 0. */
  floor: number;
  x(column: number): number;
  y(height: number): number;
  columnAt(px: number): number;
  heightAt(py: number): number;
};

export function hillView(width: number, height: number): HillView {
  const sx = width / COLUMNS;
  // The CGA screen drew a unit of height 1.2 times as tall as a column; we keep that unless the screen is too short for it.
  const sy = Math.min(sx * 1.2, (height * 0.97) / SKY_ROOM);
  const floor = height + sy * 3;
  return {
    width,
    height,
    sx,
    sy,
    floor,
    x: (column) => column * sx,
    y: (h) => floor - h * sy,
    columnAt: (px) => px / sx,
    heightAt: (py) => (floor - py) / sy,
  };
}

/** The ground's height at a fractional column, joining the program's whole columns with straight lines. */
export function surfaceAt(heights: ArrayLike<number>, column: number) {
  const c = Math.max(1, Math.min(COLUMNS, column));
  const i = Math.floor(c);
  const t = c - i;
  const a = heights[i];
  const b = heights[Math.min(COLUMNS, i + 1)];
  return a + (b - a) * t;
}
