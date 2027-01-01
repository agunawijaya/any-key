import { describe, expect, it } from "vitest";
import { finishDaily, isDailyPractice, startDaily, type DailyLog } from "@/lib/stickler/daily";
import { dailyStart } from "@/lib/stickler/modes";
import type { Rules } from "@/lib/stickler/rules";
import { dailyShareText, shareHeading } from "@/lib/stickler/share";

const rules: Rules = { rows: [22], minTake: 1, maxTake: 3, first: 0 };
const KEY = "2026-10-07";

describe("Stickler's Daily log", () => {
  it("counts the first game from its first move, as a loss if it is never finished", () => {
    const started = startDaily({}, KEY);
    expect(started[KEY]).toEqual({ won: false, share: "", open: true });
    expect(isDailyPractice(started, KEY)).toBe(true);
  });

  it("does not reopen a day that already has an entry", () => {
    const log: DailyLog = { [KEY]: { won: true, share: "x" } };
    expect(startDaily(log, KEY)).toBe(log);
  });

  it("settles the open entry with the real result", () => {
    const done = finishDaily(startDaily({}, KEY), KEY, false, { won: true, share: "card" });
    expect(done[KEY]).toEqual({ won: true, share: "card" });
  });

  it("leaves the log alone for practice games and for days already settled", () => {
    const open = startDaily({}, KEY);
    expect(finishDaily(open, KEY, true, { won: true, share: "card" })).toBe(open);
    const settled: DailyLog = { [KEY]: { won: false, share: "a" } };
    expect(finishDaily(settled, KEY, false, { won: true, share: "b" })).toBe(settled);
  });

  it("treats saves from before the mark as settled: a missing field is not open", () => {
    const old: DailyLog = { [KEY]: { won: true, share: "old" } };
    expect(isDailyPractice(old, KEY)).toBe(true);
    expect(old[KEY].open).toBeUndefined();
  });
});

describe("Stickler's share text", () => {
  const input = { number: 280, rules, moves: ["best" as const], won: true, hints: 0 };

  it("keeps the Daily heading", () => {
    expect(dailyShareText(input).split("\n")[0]).toBe("Stickler Daily #280");
    expect(shareHeading(280)).toBe("Stickler Daily #280");
  });

  it("calls a practice game practice, without the Daily number", () => {
    const first = dailyShareText({ ...input, practice: true }).split("\n")[0];
    expect(first).toBe("Stickler Practice");
    expect(first).not.toContain("280");
  });
});

describe("opening the Daily", () => {
  it("reads the date it is given, so a menu left open past midnight deals the new day", () => {
    const before = dailyStart(new Date(2026, 9, 7, 23, 59));
    const after = dailyStart(new Date(2026, 9, 8, 0, 1));
    expect(before.daily).toEqual({ key: "2026-10-07", number: 280 });
    expect(after.daily).toEqual({ key: "2026-10-08", number: 281 });
    expect(after.title).toBe("Daily #281");
  });
});
