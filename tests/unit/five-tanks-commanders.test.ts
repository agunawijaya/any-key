import { describe, expect, it } from "vitest";
import { arenaById } from "@/lib/five-tanks/arenas";
import { createCommander, temperOf, type CommanderId } from "@/lib/five-tanks/commander";
import { CAMPAIGN, dailyBattle, dailyShare, stageOpen, starsFor } from "@/lib/five-tanks/modes";
import { battleAwards, campaignAwards } from "@/lib/five-tanks/awards";
import { IDLE, RULES_ARENA, startWorld, stepWorld, TANKS_PER_SIDE, type World } from "@/lib/five-tanks/world";

/** Two commanders fight it out; a budget of ticks, not the clock, keeps the test bounded. */
function duel(a: CommanderId, b: CommanderId, seed: string, arena = "brickyard" as const): World {
  const world = startWorld(arenaById(arena), RULES_ARENA);
  const left = createCommander(a, "regular", 0, seed);
  const right = createCommander(b, "regular", 1, seed);
  for (let tick = 0; tick < 120 * 400 && world.winner === undefined; tick++) stepWorld(world, [left.think(world), right.think(world)]);
  return world;
}

describe("the commanders", () => {
  it("finish their battles in a sensible time", () => {
    const world = duel("cautious", "cunning", "test-1");
    expect(world.winner).not.toBeUndefined();
    expect(world.time).toBeGreaterThan(20);
    expect(world.time).toBeLessThan(300);
  });

  it("play the same battle twice from the same seed", () => {
    const a = duel("aggressive", "cunning", "same");
    const b = duel("aggressive", "cunning", "same");
    expect(a.time).toBe(b.time);
    expect(a.left).toEqual(b.left);
  });

  it("forget an enemy they have lost sight of", () => {
    const world = startWorld(arenaById("flats"), RULES_ARENA);
    const commander = createCommander("aggressive", "rookie", 1, "memory");
    for (let tick = 0; tick < 120; tick++) stepWorld(world, [IDLE, commander.think(world)]);
    expect(commander.belief()).not.toBeNull();
    // The enemy leaves the field: after a while there is nothing to remember.
    world.tanks[0] = null;
    world.left[0] = 0;
    world.winner = undefined;
    for (let tick = 0; tick < 120 * 4; tick++) {
      commander.think(world);
      world.time += 1 / 120;
    }
    expect(commander.belief()).toBeNull();
  });

  it("are slower and more forgetful as rookies than as veterans", () => {
    for (const id of ["cautious", "aggressive", "cunning"] as const) {
      expect(temperOf(id, "rookie").reaction).toBeGreaterThan(temperOf(id, "veteran").reaction);
      expect(temperOf(id, "rookie").memory).toBeLessThan(temperOf(id, "veteran").memory);
    }
  });
});

describe("the modes", () => {
  it("open each Campaign field once the one before is won", () => {
    expect(stageOpen({}, 0)).toBe(true);
    expect(stageOpen({}, 1)).toBe(false);
    expect(stageOpen({ 0: 1 }, 1)).toBe(true);
    expect(CAMPAIGN).toHaveLength(12);
  });

  it("give one, two or three stars by tanks kept", () => {
    const world = startWorld(arenaById("flats"), RULES_ARENA);
    world.winner = 0;
    world.left = [TANKS_PER_SIDE, 0];
    expect(starsFor(world, 0)).toBe(3);
    world.left = [3, 0];
    expect(starsFor(world, 0)).toBe(2);
    world.left = [1, 0];
    expect(starsFor(world, 0)).toBe(1);
    expect(campaignAwards(Object.fromEntries(CAMPAIGN.map((_, i) => [i, 3])))).toEqual(["campaign-won", "campaign-stars"]);
  });

  it("pick the same Daily Battle all day, numbered from its first day", () => {
    const morning = dailyBattle(new Date(2026, 11, 25, 8));
    const night = dailyBattle(new Date(2026, 11, 25, 23));
    expect(morning).toEqual(night);
    expect(morning.number).toBe(1);
    expect(dailyShare(morning, { won: true, left: 3, seconds: 161, enemyLeft: 0 })).toBe("Five Tanks · Daily Battle #1\nWon with 3 tanks left · 2:41\n🟩🟩🟩⬛⬛");
  });

  it("hand out keycaps for flawless wins and bank shots", () => {
    const world = startWorld(arenaById("flats"), RULES_ARENA);
    world.winner = 0;
    world.left = [TANKS_PER_SIDE, 0];
    world.stats[0].bankHits = 1;
    expect(battleAwards({ world, humans: [0] })).toEqual(expect.arrayContaining(["flawless-five", "bank-shot"]));
    expect(battleAwards({ world, humans: [1] })).not.toContain("flawless-five");
  });
});
