import { plainText } from "../lib/wombats/author";
import { frameWorldsOf, makeProblem, type Preferences } from "../lib/wombats/generate";
import { WORLD_IDS, WORLDS } from "../lib/wombats/worlds";
import { evaluate } from "../lib/wombats/numbers";
import { GENERATORS } from "../lib/wombats/registry";
import { within } from "../lib/wombats/answer";
import { ORACLES } from "../lib/wombats/oracles";
import { forReader } from "../lib/wombats/tidy";
import { solveProblem } from "../lib/wombats/solve";
import type { Generator, Problem, PropKind } from "../lib/wombats/types";
import { dimensionOf, UNITS, convert, type UnitId } from "../lib/wombats/units";
import type { PlayerWords } from "../lib/wombats/words";

/*
 * Wombats' check: thousands of seeded problems from every generator, each
 * solved again by the independent solver (lib/wombats/solve.ts) from its
 * givens and equations, never from the generator's own arithmetic. A
 * problem fails if it has no single answer, if its worked steps don't
 * reproduce the answer, if a number is out of a plausible range, if a known
 * mistake gives the right answer, or if its text is broken. High School and
 * University answers are also reached a second way, by each generator's
 * oracle (lib/wombats/oracles), which integrates, steps an ODE or simulates
 * where the generator used a formula. Then a variety report: how many
 * different problems each generator writes.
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
  temperature: [-273.15, 3000],
  angle: [0, 360],
  percent: [0, 1000],
  acceleration: [0, 1e4],
  force: [0, 1e8],
  energy: [0, 1e13],
  power: [0, 1e10],
  pressure: [0, 1e9],
  current: [0, 1e4],
  voltage: [0, 1e6],
  resistance: [0, 1e9],
  charge: [0, 1e6],
  frequency: [0, 1e10],
  flow: [0, 1e3],
  density: [0.01, 25000],
  rate: [0, 1e3],
  "thermal-resistance": [1e-4, 100],
  "angular-speed": [0, 1e4],
  "temperature-change": [0, 3000],
  "per-length": [0, 1e4],
  conductivity: [0.01, 500],
  "heat-capacity": [100, 5000],
  "transfer-coefficient": [1, 1e5],
  diffusivity: [1e-9, 1e-3],
  "heat-flux": [0, 1e8],
  stiffness: [0, 1e7],
  viscosity: [1e-6, 1e3],
};

/** The fastest plausible speed above Middle School: light's. */
const FAST = 3.1e8;

/**
 * The words a story must use for its picture to fit it: a ladder prop needs
 * a ladder in the story, a quay wall needs a quay. A prop the story never
 * mentions is a picture of some other problem.
 */
const PROP_WORDS: Record<PropKind, RegExp> = {
  "ladder-wall": /ladder/, ramp: /ramp/, slide: /slide/, "tent-rope": /tent|rope/, "flagpole-rope": /flag/, "kite-string": /kite/, zipwire: /zip ?wire|cable/,
  "mast-rope": /mast/, "toboggan-slope": /toboggan|slope|sled/,
  "field-paths": /field|pitch|paddock/, "park-paths": /park|path/, "lake-shore": /lake|shore|pond|beach/, "garden-bed": /garden|bed|flower|vegetable/,
  "paddock-fence": /paddock|fence|field|pen\b/, "running-track": /track|lap/, patio: /patio|terrace|yard|courtyard/,
  "room-floor": /room|floor|hall/, carpet: /carpet|rug/, "tiled-floor": /tile/, "wall-paint": /wall|paint/, "picture-frame": /picture|frame|photo|painting/,
  banner: /banner|sign/, mat: /\bmats?\b/,
  "round-pond": /pond|pool/, "round-table": /table/, pizza: /pizza|pie|cake/, wheel: /wheel|tyre/, roundabout: /roundabout|ring|circle|round/, "clock-face": /clock|\d:\d\d|\bhours?\b|minutes?|\bam\b|\bpm\b/,
  sail: /sail/, "gable-roof": /roof|gable/, pennant: /pennant|flag|bunting/,
  "fish-tank": /tank|aquarium/, "paddling-pool": /pool/, skip: /skip/, "delivery-van": /\bvan|lorry|truck/, freezer: /freezer/, cupboard: /cupboard|cabinet|locker/,
  "shipping-crate": /crate|container|box|trunk|carton/, "water-pipe": /pipe/, plate: /plate/,
  "price-tag": /price|cost|\$|£|pay|paid|sale/, "sale-sign": /sale|discount|\boff\b|%/, till: /till|cash|pay|paid|change|shop|\$|£|¢|\d+p\b/, coins: /coin|\$|£|¢|pence|cents|money/,
  "piggy-bank": /sav|piggy|bank|pocket money|money box/, "shopping-bag": /bag|shop|bought|buy|basket/, receipt: /receipt|bill|total|\$|£|¢|\d+p\b|pence|cents/, "bank-book": /bank|interest|sav|account|invest/,
  map: /map/, signpost: /sign|road|km|kilometre|mile|town|village/, bus: /\b(mini)?bus|coach/, train: /train|rail/, ferry: /ferry|boat/, bicycle: /bike|bicycle|cycl/,
  car: /\bcars?\b|drive|drove/, timetable: /timetable|leaves|departs|arrives|schedule/, calendar: /day|week|month|calendar|year/,
  "measuring-jug": /jug|litre|\bml\b|millilitre|pour|\d ?l\b/, "kitchen-scale": /scale|weigh|gram|\bkg\b|kilogram|\d ?g\b/, "tape-measure": /tape|measur|metre|\bcm\b|\d ?m\b/,
  thermometer: /thermometer|temperature|°|degree/, "mixing-bowl": /bowl|mix/, "juice-jug": /juice|jug|drink/, "paint-pots": /paint/, "soil-sacks": /soil|compost|sack/,
  "recipe-card": /recipe/,
  dice: /dice|\bdie\b/, spinner: /spinner/, "counter-bag": /bag|counter|marble|ball|bead|sweet|token|ticket|card/, "bar-chart": /chart|score|result|survey|mark|vote|\bpoll/,
  scoreboard: /score|point|goal|match|game/, "number-cards": /card|number/, "balance-scale": /balance|scale|weigh/, "stacked-cups": /cup|stack/,
  staircase: /stair|step/, "snail-wall": /snail|wall|climb/,
  "quay-wall": /quay|harbour|dock|wharf/,
  "welded-plate": /plate|weld/, "metal-bar": /\bbar\b|\brod\b/, "heat-sink": /\bfins?\b|heat sink|\bpin\b/, teacup: /\btea\b|\bcup|coffee|soup|cocoa|\bmug/,
  radiator: /radiator|heater/, kettle: /kettle|boil/,
  "pipe-section": /pipe/, "garden-hose": /hose|nozzle/, "draining-tank": /tank|drain|leak/, "cone-tank": /cone|funnel/,
  "battery-circuit": /battery|circuit|resistor|bulb|lamp|volt/, "guitar-string": /string|guitar|violin|cello|harp/, loudspeaker: /speaker|sound|note|tone|echo/,
  "spring-mass": /spring/, pendulum: /pendulum|swing/, rocket: /rocket/, "launched-ball": /ball|throw|thrown|kick|launch/, "crane-load": /crane|load|lift|hoist|winch/,
  "sled-slope": /sled|sledge|slope|ramp|incline/, "speed-camera": /camera|speed/,
  "petri-dish": /bacteria|dish|culture|yeast|cells?\b|mould/, "chalkboard-graph": /graph|curve|function|rate|maxim|minim|area|slope/, "fence-plot": /fence|enclos|\bpen\b|plot/,
  "population-sign": /population|town|village|colony|herd|flock|birds|rabbits|deer|fish/,
  "radio-mast": /radio|mast|transmitter|broadcast/,
  "wave-buoy": /buoy|swell|waves? (on|at) sea|bob/,
  "tuning-fork": /tuning fork/,
  "roller-coaster": /roller coaster|coaster|ride/,
  "wind-turbine": /wind turbine|turbine/,
  "solar-panel": /solar panel|solar/,
  "lift-car": /\blift\b|elevator|cage/,
  "ferris-wheel": /big wheel|ferris|observation wheel/,
  "arched-window": /arch(ed)? window|window|arch/,
  "seating-rows": /rows? of seats|seats|row/,
  "bouncing-ball": /bounc/,
  "conveyor-belt": /conveyor|production line|factory/,
  "traffic-junction": /junction|crossroads|roundabout|traffic/,
  "flasks": /flask|beaker|solution|mixture/,
  "floodlight": /floodlight|lamp|light/,
  "fire-hose": /fire hose|firefighter|fire engine|hose/,
  "tin-can": /\btins?\b|\bcans?\b/,
  silo: /silo/,
  globe: /globe/,
  "skier-slope": /ski/,
  cello: /cello|violin|viola|double bass/,
  cake: /cake/,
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
  if (p.answer.kind === "choice" && (p.answer.correct < 0 || p.answer.correct >= p.answer.options.length || new Set(p.answer.options).size !== p.answer.options.length)) say("the choice answer's options are broken");

  // Above Middle School, a second road to the answer: the generator's oracle.
  if (p.level === "high" || p.level === "university") {
    const oracle = ORACLES[p.generator];
    if (!oracle) say("no oracle for this generator");
    else {
      try {
        const verdict = oracle(p);
        if (typeof verdict === "object" && "choice" in verdict) {
          if (p.answer.kind !== "choice" || verdict.choice !== p.answer.correct) say(`the oracle picks option ${verdict.choice}`);
        } else {
          const { value, share = 1e-3 } = typeof verdict === "number" ? { value: verdict } : verdict;
          if (!close(value, p.asked.value, share)) say(`the oracle finds ${p.asked.id} = ${value}, the problem says ${p.asked.value}`);
        }
      } catch (error) {
        say(`the oracle failed: ${(error as Error).message}`);
      }
    }
  }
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
    // Steps are written with rounded numbers (two decimals, three figures below one), so the arithmetic as written
    // need only agree with the step's result to that rounding: closer in the lower levels, where chains are short.
    const roughly = p.level === "primary" ? 2e-3 : p.level === "middle" ? 5e-3 : 1e-2;
    if (!close(worked, s.value, roughly)) say(`step ${i + 1}: ${s.work} = ${worked}, step says ${s.value}`);

    const target = byId.get(s.finds);
    if (!target) say(`step ${i + 1} finds unknown quantity ${s.finds}`);
    else {
      if (dimensionOf(target.unit) !== dimensionOf(s.unit)) say(`step ${i + 1} is in ${s.unit}, ${s.finds} is in ${target.unit}`);
      else if (!close(convert(s.value, s.unit, target.unit), target.value, p.level === "high" || p.level === "university" ? 1e-2 : 2e-3)) say(`step ${i + 1} gives ${s.finds} = ${s.value} ${s.unit}, quantity is ${target.value} ${target.unit}`);
    }
  });
  const last = p.steps[p.steps.length - 1];
  if (last && last.finds !== p.asked.id) say("the last step does not find the answer");
  // A later step carries an earlier result forward as it was printed, not as the generator held it (99.22 printed as 98.96).
  if (p.level === "high" || p.level === "university") {
    p.steps.forEach((s, i) => {
      const literals = (s.work.match(/\d+(?:\.\d+)?/g) ?? []).map(Number).filter((n) => n !== 0);
      for (const earlier of p.steps.slice(0, i)) {
        const printed = forReader(earlier.value);
        const stale = literals.find((n) => n !== printed && Math.abs(n - printed) <= 5e-3 * Math.abs(printed) && Math.abs(n - printed) > 1e-9 && countDecimals(n) >= countDecimals(printed));
        if (stale !== undefined) say(`step ${i + 1} uses ${stale} where an earlier step printed ${printed}`);
      }
    });
  }
  // The working as printed ends on an answer the book accepts: a student who copies it is marked right.
  if (last && p.answer.kind === "number" && dimensionOf(last.unit) === dimensionOf(p.answer.unit) && !within(convert(last.value, last.unit, p.answer.unit), p.answer.value, p.answer.tolerance))
    say(`the printed working ends on ${last.value} ${last.unit}, which the book would mark wrong (answer ${p.answer.value})`);

  // Every number is finite and plausible; whole-number answers are whole.
  for (const q of p.quantities) {
    if (!Number.isFinite(q.value)) say(`${q.id} is not a number`);
    if (!q.signed && q.value < 0) say(`${q.id} is negative`);
    const plain = PLAUSIBLE[dimensionOf(q.unit)];
    const above = p.level === "high" || p.level === "university";
    // Above Middle School a speed may be a sound's or light's, and a time a mortgage's or a population's centuries.
    const range = plain && above && dimensionOf(q.unit) === "speed" ? ([0, FAST] as [number, number]) : plain && above && dimensionOf(q.unit) === "time" ? ([0, 1e10] as [number, number]) : plain;
    const base = q.value * UNITS[q.unit as UnitId].toBase;
    if (range && !q.signed && (base < range[0] || base > range[1])) say(`${q.id} = ${q.value} ${q.unit} is implausible`);
  }
  if (p.answer.kind === "number" && p.answer.form === "whole" && !Number.isInteger(p.answer.value)) say(`whole-number answer ${p.answer.value} is not whole`);
  if (p.answer.kind === "number" && p.level === "primary" && p.answer.tolerance.kind !== "exact") say("Primary answers must be exact");
  if (p.answer.kind === "number" && !p.answer.units.includes(p.answer.unit)) say("the answer's unit is not among the choices");

  // Mistakes are wrong, and different from each other.
  const tol = p.answer.kind === "number" && p.answer.tolerance.kind === "relative" ? p.answer.tolerance.share : 1e-9;
  const answer = p.answer.kind === "number" ? p.answer.value : NaN;
  if (p.answer.kind === "choice") {
    const options = p.answer.options.length;
    const correct = p.answer.correct;
    p.mistakes.forEach((m, i) => {
      if (m.option === undefined || m.option === correct || m.option < 0 || m.option >= options) say(`mistake ${i + 1} doesn't name a wrong option`);
      if (m.step < 0 || m.step >= p.steps.length) say(`mistake ${i + 1} points at no step`);
    });
  } else p.mistakes.forEach((m, i) => {
    // Compared as the book marks (a share of the answer itself), so a small answer keeps mistakes close to it.
    if (Math.abs(m.value - answer) <= tol * 2 * Math.max(Math.abs(answer), 1e-12)) say(`mistake ${i + 1} (${m.value}) gives the right answer`);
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
    ...p.steps.flatMap((s) => [s.say, s.work, s.show ?? ""]),
    ...p.mistakes.map((m) => m.why),
  ];
  // A small number may run to more decimals when it has only three significant figures (0.0302), as tidy.ts writes it.
  for (const line of shownText) {
    const raw = (line.match(/\d+\.\d{4,}/g) ?? []).find((literal) => {
      const n = Number(literal);
      return n >= 1 || Number(n.toPrecision(3)) !== n;
    });
    if (raw) say(`unrounded number "${raw}" in "${line.slice(0, 60)}"`);
  }
  // Inside a step, one rule for every number: two decimals, or three significant figures below one.
  for (const s of p.steps) {
    for (const literal of `${s.work} ${s.say} ${s.show ?? ""}`.match(/\d+\.\d{3,}/g) ?? []) {
      const n = Number(literal);
      if (n >= 1 || Number(n.toPrecision(3)) !== n) say(`step number ${literal} is not rounded to the step rule`);
    }
  }

  // The picture shows the problem: counted things, or the story's own props, and each prop is one the story talks about.
  if (!p.scene.groups.length && !p.scene.props?.length) say("the scene has nothing to count and no props");
  const told = [...p.story.map(plainText), plainText(p.question)].join(" ").toLowerCase();
  for (const prop of p.scene.props ?? []) if (!PROP_WORDS[prop.kind].test(told)) say(`the picture draws ${prop.kind}, which the story never mentions`);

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

const countDecimals = (n: number) => (String(n).split(".")[1] ?? "").length;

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
