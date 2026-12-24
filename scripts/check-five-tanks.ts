/*
 * Five Tanks' balance check: computer commanders fight each other on a
 * spread of fields, and a stand-in player (a regular cautious commander)
 * fights each commander at each skill, so the skills can be seen to rise.
 * Every battle must finish. Ticks, not the clock, bound each battle.
 *
 *   npx tsx scripts/check-five-tanks.ts
 */

import { arenaById, type ArenaId } from "../lib/five-tanks/arenas";
import { createCommander, type CommanderId, type Skill } from "../lib/five-tanks/commander";
import { RULES_ARENA, RULES_CLASSIC, startWorld, stepWorld, type World } from "../lib/five-tanks/world";

const MAX_TICKS = 120 * 420;
const FIELDS: ArenaId[] = ["flats", "brickyard", "orchard", "canal", "maze-works"];
const COMMANDERS: CommanderId[] = ["cautious", "aggressive", "cunning"];
const SKILLS: Skill[] = ["rookie", "regular", "veteran"];

function battle(arena: ArenaId, left: { id: CommanderId; skill: Skill }, right: { id: CommanderId; skill: Skill }, seed: string): World {
  const world = startWorld(arenaById(arena), arena === "flats" ? RULES_CLASSIC : RULES_ARENA);
  const a = createCommander(left.id, left.skill, 0, seed);
  const b = createCommander(right.id, right.skill, 1, seed);
  for (let tick = 0; tick < MAX_TICKS && world.winner === undefined; tick++) stepWorld(world, [a.think(world), b.think(world)]);
  return world;
}

let failures = 0;
let longest = 0;

console.log("Commander against commander, regular skill, wins for the left of each pair over 2 battles a field:");
for (const a of COMMANDERS)
  for (const b of COMMANDERS) {
    if (a === b) continue;
    let wins = 0;
    let seconds = 0;
    for (const field of FIELDS)
      for (let game = 0; game < 2; game++) {
        const world = battle(field, { id: a, skill: "regular" }, { id: b, skill: "regular" }, `${field}/${game}`);
        if (world.winner === undefined) failures++;
        if (world.winner === 0) wins++;
        seconds += world.time;
        longest = Math.max(longest, world.time);
      }
    console.log(`  ${a.padEnd(10)} v ${b.padEnd(10)} ${wins}/${FIELDS.length * 2}  average ${(seconds / (FIELDS.length * 2)).toFixed(0)} s`);
  }

console.log("\nThe stand-in player against each commander and skill, battles won of 10:");
const ladder: Record<string, number> = {};
for (const id of COMMANDERS) {
  const row: string[] = [];
  for (const skill of SKILLS) {
    let wins = 0;
    for (const field of FIELDS)
      for (let game = 0; game < 2; game++) {
        const world = battle(field, { id: "cautious", skill: "regular" }, { id, skill }, `ladder/${field}/${game}`);
        if (world.winner === undefined) failures++;
        if (world.winner === 0) wins++;
      }
    ladder[`${id}/${skill}`] = wins;
    row.push(`${skill} ${wins}`);
  }
  console.log(`  ${id.padEnd(10)} ${row.join("   ")}`);
}

// The stand-in should beat rookies at least as often as veterans, for every commander.
for (const id of COMMANDERS) if (ladder[`${id}/rookie`] < ladder[`${id}/veteran`]) {
  console.log(`  ${id}: rookies are not easier than veterans`);
  failures++;
}

console.log(`\nLongest battle ${longest.toFixed(0)} s. Unfinished battles or ladder faults: ${failures}.`);
if (failures) process.exit(1);
