import type { Rng } from "@/lib/kit/rng";
import type { ActEngine } from "./acts";

/*
 * Act 2, Mind Cards. Card k holds every number whose binary form has a 1 in
 * place k, so its first number is 2^k. A number appears on exactly the cards
 * of its 1s, and adding those cards' first numbers rebuilds it: 45 is on the
 * 32, 8, 4 and 1 cards because 45 = 32 + 8 + 4 + 1 = 101101 in binary.
 *
 * Six cards cover 1 to 63; a seventh (64) stretches the trick to 127.
 */

export const SHOW_CARDS = 6;
export const APPRENTICE_CARDS = 7;

/** The largest number `cards` cards can name: 63 for six, 127 for seven. */
export const topNumber = (cards: number) => 2 ** cards - 1;

/** The first number on card `place`: 1, 2, 4, 8, … */
export const cardHead = (place: number) => 2 ** place;

/** Is `n` on card `place`? True when its binary digit in that place is 1. */
export const onCard = (n: number, place: number) => Math.floor(n / cardHead(place)) % 2 === 1;

/** Every number from 1 to the top of a `cards`-card set that card `place` carries, in order. */
export function cardNumbers(place: number, cards = SHOW_CARDS): number[] {
  const numbers: number[] = [];
  for (let n = 1; n <= topNumber(cards); n++) if (onCard(n, place)) numbers.push(n);
  return numbers;
}

/** The places of the cards `n` is on, smallest first. */
export function cardsHolding(n: number, cards = SHOW_CARDS): number[] {
  return Array.from({ length: cards }, (_, place) => place).filter((place) => onCard(n, place));
}

/** The magician's answer: the sum of the chosen cards' first numbers. */
export const addHeads = (places: readonly number[]) => places.reduce((sum, place) => sum + cardHead(place), 0);

/** `n` in binary, one digit per card, the biggest card's digit first. */
export const binaryDigits = (n: number, cards = SHOW_CARDS) => Array.from({ length: cards }, (_, i) => (onCard(n, cards - 1 - i) ? 1 : 0));

/* ---------- The Apprentice track ---------- */

/** What the audience says: which cards (by place) their number is on, from a set of `cards`. */
export type MindCardsGiven = { cards: number; chosen: number[] };

const given = (n: number, cards: number): MindCardsGiven => ({ cards, chosen: cardsHolding(n, cards) });

/** A number made of exactly `heads` cards out of `cards`, so the sum stays short. */
function fewHeads(rng: Rng, cards: number, heads: number): number {
  const places = rng.shuffle(Array.from({ length: cards }, (_, place) => place)).slice(0, heads);
  return addHeads(places);
}

const LESSONS = [
  { id: "add-the-heads", title: "Add the heads", teaches: "Two or three cards: add their first numbers", needed: 4, make: (rng: Rng) => given(fewHeads(rng, SHOW_CARDS, rng.int(2, 3)), SHOW_CARDS) },
  { id: "all-six", title: "All six cards", teaches: "Any number from 1 to 63", needed: 3, make: (rng: Rng) => given(rng.int(1, topNumber(SHOW_CARDS)), SHOW_CARDS) },
  { id: "the-seventh-card", title: "The seventh card", teaches: "A 64 card doubles the range: 1 to 127", needed: 3, make: (rng: Rng) => given(rng.int(1, topNumber(APPRENTICE_CARDS)), APPRENTICE_CARDS) },
] as const;

/** Exactly one card wrong: a head added that shouldn't be, or one left out. The two differ in one binary digit. */
const oneCardOut = (a: number, b: number) => {
  const differ = a ^ b;
  return a >= 0 && b >= 0 && differ > 0 && (differ & (differ - 1)) === 0;
};

export const mindCardsEngine: ActEngine<MindCardsGiven, number> = {
  id: "mind-cards",
  lessons: LESSONS.map(({ id, title, teaches, needed }) => ({ id, title, teaches, needed })),
  masteryPerformances: 3,
  exercise(stage, rng) {
    const lesson = stage.kind === "lesson" ? LESSONS.find((l) => l.id === stage.lesson) : undefined;
    const g = lesson ? lesson.make(rng) : given(rng.int(1, topNumber(APPRENTICE_CARDS)), APPRENTICE_CARDS);
    return { given: g, answer: addHeads(g.chosen) };
  },
  judge(_given, answer, reply) {
    return reply === answer ? { correct: true } : { correct: false, near: oneCardOut(answer, reply) };
  },
  speedExercise(band, rng) {
    const g = band === "warm-up" ? given(fewHeads(rng, SHOW_CARDS, rng.int(2, 3)), SHOW_CARDS) : band === "nimble" ? given(rng.int(1, 63), SHOW_CARDS) : given(rng.int(1, 127), APPRENTICE_CARDS);
    return { given: g, answer: addHeads(g.chosen) };
  },
};
