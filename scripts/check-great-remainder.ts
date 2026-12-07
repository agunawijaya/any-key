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
 * Mind Cards: each card carries exactly the numbers with its binary digit,
 * and the heads of a number's cards add up to it, for six and seven cards.
 * The Undo Machine: the chain run backwards brings every start from −50 to
 * 200 home, the 1978 one-line formula agrees, only 22, 47, 72 and 97 (of
 * 1–100) stay whole; the 1978 Undo program's golden behaviours.
 * 21 Cards: every card from every place ends in the middle after three
 * deals, each deal levels one balanced base-three digit, and Gergonne's
 * slots send any card of 27 to any place.
 */

import { createRng } from "../lib/kit/rng";
import { rebuild, remaindersOf, weightsFor } from "../lib/great-remainder/arithmetic";
import { boomerangAnswer, boomerangEngine, boomerangRemainders, BOOMERANG_CYCLE, formulaSteps } from "../lib/great-remainder/boomerang";
import { candidates, DUEL_LEVELS, DUEL_RULES, solverCardsFor } from "../lib/great-remainder/duel";
import { audienceAnswers, CORRECTING, DETECTING, liarEngine, readGears } from "../lib/great-remainder/liar";
import { answer1978, Original1978, readBasicNumber, THINKING_LOOP } from "../lib/great-remainder/original";
import { dailyRiddle, riddleIsFair, riddleShare, riddleSolutions } from "../lib/great-remainder/riddle";
import { addHeads, APPRENTICE_CARDS, cardHead, cardNumbers, cardsHolding, mindCardsEngine, SHOW_CARDS, topNumber } from "../lib/great-remainder/mind-cards";
import { apply, CHAIN_1978, formula1978, fraction, isWhole, readFraction, runChain, show, staysWhole1978, undo, undoEngine, wholeChain } from "../lib/great-remainder/undo";
import { basicPrint, guess1978, UndoMachine1978, type Happening1978 } from "../lib/great-remainder/undo-1978";
import {
  balancedDigits,
  columnOf,
  deal,
  fromMiddle,
  gather,
  GERGONNE_DECK,
  middlePlace,
  MIDDLE_SLOT,
  placeAfter,
  plainDigits,
  SHOW_DECK,
  slotsFor,
  twentyOneEngine,
  type Slot,
} from "../lib/great-remainder/twenty-one";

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

/* ---------- Mind Cards ---------- */

for (const cards of [SHOW_CARDS, APPRENTICE_CARDS]) {
  const top = topNumber(cards);
  for (let place = 0; place < cards; place++) {
    const numbers = cardNumbers(place, cards);
    expect(numbers.length === 2 ** (cards - 1), `Mind Cards: the ${cardHead(place)}-card of ${cards} holds ${numbers.length} numbers`);
    expect(numbers[0] === cardHead(place), `Mind Cards: the ${cardHead(place)}-card should start with its head`);
    for (let n = 1; n <= top; n++) expect(numbers.includes(n) === (Math.floor(n / 2 ** place) % 2 === 1), `Mind Cards: ${n} on the ${cardHead(place)}-card of ${cards}`);
  }
  for (let n = 1; n <= top; n++) expect(addHeads(cardsHolding(n, cards)) === n, `Mind Cards: ${n} rebuilt as ${addHeads(cardsHolding(n, cards))} from ${cards} cards`);
}
expect(cardNumbers(5).join() === Array.from({ length: 32 }, (_, i) => 32 + i).join(), "Mind Cards: the 32-card is 32 to 63");
expect(addHeads(cardsHolding(45)) === 45 && cardsHolding(45).join() === "0,2,3,5", "Mind Cards: 45 is on the 1, 4, 8 and 32 cards");
const mindRng = createRng("check/mind-cards");
for (let i = 0; i < 300; i++) {
  for (const stage of [...mindCardsEngine.lessons.map((l) => ({ kind: "lesson" as const, lesson: l.id })), { kind: "performance" as const }]) {
    const { given, answer } = mindCardsEngine.exercise(stage, mindRng);
    expect(answer >= 1 && answer <= topNumber(given.cards) && addHeads(given.chosen) === answer, `Mind Cards exercise ${JSON.stringify(given)} → ${answer}`);
    expect(mindCardsEngine.judge(given, answer, answer).correct, "Mind Cards: the right answer must be judged right");
  }
}
console.log("Mind Cards: six cards hold 1–63 and seven hold 1–127, every card checked number by number");

/* ---------- The Undo Machine ---------- */

let roundTrips = 0;
for (let start = -50; start <= 200; start++) {
  const values = runChain(fraction(start), CHAIN_1978);
  const result = values[CHAIN_1978.length];
  const back = undo(result, CHAIN_1978);
  expect(back.n === start && back.d === 1, `Undo: ${start} came back as ${show(back)}`);
  expect(Math.abs(formula1978(result.n / result.d) - start) < 1e-9, `Undo: the 1978 formula gives ${formula1978(result.n / result.d)} for ${start}`);
  expect(staysWhole1978(start) === ((((start - 22) % 25) + 25) % 25 === 0), `Undo: ${start} whole all the way? ${staysWhole1978(start)}`);
  roundTrips++;
}
const wholeStarts = Array.from({ length: 100 }, (_, i) => i + 1).filter(staysWhole1978);
expect(wholeStarts.join() === "22,47,72,97", `Undo: the whole starts in 1–100 are ${wholeStarts}`);
expect(show(runChain(fraction(7), CHAIN_1978)[6]) === "7.2" && show(fraction(1, 8)) === "0.125" && show(fraction(-7, 3)) === "-7/3", "Undo: numbers are shown as people write them");
expect(readFraction("7.2")?.n === 36 && readFraction("7,2")?.d === 5 && readFraction("36/5")?.n === 36 && readFraction("-0.5")?.n === -1 && readFraction("seven") === null && readFraction("") === null, "Undo: typed numbers are read exactly");
const undoRng = createRng("check/undo");
let chains = 0;
for (let i = 0; i < 2000; i++) {
  const start = undoRng.int(2, 30);
  const chain = wholeChain(start, undoRng.int(1, 7), undoRng);
  const values = runChain(fraction(start), chain);
  expect(values.every((v) => isWhole(v) && v.n >= 1 && v.n < 400 * 9), `Undo: a whole chain left whole numbers: ${values.map(show)}`);
  expect(undo(values.at(-1)!, chain).n === start, "Undo: a random chain undone");
  expect(chain.every((step, k) => k === 0 || step.op !== chain[k - 1].op), "Undo: no sum repeats the kind of the one before");
  chains++;
}
for (let i = 0; i < 300; i++) {
  for (const stage of [...undoEngine.lessons.map((l) => ({ kind: "lesson" as const, lesson: l.id })), { kind: "performance" as const }]) {
    const { given, answer } = undoEngine.exercise(stage, undoRng);
    expect(undo(given.result, given.chain).n === answer && undoEngine.judge(given, answer, answer).correct, `Undo exercise ${JSON.stringify(given)} → ${answer}`);
  }
}
expect(apply(fraction(8), { op: "÷", by: 5 }).d === 5, "Undo: dividing 8 by 5 leaves a fraction");
console.log(`Undo Machine: ${roundTrips} starts (−50 to 200) through the 1978 chain and back, formula agrees; whole starts ${wholeStarts}; ${chains} random chains`);

/* ---------- The 1978 Undo Machine ---------- */

const run1978 = (replies: string[]) => {
  const machine = new UndoMachine1978();
  const said: Happening1978[] = machine.take();
  for (const reply of replies) {
    machine.submit(reply);
    said.push(...machine.take());
  }
  return { machine, said, kinds: said.map((h) => h.kind) };
};
expect(run1978(["maybe"]).kinds.join() === "title,ready,shrugged,instructions,ask-result", "1978 Undo: any opening reply but YES still runs the trick");
expect(run1978(["YES"]).kinds.join() === "title,ready,instructions,ask-result", "1978 Undo: YES skips the remark");
const twelve = run1978(["YES", "12"]);
expect(twelve.said.some((h) => h.kind === "guess" && h.value === 22), "1978 Undo: 12 gives the guess 22");
expect(basicPrint(guess1978(7.2)) === "7" && guess1978(7.2) !== 7, "1978 Undo: 7.2 prints as 7, though single precision makes it a hair under");
expect(run1978(["YES", "12", "YES"]).said.some((h) => h.kind === "missing-line" && h.from === 130 && h.to === 500), "1978 Undo: YES to 'am I right' jumps to the missing line 500");
const told = run1978(["YES", "12", "yes", "50"]);
expect(told.kinds.includes("ask-start"), "1978 Undo: lower-case yes is taken as a no");
const working = told.said.find((h) => h.kind === "working");
expect(working?.kind === "working" && working.values.map(basicPrint).join() === "53,10.6,84.8,21.96,20.96", `1978 Undo: the chain forward from 50 (${working?.kind === "working" ? working.values.map(basicPrint) : ""})`);
expect(!told.kinds.includes("missing-line") && told.machine.phase === "believe", "1978 Undo: it never compares the start with the result it was given");
expect(run1978(["YES", "12", "NO", "50", "YES"]).said.some((h) => h.kind === "missing-line" && h.from === 290), "1978 Undo: YES to 'believe me' jumps to the missing line too");
const storm = run1978(["YES", "12", "NO", "50", "NO"]);
expect(storm.kinds.slice(-3).join() === "lightning,parting,stopped" && storm.machine.strikes === 1, "1978 Undo: a second no brings the lightning, then the end");
expect(run1978(["YES", "twelve"]).kinds.slice(-2).join() === "redo,ask-result", "1978 Undo: words get REDO FROM START");
console.log("1978 Undo Machine: golden behaviours hold");

/* ---------- 21 Cards ---------- */

for (const size of [SHOW_DECK, GERGONNE_DECK]) {
  const k = size / 3;
  for (let start = 0; start < size; start++) {
    let place = start;
    let pile = Array.from({ length: size }, (_, card) => card);
    const card = pile[start];
    for (let d = 0; d < 3; d++) {
      const before = balancedDigits(fromMiddle(place, size));
      const columns = deal(pile);
      const chosen = columnOf(pile, card);
      expect(columns.every((c) => c.length === k), "21 Cards: three even columns");
      pile = gather(columns, chosen, MIDDLE_SLOT);
      place = placeAfter(place, [MIDDLE_SLOT], size);
      expect(pile.indexOf(card) === place, `21 Cards: the rule and the real gather agree (${size} cards, start ${start}, deal ${d + 1})`);
      const after = balancedDigits(fromMiddle(place, size));
      expect(after.join() === [0, before[0], before[1]].join(), `21 Cards: a deal drops the last balanced digit and levels the front (${size}, ${before} → ${after})`);
    }
    expect(place === middlePlace(size), `21 Cards: from place ${start} of ${size}, three deals end at ${place}, not the middle`);
  }
}
let sent = 0;
for (let target = 0; target < GERGONNE_DECK; target++) {
  const slots = slotsFor(target);
  for (let start = 0; start < GERGONNE_DECK; start++) {
    let pile = Array.from({ length: GERGONNE_DECK }, (_, card) => card);
    for (const slot of slots) pile = gather(deal(pile), columnOf(pile, start), slot as Slot);
    expect(pile.indexOf(start) === target, `Gergonne: card from ${start} should land at ${target}, landed at ${pile.indexOf(start)}`);
    expect(placeAfter(start, slots, GERGONNE_DECK) === target, "Gergonne: the rule agrees");
    sent++;
  }
  expect(plainDigits(target).reverse().join() === slots.join(), "Gergonne: the slots are the target's base-three digits, last first");
}
expect(balancedDigits(-10).join() === "-1,0,-1" && balancedDigits(13).join() === "1,1,1", "21 Cards: balanced digits of −10 and 13");
const cardRng = createRng("check/twenty-one");
for (let i = 0; i < 300; i++) {
  for (const stage of [...twentyOneEngine.lessons.map((l) => ({ kind: "lesson" as const, lesson: l.id })), { kind: "performance" as const }]) {
    const { given, answer } = twentyOneEngine.exercise(stage, cardRng);
    expect(twentyOneEngine.judge(given, answer, answer).correct, `21 Cards exercise judged wrong: ${JSON.stringify({ given, answer })}`);
  }
}
console.log(`21 Cards: every start of 21 and 27 ends in the middle, a digit levelled per deal; Gergonne sent ${sent} cards to every place`);

if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nAll Great Remainder checks passed");
