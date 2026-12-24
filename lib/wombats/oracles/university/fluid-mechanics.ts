import { inAskedUnit, si, the, type Oracle, type OracleAnswer } from "..";
import { LAMINAR_LIMIT } from "../../data/materials";
import type { Problem } from "../../types";
import { bisectRoot, derivative, integrate, rk4, rk4Until } from "../numeric";

/*
 * Fluid mechanics, checked the long way round. The pipe oracles never use
 * "the centre runs at twice the mean" or "Q = v̄A" as given: they integrate
 * the parabolic profile over the circular cross-section to find what mean it
 * has, and balance the shear at the wall against the pressure for the drop.
 * The narrowing oracles push a slug of water through both sections step by
 * step, add up kinetic energy per kilogram, and fly the jet upwards under g.
 */

/** Area of a circle of radius R, as the sum of thin rings 2πr dr. */
const discArea = (R: number) => integrate((r) => 2 * Math.PI * r, 0, R);

/** The pipe's laminar speed profile, scaled so that its average over the cross-section is the stated mean speed. */
function laminarProfile(p: Problem): { R: number; speed: (r: number) => number } {
  const D = si(p, "diameter");
  const mean = si(p, "mean");
  const nu = the(p, "viscosity");
  const reynolds = (mean * D) / nu;
  if (reynolds >= LAMINAR_LIMIT) throw new Error(`Re = ${reynolds.toFixed(0)} is not laminar, so the parabola does not hold`);
  const R = D / 2;
  const shape = (r: number) => 1 - (r / R) ** 2;
  const meanOfShape = integrate((r) => shape(r) * 2 * Math.PI * r, 0, R) / discArea(R);
  const centreSpeed = mean / meanOfShape;
  return { R, speed: (r) => centreSpeed * shape(r) };
}

function pipeProfile(p: Problem): OracleAnswer {
  const { R, speed } = laminarProfile(p);
  switch (p.asked.id) {
    case "centre":
      return inAskedUnit(p, speed(0));
    case "speedAt":
      return inAskedUnit(p, speed(si(p, "offset")));
    case "distance": {
      const wanted = si(p, "target");
      return inAskedUnit(p, bisectRoot((r) => speed(r) - wanted, 0, R));
    }
    case "speedNear":
      return inAskedUnit(p, speed(R - si(p, "gap")));
    default:
      throw new Error(`pipe-profile: no oracle for ${p.asked.id}`);
  }
}

/** The volume a second through the pipe: the profile summed over thin rings, not speed times area. */
function flowThrough(p: Problem): number {
  const { R, speed } = laminarProfile(p);
  return integrate((r) => speed(r) * 2 * Math.PI * r, 0, R);
}

/**
 * The pressure drop from a force balance on the cylinder of liquid filling
 * the pipe: the pressure difference on its ends, Δp·πR², holds back the
 * shear on its curved side, μ·|dv/dr| at the wall times 2πRL.
 */
function pressureDrop(p: Problem): number {
  const { R, speed } = laminarProfile(p);
  const mu = the(p, "density") * the(p, "viscosity");
  const wallShear = mu * Math.abs(derivative(speed, R));
  const sideArea = 2 * Math.PI * R * si(p, "length");
  return (wallShear * sideArea) / discArea(R);
}

function pipeFlow(p: Problem): OracleAnswer {
  switch (p.asked.id) {
    case "flow":
      return inAskedUnit(p, flowThrough(p));
    case "delivered":
      return inAskedUnit(p, flowThrough(p) * si(p, "running"));
    case "time":
      return inAskedUnit(p, si(p, "volume") / flowThrough(p));
    case "drop":
      return inAskedUnit(p, pressureDrop(p));
    default:
      throw new Error(`pipe-flow: no oracle for ${p.asked.id}`);
  }
}

/**
 * The speed in the narrow part by keeping count of volume: for a second,
 * in small steps, the water that enters the wide part pushes the same
 * volume into the narrow part, and the narrow part's front moves on by that
 * volume over its area.
 */
function narrowSpeed(p: Problem): number {
  const wideArea = discArea(si(p, "wide") / 2);
  const narrowArea = discArea(si(p, "narrow") / 2);
  const wideSpeed = si(p, "wideSpeed");
  const steps = 1000;
  const dt = 1 / steps;
  let front = 0;
  for (let i = 0; i < steps; i++) front += (wideArea * wideSpeed * dt) / narrowArea;
  return front / (steps * dt);
}

/** Kinetic energy per kilogram gained between two speeds, as the work ∫ v dv. */
const energyPerKilogram = (from: number, to: number) => integrate((v) => v, from, to);

/** How high a jet climbs, flown upwards under g until it stops. */
function jetHeight(speed: number, g: number): number {
  const fall = (_t: number, [, v]: number[]) => [v, -g];
  const top = rk4Until(fall, [0, speed], ([, v]) => v, (4 * speed) / g);
  return rk4(fall, [0, speed], 0, top, 2000)[0];
}

function continuityBernoulli(p: Problem): OracleAnswer {
  const fast = narrowSpeed(p);
  switch (p.asked.id) {
    case "narrowSpeed":
      return inAskedUnit(p, fast);
    case "drop":
      return inAskedUnit(p, the(p, "density") * energyPerKilogram(si(p, "wideSpeed"), fast));
    case "height":
      return inAskedUnit(p, jetHeight(fast, si(p, "g")));
    default:
      throw new Error(`continuity-bernoulli: no oracle for ${p.asked.id}`);
  }
}

/**
 * The jet's speed found by dropping a parcel of water through the depth over
 * the hole under g and reading its speed on arrival: no Torricelli formula.
 */
function speedAfterFalling(depth: number, g: number): number {
  const falling = (_t: number, [, v]: number[]) => [v, g];
  const arrival = rk4Until(falling, [0, 0], ([fallen]) => fallen - depth, 10 * Math.sqrt((2 * depth) / g));
  return rk4(falling, [0, 0], 0, arrival)[1];
}

/** The jet's speed, from the depth of the surface over the hole. */
function jetSpeed(p: Problem): number {
  return speedAfterFalling(si(p, "surface") - si(p, "holeHeight"), si(p, "g"));
}

/** How far a level jet from the hole travels before it reaches the ground, flown step by step. */
function jetRange(p: Problem): number {
  const g = si(p, "g");
  const sideways = jetSpeed(p);
  // The state is [distance along, height, vertical speed].
  const flight = (_t: number, [, , vy]: number[]) => [sideways, vy, -g];
  const start = [0, si(p, "holeHeight"), 0];
  const landing = rk4Until(flight, start, ([, height]) => height, 10);
  return rk4(flight, start, 0, landing)[0];
}

/** The level in the tank, sinking under dh/dt = −(Cd a ÷ A)√(2gh), until it stands at the stated end height. */
function drainingTime(p: Problem): number {
  const g = si(p, "g");
  const tankArea = discArea(si(p, "tank") / 2);
  const holeArea = discArea(si(p, "hole") / 2);
  const hole = si(p, "holeHeight");
  const sinking = (_t: number, [h]: number[]) => [(-the(p, "cd") * holeArea * Math.sqrt(2 * g * Math.max(h, 0))) / tankArea];
  const end = si(p, "lower") - hole;
  return rk4Until(sinking, [si(p, "surface") - hole], ([h]) => h - end, 5e5, 40000);
}

function draining(p: Problem): OracleAnswer {
  switch (p.asked.id) {
    case "speed":
      return inAskedUnit(p, jetSpeed(p));
    case "flow":
      return inAskedUnit(p, the(p, "cd") * discArea(si(p, "hole") / 2) * jetSpeed(p));
    case "range":
      return inAskedUnit(p, jetRange(p));
    case "time":
      return inAskedUnit(p, drainingTime(p));
    default:
      throw new Error(`torricelli: no oracle for ${p.asked.id}`);
  }
}

export const FLUID_MECHANICS_ORACLES: Record<string, Oracle> = {
  "university.fluids.pipe-profile": pipeProfile,
  "university.fluids.pipe-flow": pipeFlow,
  "university.fluids.continuity-bernoulli": continuityBernoulli,
  "university.fluids.torricelli": draining,
};
