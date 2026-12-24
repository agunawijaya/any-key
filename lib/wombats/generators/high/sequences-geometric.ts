import { asked, between, equation, given, mistake, para, quantity, relations } from "../../author";
import { money, shown } from "../../numbers";
import type { Rng } from "../../../kit/rng";
import { forReader } from "../../tidy";
import type { Answer, Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Step } from "../../types";
import type { UnitId } from "../../units";
import type { WorldId } from "../../worlds";
import { exactAnswer, exactMistakes, plausibleMistakes, reads, withinOnePercent, worked } from "./linear-simultaneous";
import { cashOf, drawUntil, kitFor, wellInside, type Kit } from "./sequences-kit";

/*
 * Geometric sequences: a quantity that is multiplied by the same number every
 * time. Four frames (a bouncing ball, a flock or colony growing by a share,
 * a piggy bank filled a little faster each week, a rumour that spreads), and
 * the question asked several ways: a term, the sum of the first few, how long
 * until a term drops below a limit, the total distance a bouncing ball
 * travels before it settles, and a later term from two known ones.
 *
 * Money is held in cents or pence; the worked steps are written in dollars
 * or pounds, so `scale` is the number of held units in one step unit.
 */

const TOPIC = "sequences";

type Kind = "term" | "sum" | "pass" | "forever" | "between";
type FrameId = "bounce" | "flock" | "deposits" | "rumour";

type Units = { held: UnitId; step: UnitId; scale: number };

type Voice = {
  kinds: Kind[];
  prop: Prop["kind"];
  axes: { x: string; y: string };
  names: { first: string; rate: string; term: string; count: string; total: string; place: string };
  units: Units;
  /** What the exponent counts: the n-th term is first × ratio^(n − offset). */
  offset: 0 | 1;
  /** The multiplier from the stated rate: 70% of the last height is 0.7, 12% more is 1.12, "tells three people" is 3. */
  ratio: (rate: number) => number;
  rateUnit: UnitId;
  place: string;
  places: string;
  draw: (rng: Rng) => { a: number; rate: number };
  /** The biggest count a term or a sum may use, for this first term and rate (keeps numbers sensible). */
  reach: (a: number, rate: number) => { low: number; high: number };
  intro: (a: Quantity, rate: Quantity) => Paragraph;
  twoKnown?: { intro: () => Paragraph; facts: (j: Quantity, vj: Quantity, k: Quantity, vk: Quantity) => Paragraph };
  aside: () => { quantity: Quantity; line: Paragraph };
  ask: Partial<Record<Kind, (q: Quantity) => Paragraph>>;
  answer: (value: number, kind: Kind) => Answer;
  keyWords: string[];
  /** The rate, as the picture's caption writes it. */
  caption: (rate: number) => string;
};

/* ---------- The four voices ---------- */

function bounce(k: Kit): Voice {
  const { friend } = k.c;
  const length = (q: Quantity) => given(q, `${shown(q.value)} cm`);
  return {
    kinds: ["term", "pass", "forever"],
    prop: "bouncing-ball",
    axes: { x: "bounce", y: "cm" },
    names: { first: "height the ball is dropped from", rate: "share of the last height", term: "height of that bounce", count: "bounce number", total: "distance travelled", place: "number of bounces" },
    units: { held: "cm", step: "cm", scale: 1 },
    offset: 0,
    ratio: (rate) => rate / 100,
    rateUnit: "percent",
    place: "bounce",
    places: "bounces",
    draw: (rng) => ({ a: between(rng, 10, 30) * 10, rate: rng.pick([50, 55, 60, 65, 70, 75, 80]) }),
    reach: (a, rate) => ({ low: 3, high: Math.max(3, Math.floor(Math.log(12 / a) / Math.log(rate / 100))) }),
    intro: (a, rate) => para`${k.at}, ${friend.run} drops a rubber ball from a height of ${length(a)} onto a hard floor. Each bounce reaches ${given(rate, `${rate.value}%`)} of the height of the bounce before it.`,
    aside: () => {
      const q = quantity("mass", "mass of the ball", between(k.ctx.rng, 3, 12) * 10, "g", "distractor");
      return { quantity: q, line: para`The ball weighs ${given(q, `${q.value} g`)}.` };
    },
    ask: {
      term: (n) => para`How ${asked("high")} does the ball rise on its ${given(n, `${ordinal(n.value)} bounce`)}, in centimetres?`,
      pass: (limit) => para`After how many ${asked("bounces")} does the ball first rise to less than ${length(limit)}?`,
      forever: () => para`In theory the ball keeps on bouncing, each time a little lower, until it settles. What ${asked("total distance")} does it travel, up and down, in centimetres?`,
    },
    answer: (value, kind) => (kind === "pass" ? exactAnswer(value, "item", "whole") : withinOnePercent(value, "cm", 1)),
    keyWords: ["of the height", "bounce"],
    caption: (rate) => `Each bounce reaches ${rate}% of the last`,
  };
}

/** The ordinal word-ending for a count: 1st, 2nd, 3rd, 4th, 11th, 21st. */
function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const ending = teen ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${ending}`;
}

type Habitat = { place: (k: Kit) => Paragraph; noun: string };

const HABITATS: Partial<Record<WorldId, Habitat>> = {
  farm: { noun: "sheep", place: (k) => para`${k.at}, ${k.c.friend.run} looks after a flock of sheep.` },
  rainforest: { noun: "tree frogs", place: (k) => para`${k.at}, ${k.c.friend.run} is studying a colony of tree frogs.` },
  harbour: { noun: "seals", place: (k) => para`${k.at}, ${k.c.friend.run} is counting a colony of seals on the rocks.` },
  market: { noun: "people", place: (k) => para`${k.at}, ${k.c.friend.run} is writing about the town's population.` },
};

const FLOCK_WORLDS = Object.keys(HABITATS) as WorldId[];

function flock(k: Kit): Voice {
  const habitat = HABITATS[k.ctx.world] ?? HABITATS.farm!;
  const count = (q: Quantity) => given(q, `${shown(q.value)} ${habitat.noun}`);
  const lead = habitat.place(k);
  return {
    kinds: ["term", "between"],
    prop: "population-sign",
    axes: { x: "year", y: "number" },
    names: { first: "number at the start", rate: "yearly growth", term: "number after that time", count: "years", total: "", place: "" },
    units: { held: "item", step: "item", scale: 1 },
    offset: 0,
    ratio: (rate) => 1 + rate / 100,
    rateUnit: "percent",
    place: "year",
    places: "years",
    draw: (rng) => ({ a: between(rng, 12, 30) * 50, rate: rng.pick([3, 5, 8, 10, 12, 15]) }),
    reach: () => ({ low: 4, high: 12 }),
    intro: (a, rate) => joinParagraphs(lead, para`There are ${count(a)} at the start, and every year the number grows by ${given(rate, `${rate.value}%`)} of what it was a year earlier.`),
    twoKnown: {
      intro: () => joinParagraphs(lead, para`Every year the number grows by the same share of what it was a year earlier.`),
      facts: (j, vj, kk, vk) => para`In ${given(j, `year ${shown(j.value)}`)} the count is ${count(vj)}, and in ${given(kk, `year ${shown(kk.value)}`)} it is ${count(vk)}.`,
    },
    aside: () => {
      const q = quantity("road", "distance to the nearest road", between(k.ctx.rng, 2, 40), "km", "distractor");
      return { quantity: q, line: para`The nearest road is ${given(q)} away.` };
    },
    ask: {
      term: (n) => para`How many ${asked(habitat.noun)} will there be after ${given(n, `${n.value} years`)}, to the nearest whole number?`,
      between: (m) => para`How many ${asked(habitat.noun)} will there be in ${given(m, `year ${shown(m.value)}`)}?`,
    },
    answer: (value, kind) => (kind === "between" ? exactAnswer(value, "item", "whole") : { kind: "number", value, unit: "item", form: "whole", tolerance: { kind: "relative", share: 0.01 }, units: [] }),
    keyWords: ["grows by", "grows"],
    caption: (rate) => `Growing ${rate}% a year`,
  };
}

/** Two paragraphs written as one, so a story's opening and its rule read as a single paragraph. */
const joinParagraphs = (first: Paragraph, second: Paragraph): Paragraph => [...first, " ", ...second];

function deposits(k: Kit): Voice {
  const cash = cashOf(k.ctx);
  const { friend } = k.c;
  const amount = (q: Quantity) => given(q, money(Math.round(q.value), cash.currency, true));
  return {
    kinds: ["term", "sum"],
    prop: "piggy-bank",
    axes: { x: "week", y: cash.currency === "dollar" ? "dollars" : "pounds" },
    names: { first: "put in during week 1", rate: "weekly increase", term: "put in that week", count: "number of weeks", total: "in the piggy bank", place: "" },
    units: { held: cash.unit, step: cash.major, scale: 100 },
    offset: 1,
    ratio: (rate) => 1 + rate / 100,
    rateUnit: "percent",
    place: "week",
    places: "weeks",
    draw: (rng) => ({ a: between(rng, 10, 30), rate: rng.pick([5, 8, 10, 12]) }),
    reach: () => ({ low: 6, high: 12 }),
    intro: (a, rate) => para`${k.at}, ${friend.run} starts a piggy bank with nothing in it. In the first week ${friend.run} puts in ${amount(a)}, and each week after that puts in ${given(rate, `${rate.value}%`)} more than the week before.`,
    aside: () => {
      const q = quantity("years", "years in the family", between(k.ctx.rng, 3, 9), "item", "distractor");
      return { quantity: q, line: para`The piggy bank has been in the family for ${given(q, `${q.value} years`)}.` };
    },
    ask: {
      term: (n) => para`How much ${asked("money")} does ${friend.run} put in during ${given(n, `week ${shown(n.value)}`)}, to the nearest cent?`,
      sum: (n) => para`How much ${asked("money")} is in the piggy bank after ${given(n, `${shown(n.value)} weeks`)}, to the nearest cent, if nothing is taken out?`,
    },
    answer: (value) => ({ kind: "number", value, unit: cash.unit, form: "money", tolerance: { kind: "relative", share: 0.01 }, units: [] }),
    keyWords: ["more than the week before", "each week"],
    caption: (rate) => `${rate}% more each week`,
  };
}

const RUMOUR_WORLDS: WorldId[] = ["bakery", "farm", "harbour", "market", "school", "music-hall", "football", "circus", "garage"];

function rumour(k: Kit): Voice {
  const { friend } = k.c;
  const people = (q: Quantity) => given(q, `${shown(q.value)} ${q.value === 1 ? "person" : "people"}`);
  return {
    kinds: ["term", "sum"],
    prop: "population-sign",
    axes: { x: "day", y: "people" },
    names: { first: "people told on the first day", rate: "people each one tells", term: "people who hear on that day", count: "number of days", total: "people who have heard", place: "" },
    units: { held: "item", step: "item", scale: 1 },
    offset: 1,
    ratio: (rate) => rate,
    rateUnit: "item",
    place: "day",
    places: "days",
    draw: (rng) => ({ a: between(rng, 1, 5), rate: between(rng, 2, 4) }),
    reach: (_a, rate) => ({ low: 4, high: rate === 2 ? 9 : rate === 3 ? 7 : 6 }),
    intro: (a, rate) => para`${k.at}, a rumour starts to spread round the town. On the first day ${friend.run} tells ${people(a)}. On every day after that, each person who heard it the day before tells ${given(rate, `${rate.value} people`)} who have not heard it yet.`,
    aside: () => {
      const q = quantity("streets", "streets in the town", between(k.ctx.rng, 4, 14), "item", "distractor");
      return { quantity: q, line: para`The town has ${given(q, `${q.value} streets`)}.` };
    },
    ask: {
      term: (n) => para`How many ${asked("people")} hear the rumour for the first time on ${given(n, `day ${shown(n.value)}`)}?`,
      sum: (n) => para`How many ${asked("people")} have heard the rumour altogether by the end of ${given(n, `day ${shown(n.value)}`)}, not counting the one who started it?`,
    },
    answer: (value) => exactAnswer(value, "item", "whole"),
    keyWords: ["each person", "day"],
    caption: (rate) => `Each person tells ${rate} more`,
  };
}

const VOICES: Record<FrameId, (k: Kit) => Voice> = { bounce, flock, deposits, rumour };

/* ---------- What every kind of question builds on ---------- */

type Base = {
  k: Kit;
  v: Voice;
  a: number;
  rate: number;
  /** The multiplier each time. */
  r: number;
  aQ: Quantity;
  rateQ: Quantity;
  extra: { quantity: Quantity; line: Paragraph };
};

const held = (b: Base, value: number) => value * b.v.units.scale;
const ratioText = (b: Base) => reads(b.r);
const termAt = (b: Base, n: number) => b.a * b.r ** (n - b.v.offset);

function question(b: Base, kind: Kind, q: Quantity): Paragraph {
  const ask = b.v.ask[kind];
  if (!ask) throw new Error(`geometric: the ${b.v.place} frame has no ${kind} question`);
  return ask(q);
}

/** The number a student sees for a power: two decimals, or three figures below one. */
const printed = forReader;

const lineCurve = (b: Base, shift = 0) => ({ expr: `${reads(b.a)} × ${ratioText(b)}^(x${shift ? ` − ${shift}` : ""})`, dashed: true });

const graphOf = (b: Base, xTo: number, top: number, extra: Partial<Extract<Diagram, { kind: "graph" }>>): Diagram => ({
  kind: "graph",
  x: { from: 0, to: xTo, label: b.v.axes.x },
  y: { from: 0, to: Math.ceil(top * 1.1), label: b.v.axes.y },
  curves: [lineCurve(b, b.v.offset)],
  ...extra,
});

const sceneOf = (b: Base) => ({ groups: [], props: [{ kind: b.v.prop } as Prop], caption: b.v.caption(b.rate), people: b.k.c.people });

function slips(b: Base, answer: number, list: Mistake[], exact: boolean, places?: number): Mistake[] {
  return exact ? exactMistakes(answer, list) : plausibleMistakes(answer, list, places);
}

/* ---------- A term ---------- */

function termDraft(b: Base): Draft {
  const { v } = b;
  const { low, high } = v.reach(b.a, b.rate);
  const n = drawUntil(
    () => between(b.k.ctx.rng, low, high),
    (count) => stepsAgree(b, count),
  );
  const e = n - v.offset;
  const factor = b.r ** e;
  const value = b.a * factor;
  const nQ = quantity("n", v.names.count, n, "item");
  const factorQ = quantity("factor", `the multiplier, ${e} times over`, factor, "ratio", "between");
  const answerValue = v.units.scale === 100 || v.units.held === "item" ? Math.round(held(b, value)) : held(b, value);
  const termQ = quantity("term", v.names.term, answerValue, v.units.held, "asked");
  const answer = v.answer(answerValue, "term");
  const exact = answer.kind === "number" && answer.tolerance.kind === "exact";
  const f = reads(factor);
  const steps: Step[] = [
    worked(`Each ${v.place} multiplies by ${ratioText(b)}, and that happens ${e} times, so the factor is that number to the power ${e}.`, `factor = ratio^${v.offset ? "(n − 1)" : "n"}`, `${ratioText(b)}^${e}`, factor, "ratio", "factor", [
      [`${ratioText(b)} × ${e}`, "Repeated multiplying is a power. Multiplying the ratio by the count would add the same amount each time."],
      [
        `${ratioText(b)}^${e + 1}`,
        v.offset ? `The first ${v.place} is not multiplied by anything, so the power is one less than the ${v.place} number.` : `The power is the number of ${v.places} that have passed, no more.`,
      ],
      ...(v.rateUnit === "percent" ? [[`${reads(b.rate)}^${e}`, "The percentage is not the ratio. Each term is multiplied by the ratio, which is the percentage as a decimal."] as [string, string]] : []),
    ]),
    worked(`Multiply the first term by that factor.`, "term = first × factor", `${reads(b.a)} × ${f}`, value, v.units.step, "term", [
      [`${reads(b.a)} + ${f}`, "The first term is multiplied by the factor, not added to it."],
      [`${reads(b.a)} × ${e}`, "That multiplies the first term by the number of steps; each step multiplies by the ratio."],
    ]),
  ];
  const wrongPower = (power: number) => b.a * b.r ** power;
  const mistakes = slips(
    b,
    answerValue,
    [
      mistake(held(b, wrongPower(e + 1)), `That applies the ratio one time too many.`, 0),
      mistake(held(b, wrongPower(e - 1)), `That applies the ratio one time too few.`, 0),
      mistake(held(b, b.a * (1 + e * (b.r - 1))), "That adds the same amount each time. Here the term is multiplied by the same number each time.", 0),
    ],
    exact,
    answer.kind === "number" ? answer.places : undefined,
  );
  const top = Math.max(b.a, value);
  const diagram: Diagram =
    v.axes.x === "day"
      ? { kind: "chart", x: "day", y: "people", bars: Array.from({ length: n }, (_, i) => ({ label: String(i + 1), value: termAt(b, i + 1), ...(i === 0 ? { shown: shown(b.a), ref: "a" } : i === n - 1 ? { missing: true, shown: "?", ref: "term" } : {}) })) }
      : graphOf(b, n + 1, top, { points: [{ x: v.offset, y: b.a, label: shown(b.a), ref: "a" }, { x: n, y: value, label: "?", ref: "term" }] });
  return {
    story: [v.intro(b.aQ, b.rateQ), b.extra.line],
    question: question(b, "term", nQ),
    quantities: [b.aQ, b.rateQ, nQ, b.extra.quantity, factorQ, termQ],
    asked: termQ,
    equations: [
      equation(`factor = ratio^${v.offset ? "(n − 1)" : "n"}`, ["factor", "rate", "n"], (x) => x.factor - v.ratio(x.rate) ** (x.n - v.offset)),
      equation("term = first × factor", ["term", "a", "factor"], (x) => x.term - x.a * x.factor),
    ],
    relations: relations(
      `term n = first × ratio^${v.offset ? "(n − 1)" : "n"}`,
      [`term n = first + ${v.offset ? "(n − 1)" : "n"} × ratio`, "That adds the same amount each time. Here each term is multiplied by the same number."],
      [`term n = first × ratio × ${v.offset ? "(n − 1)" : "n"}`, "Multiplying the ratio by the count is not repeated multiplying: that is a power."],
      [`term n = (first × ratio)^${v.offset ? "(n − 1)" : "n"}`, "Only the ratio is raised to the power; the first term multiplies once."],
    ),
    steps,
    idea: `When every term is the one before multiplied by the same number, the ${v.offset ? "n-th term is the first term times the ratio to the power n − 1" : "term after n steps is the first term times the ratio to the power n"}.`,
    hints: [`What is each ${v.place}'s amount multiplied by to get the next?`, "How many times is that multiplying done?", "Repeated multiplying is a power: raise the ratio to that number, then multiply the first term by it."],
    mistakes,
    keyWords: v.keyWords,
    answer,
    scene: sceneOf(b),
    diagram,
  };
}

/** The printed working has to land inside the marking: powers rounded to two decimals must not move the answer. */
function stepsAgree(b: Base, n: number): boolean {
  const e = n - b.v.offset;
  const exact = b.a * b.r ** e;
  const carried = b.a * printed(b.r ** e);
  return Math.abs(carried - exact) <= 0.004 * exact;
}

/* ---------- The sum of the first n ---------- */

function sumDraft(b: Base): Draft {
  const { v } = b;
  const { low, high } = v.reach(b.a, b.rate);
  const n = drawUntil(
    () => between(b.k.ctx.rng, low, high),
    (count) => sumAgrees(b, count),
  );
  const growth = b.r ** n - 1;
  const total = (b.a * growth) / (b.r - 1);
  const nQ = quantity("n", v.names.count, n, "item");
  const growthQ = quantity("growth", "the power of the ratio, less 1", growth, "ratio", "between");
  const totalValue = v.units.held === "item" ? Math.round(total) : Math.round(held(b, total));
  const totalQ = quantity("total", v.names.total, totalValue, v.units.held, "asked");
  const exact = v.units.held === "item";
  const g = reads(growth);
  const step = reads(b.r - 1);
  const steps: Step[] = [
    worked(`Raise the ratio to the power ${n}, then take 1 away.`, "growth = ratio^n − 1", `${ratioText(b)}^${n} − 1`, growth, "ratio", "growth", [
      [`${ratioText(b)}^${n - 1} − 1`, `All ${n} terms are being added, so the power is ${n}.`],
      [`${ratioText(b)}^${n}`, "The 1 is taken away too: it comes from subtracting the first term's own share."],
    ]),
    worked(`The sum is the first term times that growth, divided by the ratio less 1.`, "sum = first × (ratio^n − 1) ÷ (ratio − 1)", `${reads(b.a)} × ${g} ÷ ${step}`, total, v.units.step, "total", [
      [`${reads(b.a)} × ${g}`, `That leaves out the division by ratio − 1, which is ${step}.`],
      [`${reads(b.a)} × ${g} ÷ ${ratioText(b)}`, `The divisor is the ratio less 1, which is ${step}, not the ratio.`],
      [`${reads(b.a)} × ${n}`, "The terms are not all as big as the first: each one is bigger than the one before."],
    ]),
  ];
  const mistakes = slips(
    b,
    totalValue,
    [
      mistake(held(b, (b.a * (b.r ** (n - 1) - 1)) / (b.r - 1)), "That uses the power n − 1, which adds up one term too few.", 0),
      mistake(held(b, b.a * growth), "That leaves out the division by ratio − 1.", 1),
      mistake(held(b, (b.a * b.r ** n) / (b.r - 1)), "The 1 must be taken off the power before dividing.", 0),
      mistake(held(b, b.a * b.r ** (n - 1)), "That is only the last term, not the sum of them all.", 1),
    ],
    exact,
    2,
  );
  const bars = Array.from({ length: n }, (_, i) => ({ label: String(i + 1), value: termAt(b, i + 1), ...(i === 0 ? { ref: "a" } : {}) }));
  return {
    story: [v.intro(b.aQ, b.rateQ), b.extra.line],
    question: question(b, "sum", nQ),
    quantities: [b.aQ, b.rateQ, nQ, b.extra.quantity, growthQ, totalQ],
    asked: totalQ,
    equations: [
      equation("growth = ratio^n − 1", ["growth", "rate", "n"], (x) => x.growth - (v.ratio(x.rate) ** x.n - 1)),
      equation("sum × (ratio − 1) = first × growth", ["total", "a", "growth", "rate"], (x) => x.total * (v.ratio(x.rate) - 1) - x.a * x.growth),
    ],
    relations: relations(
      "sum = first × (ratio^n − 1) ÷ (ratio − 1)",
      ["sum = first × n", "That would be right if every term were the same size as the first."],
      ["sum = first × ratio^n", "That is the next term, not the total of the terms so far."],
      ["sum = n ÷ 2 × (first + last)", "That is the sum of an arithmetic sequence, where the same amount is added each time."],
    ),
    steps,
    idea: "Multiply the sum of the terms by the ratio and subtract the original sum: nearly everything cancels, leaving first × (ratio^n − 1). Divide by ratio − 1 to get the sum itself.",
    hints: [`Each ${v.place} is bigger than the one before. What is the ratio?`, "Is there a shortcut for adding up terms that are multiplied by the same number each time?", "Raise the ratio to the number of terms, take away 1, multiply by the first term and divide by the ratio less 1."],
    mistakes,
    keyWords: v.keyWords,
    answer: v.answer(totalValue, "sum"),
    scene: sceneOf(b),
    diagram: { kind: "chart", x: v.axes.x, y: `${v.axes.y} (sum of the first ${n} = ?)`, bars },
  };
}

function sumAgrees(b: Base, n: number): boolean {
  const growth = b.r ** n - 1;
  const total = (b.a * growth) / (b.r - 1);
  const carried = (b.a * printed(growth)) / printedStepDivisor(b);
  return Math.abs(carried - total) <= 0.004 * total && growth >= 0.7;
}

const printedStepDivisor = (b: Base) => printed(b.r - 1);

/* ---------- How many bounces until it is below a limit ---------- */

function passDraft(b: Base): Draft {
  const { v } = b;
  const { limit, exact: needed } = drawUntil(
    () => {
      const bounces = between(b.k.ctx.rng, 5, 14);
      const limit = Math.round(b.a * b.r ** (bounces - 1 + 0.2 + 0.6 * b.k.ctx.rng.float()));
      return { limit, exact: Math.log(limit / b.a) / Math.log(b.r) };
    },
    (x) => x.limit >= 3 && x.limit <= 40 && wellInside(x.exact, 0.15),
  );
  const place = Math.ceil(needed);
  const ratio = limit / b.a;
  const limitQ = quantity("limit", "height to fall below", limit, "cm");
  const ratioQ = quantity("ratio", "limit as a share of the drop height", ratio, "ratio", "between");
  const neededQ = quantity("exact", "bounces needed, not yet rounded up", needed, "item", "between");
  const placeQ = quantity("place", v.names.place, place, "item", "asked");
  const ratioShown = reads(ratio);
  // The second step takes the logs of the ratio as printed, so its result is the printed ratio's, not the exact one.
  const n = reads(Math.log(printed(ratio)) / Math.log(b.r));
  const steps: Step[] = [
    worked("Divide the limit by the height the ball is dropped from: that is the share the bounce must fall to.", "first × ratio^n = limit, so ratio^n = limit ÷ first", `${reads(limit)} ÷ ${reads(b.a)}`, ratio, "ratio", "ratio", [
      [`${reads(b.a)} ÷ ${reads(limit)}`, "The limit is the smaller number, so it goes on top."],
      [`${reads(b.a)} − ${reads(limit)}`, "That is how much height is lost. The share needed is the limit divided by the drop height."],
    ]),
    worked("Take logs to bring the power down.", `${ratioText(b)}^n = ${ratioShown}, so n = ln(${ratioShown}) ÷ ln(${ratioText(b)})`, `ln(${ratioShown}) ÷ ln(${ratioText(b)})`, needed, "item", "exact", [
      [`${ratioShown} ÷ ${ratioText(b)}`, "The power is brought down with logarithms, not by dividing the two numbers."],
      [`ln(${ratioText(b)}) ÷ ln(${ratioShown})`, "That is the other way up: the log of the target goes on top."],
      [`ln(${ratioShown}) × ln(${ratioText(b)})`, "The two logs are divided, not multiplied."],
    ]),
    worked(`The ball is only ever at a whole number of bounces, so ${n} is rounded up to the next whole bounce.`, `${n} → ${place}`, `ceil(${n})`, place, "item", "place", [
      [`floor(${n})`, "At that bounce the ball is still above the limit."],
      [`${n}`, "A whole number of bounces is wanted."],
    ]),
  ];
  const mistakes = exactMistakes(place, [
    mistake(place - 1, "At that bounce the ball is still above the limit.", 2),
    mistake(place + 1, "That is one bounce too many: the bounce before already falls below the limit.", 2),
    mistake(Math.ceil((b.a - limit) / (b.a * (1 - b.r))), "That treats every bounce as losing the same height. Each bounce loses the same share, so the loss gets smaller.", 1),
  ]);
  return {
    story: [v.intro(b.aQ, b.rateQ), b.extra.line],
    question: question(b, "pass", limitQ),
    quantities: [b.aQ, b.rateQ, limitQ, b.extra.quantity, ratioQ, neededQ, placeQ],
    asked: placeQ,
    equations: [
      equation("ratio = limit ÷ first", ["ratio", "limit", "a"], (x) => x.ratio - x.limit / x.a),
      equation("ratio = (share of the last height)^bounces", ["ratio", "rate", "exact"], (x) => x.ratio - (x.rate / 100) ** x.exact),
      equation("whole bounces = bounces needed, rounded up", ["place", "exact"], (x) => x.place - Math.ceil(x.exact)),
    ],
    relations: relations(
      "first × ratio^n = limit, solved for n with logarithms and rounded up",
      ["first − n × ratio = limit", "That takes the same amount off each time. Each bounce keeps the same share instead."],
      ["first × ratio × n = limit", "Repeated multiplying is a power, not a product with n."],
      ["ratio^n = first ÷ limit", "The limit is the smaller height, so it is the limit divided by the first height."],
    ),
    steps,
    idea: "Each bounce keeps the same share of the last height, so after n bounces the height is the drop height times that share to the power n. Logarithms bring n down, and the count is rounded up.",
    hints: ["What share of the drop height is the limit?", "The share of each bounce, multiplied by itself n times, must reach that. What brings a power down?", "Divide logs to find n, then think: can the ball bounce 6.4 times?"],
    mistakes,
    keyWords: v.keyWords,
    answer: v.answer(place, "pass"),
    scene: sceneOf(b),
    diagram: graphOf(b, place + 2, b.a, {
      curves: [lineCurve(b), { expr: String(limit), label: "limit", ref: "limit", dashed: true }],
      points: [{ x: place, y: b.a * b.r ** place, label: "?", ref: "place" }],
    }),
  };
}

/* ---------- The whole distance a ball travels before it settles ---------- */

function foreverDraft(b: Base): Draft {
  const { v } = b;
  const first = b.a * b.r;
  const ups = first / (1 - b.r);
  const total = b.a + 2 * ups;
  const firstQ = quantity("first", "height of the first bounce", first, "cm", "between");
  const upsQ = quantity("ups", "the heights of all the bounces added up", ups, "cm", "between");
  const totalQ = quantity("total", v.names.total, total, "cm", "asked");
  const f = reads(first);
  const u = reads(ups);
  const steps: Step[] = [
    worked("The first bounce reaches the drop height times the ratio.", "first bounce = drop height × ratio", `${reads(b.a)} × ${ratioText(b)}`, first, "cm", "first", [
      [`${reads(b.a)} ÷ ${ratioText(b)}`, "Each bounce is lower than the one before, so multiply by the ratio."],
      [`${reads(b.a)} × ${reads(b.rate)}`, "The ratio is the percentage as a decimal."],
    ]),
    worked("The heights of all the bounces make a geometric series that never ends but adds up to a fixed amount: the first term divided by 1 minus the ratio.", "sum to infinity = first ÷ (1 − ratio)", `${f} ÷ (1 − ${ratioText(b)})`, ups, "cm", "ups", [
      [`${f} ÷ ${ratioText(b)}`, "The divisor is 1 minus the ratio."],
      [`${f} × (1 − ${ratioText(b)})`, "The sum divides by 1 − ratio, it does not multiply by it."],
    ]),
    worked("Every bounce is travelled twice, up and then down. Add the first drop, which happens only once.", "distance = drop height + 2 × (sum of the bounce heights)", `${reads(b.a)} + 2 × ${u}`, total, "cm", "total", [
      [`${reads(b.a)} + ${u}`, "Each bounce is travelled up and down, so double the heights."],
      [`2 × (${reads(b.a)} + ${u})`, "The first drop is travelled only once, going down."],
    ]),
  ];
  const mistakes = plausibleMistakes(total, [
    mistake(b.a / (1 - b.r), "That adds the heights only once. Each bounce is travelled up and then down.", 2),
    mistake(b.a + ups, "That counts each bounce once. Going up and coming down are two journeys.", 2),
    mistake((2 * b.a) / (1 - b.r), "The first drop is travelled only once, going down, not twice.", 2),
    mistake(b.a * (1 + b.r), "That is only the drop and the first bounce. The ball keeps bouncing.", 2),
  ], 1);
  return {
    story: [v.intro(b.aQ, b.rateQ), b.extra.line],
    question: question(b, "forever", b.aQ),
    quantities: [b.aQ, b.rateQ, b.extra.quantity, firstQ, upsQ, totalQ],
    asked: totalQ,
    equations: [
      equation("first bounce = drop height × ratio", ["first", "a", "rate"], (x) => x.first - (x.a * x.rate) / 100),
      equation("sum of the bounce heights × (1 − ratio) = first bounce", ["ups", "first", "rate"], (x) => x.ups * (1 - x.rate / 100) - x.first),
      equation("distance = drop height + 2 × sum of the bounce heights", ["total", "a", "ups"], (x) => x.total - (x.a + 2 * x.ups)),
    ],
    relations: relations(
      "distance = drop height + 2 × first bounce ÷ (1 − ratio)",
      ["distance = drop height ÷ (1 − ratio)", "That adds up the heights only once. Each bounce is travelled up and down."],
      ["distance = 2 × drop height ÷ (1 − ratio)", "The first drop is travelled only once."],
      ["distance = drop height × (1 + ratio)", "That stops after the first bounce, but the ball keeps bouncing."],
    ),
    steps,
    idea: "The bounce heights form a geometric series with a ratio below 1, so they add up to a fixed total however long the ball bounces. Each bounce is travelled twice, and the first drop once.",
    hints: ["How high is the first bounce?", "The bounces get smaller by the same share. Is there a total they approach?", "How many times is each bounce travelled? And the first drop?"],
    mistakes,
    keyWords: v.keyWords,
    answer: v.answer(total, "forever"),
    scene: sceneOf(b),
    diagram: graphOf(b, 8, b.a, { y: { from: 0, to: Math.ceil(b.a * 1.1), label: "cm (total distance travelled = ?)" }, points: [{ x: 0, y: b.a, label: shown(b.a), ref: "a" }, { x: 1, y: first, label: f, ref: "first" }] }),
  };
}

/* ---------- A later term from two known ones ---------- */

type Ratio = { num: number; den: number };
const RATIOS: Ratio[] = [{ num: 3, den: 2 }, { num: 6, den: 5 }, { num: 5, den: 4 }, { num: 2, den: 1 }, { num: 3, den: 1 }];

function betweenDraft(b: Base): Draft {
  const { v } = b;
  const two = v.twoKnown;
  if (!two) throw new Error("geometric: this frame cannot give two known terms");
  const { rng } = b.k.ctx;
  const pick = rng.pick(RATIOS);
  const r = pick.num / pick.den;
  const j = between(rng, 1, 3);
  const span = between(rng, 2, 3);
  const kk = j + span;
  const extra = between(rng, 1, 3);
  const m = kk + extra;
  const powers = span + extra;
  // Chosen so every term from year j to year m is a whole number of animals, and the counts stay in the hundreds or thousands.
  const unit = pick.den === 1 ? between(rng, 10, 40) : between(rng, 1, 3) * (pick.den ** powers <= 100 ? 10 : 1);
  const vj = unit * pick.den ** powers;
  const vk = unit * pick.den ** extra * pick.num ** span;
  const value = unit * pick.num ** powers;
  const jQ = quantity("j", "first known year", j, "item");
  const kQ = quantity("k", "second known year", kk, "item");
  const mQ = quantity("m", "year asked about", m, "item");
  const vjQ = quantity("vj", `count in year ${j}`, vj, "item");
  const vkQ = quantity("vk", `count in year ${kk}`, vk, "item");
  const ratioQ = quantity("ratio", "the multiplier each year", r, "ratio", "between");
  const laterQ = quantity("later", v.names.term, value, "item", "asked");
  const rr = reads(r);
  const steps: Step[] = [
    worked(`Between year ${j} and year ${kk} the count is multiplied ${span} times by the same ratio, so the ratio is the ${span === 2 ? "square root" : "cube root"} of the count in year ${kk} divided by the count in year ${j}.`, `ratio^${span} = term k ÷ term j`, `(${reads(vk)} ÷ ${reads(vj)})^(1 ÷ ${span})`, r, "ratio", "ratio", [
      [`${reads(vk)} ÷ ${reads(vj)}`, `That is the ratio multiplied ${span} times over. Take the ${span === 2 ? "square" : "cube"} root to get a single year's ratio.`],
      [`(${reads(vk)} − ${reads(vj)}) ÷ ${span}`, "That is the arithmetic way: here the count is multiplied each year, not added to."],
    ]),
    worked(`From year ${kk}, multiply by the ratio ${extra} more ${extra === 1 ? "time" : "times"}.`, "term m = term k × ratio^(m − k)", `${reads(vk)} × ${rr}^${extra}`, value, "item", "later", [
      [`${reads(vk)} × ${rr} × ${extra}`, "Repeated multiplying is a power of the ratio."],
      [`${reads(vk)} × ${rr}^${m}`, `Only ${m} − ${kk} more multiplyings are needed from year ${kk}.`],
      [`${reads(vj)} × ${rr}^${extra}`, `The multiplying starts from year ${kk}'s count, not year ${j}'s.`],
    ]),
  ];
  const mistakes = exactMistakes(value, [
    mistake(Math.round(vk * (vk / vj) ** extra), `That multiplies by the ratio over ${span} years, not one year's ratio, which is the ${span === 2 ? "square" : "cube"} root of it.`, 0),
    mistake(Math.round(vk + (extra * (vk - vj)) / span), "That adds the same number each year. Here the count is multiplied by the same ratio each year.", 1),
    mistake(Math.round(vk * r ** m), `Only ${m} − ${kk} more multiplyings are needed from year ${kk}.`, 1),
    mistake(Math.round(vj * r ** extra), `The multiplying starts from year ${kk}'s count, not year ${j}'s.`, 1),
  ]);
  return {
    story: [two.intro(), two.facts(jQ, vjQ, kQ, vkQ), b.extra.line],
    question: question(b, "between", mQ),
    quantities: [jQ, vjQ, kQ, vkQ, mQ, b.extra.quantity, ratioQ, laterQ],
    asked: laterQ,
    equations: [
      equation("term k = term j × ratio^(k − j)", ["vk", "vj", "ratio", "k", "j"], (x) => x.vk - x.vj * x.ratio ** (x.k - x.j)),
      equation("term m = term k × ratio^(m − k)", ["later", "vk", "ratio", "m", "k"], (x) => x.later - x.vk * x.ratio ** (x.m - x.k)),
    ],
    relations: relations(
      "ratio = (term k ÷ term j)^(1 ÷ (k − j)), then term m = term k × ratio^(m − k)",
      ["term m = term k + (m − k) × (term k − term j) ÷ (k − j)", "That adds the same number each year. Here the count is multiplied by the same ratio each year."],
      ["ratio = term k ÷ term j", `That is the ratio over ${span} years, not over one.`],
      ["term m = term k × ratio^m", `Only m − k more multiplyings are needed from year k.`],
    ),
    steps,
    idea: "Two terms of a geometric sequence fix its ratio: the root of their quotient, as many times as there are steps between them. Then multiply from either one to the term you want.",
    hints: ["Is the count growing by the same amount each year, or by the same share?", `The count is multiplied ${span} times by the ratio between the two known years. What is the ratio?`, "Once you have the ratio, how many more times is it applied?"],
    mistakes,
    keyWords: v.keyWords,
    answer: v.answer(value, "between"),
    scene: { groups: [], props: [{ kind: v.prop } as Prop], caption: `Counted in year ${j} and year ${kk}`, people: b.k.c.people },
    diagram: graphOf(b, m + 1, value, {
      curves: [{ expr: `${reads(vj)} × ${rr}^(x − ${j})`, dashed: true }],
      points: [{ x: j, y: vj, label: shown(vj), ref: "vj" }, { x: kk, y: vk, label: shown(vk), ref: "vk" }, { x: m, y: value, label: "?", ref: "later" }],
    }),
  };
}

/* ---------- The generator ---------- */

const FRAMES: FrameId[] = ["bounce", "flock", "deposits", "rumour"];

function draftFor(ctx: MakeContext, frame: FrameId): Draft {
  const k = kitFor(ctx);
  const v = VOICES[frame](k);
  const kind = ctx.rng.pick(v.kinds);
  const { a, rate } = v.draw(ctx.rng);
  const aQ = quantity("a", v.names.first, a * v.units.scale, v.units.held);
  const rateQ = quantity("rate", v.names.rate, rate, v.rateUnit);
  const base: Base = { k, v, a, rate, r: v.ratio(rate), aQ, rateQ, extra: v.aside() };
  switch (kind) {
    case "term":
      return termDraft(base);
    case "sum":
      return sumDraft(base);
    case "pass":
      return passDraft(base);
    case "forever":
      return foreverDraft(base);
    case "between":
      return betweenDraft(base);
  }
}

export const geometric: Generator = {
  id: "high.sequences.geometric",
  level: "high",
  topic: TOPIC,
  title: "Multiplying by the same each time",
  frames: FRAMES,
  frameWorlds: { flock: FLOCK_WORLDS, rumour: RUMOUR_WORLDS },
  make: (ctx, frame) => draftFor(ctx, frame as FrameId),
};
