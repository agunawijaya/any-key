import { createRng } from "@/lib/kit/rng";
import { neighbours, type Cell } from "./grid";

/*
 * The shy variant. After every third try, each creature still hiding gets
 * one chance in two to slip into a neighbouring cell (diagonals count). The
 * player is told when the chance comes, never whether anything moved, so the
 * solver widens every candidate set by one cell at those moments.
 */

export const SHY_EVERY = 3;

/** True when the creatures get their chance to move after the reading with this index (0-based). */
export const shyStepsAfter = (readingIndex: number) => (readingIndex + 1) % SHY_EVERY === 0;

/** Where one individual is after its chance to move; seeded by the hunt, the reading and the individual, so it replays. */
export function shyStep(cell: Cell, hunt: { seed: string; size: number }, readingIndex: number, individual: number): Cell {
  const rng = createRng(`${hunt.seed}/shy/${readingIndex}/${individual}`);
  if (rng.float() < 0.5) return cell;
  return rng.pick(neighbours(hunt.size, cell));
}
