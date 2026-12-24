import { inAskedUnit, si, the, type Oracle } from "..";
import { rk4, rk4Until } from "../numeric";

/*
 * Mechanics, checked by stepping Newton's second law with Runge-Kutta
 * instead of using the closed forms the generators print. An oscillation is
 * x″ = −(k ÷ m)x released from rest at the amplitude; a fall through air is
 * m dv/dt = mg − bv released from rest.
 */

/** A bound on the search for turning points: forty swings is far more than any problem needs. */
const MOST_TURNING_POINTS = 80;

const hasQuantity = (p: Parameters<Oracle>[0], id: string) => p.quantities.some((q) => q.id === id);

/** Position and velocity of a body released from rest at `amplitude`, with x″ = −stiffnessOverMass · x. */
const releasedFrom = (stiffnessOverMass: number) => (_: number, y: number[]) => [y[1], -stiffnessOverMass * y[0]];

const oscillation: Oracle = (p) => {
  const stiffnessOverMass = hasQuantity(p, "g") ? si(p, "g") / si(p, "length") : si(p, "stiffness") / si(p, "mass");
  const amplitude = si(p, "amplitude");
  const motion = releasedFrom(stiffnessOverMass);
  const start = [amplitude, 0];
  // A search bound several periods long, taken from the stiffness alone; nothing is timed with it.
  const searchLimit = 20 / Math.sqrt(stiffnessOverMass);
  const crossesMiddle = (y: number[]) => y[0];
  const firstCrossing = () => rk4Until(motion, start, crossesMiddle, searchLimit);

  switch (p.asked.id) {
    case "position":
      return inAskedUnit(p, rk4(motion, start, 0, si(p, "time"))[0]);
    case "speed":
      return inAskedUnit(p, Math.abs(rk4(motion, start, 0, si(p, "time"))[1]));
    case "topspeed":
      return Math.abs(rk4(motion, start, 0, firstCrossing())[1]);
    default: {
      // Time two successive crossings of the middle: they are half a period apart.
      const quarter = firstCrossing();
      const pastIt = quarter * 0.1;
      const afterwards = rk4(motion, start, 0, quarter + pastIt);
      const second = rk4Until(motion, afterwards, crossesMiddle, searchLimit);
      const period = 2 * (pastIt + second);
      return p.asked.id === "period" ? period : 1 / period;
    }
  }
};

const dragFall: Oracle = (p) => {
  const mass = si(p, "mass");
  const drag = the(p, "drag");
  const g = si(p, "g");
  const falling = (_: number, y: number[]) => [g - (drag / mass) * y[0]];
  // How long the push-back takes to settle the speed, taken from m and b only to size the search.
  const settled = 60 * (mass / drag);
  const speedAfter = (t: number) => rk4(falling, [0], 0, t)[0];

  switch (p.asked.id) {
    case "terminal":
      return speedAfter(settled);
    case "speed":
      return speedAfter(si(p, "time"));
    case "duration": {
      const target = hasQuantity(p, "share") ? (the(p, "share") / 100) * speedAfter(settled) : si(p, "speed");
      return inAskedUnit(p, rk4Until(falling, [0], (y) => y[0] - target, settled));
    }
    default:
      throw new Error(`${p.generator}: does not ask for ${p.asked.id}`);
  }
};

/**
 * The turning points of a damped oscillation released from rest at the
 * amplitude, found by stepping m x″ = −kx − bx′ and stopping each time the
 * velocity changes sign. Even numbers of turning points are whole swings.
 */
function turningPoints(p: Parameters<Oracle>[0], done: (found: { time: number; size: number }[]) => boolean): { time: number; size: number }[] {
  const stiffnessOverMass = si(p, "stiffness") / si(p, "mass");
  const dragOverMass = the(p, "damping") / si(p, "mass");
  const motion = (_: number, y: number[]) => [y[1], -stiffnessOverMass * y[0] - dragOverMass * y[1]];
  // A search bound a little over one undamped period, taken from k and m alone.
  const searchLimit = (2 * Math.PI) / Math.sqrt(stiffnessOverMass);
  const step = 0.02 * searchLimit;
  let state = [si(p, "amplitude"), 0];
  let time = 0;
  const found = [{ time, size: Math.abs(state[0]) }];
  while (!done(found) && found.length < MOST_TURNING_POINTS) {
    // Stepping clear of the turning point we are on, so the next sign change is the next one.
    state = rk4(motion, state, 0, step, 40);
    const next = rk4Until(motion, state, (y) => y[1], searchLimit);
    state = rk4(motion, state, 0, next);
    time += step + next;
    found.push({ time, size: Math.abs(state[0]) });
  }
  return found;
}

/** The size of the swing at the bottom of the n-th swing, read at the 2n-th turning point. */
function sizeAfterSwings(p: Parameters<Oracle>[0]): number {
  const swings = the(p, "swings");
  return turningPoints(p, (found) => found.length > 2 * swings)[2 * swings].size;
}

/**
 * Where the swing's size, read at the bottom of each swing, falls to the
 * stated share: the swing number and the time. The sizes lie on an exponential,
 * so the logarithm of the size is exactly straight between two bottoms.
 */
function whenSizeFalls(p: Parameters<Oracle>[0]): { swings: number; time: number } {
  const target = (the(p, "share") / 100) * si(p, "amplitude");
  const points = turningPoints(p, (found) => found.length % 2 === 1 && found[found.length - 1].size <= target).filter((_, i) => i % 2 === 0);
  const after = points.findIndex((point) => point.size <= target);
  if (after < 1) throw new Error(`${p.generator}: the swing does not shrink to the share within forty swings`);
  const [before, past] = [points[after - 1], points[after]];
  const along = (Math.log(before.size) - Math.log(target)) / (Math.log(before.size) - Math.log(past.size));
  return { swings: after - 1 + along, time: before.time + along * (past.time - before.time) };
}

const dampedSwing: Oracle = (p) => {
  switch (p.asked.id) {
    case "size":
      return inAskedUnit(p, sizeAfterSwings(p));
    case "time":
      return whenSizeFalls(p).time;
    case "count":
      return whenSizeFalls(p).swings;
    default:
      throw new Error(`${p.generator}: does not ask for ${p.asked.id}`);
  }
};

export const MECHANICS_ORACLES: Record<string, Oracle> = {
  "university.mechanics.oscillation": oscillation,
  "university.mechanics.drag-fall": dragFall,
  "university.mechanics.damped-swing": dampedSwing,
};
