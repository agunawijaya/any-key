import { describe, expect, it } from "vitest";
import { duelAwards, recordAwards, timedAwards } from "@/lib/pane-and-simple/awards";
import { dailyShare, dailyWindow } from "@/lib/pane-and-simple/daily";
import { Duel, DUEL_GOAL } from "@/lib/pane-and-simple/duel";
import { Puzzle, starsFor } from "@/lib/pane-and-simple/puzzle";
import { dailyPlan, isMixed, PUZZLES, puzzlePlan, solves } from "@/lib/pane-and-simple/puzzles";
import { createRival } from "@/lib/pane-and-simple/rival";
import type { News } from "@/lib/pane-and-simple/round";
import { ahead, at, COLS, hueOf, stepsTo, turn, type Pane } from "@/lib/pane-and-simple/table";
import { advise, BOUQUET, CHANCES, Timed } from "@/lib/pane-and-simple/timed";

const TICK = 1 / 60;
const all = Array.from({ length: PUZZLES }, (_, i) => i + 1);

/** Plays the way the menu does, for at most `seconds`. */
function playOn(round: Timed, seconds: number) {
  for (let t = 0; t < seconds && !round.over; t += TICK) {
    const lean = advise(round);
    if (lean) round.lean(lean);
    round.update(TICK);
  }
}

describe("the table", () => {
  it("turns the marble the way the keys look", () => {
    expect(turn([1, 0], "/")).toEqual([0, -1]);
    expect(turn([1, 0], "\\")).toEqual([0, 1]);
    for (const lean of ["/", "\\"] as const) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) expect(turn(turn(d, lean), lean)).toEqual([...d]);
  });

  it("turns straight back at the rail", () => {
    expect(ahead({ c: COLS - 1, r: 4, d: [1, 0] })).toEqual({ c: COLS - 2, r: 4, d: [-1, 0] });
  });

  it("finds a cell round a corner", () => {
    const pane: Pane = { c: 5, r: 5, lean: "/", look: 0, knocks: 0 };
    expect(stepsTo({ c: 2, r: 5, d: [1, 0] }, new Map([[at(pane), pane]]), { c: 5, r: 2 })).toBe(6);
  });

  it("mixes the last two colours, and only when they differ", () => {
    expect(hueOf([])).toBeNull();
    expect(hueOf(["red"])).toBe("red");
    expect(hueOf(["blue", "yellow"])).toBe("green");
    expect(hueOf(["yellow", "blue"])).toBe("green");
    expect(hueOf(["red", "blue", "blue"])).toBe("blue");
  });
});

describe("Classic and Endless", () => {
  it("stands the pane in the cell ahead and leaves it there", () => {
    const round = new Timed("classic", "steady", "stand");
    const next = ahead(round.marble);
    round.lean("/");
    round.update(0.28);
    expect(round.panes.get(at(next))?.lean).toBe("/");
    expect(round.marble.d).toEqual([0, -1]);
  });

  it("swings a standing pane round instead of standing a second", () => {
    const round = new Timed("classic", "steady", "swing");
    round.lean("/");
    round.update(0.28);
    // Up, back off the rail, and into the same pane from above.
    while (round.steps < 11) round.update(0.05);
    const size = round.panes.size;
    round.lean("\\");
    round.update(0.3);
    expect(round.panes.size).toBeGreaterThanOrEqual(size);
    expect(round.panes.size).toBeLessThanOrEqual(size + 1);
  });

  it("ends Classic after five flowers, lit or lost", () => {
    const idle = new Timed("classic", "wild", "idle");
    while (!idle.over) idle.update(TICK);
    expect(idle.missed + idle.lit).toBe(BOUQUET);
    const played = new Timed("classic", "calm", "played");
    playOn(played, 400);
    expect(played.over).toBe(true);
    expect(played.lit).toBeGreaterThan(2);
  });

  it("pays more for a flower reached by way of more glass", () => {
    const round = new Timed("classic", "calm", "pays");
    expect(round.multiplier).toBe(1);
    round.lean("/");
    round.update(0.4);
    expect(round.multiplier).toBe(2);
  });

  it("breaks glass on the third knock in Endless, and never in Classic", () => {
    const endless = new Timed("endless", "steady", "breaks");
    playOn(endless, 400);
    expect(endless.broken).toBeGreaterThan(0);
    expect([...endless.panes.values()].every((p) => p.knocks < 3)).toBe(true);
    expect(endless.missed).toBe(CHANCES);
    const classic = new Timed("classic", "steady", "keeps");
    playOn(classic, 200);
    expect(classic.broken).toBe(0);
  });

  it("runs slower while time is held, until the breath is spent", () => {
    const round = new Timed("classic", "calm", "slow");
    round.setSlow(true);
    round.update(1);
    expect(round.seconds).toBeCloseTo(0.38);
    for (let i = 0; i < 60; i++) round.update(0.1);
    expect(round.breath).toBeLessThan(0.05);
  });

  it("plays the same game from the same seed", () => {
    const [a, b] = [0, 1].map(() => {
      const round = new Timed("endless", "steady", "same");
      playOn(round, 60);
      return [round.score, round.steps, round.panes.size];
    });
    expect(a).toEqual(b);
  });
});

describe("the puzzles", () => {
  it("all have an answer, and none solves itself", () => {
    for (const n of all) {
      const plan = puzzlePlan(n);
      expect(solves(plan, plan.answer), `puzzle ${n}`).toBe(true);
      expect(solves(plan, []), `puzzle ${n} empty`).toBe(false);
    }
  });

  it("mix colours in the last chapter and not before", () => {
    for (const n of all) {
      const { flowers } = puzzlePlan(n);
      expect(flowers.some((f) => f.hue), `puzzle ${n}`).toBe(n > 20);
      expect(flowers.some((f) => isMixed(f.hue)), `puzzle ${n}`).toBe(n > 30);
    }
  });

  it("come out the same when played as when worked out", () => {
    for (const n of [1, 12, 23, 31, 40]) {
      const plan = puzzlePlan(n);
      const puzzle = new Puzzle(plan, "t");
      for (const pane of plan.answer) {
        if (pane.tint) puzzle.choose(pane.tint);
        puzzle.press(pane);
        if (pane.lean === "\\") puzzle.press(pane);
      }
      puzzle.release();
      for (let i = 0; i < 4000 && !puzzle.over; i++) puzzle.update(0.05);
      expect(puzzle.over, `puzzle ${n}`).toBe(true);
      expect(starsFor(puzzle)).toBe(3);
    }
  });

  it("send the marble back when it gets nowhere, and keep the panes", () => {
    const plan = puzzlePlan(1);
    const puzzle = new Puzzle(plan, "back");
    const news: News["what"][] = [];
    puzzle.listen((n) => news.push(n.what));
    const free = { c: 19, r: plan.start.r === 0 ? 10 : 0 };
    puzzle.press(free);
    puzzle.release();
    for (let i = 0; i < 4000 && !puzzle.waiting; i++) puzzle.update(0.05);
    expect(news).toContain("back");
    expect(puzzle.mine).toHaveLength(1);
    expect(puzzle.marble).toMatchObject({ c: plan.start.c, r: plan.start.r });
  });

  it("can be solved by hints alone, whatever was in the way", () => {
    for (const n of [5, 18, 28, 38]) {
      const plan = puzzlePlan(n);
      const puzzle = new Puzzle(plan, "hints");
      for (const kind of puzzle.kinds) {
        puzzle.choose(kind);
        // The player's glass, spent anywhere at all.
        for (let c = 0; c < COLS && puzzle.spare(kind) > 0; c++) puzzle.press({ c, r: 10 });
      }
      plan.answer.forEach(() => puzzle.hint());
      expect(puzzle.kinds.every((kind) => puzzle.spare(kind) === 0)).toBe(true);
      puzzle.release();
      for (let i = 0; i < 4000 && !puzzle.over && !puzzle.waiting; i++) puzzle.update(0.05);
      expect(puzzle.over, `puzzle ${n}`).toBe(true);
      expect(starsFor(puzzle)).toBe(1);
    }
  });

  it("give everyone the same Daily Window, with an answer, every day of a year", () => {
    expect(dailyWindow(new Date(2026, 11, 31)).number).toBe(1);
    expect(dailyWindow(new Date(2027, 0, 3)).plan).toBe(dailyWindow(new Date(2027, 0, 3, 23)).plan);
    for (let day = 0; day < 365; day++) {
      const plan = dailyPlan(day, day % 7);
      expect(solves(plan, plan.answer)).toBe(true);
    }
  });

  it("share a square for each roll", () => {
    expect(dailyShare(3, { rolls: 3, hints: 0 })).toBe("Pane & Simple · Daily Window #3\nSolved on the 3rd roll\n🟥🟥🟩");
  });
});

describe("the Duel", () => {
  function fight(skills: ["gentle" | "fair" | "sharp", "gentle" | "fair" | "sharp"], seed: string) {
    const duel = new Duel(seed);
    const rivals = [createRival(skills[0], 0, seed), createRival(skills[1], 1, seed)];
    while (!duel.over && duel.seconds < 900) {
      rivals.forEach((r) => r.think(duel, TICK));
      duel.update(TICK);
    }
    return duel;
  }

  it("always finds a winner", () => {
    for (let i = 0; i < 12; i++) {
      const duel = fight(["fair", "fair"], `duel/${i}`);
      expect(duel.over).toBe(true);
      expect(Math.max(...duel.score)).toBeLessThanOrEqual(DUEL_GOAL);
    }
  });

  it("gives the cell to whoever asked first, and takes a pane for it", () => {
    const duel = new Duel("ask");
    expect(duel.lean(0, "/")).toBe(true);
    expect(duel.lean(1, "\\")).toBe(false);
    expect(duel.glass).toEqual([1, 2]);
  });

  it("has a sharp rival that beats a gentle one", () => {
    const wins = Array.from({ length: 20 }, (_, i) => fight(["gentle", "sharp"], `skill/${i}`)).filter((d) => d.winner === 1).length;
    expect(wins).toBeGreaterThan(14);
  });
});

describe("the keycaps", () => {
  it("come from what was done", () => {
    const round = new Timed("classic", "wild", "caps");
    round.lit = BOUQUET;
    expect(timedAwards(round)).toEqual(expect.arrayContaining(["first-bloom", "bouquet", "wild-bouquet"]));
    expect(duelAwards(new Duel("caps"), { against: "sharp", person: true })).toContain("sharp-glazier");
    const puzzles = Object.fromEntries(all.map((n) => [n, { stars: 3, rolls: 1 }]));
    expect(recordAwards({ puzzles, daily: {} })).toEqual(["clear-glass", "first-roll", "cathedral"]);
  });
});
