import { inAskedUnit, si, the, type Oracle } from "..";
import { bisectRoot, integrate } from "../numeric";
import type { Problem } from "../../types";

/*
 * Circle oracles. None of them uses 2πr, a sector share or the chord
 * formula. Arcs are the sum of many short straight steps along the rim,
 * sector areas the sum of thin triangles from the centre, chords are found
 * from coordinates with Pythagoras and bisection, segments are integrated
 * strip by strip, and a wheel's circumference is the perimeter of a
 * polygon with thousands of sides.
 */

const SLICES = 2000;

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The corners of a polygon with its first corner on the x axis, `slices` steps of `step` radians round a circle. */
function rimPoints(radius: number, step: number, slices: number): [number, number][] {
  const [cos, sin] = [Math.cos(step), Math.sin(step)];
  const points: [number, number][] = [[radius, 0]];
  for (let i = 0; i < slices; i++) {
    const [x, y] = points[i];
    points.push([x * cos - y * sin, x * sin + y * cos]);
  }
  return points;
}

/** The distance along the rim through `degrees`, as the sum of straight steps between close points. */
function arcWalked(radius: number, degrees: number): number {
  const points = rimPoints(radius, radians(degrees) / SLICES, SLICES);
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return total;
}

/** The area of a sector as thin triangles from the centre, each half the cross product of two neighbouring rim points. */
function sectorByTriangles(radius: number, degrees: number): number {
  const points = rimPoints(radius, radians(degrees) / SLICES, SLICES);
  let total = 0;
  for (let i = 1; i < points.length; i++) total += 0.5 * (points[i - 1][0] * points[i][1] - points[i][0] * points[i - 1][1]);
  return total;
}

/** The distance once round a circle, as the perimeter of a polygon of 3600 sides. */
const perimeterOf = (radius: number) => arcWalked(radius, 360);

/** The radius in metres, whether the story gave it or the distance across. */
function radiusOf(p: Problem): number {
  const direct = p.quantities.find((q) => q.id === "radius" && q.role === "given");
  return direct ? si(p, "radius") : si(p, "diameter") / 2;
}

/** The angle, in degrees, at which a walk along the rim of this radius has covered the given length. */
const degreesForArc = (radius: number, length: number) => bisectRoot((degrees) => arcWalked(radius, degrees) - length, 0, 360);

/** The angle, in degrees, at which a sector of this radius has the given area. */
const degreesForArea = (radius: number, area: number) => bisectRoot((degrees) => sectorByTriangles(radius, degrees) - area, 0, 360);

const sectors: Oracle = (p) => {
  switch (p.frame) {
    case "pizza":
      return inAskedUnit(p, arcWalked(radiusOf(p), si(p, "angle")));
    case "sprinkler":
      return inAskedUnit(p, sectorByTriangles(si(p, "reach"), si(p, "angle")));
    case "wiper":
      return inAskedUnit(p, sectorByTriangles(si(p, "blade"), si(p, "angle")));
    case "table":
      return degreesForArc(radiusOf(p), si(p, "edge"));
    case "pond":
      return inAskedUnit(p, degreesForArc(radiusOf(p), si(p, "path")));
    case "cake":
      return degreesForArea(radiusOf(p), si(p, "area"));
    case "track":
      return arcWalked(si(p, "radius"), si(p, "angle")) / si(p, "speed");
    case "roundabout":
      return arcWalked(si(p, "radius"), si(p, "angle")) / si(p, "speed");
    case "clock":
      return inAskedUnit(p, handTipTravel(si(p, "hand"), si(p, "minutes")));
    default:
      throw new Error(`high.circles.sectors: no frame ${p.frame}`);
  }
};

/** How far the tip of a hand that takes an hour for a full circle travels in `seconds`, stepping a second at a time. */
function handTipTravel(length: number, seconds: number): number {
  const points = rimPoints(length, (2 * Math.PI) / 3600, seconds);
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return total;
}

/** Half a chord's length, from the radius and the angle it makes at the centre: the point where the chord's end sits on the circle. */
function halfChordForAngle(radius: number, degrees: number): number {
  return bisectRoot((x) => 2 * Math.atan2(x, Math.sqrt(radius * radius - x * x)) - radians(degrees), 0, radius);
}

/** The area between a chord and its arc, strip by strip: the circle's height above the chord's line. */
function segmentArea(radius: number, degrees: number): number {
  const half = halfChordForAngle(radius, degrees);
  const gap = Math.sqrt(radius * radius - half * half);
  return integrate((x) => Math.sqrt(radius * radius - x * x) - gap, -half, half, 4000);
}

const chords: Oracle = (p) => {
  switch (p.frame) {
    case "window-radius": {
      // The centre sits on the middle line, a height k above the base: it must be as far from an end of the base as from the top of the arch.
      const [half, rise] = [si(p, "width") / 2, si(p, "rise")];
      const k = bisectRoot((height) => Math.hypot(half, height) - (rise - height), -1e4, rise);
      return inAskedUnit(p, rise - k);
    }
    case "window-width":
      return inAskedUnit(p, 2 * halfChordForAngle(si(p, "radius"), si(p, "angle")));
    case "bridge": {
      const [radius, half] = [radiusOf(p), si(p, "bridge") / 2];
      return inAskedUnit(p, bisectRoot((distance) => Math.hypot(half, distance) - radius, 0, radius));
    }
    case "table": {
      const [radius, gap] = [si(p, "radius"), si(p, "gap")];
      return inAskedUnit(p, 2 * bisectRoot((half) => Math.hypot(half, gap) - radius, 0, radius));
    }
    case "cut":
    case "pond-fence":
      return inAskedUnit(p, segmentArea(radiusOf(p), si(p, "angle")));
    default:
      throw new Error(`high.circles.chords: no frame ${p.frame}`);
  }
};

const wheels: Oracle = (p) => {
  switch (p.frame) {
    case "bicycle":
      return inAskedUnit(p, the(p, "turns") * perimeterOf(radiusOf(p)));
    case "cart":
      return si(p, "lane") / perimeterOf(radiusOf(p));
    case "car":
      // The asked unit counts angle in radians a second, so a turn is worth 2π of them.
      return inAskedUnit(p, (si(p, "speed") / perimeterOf(radiusOf(p))) * 2 * Math.PI);
    case "ferris":
      return inAskedUnit(p, perimeterOf(radiusOf(p)) / si(p, "period"));
    case "sweep": {
      // The cabin turns a fixed small angle each second; add them up for as many seconds as it has moved.
      const perSecond = (2 * Math.PI) / si(p, "period");
      let turned = 0;
      for (let second = 0; second < si(p, "wait"); second++) turned += perSecond;
      return turned;
    }
    case "playground":
      return inAskedUnit(p, (perimeterOf(si(p, "distance")) * si(p, "rate")) / (2 * Math.PI));
    default:
      throw new Error(`high.circles.wheels: no frame ${p.frame}`);
  }
};

export const CIRCLES_ORACLES: Record<string, Oracle> = {
  "high.circles.sectors": sectors,
  "high.circles.chords": chords,
  "high.circles.wheels": wheels,
};
