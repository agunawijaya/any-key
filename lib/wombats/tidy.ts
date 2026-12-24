import { evaluate } from "./numbers";
import type { Draft, Mistake, Paragraph, Run, Step } from "./types";

/*
 * Every number a player reads is rounded the way a person would write it.
 * Generators compute with full precision (the checker needs it), and a step
 * like "70 + 50 − 86.02325267042627" can slip through in a string. This pass
 * runs over everything a problem says before it leaves the engine: story,
 * question, hints, the walk's relations, the worked steps and every
 * diagnosis. A number written with more than three decimals is brought down
 * to two (three significant figures below one); mistakes are rounded the way
 * their answer is written. Inside a worked step the rule is stricter and the
 * same for every number, the inputs and the result alike: two decimals, or
 * three significant figures below one (`70 + 50 − 86.02 = 33.98`).
 */

/** Most decimals a player-facing number may carry; the checker fails on more. */
export const MAX_DECIMALS = 3;

const LONG_DECIMAL = /(\d+)\.(\d{4,})/g;

/** Any decimal of three places or more: what a worked step rounds. */
const STEP_DECIMAL = /\d+\.\d{3,}/g;

/** A number as the reader sees it: two decimals, or three significant figures below one. */
export function forReader(n: number): number {
  if (!Number.isFinite(n) || n === 0) return n;
  return Math.abs(n) >= 1 ? Number(n.toFixed(2)) : Number(n.toPrecision(3));
}

/** A decimal in text, written as a person would: 86.0233 → 86.02, 0.001534 → 0.00153. */
function roundLiteral(match: string): string {
  const n = Number(match);
  if (!Number.isFinite(n)) return match;
  const text = String(forReader(n));
  // A number too small for plain digits would print as "1e-7", which reads as e: leave it as written.
  return /e/i.test(text) ? match : text;
}

export const tidyText = (text: string) => text.replace(LONG_DECIMAL, roundLiteral);

/** A worked step's text: every decimal to the reader's rule, not only the long ones. */
export const tidyStepText = (text: string) => text.replace(STEP_DECIMAL, roundLiteral);

const tidyRun = (run: Run): Run => (typeof run === "string" ? tidyText(run) : { ...run, text: tidyText(run.text) });

const tidyParagraph = (p: Paragraph): Paragraph => p.map(tidyRun);

/** A mistake's value as its answer would be written: whole cents for money, whole numbers for whole answers. */
function roundMistake(m: Mistake, form: string, places: number | undefined): Mistake {
  let value = m.value;
  if (form === "money" || form === "whole" || form === "clock") value = Math.round(value);
  // A fraction answer keeps its exact value, so it can be written back as a fraction (3/7, not 0.428571).
  else if (form === "fraction") value = m.value;
  else if (places !== undefined) value = Number(value.toFixed(places));
  // Two decimals, or three figures for small values, so a unit slip (0.0006 km) keeps its size.
  else value = Math.abs(value) >= 1 ? Number(value.toFixed(2)) : Number(value.toPrecision(3));
  return { ...m, value, why: tidyText(m.why) };
}

/**
 * A step whose result is what its printed arithmetic gives. Above Middle
 * School a chain of rounded numbers drifts from the full-precision value, and
 * a student copying the working must reach the printed result; so the step
 * shows the sum of what it prints. check:wombats still holds every step to
 * its quantity and the last one to the answer.
 */
function printedStep(step: Step): Step {
  try {
    const value = evaluate(step.work);
    return Number.isFinite(value) ? { ...step, value } : step;
  } catch {
    return step;
  }
}

/** A choice answer's mistakes: each names a wrong option, once. */
function choiceMistakes(draft: Draft): Draft["mistakes"] {
  const correct = draft.answer.kind === "choice" ? draft.answer.correct : -1;
  return draft.mistakes.filter((m, i, all) => m.option !== undefined && m.option !== correct && all.findIndex((o) => o.option === m.option) === i);
}

/** The draft with every player-facing number tidied and its mistakes rounded like the answer. */
export function tidyDraft(draft: Draft, level?: string): Draft {
  const form = draft.answer.kind === "number" ? draft.answer.form : "whole";
  const places = draft.answer.kind === "number" ? draft.answer.places : undefined;
  const answerValue = draft.answer.kind === "number" ? draft.answer.value : NaN;
  const mistakes = draft.answer.kind === "choice" ? choiceMistakes(draft) : draft.mistakes
    .map((m) => roundMistake(m, form, places))
    // Rounding can land a near miss on the answer itself, or on another mistake: such a mistake can't be told apart, so it goes.
    .filter((m, i, all) => Math.abs(m.value - answerValue) > 1e-9 * Math.max(1, Math.abs(answerValue)) && all.findIndex((o) => o.value === m.value) === i);
  return {
    ...draft,
    story: draft.story.map(tidyParagraph),
    question: tidyParagraph(draft.question),
    hints: draft.hints.map(tidyText),
    idea: tidyText(draft.idea),
    relations: draft.relations.map((r) => ({ ...r, says: tidyText(r.says), ...(r.why ? { why: tidyText(r.why) } : {}) })),
    steps: draft.steps
      .map((s) => ({ ...s, say: tidyStepText(s.say), work: tidyStepText(s.work), ...(s.show ? { show: tidyStepText(s.show) } : {}) }))
      .map((s) => (level === "high" || level === "university" ? printedStep(s) : s)),
    mistakes,
  };
}
