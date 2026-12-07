import { allCells, compassTowards, compassWords, sameCell, type Compass } from "../grid";
import type { Creature } from "../creature";
import { bySize } from "../sizes";

/*
 * The hurkle: one of it, and a weathervane that points the way: north or
 * south, east or west, or both at once. Five tries on the classic grid,
 * which is one more than a careful hunter ever needs.
 */

export const hurkle: Creature<Compass | null> = {
  id: "hurkle",
  name: "Hurkle",
  plural: "hurkles",
  tool: "vane",
  count: () => 1,
  tries: (size) => bySize(size, { 10: 5, 15: 6, 20: 7 }),
  hide: (rng, size) => [{ x: rng.int(0, size - 1), y: rng.int(0, size - 1) }],
  clue: (probe, hidden) => compassTowards(probe.at, hidden),
  finds: (probe, hidden) => sameCell(probe.at, hidden),
  describe: (clue) => (clue ? compassWords(clue) : "right here"),
  sameClue: (a, b) => a === b,
  probes: (size) => allCells(size).map((at) => ({ at })),
};
