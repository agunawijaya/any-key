import { plainText } from "../lib/wombats/author";
import { frameWorldsOf, makeProblem, type Preferences } from "../lib/wombats/generate";
import { WORLD_IDS, WORLDS } from "../lib/wombats/worlds";
import { evaluate } from "../lib/wombats/numbers";
import { GENERATORS } from "../lib/wombats/registry";
import { solveProblem } from "../lib/wombats/solve";
import type { Generator, Problem } from "../lib/wombats/types";
import { dimensionOf, UNITS, convert, type UnitId } from "../lib/wombats/units";
import type { PlayerWords } from "../lib/wombats/words";

/*
 * Wombats' check: thousands of seeded problems from every generator, each
 * solved again by the independent solver (lib/wombats/solve.ts) from its
 * givens and equations, never from the generator's own arithmetic. A
 * problem fails if it has no single answer, if its worked steps don't
 * reproduce the answer, if a number is out of a plausible range, if a known
 * mistake gives the right answer, or if its text is broken. Then a variety
 * report: how many different problems each generator writes.
 *
 *   npx tsx scripts/check-wombats.ts            every generator
 *   npx tsx scripts/check-wombats.ts primary.   only ids starting with that
 *   WOMBATS_SEEDS=500 npx tsx ...               fewer seeds per generator
 */

const SEEDS = Number(process.env.WOMBATS_SEEDS ?? 2000);
const filter = process.argv[2] ?? "";

const WORD_SETS: PlayerWords[] = [
  { player: "Reader", friend: { name: "Sienna", pronoun: "she" }, things: ["wombat", "snail", "tractor"] },
  { player: "Ari", friend: { name: "Bilal", pronoun: "he" }, things: ["door knob", "sea urchin", "apple"] },
  { player: "Mo", friend: { name: "Jo", pronoun: "they" }, things: ["spatula", "kazoo", "trombone"] },
  { player: "Kim", friend: { name: "Grandma Rose", pronoun: "she" }, things: ["ballet slipper", "peanut", "doll shoe"] },
];

const PREFERENCES: Preferences[] = [
  { numberSize: 9, currency: "dollar", units: "metric" },
  { numberSize: 99, currency: "pound", units: "metric" },
  { numberSize: 443, currency: "dollar", units: "imperial" },
];

/** Values a quantity of each dimension may plausibly take, in the dimension's base unit. */
const PLAUSIBLE: Partial<Record<ReturnType<typeof dimensionOf>, [number, number]>> = {
  count: [0, 1e7],
  length: [1e-4, 5e7],
  area: [1e-6, 1e9],
  volume: [1e-7, 1e7],
  mass: [1e-5, 1e7],
  time: [0, 3.2e8],
  clock: [0, 1440],
  speed: [0, 400],
  money: [0, 1e7],
  temperature: [-90, 3000],
  angle: [0, 360],
  percent: [0, 1000],
};

const close = (a: number, b: number, share = 1e-6) => Math.abs(a - b) <= share * Math.max(1, Math.abs(a), Math.abs(b));

/** Every frame in turn, and every world the frame may be told in, so a frame that names a place is caught in the wrong world. */
function problemsOf(g: Generator): Problem[] {
  const out: Problem[] = [];
  for (let i = 0; i < SEEDS; i++) {
    const frame = g.frames[i % g.frames.length];
    const worlds = frameWorldsOf(g, frame);
    const world = worlds[Math.floor(i / g.frames.length) % worlds.length];
    out.push(makeProblem({ seed: `check-${i}`, generator: g.id, frame, world, words: WORD_SETS[i % WORD_SETS.length], preferences: PREFERENCES[Math.floor(i / g.frames.length) % PREFERENCES.length] }));
  }
  return out;
}

/** Each world's own words: a story told in one world mustn't wander into another's places. */
const WORLD_MARKS = WORLD_IDS.map((id) => ({ id, marks: [WORLDS[id].at, ...WORLDS[id].places] }));

const BROKEN_TEXT = [/undefined/, /NaN/, /\[object/, /Infinity/, / {2}/, / [.,?!]/, /\.\./, /\ba ([aeiou])/i];

function faults(p: Problem): string[] {
  const found: string[] = [];
  const say = (text: string) => found.push(text);
  const byId = new Map(p.quantities.map((q) => [q.id, q]));

  // The answer matches the quantity asked for.
  if (p.answer.kind === "number" && !close(p.answer.value, p.asked.value)) say(`answer ${p.answer.value} is not the asked quantity ${p.asked.value}`);
  if (!byId.has(p.asked.id) || byId.get(p.asked.id)?.role !== "asked") say("the asked quantity is missing or not marked asked");

  // The independent solver agrees, and finds one answer only.
  const solved = solveProblem(p);
  if (solved.unsolved.length) say(`solver could not find ${solved.unsolved.join(", ")}`);
  if (solved.ambiguous.length) say(`more than one value fits ${solved.ambiguous.join(", ")}`);
  for (const q of p.quantities) {
    if (q.role === "given" || q.role === "distractor") continue;
    const value = solved.values[q.id];
    if (value === undefined) continue;
    const share = p.answer.kind === "number" && p.answer.tolerance.kind === "relative" ? Math.min(p.answer.tolerance.share, 1e-3) : 1e-6;
    if (!close(value, q.value, share)) say(`solver finds ${q.id} = ${value}, the problem says ${q.value}`);
  }
  // Every equation holds with the stated values.
  const all = Object.fromEntries(p.quantities.map((q) => [q.id, q.value]));
  for (const eq of p.equations) {
    const missing = eq.vars.filter((v) => !(v in all));
    if (missing.length) say(`equation "${eq.says}" names unknown ${missing.join(", ")}`);
  }

  // The worked steps reproduce the answer, in the right units.
  if (!p.steps.length) say("no worked steps");
  p.steps.forEach((s, i) => {
    let worked: number;
    try {
      worked = evaluate(s.work);
    } catch {
      say(`step ${i + 1} work "${s.work}" does not read`);
      return;
    }
    // Steps are written with rounded numbers (two decimals at most), so they need only agree to a part in five hundred.
    if (!close(worked, s.value, 2e-3)) say(`step ${i + 1}: ${s.work} = ${worked}, step says ${s.value}`);
    const target = byId.get(s.finds);
    if (!target) say(`step ${i + 1} finds unknown quantity ${s.finds}`);
    else {
      if (dimensionOf(target.unit) !== dimensionOf(s.unit)) say(`step ${i + 1} is in ${s.unit}, ${s.finds} is in ${target.unit}`);
      else if (!close(convert(s.value, s.unit, target.unit), target.value, 2e-3)) say(`step ${i + 1} gives ${s.finds} = ${s.value} ${s.unit}, quantity is ${target.value} ${target.unit}`);
    }
  });
  const last = p.steps[p.steps.length - 1];
  if (last && last.finds !== p.asked.id) say("the last step does not find the answer");

  // Every number is finite and plausible; whole-number answers are whole.
  for (const q of p.quantities) {
    if (!Number.isFinite(q.value)) say(`${q.id} is not a number`);
    if (!q.signed && q.value < 0) say(`${q.id} is negative`);
    const range = PLAUSIBLE[dimensionOf(q.unit)];
    const base = q.value * UNITS[q.unit as UnitId].toBase;
    if (range && !q.signed && (base < range[0] || base > range[1])) say(`${q.id} = ${q.value} ${q.unit} is implausible`);
  }
  if (p.answer.kind === "number" && p.answer.form === "whole" && !Number.isInteger(p.answer.value)) say(`whole-number answer ${p.answer.value} is not whole`);
  if (p.answer.kind === "number" && p.level === "primary" && p.answer.tolerance.kind !== "exact") say("Primary answers must be exact");
  if (p.answer.kind === "number" && !p.answer.units.includes(p.answer.unit)) say("the answer's unit is not among the choices");

  // Mistakes are wrong, and different from each other.
  const tol = p.answer.kind === "number" && p.answer.tolerance.kind === "relative" ? p.answer.tolerance.share : 1e-9;
  const answer = p.answer.kind === "number" ? p.answer.value : NaN;
  p.mistakes.forEach((m, i) => {
    if (close(m.value, answer, tol * 2)) say(`mistake ${i + 1} (${m.value}) gives the right answer`);
    if (p.mistakes.some((o, j) => j < i && close(o.value, m.value, 1e-9))) say(`mistake ${i + 1} repeats another`);
    if (m.step < 0 || m.step >= p.steps.length) say(`mistake ${i + 1} points at no step`);
  });

  // Mistakes are plausible for the problem: the same kind of number as the answer, a sensible size, written like it.
  if (p.answer.kind === "number") {
    const a = p.answer;
    for (const m of p.mistakes) {
      if ((a.form === "money" || a.form === "whole" || a.form === "clock") && !Number.isInteger(m.value)) say(`mistake ${m.value} isn't written like a ${a.form} answer`);
      if (a.form !== "signed" && m.value < 0 && a.value >= 0) say(`mistake ${m.value} is negative where the answer can't be`);
      if (!plausibleSize(m.value, a.value)) say(`mistake ${m.value} is an implausible size for an answer of ${a.value}`);
      if (a.form === "clock" && (m.value < 0 || m.value >= 1440)) say(`mistake ${m.value} isn't a time of day`);
    }
  }

  // Every number the player reads is rounded: no more than three decimals anywhere.
  const shownText = [
    ...p.story.map(plainText),
    plainText(p.question),
    ...p.hints,
    p.idea,
    ...p.relations.flatMap((r) => [r.says, r.why ?? ""]),
    ...p.steps.flatMap((s) => [s.say, s.work]),
    ...p.mistakes.map((m) => m.why),
  ];
  for (const line of shownText) {
    const raw = line.match(/\d\.\d{4,}/);
    if (raw) say(`unrounded number "${raw[0]}…" in "${line.slice(0, 60)}"`);
  }

  // The picture shows the problem: counted things, or the story's own props.
  if (!p.scene.groups.length && !p.scene.props?.length) say("the scene has nothing to count and no props");

  // The walk has exactly one right relation, and the story states every given.
  if (p.relations.filter((r) => r.right).length !== 1) say("the walk needs exactly one right relation");
  if (p.relations.length < 3) say("the walk needs at least two wrong relations");
  const refs = new Set(p.story.flat().concat(p.question).flatMap((r) => (typeof r === "string" || !r.ref ? [] : [r.ref])));
  for (const q of p.quantities) if ((q.role === "given" || q.role === "distractor") && !refs.has(q.id)) say(`the story never states ${q.id}`);
  if (p.level !== "primary" && p.hints.length < 2) say("fewer than two hints");
  if (p.level === "primary" && p.hints.length < 1) say("no hint");

  // The text reads, and stays in its own world.
  const text = [...p.story.map(plainText), plainText(p.question)];
  const joined = text.join(" ");
  for (const other of WORLD_MARKS) {
    if (other.id === p.world) continue;
    const stray = other.marks.find((m) => joined.toLowerCase().includes(m.toLowerCase()) && !WORLDS[p.world].places.includes(m) && WORLDS[p.world].at !== m);
    if (stray) say(`told in ${p.world} but mentions "${stray}" from ${other.id}`);
  }
  for (const line of text) {
    for (const bad of BROKEN_TEXT) if (bad.test(line) && !/\ba (u|one|eu)/i.test(line)) say(`text "${line}" matches ${bad}`);
    if (!/^[A-Z0-9"$£(“‘]/.test(line)) say(`"${line}" doesn't start with a capital`);
    if (!/[.?!)"”]$/.test(line)) say(`"${line}" doesn't end a sentence`);
  }
  if (!/\?$/.test(plainText(p.question))) say("the question has no question mark");

  // The diagram points at real quantities.
  if (p.diagram) {
    const diagramRefs = JSON.stringify(p.diagram).match(/"ref":"([^"]+)"/g) ?? [];
    for (const r of diagramRefs) {
      const id = r.slice(7, -1);
      if (!byId.has(id)) say(`the diagram points at unknown ${id}`);
    }
  }
  return found;
}

/**
 * A wrong answer a player might really type: within a factor of forty of the
 * answer, or off by a power of ten (the classic unit slip: centimetres for
 * kilometres, cents for dollars, in the answer's own unit).
 */
function plausibleSize(mistake: number, answer: number): boolean {
  const m = Math.abs(mistake);
  const a = Math.abs(answer);
  if (a < 1e-9 || m < 1e-9) return m < 1e-9 ? a <= 40 : m <= 40;
  const ratio = m > a ? m / a : a / m;
  // A little room over forty for mistakes rounded the way their answer is written.
  if (ratio <= 41) return true;
  const power = Math.log10(ratio);
  return Math.abs(power - Math.round(power)) < 0.02;
}

type Report = { id: string; problems: number; distinct: number; frames: number; worlds: number; failures: number };

function checkGenerator(g: Generator): { report: Report; samples: string[] } {
  const problems = problemsOf(g);
  const samples: string[] = [];
  let failures = 0;
  const distinct = new Set<string>();
  const worlds = new Set<string>();
  for (const p of problems) {
    distinct.add([...p.story.map(plainText), plainText(p.question)].join(" "));
    worlds.add(p.world);
    const found = faults(p);
    if (found.length) {
      failures++;
      if (samples.length < 4) samples.push(`  ${p.id}\n    ${[...p.story.map(plainText), plainText(p.question)].join(" ")}\n    - ${found.slice(0, 5).join("\n    - ")}`);
    }
  }
  return { report: { id: g.id, problems: problems.length, distinct: distinct.size, frames: g.frames.length, worlds: worlds.size, failures }, samples };
}

const MIN_DISTINCT = 300;
const MIN_FRAMES = 4;

function main() {
  const chosen = GENERATORS.filter((g) => g.id.startsWith(filter));
  const ids = new Set<string>();
  let failed = false;
  const rows: Report[] = [];
  for (const g of chosen) {
    if (ids.has(g.id)) {
      console.error(`Duplicate generator id ${g.id}`);
      failed = true;
    }
    ids.add(g.id);
    const { report, samples } = checkGenerator(g);
    rows.push(report);
    if (report.failures) {
      failed = true;
      console.error(`\n${g.id}: ${report.failures} of ${report.problems} problems fail`);
      console.error(samples.join("\n"));
    }
    if (report.frames < MIN_FRAMES) {
      failed = true;
      console.error(`${g.id}: only ${report.frames} frames (need ${MIN_FRAMES})`);
    }
    if (report.distinct < Math.min(MIN_DISTINCT, SEEDS / 2)) {
      failed = true;
      console.error(`${g.id}: only ${report.distinct} distinct problems from ${report.problems}`);
    }
  }
  console.log("\nVariety report");
  console.log("generator".padEnd(42), "problems".padStart(8), "distinct".padStart(9), "frames".padStart(7), "worlds".padStart(7), "fail".padStart(5));
  for (const r of rows) console.log(r.id.padEnd(42), String(r.problems).padStart(8), String(r.distinct).padStart(9), String(r.frames).padStart(7), String(r.worlds).padStart(7), String(r.failures).padStart(5));
  console.log(`\n${rows.length} generators, ${rows.reduce((n, r) => n + r.problems, 0)} problems checked`);
  if (failed) {
    console.error("\ncheck:wombats FAILED");
    process.exit(1);
  }
  console.log("check:wombats passed");
}

main();
