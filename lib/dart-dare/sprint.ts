/*
 * Solo Sprint: reach 200 in as few darts as you can, one step of the ladder
 * at a time. Each step has a par; meet it to climb. The pars come from the
 * simulation in NOTES.md: an average player meets the first one most of the
 * time with any throw, and the last only with nerve (Fast) and some luck.
 */

export const SPRINT_PARS = [12, 11, 10, 9, 8, 7] as const;

export type Medal = "gold" | "silver" | "bronze";

/** Par is bronze, one better is silver, two better is gold. */
export function medalFor(par: number, darts: number): Medal | null {
  if (darts <= par - 2) return "gold";
  if (darts <= par - 1) return "silver";
  if (darts <= par) return "bronze";
  return null;
}

export const MEDAL_NAMES: Record<Medal, string> = { gold: "Gold", silver: "Silver", bronze: "Bronze" };

const RANK: Record<Medal, number> = { bronze: 1, silver: 2, gold: 3 };

export const betterMedal = (a: Medal | null | undefined, b: Medal | null | undefined): Medal | null =>
  !a ? (b ?? null) : !b ? a : RANK[b] > RANK[a] ? b : a;
