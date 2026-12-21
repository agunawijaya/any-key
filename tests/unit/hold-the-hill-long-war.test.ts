import { describe, expect, it } from "vitest";
import { fire, startBattle, type Battle, type Outcome, type Side } from "@/lib/hold-the-hill/battle";
import { kitRandom, single } from "@/lib/hold-the-hill/basic";
import { commanderById, commanderView } from "@/lib/hold-the-hill/commander";
import { RULES_CLASSIC } from "@/lib/hold-the-hill/session";
import {
  afterDirectHit,
  currentBattle,
  openBattle,
  recordWarBattle,
  seasonOf,
  seasonSummaries,
  startWar,
  warOver,
  warTotals,
  warWinner,
  TOTAL_BATTLES,
  type War,
} from "@/lib/hold-the-hill/longWar";

/*
 * The Long War as plain data: its seasons, how strength carries, when it ends and
 * that a saved war resumes exactly. Finished battles for the bookkeeping tests are
 * the opening of a real battle with the end written in by hand.
 */

function finished(war: War, outcome: Outcome, men: [number, number], casualties: [number, number] = [0, 0]): Battle {
  const { battle } = openBattle(war);
  return { ...battle, men, casualties, deserted: [3, 3], outcome };
}

const hit = (winner: Side, how: Outcome["how"] = "direct-hit"): Outcome => ({ winner, loser: winner === 0 ? 1 : 0, how });

describe("seasons", () => {
  it("opens in spring against the cautious commander with a gentle, varying wind", () => {
    const war = startWar("war");
    expect(seasonOf(war)).toBe("spring");
    expect(currentBattle(war)).toMatchObject({ index: 0, opponent: "cautious", wind: { kind: "varying", level: 6, scale: 0.6 }, men: [101, 101], firstSide: 0 });
  });

  it("moves to summer after three battles and to autumn after six", () => {
    const base = startWar("war");
    expect(currentBattle({ ...base, fought: 3 })).toMatchObject({ season: "summer", opponent: "methodical", wind: { kind: "fixed", scale: 0.4 } });
    expect(currentBattle({ ...base, fought: 6 })).toMatchObject({ season: "autumn", opponent: "aggressive", wind: { kind: "varying", level: 14, scale: 1 } });
    expect(seasonOf({ ...base, fought: 8 })).toBe("autumn");
  });
});

describe("opening a battle", () => {
  it("brings each company at its carried strength less the opening desertion", () => {
    const war = { ...startWar("war"), men: [70, 45] as [number, number] };
    expect(openBattle(war).battle.men).toEqual([69, 44]);
  });

  it("scales the season's wind", () => {
    const raw = startBattle(kitRandom("scale/battle/0"), RULES_CLASSIC, { kind: "varying", level: 6 }, 0);
    expect(openBattle(startWar("scale")).battle.baseWind).toBe(single(raw.baseWind * 0.6));
  });

  it("gives the same battle from the same war, however it was saved", () => {
    const war = startWar("same");
    const revived: War = JSON.parse(JSON.stringify(war));
    expect(openBattle(revived).battle).toEqual(openBattle(war).battle);
    const aim = commanderView(openBattle(war).battle, 1);
    expect(openBattle(revived).commander(aim)).toEqual(openBattle(war).commander(aim));
  });

  it("gives a different battle for the next battle number", () => {
    const war = startWar("diff");
    expect(openBattle({ ...war, fought: 1 }).battle.field.bases).not.toEqual(openBattle(war).battle.field.bases);
  });
});

describe("a direct hit on a gun", () => {
  it("costs the crew of four and a quarter of those left", () => {
    expect(afterDirectHit(100)).toBe(72);
    expect(afterDirectHit(70)).toBe(50);
    expect(afterDirectHit(4)).toBe(0);
    expect(afterDirectHit(2)).toBe(0);
  });
});

describe("carrying strength", () => {
  it("keeps the winner's men and adds five volunteers, and hits the loser's company", () => {
    const war = startWar("carry");
    const next = recordWarBattle(war, finished(war, hit(0), [60, 70], [10, 130]));
    expect(next.men).toEqual([65, 50]);
    expect(next.fought).toBe(1);
  });

  it("counts only the men the loser really lost", () => {
    const war = startWar("loss");
    const next = recordWarBattle(war, finished(war, hit(0), [60, 70], [10, 130]));
    expect(next.results[0].casualties).toEqual([10, 80]);
  });

  it("lets a company broken by a near miss keep its survivors", () => {
    const war = { ...startWar("near"), fought: 2 };
    const next = recordWarBattle(war, finished(war, hit(0, "near-miss"), [90, 8], [5, 120]));
    expect(next.results[0].casualties).toEqual([5, 112]);
    expect(next.men[1]).toBe(8 + 25);
  });

  it("treats shelling your own gun or a misfire as a direct hit on yourself", () => {
    const war = startWar("own");
    const own = recordWarBattle(war, finished(war, { winner: 1, loser: 0, how: "own-base" }, [60, 70]));
    const misfired = recordWarBattle(war, finished(war, { winner: 1, loser: 0, how: "misfire" }, [60, 70]));
    expect(own.men).toEqual([afterDirectHit(60), 75]);
    expect(misfired.men).toEqual(own.men);
  });

  it("never rises above 101", () => {
    const war = startWar("cap");
    expect(recordWarBattle(war, finished(war, hit(0), [99, 70])).men[0]).toBe(101);
  });

  it("opens the loser's next battle, or the winner's after a near-miss kill", () => {
    const war = startWar("first");
    expect(recordWarBattle(war, finished(war, hit(0), [60, 70])).firstSide).toBe(1);
    expect(recordWarBattle(war, finished(war, hit(0, "near-miss"), [60, 8])).firstSide).toBe(0);
  });

  it("reinforces both companies by 25 at the start of each season, up to 101", () => {
    const war = { ...startWar("season"), fought: 2, men: [70, 60] as [number, number] };
    const next = recordWarBattle(war, finished(war, hit(0), [90, 40]));
    expect(next.fought).toBe(3);
    expect(next.men).toEqual([101, afterDirectHit(40) + 25]);
  });

  it("does not reinforce between battles of one season", () => {
    const war = startWar("mid");
    expect(recordWarBattle(war, finished(war, hit(1), [50, 80])).men[1]).toBe(85);
  });
});

describe("the end of the war", () => {
  it("breaks a company that would start a battle with fewer than 12 men, and that side loses", () => {
    const war = startWar("broken");
    const broken = recordWarBattle(war, finished(war, hit(0, "near-miss"), [80, 9]));
    expect(broken.end).toEqual({ reason: "company-broken", broken: 1 });
    expect(warOver(broken)).toBe(true);
    expect(warWinner(broken)).toBe(0);
    expect(recordWarBattle(war, finished(war, hit(0, "near-miss"), [80, 12])).end).toBeNull();
  });

  it("is saved by a new season's reinforcements", () => {
    const war = { ...startWar("saved"), fought: 2 };
    const next = recordWarBattle(war, finished(war, hit(0, "near-miss"), [80, 9]));
    expect(next.end).toBeNull();
    expect(next.men[1]).toBe(34);
  });

  it("holds the company that is weaker responsible if both are broken", () => {
    const war = { ...startWar("both"), fought: 0 };
    const next = recordWarBattle(war, finished(war, hit(0, "near-miss"), [10, 9]));
    expect(next.end).toEqual({ reason: "company-broken", broken: 1 });
  });

  it("ends after the ninth battle on battles won", () => {
    let war = startWar("nine");
    for (const winner of [0, 0, 0, 0, 0, 1, 1, 1, 1] as Side[]) war = recordWarBattle(war, finished(war, hit(winner), [90, 90]));
    expect(war.end).toEqual({ reason: "campaign-complete" });
    expect(warWinner(war)).toBe(0);
  });

  it("goes to the opponent when it has won more battles", () => {
    let war = startWar("nine");
    for (const winner of [1, 1, 1, 1, 1, 0, 0, 0, 0] as Side[]) war = recordWarBattle(war, finished(war, hit(winner), [90, 90]));
    expect(warWinner(war)).toBe(1);
  });

  it("breaks a tie on battles by fewer casualties, and calls a full tie a draw", () => {
    const result = (winner: Side, casualties: [number, number]) => ({ season: "autumn" as const, winner, how: "direct-hit" as const, casualties, deserted: [3, 3] as [number, number], shots: [4, 4] as [number, number] });
    const level = { ...startWar("tie"), fought: 9, end: { reason: "campaign-complete" as const } };
    const evenWins = [result(0, [30, 0]), result(1, [0, 40])];
    expect(warWinner({ ...level, results: evenWins })).toBe(0);
    expect(warWinner({ ...level, results: [result(0, [50, 0]), result(1, [0, 40])] })).toBe(1);
    expect(warWinner({ ...level, results: [result(0, [40, 0]), result(1, [0, 40])] })).toBe("draw");
  });

  it("is undecided while it goes on, and ignores battles after the end or unfinished ones", () => {
    const war = startWar("open");
    expect(warWinner(war)).toBeNull();
    expect(recordWarBattle(war, openBattle(war).battle)).toBe(war);
    const over = recordWarBattle(war, finished(war, hit(0, "near-miss"), [80, 9]));
    expect(recordWarBattle(over, finished(over, hit(1), [50, 50]))).toBe(over);
  });
});

describe("running totals", () => {
  it("add up battles won, casualties, deserters and shots, per side and per season", () => {
    let war = startWar("totals");
    war = recordWarBattle(war, finished(war, hit(0), [60, 70], [10, 130]));
    war = recordWarBattle(war, finished(war, hit(1), [50, 80], [120, 7]));
    const [mine, theirs] = warTotals(war);
    expect(mine).toEqual({ battlesWon: 1, casualties: 10 + (120 - afterDirectHit(50)), deserters: 6, shots: 0 });
    expect(theirs.battlesWon).toBe(1);
    expect(seasonSummaries(war)).toHaveLength(1);
    expect(seasonSummaries(war)[0]).toMatchObject({ season: "spring", battles: 2 });
  });
});

/** The player's gun is worked by a methodical commander, the opponent's by the season's own. */
function fightNext(war: War): War {
  const { battle: opened, random, commander } = openBattle(war);
  const player = commanderById("methodical", kitRandom(`${war.seed}/player/${war.fought}`));
  let battle = opened;
  while (!battle.outcome) battle = fire(battle, random, (battle.turn === 0 ? player : commander)(commanderView(battle, battle.turn)));
  return recordWarBattle(war, battle);
}

function playWar(from: War, stopAfter = TOTAL_BATTLES): War {
  let war = from;
  while (!warOver(war) && war.fought < stopAfter) war = fightNext(war);
  return war;
}

describe("a whole war", () => {
  it("runs to an end with strength inside its limits and a winner", () => {
    const war = playWar(startWar("campaign"));
    expect(warOver(war)).toBe(true);
    expect(war.fought).toBeLessThanOrEqual(TOTAL_BATTLES);
    expect(war.men.every((men) => men >= 0 && men <= 101)).toBe(true);
    expect(warWinner(war)).not.toBeNull();
    const [mine, theirs] = warTotals(war);
    expect(mine.battlesWon + theirs.battlesWon).toBe(war.results.length);
  });

  it("resumes identically from a saved copy taken between battles", () => {
    const straight = playWar(startWar("resume"));
    const saved = JSON.parse(JSON.stringify(playWar(startWar("resume"), 2))) as War;
    expect(playWar(saved)).toEqual(straight);
  });
});
