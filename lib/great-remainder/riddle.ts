import { dailyDate, shareString } from "@/lib/kit/daily";
import { createRng, type Rng } from "@/lib/kit/rng";
import { mod, pairwiseCoprime, remaindersOf } from "./arithmetic";

/*
 * The Daily Riddle: one remainder riddle a day, the same for everyone, in the
 * manner of the oldest one we know (Sunzi's "things whose number is
 * unknown"). Things are counted out in rows of three divisors; the riddle
 * gives what is left over each time and a range narrow enough that exactly
 * one number fits.
 */

export const RIDDLE_EPOCH = "2026-12-07";
export const RIDDLE_TRIES = 6;

/** Three divisors with nothing in common; the window can be as wide as their product. */
const DIVISOR_SETS = [
  [3, 5, 7],
  [3, 4, 5],
  [4, 5, 7],
  [3, 5, 8],
  [3, 7, 8],
  [5, 6, 7],
  [4, 7, 9],
  [5, 7, 9],
  [2, 7, 9],
  [5, 8, 9],
] as const;

/** Things a magic theatre has plenty of. Each is a noun for many and the word for one row. */
export const SCENES = [
  { id: "doves", things: "doves", rows: "perches", line: "The doves come out of the hat and settle on the perches" },
  { id: "cards", things: "cards", rows: "piles", line: "The magician deals a deck of odd size into piles" },
  { id: "rabbits", things: "rabbits", rows: "hutches", line: "The rabbits hop into the hutches backstage" },
  { id: "candles", things: "candles", rows: "candelabra", line: "The stagehand fills the candelabra with candles" },
  { id: "seats", things: "guests", rows: "rows", line: "Tonight's guests fill the stalls, row by row" },
  { id: "rings", things: "linking rings", rows: "chains", line: "The linking rings are hooked into chains" },
  { id: "lanterns", things: "lanterns", rows: "strings", line: "The lanterns are hung along the strings" },
] as const;

export type Scene = (typeof SCENES)[number];

export type Riddle = {
  number: number;
  key: string;
  scene: Scene;
  divisors: number[];
  remainders: number[];
  /** The answer lies from `min` to `max`, both included. */
  min: number;
  max: number;
  answer: number;
};

export function makeRiddle(rng: Rng): Omit<Riddle, "number" | "key"> {
  const divisors = [...rng.pick(DIVISOR_SETS)];
  const product = divisors.reduce((p, d) => p * d, 1);
  const width = Math.max(50, Math.floor(product / 10) * 10);
  const answer = rng.int(12, 420);
  let min = Math.floor((answer - rng.int(0, width - 11)) / 10) * 10;
  if (min < 1) min = 1;
  const max = Math.min(min + width - 1, product + min - 1);
  return { scene: rng.pick(SCENES), divisors, remainders: remaindersOf(answer, divisors), min, max, answer };
}

/** Every number in the riddle's range that fits all its remainders. */
export function riddleSolutions(riddle: Pick<Riddle, "divisors" | "remainders" | "min" | "max">): number[] {
  const out: number[] = [];
  for (let n = riddle.min; n <= riddle.max; n++) if (riddle.divisors.every((d, i) => mod(n, d) === riddle.remainders[i])) out.push(n);
  return out;
}

export const riddleIsFair = (riddle: Pick<Riddle, "divisors" | "remainders" | "min" | "max">) => pairwiseCoprime(riddle.divisors) && riddleSolutions(riddle).length === 1;

export function dailyRiddle(date = new Date()): Riddle {
  const { key, number } = dailyDate(date, RIDDLE_EPOCH);
  return { number, key, ...makeRiddle(createRng(`great-remainder/daily/${key}`)) };
}

/** Which of the riddle's conditions a wrong guess keeps: a gentle hint. */
export const conditionsMet = (riddle: Pick<Riddle, "divisors" | "remainders">, guess: number) => riddle.divisors.map((d, i) => mod(guess, d) === riddle.remainders[i]);

/** The text players paste; the emoji live only here. */
export function riddleShare(riddle: Riddle, outcome: { solved: boolean; tries: number }): string {
  const gears = riddle.divisors.map((d) => `⚙️${d}`).join(" ");
  const result = outcome.solved ? `solved in ${outcome.tries} ${outcome.tries === 1 ? "try" : "tries"}` : "the hat stayed shut";
  return shareString({ title: "The Great Remainder", label: "Daily Riddle", number: riddle.number, grid: `\u{1F3A9} ${gears} → ${result}` });
}
