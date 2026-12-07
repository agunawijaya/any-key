/*
 * Mugwump & Co.'s clues, solver and balance, checked.
 *
 *   npx tsx scripts/check-mugwump-co.ts           the checks (exits 1 if one fails)
 *   npx tsx scripts/check-mugwump-co.ts --n=400   more hunts per simulation
 *
 * Clues: every pair of cells on every grid gives the distance and direction
 * it should. Solver: in seeded hunts, shy ones included, the true hiding
 * place is always among the candidates. Balance: a careful bot and a naive
 * one against each creature, against the 1973 Mugwump's cut-short distances
 * and the 1977 Snark. Hurkle: the careful bot is run from every hiding cell,
 * and an exact count over strategies, to back the "always within five" tip.
 */

import { carefulPolicy, naivePolicy, playOut, type Outcome, type Policy } from "../lib/mugwump-co/bots";
import type { AnyCreature } from "../lib/mugwump-co/creature";
import { creatureById } from "../lib/mugwump-co/creatures";
import { allCells, compassTowards, sameCell, shownDistance, widen, type Cell } from "../lib/mugwump-co/grid";
import { createHunt, applyTool, type Hunt } from "../lib/mugwump-co/hunt";
import { originalMugwump, originalSnark } from "../lib/mugwump-co/original";
import { candidates } from "../lib/mugwump-co/solver";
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
  for (const creature of ["mugwump", "hurkle"]) {
    for (const shy of [false, true]) {
      for (let i = 0; i < N; i++) {
        const size = [10, 15, 20][i % 3];
        const rng = createRng(`solver/${creature}/${shy}/${i}`);
        let hunt: Hunt = createHunt({ creature, size, shy, seed: `solver-${i}` });
        while (hunt.status === "on") {
          hunt = applyTool(hunt, { at: { x: rng.int(0, size - 1), y: rng.int(0, size - 1) } });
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

checkClues();
checkResolution();
checkDeterminism();
checkSolver();
checkShy();
checkHurkleClaim();
checkBalance();
checkOriginals();

if (failures) {
  console.log(`\n${failures} check(s) failed`);
  process.exit(1);
}
console.log("\nAll Mugwump & Co. checks passed");
