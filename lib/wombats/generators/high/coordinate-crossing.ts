import type { Rng } from "../../../kit/rng";
import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { clean } from "../../numbers";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { capitalise } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { axes, lengthAnswer, lineExpr, windowAround } from "./coordinate-kit";
import { plausibleMistakes, reads, worked } from "./linear-simultaneous";

/*
 * Straight lines that meet: two paths, roads or shipping lanes written as
 * y = mx + c and the place they cross, and the perpendicular dropped from a
 * point to a line (the side path from a hut, the shortest way from a
 * lighthouse to a lane). Every line is built from the answer outward, so the
 * crossing and the foot of each perpendicular sit on whole numbers and every
 * printed step is exact.
 */

const TOPIC = "coordinate-geometry";

type CrossFrame = "paths" | "roads" | "lanes";
type PerpFrame = "side-path" | "lighthouse";

type CrossMode = "crossX" | "crossY";
type PerpMode = "perpGradient" | "footX" | "footY" | "distance";

const bracket = (n: number) => (n < 0 ? `(${reads(n)})` : reads(n));

const rounded = (n: number) => clean(n, 6);

/** True when a number has at most two decimals, so it prints as written. */
const tidy = (n: number) => Number.isInteger(rounded(n * 100));

/* ---------- Two lines that cross ---------- */

const GRADIENTS = [0.25, 0.4, 0.5, 0.6, 0.75, 0.8, 1.25, 1.5, 2, 2.5, 3].flatMap((m) => [m, -m]);

type Crossing = { x: number; y: number; m1: number; c1: number; m2: number; c2: number };

/** Two lines through a chosen crossing, each with a starting height c above the axis and all numbers ending cleanly. */
function drawCrossing(rng: Rng, top: number): Crossing {
  for (let tries = 0; ; tries++) {
    const [x, y] = [between(rng, 4, top), between(rng, 4, top)];
    const [m1, m2] = [rng.pick(GRADIENTS), rng.pick(GRADIENTS)];
    const [c1, c2] = [rounded(y - m1 * x), rounded(y - m2 * x)];
    const sensible = Math.abs(m1 - m2) >= 0.6 && [c1, c2].every((c) => c >= 1 && c <= 2.5 * top && tidy(c));
    if (sensible || tries > 400) return { x, y, m1, c1, m2, c2 };
  }
}

type Equations = { m1: Quantity; c1: Quantity; m2: Quantity; c2: Quantity };

/** "y = 0.5x + 6" with each number marked as the story's own. */
const lineRuns = (m: Quantity, c: Quantity): Run[] => ["y = ", given(m, reads(m.value)), "x + ", given(c, reads(c.value))];

type CrossSite = {
  worlds: WorldId[];
  unit: UnitId;
  top: number;
  prop: Prop["kind"];
  caption: string;
  axisLabels: [string, string];
  names: [string, string];
  words: { east: string; north: string };
  tell: (ctx: MakeContext, c: Cast, at: string, q: Equations) => { story: Paragraph[]; aside: Quantity };
};

const CROSS_SITES: Record<CrossFrame, CrossSite> = {
  paths: {
    worlds: ["school", "hospital", "farm", "rainforest", "market"],
    unit: "m",
    top: 36,
    prop: "park-paths",
    caption: "Two straight paths that cross",
    axisLabels: ["east (m)", "north (m)"],
    names: ["first path", "second path"],
    words: { east: "metres east of the south-west corner", north: "metres north of the south-west corner" },
    tell: (ctx, c, at, q) => {
      const wide = quantity("wide", "width of the first path", between(ctx.rng, 12, 30) / 10, "m", "distractor");
      return {
        story: [
          para`${at}, ${c.friend.run} is studying the plan of a ${key("park")}. Distances are in metres: x is how far east and y is how far north of the south-west corner.`,
          para`The first path follows the line ${lineRuns(q.m1, q.c1)} and the second follows the line ${lineRuns(q.m2, q.c2)}. The two paths cross.`,
          para`The first path is ${given(wide)} wide.`,
        ],
        aside: wide,
      };
    },
  },
  roads: {
    worlds: ["construction", "garage", "football", "circus"],
    unit: "m",
    top: 36,
    prop: "traffic-junction",
    caption: "Two straight roads meeting at a junction",
    axisLabels: ["east (m)", "north (m)"],
    names: ["first road", "second road"],
    words: { east: "metres east of the south-west corner", north: "metres north of the south-west corner" },
    tell: (ctx, c, at, q) => {
      const limit = quantity("limit", "speed limit on the first road", 10 * between(ctx.rng, 3, 7), "kmh", "distractor");
      return {
        story: [
          para`${at}, ${c.friend.run} is drawing two straight access roads on a site plan. Distances are in metres: x is how far east and y is how far north of the south-west corner.`,
          para`The first road follows the line ${lineRuns(q.m1, q.c1)} and the second follows the line ${lineRuns(q.m2, q.c2)}. They meet at a ${key("junction")}.`,
          para`The speed limit on the first road is ${given(limit)}.`,
        ],
        aside: limit,
      };
    },
  },
  lanes: {
    worlds: ["harbour"],
    unit: "km",
    top: 30,
    prop: "quay-wall",
    caption: "Two shipping lanes that cross",
    axisLabels: ["east (km)", "north (km)"],
    names: ["first lane", "second lane"],
    words: { east: "kilometres east of the harbour entrance", north: "kilometres north of the harbour entrance" },
    tell: (ctx, c, at, q) => {
      const speed = quantity("speed", "speed of ships on the first lane", between(ctx.rng, 10, 24), "kmh", "distractor");
      return {
        story: [
          para`${at}, ${c.friend.run} is reading a chart of the approaches. Distances are in kilometres: x is how far east and y is how far north of the ${key("harbour")} entrance.`,
          para`The first shipping lane follows the line ${lineRuns(q.m1, q.c1)} and the second follows the line ${lineRuns(q.m2, q.c2)}. The two lanes cross.`,
          para`Ships on the first lane travel at ${given(speed)}.`,
        ],
        aside: speed,
      };
    },
  },
};

function crossingDraft(ctx: MakeContext, frame: CrossFrame): Draft {
  const site = CROSS_SITES[frame];
  const mode: CrossMode = ctx.rng.pick(["crossX", "crossY"]);
  const c = castFor(ctx);
  const cross = drawCrossing(ctx.rng, site.top);
  const at = capitalise(worldOf(ctx.world).at);
  const line = (n: 1 | 2) => (n === 1 ? site.names[0] : site.names[1]);
  const q: Equations = {
    m1: quantity("m1", `gradient of the ${line(1)}`, cross.m1, "ratio", "given", true),
    c1: quantity("c1", `height of the ${line(1)} at x = 0`, cross.c1, site.unit),
    m2: quantity("m2", `gradient of the ${line(2)}`, cross.m2, "ratio", "given", true),
    c2: quantity("c2", `height of the ${line(2)} at x = 0`, cross.c2, site.unit),
  };
  const told = site.tell(ctx, c, at, q);
  const asksY = mode === "crossY";
  const gap = quantity("gap", "difference between the two starting heights", rounded(cross.c2 - cross.c1), site.unit, "between", true);
  const x = quantity("x", `where the ${line(1)} and the ${line(2)} meet, east`, cross.x, site.unit, asksY ? "between" : "asked");
  const y = quantity("y", `where the ${line(1)} and the ${line(2)} meet, north`, cross.y, site.unit, "asked");
  const target = asksY ? y : x;
  const [m1, c1, m2, c2] = [bracket(cross.m1), reads(cross.c1), bracket(cross.m2), reads(cross.c2)];
  const gapText = reads(gap.value);
  const steps: Step[] = [
    worked(
      "At the crossing both lines have the same y: m₁x + c₁ = m₂x + c₂. Collect the numbers without an x on one side: first find how far apart the two starting heights are.",
      "(m₁ − m₂)x = c₂ − c₁",
      `${c2} − ${c1}`,
      gap.value,
      site.unit,
      "gap",
      [
        [`${c1} − ${c2}`, "Keep the subtraction in the order the equation sets out: c₂ − c₁ goes with m₁ − m₂."],
        [`${c1} + ${c2}`, "Moving c₁ across the equals sign takes it away from c₂. It is not added."],
      ],
    ),
    worked("Divide by the difference of the gradients to find x.", "x = (c₂ − c₁) ÷ (m₁ − m₂)", `${gapText} ÷ (${m1} − ${m2})`, cross.x, site.unit, "x", [
      [`${gapText} ÷ (${m1} + ${m2})`, "The gradients are subtracted, because the x terms are collected on one side."],
      [`${gapText} ÷ ${m1}`, "Both lines have an x term. Use the difference of the two gradients."],
      [`${gapText} × (${m1} − ${m2})`, "To undo the multiplication by (m₁ − m₂), divide."],
    ]),
    ...(asksY
      ? [
          worked("Put x into either line to find y.", "y = m₁x + c₁", `${m1} × ${reads(cross.x)} + ${c1}`, cross.y, site.unit, "y", [
            [`${m1} × ${reads(cross.x)} + ${c2}`, "That uses the first line's gradient with the second line's c. Keep each line's numbers together."],
            [`${m1} × ${reads(cross.x)}`, "That leaves out the c of the line."],
            [`${m1} + ${c1}`, "The gradient multiplies x. It is not added to c."],
          ]),
        ]
      : []),
  ];
  const mistakes: Mistake[] = asksY
    ? [
        mistake(cross.x, "That is the x where they cross. The question asks for y.", 1),
        mistake(rounded(cross.m1 * cross.x), "That leaves out c, the height at x = 0.", 2),
        mistake(rounded(cross.m1 * cross.x + cross.c2), "That uses the first line's gradient with the second line's c.", 2),
        mistake(rounded(cross.c1 - cross.m1 * cross.x), "The gradient times x is added to c, not taken away from it.", 2),
        mistake(rounded(Math.abs(cross.m1) * cross.x + cross.c1), "The gradient is negative, so its sign must stay in the working.", 2),
      ]
    : [
        mistake(Math.abs(cross.c2 - cross.c1) / Math.abs(cross.m1 + cross.m2), "That adds the two gradients. Collecting the x terms on one side subtracts them.", 1),
        mistake(Math.abs(cross.c1 + cross.c2) / Math.abs(cross.m1 - cross.m2), "That adds the two starting heights. Moving c₁ across the equals sign takes it away from c₂.", 0),
        mistake(Math.abs(cross.c2 - cross.c1) / Math.abs(cross.m1), "Both lines have an x term. Use the difference of the two gradients.", 1),
        mistake(Math.abs(cross.c2 - cross.c1), "That is the gap between the starting heights. It still needs dividing by the difference in gradients.", 1),
      ];
  const unitWord = site.unit === "km" ? "kilometres" : "metres";
  const question = asksY ? para`How many ${unitWord} ${asked("north")} of the ${site.unit === "km" ? "harbour entrance" : "south-west corner"} do they cross?` : para`How many ${unitWord} ${asked("east")} of the ${site.unit === "km" ? "harbour entrance" : "south-west corner"} do they cross?`;
  const reach = Math.max(cross.x, cross.y, 8) * 0.9;
  const window = windowAround([{ x: cross.x - reach, y: cross.y - reach / 2 }, { x: cross.x + reach, y: cross.y + reach / 2 }]);
  const diagram: Diagram = {
    kind: "graph",
    ...axes(window, site.axisLabels[0], site.axisLabels[1]),
    curves: [
      { expr: lineExpr(cross.m1, cross.c1), label: line(1), ref: "m1" },
      { expr: lineExpr(cross.m2, cross.c2), label: line(2), ref: "m2" },
    ],
    points: [{ x: cross.x, y: cross.y, label: "?", ref: target.id }],
  };
  return {
    story: told.story,
    question,
    quantities: [q.m1, q.c1, q.m2, q.c2, told.aside, gap, ...(asksY ? [x] : []), target],
    asked: target,
    equations: [
      equation("gap = c₂ − c₁", ["gap", "c1", "c2"], (v) => v.gap - (v.c2 - v.c1)),
      equation("(m₁ − m₂) × x = c₂ − c₁, where the two lines have the same y", ["m1", "m2", "x", "gap"], (v) => (v.m1 - v.m2) * v.x - v.gap),
      ...(asksY ? [equation("y = m₁ × x + c₁", ["y", "m1", "x", "c1"], (v) => v.y - (v.m1 * v.x + v.c1))] : []),
    ],
    relations: relations(
      "they meet where the two lines give the same y: m₁x + c₁ = m₂x + c₂",
      ["they meet where m₁ + c₁ = m₂ + c₂", "That leaves out x, which is what changes along each line."],
      ["they meet where m₁x + c₁ = 0 and m₂x + c₂ = 0", "That is where each line crosses the x axis, which is a different place for each."],
    ),
    steps,
    idea: "Two lines cross where they have the same x and the same y. Set their two y expressions equal, solve for x, then put x back into either line for y.",
    hints: ["At the crossing, both lines give the same y.", "Write m₁x + c₁ = m₂x + c₂ and collect the x terms on one side.", asksY ? "Find x first, then put it into either line." : "Divide the difference of the c's by the difference of the gradients."],
    mistakes: plausibleMistakes(target.value, mistakes, 2),
    keyWords: ["park", "junction", "harbour"].filter((word) => told.story.some((p) => p.some((r) => (typeof r === "string" ? r : r.text).includes(word)))),
    answer: lengthAnswer(target.value, site.unit),
    diagram,
    scene: { groups: [], props: [{ kind: site.prop }], caption: site.caption, people: c.people },
  };
}

/* ---------- A perpendicular from a point to a line ---------- */

/** [rise, run] with a run of 1, 2, 4 or 5 and a rise that makes the reciprocal end, so −1 ÷ m prints exactly. */
const SLANTS: [number, number][] = [[1, 2], [1, 4], [2, 5], [1, 5], [4, 5], [5, 4], [2, 1], [4, 1], [5, 2], [5, 1]];

type Foot = { m: number; c: number; fx: number; fy: number; px: number; py: number; mp: number; distance: number };

/**
 * A line, a point on it (the foot) and a point off it, set so the join of
 * the two is perpendicular: the off-point is the foot moved along the normal
 * (−s·rise, run) a whole number of times. All of it lands on whole numbers.
 */
function drawFoot(rng: Rng): Foot {
  for (let tries = 0; ; tries++) {
    const [rise, run] = rng.pick(SLANTS);
    const sign = rng.float() < 0.5 ? -1 : 1;
    const m = (sign * rise) / run;
    const fx = run * between(rng, 1, 8);
    const c = between(rng, 3, 25);
    const fy = rounded(c + m * fx);
    const steps = rng.pick([-3, -2, -1, 1, 2, 3]);
    const [px, py] = [fx - sign * rise * steps, fy + run * steps];
    const fits = fy >= 1 && px >= 1 && py >= 1 && Math.max(px, py, fx, fy) <= 70;
    if (fits || tries > 400) return { m, c, fx, fy, px, py, mp: rounded(-1 / m), distance: Math.abs(steps) * Math.hypot(rise, run) };
  }
}

type PerpSite = {
  worlds: WorldId[];
  unit: UnitId;
  modes: PerpMode[];
  prop: Prop["kind"];
  caption: string;
  axisLabels: [string, string];
  /** The point's name on the chart and in the picture. */
  pointName: string;
  tell: (ctx: MakeContext, c: Cast, at: string, q: { m: Quantity; c: Quantity; px: Quantity; py: Quantity }) => { story: Paragraph[]; aside: Quantity };
  question: (mode: PerpMode) => Paragraph;
};

const pointRuns = (name: string, x: Quantity, y: Quantity): Run[] => [`${name} (`, given(x, reads(x.value)), ", ", given(y, reads(y.value)), ")"];

const PERP_SITES: Record<PerpFrame, PerpSite> = {
  "side-path": {
    worlds: ["farm", "rainforest", "school", "hospital"],
    unit: "m",
    modes: ["perpGradient", "footX", "footY", "distance"],
    prop: "park-paths",
    caption: "A side path meeting the main path at right angles",
    axisLabels: ["east (m)", "north (m)"],
    pointName: "H",
    tell: (ctx, c, at, q) => {
      const hut = quantity("height", "height of the hut roof", between(ctx.rng, 25, 45) / 10, "m", "distractor");
      return {
        story: [
          para`${at}, ${c.friend.run} is planning a ${key("side path")} on a plan where distances are in metres: x is how far east and y is how far north of the south-west corner.`,
          para`The main path follows the line ${lineRuns(q.m, q.c)}. A hut stands at ${pointRuns("H", q.px, q.py)}, and the side path will run from the hut to the main path, meeting it at a right angle.`,
          para`The roof of the hut is ${given(hut)} high.`,
        ],
        aside: hut,
      };
    },
    question: (mode) => {
      if (mode === "perpGradient") return para`What is the ${asked("gradient")} of the side path?`;
      if (mode === "footX") return para`How many metres ${asked("east")} of the south-west corner does the side path meet the main path?`;
      if (mode === "footY") return para`How many metres ${asked("north")} of the south-west corner does the side path meet the main path?`;
      return para`How long is the ${asked("side path")}, in metres, to 1 decimal place?`;
    },
  },
  lighthouse: {
    worlds: ["harbour"],
    unit: "km",
    modes: ["perpGradient", "footX", "footY", "distance", "distance"],
    prop: "quay-wall",
    caption: "The nearest point of a shipping lane to the lighthouse",
    axisLabels: ["east (km)", "north (km)"],
    pointName: "L",
    tell: (ctx, c, at, q) => {
      const tower = quantity("tower", "height of the lighthouse", 5 * between(ctx.rng, 5, 12), "m", "distractor");
      return {
        story: [
          para`${at}, ${c.friend.run} is reading a chart in kilometres: x is how far east and y is how far north of the harbour entrance.`,
          para`A straight shipping ${key("lane")} follows the line ${lineRuns(q.m, q.c)}. The lighthouse stands at ${pointRuns("L", q.px, q.py)}, off to one side of the lane.`,
          para`The lighthouse is ${given(tower)} tall.`,
        ],
        aside: tower,
      };
    },
    question: (mode) => {
      if (mode === "perpGradient") return para`A rescue boat leaves the lighthouse and takes the shortest way to the lane. What is the ${asked("gradient")} of its course?`;
      if (mode === "footX") return para`A rescue boat leaves the lighthouse and takes the shortest way to the lane. How many kilometres ${asked("east")} of the harbour entrance does it reach the lane?`;
      if (mode === "footY") return para`A rescue boat leaves the lighthouse and takes the shortest way to the lane. How many kilometres ${asked("north")} of the harbour entrance does it reach the lane?`;
      return para`What is the ${asked("shortest distance")} from the lighthouse to the lane, in kilometres, to 1 decimal place?`;
    },
  },
};

/** The foot of the perpendicular from (px, py) if the side path had gradient `g`: where that path meets the line. */
const footWith = (f: Foot, g: number) => (f.py - g * f.px - f.c) / (f.m - g);

function perpendicularDraft(ctx: MakeContext, frame: PerpFrame): Draft {
  const site = PERP_SITES[frame];
  const mode = ctx.rng.pick(site.modes);
  const c = castFor(ctx);
  const foot = drawFoot(ctx.rng);
  const at = capitalise(worldOf(ctx.world).at);
  const q = {
    m: quantity("m", "gradient of the line", foot.m, "ratio", "given", true),
    c: quantity("c", "height of the line at x = 0", foot.c, site.unit),
    px: quantity("px", `distance east to ${site.pointName}`, foot.px, site.unit),
    py: quantity("py", `distance north to ${site.pointName}`, foot.py, site.unit),
  };
  const told = site.tell(ctx, c, at, q);
  const { m, c: height, px, py } = foot;
  const [mT, cT, pxT, pyT] = [bracket(m), reads(height), reads(px), reads(py)];
  const mpT = bracket(foot.mp);
  const fxT = reads(foot.fx);

  const asksGradient = mode === "perpGradient";
  const mp = quantity("mp", "gradient of the path at right angles", foot.mp, "ratio", asksGradient ? "asked" : "between", true);
  const fx = quantity("fx", "x where the path meets the line", foot.fx, site.unit, mode === "footX" ? "asked" : "between");
  const fy = quantity("fy", "y where the path meets the line", foot.fy, site.unit, "asked");
  const d = quantity("d", "length of the shortest path", foot.distance, site.unit, "asked");
  const target = { perpGradient: mp, footX: fx, footY: fy, distance: d }[mode];

  const gradientStep = worked(
    "Lines at right angles have gradients that multiply to −1: the perpendicular's gradient is minus one over the line's gradient (flip it and change its sign).",
    "m × m⊥ = −1, so m⊥ = −1 ÷ m",
    `−1 ÷ ${mT}`,
    foot.mp,
    "ratio",
    "mp",
    [
      [`1 ÷ ${mT}`, "That flips the gradient but leaves out the change of sign."],
      [`−${mT}`, "That changes the sign but leaves out the flip: the gradient must be turned upside down as well."],
      [`${mT}`, "That is the line's own gradient, which would be a parallel path."],
    ],
  );
  const footStep = worked(
    "The path at right angles goes through the point with gradient m⊥. Where it meets the line, the two have the same y: m x + c = y_p + m⊥(x − x_p). Solve for x.",
    "x = (y_p − m⊥ x_p − c) ÷ (m − m⊥)",
    `(${pyT} − ${mpT} × ${pxT} − ${cT}) ÷ (${mT} − ${mpT})`,
    foot.fx,
    site.unit,
    "fx",
    [
      [`(${pyT} − ${mpT} × ${pxT} − ${cT}) ÷ (${mT} + ${mpT})`, "The two gradients are subtracted, because the x terms are collected on one side."],
      [`(${pyT} + ${mpT} × ${pxT} − ${cT}) ÷ (${mT} − ${mpT})`, "The rise from the point is m⊥(x − x_p), so m⊥ x_p comes off."],
      [`${pyT} − ${mpT} × ${pxT} − ${cT}`, "That is the top line only. It still has to be divided by m − m⊥."],
    ],
  );
  const footYStep = worked("The meeting point is on the main path, so put its x into the line's equation.", "y = m x + c", `${mT} × ${fxT} + ${cT}`, foot.fy, site.unit, "fy", [
    [`${mpT} × ${fxT} + ${cT}`, "That uses the gradient of the path at right angles with the line's c. Use the line's own equation."],
    [`${mT} × ${fxT}`, "That leaves out c."],
  ]);
  const distanceStep = worked(
    "The shortest distance is the straight length from the point to the foot: Pythagoras on the differences in x and in y.",
    "d = √((x_p − x_f)² + (y_p − y_f)²)",
    `√((${pxT} − ${fxT})^2 + (${pyT} − (${mT} × ${fxT} + ${cT}))^2)`,
    foot.distance,
    site.unit,
    "d",
    [
      [`(${pxT} − ${fxT})^2 + (${pyT} − (${mT} × ${fxT} + ${cT}))^2`, "That is d², and it still needs the square root."],
      [`√((${pxT} − ${fxT})^2 − (${pyT} − (${mT} × ${fxT} + ${cT}))^2)`, "The two squares are added, not subtracted."],
    ],
  );

  const wrongFeet = [1 / m, -m].map((g) => ({ g, fx: footWith(foot, g) }));
  const footMistakes = (valueOf: (fxWrong: number) => number, step: number): Mistake[] => [
    mistake(valueOf(wrongFeet[0].fx), "The perpendicular's gradient was flipped but not negated.", step),
    mistake(valueOf(wrongFeet[1].fx), "The perpendicular's gradient was negated but not flipped: it must be −1 ÷ m.", step),
  ];
  const mistakesByMode: Record<PerpMode, Mistake[]> = {
    perpGradient: [mistake(1 / m, "That flips the gradient but leaves out the change of sign.", 0), mistake(-m, "That changes the sign but leaves out the flip.", 0), mistake(m, "That is the line's own gradient: a parallel path, not a perpendicular one.", 0)],
    footX: [...footMistakes((x) => x, 1), mistake(px, "That runs straight across from the point. A path at right angles to a sloping line is not level.", 1)],
    footY: [...footMistakes((x) => m * x + height, 2), mistake(py, "That is the height of the point itself. The path meets the line at a different height.", 2)],
    distance: [
      ...footMistakes((x) => Math.hypot(px - x, py - (m * x + height)), 2),
      mistake(Math.abs(py - (m * px + height)), "That is the straight-up gap from the point to the line. The shortest way is at right angles to the line.", 2),
    ],
  };
  const withFoot = mode !== "perpGradient";
  const needsY = mode === "footY";
  const steps = { perpGradient: [gradientStep], footX: [gradientStep, footStep], footY: [gradientStep, footStep, footYStep], distance: [gradientStep, footStep, distanceStep] }[mode];
  const equations = [
    equation("m × m⊥ = −1, for lines at right angles", ["m", "mp"], (v) => v.m * v.mp + 1),
    ...(withFoot ? [equation("m x + c = y_p + m⊥ (x − x_p) where the side path meets the line", ["m", "c", "mp", "px", "py", "fx"], (v) => (v.m - v.mp) * v.fx - (v.py - v.mp * v.px - v.c))] : []),
    ...(needsY ? [equation("y = m x + c at the meeting point", ["fy", "m", "fx", "c"], (v) => v.fy - (v.m * v.fx + v.c))] : []),
    ...(mode === "distance" ? [equation("d² = (x_p − x_f)² + (y_p − y_f)²", ["d", "px", "fx", "py", "m", "c"], (v) => v.d ** 2 - ((v.px - v.fx) ** 2 + (v.py - (v.m * v.fx + v.c)) ** 2))] : []),
  ];
  const sideLabel = asksGradient ? { label: "gradient = ?", ref: "mp" } : mode === "distance" ? { label: "d = ?", ref: "d" } : {};
  const perpSegment = { from: [foot.px, foot.py] as [number, number], to: [foot.fx, foot.fy] as [number, number], dashed: true, ...sideLabel };
  const window = windowAround([{ x: foot.px, y: foot.py }, { x: foot.fx, y: foot.fy }]);
  const diagram: Diagram = {
    kind: "graph",
    ...axes(window, site.axisLabels[0], site.axisLabels[1]),
    curves: [{ expr: lineExpr(foot.m, foot.c), label: frame === "lighthouse" ? "lane" : "main path" }],
    segments: [perpSegment],
    points: [{ x: foot.px, y: foot.py, label: `${site.pointName} (${pxT}, ${pyT})`, ref: "px" }, ...(asksGradient || mode === "distance" ? [] : [{ x: foot.fx, y: foot.fy, label: "?", ref: target.id }])],
  };
  const places = mode === "distance" ? 1 : undefined;
  return {
    story: told.story,
    question: site.question(mode),
    quantities: [q.m, q.c, q.px, q.py, told.aside, mp, ...(withFoot ? [fx] : []), ...(needsY ? [fy] : []), ...(mode === "distance" ? [d] : [])].filter((x, i, all) => all.indexOf(x) === i),
    asked: target,
    equations,
    relations: relations(
      "lines at right angles have gradients that multiply to −1, so m⊥ = −1 ÷ m",
      ["the side path has the same gradient as the main path", "Lines with the same gradient are parallel and never meet."],
      ["m⊥ = −m", "The gradient has to be turned upside down as well as having its sign changed."],
    ),
    steps,
    idea: "A path at right angles to a line has the negative reciprocal of its gradient. Where it meets the line, both give the same y, which fixes the foot of the perpendicular.",
    hints: ["What do the gradients of two lines at right angles multiply to?", "Find the gradient of the side path, then write its equation through the point.", "Where it meets the line, both equations give the same y."],
    mistakes: plausibleMistakes(target.value, mistakesByMode[mode], places ?? 2),
    keyWords: ["side path", "lane"].filter((word) => told.story.some((p) => p.some((r) => (typeof r === "string" ? r : r.text).includes(word)))),
    answer: lengthAnswer(target.value, target.unit, { signed: asksGradient, ...(places ? { places } : {}) }),
    diagram,
    scene: { groups: [], props: [{ kind: site.prop }], caption: site.caption, people: c.people },
  };
}

/* ---------- The generator ---------- */

const isCrossing = (frame: string): frame is CrossFrame => frame in CROSS_SITES;

export const LINES_MEET: Generator = {
  id: "high.coordinates.lines-meet",
  level: "high",
  topic: TOPIC,
  title: "Where lines meet",
  frames: ["paths", "roads", "lanes", "side-path", "lighthouse"],
  frameWorlds: Object.fromEntries([...Object.entries(CROSS_SITES), ...Object.entries(PERP_SITES)].map(([frame, site]) => [frame, site.worlds])),
  make: (ctx, frame) => (isCrossing(frame) ? crossingDraft(ctx, frame) : perpendicularDraft(ctx, frame as PerpFrame)),
};
