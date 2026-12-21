import { nextFirstSide, type Outcome, type Side } from "./battle";

/*
 * A Classic game is one battle, or the best of three or five. The model only
 * counts: it knows who won each battle and who fires first in the next one.
 */

export type SeriesLength = 1 | 3 | 5;

export type Series = {
  length: SeriesLength;
  wins: [number, number];
  outcomes: Outcome[];
};

export const startSeries = (length: SeriesLength): Series => ({ length, wins: [0, 0], outcomes: [] });

/** Battles a side must win to take the series: 1 of 1, 2 of 3, 3 of 5. */
export const winsNeeded = (length: SeriesLength): number => Math.ceil(length / 2);

/** The side that has won enough battles, or null while it is still open. */
export function seriesWinner(series: Series): Side | null {
  const needed = winsNeeded(series.length);
  if (series.wins[0] >= needed) return 0;
  if (series.wins[1] >= needed) return 1;
  return null;
}

/** A decided series takes no more battles; the record is returned untouched. */
export function recordBattle(series: Series, outcome: Outcome): Series {
  if (seriesWinner(series) !== null) return series;
  const wins: [number, number] = [series.wins[0], series.wins[1]];
  wins[outcome.winner] += 1;
  return { ...series, wins, outcomes: [...series.outcomes, outcome] };
}

/** The opener (the coin toss) fires the first battle; after that the previous battle decides. */
export function firstSideOfNextBattle(series: Series, opener: Side): Side {
  const last = series.outcomes[series.outcomes.length - 1];
  return last ? nextFirstSide(last) : opener;
}
