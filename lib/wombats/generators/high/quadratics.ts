import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations } from "../../author";
import { clean } from "../../numbers";
import type { Draft, Generator, MakeContext, Paragraph, Prop, Quantity } from "../../types";
import type { UnitId } from "../../units";
import { article, capitalise } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { QUADRATIC_PEAKS } from "./quadratics-peaks";
import { OCCASION, exactAnswer, exactMistakes, plausibleMistakes, reads, thingRun, withinOnePercent, worked } from "./linear-simultaneous";

/*
 * Quadratics: a rectangle whose sides differ by a stated amount and whose
 * area is stated (a bed, a pen, a banner), and a jet of water or a thrown
 * thing that follows a stated parabola. Both end in the quadratic formula,
 * and in both only the positive root means anything: a width cannot be
 * negative, and the thing lands ahead of where it started.
 */

const TOPIC = "quadratics";

/* ---------- A rectangle with a stated area ---------- */

type RectFrame = "bed" | "pen" | "banner";

type RectSetting = {
  worlds: WorldId[];
  /** Width and extra length, in whole units. */
  width: [number, number];
  extra: [number, number];
  /** The factor to multiply both by when the story is told in feet, so a pen is still a believable size. */
  feet: number;
  prop: Prop["kind"];
};

const RECTANGLES: Record<RectFrame, RectSetting> = {
  bed: { worlds: ["farm", "school", "hospital", "rainforest"], width: [3, 12], extra: [1, 6], feet: 3, prop: "garden-bed" },
  pen: { worlds: ["farm", "circus", "rainforest", "school"], width: [4, 14], extra: [2, 8], feet: 3, prop: "fence-plot" },
  banner: { worlds: ["music-hall", "circus", "football", "school"], width: [2, 6], extra: [1, 4], feet: 2, prop: "banner" },
};

const BED_CROPS: Partial<Record<WorldId, string>> = { farm: "vegetable", school: "flower", hospital: "herb", rainforest: "seedling" };

const PEN_ANIMALS: Partial<Record<WorldId, string>> = { farm: "goats", circus: "ponies", rainforest: "tortoises", school: "rabbits" };

function rectangleDraft(ctx: MakeContext, frame: RectFrame): Draft {
  const { rng } = ctx;
  const setting = RECTANGLES[frame];
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const at = capitalise(w.at);
  const [len, areaUnit]: [UnitId, UnitId] = ctx.units === "imperial" ? ["ft", "ft2"] : ["m", "m2"];
  const scale = ctx.units === "imperial" ? setting.feet : 1;
  const width = scale * between(rng, setting.width[0], setting.width[1]);
  const more = scale * between(rng, setting.extra[0], setting.extra[1]);
  const area = width * (width + more);
  const length = width + more;
  const disc = more * more + 4 * area;
  const askLength = rng.float() < 0.4;

  const areaQ = quantity("area", "area", area, areaUnit);
  const moreQ = quantity("more", "how much longer than the width", more, len);
  const discQ = quantity("disc", "b² − 4ac", disc, areaUnit, "between");
  const widthQ = quantity("width", "width", width, len, askLength ? "between" : "asked");
  const lengthQ = quantity("length", "length", length, len, "asked");
  const aside =
    frame === "bed"
      ? quantity("rows", "rows of seedlings", between(rng, 3, 9), "item", "distractor")
      : frame === "pen"
        ? quantity("posts", "gap between fence posts", ctx.units === "imperial" ? rng.pick([4, 5, 7, 8, 10]) : (2 * between(rng, 1, 4) + 1) / 2, len, "distractor")
        : quantity("stripes", "stripes in the design", between(rng, 3, 9), "item", "distractor");
  const quantities = [areaQ, moreQ, aside, discQ, widthQ, ...(askLength ? [lengthQ] : [])];
  const target = askLength ? lengthQ : widthQ;

  const side = askLength ? "long" : "wide";
  const subject = frame === "bed" ? "bed" : frame === "pen" ? "pen" : "banner";
  const story: Paragraph[] = [
    frame === "bed"
      ? para`${at}, ${c.friend.run} is digging a rectangular ${BED_CROPS[ctx.world] ?? "flower"} bed.`
      : frame === "pen"
        ? para`${at}, ${c.friend.run} is marking out a rectangular pen for ${PEN_ANIMALS[ctx.world] ?? "goats"}.`
        : para`${at}, ${c.friend.run} is painting a rectangular banner for the ${OCCASION[ctx.world]?.event ?? "show"}.`,
    frame === "pen"
      ? para`The pen is ${given(moreQ)} ${key("longer than")} it is wide, and it ${key("covers")} ${given(areaQ)} of ground.`
      : para`The ${subject} is ${given(moreQ)} ${key("longer than")} it is wide, and its ${key("area")} is ${given(areaQ)}.`,
    frame === "bed" ? para`It will hold ${given(aside, `${aside.value} rows of seedlings`)}.` : frame === "pen" ? para`Fence posts stand ${given(aside)} apart.` : para`The painted design has ${given(aside, `${aside.value} stripes`)}.`,
  ];

  const [d, a] = [reads(more), reads(area)];
  const discText = reads(disc);
  const widthText = reads(width);
  const unitWord = ctx.units === "imperial" ? "ft" : "m";
  const mistakes = askLength
    ? exactMistakes(length, [
        mistake(width, "That is the width. The length is the width plus the extra.", 2),
        mistake(Math.sqrt(area), "That is the side of a square with this area, but the sides are not equal.", 0),
        mistake(Math.sqrt(disc) / 2, "That leaves out the −b part of the quadratic formula.", 1),
        mistake(Math.sqrt(disc) - more + more * 2, "That adds the extra twice.", 2),
      ])
    : exactMistakes(width, [
        mistake(length, "That is the length. The width is the shorter side.", 1),
        mistake(Math.sqrt(disc) - more, "That forgets to divide by 2 at the end of the quadratic formula.", 1),
        mistake(Math.sqrt(area), "That is the side of a square with this area, but the sides are not equal.", 0),
        mistake(Math.sqrt(disc) / 2, "That leaves out the −b part of the quadratic formula.", 1),
      ]);

  const steps = [
    worked(
      `Call the width w, so the length is w + ${d}. The area gives w² + ${d}w − ${a} = 0. Work out b² − 4ac for it.`,
      `w(w + ${d}) = ${a}, so w² + ${d}w − ${a} = 0 and b² − 4ac = ${d}² + 4 × ${a}`,
      `${d}^2 + 4 × ${a}`,
      disc,
      areaUnit,
      "disc",
      [
        [`${d}^2 − 4 × ${a}`, "The c in the formula is −area, so −4ac adds."],
        [`${d}^2 + ${a}`, "The 4 in 4ac has been left out."],
        [`(${d} + ${a})^2`, "Only the extra is squared; the area is not added first."],
      ],
    ),
    worked(
      "Put it in the quadratic formula. Only the positive root is a width.",
      `w = (−${d} + √${discText}) ÷ 2`,
      `(−${d} + √${discText}) ÷ 2`,
      width,
      len,
      "width",
      [
        [`(${d} + √${discText}) ÷ 2`, `That has +${d} where the formula has −${d}, so it finds the length, not the width.`],
        [`−${d} + √${discText}`, "The formula divides by 2a, and a is 1, so by 2 here."],
        [`(−${d} + ${discText}) ÷ 2`, "The square root is needed, not the number inside it."],
      ],
    ),
    ...(askLength ? [worked("The length is the width plus the extra.", `length = w + ${d}`, `${widthText} + ${d}`, length, len, "length", [[`${widthText} − ${d}`, "The length is the longer side, so the extra goes on."], [`${widthText} × ${d}`, "The extra is added to the width, not multiplied."]])] : []),
  ];

  return {
    story,
    question: para`How ${asked(side)} is the ${subject}?`,
    quantities,
    asked: target,
    equations: [
      equation("b² − 4ac = more² + 4 × area", ["disc", "more", "area"], (v) => v.disc - v.more ** 2 - 4 * v.area),
      equation("width × (width + more) = area", ["width", "more", "area"], (v) => v.width * (v.width + v.more) - v.area),
      ...(askLength ? [equation("length = width + more", ["length", "width", "more"], (v: Record<string, number>) => v.length - v.width - v.more)] : []),
    ],
    relations: relations(
      "width × (width + extra) = area",
      ["width × extra = area", "The length is the width plus the extra, not the extra on its own."],
      ["width + (width + extra) = area", "Area comes from multiplying the sides, not adding them."],
      ["width² + extra = area", "The extra is added to the width before multiplying, not to the area."],
    ),
    steps,
    idea: "Write the area as an equation in one unknown, rearrange it to a quadratic equal to zero, and use the quadratic formula. Of its two roots only the positive one can be a length.",
    hints: ["Call the width w. What is the length in terms of w?", "Area is width times length. Write that as an equation in w.", `Rearrange to w² + ${d}w − ${a} = 0 and use the quadratic formula. A negative width means nothing here.`],
    mistakes,
    keyWords: frame === "pen" ? ["longer than", "covers"] : ["longer than", "area"],
    answer: exactAnswer(target.value, len, "whole"),
    scene: { groups: [], props: [{ kind: setting.prop, label: `${a} ${unitWord === "ft" ? "sq ft" : "m²"}` }], caption: `Area ${a} ${unitWord === "ft" ? "sq ft" : "m²"}, ${d} ${unitWord} longer than wide`, people: c.people },
    diagram: {
      kind: "rectangle",
      width,
      height: length,
      unit: len,
      labels: askLength ? { width: "w", height: `w + ${d} = ?`, inside: `${a} ${unitWord === "ft" ? "sq ft" : "m²"}` } : { width: "?", height: `w + ${d}`, inside: `${a} ${unitWord === "ft" ? "sq ft" : "m²"}` },
      refs: askLength ? { width: "width", height: "length", inside: "area" } : { width: "width", height: "more", inside: "area" },
    },
  };
}

/* ---------- A parabola of height ---------- */

type ArcFrame = "hose" | "fountain" | "toss" | "kick";

type ArcSetting = {
  worlds?: WorldId[];
  /** Choices for the squared term's size. */
  bends: number[];
  /** How far along the highest point is, and the height at the start. */
  apex: [number, number, number];
  start: [number, number, number];
  prop: Prop["kind"];
};

const ARCS: Record<ArcFrame, ArcSetting> = {
  hose: { worlds: ["farm", "school", "hospital", "rainforest", "construction", "harbour", "garage", "market", "football", "bakery"], bends: [0.1, 0.12, 0.15, 0.2, 0.25], apex: [2, 4, 1], start: [0.5, 1.2, 0.1], prop: "garden-hose" },
  fountain: { worlds: ["market", "school", "music-hall", "hospital", "harbour", "circus"], bends: [0.5, 0.6, 0.75, 0.8], apex: [0.5, 1.2, 0.1], start: [0.6, 1.2, 0.1], prop: "round-pond" },
  toss: { bends: [0.04, 0.05, 0.08, 0.1], apex: [3, 8, 1], start: [1.2, 1.8, 0.1], prop: "launched-ball" },
  kick: { worlds: ["football", "school"], bends: [0.015, 0.02, 0.025, 0.03], apex: [10, 16, 1], start: [0.3, 0.5, 0.1], prop: "launched-ball" },
};

const inSteps = (ctx: MakeContext, [min, max, size]: [number, number, number]) => clean(size * between(ctx.rng, Math.round(min / size), Math.round(max / size)));

function arcDraft(ctx: MakeContext, frame: ArcFrame): Draft {
  const setting = ARCS[frame];
  const c = castFor(ctx, { smallThing: true });
  const w = worldOf(ctx.world);
  const at = capitalise(w.at);
  const bend = ctx.rng.pick(setting.bends);
  const start = inSteps(ctx, setting.start);
  // A coefficient of exactly 1 would be written as plain x, which the formula line is not set up to show.
  let slope = 0;
  do slope = clean(2 * bend * inSteps(ctx, setting.apex));
  while (slope === 1);
  const disc = slope * slope + 4 * start * bend;
  const landing = (slope + Math.sqrt(disc)) / (2 * bend);
  const apexHeight = start + (slope * slope) / (4 * bend);

  const startQ = quantity("start", "height at the start", start, "m");
  const slopeQ = quantity("slope", "the x term's number", slope, "ratio");
  const bendQ = quantity("bend", "the x² term's number", bend, "perm");
  const discQ = quantity("disc", "b² − 4ac", disc, "ratio", "between");
  const distance = quantity("distance", "distance to the landing", landing, "m", "asked");
  const aside = asideFor(ctx, frame, landing);
  const formula = (base: Paragraph) => para`${base} h = ${given(startQ, reads(start))} + ${given(slopeQ, reads(slope))}x − ${given(bendQ, reads(bend))}x².`;

  const story = storyFor(ctx, frame, at, c, formula, aside.line);
  const [a, b, k] = [reads(start), reads(slope), reads(bend)];
  const discText = reads(disc + 1e-9);
  const mistakes = plausibleMistakes(
    landing,
    [
      mistake(slope / (2 * bend), "That is how far along the highest point is, not where it lands.", 1),
      mistake((slope + Math.sqrt(disc)) / bend, "That forgets the 2 in 2a at the bottom of the formula.", 1),
      mistake(Math.sqrt(disc) / (2 * bend), "That leaves out the b at the top of the formula.", 1),
      mistake((slope + disc) / (2 * bend), "The square root is needed, not the number inside it.", 1),
    ],
    2,
  );
  const steps = [
    worked(
      `Landing is at height 0, so ${a} + ${b}x − ${k}x² = 0. Put it as ${k}x² − ${b}x − ${a} = 0 and work out b² − 4ac.`,
      `${k}x² − ${b}x − ${a} = 0, so b² − 4ac = (−${b})² − 4 × ${k} × (−${a}) = ${b}² + 4 × ${a} × ${k}`,
      `${b}^2 + 4 × ${a} × ${k}`,
      disc,
      "ratio",
      "disc",
      [
        [`${b}^2 − 4 × ${a} × ${k}`, `The height equation has −${k} as its x² term, so −4ac works out to +4 × ${a} × ${k}.`],
        [`${b}^2 + ${a} × ${k}`, "The 4 in 4ac has been left out."],
        [`${b} + 4 × ${a} × ${k}`, "The b is squared in the formula."],
      ],
    ),
    worked(
      "Use the quadratic formula. The root with the minus sign is negative, behind the start, so take the plus.",
      `x = (${b} + √${discText}) ÷ (2 × ${k})`,
      `(${b} + √${discText}) ÷ (2 × ${k})`,
      landing,
      "m",
      "distance",
      [
        [`(${b} + √${discText}) ÷ ${k}`, "The formula divides by 2a, so by 2 × " + k + "."],
        [`(${b} − √${discText}) ÷ (2 × ${k})`, "The minus root is negative: behind the start, not where it lands."],
        [`(${b} + ${discText}) ÷ (2 × ${k})`, "The square root is needed, not the number inside it."],
      ],
    ),
  ];
  const reach = Math.ceil(landing * 1.15);
  return {
    story,
    question: questionFor(frame),
    quantities: [startQ, slopeQ, bendQ, aside.q, discQ, distance],
    asked: distance,
    equations: [
      equation("b² − 4ac = slope² + 4 × start × bend", ["disc", "slope", "start", "bend"], (v) => v.disc - v.slope ** 2 - 4 * v.start * v.bend),
      equation("height = start + slope × x − bend × x² = 0 when it lands", ["start", "slope", "bend", "distance"], (v) => v.start + v.slope * v.distance - v.bend * v.distance ** 2),
    ],
    relations: relations(
      `it lands where the height is 0: ${a} + ${b}x − ${k}x² = 0`,
      [`it lands where the height is back to ${a}: ${a} + ${b}x − ${k}x² = ${a}`, "The ground is height 0. The starting height is just where it began."],
      [`it lands where x = ${b} ÷ (2 × ${k})`, "That is the distance to the highest point, halfway through the flight."],
      [`it lands where ${b}x = ${k}x²`, "That leaves out the starting height, so it finds where the height equals the start."],
    ),
    steps,
    idea: "The thing lands where its height is zero. Set the height formula to zero and solve the quadratic; the positive root is the landing, the negative one is behind the start.",
    hints: ["What is the height when it hits the ground?", "Set the height formula equal to that and rearrange so one side is zero.", "Use the quadratic formula. It gives two answers, and one of them is behind where it started."],
    mistakes,
    keyWords: ["height", "along the ground"],
    answer: withinOnePercent(landing, "m", 2),
    scene: { groups: [], props: [{ kind: setting.prop, label: `${a} m` }], caption: `Highest point ${reads(apexHeight)} m up`, people: c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: reach, label: "distance along the ground (m)" },
      y: { from: 0, to: Math.ceil(apexHeight * 1.15), label: "height (m)" },
      curves: [{ expr: `${a} + ${b}x − ${k}x^2`, label: "height", ref: "start" }],
      points: [
        { x: 0, y: start, label: `${a} m`, ref: "start" },
        { x: landing, y: 0, label: "?", ref: "distance" },
      ],
    },
  };
}

function questionFor(frame: ArcFrame): Paragraph {
  switch (frame) {
    case "hose":
      return para`How far from the nozzle does the water ${asked("land")}, to 2 decimal places?`;
    case "fountain":
      return para`How far from the centre does the water ${asked("land")}, to 2 decimal places?`;
    case "toss":
      return para`How far along the ground does it travel before it ${asked("lands")}, to 2 decimal places?`;
    case "kick":
      return para`How far from the kicker does the ball first ${asked("hit the ground")}, to 2 decimal places?`;
  }
}

/** The fact the story states that the question never needs, kept consistent with the flight. */
function asideFor(ctx: MakeContext, frame: ArcFrame, landing: number): { q: Quantity; line: Paragraph } {
  if (frame === "hose") {
    const q = quantity("flow", "flow from the tap", between(ctx.rng, 8, 20), "lmin", "distractor");
    return { q, line: para`The tap is turned on full, giving ${given(q, `${q.value} litres a minute`)}.` };
  }
  if (frame === "fountain") {
    const q = quantity("pool", "width of the pool", Math.ceil(landing * 2) + between(ctx.rng, 1, 3), "m", "distractor");
    return { q, line: para`The pool is ${given(q)} across.` };
  }
  if (frame === "toss") {
    const q = quantity("temperature", "the temperature", between(ctx.rng, 8, 26), "degC", "distractor");
    return { q, line: para`A thermometer on the wall reads ${given(q)}.` };
  }
  const q = quantity("ball", "mass of the ball", between(ctx.rng, 41, 45) / 100, "kg", "distractor");
  return { q, line: para`The ball weighs ${given(q)}.` };
}

function storyFor(ctx: MakeContext, frame: ArcFrame, at: string, c: ReturnType<typeof castFor>, formula: (base: Paragraph) => Paragraph, aside: Paragraph): Paragraph[] {
  const thing = thingRun(ctx, c.thing);
  switch (frame) {
    case "hose":
      return [para`${at}, ${c.friend.run} points a garden hose across the yard.`, formula(para`The height h of the water, in metres, at x metres along the ground from the nozzle is`), aside];
    case "fountain":
      return [para`${at}, a stone fountain stands in the middle of a round pool.`, formula(para`A jet of water leaves its spout at the centre. Its height h, in metres, at x metres along the ground from the centre is`), aside];
    case "toss":
      return [para`${at}, ${c.friend.run} throws ${article(c.thing.name).split(" ")[0]} ${thing} to ${c.local.name}.`, formula(para`The height h of the ${thing}, in metres, after it has travelled x metres along the ground is`), aside];
    case "kick":
      return [para`${at}, ${c.friend.run} kicks a football high into the air.`, formula(para`The height h of the ball, in metres, at x metres along the ground from the kicker is`), aside];
  }
}

const arcFrames: ArcFrame[] = ["hose", "fountain", "toss", "kick"];

const penOrArc: Generator = {
  id: "high.quadratic.pen-or-arc",
  level: "high",
  topic: TOPIC,
  title: "Areas and arcs",
  frames: ["bed", "pen", "banner", ...arcFrames],
  frameWorlds: {
    bed: RECTANGLES.bed.worlds,
    pen: RECTANGLES.pen.worlds,
    banner: RECTANGLES.banner.worlds,
    hose: ARCS.hose.worlds ?? [],
    fountain: ARCS.fountain.worlds ?? [],
    kick: ARCS.kick.worlds ?? [],
  },
  make(ctx, frame) {
    return frame in RECTANGLES ? rectangleDraft(ctx, frame as RectFrame) : arcDraft(ctx, frame as ArcFrame);
  },
};

export const QUADRATICS: Generator[] = [penOrArc, ...QUADRATIC_PEAKS];
