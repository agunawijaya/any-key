import type { Rng } from "@/lib/kit/rng";
import type { ActEngine } from "./acts";
import { rebuild, remaindersOf } from "./arithmetic";
import { BOOMERANG_CYCLE, BOOMERANG_DIVISORS } from "./boomerang";

/*
 * Act 7, The Liar's Gear. Three gears (3, 5, 7) are just enough to name a
 * number below 105, so they cannot notice a lie: any three remainders name
 * some number. A spare gear changes that.
 *
 * - Four gears, 3·5·7·11: the four remainders name a number below 1155. For
 *   an honest audience it is the secret number, below 105. Change any one
 *   remainder and it lands at 105 or above, every time: the lie is seen.
 * - Five gears, 3·5·7·11·13: cover each gear in turn and rebuild from the
 *   other four. Only covering the lying gear gives a number below 105, so it
 *   says which answer lied, and the true number.
 *
 * Both claims hold for every number from 0 to 104 and every single lie; the
 * check script proves it by trying them all.
 */

export const SPARE_GEARS = [11, 13] as const;
export const DETECTING = [...BOOMERANG_DIVISORS, SPARE_GEARS[0]];
export const CORRECTING = [...BOOMERANG_DIVISORS, ...SPARE_GEARS];

export type Reading =
  /** Everyone told the truth. */
  | { kind: "honest"; number: number }
  /** Someone lied, but these gears cannot say who. */
  | { kind: "lie"; rebuilt: number }
  /** The gear at `gear` lied; the real number is `number`. */
  | { kind: "caught"; gear: number; number: number; rebuilt: number }
  /** More than one lie: the gears disagree beyond repair. */
  | { kind: "muddle"; rebuilt: number };

/** What the magician reads from the audience's remainders on these gears. */
export function readGears(remainders: readonly number[], moduli: readonly number[]): Reading {
  const rebuilt = rebuild(remainders, moduli);
  if (rebuilt < BOOMERANG_CYCLE) return { kind: "honest", number: rebuilt };
  if (moduli.length < CORRECTING.length) return { kind: "lie", rebuilt };
  const suspects: { gear: number; number: number }[] = [];
  moduli.forEach((_, gear) => {
    const number = rebuild(
      remainders.filter((_, i) => i !== gear),
      moduli.filter((_, i) => i !== gear),
    );
    if (number < BOOMERANG_CYCLE) suspects.push({ gear, number });
  });
  return suspects.length === 1 ? { kind: "caught", ...suspects[0], rebuilt } : { kind: "muddle", rebuilt };
}

/** An audience's answers for `number`, with the gear at `liar` (if any) told wrong. */
export function audienceAnswers(number: number, moduli: readonly number[], liar: number | null, rng: Rng): number[] {
  const answers = remaindersOf(number, moduli);
  if (liar === null) return answers;
  const m = moduli[liar];
  answers[liar] = (answers[liar] + rng.int(1, m - 1)) % m;
  return answers;
}

/* ---------- The Apprentice track ---------- */

export type LiarGiven = { moduli: number[]; remainders: number[] };
/** The apprentice's verdict: nobody lied, or this gear did and the number is this. */
export type LiarAnswer = { liar: number | null; number: number | null };

const LESSONS = [
  { id: "spot-a-lie", title: "Spot a lie", teaches: "Four gears: is the audience honest?", needed: 4, moduli: DETECTING },
  { id: "name-the-liar", title: "Name the liar", teaches: "Five gears: which answer lied, and the real number", needed: 3, moduli: CORRECTING },
] as const;

export const liarEngine: ActEngine<LiarGiven, LiarAnswer> = {
  id: "liars-gear",
  lessons: LESSONS.map(({ id, title, teaches, needed }) => ({ id, title, teaches, needed })),
  masteryPerformances: 3,
  exercise(stage, rng) {
    const lesson = stage.kind === "lesson" ? LESSONS.find((l) => l.id === stage.lesson) : undefined;
    const moduli = [...(lesson?.moduli ?? CORRECTING)];
    const number = rng.int(1, BOOMERANG_CYCLE - 1);
    // One audience in three is honest, so "nobody lied" is a real answer.
    const liar = rng.float() < 1 / 3 ? null : rng.int(0, moduli.length - 1);
    const remainders = audienceAnswers(number, moduli, liar, rng);
    const detectOnly = moduli.length < CORRECTING.length;
    return { given: { moduli, remainders }, answer: { liar, number: detectOnly && liar !== null ? null : number } };
  },
  judge(given, answer, reply) {
    const detectOnly = given.moduli.length < CORRECTING.length;
    const sawLie = (reply.liar !== null) === (answer.liar !== null);
    if (detectOnly) return { correct: sawLie };
    const correct = reply.liar === answer.liar && reply.number === answer.number;
    return { correct, near: !correct && reply.liar === answer.liar };
  },
  speedExercise(band, rng) {
    // Five gears every time; the bands widen the range and, at the top, always hide a fib.
    const moduli = [...CORRECTING];
    const number = rng.int(1, band === "warm-up" ? 30 : BOOMERANG_CYCLE - 1);
    const liar = band !== "lightning" && rng.float() < 1 / 3 ? null : rng.int(0, moduli.length - 1);
    return { given: { moduli, remainders: audienceAnswers(number, moduli, liar, rng) }, answer: { liar, number } };
  },
};
