import { createRng, type Rng } from "@/lib/kit/rng";
import { mod } from "./arithmetic";

/*
 * Mind Duel: the roles reversed. The magician hides a number; the player asks
 * "what is the remainder when you divide it by k?" and names it before the
 * question cards run out. Naming costs a card too, so a wild guess is a risk.
 *
 * The solver plays the magician's own game against itself: from the numbers
 * still possible, it asks the divisor that leaves the fewest in the worst
 * case. It gives the hints, and the check script makes sure that it wins
 * every duel at every difficulty within the cards dealt.
 */

export type DuelLevel = "apprentice" | "journeyman" | "grand";

export type DuelRules = {
  level: DuelLevel;
  title: string;
  max: number;
  divisors: number[];
  /** Cards for questions and names together. */
  cards: number;
};

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const DUEL_RULES: Record<DuelLevel, DuelRules> = {
  apprentice: { level: "apprentice", title: "Apprentice", max: 100, divisors: range(2, 9), cards: 6 },
  journeyman: { level: "journeyman", title: "Journeyman", max: 500, divisors: range(2, 12), cards: 5 },
  grand: { level: "grand", title: "Grand Master", max: 1000, divisors: range(2, 9), cards: 5 },
};

export const DUEL_LEVELS: DuelLevel[] = ["apprentice", "journeyman", "grand"];

export type Move = { kind: "ask"; divisor: number; remainder: number } | { kind: "name"; guess: number; right: boolean };

export type Duel = {
  rules: DuelRules;
  secret: number;
  moves: Move[];
};

export const startDuel = (rules: DuelRules, rng: Rng): Duel => ({ rules, secret: rng.int(1, rules.max), moves: [] });

export const cardsLeft = (duel: Duel) => duel.rules.cards - duel.moves.length;
export const duelWon = (duel: Duel) => duel.moves.some((m) => m.kind === "name" && m.right);
export const duelOver = (duel: Duel) => duelWon(duel) || cardsLeft(duel) <= 0;
export const asked = (duel: Duel) => duel.moves.filter((m): m is Extract<Move, { kind: "ask" }> => m.kind === "ask");

export function ask(duel: Duel, divisor: number): Duel {
  if (duelOver(duel)) return duel;
  return { ...duel, moves: [...duel.moves, { kind: "ask", divisor, remainder: mod(duel.secret, divisor) }] };
}

export function name(duel: Duel, guess: number): Duel {
  if (duelOver(duel)) return duel;
  return { ...duel, moves: [...duel.moves, { kind: "name", guess, right: guess === duel.secret }] };
}

/** Every number from 1 to max that fits every answer and every wrong name so far. */
export function candidates(rules: DuelRules, moves: readonly Move[]): number[] {
  const out: number[] = [];
  for (let n = 1; n <= rules.max; n++) {
    if (moves.every((m) => (m.kind === "ask" ? mod(n, m.divisor) === m.remainder : m.guess !== n))) out.push(n);
  }
  return out;
}

/** The largest group of candidates that would give the same remainder by `divisor`. */
function worstGroup(pool: readonly number[], divisor: number): number {
  const counts = new Map<number, number>();
  let worst = 0;
  for (const n of pool) {
    const c = (counts.get(n % divisor) ?? 0) + 1;
    counts.set(n % divisor, c);
    if (c > worst) worst = c;
  }
  return worst;
}

/**
 * The solver's next question: the divisor that leaves the fewest numbers in
 * the worst case. Ties go to the larger divisor, which splits more ways.
 * Null when only one number is left: then name it.
 */
export function bestQuestion(rules: DuelRules, moves: readonly Move[]): number | null {
  const pool = candidates(rules, moves);
  if (pool.length <= 1) return null;
  const used = new Set(asked({ rules, secret: 0, moves: [...moves] }).map((m) => m.divisor));
  let best: number | null = null;
  let bestWorst = Infinity;
  for (const d of rules.divisors) {
    if (used.has(d)) continue;
    const worst = worstGroup(pool, d);
    if (worst < pool.length && (worst < bestWorst || (worst === bestWorst && best !== null && d > best))) {
      best = d;
      bestWorst = worst;
    }
  }
  return best;
}

/** The solver plays one duel to the end; returns the cards it needed. */
export function solverCardsFor(rules: DuelRules, secret: number): number {
  let duel: Duel = { rules: { ...rules, cards: Infinity }, secret, moves: [] };
  for (let turn = 0; turn < 40; turn++) {
    const divisor = bestQuestion(rules, duel.moves);
    if (divisor === null) {
      duel = name(duel, candidates(rules, duel.moves)[0]);
      return duel.moves.length;
    }
    duel = ask(duel, divisor);
  }
  return Infinity;
}

/** A fresh duel for the endless table: each one seeded by the run and its place in it. */
export const duelSeed = (run: string, index: number) => createRng(`great-remainder/duel/${run}/${index}`);
