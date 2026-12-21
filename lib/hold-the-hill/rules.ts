import { DEGREE_1982, single } from "./basic";

/*
 * Everything a battle's arithmetic depends on, gathered so the modern modes can
 * change a rule without touching the physics. RULES_1982 is the program as
 * written, quirks included.
 */

export type Rules = {
  name: string;
  /** Columns of ground; heights are indexed 1..width. */
  width: 320;
  startMen: number;
  desertionPerShot: number;
  /** A company this small or smaller can only misfire. */
  misfireAtOrBelow: number;
  nearMiss: {
    /** A shell landing this close to a base (or closer) thins its company. */
    radius: number;
    /** A company left smaller than this by a near miss counts as destroyed. */
    directHitBelow: number;
  };
  crater: {
    /** How far the ground drops from three columns left of the burst to three right. */
    profile: number[];
    /** Bursts closer than this to either edge of the field dig nothing. */
    edge: number;
    /** Bursts this far below the crater line (the "very low ground") dig nothing. */
    lowGround: number;
    /** The height the crater test measures the burst against. */
    scale: number;
  };
  flight: {
    /** Seconds of flight per step. */
    step: number;
    /** The typed speed is divided by this. */
    speedScale: number;
    /** Gravity enters as t / gravity. */
    gravity: number;
    /** Wind nudges the horizontal speed by 1 / windNudge of itself each step. */
    windNudge: number;
    /** Wind also drifts the shell by wind / windDrift per second. */
    windDrift: number;
  };
  degree: number;
  /** Whether casualties carry from one battle to the next. */
  keepTotals: boolean;
  /** Whether a wind that rounds to zero hangs the program, as it did in 1982. */
  stallOnZeroWind: boolean;
};

export const RULES_1982: Rules = {
  name: "1982",
  width: 320,
  startMen: 101,
  desertionPerShot: 1,
  misfireAtOrBelow: 5,
  nearMiss: { radius: 8, directHitBelow: 10 },
  crater: { profile: [1, 2, 3.5, 4, 3.5, 2, 1], edge: 6, lowGround: 186, scale: 195 },
  flight: { step: single(0.3), speedScale: 10, gravity: 2.5, windNudge: 1500, windDrift: 50 },
  degree: DEGREE_1982,
  keepTotals: false,
  stallOnZeroWind: true,
};
