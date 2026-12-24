import type { Rng } from "../../../kit/rng";
import { writtenPlaces } from "../../answer";
import { asked, castFor, equation, given, key, mistake, para, quantity, quantityText, relations, type Cast } from "../../author";
import { GRAVITY, LAMINAR_LIMIT, WATER } from "../../data/materials";
import { evaluate } from "../../numbers";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Quantity, Step, Tolerance } from "../../types";
import { convert, type UnitId } from "../../units";
import { article, capitalise } from "../../words";
import { worldOf, type World, type WorldId } from "../../worlds";
import { sensibleMistakes } from "../middle/sensible-mistakes";
import { endsInsideAnswer, looksCarried } from "./printed-working";

/*
 * Fluid mechanics: water in pipes. The pipe problems all start the way an
 * engineer would, by checking the Reynolds number, because the parabolic
 * speed profile and Hagen–Poiseuille only hold while the flow is laminar.
 * Every pipe is drawn small enough and slow enough to stay well below the
 * limit. The narrowing problems are continuity first, then Bernoulli or a
 * jet's height.
 */

const TOPIC = "fluid-mechanics";

const WITHIN_A_PERCENT: Tolerance = { kind: "relative", share: 0.01 };

/** The slowest a draw may get to the laminar limit, so no problem sits on the edge of turbulence. */
const LAMINAR_MARGIN = 0.85;

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

/* ---------- Shared helpers ---------- */

/**
 * A number as a worked step writes it: two decimals, three significant
 * figures below one, and standard form below a ten-thousandth, so a
 * viscosity reads "1.31 × 10^-6" and the arithmetic as written still agrees
 * with the step.
 */
function written(n: number): string {
  if (n === 0) return "0";
  const size = Math.abs(n);
  const plain = size >= 1 ? Number(n.toFixed(2)) : Number(n.toPrecision(3));
  if ((String(plain).split(".")[1] ?? "").length > 3) {
    let exponent = Math.floor(Math.log10(size));
    let mantissa = Number((n / 10 ** exponent).toPrecision(3));
    if (Math.abs(mantissa) >= 10) {
      exponent += 1;
      mantissa = Number((mantissa / 10).toPrecision(3));
    }
    return `(${mantissa} × 10^${exponent})`;
  }
  return String(plain);
}

/** A value from `lo` to `hi` in whole steps of `size`. */
function drawn(rng: Rng, lo: number, hi: number, size: number): number {
  const n = rng.int(Math.ceil(lo / size - 1e-9), Math.floor(hi / size + 1e-9));
  return Number((n * size).toFixed(6));
}

/**
 * One line of the worked solution, with its algebra and the wrong ways a
 * student might put the numbers in. The step's result is what its arithmetic
 * gives as printed, with the rounded numbers a reader sees, so a calculator
 * reproduces it. `work` may offer fuller ways of writing the sum (an
 * earlier result worked out inline rather than rounded), tried in turn when
 * the rounded one lands too far from the exact value.
 */
function worked(say: string, show: string, work: string | string[], exact: number, unit: UnitId, finds: string, wrong: [string, string][]): Step {
  const ways = typeof work === "string" ? [work] : work;
  const close = (sum: string) => Math.abs(evaluate(sum) - exact) <= 1.5e-3 * Math.abs(exact);
  const chosen = ways.find(close) ?? ways[ways.length - 1];
  const value = close(chosen) ? evaluate(chosen) : exact;
  return { say, show, work: chosen, value, unit, finds, wrong };
}

/**
 * Mistakes a player could type and the book could tell apart from the
 * answer, which it accepts to within 1%. A mistake is written with the
 * answer's decimals, so one that would read as zero, or as a number it isn't
 * (0.36 shown as "0"), is left out.
 */
function tellable(answer: number, list: Mistake[]): Mistake[] {
  const places = writtenPlaces({ kind: "number", value: answer, unit: "none", form: "decimal", tolerance: WITHIN_A_PERCENT, units: [] }) ?? 3;
  const readsTrue = (value: number) => {
    const shownAs = Number(value.toFixed(places));
    return shownAs !== 0 && Math.abs(shownAs - value) <= 0.01 * Math.abs(value);
  };
  return sensibleMistakes(answer, list.filter((m) => Number.isFinite(m.value) && readsTrue(m.value) && Math.abs(m.value - answer) > 0.03 * Math.abs(answer)));
}

/** The slow speeds a pipe story is told in: centimetres a second, or millimetres for a drip. */
type SlowUnit = "cms" | "mms";

const SLOW: Record<SlowUnit, { perMetre: number; symbol: string; words: string }> = {
  cms: { perMetre: 100, symbol: "cm/s", words: "centimetres a second" },
  mms: { perMetre: 1000, symbol: "mm/s", words: "millimetres a second" },
};

/** A speed in metres a second, in the pipe's own slow unit. */
const slow = (unit: SlowUnit, metresASecond: number) => Number((metresASecond * SLOW[unit].perMetre).toFixed(6));

const answerFor = (q: Quantity): Draft["answer"] => ({ kind: "number", value: q.value, unit: q.unit, form: "decimal", tolerance: WITHIN_A_PERCENT, units: [] });

type Water = (typeof WATER)[number];

const waterAt = (temperature: number): Water => WATER.find((row) => row.temperature === temperature) ?? WATER[1];

type WaterQuantities = { temperature: Quantity; density: Quantity; viscosity: Quantity };

function waterQuantities(water: Water, densityRole: Quantity["role"], viscosityRole: Quantity["role"]): WaterQuantities {
  return {
    temperature: quantity("temperature", "temperature of the water", water.temperature, "degC", "distractor"),
    density: quantity("density", "density of the water", water.density, "kgm3", densityRole),
    viscosity: quantity("viscosity", "kinematic viscosity of the water", water.viscosity, "m2s", viscosityRole),
  };
}

/* ---------- Pipes: the settings shared by the profile and the flow ---------- */

type PipeFrame = "drip-line" | "saline-drip" | "glass-tube" | "cooling-coil" | "engine-line" | "coolant-loop" | "pitch-heating";

const PIPE_FRAMES: PipeFrame[] = ["drip-line", "saline-drip", "glass-tube", "cooling-coil", "engine-line", "coolant-loop", "pitch-heating"];

type PipeGivens = { diameter: Quantity; mean: Quantity; length: Quantity };

type PipeSetting = {
  worlds: WorldId[];
  /** Inside diameter, whole millimetres. */
  diameter: [number, number];
  /** Mean speed, m/s, drawn in steps of `speedStep` and capped below the laminar limit. */
  speed: [number, number];
  speedStep: number;
  /** The unit the story gives speeds in. */
  speedUnit: SlowUnit;
  /** The fewest litres the delivered-volume question asks for: the running time is lengthened to reach it. */
  fewestLitres: number;
  temperatures: number[];
  /** Length of the pipe, metres, in steps of `lengthStep`. */
  length: [number, number];
  lengthStep: number;
  liquid: "water" | "saline";
  /** How long it runs, minutes, for the delivered-volume question. */
  runs: [number, number];
  /** What catches the outflow, for the time-to-fill question. */
  catcher: { name: string; litres: [number, number]; step: number };
  /** Who runs the pipe, how long and wide it is, how fast the liquid goes. */
  opening: (k: Kit, g: PipeGivens) => Paragraph;
};

const PIPES: Record<PipeFrame, PipeSetting> = {
  "drip-line": {
    worlds: ["farm", "rainforest", "market", "space-station"],
    diameter: [12, 20],
    speed: [0.05, 0.1],
    speedStep: 0.005,
    speedUnit: "cms",
    fewestLitres: 3,
    temperatures: [20, 30],
    length: [20, 60],
    lengthStep: 5,
    liquid: "water",
    runs: [30, 90],
    catcher: { name: "watering can", litres: [5, 10], step: 1 },
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, waters a row of seedlings ${w.at} through a drip line: a black plastic pipe ${given(g.length)} long and ${given(g.diameter)} across the inside. The water creeps along it at a ${key("mean speed")} of ${given(g.mean)}.`,
  },
  "saline-drip": {
    worlds: ["hospital"],
    diameter: [3, 4],
    // A gravity drip gives one to four millilitres a minute: a few millimetres a second in a 3 to 4 mm line.
    speed: [0.0025, 0.0075],
    speedStep: 0.0005,
    speedUnit: "mms",
    fewestLitres: 0.1,
    temperatures: [20],
    length: [1, 3],
    lengthStep: 1,
    liquid: "saline",
    runs: [60, 240],
    catcher: { name: "measuring jug", litres: [0.1, 0.25], step: 0.05 },
    opening: ({ c, w }, g) =>
      para`On a practice stand ${w.at}, ${c.local.name}, ${c.local.role}, shows new staff how a saline drip runs. The saline flows down a clear plastic line ${given(g.length)} long and ${given(g.diameter)} across the inside, at a ${key("mean speed")} of ${given(g.mean)}. Treat the line as a smooth, straight pipe.`,
  },
  "glass-tube": {
    worlds: ["laboratory", "school"],
    diameter: [4, 10],
    speed: [0.08, 0.2],
    speedStep: 0.005,
    speedUnit: "cms",
    fewestLitres: 3,
    temperatures: [10, 20],
    length: [1, 3],
    lengthStep: 1,
    liquid: "water",
    runs: [10, 40],
    catcher: { name: "beaker", litres: [0.5, 2], step: 0.25 },
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, sets up a flow experiment ${w.at}: water from a header tank runs through a straight glass pipe ${given(g.length)} long and ${given(g.diameter)} across the inside, at a ${key("mean speed")} of ${given(g.mean)}.`,
  },
  "cooling-coil": {
    worlds: ["kitchen", "bakery"],
    diameter: [6, 10],
    speed: [0.08, 0.25],
    speedStep: 0.005,
    speedUnit: "cms",
    fewestLitres: 3,
    temperatures: [10],
    length: [3, 12],
    lengthStep: 1,
    liquid: "water",
    runs: [10, 60],
    catcher: { name: "bucket", litres: [5, 10], step: 1 },
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, checks the cooling coil of the ${w.id === "bakery" ? "chocolate tempering machine" : "ice-cream maker"} ${w.at}: a copper pipe ${given(g.length)} long and ${given(g.diameter)} across the inside, with cold water running through it at a ${key("mean speed")} of ${given(g.mean)}.`,
  },
  "engine-line": {
    worlds: ["garage", "harbour"],
    diameter: [6, 10],
    speed: [0.08, 0.25],
    speedStep: 0.005,
    speedUnit: "cms",
    fewestLitres: 3,
    temperatures: [10, 20],
    length: [1, 4],
    lengthStep: 1,
    liquid: "water",
    runs: [10, 45],
    catcher: { name: "bucket", litres: [10, 20], step: 1 },
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, is flushing a new cooling-water line ${w.at} before it goes into ${w.id === "harbour" ? "a fishing boat's engine" : "a vintage car"}. To wash out the swarf from the cutting, ${c.local.they} ${c.local.does("run")} clean water through it: the line is a pipe ${given(g.length)} long and ${given(g.diameter)} across the inside, and the water moves at a ${key("mean speed")} of ${given(g.mean)}.`,
  },
  "coolant-loop": {
    worlds: ["space-station"],
    diameter: [6, 12],
    speed: [0.06, 0.15],
    speedStep: 0.005,
    speedUnit: "cms",
    fewestLitres: 3,
    temperatures: [20, 30, 40],
    length: [10, 40],
    lengthStep: 5,
    liquid: "water",
    runs: [10, 60],
    catcher: { name: "spare tank", litres: [2, 5], step: 0.5 },
    opening: ({ c, w }, g) =>
      para`${capitalise(w.at)}, the computers are kept cool by a water loop. ${c.local.name}, ${c.local.role}, looks up its numbers: a pipe ${given(g.length)} long and ${given(g.diameter)} across the inside carries water past the warm electronics at a ${key("mean speed")} of ${given(g.mean)}.`,
  },
  "pitch-heating": {
    worlds: ["football"],
    diameter: [16, 20],
    speed: [0.04, 0.08],
    speedStep: 0.005,
    speedUnit: "cms",
    fewestLitres: 3,
    temperatures: [40],
    length: [60, 200],
    lengthStep: 10,
    liquid: "water",
    runs: [30, 120],
    catcher: { name: "drum", litres: [20, 50], step: 5 },
    opening: ({ c, w }, g) =>
      para`Under the grass ${w.at}, warm water runs through heating pipes so the pitch never freezes. ${c.local.name}, ${c.local.role}, reads the plan: each pipe is ${given(g.length)} long and ${given(g.diameter)} across the inside, and the water moves at a ${key("mean speed")} of ${given(g.mean)}.`,
  },
};

const PIPE_FRAME_WORLDS = Object.fromEntries(PIPE_FRAMES.map((f) => [f, PIPES[f].worlds])) as Record<string, WorldId[]>;

const PIPE_WORLDS = Array.from(new Set(PIPE_FRAMES.flatMap((f) => PIPES[f].worlds)));

type PipeNumbers = { diameter: number; mean: number; length: number; water: Water; unit: SlowUnit };

/**
 * Whether a Reynolds number has the same leading figures as the density
 * (1000 against 998, or 10 against the 9.98 in μ = 9.98 × 10⁻⁴): a reader
 * could take one for the other, so such a draw is made again.
 */
function looksLikeDensity(reynolds: number, density: number): boolean {
  const apart = Math.abs(Math.log10(reynolds) - Math.log10(density)) % 1;
  return Math.min(apart, 1 - apart) < 0.005;
}

/** A pipe's numbers, with the mean speed held well below the laminar limit for its width and temperature. */
function pipeNumbers(rng: Rng, s: PipeSetting): PipeNumbers {
  const water = waterAt(rng.pick(s.temperatures));
  const diameter = rng.int(s.diameter[0], s.diameter[1]);
  const fastestLaminar = (LAMINAR_MARGIN * LAMINAR_LIMIT * water.viscosity) / (diameter / 1000);
  const fastest = Math.max(s.speed[0], Math.min(s.speed[1], fastestLaminar));
  let mean = drawn(rng, s.speed[0], fastest, s.speedStep);
  for (let tries = 0; tries < 20 && looksLikeDensity((mean * diameter) / 1000 / water.viscosity, water.density); tries++) mean = drawn(rng, s.speed[0], fastest, s.speedStep);
  const length = drawn(rng, s.length[0], s.length[1], s.lengthStep);
  return { diameter, mean, length, water, unit: s.speedUnit };
}

/** The liquid's properties, as the story states them. */
function propertiesOf(s: PipeSetting, q: WaterQuantities): Paragraph {
  return s.liquid === "saline"
    ? para`Saline flows almost exactly like water at ${given(q.temperature)}, which has a density of ${given(q.density)} and a ${key("kinematic viscosity")} of ${given(q.viscosity)}.`
    : para`The water is at ${given(q.temperature)}, where its density is ${given(q.density)} and its ${key("kinematic viscosity")} is ${given(q.viscosity)}.`;
}

/** The first step of every pipe problem: the Reynolds number, to show the flow is laminar. */
function reynoldsStep(n: PipeNumbers, re: Quantity): Step {
  const { mean, diameter, water, unit } = n;
  return worked(
    `First check that the flow is laminar. With the speed and the diameter in metres (${slow(unit, mean)} ${SLOW[unit].symbol} = ${mean} m/s, ${diameter} mm = ${diameter / 1000} m), work out the Reynolds number. Below ${LAMINAR_LIMIT} the flow is laminar: smooth layers sliding over one another.`,
    "Re = v̄D/ν",
    `${written(mean)} × ${written(diameter / 1000)} ÷ ${written(water.viscosity)}`,
    re.value,
    "none",
    "re",
    [
      [`${written(mean)} × ${diameter} ÷ ${written(water.viscosity)}`, "That leaves the diameter in millimetres: turn it into metres first."],
      [`${written(mean)} × ${written(diameter / 2000)} ÷ ${written(water.viscosity)}`, "That uses the radius; the Reynolds number of a pipe uses the whole diameter."],
      [`${written(slow(unit, mean))} × ${written(diameter / 1000)} ÷ ${written(water.viscosity)}`, `That leaves the speed in ${SLOW[unit].words}: turn it into metres a second first.`],
    ],
  );
}

const reynoldsQuantity = (n: PipeNumbers) => quantity("re", "Reynolds number", (n.mean * n.diameter) / 1000 / n.water.viscosity, "none", "between");

const reynoldsEquation = (unit: SlowUnit) => equation("Re = v̄D/ν", ["re", "mean", "diameter", "viscosity"], (v) => v.re - ((v.mean / SLOW[unit].perMetre) * (v.diameter / 1000)) / v.viscosity);

/* ---------- The pipe: the speed across it ---------- */

type ProfileAsk = "centre" | "at" | "where" | "near";

function profileAsk(rng: Rng): ProfileAsk {
  const roll = rng.float();
  if (roll < 0.25) return "centre";
  if (roll < 0.6) return "at";
  if (roll < 0.85) return "where";
  return "near";
}

const pipeProfile: Generator = {
  id: "university.fluids.pipe-profile",
  level: "university",
  topic: TOPIC,
  title: "The pipe",
  frames: PIPE_FRAMES,
  worlds: PIPE_WORLDS,
  frameWorlds: PIPE_FRAME_WORLDS,
  make(ctx, frame) {
    const setting = PIPES[frame as PipeFrame];
    const n = pipeNumbers(ctx.rng, setting);
    return speedAcross(kitFor(ctx), setting, n, profileAsk(ctx.rng));
  },
};

/** The question's own numbers: the distance from the centre, or the speed wanted there. */
type ProfilePoint = { offset?: Quantity; speedAt?: Quantity; target?: Quantity; distance?: Quantity; gap?: Quantity; speedNear?: Quantity };

function profilePoint(rng: Rng, ask: ProfileAsk, radius: number, centreSpeed: number, unit: SlowUnit): ProfilePoint {
  if (ask === "at") {
    const offset = drawn(rng, 0.25 * radius, 0.85 * radius, radius >= 5 ? 1 : 0.1);
    return {
      offset: quantity("offset", "distance of the bead from the centre", offset, "mm"),
      speedAt: quantity("speedAt", "speed of the bead", centreSpeed * (1 - (offset / radius) ** 2), unit, "asked"),
    };
  }
  if (ask === "where") {
    const target = Number((centreSpeed * (0.2 + 0.65 * rng.float())).toPrecision(2));
    return {
      target: quantity("target", "speed wanted for the bead", target, unit),
      distance: quantity("distance", "distance from the centre", radius * Math.sqrt(1 - target / centreSpeed), "mm", "asked"),
    };
  }
  if (ask === "near") {
    const gap = drawn(rng, 0.15 * radius, 0.6 * radius, radius >= 5 ? 1 : 0.1);
    return {
      gap: quantity("gap", "distance of the bead from the wall", gap, "mm"),
      offset: quantity("offset", "distance of the bead from the centre", radius - gap, "mm", "between"),
      speedNear: quantity("speedNear", "speed of the bead", centreSpeed * (1 - ((radius - gap) / radius) ** 2), unit, "asked"),
    };
  }
  return {};
}

function speedAcross(kit: Kit, s: PipeSetting, n: PipeNumbers, ask: ProfileAsk): Draft {
  const { ctx, c } = kit;
  const R = n.diameter / 2;
  const unit = n.unit;
  const vbar = slow(unit, n.mean);
  const vmax = 2 * vbar;
  const liquid = s.liquid;
  const diameter = quantity("diameter", "inside diameter of the pipe", n.diameter, "mm");
  const mean = quantity("mean", `mean speed of the ${liquid}`, vbar, unit);
  const length = quantity("length", "length of the pipe", n.length, "m", "distractor");
  const water = waterQuantities(n.water, "distractor", "given");
  const re = reynoldsQuantity(n);
  const centre = quantity("centre", "speed at the centre", vmax, unit, ask === "centre" ? "asked" : "between");
  const radius = quantity("radius", "radius of the pipe", R, "mm", "between");
  const point = profilePoint(ctx.rng, ask, R, vmax, unit);
  const bead = `a tiny bead shaped like ${article(c.thing.name)}`;
  const drifts = `It weighs the same as the ${liquid} it pushes aside and drifts along with the flow`;

  const beadParagraph: Record<ProfileAsk, Paragraph> = {
    centre: para`${c.friend.run} slips ${bead} into the ${liquid}. ${drifts}, riding ${key("right along the middle")} of the pipe.`,
    at: para`${c.friend.run} slips ${bead} into the ${liquid}. ${drifts}, keeping ${point.offset ? given(point.offset) : ""} ${key("from the centre")} of the pipe all the way along.`,
    where: para`${c.friend.run} slips ${bead} into the ${liquid} and wants it to travel at exactly ${point.target ? given(point.target) : ""}. ${drifts}, so it only has to start at the right ${key("distance from the centre")}.`,
    near: para`${c.friend.run} slips ${bead} into the ${liquid}. ${drifts}, keeping ${point.gap ? given(point.gap) : ""} ${key("from the wall")} of the pipe all the way along.`,
  };
  const question: Record<ProfileAsk, Paragraph> = {
    centre: para`How ${asked("fast")} does the bead travel?`,
    at: para`What is the ${asked("speed of the bead")}?`,
    where: para`How ${asked("far from the centre")} of the pipe must the bead ride?`,
    near: para`What is the ${asked("speed of the bead")}?`,
  };

  const steps = profileSteps(n, ask, re, centre, radius, point);
  const askedQuantity = ask === "centre" ? centre : (point.speedAt ?? point.distance ?? point.speedNear) as Quantity;
  const usesRadius = ask === "at" || ask === "where" || ask === "near";

  return {
    story: [s.opening(kit, { diameter, mean, length }), propertiesOf(s, water), beadParagraph[ask]],
    question: question[ask],
    quantities: [diameter, mean, length, water.temperature, water.density, water.viscosity, re, centre, ...(usesRadius ? [radius] : []), ...Object.values(point).filter((q): q is Quantity => !!q)],
    asked: askedQuantity,
    equations: profileEquations(ask, unit),
    relations: profileRelations(ask),
    steps,
    idea: "In slow, laminar pipe flow the liquid touching the wall sticks to it (no slip), so the speed climbs along a parabola from zero at the wall to twice the mean speed at the centre.",
    hints: profileHints(ask),
    mistakes: profileMistakes(n, ask, point),
    keyWords: ["mean speed", "kinematic viscosity", { centre: "right along the middle", at: "from the centre", where: "distance from the centre", near: "from the wall" }[ask]],
    answer: answerFor(askedQuantity),
    scene: { groups: [], people: c.people, caption: `${capitalise(liquid)} in a pipe ${quantityText(diameter)} across`, props: [{ kind: "pipe-section", label: quantityText(diameter) }] },
    diagram: profileDiagram(ask, diameter, mean, point, R),
  };
}

function profileEquations(ask: ProfileAsk, unit: SlowUnit) {
  const centre = equation("v_max = 2v̄", ["centre", "mean"], (v) => v.centre - 2 * v.mean);
  const radius = equation("R = D ÷ 2", ["radius", "diameter"], (v) => v.radius - v.diameter / 2);
  const parabola = (speed: string, r: string) => equation("v = v_max(1 − r²/R²)", [speed, "centre", r, "radius"], (v) => v[speed] - v.centre * (1 - (v[r] / v.radius) ** 2));
  const fromCentre = equation("r = R − the distance from the wall", ["offset", "radius", "gap"], (v) => v.offset - (v.radius - v.gap));
  return {
    centre: [reynoldsEquation(unit), centre],
    at: [reynoldsEquation(unit), centre, radius, parabola("speedAt", "offset")],
    where: [reynoldsEquation(unit), centre, radius, parabola("target", "distance")],
    near: [reynoldsEquation(unit), centre, radius, fromCentre, parabola("speedNear", "offset")],
  }[ask];
}

function profileSteps(n: PipeNumbers, ask: ProfileAsk, re: Quantity, centre: Quantity, radius: Quantity, point: ProfilePoint): Step[] {
  const unit = n.unit;
  const vbar = written(slow(unit, n.mean));
  const vmax = written(centre.value);
  const R = written(radius.value);
  const D = n.diameter;
  const centreStep = worked(
    "The liquid touching the wall sticks to it (the no-slip condition), so the speed rises from zero at the wall to its greatest at the centre. For the laminar parabola, the centre runs at twice the mean speed.",
    "v_max = 2v̄",
    `2 × ${vbar}`,
    centre.value,
    unit,
    "centre",
    [
      [vbar, "That's the mean speed itself; the centre is the fastest part of the flow."],
      [`1.5 × ${vbar}`, "One and a half times the mean is for flow between two flat plates; in a round pipe it is twice."],
      [`${vbar} ÷ 2`, "The centre is faster than the mean, not slower."],
    ],
  );
  const radiusStep = worked("Distances across the pipe are measured from the centre, so you need the radius: half the diameter.", "R = D ÷ 2", `${D} ÷ 2`, radius.value, "mm", "radius", [
    [`${D}`, "That's the diameter; from the centre to the wall is half of it."],
    [`${D} × 2`, "The radius is half the diameter, not double it."],
  ]);
  const start = [reynoldsStep(n, re), centreStep];
  if (ask === "centre") return start;
  if (ask === "near" && point.gap && point.offset && point.speedNear) {
    const gap = written(point.gap.value);
    const r = written(point.offset.value);
    return [
      ...start,
      radiusStep,
      worked(
        "The liquid touching the wall sticks to it, so the speed there is zero and the parabola is measured from the centre, where r = R is the wall. The bead is a gap away from the wall, so its distance from the centre is R less that gap.",
        "r = R − gap",
        `${R} − ${gap}`,
        point.offset.value,
        "mm",
        "offset",
        [
          [gap, "That is the distance from the wall; the parabola needs the distance from the centre."],
          [`${R} + ${gap}`, "Moving in from the wall takes the gap off the radius; it does not add to it."],
        ],
      ),
      worked("Put the bead's distance from the centre into the parabola.", "v = v_max(1 − r²/R²)", `${vmax} × (1 − ${r}^2 ÷ ${R}^2)`, point.speedNear.value, unit, "speedNear", [
        [`${vmax} × (1 − ${gap}^2 ÷ ${R}^2)`, "That puts the distance from the wall where the distance from the centre belongs."],
        [`${vmax} × ${gap} ÷ ${R}`, "The speed does not climb in a straight line from the wall: it is a parabola, so it rises quickly at first."],
        [`${vbar} × (1 − ${r}^2 ÷ ${R}^2)`, "That starts from the mean speed; the parabola starts from the centre speed."],
      ]),
    ];
  }
  if (ask === "at" && point.offset && point.speedAt) {
    const r = written(point.offset.value);
    return [
      ...start,
      radiusStep,
      worked("Put the bead's distance from the centre into the parabola.", "v = v_max(1 − r²/R²)", `${vmax} × (1 − ${r}^2 ÷ ${R}^2)`, point.speedAt.value, unit, "speedAt", [
        [`${vmax} × (1 − ${r} ÷ ${R})`, "The speed falls with the square of r/R: the profile is a parabola, not a straight line."],
        [`${vmax} × (1 − ${r}^2 ÷ ${D}^2)`, "That uses the diameter where the radius belongs."],
        [`${vbar} × (1 − ${r}^2 ÷ ${R}^2)`, "That starts from the mean speed; the parabola starts from the centre speed."],
      ]),
    ];
  }
  if (point.target && point.distance) {
    const t = written(point.target.value);
    const fromMean: [string, string][] = point.target.value < slow(unit, n.mean) ? [[`${R} × √(1 − ${t} ÷ ${vbar})`, "That divides by the mean speed; the parabola is measured against the centre speed."]] : [];
    return [
      ...start,
      radiusStep,
      worked("Set the parabola equal to the speed wanted and solve for r.", "v = v_max(1 − r²/R²), so r = R√(1 − v/v_max)", `${R} × √(1 − ${t} ÷ ${vmax})`, point.distance.value, "mm", "distance", [
        [`${R} × (1 − ${t} ÷ ${vmax})`, "The bracket gives r²/R², so you still need its square root."],
        [`${D} × √(1 − ${t} ÷ ${vmax})`, "That uses the diameter where the radius belongs."],
        ...fromMean,
      ]),
    ];
  }
  return start;
}

function profileRelations(ask: ProfileAsk) {
  const flat: [string, string] = ["speed is the same all the way across the pipe", "The liquid at the wall doesn't move (no slip), so the speed has to change across the pipe."];
  const sameAsMean: [string, string] = ["centre speed = mean speed", "The centre is the fastest part; in laminar flow it runs at twice the mean."];
  switch (ask) {
    case "centre":
      return relations("centre speed = 2 × mean speed", sameAsMean, ["centre speed = 1.5 × mean speed", "That's the rule for flow between two flat plates, not a round pipe."], flat);
    case "near":
      return relations(
        "speed = centre speed × (1 − r²/R²), with r = R − the distance from the wall",
        ["speed = centre speed × (distance from the wall ÷ R)", "The speed is zero at the wall and greatest at the centre, but it does not rise in a straight line: it is a parabola."],
        ["speed = centre speed × (1 − gap²/R²)", "The parabola is measured from the centre, so r is the distance from the centre, not from the wall."],
        flat,
      );
    default:
      return relations(
        "speed = centre speed × (1 − r²/R²), with centre speed = 2 × mean speed",
        ["speed = centre speed × (1 − r/R)", "The speed falls with the square of r/R: the profile is a parabola, not a cone."],
        ["speed = mean speed × (1 − r²/R²)", "The parabola starts from the centre speed, which is twice the mean."],
        flat,
      );
  }
}

function profileHints(ask: ProfileAsk): string[] {
  const first = "Work out the Reynolds number first, with the diameter in metres. Is the flow laminar?";
  switch (ask) {
    case "centre":
      return [first, "In laminar pipe flow, how does the speed at the centre compare with the mean speed?"];
    case "near":
      return [first, "The parabola v = v_max(1 − r²/R²) has r measured from the centre, and the liquid at the wall sticks to it. How far from the centre is the bead?", "Find the centre speed from the mean, then put r = R − the gap into the parabola."];
    case "at":
      return [first, "Find the centre speed from the mean, then use v = v_max(1 − r²/R²).", "Measure r from the centre, and use the radius R, not the diameter."];
    case "where":
      return [first, "Find the centre speed from the mean, then set v_max(1 − r²/R²) equal to the speed wanted.", "Solve for r²/R² first, then take the square root."];
  }
}

function profileMistakes(n: PipeNumbers, ask: ProfileAsk, point: ProfilePoint): Mistake[] {
  const vbar = slow(n.unit, n.mean);
  const vmax = 2 * vbar;
  const R = n.diameter / 2;
  const D = n.diameter;
  switch (ask) {
    case "centre":
      return tellable(vmax, [
        mistake(vbar, "That's the mean speed. In laminar flow the centre runs at twice the mean.", 1),
        mistake(1.5 * vbar, "One and a half times the mean is for flow between flat plates; in a round pipe the centre runs at twice the mean.", 1),
        mistake(vbar / 2, "That halves the mean speed, but the centre is the fastest part, at twice the mean.", 1),
      ]);
    case "near": {
      const gap = point.gap?.value ?? 0;
      return tellable(vmax * (1 - ((R - gap) / R) ** 2), [
        mistake(vmax * (1 - (gap / R) ** 2), "That uses the distance from the wall as if it were the distance from the centre. r is measured from the centre.", 3),
        mistake((vmax * gap) / R, "That has the speed rising in a straight line from zero at the wall. The profile is a parabola.", 4),
        mistake(vbar * (1 - ((R - gap) / R) ** 2), "That starts the parabola from the mean speed. Double the mean to get the centre speed first.", 1),
      ]);
    }
    case "at": {
      const r = point.offset?.value ?? 0;
      return tellable(vmax * (1 - (r / R) ** 2), [
        mistake(vbar * (1 - (r / R) ** 2), "That starts the parabola from the mean speed. Double the mean to get the centre speed first.", 1),
        mistake(vmax * (1 - (r / D) ** 2), "That uses the diameter as the radius. R runs from the centre to the wall, half the diameter.", 2),
        mistake(vmax * (1 - r / R), "That drops the square: the speed falls as 1 − r²/R², a parabola, not a straight line.", 3),
      ]);
    }
    case "where": {
      const t = point.target?.value ?? 0;
      return tellable(R * Math.sqrt(1 - t / vmax), [
        mistake(R * Math.sqrt(1 - t / vbar), "That measures the speed against the mean. The parabola starts from the centre speed, twice the mean.", 1),
        mistake(D * Math.sqrt(1 - t / vmax), "That uses the diameter as the radius. R runs from the centre to the wall.", 2),
        mistake(R * (1 - t / vmax), "That leaves out the square root: the bracket gives r²/R², not r/R.", 3),
      ]);
    }
  }
}

function profileDiagram(ask: ProfileAsk, diameter: Quantity, mean: Quantity, point: ProfilePoint, R: number): Diagram {
  // The "how far" point is drawn halfway out, so the drawing doesn't give the answer away.
  const marked = {
    centre: undefined,
    at: point.offset ? { at: point.offset.value / R, label: `? at ${quantityText(point.offset)}`, ref: "speedAt" } : undefined,
    where: point.target ? { at: 0.5, label: `? for ${quantityText(point.target)}`, ref: "distance" } : undefined,
    near: point.gap && point.offset ? { at: point.offset.value / R, label: `? at ${quantityText(point.gap)} from the wall`, ref: "speedNear" } : undefined,
  }[ask];
  return {
    kind: "pipe",
    view: "profile",
    diameter: { label: quantityText(diameter), ref: "diameter" },
    mean: { label: `mean ${quantityText(mean)}`, ref: "mean" },
    centre: { label: ask === "centre" ? "?" : "max", ref: "centre" },
    ...(marked ? { point: marked } : {}),
  };
}

/* ---------- Pipe flow: how much, how long, how hard to push ---------- */

type FlowAsk = "flow" | "delivered" | "fill" | "drop";

function flowAsk(rng: Rng): FlowAsk {
  const roll = rng.float();
  if (roll < 0.2) return "flow";
  if (roll < 0.4) return "delivered";
  if (roll < 0.7) return "fill";
  return "drop";
}

const pipeFlow: Generator = {
  id: "university.fluids.pipe-flow",
  level: "university",
  topic: TOPIC,
  title: "Pipe flow",
  frames: PIPE_FRAMES,
  worlds: PIPE_WORLDS,
  frameWorlds: PIPE_FRAME_WORLDS,
  make(ctx, frame) {
    const setting = PIPES[frame as PipeFrame];
    const n = pipeNumbers(ctx.rng, setting);
    const ask = flowAsk(ctx.rng);
    // A drip's flow is a couple of millilitres a minute, too small to ask in litres a minute.
    return flowThrough(kitFor(ctx), setting, n, ask === "flow" && setting.speedUnit === "mms" ? "delivered" : ask);
  },
};

/** Litres a minute in one cubic metre a second. */
const LITRES_A_MINUTE = 1000 * 60;

/** A running time in whole five minutes, long enough for the pipe to deliver a sensible amount. */
function runningMinutes(rng: Rng, s: PipeSetting, litresAMinute: number): number {
  const enough = Math.ceil(s.fewestLitres / litresAMinute / 5) * 5;
  return Math.max(drawn(rng, s.runs[0], s.runs[1], 5), enough);
}

function flowThrough(kit: Kit, s: PipeSetting, n: PipeNumbers, ask: FlowAsk): Draft {
  const { ctx, c } = kit;
  const liquid = s.liquid;
  const Dm = n.diameter / 1000;
  const areaValue = (Math.PI * Dm ** 2) / 4;
  const flowValue = n.mean * areaValue * LITRES_A_MINUTE;
  const pushing = ask === "drop";
  const diameter = quantity("diameter", "inside diameter of the pipe", n.diameter, "mm");
  const mean = quantity("mean", `mean speed of the ${liquid}`, slow(n.unit, n.mean), n.unit);
  const length = quantity("length", "length of the pipe", n.length, "m", pushing ? "given" : "distractor");
  const water = waterQuantities(n.water, pushing ? "given" : "distractor", pushing ? "given" : "distractor");
  const area = quantity("area", "area across the pipe", areaValue, "m2", "between");
  const flow = quantity("flow", "flow rate", flowValue, "lmin", ask === "flow" ? "asked" : "between");
  const running = quantity("running", "running time", runningMinutes(ctx.rng, s, flowValue), "min");
  const delivered = quantity("delivered", `${liquid} delivered`, flowValue * running.value, "l", "asked");
  const volume = quantity("volume", `volume of the ${s.catcher.name}`, drawn(ctx.rng, s.catcher.litres[0], s.catcher.litres[1], s.catcher.step), "l");
  const time = quantity("time", "time to fill", volume.value / flowValue, "min", "asked");
  const re = reynoldsQuantity(n);
  const mu = quantity("mu", "dynamic viscosity", n.water.density * n.water.viscosity, "Pas", "between");
  const drop = quantity("drop", "pressure drop along the pipe", (32 * n.water.density * n.water.viscosity * n.length * n.mean) / Dm ** 2, "Pa", "asked");

  const wants = c.friend.does("want", true);
  const askParagraph: Record<FlowAsk, Paragraph> = {
    flow: para`${c.friend.run} ${wants} to know how much ${liquid} the pipe carries.`,
    delivered: para`${c.friend.run} ${wants} to know how much ${liquid} comes out of the far end when it runs for ${given(running)}.`,
    fill: para`At the far end, ${c.friend.run} catches the ${liquid} in ${article(s.catcher.name)} that holds ${given(volume)}.`,
    drop: para`${c.friend.run} ${wants} to know how hard the ${liquid} has to be pushed to keep it moving.`,
  };
  const question: Record<FlowAsk, Paragraph> = {
    flow: para`What is the ${asked("flow rate")} through the pipe, in litres a minute?`,
    delivered: para`How many ${asked("litres")} of ${liquid} does the pipe deliver in that time?`,
    fill: para`How ${asked("long")} does the ${s.catcher.name} take to fill, in minutes?`,
    drop: para`What is the ${asked("pressure drop")} along the whole length of the pipe?`,
  };
  const askedQuantity = { flow, delivered, fill: time, drop }[ask];

  return {
    story: [s.opening(kit, { diameter, mean, length }), propertiesOf(s, water), askParagraph[ask]],
    question: question[ask],
    quantities: [diameter, mean, length, water.temperature, water.density, water.viscosity, ...{ flow: [area, flow], delivered: [running, area, flow, delivered], fill: [volume, area, flow, time], drop: [re, mu, drop] }[ask]],
    asked: askedQuantity,
    equations: flowEquations(ask, n.unit),
    relations: flowRelations(ask),
    steps: flowSteps(n, ask, { area, flow, running, delivered, volume, time, re, mu, drop }),
    idea:
      ask === "drop"
        ? "In laminar flow the liquid at the wall is held still (no slip), and the friction between the layers sliding past it costs a pressure drop that grows with the length and the speed and falls steeply as the pipe gets wider."
        : "The flow rate is the mean speed times the area across the pipe; the mean already averages the still liquid at the wall (no slip) and the fast liquid in the middle.",
    hints: flowHints(ask),
    mistakes: flowMistakes(n, ask, { flow, delivered, time, drop }),
    keyWords: ["mean speed", ask === "drop" ? "kinematic viscosity" : "inside"],
    answer: answerFor(askedQuantity),
    scene: { groups: [], people: c.people, caption: `${capitalise(liquid)} in a pipe ${quantityText(diameter)} across`, props: [{ kind: "pipe-section", label: quantityText(diameter) }] },
    diagram: {
      kind: "pipe",
      view: "profile",
      diameter: { label: quantityText(diameter), ref: "diameter" },
      mean: { label: `mean ${quantityText(mean)}`, ref: "mean" },
      ...(ask === "drop" ? {} : { flow: outflowMark(ask, askedQuantity) }),
    },
  };
}

/** What comes out of the pipe's far end that the question asks about: the rate, the litres delivered or the filling time. */
function outflowMark(ask: Exclude<FlowAsk, "drop">, askedQuantity: Quantity): { label: string; ref: string } {
  const label = { flow: "Q = ?", delivered: "? litres", fill: "? min to fill" }[ask];
  return { label, ref: askedQuantity.id };
}

function flowEquations(ask: FlowAsk, unit: SlowUnit) {
  const area = equation("A = πD²/4", ["area", "diameter"], (v) => v.area - (Math.PI * (v.diameter / 1000) ** 2) / 4);
  const flow = equation("Q = v̄A", ["flow", "mean", "area"], (v) => v.flow / LITRES_A_MINUTE - (v.mean / SLOW[unit].perMetre) * v.area);
  const time = equation("t = V ÷ Q", ["time", "volume", "flow"], (v) => v.time * v.flow - v.volume);
  const delivered = equation("V = Qt", ["delivered", "flow", "running"], (v) => v.delivered - v.flow * v.running);
  const mu = equation("μ = ρν", ["mu", "density", "viscosity"], (v) => v.mu - v.density * v.viscosity);
  const drop = equation("Δp = 32μLv̄/D²", ["drop", "mu", "length", "mean", "diameter"], (v) => v.drop - (32 * v.mu * v.length * (v.mean / SLOW[unit].perMetre)) / (v.diameter / 1000) ** 2);
  return { flow: [area, flow], delivered: [area, flow, delivered], fill: [area, flow, time], drop: [reynoldsEquation(unit), mu, drop] }[ask];
}

type FlowQuantities = { area: Quantity; flow: Quantity; running: Quantity; delivered: Quantity; volume: Quantity; time: Quantity; re: Quantity; mu: Quantity; drop: Quantity };

function flowSteps(n: PipeNumbers, ask: FlowAsk, q: FlowQuantities): Step[] {
  const D = n.diameter;
  const Dm = written(D / 1000);
  const vbar = written(n.mean);
  const unroundedArea = `π × ${Dm}^2 ÷ 4`;
  const unroundedFlow = `${vbar} × ${unroundedArea} × 1000 × 60`;
  const areaStep = worked(`Work in metres: the diameter is ${D} mm = ${D / 1000} m. The cross-section is a circle.`, "A = πD²/4", `π × ${Dm}^2 ÷ 4`, q.area.value, "m2", "area", [
    [`π × ${Dm}^2`, "That's πD²; with the diameter, the area is πD²/4 (or πR² with the radius)."],
    [`π × ${D}^2 ÷ 4`, "That leaves the diameter in millimetres, which gives square millimetres, not square metres."],
  ]);
  const A = written(areaStep.value);
  const flowStep = worked(
    `The flow rate is the mean speed times the area, with the speed in metres a second (${slow(n.unit, n.mean)} ${SLOW[n.unit].symbol} = ${n.mean} m/s). A cubic metre holds 1000 litres, and a minute is 60 seconds.`,
    "Q = v̄A",
    [`${vbar} × ${A} × 1000 × 60`, `${vbar} × ${unroundedArea} × 1000 × 60`],
    q.flow.value,
    "lmin",
    "flow",
    [
      [`${vbar} × ${A} × 1000`, "That's litres a second; multiply by 60 for a minute."],
      [`2 × ${vbar} × ${A} × 1000 × 60`, "The mean speed already averages the slow liquid near the wall and the fast liquid in the middle; don't double it."],
      [`${written(slow(n.unit, n.mean))} × ${A} × 1000 × 60`, `That leaves the speed in ${SLOW[n.unit].words}: turn it into metres a second first.`],
    ],
  );
  if (ask === "flow") return [areaStep, flowStep];
  const Q = written(flowStep.value);
  if (ask === "delivered") {
    const t = written(q.running.value);
    return [
      areaStep,
      flowStep,
      worked("Litres a minute times minutes gives the litres.", "V = Qt", [`${Q} × ${t}`, `${unroundedFlow} × ${t}`], q.delivered.value, "l", "delivered", [
        [`${Q} × ${t} × 60`, "The flow rate is already per minute, so the time stays in minutes."],
        [`${Q} ÷ ${t}`, "A longer run delivers more, so multiply by the time."],
      ]),
    ];
  }
  if (ask === "fill") {
    const V = written(q.volume.value);
    return [
      areaStep,
      flowStep,
      worked("The time is the volume divided by the flow rate, both in litres.", "t = V ÷ Q", [`${V} ÷ ${Q}`, `${V} ÷ (${unroundedFlow})`], q.time.value, "min", "time", [
        [`${Q} ÷ ${V}`, "That's upside down: a bigger container takes longer, so the volume goes on top."],
        [`${V} ÷ ${written(flowStep.value / 60)}`, "That uses litres a second, which gives the time in seconds, not minutes."],
      ]),
    ];
  }
  const rho = written(n.water.density);
  const nu = written(n.water.viscosity);
  const L = written(n.length);
  const muStep = worked("Hagen–Poiseuille needs the dynamic viscosity, how thick the liquid is: the density times the kinematic viscosity.", "μ = ρν", `${rho} × ${nu}`, q.mu.value, "Pas", "mu", [
    [`${nu} ÷ ${rho}`, "The dynamic viscosity is the density times ν, not ν divided by it."],
    [nu, "That's the kinematic viscosity itself; multiply by the density to get μ."],
  ]);
  const mu = written(muStep.value);
  return [
    reynoldsStep(n, q.re),
    muStep,
    worked(
      "The liquid touching the wall is held still (no slip), so the layers inside shear past one another, and that friction is what the pressure has to overcome. For laminar flow Hagen–Poiseuille gives the drop, with the speed in metres a second and the diameter in metres.",
      "Δp = 32μLv̄/D²",
      `32 × ${mu} × ${L} × ${vbar} ÷ ${Dm}^2`,
      q.drop.value,
      "Pa",
      "drop",
      [
        [`32 × ${mu} × ${L} × ${vbar} ÷ ${written(D / 2000)}^2`, "That uses the radius where the formula has the diameter."],
        [`32 × ${mu} × ${L} × ${vbar} ÷ ${D}^2`, "That leaves the diameter in millimetres."],
        [`32 × ${mu} × ${L} × ${written(slow(n.unit, n.mean))} ÷ ${Dm}^2`, `That leaves the speed in ${SLOW[n.unit].words}.`],
      ],
    ),
  ];
}

function flowRelations(ask: FlowAsk) {
  switch (ask) {
    case "flow":
      return relations("flow rate = mean speed × πD²/4", ["flow rate = mean speed × πD²", "With the diameter, a circle's area is πD²/4; πD² is four times too big."], ["flow rate = mean speed × πD", "πD is the distance round the pipe, not the area across it."]);
    case "delivered":
      return relations("volume = mean speed × πD²/4 × time", ["volume = mean speed × πD² × time", "With the diameter, a circle's area is πD²/4; πD² is four times too big."], ["volume = mean speed × πD × time", "πD is the distance round the pipe, not the area across it."]);
    case "fill":
      return relations("time = volume ÷ (mean speed × πD²/4)", ["time = volume × mean speed × πD²/4", "A faster flow fills it sooner, so the flow rate divides."], ["time = volume ÷ mean speed", "A speed isn't a flow rate: it has to be multiplied by the area across the pipe."]);
    case "drop":
      return relations("Δp = 32μLv̄/D², with μ = ρν", ["Δp = 32μLv̄/D", "The drop goes with 1/D²: halve the pipe's width and it needs four times the push."], ["Δp = ½ρv̄²", "That's the pressure it takes to get the liquid moving, not the friction along the pipe's length."]);
  }
}

function flowHints(ask: FlowAsk): string[] {
  switch (ask) {
    case "flow":
      return ["Turn the speed and the diameter into metres, then find the area across the pipe.", "Flow rate is speed times area, in cubic metres a second. How many litres in a cubic metre, and seconds in a minute?"];
    case "delivered":
      return ["Turn the diameter into metres, then find the area across the pipe.", "Flow rate is speed times area, in cubic metres a second. How many litres in a cubic metre, and seconds in a minute?", "Then multiply the flow rate by the running time."];
    case "fill":
      return ["First find the flow rate in litres a minute: mean speed times the area across the pipe.", "Then the time is how much there is to fill, divided by how fast it comes."];
    case "drop":
      return ["Check the Reynolds number: Hagen–Poiseuille only holds while the flow is laminar.", "You need the dynamic viscosity μ, which is the density times the kinematic viscosity.", "Put every length in metres, and use the diameter, not the radius."];
  }
}

function flowMistakes(n: PipeNumbers, ask: FlowAsk, q: Pick<FlowQuantities, "flow" | "delivered" | "time" | "drop">): Mistake[] {
  switch (ask) {
    case "flow": {
      const Q = q.flow.value;
      return tellable(Q, [
        mistake(4 * Q, "That uses the diameter as the radius, so the area comes out four times too big.", 0),
        mistake(Q * 1e6, "That leaves the diameter in millimetres. Turn it into metres before squaring.", 0),
        mistake(Q / 60, "That's the flow in litres a second. Multiply by 60 for litres a minute.", 1),
        mistake(Q * SLOW[n.unit].perMetre, `That leaves the mean speed in ${SLOW[n.unit].words}. Turn it into metres a second first.`, 1),
        mistake(2 * Q, "That doubles the mean speed, as if the centre speed held all the way across. The mean already is the average.", 1),
      ]).slice(0, 4);
    }
    case "delivered": {
      const V = q.delivered.value;
      return tellable(V, [
        mistake(4 * V, "That uses the diameter as the radius, so the area comes out four times too big.", 0),
        mistake(V / 60, "That uses the flow in litres a second with the time in minutes. Multiply by 60 for litres a minute first.", 1),
        mistake(2 * V, "That doubles the mean speed, as if the centre speed held all the way across. The mean already is the average.", 1),
      ]);
    }
    case "fill":
      return tellable(q.time.value, [
        mistake(q.time.value / 4, "That uses the diameter as the radius, so the flow comes out four times too big and the time too short.", 0),
        mistake(q.time.value / 2, "That doubles the mean speed, as if the centre speed held all the way across.", 1),
        mistake(q.time.value * 60, "That's the time in seconds. Divide by 60 for minutes.", 2),
      ]);
    case "drop":
      return tellable(q.drop.value, [
        mistake(4 * q.drop.value, "That uses the radius in place of the diameter, which makes the drop four times too big.", 2),
        mistake(q.drop.value / n.water.density, "That uses the kinematic viscosity ν where Hagen–Poiseuille needs the dynamic viscosity μ = ρν.", 1),
        mistake(q.drop.value * SLOW[n.unit].perMetre, `That leaves the mean speed in ${SLOW[n.unit].words}. Turn it into metres a second first.`, 2),
      ]);
  }
}

/* ---------- Narrowing pipes: continuity, then Bernoulli or the jet ---------- */

type NarrowFrame = "hose" | "reducer" | "funnel" | "fire-hose" | "sprinkler";

type NarrowAsk = "speed" | "pressure" | "height";

type NarrowGivens = { wide: Quantity; narrow: Quantity; wideSpeed: Quantity; hoseLength: Quantity };

type NarrowSetting = {
  worlds: WorldId[];
  /** Diameters in millimetres, and the steps they are drawn in. */
  wide: [number, number, number];
  narrow: [number, number, number];
  /** Speed in the wide part, m/s, and its step. */
  wideSpeed: [number, number, number];
  /** The speeds the narrow part may reach: a draw outside this is drawn again. */
  narrowSpeed: [number, number];
  asks: NarrowAsk[];
  prop: "garden-hose" | "fire-hose" | "pipe-section" | "cone-tank";
  /** The unit the story gives the speed in the wide part: a funnel's falling surface is slow enough for mm/s. */
  wideUnit: "ms" | "mms";
  /** Drawn standing on end, the water falling down through it: a funnel. */
  upright?: boolean;
  /** The length of the hose, a number the question never needs; absent where there is no hose. */
  hoseLength?: [number, number];
  opening: (k: Kit, g: NarrowGivens) => Paragraph;
  /** The story's word for where the water narrows, which the walk lights up. */
  narrowing: string;
  /** The questions for the speed in the narrow part and the pressure difference. */
  speedQuestion: () => Paragraph;
  pressureQuestion?: () => Paragraph;
};

const NARROW_FRAMES: NarrowFrame[] = ["hose", "reducer", "funnel", "fire-hose", "sprinkler"];

const NARROWINGS: Record<NarrowFrame, NarrowSetting> = {
  hose: {
    worlds: ["farm", "market", "rainforest", "construction", "garage", "circus"],
    wide: [12, 19, 1],
    narrow: [3, 7, 1],
    wideSpeed: [0.5, 2.5, 0.1],
    narrowSpeed: [4, 20],
    asks: ["speed", "pressure", "height"],
    prop: "garden-hose",
    wideUnit: "ms",
    hoseLength: [10, 30],
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, is washing the mud off a statue of ${article(c.thing.name)} ${w.at}. The hose is ${given(g.hoseLength)} long and ${given(g.wide)} across the inside, and the water moves along it at ${given(g.wideSpeed)} before it squirts out of a ${key("nozzle")} ${given(g.narrow)} across.`,
    narrowing: "nozzle",
    speedQuestion: () => para`How ${asked("fast")} does the water leave the nozzle?`,
    pressureQuestion: () => para`How much ${asked("higher")} is the pressure in the hose just before the nozzle than in the jet just outside it, in kilopascals?`,
  },
  reducer: {
    worlds: ["construction", "garage", "laboratory", "space-station", "school"],
    wide: [20, 50, 5],
    narrow: [10, 30, 5],
    wideSpeed: [0.4, 2, 0.1],
    narrowSpeed: [2, 10],
    asks: ["speed", "pressure"],
    prop: "pipe-section",
    wideUnit: "ms",
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, is fitting a level water pipe ${w.at} to feed a little fountain shaped like ${article(c.thing.name)}. The pipe is ${given(g.wide)} across the inside, then a ${key("reducer")} steps it down to a narrower pipe ${given(g.narrow)} across. In the wide part the water flows at ${given(g.wideSpeed)}.`,
    narrowing: "reducer",
    speedQuestion: () => para`How ${asked("fast")} does the water flow in the narrow pipe?`,
    pressureQuestion: () => para`By how much does the ${asked("pressure fall")} from the wide pipe to the narrow one, in kilopascals?`,
  },
  funnel: {
    worlds: ["kitchen", "bakery", "laboratory"],
    wide: [60, 120, 10],
    narrow: [6, 12, 1],
    wideSpeed: [0.005, 0.02, 0.001],
    narrowSpeed: [0.5, 4],
    asks: ["speed"],
    prop: "cone-tank",
    wideUnit: "mms",
    upright: true,
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, pours water through a funnel ${w.at} into a bottle shaped like ${article(c.thing.name)}. At one moment the water's surface in the funnel is ${given(g.wide)} across and ${key("falling")} at ${given(g.wideSpeed)}. The funnel's stem, a short narrow pipe, is ${given(g.narrow)} across the inside.`,
    narrowing: "falling",
    speedQuestion: () => para`How ${asked("fast")} does the water run through the stem at that moment?`,
  },
  "fire-hose": {
    worlds: ["harbour"],
    wide: [45, 65, 5],
    narrow: [16, 28, 2],
    wideSpeed: [1.5, 5, 0.1],
    narrowSpeed: [12, 30],
    asks: ["speed", "pressure", "height"],
    prop: "fire-hose",
    wideUnit: "ms",
    hoseLength: [20, 30],
    opening: ({ c, w }, g) =>
      para`At the fire drill ${w.at}, ${c.local.name}, ${c.local.role}, aims a fire hose at a practice target painted like ${article(c.thing.name)}. The hose is ${given(g.hoseLength)} long and ${given(g.wide)} across the inside; the water moves along it at ${given(g.wideSpeed)} and leaves through a ${key("nozzle")} ${given(g.narrow)} across.`,
    narrowing: "nozzle",
    speedQuestion: () => para`How ${asked("fast")} does the water leave the nozzle?`,
    pressureQuestion: () => para`How much ${asked("higher")} is the pressure in the hose just before the nozzle than in the jet just outside it, in kilopascals?`,
  },
  sprinkler: {
    worlds: ["football"],
    wide: [20, 32, 1],
    narrow: [4, 8, 1],
    wideSpeed: [0.5, 2, 0.1],
    narrowSpeed: [5, 18],
    asks: ["speed", "pressure", "height"],
    prop: "garden-hose",
    wideUnit: "ms",
    hoseLength: [20, 50],
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, sets a sprinkler on the grass ${w.at}. A hose ${given(g.hoseLength)} long and ${given(g.wide)} across the inside feeds it with water at ${given(g.wideSpeed)}, and the water leaves through a ${key("nozzle")} ${given(g.narrow)} across.`,
    narrowing: "nozzle",
    speedQuestion: () => para`How ${asked("fast")} does the water leave the nozzle?`,
    pressureQuestion: () => para`How much ${asked("higher")} is the pressure in the hose just before the nozzle than in the jet just outside it, in kilopascals?`,
  },
};

type NarrowNumbers = { wide: number; narrow: number; wideSpeed: number; narrowSpeed: number; water: Water };

/** Diameters and a speed whose narrow-part speed lands in the setting's band; the last try stands if none does. */
function narrowNumbers(rng: Rng, s: NarrowSetting): NarrowNumbers {
  const water = waterAt(rng.pick([10, 20]));
  let best: NarrowNumbers | undefined;
  for (let tries = 0; tries < 200; tries++) {
    const wide = drawn(rng, s.wide[0], s.wide[1], s.wide[2]);
    const narrow = drawn(rng, s.narrow[0], Math.min(s.narrow[1], 0.75 * wide), s.narrow[2]);
    const wideSpeed = drawn(rng, s.wideSpeed[0], s.wideSpeed[1], s.wideSpeed[2]);
    const narrowSpeed = wideSpeed * (wide / narrow) ** 2;
    best = { wide, narrow, wideSpeed, narrowSpeed, water };
    // A nozzle speed or area ratio within a whisker of g (9.81) would read as the same number in the jet's working.
    const nearG = [narrowSpeed, (wide / narrow) ** 2].some((x) => Math.abs(x - GRAVITY) < 0.01 * GRAVITY);
    if (narrowSpeed >= s.narrowSpeed[0] && narrowSpeed <= s.narrowSpeed[1] && !nearG) return best;
  }
  return best as NarrowNumbers;
}

const continuityBernoulli: Generator = {
  id: "university.fluids.continuity-bernoulli",
  level: "university",
  topic: TOPIC,
  title: "Narrowing pipes",
  frames: NARROW_FRAMES,
  worlds: Array.from(new Set(NARROW_FRAMES.flatMap((f) => NARROWINGS[f].worlds))),
  frameWorlds: Object.fromEntries(NARROW_FRAMES.map((f) => [f, NARROWINGS[f].worlds])),
  make(ctx, frame) {
    const setting = NARROWINGS[frame as NarrowFrame];
    const ask = ctx.rng.pick(setting.asks);
    return throughTheNarrows(kitFor(ctx), setting, narrowNumbers(ctx.rng, setting), ask);
  },
};

function throughTheNarrows(kit: Kit, s: NarrowSetting, n: NarrowNumbers, ask: NarrowAsk): Draft {
  const { ctx, c } = kit;
  const ratioValue = (n.wide / n.narrow) ** 2;
  const wide = quantity("wide", "diameter of the wide part", n.wide, "mm");
  const narrow = quantity("narrow", "diameter of the narrow part", n.narrow, "mm");
  const wideSpeed = quantity("wideSpeed", "speed in the wide part", Number(convert(n.wideSpeed, "ms", s.wideUnit).toFixed(6)), s.wideUnit);
  const hoseLength = quantity("hoseLength", "length of the hose", s.hoseLength ? ctx.rng.int(s.hoseLength[0], s.hoseLength[1]) : 0, "m", "distractor");
  const temperature = quantity("temperature", "temperature of the water", n.water.temperature, "degC", "distractor");
  const density = quantity("density", "density of the water", n.water.density, "kgm3", ask === "pressure" ? "given" : "distractor");
  const g = quantity("g", "acceleration due to gravity", GRAVITY, "ms2");
  const ratio = quantity("ratio", "how many times faster the narrow part runs", ratioValue, "none", "between");
  const narrowSpeed = quantity("narrowSpeed", "speed in the narrow part", n.narrowSpeed, "ms", ask === "speed" ? "asked" : "between");
  const drop = quantity("drop", "pressure difference", (0.5 * n.water.density * (n.narrowSpeed ** 2 - n.wideSpeed ** 2)) / 1000, "kPa", "asked");
  const height = quantity("height", "height of the jet", n.narrowSpeed ** 2 / (2 * GRAVITY), "m", "asked");

  const properties = para`The water is at ${given(temperature)}, where its density is ${given(density)}.`;
  const extra: Record<NarrowAsk, Paragraph[]> = {
    speed: [properties],
    pressure: [para`The water is at ${given(temperature)}, where its density is ${given(density)}. The pipe runs ${key("level")}, so only the change of speed changes the pressure.`],
    height: [properties, para`Then ${c.friend.run} points the nozzle ${key("straight up")}. Take g as ${given(g)} and ignore the air.`],
  };
  const question: Record<NarrowAsk, Paragraph> = {
    speed: s.speedQuestion(),
    pressure: (s.pressureQuestion ?? s.speedQuestion)(),
    height: para`How ${asked("high")} does the jet rise?`,
  };
  const askedQuantity = { speed: narrowSpeed, pressure: drop, height }[ask];
  const stated = [wide, narrow, wideSpeed, ...(s.hoseLength ? [hoseLength] : []), temperature, density, ...(ask === "height" ? [g] : [])];

  return {
    story: [s.opening(kit, { wide, narrow, wideSpeed, hoseLength }), ...extra[ask]],
    question: question[ask],
    quantities: [...stated, ratio, narrowSpeed, ...(ask === "pressure" ? [drop] : ask === "height" ? [height] : [])],
    asked: askedQuantity,
    equations: narrowEquations(ask, s.wideUnit),
    relations: narrowRelations(ask),
    steps: narrowSteps(n, ask, s.wideUnit, { ratio, narrowSpeed, drop, height }),
    idea: {
      speed: "Water doesn't squash, so the same volume passes every section each second: where the pipe narrows, the water speeds up by the ratio of the areas.",
      pressure: "Water speeds up where a pipe narrows (continuity), and on a level pipe the pressure falls by exactly the kinetic energy it gains per cubic metre (Bernoulli).",
      height: "Water speeds up through the nozzle (continuity), and a jet pointed straight up trades its kinetic energy for height until it stops.",
    }[ask],
    hints: narrowHints(ask),
    mistakes: narrowMistakes(n, ask, s.wideUnit, askedQuantity.value),
    keyWords: [s.narrowing, ...(ask === "pressure" ? ["level"] : ask === "height" ? ["straight up"] : [])],
    answer: answerFor(askedQuantity),
    scene: { groups: [], people: c.people, caption: `From ${quantityText(wide)} down to ${quantityText(narrow)}`, props: [{ kind: s.prop, label: quantityText(narrow) }] },
    diagram: {
      kind: "pipe",
      view: "narrowing",
      ...(s.upright ? { upright: true } : {}),
      sections: [
        { label: quantityText(wide), speed: quantityText(wideSpeed), ref: "wideSpeed" },
        { label: quantityText(narrow), speed: "?", ref: "narrowSpeed" },
      ],
    },
  };
}

function narrowEquations(ask: NarrowAsk, wideUnit: UnitId) {
  const wideInMs = (v: Record<string, number>) => convert(v.wideSpeed, wideUnit, "ms");
  const ratio = equation("A₁/A₂ = (D₁/D₂)²", ["ratio", "wide", "narrow"], (v) => v.ratio - (v.wide / v.narrow) ** 2);
  const continuity = equation("A₁v₁ = A₂v₂", ["narrowSpeed", "wideSpeed", "ratio"], (v) => v.narrowSpeed - wideInMs(v) * v.ratio);
  const bernoulli = equation("p₁ − p₂ = ½ρ(v₂² − v₁²)", ["drop", "density", "narrowSpeed", "wideSpeed"], (v) => v.drop * 1000 - 0.5 * v.density * (v.narrowSpeed ** 2 - wideInMs(v) ** 2));
  const rise = equation("h = v₂²/2g", ["height", "narrowSpeed", "g"], (v) => v.height - v.narrowSpeed ** 2 / (2 * v.g));
  return { speed: [ratio, continuity], pressure: [ratio, continuity, bernoulli], height: [ratio, continuity, rise] }[ask];
}

function narrowSteps(n: NarrowNumbers, ask: NarrowAsk, wideUnit: UnitId, q: { ratio: Quantity; narrowSpeed: Quantity; drop: Quantity; height: Quantity }): Step[] {
  const D1 = written(n.wide);
  const D2 = written(n.narrow);
  const v1 = written(n.wideSpeed);
  const ratioStep = worked(
    "Continuity: water doesn't squash, so the same volume passes every section each second, A₁v₁ = A₂v₂. Areas go as the diameter squared, so the speed rises by the square of the diameter ratio. The millimetres cancel, so there's nothing to convert.",
    "v₂/v₁ = A₁/A₂ = (D₁/D₂)²",
    `(${D1} ÷ ${D2})^2`,
    q.ratio.value,
    "none",
    "ratio",
    [
      [`${D1} ÷ ${D2}`, "That's the ratio of the diameters; the areas, and so the speeds, go with its square."],
      [`(${D2} ÷ ${D1})^2`, "That's upside down: the narrow part runs faster, so the ratio should be bigger than 1."],
    ],
  );
  const k = written(ratioStep.value);
  const speedStep = worked(
    wideUnit === "mms" ? `Multiply the speed in the wide part by that ratio, in metres a second (${written(convert(n.wideSpeed, "ms", "mms"))} mm/s = ${v1} m/s).` : "Multiply the speed in the wide part by that ratio.",
    "v₂ = v₁(D₁/D₂)²",
    [`${v1} × ${k}`, `${v1} × (${D1} ÷ ${D2})^2`],
    q.narrowSpeed.value,
    "ms",
    "narrowSpeed",
    [
      [`${v1} ÷ ${k}`, "Dividing makes the water slower, but squeezing it through a narrower opening speeds it up."],
      [`${v1} × ${written(n.wide / n.narrow)}`, "That uses the diameter ratio without squaring it."],
      ...(wideUnit === "mms" ? [[`${written(convert(n.wideSpeed, "ms", "mms"))} × ${k}`, "That leaves the speed in millimetres a second, so the answer comes out a thousand times too big."] as [string, string]] : []),
    ],
  );
  const v2 = written(speedStep.value);
  const steps = [ratioStep, speedStep];
  if (ask === "pressure") {
    const rho = written(n.water.density);
    steps.push(
      worked(
        "Bernoulli on a level pipe: p + ½ρv² stays the same along the flow, so the pressure falls by what the water gains in kinetic energy per cubic metre. Divide by 1000 for kilopascals.",
        "p₁ − p₂ = ½ρ(v₂² − v₁²)",
        [`0.5 × ${rho} × (${v2}^2 − ${v1}^2) ÷ 1000`, `0.5 × ${rho} × ((${v1} × ${k})^2 − ${v1}^2) ÷ 1000`, `0.5 × ${rho} × ((${v1} × (${D1} ÷ ${D2})^2)^2 − ${v1}^2) ÷ 1000`],
        q.drop.value,
        "kPa",
        "drop",
        [
          [`${rho} × (${v2}^2 − ${v1}^2) ÷ 1000`, "That drops the ½ from the kinetic energy."],
          [`0.5 × ${rho} × (${v2} − ${v1})^2 ÷ 1000`, "Square each speed first, then subtract."],
        ],
      ),
    );
  }
  if (ask === "height") {
    steps.push(
      worked("Going straight up, the jet trades kinetic energy for height until it stops: ½v₂² = gh for each kilogram of water.", "h = v₂²/2g", [`${v2}^2 ÷ (2 × ${written(GRAVITY)})`, `(${v1} × ${k})^2 ÷ (2 × ${written(GRAVITY)})`, `(${v1} × (${D1} ÷ ${D2})^2)^2 ÷ (2 × ${written(GRAVITY)})`], q.height.value, "m", "height", [
        [`${v2}^2 ÷ ${written(GRAVITY)}`, "That drops the ½ from the kinetic energy."],
        [`${v1}^2 ÷ (2 × ${written(GRAVITY)})`, "That uses the speed in the hose; the jet leaves at the nozzle speed."],
      ]),
    );
  }
  return steps;
}

function narrowRelations(ask: NarrowAsk) {
  const continuity = "v₂ = v₁(D₁/D₂)²";
  const unsquared: [string, string] = [`v₂ = v₁(D₁/D₂)`, "The speed follows the areas, which go with the diameter squared."];
  switch (ask) {
    case "speed":
      return relations(`A₁v₁ = A₂v₂, so ${continuity}`, unsquared, ["v₂ = v₁", "The same volume each second has to squeeze through a smaller opening, so it must go faster."]);
    case "pressure":
      return relations(`${continuity}, then p₁ − p₂ = ½ρ(v₂² − v₁²)`, unsquared, ["p₁ − p₂ = ρ(v₂² − v₁²)", "Kinetic energy per cubic metre is ½ρv²: don't drop the ½."], ["p₁ − p₂ = ½ρ(v₂ − v₁)²", "Bernoulli subtracts the squares of the speeds, not the square of their difference."]);
    case "height":
      return relations(`${continuity}, then h = v₂²/2g`, unsquared, ["h = v₂²/g", "From ½mv² = mgh the ½ stays: h = v²/2g."], ["h = v₁²/2g", "The jet leaves at the nozzle speed, not the hose speed."]);
  }
}

function narrowHints(ask: NarrowAsk): string[] {
  const first = "The same volume of water passes the wide and the narrow part each second. How do their areas compare?";
  switch (ask) {
    case "speed":
      return [first, "An area goes with the diameter squared, so square the ratio of the diameters."];
    case "pressure":
      return [first, "On a level pipe, p + ½ρv² is the same in both parts. Where the water is faster, the pressure is lower.", "Square each speed before you subtract, and keep the ½."];
    case "height":
      return [first, "A jet going straight up stops when all its kinetic energy has become height: ½v² = gh."];
  }
}

function narrowMistakes(n: NarrowNumbers, ask: NarrowAsk, wideUnit: UnitId, answer: number): Mistake[] {
  const { wide, narrow, wideSpeed: v1, narrowSpeed: v2, water } = n;
  const unsquared = v1 * (wide / narrow);
  const rho = water.density;
  switch (ask) {
    case "speed":
      return tellable(answer, [
        mistake(unsquared, "That uses the ratio of the diameters without squaring it. The areas go with the diameter squared.", 0),
        mistake(v1 * (narrow / wide) ** 2, "That turns the ratio upside down. The narrow part has to run faster, not slower.", 0),
        mistake(v1 * (wide / (narrow / 2)) ** 2, "That halves one diameter into a radius and leaves the other whole. Compare diameter with diameter.", 0),
        ...(wideUnit === "mms" ? [mistake(convert(answer, "ms", "mms"), "That keeps the surface speed in millimetres a second. Turn it into metres a second first.", 1)] : []),
      ]);
    case "pressure":
      return tellable(answer, [
        mistake((rho * (v2 ** 2 - v1 ** 2)) / 1000, "That drops the ½. Kinetic energy per cubic metre is ½ρv².", 2),
        mistake((0.5 * rho * (unsquared ** 2 - v1 ** 2)) / 1000, "That finds the speed in the narrow part without squaring the diameter ratio.", 0),
        mistake((0.5 * rho * (v2 - v1) ** 2) / 1000, "That squares the difference of the speeds. Square each speed, then subtract.", 2),
      ]);
    case "height":
      return tellable(answer, [
        mistake(v2 ** 2 / GRAVITY, "That drops the ½: from ½mv² = mgh, the height is v²/2g.", 2),
        mistake(unsquared ** 2 / (2 * GRAVITY), "That finds the speed in the narrow part without squaring the diameter ratio.", 0),
        mistake(v1 ** 2 / (2 * GRAVITY), "That uses the speed in the hose. The jet leaves at the nozzle speed.", 2),
      ]);
  }
}

/* ---------- A tank draining through a hole: Torricelli ---------- */

type TankFrame = "rain-tank" | "aquarium" | "dunk-tank" | "water-tank" | "rinse-tank";

type TankAsk = "speed" | "flow" | "range" | "time";

const TANK_FRAMES: TankFrame[] = ["rain-tank", "aquarium", "dunk-tank", "water-tank", "rinse-tank"];

type TankGivens = { diameter: Quantity; height: Quantity; hole: Quantity; holeHeight: Quantity };

type TankSetting = {
  worlds: WorldId[];
  prop: "draining-tank" | "fish-tank";
  /** Tank diameter, whole centimetres, in steps. */
  across: [number, number, number];
  /** Height of the water's surface above the ground, metres, in steps. */
  surface: [number, number, number];
  /** Height of the hole above the ground, metres, in steps. */
  hole: [number, number, number];
  /** Diameter of the hole, whole millimetres. */
  holeAcross: [number, number];
  /** "ground" outdoors, "floor" indoors. */
  ground: string;
  opening: (k: Kit, g: TankGivens) => Paragraph;
};

const TANKS: Record<TankFrame, TankSetting> = {
  "rain-tank": {
    worlds: ["farm", "rainforest", "construction"],
    prop: "draining-tank",
    across: [100, 160, 10],
    surface: [1.6, 2.6, 0.1],
    hole: [0.4, 0.9, 0.1],
    holeAcross: [12, 30],
    ground: "ground",
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, keeps a round rainwater tank on a stand ${w.at}. The tank is ${given(g.diameter)} across. Its water stands ${given(g.height)} above the ground, and a drain hole ${given(g.hole)} across is cut in its side, ${given(g.holeHeight)} above the ground, with a plug in it.`,
  },
  aquarium: {
    worlds: ["school", "laboratory", "hospital", "market"],
    prop: "fish-tank",
    across: [50, 90, 10],
    surface: [0.9, 1.5, 0.05],
    hole: [0.3, 0.6, 0.05],
    holeAcross: [8, 16],
    ground: "floor",
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, is emptying a round aquarium tank ${w.at} that has an old drain hole in its side. The tank is ${given(g.diameter)} across and stands on a table, so its water surface is ${given(g.height)} above the floor; the hole, ${given(g.hole)} across, is ${given(g.holeHeight)} above the floor.`,
  },
  "dunk-tank": {
    worlds: ["circus", "football", "market"],
    prop: "draining-tank",
    across: [120, 180, 10],
    surface: [2, 3, 0.1],
    hole: [0.5, 1, 0.1],
    holeAcross: [20, 40],
    ground: "ground",
    opening: ({ c, w }, g) =>
      para`The dunk tank ${w.at} has had its last customer, so ${c.local.name}, ${c.local.role}, pulls the plug. The round tank is ${given(g.diameter)} across and filled until its surface is ${given(g.height)} above the ground. The plug sat in a hole ${given(g.hole)} across in the side wall, ${given(g.holeHeight)} above the ground.`,
  },
  "water-tank": {
    worlds: ["harbour"],
    prop: "draining-tank",
    across: [100, 150, 10],
    surface: [1.6, 2.4, 0.1],
    hole: [0.3, 0.8, 0.1],
    holeAcross: [15, 30],
    ground: "deck",
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, drains the fresh-water tank of a boat ${w.at} before the winter. The round tank is ${given(g.diameter)} across, with its water surface ${given(g.height)} above the deck. The drain valve, ${given(g.hole)} across, opens in the side of the tank ${given(g.holeHeight)} above the deck.`,
  },
  "rinse-tank": {
    worlds: ["kitchen", "bakery"],
    prop: "draining-tank",
    across: [60, 100, 10],
    surface: [0.9, 1.4, 0.05],
    hole: [0.2, 0.5, 0.05],
    holeAcross: [10, 20],
    ground: "floor",
    opening: ({ c, w }, g) =>
      para`${c.local.name}, ${c.local.role}, fills the big round steel rinse tank ${w.at} for the pans, then lets it drain. The tank is ${given(g.diameter)} across and filled until the water's surface is ${given(g.height)} above the floor. The drain hole, ${given(g.hole)} across, is in the side wall ${given(g.holeHeight)} above the floor.`,
  },
};

const TANK_FRAME_WORLDS = Object.fromEntries(TANK_FRAMES.map((f) => [f, TANKS[f].worlds])) as Record<string, WorldId[]>;

type TankNumbers = { across: number; surface: number; hole: number; holeAcross: number; cd: number; lower: number; water: Water };

/** How far down the surface may fall when the question asks how long that takes: a quarter to two thirds of the depth over the hole. */
const FALL_SHARES = [0.25, 0.35, 0.5, 0.6];

function tankNumbers(rng: Rng, s: TankSetting): TankNumbers {
  const surface = drawn(rng, s.surface[0], s.surface[1], s.surface[2]);
  let hole = drawn(rng, s.hole[0], s.hole[1], s.hole[2]);
  // The hole is always well under the surface, so the depth over it is at least half a metre.
  for (let tries = 0; tries < 20 && surface - hole < 0.5; tries++) hole = drawn(rng, s.hole[0], s.hole[1], s.hole[2]);
  const depth = surface - hole;
  const lower = Number((hole + depth * (1 - rng.pick(FALL_SHARES))).toFixed(2));
  return {
    across: drawn(rng, s.across[0], s.across[1], s.across[2]),
    surface,
    hole,
    holeAcross: rng.int(s.holeAcross[0], s.holeAcross[1]),
    cd: rng.pick([0.6, 0.62]),
    lower,
    water: waterAt(20),
  };
}

const drainingTank: Generator = {
  id: "university.fluids.torricelli",
  level: "university",
  topic: TOPIC,
  title: "The draining tank",
  frames: TANK_FRAMES,
  worlds: Array.from(new Set(TANK_FRAMES.flatMap((f) => TANKS[f].worlds))),
  frameWorlds: TANK_FRAME_WORLDS,
  make(ctx, frame) {
    const setting = TANKS[frame as TankFrame];
    const ask = ctx.rng.pick<TankAsk>(["speed", "flow", "range", "time"]);
    return withoutLookalikes(() => drainDraft(kitFor(ctx), setting, tankNumbers(ctx.rng, setting), ask));
  },
};

/** A draft from `write`, drawn again (a few times at most) while its working shows near twins or the printed sums end outside the answer's 1%. */
function withoutLookalikes(write: () => Draft): Draft {
  let draft = write();
  for (let tries = 0; tries < 30 && (looksCarried(draft.steps) || !endsInsideAnswer(draft) || draft.mistakes.length < 2); tries++) draft = write();
  return draft;
}

const SQRT_OF_TWO_OVER_G = Math.sqrt(2 / GRAVITY);

function drainDraft(kit: Kit, s: TankSetting, n: TankNumbers, ask: TankAsk): Draft {
  const { c } = kit;
  const ground = s.ground;
  const depthValue = n.surface - n.hole;
  const speedValue = Math.sqrt(2 * GRAVITY * depthValue);
  const holeArea = (Math.PI * (n.holeAcross / 1000) ** 2) / 4;
  const flowValue = n.cd * holeArea * speedValue * LITRES_A_MINUTE;
  const fallTime = Math.sqrt((2 * n.hole) / GRAVITY);
  const rangeValue = speedValue * fallTime;
  const lowerDepth = n.lower - n.hole;
  const areaRatio = (n.across * 10) / n.holeAcross;
  const secondsValue = ((areaRatio ** 2) / n.cd) * SQRT_OF_TWO_OVER_G * (Math.sqrt(depthValue) - Math.sqrt(lowerDepth));

  const diameter = quantity("tank", "diameter of the tank", n.across, "cm", ask === "time" ? "given" : "distractor");
  const height = quantity("surface", `height of the water's surface above the ${ground}`, n.surface, "m");
  const hole = quantity("hole", "diameter of the hole", n.holeAcross, "mm", ask === "speed" || ask === "range" ? "distractor" : "given");
  const holeHeight = quantity("holeHeight", `height of the hole above the ${ground}`, n.hole, "m");
  const lower = quantity("lower", `height of the surface at the end, above the ${ground}`, n.lower, "m");
  const coefficient = quantity("cd", "discharge coefficient of the hole", n.cd, "none");
  const g = quantity("g", "acceleration due to gravity", GRAVITY, "ms2");
  const temperature = quantity("temperature", "temperature of the water", n.water.temperature, "degC", "distractor");
  const depth = quantity("depth", "depth of the water over the hole", depthValue, "m", "between");
  const lowerDepthQ = quantity("lowerDepth", "depth over the hole at the end", lowerDepth, "m", "between");
  const speed = quantity("speed", "speed of the water leaving the hole", speedValue, "ms", ask === "speed" ? "asked" : "between");
  const area = quantity("area", "area of the hole", holeArea, "m2", "between");
  const flow = quantity("flow", "flow rate through the hole", flowValue, "lmin", "asked");
  const fall = quantity("fall", "time the jet takes to reach the ground", fallTime, "s", "between");
  const range = quantity("range", "distance the jet lands from the tank", rangeValue, "m", "asked");
  const ratio = quantity("ratio", "tank area over hole area", areaRatio ** 2, "none", "between");
  const minutes = quantity("time", "time for the surface to fall", secondsValue / 60, "min", "asked");

  const askedQuantity = { speed, flow, range, time: minutes }[ask];
  const between = { speed: [depth, speed], flow: [depth, speed, area, flow], range: [depth, speed, fall, range], time: [depth, lowerDepthQ, ratio, minutes] }[ask];
  const geometry = s.opening(kit, { diameter, height, hole, holeHeight });
  const model: Record<TankAsk, Paragraph> = {
    speed: para`Treat the water as ideal, with no friction, and remember the top of the tank is open to the air as well as the hole. Take g as ${given(g)}.`,
    flow: para`The hole is sharp-edged, so the stream narrows just outside it and only ${given(coefficient)} of the ideal flow gets through: that is the ${key("discharge coefficient")}. Otherwise treat the water as ideal, and take g as ${given(g)}.`,
    range: para`The hole points straight out sideways, so ${key("the jet leaves level")} and then falls freely to the ${ground} under g, which is ${given(g)}. Treat the water as ideal and ignore the air.`,
    time: para`The hole is sharp-edged, so only ${given(coefficient)} of the ideal flow gets through: that is the ${key("discharge coefficient")}. Otherwise treat the water as ideal, and take g as ${given(g)}. The tank is wide, so the surface falls slowly compared with the jet.`,
  };
  const extra = ask === "time" ? [para`${c.friend.run} wants the surface to fall until it is only ${given(lower)} above the ${ground}.`] : [para`The water is at ${given(temperature)}.`];
  const question: Record<TankAsk, Paragraph> = {
    speed: para`How ${asked("fast")} does the water leave the hole just after the plug is out?`,
    flow: para`What is the ${asked("flow rate")} through the hole just after the plug is out, in litres a minute?`,
    range: para`How ${asked("far")} from the tank's side, along the ${ground}, does the jet land just after the plug is out?`,
    time: para`How ${asked("long")} does that take after the plug is out, in minutes?`,
  };

  const steps = drainSteps(n, ask, { depth, lowerDepth: lowerDepthQ, speed, area, flow, fall, range, ratio, minutes });
  return {
    story: [geometry, model[ask], ...extra],
    question: question[ask],
    quantities: [diameter, height, hole, holeHeight, ...(ask === "time" ? [lower] : []), ...(ask === "flow" || ask === "time" ? [coefficient] : []), g, ...(ask === "time" ? [] : [temperature]), ...between],
    asked: askedQuantity,
    equations: drainEquations(ask),
    relations: drainRelations(ask),
    steps,
    idea: {
      speed: "Water leaving a hole at depth h goes as fast as a drop of it would after falling through h: the pressure of the water above turns into speed, ½v² = gh (Torricelli).",
      flow: "The flow through the hole is the jet's speed times the hole's area, cut down by the discharge coefficient because the stream narrows just outside a sharp edge.",
      range: "The jet leaves level at Torricelli's speed and falls like any thrown object: the time to fall to the ground sets how far it travels sideways.",
      time: "The surface sinks as fast as the water leaves, so the level falls at (hole area ÷ tank area) times the jet's speed, which itself shrinks as √h. Adding that up gives a difference of square roots.",
    }[ask],
    hints: drainHints(ask),
    mistakes: drainMistakes(n, ask, askedQuantity.value),
    keyWords: ask === "range" ? ["the jet leaves level"] : ask === "speed" ? ["open to the air"] : ["discharge coefficient"],
    answer: answerFor(askedQuantity),
    scene: { groups: [], people: c.people, caption: `A tank draining through a hole ${quantityText(hole)} across`, props: [{ kind: s.prop, label: quantityText(hole) }] },
    diagram: {
      kind: "tank",
      shape: "round",
      surface: { label: `surface ${quantityText(height)} up`, ref: "surface" },
      holeHeight: { label: quantityText(holeHeight), ref: "holeHeight" },
      hole: { label: quantityText(hole), ref: "hole" },
      ...(ask === "speed" ? { jet: { speed: { label: "?", ref: "speed" } } } : {}),
      ...(ask === "range" ? { jet: { range: { label: "?", ref: "range" } } } : {}),
      ...(ask === "flow" ? { flow: { label: "Q = ?", ref: "flow" } } : {}),
      ...(ask === "time" ? { level: { label: quantityText(lower), ref: "lower" }, asked: { label: "t = ?", ref: "time" } } : {}),
    },
  };
}

type DrainQuantities = { depth: Quantity; lowerDepth: Quantity; speed: Quantity; area: Quantity; flow: Quantity; fall: Quantity; range: Quantity; ratio: Quantity; minutes: Quantity };

function drainEquations(ask: TankAsk) {
  const depth = equation("h = surface − hole", ["depth", "surface", "holeHeight"], (v) => v.depth - (v.surface - v.holeHeight));
  const speed = equation("v² = 2gh", ["speed", "g", "depth"], (v) => v.speed ** 2 - 2 * v.g * v.depth);
  const area = equation("a = πd²/4", ["area", "hole"], (v) => v.area - (Math.PI * (v.hole / 1000) ** 2) / 4);
  const flow = equation("Q = Cd × a × v", ["flow", "cd", "area", "speed"], (v) => v.flow - v.cd * v.area * v.speed * LITRES_A_MINUTE);
  const fall = equation("z = ½gt²", ["fall", "g", "holeHeight"], (v) => v.holeHeight - 0.5 * v.g * v.fall ** 2);
  const range = equation("x = vt", ["range", "speed", "fall"], (v) => v.range - v.speed * v.fall);
  const lowerDepth = equation("h₁ = lower surface − hole", ["lowerDepth", "lower", "holeHeight"], (v) => v.lowerDepth - (v.lower - v.holeHeight));
  const ratio = equation("(A ÷ a) = (D ÷ d)²", ["ratio", "tank", "hole"], (v) => v.ratio - ((v.tank * 10) / v.hole) ** 2);
  const time = equation("t = (A ÷ a) ÷ Cd × √(2 ÷ g) × (√h₀ − √h₁)", ["time", "ratio", "cd", "g", "depth", "lowerDepth"], (v) => v.time * 60 - (v.ratio / v.cd) * Math.sqrt(2 / v.g) * (Math.sqrt(v.depth) - Math.sqrt(v.lowerDepth)));
  return { speed: [depth, speed], flow: [depth, speed, area, flow], range: [depth, speed, fall, range], time: [depth, lowerDepth, ratio, time] }[ask];
}

function drainSteps(n: TankNumbers, ask: TankAsk, q: DrainQuantities): Step[] {
  const H = written(n.surface);
  const z = written(n.hole);
  const g = written(GRAVITY);
  const h = written(q.depth.value);
  const depthStep = worked("The water at the hole is pushed out by the water above it, so what counts is the depth over the hole: the surface height minus the hole's height.", "h = surface − hole", `${H} − ${z}`, q.depth.value, "m", "depth", [
    [H, "That is the height above the ground; only the water above the hole pushes on it."],
    [z, "That is the hole's height above the ground, not the depth of water over it."],
    [`${H} + ${z}`, "The depth over the hole is the difference of the two heights, not their sum."],
  ]);
  if (ask === "time") return timeSteps(n, q, depthStep);

  const speedStep = worked(
    "Torricelli: water leaves a hole at the speed a drop would have after falling through the depth, so ½v² = gh.",
    "v = √(2gh)",
    `√(2 × ${g} × ${h})`,
    q.speed.value,
    "ms",
    "speed",
    [
      [`√(${g} × ${h})`, "That leaves out the 2: ½v² = gh gives v = √(2gh)."],
      [`2 × ${g} × ${h}`, "That is v², so take the square root."],
      [`√(2 × ${g} × ${H})`, "That uses the height above the ground; the speed depends on the depth over the hole."],
    ],
  );
  if (ask === "speed") return [depthStep, speedStep];
  const v = written(speedStep.value);

  if (ask === "flow") {
    const dm = written(n.holeAcross / 1000);
    const areaStep = worked("Work in metres: the hole's diameter is converted from millimetres, and its area is a circle's.", "a = πd²/4", `π × ${dm}^2 ÷ 4`, q.area.value, "m2", "area", [
      [`π × ${dm}^2`, "That is πd²; with the diameter, the area is πd²/4."],
      [`π × ${n.holeAcross}^2 ÷ 4`, "That leaves the diameter in millimetres, which gives square millimetres."],
    ]);
    const a = written(areaStep.value);
    const flowStep = worked(
      "The flow is the discharge coefficient times the hole's area times the jet's speed. A cubic metre holds 1000 litres, and a minute is 60 seconds.",
      "Q = Cd × a × v",
      [`${n.cd} × ${a} × ${v} × 1000 × 60`, `${n.cd} × π × ${dm}^2 ÷ 4 × ${v} × 1000 × 60`, `${n.cd} × π × ${dm}^2 ÷ 4 × √(2 × ${g} × ${h}) × 1000 × 60`],
      q.flow.value,
      "lmin",
      "flow",
      [
        [`${n.cd} × ${a} × ${v} × 1000`, "That is litres a second; multiply by 60 for a minute."],
        [`${a} × ${v} × 1000 × 60`, "That leaves out the discharge coefficient: the stream narrows just outside the sharp edge, so less gets through."],
        [`${n.cd} × π × ${dm}^2 × ${v} × 1000 × 60`, "That uses πd², four times the area; with the diameter it is πd²/4."],
      ],
    );
    return [depthStep, speedStep, areaStep, flowStep];
  }

  const fallStep = worked("The jet leaves level and falls from the hole's height to the ground, so z = ½gt².", "t = √(2z ÷ g)", `√(2 × ${z} ÷ ${g})`, q.fall.value, "s", "fall", [
    [`√(${z} ÷ ${g})`, "That leaves out the 2: z = ½gt² gives t = √(2z ÷ g)."],
    [`√(2 × ${H} ÷ ${g})`, "That falls from the water surface; the jet starts from the hole."],
    [`2 × ${z} ÷ ${g}`, "That is t², so take the square root."],
  ]);
  const t = written(fallStep.value);
  const rangeStep = worked("Sideways it keeps the speed it left with, so the distance is speed times the time of fall.", "x = vt", [`${v} × ${t}`, `${v} × √(2 × ${z} ÷ ${g})`], q.range.value, "m", "range", [
    [`${v} ÷ ${t}`, "Distance is speed times time, not speed divided by time."],
    [`${v} × ${z}`, "The time of fall is √(2z ÷ g), not the height itself."],
  ]);
  return [depthStep, speedStep, fallStep, rangeStep];
}

function timeSteps(n: TankNumbers, q: DrainQuantities, depthStep: Step): Step[] {
  const z = written(n.hole);
  const g = written(GRAVITY);
  const h0 = written(q.depth.value);
  const lowerDepthStep = worked("The same sum for the end of the draining: the lower surface height minus the hole's height.", "h₁ = lower surface − hole", `${written(n.lower)} − ${z}`, q.lowerDepth.value, "m", "lowerDepth", [
    [written(n.lower), "That is the height above the ground; only the water above the hole counts."],
    [z, "That is the hole's height above the ground, not the depth of water over it."],
  ]);
  const h1 = written(q.lowerDepth.value);
  const D = n.across;
  const d = n.holeAcross;
  const ratioStep = worked(
    "The surface falls at the jet's speed times (hole area ÷ tank area). Areas go as the diameter squared, and the 10 turns the tank's centimetres into millimetres to match the hole.",
    "A ÷ a = (D ÷ d)²",
    `(${D} × 10 ÷ ${d})^2`,
    q.ratio.value,
    "none",
    "ratio",
    [
      [`${D} × 10 ÷ ${d}`, "That is the ratio of the diameters; the areas go with its square."],
      [`(${D} ÷ ${d})^2`, "That leaves the tank's diameter in centimetres and the hole's in millimetres."],
      [`(${d} ÷ (${D} × 10))^2`, "That is upside down: the tank is far bigger than the hole."],
    ],
  );
  const r = written(ratioStep.value);
  const minutesStep = worked(
    "Add up the falling level, dh = −(Cd a ÷ A)√(2gh) dt: the time is (A ÷ a) ÷ Cd × √(2 ÷ g) × (√h₀ − √h₁). Divide by 60 for minutes.",
    "t = (A ÷ a) ÷ Cd × √(2 ÷ g) × (√h₀ − √h₁)",
    [`${r} ÷ ${n.cd} × √(2 ÷ ${g}) × (√(${h0}) − √(${h1})) ÷ 60`, `(${D} × 10 ÷ ${d})^2 ÷ ${n.cd} × √(2 ÷ ${g}) × (√(${h0}) − √(${h1})) ÷ 60`],
    q.minutes.value,
    "min",
    "time",
    [
      [`${r} ÷ ${n.cd} × √(2 ÷ ${g}) × √(${h0} − ${h1}) ÷ 60`, "The roots go inside separately: it is √h₀ − √h₁, not the root of the difference."],
      [`${r} × √(2 ÷ ${g}) × (√(${h0}) − √(${h1})) ÷ 60`, "That leaves out the discharge coefficient: the stream narrows, so the hole passes less than the ideal flow and the draining takes longer."],
      [`${r} ÷ ${n.cd} × √(2 ÷ ${g}) × (√(${h0}) − √(${h1}))`, "That is the time in seconds; divide by 60 for minutes."],
    ],
  );
  return [depthStep, lowerDepthStep, ratioStep, minutesStep];
}

function drainRelations(ask: TankAsk) {
  switch (ask) {
    case "speed":
      return relations("v = √(2gh), with h the depth over the hole", ["v = √(2g × height above the ground)", "Only the water above the hole pushes on it, so the depth over the hole is what counts."], ["v = √(gh)", "From ½v² = gh the 2 stays: v = √(2gh)."], ["v = 2gh", "That is v²; the speed is its square root."]);
    case "flow":
      return relations("Q = Cd × (πd²/4) × √(2gh)", ["Q = (πd²/4) × √(2gh)", "The stream narrows outside a sharp-edged hole, so the discharge coefficient cuts the flow down."], ["Q = Cd × πd² × √(2gh)", "With the diameter, the hole's area is πd²/4."], ["Q = Cd × (πd²/4) × 2gh", "A flow is the area times a speed, and the speed is √(2gh), not 2gh."]);
    case "range":
      return relations("x = √(2gh) × √(2z ÷ g) = 2√(hz)", ["x = √(2gh) × √(2H ÷ g)", "The jet falls from the hole, z above the ground, not from the surface."], ["x = √(2gh) × z", "The time of fall is √(2z ÷ g), not the height."], ["x = √(2gH) × √(2z ÷ g)", "The speed depends on the depth over the hole, h, not the height above the ground."]);
    case "time":
      return relations("t = (A ÷ a) ÷ Cd × √(2 ÷ g) × (√h₀ − √h₁)", ["t = (D ÷ d) ÷ Cd × √(2 ÷ g) × (√h₀ − √h₁)", "Areas go as the diameters squared, so the ratio is (D ÷ d)²."], ["t = (A ÷ a) ÷ Cd × √(2 ÷ g) × √(h₀ − h₁)", "The sum adds √h, not h: the roots are taken first, then subtracted."], ["t = (A ÷ a) × √(2 ÷ g) × (√h₀ − √h₁)", "That ignores the discharge coefficient, so it drains too fast."]);
  }
}

function drainHints(ask: TankAsk): string[] {
  const depth = "What pushes the water out is the water above the hole. How deep is the surface over the hole?";
  switch (ask) {
    case "speed":
      return [depth, "Think of a drop of water falling through that depth: ½v² = gh."];
    case "flow":
      return [depth, "Find the jet's speed, then the hole's area with its diameter in metres.", "Multiply them, apply the discharge coefficient, then turn cubic metres a second into litres a minute."];
    case "range":
      return [depth, "Find the speed the jet leaves with. Then how long does it take to fall from the hole to the ground?", "Sideways distance is the speed times that time."];
    case "time":
      return ["Work out how deep the water is over the hole at the start and at the end.", "The ratio of the areas is the ratio of the diameters squared; keep both diameters in the same unit.", "The level's fall adds up to a difference of square roots, √h₀ − √h₁."];
  }
}

function drainMistakes(n: TankNumbers, ask: TankAsk, answer: number): Mistake[] {
  const h = n.surface - n.hole;
  const v = Math.sqrt(2 * GRAVITY * h);
  const area = (Math.PI * (n.holeAcross / 1000) ** 2) / 4;
  const fall = Math.sqrt((2 * n.hole) / GRAVITY);
  const h1 = n.lower - n.hole;
  const ratio = ((n.across * 10) / n.holeAcross) ** 2;
  const seconds = (ratio / n.cd) * SQRT_OF_TWO_OVER_G * (Math.sqrt(h) - Math.sqrt(h1));
  switch (ask) {
    case "speed":
      return tellable(answer, [
        mistake(Math.sqrt(GRAVITY * h), "That leaves out the 2: ½v² = gh gives v = √(2gh).", 1),
        mistake(2 * GRAVITY * h, "That is v², the speed squared. Take the square root.", 1),
        mistake(Math.sqrt(2 * GRAVITY * n.surface), "That uses the height above the ground. Only the water above the hole pushes on it.", 0),
        mistake(Math.sqrt(2 * GRAVITY * n.hole), "That uses the hole's height above the ground, not the depth of water over it.", 0),
      ]);
    case "flow":
      return tellable(answer, [
        mistake(area * v * LITRES_A_MINUTE, "That leaves out the discharge coefficient: the stream narrows just outside the sharp edge, so less gets through.", 3),
        mistake(4 * answer, "That uses πd², with the diameter where the radius belongs: four times the area.", 2),
        mistake(answer / 60, "That is the flow in litres a second. Multiply by 60 for litres a minute.", 3),
        mistake((n.cd * area * Math.sqrt(2 * GRAVITY * n.surface) * LITRES_A_MINUTE), "That uses the height above the ground for the speed. Only the water above the hole pushes on it.", 0),
      ]);
    case "range":
      return tellable(answer, [
        mistake(v * Math.sqrt((2 * n.surface) / GRAVITY), "That falls from the water surface; the jet starts from the hole.", 2),
        mistake(v * Math.sqrt(n.hole / GRAVITY), "That leaves out the 2: z = ½gt² gives t = √(2z ÷ g).", 2),
        mistake(Math.sqrt(2 * GRAVITY * n.surface) * fall, "That uses the height above the ground for the speed. Only the water above the hole pushes on it.", 0),
        mistake(v / fall, "Distance is speed times time, not speed divided by time.", 3),
      ]);
    case "time":
      return tellable(answer, [
        mistake((((n.across * 10) / n.holeAcross / n.cd) * SQRT_OF_TWO_OVER_G * (Math.sqrt(h) - Math.sqrt(h1))) / 60, "That uses the ratio of the diameters, not its square. The areas go as the diameter squared.", 2),
        mistake(((ratio / n.cd) * SQRT_OF_TWO_OVER_G * Math.sqrt(h - h1)) / 60, "That takes the root of the difference. The roots go first: √h₀ − √h₁.", 3),
        mistake((ratio * SQRT_OF_TWO_OVER_G * (Math.sqrt(h) - Math.sqrt(h1))) / 60, "That leaves out the discharge coefficient, so it drains too fast.", 3),
        mistake(seconds, "That is the time in seconds. Divide by 60 for minutes.", 3),
        mistake(((((n.across / n.holeAcross) ** 2) / n.cd) * SQRT_OF_TWO_OVER_G * (Math.sqrt(h) - Math.sqrt(h1))) / 60, "That leaves the tank's diameter in centimetres and the hole's in millimetres. Put them in the same unit.", 2),
      ]);
  }
}

export const FLUID_MECHANICS: Generator[] = [pipeProfile, pipeFlow, continuityBernoulli, drainingTank];
