import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { evaluate, shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Answer, Diagram, Draft, Equation, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import { UNITS, type UnitId } from "../../units";
import { worldOf } from "../../worlds";
import { sensibleMistakes } from "../middle/sensible-mistakes";
import { WORK_AND_MEANS } from "./integration-work";

/*
 * University integration: a total built up from a rate (water into a tank,
 * a velocity–time curve, a day's power, the area of a bed) and the volume of
 * a solid made by turning a curve about an axis (a vase, a bowl, a bell).
 * The generators write the definite integral the way a first-year course
 * does: the antiderivative, its value at each limit, the difference.
 */

const TOPIC = "integration";

/** A number as it is written in a worked step: two decimals, or three significant figures below one. */
const written = (n: number) => String(forReader(n));

/** What a step's printed arithmetic comes to, rounded as the reader sees it: the number the next step carries forward. */
const carried = (work: string) => forReader(evaluate(work));

/** A coefficient as it is printed, without float dust. */
const plain = (n: number) => String(Number(n.toFixed(4)));

const ONE_PERCENT = { kind: "relative", share: 0.01 } as const;

const numberAnswer = (q: Quantity): Answer => ({ kind: "number", value: q.value, unit: q.unit, form: "decimal", tolerance: ONE_PERCENT, units: [] });

/** Mistakes a player could type that the one percent tolerance cannot mistake for the answer. */
const distinctSlips = (answer: number, list: Mistake[]) =>
  sensibleMistakes(
    answer,
    list.filter((m) => Math.abs(m.value - answer) > 0.03 * Math.max(1, Math.abs(answer), Math.abs(m.value))),
  );

const withWrong = (s: Step, wrong: [work: string, why: string][]): Step => ({ ...s, wrong });

const range = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => Number((from + i * by).toFixed(4)));

/** Terms written one after another with their signs: "40 + 6t − 0.25t²". `join` is what sits between a coefficient and its tail. */
function joinTerms(terms: [coefficient: number, tail: string][], join: string): string {
  return terms
    .filter(([coefficient]) => coefficient !== 0)
    .map(([coefficient, tail], i) => `${coefficient < 0 ? (i === 0 ? "−" : "− ") : i === 0 ? "" : "+ "}${plain(Math.abs(coefficient))}${tail ? `${join}${tail}` : ""}`)
    .join(" ");
}

/* ---------- The shapes of a rate ---------- */

/**
 * The curves a first-year student can integrate by hand: a polynomial in the
 * variable (any of the constant, linear and square terms), or an exponential
 * that grows or dies away. `arch` is the polynomial of a day's sunshine: no
 * constant term, rising then falling.
 */
type Form = "linear" | "quadratic" | "arch" | "growth" | "decay";

type Rate = {
  form: Form;
  /** Constant, linear and square coefficients; absent terms are zero. */
  a: number;
  b: number;
  c: number;
  /** The exponent of an exponential, negative when it dies away. */
  k: number;
};

const isExponential = (r: Rate) => r.form === "growth" || r.form === "decay";

const valueAt = (r: Rate, t: number) => (isExponential(r) ? r.a * Math.exp(r.k * t) : r.a + r.b * t + r.c * t * t);

/** F(t) with F(0) = 0 for a polynomial; the exponential's own antiderivative (a ÷ k)e^(kt). */
const antiderivative = (r: Rate, t: number) => (isExponential(r) ? (r.a / r.k) * Math.exp(r.k * t) : r.a * t + (r.b * t * t) / 2 + (r.c * t ** 3) / 3);

/** The curve as the graph reads it, in the steps' own notation. */
function curveText(r: Rate): string {
  if (isExponential(r)) return `${plain(r.a)}e^(${plain(r.k)}x)`;
  return joinTerms(
    [
      [r.a, ""],
      [r.b, "x"],
      [r.c, "x^2"],
    ],
    "",
  ).replace(/−/g, "-");
}

/** The antiderivative as the step shows it: F(t) = at + (b/2)t² + (c/3)t³. */
function antiderivativeShown(r: Rate, v: string): string {
  if (r.form === "growth") return `F(${v}) = (${plain(r.a)} ÷ ${plain(r.k)})e^(${plain(r.k)}${v})`;
  if (r.form === "decay") return `F(${v}) = −(${plain(r.a)} ÷ ${plain(-r.k)})e^(−${plain(-r.k)}${v}), and its size is (${plain(r.a)} ÷ ${plain(-r.k)})e^(−${plain(-r.k)}${v})`;
  return `F(${v}) = ${joinTerms([[r.a, v], [r.b, `${v}²/2`], [r.c, `${v}³/3`]], "")}`;
}

/** The arithmetic that puts one limit into the antiderivative, as the reader would write it. */
function antiderivativeWork(r: Rate, t: number): string {
  const at = written(t);
  if (r.form === "growth") return `${plain(r.a)} ÷ ${plain(r.k)} × exp(${plain(r.k)} × ${at})`;
  if (r.form === "decay") return `${plain(r.a)} ÷ ${plain(-r.k)} × exp(−${plain(-r.k)} × ${at})`;
  return joinTerms([[r.a, at], [r.b, `${at}^2 ÷ 2`], [r.c, `${at}^3 ÷ 3`]], " × ");
}

type RateIds = { a?: Quantity; b?: Quantity; c?: Quantity; k?: Quantity };

/** The terms of the rate as story runs, each number marked as given. */
function rateRuns(r: Rate, ids: RateIds, v: string): Run[] {
  if (isExponential(r)) return [given(ids.a as Quantity, plain(r.a)), " e^(", given(ids.k as Quantity, shown(r.k)), `${v})`];
  const runs: Run[] = [];
  const add = (q: Quantity | undefined, tail: string) => {
    if (!q) return;
    runs.push(runs.length ? (q.value < 0 ? " − " : " + ") : q.value < 0 ? "−" : "", given(q, plain(Math.abs(q.value))), tail);
  };
  add(ids.a, "");
  add(ids.b, v);
  add(ids.c, `${v}²`);
  return runs;
}

/* ---------- Area under a rate ---------- */

type AreaFrame = "tank" | "pool" | "train" | "bicycle" | "roof" | "bed";

type Conversion = { unit: UnitId; factor: number; say: string; show: string; work: (total: string) => string; slip: string };

type AreaSetting = {
  forms: Form[];
  /** Candidate coefficients, drawn then kept only if the rate stays positive over the whole drawn graph. */
  a: number[];
  b: number[];
  c: number[];
  growth: number[];
  decay: number[];
  /** Where the stretch can start and end, in the limits' unit. */
  from: number[];
  to: number[];
  variable: UnitId;
  /** The unit the rate adds up to. */
  total: UnitId;
  convert?: Conversion;
  letter: string;
  prop: Prop["kind"];
};

const LITRES_TO_CUBIC_METRES: Conversion = { unit: "m3", factor: 0.001, say: "A cubic metre is 1000 litres, so divide by 1000.", show: "1000 l = 1 m³", work: (t) => `${t} ÷ 1000`, slip: "That is still in litres; a cubic metre is 1000 of them." };

const METRES_TO_KILOMETRES: Conversion = { unit: "km", factor: 0.001, say: "A kilometre is 1000 metres, so divide by 1000.", show: "1000 m = 1 km", work: (t) => `${t} ÷ 1000`, slip: "That is still in metres; a kilometre is 1000 of them." };

const KWH_TO_MEGAJOULES: Conversion = { unit: "MJ", factor: 3.6, say: "One kilowatt-hour is 3.6 megajoules, so multiply by 3.6.", show: "1 kWh = 3.6 MJ", work: (t) => `${t} × 3.6`, slip: "That is in kilowatt-hours; each is 3.6 megajoules." };

const AREA_SETTINGS: Record<AreaFrame, AreaSetting> = {
  tank: { forms: ["linear", "quadratic", "growth", "decay"], a: range(20, 80, 5), b: range(1, 6, 0.5), c: range(0.05, 0.3, 0.05), growth: [0.04, 0.05, 0.06, 0.08, 0.1], decay: [0.05, 0.08, 0.1, 0.15, 0.2], from: range(2, 5, 1), to: range(8, 14, 1), variable: "min", total: "l", convert: LITRES_TO_CUBIC_METRES, letter: "t", prop: "fish-tank" },
  pool: { forms: ["linear", "quadratic", "growth", "decay"], a: range(30, 120, 10), b: range(2, 10, 1), c: range(0.1, 0.4, 0.05), growth: [0.04, 0.05, 0.06, 0.08], decay: [0.05, 0.08, 0.1, 0.15], from: range(3, 6, 1), to: range(10, 18, 1), variable: "min", total: "l", convert: LITRES_TO_CUBIC_METRES, letter: "t", prop: "paddling-pool" },
  train: { forms: ["linear", "quadratic"], a: range(6, 15, 1), b: range(0.5, 1.5, 0.1), c: range(0.01, 0.06, 0.01), growth: [], decay: [], from: range(5, 10, 1), to: range(15, 30, 1), variable: "s", total: "m", convert: METRES_TO_KILOMETRES, letter: "t", prop: "train" },
  bicycle: { forms: ["linear", "quadratic"], a: range(1.5, 3, 0.5), b: range(0.1, 0.3, 0.1), c: range(0.01, 0.02, 0.01), growth: [], decay: [], from: range(3, 6, 1), to: range(12, 18, 1), variable: "s", total: "m", letter: "t", prop: "bicycle" },
  roof: { forms: ["arch"], a: [], b: [], c: [0.1, 0.125, 0.15, 0.2, 0.25], growth: [], decay: [], from: range(1, 4, 1), to: range(7, 9, 1), variable: "h", total: "kWh", convert: KWH_TO_MEGAJOULES, letter: "t", prop: "gable-roof" },
  bed: { forms: ["quadratic", "decay"], a: range(1.5, 2.5, 0.5), b: range(0.3, 1, 0.1), c: range(0.02, 0.1, 0.02), growth: [], decay: [0.1, 0.15, 0.2, 0.25, 0.3], from: range(1, 3, 1), to: range(5, 9, 1), variable: "m", total: "m2", letter: "x", prop: "garden-bed" },
};

function candidateRate(ctx: MakeContext, setting: AreaSetting, form: Form): Rate {
  const pick = (list: number[]) => ctx.rng.pick(list);
  if (form === "linear") return { form, a: pick(setting.a), b: pick(setting.b) * (ctx.rng.float() < 0.3 ? -1 : 1), c: 0, k: 0 };
  if (form === "quadratic") return { form, a: pick(setting.a), b: pick(setting.b), c: pick(setting.c) * (ctx.rng.float() < 0.7 ? -1 : 1), k: 0 };
  if (form === "arch") {
    const c = pick(setting.c);
    return { form, a: 0, b: Number((2 * c * ctx.rng.pick([5, 6, 7])).toFixed(3)), c: -c, k: 0 };
  }
  return { form, a: pick(setting.a), b: 0, c: 0, k: form === "growth" ? pick(setting.growth) : -pick(setting.decay) };
}

/** How far along the drawn graph runs: past the upper limit, or to sunset for the day's arch. */
const reachOf = (r: Rate, upper: number) => (r.form === "arch" ? -r.b / r.c : Math.ceil(upper * 1.15));

/** Draws a rate and a stretch where it stays clearly positive across the drawn graph, so every total is a real total. */
function drawRate(ctx: MakeContext, setting: AreaSetting, form: Form): { rate: Rate; lower: number; upper: number } {
  for (let tries = 0; tries < 600; tries++) {
    const rate = candidateRate(ctx, setting, form);
    const lower = ctx.rng.pick(setting.from);
    const upper = ctx.rng.pick(setting.to);
    const reach = reachOf(rate, upper);
    const stretch = rate.form === "arch" ? range(lower, upper, (upper - lower) / 20) : range(0, reach, reach / 40);
    const clear = stretch.every((t) => valueAt(rate, t) > 0.05 * Math.max(Math.abs(rate.a), 1));
    if (clear && upper < reach && valueAt(rate, upper) > 0.2) return { rate, lower, upper };
  }
  throw new Error(`area-under: no positive ${form} rate found`);
}

function areaDraft(ctx: MakeContext, frame: AreaFrame): Draft {
  const c = castFor(ctx);
  const setting = AREA_SETTINGS[frame];
  const form = ctx.rng.pick(setting.forms);
  const { rate, lower, upper } = drawRate(ctx, setting, form);
  const decays = form === "decay";
  const atEnd = decays ? -antiderivative(rate, upper) : antiderivative(rate, upper);
  const atStart = decays ? -antiderivative(rate, lower) : antiderivative(rate, lower);
  const total = decays ? atStart - atEnd : atEnd - atStart;
  const totalUnit = setting.total;
  const wanted = setting.convert && total * setting.convert.factor >= 0.1 && ctx.rng.float() < 0.5 ? setting.convert : undefined;
  // The conversion's own 1000 or 3.6 must not sit close to a printed total, or it reads as that number carried forward wrongly.
  const divisor = wanted ? (wanted.factor < 1 ? 1 / wanted.factor : wanted.factor) : 1;
  const clashes = [atEnd, atStart, total].some((v) => Math.abs(forReader(v) / divisor - 1) <= 0.02);
  const conversion = clashes ? undefined : wanted;
  const factor = conversion?.factor ?? 1;

  const ids: RateIds = {
    a: rate.a !== 0 ? quantity("a", isExponential(rate) ? "starting rate" : "constant term", rate.a, "none") : undefined,
    b: rate.b !== 0 ? quantity("b", "coefficient of the linear term", rate.b, "none", "given", true) : undefined,
    c: rate.c !== 0 ? quantity("c", "coefficient of the square term", rate.c, "none", "given", true) : undefined,
    k: rate.k !== 0 ? quantity("k", "exponent", rate.k, "none", "given", true) : undefined,
  };
  const lowerQ = quantity("t1", frame === "bed" ? "where the bed starts" : "start of the stretch", lower, setting.variable);
  const upperQ = quantity("t2", frame === "bed" ? "where the bed ends" : "end of the stretch", upper, setting.variable);
  const atEndQ = quantity("atEnd", "antiderivative at the upper limit", atEnd, totalUnit, "between");
  const atStartQ = quantity("atStart", "antiderivative at the lower limit", atStart, totalUnit, "between");
  const totalQ = quantity("total", frame === "bed" ? "area of the bed" : "total", total, totalUnit, conversion ? "between" : "asked");
  const convertedQ = conversion ? quantity("converted", totalQ.label, total * factor, conversion.unit, "asked") : undefined;
  const target = convertedQ ?? totalQ;
  // Everything the rate has added up to by the upper limit, counted from zero: what a tank has to be able to hold.
  const sinceZero = antiderivative(rate, upper) - antiderivative(rate, 0);
  const aside = areaAside(ctx, c, frame, sinceZero);
  const defined = Object.values(ids).filter((q): q is Quantity => q !== undefined);
  const quantities = [...defined, lowerQ, upperQ, aside.quantity, atEndQ, atStartQ, totalQ, ...(convertedQ ? [convertedQ] : [])];

  const letter = setting.letter;
  const atEndP = carried(antiderivativeWork(rate, upper));
  const atStartP = carried(antiderivativeWork(rate, lower));
  const differenceWork = decays ? `${written(atStartP)} − ${written(atEndP)}` : `${written(atEndP)} − ${written(atStartP)}`;
  const totalP = carried(differenceWork);
  const lowerText = written(lower);
  const upperText = written(upper);
  const steps: Step[] = [
    withWrong({ say: `Find an antiderivative of the ${rateWord(frame)} and put in the upper limit, ${letter} = ${upperText}.`, show: antiderivativeShown(rate, letter), work: antiderivativeWork(rate, upper), value: atEnd, unit: totalUnit, finds: "atEnd" }, antiderivativeSlips(rate, upper, letter)),
    withWrong({ say: `Put in the lower limit, ${letter} = ${lowerText}.`, work: antiderivativeWork(rate, lower), value: atStart, unit: totalUnit, finds: "atStart" }, antiderivativeSlips(rate, lower, letter)),
    withWrong(
      {
        say: decays ? "The antiderivative runs negative here, so work with its size: the total is the size at the start minus the size at the end." : "The total is the antiderivative at the top limit minus its value at the bottom limit.",
        show: decays ? `total = |F(${lowerText})| − |F(${upperText})|` : `total = F(${upperText}) − F(${lowerText})`,
        work: differenceWork,
        value: total,
        unit: totalUnit,
        finds: "total",
      },
      [
        [`${written(decays ? atStartP : atEndP)}`, decays ? "That is the size at the start alone. Take away the size at the end." : `That is the antiderivative at the upper limit alone. Take away its value at the lower limit, ${letter} = ${lowerText}.`],
        [`${written(atEndP)} + ${written(atStartP)}`, "The lower limit's value is subtracted, not added."],
      ],
    ),
  ];
  if (conversion && convertedQ) steps.push(withWrong({ say: conversion.say, show: conversion.show, work: conversion.work(written(totalP)), value: total * factor, unit: conversion.unit, finds: "converted" }, [[written(totalP), conversion.slip]]));

  return {
    story: areaStory(c, ctx, frame, rate, ids, lowerQ, upperQ, aside),
    question: areaQuestion(frame, Boolean(conversion)),
    quantities,
    asked: target,
    equations: areaEquations(rate, factor, Boolean(conversion)).filter((e) => e.vars.every((id) => quantities.some((q) => q.id === id))),
    relations: relations(`total = F(${letter}2) − F(${letter}1), where F is an antiderivative of the ${rateWord(frame)}`, [`total = the ${rateWord(frame)} at the end × ${spanWord(frame)}`, `That works only if the ${rateWord(frame)} stays the same; here it changes all the way along.`], [`total = F(${letter}2)`, "That counts everything from the start of the graph, not only from the lower limit."], [`total = the derivative of the ${rateWord(frame)}`, "Differentiating gives how fast the rate changes, not the total it adds up to."]),
    steps,
    idea: frame === "bed" ? "The area under a curve between two lines is a definite integral: the antiderivative at the upper limit minus the antiderivative at the lower limit." : "The total a rate adds up to is the area under its graph: the antiderivative at the upper limit minus the antiderivative at the lower limit.",
    hints: [`The ${frame === "bed" ? "area" : "total"} is the area under the graph of the ${rateWord(frame)} between the two limits, which is a definite integral.`, isExponential(rate) ? `Find an antiderivative of the ${rateWord(frame)}: an exponential e^(k${letter}) is divided by k, the number multiplying ${letter} in the exponent.` : `Find an antiderivative of the ${rateWord(frame)}: raise the power of each term by one and divide by the new power.`, "Put the upper limit in, put the lower limit in, and subtract the second from the first."],
    mistakes: distinctSlips(target.value, areaMistakes(rate, lower, upper, total, factor, steps.length - 1, Boolean(conversion), frame)),
    keyWords: AREA_KEY_WORDS[frame],
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: setting.prop }], caption: AREA_CAPTIONS[frame], people: c.people },
    diagram: areaDiagram(frame, rate, lower, upper, target.id),
  };
}

const spanWord = (frame: AreaFrame) => ({ tank: "how long it ran", pool: "how long it ran", train: "the time", bicycle: "the time", roof: "the hours", bed: "the length of the bed" })[frame];

const rateWord = (frame: AreaFrame) => ({ tank: "flow rate", pool: "flow rate", train: "velocity", bicycle: "velocity", roof: "power", bed: "height of the edge" })[frame];

function antiderivativeSlips(rate: Rate, t: number, letter: string): [string, string][] {
  const at = written(t);
  if (isExponential(rate)) return [[`${plain(rate.a)} × exp(${plain(rate.k)} × ${at})`, `Integrating e^(k${letter}) means dividing by k, the number multiplying ${letter} in the exponent.`]];
  const terms: [number, string][] = [[rate.a, at], [rate.b, `${at}^2`], [rate.c, `${at}^3`]];
  const raised = joinTerms(terms, " × ");
  return rate.b === 0 && rate.c === 0 ? [[`${plain(rate.a)} × ${at}^2`, "Integrating a constant gives the constant times the variable, not its square."]] : [[raised, `Integrating raises the power by one and divides by the new power: ${letter} becomes ${letter}²/2, ${letter}² becomes ${letter}³/3.`]];
}

/** What a player gets by raising the powers but skipping the division, or by dropping the exponent's divisor, at one limit. */
function slippedAntiderivative(rate: Rate, t: number): number {
  return isExponential(rate) ? rate.a * Math.exp(rate.k * t) : rate.a * t + rate.b * t * t + rate.c * t ** 3;
}

function areaMistakes(rate: Rate, lower: number, upper: number, total: number, factor: number, lastStep: number, converts: boolean, frame: AreaFrame): Mistake[] {
  const letter = AREA_SETTINGS[frame].letter;
  const decays = rate.form === "decay";
  const inAsked = (value: number) => value * factor;
  const sinceStart = decays ? -antiderivative(rate, lower) : antiderivative(rate, upper);
  // A polynomial's antiderivative is zero at the start, so the antiderivative at the upper limit is the total from the start; an exponential's is not.
  const startsAtZero = antiderivative(rate, 0) === 0;
  const fromTheStart = Math.abs(antiderivative(rate, upper) - antiderivative(rate, 0));
  const slip = slippedAntiderivative(rate, upper) - slippedAntiderivative(rate, lower);
  const slipped = Math.abs(slip);
  const out = [
    mistake(inAsked(sinceStart), decays ? "That is the size at the start alone. Take away the size at the end." : startsAtZero ? `That is everything since the start of the graph, ${letter} = 0. Subtract what had already built up by the lower limit.` : "That is the antiderivative at the upper limit alone. An antiderivative only means something as a difference between two limits.", 2),
    ...(startsAtZero || decays ? [] : [mistake(inAsked(fromTheStart), `That is everything from ${letter} = 0. Subtract what had already built up by the lower limit.`, 2)]),
    mistake(inAsked(valueAt(rate, upper) * (upper - lower)), `That multiplies the ${rateWord(frame)} at the end by ${spanWord(frame)}, as if it never changed. It changes all the way along, so integrate.`, 2),
    mistake(inAsked(slipped), isExponential(rate) ? `That leaves out the division by the number multiplying ${letter} in the exponent when integrating an exponential.` : "That raises each power but forgets to divide by the new power.", 0),
  ];
  if (converts) out.push(mistake(total, "That is the answer before the change of units. Convert it as the question asks.", lastStep));
  return out;
}

function areaEquations(rate: Rate, factor: number, converts: boolean): Equation[] {
  const present = (["a", "b", "c", "k"] as const).filter((id) => rate[id] !== 0);
  const rateFrom = (v: Record<string, number>): Rate => ({ form: rate.form, a: v.a ?? 0, b: v.b ?? 0, c: v.c ?? 0, k: v.k ?? 0 });
  const decays = rate.form === "decay";
  const stored = (v: Record<string, number>, t: number) => (decays ? -antiderivative(rateFrom(v), t) : antiderivative(rateFrom(v), t));
  const equations: Equation[] = [
    equation("antiderivative at the upper limit", ["atEnd", "t2", ...present], (v) => v.atEnd - stored(v, v.t2)),
    equation("antiderivative at the lower limit", ["atStart", "t1", ...present], (v) => v.atStart - stored(v, v.t1)),
    equation(decays ? "total = size at the start − size at the end" : "total = F(upper) − F(lower)", ["total", "atEnd", "atStart"], (v) => v.total - (decays ? v.atStart - v.atEnd : v.atEnd - v.atStart)),
  ];
  if (converts) equations.push(equation("the total in the unit asked for", ["converted", "total"], (v) => v.converted - v.total * factor));
  return equations;
}

type Aside = { quantity: Quantity; text: string };

/** A true number the story mentions in passing and the question never needs. */
function areaAside(ctx: MakeContext, c: Cast, frame: AreaFrame, runInByEnd: number): Aside {
  const item = (label: string, n: number, noun: string): Aside => ({ quantity: quantity("aside", label, n, "item", "distractor"), text: `${n} ${noun}` });
  switch (frame) {
    case "tank": {
      const capacity = Math.ceil((runInByEnd * 1.3) / 500) * 500;
      return { quantity: quantity("aside", "capacity of the aquarium", capacity, "l", "distractor"), text: `${shown(capacity)} litres` };
    }
    case "pool":
      return item("things watching the pool", between(ctx.rng, 3, 12), c.thing.plural);
    case "train":
      return item("carriages", between(ctx.rng, 4, 10), "carriages");
    case "bicycle": {
      const mass = between(ctx.rng, 55, 80);
      return { quantity: quantity("aside", "mass of the rider", mass, "kg", "distractor"), text: `${mass} kg` };
    }
    case "roof":
      return item("panels on the roof", between(ctx.rng, 8, 24), "panels");
    case "bed":
      return item("shrubs planted", between(ctx.rng, 6, 30), "shrubs");
  }
}

function areaStory(c: Cast, ctx: MakeContext, frame: AreaFrame, rate: Rate, ids: RateIds, lowerQ: Quantity, upperQ: Quantity, aside: Aside): Paragraph[] {
  const w = worldOf(ctx.world);
  const letter = AREA_SETTINGS[frame].letter;
  const formula = rateRuns(rate, ids, letter);
  const extra = given(aside.quantity, aside.text);
  switch (frame) {
    case "tank":
      return [
        para`A glass ${key("aquarium")} ${w.at} is filled by a tap whose flow changes as the water pressure does. ${c.friend.run} finds that the flow is ${["r(t) = ", ...formula]} litres a minute, where t is the number of minutes since the tap was turned on. The aquarium holds ${extra} when full.`,
        para`${c.friend.They} ${c.friend.does("want")} to know how much water ran in between ${given(lowerQ)} and ${given(upperQ)} after the tap was turned on.`,
      ];
    case "pool":
      return [
        para`${c.local.name}, ${c.local.role}, fills a paddling ${key("pool")} ${w.at} from a hose while ${extra} look on. The water runs in at ${["r(t) = ", ...formula]} litres a minute, where t is the number of minutes since the hose was switched on.`,
        para`${c.local.They} ${c.local.does("need")} to know how much runs in between ${given(lowerQ)} and ${given(upperQ)} after switching on.`,
      ];
    case "train":
      return [
        para`A ${key("train")} with ${extra} pulls out of a station near ${w.places[0]}. For a while its velocity is ${["v(t) = ", ...formula]} metres a second, where t is the number of seconds since it began to move.`,
        para`${c.local.name}, ${c.local.role}, wants the distance it covers between ${given(lowerQ)} and ${given(upperQ)} after it began to move.`,
      ];
    case "bicycle":
      return [
        para`${c.friend.run}, who weighs ${extra} with the kit, pushes off on a ${key("bicycle")} ${w.at}. After the push-off its velocity is ${["v(t) = ", ...formula]} metres a second, where t is the number of seconds since the push-off.`,
        para`${c.friend.They} ${c.friend.does("want")} the distance covered between ${given(lowerQ)} and ${given(upperQ)} after the push-off.`,
      ];
    case "roof":
      return [
        para`A ${key("solar")} roof ${w.at} carries ${extra}. On a clear day their output is ${["P(t) = ", ...formula]} kilowatts, where t is the number of hours since sunrise, until the sun sets.`,
        para`${c.local.name}, ${c.local.role}, wants the energy collected between ${given(lowerQ)} and ${given(upperQ)} after sunrise.`,
      ];
    case "bed":
      return [
        para`A flower ${key("bed")} ${w.at} has a straight edge along the ground and a curved edge opposite it, ${["y = ", ...formula]} metres above the straight one, where x is the distance in metres along it. ${c.friend.run} has planted ${extra} in it.`,
        para`The bed is cut off by two straight lines across it, at x = ${given(lowerQ, shown(lowerQ.value))} and x = ${given(upperQ, shown(upperQ.value))}, both in metres.`,
      ];
  }
}

function areaQuestion(frame: AreaFrame, converts: boolean): Paragraph {
  const inUnit = (words: string) => (converts ? `, in ${words}` : "");
  switch (frame) {
    case "tank":
    case "pool":
      return para`How ${asked("much water")} ran in during that stretch${inUnit("cubic metres")}?`;
    case "train":
      return para`How ${asked("far")} did the train travel in that stretch${inUnit("kilometres")}?`;
    case "bicycle":
      return para`How ${asked("far")} was that?`;
    case "roof":
      return para`How much ${asked("energy")} was collected in that stretch${inUnit("megajoules")}?`;
    case "bed":
      return para`What is the ${asked("area")} of the bed?`;
  }
}

const AREA_KEY_WORDS: Record<AreaFrame, string[]> = { tank: ["aquarium", "tap"], pool: ["pool", "hose"], train: ["train", "velocity"], bicycle: ["bicycle", "velocity"], roof: ["solar", "kilowatts"], bed: ["bed", "straight edge"] };

const AREA_CAPTIONS: Record<AreaFrame, string> = { tank: "An aquarium filling at a changing rate", pool: "A pool filling at a changing rate", train: "A train pulling away", bicycle: "A bicycle pushing off", roof: "Solar panels through the day", bed: "A flower bed with a curved edge" };

const AXIS_LABELS: Record<AreaFrame, [string, string]> = {
  tank: ["time t (min)", "flow r (l/min)"],
  pool: ["time t (min)", "flow r (l/min)"],
  train: ["time t (s)", "velocity v (m/s)"],
  bicycle: ["time t (s)", "velocity v (m/s)"],
  roof: ["hours since sunrise t", "power P (kW)"],
  bed: ["distance x (m)", "height y (m)"],
};

function areaDiagram(frame: AreaFrame, rate: Rate, lower: number, upper: number, askedId: string): Diagram {
  const reach = reachOf(rate, upper);
  const peak = Math.max(...range(0, reach, reach / 40).map((t) => valueAt(rate, t)));
  const [across, up] = AXIS_LABELS[frame];
  return {
    kind: "graph",
    x: { from: 0, to: Number(reach.toFixed(1)), label: across },
    y: { from: 0, to: Math.ceil(peak * 1.15), label: up },
    curves: [{ expr: curveText(rate), label: AREA_SETTINGS[frame].letter === "x" ? "y(x)" : "rate" }],
    shade: { from: lower, to: upper, curve: 0, label: frame === "bed" ? "area = ?" : "total = ?", ref: askedId },
  };
}

/* ---------- Volume of revolution ---------- */

type RevFrame = "vase" | "bell" | "glass" | "bowl" | "dome" | "nose" | "leg";

/**
 * The outlines, each with an antiderivative of y² a first-year student can
 * write: growing and dying exponentials, a parabola on its side (y² = kx),
 * a circle, and a straight line through (or above) the axis.
 */
type Profile = "growth" | "decay" | "parabola" | "circle" | "line";

type Outline = {
  profile: Profile;
  /** The radius at x = 0 for exponentials and lines. */
  a: number;
  /** The exponent of an exponential (negative for a bell), the slope of a line, the parabola's k, a circle's radius. */
  p: number;
  lower: number;
  upper: number;
};

/** An antiderivative of y² along the outline, with the constant chosen as the textbooks do. */
function squareIntegralAt(o: Outline, x: number): number {
  switch (o.profile) {
    case "growth":
    case "decay":
      return ((o.a * o.a) / (2 * o.p)) * Math.exp(2 * o.p * x);
    case "parabola":
      return (o.p * x * x) / 2;
    case "circle":
      return o.p * o.p * x - x ** 3 / 3;
    case "line":
      return o.a * o.a * x + o.a * o.p * x * x + (o.p * o.p * x ** 3) / 3;
  }
}

function outlineRadius(o: Outline, x: number): number {
  switch (o.profile) {
    case "growth":
    case "decay":
      return o.a * Math.exp(o.p * x);
    case "parabola":
      return Math.sqrt(o.p * x);
    case "circle":
      return Math.sqrt(Math.max(0, o.p * o.p - x * x));
    case "line":
      return o.a + o.p * x;
  }
}

const integralOf = (o: Outline) => squareIntegralAt(o, o.upper) - squareIntegralAt(o, o.lower);

type RevSetting = {
  unit: UnitId;
  volumeUnit: UnitId;
  /** The unit the question asks in, with the factor from the cube of the coordinate unit. */
  ask: { unit: UnitId; factor: number };
  prop: Prop["kind"];
};

const REV_SETTINGS: Record<RevFrame, RevSetting> = {
  vase: { unit: "cm", volumeUnit: "cm3", ask: { unit: "l", factor: 0.001 }, prop: "chalkboard-graph" },
  bell: { unit: "cm", volumeUnit: "cm3", ask: { unit: "cm3", factor: 1 }, prop: "chalkboard-graph" },
  glass: { unit: "cm", volumeUnit: "cm3", ask: { unit: "cm3", factor: 1 }, prop: "chalkboard-graph" },
  bowl: { unit: "cm", volumeUnit: "cm3", ask: { unit: "l", factor: 0.001 }, prop: "mixing-bowl" },
  dome: { unit: "m", volumeUnit: "m3", ask: { unit: "m3", factor: 1 }, prop: "tent-rope" },
  nose: { unit: "cm", volumeUnit: "cm3", ask: { unit: "l", factor: 0.001 }, prop: "rocket" },
  leg: { unit: "cm", volumeUnit: "cm3", ask: { unit: "cm3", factor: 1 }, prop: "chalkboard-graph" },
};

/** Draws the outline for a frame, sized like the thing the story names. */
function drawOutline(ctx: MakeContext, frame: RevFrame): Outline {
  const pick = <T,>(list: T[]) => ctx.rng.pick(list);
  switch (frame) {
    case "vase":
      return { profile: "growth", a: pick([3, 3.5, 4, 4.5, 5]), p: pick([0.03, 0.04, 0.05]), lower: 0, upper: pick(range(20, 36, 2)) };
    case "bell":
      return { profile: "decay", a: pick([4, 5, 6]), p: -pick([0.03, 0.04, 0.05, 0.06]), lower: 0, upper: pick([8, 10, 12]) };
    case "glass":
      return { profile: "parabola", a: 0, p: pick([1.5, 1.8, 2, 2.4, 2.5, 3]), lower: 0, upper: pick([6, 7, 8, 9, 10]) };
    case "bowl": {
      const radius = pick([10, 11, 12, 13, 14]);
      return { profile: "circle", a: 0, p: radius, lower: radius - pick([5, 6, 7, 8, 9]), upper: radius };
    }
    case "dome": {
      const radius = pick([2, 2.5, 3]);
      return { profile: "circle", a: 0, p: radius, lower: 0, upper: pick([1, 0.9, 0.8, 0.7]) * radius };
    }
    case "nose":
      return { profile: "line", a: 0, p: pick([0.05, 0.06, 0.08, 0.1]), lower: 0, upper: pick([40, 50, 60, 80]) };
    case "leg":
      return { profile: "line", a: pick([4, 5, 6]), p: -pick([0.03, 0.04, 0.05]), lower: pick([10, 15, 20]), upper: pick([50, 60, 70]) };
  }
}

/** The curve as the graph reads it, in the steps' own notation. */
function outlineText(o: Outline): string {
  switch (o.profile) {
    case "growth":
    case "decay":
      return `${plain(o.a)}e^(${plain(o.p)}x)`;
    case "parabola":
      return `√(${plain(o.p)}x)`;
    case "circle":
      return `√(${plain(o.p * o.p)} - x^2)`;
    case "line":
      return o.a === 0 ? `${plain(o.p)}x` : `${plain(o.a)} ${o.p < 0 ? "-" : "+"} ${plain(Math.abs(o.p))}x`;
  }
}

/** The antiderivative of y² at a limit, as the arithmetic a reader writes. */
function squareIntegralWork(o: Outline, x: number): string {
  const at = written(x);
  switch (o.profile) {
    case "growth":
      return `${plain(o.a)}^2 ÷ (2 × ${plain(o.p)}) × exp(2 × ${plain(o.p)} × ${at})`;
    case "decay":
      return `−${plain(o.a)}^2 ÷ (2 × ${plain(-o.p)}) × exp(−2 × ${plain(-o.p)} × ${at})`;
    case "parabola":
      return `${plain(o.p)} × ${at}^2 ÷ 2`;
    case "circle":
      return `${plain(o.p)}^2 × ${at} − ${at}^3 ÷ 3`;
    case "line":
      return o.a === 0 ? `${plain(o.p)}^2 × ${at}^3 ÷ 3` : `${plain(o.a)}^2 × ${at} − ${plain(o.a)} × ${plain(-o.p)} × ${at}^2 + ${plain(Math.abs(o.p))}^2 × ${at}^3 ÷ 3`;
  }
}

/** The algebra line before the arithmetic: y² and its antiderivative. */
function squareIntegralShown(o: Outline): string {
  switch (o.profile) {
    case "growth":
      return `y² = ${plain(o.a)}²e^(${plain(2 * o.p)}x), so ∫y² dx = (${plain(o.a)}² ÷ ${plain(2 * o.p)})e^(${plain(2 * o.p)}x)`;
    case "decay":
      return `y² = ${plain(o.a)}²e^(−${plain(-2 * o.p)}x), so ∫y² dx = −(${plain(o.a)}² ÷ ${plain(-2 * o.p)})e^(−${plain(-2 * o.p)}x)`;
    case "parabola":
      return `y² = ${plain(o.p)}x, so ∫y² dx = ${plain(o.p)}x²/2`;
    case "circle":
      return `y² = ${plain(o.p * o.p)} − x², so ∫y² dx = ${plain(o.p * o.p)}x − x³/3`;
    case "line":
      return o.a === 0 ? `y² = ${plain(o.p)}²x², so ∫y² dx = ${plain(o.p)}²x³/3` : `y² = (${plain(o.a)} − ${plain(-o.p)}x)², so ∫y² dx = ${plain(o.a)}²x − ${plain(o.a)} × ${plain(-o.p)}x² + ${plain(Math.abs(o.p))}²x³/3`;
  }
}

/** ∫y² from the base when the solid starts at x = 0: the exponentials' constant is not zero there, the others' is. */
function integralFromBaseWork(o: Outline): string {
  const upper = written(o.upper);
  if (o.profile === "growth") return `${plain(o.a)}^2 ÷ (2 × ${plain(o.p)}) × (exp(2 × ${plain(o.p)} × ${upper}) − 1)`;
  if (o.profile === "decay") return `${plain(o.a)}^2 ÷ (2 × ${plain(-o.p)}) × (1 − exp(−2 × ${plain(-o.p)} × ${upper}))`;
  return squareIntegralWork(o, o.upper);
}

function squareSlips(o: Outline, x: number): [string, string][] {
  const at = written(x);
  switch (o.profile) {
    case "growth":
    case "decay":
      return [[`${plain(o.a)}^2 × exp(2 × ${plain(o.p)} × ${at})`, "Integrating an exponential divides by its exponent, which here is 2k because y is squared."]];
    case "parabola":
      return [[`${plain(o.p)} × ${at}^2`, "Integrating x gives x²/2, so keep the 2."]];
    case "circle":
      return [[`${plain(o.p)} × ${at} − ${at}^3 ÷ 3`, "The square of the radius is R², not R."]];
    case "line":
      return [[`${plain(o.p)} × ${at}^3 ÷ 3`, "That squares only the slope: square the whole outline, then integrate."]];
  }
}

/** The area under y, summed in thin trapezoids: only for the wrong answers the book explains, never for the right one. */
function areaUnderRadius(o: Outline): number {
  const slices = 4000;
  const dx = (o.upper - o.lower) / slices;
  let sum = 0;
  for (let i = 0; i < slices; i++) sum += ((outlineRadius(o, o.lower + i * dx) + outlineRadius(o, o.lower + (i + 1) * dx)) / 2) * dx;
  return sum;
}

type RevQuantities = { all: Quantity[]; coefficients: Quantity[]; lowerQ?: Quantity; upperQ: Quantity; radiusQ?: Quantity; diameterQ?: Quantity };

function revQuantities(frame: RevFrame, o: Outline, unit: UnitId): RevQuantities {
  const coefficients: Quantity[] = [];
  if (o.profile === "growth" || o.profile === "decay") coefficients.push(quantity("a", "radius at the start", o.a, unit), quantity("k", "exponent", o.p, "none", "given", true));
  else if (o.profile === "parabola") coefficients.push(quantity("kp", "the constant k in y² = kx", o.p, unit));
  else if (o.profile === "line") {
    if (o.a !== 0) coefficients.push(quantity("a", "radius at the start", o.a, unit));
    coefficients.push(quantity("m", "slope of the outline", o.p, "none", "given", true));
  } else if (frame === "bowl") coefficients.push(quantity("radius", "radius of the ball", o.p, unit));
  const diameterQ = frame === "dome" ? quantity("diameter", "diameter of the floor", 2 * o.p, unit) : undefined;
  const radiusQ = frame === "dome" ? quantity("radius", "radius of the floor", o.p, unit, "between") : undefined;
  const lowerQ = o.lower !== 0 ? quantity("x1", "where the solid starts", o.lower, unit) : undefined;
  const upperQ = quantity("x2", "where the solid ends", o.upper, unit);
  return { all: [...coefficients, ...(diameterQ ? [diameterQ] : []), ...(radiusQ ? [radiusQ] : []), ...(lowerQ ? [lowerQ] : []), upperQ], coefficients, lowerQ, upperQ, radiusQ, diameterQ };
}

function revolveDraft(ctx: MakeContext, frame: RevFrame): Draft {
  const c = castFor(ctx);
  const setting = REV_SETTINGS[frame];
  const o = drawOutline(ctx, frame);
  const { ask } = setting;
  const integral = integralOf(o);
  const answerValue = Math.PI * integral * ask.factor;
  const hasLower = o.lower !== 0;
  const parts = revQuantities(frame, o, setting.unit);

  const atUpper = squareIntegralAt(o, o.upper);
  const atLower = squareIntegralAt(o, o.lower);
  const atUpperQ = quantity("atUpper", "antiderivative of y² at the upper limit", atUpper, setting.volumeUnit, "between");
  const atLowerQ = quantity("atLower", "antiderivative of y² at the lower limit", atLower, setting.volumeUnit, "between");
  const integralQ = quantity("integral", "the integral of y²", integral, setting.volumeUnit, "between");
  const volumeQ = quantity("volume", frame === "bowl" || frame === "vase" ? "capacity" : "volume", answerValue, ask.unit, "asked");
  const aside = revAside(ctx, frame);
  const quantities = [...parts.all, aside.quantity, ...(hasLower ? [atUpperQ, atLowerQ] : []), integralQ, volumeQ];

  const atUpperP = hasLower ? carried(squareIntegralWork(o, o.upper)) : 0;
  const atLowerP = hasLower ? carried(squareIntegralWork(o, o.lower)) : 0;
  const integralP = hasLower ? carried(`${written(atUpperP)} − ${written(atLowerP)}`) : carried(integralFromBaseWork(o));
  const steps: Step[] = [];
  if (parts.radiusQ && parts.diameterQ) steps.push(withWrong({ say: "The floor's radius is half its diameter.", work: `${written(parts.diameterQ.value)} ÷ 2`, value: o.p, unit: "m", finds: "radius" }, [[written(parts.diameterQ.value), "That is the diameter, not the radius."]]));
  if (hasLower) {
    steps.push(
      withWrong({ say: "Square the radius, integrate it, and put in the upper limit.", show: squareIntegralShown(o), work: squareIntegralWork(o, o.upper), value: atUpper, unit: setting.volumeUnit, finds: "atUpper" }, squareSlips(o, o.upper)),
      withWrong({ say: "Put in the lower limit.", work: squareIntegralWork(o, o.lower), value: atLower, unit: setting.volumeUnit, finds: "atLower" }, squareSlips(o, o.lower)),
      withWrong({ say: "Subtract the lower limit's value from the upper limit's.", work: `${written(atUpperP)} − ${written(atLowerP)}`, value: integral, unit: setting.volumeUnit, finds: "integral" }, [[written(atUpperP), "That forgets to take away the lower limit's value."]]),
    );
  } else {
    steps.push(withWrong({ say: "Square the radius, integrate it from the start of the solid, and put in the limit.", show: squareIntegralShown(o), work: integralFromBaseWork(o), value: integral, unit: setting.volumeUnit, finds: "integral" }, squareSlips(o, o.upper)));
  }
  const toLitres = ask.factor === 1 ? "" : " ÷ 1000";
  steps.push(
    withWrong(
      {
        say: ask.factor === 1 ? "Each thin disc has area πy² and thickness dx, so the volume is π times the integral." : "Each thin disc has area πy² and thickness dx, so the volume is π times the integral. A litre is 1000 cubic centimetres.",
        show: ask.factor === 1 ? "V = π ∫y² dx" : "V = π ∫y² dx, and 1000 cm³ = 1 litre",
        work: `π × ${written(integralP)}${toLitres}`,
        value: answerValue,
        unit: ask.unit,
        finds: "volume",
      },
      [
        [`${written(integralP)}${toLitres}`, "That forgets the π that comes from the area of each circular slice."],
        [`2 × π × ${written(integralP)}${toLitres}`, "A disc's area is πy², not 2πy²: 2πy is the circumference."],
      ],
    ),
  );

  const lastStep = steps.length - 1;
  const integralStep = lastStep - 1;
  const radiusArea = areaUnderRadius(o);
  const slips: Mistake[] = [
    mistake(integral * ask.factor, "That leaves out the π: each slice is a circle of area πy².", lastStep),
    mistake(Math.PI * radiusArea * radiusArea * ask.factor, "That squares the integral of y. The square belongs inside the integral: integrate y², not (∫y)².", integralStep),
    mistake(Math.PI * radiusArea * ask.factor, "That integrates y instead of y². The area of a slice is π times the radius squared.", integralStep),
  ];
  if (hasLower) slips.push(mistake(Math.PI * atUpper * ask.factor, "That forgets to subtract the value at the lower limit.", integralStep));
  if (frame === "dome") slips.push(mistake(Math.PI * integralOf({ ...o, p: 2 * o.p, upper: o.upper }) * ask.factor, "That uses the diameter where the radius belongs: the circle is x² + y² = r².", 0));
  if (ask.factor !== 1) slips.push(mistake(Math.PI * integral, "That is in cubic centimetres. Divide by 1000 for litres.", lastStep));

  return {
    story: revStory(c, ctx, frame, o, parts, aside),
    question: revQuestion(frame),
    quantities,
    asked: volumeQ,
    equations: revEquations(o, frame, ask.factor).filter((e) => e.vars.every((id) => quantities.some((q) => q.id === id))),
    relations: relations("Each slice is a disc of radius y, so V = π ∫ y² dx between the limits", ["V = ∫ y dx between the limits", "That is the area under the curve; a solid needs the circle each slice makes, πy²."], ["V = π (∫ y dx)²", "The square goes on y inside the integral, not on the whole integral."], ["V = 2π ∫ y² dx", "A disc's area is πy². The 2π belongs to a circle's circumference."]),
    steps,
    idea: "A solid made by turning a curve about the x axis is a stack of thin discs, each of area πy² and thickness dx, so its volume is π times the integral of y² between the limits.",
    hints: ["Picture the solid cut into thin round slices. What is the area of one slice, at distance x along the axis?", "Square the outline's equation, then integrate that with respect to x between the limits.", "Remember the π, put the upper limit in and take away the lower limit's value, and check the units."],
    mistakes: distinctSlips(answerValue, slips),
    keyWords: REV_KEY_WORDS[frame],
    answer: numberAnswer(volumeQ),
    scene: { groups: [], props: [{ kind: setting.prop }], caption: REV_CAPTIONS[frame], people: c.people },
    diagram: revDiagram(o, setting.unit),
  };
}

function revDiagram(o: Outline, unit: UnitId): Diagram {
  const symbol = UNITS[unit].symbol;
  const radii = range(o.lower, o.upper, (o.upper - o.lower) / 40).map((x) => outlineRadius(o, x));
  return {
    kind: "graph",
    x: { from: 0, to: o.profile === "circle" ? o.p : Math.ceil(o.upper * 1.1), label: `x (${symbol})` },
    y: { from: 0, to: Math.ceil(Math.max(...radii) * 1.2), label: `y (${symbol})` },
    curves: [{ expr: outlineText(o), label: "y = f(x)" }],
    shade: { from: o.lower, to: o.upper, curve: 0, label: "turned about the x axis", ref: "volume" },
    revolve: true,
    points: [{ x: o.upper, y: outlineRadius(o, o.upper), label: `x = ${written(o.upper)}`, ref: "x2" }],
  };
}

function revEquations(o: Outline, frame: RevFrame, factor: number): Equation[] {
  const outlineFrom = (v: Record<string, number>): Outline => ({ profile: o.profile, a: v.a ?? 0, p: { growth: v.k, decay: v.k, parabola: v.kp, circle: v.radius, line: v.m }[o.profile], lower: v.x1 ?? 0, upper: v.x2 });
  const shapeIds = { growth: ["a", "k"], decay: ["a", "k"], parabola: ["kp"], circle: ["radius"], line: o.a !== 0 ? ["a", "m"] : ["m"] }[o.profile];
  const equations: Equation[] = [];
  if (frame === "dome") equations.push(equation("radius = diameter ÷ 2", ["radius", "diameter"], (v) => v.radius - v.diameter / 2));
  if (o.lower !== 0) {
    equations.push(
      equation("antiderivative of y² at the upper limit", ["atUpper", "x2", ...shapeIds], (v) => v.atUpper - squareIntegralAt(outlineFrom(v), v.x2)),
      equation("antiderivative of y² at the lower limit", ["atLower", "x1", ...shapeIds], (v) => v.atLower - squareIntegralAt(outlineFrom(v), v.x1)),
      equation("the integral is the difference of the two", ["integral", "atUpper", "atLower"], (v) => v.integral - (v.atUpper - v.atLower)),
    );
  } else {
    equations.push(equation("the integral of y² from the start of the solid", ["integral", "x2", ...shapeIds], (v) => v.integral - (squareIntegralAt(outlineFrom(v), v.x2) - squareIntegralAt(outlineFrom(v), 0))));
  }
  equations.push(equation("volume = π × the integral, in the unit asked", ["volume", "integral"], (v) => v.volume - Math.PI * v.integral * factor));
  return equations;
}

function revAside(ctx: MakeContext, frame: RevFrame): Aside {
  const item = (label: string, n: number, noun: string): Aside => ({ quantity: quantity("aside", label, n, "item", "distractor"), text: `${n} ${noun}` });
  switch (frame) {
    case "vase": {
      const mass = between(ctx.rng, 6, 20) * 50;
      return { quantity: quantity("aside", "mass of the empty vase", mass, "g", "distractor"), text: `${shown(mass)} g` };
    }
    case "bell": {
      const pitch = ctx.rng.pick([262, 330, 392, 440, 523]);
      return { quantity: quantity("aside", "note of the bell", pitch, "Hz", "distractor"), text: `${pitch} Hz` };
    }
    case "glass": {
      const stem = between(ctx.rng, 8, 14);
      return { quantity: quantity("aside", "length of the stem", stem, "cm", "distractor"), text: `${stem} cm` };
    }
    case "bowl":
      return item("olives in the bowl", between(ctx.rng, 6, 20), "olives");
    case "dome":
      return item("people the tent sleeps", between(ctx.rng, 2, 8), "people");
    case "nose": {
      const mass = ctx.rng.pick([1.2, 1.5, 2, 2.5]);
      return { quantity: quantity("aside", "mass of the rocket", mass, "kg", "distractor"), text: `${mass} kg` };
    }
    case "leg":
      return item("legs on the table", ctx.rng.pick([3, 4, 6]), "legs");
  }
}

/** The outline's equation as story runs with each number marked, in the coordinates' own unit. */
function outlineRuns(o: Outline, parts: RevQuantities): Run[] {
  const number = (id: string) => parts.coefficients.find((q) => q.id === id) as Quantity;
  const shownNumber = (q: Quantity) => given(q, plain(q.value));
  switch (o.profile) {
    case "growth":
    case "decay":
      return ["y = ", shownNumber(number("a")), " e^(", given(number("k"), shown(o.p)), "x)"];
    case "parabola":
      return ["y = √(", shownNumber(number("kp")), "x)"];
    case "circle":
      return ["y = √(", shownNumber(number("radius")), "² − x²)"];
    case "line":
      return o.a === 0 ? ["y = ", shownNumber(number("m")), "x"] : ["y = ", shownNumber(number("a")), o.p < 0 ? " − " : " + ", given(number("m"), plain(Math.abs(o.p))), "x"];
  }
}

function revStory(c: Cast, ctx: MakeContext, frame: RevFrame, o: Outline, parts: RevQuantities, aside: Aside): Paragraph[] {
  const w = worldOf(ctx.world);
  const extra = given(aside.quantity, aside.text);
  const curve = frame === "dome" ? [] : outlineRuns(o, parts);
  const upper = given(parts.upperQ);
  switch (frame) {
    case "vase":
      return [
        para`${c.local.name}, ${c.local.role}, turns a flared ${key("vase")} ${w.at} on a wheel. The empty vase weighs ${extra}. Its outline, sketched on a chalkboard, is the ${key("curve")} ${curve}, where x is the height above the base and y is the radius, both in centimetres.`,
        para`The vase is ${upper} tall, measured from the base.`,
      ];
    case "bell":
      return [
        para`${c.friend.run} measures a small hand ${key("bell")} ${w.at} that rings at ${extra}. Taking the axis of the bell as the x axis, with the mouth at x = 0, its inner outline, sketched on a chalkboard, is the ${key("curve")} ${curve}, with x and y in centimetres.`,
        para`The bell is ${upper} deep from its mouth to the crown, and the metal is thin enough to ignore.`,
      ];
    case "glass":
      return [
        para`${c.local.name}, ${c.local.role}, fills a wine ${key("glass")} with a stem ${extra} long. On the chalkboard sketch, the inside of the bowl follows the ${key("curve")} ${curve}, turned about the x axis, with x measured up from the bottom of the bowl and both in centimetres.`,
        para`The bowl is ${upper} high, up to the rim.`,
      ];
    case "bowl":
      return [
        para`${c.friend.run} fills a round ${key("bowl")} ${w.at} with ${extra}. The bowl is a slice of a hollow ball, so its inside follows the ${key("curve")} ${curve} in centimetres, with x measured from the centre of the ball.`,
        para`The rim of the bowl is at x = ${given(parts.lowerQ as Quantity, plain(o.lower))} and its bottom at x = ${given(parts.upperQ, plain(o.upper))}.`,
      ];
    case "dome":
      return [
        para`${c.local.name}, ${c.local.role}, puts up a dome ${key("tent")} ${w.at} that sleeps ${extra}. The floor is a circle ${given(parts.diameterQ as Quantity)} across. Seen from the side, the tent's outline is a ${key("curve")}: an arc of a circle centred on the middle of the floor and passing through the floor's edge. The tent is that arc turned about the vertical line through the middle of the floor.`,
        para`The tent finishes in a flat top panel, at x = ${given(parts.upperQ, plain(o.upper))} metres above the floor, where x is measured up from the floor.`,
      ];
    case "nose":
      return [
        para`A ${key("rocket")} weighing ${extra} has a conical nose cone. Its outline, measured from the tip along the axis, is the ${key("curve")} ${curve}, with x and y in centimetres.`,
        para`${c.local.name}, ${c.local.role}, measures the nose cone as ${upper} long from the tip.`,
      ];
    case "leg":
      return [
        para`A table with ${extra} has its legs turned on a lathe. On the chalkboard sketch of a leg, measured from the top, the radius follows the ${key("curve")} ${curve}, with x and y in centimetres.`,
        para`${c.friend.run} wants the volume of wood in the stretch of one leg between x = ${given(parts.lowerQ as Quantity, plain(o.lower))} and x = ${given(parts.upperQ, plain(o.upper))}.`,
      ];
  }
}

const REV_KEY_WORDS: Record<RevFrame, string[]> = { vase: ["vase", "curve"], bell: ["bell", "curve"], glass: ["glass", "curve"], bowl: ["bowl", "curve"], dome: ["tent", "curve"], nose: ["rocket", "curve"], leg: ["lathe", "curve"] };

const REV_CAPTIONS: Record<RevFrame, string> = { vase: "A flared vase turned on a wheel", bell: "A small hand bell", glass: "The bowl of a wine glass", bowl: "A bowl cut from a ball", dome: "A dome tent", nose: "A rocket's nose cone", leg: "A table leg turned on a lathe" };

function revQuestion(frame: RevFrame): Paragraph {
  switch (frame) {
    case "vase":
      return para`What is the ${asked("capacity")} of the vase, in litres?`;
    case "bell":
      return para`What is the ${asked("volume of the cavity")} of the bell?`;
    case "glass":
      return para`How much ${asked("wine")} does the bowl hold when it is full?`;
    case "bowl":
      return para`What is the ${asked("capacity")} of the bowl, in litres?`;
    case "dome":
      return para`What is the ${asked("volume of air")} inside the tent, in cubic metres?`;
    case "nose":
      return para`What is the ${asked("volume")} of the nose cone, in litres?`;
    case "leg":
      return para`What is the ${asked("volume of wood")} in that stretch of the leg?`;
  }
}

const AREA_FRAMES: AreaFrame[] = ["tank", "pool", "train", "bicycle", "roof", "bed"];

const areaUnder: Generator = {
  id: "university.integration.area-under",
  level: "university",
  topic: TOPIC,
  title: "Area under a curve",
  frames: AREA_FRAMES,
  make: (ctx, frame) => areaDraft(ctx, frame as AreaFrame),
};

const volumeOfRevolution: Generator = {
  id: "university.integration.volume-revolution",
  level: "university",
  topic: TOPIC,
  title: "Solids of revolution",
  frames: ["vase", "bell", "glass", "bowl", "dome", "nose", "leg"],
  make: (ctx, frame) => revolveDraft(ctx, frame as RevFrame),
};

export const INTEGRATION: Generator[] = [areaUnder, volumeOfRevolution, ...WORK_AND_MEANS];
