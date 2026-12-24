import { bisectRoot, extremum } from "../numeric";
import { the, type Oracle } from "..";

/*
 * Roads to the coordinate answers that never use the formulas the generators
 * teach: a point is walked along a line in small steps, a crossing is found
 * by bisection, and the foot of a perpendicular is the place where the
 * distance to the line stops getting smaller.
 */

type Point = { x: number; y: number };

const STEPS = 20000;

/** The point a share `t` of the way from `a` to `b`. */
const along = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** The path from `a` to `b` measured by adding up many short straight pieces. */
function pathLength(a: Point, b: Point, upTo = 1): number {
  let total = 0;
  let previous = a;
  for (let i = 1; i <= STEPS; i++) {
    const next = along(a, b, (upTo * i) / STEPS);
    total += Math.hypot(next.x - previous.x, next.y - previous.y);
    previous = next;
  }
  return total;
}

/** The share of the way along a path at which the walker is as far from the start as from the end, found by bisection. */
function halfwayShare(a: Point, b: Point): number {
  const unevenness = (t: number) => Math.hypot(along(a, b, t).x - a.x, along(a, b, t).y - a.y) - Math.hypot(b.x - along(a, b, t).x, b.y - along(a, b, t).y);
  return bisectRoot(unevenness, 0, 1);
}

const endsOf = (p: Parameters<Oracle>[0]): [Point, Point] => [
  { x: the(p, "x1"), y: the(p, "y1") },
  { x: the(p, "x2"), y: the(p, "y2") },
];

/** The slope found from one tiny step along the path, the way a walker would feel it. */
function stepGradient(a: Point, b: Point): number {
  const [from, to] = [along(a, b, 0.5), along(a, b, 0.5 + 1e-6)];
  return (to.y - from.y) / (to.x - from.x);
}

const twoPoints: Oracle = (p) => {
  const [a, b] = endsOf(p);
  switch (p.asked.id) {
    case "d":
      return pathLength(a, b);
    case "half":
      return pathLength(a, b, halfwayShare(a, b));
    case "mid": {
      const middle = along(a, b, halfwayShare(a, b));
      return p.asked.label.includes("x reading") ? middle.x : middle.y;
    }
    case "g":
      return stepGradient(a, b);
    case "pc":
      return 100 * stepGradient(a, b);
    default:
      throw new Error(`two-points: unexpected ask ${p.asked.id}`);
  }
};

/* ---------- The line through two points, or through one with a gradient ---------- */

type Line = { x: number; y: number; slope: number };

/**
 * The line a problem describes, as a point on it and the gradient. A gradient
 * given as a fall over a distance is a drain, which only ever falls.
 */
function lineOf(p: Parameters<Oracle>[0]): Line {
  const [x, y] = [the(p, "x1"), the(p, "y1")];
  if (p.quantities.some((q) => q.id === "x2")) {
    const [a, b] = endsOf(p);
    return { x, y, slope: stepGradient(a, b) };
  }
  if (p.quantities.find((q) => q.id === "m")?.role === "given") return { x, y, slope: the(p, "m") };
  return { x, y, slope: -the(p, "rise") / the(p, "run") };
}

const WALK_STEPS = 600;

/** The height of the line at x, reached by walking from the known point in small steps. */
function walkTo(line: Line, x: number): number {
  const stride = (x - line.x) / WALK_STEPS;
  let height = line.y;
  for (let i = 0; i < WALK_STEPS; i++) height += line.slope * stride;
  return height;
}

/** The x where the walk reaches `level`, by bisection on the walked height. */
function reach(line: Line, level: number): number {
  const wanted = (x: number) => walkTo(line, x) - level;
  const far = line.x + 4 * (Math.abs(line.y - level) / Math.abs(line.slope) + 1);
  return line.slope > 0 === line.y < level ? bisectRoot(wanted, line.x, far) : bisectRoot(wanted, line.x - (far - line.x), line.x);
}

const lineEquation: Oracle = (p) => {
  const line = lineOf(p);
  switch (p.asked.id) {
    case "m":
      return line.slope;
    case "c":
      return walkTo(line, 0);
    case "xi":
      return reach(line, 0);
    case "y":
      return walkTo(line, the(p, "at"));
    case "x":
      return reach(line, the(p, "level"));
    default:
      throw new Error(`line-equation: unexpected ask ${p.asked.id}`);
  }
};

/* ---------- Lines that meet ---------- */

/** Where two stated lines cross, found by bisection on the gap between them; then y on the first line. */
function crossing(p: Parameters<Oracle>[0]): number {
  const [m1, c1, m2, c2] = [the(p, "m1"), the(p, "c1"), the(p, "m2"), the(p, "c2")];
  const gap = (x: number) => m1 * x + c1 - (m2 * x + c2);
  const x = bisectRoot(gap, -1e4, 1e4);
  return p.asked.id === "y" ? m1 * x + c1 : x;
}

/** The gradient of the path at right angles: the direction whose dot product with the line's direction is zero, found by bisection on the angle. */
function rightAngleGradient(m: number): number {
  const alongLine = (angle: number) => Math.cos(angle) + m * Math.sin(angle);
  return Math.tan(bisectRoot(alongLine, 0.001, Math.PI - 0.001));
}

/** The point of the line nearest to the stated point: where the squared distance stops getting smaller. */
function nearestOnLine(p: Parameters<Oracle>[0]): { x: number; y: number; distance: number } {
  const [m, c, px, py] = [the(p, "m"), the(p, "c"), the(p, "px"), the(p, "py")];
  const squared = (x: number) => (px - x) ** 2 + (py - (m * x + c)) ** 2;
  const reach = 4 * (px + py + c + 10);
  const x = extremum(squared, -reach, reach, "min");
  return { x, y: m * x + c, distance: Math.sqrt(squared(x)) };
}

const perpendicular: Oracle = (p) => {
  if (p.asked.id === "mp") return rightAngleGradient(the(p, "m"));
  const foot = nearestOnLine(p);
  if (p.asked.id === "fx") return foot.x;
  if (p.asked.id === "fy") return foot.y;
  return foot.distance;
};

export const COORDINATE_GEOMETRY_ORACLES: Record<string, Oracle> = {
  "high.coordinates.two-points": twoPoints,
  "high.coordinates.line-equation": lineEquation,
  "high.coordinates.lines-meet": (p) => (p.quantities.some((q) => q.id === "m1") ? crossing(p) : perpendicular(p)),
};
