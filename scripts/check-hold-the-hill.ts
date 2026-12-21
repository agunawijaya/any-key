/*
 * Hold the Hill's engine, by hand-worked arithmetic and by simulation.
 *
 *   npx tsx scripts/check-hold-the-hill.ts
 *
 * Prints a worked flight, the field for each start-up seed 96..110 (the range
 * the 1982 program's clock-based seeding produces), the near-miss table, the
 * misfire, and how many shots the methodical commander needs over 200 fields.
 * Exits 1 if a hand-worked figure is off.
 */

import { kitRandom, type Random } from "../lib/hold-the-hill/basic";
import { fire, startBattle, startWar1982, type Battle, type Side, type WindChoice } from "../lib/hold-the-hill/battle";
import { commanderById, commanderView, scriptedPlayer, type Commander } from "../lib/hold-the-hill/commander";
import { generateField } from "../lib/hold-the-hill/field";
import { flyShell, nearMissOf } from "../lib/hold-the-hill/flight";
import { RULES_1982 } from "../lib/hold-the-hill/rules";
import { RULES_CLASSIC } from "../lib/hold-the-hill/session";
import { FIXTURE_SEEDS, loadFixture, mergeReports, replaySeed } from "../tests/unit/hold-the-hill-replay";

let failures = 0;

function expectClose(label: string, actual: number, wanted: number, tolerance: number): void {
  const ok = Math.abs(actual - wanted) <= tolerance;
  if (!ok) failures += 1;
  console.log(`  ${ok ? "ok  " : "FAIL"} ${label}: ${actual.toFixed(4)} (worked by hand: ${wanted})`);
}

function flightExample(): void {
  console.log("Flight, left gun at 50 on ground 10, angle 45, speed 100, no wind");
  const heights = new Float64Array(321).fill(10);
  const { steps, end } = flyShell({ heights, bases: [50, 250], side: 0, angle: 45, speed: 100, wind: 0, men: 100, enemyMen: 100, rules: RULES_1982 });
  expectClose("step 1 x", steps[0].x, 52.150447, 0.001);
  expectClose("step 1 y", steps[0].y, 12.057259, 0.001);
  expectClose("step 2 x", steps[1].x, 54.303761, 0.001);
  expectClose("step 2 y", steps[1].y, 14.042518, 0.001);
  console.log(`  ${steps.length} steps, ends: ${end.kind} at x ${"x" in end ? end.x.toFixed(2) : "-"}`);
}

function fieldsBySeed(): void {
  console.log("Fields from start-up seeds 96..110: shelves, guns, peak, shape");
  for (let seed = 96; seed <= 110; seed++) {
    const { random } = startWar1982(seed);
    const field = generateField(random, RULES_1982);
    const [x1, x2] = field.shelves;
    console.log(
      `  ${seed}: shelves ${x1}/${x2} guns ${field.bases.join("/")} heights ${field.heights[1].toFixed(1)}/${field.heights[320].toFixed(1)}` +
        ` peak ${field.peak.x}@${field.peak.height.toFixed(1)} ${field.shape}`,
    );
  }
}

function nearMissTable(): void {
  console.log("Near misses, men killed by distance 1..8");
  for (const men of [100, 50, 20]) {
    const row = Array.from({ length: 8 }, (_, i) => nearMissOf(101 + i, 100, men, RULES_1982)?.killed ?? -1);
    console.log(`  ${String(men).padStart(3)} men: ${row.join(" ")}`);
  }
  const first = nearMissOf(101, 100, 100, RULES_1982)?.killed;
  if (first !== 50) failures += 1;
}

function misfire(): void {
  console.log("Misfire with 5 men");
  const heights = new Float64Array(321).fill(10);
  const result = flyShell({ heights, bases: [50, 250], side: 0, angle: 70, speed: 120, wind: -33, men: 5, enemyMen: 100, rules: RULES_1982 });
  expectClose("second step x", result.steps[1].x, 50.0128, 0.0005);
  expectClose("second step y", result.steps[1].y, 9.856, 0.0005);
  const ok = result.end.kind === "own-base" && result.steps.length === 2 && result.windAfter === 1;
  if (!ok) failures += 1;
  console.log(`  ${ok ? "ok  " : "FAIL"} ends on its own base after ${result.steps.length} steps, wind left at ${result.windAfter}`);
}

const PASS = { angle: 1, speed: 3000 };
const SHOT_LIMIT = 40;
const FIELDS = 400;
const STEADY: WindChoice = { kind: "fixed" };
const VARYING: WindChoice = { kind: "varying", level: 10 };

type Gunner = { name: string; make: (seed: string) => Commander };

const GUNNERS: Gunner[] = [
  ...(["cautious", "aggressive", "methodical"] as const).map((id) => ({ name: id, make: (seed: string) => commanderById(id, kitRandom(`${seed}/${id}`)) })),
  { name: "scripted", make: () => scriptedPlayer() },
];

/** One gunner alone against the other base: the other side's turns are spent on shells that leave the field. */
function shotsToHit(gunner: Gunner, seed: string, side: Side, choice: WindChoice): number {
  const random: Random = kitRandom(seed);
  let battle: Battle = startBattle(random, RULES_CLASSIC, choice, side);
  const aim = gunner.make(seed);
  let own = 0;
  while (!battle.outcome && own < SHOT_LIMIT) {
    if (battle.turn === side) {
      battle = fire(battle, random, aim(commanderView(battle, side)));
      own += 1;
    } else {
      battle = fire(battle, random, PASS);
    }
  }
  return battle.outcome?.winner === side ? own : SHOT_LIMIT + 1;
}

function quantile(sorted: number[], share: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * share))];
}

function shotsToHitStats(gunner: Gunner, label: string, choice: WindChoice): void {
  const counts = Array.from({ length: FIELDS }, (_, i) => shotsToHit(gunner, `hill-${i}`, (i % 2) as Side, choice)).sort((a, b) => a - b);
  const within = (limit: number) => ((100 * counts.filter((n) => n <= limit).length) / counts.length).toFixed(0).padStart(3);
  const hits = counts.filter((n) => n <= SHOT_LIMIT);
  const mean = hits.reduce((sum, n) => sum + n, 0) / hits.length;
  console.log(
    `  ${gunner.name.padEnd(10)} ${label.padEnd(8)} median ${String(quantile(counts, 0.5)).padStart(2)}  mean ${mean.toFixed(1).padStart(4)}  ` +
      `quartiles ${quantile(counts, 0.25)}-${quantile(counts, 0.75)}  90th ${String(quantile(counts, 0.9)).padStart(2)}  ` +
      `within 5: ${within(5)}%  within 15: ${within(15)}%  never in ${SHOT_LIMIT}: ${counts.length - hits.length}`,
  );
}

/** A full battle through fire(): the first gunner sits where `leftSeat` says, the first shot is `firstSide`'s. Returns whether `a` won. */
function duelWon(a: Gunner, b: Gunner, i: number): boolean {
  const aSide = ((i >> 1) % 2) as Side;
  const choice = (i >> 2) % 2 === 0 ? STEADY : VARYING;
  const random = kitRandom(`duel-${i}`);
  let battle = startBattle(random, RULES_CLASSIC, choice, (i % 2) as Side);
  const aims: [Commander, Commander] = aSide === 0 ? [a.make(`duel-${i}/a`), b.make(`duel-${i}/b`)] : [b.make(`duel-${i}/b`), a.make(`duel-${i}/a`)];
  while (!battle.outcome) battle = fire(battle, random, aims[battle.turn](commanderView(battle, battle.turn)));
  return battle.outcome.winner === aSide;
}

function winRates(): void {
  const names = GUNNERS.map((g) => g.name);
  console.log(`  Win rate of the row against the column, ${FIELDS} full battles each (alternating first shooter, seat and wind kind)`);
  console.log(`  ${"".padEnd(11)}${names.map((n) => n.padStart(11)).join("")}`);
  for (const row of GUNNERS) {
    const cells = GUNNERS.map((col) => {
      if (row === col) return "-".padStart(11);
      const wins = Array.from({ length: FIELDS }, (_, i) => duelWon(row, col, i)).filter(Boolean).length;
      return `${((100 * wins) / FIELDS).toFixed(0)}%`.padStart(11);
    });
    console.log(`  ${row.name.padEnd(11)}${cells.join("")}`);
  }
}

function commanderSection(): void {
  console.log(`Commanders, shots to hit over ${FIELDS} kit-seeded fields (first shooter alternates)`);
  for (const [label, choice] of [["steady", STEADY], ["varying", VARYING]] as const) {
    for (const gunner of GUNNERS) shotsToHitStats(gunner, label, choice);
  }
  winRates();
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

const percent = (part: number, whole: number) => `${((100 * part) / whole).toFixed(2)}%`;

/** The engine against the unmodified program's recorded runs (the fixture made in PC-BASIC). */
function faithfulness(): void {
  const report = mergeReports(FIXTURE_SEEDS.map((seed) => replaySeed(loadFixture(), seed)));
  failures += report.problems.length;
  const worst = (diffs: number[]) => diffs.reduce((a, b) => Math.max(a, b), 0).toExponential(1);
  console.log("Faithfulness to the 1982 program (PC-BASIC fixture, seeds 96..110)");
  console.log(`  shots compared: ${report.shots} in ${report.battles} battles; disagreements: ${report.problems.length}`);
  console.log(`  same step count and ending: ${report.sameFlightShape}/${report.shots} (${percent(report.sameFlightShape, report.shots)})`);
  console.log(`  same subscript sequence: ${report.sameSubscripts}/${report.shotsWithSteps} (${percent(report.sameSubscripts, report.shotsWithSteps)})`);
  console.log(
    `  relative difference over ${report.xDiffs.length} steps: x max ${worst(report.xDiffs)} median ${median(report.xDiffs).toExponential(1)}, ` +
      `y max ${worst(report.yDiffs)} median ${median(report.yDiffs).toExponential(1)}`,
  );
  console.log(`  next first shooter matches: ${report.nextShooterMatches}/${report.nextShooterChecked} battles`);
  for (const problem of report.problems.slice(0, 5)) console.log(`  FAIL ${problem}`);
}

if (!process.argv.includes("commanders")) {
  flightExample();
  fieldsBySeed();
  nearMissTable();
  misfire();
  faithfulness();
}
commanderSection();

if (failures > 0) {
  console.log(`${failures} hand-worked check(s) failed`);
  process.exit(1);
}
console.log("all hand-worked checks pass");
