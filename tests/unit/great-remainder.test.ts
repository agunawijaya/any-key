import { describe, expect, it } from "vitest";
import { boomerangAnswer, checkDial, formulaSteps } from "@/lib/great-remainder/boomerang";
import { DUEL_RULES, solverCardsFor } from "@/lib/great-remainder/duel";
import { readGears, CORRECTING } from "@/lib/great-remainder/liar";
import { answer1978, Original1978, THINKING_LOOP } from "@/lib/great-remainder/original";
import { dailyRiddle, riddleSolutions } from "@/lib/great-remainder/riddle";

describe("the 1978 program, golden", () => {
  it("thinks with an empty loop of 1500", () => {
    const program = new Original1978();
    for (const r of ["1", "3", "3"]) program.submit(r);
    const said = program.take();
    expect(THINKING_LOOP).toBe(1500);
    expect(said).toContainEqual({ kind: "thinking", loops: 1500 });
    expect(said).toContainEqual({ kind: "answer", value: 73, subtractions: 1 });
  });

  it("turns 105 into 0, and leaves a sum of exactly 105 alone", () => {
    expect(answer1978(0, 0, 0).value).toBe(0);
    expect(answer1978(0, 5, 0).value).toBe(105);
  });

  it("accepts impossible remainders, and blames the player for saying no", () => {
    const program = new Original1978();
    for (const r of ["5", "9", "11"]) program.submit(r);
    expect(program.current?.impossible).toBe(true);
    program.submit("NO");
    expect(program.take()).toContainEqual({ kind: "blamed" });
  });

  it("gives negative answers for negative remainders", () => {
    expect(answer1978(-1, -1, -1).value).toBe(-106);
  });

  it("understands upper-case YES and NO only", () => {
    const program = new Original1978();
    for (const r of ["0", "0", "1"]) program.submit(r);
    program.take();
    for (const reply of ["yes", "Yes", "Y", "no"]) {
      program.submit(reply);
      expect(program.take()).toEqual([{ kind: "confused", reply }]);
    }
    program.submit("YES");
    expect(program.take()).toContainEqual({ kind: "delighted" });
  });
});

describe("the tricks", () => {
  it("Boomerang names 73 from 1, 3, 3 by 70 + 63 + 45 = 178", () => {
    expect(boomerangAnswer([1, 3, 3])).toBe(73);
    expect(formulaSteps([1, 3, 3])).toEqual({ parts: [70, 63, 45], sum: 178, cycles: 1, result: 73 });
  });

  it("the dials refuse remainders division can't leave", () => {
    expect(checkDial(2, 3)).toEqual({ ok: true });
    expect(checkDial(3, 3)).toEqual({ ok: false, reason: "too-big", divisor: 3 });
  });

  it("the Liar's Gear names the liar", () => {
    // 73 by 3, 5, 7, 11, 13 is 1, 3, 3, 7, 8; the 7-gear says 5 instead of 3.
    expect(readGears([1, 3, 5, 7, 8], CORRECTING)).toMatchObject({ kind: "caught", gear: 2, number: 73 });
  });

  it("the Mind Duel solver needs five cards at Grand Master", () => {
    expect(solverCardsFor(DUEL_RULES.grand, 777)).toBeLessThanOrEqual(5);
  });

  it("pins the first Daily Riddle", () => {
    const riddle = dailyRiddle(new Date(2026, 11, 7, 12));
    expect(riddle.number).toBe(1);
    expect(riddleSolutions(riddle)).toEqual([riddle.answer]);
    expect({ divisors: riddle.divisors, remainders: riddle.remainders, min: riddle.min, max: riddle.max, answer: riddle.answer }).toEqual({
      divisors: [3, 4, 5],
      remainders: [2, 2, 1],
      min: 120,
      max: 179,
      answer: 146,
    });
  });
});
