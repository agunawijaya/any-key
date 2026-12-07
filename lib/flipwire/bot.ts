/*
 * A sensible player for hidden wiring, used by the simulations and by the
 * Hall's demo. It knows only what it has seen: a press shows which lamps
 * flipped, so after pressing a switch once it knows that switch's main
 * wiring. While some switches are still unknown it tries to finish with the
 * ones it knows; when it can't, it presses an unknown switch, preferring one
 * whose lamp is dark (that press is never wasted on its own lamp).
 *
 * It never uses the echo wiring on purpose, the way a first-time player
 * wouldn't.
 */

import { type Circuit, isSolved, panelSwitches } from "./circuit";
import { bitsOf, bitsFor, flipBit, solveFlips } from "./gf2";
import { type Machine, press, startMachine } from "./machine";

export type Knowledge = Map<number, number[]>;

/** What the presses in the log taught: each switch's main flips, from any press that used the main wiring. */
export function learned(m: Machine): Knowledge {
  const known: Knowledge = new Map();
  for (const entry of m.log) if (entry.kind === "press" && entry.layer === "main") known.set(entry.switch, entry.flipped);
  return known;
}

/** The shortest finish using only switches whose wiring is known, or null. */
export function plannedFinish(c: Circuit, lamps: readonly boolean[], known: Knowledge, last: number | null): number[] | null {
  const panel = panelSwitches(c);
  const row = new Map(panel.map((lamp, r) => [lamp, r]));
  const usable = [...known.keys()].sort((a, b) => a - b);
  if (!usable.length) return null;
  const effects = usable.map((s) => bitsOf(panel.length, known.get(s)!.flatMap((lamp) => (row.has(lamp) ? [row.get(lamp)!] : []))));
  const dark = bitsFor(panel.length);
  panel.forEach((lamp, r) => !lamps[lamp] && flipBit(dark, r));
  const solution = solveFlips(effects, panel.length, dark);
  if (!solution) return null;
  const plan = solution.presses.map((k) => usable[k]);
  // Pressing the last switch again would use its echo wiring: start elsewhere.
  if (plan[0] === last) {
    if (plan.length === 1) return null;
    plan.push(plan.shift()!);
  }
  return plan;
}

export function nextExploration(c: Circuit, m: Machine, known: Knowledge): number | null {
  const unknown = panelSwitches(c).filter((s) => !known.has(s) && s !== m.last);
  if (!unknown.length) return null;
  return unknown.find((s) => !m.lamps[s]) ?? unknown[0];
}

/** One press the bot would make now. */
export function botMove(m: Machine): number | null {
  const known = learned(m);
  const finish = plannedFinish(m.circuit, m.lamps, known, m.last);
  const unknownLeft = panelSwitches(m.circuit).some((s) => !known.has(s));
  // Finish now if it's short, or if there's nothing left to learn.
  if (finish && (!unknownLeft || finish.length <= 3)) return finish[0];
  return nextExploration(m.circuit, m, known) ?? finish?.[0] ?? null;
}

/** Plays a board to the end; returns the presses it took (or null if it gave up). */
export function playOut(c: Circuit, limit = 60): number | null {
  let m = startMachine(c);
  while (!isSolved(c, m.lamps)) {
    if (m.presses >= limit) return null;
    const move = botMove(m);
    if (move === null) return null;
    m = press(m, move);
  }
  return m.presses;
}
