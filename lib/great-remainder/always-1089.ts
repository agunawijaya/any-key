import type { Rng } from "@/lib/kit/rng";
import type { ActEngine } from "./acts";

/*
 * Act 5, Always 1089. Take a three-digit number, reverse it, subtract the
 * smaller from the larger, reverse the difference and add: 1089.
 *
 * Why: for abc with a > c, abc − cba = 99 × (a − c). Every multiple of 99
 * from 99 to 891 has 9 in the middle and outer digits that add up to 9
 * (099, 198, 297, … 891), so it and its reverse add up to 9 hundreds,
 * 18 tens and 9 ones: 900 + 180 + 9 = 1089.
 *
 * Two honest edge cases. If the first and last digits are equal the
 * difference is 0 and the trick has nothing to work with. If they differ by
 * one the difference is 99, and it must be written with three digits (099,
 * reversed 990) to reach 1089; read as plain 99 it gives 198.
 *
 * Numbers keep their width throughout: reversing 120 as three digits gives
 * 021, which is 21. The same steps with two digits always give 99 (or 0),
 * and with four digits one of five totals, decided by the outer and inner
 * pairs of digits (`fourDigitKind`).
 */

export type Width = 2 | 3 | 4;

/** The digits of `n`, written with exactly `width` digits (leading zeros kept). */
export const digitsOf = (n: number, width: number) => String(n).padStart(width, "0").split("").map(Number);

/** `n` reversed, reading it as `width` digits. */
export const reversed = (n: number, width: number) => Number(digitsOf(n, width).reverse().join(""));

/** `n` written as `width` digits, leading zeros and all. */
export const written = (n: number, width: number) => String(n).padStart(width, "0");

/** How many zeros `n` needs in front to fill `width` digits. */
export const leadingZeros = (n: number, width: number) => written(n, width).length - String(n).length;

export type TrickSteps = {
  width: number;
  start: number;
  /** The start reversed. */
  mirror: number;
  larger: number;
  smaller: number;
  difference: number;
  /** The difference reversed, at the same width. */
  differenceMirror: number;
  total: number;
};

/** The whole trick for one start, every number kept at `width` digits. */
export function trickSteps(start: number, width: number = 3): TrickSteps {
  const mirror = reversed(start, width);
  const larger = Math.max(start, mirror);
  const smaller = Math.min(start, mirror);
  const difference = larger - smaller;
  const differenceMirror = reversed(difference, width);
  return { width, start, mirror, larger, smaller, difference, differenceMirror, total: difference + differenceMirror };
}

/** What a three-digit start's outer digits make of the trick: the honest cases the Show handles. */
export type StartKind = "works" | "equal-ends" | "ends-one-apart";

/** The gap between a three-digit number's first and last digits. */
export const endGap = (start: number) => {
  const [first, , last] = digitsOf(start, 3);
  return Math.abs(first - last);
};

export function kindOfStart(start: number): StartKind {
  const gap = endGap(start);
  return gap === 0 ? "equal-ends" : gap === 1 ? "ends-one-apart" : "works";
}

/** The answer a careless reader reaches by dropping a difference's leading zero: 99 + 99 = 198. */
export const totalWithoutLeadingZero = (difference: number) => difference + Number(String(difference).split("").reverse().join(""));

/** A three-digit number: 100 to 999. */
export const isThreeDigits = (n: number) => Number.isInteger(n) && n >= 100 && n <= 999;

/* ---------- Four digits ---------- */

/**
 * The five ways four digits can go, from the outer pair (first and last) and
 * the inner pair (second and third): both pairs equal, only the outer pair
 * equal, only the inner pair equal, or both unequal and leaning the same way
 * (first > last and second > third, or both <) or opposite ways.
 */
export type FourDigitKind = "same-way" | "other-way" | "inner-equal" | "outer-equal" | "mirror";

export const FOUR_DIGIT_TOTALS: Record<FourDigitKind, number> = { "same-way": 10890, "other-way": 9999, "inner-equal": 10989, "outer-equal": 990, mirror: 0 };

export const FOUR_DIGIT_KINDS = Object.keys(FOUR_DIGIT_TOTALS) as FourDigitKind[];

export function fourDigitKind(start: number): FourDigitKind {
  const [a, b, c, d] = digitsOf(start, 4);
  if (a === d) return b === c ? "mirror" : "outer-equal";
  if (b === c) return "inner-equal";
  return a > d === b > c ? "same-way" : "other-way";
}

/** The total the trick ends at, by the rule for its width rather than by doing the sums. */
export function predictedTotal(start: number, width: Width): number {
  const digits = digitsOf(start, width);
  if (width === 4) return FOUR_DIGIT_TOTALS[fourDigitKind(start)];
  if (digits[0] === digits.at(-1)) return 0;
  return width === 3 ? 1089 : 99;
}

/* ---------- Starts for the apprentice ---------- */

/** A three-digit number whose end digits are `gap` apart, in either order. */
function startWithGap(rng: Rng, gap: number): number {
  const low = rng.int(gap === 0 ? 1 : 0, 9 - gap);
  const high = low + gap;
  const middle = rng.int(0, 9);
  const [first, last] = low === 0 || rng.float() < 0.5 ? [high, low] : [low, high];
  return first * 100 + middle * 10 + last;
}

/** Mostly numbers that work, now and then the ones the Show handles with care. */
function threeDigitStart(rng: Rng): number {
  const roll = rng.float();
  return startWithGap(rng, roll < 0.15 ? 0 : roll < 0.3 ? 1 : rng.int(2, 9));
}

/** A four-digit number of the given kind. */
export function fourDigitStart(rng: Rng, kind: FourDigitKind): number {
  for (;;) {
    const n = rng.int(1000, 9999);
    if (fourDigitKind(n) === kind) return n;
  }
}

/** The kinds the apprentice meets, the two the prompt is after most often. */
const pickFourKind = (rng: Rng): FourDigitKind => rng.pick(["same-way", "same-way", "same-way", "inner-equal", "inner-equal", "other-way", "other-way", "other-way", "outer-equal", "mirror"] as FourDigitKind[]);

/* ---------- The Apprentice track ---------- */

/** What the audience calls out: a number, how many digits it is read with, and what the apprentice must predict. */
export type Always1089Given = { start: number; width: Width; ask: "total" | "difference" };

const totalOf = (start: number, width: Width) => ({ given: { start, width, ask: "total" as const }, answer: trickSteps(start, width).total });
const differenceOf = (start: number) => ({ given: { start, width: 3 as const, ask: "difference" as const }, answer: trickSteps(start, 3).difference });

const LESSONS = [
  { id: "three-digits", title: "Any three digits", teaches: "Every three-digit number ends at 1089, unless its first and last digits match", needed: 4, make: (rng: Rng) => totalOf(threeDigitStart(rng), 3) },
  { id: "ninety-nine-times", title: "Ninety-nine times the gap", teaches: "The difference is the gap between the end digits, times 99", needed: 3, make: (rng: Rng) => differenceOf(startWithGap(rng, rng.int(1, 9))) },
  { id: "two-digits", title: "Two digits", teaches: "The same four steps with two digits: always 99, or 0", needed: 3, make: (rng: Rng) => totalOf(rng.float() < 0.2 ? rng.int(1, 9) * 11 : rng.int(10, 99), 2) },
  { id: "four-digits", title: "Four digits", teaches: "Compare the outer pair, then the inner pair: 10890, 10989, 9999, 990 or 0", needed: 4, make: (rng: Rng) => totalOf(fourDigitStart(rng, pickFourKind(rng)), 4) },
] as const;

export const always1089Engine: ActEngine<Always1089Given, number> = {
  id: "always-1089",
  lessons: LESSONS.map(({ id, title, teaches, needed }) => ({ id, title, teaches, needed })),
  masteryPerformances: 3,
  exercise(stage, rng) {
    const lesson = stage.kind === "lesson" ? LESSONS.find((l) => l.id === stage.lesson) : undefined;
    if (lesson) return lesson.make(rng);
    return rng.float() < 0.5 ? totalOf(threeDigitStart(rng), 3) : totalOf(fourDigitStart(rng, pickFourKind(rng)), 4);
  },
  judge(given, answer, reply) {
    if (reply === answer) return { correct: true };
    if (given.ask === "difference") return { correct: false, near: Math.abs(reply - answer) === 99 || reply === reversed(answer, 3) };
    const slips = given.width === 4 ? Object.values(FOUR_DIGIT_TOTALS) : given.width === 3 ? [198, 1089, 0] : [99, 0];
    return { correct: false, near: slips.includes(reply) };
  },
  speedExercise(band, rng) {
    if (band === "warm-up") return totalOf(threeDigitStart(rng), 3);
    if (band === "nimble") return differenceOf(startWithGap(rng, rng.int(1, 9)));
    return totalOf(fourDigitStart(rng, pickFourKind(rng)), 4);
  },
};
