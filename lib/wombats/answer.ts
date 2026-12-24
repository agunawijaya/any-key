import { forReader } from "./tidy";
import { clockTime, formatAnswer, fractionText, money, moneyWords, readAnswer, shown } from "./numbers";
import type { Answer, Mistake, Problem, Step, Tolerance } from "./types";
import { convert, dimensionOf, unitInfo, withUnit, type UnitId } from "./units";

/*
 * Marking an answer. A typed number is read in the answer's form (money,
 * clock, fraction), converted from the unit the player chose, and compared
 * within the problem's tolerance. A wrong number that matches one of the
 * problem's known mistakes comes back with that mistake, so the book can say
 * what probably happened.
 */

export type Verdict =
  | { kind: "right"; value: number }
  | { kind: "wrong"; value: number; mistake?: Mistake; unitSlip?: boolean }
  | { kind: "unreadable"; reason: string };

export function within(value: number, target: number, tolerance: Tolerance): boolean {
  switch (tolerance.kind) {
    case "exact":
      return Math.abs(value - target) < 1e-9 * Math.max(1, Math.abs(target));
    case "absolute":
      return Math.abs(value - target) <= tolerance.within + 1e-12;
    case "relative":
      return Math.abs(value - target) <= tolerance.share * Math.abs(target) + 1e-12;
  }
}

/** Marks a typed answer, in the unit the player chose (the answer's own unit when not given). */
export function mark(problem: Problem, typed: string, unit?: UnitId): Verdict {
  const answer = problem.answer;
  if (answer.kind === "choice") {
    const index = Number(typed);
    if (index === answer.correct) return { kind: "right", value: index };
    const mistake = problem.mistakes.find((m) => m.option === index);
    return { kind: "wrong", value: index, ...(mistake ? { mistake } : {}) };
  }
  const read = readAnswer(typed, answer.form);
  if (read === null) return { kind: "unreadable", reason: readingHelp(answer) };
  const chosen = unit ?? answer.unit;
  const value = chosen === answer.unit || dimensionOf(chosen) !== dimensionOf(answer.unit) ? read : convert(read, chosen, answer.unit);
  if (dimensionOf(chosen) !== dimensionOf(answer.unit)) return { kind: "wrong", value: read, unitSlip: true };
  if (within(value, answer.value, answer.tolerance) || roundedAsAsked(value, answer)) return { kind: "right", value };
  // The right number in the wrong unit: kinder to say so than to call it wrong outright.
  if (chosen !== answer.unit && within(read, answer.value, answer.tolerance)) return { kind: "wrong", value, unitSlip: true };
  const mistake = problem.mistakes.find((m) => within(value, m.value, answer.tolerance.kind === "exact" ? { kind: "relative", share: 1e-6 } : answer.tolerance));
  return { kind: "wrong", value, ...(mistake ? { mistake } : {}) };
}

/**
 * An answer rounded the way the question asked ("to 1 decimal place") is
 * right even when the rounding takes it past the stated tolerance: 2.5 for
 * 2.46 is honest rounding, not a mistake.
 */
function roundedAsAsked(value: number, answer: Extract<Answer, { kind: "number" }>): boolean {
  if (answer.places === undefined) return false;
  return Math.abs(value - answer.value) <= 0.5 * 10 ** -answer.places * (1 + 1e-9);
}

function readingHelp(answer: Extract<Answer, { kind: "number" }>): string {
  switch (answer.form) {
    case "money":
      return "Type an amount, like 4.05.";
    case "clock":
      return "Type a time, like 3:45 pm.";
    case "fraction":
      return "Type a fraction, like 3/4.";
    case "signed":
      return "Type a number; use a minus sign for below zero.";
    default:
      return "Type a number.";
  }
}

/** The answer as the book writes it, with its unit: "97", "$4.05", "3:45 pm", "12.5 cm". */
export function answerText(answer: Answer, currency: "dollar" | "pound" = "dollar"): string {
  if (answer.kind === "choice") return answer.options[answer.correct];
  const text = answer.form === "fraction" && answer.mixed ? fractionText(answer.value, "mixed") : answer.form === "money" || answer.form === "clock" || answer.form === "fraction" ? formatAnswer(answer.value, answer.form, currency) : fixedPlaces(answer.value, writtenPlaces(answer));
  const info = unitInfo(answer.unit);
  if (answer.form === "money" || answer.form === "clock" || (!info.symbol && !info.one)) return text;
  // A decimal answer in dollars or pounds (a marginal cost) reads "$272", as money does.
  if (answer.unit === "dollar" || answer.unit === "pound") return `${info.symbol}${text}`;
  if (info.symbol) return /^([°%¢]|p$)/.test(info.symbol) ? `${text}${info.symbol}` : `${text} ${info.symbol}`;
  return `${text} ${answer.value === 1 ? info.one : info.many}`;
}

/** A number with exactly the decimals asked for ("34.0" when one place is asked), or as it comes. */
function fixedPlaces(value: number, places: number | undefined): string {
  if (places === undefined) return shown(value);
  const [whole, decimals] = Math.abs(value).toFixed(places).split(".");
  return `${value < 0 ? "−" : ""}${shown(Number(whole))}${decimals ? `.${decimals}` : ""}`;
}

/**
 * How many decimals to write an answer with: what the question asked for, or
 * for an answer marked within a tolerance, enough to show three figures
 * (10.8, 0.6, 1235) without pretending to more precision than the problem has.
 */
export function writtenPlaces(answer: Extract<Answer, { kind: "number" }>): number | undefined {
  if (answer.places !== undefined) return answer.places;
  if (answer.tolerance.kind === "exact") return undefined;
  const size = Math.floor(Math.log10(Math.max(Math.abs(answer.value), 1e-9)));
  return Math.max(0, Math.min(3, 2 - size));
}

/** A worked step's result with its unit: "$17.10", "45¢", "3:45 pm", "10.8 m", "49". */
export function stepValueText(step: Step): string {
  if (step.unit === "dollar" || step.unit === "pound") return money(Math.round(step.value * 100), step.unit);
  if (step.unit === "cent" || step.unit === "penny") return moneyWords(Math.round(step.value), step.unit === "cent" ? "dollar" : "pound");
  if (step.unit === "clock") return clockTime(step.value);
  if (step.fraction) {
    const text = fractionText(step.value, step.fraction);
    return step.unit === "item" || step.unit === "none" || step.unit === "ratio" ? text : withUnit(text, step.unit, step.value);
  }
  // The same rule as the step's own numbers (tidy.ts): two decimals, or three figures below one.
  const value = shown(forReader(step.value));
  if (step.unit === "item" || step.unit === "none" || step.unit === "ratio") return value;
  return withUnit(value, step.unit, step.value);
}

/** The tolerance, said on the question so nobody is marked down for honest rounding. */
export function toleranceNote(answer: Answer): string | null {
  if (answer.kind !== "number") return null;
  const t = answer.tolerance;
  if (t.kind === "exact") return null;
  // "To 2 decimal places" already says how close counts.
  if (answer.places !== undefined && t.kind === "absolute" && t.within <= 0.5 * 10 ** -answer.places * (1 + 1e-9)) return null;
  if (t.kind === "relative") return `Within ${shown(t.share * 100)}% counts as right.`;
  return `Within ${withUnit(shown(t.within), answer.unit, t.within)} counts as right.`;
}
