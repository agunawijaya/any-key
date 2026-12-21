import { describe, expect, it } from "vitest";
import { kitRandom } from "@/lib/hold-the-hill/basic";
import { fire, startBattle, type Battle, type Side } from "@/lib/hold-the-hill/battle";
import { aggressive, cautious, commanderById, commanderView, methodical, scriptedPlayer, type Commander, type CommanderView } from "@/lib/hold-the-hill/commander";
import { flyShell } from "@/lib/hold-the-hill/flight";
import { RULES_1982 } from "@/lib/hold-the-hill/rules";
import { commanderFor, RULES_CLASSIC } from "@/lib/hold-the-hill/session";

/*
 * The three computer commanders and the careful-human baseline. They are checked
 * by what they do on a screen: how they open on flat ground, what they remember,
 * how steeply they lay the gun and how many shells they need over a run of fields.
 */

const PASS = { angle: 1, speed: 3000 };

function flatView(overrides: Partial<CommanderView> = {}): CommanderView {
  return {
    side: 0,
    ownX: 50,
    enemyX: 250,
    distance: 200,
    wind: 1,
    arrow: "right",
    heights: Array.from({ length: 321 }, () => 15),
    shots: [],
    ...overrides,
  };
}

function shotsToHit(commander: Commander, seed: string, side: Side): number {
  const random = kitRandom(seed);
  let battle: Battle = startBattle(random, RULES_CLASSIC, { kind: "fixed" }, side);
  let own = 0;
  while (!battle.outcome && own < 30) {
    if (battle.turn === side) {
      battle = fire(battle, random, commander(commanderView(battle, side)));
      own += 1;
    } else {
      battle = fire(battle, random, PASS);
    }
  }
  return battle.outcome?.winner === side ? own : 31;
}

function medianShots(make: (seed: string) => Commander, fields: number): { median: number; within15: number } {
  const counts = Array.from({ length: fields }, (_, i) => shotsToHit(make(`hill-${i}`), `hill-${i}`, (i % 2) as Side)).sort((a, b) => a - b);
  return { median: counts[Math.floor(counts.length / 2)], within15: counts.filter((n) => n <= 15).length / counts.length };
}

describe("the opening round", () => {
  it.each(["cautious", "aggressive", "methodical"] as const)("%s puts a first shell close to the gun on flat ground without wind", (id) => {
    const view = flatView();
    const { angle, speed } = commanderById(id)(view);
    const heights = Float64Array.from(view.heights);
    const { end } = flyShell({ heights, bases: [50, 250], side: 0, angle, speed, wind: 0, men: 100, enemyMen: 100, rules: RULES_1982 });
    expect(end.kind === "lost" ? NaN : Math.abs(end.x - 250)).toBeLessThan(12);
  });

  it("is repeatable: the same view and seed give the same round", () => {
    const view = flatView();
    expect(commanderFor("aggressive", "seed")(view)).toEqual(commanderFor("aggressive", "seed")(view));
    expect(commanderFor("aggressive", "seed")(view)).not.toEqual(commanderFor("aggressive", "other")(view));
  });

  it("lays the gun steeper for the cautious than for the aggressive over a ridge", () => {
    const heights = Array.from({ length: 321 }, (_, x) => 15 + Math.max(0, 90 - Math.abs(x - 150) * 3));
    const view = flatView({ heights });
    expect(cautious()(view).angle).toBeGreaterThan(aggressive()(view).angle);
    expect(methodical()(view).angle).toBeGreaterThan(40);
  });

  it("aims a bit more speed into a headwind than with no wind", () => {
    const calm = methodical()(flatView({ wind: 1 })).speed;
    expect(methodical()(flatView({ wind: -30, arrow: "left" })).speed).toBeGreaterThan(calm);
    expect(methodical()(flatView({ wind: 30 })).speed).toBeLessThan(calm);
  });
});

describe("correcting from landings", () => {
  const landedAt = (x: number) => ({ kind: "x" as const, x });

  it("slows down after a shell that went long and speeds up after one that fell short", () => {
    const opening = methodical()(flatView());
    const long = methodical()(flatView({ shots: [{ ...opening, landed: landedAt(290) }] }));
    const short = methodical()(flatView({ shots: [{ ...opening, landed: landedAt(210) }] }));
    expect(long.speed).toBeLessThan(opening.speed);
    expect(short.speed).toBeGreaterThan(opening.speed);
  });

  it("moves the cautious commander only part of the way the methodical one goes", () => {
    const opening = { angle: 60, speed: 140 };
    const shots = [{ ...opening, landed: landedAt(290) }];
    const full = Math.abs(methodical(1)(flatView({ shots })).speed - opening.speed);
    const part = Math.abs(cautious(1)(flatView({ shots })).speed - opening.speed);
    expect(part).toBeLessThan(full);
  });

  it("over-corrects, the aggressive commander, by more than the methodical one", () => {
    const opening = { angle: 50, speed: 140 };
    const shots = [{ ...opening, landed: landedAt(290) }];
    const aggressiveStep = Math.abs(aggressive(1)(flatView({ shots })).speed - opening.speed);
    const methodicalStep = Math.abs(methodical(1)(flatView({ shots })).speed - opening.speed);
    expect(aggressiveStep).toBeGreaterThan(methodicalStep);
  });

  it("forgets shells older than its memory", () => {
    const wild = { angle: 60, speed: 400, landed: landedAt(321) };
    const recent = [
      { angle: 60, speed: 120, landed: landedAt(200) },
      { angle: 60, speed: 130, landed: landedAt(225) },
      { angle: 60, speed: 135, landed: landedAt(240) },
      { angle: 60, speed: 138, landed: landedAt(246) },
    ];
    const withOld = methodical(4)(flatView({ shots: [wild, ...recent] }));
    const withoutOld = methodical(4)(flatView({ shots: recent }));
    expect(withOld).toEqual(withoutOld);
  });

  it("brackets between the nearest short and long shells", () => {
    const shots = [
      { angle: 60, speed: 100, landed: landedAt(180) },
      { angle: 60, speed: 160, landed: landedAt(300) },
    ];
    const next = methodical()(flatView({ shots }));
    expect(next.speed).toBeGreaterThan(100);
    expect(next.speed).toBeLessThan(160);
  });

  it("goes steeper after a shell stopped by the near slope", () => {
    const heights = Array.from({ length: 321 }, (_, x) => 15 + Math.max(0, 80 - Math.abs(x - 150) * 2));
    const first = methodical()(flatView({ heights }));
    const next = methodical()(flatView({ heights, shots: [{ ...first, landed: { kind: "x", x: 120 } }] }));
    expect(next.angle).toBeGreaterThan(first.angle);
  });
});

describe("over a run of fields", () => {
  it("methodical hits quickly and the cautious a little slower, all within 15 shots on most fields", () => {
    const methodicalRun = medianShots((seed) => commanderFor("methodical", seed), 40);
    const cautiousRun = medianShots((seed) => commanderFor("cautious", seed), 40);
    expect(methodicalRun.median).toBeLessThanOrEqual(6);
    expect(cautiousRun.median).toBeLessThanOrEqual(9);
    expect(methodicalRun.within15).toBeGreaterThan(0.8);
    expect(cautiousRun.within15).toBeGreaterThan(0.8);
  });

  it("the aggressive commander still gets there, with a wider spread", () => {
    const run = medianShots((seed) => commanderFor("aggressive", seed), 40);
    expect(run.median).toBeLessThanOrEqual(10);
    expect(run.within15).toBeGreaterThan(0.7);
  });

  it("the careful human halves a speed bracket and is slower than the methodical commander", () => {
    const human = medianShots(() => scriptedPlayer(), 40);
    const machine = medianShots((seed) => commanderFor("methodical", seed), 40);
    expect(human.median).toBeGreaterThanOrEqual(machine.median);
  });
});
