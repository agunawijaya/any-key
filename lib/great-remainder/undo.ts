import type { Rng } from "@/lib/kit/rng";
import type { ActEngine } from "./acts";

/*
 * Act 3, The Undo Machine. The magician hands out a chain of sums; the
 * player does them to a secret number and says only the result. Running the
 * chain backwards, each step replaced by its opposite and taken in reverse
 * order, brings the result home to the number the player started from.
 *
 * The 1978 program used one fixed chain: add 3, divide by 5, multiply by 8,
 * divide by 5, add 5, take away 1. Most starting numbers pass through
 * fractions on the way, so the arithmetic here is exact: every value is a
 * fraction of two whole numbers, never a rounded decimal.
 */

/** An exact fraction, always in lowest terms with a positive denominator. */
export type Fraction = { n: number; d: number };

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

export function fraction(n: number, d = 1): Fraction {
  if (d === 0) throw new Error("A fraction cannot have 0 underneath");
  const sign = d < 0 ? -1 : 1;
  const g = gcd(n, d) || 1;
  return { n: (sign * n) / g, d: (sign * d) / g };
}

export const isWhole = (q: Fraction) => q.d === 1;
export const sameValue = (a: Fraction, b: Fraction) => a.n === b.n && a.d === b.d;

export type Operator = "+" | "-" | "×" | "÷";
export type Step = { op: Operator; by: number };

const OPPOSITE: Record<Operator, Operator> = { "+": "-", "-": "+", "×": "÷", "÷": "×" };

/** The step that undoes `step`: add for take away, divide for multiply. */
export const opposite = (step: Step): Step => ({ op: OPPOSITE[step.op], by: step.by });

export function apply(q: Fraction, { op, by }: Step): Fraction {
  switch (op) {
    case "+":
      return fraction(q.n + by * q.d, q.d);
    case "-":
      return fraction(q.n - by * q.d, q.d);
    case "×":
      return fraction(q.n * by, q.d);
    case "÷":
      return fraction(q.n, q.d * by);
  }
}

/** Every value along the chain, the starting number first and the result last. */
export function runChain(start: Fraction, chain: readonly Step[]): Fraction[] {
  const values = [start];
  for (const step of chain) values.push(apply(values[values.length - 1], step));
  return values;
}

/** The chain run backwards: each step's opposite, last step first. */
export const undoChain = (chain: readonly Step[]): Step[] => [...chain].reverse().map(opposite);

/** The magician's answer: the result taken back through the undone chain. */
export function undo(result: Fraction, chain: readonly Step[]): Fraction {
  return runChain(result, undoChain(chain)).at(-1) as Fraction;
}

/* ---------- The 1978 chain ---------- */

export const CHAIN_1978: readonly Step[] = [
  { op: "+", by: 3 },
  { op: "÷", by: 5 },
  { op: "×", by: 8 },
  { op: "÷", by: 5 },
  { op: "+", by: 5 },
  { op: "-", by: 1 },
];

/**
 * The 1978 program's own way back, as one formula: take the result, add 1,
 * take 5, multiply by 5, divide by 8, multiply by 5, take 3. It is the
 * undone chain written on one line.
 */
export const formula1978 = (result: number) => ((result + 1 - 5) * 5) / 8 * 5 - 3;

/** Starting numbers whose trip through the 1978 chain stays whole all the way: 22, 47, 72, 97, … */
export const staysWhole1978 = (start: number) => runChain(fraction(start), CHAIN_1978).every(isWhole);

/* ---------- Showing numbers ---------- */

/**
 * A fraction as a person would write it. Halving and fifthing only ever make
 * denominators of twos and fives, which end as decimals (3.2, 0.625); any
 * other denominator is written as a fraction (7/3).
 */
export function show(q: Fraction): string {
  if (q.d === 1) return String(q.n);
  let d = q.d;
  let digits = 0;
  let scale = 1;
  while (d % 2 === 0 || d % 5 === 0) {
    d /= d % 2 === 0 ? 2 : 5;
    digits++;
    scale *= 10;
  }
  if (d !== 1) return `${q.n}/${q.d}`;
  const scaled = (q.n * scale) / q.d;
  const sign = scaled < 0 ? "-" : "";
  const text = String(Math.abs(scaled)).padStart(digits + 1, "0");
  const whole = text.slice(0, text.length - digits);
  const decimals = text.slice(text.length - digits).replace(/0+$/, "");
  return `${sign}${whole}${decimals ? `.${decimals}` : ""}`;
}

/** How a step is printed on a valve plate: +3, ÷5, ×8, −1. */
export const label = ({ op, by }: Step) => `${op === "-" ? "−" : op}${by}`;

/**
 * A number the player types, read exactly: "12", "-3", "7.2", "7,2" (a decimal
 * comma) or "36/5". Anything else is not a number.
 */
export function readFraction(raw: string): Fraction | null {
  const text = raw.trim().replace(",", ".").replace(/[−–]/g, "-");
  const ratio = /^([+-]?\d+)\s*\/\s*(\d+)$/.exec(text);
  if (ratio) return Number(ratio[2]) === 0 ? null : fraction(Number(ratio[1]), Number(ratio[2]));
  const decimal = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(text);
  if (!decimal || (decimal[2] === "" && !decimal[3])) return null;
  const digits = decimal[3] ?? "";
  const scale = 10 ** digits.length;
  const magnitude = Number(decimal[2] || "0") * scale + Number(digits || "0");
  return fraction(decimal[1] === "-" ? -magnitude : magnitude, scale);
}

/* ---------- Chains for the apprentice ---------- */

/**
 * A random chain of `length` sums that keeps a whole starting number whole
 * all the way: a division only by a number that goes exactly, a subtraction
 * that never goes below 1, a multiplication that stays below 400. No sum
 * repeats the kind of the one before it, so the chain keeps changing step.
 */
export function wholeChain(start: number, length: number, rng: Rng): Step[] {
  const chain: Step[] = [];
  let value = start;
  for (let i = 0; i < length; i++) {
    const last = chain.at(-1)?.op;
    const options: Step[] = [];
    if (last !== "+") options.push({ op: "+", by: rng.int(1, 9) });
    if (last !== "-" && value > 2) options.push({ op: "-", by: rng.int(1, Math.min(9, value - 1)) });
    if (last !== "×" && value * 2 < 400) options.push({ op: "×", by: rng.int(2, Math.max(2, Math.min(9, Math.floor(399 / value)))) });
    const divisors = [2, 3, 4, 5, 6, 7, 8, 9].filter((d) => value % d === 0 && value / d >= 1);
    if (last !== "÷" && divisors.length) options.push({ op: "÷", by: rng.pick(divisors) });
    const step = rng.pick(options);
    chain.push(step);
    value = apply(fraction(value), step).n;
  }
  return chain;
}

/** The apprentice's favourite slip: the opposite sums, but in the order they were done. */
export function undoInWrongOrder(result: Fraction, chain: readonly Step[]): Fraction {
  return runChain(result, chain.map(opposite)).at(-1) as Fraction;
}

/* ---------- The Apprentice track ---------- */

/** What the audience says: the chain they followed and the number it gave them. */
export type UndoGiven = { chain: Step[]; result: Fraction };

const exerciseFor = (start: number, chain: Step[]) => ({ given: { chain, result: runChain(fraction(start), chain).at(-1) as Fraction }, answer: start });

const randomChain = (length: number) => (rng: Rng) => {
  const start = rng.int(2, 30);
  return exerciseFor(start, wholeChain(start, length, rng));
};

const LESSONS = [
  { id: "one-step", title: "One step back", teaches: "Undo a single sum: add for take away, divide for times", needed: 4, make: randomChain(1) },
  { id: "two-steps", title: "Two steps back", teaches: "Undo the last sum first", needed: 3, make: randomChain(2) },
  { id: "four-steps", title: "Four steps back", teaches: "A longer chain, still last to first", needed: 3, make: randomChain(4) },
  { id: "the-1978-chain", title: "The 1978 chain", teaches: "Six sums and their fractions, back to a whole number", needed: 2, make: (rng: Rng) => exerciseFor(rng.int(1, 100), [...CHAIN_1978]) },
] as const;

export const undoEngine: ActEngine<UndoGiven, number> = {
  id: "undo-machine",
  lessons: LESSONS.map(({ id, title, teaches, needed }) => ({ id, title, teaches, needed })),
  masteryPerformances: 3,
  exercise(stage, rng) {
    const lesson = stage.kind === "lesson" ? LESSONS.find((l) => l.id === stage.lesson) : undefined;
    return lesson ? lesson.make(rng) : randomChain(rng.int(5, 6))(rng);
  },
  judge(given, answer, reply) {
    if (reply === answer) return { correct: true };
    const wrongOrder = undoInWrongOrder(given.result, given.chain);
    return { correct: false, near: Math.abs(reply - answer) === 1 || (wrongOrder.d === 1 && wrongOrder.n === reply) };
  },
  speedExercise(band, rng) {
    return randomChain(band === "warm-up" ? 2 : band === "nimble" ? 3 : 5)(rng);
  },
};
