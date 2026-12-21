import { describe, expect, it } from "vitest";
import { kitRandom, single } from "@/lib/hold-the-hill/basic";
import { startBattle } from "@/lib/hold-the-hill/battle";
import { RULES_1982 } from "@/lib/hold-the-hill/rules";
import { RULES_CLASSIC } from "@/lib/hold-the-hill/session";

/* The two optional additions to startBattle: a wind scale and a starting strength per side. */

describe("the wind scale", () => {
  it("changes nothing when it is left out or undefined", () => {
    const plain = startBattle(kitRandom("s"), RULES_CLASSIC, { kind: "varying", level: 9 }, 0);
    const undefinedScale = startBattle(kitRandom("s"), RULES_CLASSIC, { kind: "varying", level: 9, scale: undefined }, 0);
    expect(undefinedScale).toEqual(plain);
  });

  it("draws the same field and uses the same number of random draws, scaled or not", () => {
    const plainRandom = kitRandom("t");
    const scaledRandom = kitRandom("t");
    const plain = startBattle(plainRandom, RULES_CLASSIC, { kind: "varying", level: 6 }, 0);
    const scaled = startBattle(scaledRandom, RULES_CLASSIC, { kind: "varying", level: 6, scale: 0.6 }, 0);
    expect(scaled.field).toEqual(plain.field);
    expect(scaledRandom.state()).toBe(plainRandom.state());
  });

  it("scales the base wind the battle redraws around", () => {
    const plain = startBattle(kitRandom("u"), RULES_CLASSIC, { kind: "fixed" }, 0);
    const scaled = startBattle(kitRandom("u"), RULES_CLASSIC, { kind: "fixed", scale: 0.4 }, 0);
    expect(scaled.baseWind).toBe(single(plain.baseWind * 0.4));
    expect(Math.abs(scaled.wind)).toBeLessThanOrEqual(Math.max(1, Math.abs(plain.wind)));
  });

  it("leaves the 1982 rules' battles bit for bit as they were", () => {
    const a = startBattle(kitRandom("v"), RULES_1982, { kind: "varying", level: 10 }, 1);
    const b = startBattle(kitRandom("v"), RULES_1982, { kind: "varying", level: 10 }, 1, [0, 0], undefined);
    expect(b).toEqual(a);
  });
});

describe("the starting strength", () => {
  it("opens each company at its own strength, less the man who deserts before the first shot", () => {
    const battle = startBattle(kitRandom("w"), RULES_CLASSIC, { kind: "fixed" }, 0, [0, 0], [60, 90]);
    expect(battle.men).toEqual([59, 89]);
    expect(battle.deserted).toEqual([1, 1]);
  });

  it("defaults to the rules' full strength", () => {
    expect(startBattle(kitRandom("w"), RULES_CLASSIC, { kind: "fixed" }, 0).men).toEqual([100, 100]);
  });
});
