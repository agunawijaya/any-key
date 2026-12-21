import { describe, expect, it } from "vitest";
import { randomizeSeed } from "@/lib/hold-the-hill/basic";
import { FIXTURE_SEEDS, loadFixture, replaySeed } from "./hold-the-hill-replay";

/*
 * The engine against the unmodified 1982 program, run in PC-BASIC for each of the fifteen seeds the clock can
 * produce and a dozen scripted scenarios (fixed and varying wind, misfires, hits on either base, near misses
 * counted as hits, second battles). Everything the fixture records is compared; what it does not record is skipped.
 */

const fixture = loadFixture();

describe("RANDOMIZE with a single-precision seed", () => {
  it("matches the worked example for 96", () => {
    // 96 is 0x42C00000 in IEEE; in the older layout the exponent byte is 0x87 and the third byte 0x40,
    // so the 16-bit value is 0x8740 = -30912. The low state byte of a fresh generator (5228370 = 0x4FC752) is 0x52.
    const advanced = (0x52 * 214013 + 2531011) % 2 ** 24;
    expect(randomizeSeed(96)).toBe((((advanced - 30912 * 4455680) % 2 ** 24) + 2 ** 24) % 2 ** 24);
  });

  it("gives fifteen different starting states for 96..110", () => {
    expect(new Set(FIXTURE_SEEDS.map((s) => randomizeSeed(s))).size).toBe(15);
  });
});

describe("the recorded 1982 runs", () => {
  it.each(FIXTURE_SEEDS)("seed %i replays exactly", (seed) => {
    const report = replaySeed(fixture, seed);
    expect(report.problems).toEqual([]);
    expect(report.shots).toBeGreaterThan(50);
    expect(report.sameSubscripts).toBe(report.shotsWithSteps);
  });
});
