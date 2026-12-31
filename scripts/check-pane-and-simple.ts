/*
 * Pane & Simple's balance check: a careful player at every pace of Classic
 * and Endless, every puzzle solved by its own answer, and the three rivals
 * against each other, so that their skills can be seen to rise.
 *
 *   npx tsx scripts/check-pane-and-simple.ts
 */

import { Duel } from "../lib/pane-and-simple/duel";
import { createRival, type Skill } from "../lib/pane-and-simple/rival";
import { PUZZLES, puzzlePlan, dailyPlan, solves } from "../lib/pane-and-simple/puzzles";
import { advise, LEVEL_IDS, Timed } from "../lib/pane-and-simple/timed";

const TICK = 1 / 60;
let failures = 0;
const fail = (message: string) => {
  failures++;
  console.log(`  FAIL ${message}`);
};

/** Someone who presses the right key at once, every time: the most a level allows. */
function playTimed(mode: "classic" | "endless", level: (typeof LEVEL_IDS)[number], seed: number) {
  const round = new Timed(mode, level, `check/${seed}`);
  while (!round.over && round.seconds < 1200) {
    const lean = advise(round);
    if (lean) round.lean(lean);
    round.update(TICK);
  }
  if (!round.over) fail(`${mode} ${level} ${seed} never ended`);
  return round;
}

const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

for (const mode of ["classic", "endless"] as const)
  for (const level of mode === "classic" ? LEVEL_IDS : (["steady"] as const)) {
    const rounds = Array.from({ length: 30 }, (_, i) => playTimed(mode, level, i));
    const lit = average(rounds.map((r) => r.lit));
    console.log(`${mode} ${level}: ${lit.toFixed(1)} flowers, ${average(rounds.map((r) => r.seconds)).toFixed(0)} s, ${average(rounds.map((r) => r.score)).toFixed(0)} points`);
    if (mode === "classic" && lit < 3.5) fail(`${level} is too hard even for a perfect hand`);
  }

const started = performance.now();
for (let n = 1; n <= PUZZLES; n++) {
  const plan = puzzlePlan(n);
  if (!solves(plan, plan.answer)) fail(`puzzle ${n} has no answer`);
  if (solves(plan, [])) fail(`puzzle ${n} solves itself`);
}
console.log(`${PUZZLES} puzzles made in ${(performance.now() - started).toFixed(0)} ms`);
let slowest = 0;
for (let day = 0; day < 400; day++) {
  const from = performance.now();
  const plan = dailyPlan(day, day % 7);
  slowest = Math.max(slowest, performance.now() - from);
  if (!solves(plan, plan.answer)) fail(`daily ${day} has no answer`);
}
console.log(`400 dailies, the slowest ${slowest.toFixed(0)} ms to make`);

function duel(left: Skill, right: Skill, seed: number) {
  const round = new Duel(`check/${seed}`);
  const rivals = [createRival(left, 0, `${seed}`), createRival(right, 1, `${seed}`)];
  while (!round.over && round.seconds < 900) {
    for (const rival of rivals) rival.think(round, TICK);
    round.update(TICK);
  }
  if (!round.over) fail(`duel ${left} v ${right} ${seed} never ended`);
  return round;
}

for (const [weak, strong] of [["gentle", "fair"], ["fair", "sharp"], ["gentle", "sharp"]] as const) {
  // Both ends of the table, so neither side's corner is flattered.
  const rounds = Array.from({ length: 60 }, (_, i) => (i % 2 ? { round: duel(weak, strong, i), strongSide: 1 } : { round: duel(strong, weak, i), strongSide: 0 }));
  const won = rounds.filter(({ round, strongSide }) => round.winner === strongSide).length;
  console.log(`${strong} beats ${weak} ${won} of ${rounds.length}, ${average(rounds.map(({ round }) => round.seconds)).toFixed(0)} s a duel`);
  if (won < rounds.length * 0.55) fail(`${strong} is no better than ${weak}`);
}

process.exit(failures ? 1 : 0);
