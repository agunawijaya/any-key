import { describe, expect, it } from "vitest";
import { pressKey, SHOT_CELLS_PER_SECOND, startOriginal, stepOriginal, type OriginalState } from "@/lib/five-tanks/original";

/** On the play screen with nothing pressed yet. */
const playing = (): OriginalState => ({ ...startOriginal(), phase: "play" });

const type = (state: OriginalState, keys: string[]) => keys.reduce((s, key) => stepOriginal(pressKey(s, key), 0.001), state);

const run = (state: OriginalState, seconds: number) => {
  let s = state;
  for (let t = 0; t < seconds; t += 1 / 60) s = stepOriginal(s, 1 / 60);
  return s;
};

describe("the original's rules", () => {
  it("open with the title and the keys page before the field", () => {
    let s = startOriginal();
    expect(s.phase).toBe("title");
    s = pressKey(s, "q");
    expect(s.phase).toBe("intro");
    s = pressKey(s, "q");
    expect(s.phase).toBe("play");
  });

  it("start the tanks near opposite corners, five each", () => {
    const s = playing();
    expect(s.tanks).toEqual([
      { row: 3, col: 3 },
      { row: 20, col: 77 },
    ]);
    expect(s.left).toEqual([5, 5]);
  });

  it("move a tank one character a key, and not through the border", () => {
    let s = type(playing(), ["d", "d", "x"]);
    expect(s.tanks[0]).toEqual({ row: 4, col: 5 });
    s = type(s, ["w", "w", "w", "w"]);
    expect(s.tanks[0].row).toBe(2);
  });

  it("fire only for the player who moved last", () => {
    let s = type(playing(), ["d", "6"]);
    s = type(s, ["s"]);
    expect(s.shot).toBeNull();
    s = type(s, ["0"]);
    expect(s.shot?.side).toBe(1);
  });

  it("freeze everything while a shot flies, then run the keys pressed meanwhile", () => {
    let s = type(playing(), ["d", "s"]);
    expect(s.shot).not.toBeNull();
    s = pressKey(s, "x");
    s = pressKey(s, "x");
    s = stepOriginal(s, 0.1);
    expect(s.tanks[0]).toEqual({ row: 3, col: 4 });
    s = run(s, 80 / SHOT_CELLS_PER_SECOND);
    expect(s.shot).toBeNull();
    expect(s.tanks[0]).toEqual({ row: 5, col: 4 });
  });

  it("take one tank from the side hit, and leave the hit tank where it is", () => {
    let s = playing();
    s = { ...s, tanks: [{ row: 10, col: 10 }, { row: 10, col: 30 }] };
    s = type(s, ["d", "s"]);
    s = run(s, 3);
    expect(s.left).toEqual([5, 4]);
    expect(s.tanks[1]).toEqual({ row: 10, col: 30 });
  });

  it("let a capital H move the right tank up and a capital R fire it, as the arrow-key codes did", () => {
    let s = type(playing(), ["H"]);
    expect(s.tanks[1]).toEqual({ row: 19, col: 77 });
    s = type(s, ["R"]);
    expect(s.shot?.side).toBe(1);
  });

  it("end with a winner when one side has lost all five, and ask for another battle", () => {
    let s: OriginalState = { ...playing(), tanks: [{ row: 10, col: 10 }, { row: 10, col: 30 }], left: [5, 1] };
    s = type(s, ["d", "s"]);
    s = run(s, 3);
    expect(s.phase).toBe("over");
    expect(s.winner).toBe(0);
    s = pressKey(s, "y");
    expect(s.phase).toBe("play");
    expect(s.left).toEqual([5, 5]);
  });

  it("drop keys past the fifteenth while busy, with a beep", () => {
    let s = type(playing(), ["d", "s"]);
    for (let i = 0; i < 15; i++) s = pressKey(s, "x");
    s = pressKey(s, "x");
    expect(s.buffer).toHaveLength(15);
    expect(s.sounds).toContain("beep");
  });
});
