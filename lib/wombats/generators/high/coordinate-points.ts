import type { Rng } from "../../../kit/rng";
import { asked, between, castFor, equation, given, key, mistake, para, plainText, quantity, relations, type Cast } from "../../author";
import type { Draft, Generator, MakeContext, Paragraph, Prop, Quantity, Run } from "../../types";
import type { UnitId } from "../../units";
import { article, capitalise } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { axes, lengthAnswer, onRoundingEdge, windowAround } from "./coordinate-kit";
import { plausibleMistakes, reads, worked } from "./linear-simultaneous";

/*
 * Two points on a plan: the length of the straight path between them, the
 * spot halfway along it, and (for a ramp or a road, where the plan is a side
 * view) how steep it is. Coordinates sit on a short list of values (halves,
 * fives) so every square and every quotient prints exactly.
 */

const TOPIC = "coordinate-geometry";

const KEY_WORDS = ["straight path", "straight line", "halfway", "ramp", "road", "grid", "metres", "kilometres"];

type Frame = "orchard" | "buoys" | "drone" | "ramp" | "road";
type Mode = "length" | "midX" | "midY" | "half" | "gradient" | "percent";
type Corners = { x1: number; y1: number; x2: number; y2: number };

/** The four coordinate quantities of a story, in the order its text names them. */
type Readings = { x1: Quantity; y1: Quantity; x2: Quantity; y2: Quantity };

type Kit = { ctx: MakeContext; c: Cast; at: string; q: Readings; unit: UnitId };

/** What one frame's story needs: the paragraphs, the question for each mode, and the one aside. */
type Told = { story: Paragraph[]; question: (mode: Mode) => Paragraph; aside: Quantity };

type Site = {
  worlds: WorldId[];
  unit: UnitId;
  modes: Mode[];
  prop: Prop["kind"];
  caption: string;
  axisLabels: [x: string, y: string];
  /** How the walk names a reading: "distance east of tree A". */
  label: (axis: "x" | "y", end: 1 | 2) => string;
  corners: (rng: Rng) => Corners;
  tell: (kit: Kit, mode: Mode) => Told;
};

/* ---------- Drawing the corners ---------- */

const halves = (rng: Rng, lo: number, hi: number) => between(rng, lo * 2, hi * 2) / 2;
const fives = (rng: Rng, lo: number, hi: number) => 5 * between(rng, lo / 5, hi / 5);

/** Two values at least `gap` apart, in either order, so the differences are never zero and the subtraction can go either way. */
function apart(rng: Rng, draw: () => number, gap: number): [number, number] {
  const first = draw();
  let second = draw();
  for (let tries = 0; Math.abs(second - first) < gap && tries < 50; tries++) second = draw();
  return Math.abs(second - first) < gap ? [first, first + gap] : [first, second];
}

const cornersFrom = ([x1, x2]: [number, number], [y1, y2]: [number, number]): Corners => ({ x1, y1, x2, y2 });

/** A ramp or road climbs from its foot: x1, y1 then the run and the rise on top. */
const climb = (x1: number, y1: number, run: number, rise: number): Corners => ({ x1, y1, x2: x1 + run, y2: y1 + rise });

/* ---------- Story fragments ---------- */

const pointRuns = (name: string, x: Quantity, y: Quantity): Run[] => [`${name} (`, given(x, reads(x.value)), ", ", given(y, reads(y.value)), ")"];

const TREES = ["apple", "plum", "pear", "cherry", "fig", "lemon", "walnut"];

const ORCHARD_PLACE: Partial<Record<WorldId, { noun: string; trees: string }>> = {
  farm: { noun: "the orchard", trees: "fruit trees" },
  school: { noun: "the school orchard", trees: "fruit trees" },
  hospital: { noun: "the hospital garden", trees: "trees" },
  rainforest: { noun: "a clearing by the river", trees: "trees" },
};

function orchardTold(k: Kit, mode: Mode): Told {
  const { ctx, c, q } = k;
  const place = ORCHARD_PLACE[ctx.world] ?? { noun: "the garden", trees: "trees" };
  const [first, second] = ctx.rng.shuffle(TREES);
  const tall = quantity("tall", `height of the ${second} tree`, between(ctx.rng, 25, 90) / 10, "m", "distractor");
  const wide = quantity("wide", "width of the path", between(ctx.rng, 6, 20) / 10, "m", "distractor");
  const aside = ctx.rng.float() < 0.5 ? tall : wide;
  const asideLine = aside === tall ? para`The ${second} tree is ${given(tall)} tall.` : para`The path will be ${given(wide)} wide.`;
  const task: Partial<Record<Mode, Paragraph>> = {
    length: para`A ${key("straight path")} is to be laid from one tree to the other.`,
    midX: para`A bench is to stand exactly ${key("halfway")} along the straight path between the trees.`,
    midY: para`A bench is to stand exactly ${key("halfway")} along the straight path between the trees.`,
    half: para`A ${key("straight path")} joins the trees, with a bench exactly ${key("halfway")} along it.`,
  };
  return {
    story: [
      para`${k.at}, ${c.friend.run} is drawing a plan of ${place.noun} on squared paper. Distances on the plan are in ${key("metres")}: x is how far east and y is how far north of the south-west corner.`,
      para`${capitalise(article(`${first} tree`))} stands at ${pointRuns("A", q.x1, q.y1)} and ${article(`${second} tree`)} at ${pointRuns("B", q.x2, q.y2)}.`,
      task[mode] ?? [],
      asideLine,
    ],
    question: (m) => orchardQuestion(m, c),
    aside,
  };
}

function orchardQuestion(mode: Mode, c: Cast): Paragraph {
  switch (mode) {
    case "length":
      return para`How long is the ${asked("path")} from tree A to tree B, in metres, to 1 decimal place?`;
    case "midX":
      return para`How many metres ${asked("east")} of the south-west corner should the bench stand?`;
    case "midY":
      return para`How many metres ${asked("north")} of the south-west corner should the bench stand?`;
    default:
      return para`How far must ${c.friend.run} ${asked("walk")} from tree A to reach the bench, in metres, to 1 decimal place?`;
  }
}

function buoysTold(k: Kit, mode: Mode): Told {
  const { ctx, c, q } = k;
  const flash = quantity("flash", "seconds between flashes of the red buoy", between(ctx.rng, 3, 12), "s", "distractor");
  const task: Partial<Record<Mode, Paragraph>> = {
    length: para`A patrol boat sails the ${key("straight line")} between the two buoys.`,
    midX: para`A rescue boat is to wait exactly ${key("halfway")} between the two buoys.`,
    midY: para`A rescue boat is to wait exactly ${key("halfway")} between the two buoys.`,
    half: para`A patrol boat sails the ${key("straight line")} from the red buoy to the green one and stops for a check exactly ${key("halfway")}.`,
  };
  return {
    story: [
      para`${k.at}, ${c.friend.run} is plotting two buoys on a chart. The chart is in ${key("kilometres")}: x is how far east and y is how far north of the lighthouse.`,
      para`The red buoy is at ${pointRuns("R", q.x1, q.y1)} and the green buoy at ${pointRuns("G", q.x2, q.y2)}.`,
      task[mode] ?? [],
      para`The red buoy's light flashes once every ${given(flash)}.`,
    ],
    question: (m) => {
      if (m === "length") return para`How far does the patrol boat ${asked("sail")}, in kilometres, to 1 decimal place?`;
      if (m === "midX") return para`How many kilometres ${asked("east")} of the lighthouse should the rescue boat wait?`;
      if (m === "midY") return para`How many kilometres ${asked("north")} of the lighthouse should the rescue boat wait?`;
      return para`How many kilometres has the patrol boat ${asked("sailed")} when it stops for the check, to 1 decimal place?`;
    },
    aside: flash,
  };
}

const FIELDS: Partial<Record<WorldId, string>> = {
  farm: "a field",
  football: "the club's training ground",
  construction: "the open field beside the site",
  school: "the school field",
};

function droneTold(k: Kit, mode: Mode): Told {
  const { ctx, c, q } = k;
  const speed = quantity("speed", "speed of the drone", between(ctx.rng, 6, 18), "ms", "distractor");
  const task: Partial<Record<Mode, Paragraph>> = {
    length: para`It flies in a ${key("straight line")} at a steady height.`,
    midX: para`It flies in a ${key("straight line")}, and a charging pad is to go exactly ${key("halfway")} between the two spots.`,
    midY: para`It flies in a ${key("straight line")}, and a charging pad is to go exactly ${key("halfway")} between the two spots.`,
    half: para`It flies in a ${key("straight line")}, and a camera on the ground records it as it passes exactly ${key("halfway")}.`,
  };
  return {
    story: [
      para`${k.at}, ${c.friend.run} flies a drone over ${FIELDS[ctx.world] ?? "a field"}. On the ${key("grid")} map of the field, x is metres east and y is metres north of the south-west corner.`,
      para`The drone takes off at ${pointRuns("S", q.x1, q.y1)} and lands at ${pointRuns("L", q.x2, q.y2)}.`,
      task[mode] ?? [],
      para`The drone flies at ${given(speed)}.`,
    ],
    question: (m) => {
      if (m === "length") return para`How long is the drone's ${asked("path")} across the ground, in metres, to 1 decimal place?`;
      if (m === "midX") return para`How many metres ${asked("east")} of the south-west corner should the charging pad go?`;
      if (m === "midY") return para`How many metres ${asked("north")} of the south-west corner should the charging pad go?`;
      return para`How far has the drone ${asked("flown")} when it passes the camera, in metres, to 1 decimal place?`;
    },
    aside: speed,
  };
}

const RAMPS: Partial<Record<WorldId, string>> = {
  bakery: "the delivery ramp at the back door",
  market: "the ramp up to the stall platform",
  garage: "the ramp into the workshop",
  hospital: "the wheelchair ramp at the front entrance",
  construction: "the ramp up to the site cabin",
  circus: "the ramp up to the caravan door",
  school: "the ramp up to the library door",
  "music-hall": "the ramp up to the stage door",
};

function rampTold(k: Kit): Told {
  const { ctx, c, q } = k;
  const width = quantity("width", "width of the ramp", between(ctx.rng, 8, 20) / 10, "m", "distractor");
  return {
    story: [
      para`${k.at}, ${c.friend.run} is measuring ${RAMPS[ctx.world] ?? "the ramp"}. A side-on plan of the ${key("ramp")} is drawn in metres: x runs along the ground and y goes up from the level ground.`,
      para`The foot of the ramp is at ${pointRuns("F", q.x1, q.y1)} and the top is at ${pointRuns("T", q.x2, q.y2)}.`,
      para`The ramp is ${given(width)} wide.`,
    ],
    question: (m) => {
      if (m === "gradient") return para`What is the ${asked("gradient")} of the ramp, as a rise over a run, to 3 decimal places?`;
      if (m === "percent") return para`How steep is the ramp as a ${asked("percentage")}, to 1 decimal place?`;
      if (m === "midY") return para`A support post is to stand exactly halfway along the ramp. How ${asked("high")} above the level ground should its top be, in metres?`;
      return para`How long is the sloping ${asked("surface")} of the ramp, in metres, to 1 decimal place?`;
    },
    aside: width,
  };
}

function roadTold(k: Kit): Told {
  const { ctx, c, q } = k;
  const limit = quantity("limit", "speed limit on the road", 10 * between(ctx.rng, 3, 8), "kmh", "distractor");
  return {
    story: [
      para`${k.at}, ${c.friend.run} is studying a plan of a straight stretch of ${key("road")} up a hillside. Distances are in metres: x is how far along the ground and y is the height above sea level.`,
      para`The road passes the marker ${pointRuns("M", q.x1, q.y1)} and then the marker ${pointRuns("N", q.x2, q.y2)}.`,
      para`The speed limit on the road is ${given(limit)}.`,
    ],
    question: (m) => {
      if (m === "gradient") return para`What is the ${asked("gradient")} of the road between the markers, as a rise over a run, to 3 decimal places?`;
      if (m === "percent") return para`How steep is the road between the markers as a ${asked("percentage")}, to 1 decimal place?`;
      if (m === "midY") return para`A passing place is to be built exactly halfway between the markers. How many metres ${asked("above")} sea level will it be?`;
      return para`How long is the ${asked("road")} between the markers, in metres, to 1 decimal place?`;
    },
    aside: limit,
  };
}

const MAP_LABEL = (things: [string, string], ways: [string, string]) => (axis: "x" | "y", end: 1 | 2) => `${axis === "x" ? ways[0] : ways[1]} ${things[end - 1]}`;

const SITES: Record<Frame, Site> = {
  orchard: {
    worlds: ["farm", "school", "hospital", "rainforest"],
    unit: "m",
    modes: ["length", "midX", "midY", "half"],
    prop: "park-paths",
    caption: "Two trees and a straight path",
    axisLabels: ["east (m)", "north (m)"],
    label: MAP_LABEL(["tree A", "tree B"], ["distance east of", "distance north of"]),
    corners: (rng) => cornersFrom(apart(rng, () => halves(rng, 2, 30), 3), apart(rng, () => halves(rng, 2, 24), 3)),
    tell: orchardTold,
  },
  buoys: {
    worlds: ["harbour"],
    unit: "km",
    modes: ["length", "midX", "midY", "half"],
    prop: "quay-wall",
    caption: "Two buoys on a chart",
    axisLabels: ["east (km)", "north (km)"],
    label: MAP_LABEL(["the red buoy", "the green buoy"], ["distance east of the lighthouse to", "distance north of the lighthouse to"]),
    corners: (rng) => cornersFrom(apart(rng, () => halves(rng, 1, 12), 1.5), apart(rng, () => halves(rng, 1, 9), 1.5)),
    tell: buoysTold,
  },
  drone: {
    worlds: ["farm", "football", "construction", "school"],
    unit: "m",
    modes: ["length", "midX", "midY", "half"],
    prop: "field-paths",
    caption: "A drone's straight flight over the grid",
    axisLabels: ["east (m)", "north (m)"],
    label: MAP_LABEL(["the take-off spot", "the landing spot"], ["distance east of the corner to", "distance north of the corner to"]),
    corners: (rng) => cornersFrom(apart(rng, () => fives(rng, 10, 250), 20), apart(rng, () => fives(rng, 10, 180), 20)),
    tell: droneTold,
  },
  ramp: {
    worlds: ["bakery", "market", "garage", "hospital", "construction", "circus", "school", "music-hall"],
    unit: "m",
    modes: ["gradient", "percent", "midY", "length"],
    prop: "ramp",
    caption: "A ramp from the foot to the top",
    axisLabels: ["along (m)", "height (m)"],
    label: MAP_LABEL(["the foot of the ramp", "the top of the ramp"], ["distance along the ground to", "height above the ground at"]),
    corners: (rng) => {
      const run = between(rng, 4, 18);
      const steepness = between(rng, 6, 18) / 100;
      return climb(halves(rng, 1, 4), between(rng, 1, 3) / 10, run, Math.max(0.3, Math.round(run * steepness * 10) / 10));
    },
    tell: rampTold,
  },
  road: {
    worlds: ["construction", "rainforest", "farm", "harbour"],
    unit: "m",
    modes: ["gradient", "percent", "midY", "length"],
    prop: "signpost",
    caption: "A road climbing between two markers",
    axisLabels: ["along (m)", "height (m)"],
    label: MAP_LABEL(["marker M", "marker N"], ["distance along the ground to", "height above sea level at"]),
    corners: (rng) => {
      const run = 50 * between(rng, 6, 40);
      const steepness = between(rng, 3, 11) / 100;
      return climb(50 * between(rng, 2, 18), 5 * between(rng, 4, 60), run, 5 * Math.max(1, Math.round((run * steepness) / 5)));
    },
    tell: roadTold,
  },
};

/* ---------- The working, mode by mode ---------- */

type Built = Pick<Draft, "quantities" | "asked" | "equations" | "relations" | "steps" | "idea" | "hints" | "mistakes" | "answer">;

function lengthBuilt(k: Kit, corners: Corners, aside: Quantity, mode: "length" | "half"): Built {
  const { x1, y1, x2, y2 } = corners;
  const { q, unit } = k;
  const [dx, dy] = [x2 - x1, y2 - y1];
  const squares = dx * dx + dy * dy;
  const whole = Math.sqrt(squares);
  const half = mode === "half";
  const sq = quantity("sq", "the two differences squared and added", squares, "ratio", "between");
  const path = quantity("d", "length of the straight path", whole, unit, half ? "between" : "asked");
  const target = half ? quantity("half", "distance to the halfway point", whole / 2, unit, "asked") : path;
  const [a, b, c, d] = [reads(x1), reads(y1), reads(x2), reads(y2)];
  const sqText = reads(squares);
  const wholeText = reads(whole);
  const steps = [
    worked(
      "The straight line between the points is the longest side of a right-angled triangle whose other two sides are the differences in x and in y. Square each difference and add.",
      "d² = (x₂ − x₁)² + (y₂ − y₁)²",
      `(${c} − ${a})^2 + (${d} − ${b})^2`,
      squares,
      "ratio",
      "sq",
      [
        [`(${c} − ${a}) + (${d} − ${b})`, "That adds the differences without squaring them."],
        [`(${c} − ${a})^2 − (${d} − ${b})^2`, "The two squares are added, not subtracted."],
        [`(${c} + ${a})^2 + (${d} + ${b})^2`, "The sides of the triangle are the differences between the readings, not their sums."],
      ],
    ),
    worked("Take the square root, because the sum so far is d², not d.", "d = √(d²)", `√${sqText}`, whole, unit, "d", [
      [`${sqText} ÷ 2`, "That halves d². A square root undoes a square."],
      [`${sqText}`, "That stops at d². The length is its square root."],
    ]),
  ];
  if (half) {
    steps.push(
      worked("The halfway point is halfway along the path, so halve the length.", "halfway distance = d ÷ 2", `${wholeText} ÷ 2`, whole / 2, unit, "half", [
        [`${wholeText} × 2`, "Halfway means half of the length, so divide by 2."],
        [`√(${sqText} ÷ 2)`, "Halving d² before the root does not halve d."],
      ]),
    );
  }
  const runPlusRise = Math.abs(dx) + Math.abs(dy);
  const lengthMistakes = [
    mistake(squares, "That is d², the length squared. Take its square root.", 1),
    mistake(runPlusRise, "That goes across and then up. The straight line is shorter, so use Pythagoras.", 0),
    mistake(Math.sqrt(runPlusRise), "That adds the differences before squaring. Square each one first, then add.", 0),
    mistake(Math.hypot(x2, y2), "That squares the readings themselves. The sides of the triangle are the differences between the readings.", 0),
    mistake(Math.abs(dx), "That is only the difference in x. The difference in y counts too.", 0),
  ];
  const halfMistakes = [
    mistake(whole, "That is the whole length. Halfway is half of it.", 2),
    mistake(squares / 2, "That halves d² and never takes the root.", 1),
    mistake(Math.sqrt(squares / 2), "Halving d² gives d ÷ √2, not d ÷ 2. Find d first, then halve it.", 2),
    mistake(runPlusRise / 2, "That halves the across-and-up route. The straight line is shorter.", 2),
  ];
  const answerValue = half ? whole / 2 : whole;
  const sharedHints = ["Draw the right-angled triangle that has the line between the points as its longest side.", "What are the other two sides of it? Subtract the readings to find out.", "Pythagoras gives the longest side."];
  const equations = [
    equation("d² = (x₂ − x₁)² + (y₂ − y₁)², the two differences squared and added", ["sq", "x1", "x2", "y1", "y2"], (v) => v.sq - ((v.x2 - v.x1) ** 2 + (v.y2 - v.y1) ** 2)),
    equation("d × d = the sum of the squares", ["d", "sq"], (v) => v.d ** 2 - v.sq),
    ...(half ? [equation("halfway distance × 2 = d", ["half", "d"], (v) => 2 * v.half - v.d)] : []),
  ];
  return {
    quantities: [q.x1, q.y1, q.x2, q.y2, aside, sq, path, ...(half ? [target] : [])],
    asked: target,
    equations,
    relations: relations(
      "d² = (x₂ − x₁)² + (y₂ − y₁)²",
      ["d = (x₂ − x₁) + (y₂ − y₁)", "That is across and then up. The straight line cuts the corner, so it is shorter."],
      ["d = (x₂ − x₁)² + (y₂ − y₁)²", "That is d², not d. It still needs the square root."],
    ),
    steps,
    idea: half
      ? "The straight line between two points is the longest side of a right-angled triangle, so Pythagoras gives its length; the halfway point is half that far along."
      : "The straight line between two points is the longest side of a right-angled triangle whose other sides are the differences in x and in y, so Pythagoras gives its length.",
    hints: half ? [...sharedHints, "Halfway along a straight line is half the length."] : sharedHints,
    mistakes: plausibleMistakes(answerValue, half ? halfMistakes : lengthMistakes, 1),
    answer: lengthAnswer(answerValue, unit, { places: 1 }),
  };
}

function midpointBuilt(k: Kit, corners: Corners, aside: Quantity, axis: "x" | "y"): Built {
  const { q, unit } = k;
  const [first, second, otherFirst, otherSecond] = axis === "x" ? [corners.x1, corners.x2, corners.y1, corners.y2] : [corners.y1, corners.y2, corners.x1, corners.x2];
  const [qa, qb] = axis === "x" ? [q.x1, q.x2] : [q.y1, q.y2];
  const total = quantity("sum", `the two ${axis} readings added`, first + second, unit, "between");
  const middle = quantity("mid", `the ${axis} reading of the halfway point`, (first + second) / 2, unit, "asked");
  const [a, b] = [reads(first), reads(second)];
  const wrongAxis = (otherFirst + otherSecond) / 2;
  return {
    quantities: [q.x1, q.y1, q.x2, q.y2, aside, total, middle],
    asked: middle,
    equations: [
      equation(`the sum = ${axis}₁ + ${axis}₂`, ["sum", qa.id, qb.id], (v) => v.sum - (v[qa.id] + v[qb.id])),
      equation("the midpoint reading × 2 = the sum", ["mid", "sum"], (v) => 2 * v.mid - v.sum),
    ],
    relations: relations(
      `the midpoint's ${axis} = (${axis}₁ + ${axis}₂) ÷ 2`,
      [`the midpoint's ${axis} = (${axis}₂ − ${axis}₁) ÷ 2`, "That is half the gap between the points, which is how far the middle is from either end, not where it is on the plan."],
      [`the midpoint's ${axis} = ${axis}₁ + ${axis}₂`, "The middle is the average of the two readings, so the sum needs halving."],
    ),
    steps: [
      worked(`The middle is halfway between the two ${axis} readings, so start by adding them.`, `${axis}₁ + ${axis}₂`, `${a} + ${b}`, first + second, unit, "sum", [
        [`${b} − ${a}`, "That is the gap between the readings. The middle needs their sum."],
        [`${a} × ${b}`, "The readings are added, not multiplied."],
      ]),
      worked("Halve it to find the average, which is the reading halfway between.", `midpoint ${axis} = (${axis}₁ + ${axis}₂) ÷ 2`, `${reads(first + second)} ÷ 2`, (first + second) / 2, unit, "mid", [
        [`${reads(first + second)} ÷ 4`, "The average of two numbers divides by 2."],
        [`${reads(first + second)} × 2`, "Halving means dividing by 2."],
      ]),
    ],
    idea: "The point halfway between two points has the average of their x readings and the average of their y readings.",
    hints: [`Halfway between two numbers is their average.`, `Add the two ${axis} readings.`, "Then halve the total."],
    mistakes: plausibleMistakes(
      (first + second) / 2,
      [
        mistake(Math.abs(second - first) / 2, "That is half the gap between the points. The middle's reading is the average of the two readings.", 0),
        mistake(first + second, "That adds the readings but never halves them.", 1),
        mistake(wrongAxis, `That is the ${axis === "x" ? "y" : "x"} reading of the middle. The question asks for ${axis}.`, 0),
        mistake(Math.abs(second - first), "That is the whole gap between the readings, not where the middle is.", 0),
      ],
    ),
    answer: lengthAnswer((first + second) / 2, unit),
  };
}

function gradientBuilt(k: Kit, corners: Corners, aside: Quantity, mode: "gradient" | "percent"): Built {
  const { q } = k;
  const { x1, y1, x2, y2 } = corners;
  const [run, rise] = [x2 - x1, y2 - y1];
  const slope = rise / run;
  const percent = mode === "percent";
  const g = quantity("g", "gradient, rise over run", slope, "ratio", percent ? "between" : "asked");
  const pc = quantity("pc", "gradient as a percentage", slope * 100, "percent", "asked");
  const target = percent ? pc : g;
  const [a, b, c, d] = [reads(x1), reads(y1), reads(x2), reads(y2)];
  const slopeText = reads(slope);
  const slantLength = Math.hypot(run, rise);
  const steps = [
    worked("Gradient is how far the line rises for each unit it runs along. Take the rise (the change in y) over the run (the change in x).", "gradient = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁)", `(${d} − ${b}) ÷ (${c} − ${a})`, slope, "ratio", "g", [
      [`(${c} − ${a}) ÷ (${d} − ${b})`, "That is run over rise, upside down."],
      [`(${d} − ${b}) ÷ (${a} − ${c})`, "The two subtractions are taken in different orders, which turns the gradient the wrong way up the hill."],
      [`(${d} + ${b}) ÷ (${c} + ${a})`, "The rise and the run are differences, not sums."],
    ]),
    ...(percent
      ? [
          worked("A percentage gradient is the same rise over run, written out of a hundred.", "percentage = gradient × 100", `${slopeText} × 100`, slope * 100, "percent", "pc", [
            [`${slopeText} × 10`, "Out of a hundred means multiplying by 100."],
            [`${slopeText} ÷ 100`, "Percent means times 100, not divided."],
          ]),
        ]
      : []),
  ];
  const mistakes = [
    mistake(run / rise, "That is run over rise, upside down.", 0),
    mistake(-slope, "The subtractions were taken in different orders, which flips the sign.", 0),
    mistake(rise / slantLength, "That divides the rise by the sloping length. Gradient uses the run along the ground.", 0),
    mistake(y2 / run, "That divides the height at the top by the run. The rise is the change in height, y₂ − y₁.", 0),
    mistake(rise / x2, "The run is the change in x, x₂ − x₁, not x₂ alone.", 0),
  ];
  const percentMistakes = [
    mistake(slope, "That is the gradient before it is written as a percentage. Multiply by 100.", 1),
    mistake((run / rise) * 100, "That starts from run over rise, upside down.", 0),
    mistake(slope * 10, "A percentage is out of a hundred, so multiply by 100, not 10.", 1),
    mistake((rise / slantLength) * 100, "That divides by the sloping length. Gradient uses the run along the ground.", 0),
    mistake((y2 / run) * 100, "That divides the height at the top by the run. The rise is the change in height, y₂ − y₁.", 0),
    mistake((rise / x2) * 100, "The run is the change in x, x₂ − x₁, not x₂ alone.", 0),
  ];
  return {
    quantities: [q.x1, q.y1, q.x2, q.y2, aside, ...(percent ? [g] : []), target],
    asked: target,
    equations: [
      equation("gradient × run = rise", ["g", "x1", "x2", "y1", "y2"], (v) => v.g * (v.x2 - v.x1) - (v.y2 - v.y1)),
      ...(percent ? [equation("percentage = gradient × 100", ["pc", "g"], (v) => v.pc - 100 * v.g)] : []),
    ],
    relations: relations(
      percent ? "percentage gradient = (rise ÷ run) × 100" : "gradient = rise ÷ run = (y₂ − y₁) ÷ (x₂ − x₁)",
      ["gradient = run ÷ rise", "That is upside down: a steep line has a big rise for its run."],
      ["gradient = the rise + the run", "Gradient compares the rise with the run by dividing, not adding."],
    ),
    steps,
    idea: percent ? "A percentage gradient is rise over run multiplied by 100: how many units it rises for every hundred along." : "Gradient is rise over run: the change in y divided by the change in x.",
    hints: ["Which way is the run, and which is the rise?", "Subtract the first point's readings from the second's, y over x.", percent ? "Write the gradient first, then turn it into a percentage." : "Keep both subtractions in the same order."],
    mistakes: plausibleMistakes(target.value, percent ? percentMistakes : mistakes, percent ? 1 : 3),
    answer: lengthAnswer(target.value, percent ? "percent" : "ratio", { signed: !percent, places: percent ? 1 : 3 }),
  };
}

function builtFor(k: Kit, corners: Corners, aside: Quantity, mode: Mode): Built {
  if (mode === "length" || mode === "half") return lengthBuilt(k, corners, aside, mode);
  if (mode === "midX") return midpointBuilt(k, corners, aside, "x");
  if (mode === "midY") return midpointBuilt(k, corners, aside, "y");
  return gradientBuilt(k, corners, aside, mode);
}

/* ---------- The picture ---------- */

function diagramFor(site: Site, corners: Corners, built: Built, mode: Mode): Draft["diagram"] {
  const { x1, y1, x2, y2 } = corners;
  const middle = { x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  const [first, second] = site.prop === "ramp" ? ["F", "T"] : site.prop === "signpost" ? ["M", "N"] : site.prop === "quay-wall" ? ["R", "G"] : site.prop === "field-paths" ? ["S", "L"] : ["A", "B"];
  const marked = [
    { x: x1, y: y1, label: `${first} (${reads(x1)}, ${reads(y1)})`, ref: "x1" },
    { x: x2, y: y2, label: `${second} (${reads(x2)}, ${reads(y2)})`, ref: "x2" },
  ];
  const steep = mode === "gradient" || mode === "percent";
  const segmentLabel = mode === "length" ? "d = ?" : mode === "gradient" ? "gradient = ?" : mode === "percent" ? "steepness = ?" : undefined;
  const halfway = { ...middle, label: "?", ref: built.asked.id };
  return {
    kind: "graph",
    ...axes(windowAround([...marked, ...(steep ? [] : [middle])]), site.axisLabels[0], site.axisLabels[1]),
    curves: [],
    segments: [{ from: [x1, y1], to: [x2, y2], ...(segmentLabel ? { label: segmentLabel, ref: built.asked.id } : {}) }],
    points: segmentLabel ? marked : [...marked, halfway],
  };
}

/* ---------- The generator ---------- */

/** Corners whose gradient prints cleanly: a draw that lands on a rounding edge is drawn again. */
function steady(site: Site, rng: Rng, mode: Mode): Corners {
  for (let tries = 0; ; tries++) {
    const corners = site.corners(rng);
    const slope = (corners.y2 - corners.y1) / (corners.x2 - corners.x1);
    const risky = (mode === "gradient" || mode === "percent") && (onRoundingEdge(slope) || onRoundingEdge(slope * 100));
    if (!risky || tries > 40) return corners;
  }
}

function pointsDraft(ctx: MakeContext, frame: Frame): Draft {
  const site = SITES[frame];
  const mode = ctx.rng.pick(site.modes);
  const c = castFor(ctx);
  const corners = steady(site, ctx.rng, mode);
  const reading = (axis: "x" | "y", end: 1 | 2) => {
    const value = corners[`${axis}${end}` as keyof Corners];
    return quantity(`${axis}${end}`, site.label(axis, end), value, site.unit, "given", true);
  };
  const q: Readings = { x1: reading("x", 1), y1: reading("y", 1), x2: reading("x", 2), y2: reading("y", 2) };
  const kit: Kit = { ctx, c, at: capitalise(worldOf(ctx.world).at), q, unit: site.unit };
  const told = site.tell(kit, mode);
  const built = builtFor(kit, corners, told.aside, mode);
  return {
    ...built,
    story: told.story.filter((p) => p.length),
    question: told.question(mode),
    keyWords: KEY_WORDS.filter((word) => told.story.some((paragraph) => plainText(paragraph).includes(word))),
    diagram: diagramFor(site, corners, built, mode),
    scene: { groups: [], props: [{ kind: site.prop }], caption: site.caption, people: c.people },
  };
}

export const TWO_POINTS: Generator = {
  id: "high.coordinates.two-points",
  level: "high",
  topic: TOPIC,
  title: "Between two points",
  frames: ["orchard", "buoys", "drone", "ramp", "road"],
  frameWorlds: Object.fromEntries(Object.entries(SITES).map(([frame, site]) => [frame, site.worlds])),
  make: (ctx, frame) => pointsDraft(ctx, frame as Frame),
};
