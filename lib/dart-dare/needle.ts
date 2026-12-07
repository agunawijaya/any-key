import { NEEDLES, PRO_ACCURACY_MARK, PRO_POWER_MARK, type MeterCalibration, type Release } from "./meter";
import type { ThrowStyle } from "./odds";

/*
 * Where the needle is at a moment. Pure functions of time and a seeded
 * phase, so a daily can hand every player the same needle and a test can
 * replay a release exactly.
 *
 * The needle's travel is measured along the arc in arc units. A one-click
 * needle sweeps -1 → 1 → -1 for ever, starting at its phase. A Pro needle
 * climbs from -1 for the power, turns where the player stops it (or at the
 * top), and comes back down past the accuracy line for the second stop.
 */

/** Distance travelled after `time` seconds, with the underarm's wobble folded in exactly. */
export function travelled(style: ThrowStyle, speed: number, time: number, phase: number): number {
  const { wobble } = NEEDLES[style];
  if (wobble === 0) return speed * time;
  const swing = (t: number) => -0.62 * Math.cos(2.3 * t + phase) / 2.3 - (0.38 * Math.cos(5.7 * t + 1.7 * phase + 0.9)) / 5.7;
  return speed * (time + wobble * (swing(time) - swing(0)));
}

/** A back-and-forth sweep over -1…1: distance 0 is the centre, heading right. */
export function sweep(distance: number): number {
  const lap = (((distance + 1) % 4) + 4) % 4;
  return 1 - Math.abs(lap - 2);
}

/** Where a one-click needle points `time` seconds into the aim, starting `startAt` arc units into its sweep. */
export function oneClickNeedle(calibration: MeterCalibration, time: number, phase: number, startAt: number): number {
  return sweep(startAt + travelled(calibration.style, calibration.speed, time, phase));
}

export type ProStage =
  | { stage: "power"; startedAt: number }
  | { stage: "accuracy"; power: number; turnedAt: number }
  | { stage: "done"; release: Release };

/** Where a Pro needle points, and whether it ran out of arc (an automatic, clumsy release). */
export function proNeedle(
  calibration: MeterCalibration,
  stage: ProStage,
  time: number,
  phase: number,
): { at: number; overrun: boolean } {
  const { style, speed } = calibration;
  if (stage.stage === "power") {
    const climb = travelled(style, speed, time - stage.startedAt, phase);
    // Past the top without a stop: the needle turns there and the power is all-out.
    return { at: Math.min(1, -1 + climb), overrun: -1 + climb >= 1 };
  }
  if (stage.stage === "accuracy") {
    const fall = travelled(style, speed, time - stage.turnedAt, phase + 1.3);
    const at = stage.power + PRO_POWER_MARK - fall;
    return { at: Math.max(-1, at), overrun: at <= -1 };
  }
  return { at: PRO_ACCURACY_MARK, overrun: false };
}

/** The Pro release from the needle's two stops, as offsets from the marks. */
export const proPower = (needleAt: number) => needleAt - PRO_POWER_MARK;
export const proAccuracy = (needleAt: number) => needleAt - PRO_ACCURACY_MARK;
