import { evaluate } from "../../numbers";
import { forReader } from "../../tidy";
import type { Answer, Mistake, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { sensibleMistakes } from "../middle/sensible-mistakes";

/*
 * What the three linear-algebra and probability generators share: how a number
 * is written in a worked step, how a list of runs reads as English, and the
 * guards that keep the printed working honest (a later step must use an
 * earlier result as it was printed, and the printed working must end on a value
 * the book accepts).
 */

/** A number as the reader sees it in a step, with a true minus sign. */
export const written = (n: number) => String(forReader(n)).replace("-", "−");

/** A number for a step's arithmetic: a negative is bracketed so it can sit in any product or difference. */
export const lit = (n: number) => (n < 0 ? `(${written(n)})` : written(n));

/** What a step's printed arithmetic comes to, rounded as the reader sees it: the number the next step carries forward. */
export const carried = (work: string) => forReader(evaluate(work));

export const ONE_PERCENT = { kind: "relative", share: 0.01 } as const;

export const numberAnswer = (value: number, unit: UnitId, units: UnitId[] = []): Extract<Answer, { kind: "number" }> => ({ kind: "number", value, unit, form: "decimal", tolerance: ONE_PERCENT, units });

export const withWrong = (s: Step, wrong: [work: string, why: string][]): Step => ({ ...s, wrong });

/** Wrong ways to write a step whose arithmetic comes out the same as the right way are no use: they would not be wrong. */
export function differentWrongs(rightValue: number, options: { work: string; why: string }[]): [string, string][] {
  return options
    .filter((o) => {
      try {
        const v = evaluate(o.work);
        return Number.isFinite(v) && Math.abs(v - rightValue) > 1e-9 * Math.max(1, Math.abs(rightValue));
      } catch {
        return false;
      }
    })
    .map((o) => [o.work, o.why]);
}

/**
 * Mistakes worth explaining: far enough from the answer that one percent
 * cannot accept them (three percent clear, since the book marks within one),
 * and something a player could type.
 */
export const distinctSlips = (answer: number, list: Mistake[], places?: number, margin = 0.03) =>
  sensibleMistakes(
    answer,
    list.filter((m) => Math.abs(m.value - answer) > margin * Math.max(1e-9, Math.abs(answer))),
    places,
  );

/** "a, b and c" from three runs of text. */
export function joinRuns(items: Run[][]): Run[] {
  const out: Run[] = [];
  items.forEach((item, i) => {
    if (i > 0) out.push(i === items.length - 1 ? " and " : ", ");
    out.push(...item);
  });
  return out;
}

const decimalsOf = (n: number) => (String(n).split(".")[1] ?? "").length;

/**
 * True when a step carries an earlier result forward as something other than
 * what was printed (a literal within half a percent of the printed value, but
 * not equal to it): the same test check:wombats applies.
 */
export function carriesStale(steps: Step[]): boolean {
  const printed = steps.map((s) => forReader(evaluate(s.work)));
  return steps.some((s, i) => {
    const literals = (s.work.match(/\d+(?:\.\d+)?/g) ?? []).map(Number).filter((n) => n !== 0);
    return printed.slice(0, i).some((earlier) => literals.some((n) => n !== earlier && Math.abs(n - earlier) <= 5e-3 * Math.abs(earlier) && Math.abs(n - earlier) > 1e-9 && decimalsOf(n) >= decimalsOf(earlier)));
  });
}

/** Whether any step prints a number in exponent form, which a reader could not follow. */
export const printsExponent = (steps: Step[]) => steps.some((s) => /\de[-+]?\d/.test(`${s.work}${s.say}${s.show ?? ""}`));

/** The last step's printed arithmetic lands within `share` of the exact answer. */
export function endsNear(steps: Step[], answer: number, share: number): boolean {
  const last = steps[steps.length - 1];
  return Math.abs(evaluate(last.work) - answer) <= share * Math.abs(answer);
}

/** Tries a draft until one passes the guards; the seed decides how many tries it takes, so the result is always the same for a seed. */
export function firstGood<T>(attempts: number, make: () => T | null): T {
  for (let i = 0; i < attempts; i++) {
    const draft = make();
    if (draft) return draft;
  }
  throw new Error("no draw passed the guards");
}
