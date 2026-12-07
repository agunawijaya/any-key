/*
 * The three throws and their chances, as the 1978 program set them. These
 * numbers are the fairness contract: the meter is tuned so a player with
 * average timing meets them, and every venue, mode and daily leaves them be.
 */

export type ThrowStyle = "fast" | "controlled" | "underarm";

export const THROW_STYLES: readonly ThrowStyle[] = ["fast", "controlled", "underarm"];

/** The scoring rings from the centre outwards, then a miss. */
export type Points = 40 | 30 | 20 | 10 | 0;

export const RING_POINTS: readonly Points[] = [40, 30, 20, 10];

/** Chance of each outcome, in hundredths, read off the original's thresholds. */
export type Odds = Record<Points, number>;

export const ORIGINAL_ODDS: Record<ThrowStyle, Odds> = {
  // The fast throw's 20 and 10 thresholds are equal, so it can never land a 10.
  fast: { 40: 35, 30: 10, 20: 5, 10: 0, 0: 50 },
  controlled: { 40: 1, 30: 22, 20: 34, 10: 42, 0: 1 },
  // The thresholds the program wrote for the underarm throw and then never reached.
  underarm: { 40: 5, 30: 20, 20: 30, 10: 40, 0: 5 },
};

export const STYLE_NAMES: Record<ThrowStyle, string> = {
  fast: "Fast",
  controlled: "Controlled",
  underarm: "Underarm",
};

export function averageOf(odds: Odds): number {
  return RING_POINTS.reduce<number>((sum, points) => sum + (points * odds[points]) / 100, 0);
}

/**
 * Running totals from the centre outwards: the share of throws that land at
 * or inside each ring. Index 0 is the gold, index 3 the outer ring.
 */
export function cumulativeFromCentre(odds: Odds): [number, number, number, number] {
  let total = 0;
  return RING_POINTS.map((points) => (total += odds[points] / 100)) as [number, number, number, number];
}
