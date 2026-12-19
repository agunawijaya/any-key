/*
 * Which Arena game is played: Survival on one of the floors, Endless on the
 * open pit with the rabbit's ways turning over and over, and the Daily Arena,
 * the same floor, rabbits and luck for everyone on the day.
 */

import { createRng } from "@/lib/kit/rng";
import { type ArenaDifficulty, type ArenaPlan, arenaPlan, LAYOUTS, ROUNDS, SURVIVAL_ROSTER } from "./arena";
import type { Temperament } from "./tactics";

/** Past the tenth round, Endless keeps changing the rabbit's ways in this order. */
const ENDLESS_TURNOVER: Temperament[] = ["jumper", "clever", "stalker", "clever", "plain", "jumper", "stalker", "clever"];
const ENDLESS_ROUNDS = 400;

export const ENDLESS_ROSTER: Temperament[] = [...SURVIVAL_ROSTER, ...Array.from({ length: ENDLESS_ROUNDS - ROUNDS }, (_, i) => ENDLESS_TURNOVER[i % ENDLESS_TURNOVER.length])];

/** Survival on a floor picked by the game's seed. */
export function survivalPlan(difficulty: ArenaDifficulty, seed: string): ArenaPlan {
  const rng = createRng(`ten-turns/arena/floor/${seed}`);
  return arenaPlan("survival", difficulty, LAYOUTS[rng.int(0, LAYOUTS.length - 1)]);
}

export function endlessPlan(difficulty: ArenaDifficulty): ArenaPlan {
  return arenaPlan("endless", difficulty, LAYOUTS[0], ENDLESS_ROSTER);
}

/**
 * The Daily Arena for a day's number: always Normal, the floor and the order of the rabbit's ways drawn from the
 * number. It opens with the plain rabbit and closes with the clever one; in between, the others in a shuffled order.
 */
export function dailyArenaPlan(number: number): ArenaPlan {
  const rng = createRng(`ten-turns/arena/daily/${number}`);
  const middle = rng.shuffle<Temperament>(["plain", "jumper", "jumper", "stalker", "stalker", "clever", "plain", "jumper"]);
  return arenaPlan("daily", "normal", LAYOUTS[1 + rng.int(0, LAYOUTS.length - 2)], ["plain", ...middle, "clever"]);
}

/** The luck of a Daily Arena (the chained pounces, the hops): the same stream of rolls for everyone that day. */
export const dailyArenaSeed = (number: number) => `ten-turns/arena/daily/${number}/play`;
