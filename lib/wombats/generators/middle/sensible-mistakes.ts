import { distinctMistakes } from "../../author";
import type { Mistake } from "../../types";

/*
 * A wrong answer is only worth diagnosing if a player could plausibly type
 * it: not negative when the answer can't be, and either within forty times
 * the answer or off by an exact power of ten (a unit slip). The formulas
 * behind a mistake are what they are, so some draws produce numbers no one
 * would write; this keeps those out and leaves the sensible ones.
 */

const WITHIN = 40;

function couldBeTyped(typed: number, answer: number, places?: number): boolean {
  const mistake = places === undefined ? typed : Number(typed.toFixed(places));
  if (answer >= 0 && mistake < 0) return false;
  const m = Math.abs(mistake);
  const a = Math.abs(answer);
  if (m < 1e-9 || a < 1e-9) return false;
  const ratio = m > a ? m / a : a / m;
  if (ratio <= WITHIN) return true;
  const power = Math.log10(ratio);
  return Math.abs(power - Math.round(power)) < 0.01;
}

/**
 * The mistakes a player might really make for this answer, without repeats or
 * the answer itself. `places` is how the engine will round them, so a
 * mistake that rounds to nothing is left out.
 */
export const sensibleMistakes = (answer: number, list: Mistake[], places?: number): Mistake[] =>
  distinctMistakes(
    answer,
    list.filter((m) => couldBeTyped(m.value, answer, places)),
  );
