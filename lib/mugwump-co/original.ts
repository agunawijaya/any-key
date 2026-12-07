import type { Creature, Probe } from "./creature";
import { allCells, distance, sameCell, type Cell } from "./grid";
import { hurkle } from "./creatures/hurkle";

/*
 * The three 1970s programs' rules, as creatures, so the same solver and bots
 * can measure them. Only what changes the hunt is modelled: Mugwump cut its
 * distances short instead of rounding, Hurkle is the same as ours, and Snark
 * answered inside, outside or on for a whole-number circle, with no limit on
 * guesses. Their texts are not here; NOTES.md describes them.
 */

/** Mugwump, 1973: four of them, ten tries, the distance cut (not rounded) to one decimal. */
export const originalMugwump: Creature<number> = {
  id: "mugwump-1973",
  name: "Mugwump",
  plural: "mugwumps",
  tool: "pebble",
  count: () => 4,
  tries: () => 10,
  hide: (rng, size) => Array.from({ length: 4 }, () => ({ x: rng.int(0, size - 1), y: rng.int(0, size - 1) })),
  clue: (probe, hidden) => Math.floor(distance(probe.at, hidden) * 10) / 10,
  describe: (clue) => String(clue),
  finds: (probe, hidden) => sameCell(probe.at, hidden),
  sameClue: (a, b) => a === b,
  probes: (size) => allCells(size).map((at) => ({ at })),
};

/** Hurkle: one of it, five tries, a compass direction. Our hunt keeps these rules exactly. */
export const originalHurkle: Creature<unknown> = { ...(hurkle as Creature<unknown>), id: "hurkle-1970s" };

export type SnarkAnswer = "inside" | "outside" | "on";

/** The largest radius worth trying on a 10 by 10 grid: from one corner, everything is within 13. */
const SNARK_MAX_RADIUS = 13;

/** Snark, 1977: a whole-number circle round a grid point; radius 0 is a guess. Unlimited tries. */
export const originalSnark: Creature<SnarkAnswer> = {
  id: "snark-1977",
  name: "Snark",
  plural: "snarks",
  tool: "lantern",
  count: () => 1,
  tries: () => Infinity,
  hide: (rng, size) => [{ x: rng.int(0, size - 1), y: rng.int(0, size - 1) }],
  clue: (probe, hidden) => snarkAnswer(probe, hidden),
  describe: (clue) => clue,
  finds: (probe, hidden) => (probe.reach ?? 0) === 0 && sameCell(probe.at, hidden),
  sameClue: (a, b) => a === b,
  probes: (size) => allCells(size).flatMap((at) => Array.from({ length: SNARK_MAX_RADIUS + 1 }, (_, reach) => ({ at, reach }))),
};

/** Compared in squares, as the 1977 program did, so "on" is exact. */
function snarkAnswer(probe: Probe, hidden: Cell): SnarkAnswer {
  const d2 = (probe.at.x - hidden.x) ** 2 + (probe.at.y - hidden.y) ** 2;
  const r2 = (probe.reach ?? 0) ** 2;
  return d2 < r2 ? "inside" : d2 > r2 ? "outside" : "on";
}
