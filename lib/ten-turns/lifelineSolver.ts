/*
 * The best way out of a Lifeline pit. The pit is deterministic once you
 * choose your steps (the rabbits and your friend follow its seed), so the
 * solver walks forward turn by turn over every position you could be in,
 * merging positions that are the same, and stops at the first turn anyone
 * gets out. That gives the quickest escape and the steps that make it.
 * Leaving out the turns that lose the hat, or that make your friend yank
 * the rope, answers whether a pit can be done with the hat on, or with
 * steady nerves; a deadline answers whether it can be done quickly.
 */

import { type Cell, keyOf } from "./geometry";
import { type LifelinePit, type LifelineState, movesOf, playLifelineTurn, startLifeline } from "./lifeline";

type Node = { state: LifelineState; parent: Node | null; step: Cell | null };

export type LifelineSolution = {
  winnable: boolean;
  /** The turn of the quickest escape. */
  turn: number;
  /** Your cell after each step of that escape. */
  line: Cell[];
  /** The most positions held at once, a measure of how much the pit branches. */
  widest: number;
};

export type SolveOptions = {
  /** Only escapes that keep the bobble hat on. */
  keepHat?: boolean;
  /** Only escapes without a single yank. */
  steady?: boolean;
  /** Only escapes by this turn. */
  by?: number;
};

/** Everything that decides the rest of the pit, as a string. */
export function positionKey(s: LifelineState) {
  const rabbits = s.rabbits.map((r) => `${keyOf(r.at)}${r.crouched ? "c" : ""}`).join("|");
  return `${keyOf(s.player)}${s.hat ? "h" : ""}/${rabbits}/${s.rescuer.at},${s.rescuer.heading},${s.rescuer.ropeUp ? 1 : 0}`;
}

export function solveLifeline(pit: LifelinePit, options: SolveOptions = {}): LifelineSolution {
  const start = startLifeline(pit);
  const last = Math.min(pit.turns, options.by ?? pit.turns);
  let layer = new Map<string, Node>([[positionKey(start), { state: start, parent: null, step: null }]]);
  let widest = 1;
  for (let turn = 1; turn <= last && layer.size; turn++) {
    const next = new Map<string, Node>();
    for (const node of layer.values()) {
      for (const step of movesOf(node.state)) {
        const { state } = playLifelineTurn(node.state, step);
        if (options.keepHat && !state.hat) continue;
        if (options.steady && state.yanks > node.state.yanks) continue;
        if (state.outcome === "escaped") return { winnable: true, turn, line: lineOf({ state, parent: node, step }), widest };
        if (state.outcome) continue;
        const key = positionKey(state);
        if (!next.has(key)) next.set(key, { state, parent: node, step });
      }
    }
    layer = next;
    widest = Math.max(widest, layer.size);
  }
  return { winnable: false, turn: 0, line: [], widest };
}

function lineOf(node: Node): Cell[] {
  const steps: Cell[] = [];
  for (let n: Node | null = node; n?.step; n = n.parent) steps.push(n.step);
  return steps.reverse();
}
