/*
 * The 1978 program, step for step.
 *
 * This is the listing's logic as a state machine, so 1978 mode can play it
 * with every quirk intact. It reports happenings, not text: the terminal
 * writes its own lines for them. Line numbers in the comments are the
 * listing's.
 *
 * The quirks it keeps on purpose:
 * - "Let me think" is an empty FOR loop of 1500 turns (line 90). The answer
 *   needs no thinking at all.
 * - The answer is 70a + 21b + 15c, with 105 taken away while it is MORE than
 *   105 (lines 100–130). So an answer of exactly 105 stays 105, and a negative
 *   sum is never touched: negative remainders give a negative "number".
 * - Any number is accepted as a remainder, decimals and negatives included.
 *   A too-big remainder that is off by a whole number of divisors (4 for
 *   "divided by 3") still lands on the right answer; any other one gives a
 *   wrong number, and when the player says NO the program blames their
 *   arithmetic.
 * - Only YES and NO, exactly so, are understood (lines 170–200).
 * - It never ends: after every answer it starts again (line 270). Our
 *   terminal adds Esc.
 */

export const THINKING_LOOP = 1500;
export const ORIGINAL_DIVISORS = [3, 5, 7] as const;

export type Happening =
  | { kind: "title" }
  | { kind: "invite" }
  | { kind: "ask"; divisor: number }
  /** BASIC itself refusing a reply that is not a number. */
  | { kind: "redo" }
  | { kind: "thinking"; loops: number }
  | { kind: "answer"; value: number; subtractions: number }
  | { kind: "confused"; reply: string }
  | { kind: "delighted" }
  | { kind: "blamed" }
  | { kind: "again" };

export type Phase = "remainder" | "confirm";

export type Round = {
  remainders: number[];
  answer: number;
  /** How many times line 120 ran. */
  subtractions: number;
  /** Remainders that division could never leave: negative, fractional or too big. */
  impossible: boolean;
  reply?: "yes" | "no";
};

/** Lines 100–130: the trick, with the 1978 program's own way of reducing. */
export function answer1978(a: number, b: number, c: number): { value: number; subtractions: number } {
  const sum = 70 * a + 21 * b + 15 * c;
  if (sum <= 105) return { value: sum, subtractions: 0 };
  // Line 120 takes 105 away once per pass; this is the same count without the wait.
  const subtractions = Math.ceil((sum - 105) / 105);
  return { value: sum - subtractions * 105, subtractions };
}

/** How BASIC's INPUT reads a number: decimals, signs and exponents yes, anything else "redo from start". */
export function readBasicNumber(raw: string): number | null {
  const text = raw.trim();
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(E[+-]?\d+)?$/i.test(text)) return null;
  return Number(text);
}

export class Original1978 {
  phase: Phase = "remainder";
  /** Remainders typed so far this round. */
  remainders: number[] = [];
  rounds: Round[] = [];
  private queue: Happening[] = [];

  constructor() {
    this.emit({ kind: "title" }, { kind: "invite" }, { kind: "ask", divisor: ORIGINAL_DIVISORS[0] });
  }

  get divisor(): number {
    return ORIGINAL_DIVISORS[this.remainders.length];
  }

  get current(): Round | undefined {
    return this.rounds[this.rounds.length - 1];
  }

  /** Everything printed since the last call, oldest first. */
  take(): Happening[] {
    const out = this.queue;
    this.queue = [];
    return out;
  }

  /** One line typed at the prompt and Return pressed. */
  submit(raw: string): void {
    if (this.phase === "remainder") this.remainder(raw);
    else this.confirm(raw);
  }

  private remainder(raw: string) {
    const value = readBasicNumber(raw);
    if (value === null) {
      this.emit({ kind: "redo" }, { kind: "ask", divisor: this.divisor });
      return;
    }
    this.remainders.push(value);
    if (this.remainders.length < ORIGINAL_DIVISORS.length) {
      this.emit({ kind: "ask", divisor: this.divisor });
      return;
    }
    const [a, b, c] = this.remainders;
    const { value: result, subtractions } = answer1978(a, b, c);
    const impossible = this.remainders.some((r, i) => !Number.isInteger(r) || r < 0 || r >= ORIGINAL_DIVISORS[i]);
    this.rounds.push({ remainders: [...this.remainders], answer: result, subtractions, impossible });
    this.emit({ kind: "thinking", loops: THINKING_LOOP }, { kind: "answer", value: result, subtractions });
    this.phase = "confirm";
  }

  private confirm(raw: string) {
    // INPUT drops the spaces around an unquoted reply; the comparison itself is exact.
    const reply = raw.trim();
    const round = this.current;
    if (reply === "YES" || reply === "NO") {
      if (round) round.reply = reply === "YES" ? "yes" : "no";
      this.emit(reply === "YES" ? { kind: "delighted" } : { kind: "blamed" }, { kind: "again" }, { kind: "invite" }, { kind: "ask", divisor: ORIGINAL_DIVISORS[0] });
      this.remainders = [];
      this.phase = "remainder";
      return;
    }
    this.emit({ kind: "confused", reply });
  }

  private emit(...happenings: Happening[]) {
    this.queue.push(...happenings);
  }
}
