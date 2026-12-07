import { describe, expect, it } from "vitest";
import { usedKnownEcho } from "@/lib/flipwire/awards";
import { type Circuit, flipsOf, layerFor } from "@/lib/flipwire/circuit";
import { dailyWiringFor } from "@/lib/flipwire/daily";
import { press, reset, startMachine, undo } from "@/lib/flipwire/machine";
import { newPuzzle, partnerMap, pressOriginal, readEntry, resetLine } from "@/lib/flipwire/original";
import { dailyShare } from "@/lib/flipwire/share";
import { par, solve } from "@/lib/flipwire/solver";
import { classicCircuit } from "@/lib/flipwire/wiring";

/** Three switches and a ghost: 1 lights 2, 2 lights the ghost, 3 lights 1; 1 pressed twice lights 3 instead. */
const tiny: Circuit = {
  id: "tiny",
  name: "tiny",
  shape: "row",
  switches: [
    { x: 0, y: 0, label: "1" },
    { x: 1, y: 0, label: "2" },
    { x: 2, y: 0, label: "3" },
    { x: 3, y: 0, label: "4", ghost: true },
  ],
  links: [
    { from: 0, to: 1, layer: "main", shown: false },
    { from: 1, to: 3, layer: "main", shown: false },
    { from: 2, to: 0, layer: "main", shown: false },
    { from: 0, to: 2, layer: "echo", shown: false },
  ],
  start: [],
};

describe("Flipwire engine", () => {
  it("a press flips its own lamp and its partners; a repeat uses the echo", () => {
    expect(flipsOf(tiny, 0, "main")).toEqual([0, 1]);
    expect(layerFor(tiny, 0, 0)).toBe("echo");
    expect(layerFor(tiny, 1, 1)).toBe("main");
    let m = press(startMachine(tiny), 0);
    m = press(m, 0);
    expect(m.lamps.slice(0, 3)).toEqual([false, true, true]);
    expect(m.log.map((e) => (e.kind === "press" ? e.layer : "reset"))).toEqual(["main", "echo"]);
    expect(usedKnownEcho(m)).toBe(false);
  });

  it("undo and reset follow the mode's rules", () => {
    const m = press(press(startMachine(tiny), 1), 2);
    expect(undo(m, { refundPress: false }).presses).toBe(2);
    expect(undo(m, { refundPress: true }).presses).toBe(1);
    expect(reset(m, { keepCount: true }).presses).toBe(2);
    expect(reset(m, { keepCount: false }).lamps.every((l) => !l)).toBe(true);
  });

  it("the solver finds the fewest presses, echo included", () => {
    const plan = solve(tiny, [false, false, false, false]);
    expect(plan?.presses.length).toBe(par(tiny));
    let m = startMachine(tiny);
    for (const s of plan!.presses) m = press(m, s);
    expect(m.lamps.slice(0, 3)).toEqual([true, true, true]);
  });

  it("Classic boards and Dailies are the same for the same seed and day", () => {
    expect(classicCircuit("x")).toEqual(classicCircuit("x"));
    expect(dailyWiringFor(new Date(2026, 11, 7)).number).toBe(1);
    expect(dailyShare(7, 9, 8, true)).toBe("Flipwire · Daily Wiring #7\n💡💡💡💡💡💡💡💡💡💡 in 9 presses (par 8) · ghost found 👻");
  });
});

describe("Flipwire's 1970s program", () => {
  const q = Math.fround(0.5);
  it("matches GW-BASIC's partner maps", () => {
    expect(partnerMap(q).first.slice(1)).toEqual([0, 2, 9, 7, 2, 0, 3, 7, 3, 8]);
    expect(partnerMap(q).second.slice(1)).toEqual([0, 7, 4, 6, 7, 5, 2, 8, 1, 8]);
  });

  it("keeps its quirks: the self-wired loop, the hidden slot, the count through a reset", () => {
    const lit = pressOriginal(newPuzzle(q), 2).game;
    expect(lit.slots[2]).toBe("O");
    expect(pressOriginal(lit, 1).game.slots[0]).toBe("O");
    const back = resetLine(pressOriginal(lit, 1).game);
    expect(back.count).toBe(2);
    expect(pressOriginal(back, 1).second).toBe(true);
    expect(readEntry(-3).kind).toBe("subscript");
  });
});
