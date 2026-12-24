import { inAskedUnit, si, the, unitsTo, type Oracle } from "..";
import { integrate } from "../numeric";
import type { Problem } from "../../types";
import type { UnitId } from "../../units";

/*
 * Integration oracles. A total from a rate is found by Simpson's rule on the
 * rate itself, never through an antiderivative. A solid of revolution is
 * found the way the textbook motivates the integral: cut into many thin
 * discs, find each one's volume and add them up.
 */

const has = (p: Problem, id: string) => p.quantities.some((q) => q.id === id);

/** A stated quantity if the problem has it, otherwise zero: absent terms of a polynomial. */
const optional = (p: Problem, id: string) => (has(p, id) ? the(p, id) : 0);

/** What the rate adds up to is in this unit before any conversion the question asks for. */
const TOTAL_UNIT: Record<string, UnitId> = { tank: "l", pool: "l", train: "m", bicycle: "m", roof: "kWh", bed: "m2" };

function areaUnderOracle(p: Problem) {
  const a = optional(p, "a");
  const b = optional(p, "b");
  const c = optional(p, "c");
  const k = optional(p, "k");
  const rate = has(p, "k") ? (t: number) => a * Math.exp(k * t) : (t: number) => a + b * t + c * t * t;
  const total = integrate(rate, the(p, "t1"), the(p, "t2"));
  return unitsTo(total, TOTAL_UNIT[p.frame], p.asked.unit);
}

/** The radius of the solid at distance x along the axis, from what the story states. */
function radiusAt(p: Problem): (x: number) => number {
  switch (p.frame) {
    case "vase":
    case "bell":
      return (x) => the(p, "a") * Math.exp(the(p, "k") * x);
    case "glass":
      return (x) => Math.sqrt(the(p, "kp") * x);
    case "bowl":
      return (x) => Math.sqrt(Math.max(0, the(p, "radius") ** 2 - x * x));
    case "dome": {
      const radius = the(p, "diameter") / 2;
      return (x) => Math.sqrt(Math.max(0, radius * radius - x * x));
    }
    case "nose":
      return (x) => the(p, "m") * x;
    default:
      return (x) => the(p, "a") + the(p, "m") * x;
  }
}

/** The solid's volume as the sum of thin discs, one per slice, each measured at the middle of its slice. */
function discVolume(radius: (x: number) => number, from: number, to: number, slices = 20000): number {
  const thickness = (to - from) / slices;
  let total = 0;
  for (let i = 0; i < slices; i++) {
    const r = radius(from + (i + 0.5) * thickness);
    total += Math.PI * r * r * thickness;
  }
  return total;
}

function volumeRevolutionOracle(p: Problem) {
  const from = has(p, "x1") ? the(p, "x1") : 0;
  const volume = discVolume(radiusAt(p), from, the(p, "x2"));
  const coordinateVolume: UnitId = p.frame === "dome" ? "m3" : "cm3";
  return unitsTo(volume, coordinateVolume, p.asked.unit);
}

/**
 * Work and mean values, each by adding up thin pieces: the force on a winch
 * as the bucket rises, the slices of a tank, a spring's force step by step,
 * and a flow or temperature averaged over its stretch.
 */
function workAndMeansOracle(p: Problem) {
  switch (p.frame) {
    case "rope": {
      const [length, mass, mu, g] = [si(p, "length"), si(p, "bucket"), the(p, "mu"), si(p, "g")];
      const pull = (x: number) => (mass + mu * (length - x)) * g;
      return inAskedUnit(p, integrate(pull, 0, length));
    }
    case "pump": {
      const [radius, depth, spout, rho, g] = [si(p, "diameter") / 2, si(p, "depth"), si(p, "spout"), si(p, "density"), si(p, "g")];
      const sliceWork = (s: number) => rho * g * Math.PI * radius * radius * (s + spout);
      return inAskedUnit(p, integrate(sliceWork, 0, depth));
    }
    case "spring": {
      const [k, c] = [si(p, "k"), the(p, "c")];
      return inAskedUnit(p, integrate((x) => k * x + c * x ** 3, si(p, "x1"), si(p, "x2")));
    }
    case "tap": {
      const [a, b, c, span] = [the(p, "a"), the(p, "b"), the(p, "c"), the(p, "span")];
      const meanPerMinute = integrate((t) => a + b * t - c * t * t, 0, span) / span;
      return unitsTo(meanPerMinute, "lmin", p.asked.unit);
    }
    default: {
      const [base, swing, from, to] = [the(p, "M"), the(p, "A"), the(p, "t1"), the(p, "t2")];
      return integrate((t) => base + swing * Math.sin((Math.PI * t) / 12), from, to) / (to - from);
    }
  }
}

export const INTEGRATION_ORACLES: Record<string, Oracle> = {
  "university.integration.area-under": areaUnderOracle,
  "university.integration.volume-revolution": volumeRevolutionOracle,
  "university.integration.work-and-means": workAndMeansOracle,
};
