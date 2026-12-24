import { inAskedUnit, si, the, type Oracle } from "..";
import { bisectRoot, derivative, extremum, secondDerivative } from "../numeric";

/*
 * Calculus oracles. Where a generator sets a derivative to zero and solves,
 * these search the function itself for its largest or smallest value; where
 * a generator differentiates a formula, these build the quantity as a
 * function of time from the stated data and differentiate it numerically.
 * Everything is worked in SI units and converted at the end.
 */

const hasQuantity = (p: Parameters<Oracle>[0], id: string) => p.quantities.some((q) => q.id === id);

/** The fence problems: the area x(L − nx) as the width x runs from nothing to the whole fence. */
function fenceOracle(p: Parameters<Oracle>[0]) {
  const fence = si(p, "fence");
  const sections = si(p, "pens") + 1;
  const area = (x: number) => x * (fence - sections * x);
  const x = extremum(area, 0, fence / sections, "max");
  const along = fence - sections * x;
  const best = area(x);
  if (p.asked.id === "along") return inAskedUnit(p, along);
  if (p.asked.id === "penArea") return inAskedUnit(p, best / si(p, "pens"));
  return inAskedUnit(p, best);
}

/** A sheet folded into an open box: the volume as the corner cut runs from nothing to half the shorter side. */
function sheetOracle(p: Parameters<Oracle>[0]) {
  const long = hasQuantity(p, "side") ? si(p, "side") : si(p, "sheetLong");
  const short = hasQuantity(p, "side") ? si(p, "side") : si(p, "sheetShort");
  const volume = (cut: number) => cut * (long - 2 * cut) * (short - 2 * cut);
  const cut = extremum(volume, 0, short / 2, "max");
  if (p.asked.id === "volume" || p.asked.id === "litres") return inAskedUnit(p, volume(cut));
  return inAskedUnit(p, long - 2 * cut);
}

/** A closed tin of fixed volume: the metal area as the radius is tried across a wide range, and the least taken. */
function tinOracle(p: Parameters<Oracle>[0]) {
  const volume = si(p, "volume");
  const area = (r: number) => 2 * Math.PI * r * r + (2 * volume) / r;
  // A tin's radius is some fraction of the cube root of its volume; the range is wide enough not to assume which.
  const scale = Math.cbrt(volume);
  const r = extremum(area, 0.05 * scale, 2 * scale, "min");
  const height = volume / (Math.PI * r * r);
  if (p.asked.id === "height") return inAskedUnit(p, height);
  if (p.asked.id === "diameter") return inAskedUnit(p, 2 * r);
  return inAskedUnit(p, area(r));
}

/**
 * A cone filling from empty at a steady flow: the depth at time t is where
 * the volume reaches flow × t, found by bisection; the rate is the slope of
 * that depth against time at the moment the depth is the stated one.
 */
function coneOracle(p: Parameters<Oracle>[0]) {
  const pitch = hasQuantity(p, "pitch") ? the(p, "pitch") : si(p, "rim") / si(p, "full");
  const flow = si(p, "flow");
  const now = si(p, "depth");
  const volumeAt = (depth: number) => (Math.PI / 3) * pitch * pitch * depth ** 3;
  const moment = volumeAt(now) / flow;
  const depthAt = (t: number) => bisectRoot((h) => volumeAt(h) - flow * t, 0, 4 * now);
  const surfaceRadiusAt = (t: number) => pitch * depthAt(t);
  return inAskedUnit(p, p.asked.id === "spread" ? derivative(surfaceRadiusAt, moment) : derivative(depthAt, moment));
}

/** A ladder with its foot pulled out at a steady speed: the height of the top as a function of time. */
function ladderOracle(p: Parameters<Oracle>[0]) {
  const length = si(p, "length");
  const foot = si(p, "foot");
  const speed = si(p, "speed");
  const topAt = (t: number) => Math.sqrt(length ** 2 - (foot + speed * t) ** 2);
  return -derivative(topAt, 0);
}

/** A boat hauled in by a rope: the distance to the wall as a function of the rope still out. */
function boatOracle(p: Parameters<Oracle>[0]) {
  const rope = si(p, "rope");
  const height = si(p, "height");
  const speed = si(p, "speed");
  const gapAt = (t: number) => Math.sqrt((rope - speed * t) ** 2 - height ** 2);
  return -derivative(gapAt, 0);
}

const OPTIMISE: Oracle = (p) => {
  if (p.frame === "tin") return tinOracle(p);
  if (p.frame === "box" || p.frame === "crate" || p.frame === "toolbox") return sheetOracle(p);
  return fenceOracle(p);
};

const RELATED_RATES: Oracle = (p) => {
  if (p.frame === "ladder") return ladderOracle(p);
  if (p.frame === "quay") return boatOracle(p);
  return coneOracle(p);
};

/** A test car: the position as a cubic in time, differentiated numerically once for speed and twice for acceleration. */
function carOracle(p: Parameters<Oracle>[0]) {
  const [a, b, c] = [the(p, "a"), the(p, "b"), the(p, "c0")];
  const position = (t: number) => a * t ** 3 + b * t ** 2 + c * t;
  if (p.asked.id === "kmh") return inAskedUnit(p, derivative(position, si(p, "t0")));
  if (p.asked.id === "force") return inAskedUnit(p, si(p, "mass") * secondDerivative(position, si(p, "t0")));
  const goal = si(p, "goal");
  return bisectRoot((t) => derivative(position, t) - goal, 0, 200);
}

/** A workshop: the cost function differentiated for the next few, or searched for the day with the most profit. */
function costOracle(p: Parameters<Oracle>[0]) {
  const [m, n] = [si(p, "m"), the(p, "n")];
  const fixed = () => si(p, "fixed");
  if (p.asked.id === "extra") return inAskedUnit(p, derivative((q) => m * q + n * q * q, si(p, "level")) * si(p, "more"));
  const price = si(p, "price");
  const profit = (q: number) => price * q - (fixed() + m * q + n * q * q);
  const best = extremum(profit, 0, 400, "max");
  return inAskedUnit(p, profit(best));
}

/** A crowd N(t) = A t e^(−kt) in seconds: its slope at a moment, or its peak found by search. */
function crowdOracle(p: Parameters<Oracle>[0]) {
  const [a, k] = [si(p, "A"), si(p, "k")];
  const crowd = (t: number) => a * t * Math.exp(-k * t);
  if (p.asked.id === "rate") return Math.abs(inAskedUnit(p, derivative(crowd, si(p, "t0"))));
  const peak = extremum(crowd, 0, 20 / k, "max");
  return p.asked.id === "peakSize" ? crowd(peak) : inAskedUnit(p, peak);
}

/** A small change in a sphere's volume or a circle's area, from the slope of the size measured by differences. */
function approxOracle(p: Parameters<Oracle>[0]) {
  const radius = si(p, "r0");
  const size = p.frame === "balloon" ? (r: number) => (4 / 3) * Math.PI * r ** 3 : (r: number) => Math.PI * r * r;
  const slope = derivative(size, radius);
  return p.asked.id === "change" ? inAskedUnit(p, slope * si(p, "delta")) : inAskedUnit(p, si(p, "wanted") / slope);
}

const RATE_OF_CHANGE: Oracle = (p) => (p.frame === "car" ? carOracle(p) : p.frame === "cost" ? costOracle(p) : p.frame === "crowd" ? crowdOracle(p) : approxOracle(p));

export const CALCULUS_ORACLES: Record<string, Oracle> = {
  "university.calculus.optimise": OPTIMISE,
  "university.calculus.related-rates": RELATED_RATES,
  "university.calculus.rate-of-change": RATE_OF_CHANGE,
};
