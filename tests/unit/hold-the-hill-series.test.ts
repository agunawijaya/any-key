import { describe, expect, it } from "vitest";
import type { Outcome } from "@/lib/hold-the-hill/battle";
import { firstSideOfNextBattle, recordBattle, seriesWinner, startSeries, winsNeeded } from "@/lib/hold-the-hill/series";

const won = (winner: 0 | 1, how: Outcome["how"] = "direct-hit"): Outcome => ({ winner, loser: winner === 0 ? 1 : 0, how });

describe("a Classic series", () => {
  it("needs 1, 2 or 3 wins for a series of 1, 3 or 5", () => {
    expect([1, 3, 5].map((length) => winsNeeded(length as 1 | 3 | 5))).toEqual([1, 2, 3]);
  });

  it("is decided by one battle when it is a single battle", () => {
    const series = recordBattle(startSeries(1), won(1));
    expect(seriesWinner(series)).toBe(1);
  });

  it("stays open until a side has two wins in three", () => {
    let series = recordBattle(startSeries(3), won(0));
    expect(seriesWinner(series)).toBeNull();
    series = recordBattle(series, won(1));
    expect(seriesWinner(series)).toBeNull();
    series = recordBattle(series, won(1));
    expect(seriesWinner(series)).toBe(1);
    expect(series.wins).toEqual([1, 2]);
  });

  it("takes three wins in five and records nothing once decided", () => {
    let series = startSeries(5);
    for (const side of [0, 0, 1, 0] as const) series = recordBattle(series, won(side));
    expect(seriesWinner(series)).toBe(0);
    expect(recordBattle(series, won(1))).toBe(series);
  });

  it("does not change the record it was given", () => {
    const before = startSeries(3);
    recordBattle(before, won(0));
    expect(before).toEqual({ length: 3, wins: [0, 0], outcomes: [] });
  });

  it("lets the coin open the first battle, then the loser, or the winner after a near-miss kill", () => {
    const fresh = startSeries(5);
    expect(firstSideOfNextBattle(fresh, 1)).toBe(1);
    expect(firstSideOfNextBattle(recordBattle(fresh, won(0)), 0)).toBe(1);
    expect(firstSideOfNextBattle(recordBattle(fresh, won(0, "near-miss")), 1)).toBe(0);
  });
});
