import { describe, expect, it } from "vitest";
import { fire } from "@/lib/hold-the-hill/battle";
import { commanderView } from "@/lib/hold-the-hill/commander";
import { dailyHill, dailyResult, dailyShare, openDailyHill, shotMarks, type DailyResult } from "@/lib/hold-the-hill/daily";

/* The Daily Hill: the same battle for everyone on a given day, and the text they share. */

const day = (n: number) => new Date(2026, 11, 21 + n, 12);

describe("the Daily Hill", () => {
  it("numbers days from 2026-12-21 and keys them by the local date", () => {
    expect(dailyHill(day(0))).toMatchObject({ key: "2026-12-21", number: 1 });
    expect(dailyHill(day(9))).toMatchObject({ key: "2026-12-30", number: 10 });
  });

  it("is the same for everyone on a day and different the next", () => {
    expect(dailyHill(new Date(2026, 11, 25, 1))).toEqual(dailyHill(new Date(2026, 11, 25, 23)));
    expect(dailyHill(day(1)).seed).not.toBe(dailyHill(day(0)).seed);
  });

  it("rotates the commander by day and varies the wind on even days", () => {
    const week = Array.from({ length: 6 }, (_, i) => dailyHill(day(i)));
    expect(week.map((hill) => hill.commander)).toEqual(["cautious", "methodical", "aggressive", "cautious", "methodical", "aggressive"]);
    expect(week.map((hill) => hill.wind)).toEqual([
      { kind: "varying", level: 8 },
      { kind: "fixed" },
      { kind: "varying", level: 8 },
      { kind: "fixed" },
      { kind: "varying", level: 8 },
      { kind: "fixed" },
    ]);
  });

  it("puts the player on the left and lets them fire first", () => {
    const hill = dailyHill(day(3));
    expect(hill.firstSide).toBe(0);
    expect(openDailyHill(hill).battle.turn).toBe(0);
  });

  it("opens the same battle and the same opponent every time", () => {
    const hill = dailyHill(day(2));
    const a = openDailyHill(hill);
    const b = openDailyHill(hill);
    expect(a.battle).toEqual(b.battle);
    const view = commanderView(a.battle, 1);
    expect(a.commander(view)).toEqual(b.commander(view));
  });
});

describe("the share text", () => {
  const result = (over: Partial<DailyResult> = {}): DailyResult => ({ number: 3, won: true, menLeft: 63, marks: ["short", "long", "near", "long", "hit"], ...over });

  it("reads like the other games' cards", () => {
    expect(dailyShare(result())).toBe("Hold the Hill · Daily Hill #3\nWon in 5 shots · 63 men left\n🟦🟧🟨🟧🟩");
  });

  it("says a single shot in the singular and a loss as a loss", () => {
    expect(dailyShare(result({ marks: ["hit"], menLeft: 98 }))).toContain("Won in 1 shot · 98 men left");
    expect(dailyShare(result({ won: false, menLeft: 40, marks: ["short", "short"] }))).toContain("Lost after 2 shots · 40 men left");
  });

  it("leaves the grid out when the player never fired", () => {
    expect(dailyShare(result({ marks: [], won: false }))).toBe("Hold the Hill · Daily Hill #3\nLost after 0 shots · 63 men left");
  });
});

describe("marks from a played battle", () => {
  it("has one mark per player shot and a hit at the end of a won battle", () => {
    const hill = dailyHill(day(1));
    const { battle: opened, random, commander } = openDailyHill(hill);
    let battle = opened;
    while (!battle.outcome) {
      const side = battle.turn;
      battle = fire(battle, random, side === 1 ? commander(commanderView(battle, 1)) : commander({ ...commanderView(battle, 0), side: 0 }));
    }
    const marks = shotMarks(battle, 0);
    expect(marks).toHaveLength(battle.shots.filter((shot) => shot.side === 0).length);
    const summary = dailyResult(hill, battle);
    expect(summary.won).toBe(battle.outcome.winner === 0);
    if (battle.outcome.how === "direct-hit" && battle.outcome.winner === 0) expect(marks[marks.length - 1]).toBe("hit");
  });
});
