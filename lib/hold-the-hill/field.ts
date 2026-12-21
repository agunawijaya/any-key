import { bint, single, type Random } from "./basic";
import type { Rules } from "./rules";

/*
 * One battlefield: two flat shelves at the edges, a peak somewhere between them,
 * and cosine curves joining the three. Ground heights are single-precision
 * numbers indexed 1..320; slot 0 is never written, as in the original.
 */

export type Field = {
  heights: Float64Array;
  /** The ground as first drawn, before any crater. */
  original: Float64Array;
  /** Column of the left and the right gun. */
  bases: [number, number];
  /** Where the left shelf ends and the right one begins. */
  shelves: [number, number];
  peak: { x: number; height: number };
  /** "hill": two curves meeting at the peak; "slope": one curve across, peak ignored. */
  shape: "hill" | "slope";
};

const SHELF_LOW = 15;

/** The two shelf heights: the lower is always 15, the higher keeps the difference. */
function shelfHeights(first: number, second: number): [number, number] {
  if (first === second) return [SHELF_LOW, SHELF_LOW];
  if (first > second) return [single(SHELF_LOW + single(first - second)), SHELF_LOW];
  return [SHELF_LOW, single(SHELF_LOW + single(second - first))];
}

/** Fills the columns first..last with a cosine bowl of the given centre and amplitude, advancing the angle by `step` each column. */
function curve(heights: Float64Array, first: number, last: number, start: number, step: number, centre: number, amplitude: number, rules: Rules): void {
  let angle = start;
  for (let i = first; i <= last; i++) {
    angle = single(angle + step);
    heights[i] = single(centre + single(single(Math.cos(single(angle * rules.degree))) * amplitude));
  }
}

export function generateField(random: Random, rules: Rules): Field {
  const draw = () => random.next();
  const width = rules.width;
  const heights = new Float64Array(width + 1);

  const x1 = bint(single(53 + single(draw() * 60)));
  const x2 = bint(single(198 + single(draw() * 60)));
  const leftBase = bint(single(20 + single(single(x1 - 20) * draw())));
  const rightBase = bint(single(x2 + single(single(300 - x2) * draw())));

  const [leftShelf, rightShelf] = shelfHeights(single(single(draw() * 98) + 2), single(single(draw() * 98) + 2));
  heights.fill(leftShelf, 1, x1 + 1);
  draw(); // the program draws a third height here and never uses it; the sequence must still advance
  heights.fill(rightShelf, x2, width + 1);

  const peakX = x1 + bint(single(draw() * (x2 - x1 - 20))) + 10;
  const peakHeight = single(single(draw() * 90) + 50);
  heights[peakX] = peakHeight;

  const leftRise = single(single(peakHeight - heights[1]) / 2);
  const rightRise = single(single(peakHeight - heights[width]) / 2);
  const shape: Field["shape"] = single(leftRise * rightRise) < 0 ? "slope" : "hill";

  if (shape === "hill") {
    const leftStep = single(180 / (peakX - x1 + 1));
    curve(heights, x1 + 1, peakX - 1, -180, leftStep, single(heights[1] + leftRise), leftRise, rules);
    const rightStep = single(180 / (x2 - peakX + 1));
    curve(heights, peakX + 1, x2 - 1, 0, rightStep, single(heights[width] + rightRise), rightRise, rules);
  } else {
    const drop = single(single(heights[1] - heights[width]) / 2);
    const step = single(180 / (x2 - x1 + 1));
    curve(heights, x1 + 1, x2 - 1, 0, step, single(heights[width] + drop), drop, rules);
  }

  return {
    heights,
    original: heights.slice(),
    bases: [leftBase, rightBase],
    shelves: [x1, x2],
    peak: { x: peakX, height: peakHeight },
    shape,
  };
}
