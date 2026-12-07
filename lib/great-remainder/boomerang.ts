import type { Rng } from "@/lib/kit/rng";
import type { ActEngine } from "./acts";
import { possibleRemainder, rebuild, remaindersOf, weightsFor } from "./arithmetic";

/*
 * Act 1, Boomerang: three remainders by 3, 5 and 7 name any number from 0 to
 * 104. The 1978 program asked for 1 to 100; the trick really covers 0 to 104,
 * because 3 × 5 × 7 = 105 and 105 itself leaves the same remainders as 0.
 */

export const BOOMERANG_DIVISORS = [3, 5, 7] as const;
export const BOOMERANG_CYCLE = 105;
/** The range the Show asks for: every number the trick can tell apart, but 0. */
export const SHOW_RANGE = { min: 1, max: 104 } as const;
/** 70, 21 and 15. */
export const BOOMERANG_WEIGHTS = weightsFor(BOOMERANG_DIVISORS);

export const boomerangRemainders = (n: number) => remaindersOf(n, BOOMERANG_DIVISORS);

/** The magician's answer from three remainders. */
export const boomerangAnswer = (remainders: readonly number[]) => rebuild(remainders, BOOMERANG_DIVISORS);

/** Each step of the formula, for the Reveal and the hints: 70·a, 21·b, 15·c, the sum and what is left. */
export function formulaSteps(remainders: readonly number[]) {
  const parts = remainders.map((r, i) => r * BOOMERANG_WEIGHTS[i]);
  const sum = parts.reduce((a, b) => a + b, 0);
  const cycles = Math.floor(sum / BOOMERANG_CYCLE);
  return { parts, sum, cycles, result: sum - cycles * BOOMERANG_CYCLE };
}

/* ---------- Catching slips ---------- */

/**
 * What the magician says about a reply on a dial. A remainder division can
 * never leave is refused at once, with a wink. A set of possible remainders
 * always names some number; whether it is the player's own can only be told
 * by asking them, and then the magician asks them to count again rather than
 * blaming them.
 */
export type DialCheck = { ok: true } | { ok: false; reason: "too-big" | "negative" | "not-whole"; divisor: number };

export function checkDial(value: number, divisor: number): DialCheck {
  if (possibleRemainder(value, divisor)) return { ok: true };
  if (!Number.isInteger(value)) return { ok: false, reason: "not-whole", divisor };
  return { ok: false, reason: value < 0 ? "negative" : "too-big", divisor };
}

/* ---------- The Apprentice track ---------- */

/** What the audience calls out, and which gears the apprentice may look at. */
export type BoomerangGiven = { divisors: number[]; remainders: number[]; max: number };

const twoGears = (rng: Rng): BoomerangGiven => {
  const n = rng.int(0, 14);
  return { divisors: [3, 5], remainders: remaindersOf(n, [3, 5]), max: 14 };
};

const threeGears =
  (max: number) =>
  (rng: Rng): BoomerangGiven => {
    const n = rng.int(1, max);
    return { divisors: [...BOOMERANG_DIVISORS], remainders: boomerangRemainders(n), max };
  };

const LESSONS = [
  { id: "two-gears", title: "Two gears", teaches: "A number from 0 to 14 from its remainders by 3 and 5", needed: 3, make: twoGears },
  { id: "three-small", title: "Three gears, small numbers", teaches: "Numbers up to 30 from three remainders", needed: 3, make: threeGears(30) },
  { id: "the-weights", title: "Seventy, twenty-one, fifteen", teaches: "The whole range, with the magician's weights", needed: 3, make: threeGears(104) },
] as const;

export const boomerangEngine: ActEngine<BoomerangGiven, number> = {
  id: "boomerang",
  lessons: LESSONS.map(({ id, title, teaches, needed }) => ({ id, title, teaches, needed })),
  masteryPerformances: 3,
  exercise(stage, rng) {
    const lesson = stage.kind === "lesson" ? LESSONS.find((l) => l.id === stage.lesson) : undefined;
    const given = lesson ? lesson.make(rng) : threeGears(SHOW_RANGE.max)(rng);
    return { given, answer: rebuild(given.remainders, given.divisors) };
  },
  judge(given, answer, reply) {
    if (reply === answer) return { correct: true };
    // Right remainders by some of the gears: a slip in the last step, not a wild guess.
    const matches = given.divisors.filter((d, i) => ((reply % d) + d) % d === given.remainders[i]).length;
    return { correct: false, near: matches >= given.divisors.length - 1 };
  },
  speedExercise(band, rng) {
    const given = band === "warm-up" ? twoGears(rng) : threeGears(band === "nimble" ? 50 : SHOW_RANGE.max)(rng);
    return { given, answer: rebuild(given.remainders, given.divisors) };
  },
};
