import { beforeEach, describe, expect, it, vi } from "vitest";
import { localDateKey } from "@/lib/kit/daily";

/*
 * The day's try and the streak are two different things. A Daily uses up the
 * day's try at its first move, but only a Daily played to its end, won or
 * lost, keeps the collection's streak going.
 */

beforeEach(() => localStorage.clear());

const today = localDateKey(new Date());

async function fresh() {
  vi.resetModules();
  const keyring = await import("@/lib/kit/keyring");
  const outta = await import("@/lib/outta/progress");
  const stickler = await import("@/lib/stickler/progress");
  const sticklerDaily = await import("@/lib/stickler/daily");
  const remainder = await import("@/lib/great-remainder/progress");
  const streak = () => keyring.streakOf(keyring.keyringStore.get().dailies).current;
  const finishedToday = () => keyring.keyringStore.get().dailies[today] ?? [];
  return { keyring, outta, stickler, sticklerDaily, remainder, streak, finishedToday };
}

describe("the daily streak counts finished Dailies", () => {
  it("extends the streak when an Outta Here Daily is played to its end", async () => {
    const { outta, streak } = await fresh();
    outta.updateProgress((p) => ({ ...p, daily: { [today]: { won: true, time: 21.4, share: "" } } }));
    expect(streak()).toBe(1);
  });

  it("keeps the day's try but not the streak for a run walked away from", async () => {
    const { outta, streak, finishedToday } = await fresh();
    outta.updateProgress((p) => ({ ...p, daily: { [today]: { won: false, time: 4.2, share: "", left: true } } }));
    expect(outta.getProgress().daily[today]?.left).toBe(true);
    expect(streak()).toBe(0);
    expect(finishedToday()).toEqual([]);
  });

  it("counts the day once the unfinished run does reach its end", async () => {
    const { outta, streak } = await fresh();
    outta.updateProgress((p) => ({ ...p, daily: { [today]: { won: false, time: 4.2, share: "", left: true } } }));
    outta.updateProgress((p) => ({ ...p, daily: { [today]: { won: false, time: 30.1, share: "" } } }));
    expect(streak()).toBe(1);
  });

  it("does not count a Stickler Daily left open after its first move", async () => {
    const { stickler, sticklerDaily, streak } = await fresh();
    stickler.updateProgress((p) => ({ ...p, daily: sticklerDaily.startDaily(p.daily, today) }));
    expect(streak()).toBe(0);
  });

  it("counts a lost Stickler Daily once it is finished, and a replay the same day changes nothing", async () => {
    const { stickler, sticklerDaily, streak, finishedToday } = await fresh();
    stickler.updateProgress((p) => ({ ...p, daily: sticklerDaily.startDaily(p.daily, today) }));
    stickler.updateProgress((p) => ({ ...p, daily: sticklerDaily.finishDaily(p.daily, today, false, { won: false, share: "lost" }) }));
    expect(streak()).toBe(1);

    const practice = sticklerDaily.isDailyPractice(stickler.getProgress().daily, today);
    stickler.updateProgress((p) => ({ ...p, daily: sticklerDaily.startDaily(p.daily, today) }));
    stickler.updateProgress((p) => ({ ...p, daily: sticklerDaily.finishDaily(p.daily, today, practice, { won: true, share: "won" }) }));
    expect(streak()).toBe(1);
    expect(finishedToday()).toEqual(["23mtch"]);
    expect(stickler.getProgress().daily[today]).toMatchObject({ won: false, share: "lost" });
  });

  it("counts a Daily that ended in a loss in games that record only finished ones", async () => {
    const { remainder, streak } = await fresh();
    remainder.updateProgress((p) => remainder.afterRiddle(p, today, { solved: false, tries: 6, share: "" }));
    expect(streak()).toBe(1);
  });
});
