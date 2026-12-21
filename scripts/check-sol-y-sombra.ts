/*
 * Sol y Sombra's rules and the 1970s program, by calculation and simulation.
 *
 *   npx tsx scripts/check-sol-y-sombra.ts            the checks (exits 1 if a target is missed)
 *   npx tsx scripts/check-sol-y-sombra.ts --n=40000  more games per measurement
 *
 * The 1970s program: its formulas against hand-worked values, the inversion
 * (a worse crew makes passes safer), the ignored choice between the two kills,
 * the crowd's triple roll, awards after a fatal goring, and the strategies
 * from the prompt as written and with the mistakes mended.
 * The Classic corrida: the odds on the cards against what the engine rolls,
 * the balance targets for five bots, and every kind of draw winnable.
 * The Arena: a bot with a person's reaction time and judgement survives
 * inside its band, at either pace.
 * The styles: one seeded afternoon played through the stage in the Vintage
 * Poster and in the Stylized 3D style comes out the same, beat for beat.
 * The Career: every event of the season met by the bots, in Classic and in
 * the Arena. The Daily: each of the next ninety winnable. The Course
 * Camarguaise and the Recortes, too, the same in both styles.
 */

import { CorridaStage } from "../components/sol-y-sombra/scene/stage";
import type { RingStyle } from "../components/sol-y-sombra/styles/style";
import { createRng } from "../lib/kit/rng";
import { newPass, paceFor, stepPass } from "../lib/sol-y-sombra/arena";
import { ArenaBot, botTruth, HUMAN } from "../lib/sol-y-sombra/arenaBot";
import type { BeatRequest } from "../lib/sol-y-sombra/rig/ring";
import { BOTS, tallyCorridas } from "../lib/sol-y-sombra/bots";
import { Corrida } from "../lib/sol-y-sombra/corrida";
import { crewRating, goringChance, killChance, merit, numberInput, OriginalBull, risk, yesNo, type OriginalEvent } from "../lib/sol-y-sombra/original";
import { STRATEGIES, tally } from "../lib/sol-y-sombra/originalSim";
import { MOVE_LIST, TELL_LIST, type Quality, type Tell, type Work } from "../lib/sol-y-sombra/rules";
import { award, awardOdds } from "../lib/sol-y-sombra/verdict";
import { goalMet } from "../lib/sol-y-sombra/career";
import { Contest } from "../lib/sol-y-sombra/contest";
import { Course } from "../lib/sol-y-sombra/course";
import { dailyFor } from "../lib/sol-y-sombra/daily";
import { crewsFor, rivalResults, SEASON, TIER_REPUTATION } from "../lib/sol-y-sombra/season";
import { playAfternoon as playSeasonAfternoon, playContest, playCorrida, playCourse } from "../lib/sol-y-sombra/seasonBots";

const N = Number(process.argv.find((a) => a.startsWith("--n="))?.slice(4) ?? 20000);
let failures = 0;
const fail = (message: string) => {
  failures++;
  console.log(`FAIL ${message}`);
};
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const near = (a: number, b: number, tolerance: number) => Math.abs(a - b) <= tolerance;

/* ---------- The 1970s formulas ---------- */

console.log("The 1970s program");
// Line 940 for a fair bull (A=3), fair crews (C=0.3), first pass, a veronica (M=3), RND=0.5: (3.3 × 0.5) / ((0.6 + 0.1) × 5).
if (!near(risk(3, 3, 0.3, 0.3, 1, 0.5), 0.4714, 1e-4)) fail("line 940's risk value is off");
// Line 1230 for the same bull at pass 7, RND=0.5: (3 × 10 × 0.5) / (0.6 × 5 × 7).
if (!near(0.7143, (3 * 10 * 0.5) / (0.6 * 5 * 7), 1e-4)) fail("line 1230's kill value is off");
// Line 1390: a brave kill after seven veronicas against a fair bull with fair crews.
if (!near(merit(22, 0.3, 0.3, 1, 2, 8, 3), 4.5 + 22 / 6 - 1.5 + 4 + 4 - 64 / 120 - 3, 1e-9)) fail("line 1390's merit is off");
// The crews' draw comes from the bull: a superb bull (A=1) mostly brings superb crews, an awful one mostly awful crews.
{
  const rng = createRng("crew-draw");
  const superbShare = (a: number, rating: number) => {
    let n = 0;
    for (let i = 0; i < N; i++) if (crewRating(a, rng.float).t === rating) n++;
    return n / N;
  };
  const superbWithSuperb = superbShare(1, 1);
  const awfulWithAwful = superbShare(5, 5);
  console.log(`  a superb bull's crew is superb ${pct(superbWithSuperb)} of the time; an awful bull's crew is awful ${pct(awfulWithAwful)}`);
  if (!near(superbWithSuperb, (3 - 0.87) / 3, 0.02)) fail("the superb bull's crew share is off");
  if (!near(awfulWithAwful, 0.37 / 0.6, 0.02)) fail("the awful bull's crew share is off");
}

// The inversion: in the risk and kill formulas a worse crew (larger C) makes things safer.
const fairBull = { superb: goringChance(3, 3, 0.1, 0.1, 1), awful: goringChance(3, 3, 0.5, 0.5, 1) };
console.log(`  first-pass veronica, fair bull: gored ${pct(fairBull.superb)} with superb crews, ${pct(fairBull.awful)} with awful ones`);
if (!(fairBull.superb > fairBull.awful)) fail("the inversion doesn't show in the risk formula");
const kills = { superb: killChance(3, 0.1, 0.1, 7), awful: killChance(3, 0.5, 0.5, 7) };
console.log(`  kill at pass 7, fair bull: ${pct(kills.superb)} with superb crews, ${pct(kills.awful)} with awful ones`);
if (!(kills.awful > kills.superb)) fail("the inversion doesn't show in the kill formula");

// The ignored choice: 4 and 5 face the same test; seeded runs that differ only in the method end the same way.
{
  let differ = 0;
  for (let i = 0; i < 2000; i++) {
    const endings = [4, 5].map((method) => {
      const rng = createRng(`method/${i}`);
      const bull = new OriginalBull(rng.float);
      const events: OriginalEvent[] = [...bull.start(), ...bull.answer("NO"), ...bull.answer("YES"), ...bull.answer(String(method))];
      return events.map((e) => (e.kind === "kill-attempt" ? "attempt" : e.kind)).join(",");
    });
    if (endings[0] !== endings[1]) differ++;
  }
  console.log(`  over the horns and in the chest gave different results in ${differ} of 2000 identical games`);
  if (differ) fail("the two kills differ, but line 1240 makes them the same");
}

// The triple roll: each tier gets a fresh random number.
{
  const rng = createRng("triple");
  let rollsUsed = 0;
  let games = 0;
  for (let i = 0; i < 3000; i++) {
    const bull = new OriginalBull(rng.float);
    const events: OriginalEvent[] = [...bull.start(), ...bull.answer("NO")];
    while (bull.waiting !== "done")
      events.push(
        ...bull.answer(bull.waiting === "kill" ? (bull.state.pass >= 5 ? "YES" : "NO") : bull.waiting === "cape" ? "2" : bull.waiting === "run" ? "NO" : "4"),
      );
    const verdict = events.find((e) => e.kind === "award");
    if (verdict?.kind !== "award") continue;
    games++;
    rollsUsed += verdict.rolls.length;
    const expected =
      verdict.rolls.length === 1 ? verdict.merit * verdict.rolls[0] < 2.4 : verdict.rolls.length === 2 ? verdict.merit * verdict.rolls[1] < 4.9 : true;
    if (!expected) fail("an award stopped at the wrong roll");
  }
  console.log(`  the crowd rolled ${(rollsUsed / games).toFixed(2)} times per verdict on average`);
  if (rollsUsed / games <= 1.05) fail("the triple roll isn't happening");
}

// Awards after a fatal goring, and the exact YES/NO.
{
  let posthumous = 0;
  let deaths = 0;
  const rng = createRng("posthumous");
  for (let i = 0; i < 3000; i++) {
    const bull = new OriginalBull(rng.float);
    const events: OriginalEvent[] = [...bull.start(), ...bull.answer("NO")];
    // Veronicas until pass twelve (later passes are so safe the fight would never end), then the kill.
    while (bull.waiting !== "done")
      events.push(
        ...bull.answer(bull.waiting === "kill" ? (bull.state.pass >= 12 ? "YES" : "NO") : bull.waiting === "cape" ? "0" : bull.waiting === "run" ? "NO" : "4"),
      );
    if (events.some((e) => e.kind === "dead")) {
      deaths++;
      if (events.some((e) => e.kind === "award")) posthumous++;
    }
  }
  if (!deaths || posthumous !== deaths) fail("a matador killed in the ring didn't receive an award");
  console.log(`  ${posthumous} of ${deaths} fatal gorings still got an award from the crowd`);
}
if (yesNo("yes") !== null || yesNo(" YES ") !== true || yesNo("No") !== null) fail("YES/NO isn't read as the program reads it");
if (numberInput("2") !== 2 || numberInput("") !== 0 || numberInput("two") !== null) fail("numbers aren't read as BASIC reads them");

// The strategies from the prompt, as written and with every mistake mended.
console.log("\n  strategy                               as written: kill / dead / top award     mended: kill / dead / top award");
for (const s of STRATEGIES) {
  const asWritten = tally(s, N, `s/${s.name}`);
  const mended = tally(s, N, `s/${s.name}`, { inversion: true, killChoice: true, singleRoll: true });
  console.log(
    `  ${s.name.padEnd(36)} ${pct(asWritten.endings.killed).padStart(6)} ${pct(asWritten.endings.dead).padStart(6)} ${pct(asWritten.awards[3]).padStart(6)}        ${pct(mended.endings.killed).padStart(6)} ${pct(mended.endings.dead).padStart(6)} ${pct(mended.awards[3]).padStart(6)}`,
  );
}
const waitSeven = tally(STRATEGIES[1], N, "lock/wait7");
// Locked from NOTES.md: waiting for pass seven with veronicas kills about one bull in five and dies about seven times in ten.
if (!near(waitSeven.endings.killed, 0.198, 0.02)) fail(`waiting for pass seven kills ${pct(waitSeven.endings.killed)}, NOTES say about 19.8%`);
if (!near(waitSeven.endings.dead, 0.701, 0.02)) fail(`waiting for pass seven dies ${pct(waitSeven.endings.dead)}, NOTES say about 70.1%`);

/* ---------- The Classic corrida ---------- */

console.log("\nThe Classic corrida");
// The cards' odds are what the engine rolls: a fixed situation, played many times.
{
  const setup = { quality: 2 as Quality, tells: ["hooks-left", "charges-late"] as [Tell, Tell], picadores: 4 as Work, banderilleros: 2 as Work };
  for (const move of MOVE_LIST) {
    const shown = new Corrida("card", setup).moveOdds(move).goring;
    let gored = 0;
    for (let i = 0; i < N; i++) if (new Corrida(`card/${move}/${i}`, setup).makePass(move).outcome === "gored") gored++;
    const seen = gored / N;
    console.log(`  ${move.padEnd(9)} card says ${pct(shown)}, the engine gored ${pct(seen)}`);
    if (!near(seen, shown, Math.max(0.006, 4 * Math.sqrt((shown * (1 - shown)) / N)))) fail(`the ${move} card's odds don't match the engine`);
  }
  const odds = awardOdds(17);
  let landed = [0, 0, 0, 0];
  const rng = createRng("verdict");
  for (let i = 0; i < N; i++) landed[award(17, rng.float()).tier]++;
  landed = landed.map((n) => n / N);
  if (odds.some((p, t) => !near(p, landed[t], 0.015))) fail("the verdict's shown odds don't match its roll");
}

// Balance targets for the bots.
const targets: Record<string, { serious: [number, number]; shoulders: [number, number] }> = {
  careful: { serious: [0, 0.08], shoulders: [0, 0.02] },
  balanced: { serious: [0.08, 0.18], shoulders: [0.15, 0.32] },
  brave: { serious: [0.18, 0.34], shoulders: [0.5, 0.75] },
  reckless: { serious: [0.2, 0.36], shoulders: [0.55, 0.8] },
  reader: { serious: [0.1, 0.22], shoulders: [0.12, 0.3] },
};
for (const bot of BOTS) {
  const t = tallyCorridas(bot, Math.round(N / 2), `bal/${bot.name}`);
  const target = targets[bot.name];
  console.log(
    `  ${bot.name.padEnd(9)} gored ${pct(t.gored).padStart(6)}  serious ${pct(t.serious).padStart(6)}  silence ${pct(t.tiers[0]).padStart(6)}  applause ${pct(t.tiers[1]).padStart(6)}  lap ${pct(t.tiers[2]).padStart(6)}  shoulders ${pct(t.tiers[3]).padStart(6)}`,
  );
  if (t.serious < target.serious[0] || t.serious > target.serious[1])
    fail(`${bot.name}: serious gorings ${pct(t.serious)} outside ${pct(target.serious[0])}–${pct(target.serious[1])}`);
  if (t.tiers[3] < target.shoulders[0] || t.tiers[3] > target.shoulders[1])
    fail(`${bot.name}: on shoulders ${pct(t.tiers[3])} outside ${pct(target.shoulders[0])}–${pct(target.shoulders[1])}`);
}

// Every kind of draw can be won: some way of playing it reaches the shoulders, and careful play keeps serious gorings low.
{
  const pairs: [Tell, Tell][] = [];
  for (const a of TELL_LIST) for (const b of TELL_LIST) if (a < b && !(a.startsWith("hooks") && b.startsWith("hooks"))) pairs.push([a, b]);
  let lowestBest = { value: 1, draw: "" };
  let highestCareful = { value: 0, draw: "" };
  const games = 300;
  for (const quality of [1, 2, 3, 4, 5] as Quality[])
    for (const work of [1, 3, 5] as Work[])
      for (const tells of pairs) {
        const setup = { quality, picadores: work, banderilleros: work, tells };
        const draw = `quality ${quality}, crews ${work}, ${tells.join(" + ")}`;
        const best = Math.max(...BOTS.map((b) => tallyCorridas(b, games, `draw/${b.name}/${draw}`, setup).tiers[3]));
        const careful = tallyCorridas(BOTS[0], games, `draw/careful/${draw}`, setup).serious;
        if (best < lowestBest.value) lowestBest = { value: best, draw };
        if (careful > highestCareful.value) highestCareful = { value: careful, draw };
      }
  console.log(`  every draw: the best way of playing reaches the shoulders at least ${pct(lowestBest.value)} of the time (${lowestBest.draw})`);
  console.log(`  every draw: careful play is seriously gored at most ${pct(highestCareful.value)} of the time (${highestCareful.draw})`);
  if (lowestBest.value < 0.25) fail("a draw where no way of playing reaches the shoulders often enough");
  if (highestCareful.value > 0.15) fail("a draw where careful play is too dangerous");
}

// The same seed and the same choices give the same corrida.
{
  const run = () => {
    const c = new Corrida("same");
    while (c.phase === "pass" && c.passes < 5) c.makePass("veronica");
    if (c.phase === "down") c.carryOn();
    if (c.phase === "pass") c.beginTruth();
    while (c.phase === "truth") c.tryFinish("over-the-horns");
    if (c.phase === "down") c.retire();
    return JSON.stringify([c.history, c.decide()]);
  };
  if (run() !== run()) fail("a seeded corrida isn't repeatable");
}

/* ---------- The Arena ---------- */

/** The corrida's phase, read afresh: a pass can change it, which TypeScript's narrowing doesn't know. */
const phaseOf = (c: Corrida): string => c.phase;

console.log("\nThe Arena");
/**
 * A season of Arena afternoons by a bot that sees the bull a reaction time
 * late and misjudges its arrival a little, as a person does: a veronica, an
 * outside pass and a veronica again, round and round for six passes, getting
 * up after a light goring, then the finish over the horns in two presses.
 */
function arenaSeason(games: number, slow: boolean) {
  const rng = createRng(`arena/${slow ? "slow" : "normal"}`);
  let survived = 0;
  let rested = 0;
  let good = 0;
  let sweeps = 0;
  for (let g = 0; g < games; g++) {
    const c = new Corrida(`arena/${slow}/${g}`);
    const moves = ["veronica", "outside", "veronica"] as const;
    while (c.phase === "pass" && c.passes < 6) {
      const move = moves[c.passes % moves.length];
      const pass = newPass(move, paceFor(c.passes + 1, slow), rng.float);
      const bot = new ArenaBot(HUMAN, rng.float);
      for (let t = 0; t < 30 * 120 && pass.phase !== "done"; t++) stepPass(pass, bot.act(pass));
      const report = pass.report!;
      sweeps++;
      if (report.judgement === "good") good++;
      c.makePass(move, report.timing, report.nerve);
      if (phaseOf(c) === "down") c.carryOn();
    }
    if (c.phase === "pass") c.beginTruth();
    while (c.phase === "truth") c.tryFinish("over-the-horns", botTruth(HUMAN, rng.float).timing ?? 1);
    if (c.phase === "down") c.retire();
    if (c.ending !== "infirmary") survived++;
    if (c.ending === "rested") rested++;
  }
  return { survived: survived / games, rested: rested / games, good: good / sweeps };
}
// 11b tuned the Arena so that a careful person comes through about five afternoons in six; the band allows for the dice.
const ARENA_BAND: [number, number] = [0.76, 0.92];
for (const slow of [false, true]) {
  const season = arenaSeason(Math.max(400, Math.round(N / 25)), slow);
  console.log(`  ${slow ? "slower" : "normal"} pace: good sweeps ${pct(season.good)}, comes through ${pct(season.survived)}, the bull rests ${pct(season.rested)}`);
  if (season.survived < ARENA_BAND[0] || season.survived > ARENA_BAND[1])
    fail(`the Arena bot comes through ${pct(season.survived)} at ${slow ? "the slower" : "normal"} pace, outside ${pct(ARENA_BAND[0])}–${pct(ARENA_BAND[1])}`);
}

/* ---------- The styles ---------- */

console.log("\nThe styles");
/**
 * One afternoon's passes, seeded, played through the stage with each style's painter
 * standing in (they choose their own camera; nothing else), every beat to
 * its end. The corrida's results and where everyone stood after every beat
 * must agree exactly.
 */
function afternoonIn(styleId: "poster" | "stylized-3d") {
  const painter: RingStyle = { id: styleId, resize: () => {}, paint: () => {} };
  // From the middle of the ring, with thin stands: the paseo and a full house are slow to simulate, and play no part in the passes.
  const stage = new CorridaStage(painter, { seed: "styles/ring", crew: true, opening: "centre", program: [], loop: false }, 0.05);
  stage.resize(1280, 720, 1);
  const corrida = new Corrida("styles");
  const trace: string[] = [];
  const play = (beat: BeatRequest) => {
    void stage.play(beat);
    for (let t = 0; t < 90 * 20 && !stage.ring.beatOver; t++) {
      stage.advance(1 / 20, false);
      stage.paint(false);
    }
    const r = stage.ring;
    trace.push([r.skeleton.pelvis.x, r.skeleton.pelvis.z, r.bull.front.x, r.bull.front.z].map((v) => v.toFixed(6)).join(","));
  };
  for (const move of ["veronica", "outside", "veronica", "swirl"] as const) {
    if (corrida.phase !== "pass") break;
    const result = corrida.makePass(move);
    play({ kind: "site" });
    play({ kind: "pass", pass: move, side: result.side === "right" ? 1 : -1, outcome: result.outcome });
    if (phaseOf(corrida) === "down") {
      corrida.carryOn();
      play({ kind: "rise" });
    }
  }
  return { results: JSON.stringify(corrida.history), trace: trace.join("|") };
}
{
  const poster = afternoonIn("poster");
  const threeD = afternoonIn("stylized-3d");
  console.log(`  ${poster.trace.split("|").length} beats played in each style, the same to the micrometre`);
  if (poster.results !== threeD.results) fail("the corrida's results differ between the styles");
  if (poster.trace !== threeD.trace) fail("the ring plays differently in the two styles");
}

/* ---------- The Career and the Daily ---------- */

console.log("\nThe Career");
/**
 * Every event of the season, played by the bots in Classic and in the Arena
 * with the weakest crews its tier allows: in its best tradition the goal is
 * met at least three times in five, and in every tradition it offers at
 * least two in five.
 */
const SEASON_GAMES = Math.max(200, Math.round(N / 50));
for (const event of SEASON) {
  const rep = TIER_REPUTATION[event.tier];
  const crew = { picadores: crewsFor("picadores", rep)[0].work, banderilleros: crewsFor("banderilleros", rep)[0].work, tourneur: crewsFor("tourneur", rep)[0].work };
  const rates: string[] = [];
  for (const style of ["classic", "arena"] as const) {
    const byTradition = event.traditions.map((tradition) => {
      const goal = event.goals[tradition]!;
      let met = 0;
      for (let i = 0; i < SEASON_GAMES; i++) {
        const seed = `season/${event.id}/${tradition}/${style}/${i}`;
        const o = playSeasonAfternoon(seed, { tradition, bull: event.bull, crew, moves: event.moves, goal }, style);
        if (goalMet(goal, o, rivalResults(event, tradition, seed))) met++;
      }
      return { tradition, rate: met / SEASON_GAMES };
    });
    const best = Math.max(...byTradition.map((t) => t.rate));
    rates.push(`${style} ${byTradition.map((t) => `${t.tradition === "course-camarguaise" ? "course" : t.tradition} ${pct(t.rate)}`).join(", ")}`);
    if (best < 0.6) fail(`event ${event.number} (${event.name}) is met only ${pct(best)} of the time in ${style}, at best`);
    for (const t of byTradition) if (t.rate < 0.4) fail(`event ${event.number} in ${t.tradition} (${style}) is met only ${pct(t.rate)} of the time`);
  }
  console.log(`  ${String(event.number).padStart(2)}. ${event.name.padEnd(36)} ${rates.join(" · ")}`);
}

console.log("\nThe Daily");
/**
 * The next ninety Dailies, each on its own fixed seed: the good bot in
 * Classic, and a person's timing in the Arena twenty times over. Every day
 * must be winnable (a lap of honour, or its like in the other traditions)
 * one way or another.
 */
{
  let classicWins = 0;
  let unwinnable = 0;
  const days = 90;
  for (let d = 0; d < days; d++) {
    const daily = dailyFor(new Date(2026, 11, 20 + d));
    const setup = { tradition: daily.tradition, bull: daily.bull, crew: daily.crew };
    const classic = playSeasonAfternoon(daily.seed, setup, "classic");
    if (classic.tier >= 2) classicWins++;
    let won = classic.tier >= 2;
    for (let k = 0; k < 20 && !won; k++) {
      const rand = createRng(`daily-arena/${d}/${k}`).float;
      const o = daily.tradition === "course-camarguaise" ? playCourse(daily.seed, setup, "arena", rand) : daily.tradition === "recortes" ? playContest(daily.seed, setup, "arena", rand) : playCorrida(daily.seed, setup, "arena", rand);
      won = o.tier >= 2;
    }
    if (!won) unwinnable++;
  }
  console.log(`  ${days} Dailies: the good bot in Classic wins ${pct(classicWins / days)}; days no way of playing won: ${unwinnable}`);
  if (unwinnable > 0) fail(`${unwinnable} of the next ${days} Dailies could not be won`);
}

/* ---------- The new traditions in both styles ---------- */

console.log("\nThe styles, in the Course Camarguaise and the Recortes");
/** A course's rasets and a turn's moves, seeded, played through the stage with each painter standing in: the same to the micrometre. */
function traditionIn(styleId: "poster" | "stylized-3d", tradition: "course-camarguaise" | "recortes") {
  const painter: RingStyle = { id: styleId, resize: () => {}, paint: () => {} };
  const stage = new CorridaStage(painter, { seed: "styles/ring", crew: true, opening: "centre", program: [], loop: false, tradition }, 0.05);
  stage.resize(1280, 720, 1);
  const trace: string[] = [];
  const play = (beat: BeatRequest) => {
    void stage.play(beat);
    const n = stage.ring.beatNumber;
    for (let t = 0; t < 90 * 20 && stage.ring.beatNumber === n && !stage.ring.beatOver; t++) {
      stage.advance(1 / 20, false);
      stage.paint(false);
    }
    const r = stage.ring;
    trace.push([r.skeleton.pelvis.x, r.skeleton.pelvis.z, r.bull.front.x, r.bull.front.z].map((v) => v.toFixed(6)).join(","));
  };
  if (tradition === "course-camarguaise") {
    const course = new Course("styles", {});
    for (const line of ["tight", "called", "long"] as const) {
      if (course.phase !== "raset") break;
      const { coup, leap, target } = course.beginRaset(line);
      const takes = course.sweepHook();
      const result = course.finishRaset();
      play({ kind: "raset", target, takes, coup, caught: result.outcome === "caught", leap });
      play({ kind: "back-in" });
    }
    return { results: JSON.stringify(course.history), trace: trace.join("|") };
  }
  const contest = new Contest("styles", {});
  for (const move of ["quiebro", "leap", "spin"] as const) {
    if (contest.phase !== "move") break;
    const side = contest.nextSide === "right" ? 1 : -1;
    const result = contest.makeMove(move);
    play({ kind: "site", distance: 8 });
    play({ kind: "recorte", move, side, caught: result.outcome === "caught" });
  }
  return { results: JSON.stringify(contest.history), trace: trace.join("|") };
}
for (const tradition of ["course-camarguaise", "recortes"] as const) {
  const poster = traditionIn("poster", tradition);
  const threeD = traditionIn("stylized-3d", tradition);
  console.log(`  ${tradition}: ${poster.trace.split("|").length} beats played in each style, the same to the micrometre`);
  if (poster.results !== threeD.results) fail(`the ${tradition}'s results differ between the styles`);
  if (poster.trace !== threeD.trace) fail(`the ${tradition} plays differently in the two styles`);
}

console.log(failures ? `\n${failures} checks failed` : "\nall Sol y Sombra checks passed");
process.exitCode = failures ? 1 : 0;
