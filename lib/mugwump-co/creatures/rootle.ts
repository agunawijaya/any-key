import { allCells, sameCell, type Cell } from "../grid";
import type { Creature } from "../creature";
import { bySize } from "../sizes";

/*
 * The rootle: one of it, deep in tunnels that only ever run north-south or
 * east-west. Stamp on a square and count the thumps that come back: one for
 * every step of tunnel between you. Steps go round corners, never across
 * them, so everywhere a given number of steps away makes a diamond, not a
 * circle.
 */

/** Steps along the tunnels: the taxicab distance. */
export const stepsBetween = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export const rootle: Creature<number> = {
  id: "rootle",
  name: "Rootle",
  plural: "rootles",
  tool: "steps",
  count: () => 1,
  tries: (size) => bySize(size, { 10: 5, 15: 5, 20: 6 }),
  hide: (rng, size) => [{ x: rng.int(0, size - 1), y: rng.int(0, size - 1) }],
  clue: (probe, hidden) => stepsBetween(probe.at, hidden),
  finds: (probe, hidden) => sameCell(probe.at, hidden),
  describe: (clue) => (clue === 1 ? "1 step" : `${clue} steps`),
  sameClue: (a, b) => a === b,
  probes: (size) => allCells(size).map((at) => ({ at })),
};
