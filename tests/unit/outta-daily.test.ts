import { describe, expect, it } from "vitest";
import { dailyFor, dailyTag, dailyTitle, shareText, withDailyRun, type DailyEntry } from "@/lib/outta/daily";
import { Game } from "@/lib/outta/engine";
import { earnedBy, earnedMidRun, earnedOnEscape } from "@/lib/outta/keycaps";

const today = dailyFor(new Date(2026, 9, 7, 12));
const freshGame = () => new Game(today.settings, today.seed);
const none = { chainBest: 0, popped: false };

describe("the Daily's first try is the run that started", () => {
  it("books a started run as left, with its share text saying so", () => {
    const g = freshGame();
    g.t = 12.34;
    const entries = withDailyRun({}, today, g);
    expect(entries[today.key]).toMatchObject({ won: false, left: true, time: 12.34 });
    expect(entries[today.key].share).toContain(`Daily #${today.number}`);
    expect(entries[today.key].share).toContain("left at 12.3 s");
  });

  it("replaces the unfinished entry when the same run ends", () => {
    const g = freshGame();
    const started = withDailyRun({}, today, g);
    g.state = "won";
    g.t = 20;
    const finished = withDailyRun(started, today, g)[today.key];
    expect(finished.left).toBeUndefined();
    expect(finished).toMatchObject({ won: true, time: 20 });
  });

  it("never replaces a finished entry, including one from an old save", () => {
    const old: DailyEntry = { won: true, time: 30, share: "old share" };
    const entries = { [today.key]: old };
    expect(withDailyRun(entries, today, freshGame())).toBe(entries);
  });

  it("keeps other days as they were", () => {
    const other: DailyEntry = { won: true, time: 9, share: "x" };
    const entries = withDailyRun({ "2026-01-01": other }, today, freshGame());
    expect(entries["2026-01-01"]).toBe(other);
  });

  it("calls every later run practice, in the title and in the share text", () => {
    expect(dailyTag(today, false)).toBe(`Daily #${today.number}`);
    expect(dailyTag(today, true)).toBe("Practice");
    expect(dailyTitle(today, true)).toBe("Daily Escape · Practice");
    expect(dailyTitle(today, false)).toBe(`Daily Escape #${today.number}`);
    const g = freshGame();
    g.state = "lost";
    expect(shareText(today, g, true).split("\n")[0]).toBe("Outta Here · Practice");
    expect(shareText(today, g).split("\n")[0]).toBe(`Outta Here · Daily #${today.number}`);
  });
});

describe("keycaps are awarded when their condition is met", () => {
  it("names each mid-run keycap as soon as the game shows it, without a finished run", () => {
    const g = freshGame();
    expect(earnedMidRun(g, none)).toEqual([]);
    g.dives = 1;
    g.tunnels = 2;
    g.rushes = 1;
    g.stoneBroken = 1;
    g.copycatPops = 1;
    g.collected = ["E", "S", "C", "A", "P", "E"];
    expect(earnedMidRun(g, { chainBest: 15, popped: true }).sort()).toEqual(
      ["chain-reaction", "copy-that", "not-set-in-stone", "pop", "rush-hour", "spelled-it", "under-keys", "wraparound"].sort(),
    );
    expect(g.state).toBe("playing");
  });

  it("keeps the clean-escape keycaps for a run that was won", () => {
    const g = new Game({ ...today.settings, id: "hard" }, 3);
    expect(earnedOnEscape(g)).toEqual([]);
    g.state = "won";
    expect(earnedOnEscape(g)).toEqual(["no-hesitation", "untouched"]);
    g.hits = 1;
    expect(earnedOnEscape(g)).toEqual(["no-hesitation"]);
  });

  it("earnedBy is both lists together", () => {
    const g = freshGame();
    g.dives = 1;
    g.state = "won";
    expect(earnedBy(g, none)).toEqual(["under-keys", "no-hesitation"]);
  });
});
