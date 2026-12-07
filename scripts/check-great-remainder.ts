/*
 * The Great Remainder's mathematics, checked by trying every case.
 *
 *   npx tsx scripts/check-great-remainder.ts          the checks (exits 1 if one fails)
 *   npx tsx scripts/check-great-remainder.ts --days=3650   more Daily Riddles
 *
 * Boomerang: every number from 0 to 104 survives the round trip through its
 * three remainders, by the weights and by the general rebuild.
 * The Liar's Gear: with a fourth gear (11) every single lie on every number is
 * noticed; with a fifth (13) every single lie is pinned on the right gear and
 * the true number recovered; honest audiences are never accused.
 * Mind Duel: the solver wins every possible duel at every level within the
 * cards dealt, and the level's cards are not more generous than they need be.
 * Daily Riddles: every day for ten years has exactly one answer in range.
 * The 1978 program: the golden behaviours its mode must keep.
 */

import { createRng } from "../lib/kit/rng";
import { rebuild, remaindersOf, weightsFor } from "../lib/great-remainder/arithmetic";
import { boomerangAnswer, boomerangEngine, boomerangRemainders, BOOMERANG_CYCLE, formulaSteps } from "../lib/great-remainder/boomerang";
import { candidates, DUEL_LEVELS, DUEL_RULES, solverCardsFor } from "../lib/great-remainder/duel";
import { audienceAnswers, CORRECTING, DETECTING, liarEngine, readGears } from "../lib/great-remainder/liar";
import { answer1978, Original1978, readBasicNumber, THINKING_LOOP } from "../lib/great-remainder/original";
import { dailyRiddle, riddleIsFair, riddleShare, riddleSolutions } from "../lib/great-remainder/riddle";

const DAYS = Number(process.argv.find((a) => a.startsWith("--days="))?.slice(7) ?? 3653);
let failures = 0;
const fail = (message: string) => {
  failures++;
  console.log(`FAIL ${message}`);
};
const expect = (ok: boolean, message: string) => {
  if (!ok) fail(message);
};

/* ---------- Boomerang ---------- */

expect(weightsFor([3, 5, 7]).join() === "70,21,15", `weights are ${weightsFor([3, 5, 7])}, not 70, 21, 15`);
for (let n = 0; n < BOOMERANG_CYCLE; n++) {
  const r = boomerangRemainders(n);
  expect(boomerangAnswer(r) === n, `Boomerang: ${n} came back as ${boomerangAnswer(r)}`);
  expect(formulaSteps(r).result === n, `Boomerang formula steps: ${n} came back as ${formulaSteps(r).result}`);
}
expect(boomerangAnswer([2, 3, 2]) === 23, "Sunzi's riddle (2, 3, 2) should give 23");
const lessonRng = createRng("check/boomerang");
for (let i = 0; i < 300; i++) {
  for (const stage of [...boomerangEngine.lessons.map((l) => ({ kind: "lesson" as const, lesson: l.id })), { kind: "performance" as const }]) {
    const { given, answer } = boomerangEngine.exercise(stage, lessonRng);
    expect(rebuild(given.remainders, given.divisors) === answer && answer <= given.max, `Boomerang exercise ${JSON.stringify(given)} → ${answer}`);
    expect(boomerangEngine.judge(given, answer, answer).correct, "Boomerang: the right answer must be judged right");
  }
}
console.log("Boomerang: 105 round trips, Sunzi's 23, 1200 exercises");

/* ---------- The Liar's Gear ---------- */

let lies = 0;
for (let n = 0; n < BOOMERANG_CYCLE; n++) {
  for (const moduli of [DETECTING, CORRECTING]) {
    const honest = readGears(remaindersOf(n, moduli), moduli);
    expect(honest.kind === "honest" && honest.number === n, `Liar's Gear: honest ${n} on ${moduli} read as ${JSON.stringify(honest)}`);
  }
  const truth = remaindersOf(n, CORRECTING);
  CORRECTING.forEach((m, gear) => {
    for (let told = 0; told < m; told++) {
      if (told === truth[gear]) continue;
      lies++;
      const said = [...truth];
      said[gear] = told;
      const fourGears = said.slice(0, DETECTING.length);
      if (gear < DETECTING.length) {
        const four = readGears(fourGears, DETECTING);
        expect(four.kind === "lie", `four gears missed a lie on ${n}: gear ${gear} said ${told}`);
      }
      const five = readGears(said, CORRECTING);
      expect(five.kind === "caught" && five.gear === gear && five.number === n, `five gears misread a lie on ${n}: gear ${gear} said ${told} → ${JSON.stringify(five)}`);
    }
  });
}
// Three gears alone can never notice: every set of three remainders names a number.
expect(readGears([1, 3, 4], [3, 5, 7]).kind === "honest", "three gears should take any answers at face value");
const liarRng = createRng("check/liar");
for (let i = 0; i < 500; i++) {
  const n = liarRng.int(1, 104);
  const liar = liarRng.int(0, CORRECTING.length - 1);
  const said = audienceAnswers(n, CORRECTING, liar, liarRng);
  expect(said[liar] !== n % CORRECTING[liar], "audienceAnswers must change the liar's answer");
  for (const stage of liarEngine.lessons.map((l) => ({ kind: "lesson" as const, lesson: l.id }))) {
    const { given, answer } = liarEngine.exercise(stage, liarRng);
    expect(liarEngine.judge(given, answer, answer).correct, `Liar's Gear exercise judged wrong: ${JSON.stringify({ given, answer })}`);
  }
}
console.log(`Liar's Gear: ${lies} single lies, all caught with 3·5·7·11 and all named with 3·5·7·11·13`);

/* ---------- Mind Duel ---------- */

for (const level of DUEL_LEVELS) {
  const rules = DUEL_RULES[level];
  let worst = 0;
  let total = 0;
  for (let secret = 1; secret <= rules.max; secret++) {
    const cards = solverCardsFor(rules, secret);
    worst = Math.max(worst, cards);
    total += cards;
  }
  expect(worst <= rules.cards, `Mind Duel ${level}: the solver needs ${worst} cards, only ${rules.cards} are dealt`);
  expect(rules.cards - worst <= 2, `Mind Duel ${level}: ${rules.cards} cards is too generous for a solver that needs ${worst}`);
  console.log(`Mind Duel ${rules.title} (1–${rules.max}, divisors ${rules.divisors[0]}–${rules.divisors.at(-1)}): solver worst ${worst}, mean ${(total / rules.max).toFixed(2)}, cards ${rules.cards}`);
}
expect(candidates(DUEL_RULES.grand, []).length === 1000, "a Grand Master duel starts with 1000 candidates");

/* ---------- Daily Riddles ---------- */

const start = new Date(2026, 11, 7, 12);
const sceneCount = new Map<string, number>();
for (let d = 0; d < DAYS; d++) {
  const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d, 12);
  const riddle = dailyRiddle(date);
  const solutions = riddleSolutions(riddle);
  expect(riddleIsFair(riddle) && solutions[0] === riddle.answer, `Daily Riddle #${riddle.number} (${riddle.key}) has answers ${solutions}`);
  sceneCount.set(riddle.scene.id, (sceneCount.get(riddle.scene.id) ?? 0) + 1);
}
const first = dailyRiddle(start);
expect(first.number === 1, `the first Daily Riddle should be #1, is #${first.number}`);
console.log(`Daily Riddles: ${DAYS} days, each with exactly one answer; scenes ${[...sceneCount].map(([k, v]) => `${k} ${v}`).join(", ")}`);
console.log(`  today's share:\n${riddleShare(first, { solved: true, tries: 2 })}`);

/* ---------- The 1978 program ---------- */

expect(THINKING_LOOP === 1500, "the thinking loop is 1500 turns");
expect(answer1978(0, 0, 0).value === 0, "1978: 0, 0, 0 gives 0");
expect(answer1978(0, 0, 0).value === boomerangRemainders(105).reduce((a, b) => a + b, 0), "1978: 105 has remainders 0, 0, 0 and so gives 0");
expect(answer1978(0, 5, 0).value === 105, "1978: a sum of exactly 105 is left alone");
for (let n = 1; n <= 104; n++) {
  const [a, b, c] = boomerangRemainders(n);
  expect(answer1978(a, b, c).value === n, `1978: ${n} round trip`);
}
expect(answer1978(4, 3, 3).value === 73, "1978: a too-big remainder off by one divisor still lands right (4 for 1 by 3)");
expect(answer1978(5, 0, 0).value === 35, "1978: remainder 5 by 3 is taken and gives 35, which has remainder 2 by 3");
expect(answer1978(-1, 0, 0).value === -70, "1978: negative remainders give negative answers");
expect(answer1978(2, 4, 6).value === 104 && answer1978(2, 4, 6).subtractions === 2, "1978: 2, 4, 6 takes 105 away twice");
expect(readBasicNumber(" 3 ") === 3 && readBasicNumber("-2.5") === -2.5 && readBasicNumber("1E2") === 100, "1978: INPUT reads signs, decimals and exponents");
expect(readBasicNumber("three") === null && readBasicNumber("") === null, "1978: words get REDO FROM START");

const program = new Original1978();
program.take();
for (const r of ["5", "0", "0"]) program.submit(r);
const said = program.take();
expect(
  said.some((h) => h.kind === "thinking" && h.loops === 1500),
  "1978: it says it is thinking, and loops 1500 times",
);
expect(
  said.some((h) => h.kind === "answer" && h.value === 350 - 315),
  "1978: impossible remainders are taken (5, 0, 0 → 35)",
);
program.submit("yes");
expect(
  program.take().some((h) => h.kind === "confused"),
  "1978: lower-case yes is not understood",
);
program.submit("NO");
expect(
  program.take().some((h) => h.kind === "blamed"),
  "1978: NO blames the player's arithmetic",
);
expect(program.phase === "remainder", "1978: it goes round again after every answer");
console.log("1978 program: golden behaviours hold");

if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nAll Great Remainder checks passed");
