import { allCells, sameCell, type Cell } from "../grid";
import type { Creature } from "../creature";
import { bySize } from "../sizes";

/*
 * The muffle: one of it, asleep somewhere, warm as toast. The thermometer
 * cannot say how far away it is, only whether this square is warmer or
 * colder than the last place you stood: closer to the muffle, or further.
 * The first reading compares with camp, the home square in the south-west
 * corner. Every reading cuts the ground along the line halfway between the
 * two places, so a careful hunter halves what is left each time.
 */

export type Warmth = "warmer" | "colder" | "same";

/** Where the hunt starts: the first reading is compared with this square. */
export const CAMP: Cell = { x: 0, y: 0 };

const squared = (a: Cell, b: Cell) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** Warmer when `here` is closer to the muffle than `before`, compared in squares so "same" is exact. */
export function warmth(here: Cell, before: Cell, hidden: Cell): Warmth {
  const now = squared(here, hidden);
  const then = squared(before, hidden);
  return now < then ? "warmer" : now > then ? "colder" : "same";
}

export const muffle: Creature<Warmth> = {
  id: "muffle",
  name: "Muffle",
  plural: "muffles",
  tool: "thermometer",
  count: () => 1,
  tries: (size) => bySize(size, { 10: 10, 15: 12, 20: 13 }),
  hide: (rng, size) => [{ x: rng.int(0, size - 1), y: rng.int(0, size - 1) }],
  clue: (probe, hidden, previous) => warmth(probe.at, previous?.at ?? CAMP, hidden),
  finds: (probe, hidden) => sameCell(probe.at, hidden),
  describe: (clue) => (clue === "same" ? "just as warm" : clue),
  sameClue: (a, b) => a === b,
  probes: (size) => allCells(size).map((at) => ({ at })),
};
