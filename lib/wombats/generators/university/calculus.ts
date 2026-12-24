import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { evaluate } from "../../numbers";
import { forReader } from "../../tidy";
import type { Answer, Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Step } from "../../types";
import { UNITS, type UnitId } from "../../units";
import { worldOf, type World } from "../../worlds";
import { sensibleMistakes } from "../middle/sensible-mistakes";
import { RATE_OF_CHANGE } from "./calculus-rates";

/*
 * University calculus: the best value of something (a fence against a wall,
 * a box folded from a sheet, a tin that uses the least metal) and rates that
 * are tied together (a cone filling, a ladder slipping, a boat hauled in).
 * Every problem is written the way a first-year course does it: the
 * function, its derivative, the point where the derivative is zero, and a
 * line saying why it is the best and not the worst.
 */

const TOPIC = "calculus";

/** A number as it is written in a worked step: two decimals, or three significant figures below one. */
const written = (n: number) => String(forReader(n));

/** What a step's printed arithmetic comes to, rounded as the reader sees it: the number the next step carries forward. */
const carried = (work: string) => forReader(evaluate(work));

/**
 * A number for a step's arithmetic. Below a tenth, a rounded decimal would carry four or more places, so it is written
 * in standard form and bracketed, so it can sit in a product or a quotient.
 */
function lit(n: number): string {
  if (Math.abs(n) >= 0.1) return written(n);
  const exponent = Math.floor(Math.log10(Math.abs(n)));
  return `(${Number((n / 10 ** exponent).toPrecision(3))} × 10^${exponent})`;
}

const ONE_PERCENT = { kind: "relative", share: 0.01 } as const;

const numberAnswer = (q: Quantity, units: UnitId[] = []): Extract<Answer, { kind: "number" }> => ({ kind: "number", value: q.value, unit: q.unit, form: "decimal", tolerance: ONE_PERCENT, units });

/**
 * Mistakes worth explaining: a player could type them, and they sit far
 * enough from the answer that the one percent tolerance cannot accept them.
 */
const distinctSlips = (answer: number, list: Mistake[]) =>
  sensibleMistakes(
    answer,
    list.filter((m) => Math.abs(m.value - answer) > 0.03 * Math.max(1, Math.abs(answer), Math.abs(m.value))),
  );

const withWrong = (s: Step, wrong: [work: string, why: string][]): Step => ({ ...s, wrong });

const countOf = (n: number, noun: string) => `${n} ${noun}`;

const BEST_IDEA = "A smooth quantity is largest or smallest where its slope is zero: write it as a function of one variable, set the derivative to zero, then check the second derivative to see which kind of point you have found.";

/* ---------- A fence against a wall ---------- */

type FenceFrame = "paddock" | "stall" | "dig";
type FenceAsk = "area" | "along" | "pen";

type FenceSetting = {
  /** The shortest and longest the fence may be, in metres. */
  span: [number, number];
  material: string;
  fenceLabel: string;
  crowdLabel: string;
  crowdNoun: (c: Cast) => string;
  crowd: [number, number];
  prop: Prop["kind"];
  /** What the enclosed parts are called: animals have pens, a stall or a dig has sections. */
  part: string;
};

const FENCE_SETTINGS: Record<FenceFrame, FenceSetting> = {
  paddock: { span: [40, 400], material: "fence", fenceLabel: "length of fence", crowdLabel: "animals in the paddock", crowdNoun: (c) => c.thing.plural, crowd: [6, 40], prop: "fence-plot", part: "pen" },
  stall: { span: [24, 96], material: "rope", fenceLabel: "length of rope", crowdLabel: "tables to put inside", crowdNoun: () => "trestle tables", crowd: [4, 12], prop: "fence-plot", part: "section" },
  dig: { span: [30, 160], material: "tape", fenceLabel: "length of tape", crowdLabel: "volunteers on the dig", crowdNoun: () => "volunteers", crowd: [5, 20], prop: "fence-plot", part: "section" },
};

/**
 * With one fence piece across each of `pens + 1` widths and a single length
 * along the wall, the width that gives the largest area is total ÷ 2(pens + 1).
 * The numbers are drawn from the width, so every answer comes out whole.
 */
function fenceDraft(ctx: MakeContext, frame: FenceFrame): Draft {
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const setting = FENCE_SETTINGS[frame];
  const pens = ctx.rng.pick([1, 2]);
  const widths = pens + 1;
  const width = between(ctx.rng, Math.ceil(setting.span[0] / (2 * widths)), Math.floor(setting.span[1] / (2 * widths)));
  const total = 2 * widths * width;
  const along = widths * width;
  const area = width * along;
  const ask: FenceAsk = ctx.rng.pick<FenceAsk>(pens === 2 ? ["area", "along", "pen"] : ["area", "along"]);

  const fence = quantity("fence", setting.fenceLabel, total, "m");
  const penCount = quantity("pens", `number of ${setting.part}s`, pens, "item");
  const crowdCount = between(ctx.rng, setting.crowd[0], setting.crowd[1]);
  const crowd = quantity("crowd", setting.crowdLabel, crowdCount, "item", "distractor");
  const widthQ = quantity("width", "width, running out from the wall", width, "m", "between");
  const alongQ = quantity("along", "length along the wall", along, "m", ask === "along" ? "asked" : "between");
  const areaQ = quantity("area", "area enclosed", area, "m2", ask === "area" ? "asked" : "between");
  const penAreaQ = quantity("penArea", `area of one ${setting.part}`, area / pens, "m2", "asked");
  const target = ask === "along" ? alongQ : ask === "area" ? areaQ : penAreaQ;
  const quantities = [fence, penCount, crowd, widthQ, alongQ, ...(ask === "along" ? [] : [areaQ]), ...(ask === "pen" ? [penAreaQ] : [])];

  const crowdText = countOf(crowdCount, setting.crowdNoun(c));
  const usage = pens === 1 ? ["round the other three sides, to make ", given(penCount, "one"), ` ${setting.part} of the largest possible area`] : ["round the other three sides and once across the middle, to make ", given(penCount, "two"), ` equal ${setting.part}s of the largest possible total area`];
  const story: Record<FenceFrame, Paragraph[]> = {
    paddock: [
      para`${c.local.name}, ${c.local.role}, is building a rectangular paddock ${w.at} for ${given(crowd, crowdText)}. One side of it is a long, straight ${key("wall")}, so nothing is needed there.`,
      para`${c.local.They} ${c.local.has} ${given(fence)} of ${key("fence")} and means to use all of it ${usage}.`,
    ],
    stall: [
      para`${c.friend.run} is setting up a pop-up stall ${w.at}, with its back against a long, straight ${key("wall")}. There are ${given(crowd, crowdText)} to put out.`,
      para`${c.friend.They} ${c.friend.does("have")} ${given(fence)} of ${key("rope")} to enclose a rectangular display area, and will use all of it ${usage}.`,
    ],
    dig: [
      para`A dig site ${w.at} runs along an old stone ${key("wall")}, and ${c.local.name}, ${c.local.role}, has ${given(crowd, crowdText)} waiting to start.`,
      para`${c.local.They} ${c.local.does("have")} ${given(fence)} of marker ${key("tape")} to enclose a rectangle against the wall, and will use all of it ${usage}.`,
    ],
  };
  const questions: Record<FenceAsk, Paragraph> = {
    area: para`What is the ${asked("largest area")} that can be enclosed?`,
    along: para`How long should the side ${asked("along the wall")} be to give the largest area?`,
    pen: para`What is the ${asked(`largest area of one ${setting.part}`)}?`,
  };
  const questionAt = ask === "area" ? para`What is the ${asked(pens === 1 ? "largest area" : "largest total area")} the ${setting.material} can enclose?` : questions[ask];

  const dA = `dA/dx = ${total} − ${2 * widths}x`;
  const steps: Step[] = [
    withWrong(
      {
        say: `Call the width x. The ${setting.material} covers ${widths} widths and one length, so the length is ${total} − ${widths}x and the area is A = x(${total} − ${widths}x). Set the derivative to zero. The second derivative is −${2 * widths}, which is negative, so this is a maximum.`,
        show: `A = ${total}x − ${widths}x², so ${dA} = 0`,
        work: `${total} ÷ ${2 * widths}`,
        value: width,
        unit: "m",
        finds: "width",
      },
      [
        [`${total} ÷ ${widths}`, "That drops the 2 that comes from differentiating x²."],
        [`${total} ÷ ${widths + 1}`, "That makes every piece of the " + setting.material + " the same length, but the wall changes what is best."],
        [`${total} ÷ ${4 * widths}`, "That halves the width again: the derivative of " + widths + "x² is " + 2 * widths + "x, not " + 4 * widths + "x."],
      ],
    ),
    withWrong({ say: "The length along the wall is whatever is left of the " + setting.material + " after the widths.", show: `length = ${total} − ${widths}x`, work: `${total} − ${widths} × ${width}`, value: along, unit: "m", finds: "along" }, [
      [`${total} − ${width}`, `That takes away only one width, not all ${widths}.`],
      [`${total} ÷ ${widths + 1}`, "That divides the " + setting.material + " into equal pieces, which it is not."],
    ]),
  ];
  if (ask !== "along") {
    steps.push(withWrong({ say: "The area is the width times the length.", show: "A = x × length", work: `${width} × ${along}`, value: area, unit: "m2", finds: "area" }, [[`${width} × ${total}`, "That uses the whole length of the " + setting.material + " as the side along the wall."], [`${width} × ${width}`, "That treats the plot as a square of side x."]]));
  }
  if (ask === "pen") steps.push(withWrong({ say: `The two ${setting.part}s are equal, so one ${setting.part} has half the area.`, work: `${area} ÷ ${pens}`, value: area / pens, unit: "m2", finds: "penArea" }, [[`${area} × ${pens}`, `Two ${setting.part}s share the area: divide, don't multiply.`], [`${area}`, `That is both ${setting.part}s together.`]]));

  const fourSides = total / 4;
  const equalPieces = total / (widths + 1);
  const mistakes: Mistake[] =
    ask === "along"
      ? [mistake(equalPieces, "That gives every piece of " + setting.material + " the same length. The best shape is not an equal-sided one when a wall does the work of a side.", 0), mistake(width, "That is the width. The side along the wall is the longer one: " + total + " − " + widths + " × " + width + ".", 1), mistake(fourSides, "That treats the rectangle as fenced on all four sides, so the best shape would be a square. The wall saves a whole side.", 0)]
      : ask === "area"
        ? [mistake(equalPieces ** 2, "That makes every piece of " + setting.material + " the same length. With a wall, the best rectangle is not that one.", 0), mistake(fourSides ** 2, "That fences all four sides and finds the best square, but the wall already closes one side.", 0), mistake(width * width, "That squares the width, as though the plot were a square. The side along the wall is longer.", 2)]
        : [mistake(area, `That is both ${setting.part}s together. Share it between the ${pens} ${setting.part}s.`, 3), mistake(equalPieces ** 2 / pens, "That makes every piece of " + setting.material + " equal. With a wall, the best shape is different.", 0), mistake(area / (pens + 1), `That shares the area over ${pens + 1} ${setting.part}s; there are ${pens}.`, 3)];

  const bestLabel: Record<FenceAsk, string> = { area: pens === 1 ? "largest area = ?" : "largest total area = ?", along: "best width: side along the wall = ?", pen: `largest total area: one ${setting.part} = ?` };
  const problemDiagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: total / widths, label: "width x (m)" },
    y: { from: 0, to: Math.ceil((area * 1.15) / 10) * 10, label: "area (m²)" },
    curves: [{ expr: `${total}x - ${widths}x^2`, label: "A(x)" }],
    points: [{ x: width, y: area, label: bestLabel[ask], ref: target.id }],
  };

  return {
    story: story[frame],
    question: questionAt,
    quantities,
    asked: target,
    equations: [
      equation("dA/dx = fence − 2 × widths × x = 0 at the best width", ["width", "fence", "pens"], (v) => v.fence - 2 * (v.pens + 1) * v.width),
      equation("length along the wall = fence − widths × x", ["along", "fence", "pens", "width"], (v) => v.along - (v.fence - (v.pens + 1) * v.width)),
      equation("area = width × length", ["area", "width", "along"], (v) => v.area - v.width * v.along),
      equation("area of one pen = area ÷ pens", ["penArea", "area", "pens"], (v) => v.penArea * v.pens - v.area),
    ].filter((e) => e.vars.every((id) => quantities.some((q) => q.id === id))),
    relations: relations("Write the area in terms of the width, set dA/dx = 0, then check d²A/dx² < 0", ["Set the area equal to zero and solve for the width", "The area is zero for the smallest and the largest widths: that is where the area is least, not most."], ["Make every side of the " + setting.material + " the same length", "A wall closes one side for free, so the best shape isn't equal-sided."], ["Use half of the " + setting.material + " for the width", "That would leave nothing for the side along the wall."]),
    steps,
    idea: BEST_IDEA,
    hints: ["Use one letter for the width, the side running out from the wall. How much " + setting.material + " is left for the side along the wall?", "Write the area as a function of that one letter, differentiate, and set the derivative equal to zero.", "Is the second derivative negative? Then you have found a maximum. Put the width back in to find the other side."],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: ["wall", setting.material],
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: setting.prop, label: `${total} m of ${setting.material}` }], caption: `${pens === 1 ? `One ${setting.part}` : `Two ${setting.part}s`} against a straight wall`, people: c.people },
    diagram: problemDiagram,
  };
}

const optimiseFence = (frame: FenceFrame) => (ctx: MakeContext) => fenceDraft(ctx, frame);

/* ---------- A box folded from a sheet ---------- */

type SheetFrame = "box" | "crate" | "toolbox";
type SheetAsk = "volume" | "litres" | "base";

type SheetSetting = {
  /** The sheet sizes, in centimetres: the smallest and largest side. */
  size: [number, number];
  asks: SheetAsk[];
  thickness: { text: string; value: number; label: string };
};

const SHEET_SETTINGS: Record<SheetFrame, SheetSetting> = {
  box: { size: [24, 48], asks: ["volume", "base"], thickness: { text: "card", value: 2, label: "thickness of the card" } },
  crate: { size: [60, 120], asks: ["litres", "base"], thickness: { text: "plywood", value: 6, label: "thickness of the plywood" } },
  toolbox: { size: [30, 60], asks: ["volume", "litres", "base"], thickness: { text: "steel", value: 1.5, label: "thickness of the steel" } },
};

/** The corner cut that gives the largest volume: the smaller root of dV/dx = 12x² − 4(a + b)x + ab. */
const bestCut = (a: number, b: number) => (a + b - Math.sqrt(a * a - a * b + b * b)) / 6;

const boxVolume = (cut: number, a: number, b: number) => cut * (a - 2 * cut) * (b - 2 * cut);

/** Rectangle sheets one time in two, square ones (whose best cut is a sixth of the side, exactly) the other. */
function sheetSides(ctx: MakeContext, setting: SheetSetting): { a: number; b: number; square: boolean } {
  const [lo, hi] = setting.size;
  if (ctx.rng.float() < 0.5) {
    const side = 6 * between(ctx.rng, Math.ceil(lo / 6), Math.floor(hi / 6));
    return { a: side, b: side, square: true };
  }
  const a = between(ctx.rng, lo + 6, hi);
  const b = between(ctx.rng, lo, a - 6);
  return { a, b, square: false };
}

function sheetDraft(ctx: MakeContext, frame: SheetFrame): Draft {
  const c = castFor(ctx);
  const setting = SHEET_SETTINGS[frame];
  const { a, b, square } = sheetSides(ctx, setting);
  const cut = square ? a / 6 : bestCut(a, b);
  const baseLong = a - 2 * cut;
  const baseShort = b - 2 * cut;
  const volume = boxVolume(cut, a, b);
  const ask = ctx.rng.pick(setting.asks);

  const thicknessMm = setting.thickness.value;
  const thickness = quantity("thickness", setting.thickness.label, thicknessMm, "mm", "distractor");
  const side = quantity("side", "side of the square sheet", a, "cm");
  const sheetLong = quantity("sheetLong", "longer side of the sheet", a, "cm");
  const sheetShort = quantity("sheetShort", "shorter side of the sheet", b, "cm");
  const cutQ = quantity("cut", "side of each corner square", cut, "cm", "between");
  const baseQ = quantity(square ? "base" : "baseLong", square ? "side of the base" : "longer side of the base", baseLong, "cm", ask === "base" ? "asked" : "between");
  const baseShortQ = quantity("baseShort", "shorter side of the base", baseShort, "cm", "between");
  const volumeQ = quantity("volume", "volume of the box", volume, "cm3", ask === "volume" ? "asked" : "between");
  const litresQ = quantity("litres", "capacity of the box", volume / 1000, "l", "asked");
  const sheetQuantities = square ? [side] : [sheetLong, sheetShort];
  const target = ask === "base" ? baseQ : ask === "volume" ? volumeQ : litresQ;
  const quantities = [...sheetQuantities, thickness, cutQ, baseQ, ...(square || ask === "base" ? [] : [baseShortQ]), ...(ask === "base" ? [] : ask === "volume" ? [volumeQ] : [litresQ])];

  const sheetText = square ? para`a square sheet of ${setting.thickness.text} ${given(side)} on each side` : para`a flat sheet of ${setting.thickness.text} ${given(sheetLong)} by ${given(sheetShort)}`;
  const makes = { box: "an open box", crate: "an open crate", toolbox: "an open toolbox" }[frame];
  const story: Paragraph[] = [
    para`${c.friend.run} ${frame === "crate" ? "builds" : "is making"} ${makes} from ${sheetText}, which is ${given(thickness)} thick, and the thickness can be ignored.`,
    para`${c.friend.They} ${c.friend.does("cut")} a ${key("square")} out of each ${key("corner")}, all the same size, and ${c.friend.does("fold")} up the four flaps to make the sides of the ${frame === "toolbox" ? "toolbox" : frame}.`,
  ];
  const noun = frame;
  const question: Record<SheetAsk, Paragraph> = {
    volume: para`What is the ${asked("largest volume")} the ${noun} can have?`,
    litres: para`What is the ${asked("largest capacity")} of the ${noun}, in litres?`,
    base: square ? para`How long is each ${asked("side of the base")} of the ${noun} with the largest volume?` : para`How long is the ${asked("longer side of the base")} of the ${noun} with the largest volume?`,
  };

  const quadratic = square ? `12x² − ${8 * a}x + ${a * a}` : `12x² − ${4 * (a + b)}x + ${a * b}`;
  const cutWork = square ? `${a} ÷ 6` : `(${4 * (a + b)} − √(${4 * (a + b)}^2 − 4 × 12 × ${a * b})) ÷ 24`;
  const cutP = carried(cutWork);
  const baseLongP = carried(`${a} − 2 × ${written(cutP)}`);
  const baseShortP = square ? baseLongP : carried(`${b} − 2 × ${written(cutP)}`);
  const steps: Step[] = [
    withWrong(
      {
        say: `The ${noun} has height x and a base of ${square ? `${a} − 2x by ${a} − 2x` : `${a} − 2x by ${b} − 2x`}, so V = x(${square ? `${a} − 2x)²` : `${a} − 2x)(${b} − 2x)`}. Set the derivative to zero and take the smaller root, because the larger would cut away more than the sheet has. The second derivative is negative at the smaller root, so it is a maximum.`,
        show: square ? `dV/dx = ${quadratic} = (6x − ${a})(2x − ${a}) = 0` : `dV/dx = ${quadratic} = 0`,
        work: cutWork,
        value: cut,
        unit: "cm",
        finds: "cut",
      },
      square
        ? [
            [`${a} ÷ 2`, "That cuts away the whole base. The base would be nothing."],
            [`${a} ÷ 3`, "That solves 6x = a wrongly; check the factor (6x − a)(2x − a) = 0."],
          ]
        : [
            [`(${4 * (a + b)} + √(${4 * (a + b)}^2 − 4 × 12 × ${a * b})) ÷ 24`, "That is the larger root, a minimum that cuts away more than the sheet holds."],
            [`${b} ÷ 6`, "That is the best cut for a square sheet of the shorter side, not for this sheet."],
          ],
    ),
    withWrong({ say: `The ${square ? "base" : "longer side of the base"} is the sheet side with a corner square cut from each end.`, show: `${a} − 2x`, work: `${a} − 2 × ${written(cutP)}`, value: baseLong, unit: "cm", finds: square ? "base" : "baseLong" }, [
      [`${a} − ${written(cutP)}`, "That cuts a corner from one end only; there is one at each end of the side."],
      [`${a} − 2 × ${a}`, "The cut is x, not the side of the sheet."],
    ]),
  ];
  if (!square && ask !== "base") {
    steps.push(withWrong({ say: "The shorter side of the base loses two corner cuts in the same way.", show: `${b} − 2x`, work: `${b} − 2 × ${written(cutP)}`, value: baseShort, unit: "cm", finds: "baseShort" }, [[`${b} − ${written(cutP)}`, "There is a cut at each end of the side, so take away two."]]));
  }
  const baseShortText = square ? written(baseLongP) : written(baseShortP);
  const volumeWork = `${written(cutP)} × ${written(baseLongP)} × ${baseShortText}`;
  if (ask === "volume") steps.push(withWrong({ say: "The volume is the height times the area of the base.", show: "V = x × base × base", work: volumeWork, value: volume, unit: "cm3", finds: "volume" }, [[`${written(baseLongP)} × ${baseShortText}`, "That is the area of the base. Multiply by the height too."], [`${written(cutP)} × ${a} × ${b}`, "That uses the sheet's sides, not the base's."]]));
  if (ask === "litres") steps.push(withWrong({ say: "The volume, in cubic centimetres, divided by 1000 is the capacity in litres.", show: "1 litre = 1000 cm³", work: `${volumeWork} ÷ 1000`, value: volume / 1000, unit: "l", finds: "litres" }, [[volumeWork, "That is in cubic centimetres; a litre is 1000 of them."], [`${volumeWork} ÷ 100`, "A litre is 1000 cubic centimetres, not 100."]]));

  const oneEnd = cut * (a - cut) * (b - cut);
  const lastStep = steps.length - 1;
  const volumeSlips = [
    ...(square
      ? []
      : [
          mistake(boxVolume((a + b + Math.sqrt(a * a - a * b + b * b)) / 6, a, b), "That puts in the larger root of the derivative. It is a minimum, not a maximum, and it cuts away more than the sheet holds.", 0),
          mistake(boxVolume(a / 6, a, b), "That uses the best cut for a square sheet as long as the longer side. This sheet is not square, so its best cut is different.", 0),
          mistake(boxVolume(b / 6, a, b), "That uses the best cut for a square sheet as wide as the shorter side. This sheet is not square, so its best cut is different.", 0),
        ]),
    mistake(oneEnd, "That takes away only one corner cut from each side of the base. There is one at each end of a side.", 1),
  ];
  const mistakes: Mistake[] = ask === "base" ? [mistake(a - cut, "That takes away one corner cut from the side. There is one at each end.", 1), ...(square ? [mistake(a / 2, "That is half the side: the cut would leave no base at all.", 0)] : [mistake(a - 2 * (b / 6), "That uses the best cut for a square sheet of the shorter side.", 0)])] : ask === "volume" ? volumeSlips : [...volumeSlips.map((m) => mistake(m.value / 1000, m.why, m.step)), mistake(volume, "That is the volume in cubic centimetres. Divide by 1000 for litres.", lastStep)];

  const sheetLabel = square ? `${a} cm square sheet` : `${a} × ${b} cm sheet`;
  const volumeCurve = `4x^3 - ${2 * (a + b)}x^2 + ${a * b}x`;
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: Math.min(a, b) / 2, label: "cut x (cm)" },
    y: { from: 0, to: Math.ceil((volume * 1.2) / 100) * 100, label: "volume (cm³)" },
    curves: [{ expr: volumeCurve, label: "V(x)" }],
    points: [{ x: cut, y: volume, label: { volume: "largest volume = ?", litres: "largest capacity = ?", base: square ? "best cut: side of the base = ?" : "best cut: longer side of the base = ?" }[ask], ref: target.id }],
  };

  return {
    story,
    question: question[ask],
    quantities,
    asked: target,
    equations: sheetEquations(square).filter((e) => e.vars.every((id) => quantities.some((q) => q.id === id))),
    relations: relations("Write the volume as a function of the cut, set dV/dx = 0, take the root that fits the sheet", ["Make the cut as big as possible", "A big cut leaves a tiny base, so the volume falls to nothing."], ["Cut a third of the shorter side", "A guess like this is not the best one; the derivative decides."], ["Set the volume itself equal to zero", "Zero volume is the least, not the most."]),
    steps,
    idea: BEST_IDEA,
    hints: ["Call the corner cut x. What are the length, width and height of the folded box in terms of x?", "Multiply them to get V(x), a cubic, and differentiate: you will get a quadratic.", "The quadratic has two roots. Only one of them leaves a base; use the second derivative to confirm it is a maximum."],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: ["square", "corner"],
    answer: numberAnswer(target, ask === "volume" ? ["cm3"] : []),
    scene: { groups: [], props: [{ kind: "shipping-crate", label: sheetLabel }], caption: `A ${sheetLabel} folded into an open ${noun}`, people: c.people },
    diagram,
  };
}

/** The solver's equations for a folded sheet; the cut's equation is blank beyond half the sheet, where a base no longer exists. */
function sheetEquations(square: boolean) {
  const cutEquation = square
    ? equation("dV/dx = 12x² − 8 × side × x + side² = 0, with the cut under half the side", ["cut", "side"], (v) => (v.cut < v.side / 2 ? 12 * v.cut ** 2 - 8 * v.side * v.cut + v.side ** 2 : NaN))
    : equation("dV/dx = 12x² − 4(a + b)x + ab = 0, with the cut under half the shorter side", ["cut", "sheetLong", "sheetShort"], (v) => (v.cut < v.sheetShort / 2 ? 12 * v.cut ** 2 - 4 * (v.sheetLong + v.sheetShort) * v.cut + v.sheetLong * v.sheetShort : NaN));
  if (square) {
    return [
      cutEquation,
      equation("base = side − 2 × cut", ["base", "side", "cut"], (v) => v.base - (v.side - 2 * v.cut)),
      equation("volume = cut × base²", ["volume", "cut", "base"], (v) => v.volume - v.cut * v.base ** 2),
      equation("litres = volume ÷ 1000", ["litres", "volume"], (v) => v.litres - v.volume / 1000),
    ];
  }
  return [
    cutEquation,
    equation("longer side of the base = longer side of the sheet − 2 × cut", ["baseLong", "sheetLong", "cut"], (v) => v.baseLong - (v.sheetLong - 2 * v.cut)),
    equation("shorter side of the base = shorter side of the sheet − 2 × cut", ["baseShort", "sheetShort", "cut"], (v) => v.baseShort - (v.sheetShort - 2 * v.cut)),
    equation("volume = cut × longer base × shorter base", ["volume", "cut", "baseLong", "baseShort"], (v) => v.volume - v.cut * v.baseLong * v.baseShort),
    equation("litres = volume ÷ 1000", ["litres", "volume"], (v) => v.litres - v.volume / 1000),
  ];
}

/* ---------- A tin that uses the least metal ---------- */

type TinAsk = "height" | "diameter" | "area";

const TIN_VOLUMES = [250, 330, 400, 425, 500, 650, 800, 1000];
const TIN_CONTENTS = ["soup", "paint", "beans", "olives", "tomatoes", "syrup"];

/** For a closed tin of fixed volume V, the area 2πr² + 2V/r is least where 4πr³ = 2V. */
const bestRadius = (volume: number) => (volume / (2 * Math.PI)) ** (1 / 3);

function tinDraft(ctx: MakeContext): Draft {
  const c = castFor(ctx);
  const volumeValue = ctx.rng.pick(TIN_VOLUMES);
  const contents = ctx.rng.pick(TIN_CONTENTS);
  const radius = bestRadius(volumeValue);
  const height = volumeValue / (Math.PI * radius ** 2);
  const area = 2 * Math.PI * radius ** 2 + 2 * Math.PI * radius * height;
  const ask = ctx.rng.pick<TinAsk>(["height", "diameter", "area"]);

  const volumeQ = quantity("volume", "volume of the tin", volumeValue, "cm3");
  const carton = quantity("carton", "tins in a carton", ctx.rng.pick([12, 24, 36]), "item", "distractor");
  const radiusQ = quantity("radius", "radius of the tin", radius, "cm", "between");
  const heightQ = quantity("height", "height of the tin", height, "cm", ask === "height" ? "asked" : "between");
  const diameterQ = quantity("diameter", "diameter of the tin", 2 * radius, "cm", "asked");
  const areaQ = quantity("area", "area of metal", area, "cm2", "asked");
  const target = ask === "height" ? heightQ : ask === "diameter" ? diameterQ : areaQ;
  const quantities = [volumeQ, carton, radiusQ, ...(ask === "diameter" ? [diameterQ] : ask === "height" ? [heightQ] : [heightQ, areaQ])];

  const story: Paragraph[] = [
    para`${c.local.name}, ${c.local.role}, is ordering closed cylindrical tins to hold ${given(volumeQ)} of ${contents}. They come ${given(carton, `${carton.value} to a carton`)}.`,
    para`The metal is cut from flat sheet and paid for by the ${key("area")}, the curved side and both ends together, so the tin should use as little as possible.`,
  ];
  const question: Record<TinAsk, Paragraph> = {
    height: para`How ${asked("tall")} should the tin be?`,
    diameter: para`What ${asked("diameter")} should the tin have?`,
    area: para`What is the ${asked("least area of metal")} one tin needs?`,
  };

  const radiusWork = `(${volumeValue} ÷ (2 × π))^(1 ÷ 3)`;
  const r = written(carried(radiusWork));
  const heightWork = `${volumeValue} ÷ (π × ${r}^2)`;
  const heightP = written(carried(heightWork));
  const steps: Step[] = [
    withWrong(
      {
        say: "The volume fixes the height, h = V ÷ πr², so the metal area is a function of r alone. Set its derivative to zero. The second derivative, 4π + 4V ÷ r³, is positive, so this is a minimum.",
        show: "A = 2πr² + 2V ÷ r, so dA/dr = 4πr − 2V ÷ r² = 0, which gives r³ = V ÷ 2π",
        work: radiusWork,
        value: radius,
        unit: "cm",
        finds: "radius",
      },
      [
        [`(${volumeValue} ÷ (4 × π))^(1 ÷ 3)`, "That forgets that the 2 in 2V comes through: 4πr³ = 2V, so r³ = V ÷ 2π."],
        [`(${volumeValue} ÷ π)^(1 ÷ 3)`, "That divides by π only, leaving out the 2."],
        [`(${volumeValue} ÷ (2 × π))^(1 ÷ 2)`, "The radius comes from r³, so take a cube root, not a square root."],
      ],
    ),
  ];
  if (ask === "diameter") {
    steps.push(withWrong({ say: "The diameter is twice the radius.", work: `2 × ${r}`, value: 2 * radius, unit: "cm", finds: "diameter" }, [[r, "That is the radius. The diameter is twice as much."]]));
  } else {
    steps.push(withWrong({ say: "The height follows from the volume of a cylinder.", show: "h = V ÷ πr²", work: heightWork, value: height, unit: "cm", finds: "height" }, [[`${volumeValue} ÷ (2 × π × ${r}^2)`, "A cylinder's volume is πr²h, with no 2."], [`${volumeValue} ÷ (π × ${r})`, "The radius is squared in the volume of a cylinder."]]));
  }
  if (ask === "area") {
    steps.push(withWrong({ say: "The metal is the curved side plus the two ends.", show: "A = 2πrh + 2πr²", work: `2 × π × ${r} × ${heightP} + 2 × π × ${r}^2`, value: area, unit: "cm2", finds: "area" }, [[`2 × π × ${r} × ${heightP} + π × ${r}^2`, "There are two ends, top and bottom."], [`2 × π × ${r} × ${heightP}`, "That is the curved side alone; add both ends."]]));
  }

  const smallRadius = (volumeValue / (4 * Math.PI)) ** (1 / 3);
  const smallHeight = volumeValue / (Math.PI * smallRadius ** 2);
  const mistakes: Mistake[] =
    ask === "height"
      ? [mistake(radius, "That is the radius. The least-metal tin is twice as tall as its radius.", 0), mistake(smallHeight, "That comes from r³ = V ÷ 4π: the 2 in 2V was lost when setting the derivative to zero.", 0), mistake(volumeValue / (Math.PI * radius), "That leaves the square off the radius in the volume formula.", 1)]
      : ask === "diameter"
        ? [mistake(radius, "That is the radius. The diameter is twice as big.", 1), mistake(2 * smallRadius, "That comes from r³ = V ÷ 4π, which loses the 2 in 2V.", 0), mistake(4 * radius, "The diameter is twice the radius, not four times.", 1)]
        : [mistake(2 * Math.PI * radius * height, "That is the curved side only. A closed tin has two ends as well.", 2), mistake(2 * Math.PI * radius * height + Math.PI * radius ** 2, "That counts one end only; the tin is closed at both.", 2), mistake(2 * Math.PI * smallRadius ** 2 + (2 * volumeValue) / smallRadius, "That uses r³ = V ÷ 4π, which loses the 2 in 2V.", 0)];

  const minimum = 2 * Math.PI * radius ** 2 + (2 * volumeValue) / radius;
  const diagram: Diagram = {
    kind: "graph",
    x: { from: Number((radius * 0.6).toFixed(1)), to: Number((radius * 1.8).toFixed(1)), label: "radius r (cm)" },
    y: { from: Math.floor((minimum * 0.9) / 10) * 10, to: Math.ceil((minimum * 1.5) / 10) * 10, label: "metal area (cm²)" },
    curves: [{ expr: `6.28x^2 + ${2 * volumeValue}/x`, label: "A(r)" }],
    points: [{ x: radius, y: minimum, label: { height: "least metal: height = ?", diameter: "least metal: diameter = ?", area: "least metal = ?" }[ask], ref: target.id }],
  };

  return {
    story,
    question: question[ask],
    quantities,
    asked: target,
    equations: [
      equation("dA/dr = 4πr − 2V ÷ r² = 0 at the least metal", ["radius", "volume"], (v) => 4 * Math.PI * v.radius ** 3 - 2 * v.volume),
      equation("volume = π r² h", ["volume", "radius", "height"], (v) => v.volume - Math.PI * v.radius ** 2 * v.height),
      equation("diameter = 2 × radius", ["diameter", "radius"], (v) => v.diameter - 2 * v.radius),
      equation("area = 2πr² + 2πrh", ["area", "radius", "height"], (v) => v.area - 2 * Math.PI * v.radius ** 2 - 2 * Math.PI * v.radius * v.height),
    ].filter((e) => e.vars.every((id) => quantities.some((q) => q.id === id))),
    relations: relations("Write the area using r alone (h = V ÷ πr²), set dA/dr = 0, check the second derivative is positive", ["Make the tin as wide as possible", "A very wide, flat tin has a huge top and bottom: that uses more metal, not less."], ["Make the height equal to the radius", "The best height is twice the radius, which the derivative shows."], ["Set the area equal to zero", "A tin always needs some metal; the area is never zero."]),
    steps,
    idea: BEST_IDEA,
    hints: ["The volume is fixed, so the height can be written in terms of the radius. Then the metal area depends on r alone.", "Differentiate the area with respect to r and set it equal to zero.", "Is the second derivative positive? Then it is a minimum, which is what we want here."],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: ["area", "metal"],
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: "chalkboard-graph", label: "metal area against radius" }], caption: `A tin of ${volumeValue} cm³ that uses the least metal`, people: c.people },
    diagram,
  };
}

const optimise: Generator = {
  id: "university.calculus.optimise",
  level: "university",
  topic: TOPIC,
  title: "The best value",
  frames: ["paddock", "stall", "dig", "box", "crate", "toolbox", "tin"],
  make(ctx, frame) {
    if (frame === "tin") return tinDraft(ctx);
    if (frame === "box" || frame === "crate" || frame === "toolbox") return sheetDraft(ctx, frame);
    return optimiseFence(frame as FenceFrame)(ctx);
  },
};

/* ---------- Related rates ---------- */

type ConeFrame = "tank" | "funnel" | "pile";
type SlideFrame = "ladder" | "quay";

type ConeSetting = {
  /** The unit the story gives the flow in, so the answer needs a conversion to cubic metres a second. */
  unit: UnitId;
  flows: number[];
  rims: number[];
  fulls: number[];
  pitches: number[];
  depths: number[];
};

const steps5 = (from: number, to: number, by: number) => Array.from({ length: Math.floor((to - from) / by) + 1 }, (_, i) => from + i * by);

/**
 * Flows are multiples that make a whole number of thousandths of a cubic
 * metre a second, and the depths are shallow enough for the rise to be a
 * speed a reader can feel, so no number in the worked steps needs more than
 * three decimals. A pile's slope is the angle dry grain settles at, 24 to 34
 * degrees, which is a radius of 1.5 to 2.2 times the height.
 */
const CONE_SETTINGS: Record<ConeFrame, ConeSetting> = {
  tank: { unit: "ls", flows: steps5(5, 40, 5), rims: [1.5, 2, 2.5, 3], fulls: [2.5, 3, 4], pitches: [], depths: [1, 1.5, 2, 2.5] },
  funnel: { unit: "lmin", flows: steps5(3000, 15000, 600), rims: [2, 2.5, 3], fulls: [3, 4, 5], pitches: [], depths: [1.5, 2, 2.5, 3] },
  pile: { unit: "lmin", flows: steps5(3000, 15000, 600), rims: [], fulls: [], pitches: [1.5, 1.6, 1.8, 2, 2.2], depths: [1.5, 2, 2.5, 3, 3.5, 4] },
};

const toCubicMetres = (value: number, unit: UnitId) => value * UNITS[unit].toBase;

/** A rise is a few millimetres a second, so the answers are asked in them. */
const MILLIMETRES_PER_METRE = 1000;

type ConeNumbers = { flow: number; rim: number; full: number; pitch: number; depth: number; flowSI: number; surface: number; rise: number };

/** Draws a cone that takes a believable time to fill (a minute to half an hour) to the depth asked about. */
function coneNumbers(ctx: MakeContext, frame: ConeFrame): ConeNumbers {
  const setting = CONE_SETTINGS[frame];
  let found: ConeNumbers | undefined;
  for (let tries = 0; tries < 400 && !found; tries++) {
    const flow = ctx.rng.pick(setting.flows);
    const rim = frame === "pile" ? 0 : ctx.rng.pick(setting.rims);
    const full = frame === "pile" ? 0 : ctx.rng.pick(setting.fulls);
    const pitch = frame === "pile" ? ctx.rng.pick(setting.pitches) : rim / full;
    const depth = ctx.rng.pick(setting.depths);
    const flowSI = toCubicMetres(flow, setting.unit);
    const surface = Math.PI * (pitch * depth) ** 2;
    const rise = flowSI / surface;
    const spread = pitch * rise;
    const printed = [pitch, depth, flowSI, surface, rise * MILLIMETRES_PER_METRE, spread * MILLIMETRES_PER_METRE].map(forReader);
    // Two different quantities printed almost, but not quite, alike would read as one number carried forward wrongly.
    const apart = printed.every((x, i) => printed.every((y, j) => j <= i || x === y || Math.abs(x - y) > 0.01 * Math.max(x, y)));
    // A fill that takes under a minute reads as a hose in a bucket, not a tank.
    const seconds = (surface * depth) / 3 / flowSI;
    const comfortable = apart && seconds >= 60 && seconds <= 1800 && rise >= 0.001;
    if (comfortable && (frame === "pile" || depth <= 0.8 * full)) found = { flow, rim, full, pitch, depth, flowSI, surface, rise };
  }
  if (!found) throw new Error(`related-rates: no comfortable ${frame} found`);
  return found;
}

/** What the cone's level is called: contents have a depth, a pile has a height. */
const levelWord = (frame: ConeFrame) => (frame === "pile" ? "height" : "depth");

/**
 * A cone-shaped tank or hopper, point down, or a pile that keeps its slope:
 * the surface radius is always `pitch` times the depth. The story asks about
 * a moment shortly after the start, when the depth is still small.
 */
function coneDraft(ctx: MakeContext, frame: ConeFrame): Draft {
  const c = castFor(ctx);
  const setting = CONE_SETTINGS[frame];
  const ask = ctx.rng.pick(["rise", "spread"] as const);
  const n = coneNumbers(ctx, frame);
  const spreadValue = n.pitch * n.rise;
  const level = levelWord(frame);
  const pile = frame === "pile";

  const flowQ = quantity("flow", pile ? "rate the pile grows" : "rate it fills", n.flow, setting.unit);
  const rimQ = quantity("rim", "radius of the top", n.rim, "m");
  const fullQ = quantity("full", "full depth", n.full, "m");
  const pitchQ = quantity("pitch", "radius of the pile for each metre of height", n.pitch, "none");
  const depthQ = quantity("depth", pile ? "height of the pile" : "depth of the contents", n.depth, "m");
  const flowSI = quantity("flowSI", "rate in cubic metres a second", n.flowSI, "m3s", "between");
  const surfaceQ = quantity("surface", pile ? "area of the pile's base" : "area of the surface", n.surface, "m2", "between");
  const riseQ = quantity("rise", pile ? "rate the height grows" : "rate the depth rises", n.rise * MILLIMETRES_PER_METRE, "mms", ask === "rise" ? "asked" : "between");
  const spreadQ = quantity("spread", pile ? "rate the base widens" : "rate the surface widens", spreadValue * MILLIMETRES_PER_METRE, "mms", "asked");
  const target = ask === "rise" ? riseQ : spreadQ;
  const asideQ = frame === "tank" ? quantity("aside", "temperature of the water", ctx.rng.int(8, 22), "degC", "distractor") : frame === "funnel" ? quantity("aside", "thickness of the steel", ctx.rng.pick([3, 4, 5]), "mm", "distractor") : quantity("aside", "width of the belt", ctx.rng.pick([0.6, 0.8, 1]), "m", "distractor");

  const quantities = [flowQ, ...(pile ? [pitchQ] : [rimQ, fullQ]), depthQ, asideQ, flowSI, surfaceQ, riseQ, ...(ask === "rise" ? [] : [spreadQ])];
  const story = coneStory(c, ctx, frame, { flowQ, rimQ, fullQ, pitchQ, depthQ, asideQ });
  const question: Record<"rise" | "spread", Paragraph> = {
    rise: pile ? para`How fast is the ${asked("height")} of the pile growing at that moment, in millimetres a second?` : para`How fast is the ${asked("depth")} rising at that moment, in millimetres a second?`,
    spread: pile ? para`How fast is the ${asked("radius of the pile's base")} growing at that moment, in millimetres a second?` : para`How fast is the ${asked("radius of the surface")} growing at that moment, in millimetres a second?`,
  };

  const slope = pile ? written(n.pitch) : `${written(n.rim)} ÷ ${written(n.full)}`;
  const conversion = setting.unit === "ls" ? `${n.flow} ÷ 1000` : `${n.flow} ÷ 1000 ÷ 60`;
  const kh = `${written(n.pitch)} × ${written(n.depth)}`;
  const flowP = lit(carried(conversion));
  const surfaceP = lit(carried(`π × (${kh})^2`));
  const riseWork = `${flowP} ÷ ${surfaceP} × 1000`;
  const riseP = written(carried(riseWork));
  const areaWords = pile ? "the area of the pile's base" : "the area of the surface at the depth reached";
  const steps: Step[] = [
    withWrong({ say: "Change the flow to cubic metres a second, since the lengths are in metres.", work: conversion, value: n.flowSI, unit: "m3s", finds: "flowSI" }, [
      [`${n.flow}`, `Litres need converting: 1 m³ is 1000 litres${setting.unit === "lmin" ? ", and a minute is 60 seconds" : ""}.`],
      [`${n.flow} × 1000`, "That goes the wrong way: a litre is smaller than a cubic metre."],
    ]),
    withWrong(
      {
        say: `The volume is V = (π/3)k²h³, where k is the radius divided by the ${level}, so dV/dh = πk²h². That is ${areaWords}, and the chain rule gives dV/dt = (dV/dh)(dh/dt).`,
        show: `V = (π/3)(${slope})²h³, so dV/dt = π(${slope})²h² × dh/dt`,
        work: `π × (${kh})^2`,
        value: n.surface,
        unit: "m2",
        finds: "surface",
      },
      [
        [`(π ÷ 3) × (${kh})^2`, `That keeps the π/3, but differentiating h³ brings down a 3 that cancels the 1/3.`],
        pile ? [`π × ${written(n.depth)}^2`, "That leaves the slope out: the radius of the base is k times the height, not the height itself."] : [`π × ${written(n.rim)}^2`, "That is the area of the full top, not of the surface at the depth reached."],
      ],
    ),
    withWrong({ say: `Divide the rate the volume grows by the area, and change metres a second to millimetres a second.`, show: "dh/dt = (dV/dt) ÷ (πk²h²)", work: riseWork, value: n.rise * MILLIMETRES_PER_METRE, unit: "mms", finds: "rise" }, [
      [`${flowP} × ${surfaceP} × 1000`, `The rate of rise is the flow divided by the area, not multiplied.`],
      [`${flowP} ÷ ${surfaceP}`, "That is in metres a second. The question asks for millimetres a second, so multiply by 1000."],
    ]),
  ];
  if (ask === "spread") {
    steps.push(withWrong({ say: `The radius of the ${pile ? "base" : "surface"} is k times the ${level}, so it grows k times as fast.`, show: "r = kh, so dr/dt = k × dh/dt", work: `${written(n.pitch)} × ${riseP}`, value: spreadValue * MILLIMETRES_PER_METRE, unit: "mms", finds: "spread" }, [[`${riseP}`, `That is the rate of the ${level}, not of the radius.`], [`${riseP} ÷ ${written(n.pitch)}`, `The radius is k times the ${level}, so multiply by k.`]]));
  }

  const flowSlip = setting.unit === "ls" ? mistake((n.flow / n.surface) * MILLIMETRES_PER_METRE, "That leaves the flow in litres a second. Change it to cubic metres a second first.", 0) : mistake((n.flow / 60 / n.surface) * MILLIMETRES_PER_METRE, "That changes minutes to seconds but leaves the flow in litres. A cubic metre is 1000 litres.", 0);
  const wrongArea = pile ? mistake((n.flowSI / (Math.PI * n.depth ** 2)) * MILLIMETRES_PER_METRE, "That leaves the slope out of the area: the radius of the base is k times the height, not the height itself.", 1) : mistake((n.flowSI / (Math.PI * n.rim ** 2)) * MILLIMETRES_PER_METRE, "That divides by the area of the full top of the cone, not the area of the surface at this depth.", 1);
  const riseSlips = [
    flowSlip,
    wrongArea,
    mistake(3 * n.rise * MILLIMETRES_PER_METRE, `That treats the radius as fixed when differentiating, as if V were (π/3)r²h. The radius grows with the ${level}, so V goes as h³ and the 3 that comes down cancels the 1/3.`, 1),
    mistake(n.flowSI * n.surface * MILLIMETRES_PER_METRE, `That multiplies the flow by the area. The ${level} grows more slowly the wider the ${pile ? "base" : "surface"} is, so divide.`, 2),
  ];
  const mistakes = ask === "rise" ? riseSlips : [mistake(n.rise * MILLIMETRES_PER_METRE, `That is how fast the ${level} grows. The radius grows k times as fast.`, 3), mistake((n.rise * MILLIMETRES_PER_METRE) / n.pitch, `The radius is k times the ${level}, so its rate is k times as big, not 1/k.`, 3), ...riseSlips.map((m) => mistake(m.value * n.pitch, m.why, m.step))];

  return {
    story,
    question: question[ask],
    quantities,
    asked: target,
    equations: [
      equation("flow in m³ a second = flow × the unit's size", ["flowSI", "flow"], (v) => v.flowSI - v.flow * UNITS[setting.unit].toBase),
      pile ? equation("surface = π(kh)²", ["surface", "pitch", "depth"], (v) => v.surface - Math.PI * (v.pitch * v.depth) ** 2) : equation("surface = π(Rh ÷ H)²", ["surface", "rim", "full", "depth"], (v) => v.surface - Math.PI * ((v.rim * v.depth) / v.full) ** 2),
      equation("dV/dt = surface × dh/dt, with dh/dt in mm a second", ["flowSI", "surface", "rise"], (v) => v.flowSI - (v.surface * v.rise) / MILLIMETRES_PER_METRE),
      pile ? equation("dr/dt = k × dh/dt", ["spread", "pitch", "rise"], (v) => v.spread - v.pitch * v.rise) : equation("dr/dt = (R ÷ H) × dh/dt", ["spread", "rim", "full", "rise"], (v) => v.spread - (v.rim / v.full) * v.rise),
    ].filter((e) => e.vars.every((id) => quantities.some((q) => q.id === id))),
    relations: pile
      ? relations("dV/dt = (dV/dh)(dh/dt), and dV/dh is the area of the pile's base", ["dV/dt = V ÷ t, the volume so far over the time", "That is an average over the whole build-up. The question asks for the rate at one moment."], ["dh/dt = dV/dt × the area of the base", "The height grows more slowly when the base is wide, so divide by the area."], ["dh/dt = dV/dt ÷ the height", "A volume a second divided by a length is not a speed. It has to be divided by an area."])
      : relations("dV/dt = (dV/dh)(dh/dt), and dV/dh is the area of the surface", ["dV/dt = V ÷ t, the volume so far over the time", "That is an average over the whole fill. The question asks for the rate at one moment."], ["dh/dt = dV/dt × the area of the surface", "The depth rises more slowly when the surface is wide, so divide by the area."], ["dh/dt = dV/dt ÷ the area of the full top", "The surface is smaller than the top until the cone is full."]),
    steps,
    idea: "When two quantities are tied by a formula, differentiate the formula with respect to time: the chain rule connects their rates.",
    hints: [
      `Write the volume of the cone in terms of the ${level} alone, using the proportion between radius and ${level}.`,
      "Differentiate with respect to time. The chain rule brings in dh/dt.",
      `dV/dh is ${areaWords}, so divide the flow by that. Convert the flow to cubic metres a second first, and the answer to millimetres a second at the end.`,
    ],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: { tank: ["cone-shaped", "empty"], funnel: ["funnel", "empty"], pile: ["cone-shaped", "grows"] }[frame],
    answer: { ...numberAnswer(target), units: ["mms"] },
    scene: { groups: [], props: [pile ? { kind: "conveyor-belt", label: `radius = ${written(n.pitch)} × height` } : { kind: "cone-tank", label: `${written(n.full)} m deep` }], caption: pile ? "A cone-shaped pile that grows" : "A cone filling from the point up", people: c.people },
    diagram: coneDiagram(frame, ask, n),
  };
}

/** The cone in section: a tank or hopper with its point down and the level marked, or a pile with its slope and its height. */
function coneDiagram(frame: ConeFrame, ask: "rise" | "spread", n: ConeNumbers): Diagram {
  const level = levelWord(frame);
  if (frame === "pile") {
    const radius = n.pitch * n.depth;
    return {
      kind: "triangle",
      a: radius,
      b: n.depth,
      c: Math.hypot(radius, n.depth),
      unit: "m",
      labels: { a: ask === "spread" ? `r = ${written(n.pitch)}h, dr/dt = ?` : `r = ${written(n.pitch)}h`, b: ask === "rise" ? `h = ${written(n.depth)} m, dh/dt = ?` : `h = ${written(n.depth)} m`, c: "" },
      refs: { a: "pitch", b: "depth" },
      right: true,
    };
  }
  return {
    kind: "triangle",
    a: n.rim,
    b: n.full,
    c: Math.hypot(n.rim, n.full),
    unit: "m",
    labels: { a: `R = ${written(n.rim)} m`, b: `H = ${written(n.full)} m`, c: "" },
    refs: { a: "rim", b: "full" },
    right: true,
    flip: true,
    level: { at: n.depth / n.full, label: ask === "rise" ? `${level} ${written(n.depth)} m, dh/dt = ?` : `${level} ${written(n.depth)} m, dr/dt = ?`, ref: "depth" },
  };
}

type ConeParts = { flowQ: Quantity; rimQ: Quantity; fullQ: Quantity; pitchQ: Quantity; depthQ: Quantity; asideQ: Quantity };

function coneStory(c: Cast, ctx: MakeContext, frame: ConeFrame, parts: ConeParts): Paragraph[] {
  const w: World = worldOf(ctx.world);
  const { flowQ, rimQ, fullQ, pitchQ, depthQ, asideQ } = parts;
  if (frame === "tank")
    return [
      para`${c.local.name}, ${c.local.role}, looks after a ${key("cone-shaped")} tank ${w.at}, standing point down. Its top is a circle of radius ${given(rimQ)} and it is ${given(fullQ)} deep. The water in it is ${given(asideQ)}.`,
      para`The tank starts ${key("empty")} and a pump fills it at a steady ${given(flowQ)}. At the moment when the water is ${given(depthQ)} deep, ${c.local.they} ${c.local.does("check")} the level.`,
    ];
  if (frame === "funnel")
    return [
      para`A ${key("funnel")}-shaped grain hopper stands ${w.at}, point down. Its top is a circle of radius ${given(rimQ)} and it is ${given(fullQ)} deep, made of steel plate ${given(asideQ)} thick.`,
      para`It starts ${key("empty")} and a screw auger feeds grain in at a steady ${given(flowQ)}, filling it from the point upward. When the grain is ${given(depthQ)} deep, ${c.friend.run} ${c.friend.does("look")} at the level.`,
    ];
  return [
    para`A conveyor belt ${given(asideQ)} wide drops dry grain ${w.at}, building a ${key("cone-shaped")} pile. Loose grain settles at a fixed slope, so the radius of the pile's base is always ${given(pitchQ)} times its height.`,
    para`The pile starts from bare ground and ${key("grows")} at a steady ${given(flowQ)}. ${c.local.name}, ${c.local.role}, measures it when the pile is ${given(depthQ)} high.`,
  ];
}

/* ---------- Ladders and boats: right-angled rates ---------- */

type SlideSetting = { prop: Prop["kind"] };

const SLIDE_SETTINGS: Record<SlideFrame, SlideSetting> = { ladder: { prop: "ladder-wall" }, quay: { prop: "quay-wall" } };

/** A rope length and cleat height whose rope is clearly slanted, so the boat moves visibly faster than the rope is hauled. */
function steepRope(ctx: MakeContext): { hauled: number; height: number } {
  const hauled = ctx.rng.pick([5, 6, 8, 10]);
  const options = [2, 2.5, 3, 4].filter((h) => h / hauled >= 0.3 && h < hauled);
  return { hauled, height: ctx.rng.pick(options) };
}

/**
 * A ladder whose foot slides away from a wall at a steady speed (how fast the
 * top falls), or a boat hauled in by a rope over a quay (how fast the boat
 * moves). Either way the two legs and the slanting length make a right
 * triangle, and differentiating x² + y² = L² ties the speeds together.
 */
function slideDraft(ctx: MakeContext, frame: SlideFrame): Draft {
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const speedValue = Number((between(ctx.rng, 5, 20) / 10).toFixed(1));
  const speed = quantity("speed", frame === "ladder" ? "speed of the foot" : "speed the rope is hauled in", speedValue, "ms");

  if (frame === "ladder") {
    const length = ctx.rng.pick([4, 4.5, 5, 5.5, 6, 6.5]);
    const foot = Number(((length * between(ctx.rng, 30, 80)) / 100).toFixed(1));
    const top = Math.sqrt(length ** 2 - foot ** 2);
    const fall = (foot * speedValue) / top;
    const topP = written(carried(`√(${written(length)}^2 − ${written(foot)}^2)`));
    const lengthQ = quantity("length", "length of the ladder", length, "m");
    const footQ = quantity("foot", "distance of the foot from the wall", foot, "m");
    const topQ = quantity("top", "height of the top", top, "m", "between");
    const fallQ = quantity("fall", "speed of the top", fall, "ms", "asked");
    const mass = quantity("mass", "mass of the ladder", between(ctx.rng, 8, 20), "kg", "distractor");
    const story = [
      para`${c.local.name}, ${c.local.role}, has a ${key("ladder")} ${given(lengthQ)} long, weighing ${given(mass)}, leaning against a vertical wall ${w.at}. The floor is polished and the foot has started to slip away from the wall.`,
      para`At the moment when the foot is ${given(footQ)} from the wall, it is sliding away at ${given(speed)}, and the top is still touching the wall as it slides down.`,
    ];
    return slideResult(c, frame, {
      story,
      question: para`How fast is the ${asked("top of the ladder")} moving down the wall at that moment?`,
      quantities: [lengthQ, footQ, speed, mass, topQ, fallQ],
      asked: fallQ,
      equations: [equation("top² = ladder² − foot²", ["top", "length", "foot"], (v) => v.top ** 2 - (v.length ** 2 - v.foot ** 2)), equation("differentiating x² + y² = L²: x × dx/dt + y × dy/dt = 0", ["fall", "foot", "speed", "top"], (v) => v.top * v.fall - v.foot * v.speed)],
      steps: [
        withWrong({ say: "The foot, the wall and the ladder make a right triangle, so the height of the top follows from Pythagoras.", show: "x² + y² = L²", work: `√(${written(length)}^2 − ${written(foot)}^2)`, value: top, unit: "m", finds: "top" }, [[`${written(length)} − ${written(foot)}`, "Subtract the squares, not the lengths."], [`√(${written(length)}^2 + ${written(foot)}^2)`, "The ladder is the long side, so the squares are subtracted."]]),
        withWrong({ say: "Differentiate x² + y² = L² with respect to time, where L is fixed, and solve for the speed of the top.", show: "2x(dx/dt) + 2y(dy/dt) = 0, so dy/dt = −x(dx/dt) ÷ y", work: `${written(foot)} × ${written(speedValue)} ÷ ${topP}`, value: fall, unit: "ms", finds: "fall" }, [[`${topP} × ${written(speedValue)} ÷ ${written(foot)}`, "That swaps x and y: the top moves faster when it is low and the foot is far out."], [`${written(speedValue)}`, "The top does not fall at the same speed as the foot slides."], [`${written(foot)} × ${written(speedValue)} ÷ ${written(length)}`, "That divides by the length of the ladder; the height y belongs there."]]),
      ],
      slips: [mistake(speedValue, "The top does not fall at the same speed as the foot moves: the two speeds are tied by x ÷ y.", 1), mistake((top * speedValue) / foot, "That swaps x and y. The top moves faster when it is low.", 1), mistake((foot * speedValue) / length, "That divides by the ladder's length. The speed ratio is x ÷ y, the two legs.", 1)],
      diagram: { kind: "triangle", a: foot, b: top, c: length, unit: "m", labels: { a: `x = ${written(foot)} m, dx/dt = ${written(speedValue)} m/s`, b: "y: dy/dt = ?", c: `L = ${written(length)} m` }, refs: { a: "foot", b: "top", c: "length" }, right: true },
      key: ["ladder", "wall"],
      caption: `A ladder ${written(length)} m long sliding down a wall`,
      label: `${written(length)} m ladder`,
    });
  }

  const { hauled, height } = steepRope(ctx);
  const along = Math.sqrt(hauled ** 2 - height ** 2);
  const boat = (hauled * speedValue) / along;
  const gapP = written(carried(`√(${written(hauled)}^2 − ${written(height)}^2)`));
  const ropeQ = quantity("rope", "length of rope out", hauled, "m");
  const heightQ = quantity("height", "height of the cleat above the bow", height, "m");
  const gapQ = quantity("gap", "distance from the boat to the quay wall", along, "m", "between");
  const boatQ = quantity("boat", "speed of the boat", boat, "ms", "asked");
  const crew = quantity("crew", "crew aboard", between(ctx.rng, 2, 6), "item", "distractor");
  const story = [
    para`A small boat with ${given(crew, `${crew.value} crew`)} aboard is being hauled in to a ${key("quay")} wall by a rope that runs from its bow to a cleat on the top of the wall, ${given(heightQ)} above the bow.`,
    para`${c.local.name}, ${c.local.role}, pulls the rope in at a steady ${given(speed)}. At the moment when ${given(ropeQ)} of rope is still out, the rope is taut and straight.`,
  ];
  return slideResult(c, frame, {
    story,
    question: para`How fast is the ${asked("boat")} moving towards the wall at that moment?`,
    quantities: [ropeQ, heightQ, speed, crew, gapQ, boatQ],
    asked: boatQ,
    equations: [equation("gap² = rope² − height²", ["gap", "rope", "height"], (v) => v.gap ** 2 - (v.rope ** 2 - v.height ** 2)), equation("differentiating x² + h² = s²: x × dx/dt = s × ds/dt", ["boat", "gap", "rope", "speed"], (v) => v.gap * v.boat - v.rope * v.speed)],
    steps: [
      withWrong({ say: "The rope, the wall and the water level make a right triangle, so the distance from the boat to the wall follows from Pythagoras.", show: "x² + h² = s²", work: `√(${written(hauled)}^2 − ${written(height)}^2)`, value: along, unit: "m", finds: "gap" }, [[`${written(hauled)} − ${written(height)}`, "Subtract the squares, not the lengths."]]),
      withWrong({ say: "Differentiate x² + h² = s² with respect to time, where the height h is fixed, and solve for the speed of the boat.", show: "2x(dx/dt) = 2s(ds/dt), so |dx/dt| = s × |ds/dt| ÷ x", work: `${written(hauled)} × ${written(speedValue)} ÷ ${gapP}`, value: boat, unit: "ms", finds: "boat" }, [[`${written(speedValue)}`, "The boat does not move at the speed of the rope: the rope is slanted."], [`${gapP} × ${written(speedValue)} ÷ ${written(hauled)}`, "That swaps the rope and the distance. The boat moves faster than the rope, not slower."]]),
    ],
    slips: [mistake(speedValue, "The boat moves faster than the rope is hauled, because the rope is slanted: the speeds are tied by s ÷ x.", 1), mistake((along * speedValue) / hauled, "That swaps s and x. The boat is quicker than the rope, so the ratio must be above 1.", 1), mistake((height * speedValue) / along, "That uses the height of the cleat instead of the rope's length.", 1)],
    diagram: { kind: "triangle", a: along, b: height, c: hauled, unit: "m", labels: { a: "x: dx/dt = ?", b: `h = ${written(height)} m`, c: `s = ${written(hauled)} m, hauled at ${written(speedValue)} m/s` }, refs: { a: "gap", b: "height", c: "rope" }, right: true },
    key: ["quay", "rope"],
    caption: "A boat hauled in towards a quay wall",
    label: `${written(hauled)} m of rope out`,
  });
}

type SlideParts = {
  story: Paragraph[];
  question: Paragraph;
  quantities: Quantity[];
  asked: Quantity;
  equations: Draft["equations"];
  steps: Step[];
  slips: Mistake[];
  diagram: Diagram;
  key: string[];
  caption: string;
  label: string;
};

function slideResult(c: Cast, frame: SlideFrame, parts: SlideParts): Draft {
  return {
    story: parts.story,
    question: parts.question,
    quantities: parts.quantities,
    asked: parts.asked,
    equations: parts.equations,
    relations: frame === "ladder"
      ? relations("Differentiate x² + y² = L² with respect to time", ["Speed of the top = speed of the foot", "The ladder is slanted, so the two ends do not move at the same speed."], ["Divide the distance by the time", "That gives an average speed over a trip; the question asks for the speed at one moment."], ["The speeds are tied by the ratio of the two legs, the wrong way round", "Check which end moves faster: the one that is far from the corner is slower."])
      : relations("Differentiate x² + h² = s² with respect to time", ["Speed of the boat = speed of the rope", "The rope is slanted, so the boat and the rope do not move at the same speed."], ["Divide the distance by the time", "That gives an average speed over a trip; the question asks for the speed at one moment."], ["The speeds are tied by the ratio of the rope to the distance, the wrong way round", "The boat moves faster than the rope is hauled, so the ratio must be above 1."]),
    steps: parts.steps,
    idea: "When two lengths are tied by a formula, differentiate the formula with respect to time: the chain rule connects their speeds.",
    hints: ["Draw the right triangle and name its sides, marking which of them change with time and which stay fixed.", "Write the relation between the sides, then differentiate it with respect to time.", "Put in the numbers at the moment asked about, after differentiating, not before."],
    mistakes: distinctSlips(parts.asked.value, parts.slips),
    keyWords: parts.key,
    answer: { ...numberAnswer(parts.asked), units: ["ms"] },
    scene: { groups: [], props: [{ kind: SLIDE_SETTINGS[frame].prop, label: frame === "ladder" ? parts.label : undefined }], caption: parts.caption, people: c.people },
    diagram: parts.diagram,
  };
}

const relatedRates: Generator = {
  id: "university.calculus.related-rates",
  level: "university",
  topic: TOPIC,
  title: "Rates tied together",
  frames: ["tank", "funnel", "pile", "ladder", "quay"],
  // A hopper of several cubic metres fed by an auger belongs on a farm, and a cone tank of that size on a site, farm or quay.
  frameWorlds: { quay: ["harbour"], funnel: ["farm"], pile: ["farm", "harbour"], tank: ["farm", "construction", "harbour", "laboratory"] },
  make(ctx, frame) {
    if (frame === "ladder" || frame === "quay") return slideDraft(ctx, frame);
    return coneDraft(ctx, frame as ConeFrame);
  },
};

export const CALCULUS: Generator[] = [optimise, relatedRates, ...RATE_OF_CHANGE];
