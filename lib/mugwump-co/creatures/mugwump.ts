import { allCells, sameCell, shownDistance } from "../grid";
import type { Creature } from "../creature";
import { bySize } from "../sizes";

/*
 * The mugwump: four of them, each in a cell picked on its own, so two can
 * share a hole and be found together, as in 1973. The pebble tells the
 * distance to every one still hiding, rounded to one decimal.
 */

export const mugwump: Creature<number> = {
  id: "mugwump",
  name: "Mugwump",
  plural: "mugwumps",
  tool: "pebble",
  count: () => 4,
  tries: (size) => bySize(size, { 10: 10, 15: 12, 20: 14 }),
  hide: (rng, size) => Array.from({ length: 4 }, () => ({ x: rng.int(0, size - 1), y: rng.int(0, size - 1) })),
  clue: (probe, hidden) => shownDistance(probe.at, hidden),
  finds: (probe, hidden) => sameCell(probe.at, hidden),
  describe: (clue) => clue.toFixed(1),
  sameClue: (a, b) => a === b,
  probes: (size) => allCells(size).map((at) => ({ at })),
};
