import type { Draft, Mistake, Paragraph, Run } from "./types";

/*
 * Every number a player reads is rounded the way a person would write it.
 * Generators compute with full precision (the checker needs it), and a step
 * like "70 + 50 − 86.02325267042627" can slip through in a string. This pass
 * runs over everything a problem says before it leaves the engine: story,
 * question, hints, the walk's relations, the worked steps and every
 * diagnosis. A number written with more than three decimals is brought down
 * to two (three significant figures below one); mistakes are rounded the way
 * their answer is written.
 */

/** Most decimals a player-facing number may carry; the checker fails on more. */
export const MAX_DECIMALS = 3;

const LONG_DECIMAL = /(\d+)\.(\d{4,})/g;

/** A long decimal in text, written as a person would: 86.02, 0.00153 → 0.00153 stays three figures. */
function roundLiteral(match: string): string {
  const n = Number(match);
  if (!Number.isFinite(n)) return match;
  const rounded = Math.abs(n) >= 1 ? Number(n.toFixed(2)) : Number(n.toPrecision(3));
  return String(rounded);
}

export const tidyText = (text: string) => text.replace(LONG_DECIMAL, roundLiteral);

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

/** The draft with every player-facing number tidied and its mistakes rounded like the answer. */
export function tidyDraft(draft: Draft): Draft {
  const form = draft.answer.kind === "number" ? draft.answer.form : "whole";
  const places = draft.answer.kind === "number" ? draft.answer.places : undefined;
  const answerValue = draft.answer.kind === "number" ? draft.answer.value : NaN;
  const mistakes = draft.mistakes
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
    steps: draft.steps.map((s) => ({ ...s, say: tidyText(s.say), work: tidyText(s.work) })),
    mistakes,
  };
}
