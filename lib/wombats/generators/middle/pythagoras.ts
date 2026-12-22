import { asked, between, castFor, equation, given, key, mistake, para, quantity, quantityText, relations, step, type Cast } from "../../author";
import { clean, shown } from "../../numbers";
import type { Draft, Generator, MakeContext, Prop, PropKind, Quantity, Tolerance } from "../../types";
import type { UnitId } from "../../units";
import { article } from "../../words";
import { worldOf, type World } from "../../worlds";
import { sensibleMistakes } from "./sensible-mistakes";

/*
 * Pythagoras: ladders against walls, kites on strings, diagonal paths, ramps.
 * Half the problems use a whole-number triple so the answer comes out clean;
 * the rest ask for "1 decimal place". The two-step ones go on to a time or a
 * distance saved, so the square root is a stage on the way, not the end.
 */

const TOPIC = "pythagoras";

/** The right triangles with whole-number sides that the tidy problems are cut from. */
const PRIMITIVE_TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
  [9, 40, 41],
];

type Triangle = { a: number; b: number; c: number; tidy: boolean };

type Span = {
  /** The size of one unit step: legs are whole multiples of it. */
  step: number;
  /** The shortest and longest leg, in steps. */
  from: number;
  to: number;
  /** The longest the hypotenuse may be, in real units. */
  cap: number;
  /** The range the shorter leg may take as a share of the longer one: keeps ladders steep and ramps gentle. */
  ratio?: [number, number];
  /** Which leg is which: `a` is the shorter or the longer of the two. */
  order?: "aShort" | "aLong";
  /** For problems that state one leg: the stated leg is the shorter one. */
  shortKnown?: boolean;
};

/** Whether two legs, in this order, suit the span's steepness and order. */
function fits(span: Span, a: number, b: number): boolean {
  const share = Math.min(a, b) / Math.max(a, b);
  if (span.ratio && (share < span.ratio[0] || share > span.ratio[1])) return false;
  if (span.order === "aShort") return a <= b;
  if (span.order === "aLong") return a >= b;
  return true;
}

const isWhole = (n: number) => Math.abs(n - Math.round(n)) < 1e-9;

/** Whole-number triples, enlarged to fit the span, with the legs in either order. */
function tidyTriangles(span: Span): Triangle[] {
  const found: Triangle[] = [];
  const add = (t: Triangle) => {
    if (fits(span, t.a, t.b)) found.push(t);
  };
  for (const [p, q, r] of PRIMITIVE_TRIPLES) {
    for (let k = 1; k * Math.max(p, q) <= span.to; k++) {
      if (k * Math.min(p, q) < span.from || k * r * span.step > span.cap) continue;
      add({ a: p * k * span.step, b: q * k * span.step, c: r * k * span.step, tidy: true });
      add({ a: q * k * span.step, b: p * k * span.step, c: r * k * span.step, tidy: true });
    }
  }
  return found;
}

/** A right triangle for the span: a whole-number one when `tidy`, otherwise one whose long side needs a calculator. */
function rightTriangle(ctx: MakeContext, span: Span, tidy: boolean): Triangle {
  const tidyOnes = tidyTriangles(span);
  if (tidy && tidyOnes.length) return ctx.rng.pick(tidyOnes);
  for (let tries = 0; tries < 400; tries++) {
    const a = between(ctx.rng, span.from, span.to) * span.step;
    const b = between(ctx.rng, span.from, span.to) * span.step;
    const c = Math.sqrt(a * a + b * b);
    if (!isWhole(c) && c <= span.cap && fits(span, a, b)) return { a, b, c, tidy: false };
  }
  if (tidyOnes.length) return ctx.rng.pick(tidyOnes);
  return { a: 3 * span.step, b: 5 * span.step, c: Math.sqrt(34) * span.step, tidy: false };
}

type Units = { len: UnitId; area: UnitId };

const unitsFor = (ctx: MakeContext): Units => (ctx.units === "imperial" ? { len: "ft", area: "ft2" } : { len: "m", area: "m2" });

type Kit = { ctx: MakeContext; c: Cast; w: World; u: Units };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world), u: unitsFor(ctx) });

const tidyOrNot = (ctx: MakeContext) => ctx.rng.float() < 0.5;

/** The rounding words a question needs when its answer is not a whole number of anything. */
const ROUND_TO = "to 1 decimal place";

const EXACT: Tolerance = { kind: "exact" };
const NEAREST_PERCENT: Tolerance = { kind: "relative", share: 0.01 };

type Parts = Omit<Draft, "answer" | "scene"> & { scene: Draft["scene"]; tidy: boolean };

/** Whole-number triples give exact answers; the others are accepted within a hundredth of the answer. */
function finish({ tidy, ...rest }: Parts): Draft {
  const { value, unit } = rest.asked;
  return { ...rest, answer: { kind: "number", value, unit, form: Number.isInteger(value) ? "whole" : "decimal", tolerance: tidy ? EXACT : NEAREST_PERCENT, units: [], ...(tidy ? {} : { places: 1 }) } };
}

/** The unit of a square on a length: the area unit that goes with it. */
const squareOf = (unit: UnitId): UnitId => ({ ft: "ft2", cm: "cm2" } as Partial<Record<UnitId, UnitId>>)[unit] ?? "m2";

const describe = (n: number, unit: UnitId) => quantityText(quantity("x", "", n, unit));

/** The picture's own prop, labelled with a length the story gives. */
/** Props whose drawing letters the label along the slanting side: the ladder, the rope, the slope. */
const SLANTED = new Set<PropKind>(["ladder-wall", "ramp", "tent-rope", "kite-string", "zipwire", "mast-rope", "toboggan-slope"]);

/**
 * The story's prop, labelled with a given length. A slanted prop letters its
 * label along the slope, so it only gets one when the given is the slope
 * itself; otherwise the diagram carries the numbers.
 */
const propOf = (kind: PropKind, given: Quantity, isSlope = false): Prop[] => [SLANTED.has(kind) && !isSlope ? { kind } : { kind, label: quantityText(given) }];

/** A surd written the way a person reads it off a calculator: two decimals. */
const surd = (n: number) => shown(n, 2);

/* ---------- Finding the long side ---------- */

type HypotenuseFrame = "ladder" | "path" | "kite" | "zipwire";

const hypotenuse: Generator = {
  id: "middle.pyth.hypotenuse",
  level: "middle",
  topic: TOPIC,
  title: "The long side",
  frames: ["ladder", "path", "kite", "zipwire"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const { u } = kit;
    const spans: Record<HypotenuseFrame, { span: Span; unit: UnitId }> = {
      ladder: { span: { step: 1, from: 2, to: 12, cap: 13, ratio: [0.25, 0.5], order: "aShort" }, unit: u.len },
      path: { span: { step: 10, from: 3, to: 12, cap: 200 }, unit: "m" },
      kite: { span: { step: 5, from: 3, to: 12, cap: 80, ratio: [0.5, 1] }, unit: "m" },
      zipwire: { span: { step: 2, from: 3, to: 24, cap: 60, ratio: [0.2, 0.5], order: "aLong" }, unit: "m" },
    };
    const { span, unit } = spans[frame as HypotenuseFrame];
    const t = rightTriangle(ctx, span, tidyOrNot(ctx));
    return longSide(kit, frame as HypotenuseFrame, t, unit);
  },
};

function longSide({ ctx, c, w }: Kit, frame: HypotenuseFrame, t: Triangle, unit: UnitId): Draft {
  const areaUnit = squareOf(unit);
  const legA = quantity("legA", frame === "ladder" ? "distance of the foot from the wall" : frame === "path" ? "width of the field" : frame === "kite" ? "distance along the ground" : "distance along the ground", t.a, unit);
  const legB = quantity("legB", frame === "ladder" ? "height of the top above the ground" : frame === "path" ? "length of the field" : frame === "kite" ? "height of the kite" : "height of the tower", t.b, unit);
  const sumSquares = quantity("sumSquares", "sum of the squares of the short sides", clean(t.a ** 2 + t.b ** 2), areaUnit, "between");
  const long = quantity("long", frame === "ladder" ? "length of the ladder" : frame === "path" ? "length of the path" : frame === "kite" ? "length of the string" : "length of the cable", t.c, unit, "asked");
  const mass = quantity("mass", frame === "ladder" ? "mass of the ladder" : "mass of the rider", between(ctx.rng, 5, 24) + (frame === "zipwire" ? 20 : 0), "kg", "distractor");
  const herd = quantity("herd", "cows in the field", between(ctx.rng, 3, 15), "item", "distractor");
  const bystander = frame === "ladder" || frame === "zipwire" ? mass : frame === "path" ? herd : undefined;
  const story: Record<HypotenuseFrame, ReturnType<typeof para>[]> = {
    ladder: [
      para`${c.local.name}, ${c.local.role}, leans a ladder against a straight wall near ${w.places[0]}. The ladder weighs ${given(mass)}, and its foot stands ${given(legA)} from the wall.`,
      para`The top of the ladder just touches the wall ${given(legB)} ${key("above the ground")}, and the ground is level.`,
    ],
    path: [
      para`${c.friend.run} is crossing a rectangular field, ${given(legA)} wide and ${given(legB)} long, with ${given(herd, `${herd.value} cows`)} grazing in it.`,
      para`${c.friend.They} ${c.friend.does("cut")} ${key("straight across")} from one corner to the opposite corner, instead of walking round the edge.`,
    ],
    kite: [
      para`${c.friend.run} flies ${article(c.thing.name)}-shaped kite from a flat field next to ${w.places[2]}. The kite hangs ${given(legB)} straight above the ground.`,
      para`${c.friend.They} ${c.friend.does("stand")} ${given(legA)} ${key("along the ground")} from the point directly beneath it, holding the string at ground level.`,
    ],
    zipwire: [
      para`A zip wire runs from the top of a tower ${given(legB)} tall to a post on level ground, ${given(legA)} away from the foot of the tower. The rider weighs ${given(mass)}.`,
      para`${c.local.name}, ${c.local.role}, has to order the ${key("steel cable")}, which runs straight from the top of the tower to the post.`,
    ],
  };
  const rounding = t.tidy ? "" : `, ${ROUND_TO}`;
  const question: Record<HypotenuseFrame, ReturnType<typeof para>> = {
    ladder: para`How ${asked("long")} is the ladder${rounding}?`,
    path: para`How ${asked("long")} is the straight path across the field${rounding}?`,
    kite: para`How much ${asked("string")} is out${rounding}?`,
    zipwire: para`How ${asked("long")} must the cable be${rounding}?`,
  };
  return finish({
    tidy: t.tidy,
    story: story[frame],
    question: question[frame],
    quantities: [legA, legB, ...(bystander ? [bystander] : []), sumSquares, long],
    asked: long,
    equations: [
      equation("sum of squares = a² + b²", ["sumSquares", "legA", "legB"], (v) => v.sumSquares - v.legA ** 2 - v.legB ** 2),
      equation("long side² = sum of squares", ["long", "sumSquares"], (v) => v.long ** 2 - v.sumSquares),
    ],
    relations: relations("long side² = short side² + short side²", ["long side = short side + short side", "A straight shortcut is shorter than going along both sides, so the sides can't just be added."], ["long side² = short side² − short side²", "The two squares are added, as the long side is the biggest."]),
    steps: [
      step("Square each short side and add.", `${t.a}^2 + ${t.b}^2`, sumSquares.value, areaUnit, "sumSquares"),
      step("The long side is the square root of that.", `√${sumSquares.value}`, t.c, unit, "long"),
    ],
    idea: "In a right-angled triangle, the square on the long side equals the two squares on the short sides added together.",
    hints: ["Sketch a right-angled triangle. Which side is across from the right angle?", "Which sides do you know? Are they the two short ones or the long one?", "Square each short side and add, then take the square root."],
    mistakes: sensibleMistakes(t.c, [
      mistake(t.a + t.b, "That adds the sides without squaring them. The straight route is shorter than going along both.", 0),
      mistake(sumSquares.value, "That's the squares added up: you still need the square root to get a length.", 1),
      mistake(Math.sqrt(Math.abs(t.b ** 2 - t.a ** 2)), "That subtracts the squares. When you look for the long side, the squares add.", 0),
    ]),
    keyWords: ["straight across", "along the ground", "above the ground", "steel cable"],
    scene: {
      groups: [],
      props: propOf({ ladder: "ladder-wall", path: "field-paths", kite: "kite-string", zipwire: "zipwire" }[frame] as PropKind, legB),
      caption: `A right triangle: ${describe(t.a, unit)} and ${describe(t.b, unit)} at the right angle`,
      people: c.people,
    },
    diagram: {
      kind: "triangle",
      a: t.a,
      b: t.b,
      c: t.c,
      unit,
      labels: { a: quantityText(legA), b: quantityText(legB), c: "?" },
      refs: { a: "legA", b: "legB", c: "long" },
      right: true,
    },
  });
}

/* ---------- Finding a short side ---------- */

type LegFrame = "ladder" | "ramp" | "tent" | "mast";

const shortSide: Generator = {
  id: "middle.pyth.short-side",
  level: "middle",
  topic: TOPIC,
  title: "A shorter side",
  frames: ["ladder", "ramp", "tent", "mast"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const { u } = kit;
    const spans: Record<LegFrame, { span: Span; unit: UnitId }> = {
      ladder: { span: { step: 1, from: 2, to: 12, cap: 13, ratio: [0.25, 0.5], shortKnown: true }, unit: u.len },
      ramp: { span: { step: 10, from: 3, to: 30, cap: 320, ratio: [0.1, 0.34], shortKnown: true }, unit: "cm" },
      tent: { span: { step: 1, from: 2, to: 10, cap: 12 }, unit: "m" },
      mast: { span: { step: 2, from: 3, to: 12, cap: 30 }, unit: "m" },
    };
    const { span, unit } = spans[frame as LegFrame];
    return missingLeg(kit, frame as LegFrame, leggedTriangle(ctx, span, tidyOrNot(ctx)), unit);
  },
};

type LegCase = { known: number; missing: number; long: number; tidy: boolean };

/**
 * The long side and one short side the story states, both whole numbers; the
 * other short side is the answer, whole for a tidy triple and a surd otherwise.
 */
function leggedTriangle(ctx: MakeContext, span: Span, tidy: boolean): LegCase {
  const tidyOnes = tidyTriangles(span);
  const stated = tidyOnes.filter((t) => !span.shortKnown || t.a <= t.b);
  if (tidy && stated.length) {
    const t = ctx.rng.pick(stated);
    return { known: t.a, missing: t.b, long: t.c, tidy: true };
  }
  for (let tries = 0; tries < 400; tries++) {
    const long = between(ctx.rng, span.from + 2, span.to) * span.step;
    const known = between(ctx.rng, span.from, span.to - 1) * span.step;
    const missing = Math.sqrt(long * long - known * known);
    const steady = (!span.shortKnown || known <= missing) && fits({ ...span, order: undefined }, known, missing);
    if (known < long && !isWhole(missing) && long <= span.cap && steady) return { known, missing, long, tidy: false };
  }
  if (stated.length) {
    const t = ctx.rng.pick(stated);
    return { known: t.a, missing: t.b, long: t.c, tidy: true };
  }
  return { known: 4 * span.step, missing: Math.sqrt(84) * span.step, long: 10 * span.step, tidy: false };
}

function missingLeg({ ctx, c, w }: Kit, frame: LegFrame, t: LegCase, unit: UnitId): Draft {
  const areaUnit = squareOf(unit);
  const long = quantity("long", { ladder: "length of the ladder", ramp: "length of the ramp", tent: "length of the guy rope", mast: "length of the stay cable" }[frame], t.long, unit);
  const known = quantity("known", { ladder: "distance of the foot from the wall", ramp: "height the ramp climbs", tent: "distance of the peg from the pole", mast: "distance from the mast to the cable's anchor" }[frame], t.known, unit);
  const gap = quantity("gap", "difference of the squares", clean(t.long ** 2 - t.known ** 2), areaUnit, "between");
  const missing = quantity("missing", { ladder: "height reached up the wall", ramp: "distance along the ground", tent: "height of the pole", mast: "height of the mast" }[frame], t.missing, unit, "asked");
  const weight = quantity("weight", { ladder: "mass of the ladder", ramp: "mass of the trolley", tent: "mass of the tent", mast: "mass of the flag" }[frame], between(ctx.rng, 4, 30), "kg", "distractor");
  const story: Record<LegFrame, ReturnType<typeof para>[]> = {
    ladder: [
      para`${c.local.name}, ${c.local.role}, has a ladder ${given(long)} long, which weighs ${given(weight)}. It must be set up with its foot ${given(known)} from a wall on level ground, for safety.`,
      para`The ladder leans ${key("against the wall")}, and its top touches it.`,
    ],
    ramp: [
      para`A ramp at ${w.places[0]} lets a trolley weighing ${given(weight)} roll up to a loading bay ${given(known)} higher than the ground. The sloping surface of the ramp is ${given(long)} long.`,
      para`The bay is above the ground and the ramp ${key("starts on the ground")}: the ramp, the ground and the bay's wall make a right angle.`,
    ],
    tent: [
      para`${c.friend.run} pitches ${article(c.thing.name)}-shaped tent beside ${w.places[2]}, holding it up with a pole. The tent weighs ${given(weight)}.`,
      para`A rope ${given(long)} long runs from the top of the upright pole to a peg in the flat ground, ${given(known)} from the foot of the pole, and the rope is ${key("pulled tight")}.`,
    ],
    mast: [
      para`A ship's mast at ${w.places[0]} stands straight on the deck. A stay cable ${given(long)} long runs from the top of the mast to a ring on the deck, ${given(known)} from the foot of the mast. A flag weighing ${given(weight)} flies from it.`,
      para`The cable is ${key("pulled tight")}, and the deck is level.`,
    ],
  };
  const rounding = t.tidy ? "" : `, ${ROUND_TO}`;
  const question: Record<LegFrame, ReturnType<typeof para>> = {
    ladder: para`How ${asked("high")} up the wall does the ladder reach${rounding}?`,
    ramp: para`How far ${asked("along the ground")} does the ramp run${rounding}?`,
    tent: para`How ${asked("tall")} is the pole${rounding}?`,
    mast: para`How ${asked("tall")} is the mast${rounding}?`,
  };
  const diagramLegs = ctx.rng.float() < 0.5;
  return finish({
    tidy: t.tidy,
    story: story[frame],
    question: question[frame],
    quantities: [long, known, weight, gap, missing],
    asked: missing,
    equations: [
      equation("long side² = known side² + missing side²", ["long", "known", "missing"], (v) => v.long ** 2 - v.known ** 2 - v.missing ** 2),
      equation("difference = long side² − known side²", ["gap", "long", "known"], (v) => v.gap - (v.long ** 2 - v.known ** 2)),
    ],
    relations: relations("missing side² = long side² − known side²", ["missing side² = long side² + known side²", "The long side is the biggest, so a short side is what's left when you take a square away."], ["missing side = long side − known side", "Lengths can't be subtracted like that in a right triangle: square them first."]),
    steps: [
      step("The long side's square is the two short squares added, so take the known square away.", `${t.long}^2 − ${t.known}^2`, gap.value, areaUnit, "gap"),
      step("The missing side is the square root.", `√${gap.value}`, t.missing, unit, "missing"),
    ],
    idea: "When the long side is known, a short side is found by subtracting: its square is the long square minus the other short square.",
    hints: ["Which of the given lengths is the long side, opposite the right angle?", "The long side's square is the sum of the other two squares. Which one is missing?", "Subtract, then take the square root."],
    mistakes: sensibleMistakes(
      t.missing,
      [
        mistake(t.long - t.known, "That subtracts the lengths. Square first, subtract, then take the square root.", 0),
        mistake(gap.value, "That's the squares subtracted: you still need the square root to get a length.", 1),
        mistake(Math.sqrt(t.long ** 2 + t.known ** 2), "That adds the squares, which is how you find the long side. Here the long side is already known, so subtract.", 0),
      ].filter((m) => Math.abs(m.value - t.missing) > 0.03 * t.missing),
    ),
    keyWords: ["against the wall", "pulled tight", "starts on the ground"],
    scene: {
      groups: [],
      props: propOf({ ladder: "ladder-wall", ramp: "ramp", tent: "tent-rope", mast: "mast-rope" }[frame] as PropKind, long, true),
      caption: `A right triangle with a long side of ${describe(t.long, unit)}`,
      people: c.people,
    },
    diagram: {
      kind: "triangle",
      a: diagramLegs ? t.known : t.missing,
      b: diagramLegs ? t.missing : t.known,
      c: t.long,
      unit,
      labels: diagramLegs ? { a: quantityText(known), b: "?", c: quantityText(long) } : { a: "?", b: quantityText(known), c: quantityText(long) },
      refs: diagramLegs ? { a: "known", b: "missing", c: "long" } : { a: "missing", b: "known", c: "long" },
      right: true,
    },
  });
}

/* ---------- Across, then how long it takes ---------- */

type TimeFrame = "field" | "hall" | "slope" | "lake";

type Journey = { span: Span; speed: number[]; unit: UnitId };

const JOURNEYS: Record<TimeFrame, Journey> = {
  field: { span: { step: 10, from: 3, to: 12, cap: 200 }, speed: [1, 2, 4, 5], unit: "m" },
  hall: { span: { step: 1, from: 3, to: 12, cap: 17 }, speed: [1, 2], unit: "m" },
  slope: { span: { step: 1, from: 2, to: 8, cap: 10 }, speed: [1, 2, 3, 4], unit: "m" },
  lake: { span: { step: 10, from: 3, to: 12, cap: 200 }, speed: [2, 4, 5], unit: "m" },
};

const diagonalTime: Generator = {
  id: "middle.pyth.diagonal-time",
  level: "middle",
  topic: TOPIC,
  title: "Straight across, how long",
  frames: ["field", "hall", "slope", "lake"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const journey = JOURNEYS[frame as TimeFrame];
    const t = rightTriangle(ctx, journey.span, tidyOrNot(ctx));
    const speeds = journey.speed.filter((s) => t.tidy && isWhole(t.c / s));
    const pool = speeds.length ? speeds : journey.speed.filter((s) => t.c / s >= 5);
    const speed = ctx.rng.pick(pool.length ? pool : [1]);
    return crossingTime(kit, frame as TimeFrame, t, speed);
  },
};

function crossingTime({ ctx, c, w }: Kit, frame: TimeFrame, t: Triangle, speed: number): Draft {
  const unit = JOURNEYS[frame].unit;
  const legA = quantity("legA", { field: "width of the field", hall: "width of the hall", slope: "drop of the hill", lake: "width of the lake" }[frame], t.a, unit);
  const legB = quantity("legB", { field: "length of the field", hall: "length of the hall", slope: "distance along the ground", lake: "length of the lake" }[frame], t.b, unit);
  const pace = quantity("pace", { field: "walking speed", hall: "walking speed", slope: "speed of the sled", lake: "speed of the boat" }[frame], speed, "ms");
  const sumSquares = quantity("sumSquares", "sum of the squares of the short sides", clean(t.a ** 2 + t.b ** 2), "m2", "between");
  const route = quantity("route", { field: "length of the diagonal path", hall: "length of the diagonal", slope: "length of the run", lake: "length of the crossing" }[frame], t.c, unit, "between");
  const time = quantity("time", "time taken", clean(t.c / speed), "s", "asked");
  const ceiling = quantity("ceiling", "height of the ceiling", between(ctx.rng, 3, 8), "m", "distractor");
  const story: Record<TimeFrame, ReturnType<typeof para>[]> = {
    field: [
      para`${c.friend.run} has to cross a rectangular field ${given(legA)} wide and ${given(legB)} long, ${key("corner to corner")}.`,
      para`${c.friend.They} ${c.friend.does("walk")} the whole way in a straight line at ${given(pace)}.`,
    ],
    hall: [
      para`The hall ${w.at} is a rectangle, ${given(legA)} wide and ${given(legB)} long, with a ceiling ${given(ceiling)} high.`,
      para`${c.local.name}, ${c.local.role}, ${c.local.does("walk", true)} ${key("corner to corner")} in a straight line at ${given(pace)}.`,
    ],
    slope: [
      para`A toboggan run starts on a hill above ${w.places[0]}. It drops ${given(legA)} over a flat distance of ${given(legB)} along the ground, and it is one straight slope.`,
      para`${c.friend.run} sends a sled loaded with ${c.thing.plural} ${key("down the slope")} at a steady ${given(pace)}.`,
    ],
    lake: [
      para`A rectangular lake is ${given(legA)} wide and ${given(legB)} long. ${c.local.name}, ${c.local.role}, sets off in a boat from one corner to the ${key("opposite corner")}.`,
      para`The boat goes in a straight line at ${given(pace)}.`,
    ],
  };
  const rounding = t.tidy ? "" : `, ${ROUND_TO}`;
  const showCeiling = frame === "hall";
  return finish({
    tidy: t.tidy,
    story: story[frame],
    question: para`How many ${asked("seconds")} does it take${rounding}?`,
    quantities: [legA, legB, ...(showCeiling ? [ceiling] : []), pace, sumSquares, route, time],
    asked: time,
    equations: [
      equation("sum of squares = a² + b²", ["sumSquares", "legA", "legB"], (v) => v.sumSquares - v.legA ** 2 - v.legB ** 2),
      equation("route² = sum of squares", ["route", "sumSquares"], (v) => v.route ** 2 - v.sumSquares),
      equation("distance = speed × time", ["route", "pace", "time"], (v) => v.route - v.pace * v.time),
    ],
    relations: relations("time = √(a² + b²) ÷ speed", ["time = (a + b) ÷ speed", "That's the time to go along both sides, not straight across."], ["time = (a² + b²) ÷ speed", "The squares need a square root first, to get back to a length."]),
    steps: [
      step("Square the two sides and add.", `${t.a}^2 + ${t.b}^2`, sumSquares.value, "m2", "sumSquares"),
      step("The straight route is the square root.", `√${sumSquares.value}`, t.c, unit, "route"),
      step(`At ${speed} m/s, time is distance divided by speed.`, `${surd(t.c)} ÷ ${speed}`, time.value, "s", "time"),
    ],
    idea: "First find how far it is straight across with Pythagoras, then use time = distance ÷ speed.",
    hints: ["The trip is a straight line across a rectangle. What shape do the sides and that line make?", "Find that straight distance first. What else do you need to get a time?", "Time is distance divided by speed."],
    mistakes: sensibleMistakes(time.value, [
      mistake(clean(t.c), "That's the distance in metres. The question asks for the time, so divide by the speed.", 2),
      mistake(clean((t.a + t.b) / speed), "That's the time along the two sides. Straight across is shorter, so find the diagonal.", 0),
      mistake(clean(sumSquares.value / speed), "That divides the squares by the speed. Take the square root first to get a distance.", 1),
      mistake(clean(t.c * speed), "That multiplies by the speed. Time is distance divided by speed.", 2),
    ]),
    keyWords: ["corner to corner", "straight line", "down the slope", "opposite corner"],
    scene: {
      groups: [],
      props: propOf({ field: "field-paths", hall: "room-floor", slope: "toboggan-slope", lake: "lake-shore" }[frame] as PropKind, legA),
      caption: `A diagonal of ${describe(t.c, unit)} at ${speed} m/s`,
      people: c.people,
    },
    diagram: { kind: "triangle", a: t.a, b: t.b, c: t.c, unit, labels: { a: quantityText(legA), b: quantityText(legB), c: "?" }, refs: { a: "legA", b: "legB", c: "route" }, right: true },
  });
}

/* ---------- How much shorter the shortcut is ---------- */

type ShortcutFrame = "park" | "school" | "quay" | "garden";

const shortcut: Generator = {
  id: "middle.pyth.shortcut",
  level: "middle",
  topic: TOPIC,
  title: "The shortcut",
  frames: ["park", "school", "quay", "garden"],
  frameWorlds: { quay: ["harbour"] },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const span: Span = frame === "garden" ? { step: 1, from: 3, to: 12, cap: 17 } : { step: 10, from: 3, to: 12, cap: 200 };
    const t = rightTriangle(ctx, span, tidyOrNot(ctx));
    return howMuchShorter(kit, frame as ShortcutFrame, t);
  },
};

function howMuchShorter({ c, w }: Kit, frame: ShortcutFrame, t: Triangle): Draft {
  const unit: UnitId = "m";
  const legA = quantity("legA", { park: "path along the top of the park", school: "length of the school field", quay: "length of the harbour wall", garden: "length of the garden" }[frame], t.a, unit);
  const legB = quantity("legB", { park: "path down the side of the park", school: "width of the school field", quay: "length of the quay", garden: "width of the garden" }[frame], t.b, unit);
  const sumSquares = quantity("sumSquares", "sum of the squares of the two paths", clean(t.a ** 2 + t.b ** 2), "m2", "between");
  const across = quantity("across", "length of the shortcut", t.c, unit, "between");
  const saved = quantity("saved", "distance saved by the shortcut", clean(t.a + t.b - t.c), unit, "asked");
  const story: Record<ShortcutFrame, ReturnType<typeof para>[]> = {
    park: [
      para`A park is rectangular. A path runs ${given(legA)} along the top and another ${given(legB)} down the side, meeting at a right angle.`,
      para`${c.friend.run} usually ${c.friend.does("follow", true)} both paths from the start to the far corner, but today ${c.friend.they} ${c.friend.does("take")} the ${key("shortcut")} straight over the grass.`,
    ],
    school: [
      para`The school field ${w.at} is ${given(legA)} long and ${given(legB)} wide, with a right angle at every corner.`,
      para`${c.local.name}, ${c.local.role}, normally walks ${key("along two sides")} of the field to reach the opposite corner, but today ${c.local.they} ${c.local.does("cut")} ${key("diagonally")} across it.`,
    ],
    quay: [
      para`At the harbour, the quay wall runs ${given(legA)} to the lighthouse, then turns a right angle and runs another ${given(legB)} to the boatyard.`,
      para`${c.friend.run} could walk both sides, but a rope is ${key("pulled straight")} from the first corner to the boatyard, and ${article(c.thing.name)} will slide along it.`,
    ],
    garden: [
      para`${c.friend.run}'s garden is a rectangle ${given(legA)} long and ${given(legB)} wide. The path runs along the edge of the garden and ${key("round the corner")}.`,
      para`A new path will be dug ${key("straight across")} the lawn, from the gate at one corner to the shed at the opposite corner.`,
    ],
  };
  const rounding = t.tidy ? "" : `, ${ROUND_TO}`;
  return finish({
    tidy: t.tidy,
    story: story[frame],
    question: para`How much ${asked("shorter")} is the straight way than going along the two sides${rounding}?`,
    quantities: [legA, legB, sumSquares, across, saved],
    asked: saved,
    equations: [
      equation("sum of squares = a² + b²", ["sumSquares", "legA", "legB"], (v) => v.sumSquares - v.legA ** 2 - v.legB ** 2),
      equation("shortcut² = sum of squares", ["across", "sumSquares"], (v) => v.across ** 2 - v.sumSquares),
      equation("saved = a + b − shortcut", ["saved", "legA", "legB", "across"], (v) => v.saved - (v.legA + v.legB - v.across)),
    ],
    relations: relations("saved = (a + b) − √(a² + b²)", ["saved = √(a² + b²)", "That's how long the shortcut is, not how much it saves."], ["saved = (a + b) − (a² + b²)", "A length can't be subtracted from an area. Take the square root first."]),
    steps: [
      step("Square the two sides and add.", `${t.a}^2 + ${t.b}^2`, sumSquares.value, "m2", "sumSquares"),
      step("The shortcut is the square root.", `√${sumSquares.value}`, t.c, unit, "across"),
      step("Along the two sides minus straight across.", `${t.a} + ${t.b} − ${surd(t.c)}`, saved.value, unit, "saved"),
    ],
    idea: "Find the straight route with Pythagoras, then compare it with the two sides added.",
    hints: ["Two routes: along both sides, or straight. Which is longer, and by how much?", "You know the two sides, but not the straight one yet. Find it first.", "Subtract the shortcut from the total of the two sides."],
    mistakes: sensibleMistakes(saved.value, [
      mistake(t.c, "That's the length of the shortcut. The question is how much shorter it is than going along the sides.", 2),
      mistake(t.a + t.b, "That's the long way round. Take the shortcut away to see what it saves.", 2),
      mistake(Math.abs(t.a - t.b), "That's the difference between the two sides, not between the routes.", 2),
    ]),
    keyWords: ["shortcut", "diagonally", "straight across", "pulled straight"],
    scene: {
      groups: [],
      props: propOf({ park: "park-paths", school: "field-paths", quay: "lake-shore", garden: "garden-bed" }[frame] as PropKind, legA),
      caption: `${t.a} m and ${t.b} m at a right angle`,
      people: c.people,
    },
    diagram: { kind: "triangle", a: t.a, b: t.b, c: t.c, unit, labels: { a: quantityText(legA), b: quantityText(legB), c: "?" }, refs: { a: "legA", b: "legB", c: "across" }, right: true },
  });
}

export const PYTHAGORAS: Generator[] = [hypotenuse, shortSide, diagonalTime, shortcut];
