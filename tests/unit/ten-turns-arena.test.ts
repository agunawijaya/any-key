import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/kit/rng";
import {
  type ArenaEvent,
  type ArenaInput,
  arenaPlan,
  type ArenaState,
  CATCH_RADIUS,
  chainChance,
  DASH,
  LAYOUTS,
  ROUNDS,
  RUN_SPEED,
  startArena,
  stepArena,
  SURVIVAL_ROSTER,
  TICK,
  TUNING,
  windowFor,
} from "@/lib/ten-turns/arena";
import { createArenaBot, HUMAN } from "@/lib/ten-turns/arenaBot";
import { dailyArenaPlan, ENDLESS_ROSTER } from "@/lib/ten-turns/arenaPlans";

const idle: ArenaInput = { move: { x: 0, y: 0 }, dash: false };
const never = () => 0.999;

/** Runs ticks with one input until `until` says stop (or a limit), gathering the events. */
function run(state: ArenaState, input: ArenaInput, ticks: number, rand = never): ArenaEvent[] {
  const events: ArenaEvent[] = [];
  for (let i = 0; i < ticks; i++) events.push(...stepArena(state, i === 0 ? input : { ...input, dash: false, toss: false }, rand));
  return events;
}

/** A rabbit a moment from landing on the kid, wherever the kid stands. */
function landingOnKid(state: ArenaState) {
  const at = state.player.at;
  state.rabbit = { ...state.rabbit, phase: "leap", from: { x: at.x - 3, y: at.y }, target: { ...at }, clock: 0, length: TICK * 1.5 };
}

describe("Arena: the kid", () => {
  it("answers the stick within one tick, with no run-up", () => {
    const state = startArena(arenaPlan("survival", "normal"));
    const before = state.player.at.x;
    stepArena(state, { move: { x: 1, y: 0 }, dash: false }, never);
    expect(state.player.at.x - before).toBeCloseTo(RUN_SPEED * TICK, 6);
  });

  it("dashes about two and a half lengths, then waits for the cooldown", () => {
    const state = startArena(arenaPlan("survival", "normal"));
    state.player.at = { x: -3, y: 0 };
    run(state, { move: { x: 1, y: 0 }, dash: true }, Math.round(DASH.time / TICK) + 1);
    expect(state.player.at.x + 3).toBeGreaterThan(DASH.speed * DASH.time * 0.95);
    expect(state.player.cooldown).toBeGreaterThan(0);
    const dashes = state.stats.dashes;
    run(state, { move: { x: 1, y: 0 }, dash: true }, 2);
    expect(state.stats.dashes).toBe(dashes);
  });

  it("keeps a dash pressed just before the cooldown ends, and drops one pressed too early", () => {
    const early = startArena(arenaPlan("survival", "normal"));
    early.player.cooldown = DASH.buffer * 0.6;
    run(early, { move: { x: 1, y: 0 }, dash: true }, Math.round(DASH.buffer / TICK));
    expect(early.stats.dashes).toBe(1);
    const tooEarly = startArena(arenaPlan("survival", "normal"));
    tooEarly.player.cooldown = DASH.buffer * 2;
    run(tooEarly, { move: { x: 1, y: 0 }, dash: true }, Math.round((DASH.buffer * 2) / TICK) + 2);
    expect(tooEarly.stats.dashes).toBe(0);
  });

  it("is caught by a landing on them, unless they dash out within the coyote time", () => {
    const caught = startArena(arenaPlan("survival", "normal"));
    landingOnKid(caught);
    const events = run(caught, idle, 30);
    expect(events.some((e) => e.kind === "caught")).toBe(true);
    expect(caught.outcome).toBe("caught");

    const saved = startArena(arenaPlan("survival", "normal"));
    landingOnKid(saved);
    run(saved, idle, 3);
    expect(saved.pendingCatch).toBeGreaterThan(0);
    run(saved, { move: { x: 1, y: 0 }, dash: true }, 30);
    expect(saved.outcome).toBeNull();
    expect(saved.stats.closeShaves).toBe(1);
  });

  it("slips under a landing while dashing", () => {
    const state = startArena(arenaPlan("survival", "normal"));
    state.player.cooldown = 0;
    stepArena(state, { move: { x: 0, y: 1 }, dash: true }, never);
    landingOnKid(state);
    const events = run(state, { move: { x: 0, y: 1 }, dash: false }, 3);
    expect(state.outcome).toBeNull();
    expect(events.some((e) => e.kind === "near")).toBe(true);
  });
});

describe("Arena: the rabbit", () => {
  it("chains with the 1970s odds, 1 in 2 then 1 in 3; the stalker never twice", () => {
    const state = startArena(arenaPlan("survival", "normal"));
    expect(chainChance(state, 1)).toBeCloseTo(1 / 2);
    expect(chainChance(state, 2)).toBeCloseTo(1 / 3);
    state.rabbit.temperament = "stalker";
    expect(chainChance(state, 1)).toBe(0);
  });

  it("gives less time to react as the rounds go by, and Endless keeps closing towards a floor", () => {
    for (const difficulty of ["gentle", "normal", "fierce"] as const) {
      expect(windowFor(difficulty, 1)).toBeCloseTo(TUNING[difficulty].first);
      expect(windowFor(difficulty, ROUNDS)).toBeCloseTo(TUNING[difficulty].last);
      expect(windowFor(difficulty, 30)).toBeLessThan(windowFor(difficulty, 20));
      expect(windowFor(difficulty, 400)).toBeGreaterThan(TUNING[difficulty].floor);
    }
    expect(windowFor("gentle", 5)).toBeGreaterThan(windowFor("normal", 5));
    expect(windowFor("normal", 5)).toBeGreaterThan(windowFor("fierce", 5));
  });

  it("changes its ways round by round", () => {
    const state = startArena(arenaPlan("survival", "normal"));
    const seen: string[] = [state.rabbit.temperament];
    const bot = createArenaBot(HUMAN, createRng("ways").float);
    const rng = createRng("ways/game");
    while (!state.outcome && state.round < ROUNDS) {
      const round = state.round;
      stepArena(state, bot(state), rng.float);
      if (state.round !== round) seen.push(state.rabbit.temperament);
    }
    expect(seen).toEqual(SURVIVAL_ROSTER.slice(0, seen.length));
  });

  it("goes for a tossed carrot in reach instead of the kid, eats it, and calls the round off", () => {
    const state = startArena(arenaPlan("survival", "normal", LAYOUTS[2]));
    state.player.carrots = 1;
    state.player.at = { x: 3, y: -3 };
    stepArena(state, { move: { x: -1, y: 0 }, dash: false, toss: true }, never);
    expect(state.carrots).toHaveLength(1);
    const carrot = state.carrots[0];
    state.rabbit = { ...state.rabbit, phase: "tense", clock: 0, length: TICK };
    run(state, idle, 2);
    expect(state.rabbit.target).toEqual(carrot);
    const events = run(state, idle, 200);
    expect(events.some((e) => e.kind === "eat")).toBe(true);
    expect(events.some((e) => e.kind === "again")).toBe(false);
    expect(state.carrots).toHaveLength(0);
  });

  it("caves a burrow in when it lands on it, with the kid safe below", () => {
    const state = startArena(arenaPlan("survival", "normal", LAYOUTS[1]));
    state.player.at = { ...LAYOUTS[1].burrows[0] };
    run(state, idle, 2);
    expect(state.player.hidden).not.toBeNull();
    landingOnKid(state);
    const events = run(state, idle, 30);
    expect(state.outcome).toBeNull();
    expect(events.some((e) => e.kind === "cave-in")).toBe(true);
    expect(state.burrows[0].open).toBe(false);
    expect(Math.hypot(state.player.at.x - state.rabbit.at.x, state.player.at.y - state.rabbit.at.y)).toBeGreaterThan(CATCH_RADIUS);
  });
});

describe("Arena: games", () => {
  it("plays the same game twice from the same seed and the same hands", () => {
    const play = () => {
      const rng = createRng("same");
      const state = startArena(arenaPlan("survival", "fierce"), rng.float);
      const bot = createArenaBot(HUMAN, createRng("same/bot").float);
      while (!state.outcome && state.time < 200) stepArena(state, bot(state), rng.float);
      return { outcome: state.outcome, round: state.round, at: state.player.at, stats: state.stats };
    };
    expect(play()).toEqual(play());
  });

  it("draws the Daily Arena from the day's number: plain first, clever last, a floor with something on it", () => {
    const a = dailyArenaPlan(12);
    expect(dailyArenaPlan(12)).toEqual(a);
    expect(a.roster).toHaveLength(ROUNDS);
    expect(a.roster[0]).toBe("plain");
    expect(a.roster[ROUNDS - 1]).toBe("clever");
    expect(a.layout.id).not.toBe("open");
    expect(a.difficulty).toBe("normal");
    expect(ENDLESS_ROSTER.slice(0, ROUNDS)).toEqual(SURVIVAL_ROSTER);
  });
});
