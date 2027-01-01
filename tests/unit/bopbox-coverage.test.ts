import { describe, expect, it } from "vitest";
import { heardThrough, nothingHeard, playbackStep, walked, type Coverage } from "@/lib/music/coverage";

const LENGTH = 200;
const STEP = playbackStep(0.12, 120, 1);

/** Plays from one beat to another in polls of about a quarter beat, the way the studio's clock does. */
function play(covered: Coverage, from: number, to: number) {
  let now = covered;
  for (let beat = from; beat < to; beat += 0.25) now = walked(now, beat, Math.min(to, beat + 0.25), STEP);
  return now;
}

describe("heard through", () => {
  it("earns nothing from jumping to the last bar", () => {
    const jumped = walked(nothingHeard, 2, LENGTH - 1, STEP);
    const end = play(jumped, LENGTH - 1, LENGTH);
    expect(heardThrough(end, LENGTH)).toBe(false);
  });

  it("counts a piece played from start to finish", () => {
    expect(heardThrough(play(nothingHeard, 0, LENGTH), LENGTH)).toBe(true);
  });

  it("forgives a skipped bar but not a skipped half", () => {
    const skipBar = play(play(nothingHeard, 0, 100), 104, LENGTH);
    expect(heardThrough(skipBar, LENGTH)).toBe(true);
    const skipHalf = play(play(nothingHeard, 0, 50), 150, LENGTH);
    expect(heardThrough(skipHalf, LENGTH)).toBe(false);
  });

  it("does not count the same beats twice when you seek back and replay", () => {
    const firstHalf = play(nothingHeard, 0, 100);
    const replayed = play(firstHalf, 0, 100);
    expect(replayed.size).toBe(firstHalf.size);
    expect(heardThrough(replayed, LENGTH)).toBe(false);
    expect(heardThrough(play(replayed, 100, LENGTH), LENGTH)).toBe(true);
  });

  it("counts by music, not by clock: half speed and double speed cover the same beats", () => {
    const slow = playbackStep(0.12, 120, 0.5);
    const fast = playbackStep(0.12, 120, 2);
    expect(slow).toBeLessThan(fast);
    expect(walked(nothingHeard, 10, 10.1, slow).has(10)).toBe(true);
    expect(walked(nothingHeard, 10, 10.9, fast).has(10)).toBe(true);
  });

  it("treats a backwards move, such as a loop wrapping round, as no progress", () => {
    expect(walked(nothingHeard, 190, 3, STEP)).toBe(nothingHeard);
  });

  it("lets a long gap between polls in a throttled tab still count as walking", () => {
    const backgrounded = playbackStep(1, 120, 1);
    expect(walked(nothingHeard, 10, 12, backgrounded).has(11)).toBe(true);
  });

  it("does not let a one-bar arrow-key jump pass for playing", () => {
    expect(walked(nothingHeard, 8, 12, STEP)).toBe(nothingHeard);
  });
});
