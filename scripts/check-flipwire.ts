/*
 * Flipwire's checks: the solver against brute force, every shipped Light
 * Board, a large sample of Classic and Daily boards, the 1970s formulas
 * against values read from a GW-BASIC run, and the simulation numbers in
 * docs/flipwire/NOTES.md, each within a tolerance.
 *
 * Run with `npm run check:flipwire`. Exits with 1 on the first failure list.
 */

import { playOut } from "@/lib/flipwire/bot";
import { type Circuit, flipsOf, isSolved, layerFor, type Link, panelSwitches, problemsWith, startLamps } from "@/lib/flipwire/circuit";
import { campaignBoards, CHAPTERS } from "@/lib/flipwire/campaign";
import { dailyWiringFor } from "@/lib/flipwire/daily";
import { bitsFor, bitsOf, flipBit, solveFlips } from "@/lib/flipwire/gf2";
import { lightBoards } from "@/lib/flipwire/lightBoards";
import { press, startMachine } from "@/lib/flipwire/machine";
import { fewestPresses, isLineSolved, newPuzzle, partnerMap, pressOriginal, readEntry, resetLine, TEN } from "@/lib/flipwire/original";
import { solve } from "@/lib/flipwire/solver";
import { CLASSIC_STANDARD, CLASSIC_TUNING, classicCircuit } from "@/lib/flipwire/wiring";
import { createRng } from "@/lib/kit/rng";

const failures: string[] = [];
const check = (ok: boolean, message: string) => ok || failures.push(message);
const within = (value: number, target: number, tolerance: number, what: string) =>
  check(Math.abs(value - target) <= tolerance, `${what}: ${value.toFixed(4)} is not within ${tolerance} of ${target}`);

/** Plays a plan on a fresh machine; true if every panel lamp ends lit. */
function plays(c: Circuit, presses: number[]) {
  let m = startMachine(c);
  for (const s of presses) m = press(m, s);
  return isSolved(c, m.lamps);
}

/** The true minimum by breadth-first search over (lamps, last press), for small boards. */
function bruteForce(c: Circuit): number | null {
  const panel = panelSwitches(c);
  const key = (lamps: boolean[], last: number | null) => `${panel.map((i) => (lamps[i] ? 1 : 0)).join("")}/${last}`;
  let frontier = [{ lamps: startLamps(c), last: null as number | null }];
  const seen = new Set([key(frontier[0].lamps, null)]);
  for (let depth = 0; frontier.length && depth < 14; depth++) {
    const next: typeof frontier = [];
    for (const state of frontier) {
      if (isSolved(c, state.lamps)) return depth;
      for (const s of panel) {
        const lamps = [...state.lamps];
        for (const lamp of flipsOf(c, s, layerFor(c, s, state.last))) lamps[lamp] = !lamps[lamp];
        const k = key(lamps, s);
        if (!seen.has(k)) {
          seen.add(k);
          next.push({ lamps, last: s });
        }
      }
    }
    frontier = next;
  }
  return null;
}

/** The campaign's pars as designed (docs/flipwire/NOTES.md); a change here is a change to the game. */
const PINNED_PARS =
  "pairs-1 3, pairs-2 3, pairs-3 5, pairs-4 5, pairs-5 6, ghost-1 4, ghost-2 5, ghost-3 5, ghost-4 6, ghost-5 7, echo-1 4, echo-2 5, echo-3 5, echo-4 7, echo-5 7, rings-1 3, rings-2 4, rings-3 5, rings-4 5, rings-5 6, webs-1 3, webs-2 4, webs-3 6, webs-4 5, webs-5 8, mixed-1 5, mixed-2 5, mixed-3 4, mixed-4 4, mixed-5 6";

function randomCircuit(seed: string, withEcho: boolean): Circuit {
  const rng = createRng(seed);
  const n = rng.int(3, 7);
  const ghosts = rng.int(0, 1);
  const switches = Array.from({ length: n + ghosts }, (_, i) => ({ x: i, y: 0, label: String(i + 1), ghost: i >= n }));
  const links: Link[] = [];
  for (let from = 0; from < n; from++) {
    for (const layer of withEcho ? (["main", "echo"] as const) : (["main"] as const)) {
      const to = rng.int(0, n + ghosts - 2);
      links.push({ from, to: to >= from ? to + 1 : to, layer, shown: false });
    }
  }
  const start = [...Array(n).keys()].filter(() => rng.float() < 0.3);
  return { id: seed, name: seed, shape: "row", switches, links, start };
}

function checkSolver() {
  for (let k = 0; k < 400; k++) {
    const c = randomCircuit(`solver-${k}`, k % 2 === 1);
    const plan = solve(c, startLamps(c));
    const truth = bruteForce(c);
    check((plan === null) === (truth === null), `${c.id}: solver says ${plan ? "solvable" : "unsolvable"}, brute force disagrees`);
    if (plan && truth !== null) {
      check(plan.presses.length === truth, `${c.id}: solver found ${plan.presses.length} presses, the minimum is ${truth}`);
      check(plays(c, plan.presses), `${c.id}: the solver's plan does not light the board`);
    }
  }
  // Elimination by itself: a 5 × 5 board from all dark to all lit takes 15 presses, a known result.
  const effects = Array.from({ length: 25 }, (_, i) => {
    const x = i % 5;
    const y = Math.floor(i / 5);
    return bitsOf(25, [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => (x + dx >= 0 && x + dx < 5 && y + dy >= 0 && y + dy < 5 ? [(y + dy) * 5 + x + dx] : [])));
  });
  const all = bitsFor(25);
  for (let i = 0; i < 25; i++) flipBit(all, i);
  const big = solveFlips(effects, 25, all);
  check(big?.presses.length === 15 && big.quietPatterns === 2, `5x5 all-on: expected 15 presses and 2 quiet patterns, got ${big?.presses.length} and ${big?.quietPatterns}`);
}

function checkLightBoards() {
  const boards = lightBoards();
  for (const b of boards) {
    problemsWith(b).forEach((p) => failures.push(p));
    const plan = solve(b, startLamps(b));
    check(!!plan && plan.exact, `${b.id}: no exact solution`);
    if (plan) check(plays(b, plan.presses) && plan.presses.length === b.par, `${b.id}: par ${b.par} not confirmed by replay`);
    check(!isSolved(b, startLamps(b)), `${b.id}: starts already solved`);
    check(b.par >= 1, `${b.id}: par must be at least 1`);
  }
  console.log(`Light Boards: ${boards.length} boards, pars ${boards.map((b) => `${b.id} ${b.par}`).join(", ")}`);
}

function checkClassic() {
  const pars: Record<number, number> = {};
  let underStandard = 0;
  const samples = 1500;
  for (let k = 0; k < samples; k++) {
    const c = classicCircuit(`check-${k}`);
    problemsWith(c).forEach((p) => failures.push(p));
    check(c.par >= CLASSIC_TUNING.par[0] && c.par <= CLASSIC_TUNING.par[1], `${c.id}: par ${c.par} outside the tuning`);
    const plan = solve(c, startLamps(c));
    check(!!plan && plays(c, plan.presses), `${c.id}: plan does not light the board`);
    const noEcho = { ...c, links: c.links.filter((l) => l.layer === "main") };
    check(solve(noEcho, startLamps(noEcho)) !== null, `${c.id}: needs the echo wiring to be solved`);
    const ghostLinks = c.links.filter((l) => l.layer === "main" && c.switches[l.to].ghost).length;
    check(ghostLinks >= CLASSIC_TUNING.ghostLinks[0] && ghostLinks <= CLASSIC_TUNING.ghostLinks[1], `${c.id}: ${ghostLinks} main links to the ghost`);
    pars[c.par] = (pars[c.par] ?? 0) + 1;
    const bot = playOut(c);
    check(bot !== null, `${c.id}: the sensible player could not finish`);
    if (bot !== null && bot <= CLASSIC_STANDARD) underStandard++;
  }
  const rate = underStandard / samples;
  console.log(`Classic Wiring: ${samples} boards, pars ${JSON.stringify(pars)}, sensible player within ${CLASSIC_STANDARD}: ${(rate * 100).toFixed(1)}%`);
  within(rate, 0.73, 0.06, "Classic: sensible player within the standard");

  // Same seed, same board: the Daily depends on it.
  check(JSON.stringify(classicCircuit("repeat")) === JSON.stringify(classicCircuit("repeat")), "classicCircuit is not deterministic");
  const today = new Date(2026, 11, 7);
  for (let d = 0; d < 365; d++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
    const daily = dailyWiringFor(day);
    check(daily.number === d + 1, `Daily for ${daily.key} is #${daily.number}, expected #${d + 1}`);
    check(solve(daily.circuit, startLamps(daily.circuit))?.presses.length === daily.circuit.par, `Daily ${daily.key}: par mismatch`);
  }
}

/** Partner maps read from GW-BASIC (PC-BASIC 2.0.8) running the original's two formulas for fixed q. */
const GW_BASIC_MAPS: [number, string, string][] = [
  [0.5, "0297203738", "0746752818"],
  [0.25, "2148818866", "8746172129"],
  [0.123456, "6905172579", "2656554643"],
  [0.987654, "1307944919", "8321466812"],
  [0.0371, "5194992446", "3896592214"],
  [0.7311, "7477558641", "6193218514"],
  [0.3333, "0662557868", "5281977583"],
  [0.61803, "7570824115", "8964000275"],
  [0.9, "2923883528", "8232307742"],
  [0.1, "9235360964", "8675884414"],
];

function checkOriginal() {
  for (const [q, first, second] of GW_BASIC_MAPS) {
    const map = partnerMap(Math.fround(q));
    check(map.first.slice(1).join("") === first, `q=${q}: first wiring ${map.first.slice(1).join("")}, GW-BASIC gave ${first}`);
    check(map.second.slice(1).join("") === second, `q=${q}: second wiring ${map.second.slice(1).join("")}, GW-BASIC gave ${second}`);
  }

  // q = .5 wires switch 2 to itself: it ends lit whatever it was.
  const half = Math.fround(0.5);
  let g = newPuzzle(half);
  g = pressOriginal(g, 2).game;
  check(g.slots[2] === "O", "self-wired 2 should light from X");
  g = pressOriginal(g, 5).game; // 5 is wired to 2: puts it out again
  check(g.slots[2] === "X", "5 should flip 2 back to X");
  const after = pressOriginal(pressOriginal(g, 3).game, 3);
  check(after.second, "a repeat press must use the second wiring");
  // Switch 1 is wired to the invisible slot 0, which starts blank.
  const ghostPress = pressOriginal(newPuzzle(half), 1);
  check(ghostPress.flipped.includes(0) && ghostPress.game.slots[0] === "O", "pressing 1 at q=.5 should light slot 0 from blank");
  // Reset keeps count and the last press.
  const reset = resetLine(ghostPress.game);
  check(reset.count === 1 && reset.last === 1 && reset.slots.slice(1).every((s) => s === "X"), "reset must keep count and last press");
  check(pressOriginal(reset, 1).second, "after a reset the same number still triggers the second wiring");
  check(readEntry(-1).kind === "subscript" && readEntry(12).kind === "illegal" && readEntry(2.5).kind === "illegal" && readEntry(11).kind === "new-puzzle", "entry rules");
  check(Math.max(...GW_BASIC_MAPS.flatMap(([q]) => partnerMap(Math.fround(q)).first)) <= 9, "partners are 0..9, so 10 is nobody's partner");

  // The simulations recorded in NOTES.md.
  const rng = createRng("flipwire/notes");
  const samples = 5000;
  let ghost = 0;
  let selfWired = 0;
  let unsolvable = 0;
  const best: Record<string, number> = {};
  let sensibleWithin = 0;
  for (let k = 0; k < samples; k++) {
    const q = Math.fround(rng.float() || 0.5);
    const map = partnerMap(q);
    if (map.first.slice(1).includes(0)) ghost++;
    if (map.first.some((p, n) => n > 0 && p === n)) selfWired++;
    const fewest = fewestPresses(q);
    if (fewest === null) unsolvable++;
    best[String(fewest)] = (best[String(fewest)] ?? 0) + 1;
    const took = sensibleOriginal(q);
    if (took !== null && took <= 12) sensibleWithin++;
  }
  console.log(`1970s: ghost slot in ${((ghost / samples) * 100).toFixed(1)}% of puzzles, self-wired switch in ${((selfWired / samples) * 100).toFixed(1)}%, unsolvable ${unsolvable}/${samples}, fewest presses ${JSON.stringify(best)}, sensible player within 12: ${((sensibleWithin / samples) * 100).toFixed(1)}%`);
  within(ghost / samples, 0.635, 0.03, "1970s: share of puzzles with the ghost slot");
  within(selfWired / samples, 0.627, 0.03, "1970s: share with a self-wired switch");
  check(unsolvable / samples < 0.003, "1970s: unsolvable puzzles should be rare");
  check(Object.keys(best).every((k) => k === "null" || (Number(k) >= 4 && Number(k) <= 10)), "1970s: fewest presses outside 4..10");
  within(sensibleWithin / samples, 0.55, 0.08, "1970s: sensible player within 12");
}

/** The same sensible player against the 1970s program: learns each switch from its first press, then plans. */
function sensibleOriginal(q: number): number | null {
  let g = newPuzzle(q);
  const known = new Map<number, number[]>();
  const switches = Array.from({ length: TEN }, (_, i) => i + 1);
  while (!isLineSolved(g)) {
    if (g.count >= 40) return null;
    let move: number | undefined;
    const usable = [...known.keys()];
    if (usable.length) {
      const effects = usable.map((n) => bitsOf(TEN, known.get(n)!.map((s) => s - 1)));
      const dark = bitsFor(TEN);
      switches.forEach((n) => g.slots[n] !== "O" && flipBit(dark, n - 1));
      const plan = solveFlips(effects, TEN, dark);
      if (plan && (known.size === TEN || plan.presses.length <= 3)) move = plan.presses.map((k) => usable[k]).find((n) => n !== g.last);
    }
    move ??= switches.find((n) => !known.has(n) && n !== g.last && g.slots[n] !== "O") ?? switches.find((n) => !known.has(n) && n !== g.last) ?? switches.find((n) => n !== g.last && g.slots[n] !== "O");
    if (move === undefined) return null;
    const before = g.slots;
    const out = pressOriginal(g, move);
    // What the player sees: the slots 1..10 that changed.
    if (!out.second) known.set(move, switches.filter((n) => before[n] !== out.game.slots[n]));
    g = out.game;
  }
  return g.count;
}

/** Hidden Circuits: every board solvable, its par pinned, and each chapter's idea really needed or useful. */
function checkCampaign() {
  const boards = campaignBoards();
  check(CHAPTERS.length === 6 && boards.length === 30, `Hidden Circuits should have 6 chapters and 30 boards, has ${CHAPTERS.length} and ${boards.length}`);
  check(new Set(boards.map((b) => b.id)).size === boards.length, "two campaign boards share an id");
  const pars: string[] = [];
  for (const b of boards) {
    problemsWith(b).forEach((p) => failures.push(p));
    const plan = solve(b, startLamps(b));
    check(!!plan && plan.exact && plays(b, plan.presses) && plan.presses.length === b.par, `${b.id}: par ${b.par} not confirmed by replay`);
    const truth = b.switches.filter((s) => !s.ghost).length <= 10 ? bruteForce(b) : b.par;
    check(truth === b.par, `${b.id}: brute force says ${truth}, par is ${b.par}`);
    const mainOnly = solve({ ...b, links: b.links.filter((l) => l.layer === "main") }, startLamps(b));
    if (b.chapter === "echo" || b.id === "mixed-4" || b.id === "mixed-5") check(mainOnly === null || mainOnly.presses.length > b.par, `${b.id}: the echo wiring should be needed or save presses`);
    if (b.chapter === "ghost") check(b.switches.filter((s) => !s.ghost).length % 2 === 1, `${b.id}: an odd row, so the ghost's lever must be used`);
    if (b.chapter === "webs") check(b.switches.every((s, i) => s.ghost || b.links.filter((l) => l.from === i && !l.shown).length >= 2), `${b.id}: every switch in a web has two or more hidden partners`);
    pars.push(`${b.id} ${b.par}`);
  }
  check(PINNED_PARS === pars.join(", "), `campaign pars changed:\n    now  ${pars.join(", ")}\n    were ${PINNED_PARS}`);
  console.log(`Hidden Circuits: ${boards.length} boards, pars ${pars.join(", ")}`);
}

checkSolver();
checkCampaign();
checkLightBoards();
checkClassic();
checkOriginal();

if (failures.length) {
  console.error(`\n${failures.length} Flipwire check(s) failed:`);
  failures.slice(0, 40).forEach((f) => console.error(`  - ${f}`));
  process.exit(1);
}
console.log("\nFlipwire: all checks passed.");
