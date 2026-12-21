import { restIntent, TICK } from "./choreography";
import { type Footwork, type Side } from "./feet";
import type { Intent, Plant } from "./human";
import { Path } from "./path";
import { add, addScaled, clamp, flat, headingDir, headingOf, headingRight, lerp, mix, normalize, scale, smootherstep, sub, type Vec3 } from "./vec";

/*
 * The athlete's body: running flat out along a curve, and leaving the sand
 * altogether (a leap over a bull, a vault over the barrier). The matador
 * walks and steps; the raseteurs and the recortadores sprint and fly.
 *
 * A run books its strides on the footwork like any walk, but with running's
 * rhythm: long strides, a short time on each foot, and a moment at every
 * stride with both feet off the sand. The body is carried along the line by
 * its own momentum (`Intent.carried`), not set over its feet, and the legs
 * reach for the sand from there; the arms pump against the legs.
 *
 * A leap books one step for each foot at the same instant, lifted high, and
 * carries the body along a parabola between take-off and landing. The legs
 * fold under it in the air because the feet ride up with it.
 */

const GRAVITY = 9.8;
/** How far apart the feet land across the line of a run: a runner's feet fall nearly in one track. */
const RUN_TRACK = 0.07;
/** How far the body may travel over a planted foot before it must leave the sand: about a leg's reach. */
const STANCE_REACH = 0.75;

export type Run = {
  start: number;
  /** When the body reaches the end of the line (and, stopping, stands there). */
  end: number;
  /** Where the body is over the sand at a time, and which way it is going. */
  at(time: number): Vec3;
  heading(time: number): number;
  speed(time: number): number;
  /** How far through its current stride the body is (0 a foot leaving, 1 the next), and which leg is swinging. */
  stride(time: number): { phase: number; side: Side };
  /** The foot that lands last, and when its step ends: a leap takes off from it. */
  lastSide: Side;
  lastLanding: number;
};

export type RunOptions = {
  /** How quickly the runner gets up to speed, and slows if it stops, m/s². */
  accel?: number;
  decel?: number;
  /** Speed already carried at the start, m/s. */
  from?: number;
  /** Comes to a stand at the end, feet together, facing `face` (or the way it ran); otherwise runs straight off the end into whatever comes next. */
  stop?: boolean;
  face?: number;
};

/** The time between one foot leaving and the other, at a speed: quicker strides as the runner speeds up. */
const strideTime = (v: number) => mix(0.4, 0.27, clamp(v / 7, 0, 1));
/** How much of each foot's cycle it spends in the air: a walk keeps a foot down, a sprint is mostly flight. */
const swingShare = (v: number) => mix(0.6, 0.78, clamp((v - 1.5) / 5, 0, 1));

/**
 * Books a run along a route (the first point where the body stands now) and
 * returns its timing. The speed builds from `from` at `accel` to `top` and,
 * if the run stops, falls to nothing at the end.
 */
export function bookRun(feet: Footwork, route: Vec3[], start: number, top: number, options: RunOptions = {}): Run {
  const accel = options.accel ?? 6;
  const decel = options.decel ?? 5;
  const points = route.map((p) => flat(p));
  const first = points[0];
  const last = points[points.length - 1];
  const lead = addScaled(first, normalize(sub(first, points[1])), 1);
  const tail = addScaled(last, normalize(sub(last, points[points.length - 2])), 1);
  const path = new Path(points, lead, tail);

  // The distance along the line, tick by tick.
  const along: number[] = [0];
  const speeds: number[] = [options.from ?? 0];
  let s = 0;
  let v = options.from ?? 0;
  while (s < path.length - 0.002 && along.length < 30 / TICK) {
    const stopping = options.stop ? Math.sqrt(2 * decel * Math.max(0, path.length - s)) : Infinity;
    v = Math.min(top, v + accel * TICK, Math.max(0.35, stopping));
    s = Math.min(path.length, s + v * TICK);
    along.push(s);
    speeds.push(v);
  }
  const ticks = along.length - 1;
  const end = start + ticks * TICK;
  const index = (time: number) => clamp(Math.round((time - start) / TICK), 0, ticks);
  const at = (time: number) => path.at(along[index(time)]);
  const heading = (time: number) => headingOf(path.tangent(along[index(time)]));
  const speed = (time: number) => speeds[index(time)];

  // The strides: each foot in turn leaves the sand and lands a little ahead of where the body will be.
  const strides: { time: number; side: Side; duration: number }[] = [];
  let side: Side = "R";
  let t = start;
  feet.clearAfter(start);
  while (t < end - 0.05) {
    // Timed from the speed the body will have when the foot comes down: a runner speeding up quickens his stride.
    const vLand = Math.max(speed(Math.min(end, t + 0.35)), 0.8);
    const each = strideTime(Math.max(speed(t), vLand));
    // A foot stays down no longer than it takes the body to pass a leg's reach over it.
    const stance = Math.min(2 * each * (1 - swingShare(vLand)), STANCE_REACH / vLand);
    const duration = 2 * each - stance;
    const lands = Math.min(end, t + duration);
    const body = at(lands);
    const way = heading(lands);
    const ahead = addScaled(body, headingDir(way), 0.12 + 0.03 * speed(lands));
    const plant: Plant = { at: flat(addScaled(ahead, headingRight(way), (side === "L" ? -1 : 1) * RUN_TRACK)), heading: way };
    feet.book(side, vLand > 3 ? "stride" : "step", plant, t, duration, mix(0.08, 0.32, clamp(vLand / 7, 0, 1)));
    strides.push({ time: t, side, duration: each });
    t += each;
    side = side === "L" ? "R" : "L";
  }
  let lastSide: Side = strides.length ? strides[strides.length - 1].side : "R";
  let lastLanding = strides.length ? strides[strides.length - 1].time + 2 * strides[strides.length - 1].duration * swingShare(speed(end)) : start;
  if (options.stop) {
    // Closing up: the trailing foot comes alongside, and the body faces where it was asked.
    const face = options.face ?? heading(end);
    const centre = at(end);
    for (const closing of ["L", "R"] as Side[]) {
      const plant: Plant = { at: flat(addScaled(centre, headingRight(face), (closing === "L" ? -1 : 1) * 0.1)), heading: face - (closing === "L" ? -1 : 1) * 0.12 };
      feet.book(closing, "step", plant, Math.max(t, lastLanding - 0.1) + (closing === lastSide ? 0.18 : 0), 0.32, 0.05);
    }
    lastSide = lastSide === "L" ? "R" : "L";
    lastLanding = feet.busyUntil;
  }
  const strideAt = (time: number) => {
    let i = strides.length - 1;
    while (i > 0 && strides[i].time > time) i--;
    const stride = strides[Math.max(0, i)];
    if (!stride) return { phase: 0, side: "R" as Side };
    return { phase: clamp((time - stride.time) / stride.duration, 0, 1), side: stride.side };
  };
  return { start, end, at, heading, speed, stride: strideAt, lastSide, lastLanding };
}

/**
 * The body running: carried along the line, leaning into the speed, knees
 * bent, the arms bent at the elbow and pumping against the legs. `free`
 * leaves one hand to whoever asks for it (a hand reaching with a hook).
 */
export function runIntent(run: Run, time: number, look: Vec3, free: Side | null = null): Intent {
  const v = run.speed(time);
  const k = clamp(v / 7, 0, 1);
  const at = run.at(time);
  const heading = run.heading(time);
  const rest = restIntent(at, heading, look);
  const f = headingDir(heading);
  const r = headingRight(heading);
  const { phase, side } = run.stride(time);
  // The arm opposite the swinging leg comes forward.
  const swing = Math.sin(Math.PI * phase) * (side === "R" ? 1 : -1);
  const arm = (armSide: number, pump: number): { hand: Vec3; elbow: Vec3 } => {
    const shoulder = add(at, { x: 0, y: 1.38 - 0.05 * k, z: 0 });
    const hand = add(addScaled(addScaled(shoulder, f, 0.1 + 0.3 * pump * mix(0.4, 1, k) + 0.08 * k), r, armSide * 0.2), { x: 0, y: -0.36 + 0.14 * Math.max(0, pump) * k, z: 0 });
    return { hand, elbow: normalize(add(add(scale(f, -1), scale(r, 0.45 * armSide)), { x: 0, y: -0.3, z: 0 })) };
  };
  const left = arm(-1, swing);
  const right = arm(1, -swing);
  return {
    ...rest,
    carried: at,
    crouch: 0.03 + 0.06 * k,
    chestLean: 0.04 + 0.24 * k,
    hipsForward: 0.02 * k,
    arch: 0.3,
    handL: free === "L" ? null : left.hand,
    elbowL: free === "L" ? null : left.elbow,
    handR: free === "R" ? null : right.hand,
    elbowR: free === "R" ? null : right.elbow,
  };
}

/* ---------- In the air ---------- */

export type Leap = {
  start: number;
  /** When the feet are back on the sand. */
  land: number;
  /** When the body has absorbed the landing and stands again. */
  end: number;
  from: Vec3;
  to: Vec3;
  /** How high the body rises above standing at the top of the arc. */
  rise: number;
  heading: number;
};

/**
 * Books a leap from where the feet are now to `to`, both feet leaving the
 * sand together after a crouch and landing together, the knees taking it.
 * The time in the air is what it takes to rise `rise` metres and fall back.
 * `tuck` is how high the feet are drawn up under the body at the top.
 */
export function bookLeap(feet: Footwork, start: number, to: Vec3, heading: number, rise: number, tuck = 0.35, gap = 0.12): Leap {
  const air = 2 * Math.sqrt((2 * rise) / GRAVITY);
  // The step's swing is the middle six-tenths of it: the push off the toes before, the landing after.
  const duration = air / 0.6;
  const from = feet.finalCentre();
  feet.clearAfter(start);
  for (const side of ["L", "R"] as Side[]) {
    const s = side === "L" ? -1 : 1;
    const plant: Plant = { at: flat(addScaled(to, headingRight(heading), s * gap)), heading: heading - s * 0.12 };
    feet.book(side, "step", plant, start, duration, rise + tuck);
  }
  const land = start + duration;
  return { start, land, end: land + 0.55, from, to: flat(to), rise, heading };
}

/** How high the body is above standing during a leap, at a time: a crouch to push, the parabola, the knees taking the landing. */
export function leapHeight(leap: Leap, time: number) {
  const duration = leap.land - leap.start;
  const u = (time - leap.start) / duration;
  const air = clamp((u - 0.2) / 0.62, 0, 1);
  const flight = 4 * leap.rise * air * (1 - air);
  const gather = 0.18 * Math.sin(Math.PI * clamp(u / 0.2, 0, 1)) ** 2 * (u < 0.2 ? 1 : 0);
  const absorb = time > leap.land - duration * 0.18 ? 0.24 * Math.sin(Math.PI * clamp((time - (leap.land - duration * 0.18)) / (duration * 0.18 + 0.55), 0, 1)) : 0;
  return flight - gather - absorb;
}

/** The body leaping: carried from take-off to landing, rising and falling, the legs drawn up under it. */
export function leapIntent(leap: Leap, time: number, look: Vec3): Intent {
  const duration = leap.land - leap.start;
  const u = clamp((time - leap.start) / duration, 0, 1);
  const travel = smootherstep(0.15, 0.85, u);
  const at = lerp(leap.from, leap.to, travel);
  const rest = restIntent(at, leap.heading, look);
  return {
    ...rest,
    carried: at,
    crouch: -leapHeight(leap, time),
    chestLean: 0.15 + 0.15 * Math.sin(Math.PI * u),
    arch: 0.4,
  };
}
