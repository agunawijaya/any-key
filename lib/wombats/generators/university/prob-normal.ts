import type { Rng } from "../../../kit/rng";
import { asked, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { erf, evaluate, shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Answer, Diagram, Draft, Equation, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { article, capitalise } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { carriesStale, differentWrongs, distinctSlips, firstGood, lit, numberAnswer, withWrong, written } from "./la-prob-kit";
import { sensibleMistakes } from "../middle/sensible-mistakes";

/*
 * The normal distribution in four settings (pins from a production line,
 * journey times, fill volumes, masses). A problem asks for a percentage below
 * or above a limit, between two limits, or the value that cuts off a given
 * share at the bottom or the top of the distribution. The working standardises
 * to z and reads the area with Φ(z) = ½(1 + erf(z ÷ √2)).
 */

const TOPIC = "linear-algebra-probability";

type Ask = "below" | "above" | "between" | "lowest" | "highest";

const ASKS: Ask[] = ["below", "above", "between", "lowest", "highest"];

/** Shares with a familiar z, for the questions that ask for the value cutting one off. */
const SHARES = [1, 2.5, 5, 10, 15, 20, 25];

/** The most the printed working may stray from the exact answer: well inside the book's one percent. */
const WORKING_SHARE = 0.008;

/* ---------- The standard normal curve ---------- */

const cdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

const percentBelow = (z: number) => 100 * cdf(z);

/** The z with `area` to its left, by bisection on Φ. */
function inverseCdf(area: number): number {
  let [lo, hi] = [-8, 8];
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) < area) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/* ---------- The four settings ---------- */

type Words = {
  noun: string;
  plural: string;
  /** What is measured: "length", "journey time". */
  measure: string;
  /** A value of the measurement as the story writes it: "24.93 mm", "34 minutes". */
  text: (n: number) => string;
  below: (limit: Run) => Run[];
  above: (limit: Run) => Run[];
  between: (low: Run, high: Run) => Run[];
  lowest: (share: Run, c: Cast) => { clause: Run[]; ask: Run[] };
  highest: (share: Run, c: Cast) => { clause: Run[]; ask: Run[] };
  intro: (c: Cast, w: { at: string }, mean: Run, sd: Run) => Paragraph;
  distractor: { id: string; label: string; unit: UnitId; values: number[]; sentence: (q: Quantity) => Run[] };
  caption: string;
  keyWords: string[];
  propLabel: string;
};

type Setting = {
  worlds: WorldId[];
  unit: UnitId;
  /** The finest step a stated limit moves in, and the decimals that needs. */
  resolution: number;
  decimals: number;
  mean: (rng: Rng, world: WorldId) => number;
  sds: number[];
  prop: Prop["kind"];
  words: (world: WorldId) => Words;
};

const minutes = (n: number) => `${shown(n)} ${n === 1 ? "minute" : "minutes"}`;

const MASS_THINGS: Partial<Record<WorldId, { one: string; many: string; mean: number }>> = {
  bakery: { one: "loaf", many: "loaves", mean: 400 },
  farm: { one: "egg", many: "eggs", mean: 60 },
  market: { one: "apple", many: "apples", mean: 160 },
  kitchen: { one: "potato", many: "potatoes", mean: 220 },
};

const SETTINGS: Record<string, Setting> = {
  pins: {
    worlds: ["garage", "construction", "space-station", "laboratory"],
    unit: "mm",
    resolution: 0.01,
    decimals: 2,
    mean: (rng) => rng.int(12, 60),
    sds: [0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5],
    prop: "conveyor-belt",
    words: () => ({
      noun: "pin",
      plural: "pins",
      measure: "length",
      text: (n) => `${shown(n)} mm`,
      below: (limit) => ["are shorter than ", limit],
      above: (limit) => ["are longer than ", limit],
      between: (low, high) => ["are between ", low, " and ", high, " long"],
      lowest: (share) => ({ clause: ["The shortest ", share, " of the pins are rejected as too short."], ask: ["What is the ", asked("greatest length"), " a rejected pin can have?"] }),
      highest: (share) => ({ clause: ["The longest ", share, " of the pins are rejected as too long."], ask: ["What is the ", asked("least length"), " a rejected pin can have?"] }),
      intro: (_c, w, mean, sd) => para`A ${key("production line")} ${w.at} turns out steel pins. The length of a pin is normally distributed, with a mean of ${mean} and a standard deviation of ${sd}.`,
      distractor: { id: "box", label: "pins in a box", unit: "item", values: [25, 50, 100], sentence: (q) => ["The pins are packed in boxes of ", given(q), "."] },
      caption: "Steel pins on a production line",
      keyWords: ["production line", "normally distributed"],
      propLabel: "one production line",
    }),
  },
  journeys: {
    worlds: ["school", "football", "market", "circus", "music-hall", "hospital", "harbour"],
    unit: "min",
    resolution: 1,
    decimals: 0,
    mean: (rng) => rng.int(15, 60),
    sds: [2, 3, 4, 5, 6, 8, 10],
    prop: "bus",
    words: () => ({
      noun: "journey",
      plural: "journeys",
      measure: "journey time",
      text: minutes,
      below: (limit) => ["take less than ", limit],
      above: (limit) => ["take more than ", limit],
      between: (low, high) => ["take between ", low, " and ", high],
      lowest: (share, c) => ({ clause: ["On the quickest ", share, ` of the journeys, ${c.local.name} gets to work early.`], ask: ["What is the ", asked("longest"), " an early journey can take?"] }),
      highest: (share, c) => ({ clause: ["On the slowest ", share, ` of the journeys, ${c.local.name} gets to work late.`], ask: ["What is the ", asked("shortest"), " a late journey can take?"] }),
      intro: (c, _w, mean, sd) => para`${c.local.Name}, ${c.local.role}, takes the same ${key("bus")} to work every morning. The journey time is normally distributed, with a mean of ${mean} and a standard deviation of ${sd}.`,
      distractor: { id: "gap", label: "gap between buses", unit: "min", values: [8, 10, 12, 15, 20], sentence: (q) => ["A bus leaves every ", given(q, minutes(q.value)), "."] },
      caption: "The same bus, a different journey time each day",
      keyWords: ["bus", "normally distributed"],
      propLabel: "the morning bus",
    }),
  },
  bottles: {
    worlds: ["kitchen", "farm", "market", "laboratory", "hospital", "bakery", "football"],
    unit: "ml",
    resolution: 1,
    decimals: 0,
    mean: (rng) => rng.pick([250, 330, 400, 500, 568, 750, 1000]),
    sds: [2, 3, 4, 5, 6, 8, 10],
    prop: "conveyor-belt",
    words: () => ({
      noun: "bottle",
      plural: "bottles",
      measure: "volume",
      text: (n) => `${shown(n)} ml`,
      below: (limit) => ["hold less than ", limit],
      above: (limit) => ["hold more than ", limit],
      between: (low, high) => ["hold between ", low, " and ", high],
      lowest: (share) => ({ clause: ["The emptiest ", share, " of the bottles are rejected as underfilled."], ask: ["What is the ", asked("largest volume"), " a rejected bottle can hold?"] }),
      highest: (share) => ({ clause: ["The fullest ", share, " of the bottles are rejected as overfilled."], ask: ["What is the ", asked("smallest volume"), " a rejected bottle can hold?"] }),
      intro: (_c, w, mean, sd) => para`A filling machine ${w.at} pours drink into bottles as they pass along a conveyor belt. The volume in a bottle is normally distributed, with a mean of ${mean} and a standard deviation of ${sd}.`,
      distractor: { id: "crate", label: "bottles in a crate", unit: "item", values: [12, 20, 24], sentence: (q) => ["The bottles go into crates of ", given(q), "."] },
      caption: "A filling machine and its bottles",
      keyWords: ["filling machine", "normally distributed"],
      propLabel: "bottles on the filling line",
    }),
  },
  masses: {
    worlds: ["bakery", "farm", "market", "kitchen"],
    unit: "g",
    resolution: 1,
    decimals: 0,
    mean: (_rng, world) => MASS_THINGS[world]?.mean ?? 400,
    sds: [2, 3, 4, 5, 6, 8, 10, 12],
    prop: "kitchen-scale",
    words: (world) => {
      const thing = MASS_THINGS[world] ?? { one: "loaf", many: "loaves", mean: 400 };
      return {
        noun: thing.one,
        plural: thing.many,
        measure: "mass",
        text: (n) => `${shown(n)} g`,
        below: (limit) => ["weigh less than ", limit],
        above: (limit) => ["weigh more than ", limit],
        between: (low, high) => ["weigh between ", low, " and ", high],
        lowest: (share) => ({ clause: ["The lightest ", share, ` of the ${thing.many} are put aside as too light.`], ask: ["What is the ", asked("greatest mass"), ` ${article(thing.one)} put aside can have?`] }),
        highest: (share) => ({ clause: ["The heaviest ", share, ` of the ${thing.many} are put aside as too heavy.`], ask: ["What is the ", asked("least mass"), ` ${article(thing.one)} put aside can have?`] }),
        intro: (c, _w, mean, sd) => para`${c.local.Name}, ${c.local.role}, weighs a sample of ${thing.many} on the ${key("scale")}. The mass of one is normally distributed, with a mean of ${mean} and a standard deviation of ${sd}.`,
        distractor: { id: "tray", label: `${thing.many} on a tray`, unit: "item", values: [6, 12, 24], sentence: (q) => ["A tray holds ", given(q), ` ${thing.many}.`] },
        caption: `A scale and a sample of ${thing.many}`,
        keyWords: ["scale", "normally distributed"],
        propLabel: `weighing the ${thing.many}`,
      };
    },
  },
};

/* ---------- Pieces of working ---------- */

const snap = (value: number, setting: Setting) => Number((Math.round(value / setting.resolution) * setting.resolution).toFixed(setting.decimals));

const uniform = (rng: Rng, lo: number, hi: number) => lo + (hi - lo) * rng.float();

const area = (z: number) => `50 × (1 + erf(${lit(z)} ÷ √2))`;

/**
 * A limit whose z-score is a whole number of twentieths, so the z the working
 * prints is the exact one; when the setting's grid has no such value in
 * range the nearest grid value is used.
 */
function drawLimit(f: Frame, zLow: number, zHigh: number): number {
  for (let tries = 0; tries < 60; tries++) {
    const z = Math.round(uniform(f.ctx.rng, zLow, zHigh) / 0.05) * 0.05;
    const limit = f.mean + z * f.sd;
    if (Math.abs(limit - snap(limit, f.setting)) < 1e-9) return snap(limit, f.setting);
  }
  return snap(f.mean + uniform(f.ctx.rng, zLow, zHigh) * f.sd, f.setting);
}

/** The printed value of a step's arithmetic, rounded as the reader sees it. */
const printed = (work: string) => forReader(evaluate(work));

function standardise(limit: number, mean: number, sd: number, finds: string, what: string): Step {
  const z = (limit - mean) / sd;
  return withWrong(
    { say: `Standardise ${what}: how many standard deviations is it from the mean?`, show: "z = (x − μ) ÷ σ", work: `(${written(limit)} − ${written(mean)}) ÷ ${written(sd)}`, value: z, unit: "none", finds },
    differentWrongs(z, [
      { work: `(${written(mean)} − ${written(limit)}) ÷ ${written(sd)}`, why: "That takes the limit away from the mean instead of the mean from the limit, so z has the wrong sign." },
      { work: `(${written(limit)} − ${written(mean)}) ÷ ${written(sd)}^2`, why: "That divides by the variance σ² instead of the standard deviation σ." },
      { work: `${written(limit)} ÷ ${written(sd)}`, why: "That divides the limit itself by σ. Take the mean away first, so z measures the distance from the middle." },
    ]),
  );
}

function leftArea(zPrinted: number, finds: string, say: string): Step {
  const work = area(zPrinted);
  return withWrong({ say, show: "Φ(z) = ½ (1 + erf(z ÷ √2))", work, value: evaluate(work), unit: "percent", finds }, differentWrongs(evaluate(work), [
    { work: `100 − ${work}`, why: "That is the area to the right of z, not to the left." },
    { work: `100 × (1 + erf(${lit(zPrinted)} ÷ √2))`, why: "That forgets the ½ in the formula, so it doubles the area." },
  ]));
}

/* ---------- One problem's numbers and plan ---------- */

type Frame = {
  ctx: MakeContext;
  setting: Setting;
  words: Words;
  c: Cast;
  mean: number;
  sd: number;
};

type Plan = {
  /** Extra story paragraphs after the introduction (the share clause of a cut-off question). */
  extraStory: Paragraph[];
  question: Paragraph;
  stated: Quantity[];
  worked: Quantity[];
  asked: Quantity;
  steps: Step[];
  equations: Equation[];
  slips: Mistake[];
  diagram: Diagram;
  answer: Answer;
  relation: Draft["relations"];
  hints: string[];
  idea: string;
};

const BELL_IDEA = "A normal distribution is symmetric about its mean, and converting a value to a z-score, the number of standard deviations from the mean, lets one table of areas, or the error function, serve every normal distribution.";

const AREA_RELATION = relations(
  "convert to z-scores, then find the area under the bell curve for those z-scores and give it as a percentage",
  ["Divide the limit by the mean", "That compares the limit with the mean but ignores how spread out the values are."],
  ["Use the limit's place between the smallest and largest value", "A normal distribution has no smallest or largest value: the spread is measured by σ."],
  ["Count the standard deviations and call that the percentage", "z is a number of standard deviations, not a percentage: the area under the curve gives the percentage."],
);

const AREA_HINTS = [
  "Write each limit as a number of standard deviations from the mean: z = (x − μ) ÷ σ.",
  "Φ(z) is the share of the distribution to the left of z. The question may want the share to the right, or between two limits.",
  "Sketch the bell curve and shade the part you want before you calculate.",
];

/** The bell curve of the problem, with the asked area shaded and the limits marked. */
function bell(f: Frame, shade: { from: number; to: number; label: string; ref: string }, marks: { x: number; label: string; ref: string }[]): Diagram {
  const peak = 1 / (f.sd * Math.sqrt(2 * Math.PI));
  return {
    kind: "graph",
    x: { from: f.mean - 3.5 * f.sd, to: f.mean + 3.5 * f.sd, label: `${f.words.measure} (${f.setting.unit})` },
    y: { from: 0, to: Number((peak * 1.15).toPrecision(3)), label: "density" },
    curves: [{ expr: `exp((x − ${f.mean})^2 ÷ (−2 × ${f.sd}^2)) ÷ (${f.sd} × √(2π))`, label: "normal curve" }],
    shade: { ...shade, curve: 0 },
    points: marks.map((m) => ({ x: m.x, y: 0, label: m.label, ref: m.ref })),
  };
}

const percentAnswer = (value: number): Answer => numberAnswer(value, "percent");

function singleLimitPlan(f: Frame, ask: "below" | "above"): Plan | null {
  const { setting, words, mean, sd } = f;
  const above0 = f.ctx.rng.float() < 0.5;
  const limit = drawLimit(f, above0 ? 0.3 : -2.2, above0 ? 2.2 : -0.3);
  const z = (limit - mean) / sd;
  const zPrinted = forReader(z);
  const limitQ = quantity("limit", "the limit", limit, setting.unit);
  const zQ = quantity("z", "z-score of the limit", z, "none", "between", true);
  const below = percentBelow(z);
  const limitRun = given(limitQ, words.text(limit));
  const stepZ = standardise(limit, mean, sd, "z", "the limit");
  const phiStep = leftArea(zPrinted, ask === "below" ? "below" : "phi", "Read the area under the bell curve to the left of z, from a normal table or with the error function, and write it as a percentage.");
  const phiPrinted = printed(area(zPrinted));
  const slipZ = (limit - mean) / (sd * sd);
  const zEquation = equation("z = (x − μ) ÷ σ", ["z", "limit", "mean", "sd"], (v) => v.z - (v.limit - v.mean) / v.sd);

  if (ask === "below") {
    const belowQ = quantity("below", "percentage below the limit", below, "percent", "asked");
    return {
      extraStory: [],
      question: para`What ${asked("percentage")} of the ${words.plural} ${words.below(limitRun)}?`,
      stated: [limitQ],
      worked: [zQ, belowQ],
      asked: belowQ,
      steps: [stepZ, phiStep],
      equations: [zEquation, equation("the share below = Φ(z), as a percentage", ["below", "z"], (v) => v.below - 50 * (1 + erf(v.z / Math.SQRT2)))],
      slips: [mistake(100 - below, "That is the share above the limit, not below it.", 1), mistake(percentBelow(slipZ), "That divides by the variance σ² instead of the standard deviation σ when standardising.", 0)],
      diagram: bell(f, { from: mean - 3.5 * sd, to: limit, label: "?", ref: "below" }, [{ x: limit, label: words.text(limit), ref: "limit" }]),
      answer: percentAnswer(below),
      relation: AREA_RELATION,
      hints: AREA_HINTS,
      idea: BELL_IDEA,
    };
  }
  const above = 100 - below;
  const phiQ = quantity("phi", "percentage below the limit", below, "percent", "between");
  const aboveQ = quantity("above", "percentage above the limit", above, "percent", "asked");
  const complement = withWrong(
    { say: "The question asks for the share above the limit, so take the share below it away from 100%.", show: "P(X > x) = 100% − Φ(z)", work: `100 − ${written(phiPrinted)}`, value: 100 - phiPrinted, unit: "percent", finds: "above" },
    differentWrongs(100 - phiPrinted, [{ work: written(phiPrinted), why: "That is the share below the limit, not above it." }]),
  );
  return {
    extraStory: [],
    question: para`What ${asked("percentage")} of the ${words.plural} ${words.above(limitRun)}?`,
    stated: [limitQ],
    worked: [zQ, phiQ, aboveQ],
    asked: aboveQ,
    steps: [stepZ, phiStep, complement],
    equations: [
      zEquation,
      equation("the share below = Φ(z), as a percentage", ["phi", "z"], (v) => v.phi - 50 * (1 + erf(v.z / Math.SQRT2))),
      equation("the share above = 100% − the share below", ["above", "phi"], (v) => v.above - (100 - v.phi)),
    ],
    slips: [mistake(below, "That is the share below the limit, not above it.", 2), mistake(100 - percentBelow(slipZ), "That divides by the variance σ² instead of the standard deviation σ when standardising.", 0)],
    diagram: bell(f, { from: limit, to: mean + 3.5 * sd, label: "?", ref: "above" }, [{ x: limit, label: words.text(limit), ref: "limit" }]),
    answer: percentAnswer(above),
    relation: AREA_RELATION,
    hints: AREA_HINTS,
    idea: BELL_IDEA,
  };
}

function betweenPlan(f: Frame): Plan | null {
  const { setting, words, mean, sd } = f;
  const low = drawLimit(f, -2.2, 1.0);
  const high = drawLimit(f, (low - mean) / sd + 0.7, 2.4);
  if (!(high > low) || (high - mean) / sd > 2.45) return null;
  const [za, zb] = [(low - mean) / sd, (high - mean) / sd];
  const [zaPrinted, zbPrinted] = [forReader(za), forReader(zb)];
  const lowerQ = quantity("lower", "the lower limit", low, setting.unit);
  const upperQ = quantity("upper", "the upper limit", high, setting.unit);
  const zaQ = quantity("za", "z-score of the lower limit", za, "none", "between", true);
  const zbQ = quantity("zb", "z-score of the upper limit", zb, "none", "between", true);
  const value = 50 * (erf(zb / Math.SQRT2) - erf(za / Math.SQRT2));
  const betweenQ = quantity("between", "percentage between the limits", value, "percent", "asked");
  const work = `50 × (erf(${lit(zbPrinted)} ÷ √2) − erf(${lit(zaPrinted)} ÷ √2))`;
  const last = withWrong(
    { say: "The share between the limits is the area to the left of the upper limit minus the area to the left of the lower one.", show: "P = Φ(z_b) − Φ(z_a)", work, value: evaluate(work), unit: "percent", finds: "between" },
    differentWrongs(evaluate(work), [
      { work: `50 × (erf(${lit(zbPrinted)} ÷ √2) + erf(${lit(zaPrinted)} ÷ √2))`, why: "That adds the two erf terms instead of taking the lower one from the upper." },
      { work: area(zbPrinted), why: "That is everything to the left of the upper limit, including the part below the lower one." },
    ]),
  );
  const [slipLow, slipHigh] = [(low - mean) / (sd * sd), (high - mean) / (sd * sd)];
  return {
    extraStory: [],
    question: para`${capitalise(article(words.noun))} is acceptable if it is between ${given(lowerQ, words.text(low))} and ${given(upperQ, words.text(high))}. What ${asked("percentage")} of the ${words.plural} are acceptable?`,
    stated: [lowerQ, upperQ],
    worked: [zaQ, zbQ, betweenQ],
    asked: betweenQ,
    steps: [standardise(low, mean, sd, "za", "the lower limit"), standardise(high, mean, sd, "zb", "the upper limit"), last],
    equations: [
      equation("z = (x − μ) ÷ σ for the lower limit", ["za", "lower", "mean", "sd"], (v) => v.za - (v.lower - v.mean) / v.sd),
      equation("z = (x − μ) ÷ σ for the upper limit", ["zb", "upper", "mean", "sd"], (v) => v.zb - (v.upper - v.mean) / v.sd),
      equation("the share between = Φ(z_b) − Φ(z_a), as a percentage", ["between", "za", "zb"], (v) => v.between - 50 * (erf(v.zb / Math.SQRT2) - erf(v.za / Math.SQRT2))),
    ],
    slips: [
      mistake(percentBelow(zb), "That is the share below the upper limit, which takes in everything under the lower limit too.", 2),
      mistake(100 - value, "That is the share outside the two limits, not between them.", 2),
      mistake(percentBelow(slipHigh) - percentBelow(slipLow), "That divides by the variance σ² instead of the standard deviation σ when standardising.", 0),
    ],
    diagram: bell(f, { from: low, to: high, label: "?", ref: "between" }, [
      { x: low, label: words.text(low), ref: "lower" },
      { x: high, label: words.text(high), ref: "upper" },
    ]),
    answer: percentAnswer(value),
    relation: AREA_RELATION,
    hints: AREA_HINTS,
    idea: BELL_IDEA,
  };
}

function cutPlan(f: Frame, ask: "lowest" | "highest"): Plan | null {
  const { setting, words, mean, sd, c } = f;
  const share = f.ctx.rng.pick(SHARES);
  const low = ask === "lowest";
  const z = inverseCdf(low ? share / 100 : 1 - share / 100);
  const zPrinted = forReader(z);
  const cut = mean + z * sd;
  // A length, time or mass below zero would not be a measurement at all.
  if (cut <= 0) return null;
  const shareQ = quantity(ask, `share at the ${low ? "bottom" : "top"}`, share, "percent");
  const zQ = quantity("z", `z-score of the cut-off`, z, "none", "between", true);
  const cutQ = quantity("cut", "the cut-off value", cut, setting.unit, "asked");
  const shareRun = given(shareQ, `${shown(share)}%`);
  const talk = low ? words.lowest(shareRun, c) : words.highest(shareRun, c);
  const areaLeft = low ? share / 100 : 1 - share / 100;
  const stepZ = withWrong(
    {
      say: low
        ? `Find the z with ${shown(share)}% of the area to its left, from a normal table or the inverse of Φ. That share is below a half, so z is negative.`
        : `The top ${shown(share)}% lies to the right, so ${shown(100 - share)}% of the area is to the left. Find that z from a normal table or the inverse of Φ. It is above a half, so z is positive.`,
      show: `Φ(z) = ${shown(areaLeft)}`,
      work: written(zPrinted),
      value: zPrinted,
      unit: "none",
      finds: "z",
    },
    differentWrongs(zPrinted, [
      { work: written(-zPrinted), why: low ? "A share at the bottom lies below the mean, so z is negative." : "A share at the top lies above the mean, so z is positive." },
      { work: `${shown(share / 100)}`, why: `That uses the share ${shown(share)}% as z, but z is read from the normal table.` },
    ]),
  );
  const stepX = withWrong(
    { say: "Turn z back into a measurement: go z standard deviations from the mean.", show: "x = μ + zσ", work: `${written(mean)} + ${lit(zPrinted)} × ${written(sd)}`, value: mean + zPrinted * sd, unit: setting.unit, finds: "cut" },
    differentWrongs(mean + zPrinted * sd, [
      { work: `${written(mean)} − ${lit(zPrinted)} × ${written(sd)}`, why: low ? "That drops the minus sign of z, so it finds the cut-off at the top instead of the bottom." : "That subtracts, but z is positive and the cut-off lies above the mean." },
      { work: `(${written(mean)} + ${lit(zPrinted)}) × ${written(sd)}`, why: "z counts standard deviations: multiply it by σ first, then add it to the mean." },
    ]),
  );
  const within = Math.max(0.05 * sd, setting.resolution);
  const shareEquation = low
    ? equation("the share at the bottom = Φ(z), as a percentage", ["z", ask], (v) => v[ask] - 50 * (1 + erf(v.z / Math.SQRT2)))
    : equation("the share at the top = 100% − Φ(z), as a percentage", ["z", ask], (v) => v[ask] - 50 * (1 - erf(v.z / Math.SQRT2)));
  return {
    extraStory: [para`${talk.clause}`],
    question: para`${talk.ask}`,
    stated: [shareQ],
    worked: [zQ, cutQ],
    asked: cutQ,
    steps: [stepZ, stepX],
    equations: [shareEquation, equation("x = μ + zσ", ["cut", "mean", "z", "sd"], (v) => v.cut - (v.mean + v.z * v.sd))],
    slips: [
      mistake(low ? mean + Math.abs(z) * sd : mean - Math.abs(z) * sd, low ? "That drops the minus sign of z, which puts the cut-off above the mean instead of below it." : "That subtracts z standard deviations, but the cut-off lies above the mean.", 1),
      mistake(mean + z, "That adds z straight to the mean without multiplying by σ first.", 1),
    ].filter((m) => Math.abs(m.value - cut) > 1.5 * within),
    diagram: bell(f, low ? { from: mean - 3.5 * sd, to: cut, label: `${shown(share)}%`, ref: ask } : { from: cut, to: mean + 3.5 * sd, label: `${shown(share)}%`, ref: ask }, [{ x: cut, label: "?", ref: "cut" }]),
    answer: { ...numberAnswer(cut, setting.unit), tolerance: { kind: "absolute", within } },
    relation: relations(
      "find the z whose area to the left matches the share, then go z standard deviations from the mean",
      ["Take the share of the mean: for example 5% of the mean", "A share of the distribution is an area under the curve, not a share of the mean's size."],
      ["Use the share as z", "z is a number of standard deviations, read from the table for that share."],
      ["Add the share to the mean", "The share is a percentage of the distribution, not an amount to add to a measurement."],
    ),
    hints: [
      "Work backwards: the share tells you z, and z tells you the measurement.",
      "Decide first whether the cut-off lies below the mean or above it, so you know the sign of z.",
      "A z-score is a number of standard deviations: multiply it by σ and add it to the mean.",
    ],
    idea: BELL_IDEA,
  };
}

/* ---------- Assembling the draft ---------- */

function attempt(ctx: MakeContext, frame: string): Draft | null {
  const setting = SETTINGS[frame];
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const words = setting.words(ctx.world);
  const mean = setting.mean(ctx.rng, ctx.world);
  const sd = ctx.rng.pick(setting.sds);
  const ask = ctx.rng.pick(ASKS);
  const f: Frame = { ctx, setting, words, c, mean, sd };
  const plan = ask === "between" ? betweenPlan(f) : ask === "below" || ask === "above" ? singleLimitPlan(f, ask) : cutPlan(f, ask);
  if (!plan || carriesStale(plan.steps) || /\de[-+]?\d/.test(plan.steps.map((s) => s.work).join(" "))) return null;

  const meanQ = quantity("mean", `mean ${words.noun} measurement`, mean, setting.unit);
  const sdQ = quantity("sd", "standard deviation", sd, setting.unit);
  const dist = words.distractor;
  const extra = ctx.rng.float() < 0.8 ? quantity(dist.id, dist.label, ctx.rng.pick(dist.values), dist.unit, "distractor") : null;
  const quantities = [meanQ, sdQ, ...plan.stated, ...(extra ? [extra] : []), ...plan.worked];

  if (!printedWorkingHolds(plan, quantities)) return null;
  const answerValue = plan.asked.value;
  const slips = plan.answer.kind === "number" && plan.answer.tolerance.kind === "absolute" ? sensibleMistakes(answerValue, plan.slips) : distinctSlips(answerValue, plan.slips);

  return {
    story: [words.intro(c, w, given(meanQ, words.text(mean)), given(sdQ, words.text(sd))), ...(extra ? [para`${dist.sentence(extra)}`] : []), ...plan.extraStory],
    question: plan.question,
    quantities,
    asked: plan.asked,
    equations: plan.equations,
    relations: plan.relation,
    steps: plan.steps,
    idea: plan.idea,
    hints: plan.hints,
    mistakes: slips,
    keyWords: words.keyWords,
    answer: plan.answer,
    scene: { groups: [], props: [{ kind: setting.prop, label: words.propLabel }], caption: words.caption, people: c.people },
    diagram: plan.diagram,
  };
}

/** Each step's printed arithmetic stays close to the exact quantity it finds, and the working ends inside the book's tolerance. */
function printedWorkingHolds(plan: Plan, quantities: Quantity[]): boolean {
  const byId = new Map(quantities.map((q) => [q.id, q]));
  for (const s of plan.steps) {
    const target = byId.get(s.finds);
    if (!target) return false;
    const gap = Math.abs(evaluate(s.work) - target.value);
    const allowed = plan.answer.kind === "number" && plan.answer.tolerance.kind === "absolute" && s.finds === "cut" ? 0.8 * plan.answer.tolerance.within : WORKING_SHARE * Math.abs(target.value);
    if (gap > allowed && Math.abs(target.value) > 0.05) return false;
  }
  return true;
}

export const NORMAL_DISTRIBUTION: Generator = {
  id: "university.probability.normal",
  level: "university",
  topic: TOPIC,
  title: "The bell curve",
  frames: ["pins", "journeys", "bottles", "masses"],
  frameWorlds: Object.fromEntries(Object.entries(SETTINGS).map(([frame, setting]) => [frame, setting.worlds])),
  make: (ctx, frame) => firstGood(80, () => attempt(ctx, frame)),
};

export { cdf as standardNormalCdf };
