/*
 * Three stand-in players for the Lifeline checks, none of them perfect (the
 * solver is the perfect one). A pit plays the same way for the same steps,
 * so each player chooses at random between the steps its rule finds equally
 * good: many games of one pit stand for many different people playing it.
 *
 * - The sensible player heads for where the rope will be when it can get
 *   there in time, by any safe path that still makes it, never steps onto a
 *   danger tile, and tucks in next to a rabbit when it can't make progress.
 * - The risk-taker plays the same way, but while it still wears the hat it
 *   will cut across a danger tile (one only one rabbit threatens) when that
 *   meets the rope two or more turns sooner.
 * - The careless player steps straight towards wherever the rope is now,
 *   avoiding only the tiles that would catch it this turn.
 */

import type { Rng } from "@/lib/kit/rng";
import { type Cell, kingDistance, same } from "./geometry";
import { footprints, isDanger, type LifelineState, movesOf, ropeCell, safeMoves } from "./lifeline";

export type LifelinePlayer = (state: LifelineState, rng: Rng) => Cell;

/** Beyond the footprints: a step that reaches none of the rope's next spots in time counts as meeting it this late. */
const OUT_OF_SIGHT = 5;

/** The rope's next spots, each with how many more steps you'd have to get there after this one. */
function ropeSpots(state: LifelineState): { at: Cell; stepsAfter: number }[] {
  const spots = [ropeCell(state), ...footprints(state, 3)].map((at, k) => ({ at, stepsAfter: k }));
  return state.rescuer.ropeUp ? spots.slice(1) : spots;
}

/** How many turns from now a step to `c` could meet the rope, at the earliest spot it still reaches in time. */
export function meetingTurn(state: LifelineState, c: Cell) {
  return ropeSpots(state).find((s) => kingDistance(c, s.at) <= s.stepsAfter)?.stepsAfter ?? OUT_OF_SIGHT;
}

const closestTo = (cells: Cell[], target: Cell) => {
  const best = Math.min(...cells.map((c) => kingDistance(c, target)));
  return cells.filter((c) => kingDistance(c, target) === best);
};

/** How many rabbits could land on a cell next: a hat survives one of them, never two. */
const threats = (state: LifelineState, c: Cell) => state.rabbits.filter((r) => isDanger({ board: state.board, rabbits: [r] }, c)).length;

/** Boxed in: the steps the fewest rabbits threaten, where the hat (if it is still on) can take the one landing. */
const leastThreatened = (state: LifelineState) => {
  const moves = movesOf(state);
  const fewest = Math.min(...moves.map((c) => threats(state, c)));
  return moves.filter((c) => threats(state, c) === fewest);
};

export const sensiblePlayer: LifelinePlayer = (state, rng) => {
  const safe = safeMoves(state);
  if (!safe.length) return rng.pick(leastThreatened(state));
  const rope = ropeCell(state);
  if (!state.rescuer.ropeUp && safe.some((c) => same(c, rope))) return rope;
  const soonest = Math.min(...safe.map((c) => meetingTurn(state, c)));
  if (soonest < OUT_OF_SIGHT) return rng.pick(safe.filter((c) => meetingTurn(state, c) === soonest));
  // Too far to meet the rope at any spot it can see: walk to where it is heading, or tuck in by a rabbit.
  const heading = ropeSpots(state).at(-1)!.at;
  const nearer = safe.filter((c) => kingDistance(c, heading) < kingDistance(state.player, heading));
  if (nearer.length) return rng.pick(closestTo(nearer, heading));
  const tucked = safe.filter((c) => state.rabbits.some((r) => kingDistance(r.at, c) === 1));
  return rng.pick(closestTo(tucked.length ? tucked : safe, heading));
};

export const riskTaker: LifelinePlayer = (state, rng) => {
  if (state.hat) {
    const safe = safeMoves(state);
    const risky = movesOf(state).filter((c) => threats(state, c) === 1);
    const safeBest = safe.length ? Math.min(...safe.map((c) => meetingTurn(state, c))) : Infinity;
    const riskyBest = risky.length ? Math.min(...risky.map((c) => meetingTurn(state, c))) : Infinity;
    if (riskyBest + 2 <= safeBest) return rng.pick(risky.filter((c) => meetingTurn(state, c) === riskyBest));
  }
  return sensiblePlayer(state, rng);
};

export const carelessPlayer: LifelinePlayer = (state, rng) => {
  const safe = safeMoves(state);
  return rng.pick(closestTo(safe.length ? safe : movesOf(state), ropeCell(state)));
};
