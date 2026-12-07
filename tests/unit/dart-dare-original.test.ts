import { describe, expect, it } from "vitest";
import { branchFor, Bullseye1978, pointsFor, readName, readNumber, type Happening } from "@/lib/dart-dare/original";

/*
 * Golden tests for 1978 mode: each pins one behaviour read from BULLSEYE.BAS.
 * The dice are scripted where the result matters.
 */

/** Dice that play back the given numbers, then fail loudly. */
function script(...values: number[]) {
  let i = 0;
  return () => {
    if (i >= values.length) throw new Error(`the script ran out after ${values.length} rolls`);
    return values[i++];
  };
}

function play(dice: () => number, inputs: string[]) {
  const machine = new Bullseye1978(dice);
  const out: Happening[] = [...machine.start()];
  for (const input of inputs) out.push(...machine.submit(input));
  return { machine, out };
}

const thrown = (out: Happening[]) => out.filter((h) => h.kind === "thrown");

describe("1978 mode", () => {
  it("sends throw 3 to the fast odds: the lost underarm", () => {
    expect(branchFor(1)).toBe(200);
    expect(branchFor(2)).toBe(210);
    expect(branchFor(3)).toBe(200);
    const { out, machine } = play(script(0.7), ["1", "ANA", "3"]);
    expect(thrown(out)[0]).toMatchObject({ branch: 200, points: 40 });
    expect(machine.secrets.lostThrow).toBe(1);
  });

  it("never scores 10 on the fast odds", () => {
    for (let u = 0; u < 1; u += 0.001) expect(pointsFor(200, u)).not.toBe(10);
    expect(pointsFor(200, 0.5)).toBe(20);
    expect(pointsFor(200, 0.49)).toBe(0);
  });

  it("accepts 0 and a blank answer, and throws them fast", () => {
    const { out, machine } = play(script(0.6, 0.2), ["1", "ANA", "0", ""]);
    expect(thrown(out).map((h) => h.kind === "thrown" && [h.typed, h.branch, h.points])).toEqual([
      [0, 200, 30],
      [0, 200, 0],
    ]);
    expect(machine.secrets.zero).toBe(true);
  });

  it("refuses only below 0 or above 3, and asks again on anything that isn't a number", () => {
    const { out } = play(script(), ["1", "ANA", "-1", "3.5", "two"]);
    expect(out.filter((h) => h.kind === "refused")).toHaveLength(2);
    expect(out.filter((h) => h.kind === "redo")).toHaveLength(1);
    expect(thrown(out)).toHaveLength(0);
  });

  it("reads numbers and names the way INPUT does", () => {
    expect(readNumber(" 2 ")).toBe(2);
    expect(readNumber("")).toBe(0);
    expect(readNumber("1e0")).toBe(1);
    expect(readNumber("2x")).toBeNull();
    expect(readName("  Rina, the great")).toEqual({ name: "Rina", extra: true });
  });

  it("finishes the round before looking for winners, and announces everyone over 200", () => {
    const { machine, out } = play(script(0.7, 0.7), ["2", "ANA", "BO"]);
    machine.scores = [180, 170];
    const end = [...machine.submit("1"), ...machine.submit("1")];
    expect(out.some((h) => h.kind === "round")).toBe(true);
    const winners = end.find((h) => h.kind === "winners");
    expect(winners).toMatchObject({ winners: [
        { seat: 0, name: "ANA", score: 220 },
        { seat: 1, name: "BO", score: 210 },
      ], overflow: false });
  });

  it("overflows the winners' list at the eleventh, then names them all", () => {
    const names = Array.from({ length: 11 }, (_, i) => `P${i}`);
    const { machine } = play(() => 0.999, ["11", ...names]);
    let out: Happening[] = [];
    while (machine.phase === "throw") out = machine.submit("1");
    expect(out.some((h) => h.kind === "subscript" && h.line === 310)).toBe(true);
    expect(out.find((h) => h.kind === "winners")).toMatchObject({ overflow: true });
  });

  it("stops at the twenty-first name", () => {
    const names = Array.from({ length: 21 }, (_, i) => `P${i}`);
    const { machine, out } = play(script(), ["25", ...names]);
    expect(out.filter((h) => h.kind === "askName")).toHaveLength(21);
    expect(out.at(-2)).toEqual({ kind: "subscript", line: 130 });
    expect(machine.phase).toBe("stopped");
  });

  it("loops for ever with no players, until Ctrl+C", () => {
    const { machine } = play(script(), ["0"]);
    expect(machine.phase).toBe("endless");
    machine.tick();
    expect(machine.round).toBe(2);
    expect(machine.interrupt()).toEqual([{ kind: "break", line: 150 }, { kind: "ready" }]);
  });

  it("plays the same game every time it starts", () => {
    const first = new Bullseye1978();
    const second = new Bullseye1978();
    const run = (m: Bullseye1978) => {
      m.start();
      m.submit("1");
      m.submit("ANA");
      return Array.from({ length: 6 }, () => m.submit("1").find((h) => h.kind === "thrown"));
    };
    expect(run(first)).toEqual(run(second));
  });
});
