import { the, type Oracle } from "..";
import { bisectRoot } from "../numeric";

/*
 * Trigonometry oracles: each problem is rebuilt as points on a plane and
 * measured with hypot and atan2, rather than with the ratio the generator
 * used. A point is placed by searching for where it meets the right angle
 * or the right distance, so no sine, cosine or tangent is applied to the
 * given angle in the way the textbook formula applies it.
 */

const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** The height at which the ray from the origin at `angle` degrees stands over a point `run` away along the ground. */
function heightOverRun(angle: number, run: number): number {
  return bisectRoot((y) => toDegrees(Math.atan2(y, run)) - angle, 0, run * 1e4);
}

/** The point on the ray at `angle` degrees that lies `length` from the origin, found by walking along the circle. */
function pointAtLength(angle: number, length: number): [number, number] {
  const x = bisectRoot((across) => toDegrees(Math.atan2(Math.sqrt(length * length - across * across), across)) - angle, 0, length);
  return [x, Math.sqrt(length * length - x * x)];
}

/** How far along the ground a point at `height` must be for the line from the origin to rise at `angle` degrees. */
function runUnderHeight(angle: number, height: number): number {
  return bisectRoot((x) => toDegrees(Math.atan2(height, x)) - angle, height * 1e-4, height * 1e4);
}

const elevation: Oracle = (p) => {
  switch (p.frame) {
    case "crane":
      return the(p, "tower") + pointAtLength(the(p, "angle"), the(p, "jib"))[1];
    case "kite":
      return the(p, "hand") + pointAtLength(the(p, "angle"), the(p, "string"))[1];
    case "flagpole":
      return the(p, "eye") + heightOverRun(the(p, "angle"), the(p, "run"));
    case "lighthouse":
      return toDegrees(Math.atan2(the(p, "lamp"), the(p, "run")));
    case "gallery":
      return runUnderHeight(the(p, "angle"), the(p, "height"));
    case "mast": {
      const mast = the(p, "mast");
      return Math.hypot(runUnderHeight(the(p, "angle"), mast), mast);
    }
    case "ramp": {
      const rise = the(p, "rise");
      const board = the(p, "board");
      return toDegrees(Math.atan2(rise, Math.sqrt(board * board - rise * rise)));
    }
    default:
      throw new Error(`high.trig.elevation: no frame ${p.frame}`);
  }
};

type Point = [number, number];

/** The point `length` from the origin, `degrees` anticlockwise from the x axis: a rotated copy of (length, 0). */
function rotated(length: number, degrees: number): Point {
  const turn = (degrees * Math.PI) / 180;
  return [length * Math.cos(turn), length * Math.sin(turn)];
}

/** A compass bearing, clockwise from north, as a point `distance` out from the origin. */
function onBearing(distance: number, bearing: number): Point {
  const [east, north] = rotated(distance, 90 - bearing);
  return [east, north];
}

const apart = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);

/**
 * The angle between two sides, in degrees, when the third side is known: swing
 * the second side round from the first until its far end is the right
 * distance from the first side's far end.
 */
function angleBetween(near: number, far: number, opposite: number): number {
  return bisectRoot((degrees) => apart([near, 0], rotated(far, degrees)) - opposite, 0, 180);
}

const cosineRule: Oracle = (p) => {
  switch (p.frame) {
    case "paths":
    case "beam":
      return apart([the(p, "legA"), 0], rotated(the(p, "legB"), the(p, "angle")));
    case "ships": {
      const time = the(p, "time");
      return apart(onBearing(the(p, "speedA") * time, the(p, "bearingA")), onBearing(the(p, "speedB") * time, the(p, "bearingB")));
    }
    case "field":
    case "gable":
      return angleBetween(the(p, "sideA"), the(p, "sideB"), the(p, "sideC"));
    default:
      throw new Error(`high.trig.cosine-rule: no frame ${p.frame}`);
  }
};

/** Where the line from `from` along `direction` meets the line from `other` along `back`, by solving the two line equations together. */
function meeting(from: Point, direction: Point, other: Point, back: Point): Point {
  const det = direction[0] * -back[1] - direction[1] * -back[0];
  const dx = other[0] - from[0];
  const dy = other[1] - from[1];
  const along = (dx * -back[1] - dy * -back[0]) / det;
  return [from[0] + along * direction[0], from[1] + along * direction[1]];
}

const sineRule: Oracle = (p) => {
  switch (p.frame) {
    case "river":
    case "coast": {
      // Posts at both ends of the baseline; the sight lines are found as lines and where they cross, not by the sine rule.
      const base = the(p, "base");
      const [first, second] = [the(p, "angleA"), the(p, "angleB")];
      const tree = meeting([0, 0], rotated(1, first), [base, 0], rotated(1, 180 - second));
      return p.asked.id === "toFirst" ? apart([0, 0], tree) : apart([base, 0], tree);
    }
    case "ship": {
      const start: Point = [0, 0];
      const next = onBearing(the(p, "sailed"), the(p, "course"));
      const light = meeting(start, onBearing(1, the(p, "bearing1")), next, onBearing(-1, the(p, "bearing2")));
      return apart(next, light);
    }
    case "flag": {
      const [near, far, angle] = [the(p, "near"), the(p, "far"), the(p, "angle")];
      // The flag is on the line out from the first surveyor at the stated angle, `far` from the second.
      const out = bisectRoot((r) => apart(rotated(r, angle), [near, 0]) - far, 0, near + far);
      const flag = rotated(out, angle);
      const towardFirst = Math.atan2(-flag[1], -flag[0]);
      const towardSecond = Math.atan2(-flag[1], near - flag[0]);
      return toDegrees(Math.abs(towardFirst - towardSecond));
    }
    default:
      throw new Error(`high.trig.sine-rule: no frame ${p.frame}`);
  }
};

export const TRIGONOMETRY_ORACLES: Record<string, Oracle> = {
  "high.trig.sine-rule": sineRule,
  "high.trig.elevation": elevation,
  "high.trig.cosine-rule": cosineRule,
};
