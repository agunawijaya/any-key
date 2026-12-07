import { describe, expect, it } from "vitest";
import { earnedBy } from "@/lib/dart-dare/awards";
import { clutchView } from "@/lib/dart-dare/clutch";
import { rivalSeat } from "@/lib/dart-dare/daily";
import { recordThrow, startMatch, throwStream, type MatchState, type Seat } from "@/lib/dart-dare/match";
import { calibrate } from "@/lib/dart-dare/meter";
import { medalFor } from "@/lib/dart-dare/sprint";
import { dailyShare } from "@/lib/dart-dare/share";
import { resolveThrow } from "@/lib/dart-dare/throw";
import { createRng } from "@/lib/kit/rng";

const you: Seat = { kind: "human", name: "You", colour: "#123456" };

function playThrough(state: MatchState, darts: [style: "fast" | "controlled" | "underarm", points: 0 | 10 | 20 | 30 | 40][]) {
  return darts.reduce((s, [style, points]) => recordThrow(s, style, points), state);
}

describe("Dart Dare engine", () => {
  it("plays the round out and gives it to the higher score over the line", () => {
    let s = startMatch({ seed: "t", seats: [you, rivalSeat("steady")] });
    s = { ...s, scores: [190, 180] };
    s = recordThrow(s, "fast", 40);
    expect(s.winners).toBeNull();
    s = recordThrow(s, "controlled", 30);
    expect(s.winners).toEqual([0]);
  });

  it("shares a tie over the line", () => {
    let s = startMatch({ seed: "t", seats: [you, rivalSeat("steady")] });
    s = { ...s, scores: [190, 190] };
    s = playThrough(s, [
      ["fast", 20],
      ["controlled", 20],
    ]);
    expect(s.winners).toEqual([0, 1]);
  });

  it("gives each dart its own stream, the same for the same seat and round", () => {
    const a = startMatch({ seed: "d", seats: [you, you] });
    const b = recordThrow(recordThrow(a, "fast", 0), "fast", 40);
    expect(throwStream(b).seed).toBe("d/r2/s0");
    expect(throwStream(a).float()).toBe(throwStream(startMatch({ seed: "d", seats: [you] })).float());
  });

  it("resolves a release the same way twice", () => {
    const cal = calibrate("fast", "one-click");
    const release = { type: "one-click" as const, offset: 0.01 };
    expect(resolveThrow(cal, release, createRng("x"))).toEqual(resolveThrow(cal, release, createRng("x")));
  });

  it("lets Clutch gamble when far behind and play safe when far ahead", () => {
    expect(clutchView(60, 180, false, 200).best).toBe("fast");
    expect(clutchView(180, 60, false, 200).best).not.toBe("fast");
  });

  it("awards medals at par, one under and two under", () => {
    expect(medalFor(10, 11)).toBeNull();
    expect(medalFor(10, 10)).toBe("bronze");
    expect(medalFor(10, 9)).toBe("silver");
    expect(medalFor(10, 7)).toBe("gold");
  });

  it("earns the win-shaped keycaps only for a human winner", () => {
    let s = startMatch({ seed: "a", seats: [you, rivalSeat("clutch")] });
    s = { ...s, scores: [170, 100] };
    s = playThrough(s, [
      ["fast", 40],
      ["fast", 0],
    ]);
    const ids = earnedBy(s, "vs-cpu", { meter: "pro", steady: false });
    expect(ids).toEqual(expect.arrayContaining(["first-200", "nerve-of-steel", "clutch-beater", "two-clicks"]));
    expect(earnedBy(s, "vs-cpu", { meter: "pro", steady: true })).not.toContain("two-clicks");
  });

  it("writes a share text with emoji only in it, and the gap to each rival", () => {
    let s = startMatch({ seed: "share", seats: [you, rivalSeat("clutch")] });
    s = { ...s, scores: [170, 150] };
    s = playThrough(s, [
      ["fast", 40],
      ["controlled", 30],
    ]);
    const text = dailyShare(s, 3);
    expect(text.split("\n")[0]).toBe("Dart Dare · Daily #3");
    expect(text).toContain("210 in 1 throws");
    expect(text).toContain("beat Clutch by 30");
  });
});
