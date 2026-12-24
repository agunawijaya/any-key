import { evaluate } from "../../numbers";
import { forReader } from "../../tidy";
import type { Answer, Mistake, Quantity, Step } from "../../types";
import type { UnitId } from "../../units";
import { sensibleMistakes } from "../middle/sensible-mistakes";

/*
 * What the newer University generators share when they write out a worked
 * solution: numbers printed the way the reader sees them, the working that
 * carries a printed result forward, and the one percent answer.
 */

/** A number as it is written in a worked step: two decimals, or three significant figures below one. */
export const written = (n: number) => String(forReader(n));

/** What a step's printed arithmetic comes to, rounded as the reader sees it: the number the next step carries forward. */
export const carried = (work: string) => forReader(evaluate(work));

/** A coefficient as the story prints it, without float dust. */
export const plain = (n: number) => String(Number(n.toFixed(4)));

/**
 * A number for a step's arithmetic. Below a tenth, a rounded decimal would carry four or more places, so it is
 * written in standard form and bracketed, so it can sit in a product or a quotient.
 */
export function lit(n: number): string {
  if (Math.abs(n) >= 0.1) return written(n);
  const exponent = Math.floor(Math.log10(Math.abs(n)));
  return `(${Number((n / 10 ** exponent).toPrecision(3))} × 10^${exponent})`;
}

export const withWrong = (s: Step, wrong: [work: string, why: string][]): Step => ({ ...s, wrong });

export const ONE_PERCENT = { kind: "relative", share: 0.01 } as const;

export const numberAnswer = (q: Quantity, units: UnitId[] = []): Extract<Answer, { kind: "number" }> => ({ kind: "number", value: q.value, unit: q.unit, form: "decimal", tolerance: ONE_PERCENT, units });

/** Mistakes a player could type that the one percent tolerance cannot mistake for the answer. */
export const distinctSlips = (answer: number, list: Mistake[]) =>
  sensibleMistakes(
    answer,
    list.filter((m) => Number.isFinite(m.value) && Math.abs(m.value - answer) > 0.03 * Math.max(1, Math.abs(answer), Math.abs(m.value))),
  );
