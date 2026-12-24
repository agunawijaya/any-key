import type { Problem } from "../types";
import { convert, UNITS, type UnitId } from "../units";
import { HIGH_ORACLES } from "./high";
import { UNIVERSITY_ORACLES } from "./university";

/*
 * Oracles: a second, independent road to every High School and University
 * answer. The stakes are higher there (a wrong physics or calculus answer
 * teaches something false), so besides the residual solver, check:wombats
 * asks each generator's oracle for the answer and demands they agree. An
 * oracle reads only the problem's stated quantities and reaches the answer
 * another way: numerical integration where the generator used the
 * antiderivative, an ODE stepper where it used the closed-form solution, a
 * simulation where it used a formula. Oracles live outside the generators
 * and are never imported by the game.
 */

export type OracleAnswer =
  /** The asked value in the asked quantity's unit, agreeing within `share` (a part in a thousand by default). */
  | number
  | { value: number; share?: number }
  /** For a choice answer: the index of the right option. */
  | { choice: number };

export type Oracle = (p: Problem) => OracleAnswer;

/** A stated quantity's value in its own unit. Throws if the problem has no such quantity, so a renamed id is caught. */
export function the(p: Problem, id: string): number {
  const q = p.quantities.find((x) => x.id === id);
  if (!q) throw new Error(`${p.generator}: no quantity "${id}"`);
  if (q.role === "asked" || q.role === "between") throw new Error(`${p.generator}: the oracle may not read the worked-out "${id}"`);
  return q.value;
}

/** A stated quantity in SI base units (metres, seconds, kilograms, …), whatever unit the story used. */
export function si(p: Problem, id: string): number {
  const q = p.quantities.find((x) => x.id === id);
  if (!q) throw new Error(`${p.generator}: no quantity "${id}"`);
  if (q.role === "asked" || q.role === "between") throw new Error(`${p.generator}: the oracle may not read the worked-out "${id}"`);
  return q.value * UNITS[q.unit].toBase;
}

/** An SI value expressed in the asked quantity's unit. */
export const inAskedUnit = (p: Problem, valueInBase: number) => valueInBase / UNITS[p.asked.unit].toBase;

/** A value in one unit, in another: for oracles that work in a unit of their own. */
export const unitsTo = (value: number, from: UnitId, to: UnitId) => convert(value, from, to);

export const ORACLES: Record<string, Oracle> = { ...HIGH_ORACLES, ...UNIVERSITY_ORACLES };
