import { the, type Oracle } from "..";
import { bisectRoot, extremum } from "../numeric";

/*
 * The quadratic problems solved without the formula: the area equation by
 * closing in on the sign change of the polynomial, and the arc by finding its
 * highest point and closing in on the ground beyond it.
 */

/** Doubles a bound while `stillShort` holds, so bisection has a sign change to close in on. */
function reachBeyond(stillShort: (x: number) => boolean, from: number): number {
  let far = Math.max(1, from);
  while (stillShort(far) && far < 1e9) far *= 2;
  return far;
}

const rectangle: Oracle = (p) => {
  const [area, more] = [the(p, "area"), the(p, "more")];
  const sides = (width: number) => width * (width + more) - area;
  const width = bisectRoot(sides, 0, reachBeyond((w) => sides(w) < 0, 1));
  return p.asked.id === "length" ? width + more : width;
};

const arc: Oracle = (p) => {
  const [start, slope, bend] = [the(p, "start"), the(p, "slope"), the(p, "bend")];
  const height = (x: number) => start + slope * x - bend * x * x;
  const top = extremum(height, 0, (4 * slope) / bend + 10);
  return bisectRoot(height, top, reachBeyond((x) => height(x) > 0, top + 1));
};

/** A thrown thing's height 4.9t² below a straight climb: landing time, top, or the stretch spent above a level, found by closing in on each crossing. */
const flight: Oracle = (p) => {
  const [start, speed] = [the(p, "start"), the(p, "speed")];
  const height = (t: number) => start + speed * t - 4.9 * t * t;
  const top = extremum(height, 0, (2 * speed) / 4.9 + 10);
  switch (p.asked.id) {
    case "landing":
      return bisectRoot(height, top, reachBeyond((t) => height(t) > 0, top + 1));
    case "peak":
      return height(top);
    case "stay": {
      const level = the(p, "level");
      const up = bisectRoot((t) => height(t) - level, 0, top);
      const down = bisectRoot((t) => height(t) - level, top, reachBeyond((t) => height(t) > level, top + 1));
      return down - up;
    }
    default:
      throw new Error(`high.quadratic.peaks: no asked quantity ${p.asked.id}`);
  }
};

/** Takings or area, searched for their greatest value rather than read off the completed square. */
const turningPoint: Oracle = (p) => {
  if (p.frame === "stall") {
    const [demand, slope] = [the(p, "demand"), the(p, "slope")];
    const takings = (price: number) => price * (demand - slope * price);
    const best = extremum(takings, 0, demand / slope);
    // The book holds money in cents, while the price and the demand are in dollars.
    return 100 * (p.asked.id === "bestPrice" ? best : takings(best));
  }
  const fence = the(p, "fence");
  const area = (end: number) => end * (fence - 2 * end);
  const best = extremum(area, 0, fence / 2);
  return p.asked.id === "end" ? best : area(best);
};

export const QUADRATICS_ORACLES: Record<string, Oracle> = {
  "high.quadratic.pen-or-arc": (p) => (p.quantities.some((q) => q.id === "area") ? rectangle(p) : arc(p)),
  "high.quadratic.peaks": (p) => (p.frame === "toss" || p.frame === "rocket" ? flight(p) : turningPoint(p)),
};
