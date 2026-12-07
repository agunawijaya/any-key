import { allCells, sameCell, type Cell } from "../grid";
import type { Creature, Probe } from "../creature";
import { bySize } from "../sizes";

/*
 * The snark: one of it, and a lantern. Set the lantern down on a square,
 * draw its ring out to a whole number of squares, and the light tells you
 * whether the snark is inside the ring, outside it, or right on its edge.
 * A ring of 0 is a look under the lantern itself. These are the 1977 rules;
 * a hunt has no limit on tries, only a par to beat.
 */

export type LanternAnswer = "inside" | "outside" | "on";

/** The largest ring worth drawing: from a corner, every square on the grid is within it. */
export const maxRadius = (size: number) => Math.ceil((size - 1) * Math.SQRT2);

/** Compared in squares, as the 1977 program did, so "on" is exact. */
export function lanternAnswer(probe: Probe, hidden: Cell): LanternAnswer {
  const d2 = (probe.at.x - hidden.x) ** 2 + (probe.at.y - hidden.y) ** 2;
  const r2 = (probe.reach ?? 0) ** 2;
  return d2 < r2 ? "inside" : d2 > r2 ? "outside" : "on";
}

export const snark: Creature<LanternAnswer> = {
  id: "snark",
  name: "Snark",
  plural: "snarks",
  tool: "lantern",
  count: () => 1,
  tries: () => Infinity,
  par: (size) => bySize(size, { 10: 7, 15: 8, 20: 9 }),
  hide: (rng, size) => [{ x: rng.int(0, size - 1), y: rng.int(0, size - 1) }],
  clue: (probe, hidden) => lanternAnswer(probe, hidden),
  finds: (probe, hidden) => (probe.reach ?? 0) === 0 && sameCell(probe.at, hidden),
  describe: (clue) => (clue === "on" ? "on the ring" : `${clue} the ring`),
  sameClue: (a, b) => a === b,
  probes: (size) => allCells(size).flatMap((at) => Array.from({ length: maxRadius(size) + 1 }, (_, reach) => ({ at, reach }))),
};
