/*
 * The fewest presses that light every lamp on the panel.
 *
 * Without echo wiring the order of presses doesn't matter and pressing a
 * switch twice undoes it, so the answer is pure elimination (gf2.ts). Echo
 * wiring breaks both: a press depends on the one before. Then we search the
 * whole space of (which lamps are lit, which switch was pressed last) breadth
 * first. Echo boards are small (a row or a ring), so that space is too.
 */

import { type Circuit, flipsOf, hasEcho, isSolved, layerFor, panelSwitches, startLamps } from "./circuit";
import { bitsFor, bitsOf, flipBit, solveFlips } from "./gf2";

export type Plan = {
  /** The presses in an order that works (it matters with echo wiring). */
  presses: number[];
  /** False when the search had to settle for a short answer instead of the shortest. */
  exact: boolean;
};

/** Echo boards with more panel lamps than this are not searched (2^n states). */
export const ECHO_SEARCH_LIMIT = 20;

export function solve(c: Circuit, lamps: readonly boolean[], last: number | null = null): Plan | null {
  if (isSolved(c, lamps)) return { presses: [], exact: true };
  return hasEcho(c) ? searchWithEcho(c, lamps, last) : eliminate(c, lamps, last);
}

/** The board's par from its starting lamps. */
export function par(c: Circuit): number | null {
  const plan = solve(c, startLamps(c));
  return plan ? plan.presses.length : null;
}

function eliminate(c: Circuit, lamps: readonly boolean[], last: number | null): Plan | null {
  const panel = panelSwitches(c);
  const row = new Map(panel.map((lamp, r) => [lamp, r]));
  const presses = panel;
  const effects = presses.map((s) => bitsOf(panel.length, flipsOf(c, s, "main").flatMap((lamp) => (row.has(lamp) ? [row.get(lamp)!] : []))));
  const dark = bitsFor(panel.length);
  panel.forEach((lamp, r) => !lamps[lamp] && flipBit(dark, r));
  const solution = solveFlips(effects, panel.length, dark);
  if (!solution) return null;
  const chosen = solution.presses.map((k) => presses[k]);
  // Order is free here; start away from the last switch so a board with no echo never looks like it has one.
  if (chosen[0] === last && chosen.length > 1) chosen.push(chosen.shift()!);
  return { presses: chosen, exact: solution.exact };
}

function searchWithEcho(c: Circuit, lamps: readonly boolean[], last: number | null): Plan | null {
  const panel = panelSwitches(c);
  if (panel.length > ECHO_SEARCH_LIMIT) return null;
  const bit = new Map(panel.map((lamp, b) => [lamp, b]));
  const presses = panel;
  // "Last pressed" as 0 for none, k + 1 for presses[k].
  const lastSlots = presses.length + 1;
  const maskOf = (flips: number[]) => flips.reduce((m, lamp) => (bit.has(lamp) ? m ^ (1 << bit.get(lamp)!) : m), 0);
  const mainMask = presses.map((s) => maskOf(flipsOf(c, s, "main")));
  const echoMask = presses.map((s) => maskOf(flipsOf(c, s, layerFor(c, s, s))));

  const goal = (1 << panel.length) - 1;
  let startMask = 0;
  panel.forEach((lamp, b) => lamps[lamp] && (startMask |= 1 << b));
  const startLast = last === null ? 0 : presses.indexOf(last) + 1;

  const states = (goal + 1) * lastSlots;
  const cameFrom = new Int32Array(states).fill(-1);
  const pressedTo = new Int8Array(states);
  const start = startMask * lastSlots + startLast;
  cameFrom[start] = start;
  let frontier = [start];
  while (frontier.length) {
    const next: number[] = [];
    for (const state of frontier) {
      const mask = Math.floor(state / lastSlots);
      const lastSlot = state % lastSlots;
      for (let k = 0; k < presses.length; k++) {
        const flip = lastSlot === k + 1 ? echoMask[k] : mainMask[k];
        const to = (mask ^ flip) * lastSlots + k + 1;
        if (cameFrom[to] >= 0) continue;
        cameFrom[to] = state;
        pressedTo[to] = k;
        if ((mask ^ flip) === goal) return { presses: pathTo(to, cameFrom, pressedTo).map((k2) => presses[k2]), exact: true };
        next.push(to);
      }
    }
    frontier = next;
  }
  return null;
}

function pathTo(state: number, cameFrom: Int32Array, pressedTo: Int8Array): number[] {
  const path: number[] = [];
  while (cameFrom[state] !== state) {
    path.push(pressedTo[state]);
    state = cameFrom[state];
  }
  return path.reverse();
}
