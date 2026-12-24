import { describe, expect, it } from "vitest";
import { answerText, mark } from "@/lib/wombats/answer";
import { equation } from "@/lib/wombats/author";
import { frameWorldsOf, makeProblem } from "@/lib/wombats/generate";
import { RUNGS, rungOfLevel } from "@/lib/wombats/ladder";
import { evaluate, readAnswer, shown } from "@/lib/wombats/numbers";
import { ORACLES } from "@/lib/wombats/oracles";
import { integrate, rk4Until } from "@/lib/wombats/oracles/numeric";
import { GENERATORS, readyLevels } from "@/lib/wombats/registry";
import { solveChain } from "@/lib/wombats/solve";
import { forReader } from "@/lib/wombats/tidy";
import type { Problem } from "@/lib/wombats/types";
import { DEFAULT_WORDS } from "@/lib/wombats/words";

/*
 * The High School and University engine: the functions the steps are written
 * in, standard form, simultaneous equations, the one rounding rule, and the
 * oracles that check every science answer a second way.
 */

const SCIENCE = GENERATORS.filter((g) => g.level === "high" || g.level === "university");

describe("the steps' notation", () => {
  it("reads trig in degrees, inverse trig back to degrees, logs, exponentials and hyperbolics", () => {
    expect(evaluate("sin(30°)")).toBeCloseTo(0.5, 12);
    expect(evaluate("tan⁻¹(1)")).toBeCloseTo(45, 12);
    expect(evaluate("ln(e^2)")).toBeCloseTo(2, 12);
    expect(evaluate("log(1000)")).toBeCloseTo(3, 12);
    expect(evaluate("cosh(0) + sinh(0)")).toBe(1);
    expect(evaluate("erf(0) + erfc(0)")).toBeCloseTo(1, 6);
  });

  it("multiplies what sits side by side and reads named variables", () => {
    expect(evaluate("2π")).toBeCloseTo(2 * Math.PI, 12);
    expect(evaluate("3x^2 − 2x", { x: 2 })).toBe(8);
    expect(evaluate("80e^(-0.05x)", { x: 0 })).toBe(80);
  });

  it("shows and reads standard form for the very small and the very large", () => {
    expect(shown(0.000015)).toBe("1.5 × 10⁻⁵");
    expect(shown(300000000)).toBe("3 × 10⁸");
    expect(shown(0.0123)).toBe("0.0123");
    for (const typed of ["1.5e-5", "1.5x10^-5", "1.5×10^-5"]) expect(readAnswer(typed, "decimal")).toBeCloseTo(1.5e-5, 18);
    // The working is shown with superscript powers; the walk reads it back the same way.
    expect(evaluate("7832 × 3.3 × 10⁻³")).toBeCloseTo(25.8456, 9);
    expect(evaluate("sin⁻¹(0.5) + 3²")).toBeCloseTo(39, 9);
  });

  it("rounds every number a step prints one way: two decimals, or three significant figures below one", () => {
    expect(forReader(33.9768)).toBe(33.98);
    expect(forReader(0.0015347)).toBe(0.00153);
    expect(forReader(-0.5)).toBe(-0.5);
  });
});

describe("simultaneous equations", () => {
  it("solves two equations in two unknowns together", () => {
    const eqs = [
      equation("3a + 5c = 61", ["a", "c"], (v) => 3 * v.a + 5 * v.c - 61),
      equation("a + c = 15", ["a", "c"], (v) => v.a + v.c - 15),
    ];
    const solved = solveChain(eqs, {}, new Set(["a", "c"]));
    expect(solved.values.a).toBeCloseTo(7, 9);
    expect(solved.values.c).toBeCloseTo(8, 9);
    expect(solved.ambiguous).toEqual([]);
  });

  it("flags a system with two answers in range", () => {
    const eqs = [
      equation("xy = 12", ["x", "y"], (v) => v.x * v.y - 12),
      equation("x + y = 7", ["x", "y"], (v) => v.x + v.y - 7),
    ];
    expect(solveChain(eqs, {}, new Set(["x", "y"])).ambiguous.length).toBeGreaterThan(0);
  });
});

describe("the oracles' tools", () => {
  it("integrate and step an ODE to known answers", () => {
    expect(integrate((x) => x * x, 0, 3)).toBeCloseTo(9, 9);
    // Newton cooling from 90 °C in 20 °C air with k = 0.1 per minute: 55 °C at t = ln 2 ÷ 0.1.
    const t = rk4Until((_, [T]) => [-0.1 * (T - 20)], [90], ([T]) => T - 55, 60);
    expect(t).toBeCloseTo(Math.log(2) / 0.1, 2);
  });
});

/** A few problems per frame, enough to catch a broken oracle in the unit run; check:wombats does thousands. */
function sample(seeds: number): Problem[] {
  return SCIENCE.flatMap((g) =>
    g.frames.flatMap((frame) => {
      const worlds = frameWorldsOf(g, frame);
      return Array.from({ length: seeds }, (_, i) => makeProblem({ seed: `unit-${i}`, generator: g.id, frame, world: worlds[i % worlds.length], words: DEFAULT_WORDS }));
    }),
  );
}

describe("High School and University problems", () => {
  const problems = sample(2);

  it("every generator has an oracle, and the oracle agrees", () => {
    for (const g of SCIENCE) expect(ORACLES[g.id], g.id).toBeTypeOf("function");
    for (const p of problems) {
      const verdict = ORACLES[p.generator](p);
      if (typeof verdict === "object" && "choice" in verdict) {
        expect(p.answer.kind === "choice" && verdict.choice === p.answer.correct, p.generator).toBe(true);
        continue;
      }
      const value = typeof verdict === "number" ? verdict : verdict.value;
      const share = typeof verdict === "number" ? 1e-3 : (verdict.share ?? 1e-3);
      expect(Math.abs(value - p.asked.value), `${p.generator} (${p.frame})`).toBeLessThanOrEqual(share * Math.max(Math.abs(p.asked.value), 1e-12));
    }
  });

  it("mark their own answers right", () => {
    for (const p of problems) {
      const typed = p.answer.kind === "choice" ? String(p.answer.correct) : p.answer.form === "money" ? answerText(p.answer) : shown(p.answer.value);
      expect(mark(p, typed).kind, `${p.generator}: ${typed}`).toBe("right");
    }
  });
});

describe("choosing the level", () => {
  it("offers all four levels and climbs the whole ladder", () => {
    expect(readyLevels()).toEqual(["primary", "middle", "high", "university"]);
    expect(RUNGS[RUNGS.length - 1].level).toBe("university");
    expect(RUNGS[rungOfLevel("high")].level).toBe("high");
  });
});
