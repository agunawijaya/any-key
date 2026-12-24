import { inAskedUnit, the, type Oracle } from "..";
import { bisectRoot } from "../numeric";

/*
 * Forces oracles: every force is written as a vector with an x and a y part,
 * the parts are added, and Newton's second law is applied to the total. Where
 * the story asks for a force rather than an acceleration, the unknown force
 * is found by searching for the value that makes the vector total give the
 * acceleration the story states. The scalar shortcuts the generator uses
 * (mg sin θ, μ mg cos θ) never appear.
 */

type Vector = [x: number, y: number];

const polar = (size: number, degrees: number): Vector => {
  const turn = (degrees * Math.PI) / 180;
  return [size * Math.cos(turn), size * Math.sin(turn)];
};

const sum = (forces: Vector[]): Vector => forces.reduce<Vector>((total, f) => [total[0] + f[0], total[1] + f[1]], [0, 0]);

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1];

/** The acceleration along `direction` (a unit vector) that these forces give a body of this mass. */
const accelerationAlong = (forces: Vector[], direction: Vector, mass: number) => dot(sum(forces), direction) / mass;

const EAST: Vector = [1, 0];

const SEARCH_LIMIT = 1e8;

/** The forces on a body that is on a level floor, moving east: the given ones, its weight, the floor's push and friction. */
function levelForces(applied: Vector[], mass: number, g: number, mu: number): Vector[] {
  const weight: Vector = [0, -mass * g];
  // The floor pushes up just enough to cancel whatever else acts up or down.
  const normal: Vector = [0, -(sum(applied)[1] + weight[1])];
  const friction: Vector = [-mu * normal[1], 0];
  return [...applied, weight, normal, friction];
}

/** The forces on a body on a slope of `angle` degrees that moves along it: its weight, the slope's push and friction against the motion. */
function slopeForces(mass: number, g: number, mu: number, angle: number, moving: "down" | "up"): { forces: Vector[]; up: Vector } {
  const up = polar(1, angle);
  const out = polar(1, angle + 90);
  const weight: Vector = [0, -mass * g];
  // The slope's push balances the part of the weight into it.
  const normalSize = -dot(weight, out);
  const frictionSize = mu * normalSize;
  const friction: Vector = moving === "down" ? [up[0] * frictionSize, up[1] * frictionSize] : [-up[0] * frictionSize, -up[1] * frictionSize];
  return { forces: [weight, [out[0] * normalSize, out[1] * normalSize], friction], up };
}

const push: Oracle = (p) => {
  switch (p.frame) {
    case "crate":
      return accelerationAlong(levelForces([[the(p, "push"), 0]], the(p, "mass"), the(p, "g"), the(p, "mu")), EAST, the(p, "mass"));
    case "pull":
      return accelerationAlong(levelForces([polar(the(p, "pull"), the(p, "angle"))], the(p, "mass"), the(p, "g"), the(p, "mu")), EAST, the(p, "mass"));
    case "slope": {
      const { forces, up } = slopeForces(the(p, "mass"), the(p, "g"), the(p, "mu"), the(p, "angle"), "down");
      return accelerationAlong(forces, [-up[0], -up[1]], the(p, "mass"));
    }
    case "haul": {
      const { forces, up } = slopeForces(the(p, "mass"), the(p, "g"), the(p, "mu"), the(p, "angle"), "up");
      // A steady speed means no net force along the ramp: search for the cable force that makes it so.
      const cable = bisectRoot((tension) => accelerationAlong([...forces, [up[0] * tension, up[1] * tension]], up, the(p, "mass")), 0, SEARCH_LIMIT);
      return inAskedUnit(p, cable);
    }
    case "car": {
      const [mass, g, mu] = [the(p, "mass"), the(p, "g"), the(p, "mu")];
      return bisectRoot((force) => accelerationAlong(levelForces([[force, 0]], mass, g, mu), EAST, mass) - the(p, "wanted"), 0, SEARCH_LIMIT);
    }
    case "hoist": {
      const [mass, g] = [the(p, "mass"), the(p, "g")];
      const weight: Vector = [0, -mass * g];
      const cable = bisectRoot((tension) => accelerationAlong([[0, tension], weight], [0, 1], mass) - the(p, "wanted"), 0, SEARCH_LIMIT);
      return inAskedUnit(p, cable);
    }
    case "measured": {
      const [mass, applied] = [the(p, "mass"), the(p, "push")];
      return bisectRoot((friction) => accelerationAlong([[applied, 0], [-friction, 0]], EAST, mass) - the(p, "measured"), 0, applied * 10);
    }
    default:
      throw new Error(`high.forces.push: no frame ${p.frame}`);
  }
};

/* ---------- Slopes and lifts ---------- */

/** The pull of gravity when a story leaves it out because the mass cancels; only ratios matter then. */
const STANDARD_G = 9.80665;

/** The acceleration down a slope of `angle` degrees for a body of unit mass, from the forces as vectors. */
function accelerationDownSlope(angle: number, mu: number, g: number, mass: number): number {
  const { forces, up } = slopeForces(mass, g, mu, angle, "down");
  return accelerationAlong(forces, [-up[0], -up[1]], mass);
}

/** A body released from rest at the top of a slope: the time and speed when it has covered `length`, stepped in small times. */
function slideFromRest(acceleration: number, length: number): { time: number; speed: number } {
  const dt = 1e-4;
  let covered = 0;
  let speed = 0;
  let time = 0;
  while (covered < length) {
    const nextSpeed = speed + acceleration * dt;
    const stepLength = ((speed + nextSpeed) / 2) * dt;
    if (covered + stepLength >= length) {
      // Cut the last step at the end of the slope.
      const share = (length - covered) / stepLength;
      return { time: time + dt * share, speed: speed + (nextSpeed - speed) * share };
    }
    covered += stepLength;
    speed = nextSpeed;
    time += dt;
  }
  return { time, speed };
}

/** The force of a scale or cable, found by search, that gives a body the stated acceleration upwards (negative for downwards). */
function liftForce(mass: number, g: number, upwards: number): number {
  const weight: Vector = [0, -mass * g];
  return bisectRoot((force) => accelerationAlong([[0, force], weight], [0, 1], mass) - upwards, 0, SEARCH_LIMIT);
}

const slopeAndLift: Oracle = (p) => {
  switch (p.frame) {
    case "tilt": {
      // The smallest tilt at which the pull down the slope overcomes the greatest friction.
      const mu = the(p, "mu");
      return bisectRoot((angle) => accelerationDownSlope(angle, mu, STANDARD_G, 1), 0.01, 89.99);
    }
    case "grip": {
      // The coefficient that leaves the box exactly in balance at the tilt where it started to slide.
      const angle = the(p, "angle");
      return bisectRoot((mu) => accelerationDownSlope(angle, mu, STANDARD_G, 1), 0, 20);
    }
    case "sled-speed":
    case "sled-time": {
      const [mass, g] = [the(p, "mass"), the(p, "g")];
      const acceleration = accelerationDownSlope(the(p, "angle"), the(p, "mu"), g, mass);
      const reached = slideFromRest(acceleration, the(p, "length"));
      return { value: p.frame === "sled-speed" ? reached.speed : reached.time, share: 2e-3 };
    }
    case "lift-up":
      return inAskedUnit(p, liftForce(the(p, "mass"), the(p, "g"), the(p, "accel")));
    case "lift-down":
      return inAskedUnit(p, liftForce(the(p, "mass"), the(p, "g"), -the(p, "accel")));
    case "lift-cable":
      // Moving down while slowing means the acceleration points up.
      return inAskedUnit(p, liftForce(the(p, "mass"), the(p, "g"), the(p, "accel")));
    default:
      throw new Error(`high.forces.slope-and-lift: no frame ${p.frame}`);
  }
};

export const FORCES_ORACLES: Record<string, Oracle> = {
  "high.forces.push": push,
  "high.forces.slope-and-lift": slopeAndLift,
};
