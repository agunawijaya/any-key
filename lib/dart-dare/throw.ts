import type { Rng } from "@/lib/kit/rng";
import { landingSpot, type Spot } from "./landing";
import { calibrate, fly, modelRelease, score, type Flight, type MeterCalibration, type MeterType, type Release, type Scored } from "./meter";
import type { ThrowStyle } from "./odds";

/*
 * One dart from release to points. Everything random about a throw comes
 * from the stream it is given, split into named forks, so the needle's start,
 * a steady hand, a rival's timing, the flight and the landing spot never
 * borrow numbers from each other. Hand the same stream in and the same dart
 * comes out: that is what makes a daily the same for everyone.
 */

export type ThrowResult = { style: ThrowStyle; release: Release; flight: Flight; scored: Scored; spot: Spot };

/** How the needle starts for a throw: a seeded phase for the wobble and a seeded place on the sweep. */
export type NeedleStart = { phase: number; startAt: number };

export function needleStart(rng: Rng): NeedleStart {
  const r = rng.fork("needle");
  return { phase: r.float() * Math.PI * 2, startAt: r.float() * 4 };
}

/** Steady hands, a rival or a demo: a release with the average player's timing, from the throw's own stream. */
export function modelledRelease(calibration: MeterCalibration, rng: Rng, skill = 1): Release {
  return modelRelease(calibration, rng.fork("timing"), skill);
}

export function resolveThrow(calibration: MeterCalibration, release: Release, rng: Rng): ThrowResult {
  const flight = fly(calibration, release, rng.fork("flight"));
  const scored = score(calibration, flight);
  const spot = landingSpot(scored, flight, rng.fork("spot"));
  return { style: calibration.style, release, flight, scored, spot };
}

/** A whole throw with modelled timing: what simulations and turbo rivals use. */
export function modelledThrow(style: ThrowStyle, meter: MeterType, rng: Rng, skill = 1, reducedMotion = false): ThrowResult {
  const calibration = calibrate(style, meter, reducedMotion);
  return resolveThrow(calibration, modelledRelease(calibration, rng, skill), rng);
}
