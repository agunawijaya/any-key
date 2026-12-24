import { evaluate } from "../../numbers";
import { forReader } from "../../tidy";
import type { Draft, Step } from "../../types";

/*
 * Checks on a worked solution's printed arithmetic that the generators in
 * this folder share. The book prints every step rounded the way a reader
 * sees it, and the next step works from that printed number, so two things
 * can go wrong that only show once the numbers are drawn.
 */

/**
 * Whether a step's working shows a number a hair away from an earlier step's
 * printed result without being it. A reader would take the two for the same
 * quantity (a decay rate of 0.962 beside a period of 0.963), so such a draw
 * is made again.
 */
export function looksCarried(steps: Step[]): boolean {
  const results: number[] = [];
  for (const step of steps) {
    const numbers = (step.work.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (numbers.some((n) => results.some((r) => n !== r && Math.abs(n - r) <= 0.005 * Math.max(n, r)))) return true;
    results.push(forReader(evaluate(step.work)));
  }
  return false;
}

/** Whether the last step's printed arithmetic, carried forward as written, lands clearly inside the answer's one percent. */
export function endsInsideAnswer(draft: Draft): boolean {
  const last = draft.steps[draft.steps.length - 1];
  return Math.abs(evaluate(last.work) / draft.asked.value - 1) <= 0.008;
}
