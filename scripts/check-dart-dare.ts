/*
 * Dart Dare's meter, rules and the 1978 program, by calculation and simulation.
 *
 *   npx tsx scripts/check-dart-dare.ts            the checks (exits 1 if a target is missed)
 *   npx tsx scripts/check-dart-dare.ts --n=200000 more darts per calibration cell
 *
 * The meter: with average timing every throw meets its 1978 chances (±2 points
 * a ring, an average of 18 ± 0.5) in both meter types, with reduced motion on
 * and off; Fast keeps the widest spread at every skill; no throw beats
 * another outright at any skill.
 * The rules: Clutch against each pure strategy in two- and four-seat games.
 * The 1978 program: the lost throw, never ten, 0 accepted, end-of-round
 * winners, the eleventh winner and the twenty-first name.
 */

import { openingChance } from "../lib/dart-dare/clutch";
import { dailyFor, rivalSeat } from "../lib/dart-dare/daily";
import { recordThrow, startMatch, throwStream, winnersOf } from "../lib/dart-dare/match";
import { calibrate, type MeterType } from "../lib/dart-dare/meter";
import { averageOf, ORIGINAL_ODDS, THROW_STYLES, type Points, type ThrowStyle } from "../lib/dart-dare/odds";
import { branchFor, Bullseye1978, pointsFor, type Happening } from "../lib/dart-dare/original";
import { rivalChoice } from "../lib/dart-dare/rivals";
import { POLICIES, soloThrows, winShares, type Policy } from "../lib/dart-dare/sim";
import { SPRINT_PARS } from "../lib/dart-dare/sprint";
import { modelledRelease, modelledThrow, needleStart, resolveThrow } from "../lib/dart-dare/throw";
import { createRng } from "../lib/kit/rng";

const N = Number(process.argv.find((a) => a.startsWith("--n="))?.slice(4) ?? 60000);
const GAMES = Math.max(2000, Math.round(N / 15));
let failures = 0;
const fail = (message: string) => {
  failures++;
  console.log(`FAIL ${message}`);
};
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const OUTCOMES: Points[] = [40, 30, 20, 10, 0];

/* ---------- The 1978 chances ---------- */

console.log("The 1978 chances");
for (const style of THROW_STYLES) {
  const avg = averageOf(ORIGINAL_ODDS[style]);
  console.log(`  ${style}: average ${avg} points a dart`);
  if (Math.abs(avg - 18) > 1e-9) fail(`${style} does not average 18`);
}
if (ORIGINAL_ODDS.fast[10] !== 0) fail("the fast throw can score 10");

/* ---------- The meter ---------- */

type Cell = { shares: Record<Points, number>; mean: number; sd: number };

function measure(style: ThrowStyle, meter: MeterType, skill: number, reduced: boolean, n: number): Cell {
  const calibration = calibrate(style, meter, reduced);
  const base = `check/${style}/${meter}/${skill}/${reduced}`;
  const counts: Record<Points, number> = { 40: 0, 30: 0, 20: 0, 10: 0, 0: 0 };
  let sum = 0;
  let squares = 0;
  for (let i = 0; i < n; i++) {
    // Every dart has its own stream, as in a game; its forks never repeat another dart's.
    const rng = createRng(`${base}/${i}`);
    const { points } = resolveThrow(calibration, modelledRelease(calibration, rng, skill), rng).scored;
    counts[points]++;
    sum += points;
    squares += points * points;
  }
  const mean = sum / n;
  const shares = Object.fromEntries(OUTCOMES.map((p) => [p, counts[p] / n])) as Record<Points, number>;
  return { shares, mean, sd: Math.sqrt(squares / n - mean * mean) };
}

console.log("\nAverage timing meets 1978 (shares 40/30/20/10/miss, average)");
for (const meter of ["one-click", "pro"] as const) {
  for (const reduced of [false, true]) {
    for (const style of THROW_STYLES) {
      const cell = measure(style, meter, 1, reduced, N);
      const line = OUTCOMES.map((p) => (cell.shares[p] * 100).toFixed(1)).join(" / ");
      console.log(`  ${meter.padEnd(9)} ${reduced ? "reduced" : "full   "} ${style.padEnd(10)} ${line}  avg ${cell.mean.toFixed(2)}`);
      for (const p of OUTCOMES) {
        if (Math.abs(cell.shares[p] * 100 - ORIGINAL_ODDS[style][p]) > 2) fail(`${meter} ${style} ${reduced ? "(reduced motion) " : ""}misses the ${p} ring by more than 2 points`);
      }
      if (Math.abs(cell.mean - 18) > 0.5) fail(`${meter} ${style} averages ${cell.mean.toFixed(2)}, not 18 ± 0.5`);
    }
  }
}

/** True when `a` is at least as likely as `b` to reach every score, and more likely to reach one. */
function dominates(a: Cell, b: Cell): boolean {
  let atLeast = 0;
  let strictly = false;
  let aTail = 0;
  let bTail = 0;
  for (const p of OUTCOMES) {
    aTail += a.shares[p];
    bTail += b.shares[p];
    if (aTail + 0.002 < bTail) return false;
    if (aTail > bTail + 0.002) strictly = true;
    atLeast++;
  }
  return atLeast === OUTCOMES.length && strictly;
}

console.log("\nAcross skill (average ± spread); lower skill numbers are sharper");
const SKILLS = [0.4, 0.7, 1, 1.5, 2.5];
for (const meter of ["one-click", "pro"] as const) {
  for (const skill of SKILLS) {
    const cells = Object.fromEntries(THROW_STYLES.map((s) => [s, measure(s, meter, skill, false, Math.round(N / 2))])) as Record<ThrowStyle, Cell>;
    console.log(`  ${meter.padEnd(9)} ${String(skill).padEnd(4)} ${THROW_STYLES.map((s) => `${s} ${cells[s].mean.toFixed(1)} ± ${cells[s].sd.toFixed(1)}`).join("   ")}`);
    if (!(cells.fast.sd > cells.controlled.sd && cells.fast.sd > cells.underarm.sd)) fail(`${meter} at skill ${skill}: Fast is not the widest throw`);
    for (const a of THROW_STYLES) for (const b of THROW_STYLES) if (a !== b && dominates(cells[a], cells[b])) fail(`${meter} at skill ${skill}: ${a} beats ${b} at every score`);
    const means = THROW_STYLES.map((s) => cells[s].mean);
    if (Math.max(...means) - Math.min(...means) > 5) fail(`${meter} at skill ${skill}: the averages are more than 5 points apart`);
  }
}

/* ---------- Determinism ---------- */

console.log("\nThe same stream, the same dart");
{
  const a = modelledThrow("underarm", "pro", createRng("same"));
  const b = modelledThrow("underarm", "pro", createRng("same"));
  if (JSON.stringify(a) !== JSON.stringify(b)) fail("a throw from the same stream came out differently");
  const day = dailyFor(new Date(2026, 11, 9));
  const play = () => {
    let state = startMatch({ seed: day.seed, seats: day.rivals.map(rivalSeat) });
    while (!state.winners) {
      const rng = throwStream(state);
      const seat = state.config.seats[state.turn];
      const style = seat.kind === "cpu" ? rivalChoice(seat.rival, state, rng) : "controlled";
      state = recordThrow(state, style, modelledThrow(style, "one-click", rng).scored.points);
    }
    return { scores: state.scores, needle: needleStart(throwStream(startMatch({ seed: day.seed, seats: [rivalSeat("clutch")] }))) };
  };
  const first = play();
  const second = play();
  console.log(`  Daily #${day.number} (${day.rivals.join(" and ")}): ${first.scores.join(" to ")}`);
  if (JSON.stringify(first) !== JSON.stringify(second)) fail("the same daily played out two ways");
}

/* ---------- Rules ---------- */

console.log("\nRules");
if (JSON.stringify(winnersOf([210, 220, 190], 200)) !== "[1]") fail("the higher score over the line should win");
if (JSON.stringify(winnersOf([220, 220, 230], 200)) !== "[2]") fail("the highest over the line should win");
if (JSON.stringify(winnersOf([220, 220], 200)) !== "[0,1]") fail("equal scores over the line should share");
{
  // The first seat crosses the line; the second still throws, and passes it.
  let s = startMatch({ seed: "rules", seats: [rivalSeat("daredevil"), rivalSeat("steady")] });
  s = { ...s, scores: [180, 190] };
  s = recordThrow(s, "fast", 30);
  if (s.winners) fail("a winner was called before the round was over");
  s = recordThrow(s, "fast", 40);
  if (JSON.stringify(s.winners) !== "[1]") fail("the last seat's dart should count before winners are called");
}

/* ---------- Strategies ---------- */

console.log("\nDarts to 200, alone (1978 chances, average timing)");
const SOLO: Policy[] = [POLICIES.fast, POLICIES.controlled, POLICIES.underarm];
for (const policy of SOLO) {
  const darts = soloThrows(policy, GAMES, `solo/${policy.name}`).sort((a, b) => a - b);
  const mean = darts.reduce((a, b) => a + b, 0) / darts.length;
  const within = SPRINT_PARS.map((par) => `${par}: ${pct(darts.filter((d) => d <= par).length / darts.length)}`).join("  ");
  console.log(`  ${policy.name.padEnd(18)} mean ${mean.toFixed(2)}, median ${darts[darts.length >> 1]}, fastest ${darts[0]}   within par ${within}`);
}

console.log(`\nClutch against pure strategies (${GAMES} games each, seats rotated)`);
console.log(`  a duel between two perfect Clutches: the first thrower wins ${pct(openingChance(200))}`);
for (const policy of SOLO) {
  const [clutch, other] = winShares([POLICIES.clutch, policy], GAMES, `duel/${policy.name}`);
  console.log(`  Clutch ${pct(clutch)} against ${policy.name} ${pct(other)}`);
  if (clutch <= 0.52) fail(`Clutch does not beat ${policy.name} in a duel`);
}
for (const [a, b] of [
  [POLICIES.fast, POLICIES.controlled],
  [POLICIES.fast, POLICIES.underarm],
  [POLICIES.controlled, POLICIES.underarm],
] as const) {
  const [x, y] = winShares([a, b], GAMES, `pure/${a.name}/${b.name}`);
  console.log(`  ${a.name} ${pct(x)} against ${b.name} ${pct(y)}`);
}
{
  const field = [POLICIES.clutch, POLICIES.fast, POLICIES.controlled, POLICIES.underarm];
  const shares = winShares(field, GAMES, "four");
  console.log(`  four seats: ${field.map((p, i) => `${p.name} ${pct(shares[i])}`).join(", ")}`);
  if (shares[0] <= Math.max(...shares.slice(1))) fail("Clutch does not lead a four-seat game");
}

/* ---------- The 1978 program ---------- */

console.log("\nThe 1978 program");
{
  // ON T GOTO 200, 210, 200: only 2 reaches the controlled odds.
  const branches = [0, 0.4, 1, 1.4, 1.5, 2, 2.4, 2.5, 3].map((t) => `${t}→${branchFor(t)}`).join(" ");
  console.log(`  branches: ${branches}`);
  if (branchFor(3) !== 200 || branchFor(0) !== 200 || branchFor(2) !== 210) fail("the throw branch is off");

  const counts: Record<number, Record<Points, number>> = { 200: { 40: 0, 30: 0, 20: 0, 10: 0, 0: 0 }, 210: { 40: 0, 30: 0, 20: 0, 10: 0, 0: 0 } };
  const rng = createRng("1978-odds");
  for (let i = 0; i < N; i++) for (const branch of [200, 210] as const) counts[branch][pointsFor(branch, rng.float())]++;
  console.log(`  line 200 (throws 1 and 3): ${OUTCOMES.map((p) => pct(counts[200][p] / N)).join(" / ")}`);
  console.log(`  line 210 (throw 2):        ${OUTCOMES.map((p) => pct(counts[210][p] / N)).join(" / ")}`);
  if (counts[200][10] !== 0) fail("line 200 scored a 10");
  if (pointsFor(200, 0.5) !== 20 || pointsFor(200, 0.4999) !== 0 || pointsFor(200, 0.65) !== 40) fail("line 200's thresholds are off");
  if (pointsFor(210, 0.01) !== 10 || pointsFor(210, 0.0099) !== 0 || pointsFor(210, 0.99) !== 40) fail("line 210's thresholds are off");

  const run = (inputs: string[]) => {
    const machine = new Bullseye1978("check");
    const out: Happening[] = [...machine.start()];
    for (const input of inputs) out.push(...machine.submit(input));
    return { machine, out };
  };
  {
    const { machine, out } = run(["1", "SOLO", "0", ""]);
    const thrown = out.filter((h) => h.kind === "thrown");
    if (thrown.length !== 2 || !machine.secrets.zero) fail("0 and an empty answer should both throw");
  }
  {
    const { out } = run(["1", "SOLO", "4", "-1", "x"]);
    if (out.filter((h) => h.kind === "refused").length !== 2 || !out.some((h) => h.kind === "redo")) fail("4 and -1 should be refused, x asked again");
  }
  {
    const names = Array.from({ length: 21 }, (_, i) => `P${i + 1}`);
    const { machine, out } = run(["21", ...names]);
    if (!out.some((h) => h.kind === "subscript" && h.line === 130) || machine.names.length !== 20) fail("the twenty-first name should stop the program at line 130");
  }
  {
    const machine = new Bullseye1978("check");
    machine.start();
    machine.submit("0");
    machine.tick();
    machine.tick();
    if (machine.phase !== "endless" || machine.round !== 3) fail("no players should loop for ever");
    machine.interrupt();
    if (machine.phase !== "stopped") fail("Ctrl+C should stop the endless rounds");
  }
  {
    // Twenty players on throw 2 until someone wins: how often do more than ten cross together?
    let overflows = 0;
    const games = 300;
    for (let g = 0; g < games; g++) {
      const machine = new Bullseye1978(`overflow/${g}`);
      machine.start();
      machine.submit("20");
      for (let i = 0; i < 20; i++) machine.submit(`P${i}`);
      let winners: Happening | undefined;
      while (machine.phase === "throw") winners = machine.submit("2").find((h) => h.kind === "winners") ?? winners;
      if (winners?.kind === "winners") {
        if (winners.overflow) overflows++;
        if (winners.winners.some((w) => w.score < 200)) fail("a 1978 winner was under 200");
      } else fail("a twenty-player 1978 game never ended");
    }
    console.log(`  twenty players on throw 2: more than ten winners at once in ${pct(overflows / games)} of games`);
    // Dice that always land in the gold: all twelve cross in round five, and the list overflows.
    const lucky = new Bullseye1978(() => 0.999);
    lucky.start();
    lucky.submit("12");
    for (let i = 0; i < 12; i++) lucky.submit(`P${i}`);
    let out: Happening[] = [];
    while (lucky.phase === "throw") out = lucky.submit("1");
    const end = out.find((h) => h.kind === "winners");
    if (!out.some((h) => h.kind === "subscript" && h.line === 310) || end?.kind !== "winners" || end.winners.length !== 12) fail("twelve winners at once should overflow at line 310 and all be announced");
  }
}

/* ---------- 1978 strategies ---------- */

console.log("\n1978 as it played (throw 3 is throw 1)");
{
  const fast: Policy = { name: "1 every time", choose: () => "fast" };
  const controlled: Policy = { name: "2 every time", choose: () => "controlled" };
  const [x, y] = winShares([fast, controlled], GAMES, "1978");
  console.log(`  ${fast.name} ${pct(x)} against ${controlled.name} ${pct(y)}`);
}

console.log(failures ? `\n${failures} check(s) failed` : "\nAll Dart Dare checks pass");
process.exit(failures ? 1 : 0);
