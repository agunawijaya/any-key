import type { Rng } from "@/lib/kit/rng";
import type { ActEngine } from "./acts";

/*
 * Act 4, 21 Cards. The cards are dealt face up into three columns, a row at
 * a time; the volunteer says only which column holds their card; the
 * columns are gathered with that one in the middle and dealt again. After
 * three deals the card is the middle one of the pile.
 *
 * A pile is a list of cards, the top first. Dealing sends place p to column
 * p mod 3, row ⌊p / 3⌋; gathering with the chosen column in slot s (0 on
 * top, 1 in the middle, 2 underneath) puts the card at place
 *
 *     s × (cards in a column) + ⌊p / 3⌋.
 *
 * Why three deals find it: count the card's distance from the middle place,
 * d (negative above the middle, positive below). Written in balanced base
 * three, with the digits "above" (−1), "level" (0) and "below" (+1), every
 * place in a 21-card pile needs three digits. A deal with the column put in
 * the middle drops the last digit and slides a "level" in at the front, so
 * after three deals all three are level: the card is in the middle.
 *
 * With 27 cards the plain base-three digits of the place tell the whole
 * story (Gergonne's version): the slot chosen at each deal becomes a digit,
 * the first deal's the last digit, so a card can be sent to any place.
 */

export const SHOW_DECK = 21;
export const GERGONNE_DECK = 27;
export const COLUMNS = 3;
export const DEALS = 3;

export type Pile = number[];
/** Where the chosen column goes when the columns are gathered: on top, in the middle, underneath. */
export type Slot = 0 | 1 | 2;
export const MIDDLE_SLOT: Slot = 1;

/** The three columns, each listed from its first row down. */
export function deal(pile: Pile): number[][] {
  return Array.from({ length: COLUMNS }, (_, column) => pile.filter((_, place) => place % COLUMNS === column));
}

/** The column holding `card` after dealing `pile`. */
export const columnOf = (pile: Pile, card: number) => pile.indexOf(card) % COLUMNS;

/** The columns picked up into one pile, the chosen one in `slot`, the other two in their left-to-right order. */
export function gather(columns: number[][], chosen: number, slot: Slot): Pile {
  const others = columns.filter((_, c) => c !== chosen);
  const order = [...others];
  order.splice(slot, 0, columns[chosen]);
  return order.flat();
}

/** One deal and gather, by the rule: the card's next place. */
export const nextPlace = (place: number, slot: Slot, size: number) => slot * (size / COLUMNS) + Math.floor(place / COLUMNS);

/** Where a card starting at `start` ends after a deal and gather per slot. */
export const placeAfter = (start: number, slots: readonly Slot[], size: number) => slots.reduce((place, slot) => nextPlace(place, slot, size), start);

export const middlePlace = (size: number) => (size - 1) / 2;

/** The card's distance from the middle: negative above it, positive below. */
export const fromMiddle = (place: number, size: number) => place - middlePlace(size);

export type Trit = -1 | 0 | 1;

/** `d` in balanced base three, `digits` long, the biggest digit first (−1 above, 0 level, +1 below). */
export function balancedDigits(d: number, digits = DEALS): Trit[] {
  const out: Trit[] = [];
  let rest = d;
  for (let i = 0; i < digits; i++) {
    const r = ((rest % 3) + 3) % 3;
    const digit = (r === 2 ? -1 : r) as Trit;
    out.unshift(digit);
    rest = (rest - digit) / 3;
  }
  return out;
}

/** `n` in plain base three, `digits` long, the biggest digit first. */
export function plainDigits(n: number, digits = DEALS): Slot[] {
  return Array.from({ length: digits }, (_, i) => (Math.floor(n / 3 ** (digits - 1 - i)) % 3) as Slot);
}

/**
 * Gergonne's recipe: the slot for each deal that sends any card to `target`
 * (counted from 0 at the top). The target's base-three digits, last first.
 */
export const slotsFor = (target: number): Slot[] => plainDigits(target).reverse();

/* ---------- The Apprentice track ---------- */

/** The deck in its first order, the volunteer's secret card, and the place the audience asked for (null: the middle). */
export type TwentyOneGiven = { size: number; pile: Pile; secret: number; target: number | null };
/** Where the apprentice put the column each deal, and the place (from 0) they count down to. */
export type TwentyOneAnswer = { slots: Slot[]; place: number };

function exerciseFor(size: number, target: number | null, rng: Rng) {
  const pile = rng.shuffle(Array.from({ length: size }, (_, card) => card));
  const secret = rng.pick(pile);
  const slots = target === null ? [MIDDLE_SLOT, MIDDLE_SLOT, MIDDLE_SLOT] : slotsFor(target);
  return { given: { size, pile, secret, target }, answer: { slots, place: target ?? middlePlace(size) } };
}

const LESSONS = [
  { id: "middle-each-time", title: "The middle, every time", teaches: "Twenty-one cards: their column in the middle, three deals, the 11th card", needed: 2, make: (rng: Rng) => exerciseFor(SHOW_DECK, null, rng) },
  { id: "any-place", title: "Any place they like", teaches: "Twenty-seven cards: their place in base three, last digit first", needed: 3, make: (rng: Rng) => exerciseFor(GERGONNE_DECK, rng.int(0, GERGONNE_DECK - 1), rng) },
] as const;

export const twentyOneEngine: ActEngine<TwentyOneGiven, TwentyOneAnswer> = {
  id: "twenty-one",
  lessons: LESSONS.map(({ id, title, teaches, needed }) => ({ id, title, teaches, needed })),
  masteryPerformances: 3,
  exercise(stage, rng) {
    const lesson = stage.kind === "lesson" ? LESSONS.find((l) => l.id === stage.lesson) : undefined;
    return lesson ? lesson.make(rng) : exerciseFor(GERGONNE_DECK, rng.int(0, GERGONNE_DECK - 1), rng);
  },
  judge(given, _answer, reply) {
    const landed = placeAfter(given.pile.indexOf(given.secret), reply.slots, given.size);
    const wanted = given.target ?? landed;
    const correct = reply.place === landed && landed === wanted;
    return { correct, near: !correct && (Math.abs(reply.place - landed) === 1 || reply.place === wanted) };
  },
};
