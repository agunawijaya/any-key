/*
 * Mugwump & Co.'s clues, solver, balance, safaris and 1970s terminals, checked.
 *
 *   npx tsx scripts/check-mugwump-co.ts           the checks (exits 1 if one fails)
 *   npx tsx scripts/check-mugwump-co.ts --n=400   more hunts per simulation
 *
 * Clues: every pair of cells on every grid gives the distance, direction,
 * lantern answer and step count it should; the thermometer agrees with the
 * distances. Solver: in seeded hunts, shy ones included, the true hiding
 * place is always among the candidates. Balance: a careful bot and a naive
 * one against each creature, against the 1973 Mugwump's cut-short distances
 * and the 1977 Snark. Hurkle: the careful bot is run from every hiding cell,
 * and an exact count over strategies, to back the "always within five" tip.
 * Newcomers: the careful bot from every hiding cell, within the tries (or
 * the par). Safaris: every dealt layout won by the careful bot with actions
 * to spare, a hopeful player's chances, a year of Daily Hunts. 1970s: the
 * terminals against PC-BASIC runs of the unmodified programs
 * (tests/fixtures/mugwump-co-1970s.json), and the Snark through its listing.
 */

import { readFileSync } from "node:fs";
import { carefulPolicy, hopefulSafari, naivePolicy, playOut, type Outcome, type Policy } from "../lib/mugwump-co/bots";
import type { AnyCreature } from "../lib/mugwump-co/creature";
import { CREATURES, creatureById } from "../lib/mugwump-co/creatures";
import { CAMP, warmth } from "../lib/mugwump-co/creatures/muffle";
import { maxRadius } from "../lib/mugwump-co/creatures/snark";
import { dailyHunt, dailyShare } from "../lib/mugwump-co/daily";
import { allCells, compassTowards, sameCell, shownDistance, widen, type Cell } from "../lib/mugwump-co/grid";
import { createHunt, applyTool, type Hunt } from "../lib/mugwump-co/hunt";
import { originalMugwump, originalSnark } from "../lib/mugwump-co/original";
import { createSafari, playSafari, safariCandidates, SAFARI_LEVELS, SAFARI_SPARE } from "../lib/mugwump-co/safari";
import { candidates } from "../lib/mugwump-co/solver";
import { bootTerminal, timeOut, typeLine, type TerminalEvent, type TerminalProgram } from "../lib/mugwump-co/terminal";
import { createRng } from "../lib/kit/rng";

const N = Number(process.argv.find((a) => a.startsWith("--n="))?.slice(4) ?? 120);
let failures = 0;
const fail = (message: string) => {
  failures++;
  console.log(`FAIL ${message}`);
};
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

/* ---------- Clues for every pair of cells ---------- */

function checkClues() {
  let pairs = 0;
  for (const size of [10, 15, 20]) {
    const cells = allCells(size);
    for (const a of cells) {
      for (const b of cells) {
        pairs++;
        const exact = Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
        const shown = shownDistance(a, b);
        if (Math.abs(shown - exact) > 0.05 + 1e-9) fail(`distance ${JSON.stringify([a, b])}: shown ${shown}, exact ${exact}`);
        if (shown !== shownDistance(b, a)) fail(`distance is not symmetric for ${JSON.stringify([a, b])}`);
        const dir = compassTowards(a, b);
        const ns = b.y > a.y ? "N" : b.y < a.y ? "S" : "";
        const ew = b.x > a.x ? "E" : b.x < a.x ? "W" : "";
        if ((dir ?? "") !== ns + ew) fail(`direction ${JSON.stringify([a, b])}: ${dir}`);
        if (sameCell(a, b) !== (shown === 0)) fail(`a zero distance must mean the same cell ${JSON.stringify([a, b])}`);
      }
    }
  }
  console.log(`clues       ${pairs} cell pairs on the three grids: distances within 0.05, directions exact`);
}

/** How many squared distances on the 10 by 10 grid read the same as another one, rounded and cut short. */
function checkResolution() {
  const squares = [...new Set(allCells(10).map((c) => c.x * c.x + c.y * c.y))].sort((a, b) => a - b);
  const clash = (shown: (d: number) => number) => {
    const seen = new Map<number, number>();
    for (const s of squares) seen.set(shown(Math.sqrt(s)), (seen.get(shown(Math.sqrt(s))) ?? 0) + 1);
    return [...seen.values()].filter((n) => n > 1).length;
  };
  const rounded = clash((d) => Math.round(d * 10) / 10);
  const cut = clash((d) => Math.floor(d * 10) / 10);
  console.log(`resolution  ${squares.length} possible distances on 10x10; readings shared by two of them: rounded ${rounded}, cut short (1973) ${cut}`);
}

/* ---------- The solver never loses the creature ---------- */

function checkSolver() {
  let readings = 0;
  for (const { id: creature } of CREATURES) {
    for (const shy of [false, true]) {
      for (let i = 0; i < N; i++) {
        const size = [10, 15, 20][i % 3];
        const rng = createRng(`solver/${creature}/${shy}/${i}`);
        const probes = creatureById(creature).probes(size);
        let hunt: Hunt = createHunt({ creature, size, shy, seed: `solver-${i}` });
        // Unlimited hunts stop after a good long look.
        while (hunt.status === "on" && hunt.readings.length < 40) {
          hunt = applyTool(hunt, rng.pick(probes));
          readings++;
          const sets = candidates(hunt);
          hunt.hidden.forEach((cell, k) => {
            if (!sets[k].some((c) => sameCell(c, cell))) fail(`${creature}${shy ? " shy" : ""} hunt ${i}: individual ${k} at ${cell.x},${cell.y} is not among its candidates`);
          });
        }
      }
    }
  }
  console.log(`solver      true hiding places kept as candidates through ${readings} readings, shy hunts included`);
}

function checkDeterminism() {
  const a = createHunt({ creature: "mugwump", size: 10, shy: false, seed: "same" });
  const b = createHunt({ creature: "mugwump", size: 10, shy: false, seed: "same" });
  if (JSON.stringify(a.hidden) !== JSON.stringify(b.hidden)) fail("the same seed hid the mugwumps in different places");
  let shared = 0;
  for (let i = 0; i < 2000; i++) {
    const h = createHunt({ creature: "mugwump", size: 10, shy: false, seed: `share-${i}` }).hidden;
    if (h.some((c, k) => h.some((d, j) => j > k && sameCell(c, d)))) shared++;
  }
  // Four independent cells out of a hundred: some pair shares about 5.9% of the time.
  const rate = shared / 2000;
  if (rate < 0.04 || rate > 0.08) fail(`mugwumps share a hole ${pct(rate)} of the time (expected about 5.9%)`);
  console.log(`hiding      seeded and repeatable; two mugwumps share a hole in ${pct(rate)} of hunts (about 5.9% expected)`);
}

/* ---------- Balance ---------- */

type Summary = { mean: number; worst: number; winRate: number; meanFound: number };

function simulate(creature: AnyCreature, size: number, shy: boolean, policy: (i: number) => Policy, n: number): Summary {
  const outcomes: Outcome[] = [];
  for (let i = 0; i < n; i++) outcomes.push(playOut({ creature: creature.id, size, shy, seed: `sim/${creature.id}/${size}/${shy}/${i}` }, policy(i), creature));
  return {
    mean: outcomes.reduce((s, o) => s + o.used, 0) / n,
    worst: Math.max(...outcomes.map((o) => o.used)),
    winRate: outcomes.filter((o) => o.won).length / n,
    meanFound: outcomes.reduce((s, o) => s + o.found, 0) / n,
  };
}

const careful = () => carefulPolicy;
const naive = (i: number) => naivePolicy(`naive-${i}`);

function line(label: string, s: Summary, of: number) {
  console.log(`${label.padEnd(30)} mean ${s.mean.toFixed(2)} tries, worst ${s.worst} of ${Number.isFinite(of) ? of : "unlimited"}, wins ${pct(s.winRate)}, found ${s.meanFound.toFixed(2)} on average`);
}

function checkBalance() {
  const mugwump = creatureById("mugwump");
  const hurkle = creatureById("hurkle");
  for (const size of [10, 15, 20]) {
    const n = size === 10 ? N : Math.max(20, Math.round(N / 4));
    for (const shy of [false, true]) {
      const s = simulate(mugwump, size, shy, careful, n);
      line(`mugwump ${size}x${size}${shy ? " shy" : ""}, careful`, s, mugwump.tries(size));
      if (s.winRate < 0.99) fail(`a careful hunter should find every mugwump on ${size}x${size}${shy ? " (shy)" : ""}: ${pct(s.winRate)}`);
      if (s.worst > mugwump.tries(size) - 2) fail(`mugwump ${size}x${size}${shy ? " shy" : ""}: the careful bot needed ${s.worst} tries, too close to the limit`);
    }
    const nv = simulate(mugwump, size, false, naive, N * 4);
    line(`mugwump ${size}x${size}, naive`, nv, mugwump.tries(size));
    if (nv.winRate > 0.01) fail(`poking at random should almost never find all four mugwumps: ${pct(nv.winRate)}`);
  }
  for (const size of [10, 15, 20]) {
    for (const shy of [false, true]) {
      const s = simulate(hurkle, size, shy, careful, N);
      line(`hurkle ${size}x${size}${shy ? " shy" : ""}, careful`, s, hurkle.tries(size));
      if (s.winRate < 1) fail(`a careful hunter should always find the hurkle on ${size}x${size}${shy ? " (shy)" : ""}: ${pct(s.winRate)}`);
    }
    const nv = simulate(hurkle, size, false, naive, N * 4);
    line(`hurkle ${size}x${size}, naive`, nv, hurkle.tries(size));
  }
}

function checkOriginals() {
  const m = simulate(originalMugwump, 10, false, careful, N);
  line("Mugwump 1973, careful", m, 10);
  if (m.mean < 4.8 || m.mean > 6) fail(`the 1973 Mugwump should take a careful hunter 5 to 6 tries: ${m.mean.toFixed(2)}`);
  const mn = simulate(originalMugwump, 10, false, naive, N * 4);
  line("Mugwump 1973, naive", mn, 10);
  const s = simulate(originalSnark, 10, false, careful, Math.max(20, Math.round(N / 4)));
  line("Snark 1977, careful", s, Infinity);
  if (s.worst > 8) fail(`a careful Snark hunter should need at most 8 guesses: ${s.worst}`);
  const sn = simulate(originalSnark, 10, false, (i) => naivePolicy(`snark-${i}`), N);
  line("Snark 1977, naive (radius 0)", sn, Infinity);
}

/* ---------- Hurkle: always within five ---------- */

/** The fewest guesses that always find a hurkle somewhere in a row of n cells, when each guess says "higher" or "lower". */
function rowGuesses(n: number, memo = new Map<number, number>()): number {
  if (n <= 0) return 0;
  if (memo.has(n)) return memo.get(n)!;
  let best = Infinity;
  for (let g = 0; g < n; g++) best = Math.min(best, 1 + Math.max(rowGuesses(g, memo), rowGuesses(n - 1 - g, memo)));
  memo.set(n, best);
  return best;
}

function checkHurkleClaim() {
  // Both axes are answered at once, so the grid needs as many guesses as one row does.
  const exact = rowGuesses(10);
  if (exact !== 4) fail(`the fewest guesses that always find a hurkle on 10x10 should be 4, got ${exact}`);
  const hurkle = creatureById("hurkle");
  let worst = 0;
  let total = 0;
  for (const cell of allCells(10)) {
    const used = huntFrom(hurkle, cell);
    worst = Math.max(worst, used);
    total += used;
  }
  if (worst > 4) fail(`the careful bot needed ${worst} guesses for some hurkle on 10x10`);
  console.log(`hurkle      every one of the 100 hiding cells found within ${worst} guesses (mean ${(total / 100).toFixed(2)}); the best possible worst case is ${exact}, so five tries always suffice`);
  for (const size of [15, 20]) {
    const need = rowGuesses(size);
    if (need > hurkle.tries(size) - 1) fail(`hurkle ${size}x${size} allows ${hurkle.tries(size)} tries but needs ${need} at worst`);
    console.log(`            ${size}x${size}: ${need} guesses always suffice, ${hurkle.tries(size)} allowed`);
  }
}

/** Plays the careful bot against a hurkle hidden at `cell`. */
function huntFrom(hurkle: AnyCreature, cell: Cell): number {
  let hunt: Hunt = { ...createHunt({ creature: "hurkle", size: 10, shy: false, seed: "exhaustive" }), hidden: [cell] };
  while (hunt.status === "on") hunt = applyTool(hunt, carefulPolicy(hunt, hurkle));
  if (hunt.status !== "won") fail(`the careful bot lost a hurkle hidden at ${cell.x},${cell.y}`);
  return hunt.readings.length;
}

/* ---------- The shy rule ---------- */

function checkShy() {
  let moved = 0;
  let chances = 0;
  for (let i = 0; i < N; i++) {
    let hunt: Hunt = createHunt({ creature: "hurkle", size: 10, shy: true, seed: `shy-${i}` });
    for (let k = 0; k < 4 && hunt.status === "on"; k++) {
      const before = hunt.hidden[0];
      // Probe a cell the hurkle is certainly not in, to keep the hunt going.
      const away = allCells(10).find((c) => !sameCell(c, before))!;
      hunt = applyTool(hunt, { at: away });
      const after = hunt.hidden[0];
      const rustled = hunt.readings[hunt.readings.length - 1].rustle;
      if (!rustled && !sameCell(before, after)) fail("a shy hurkle moved when it had no chance to");
      if (rustled) {
        chances++;
        if (!sameCell(before, after)) moved++;
        if (!widen(10, [before]).some((c) => sameCell(c, after))) fail("a shy hurkle moved more than one cell");
      }
    }
  }
  const rate = moved / Math.max(1, chances);
  if (rate < 0.35 || rate > 0.65) fail(`shy creatures should move about half the time they can: ${pct(rate)}`);
  console.log(`shy         creatures moved ${pct(rate)} of the ${chances} times they could, never more than one cell, only after every third try`);
}

/* ---------- The newcomers: lantern, thermometer, footsteps ---------- */

function checkNewClues() {
  const snark = creatureById("snark");
  const muffle = creatureById("muffle");
  const rootle = creatureById("rootle");
  let pairs = 0;
  for (const size of [10, 15, 20]) {
    const cells = allCells(size);
    for (const a of cells) {
      for (const b of cells) {
        pairs++;
        const d2 = (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
        // The lantern: inside, outside or on, for every ring that matters, and "on" exactly when the distance is whole.
        for (const reach of [0, 1, 2, 3, 5, 8, maxRadius(size)]) {
          const said = snark.clue({ at: a, reach }, b, null);
          const exact = Math.sqrt(d2);
          const want = exact < reach ? "inside" : exact > reach ? "outside" : "on";
          if (said !== want) fail(`lantern at ${a.x},${a.y} ring ${reach}, snark at ${b.x},${b.y}: said ${said}, should be ${want}`);
        }
        if (snark.finds({ at: a, reach: 0 }, b) !== sameCell(a, b) || snark.finds({ at: a, reach: 1 }, b)) fail("the lantern finds only with a ring of 0, on the snark's own square");
        // The footsteps: taxicab steps, the same both ways.
        const steps = rootle.clue({ at: a }, b, null) as number;
        if (steps !== Math.abs(a.x - b.x) + Math.abs(a.y - b.y) || steps !== rootle.clue({ at: b }, a, null)) fail(`steps from ${a.x},${a.y} to ${b.x},${b.y}: ${steps}`);
      }
    }
  }
  // The thermometer: against camp first, then against the stop before; warmer exactly when nearer.
  const rng = createRng("warmth");
  for (let i = 0; i < 20000; i++) {
    const size = [10, 15, 20][i % 3];
    const pick = () => ({ x: rng.int(0, size - 1), y: rng.int(0, size - 1) });
    const [here, before, hidden] = [pick(), pick(), pick()];
    const near = Math.hypot(here.x - hidden.x, here.y - hidden.y);
    const far = Math.hypot(before.x - hidden.x, before.y - hidden.y);
    const want = Math.abs(near - far) < 1e-9 ? "same" : near < far ? "warmer" : "colder";
    if (muffle.clue({ at: here }, hidden, { at: before }) !== want) fail(`thermometer at ${here.x},${here.y} after ${before.x},${before.y}, muffle at ${hidden.x},${hidden.y}`);
    if (muffle.clue({ at: here }, hidden, null) !== warmth(here, CAMP, hidden)) fail("the first reading must compare with camp");
  }
  console.log(`newcomers   ${pairs} cell pairs: lantern answers and footsteps exact; 20000 thermometer readings agree with the distances`);
}

/** The careful bot from every hiding cell (or a sample, where that would be slow). */
function fromEveryCell(creature: AnyCreature, size: number, every = 1) {
  const used: number[] = [];
  allCells(size).forEach((cell, k) => {
    if (k % every) return;
    const fixed: AnyCreature = { ...creature, hide: () => [cell], tries: () => 60 };
    const out = playOut({ creature: creature.id, size, shy: false, seed: "every" }, carefulPolicy, fixed);
    if (!out.won) fail(`the careful bot lost a ${creature.id} hidden at ${cell.x},${cell.y} on ${size}x${size}`);
    used.push(out.used);
  });
  return { mean: used.reduce((a, b) => a + b, 0) / used.length, worst: Math.max(...used), cells: used.length };
}

function checkNewcomers() {
  for (const id of ["rootle", "muffle"]) {
    const creature = creatureById(id);
    for (const size of [10, 15, 20]) {
      const s = fromEveryCell(creature, size);
      const tries = creature.tries(size);
      console.log(`${`${id} ${size}x${size}, careful`.padEnd(30)} mean ${s.mean.toFixed(2)} tries, worst ${s.worst} of ${tries}, from all ${s.cells} hiding cells`);
      const spare = id === "rootle" ? 2 : 2;
      if (s.worst > tries - spare) fail(`${id} ${size}x${size}: the careful bot needed ${s.worst} of ${tries} tries; leave ${spare} spare`);
    }
  }
  const snark = creatureById("snark");
  for (const size of [10, 15, 20]) {
    const s = fromEveryCell(snark, size, size === 10 ? 1 : size === 15 ? 7 : 19);
    const par = snark.par!(size);
    console.log(`${`snark ${size}x${size}, careful`.padEnd(30)} mean ${s.mean.toFixed(2)} tries, worst ${s.worst} (par ${par}), from ${s.cells} hiding cells`);
    if (s.worst > par) fail(`snark ${size}x${size}: careful play should always make par ${par}, needed ${s.worst}`);
  }
}

/* ---------- Mixed Safari and the Daily Hunt ---------- */

function checkSafari() {
  const S = Math.max(40, Math.round(N * 0.8));
  for (const level of SAFARI_LEVELS) {
    const used: number[] = [];
    let hopeful = 0;
    for (let i = 0; i < S; i++) {
      const safari = createSafari(level.id, `check/${level.id}/${i}`);
      if (safari.config.members.length !== level.creatures || new Set(safari.config.members).size !== level.creatures) fail(`${level.id} safari ${i}: wrong creatures ${safari.config.members}`);
      const run = playSafari(safari);
      if (!run.won || run.used > level.budget - SAFARI_SPARE) fail(`${level.id} safari ${i}: the careful bot needed ${run.used} of ${level.budget}`);
      // What the player is told always leaves each creature's true square among its candidates.
      run.safari.readings.forEach((_, n) => {
        run.safari.hidden.forEach((cell, k) => {
          if (!safariCandidates(run.safari, run.safari.readings.slice(0, n + 1), k).some((c) => sameCell(c, cell))) fail(`${level.id} safari ${i}: creature ${k} lost by the solver after action ${n + 1}`);
        });
      });
      used.push(run.used);
      if (hopefulSafari(safari, `check/${i}`).won) hopeful++;
    }
    used.sort((a, b) => a - b);
    const mean = used.reduce((a, b) => a + b, 0) / S;
    console.log(`${`safari ${level.name}`.padEnd(30)} careful mean ${mean.toFixed(2)}, worst ${used[S - 1]} of ${level.budget} (par ${level.par}); a hopeful player wins ${pct(hopeful / S)}`);
    if (Math.abs(mean - level.par) > 1.2) fail(`${level.name}: par ${level.par} should be the careful bot's average, ${mean.toFixed(2)}`);
    if (hopeful / S < 0.55) fail(`${level.name}: a hopeful player should win most safaris, won ${pct(hopeful / S)}`);
  }
}

function checkDaily() {
  const days = 366;
  const start = new Date(2026, 11, 7);
  const keys = new Set<string>();
  let worst = 0;
  for (let d = 0; d < days; d++) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + d);
    const hunt = dailyHunt(date);
    if (hunt.number !== d + 1) fail(`the Daily Hunt on ${hunt.key} should be #${d + 1}, is #${hunt.number}`);
    keys.add(hunt.safari.hidden.map((c) => `${c.x},${c.y}`).join(" ") + hunt.safari.config.members.join());
    const run = playSafari(hunt.safari);
    if (!run.won || run.used > hunt.safari.config.budget - SAFARI_SPARE) fail(`Daily Hunt ${hunt.key}: the careful bot needed ${run.used}`);
    worst = Math.max(worst, run.used);
    if (d === 0 && JSON.stringify(dailyHunt(date).safari.hidden) !== JSON.stringify(hunt.safari.hidden)) fail("the same day dealt two different Daily Hunts");
  }
  if (keys.size < days - 2) fail(`Daily Hunts repeat: ${keys.size} different layouts in ${days} days`);
  const share = dailyShare(5, { ...playSafari(dailyHunt(start).safari).safari, status: "won" });
  if (!/^Mugwump & Co\. · Daily Hunt #5\n.+ {2}all 4 found in \d+ actions$/u.test(share)) fail(`the share text is not as designed:\n${share}`);
  console.log(`daily       ${days} days from the epoch: every hunt won by the careful bot with ${SAFARI_SPARE} actions to spare (worst ${worst}); ${keys.size} different layouts`);
}

/* ---------- The 1970s terminals ---------- */

type Fixture = { mugwump: { inputs: string[]; events: unknown[] }; hurkle: { inputs: string[]; events: unknown[] } };

function replay(program: TerminalProgram, inputs: string[]) {
  let step = bootTerminal(program);
  const events: TerminalEvent[] = [];
  for (const input of inputs) {
    step = typeLine(step.state, input);
    events.push(...step.events);
  }
  return events;
}

function checkTerminals() {
  const fixture = JSON.parse(readFileSync("tests/fixtures/mugwump-co-1970s.json", "utf8")) as Fixture;
  for (const program of ["mugwump", "hurkle"] as const) {
    const ours = replay(program, fixture[program].inputs)
      .filter((e) => e.kind !== "hidden")
      .map((e) => {
        const { fresh, ...rest } = e as TerminalEvent & { fresh?: boolean };
        return fresh === undefined ? e : rest;
      });
    const theirs = fixture[program].events;
    if (JSON.stringify(ours) !== JSON.stringify(theirs)) {
      const at = ours.findIndex((e, i) => JSON.stringify(e) !== JSON.stringify(theirs[i]));
      fail(`1970s ${program} differs from the original at event ${at}: ${JSON.stringify(ours[at])} against ${JSON.stringify(theirs[at])}`);
    }
  }
  // A fresh load always hides the same first mugwumps and hurkle: Microsoft BASIC without RANDOMIZE.
  const first = bootTerminal("mugwump").events[0];
  if (JSON.stringify(first) !== JSON.stringify(bootTerminal("mugwump").events[0])) fail("a fresh Mugwump should hide its first four in the same places");

  // Snark, step by step through its listing: rules refused and repeated, whole numbers only, radius 0 rules.
  let step = bootTerminal("snark", "check");
  const expect = (want: string, got: TerminalEvent[] | boolean) => {
    const ok = typeof got === "boolean" ? got : got.some((e) => e.kind === want);
    if (!ok) fail(`1970s snark: expected ${want}`);
  };
  step = timeOut(step.state);
  expect("nag", step.events);
  expect("cleared", step.clear === true);
  step = typeLine(step.state, "Y");
  expect("rules", step.state.phase === "more");
  step = timeOut(step.state);
  step = timeOut(step.state);
  expect("hidden", step.events);
  const spot = step.state.hidden[0];
  step = typeLine(step.state, "2.5,3");
  expect("not-whole", step.events);
  step = typeLine(step.state, `${spot.x + 3},${spot.y + 4}`);
  for (const bad of ["-1", "2.5"]) {
    step = typeLine(step.state, bad);
    expect("bad-radius", step.events);
  }
  step = typeLine(step.state, "5");
  if (!step.events.some((e) => e.kind === "answer" && e.answer === "on")) fail("1970s snark: a 3-4-5 circle should pass right through it");
  step = typeLine(step.state, `${spot.x + 1},${spot.y}`);
  step = typeLine(step.state, "0");
  if (!step.events.some((e) => e.kind === "answer" && e.answer === "outside")) fail("1970s snark: a radius of 0 on the wrong point says outside");
  step = typeLine(step.state, `${spot.x},${spot.y}`);
  step = typeLine(step.state, "0");
  const found = step.events.find((e) => e.kind === "found");
  if (!found || found.kind !== "found" || found.turn !== 3) fail(`1970s snark: found on the third answered guess, counting the finding one; got ${JSON.stringify(found)}`);
  step = typeLine(step.state, "x");
  expect("nag", step.events);
  step = typeLine(step.state, "N");
  expect("ended", step.events);
  console.log(`1970s       Mugwump (${fixture.mugwump.events.length} events) and Hurkle (${fixture.hurkle.events.length}) match the unmodified programs run in PC-BASIC; Snark follows its listing step by step`);
}

checkClues();
checkNewClues();
checkResolution();
checkDeterminism();
checkSolver();
checkShy();
checkHurkleClaim();
checkBalance();
checkNewcomers();
checkOriginals();
checkSafari();
checkDaily();
checkTerminals();

if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nAll Mugwump & Co. checks passed");
