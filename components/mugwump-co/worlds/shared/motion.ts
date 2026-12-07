import type { CreatureId } from "@/lib/mugwump-co/creature";
import type { ClueMark, ProbeMark, Scene } from "../world";

/*
 * How the tools move in time, shared by every world so a tool takes as long
 * in one as in another: the vane's spin running down, the lantern's ring
 * blooming past its mark, the thermometer's red overshooting, and the times
 * each effect needs before its reading is settled.
 */

export const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** The vane drops in over this long, then spins. */
export const PLANT = 0.35;
/** Seconds from planting until the ground it rules out has faded. */
export const VANE_SETTLE = PLANT + 2.6;

/** How far the vane's pointer is from its final heading, τ seconds after it was let go: a spin that runs down, then a wobble. */
export function vaneOffset(tau: number): number {
  if (tau <= 0) return Math.PI * 7;
  return Math.PI * 7 * Math.exp(-2.4 * tau) + 0.55 * Math.exp(-1.4 * tau) * Math.sin(7 * tau);
}

/** The words for the notes while the vane still turns, or null once it points. */
export function vaneWhile(scene: Scene, probe: ProbeMark): string | null {
  if (scene.reduced) return null;
  const offset = Math.abs(vaneOffset(scene.now - probe.time - PLANT));
  return offset < 0.2 ? null : offset < 1.2 ? "settling…" : "spinning…";
}

/** Seconds from setting the lantern down until its light has settled. */
export const LANTERN_SETTLE = 2.1;

/** How far open a lantern's ring is: it blooms past its mark and settles back. */
export function ringOpen(age: number): number {
  if (age <= 0) return 0;
  const t = clamp01(age / 0.7);
  const back = 1.70158;
  return 1 + (back + 1) * Math.pow(t - 1, 3) + back * Math.pow(t - 1, 2);
}

/** The walk to the next stop takes this long before the thermometer goes in. */
export const WALK = 0.7;
/** Seconds from the click until the thermometer's reading has settled. */
export const THERMOMETER_SETTLE = WALK + 2.2;

/** The thermometer's red running to its new mark: quick, a small overshoot, then still. */
export function mercury(age: number): number {
  if (age <= 0) return 0;
  const t = clamp01(age / 1.1);
  return 1 - Math.exp(-5 * t) * Math.cos(4.5 * t);
}

/** Seconds from the stamp until the footsteps' diamond is done. */
export const STEPS_SETTLE = 2.1;

/** The mark a reading left for the creature a tool speaks for: the one hiding in a hunt, that kind's in a safari. */
export function markFor(probe: ProbeMark, scene: Scene, kind: CreatureId): ClueMark | undefined {
  return probe.marks.find((m) => (scene.members ? scene.members[m.individual] === kind : true) && m.kind !== "silent");
}

/** The individual of a kind in the scene: index 0 in a hunt. */
export const individualOf = (scene: Scene, kind: CreatureId) => (scene.members ? Math.max(0, scene.members.indexOf(kind)) : 0);

/** The pebble's flight from the pouch to the water. */
export const FLIGHT = 0.75;
const RIPPLE_EASE = 0.81;

/** How far a throw's rings will spread: a little past the farthest creature it can hear. */
export const rippleReach = (probe: ProbeMark) => 1.2 * Math.max(1, ...probe.marks.filter((m) => m.kind === "clue").map((m) => m.value as number));

/** The rings' front, in squares, `since` seconds after the splash: it slows as it spreads, like real ripples. */
export const wavefront = (reach: number, since: number) => reach * (1 - Math.exp(-RIPPLE_EASE * Math.max(0, since)));

/** When the front reaches a distance, in seconds after the splash. */
export const arrivesAt = (reach: number, d: number) => -Math.log(1 - Math.min(0.999, d / reach)) / RIPPLE_EASE;

/** Seconds from the throw until every ring has stopped and been labelled. */
export const PEBBLE_SETTLE = FLIGHT + arrivesAt(1.2, 1) + 0.8;
