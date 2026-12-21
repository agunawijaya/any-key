import { createRng, type Rng } from "@/lib/kit/rng";
import { drawBull, hasHabit, type BullBill } from "./bulls";
import type { RecorteMove } from "./rig/recortes";
import { QUALITIES } from "./rules";
import { award, awardOdds, type Cap, type Tier } from "./verdict";

/*
 * One recortador's turn in the Recortes: a set number of charges, each met
 * with a move of the body alone, each scored out of ten by the jury, as
 * the contests do. Close moves score more, repeating a move scores less,
 * and the full vault is worth the most and asks the most: every vault
 * after the first is riskier still. A move the bull catches scores nothing
 * and leaves him shaken; caught twice, his turn is over. The bull is not
 * harmed.
 *
 * The leap over the horns is the salto of every turn; the full vault is
 * the signature, kept for the right bull.
 */

export type ContestMoveSpec = {
  id: RecorteMove;
  name: string;
  line: string;
  /** The chance the bull catches him, for an honest bull. */
  risk: number;
  /** The chance a clean move is a close one. */
  close: number;
  /** What the jury gives a clean move, and what closeness adds. */
  score: number;
  closeBonus: number;
};

export const CONTEST_MOVES: Record<RecorteMove, ContestMoveSpec> = {
  quiebro: {
    id: "quiebro",
    name: "Quiebro",
    line: "Show him one side, then break the waist away as he commits. The horns go by your hip.",
    risk: 0.07,
    close: 0.35,
    score: 6.2,
    closeBonus: 1.8,
  },
  spin: {
    id: "spin",
    name: "Spin",
    line: "Turn right round as he passes, arms up and away from his side.",
    risk: 0.055,
    close: 0.25,
    score: 5.6,
    closeBonus: 1.4,
  },
  leap: {
    id: "leap",
    name: "Leap over the horns",
    line: "Up and over the lowered horns as he reaches you, down on the far side. The salto of every turn.",
    risk: 0.065,
    close: 0.3,
    score: 7,
    closeBonus: 1.5,
  },
  vault: {
    id: "vault",
    name: "Full vault",
    line: "Run at him and dive the whole length of the bull. The signature, and the riskiest; riskier every time.",
    risk: 0.15,
    close: 0.2,
    score: 8.6,
    closeBonus: 1.4,
  },
};

export const CONTEST_MOVE_LIST: RecorteMove[] = ["quiebro", "spin", "leap", "vault"];

/** A free turn in the ring: five charges. */
export const FREE_TURN = 5;

export type RecorteResult = {
  kind: "recorte";
  move: RecorteMove;
  number: number;
  side: "left" | "right";
  odds: { caught: number; close: number };
  outcome: "clean" | "close" | "caught";
  /** The jury's score for it, out of ten. */
  score: number;
};

export type ContestEnding = "done" | "retired";

export type ContestVerdict = { total: number; cap: Cap; odds: [number, number, number, number]; needle: number; tier: Tier };

export type ContestSetup = { bull?: BullBill; moves?: number };

export type ContestMeter = { jury: number; variety: number; bull: number; courage: number };

export class Contest {
  readonly bull: BullBill;
  /** How many charges the turn has. */
  readonly length: number;
  phase: "move" | "verdict" = "move";
  catches = 0;
  ending: ContestEnding | null = null;
  verdict: ContestVerdict | null = null;
  readonly history: RecorteResult[] = [];
  private readonly rng: Rng;

  constructor(seed: string | number, setup: ContestSetup = {}) {
    this.rng = createRng(seed);
    this.bull = setup.bull ?? drawBull(this.rng);
    this.length = setup.moves ?? FREE_TURN;
  }

  get moves() {
    return this.history.length;
  }

  get movesLeft() {
    return this.length - this.moves;
  }

  /** Moves alternate the bull's sides, starting on his right. */
  get nextSide(): "left" | "right" {
    return this.moves % 2 === 0 ? "right" : "left";
  }

  /** The jury's total so far. */
  get score() {
    return Math.round(this.history.reduce((sum, r) => sum + r.score, 0) * 10) / 10;
  }

  count(move: RecorteMove) {
    return this.history.filter((r) => r.move === move && r.outcome !== "caught").length;
  }

  /**
   * The chance the bull catches him on the next move, exactly as rolled.
   * `timing` is the Arena's measure of how well the move was timed (1 in
   * Classic).
   */
  moveOdds(move: RecorteMove, timing = 1) {
    const spec = CONTEST_MOVES[move];
    const bull = this.bull;
    const number = this.moves + 1;
    const side = this.nextSide;
    let risk = spec.risk * QUALITIES[bull.quality].danger;
    if ((hasHabit(bull, "hooks-left") && side === "left") || (hasHabit(bull, "hooks-right") && side === "right")) risk *= 1.3;
    if (hasHabit(bull, "charges-late") && number <= 2) risk *= 1.3;
    if (hasHabit(bull, "tires-early") && number > 3) risk *= 0.85;
    if (hasHabit(bull, "fixes-on-cape") && move === "quiebro") risk *= 0.8;
    if (hasHabit(bull, "keeps-strength")) risk *= 1.1;
    if (hasHabit(bull, "guards-head") && move === "leap") risk *= 1.3;
    if (hasHabit(bull, "quick-to-turn") && (move === "quiebro" || move === "spin")) risk *= 1.3;
    if (hasHabit(bull, "stops-short") && (move === "quiebro" || move === "spin")) risk *= 1.45;
    if (hasHabit(bull, "straight-charger") && (move === "leap" || move === "vault")) risk *= 0.65;
    if (move === "vault") risk *= 1.5 ** this.history.filter((r) => r.move === "vault").length;
    if (this.catches > 0) risk *= 1.35;
    return { caught: Math.min(0.75, risk * timing), close: spec.close };
  }

  /** What the jury would give the next move if it is clean (and if close), before the Arena's timing. */
  moveScore(move: RecorteMove) {
    const spec = CONTEST_MOVES[move];
    const last = this.history.at(-1);
    let score = spec.score + QUALITIES[this.bull.quality].credit * 0.25;
    if (last?.move === move) score -= 1.5;
    if (this.count(move) >= 2) score -= 1;
    const clean = Math.max(0, Math.min(10, score));
    return { clean, close: Math.min(10, clean + spec.closeBonus), repeated: last?.move === move || this.count(move) >= 2 };
  }

  /** `timing` scales the risk; `flair` is what a well-timed move adds to the jury's score in the Arena (0 in Classic). */
  makeMove(move: RecorteMove, timing = 1, flair = 0): RecorteResult {
    if (this.phase !== "move") throw new Error(`no move while ${this.phase}`);
    const odds = this.moveOdds(move, timing);
    const scores = this.moveScore(move);
    const side = this.nextSide;
    let outcome: RecorteResult["outcome"];
    let score = 0;
    if (this.rng.float() < odds.caught) {
      outcome = "caught";
      this.catches += 1;
    } else {
      outcome = this.rng.float() < odds.close ? "close" : "clean";
      score = Math.min(10, (outcome === "close" ? scores.close : scores.clean) + flair);
    }
    const result: RecorteResult = { kind: "recorte", move, number: this.moves + 1, side, odds, outcome, score: Math.round(score * 10) / 10 };
    this.history.push(result);
    if (this.catches >= 2) this.end("retired");
    else if (this.moves >= this.length) this.end("done");
    return result;
  }

  private end(ending: ContestEnding) {
    this.ending = ending;
    this.phase = "verdict";
  }

  /** The kinds of move shown cleanly. */
  get variety() {
    return new Set(this.history.filter((r) => r.outcome !== "caught").map((r) => r.move)).size;
  }

  /** The crowd's mood: the jury's average doubled, the bull, the variety of the turn, and courage. */
  get meter(): ContestMeter {
    const average = this.moves ? this.score / this.moves : 0;
    return {
      jury: average * 2,
      variety: Math.max(0, this.variety - 1) * 0.8,
      bull: QUALITIES[this.bull.quality].credit,
      courage: this.catches === 1 && this.ending !== "retired" ? 1.5 : this.ending === "retired" ? -2 : 0,
    };
  }

  get total() {
    const m = this.meter;
    return m.jury + m.variety + m.bull + m.courage;
  }

  get cap(): Cap {
    return this.ending === "retired" ? 1 : 3;
  }

  verdictOdds() {
    return awardOdds(this.total, this.cap);
  }

  decide(): ContestVerdict {
    if (this.verdict) return this.verdict;
    const total = this.total;
    const cap = this.cap;
    const { needle, tier } = award(total, this.rng.float(), cap);
    this.verdict = { total, cap, odds: awardOdds(total, cap), needle, tier };
    return this.verdict;
  }
}
