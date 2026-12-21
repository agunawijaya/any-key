import { describe, expect, it } from "vitest";
import { DEGREE_1982, kitRandom, msBasicRandom, single, subscript, type Random } from "@/lib/hold-the-hill/basic";
import { fire, nextFirstSide, startBattle, startWar1982, type Battle, type Outcome } from "@/lib/hold-the-hill/battle";
import { generateField } from "@/lib/hold-the-hill/field";
import { craterAt, flyShell, nearMissOf } from "@/lib/hold-the-hill/flight";
import { RULES_1982 } from "@/lib/hold-the-hill/rules";

/*
 * The engine against hand-worked numbers from the 1982 formulas: a few steps
 * of a shell, the field built from a scripted run of random numbers, the crater
 * and near-miss tables, the misfire, and the order of events between turns.
 */

function scripted(values: number[]): Random {
  let used = 0;
  return {
    next() {
      if (used >= values.length) throw new Error("the script ran out of random numbers");
      return values[used++];
    },
    state: () => used,
  };
}

/** Level ground at height 10 with the guns at columns 50 and 250. */
function flatGround() {
  const heights = new Float64Array(321).fill(10);
  heights[0] = 0;
  return { heights, bases: [50, 250] as [number, number] };
}

const shot = (over: Partial<Parameters<typeof flyShell>[0]> = {}) =>
  flyShell({ ...flatGround(), side: 0, angle: 45, speed: 100, wind: 0, men: 100, enemyMen: 100, rules: RULES_1982, ...over });

describe("the 1982 degree constant", () => {
  it("keeps the transposed digits", () => {
    expect(DEGREE_1982).toBe(single(0.017745329));
    expect(DEGREE_1982).not.toBeCloseTo(Math.PI / 180, 4);
  });
  it("rounds subscripts to the nearest column, halves away from zero", () => {
    expect([subscript(2.4), subscript(2.5), subscript(-2.5), subscript(7)]).toEqual([2, 3, -3, 7]);
  });
});

describe("a shell's flight, worked by hand", () => {
  // Left gun at x=50 on ground 10, angle 45, speed 100 (so 10 after scaling), no wind.
  // 45 degrees of the program's own constant is 45 * 0.017745329 = 0.798540 rad.
  // sin = 0.716338, cos = 0.697753, so the sideways speed starts at 7.16338 and the upward speed at 6.97753.
  // Step 1 (t = 0.3): sideways 7.16338 + 7.16338/1500 = 7.168156; x = 50 + 7.168156 * 0.3 = 52.150447;
  //   y = 10 + (6.97753 - 0.3 / 2.5) * 0.3 = 12.057259.
  // Step 2 (t = 0.6): sideways 7.168156 * (1 + 1/1500) = 7.172935; x = 50 + 7.172935 * 0.6 = 54.303761;
  //   y = 10 + (6.97753 - 0.24) * 0.6 = 14.042518.
  it("follows the formula for the first two steps", () => {
    const { steps } = shot();
    expect(steps[0].t).toBeCloseTo(0.3, 6);
    expect(steps[0].x).toBeCloseTo(52.150447, 3);
    expect(steps[0].y).toBeCloseTo(12.057259, 3);
    expect(steps[1].x).toBeCloseTo(54.303761, 3);
    expect(steps[1].y).toBeCloseTo(14.042518, 3);
  });

  // The right gun fires the mirror image: the sideways speed is negative, so from x=250 the first step is
  // 250 - 7.168156 * 0.3 = 247.849553 (the nudge term is (V1 + W) / 1500, which is symmetric with no wind).
  it("mirrors the flight for the right gun", () => {
    const { steps } = shot({ side: 1 });
    expect(steps[0].x).toBeCloseTo(247.849553, 3);
    expect(steps[0].y).toBeCloseTo(12.057259, 3);
  });

  // With wind 30 the first nudge is (7.16338 + 30) / 1500 = 0.024776, so sideways = 7.188156 and
  // x = 50 + (7.188156 + 30 / 50) * 0.3 = 50 + 2.336447 = 52.336447.
  it("adds the wind to the nudge and to the drift", () => {
    expect(shot({ wind: 30 }).steps[0].x).toBeCloseTo(52.336447, 3);
  });

  it("comes down on the ground, not before and not after", () => {
    const { steps, end } = shot();
    expect(end.kind).toBe("miss");
    const last = steps[steps.length - 1];
    expect(last.y - 10).toBeLessThan(1);
    expect(steps[steps.length - 2].y - 10).toBeGreaterThanOrEqual(1);
    expect("x" in end && end.x).toBe(last.x);
    // Level ground: the shell is back at its starting height at t = 2.5 * V2 = 17.4 s, so the range is about 7.17 * 17.4 = 125,
    // a little more for the wind nudge that builds up on the way.
    expect(last.x - 50).toBeGreaterThan(120);
    expect(last.x - 50).toBeLessThan(135);
  });

  it("loses a shell that leaves the field", () => {
    const result = shot({ angle: 10, speed: 400 });
    expect(result.end).toMatchObject({ kind: "lost", edge: "right" });
    expect(shot({ side: 1, angle: 10, speed: 400 }).end).toMatchObject({ kind: "lost", edge: "left" });
  });

  it("hits the enemy gun when it comes down within a column of it", () => {
    const probe = shot();
    const landing = (probe.end as { x: number }).x;
    const result = shot({ bases: [50, Math.round(landing)] });
    expect(result.end.kind).toBe("direct-hit");
  });

  it("does not change the ground it was given", () => {
    const ground = flatGround();
    const before = ground.heights.slice();
    flyShell({ ...ground, side: 0, angle: 45, speed: 100, wind: 0, men: 100, enemyMen: 100, rules: RULES_1982 });
    expect(Array.from(ground.heights)).toEqual(Array.from(before));
  });
});

describe("a misfire", () => {
  // Five men or fewer: the gun lifts straight up with no speed and the wind is forced to 1.
  // Step 1: sideways 0 + (0 + 1) / 1500 = 0.000667; x = 50 + (0.000667 + 0.02) * 0.3 = 50.0062; y = 10 - 0.12 * 0.3 = 9.964.
  //   It is on the ground but the clock (0.3) is under half a second, so the shell keeps going.
  // Step 2: sideways 0.000667 + 1.000667/1500 = 0.001334; x = 50 + (0.001334 + 0.02) * 0.6 = 50.0128; y = 10 - 0.24 * 0.6 = 9.856.
  //   Down again at 0.6 s and on its own gun.
  it("falls back on its own base on the second step", () => {
    const result = shot({ men: 5, angle: 70, speed: 120, wind: -33 });
    expect(result.misfire).toBe(true);
    expect(result.windAfter).toBe(1);
    expect(result.steps).toHaveLength(2);
    expect(result.steps[0].x).toBeCloseTo(50.0062, 3);
    expect(result.steps[0].y).toBeCloseTo(9.964, 3);
    expect(result.steps[1].x).toBeCloseTo(50.0128, 3);
    expect(result.steps[1].y).toBeCloseTo(9.856, 3);
    expect(result.end.kind).toBe("own-base");
  });

  it("is only for companies at the limit or below", () => {
    expect(shot({ men: 6 }).misfire).toBe(false);
    expect(shot({ men: 5 }).misfire).toBe(true);
  });
});

describe("craters", () => {
  it("drops seven columns by the profile around the burst", () => {
    const crater = craterAt(100.2, RULES_1982);
    expect(crater.drops.map((d) => d.index)).toEqual([97, 98, 99, 100, 101, 102, 103]);
    expect(crater.drops.map((d) => d.depth)).toEqual([1, 2, 3.5, 4, 3.5, 2, 1]);
  });

  it("rounds each column from the fractional burst position", () => {
    expect(craterAt(100.5, RULES_1982).drops.map((d) => d.index)).toEqual([98, 99, 100, 101, 102, 103, 104]);
  });

  it("leaves one in a normal miss, and none at the edges or on very low ground", () => {
    const miss = shot().end;
    expect(miss.kind === "miss" && miss.crater).not.toBeNull();
    const edge = shot({ side: 1, bases: [100, 315], angle: 45, speed: 40 }).end;
    expect(edge.kind === "miss" && edge.x > 314 ? edge.crater : null).toBeNull();
    const deep = flatGround();
    deep.heights.fill(-200);
    const low = flyShell({ ...deep, side: 0, angle: 45, speed: 100, wind: 0, men: 100, enemyMen: 100, rules: RULES_1982 }).end;
    expect(low.kind === "miss" && low.crater).toBeNull();
  });

  it("is applied by the battle on a copy, leaving the earlier snapshot alone", () => {
    const before = startBattle(msBasicRandom(100), RULES_1982, { kind: "varying", level: 5 }, 0);
    const original = before.field.heights.slice();
    let battle = before;
    const random = msBasicRandom(5);
    for (let i = 0; i < 3 && !battle.outcome; i++) battle = fire(battle, random, { angle: 55, speed: 120 + i });
    const crater = battle.shots.map((s) => s.end).find((end) => end.kind === "miss" && end.crater);
    expect(crater).toBeDefined();
    expect(Array.from(before.field.heights)).toEqual(Array.from(original));
    expect(Array.from(battle.field.heights)).not.toEqual(Array.from(original));
    expect(battle.field.original).toBe(before.field.original);
  });
});

describe("near misses", () => {
  // INT(men / (2 * distance)), worked by hand.
  const table: Record<number, number[]> = {
    100: [50, 25, 16, 12, 10, 8, 7, 6],
    50: [25, 12, 8, 6, 5, 4, 3, 3],
    20: [10, 5, 3, 2, 2, 1, 1, 1],
  };
  for (const [men, expected] of Object.entries(table)) {
    it(`takes ${expected.join(", ")} from ${men} men at distances 1 to 8`, () => {
      const killed = expected.map((_, i) => nearMissOf(100 + i + 1, 100, Number(men), RULES_1982)?.killed);
      expect(killed).toEqual(expected);
    });
  }

  it("ignores bursts more than eight columns away", () => {
    expect(nearMissOf(109, 100, 100, RULES_1982)).toBeNull();
    expect(nearMissOf(108, 100, 100, RULES_1982)).not.toBeNull();
  });

  it("counts as a hit when fewer than ten men would be left", () => {
    expect(nearMissOf(101, 100, 15, RULES_1982)).toMatchObject({ killed: 7, decisive: true });
    expect(nearMissOf(101, 100, 20, RULES_1982)).toMatchObject({ killed: 10, decisive: false });
  });
});

describe("the field", () => {
  // Draws: 0.5 0.5 0.5 0.5 | 0.25 0.75 | 0.9 (unused) | 0.5 0.5
  // X1 = INT(53 + 30) = 83; X2 = INT(198 + 30) = 228; left gun INT(20 + 63 * 0.5) = 51; right gun INT(228 + 72 * 0.5) = 264.
  // Heights 0.25 * 98 + 2 = 26.5 and 0.75 * 98 + 2 = 75.5: the lower becomes 15, the other 15 + 49 = 64 (right).
  // Peak column 83 + INT(0.5 * 125) + 10 = 155, height 0.5 * 90 + 50 = 95.
  // Rises: (95 - 15) / 2 = 40 and (95 - 64) / 2 = 15.5, same sign, so two curves meet at the peak.
  const field = generateField(scripted([0.5, 0.5, 0.5, 0.5, 0.25, 0.75, 0.9, 0.5, 0.5]), RULES_1982);

  it("places the shelves, guns and peak", () => {
    expect(field.shelves).toEqual([83, 228]);
    expect(field.bases).toEqual([51, 264]);
    expect(field.peak).toEqual({ x: 155, height: 95 });
    expect(field.shape).toBe("hill");
  });

  it("levels the shelves and leaves column 0 alone", () => {
    expect(field.heights).toHaveLength(321);
    expect(field.heights[0]).toBe(0);
    expect(field.heights[1]).toBe(15);
    expect(field.heights[83]).toBe(15);
    expect(field.heights[228]).toBe(64);
    expect(field.heights[320]).toBe(64);
    expect(field.heights[155]).toBe(95);
  });

  // Left curve: step 180/73 = 2.465753 degrees from -180; column 84 has angle -177.534247, times the program's
  // constant 3.150403 rad, cos = -0.999961, height 55 + 40 * -0.999961 = 15.0016. Column 154 is 71 steps in:
  // angle -4.931507, 0.087514 rad, cos 0.996173, height 55 + 40 * 0.996173 = 94.847.
  // Right curve: step 180/74 = 2.432432; column 156 angle 2.432432, 0.043163 rad, cos 0.999069, 79.5 + 15.5 * 0.999069 = 94.986;
  // column 227 is 72 steps in: 175.1351 degrees, 3.107829 rad, cos -0.999430, 79.5 - 15.5 * 0.999430 = 64.009.
  it("draws the cosine curves with the program's constant", () => {
    expect(field.heights[84]).toBeCloseTo(15.0016, 2);
    expect(field.heights[154]).toBeCloseTo(94.847, 2);
    expect(field.heights[156]).toBeCloseTo(94.986, 2);
    expect(field.heights[227]).toBeCloseTo(64.009, 2);
  });

  it("keeps an untouched copy of the ground", () => {
    expect(field.original).not.toBe(field.heights);
    expect(Array.from(field.original)).toEqual(Array.from(field.heights));
  });

  it("makes one slope across when the shelves lie on opposite sides of the peak", () => {
    // Heights 0.9 * 98 + 2 = 90.2 and 0.1 * 98 + 2 = 11.8 give shelves 93.4 and 15; a peak of 50 is below one and above the other.
    const slope = generateField(scripted([0.5, 0.5, 0.5, 0.5, 0.9, 0.1, 0.9, 0.5, 0]), RULES_1982);
    expect(slope.shape).toBe("slope");
    for (let x = slope.shelves[0] + 1; x < slope.shelves[1]; x++) expect(slope.heights[x]).toBeLessThanOrEqual(slope.heights[x - 1] + 1e-9);
    expect(slope.heights[slope.shelves[0] + 1]).toBeGreaterThan(90);
  });

  it("gives equal shelves when the two heights match", () => {
    const flat = generateField(scripted([0.5, 0.5, 0.5, 0.5, 0.4, 0.4, 0.1, 0.5, 0.5]), RULES_1982);
    expect(flat.heights[1]).toBe(15);
    expect(flat.heights[320]).toBe(15);
  });
});

describe("turn order", () => {
  const random = () => msBasicRandom(100);
  const noHit = { angle: 1, speed: 3000 };

  it("shows 100 men each at the first shot and takes one from each after every shot", () => {
    let battle = startBattle(random(), RULES_1982, { kind: "fixed" }, 1);
    expect(battle.men).toEqual([100, 100]);
    expect(battle.turn).toBe(1);
    const r = random();
    battle = fire(battle, r, noHit);
    expect(battle.men).toEqual([99, 99]);
    expect(battle.turn).toBe(0);
    battle = fire(battle, r, noHit);
    expect(battle.men).toEqual([98, 98]);
    expect(battle.deserted).toEqual([3, 3]);
    expect(battle.shots.map((s) => s.side)).toEqual([1, 0]);
    expect(battle.shots[0].menBefore).toEqual([100, 100]);
  });

  it("refuses a zero angle or speed", () => {
    const battle = startBattle(random(), RULES_1982, { kind: "fixed" }, 0);
    expect(fire(battle, random(), { angle: 0, speed: 100 })).toBe(battle);
    expect(fire(battle, random(), { angle: 45, speed: 0 })).toBe(battle);
  });

  it("keeps the wind of a fixed battle and redraws it for a varying one", () => {
    const fixed = startBattle(random(), RULES_1982, { kind: "fixed" }, 0);
    if (fixed.stalled) throw new Error("seed 100 should not stall");
    expect(fire(fixed, random(), noHit).wind).toBe(fixed.wind);
    const varying = startBattle(random(), RULES_1982, { kind: "varying", level: 20 }, 0);
    const winds = new Set<number>([varying.wind]);
    let battle = varying;
    const r = random();
    for (let i = 0; i < 6; i++) {
      battle = fire(battle, r, noHit);
      winds.add(battle.wind);
    }
    expect(winds.size).toBeGreaterThan(2);
    expect(winds.has(0)).toBe(false);
  });

  it("ends the battle on a misfire and counts the loser's remaining men", () => {
    const start = startBattle(random(), RULES_1982, { kind: "fixed" }, 0);
    const weak: Battle = { ...start, men: [5, 40] };
    const after = fire(weak, random(), { angle: 45, speed: 100 });
    expect(after.outcome).toEqual({ winner: 1, loser: 0, how: "misfire" });
    expect(after.casualties).toEqual([5, 0]);
    expect(after.shots[0].misfire).toBe(true);
  });

  it("fires no more once there is an outcome", () => {
    const start = startBattle(random(), RULES_1982, { kind: "fixed" }, 0);
    const over = fire({ ...start, men: [5, 40] }, random(), { angle: 45, speed: 100 });
    expect(fire(over, random(), { angle: 45, speed: 100 })).toBe(over);
  });
});

describe("the wind", () => {
  // Draws: the nine field numbers, then WIND = 100 * 0.505 - 50 = 0.5, then W = INT(0 * r - 0 + 0.5) = 0.
  const fieldDraws = [0.5, 0.5, 0.5, 0.5, 0.25, 0.75, 0.9, 0.5, 0.5];

  it("stalls where the 1982 program would loop forever, with fixed wind", () => {
    const battle = startBattle(scripted([...fieldDraws, 0.505, 0.3]), RULES_1982, { kind: "fixed" }, 0);
    expect(battle.stalled).toBe(true);
    expect(fire(battle, scripted([]), { angle: 45, speed: 100 })).toBe(battle);
  });

  it("does not stall under varying wind, which redraws until it leaves zero", () => {
    // LEVEL 1: W = INT(2 * r - 1 + 0.5): r = 0.2 gives INT(-0.1) = -1, nonzero at once; r = 0.4 gives INT(0.3) = 0, so it redraws.
    const battle = startBattle(scripted([...fieldDraws, 0.505, 0.4, 0.2]), RULES_1982, { kind: "varying", level: 1 }, 0);
    expect(battle.stalled).toBe(false);
    expect(battle.wind).toBe(-1);
  });

  it("matches the program's arithmetic for a plain draw", () => {
    // WIND = 100 * 0.75 - 50 = 25; LEVEL 10: W = INT(20 * 0.5 - 10 + 25) = 25.
    const battle = startBattle(scripted([...fieldDraws, 0.75, 0.5]), RULES_1982, { kind: "varying", level: 10 }, 0);
    expect(battle.baseWind).toBe(25);
    expect(battle.wind).toBe(25);
  });
});

describe("who fires first next time", () => {
  const outcome = (loser: 0 | 1, how: Outcome["how"]): Outcome => ({ winner: loser === 0 ? 1 : 0, loser, how });
  it("is the loser, except after a near-miss kill when it is the winner", () => {
    expect(nextFirstSide(outcome(0, "direct-hit"))).toBe(0);
    expect(nextFirstSide(outcome(1, "own-base"))).toBe(1);
    expect(nextFirstSide(outcome(1, "misfire"))).toBe(1);
    expect(nextFirstSide(outcome(1, "near-miss"))).toBe(0);
    expect(nextFirstSide(outcome(0, "near-miss"))).toBe(1);
  });

  it("starts the 1982 war with the right gun", () => {
    expect(startWar1982(96).firstSide).toBe(1);
  });
});

describe("determinism", () => {
  const play = (seed: number) => {
    const random = msBasicRandom(seed);
    let battle = startBattle(random, RULES_1982, { kind: "varying", level: 8 }, 1);
    for (let i = 0; i < 8 && !battle.outcome; i++) battle = fire(battle, random, { angle: 50 + i, speed: 130 + 3 * i });
    return JSON.stringify({ shots: battle.shots, heights: Array.from(battle.field.heights), men: battle.men, wind: battle.wind });
  };

  it("plays the same battle from the same seed and a different one from another", () => {
    expect(play(96)).toBe(play(96));
    expect(play(96)).not.toBe(play(97));
  });

  it("gives the kit stream the same property", () => {
    const a = kitRandom("hill");
    const b = kitRandom("hill");
    expect([a.next(), a.next()]).toEqual([b.next(), b.next()]);
    expect(a.state()).toBe(2);
  });
});
