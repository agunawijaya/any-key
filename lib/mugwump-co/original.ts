import type { Creature } from "./creature";
import { allCells, distance, sameCell } from "./grid";
import { hurkle } from "./creatures/hurkle";
import { snark } from "./creatures/snark";

/*
 * The three 1970s programs' rules, as creatures, so the same solver and bots
 * can measure them. Only what changes the hunt is modelled: Mugwump cut its
 * distances short instead of rounding; Hurkle and Snark are the same as our
 * hunts. The terminals of the 1970s mode play the programs in full
 * (`terminal.ts`). Their texts are not here; NOTES.md describes them.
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

/** Snark, 1977: a whole-number circle round a grid point; radius 0 is a guess. Unlimited tries. Our hunt keeps these rules. */
export const originalSnark: Creature<unknown> = { ...(snark as Creature<unknown>), id: "snark-1977" };
