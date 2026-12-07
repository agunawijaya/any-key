import { readBasicNumber } from "./original";

/*
 * The 1978 Undo Machine, step for step: the logic of the 1978 listing that
 * gave the magician a chain of six sums, as a state machine. Like the
 * Boomerang's 1978 program it reports happenings, not text; the screen
 * writes its own words. The listing's host character, its name and its
 * remarks are not reproduced anywhere: where it was rude, we say something
 * harmless, and the trick goes on exactly as it did.
 *
 * The quirks it keeps on purpose (line numbers are the listing's):
 * - Any reply but YES to the opening question still runs the trick
 *   (lines 40–60): the reply only changes what is said first.
 * - The instructions are vague about what to add after the second division;
 *   the arithmetic adds 5 (lines 70 and 180).
 * - The guess is one line of arithmetic, the chain undone (line 100), done
 *   in single precision and printed to six significant figures.
 * - YES to "am I right?" (line 130) or to "do you believe me?" (line 290)
 *   jumps to line 500, which the listing does not have: a BASIC that checks
 *   its jumps stops there with an error. The goodbye on line 510 is never
 *   reached.
 * - Told it was wrong, it asks for the starting number and works the chain
 *   forward from it (lines 140–250), but never compares the end of that
 *   chain with the number the player first gave. Then, unless the player
 *   gives in, the lightning (lines 295–450), and the end.
 * - Only YES, exactly so, counts as yes; "yes" in small letters is a no.
 */

export type Happening1978 =
  | { kind: "title" }
  | { kind: "ready" }
  /** Any opening reply but YES: a remark, and the trick anyway. */
  | { kind: "shrugged" }
  | { kind: "instructions" }
  | { kind: "ask-result" }
  /** BASIC refusing a reply that is not a number. */
  | { kind: "redo" }
  | { kind: "guess"; value: number }
  /** A jump to a line that does not exist; the program stops. */
  | { kind: "missing-line"; from: number; to: number }
  | { kind: "ask-start" }
  /** The chain worked forward from the claimed start: after +3, ÷5, ×8, ÷5 then +5, and −1. */
  | { kind: "working"; start: number; values: number[] }
  | { kind: "believe" }
  | { kind: "lightning" }
  | { kind: "parting" }
  | { kind: "stopped" };

export type Phase1978 = "ready" | "result" | "right" | "start" | "believe" | "stopped";

/** The machine's single-precision arithmetic: every step rounded to a 32-bit float, as 1978 BASIC kept numbers. */
const single = Math.fround;

/** Line 100: the guess, the chain undone in one line, left to right. */
export function guess1978(result: number): number {
  return single(single(single(single(single(single(result) + 1) - 5) * 5) / 8) * 5 - 3);
}

/** Lines 155–190: the chain worked forward from a starting number. */
export function forward1978(start: number): number[] {
  const f = single(start + 3);
  const g = single(f / 5);
  const h = single(g * 8);
  const i = single(single(h / 5) + 5);
  const j = single(i - 1);
  return [f, g, h, i, j];
}

/** A number as 1978 BASIC printed it: at most six significant figures. */
export const basicPrint = (n: number) => String(Number(n.toPrecision(6)));

export class UndoMachine1978 {
  phase: Phase1978 = "ready";
  /** What the player said the chain gave them. */
  result: number | null = null;
  /** How many times the lightning has struck this run. */
  strikes = 0;
  private queue: Happening1978[] = [];

  constructor() {
    this.emit({ kind: "title" }, { kind: "ready" });
  }

  /** Everything printed since the last call, oldest first. */
  take(): Happening1978[] {
    const out = this.queue;
    this.queue = [];
    return out;
  }

  /** One line typed at the prompt and Return pressed. */
  submit(raw: string): void {
    // INPUT drops the spaces around an unquoted reply; the comparisons are exact.
    const reply = raw.trim();
    switch (this.phase) {
      case "ready":
        if (reply !== "YES") this.emit({ kind: "shrugged" });
        this.emit({ kind: "instructions" }, { kind: "ask-result" });
        this.phase = "result";
        return;
      case "result": {
        const value = readBasicNumber(reply);
        if (value === null) return this.emit({ kind: "redo" }, { kind: "ask-result" });
        this.result = value;
        this.emit({ kind: "guess", value: guess1978(value) });
        this.phase = "right";
        return;
      }
      case "right":
        if (reply === "YES") return this.stop(130);
        this.emit({ kind: "ask-start" });
        this.phase = "start";
        return;
      case "start": {
        const value = readBasicNumber(reply);
        if (value === null) return this.emit({ kind: "redo" }, { kind: "ask-start" });
        this.emit({ kind: "working", start: value, values: forward1978(value) }, { kind: "believe" });
        this.phase = "believe";
        return;
      }
      case "believe":
        if (reply === "YES") return this.stop(290);
        this.strikes++;
        this.emit({ kind: "lightning" }, { kind: "parting" }, { kind: "stopped" });
        this.phase = "stopped";
        return;
      case "stopped":
        return;
    }
  }

  /** A YES jumps to line 500, which is not there. */
  private stop(from: number) {
    this.emit({ kind: "missing-line", from, to: 500 }, { kind: "stopped" });
    this.phase = "stopped";
  }

  private emit(...happenings: Happening1978[]) {
    this.queue.push(...happenings);
  }
}
