import { describe, expect, it } from "vitest";
import { kitRandom } from "@/lib/hold-the-hill/basic";
import { startBattle, type Battle, type Outcome, type ShotRecord, type Side } from "@/lib/hold-the-hill/battle";
import { battleAwards, commanderBeaten, dailyAwards, warAwards, type AwardId, type BattleMode } from "@/lib/hold-the-hill/awards";
import { startWar, type War } from "@/lib/hold-the-hill/longWar";
import { RULES_CLASSIC } from "@/lib/hold-the-hill/session";

/*
 * Each award from the smallest battle that earns it, and from near-identical
 * battles that must not. Battles are an opening with shots and an ending written
 * in by hand; the awards only read what a finished battle records.
 */

const start = (): Battle => startBattle(kitRandom("awards"), RULES_CLASSIC, { kind: "fixed" }, 0);

type ShotSpec = { side: Side; wind?: number; top?: number; misfire?: boolean; end?: ShotRecord["end"] };

function shot({ side, wind = 10, top = 120, misfire = false, end }: ShotSpec): ShotRecord {
  return {
    side,
    angle: 60,
    speed: 100,
    wind,
    menBefore: [90, 90],
    menAfter: [89, 89],
    steps: [
      { t: 0.3, x: 60, y: 20 },
      { t: 6, x: 150, y: top },
    ],
    end: end ?? { kind: "direct-hit", x: 250, y: 15 },
    misfire,
  };
}

function finished(shots: ShotRecord[], outcome: Outcome, men: [number, number] = [70, 60]): Battle {
  return { ...start(), shots, men, outcome };
}

const hit = (winner: Side, how: Outcome["how"] = "direct-hit"): Outcome => ({ winner, loser: winner === 0 ? 1 : 0, how });
const earned = (battle: Battle, humans: Side[] = [0], mode: BattleMode = "classic"): AwardId[] => battleAwards({ battle, humans, mode });

describe("one-shell", () => {
  it("goes to a human who won with their first and only shot", () => {
    expect(earned(finished([shot({ side: 0 })], hit(0)))).toContain("one-shell");
  });
  it("not when they needed a second shot, or when the computer won", () => {
    expect(earned(finished([shot({ side: 0 }), shot({ side: 1 }), shot({ side: 0 })], hit(0)))).not.toContain("one-shell");
    expect(earned(finished([shot({ side: 1 })], hit(1)))).not.toContain("one-shell");
  });
  it("not when the other side's own shell won it", () => {
    const own = shot({ side: 1, end: { kind: "own-base", x: 250, y: 15 } });
    expect(earned(finished([own], { winner: 0, loser: 1, how: "own-base" }))).not.toContain("one-shell");
  });
});

describe("close-enough", () => {
  const near = shot({ side: 0, end: { kind: "miss", x: 252, y: 15, crater: null, nearMiss: { distance: 2, killed: 45, decisive: true } } });
  it("goes to a human who broke the other company with a near miss", () => {
    expect(earned(finished([near], hit(0, "near-miss")))).toContain("close-enough");
  });
  it("not for a direct hit, or when the computer did the breaking", () => {
    expect(earned(finished([shot({ side: 0 })], hit(0)))).not.toContain("close-enough");
    expect(earned(finished([near], hit(1, "near-miss")))).not.toContain("close-enough");
  });
});

describe("full-camp", () => {
  it("needs 80 men left in the winner's camp", () => {
    expect(earned(finished([shot({ side: 0 })], hit(0), [80, 50]))).toContain("full-camp");
    expect(earned(finished([shot({ side: 0 })], hit(0), [79, 50]))).not.toContain("full-camp");
  });
  it("is the winner's camp, and a human's", () => {
    expect(earned(finished([shot({ side: 1 })], hit(1), [50, 95]))).not.toContain("full-camp");
    expect(earned(finished([shot({ side: 1 })], hit(1), [50, 95]), [0, 1])).toContain("full-camp");
  });
});

describe("into-the-wind", () => {
  it("needs the winning shot fired in a wind of 30 or more, either way", () => {
    expect(earned(finished([shot({ side: 0, wind: 30 })], hit(0)))).toContain("into-the-wind");
    expect(earned(finished([shot({ side: 0, wind: -42 })], hit(0)))).toContain("into-the-wind");
    expect(earned(finished([shot({ side: 0, wind: 29 })], hit(0)))).not.toContain("into-the-wind");
  });
  it("reads the last shot, not an earlier gale", () => {
    expect(earned(finished([shot({ side: 0, wind: 45 }), shot({ side: 1 }), shot({ side: 0, wind: 5 })], hit(0)))).not.toContain("into-the-wind");
  });
  it("is not earned by losing", () => {
    expect(earned(finished([shot({ side: 1, wind: 40 })], hit(1)))).not.toContain("into-the-wind");
  });
});

describe("over-the-top", () => {
  it("needs a direct hit with a shell that rose above height 200", () => {
    expect(earned(finished([shot({ side: 0, top: 201 })], hit(0)))).toContain("over-the-top");
    expect(earned(finished([shot({ side: 0, top: 200 })], hit(0)))).not.toContain("over-the-top");
  });
  it("is for a direct hit only", () => {
    const near = shot({ side: 0, top: 260, end: { kind: "miss", x: 252, y: 15, crater: null, nearMiss: { distance: 2, killed: 45, decisive: true } } });
    expect(earned(finished([near], hit(0, "near-miss")))).not.toContain("over-the-top");
  });
});

describe("nineteen-eighty-two", () => {
  it("goes to any battle in 1982 mode that ended with a winner", () => {
    expect(earned(finished([shot({ side: 0 })], hit(0)), [0], "1982")).toContain("nineteen-eighty-two");
  });
  it("not in other modes, and not for a battle still on", () => {
    expect(earned(finished([shot({ side: 0 })], hit(0)), [0], "classic")).not.toContain("nineteen-eighty-two");
    expect(earned({ ...start(), shots: [], outcome: null }, [0], "1982")).toEqual([]);
  });
});

describe("own-goal", () => {
  const own = (side: Side, misfire = false) => shot({ side, misfire, end: { kind: "own-base", x: 50, y: 15 } });
  it("goes to a human whose shell came down on their own gun", () => {
    expect(earned(finished([own(0)], { winner: 1, loser: 0, how: "own-base" }))).toContain("own-goal");
  });
  it("not for the computer's own goal, nor for a misfire", () => {
    expect(earned(finished([own(1)], { winner: 0, loser: 1, how: "own-base" }))).not.toContain("own-goal");
    expect(earned(finished([own(0, true)], { winner: 1, loser: 0, how: "misfire" }))).not.toContain("own-goal");
  });
});

describe("misfire", () => {
  const weak = shot({ side: 0, misfire: true, end: { kind: "own-base", x: 50, y: 15 } });
  it("goes to a human who fired with five men or fewer", () => {
    expect(earned(finished([weak], { winner: 1, loser: 0, how: "misfire" }))).toContain("misfire");
  });
  it("not when only the computer's gun misfired", () => {
    const theirs = shot({ side: 1, misfire: true, end: { kind: "own-base", x: 250, y: 15 } });
    expect(earned(finished([theirs], { winner: 0, loser: 1, how: "misfire" }))).not.toContain("misfire");
  });
});

describe("a human on both guns", () => {
  it("earns what either side earned", () => {
    expect(earned(finished([shot({ side: 1 })], hit(1)), [0, 1])).toContain("one-shell");
  });
});

describe("three-commanders", () => {
  it("collects beaten commanders and is earned with the third", () => {
    const first = commanderBeaten([], "cautious");
    expect(first).toEqual({ beaten: ["cautious"], earned: false });
    const again = commanderBeaten(first.beaten, "cautious");
    expect(again.beaten).toEqual(["cautious"]);
    const third = commanderBeaten(commanderBeaten(first.beaten, "aggressive").beaten, "methodical");
    expect(third.earned).toBe(true);
    expect(third.beaten).toEqual(["cautious", "aggressive", "methodical"]);
  });
  it("leaves the set it was given alone", () => {
    const set = ["cautious"] as const;
    commanderBeaten(set, "aggressive");
    expect(set).toEqual(["cautious"]);
  });
});

describe("war-won and unbroken", () => {
  const result = (winner: Side) => ({ season: "spring" as const, winner, how: "direct-hit" as const, casualties: [10, 10] as [number, number], deserted: [3, 3] as [number, number], shots: [3, 3] as [number, number] });
  const over = (winners: Side[]): War => ({ ...startWar("w"), fought: winners.length, results: winners.map(result), end: { reason: "campaign-complete" } });

  it("a won war earns war-won", () => {
    expect(warAwards(over([0, 0, 1, 0, 0, 1, 0, 1, 0]))).toEqual(["war-won"]);
  });
  it("a war won with no battle lost also earns unbroken", () => {
    expect(warAwards(over([0, 0, 0, 0, 0, 0, 0, 0, 0]))).toEqual(["war-won", "unbroken"]);
  });
  it("a lost war, a war in progress and a broken opponent", () => {
    expect(warAwards(over([1, 1, 1, 1, 1, 0, 0, 0, 0]))).toEqual([]);
    expect(warAwards(startWar("w"))).toEqual([]);
    const brokenOpponent: War = { ...over([0, 0, 0]), end: { reason: "company-broken", broken: 1 } };
    expect(warAwards(brokenOpponent)).toEqual(["war-won", "unbroken"]);
  });
});

describe("daily-hill", () => {
  it("comes with the seventh daily win", () => {
    expect(dailyAwards(6)).toEqual([]);
    expect(dailyAwards(7)).toEqual(["daily-hill"]);
    expect(dailyAwards(20)).toEqual(["daily-hill"]);
  });
});
