import type { Rng } from "../../../kit/rng";
import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { clean, money } from "../../numbers";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { capitalise } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { axes, lengthAnswer, lineExpr, windowAround } from "./coordinate-kit";
import { plausibleMistakes, reads, worked } from "./linear-simultaneous";

/*
 * The equation of a straight line, read off the story: the gradient, where
 * the line crosses an axis, the height at a given distance, the distance at
 * a given height. A road's centre line, a zip wire, a drain and a hire
 * charge are all y = mx + c. The line is drawn first (a gradient that is a
 * short terminating decimal, a height at x = 0 that is a whole number) and
 * the readings follow, so every step prints exactly what the generator holds.
 */

const TOPIC = "coordinate-geometry";

type Frame = "centre-line" | "zip-wire" | "hire" | "drain";
type Mode = "gradient" | "yIntercept" | "xIntercept" | "valueAt" | "xAt";

/** How the story gives the line: two points on it, a point and a gradient, or a point and a rise over a run. */
type Given = "points" | "decimal" | "rise-run";

/** The line and what is read off it. `at` is the x the question names, `level` the y it names. */
type Spec = { m: number; c: number; x1: number; y1: number; x2: number; y2: number; at?: number; level?: number };

/**
 * `y` and `m` are the units quantities are held in; `yStep` and `mStep` the units a worked step reads in. For a hire
 * charge the quantities are cents (or pence) and the steps dollars (or pounds), as the rest of the book does money.
 */
type Units = { x: UnitId; y: UnitId; m: UnitId; yStep: UnitId; mStep: UnitId; scale: number };

type Stated = { x1: Quantity; y1: Quantity; x2?: Quantity; y2?: Quantity; m?: Quantity; rise?: Quantity; run?: Quantity; at?: Quantity; level?: Quantity };

type Kit = { ctx: MakeContext; c: Cast; at: string; mode: Mode; spec: Spec; units: Units; given: Given; q: Stated };

type Told = { story: Paragraph[]; question: Paragraph; aside: Quantity };

/* ---------- Drawing the line ---------- */

/** Gradients as [rise, run] pairs whose run is 1, 2, 4 or 5: their decimals end, and so do their reciprocals. */
const GENTLE: [number, number][] = [[1, 5], [1, 4], [2, 5], [1, 2], [3, 5]];
const BRISK: [number, number][] = [[1, 2], [1, 4], [3, 4], [2, 5], [3, 5], [1, 5], [3, 2], [2, 1], [4, 5], [5, 4]];

type LineShape = { falling: boolean; slopes: [number, number][]; level: [number, number]; start: [number, number]; span: [number, number] };

/** y = c + m x without the float dust a product of decimals leaves behind. */
const heightAt = (m: number, c: number, x: number) => clean(c + m * x, 6);

/** Where the line meets y = 0. */
const crossing = (spec: Spec) => clean(-spec.c / spec.m, 6);

/**
 * A line with its two readings, on whole numbers of x that make y end
 * cleanly, positive at both. A falling line reaches the axis after both
 * readings, so a question about where it gets there has an answer on the plan.
 */
function drawLine(rng: Rng, shape: LineShape): { spec: Spec; run: number; rise: number } {
  for (let tries = 0; ; tries++) {
    const [rise, run] = rng.pick(shape.slopes);
    const m = (shape.falling ? -rise : rise) / run;
    const c = between(rng, ...shape.level);
    const x1 = run * between(rng, ...shape.start);
    const x2 = x1 + run * between(rng, ...shape.span);
    const [y1, y2] = [heightAt(m, c, x1), heightAt(m, c, x2)];
    if (Math.min(y1, y2) >= 1 || tries > 200) return { spec: { m, c, x1, y1, x2, y2 }, run, rise };
  }
}

/** A whole x, different from the two readings and within reach of the plan, where the line is still above 1 and its height ends cleanly. */
function anotherX(rng: Rng, spec: Spec, run: number): number {
  const candidates: number[] = [];
  for (let x = run; x <= 2 * spec.x2; x += run) if (x !== spec.x1 && x !== spec.x2 && heightAt(spec.m, spec.c, x) >= 1) candidates.push(x);
  return rng.pick(candidates.length ? candidates : [spec.x2 + run]);
}

/* ---------- Words for the readings ---------- */

const pointRuns = (name: string, x: Quantity, y: Quantity): Run[] => [`${name} (`, given(x, reads(x.value)), ", ", given(y, reads(y.value)), ")"];

type Words = { x: (end: 1 | 2) => string; y: (end: 1 | 2) => string };

/* ---------- The working, mode by mode ---------- */

const bracket = (n: number) => (n < 0 ? `(${reads(n)})` : reads(n));

function gradientStep(spec: Spec, units: Units): Step {
  const { x1, y1, x2, y2 } = spec;
  const [a, b, c, d] = [reads(x1), reads(y1), reads(x2), reads(y2)];
  return worked(units.scale === 100 ? "The charge for each extra unit of time is the rise in the cost over the rise in the time." : "Gradient is the rise over the run: how much y changes for each unit that x changes.", "m = (y₂ − y₁) ÷ (x₂ − x₁)", `(${d} − ${b}) ÷ (${c} − ${a})`, spec.m, units.mStep, "m", [
    [`(${c} − ${a}) ÷ (${d} − ${b})`, "That is run over rise, upside down."],
    [`(${d} − ${b}) ÷ (${a} − ${c})`, "The two subtractions are in different orders, which reverses the sign."],
    [`(${d} − ${b}) ÷ ${c}`, "The run is a difference, x₂ − x₁, not just x₂."],
  ]);
}

function fallStep(spec: Spec, rise: number, run: number, units: Units): Step {
  return worked("The pipe goes down as it goes along, so the gradient is negative: minus the fall over the distance along.", "m = −fall ÷ run", `−${reads(rise)} ÷ ${reads(run)}`, spec.m, units.mStep, "m", [
    [`${reads(rise)} ÷ ${reads(run)}`, "The pipe falls, so the gradient is negative."],
    [`−${reads(run)} ÷ ${reads(rise)}`, "That is run over fall, upside down."],
  ]);
}

function interceptStep(spec: Spec, units: Units): Step {
  const [b, a, m] = [reads(spec.y1), reads(spec.x1), bracket(spec.m)];
  return worked(units.scale === 100 ? "The cost is y = mx + c. Put in the charge for each unit of time and the first booking, and c is what is left: the cost at time 0, which is the booking fee." : "The line is y = mx + c. Put in the gradient and the first point, and c is what is left: the height where x = 0.", "c = y₁ − m x₁", `${b} − ${m} × ${a}`, spec.c, units.yStep, "c", [
    [`${b} + ${m} × ${a}`, "Going back from the point to x = 0 takes away the rise, so subtract."],
    [`${b} − ${a} ÷ ${m}`, "The rise is the gradient times the run, so multiply."],
    [`${b} × ${m} − ${a}`, "The rise m x₁ comes off y₁. The two do not multiply."],
  ]);
}

function crossingStep(spec: Spec, units: Units): Step {
  const [c, m] = [reads(spec.c), bracket(spec.m)];
  return worked("On the x axis y is 0, so 0 = mx + c. Solve it for x.", "x = −c ÷ m", `−${c} ÷ ${m}`, crossing(spec), units.x, "xi", [
    [`${c} ÷ ${m}`, "Moving c across keeps its minus sign: x = −c ÷ m."],
    [`−${m} ÷ ${c}`, "That is upside down: divide c by m."],
    [`−${c} × ${m}`, "To undo the multiplication by m, divide."],
  ]);
}

function valueStep(spec: Spec, units: Units, at: number): Step {
  const [y1, x1, m, x] = [reads(spec.y1), reads(spec.x1), bracket(spec.m), reads(at)];
  return worked(units.scale === 100 ? "From the first booking, add the charge for each extra unit of time, for however many extra units there are." : "From the first point, move along the line: the height changes by the gradient times how far x has moved.", "y = y₁ + m(x − x₁)", `${y1} + ${m} × (${x} − ${x1})`, heightAt(spec.m, spec.c, at), units.yStep, "y", [
    [`${m} × ${x}`, "That forgets where the line starts: y₁ must be added."],
    [`${y1} + ${m} × ${x}`, "The gradient multiplies how far x has moved from the first point, x − x₁, not x itself."],
    [`${y1} + (${x} − ${x1}) ÷ ${m}`, "The rise is the gradient times the run. It is not the run divided by the gradient."],
  ]);
}

function whereStep(spec: Spec, units: Units, level: number): Step {
  const [y1, x1, m, y] = [reads(spec.y1), reads(spec.x1), bracket(spec.m), reads(level)];
  return worked(units.scale === 100 ? "From the first booking, the extra money to spend divided by the charge for each unit of time is how many more units can be bought." : "From the first point, work out how far along the line must go for y to change that much: the rise divided by the gradient.", "x = x₁ + (y − y₁) ÷ m", `${x1} + (${y} − ${y1}) ÷ ${m}`, clean(spec.x1 + (level - spec.y1) / spec.m, 6), units.x, "x", [
    [`${x1} + (${y} − ${y1}) × ${m}`, "The run is the rise divided by the gradient. It is not multiplied."],
    [`(${y} − ${y1}) ÷ ${m}`, "That is how far x moves from the first point. It still needs x₁ added."],
    [`${x1} + ${m} ÷ (${y} − ${y1})`, "That is upside down: divide the rise by the gradient."],
  ]);
}

type Pieces = Pick<Draft, "quantities" | "asked" | "equations" | "steps" | "mistakes" | "relations" | "idea" | "hints"> & { answerValue: number; answerUnit: UnitId; signed: boolean };

/** The steps and equations that bring the gradient into the working, however the story gave the line. */
function gradientWork(kit: Kit): { quantities: Quantity[]; equations: Draft["equations"]; steps: Step[] } {
  const { spec, units, given: how, q } = kit;
  const asking = kit.mode === "gradient";
  if (how === "decimal") return { quantities: [q.m as Quantity], equations: [], steps: [] };
  const m = quantity("m", "gradient of the line", spec.m * units.scale, units.m, asking ? "asked" : "between", true);
  if (how === "rise-run") {
    const [rise, run] = [q.rise as Quantity, q.run as Quantity];
    return {
      quantities: [rise, run, m],
      equations: [equation("gradient × run = −fall", ["m", "run", "rise"], (v) => v.m * v.run + v.rise)],
      steps: [fallStep(spec, rise.value, run.value, units)],
    };
  }
  return {
    quantities: [m],
    equations: [equation("gradient × (x₂ − x₁) = y₂ − y₁", ["m", "x1", "x2", "y1", "y2"], (v) => v.m * (v.x2 - v.x1) - (v.y2 - v.y1))],
    steps: [gradientStep(spec, units)],
  };
}

/** What each mode asks for: its quantities, equations, steps, mistakes and the rest of the page. */
function piecesFor(kit: Kit): Pieces {
  const { spec, units, mode, q } = kit;
  const { m, c } = spec;
  const lead = gradientWork(kit);
  const first = lead.steps.length;
  const stated = [q.x1, q.y1, ...(q.x2 && q.y2 ? [q.x2, q.y2] : [])];
  const common = { equations: lead.equations };
  const base = { ...common, quantities: [...stated, ...lead.quantities], steps: lead.steps };
  const slip = (value: number, why: string, at: number) => mistake(value * units.scale, why, at);
  const shape = (answerValue: number, answerUnit: UnitId, signed = false) => ({ answerValue, answerUnit, signed });

  if (mode === "gradient") {
    const asked = lead.quantities[0];
    return {
      ...base,
      asked,
      mistakes: [
        slip(1 / m, "That is run over rise, upside down.", 0),
        slip(-m, "The two subtractions were taken in different orders, which reverses the sign.", 0),
        slip((spec.y2 - spec.y1) / spec.x2, "The run is x₂ − x₁, not just x₂.", 0),
        slip(spec.y2 / (spec.x2 - spec.x1), "That divides the height at Q by the run. The rise is y₂ − y₁.", 0),
      ],
      relations: relations("gradient = (y₂ − y₁) ÷ (x₂ − x₁)", ["gradient = (x₂ − x₁) ÷ (y₂ − y₁)", "That is upside down: the rise goes on top."], ["gradient = (y₂ − y₁) + (x₂ − x₁)", "The gradient compares the rise with the run by dividing."]),
      idea: "The gradient of a straight line is its rise over its run: the change in y divided by the change in x.",
      hints: ["Which way is the run, and which is the rise?", "Subtract the first point's readings from the second's, y over x.", "Take both subtractions in the same order."],
      ...shape(m * units.scale, units.m, true),
    };
  }

  const cq = quantity("c", "height of the line where x = 0", c * units.scale, units.y, mode === "yIntercept" ? "asked" : "between");
  const interceptEq = equation("c = y₁ − m × x₁", ["c", "y1", "m", "x1"], (v) => v.c - (v.y1 - v.m * v.x1));
  const findGradient = kit.given === "decimal" ? "You have the gradient. Put one point into y = mx + c." : "Find the gradient first.";

  if (mode === "yIntercept") {
    const slips: Mistake[] = [
      slip(spec.y1, "That is the height at the first point. The question asks where x = 0.", first),
      slip(clean(spec.y1 + m * spec.x1, 6), "Going back to x = 0 takes away the rise m x₁, so subtract it.", first),
      slip(m, "That is the gradient. The height where x = 0 is the intercept, c.", 0),
      slip(clean(spec.y1 - spec.x1 / m, 6), "The rise is the gradient times the run, not the run divided by the gradient.", first),
    ];
    return {
      ...base,
      quantities: [...base.quantities, cq],
      equations: [...base.equations, interceptEq],
      steps: [...base.steps, interceptStep(spec, units)],
      asked: cq,
      mistakes: slips,
      relations: relations("y = mx + c, so c = y₁ − m × x₁", ["c = y₁ + m × x₁", "The intercept is where x = 0, which is m x₁ below the point, so subtract."], ["c = the gradient m", "The gradient is the slope. The intercept is where the line crosses the y axis."]),
      idea: "A line is y = mx + c: m is its gradient and c is where it crosses the y axis. Put one known point into the equation to find c.",
      hints: ["Where on the y axis does the line cross? What is x there?", findGradient, "Put one of the points and the gradient into y = mx + c and solve for c."],
      ...shape(c * units.scale, units.y),
    };
  }

  if (mode === "xIntercept") {
    const xi = quantity("xi", "x where the line crosses y = 0", crossing(spec), units.x, "asked");
    return {
      ...base,
      quantities: [...base.quantities, cq, xi],
      equations: [...base.equations, interceptEq, equation("m × x + c = 0 where the line meets y = 0", ["m", "xi", "c"], (v) => v.m * v.xi + v.c)],
      steps: [...base.steps, interceptStep(spec, units), crossingStep(spec, units)],
      asked: xi,
      mistakes: [
        mistake(c, "That is where the line crosses the y axis. The question asks where it reaches y = 0.", first + 1),
        mistake(Math.abs(m / c), "That is upside down: divide c by m.", first + 1),
        mistake(Math.abs(c * m), "To undo the multiplication by m, divide.", first + 1),
      ],
      relations: relations("on the x axis y = 0, so 0 = mx + c and x = −c ÷ m", ["x = c", "c is where the line crosses the y axis, not the x axis."], ["x = −m ÷ c", "That is upside down: c goes on top."]),
      idea: "A line meets the x axis where y = 0. Find the equation y = mx + c, put y = 0 and solve for x.",
      hints: ["What is y on the x axis?", kit.given === "decimal" ? "You have the gradient. Find c, the height where x = 0." : "Find the equation of the line: its gradient m and its c.", "Put y = 0 in y = mx + c and solve for x."],
      ...shape(crossing(spec), units.x),
    };
  }

  if (mode === "valueAt") {
    const at = q.at as Quantity;
    const y = quantity("y", "the line's height at that x", heightAt(m, c, at.value) * units.scale, units.y, "asked");
    return {
      ...base,
      quantities: [...base.quantities, at, y],
      equations: [...base.equations, equation("y = y₁ + m × (x − x₁)", ["y", "y1", "m", "at", "x1"], (v) => v.y - (v.y1 + v.m * (v.at - v.x1)))],
      steps: [...base.steps, valueStep(spec, units, at.value)],
      asked: y,
      mistakes: [
        slip(clean(m * at.value, 6), "That forgets where the line starts: y₁ must be added.", first),
        slip(clean(spec.y1 + m * at.value, 6), "The gradient multiplies how far x has moved from the first point, x − x₁, not x.", first),
        slip(clean(spec.y1 - m * (at.value - spec.x1), 6), "A rise goes the way the gradient says. Subtracting it goes the wrong way.", first),
        slip(clean(spec.y1 + (at.value - spec.x1) / m, 6), "The rise is the gradient times the run. It is not the run divided by the gradient.", first),
        slip(clean(spec.y1 + Math.abs(m) * (at.value - spec.x1), 6), "The gradient is negative, so y goes down as x goes up.", first),
      ],
      relations: relations("y = y₁ + m(x − x₁)", ["y = m × x", "That forgets where the line starts."], ["y = y₁ + m × x", "m multiplies the run from the known point, x − x₁, not x."]),
      idea: "Starting from a point on the line, y changes by the gradient times however far x moves.",
      hints: [kit.given === "decimal" ? "Start from the point you know." : "Find the gradient first.", "How far does x move from the first point?", "y changes by the gradient times that."],
      ...shape(y.value, units.y),
    };
  }

  const level = q.level as Quantity;
  const levelMajor = level.value / units.scale;
  const x = quantity("x", "the x where the line reaches that height", clean(spec.x1 + (levelMajor - spec.y1) / m, 6), units.x, "asked");
  return {
    ...base,
    quantities: [...base.quantities, level, x],
    equations: [...base.equations, equation("m × (x − x₁) = y − y₁", ["m", "x", "x1", "level", "y1"], (v) => v.m * (v.x - v.x1) - (v.level - v.y1))],
    steps: [...base.steps, whereStep(spec, units, levelMajor)],
    asked: x,
    mistakes: [
      mistake(clean(spec.x1 + (levelMajor - spec.y1) * m, 6), "The run is the rise divided by the gradient. It is not multiplied.", first),
      mistake(clean((levelMajor - spec.y1) / m, 6), "That is how far x moves from the first point. It still needs x₁ added.", first),
      mistake(clean(spec.x1 + m / (levelMajor - spec.y1), 6), "That is upside down: divide the rise by the gradient.", first),
    ],
    relations: relations("x = x₁ + (y − y₁) ÷ m", ["x = x₁ + (y − y₁) × m", "The run is the rise divided by the gradient. It is not multiplied."], ["x = (y − y₁) ÷ m", "That is only how far x moves from the first point."]),
    idea: "Starting from a point on the line, x changes by the rise divided by the gradient.",
    hints: [kit.given === "decimal" ? "Start from the point you know." : "Find the gradient first.", "How much must y change to reach the height asked about?", "Divide that rise by the gradient to find how far x moves."],
    ...shape(x.value, units.x),
  };
}

/* ---------- The frames ---------- */

type Site = {
  worlds: WorldId[];
  prop: Prop["kind"];
  caption: string;
  modes: Mode[];
  /** The line is drawn into the plan's window; the hire chart has its own. */
  plan: boolean;
  axisLabels: (ctx: MakeContext) => [x: string, y: string];
  units: (ctx: MakeContext) => Units;
  words: Words;
  names: [string, string];
  draw: (rng: Rng, mode: Mode) => { spec: Spec; run: number };
  tell: (kit: Kit) => Told;
};

const mapUnits = (): Units => ({ x: "m", y: "m", m: "ratio", yStep: "m", mStep: "ratio", scale: 1 });

const centreLine = (rng: Rng, mode: Mode) => {
  const falling = mode === "xIntercept" || rng.float() < 0.4;
  return drawLine(rng, { ...CENTRE_SHAPE, falling });
};

const CENTRE_SHAPE: LineShape = { falling: false, slopes: BRISK, level: [4, 30], start: [2, 8], span: [2, 6] };
const ZIP_SHAPE: LineShape = { falling: true, slopes: GENTLE, level: [8, 30], start: [1, 5], span: [2, 5] };
const DRAIN_SHAPE: LineShape = { falling: true, slopes: GENTLE, level: [4, 15], start: [1, 5], span: [2, 5] };

function centreTold(kit: Kit): Told {
  const { ctx, c, q, mode } = kit;
  const wide = quantity("wide", "width of the new road", between(ctx.rng, 6, 12), "m", "distractor");
  const at = q.at as Quantity | undefined;
  const question: Paragraph =
    mode === "gradient"
      ? para`What is the ${asked("gradient")} of the centre line?`
      : mode === "yIntercept"
        ? para`The west edge of the plan is the line x = 0. How many metres ${asked("north")} of the south-west corner does the centre line cross it?`
        : mode === "xIntercept"
          ? para`The south edge of the plan is the line y = 0. How many metres ${asked("east")} of the south-west corner does the centre line cross it?`
          : para`How many metres ${asked("north")} of the south-west corner is the centre line when it is ${given(at as Quantity, reads((at as Quantity).value))} m east of it?`;
  return {
    story: [
      para`${kit.at}, ${c.friend.run} is marking out the ${key("centre line")} of a new straight road on a plan. Distances are in metres: x is how far east and y is how far north of the south-west corner of the plan.`,
      para`The centre line passes through the survey mark ${pointRuns("P", q.x1, q.y1)} and through the survey mark ${pointRuns("Q", q.x2 as Quantity, q.y2 as Quantity)}.`,
      para`The finished road will be ${given(wide)} wide.`,
    ],
    question,
    aside: wide,
  };
}

function zipTold(kit: Kit): Told {
  const { ctx, c, q, mode } = kit;
  const thick = quantity("thick", "thickness of the wire", between(ctx.rng, 8, 16), "mm", "distractor");
  const at = q.at as Quantity | undefined;
  const question: Paragraph =
    mode === "gradient"
      ? para`What is the ${asked("gradient")} of the wire, using a minus sign for downhill?`
      : mode === "yIntercept"
        ? para`How many metres ${asked("above")} the ground is the wire where it is fixed to the launch tower, at x = 0?`
        : mode === "xIntercept"
          ? para`How many metres from the launch tower does the wire ${asked("reach")} the ground?`
          : para`How many metres ${asked("above")} the ground is the wire when it is ${given(at as Quantity, reads((at as Quantity).value))} m along from the tower?`;
  return {
    story: [
      para`${kit.at}, ${c.friend.run} is checking the straight run of a ${key("zip wire")}. On a side-on plan in metres, x is how far along the ground from the launch tower and y is the height above the ground.`,
      para`The wire passes the first support post at ${pointRuns("P", q.x1, q.y1)} and the second at ${pointRuns("Q", q.x2 as Quantity, q.y2 as Quantity)}.`,
      para`The wire is ${given(thick)} thick.`,
    ],
    question,
    aside: thick,
  };
}

const HIRES: Partial<Record<WorldId, { thing: string; per: "day" | "hour" }>> = {
  garage: { thing: "a car lift", per: "day" },
  market: { thing: "a market stall", per: "day" },
  "music-hall": { thing: "the rehearsal room", per: "hour" },
  circus: { thing: "the practice ring", per: "hour" },
  laboratory: { thing: "a microscope", per: "day" },
  kitchen: { thing: "the test kitchen", per: "hour" },
  bakery: { thing: "a mixing machine", per: "day" },
};

const HIRE_RATES = [4, 5, 6, 8, 10, 12, 15, 18, 20, 25, 7.5, 12.5, 2.5];

const hirePer = (ctx: MakeContext) => HIRES[ctx.world]?.per ?? "day";

function hireUnits(ctx: MakeContext): Units {
  const [minor, major]: [UnitId, UnitId] = ctx.currency === "pound" ? ["penny", "pound"] : ["cent", "dollar"];
  return { x: hirePer(ctx) === "day" ? "day" : "h", y: minor, m: minor, yStep: major, mStep: major, scale: 100 };
}

function drawHire(rng: Rng, mode: Mode): { spec: Spec; run: number } {
  const m = rng.pick(HIRE_RATES);
  const c = 5 * between(rng, 2, 16);
  const x1 = between(rng, 1, 4);
  const x2 = x1 + between(rng, 2, 6);
  const spec: Spec = { m, c, x1, y1: heightAt(m, c, x1), x2, y2: heightAt(m, c, x2) };
  const beyond = x2 + between(rng, 2, 8);
  if (mode === "valueAt") return { spec: { ...spec, at: beyond }, run: 1 };
  if (mode === "xAt") return { spec: { ...spec, level: heightAt(m, c, beyond) }, run: 1 };
  return { spec, run: 1 };
}

function hireTold(kit: Kit): Told {
  const { ctx, c, q, mode } = kit;
  const hire = HIRES[ctx.world] ?? { thing: "a car lift", per: "day" };
  const unit = hire.per;
  const units = `${unit}s`;
  const form = quantity("form", "time to fill in the booking form", between(ctx.rng, 5, 20), "min", "distractor");
  const pay = (of: Quantity): Run => given(of, money(Math.round(of.value), ctx.currency, true));
  const length = (of: Quantity): Run => given(of, `${reads(of.value)} ${of.value === 1 ? unit : units}`);
  const question: Paragraph =
    mode === "gradient"
      ? para`How much is the charge for each ${asked("extra")} ${unit}?`
      : mode === "yIntercept"
        ? para`What is the fixed ${asked("booking fee")}, the part of the cost that does not depend on the time?`
        : mode === "valueAt"
          ? para`How much would it ${asked("cost")} to hire it for ${length(q.at as Quantity)}?`
          : para`For how many ${asked(units)} could ${c.friend.run} hire it with ${pay(q.level as Quantity)} to spend?`;
  return {
    story: [
      para`${kit.at}, ${c.friend.run} is comparing prices. The ${key("cost")} of hiring ${hire.thing} is a fixed booking fee plus the same charge for every ${unit}.`,
      para`Hiring it for ${length(q.x1)} costs ${pay(q.y1)}, and hiring it for ${length(q.x2 as Quantity)} costs ${pay(q.y2 as Quantity)}.`,
      para`Filling in the booking form takes ${given(form)}.`,
    ],
    question,
    aside: form,
  };
}

function drainTold(kit: Kit): Told {
  const { ctx, c, q, mode, spec } = kit;
  const across = quantity("across", "width of the pipe", between(ctx.rng, 10, 30), "cm", "distractor");
  const at = q.at as Quantity | undefined;
  const question: Paragraph =
    mode === "yIntercept"
      ? para`How many metres ${asked("above")} the outlet is the pipe at the tank wall, where x = 0?`
      : mode === "xIntercept"
        ? para`How far along the bank, in metres, does the pipe ${asked("come down")} to the level of the outlet, where y = 0?`
        : para`How many metres ${asked("above")} the outlet is the pipe when it is ${given(at as Quantity, reads((at as Quantity).value))} m along the bank?`;
  const slope: Paragraph =
    kit.given === "decimal"
      ? para`The pipe passes the point ${pointRuns("P", q.x1, q.y1)} and falls with a gradient of ${given(q.m as Quantity, reads(spec.m))}.`
      : para`The pipe passes the point ${pointRuns("P", q.x1, q.y1)}. For every ${given(q.run as Quantity, `${reads((q.run as Quantity).value)} m`)} along the bank it falls ${given(q.rise as Quantity, `${reads((q.rise as Quantity).value)} m`)}.`;
  return {
    story: [
      para`${kit.at}, ${c.friend.run} is planning a straight drainage ${key("pipe")} down a bank. On a side-on plan in metres, x is how far along the bank from the wall of the holding tank and y is the height above the outlet.`,
      slope,
      para`The pipe is ${given(across)} across.`,
    ],
    question,
    aside: across,
  };
}

const SITES: Record<Frame, Site> = {
  "centre-line": {
    worlds: ["construction", "farm", "rainforest", "harbour"],
    prop: "signpost",
    caption: "A road's centre line on the plan",
    modes: ["gradient", "yIntercept", "xIntercept", "valueAt"],
    plan: true,
    axisLabels: () => ["east (m)", "north (m)"],
    units: mapUnits,
    words: { x: (end) => `distance east of the corner to mark ${end === 1 ? "P" : "Q"}`, y: (end) => `distance north of the corner to mark ${end === 1 ? "P" : "Q"}` },
    names: ["P", "Q"],
    draw: (rng, mode) => centreLine(rng, mode),
    tell: centreTold,
  },
  "zip-wire": {
    worlds: ["rainforest", "school", "circus", "farm"],
    prop: "zipwire",
    caption: "A zip wire on a side-on plan",
    modes: ["gradient", "yIntercept", "xIntercept", "valueAt"],
    plan: true,
    axisLabels: () => ["along (m)", "height (m)"],
    units: mapUnits,
    words: { x: (end) => `distance along the ground to post ${end}`, y: (end) => `height of the wire at post ${end}` },
    names: ["P", "Q"],
    draw: (rng) => drawLine(rng, ZIP_SHAPE),
    tell: zipTold,
  },
  hire: {
    worlds: ["garage", "market", "music-hall", "circus", "laboratory", "kitchen", "bakery"],
    prop: "price-tag",
    caption: "A booking fee and a charge for each unit of time",
    modes: ["gradient", "yIntercept", "valueAt", "xAt"],
    plan: false,
    axisLabels: (ctx) => [hirePer(ctx) === "day" ? "days hired" : "hours hired", ctx.currency === "pound" ? "cost (£)" : "cost ($)"],
    units: hireUnits,
    words: { x: (end) => `time hired in the ${end === 1 ? "first" : "second"} booking`, y: (end) => `cost of the ${end === 1 ? "first" : "second"} booking` },
    names: ["", ""],
    draw: drawHire,
    tell: hireTold,
  },
  drain: {
    worlds: ["construction", "farm", "school", "hospital"],
    prop: "water-pipe",
    caption: "A drain falling along a bank",
    modes: ["yIntercept", "xIntercept", "valueAt"],
    plan: true,
    axisLabels: () => ["along (m)", "height (m)"],
    units: mapUnits,
    words: { x: () => "distance along the bank to P", y: () => "height of the pipe at P" },
    names: ["P", "P"],
    draw: (rng) => drawLine(rng, DRAIN_SHAPE),
    tell: drainTold,
  },
};

/* ---------- The picture ---------- */

const niceTop = (n: number) => {
  const step = 10 ** Math.floor(Math.log10(n));
  return Math.ceil(n / step) * step;
};

function diagramFor(kit: Kit, site: Site, pieces: Pieces): Diagram {
  const { spec, mode, ctx, q } = kit;
  const asked = pieces.asked;
  const [xLabel, yLabel] = site.axisLabels(ctx);
  const cash = (value: number) => money(Math.round(value * 100), ctx.currency, true);
  const points = [
    { x: spec.x1, y: spec.y1, label: site.plan ? `${site.names[0]} (${reads(spec.x1)}, ${reads(spec.y1)})` : `${reads(spec.x1)}: ${cash(spec.y1)}`, ref: "x1" },
    ...(q.x2 ? [{ x: spec.x2, y: spec.y2, label: site.plan ? `${site.names[1]} (${reads(spec.x2)}, ${reads(spec.y2)})` : `${reads(spec.x2)}: ${cash(spec.y2)}`, ref: "x2" }] : []),
  ];
  const bounded = site.prop === "zipwire" || site.prop === "water-pipe";
  const target = askedPoint(kit, asked);
  const spots = [...points, ...(target ? [target] : []), ...(bounded ? [{ x: crossing(spec), y: 0 }, { x: 0, y: spec.c }] : [])];
  const gradientLabel = mode === "gradient" ? { label: "gradient = ?", ref: asked.id } : {};
  // A centre line and a hire charge go on past the readings; a zip wire or a drain runs from its top to where it reaches the ground.
  const line = bounded
    ? { curves: [], segments: [{ from: [0, spec.c] as [number, number], to: [crossing(spec), 0] as [number, number], ...gradientLabel }] }
    : { curves: [{ expr: lineExpr(spec.m, spec.c), ...gradientLabel }] };
  const window = site.plan
    ? windowAround(spots, { reachOrigin: true })
    : { x: { from: 0, to: niceTop(Math.max(...spots.map((s) => s.x)) * 1.25) }, y: { from: 0, to: niceTop(Math.max(spec.c, ...spots.map((s) => s.y)) * 1.2) } };
  return { kind: "graph", ...axes(window, xLabel, yLabel), ...line, points: [...points, ...(target ? [target] : [])] };
}

/** Where the question's answer sits on the line, marked "?". */
function askedPoint(kit: Kit, asked: Quantity): { x: number; y: number; label: string; ref: string } | null {
  const { spec, mode } = kit;
  switch (mode) {
    case "yIntercept":
      return { x: 0, y: spec.c, label: "?", ref: asked.id };
    case "xIntercept":
      return { x: crossing(spec), y: 0, label: "?", ref: asked.id };
    case "valueAt":
      return { x: spec.at ?? 0, y: heightAt(spec.m, spec.c, spec.at ?? 0), label: "?", ref: asked.id };
    case "xAt":
      return { x: asked.value, y: spec.level ?? 0, label: "?", ref: asked.id };
    default:
      return null;
  }
}

/* ---------- The generator ---------- */

function linesDraft(ctx: MakeContext, frame: Frame): Draft {
  const site = SITES[frame];
  const { rng } = ctx;
  const mode = rng.pick(site.modes);
  const c = castFor(ctx);
  const drawn = site.draw(rng, mode);
  const spec: Spec = { ...drawn.spec, ...(mode === "valueAt" && drawn.spec.at === undefined ? { at: anotherX(rng, drawn.spec, drawn.run) } : {}) };
  const units = site.units(ctx);
  const how: Given = frame === "drain" ? rng.pick(["decimal", "rise-run"] as const) : "points";
  const two = how === "points";
  const q: Stated = {
    x1: quantity("x1", site.words.x(1), spec.x1, units.x),
    y1: quantity("y1", site.words.y(1), spec.y1 * units.scale, units.y),
    ...(two ? { x2: quantity("x2", site.words.x(2), spec.x2, units.x), y2: quantity("y2", site.words.y(2), spec.y2 * units.scale, units.y) } : {}),
    ...(how === "decimal" ? { m: quantity("m", "gradient of the line", spec.m * units.scale, units.m, "given", true) } : {}),
    ...(how === "rise-run" ? { rise: quantity("rise", "how far the pipe falls", Math.abs(spec.m) * drawn.run, "m"), run: quantity("run", "the distance along for that fall", drawn.run, "m") } : {}),
    ...(spec.at !== undefined ? { at: quantity("at", "the x the question names", spec.at, units.x) } : {}),
    ...(spec.level !== undefined ? { level: quantity("level", "the y the question names", spec.level * units.scale, units.y) } : {}),
  };
  const kit: Kit = { ctx, c, at: capitalise(worldOf(ctx.world).at), mode, spec, units, given: how, q };
  const told = site.tell(kit);
  const pieces = piecesFor(kit);
  const story = told.story;
  return {
    quantities: [...pieces.quantities, told.aside],
    asked: pieces.asked,
    equations: pieces.equations,
    relations: pieces.relations,
    steps: pieces.steps,
    idea: pieces.idea,
    hints: pieces.hints,
    mistakes: plausibleMistakes(pieces.answerValue, pieces.mistakes),
    answer: lengthAnswer(pieces.answerValue, pieces.answerUnit, { signed: pieces.signed, money: units.scale === 100 && pieces.answerUnit === units.y }),
    keyWords: ["centre line", "zip wire", "cost", "pipe"].filter((word) => story.some((paragraph) => paragraph.some((run) => (typeof run === "string" ? run : run.text).includes(word)))),
    story,
    question: told.question,
    diagram: diagramFor(kit, site, pieces),
    scene: { groups: [], props: [{ kind: site.prop }], caption: site.caption, people: c.people },
  };
}

export const LINE_EQUATION: Generator = {
  id: "high.coordinates.line-equation",
  level: "high",
  topic: TOPIC,
  title: "The line through",
  frames: ["centre-line", "zip-wire", "hire", "drain"],
  frameWorlds: Object.fromEntries(Object.entries(SITES).map(([frame, site]) => [frame, site.worlds])),
  make: (ctx, frame) => linesDraft(ctx, frame as Frame),
};
