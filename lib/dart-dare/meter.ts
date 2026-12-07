import type { Rng } from "@/lib/kit/rng";
import { cumulativeFromCentre, ORIGINAL_ODDS, type Points, type ThrowStyle } from "./odds";

/*
 * The throw meter and its timing model.
 *
 * A needle sweeps an arc that runs from -1 to 1, with the aim point at 0.
 * Where it stands when the player lets go is the release offset. The scoring
 * zones are bands around the aim point, and their edges are not hand-placed:
 * they are the quantiles of the offset an *average* player produces, so that
 * player meets the 1978 odds exactly and a sharper one does better.
 *
 * The average player is a model, written down here so it can be argued with:
 * stopping a moving needle, the error in where it stops grows with the square
 * root of its speed (a fast needle is harder to stop in place, a slow one is
 * not proportionally easier). `skill` scales that error: 1 is average, 0.5 is
 * twice as sharp, 2 is twice as shaky.
 *
 * Part of each throw's spread is the dart's own flight, which no timing can
 * remove. Without it a sharp player would always throw Fast and the choice
 * would be gone; with it the three throws stay within a few points of each
 * other from shaky to sharp, and Fast stays the wild one (NOTES.md has the
 * numbers). Controlled has none: what you stop is what you get.
 */

export type MeterType = "one-click" | "pro";

type NeedleSpec = {
  /** Arc units a second at full motion. */
  speed: number;
  /** How far the needle's speed wanders either side of its pace, as a share of it (the underarm's wobble). */
  wobble: number;
  /** Share of the average player's spread (as variance) that comes from the flight, not the timing. */
  scatter: number;
};

export const NEEDLES: Record<ThrowStyle, NeedleSpec> = {
  fast: { speed: 4.4, wobble: 0, scatter: 0.45 },
  controlled: { speed: 1.0, wobble: 0, scatter: 0 },
  underarm: { speed: 2.1, wobble: 0.45, scatter: 0.3 },
};

/** The average player's spread, in arc units, for a needle moving one arc unit a second. */
export const AVERAGE_SPREAD = 0.15;

/** Reduced motion slows every needle to this share of its pace; the zones narrow to keep the odds. */
export const REDUCED_MOTION_PACE = 0.55;

/** Pro mode: where the power needle should be stopped on its way up, and the accuracy line on its way back. */
export const PRO_POWER_MARK = 0.55;
export const PRO_ACCURACY_MARK = -0.7;

/* ---------- The underarm's wobble ---------- */

/**
 * The needle's pace multiplier at a moment: a sum of two sines at unrelated
 * frequencies, so it never settles into a rhythm the player can learn.
 */
export function wobbleAt(style: ThrowStyle, time: number, phase = 0): number {
  const { wobble } = NEEDLES[style];
  if (wobble === 0) return 1;
  return 1 + wobble * (0.62 * Math.sin(2.3 * time + phase) + 0.38 * Math.sin(5.7 * time + 1.7 * phase + 0.9));
}

/** The pace multipliers the wobble spends its time at, as equally likely nodes, for the calibration. */
function wobbleNodes(style: ThrowStyle, count: number): number[] {
  if (NEEDLES[style].wobble === 0) return [1];
  const samples: number[] = [];
  for (let i = 0; i < 4000; i++) samples.push(wobbleAt(style, i * 0.0173));
  samples.sort((a, b) => a - b);
  return Array.from({ length: count }, (_, i) => samples[Math.floor(((i + 0.5) / count) * samples.length)]);
}

/* ---------- Distribution helpers ---------- */

/** Abramowitz and Stegun 7.1.26: plenty for zone edges drawn a few pixels wide. */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return sign * (1 - poly * Math.exp(-a * a));
}

/** Chance that a centred normal with spread `sigma` lands within `x` of zero. */
const withinHalfNormal = (x: number, sigma: number) => erf(x / (sigma * Math.SQRT2));

/** Chance that two independent centred normals land within radius `r` together. */
function withinEllipse(r: number, sigmaA: number, sigmaB: number): number {
  const steps = 48;
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const angle = ((i + 0.5) / steps) * Math.PI * 2;
    const reach = r / Math.hypot(sigmaA * Math.cos(angle), sigmaB * Math.sin(angle));
    sum += 1 - Math.exp(-(reach * reach) / 2);
  }
  return sum / steps;
}

function solveIncreasing(f: (x: number) => number, target: number, high: number): number {
  let lo = 0;
  let hi = high;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/* ---------- Calibration ---------- */

export type MeterCalibration = {
  style: ThrowStyle;
  type: MeterType;
  /** Arc units a second for this needle at the current motion setting. */
  speed: number;
  /** The average player's whole spread on this needle, timing and flight together, in arc units. */
  spread: number;
  /** The timing part of the spread at the needle's own pace (multiply by a pace node). */
  timingSpread: number;
  /** The flight part of the spread, the same at every skill. */
  flightSpread: number;
  /**
   * Outer edge of each scoring ring, from the gold outwards: offsets (one-click)
   * or combined radii (Pro) at or inside an edge score that ring.
   */
  edges: [number, number, number, number];
  /** Pace multipliers the needle spends its time at (one node for a steady needle). */
  paceNodes: number[];
};

const calibrations = new Map<string, MeterCalibration>();

export function calibrate(style: ThrowStyle, type: MeterType, reducedMotion = false): MeterCalibration {
  const key = `${style}/${type}/${reducedMotion}`;
  const known = calibrations.get(key);
  if (known) return known;

  const needle = NEEDLES[style];
  const speed = needle.speed * (reducedMotion ? REDUCED_MOTION_PACE : 1);
  const spread = AVERAGE_SPREAD * Math.sqrt(speed);
  const timingSpread = spread * Math.sqrt(1 - needle.scatter);
  const flightSpread = spread * Math.sqrt(needle.scatter);
  const paceNodes = wobbleNodes(style, type === "pro" ? 12 : 48);
  // The whole spread when the needle crossed the mark at a given pace: timing and flight add as variances.
  const spreads = paceNodes.map((pace) => Math.hypot(timingSpread * pace, flightSpread));
  const within =
    type === "one-click"
      ? (x: number) => spreads.reduce((sum, sigma) => sum + withinHalfNormal(x, sigma), 0) / spreads.length
      : (r: number) => {
          let sum = 0;
          for (const a of spreads) for (const b of spreads) sum += withinEllipse(r, a, b);
          return sum / (spreads.length * spreads.length);
        };
  const edges = cumulativeFromCentre(ORIGINAL_ODDS[style]).map((share) =>
    share <= 0 ? 0 : share >= 1 ? Infinity : solveIncreasing(within, share, spread * 12),
  ) as MeterCalibration["edges"];

  const calibration = { style, type, speed, spread, timingSpread, flightSpread, edges, paceNodes };
  calibrations.set(key, calibration);
  return calibration;
}

/* ---------- Releases, flights and points ---------- */

/** What the player did: one stop of the needle, or Pro's power and accuracy. Offsets are from the mark. */
export type Release = { type: "one-click"; offset: number } | { type: "pro"; power: number; accuracy: number };

/**
 * Where the dart actually went, in the same arc units: the release plus the
 * flight's own drift. `across` is left to right, `up` is low to high; a
 * one-click throw has no height of its own, so its miss is all `across`.
 */
export type Flight = { release: Release; across: number; up: number };

export type Scored = {
  points: Points;
  /** Where inside its ring the throw fell, 0 at the inner edge and 1 at the outer; how far out a miss went. */
  depth: number;
};

const POINTS_BY_RING: Points[] = [40, 30, 20, 10];

/** A gaussian draw by Box–Muller from the kit's stream. */
function normal(rng: Rng): number {
  const u = Math.max(rng.float(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng.float());
}

/** Send the dart: the flight's drift is drawn here, from the throw's own seeded stream. */
export function fly(calibration: MeterCalibration, release: Release, rng: Rng): Flight {
  const drift = () => normal(rng) * calibration.flightSpread;
  if (release.type === "one-click") return { release, across: release.offset + drift(), up: 0 };
  return { release, across: release.accuracy + drift(), up: release.power + drift() };
}

export const missDistance = (flight: Flight) => Math.hypot(flight.across, flight.up);

export function score(calibration: MeterCalibration, flight: Flight): Scored {
  const distance = missDistance(flight);
  let inner = 0;
  for (let ring = 0; ring < 4; ring++) {
    const outer = calibration.edges[ring];
    if (distance <= outer && outer > inner) {
      return { points: POINTS_BY_RING[ring], depth: (distance - inner) / (outer - inner) };
    }
    inner = Math.max(inner, outer);
  }
  return { points: 0, depth: Math.min(1, (distance - inner) / (calibration.spread * 2)) };
}

/**
 * A release with modelled timing: what Steady hands, the CPU rivals and the
 * calibration check use. `skill` 1 is the average player.
 */
export function modelRelease(calibration: MeterCalibration, rng: Rng, skill = 1): Release {
  const timing = () => normal(rng) * calibration.timingSpread * skill * rng.pick(calibration.paceNodes);
  if (calibration.type === "one-click") return { type: "one-click", offset: timing() };
  return { type: "pro", power: timing(), accuracy: timing() };
}
