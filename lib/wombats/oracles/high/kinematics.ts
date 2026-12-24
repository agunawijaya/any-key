import { bisectRoot } from "../numeric";
import { inAskedUnit, si, the, type Oracle } from "..";

/*
 * Kinematics oracles. Stopping and flight times come from stepping the motion
 * in small time steps until the vehicle halts or the ball lands; speeds and
 * greatest heights come from an energy balance (kinetic energy turning into
 * height energy) found by search, with no equation of motion used.
 */

const DT = 1e-4;

/** Distance travelled while a body at `speed` brakes at `deceleration` until it stops, in small time steps. */
function brakingDistance(speed: number, deceleration: number): number {
  let velocity = speed;
  let travelled = 0;
  while (velocity > 0) {
    const next = Math.max(0, velocity - deceleration * DT);
    travelled += ((velocity + next) / 2) * DT;
    velocity = next;
  }
  return travelled;
}

/** Time for a body at `speed` to stop under `deceleration`, in small time steps. */
function brakingTime(speed: number, deceleration: number): number {
  let velocity = speed;
  let elapsed = 0;
  while (velocity > deceleration * DT) {
    velocity -= deceleration * DT;
    elapsed += DT;
  }
  return elapsed + velocity / deceleration;
}

const braking: Oracle = (p) => {
  switch (p.frame) {
    case "car":
      return { value: brakingDistance(si(p, "speed"), si(p, "decel")), share: 2e-3 };
    case "bike": {
      const speed = si(p, "speed");
      const stop = si(p, "stop");
      // Search for the deceleration whose simulated stop is as long as the one in the story.
      return { value: bisectRoot((deceleration) => brakingDistance(speed, deceleration) - stop, 0.05, 60), share: 2e-3 };
    }
    case "camera": {
      const speed = si(p, "speed");
      const reacting = speed * si(p, "reaction");
      return { value: reacting + brakingDistance(speed, si(p, "decel")), share: 2e-3 };
    }
    case "train":
      return { value: brakingTime(si(p, "speed"), si(p, "decel")), share: 2e-3 };
    case "van": {
      const gap = si(p, "gap");
      const deceleration = si(p, "decel");
      const fastest = bisectRoot((speed) => brakingDistance(speed, deceleration) - gap, 0.1, 80);
      return { value: inAskedUnit(p, fastest), share: 2e-3 };
    }
    default:
      throw new Error(`high.kinematics.braking: no frame ${p.frame}`);
  }
};

/** Time for something at height `start`, moving up at `launch`, to come down to `ground` height, in small time steps under gravity. */
function flightTime(start: number, launch: number, g: number, ground: number): number {
  let height = start;
  let velocity = launch;
  let elapsed = 0;
  do {
    const next = height + velocity * DT - 0.5 * g * DT * DT;
    velocity -= g * DT;
    if (next <= ground && elapsed > 0) {
      // Land partway through the step: interpolate on the height.
      return elapsed + (DT * (height - ground)) / (height - next);
    }
    height = next;
    elapsed += DT;
  } while (elapsed < 60);
  throw new Error("the object never landed");
}

/** The height rise at which an object launched at `speed` has turned all its kinetic energy into height energy (unit mass). */
function riseByEnergy(speed: number, g: number): number {
  return bisectRoot((rise) => g * rise - 0.5 * speed * speed, 0, 1000);
}

/** The speed an object has after losing `drop` of height energy and starting with `speed`, by the same energy balance. */
function speedByEnergy(speed: number, drop: number, g: number): number {
  return bisectRoot((v) => 0.5 * v * v - (0.5 * speed * speed + g * drop), 0, 1000);
}

const vertical: Oracle = (p) => {
  const g = the(p, "g");
  switch (p.frame) {
    case "spanner":
      return { value: flightTime(the(p, "height"), 0, g, 0), share: 2e-3 };
    case "balcony":
      return inAskedUnit(p, speedByEnergy(0, the(p, "height"), g));
    case "juggler":
      return the(p, "hand") + riseByEnergy(the(p, "speed"), g);
    case "catch":
      return { value: flightTime(0, the(p, "speed"), g, 0), share: 2e-3 };
    case "toss":
      return { value: flightTime(the(p, "height"), the(p, "speed"), g, 0), share: 2e-3 };
    default:
      throw new Error(`high.kinematics.vertical: no frame ${p.frame}`);
  }
};

/* ---------- Launched level from an edge ---------- */

type Landing = { range: number; time: number; speed: number };

/**
 * Follows a body launched level from `height` at `sideways` speed, in small
 * time steps with both components kept apart, until it reaches the ground.
 * The last step is cut short at the ground, so the landing is not rounded to
 * a whole step.
 */
function launchLanding(height: number, sideways: number, g: number): Landing {
  let x = 0;
  let y = height;
  let vy = 0;
  let elapsed = 0;
  while (elapsed < 120) {
    const nextY = y + vy * DT - 0.5 * g * DT * DT;
    const nextVy = vy - g * DT;
    if (nextY <= 0) {
      const share = y / (y - nextY);
      const time = elapsed + DT * share;
      const speedDown = vy + (nextVy - vy) * share;
      return { range: x + sideways * DT * share, time, speed: Math.hypot(sideways, speedDown) };
    }
    x += sideways * DT;
    y = nextY;
    vy = nextVy;
    elapsed += DT;
  }
  throw new Error("the object never landed");
}

const launch: Oracle = (p) => {
  const g = the(p, "g");
  switch (p.frame) {
    case "table":
    case "drone":
      return { value: launchLanding(si(p, "height"), si(p, "speed"), g).range, share: 2e-3 };
    case "speed": {
      const height = si(p, "height");
      // Search for the sideways speed whose simulated landing is where the story says the ball hit the floor.
      return { value: bisectRoot((u) => launchLanding(height, u, g).range - si(p, "dist"), 0.01, 100), share: 2e-3 };
    }
    case "ledge": {
      const speed = si(p, "speed");
      return { value: bisectRoot((h) => launchLanding(h, speed, g).range - si(p, "dist"), 0.01, 500), share: 2e-3 };
    }
    case "impact":
      return { value: launchLanding(si(p, "height"), si(p, "speed"), g).speed, share: 2e-3 };
    case "flight":
      return { value: launchLanding(si(p, "height"), 0, g).time, share: 2e-3 };
    default:
      throw new Error(`high.kinematics.horizontal-launch: no frame ${p.frame}`);
  }
};

export const KINEMATICS_ORACLES: Record<string, Oracle> = {
  "high.kinematics.braking": braking,
  "high.kinematics.vertical": vertical,
  "high.kinematics.horizontal-launch": launch,
};
