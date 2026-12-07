import { createRng } from "@/lib/kit/rng";
import { ORIGINAL_ODDS, type Points } from "./odds";

/*
 * The 1978 program, statement for statement, for the terminal in 1978 mode.
 * It produces happenings, never text: the terminal writes its own lines.
 * Line numbers in the comments are the listing's.
 *
 * What it keeps on purpose:
 * - The throw branch (190) sends 1 and 3 to the same odds, so the underarm
 *   throw is the fast one; its own odds (220) are never reached.
 * - The fast throw's thresholds for 20 and 10 are equal: it never scores 10.
 * - Only below 0 or above 3 is refused (180). The branch rounds a fraction,
 *   as Microsoft's BASIC-80 does, and 0 has no target, so it falls through
 *   to the next line, which is the fast throw. An empty answer reads as 0.
 * - Winners are looked for only after the round (300–330), and everyone at
 *   or over 200 is announced, unranked.
 * - The winners' list holds ten (W(10)) and the names twenty (A$(20)): the
 *   eleventh winner and the twenty-first name stop the program. The terminal
 *   shows the stop, then carries on where the prompt asks it to.
 * - Fewer than one player skips every throw, and the rounds go on for ever.
 * - No RANDOMIZE: the dice come out the same every time the program starts.
 */

export const TARGET_1978 = 200;
export const MAX_NAMES = 20;
export const MAX_WINNERS = 10;

/** Which line the throw branch reached: 200 (the fast odds) or 210 (the controlled odds). */
export type Branch = 200 | 210;

export type Happening =
  | { kind: "title" }
  | { kind: "askPlayers" }
  | { kind: "redo" }
  | { kind: "extraIgnored" }
  | { kind: "askName"; n: number }
  | { kind: "round"; round: number }
  | { kind: "askThrow"; name: string }
  | { kind: "refused" }
  | { kind: "thrown"; seat: number; name: string; typed: number; branch: Branch; points: Points; total: number }
  | { kind: "winners"; winners: { seat: number; name: string; score: number }[]; overflow: boolean }
  | { kind: "subscript"; line: number }
  | { kind: "break"; line: number }
  | { kind: "ready" };

export type Phase = "players" | "name" | "throw" | "endless" | "stopped";

/** INPUT into a number: blank is 0; anything BASIC can't read asks again. */
export function readNumber(text: string): number | null {
  const t = text.trim();
  if (t === "") return 0;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(t)) return null;
  return Number(t);
}

/** INPUT into a string: leading spaces go, and a comma ends the answer (BASIC says the rest is ignored). */
export function readName(text: string): { name: string; extra: boolean } {
  const t = text.replace(/^\s+/, "");
  const comma = t.indexOf(",");
  return comma < 0 ? { name: t, extra: false } : { name: t.slice(0, comma), extra: true };
}

/** Line 190: where ON T GOTO 200, 210, 200 sends a throw. A target of 0 falls through to line 200. */
export function branchFor(typed: number): Branch {
  const t = Math.floor(typed + 0.5);
  return t === 2 ? 210 : 200;
}

/** Lines 200–280: the thresholds and one roll of RND. */
export function pointsFor(branch: Branch, roll: number): Points {
  const odds = branch === 200 ? ORIGINAL_ODDS.fast : ORIGINAL_ODDS.controlled;
  // The listing counts down from the bullseye: U ≥ P1 is 40, U ≥ P2 is 30, and so on.
  let threshold = 1;
  for (const points of [40, 30, 20, 10] as const) {
    threshold -= odds[points] / 100;
    if (roll >= threshold - 1e-9) return points;
  }
  return 0;
}

export class Bullseye1978 {
  phase: Phase = "players";
  names: string[] = [];
  scores: number[] = [];
  /** N as typed. */
  count = 0;
  round = 0;
  turn = 0;
  /** What BASIC keeps quiet about, for the panel under the screen. */
  readonly secrets = { zero: false, lostThrow: 0, fraction: false, overflow: false, endless: false, tooMany: false };
  private readonly random: () => number;

  /** A seed for the dice, or the dice themselves (tests). */
  constructor(dice: string | (() => number) = "1978") {
    this.random = typeof dice === "string" ? createRng(dice).float : dice;
  }

  /** The first screen: the title card and the first question. */
  start(): Happening[] {
    return [{ kind: "title" }, { kind: "askPlayers" }];
  }

  get playerCount() {
    return Math.max(0, Math.floor(this.count));
  }

  submit(text: string): Happening[] {
    switch (this.phase) {
      case "players":
        return this.players(text);
      case "name":
        return this.name(text);
      case "throw":
        return this.throw(text);
      default:
        return [];
    }
  }

  /** One more empty round of a game with nobody in it. */
  tick(): Happening[] {
    if (this.phase !== "endless") return [];
    this.round += 1;
    return [{ kind: "round", round: this.round }];
  }

  /** Ctrl+C: the only way out of the endless rounds. */
  interrupt(): Happening[] {
    if (this.phase !== "endless") return [];
    this.phase = "stopped";
    return [{ kind: "break", line: 150 }, { kind: "ready" }];
  }

  private players(text: string): Happening[] {
    const n = readNumber(text);
    if (n === null) return [{ kind: "redo" }, { kind: "askPlayers" }];
    this.count = n;
    if (this.playerCount < 1) {
      this.phase = "endless";
      this.secrets.endless = true;
      return this.tick();
    }
    this.phase = "name";
    return [{ kind: "askName", n: 1 }];
  }

  private name(text: string): Happening[] {
    const n = this.names.length + 1;
    if (n > MAX_NAMES) return this.stop(130, "tooMany");
    const { name, extra } = readName(text);
    this.names.push(name);
    this.scores.push(0);
    const out: Happening[] = extra ? [{ kind: "extraIgnored" }] : [];
    if (this.names.length < this.playerCount) return [...out, { kind: "askName", n: n + 1 }];
    this.phase = "throw";
    return [...out, ...this.nextRound()];
  }

  private nextRound(): Happening[] {
    this.round += 1;
    this.turn = 0;
    return [{ kind: "round", round: this.round }, { kind: "askThrow", name: this.names[0] }];
  }

  private throw(text: string): Happening[] {
    const typed = readNumber(text);
    const name = this.names[this.turn];
    if (typed === null) return [{ kind: "redo" }, { kind: "askThrow", name }];
    if (typed < 0 || typed > 3) return [{ kind: "refused" }, { kind: "askThrow", name }];
    if (typed === 0) this.secrets.zero = true;
    if (!Number.isInteger(typed)) this.secrets.fraction = true;
    const branch = branchFor(typed);
    if (Math.floor(typed + 0.5) === 3) this.secrets.lostThrow += 1;
    const points = pointsFor(branch, this.random());
    this.scores[this.turn] += points;
    const out: Happening[] = [{ kind: "thrown", seat: this.turn, name, typed, branch, points, total: this.scores[this.turn] }];
    this.turn += 1;
    if (this.turn < this.playerCount) return [...out, { kind: "askThrow", name: this.names[this.turn] }];
    const winners = this.names.map((n, i) => ({ seat: i, name: n, score: this.scores[i] })).filter((p) => p.score >= TARGET_1978);
    if (!winners.length) return [...out, ...this.nextRound()];
    this.phase = "stopped";
    const overflow = winners.length > MAX_WINNERS;
    if (overflow) this.secrets.overflow = true;
    return [...out, ...(overflow ? [{ kind: "subscript", line: 310 } as const] : []), { kind: "winners", winners, overflow }, { kind: "ready" }];
  }

  private stop(line: number, secret: "tooMany"): Happening[] {
    this.secrets[secret] = true;
    this.phase = "stopped";
    return [{ kind: "subscript", line }, { kind: "ready" }];
  }
}
