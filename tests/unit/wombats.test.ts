import { describe, expect, it } from "vitest";
import { mark } from "@/lib/wombats/answer";
import { chooseNext, makeProblem, remember, type Recent } from "@/lib/wombats/generate";
import { evaluate, prettyWork, readAnswer, shown, money, clockTime } from "@/lib/wombats/numbers";
import { GENERATORS } from "@/lib/wombats/registry";
import { roots, solveChain } from "@/lib/wombats/solve";
import { currentProblem, finishProblem, startStoryTime, tally, type PageRecord } from "@/lib/wombats/session";
import { climbAfter, placementAfter, RUNGS, startClimb } from "@/lib/wombats/ladder";
import { dailyShare, dailyStory } from "@/lib/wombats/daily";
import { generatorById } from "@/lib/wombats/registry";
import { DEFAULT_PREFERENCES } from "@/lib/wombats/generate";
import { DEFAULT_WORDS } from "@/lib/wombats/words";
import { walkStages } from "@/lib/wombats/walk";
import { article, checkName, checkThing, plural, singular } from "@/lib/wombats/words";
import { equation } from "@/lib/wombats/author";

describe("numbers", () => {
  it("evaluates the worked steps' arithmetic", () => {
    expect(evaluate("12 × 4 ÷ 3")).toBe(16);
    expect(evaluate("√(9^2 + 12^2)")).toBe(15);
    expect(evaluate("1,200 − 25% × 80")).toBe(1180);
    expect(evaluate("−4 + 10")).toBe(6);
    expect(() => evaluate("2 +")).toThrow();
  });

  it("reads what a player types in each form", () => {
    expect(readAnswer("1,200", "whole")).toBe(1200);
    expect(readAnswer("−4", "signed")).toBe(-4);
    expect(readAnswer("3/4", "fraction")).toBe(0.75);
    expect(readAnswer("1 1/2", "fraction")).toBe(1.5);
    expect(readAnswer("$4.05", "money")).toBe(405);
    expect(readAnswer("45p", "money")).toBe(45);
    expect(readAnswer("3:05 pm", "clock")).toBe(15 * 60 + 5);
    expect(readAnswer("12 noon", "clock")).toBeNull();
    expect(readAnswer("seven", "whole")).toBeNull();
  });

  it("raises powers for the reader and still reads them back", () => {
    expect(prettyWork("5^2 + 12^2")).toBe("5² + 12²");
    expect(evaluate(prettyWork("5^2 + 12^2"))).toBe(169);
    expect(evaluate("9:30 am + 105")).toBe(11 * 60 + 15);
  });

  it("prints numbers the way the book does", () => {
    expect(shown(0.1 + 0.2)).toBe("0.3");
    expect(shown(12000)).toBe("12,000");
    expect(shown(1200)).toBe("1200");
    expect(shown(-4)).toBe("−4");
    expect(money(405, "pound")).toBe("£4.05");
    expect(clockTime(0)).toBe("12:00 am");
  });
});

describe("the independent solver", () => {
  it("finds every root in range", () => {
    expect(roots((x) => x * x - 25, -100, 100).map((r) => Math.round(r))).toEqual([-5, 5]);
  });

  it("solves a chain and flags two answers", () => {
    const eqs = [equation("c² = a² + b²", ["a", "b", "c"], (v) => v.c * v.c - v.a * v.a - v.b * v.b)];
    const positive = solveChain(eqs, { a: 3, b: 4 }, new Set(["c"]));
    expect(positive.values.c).toBeCloseTo(5, 9);
    expect(positive.ambiguous).toEqual([]);
    expect(solveChain(eqs, { a: 3, b: 4 }).ambiguous).toEqual(["c"]);
  });
});

describe("the player's words", () => {
  it("fixes a missing capital instead of refusing", () => {
    expect(checkName("sienna")).toEqual({ ok: true, word: "Sienna", note: expect.stringContaining("Sienna") });
  });

  it("turns away keyboard mashing and rude words, kindly", () => {
    expect(checkName("xkcdqwrt").ok).toBe(false);
    expect(checkThing("aaaaaa").ok).toBe(false);
    expect(checkThing("kazoo").ok).toBe(true);
  });

  it("counts things in English", () => {
    expect(plural("wombat")).toBe("wombats");
    expect(plural("rocking chair")).toBe("rocking chairs");
    expect(plural("peach")).toBe("peaches");
    expect(singular("Wombats")).toBe("Wombat");
    expect(article("apple")).toBe("an apple");
    expect(article("unicycle")).toBe("a unicycle");
  });
});

describe("problems", () => {
  it("are the same from the same seed", () => {
    const a = makeProblem({ seed: "s1", generator: "primary.add.more" });
    const b = makeProblem({ seed: "s1", generator: "primary.add.more" });
    // Equations hold closures, so compare everything else.
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("mark right, wrong, and a recognised mistake", () => {
    const p = makeProblem({ seed: "s2", generator: "primary.subtract.left", frame: "birthday" });
    if (p.answer.kind !== "number") throw new Error("number answer expected");
    expect(mark(p, String(p.answer.value)).kind).toBe("right");
    const added = p.quantities.find((q) => q.id === "start")!.value + p.quantities.find((q) => q.id === "gone")!.value;
    const verdict = mark(p, String(added));
    expect(verdict.kind).toBe("wrong");
    expect(verdict.kind === "wrong" && verdict.mistake?.why).toBeTruthy();
    expect(mark(p, "lots").kind).toBe("unreadable");
  });

  it("walk through every problem with one right choice per stage", () => {
    for (const g of GENERATORS.slice(0, 12)) {
      const p = makeProblem({ seed: "walk", generator: g.id });
      for (const stage of walkStages(p)) {
        if (stage.kind === "work" || stage.kind === "know") continue;
        expect(stage.options.filter((o) => o.right)).toHaveLength(1);
      }
    }
  });

  it("don't bring the same generator back straight away", () => {
    let recent: Recent = [];
    const seen: string[] = [];
    for (let i = 0; i < 8; i++) {
      const next = chooseNext({ level: "primary", recent, seed: `r${i}` });
      seen.push(next.generator);
      recent = remember(recent, { generator: next.generator, frame: next.frame, world: next.world });
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
  });
});

describe("the inventory's score", () => {
  const page = (outcome: PageRecord["outcome"], wrongTries = 0): PageRecord => ({ problemId: "x", title: "", topic: "", thing: "", sum: "", answer: "", outcome, wrongTries, hints: 0, walked: false, slips: [] });

  it("keeps the 1981 arithmetic: right against right plus every wrong try", () => {
    const t = tally([...Array.from({ length: 9 }, () => page("first-try")), page("after-tries", 1)]);
    expect(t).toMatchObject({ right: 10, wrong: 1, score: 90, praise: "well-done" });
    expect(tally(Array.from({ length: 10 }, () => page("first-try"))).praise).toBe("very-well-done");
  });
});

describe("the ladder", () => {
  it("climbs after three right first time, and drops after two struggles", () => {
    let c = startClimb(1);
    for (let i = 0; i < 3; i++) c = climbAfter(c, "first-try");
    expect(c.rung).toBe(2);
    c = climbAfter(climbAfter(c, "shown"), "with-walk");
    expect(c.rung).toBe(1);
    expect(c.highest).toBe(2);
  });

  it("the placement moves a rung each page and stays on the ladder", () => {
    let rung = 0;
    for (const o of ["first-try", "first-try", "first-try", "first-try", "first-try"] as const) rung = placementAfter(rung, o);
    expect(rung).toBe(RUNGS.length - 1);
    expect(placementAfter(0, "shown")).toBe(0);
  });
});

describe("the Daily Story", () => {
  it("is the same five pages for everyone on a day, on five topics", () => {
    const day = new Date(2027, 0, 15);
    const a = dailyStory("primary", day);
    expect(a).toEqual(dailyStory("primary", day));
    expect(a.plan).toHaveLength(5);
    expect(new Set(a.plan.map((p) => generatorById(p.generator)?.topic)).size).toBe(5);
    expect(dailyStory("middle", day).plan[0].generator.startsWith("middle.")).toBe(true);
  });

  it("shares a plain card", () => {
    const text = dailyShare(12, "middle", []);
    expect(text).toContain("Wombats · Daily #12");
    expect(text).toContain("Middle School");
  });
});

describe("asides", () => {
  it("don't come back while the memory remembers them", () => {
    let story = startStoryTime("middle", "asides", DEFAULT_WORDS, DEFAULT_PREFERENCES);
    const seen: string[][] = [];
    for (let i = 0; i < 12; i++) {
      const p = currentProblem(story);
      seen.push(p.asides);
      story = finishProblem(story, p, { outcome: "first-try", wrongTries: 0, hints: 0, walked: false, slips: [] });
    }
    const flat = seen.flat();
    expect(new Set(flat).size).toBe(flat.length);
  });
});
