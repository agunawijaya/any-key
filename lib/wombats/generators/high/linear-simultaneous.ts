import { asked, between, castFor, equation, given, key, mine, mistake, para, quantity, relations, step, type Cast } from "../../author";
import { clean, money } from "../../numbers";
import { storyThing, type StoryThing } from "../../objects";
import { forReader } from "../../tidy";
import type { Answer, AnswerForm, Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { article, capitalise } from "../../words";
import { worldOf, type World, type WorldId } from "../../worlds";
import { sensibleMistakes } from "../middle/sensible-mistakes";

/*
 * Linear and simultaneous equations. Two generators: "two kinds, two facts"
 * (tickets, loaves, crates: two equations in two unknowns, solved by
 * eliminating one and putting the answer back) and "where the lines meet"
 * (a break-even point, or two plans that cost the same at one count).
 *
 * Every sum of money is held in cents (or pence), as the rest of the book
 * does, while the worked steps are written in dollars (or pounds) so the
 * arithmetic on the page is what a person would type. The helpers shared
 * with the other High School algebra files are exported from here.
 */

const TOPIC = "linear-simultaneous";

/* ---------- Helpers the other algebra files use too ---------- */

/** A number as the reader sees it in a step: two decimals, or three figures below one, with a true minus sign. */
export const reads = (n: number) => String(forReader(clean(n))).replace("-", "−");

/** A worked step with its algebra line and the wrong ways to put the numbers in. */
export function worked(say: string, show: string | undefined, work: string, value: number, unit: UnitId, finds: string, wrong: [work: string, why: string][]): Step {
  return { ...step(say, work, value, unit, finds), ...(show ? { show } : {}), wrong };
}

/**
 * The mistakes a player might type, kept clear of the answer: the checker
 * rejects a "mistake" that the marking would accept as right, so for an
 * answer marked within one percent anything within three percent is left out.
 */
export function plausibleMistakes(answer: number, list: Mistake[], places?: number, margin = 0.03): Mistake[] {
  return sensibleMistakes(
    answer,
    list.filter((m) => Math.abs(m.value - answer) > margin * Math.abs(answer)),
    places,
  );
}

/** For answers marked exactly, where only the answer itself would be marked right. */
export const exactMistakes = (answer: number, list: Mistake[]): Mistake[] =>
  plausibleMistakes(
    answer,
    list.filter((m) => m.value >= 0.5),
    undefined,
    0,
  );

export const exactAnswer = (value: number, unit: UnitId, form: AnswerForm): Answer => ({ kind: "number", value, unit, form, tolerance: { kind: "exact" }, units: [] });

export const withinOnePercent = (value: number, unit: UnitId, places?: number): Answer => ({
  kind: "number",
  value,
  unit,
  form: "decimal",
  tolerance: { kind: "relative", share: 0.01 },
  units: [],
  ...(places === undefined ? {} : { places }),
});

/** Where a world holds its shows, for stories about tickets and banners. */
export const OCCASION: Partial<Record<WorldId, { event: string; venue: string }>> = {
  "music-hall": { event: "concert", venue: "hall" },
  circus: { event: "matinee", venue: "tent" },
  football: { event: "match", venue: "ground" },
  school: { event: "school play", venue: "hall" },
};

type Cash = { unit: UnitId; major: UnitId; currency: "dollar" | "pound" };

const cashFor = (ctx: MakeContext): Cash => (ctx.currency === "pound" ? { unit: "penny", major: "pound", currency: "pound" } : { unit: "cent", major: "dollar", currency: "dollar" });

type Kit = { ctx: MakeContext; c: Cast; w: World; cash: Cash; at: string };

const kitFor = (ctx: MakeContext): Kit => {
  const w = worldOf(ctx.world);
  return { ctx, c: castFor(ctx), w, cash: cashFor(ctx), at: capitalise(w.at) };
};

/** A sum of money as the story states it: "$8.50", "£12". */
const cashRun = (k: Kit, q: Quantity): Run => given(q, money(q.value, k.cash.currency, true));

const dollarsOf = (cents: number) => clean(cents / 100);

const asPlural = (n: number, noun: string) => `${n} ${noun}`;

/* ---------- Two kinds, two facts ---------- */

type Kind = { one: string; many: string; letter: string };

type Pairing = {
  worlds: WorldId[];
  /** Money has prices; crates have weights. */
  measure: "money" | "weight";
  priceA: [number, number];
  priceB: [number, number];
  /** The least the two prices may differ by, so the pair is not nearly one price. */
  gap: number;
  /** How many of each kind a "how many" problem may have. */
  counts: [number, number];
  a: Kind;
  b: Kind;
  /** What one of the two facts is called: "order", "lift", "group". */
  order: string;
  /** What the total counts: "tickets". */
  things: string;
  /** How the question finishes: "were sold". */
  done: string;
  /** How one of a kind is priced in the question: "cost" or "weigh". */
  verb: string;
  distractor: { id: string; label: string; unit: UnitId; range: [number, number]; step: number; line: (k: Kit, q: Quantity) => Paragraph };
  count: (k: Kit, r: CountRuns) => Paragraph[];
  orders: (k: Kit, r: OrderRuns) => Paragraph[];
  prop: (priceA: string) => Prop;
};

type CountRuns = { total: Run; priceA: Run; priceB: Run; sum: Run };

type OrderRuns = { first: [Run, Run, Run]; second: [Run, Run, Run] };

type PricesFrame = "tickets" | "loaves" | "crates" | "bunches" | "notebooks";

const occasionOf = (k: Kit) => OCCASION[k.ctx.world] ?? { event: "show", venue: "hall" };

const PAIRINGS: Record<PricesFrame, Pairing> = {
  tickets: {
    order: "group",
    worlds: ["music-hall", "circus", "football", "school"],
    measure: "money",
    priceA: [8, 20],
    priceB: [4, 10],
    gap: 3,
    counts: [30, 140],
    a: { one: "adult ticket", many: "adult tickets", letter: "a" },
    b: { one: "child ticket", many: "child tickets", letter: "c" },
    things: "tickets",
    done: "were sold",
    verb: "cost",
    distractor: { id: "seats", label: "seats in the building", unit: "item", range: [300, 900], step: 10, line: (k, q) => para`The ${occasionOf(k).venue} has ${given(q, `${q.value} seats`)}.` },
    count: (k, r) => [
      para`${k.at}, ${k.c.friend.run} sold ${r.total} ${key("altogether")} for the ${occasionOf(k).event}, some to adults and the rest to children.`,
      para`An adult ticket cost ${r.priceA} and a child ticket cost ${r.priceB}. When the doors closed, the till held ${r.sum}.`,
    ],
    orders: (k, { first, second }) => [
      para`${k.at}, ${k.c.friend.run} sold tickets for the ${occasionOf(k).event} to two groups. The ${key("first")} group bought ${first[0]} and ${first[1]}, and paid ${first[2]}.`,
      para`The ${key("second")} group bought ${second[0]} and ${second[1]}, and paid ${second[2]}.`,
    ],
    prop: (price) => ({ kind: "till", label: price }),
  },
  loaves: {
    order: "order",
    worlds: ["bakery", "market", "farm"],
    measure: "money",
    priceA: [4, 9],
    priceB: [2, 5],
    gap: 1.5,
    counts: [10, 60],
    a: { one: "large loaf", many: "large loaves", letter: "L" },
    b: { one: "small loaf", many: "small loaves", letter: "S" },
    things: "loaves",
    done: "were sold",
    verb: "cost",
    distractor: { id: "oven", label: "oven temperature", unit: "degC", range: [190, 240], step: 5, line: (_k, q) => para`The oven was set to ${given(q)} all morning.` },
    count: (k, r) => [
      para`${k.at}, ${k.c.friend.run} sold ${r.total} ${key("altogether")} one morning, large ones and small ones.`,
      para`A large loaf cost ${r.priceA} and a small loaf cost ${r.priceB}. The morning's sales came to ${r.sum}.`,
    ],
    orders: (k, { first, second }) => [
      para`${k.at}, ${k.c.friend.run} baked loaves in two sizes. The ${key("first")} order of the day was ${first[0]} and ${first[1]}, and it cost ${first[2]}.`,
      para`The ${key("second")} order was ${second[0]} and ${second[1]}, and it cost ${second[2]}.`,
    ],
    prop: (price) => ({ kind: "price-tag", label: price }),
  },
  crates: {
    order: "lift",
    worlds: ["harbour", "construction", "farm", "market"],
    measure: "weight",
    priceA: [20, 45],
    priceB: [8, 18],
    gap: 6,
    counts: [8, 40],
    a: { one: "heavy crate", many: "heavy crates", letter: "h" },
    b: { one: "light crate", many: "light crates", letter: "l" },
    things: "crates",
    done: "were loaded",
    verb: "weigh",
    distractor: { id: "trip", label: "minutes to the depot", unit: "min", range: [15, 55], step: 5, line: (_k, q) => para`The lorry then took ${given(q, `${q.value} minutes`)} to reach the depot.` },
    count: (k, r) => [
      para`${k.at}, ${k.c.friend.run} loaded ${r.total} ${key("altogether")} onto a lorry, some heavy and some light.`,
      para`Each heavy crate weighs ${r.priceA} and each light crate weighs ${r.priceB}. The whole load weighs ${r.sum}.`,
    ],
    orders: (k, { first, second }) => [
      para`${k.at}, ${k.c.friend.run} weighed the loads going onto a lorry. The ${key("first")} lift carried ${first[0]} and ${first[1]}, weighing ${first[2]} in all.`,
      para`The ${key("second")} lift carried ${second[0]} and ${second[1]}, weighing ${second[2]} in all.`,
    ],
    prop: (weight) => ({ kind: "shipping-crate", label: weight }),
  },
  bunches: {
    order: "customer",
    worlds: ["market", "farm", "school", "hospital"],
    measure: "money",
    priceA: [8, 18],
    priceB: [3, 8],
    gap: 3,
    counts: [8, 50],
    a: { one: "big bunch", many: "big bunches", letter: "B" },
    b: { one: "small bunch", many: "small bunches", letter: "S" },
    things: "bunches of flowers",
    done: "were sold",
    verb: "cost",
    distractor: { id: "travel", label: "distance the flowers travelled", unit: "km", range: [8, 60], step: 1, line: (_k, q) => para`The flowers had travelled ${given(q)} that morning.` },
    count: (k, r) => [
      para`${k.at}, ${k.c.friend.run} made up ${r.total} ${key("altogether")}, some big and some small.`,
      para`A big bunch sells for ${r.priceA} and a small bunch for ${r.priceB}. Every bunch sold, and the takings came to ${r.sum}.`,
    ],
    orders: (k, { first, second }) => [
      para`${k.at}, ${k.c.friend.run} sold flowers in two sizes of bunch. The ${key("first")} customer bought ${first[0]} and ${first[1]} for ${first[2]}.`,
      para`The ${key("second")} customer bought ${second[0]} and ${second[1]} for ${second[2]}.`,
    ],
    prop: (price) => ({ kind: "price-tag", label: price }),
  },
  notebooks: {
    order: "order",
    worlds: ["school", "laboratory", "hospital", "space-station"],
    measure: "money",
    priceA: [3, 8],
    priceB: [1, 3],
    gap: 1.5,
    counts: [10, 60],
    a: { one: "notebook", many: "notebooks", letter: "n" },
    b: { one: "pen", many: "pens", letter: "p" },
    things: "items",
    done: "were ordered",
    verb: "cost",
    distractor: { id: "parcel", label: "days for the parcel to arrive", unit: "day", range: [2, 9], step: 1, line: (_k, q) => para`The parcel took ${given(q)} to arrive.` },
    count: (k, r) => [
      para`${k.at}, ${k.c.friend.run} ordered ${r.total} ${key("altogether")}: some notebooks and some pens.`,
      para`A notebook cost ${r.priceA} and a pen cost ${r.priceB}. The bill came to ${r.sum}.`,
    ],
    orders: (k, { first, second }) => [
      para`${k.at}, ${k.c.friend.run} put in two orders for notebooks and pens. The ${key("first")} order was ${first[0]} and ${first[1]}, and the bill came to ${first[2]}.`,
      para`The ${key("second")} order was ${second[0]} and ${second[1]}, and the bill came to ${second[2]}.`,
    ],
    prop: (price) => ({ kind: "receipt", label: price }),
  },
};

/** How a measure is held and written: money in cents with dollars in the steps, weights in kilograms throughout. */
type Measure = { unit: UnitId; stepUnit: UnitId; scale: number; word: string };

const measureFor = (k: Kit, p: Pairing): Measure => (p.measure === "money" ? { unit: k.cash.unit, stepUnit: k.cash.major, scale: 100, word: "money" } : { unit: "kg", stepUnit: "kg", scale: 1, word: "weight" });

/** A price or weight as the story states it. */
const measureRun = (k: Kit, p: Pairing, q: Quantity): Run => (p.measure === "money" ? cashRun(k, q) : given(q));

/** Prices come in halves for money, whole numbers for weights. */
function drawPrice(ctx: MakeContext, p: Pairing, range: [number, number]): number {
  return p.measure === "money" ? between(ctx.rng, range[0] * 2, range[1] * 2) / 2 : between(ctx.rng, range[0], range[1]);
}

function drawPrices(ctx: MakeContext, p: Pairing): [number, number] {
  for (let tries = 0; tries < 100; tries++) {
    const a = drawPrice(ctx, p, p.priceA);
    const b = drawPrice(ctx, p, p.priceB);
    if (a - b >= p.gap) return [a, b];
  }
  return [p.priceA[1], p.priceB[0]];
}

const drawDistractor = (ctx: MakeContext, p: Pairing): Quantity => {
  const d = p.distractor;
  return quantity(d.id, d.label, Math.round(between(ctx.rng, d.range[0], d.range[1]) / d.step) * d.step, d.unit, "distractor");
};

function twoKindsDraft(k: Kit, p: Pairing): Draft {
  return k.ctx.rng.float() < 0.5 ? howManyDraft(k, p) : priceOfOneDraft(k, p);
}

/* How many of each: the total number and the total money are stated. */

function howManyDraft(k: Kit, p: Pairing): Draft {
  const { ctx } = k;
  const m = measureFor(k, p);
  const [priceA, priceB] = drawPrices(ctx, p);
  let x = between(ctx.rng, p.counts[0], p.counts[1]);
  let y = between(ctx.rng, p.counts[0], p.counts[1]);
  while (Math.abs(x - y) < 4) y = between(ctx.rng, p.counts[0], p.counts[1]);
  if (ctx.rng.float() < 0.5) [x, y] = [y, x];
  const n = x + y;
  const sum = clean(priceA * x + priceB * y);
  const askA = ctx.rng.float() < 0.5;
  const [X, Y] = askA ? [p.a, p.b] : [p.b, p.a];
  const [pX, pY, xValue, yValue] = askA ? [priceA, priceB, x, y] : [priceB, priceA, y, x];
  const idOf = (kind: Kind) => (kind === p.a ? "countA" : "countB");

  const total = quantity("total", `total number of ${p.things}`, n, "item");
  const priceAq = quantity("priceA", `${m.word === "money" ? "price" : "weight"} of one ${p.a.one}`, priceA * m.scale, m.unit);
  const priceBq = quantity("priceB", `${m.word === "money" ? "price" : "weight"} of one ${p.b.one}`, priceB * m.scale, m.unit);
  const sumQ = quantity("sum", `total ${m.word}`, sum * m.scale, m.unit);
  const other = quantity(idOf(Y), `number of ${Y.many}`, yValue, "item", "between");
  const target = quantity(idOf(X), `number of ${X.many}`, xValue, "item", "asked");
  const dq = drawDistractor(ctx, p);

  const runs: CountRuns = { total: given(total, asPlural(n, p.things)), priceA: measureRun(k, p, priceAq), priceB: measureRun(k, p, priceBq), sum: measureRun(k, p, sumQ) };
  const eliminated = `${reads(pY)} − ${reads(pX)}`;
  const shownSum = reads(sum);
  const found = reads(yValue);
  const mistakes = exactMistakes(xValue, [
    mistake(yValue, `That is the number of ${Y.many}. Check which kind the question asks about.`, 1),
    mistake(n / 2, "That shares the total equally between the two kinds, but they are not sold equally.", 0),
    mistake(sum / pX, `That counts every one as ${article(X.one)}, as if there were only one kind.`, 0),
    mistake(sum / pY, `That counts every one as ${article(Y.one)}, as if there were only one kind.`, 0),
  ]);

  return {
    story: [...p.count(k, runs), p.distractor.line(k, dq)],
    question: para`How many ${asked(X.many)} ${p.done}?`,
    quantities: [total, priceAq, priceBq, sumQ, dq, other, target],
    asked: target,
    equations: [
      equation(`number of ${p.a.many} + number of ${p.b.many} = total number`, ["total", "countA", "countB"], (v) => v.total - v.countA - v.countB),
      equation(`price × number, added for each kind = total ${m.word}`, ["sum", "priceA", "priceB", "countA", "countB"], (v) => v.sum - v.priceA * v.countA - v.priceB * v.countB),
    ],
    relations: relations(
      `number of ${p.a.many} + number of ${p.b.many} = ${n}, and ${m.word === "money" ? "price" : "weight"} × number for each kind adds up to the total ${m.word}`,
      [`${m.word === "money" ? "price" : "weight"} of one ${p.a.one} + ${m.word === "money" ? "price" : "weight"} of one ${p.b.one} = total ${m.word}`, "That adds the two prices and forgets how many of each there are."],
      [`number of ${p.a.many} = number of ${p.b.many} = total ÷ 2`, "That would only be true if the two kinds were sold equally, and nothing says they were."],
      [`(${m.word === "money" ? "price" : "weight"} of one + ${m.word === "money" ? "price" : "weight"} of the other) × total number = total ${m.word}`, "That charges every single one both prices at once."],
    ),
    steps: [
      worked(
        `Multiply the first fact by ${reads(pX)} and take it from the second. The ${X.many} drop out and leave the ${Y.many}.`,
        `${X.letter} + ${Y.letter} = ${n} and ${reads(pX)}${X.letter} + ${reads(pY)}${Y.letter} = ${shownSum}, so (${eliminated})${Y.letter} = ${shownSum} − ${reads(pX)} × ${n}`,
        `(${shownSum} − ${reads(pX)} × ${n}) ÷ (${eliminated})`,
        yValue,
        "item",
        other.id,
        [
          [`${shownSum} ÷ ${reads(pY)}`, `That pretends every one was a ${Y.one}.`],
          [`(${shownSum} − ${n}) ÷ (${eliminated})`, `The ${n} has to be multiplied by a price before it comes off the total ${m.word}.`],
          [`(${shownSum} − ${reads(pX)} × ${n}) ÷ (${reads(pX)} − ${reads(pY)})`, "The two prices are taken the wrong way round, so the answer comes out negative."],
        ],
      ),
      worked(`Put that into the first fact to find the ${X.many}.`, `${X.letter} + ${Y.letter} = ${n}`, `${n} − ${found}`, xValue, "item", target.id, [
        [`${n} + ${found}`, "The two counts add up to the total, so one is taken away from it."],
        [`${shownSum} − ${found}`, `That takes a number of ${Y.many} from a total ${m.word}. Use the total number instead.`],
      ]),
    ],
    idea: "Two unknowns need two facts. Combine the facts so that one unknown drops out, solve for the other, then put it back to find the first.",
    hints: [
      `Call the number of ${X.many} ${X.letter} and the number of ${Y.many} ${Y.letter}. Which two facts connect them?`,
      `One fact is about how many there are in all, the other about the total ${m.word}. Write each as an equation.`,
      "Multiply the first equation so that one unknown matches the second, then subtract to make it disappear.",
    ],
    mistakes,
    keyWords: ["altogether"],
    answer: exactAnswer(xValue, "item", "whole"),
    scene: { groups: [], props: [p.prop(p.measure === "money" ? money(priceAq.value, k.cash.currency, true) : `${priceA} kg`)], caption: `${n} ${p.things} in all`, people: k.c.people },
    diagram: {
      kind: "bar",
      // Equal widths: drawing the parts to the answer's proportions would show the split before it is worked out.
      parts: [
        { value: n / 2, label: askA ? `${p.a.many} ?` : p.a.many, ref: "countA" },
        { value: n / 2, label: askA ? p.b.many : `${p.b.many} ?`, ref: "countB" },
      ],
      whole: { value: n, label: asPlural(n, p.things), ref: "total" },
      unknown: askA ? 0 : 1,
    },
  };
}

/* The price of one: two orders are stated, each with a count of both kinds and a total. */

type Coefficients = { a1: number; b1: number; a2: number; b2: number };

function drawOrders(ctx: MakeContext): Coefficients {
  for (;;) {
    const c = { a1: between(ctx.rng, 2, 7), b1: between(ctx.rng, 2, 7), a2: between(ctx.rng, 2, 7), b2: between(ctx.rng, 2, 7) };
    if (c.a1 !== c.a2 && c.b1 !== c.b2 && c.a1 * c.b2 !== c.a2 * c.b1) return c;
  }
}

function priceOfOneDraft(k: Kit, p: Pairing): Draft {
  const { ctx } = k;
  const m = measureFor(k, p);
  const [priceA, priceB] = drawPrices(ctx, p);
  const o = drawOrders(ctx);
  const total1 = clean(o.a1 * priceA + o.b1 * priceB);
  const total2 = clean(o.a2 * priceA + o.b2 * priceB);
  const askA = ctx.rng.float() < 0.5;
  const [X, Y] = askA ? [p.a, p.b] : [p.b, p.a];
  // To find Y first, X is the unknown that drops out: its counts and Y's counts in each order.
  const [x1, x2, y1, y2] = askA ? [o.a1, o.a2, o.b1, o.b2] : [o.b1, o.b2, o.a1, o.a2];
  const [pX, pY] = askA ? [priceA, priceB] : [priceB, priceA];
  const word = m.word === "money" ? "price" : "weight";

  const counts = [quantity("a1", `${p.a.many} in the first ${p.order}`, o.a1, "item"), quantity("b1", `${p.b.many} in the first ${p.order}`, o.b1, "item"), quantity("a2", `${p.a.many} in the second ${p.order}`, o.a2, "item"), quantity("b2", `${p.b.many} in the second ${p.order}`, o.b2, "item")];
  const sum1 = quantity("sum1", `${m.word} of the first ${p.order}`, total1 * m.scale, m.unit);
  const sum2 = quantity("sum2", `${m.word} of the second ${p.order}`, total2 * m.scale, m.unit);
  const priceAq = quantity("priceA", `${word} of one ${p.a.one}`, priceA * m.scale, m.unit, askA ? "asked" : "between");
  const priceBq = quantity("priceB", `${word} of one ${p.b.one}`, priceB * m.scale, m.unit, askA ? "between" : "asked");
  const target = askA ? priceAq : priceBq;
  const other = askA ? priceBq : priceAq;
  const dq = drawDistractor(ctx, p);

  const countRun = (q: Quantity, kind: Kind) => given(q, `${q.value} ${kind.many}`);
  const runs: OrderRuns = {
    first: [countRun(counts[0], p.a), countRun(counts[1], p.b), measureRun(k, p, sum1)],
    second: [countRun(counts[2], p.a), countRun(counts[3], p.b), measureRun(k, p, sum2)],
  };
  const t1 = reads(total1);
  const t2 = reads(total2);
  const numerator = `${x2} × ${t1} − ${x1} × ${t2}`;
  const denominator = `${x2} × ${y1} − ${x1} × ${y2}`;
  const mean = total1 / (o.a1 + o.b1);
  const mistakes = exactMistakes(target.value, [
    mistake(mean * m.scale, `That is the average over the whole first fact, not the ${word} of one kind.`, 0),
    mistake((total1 / x1) * m.scale, `That takes the whole first fact to be ${X.many} only, as if nothing else were in it.`, 1),
    mistake(pY * m.scale, `That is the ${word} of the other kind. Check which one the question asks about.`, 1),
    mistake(((total2 - total1) / (x2 - x1)) * m.scale, `Taking one fact from the other only works when the other kind is bought the same number of times in both.`, 0),
  ]);

  return {
    story: [...p.orders(k, runs), p.distractor.line(k, dq)],
    question: para`How much does one ${asked(X.one)} ${p.verb}?`,
    quantities: [...counts, sum1, sum2, dq, other, target],
    asked: target,
    equations: [
      equation(`first ${p.order}: ${word} × number, added for both kinds = its total`, ["a1", "b1", "priceA", "priceB", "sum1"], (v) => v.sum1 - v.a1 * v.priceA - v.b1 * v.priceB),
      equation(`second ${p.order}: ${word} × number, added for both kinds = its total`, ["a2", "b2", "priceA", "priceB", "sum2"], (v) => v.sum2 - v.a2 * v.priceA - v.b2 * v.priceB),
    ],
    relations: relations(
      `${o.a1} × ${word} of ${p.a.one} + ${o.b1} × ${word} of ${p.b.one} = first total, and the same for the second fact`,
      [`${word} of ${p.a.one} + ${word} of ${p.b.one} = first total + second total`, "That adds the two totals but forgets how many of each were bought."],
      [`(${o.a1} + ${o.b1}) × ${word} of ${p.a.one} = first total`, "That charges every item at one price, but the two kinds are priced differently."],
      [`first total ÷ second total = ${word} of ${p.a.one} ÷ ${word} of ${p.b.one}`, "The totals depend on the counts as well as the prices, so they are not in the ratio of the prices."],
    ),
    steps: [
      worked(
        `Multiply the first fact by ${x2} and the second by ${x1}, then take one from the other. The ${X.one} ${word} drops out.`,
        `(${denominator})${Y.letter} = ${numerator}`,
        `(${numerator}) ÷ (${denominator})`,
        pY,
        m.stepUnit,
        other.id,
        [
          [`${t1} ÷ (${o.a1} + ${o.b1})`, `That is the average over the whole first fact, not the ${word} of one kind.`],
          [`(${t2} − ${t1}) ÷ (${x2} − ${x1})`, `Taking one fact from the other only works if the other kind appears equally often in both.`],
          [`(${x1} × ${t2} − ${x2} × ${t1}) ÷ (${denominator})`, "The two products are taken the wrong way round, so the sign comes out wrong."],
        ],
      ),
      worked(`Put that into the first fact to find the ${X.one} ${word}.`, `${x1}${X.letter} + ${y1}${Y.letter} = ${t1}`, `(${t1} − ${y1} × ${reads(pY)}) ÷ ${x1}`, pX, m.stepUnit, target.id, [
        [`${t1} − ${y1} × ${reads(pY)}`, `That is what the ${X.many} cost altogether, not what one costs. Divide by ${x1}.`],
        [`${t1} ÷ ${x1}`, `That takes the whole first fact to be ${X.many} only, as if the ${Y.many} were free.`],
      ]),
    ],
    idea: "Two unknowns need two facts. Scale the two equations so one unknown has the same amount in each, subtract to remove it, then put the answer back.",
    hints: [
      `Call the ${word} of one ${p.a.one} ${p.a.letter} and of one ${p.b.one} ${p.b.letter}. What does each fact tell you?`,
      "Each fact gives an equation using the same two unknowns.",
      "Make the amount of one unknown the same in both equations by multiplying, then subtract.",
    ],
    mistakes,
    keyWords: ["first", "second"],
    answer: m.word === "money" ? exactAnswer(target.value, m.unit, "money") : exactAnswer(target.value, "kg", "whole"),
    scene: { groups: [], props: [p.prop(p.measure === "money" ? money(sum1.value, k.cash.currency, true) : `${total1} kg`)], caption: `Two ${p.order}s, two totals`, people: k.c.people },
  };
}

const twoPrices: Generator = {
  id: "high.simultaneous.two-prices",
  level: "high",
  topic: TOPIC,
  title: "Two kinds, two facts",
  frames: ["tickets", "loaves", "crates", "bunches", "notebooks"],
  frameWorlds: Object.fromEntries(Object.entries(PAIRINGS).map(([frame, pairing]) => [frame, pairing.worlds])),
  make(ctx, frame) {
    return twoKindsDraft(kitFor(ctx), PAIRINGS[frame as PricesFrame]);
  },
};

/* ---------- Where the lines meet ---------- */

type MarginFrame = "stall" | "badges";
type PlansFrame = "van-hire" | "hall-hire" | "taxi";

const GOODS_BY_WORLD: Partial<Record<WorldId, { one: string; many: string }>> = {
  bakery: { one: "iced bun", many: "iced buns" },
  farm: { one: "jar of honey", many: "jars of honey" },
  market: { one: "jar of jam", many: "jars of jam" },
  kitchen: { one: "jar of chutney", many: "jars of chutney" },
};

/** A thing from the player's own words stands out as theirs; one from the world's shelf does not. */
export function thingRun(ctx: MakeContext, thing: StoryThing, inPlural = false): Run {
  const isPlayers = ctx.words.things.some((w) => w.toLowerCase() === thing.name.toLowerCase() || storyThing(w).id === thing.id);
  const text = inPlural ? thing.plural : thing.name;
  return isPlayers ? mine(text) : text;
}

type Goods = { one: string; many: string; run: (many: boolean) => Run[] };

/** What a stall or a machine makes: the world's own goods, or badges named for the player's thing. */
function goodsFor(k: Kit, frame: MarginFrame): Goods {
  if (frame === "stall") {
    const goods = GOODS_BY_WORLD[k.ctx.world] ?? { one: "jar of jam", many: "jars of jam" };
    return { ...goods, run: (many) => [many ? goods.many : goods.one] };
  }
  const name = k.c.thing.name;
  return { one: `badge shaped like ${article(name)}`, many: `badges shaped like ${k.c.thing.plural}`, run: (many) => (many ? ["badges shaped like ", thingRun(k.ctx, k.c.thing, true)] : ["badge shaped like ", article(name).slice(0, -name.length), thingRun(k.ctx, k.c.thing)]) };
}

const nameOfGoods = (g: Goods): Run[] => g.run(true);

/** A graph of the two lines in the story's own money, with the meeting point marked when it is asked for. */
function linesGraph(opts: { first: { fee: number; rate: number; label: string; ref: string }; second: { fee: number; rate: number; label: string; ref: string }; reach: number; xLabel: string; yLabel: string; meet?: { x: number; ref: string }; profitAt?: { x: number; soldRef: string; profitRef: string } }): Draft["diagram"] {
  const at = (line: { fee: number; rate: number }, x: number) => line.fee + line.rate * x;
  const top = Math.max(at(opts.first, opts.reach), at(opts.second, opts.reach));
  const expr = (line: { fee: number; rate: number }) => (line.fee === 0 ? `${reads(line.rate)}x` : `${reads(line.fee)} + ${reads(line.rate)}x`);
  return {
    kind: "graph",
    x: { from: 0, to: opts.reach, label: opts.xLabel },
    y: { from: 0, to: Math.ceil(top / 10) * 10, label: opts.yLabel },
    curves: [
      { expr: expr(opts.first), label: opts.first.label, ref: opts.first.ref },
      { expr: expr(opts.second), label: opts.second.label, ref: opts.second.ref },
    ],
    ...(opts.meet ? { points: [{ x: opts.meet.x, y: at(opts.first, opts.meet.x), label: "?", ref: opts.meet.ref }] } : {}),
    ...(opts.profitAt
      ? {
          points: [{ x: opts.profitAt.x, y: at(opts.second, opts.profitAt.x), label: `${opts.profitAt.x} sold`, ref: opts.profitAt.soldRef }],
          // Profit is the gap between the takings and the cost at that count, so it is a bracket, not a point on either line.
          segments: [{ from: [opts.profitAt.x, at(opts.first, opts.profitAt.x)], to: [opts.profitAt.x, at(opts.second, opts.profitAt.x)], label: "profit = ?", ref: opts.profitAt.profitRef }],
        }
      : {}),
  };
}

const niceReach = (n: number) => Math.max(5, Math.ceil((n * 1.6) / 5) * 5);

/* A fixed cost, a cost for each item, and a price for each item. */

function marginDraft(k: Kit, frame: MarginFrame): Draft {
  const { ctx, c } = k;
  const rng = ctx.rng;
  const goods = goodsFor(k, frame);
  const stall = frame === "stall";
  const costEach = stall ? 5 * between(rng, 10, 50) : 5 * between(rng, 6, 24);
  const margin = stall ? 25 * between(rng, 2, 14) : 25 * between(rng, 2, 8);
  const priceEach = costEach + margin;
  const n = between(rng, 16, 90);
  const fixed = margin * n;
  const profitMode = rng.float() < 0.5;
  const extra = between(rng, 12, 60);
  const sold = n + extra;

  const fixedQ = quantity("fixed", stall ? "hire fee for the stall" : "hire fee for the machine", fixed, k.cash.unit);
  const costQ = quantity("cost", "cost of making one", costEach, k.cash.unit);
  const priceQ = quantity("price", "price of one", priceEach, k.cash.unit);
  const marginQ = quantity("margin", "profit on each one", margin, k.cash.unit, "between");
  const soldQ = quantity("sold", "number sold", sold, "item");
  const nQ = quantity("n", "number to break even", n, "item", profitMode ? "given" : "asked");
  const profit = margin * sold - fixed;
  const profitQ = quantity("profit", "profit", profit, k.cash.unit, "asked");
  const dq = stall
    ? quantity("stallWidth", "width of the stall", 0.5 * between(rng, 3, 8), "m", "distractor")
    : quantity("perHour", "badges the machine makes in an hour", 5 * between(rng, 6, 18), "item", "distractor");

  const fixedRun = cashRun(k, fixedQ);
  const aside = stall ? para`The stall is ${given(dq)} wide.` : para`The machine can make ${given(dq, `${dq.value} badges`)} in an hour.`;
  const opening = stall
    ? para`${k.at}, ${c.friend.run} hired a stall for the day for ${fixedRun}, to sell ${nameOfGoods(goods)}.`
    : para`${k.at}, ${c.friend.run} set out to sell ${nameOfGoods(goods)}. Hiring the badge-making machine for the day costs ${fixedRun}, and every sale goes through the till.`;
  const prices = para`Each one costs ${cashRun(k, costQ)} to make and sells for ${cashRun(k, priceQ)}.`;
  const soldLine = para`By closing time ${c.friend.run} had sold ${given(soldQ, `${sold} of them`)}, having made only as many as ${c.friend.they} sold.`;
  const question = profitMode
    ? para`What ${asked("profit")} did ${c.friend.run} make, after paying the hire fee and the cost of making them?`
    : para`How many ${nameOfGoods(goods)} must ${c.friend.run} sell to ${asked("break even")}, so that the sales just cover the hire fee and the cost of making them?`;
  const quantities = profitMode ? [fixedQ, costQ, priceQ, soldQ, dq, marginQ, profitQ] : [fixedQ, costQ, priceQ, dq, marginQ, nQ];
  const target = profitMode ? profitQ : nQ;

  const d = dollarsOf;
  const marginText = reads(d(margin));
  const priceText = reads(d(priceEach));
  const costText = reads(d(costEach));
  const fixedText = reads(d(fixed));
  const marginStep = worked(
    `Each one sells for ${money(priceEach, k.cash.currency, true)} and costs ${money(costEach, k.cash.currency, true)} to make. Take one from the other for the profit on each.`,
    "profit on each = price − cost",
    `${priceText} − ${costText}`,
    d(margin),
    k.cash.major,
    "margin",
    [
      [`${priceText} + ${costText}`, "The cost comes off the price. Adding them would make the profit bigger than the price."],
      [`${costText} − ${priceText}`, "The price is the bigger number, so it goes first."],
    ],
  );
  const steps = profitMode
    ? [
        marginStep,
        worked(`Each sale adds that much, once the hire fee has been paid. ${sold} sales earn ${money(margin * sold, k.cash.currency, true)} over their making cost, and the fee comes off.`, "profit = (price − cost) × number sold − hire fee", `${marginText} × ${sold} − ${fixedText}`, d(profit), k.cash.major, "profit", [
          [`${priceText} × ${sold} − ${fixedText}`, "That leaves out the cost of making them."],
          [`${marginText} × ${sold}`, "That forgets the hire fee, which is paid once however many are sold."],
          [`${marginText} × ${sold} + ${fixedText}`, "The hire fee is a cost, so it comes off."],
        ]),
      ]
    : [
        marginStep,
        worked("The hire fee is paid back a little with every sale, so divide it by the profit on each.", "hire fee = profit on each × number sold, so number = hire fee ÷ profit on each", `${fixedText} ÷ ${marginText}`, n, "item", "n", [
          [`${fixedText} ÷ ${priceText}`, "That ignores what each one costs to make, so it finds too few."],
          [`${fixedText} × ${marginText}`, "The fee is shared out over the sales, which means dividing."],
          [`${fixedText} ÷ ${costText}`, "The cost to make is not what is left from each sale."],
        ]),
      ];
  const answer = profitMode ? exactAnswer(profit, k.cash.unit, "money") : exactAnswer(n, "item", "whole");
  const mistakes = profitMode
    ? exactMistakes(profit, [
        mistake(margin * sold, "That forgets the hire fee, which comes off once.", 1),
        mistake(priceEach * sold - fixed, "That leaves out what it cost to make them.", 1),
        mistake(priceEach * sold, "That is the money taken, before anything is paid out.", 1),
        mistake(margin * sold + fixed, "The fee is a cost, so it comes off the profit.", 1),
      ])
    : exactMistakes(n, [
        mistake(fixed / priceEach, "That ignores the cost of making each one, so it finds too few.", 1),
        mistake(fixed / costEach, "The cost to make is not what is left over from each sale.", 1),
        mistake(fixed / (priceEach + costEach), "The cost comes off the price. It is not added to it.", 0),
      ]);
  const reach = niceReach(Math.max(n, sold));
  const graph = linesGraph({
    first: { fee: d(fixed), rate: d(costEach), label: "costs", ref: "fixed" },
    second: { fee: 0, rate: d(priceEach), label: "takings", ref: "price" },
    reach,
    xLabel: "number sold",
    yLabel: k.cash.currency === "dollar" ? "dollars" : "pounds",
    ...(profitMode ? { profitAt: { x: sold, soldRef: "sold", profitRef: "profit" } } : { meet: { x: n, ref: "n" } }),
  });

  return {
    story: profitMode ? [opening, prices, soldLine, aside] : [opening, prices, aside],
    question,
    quantities,
    asked: target,
    equations: profitMode
      ? [
          equation("profit on each = price − cost", ["margin", "price", "cost"], (v) => v.margin - v.price + v.cost),
          equation("profit = profit on each × number sold − hire fee", ["profit", "margin", "sold", "fixed"], (v) => v.profit - v.margin * v.sold + v.fixed),
        ]
      : [
          equation("profit on each = price − cost", ["margin", "price", "cost"], (v) => v.margin - v.price + v.cost),
          equation("hire fee + cost of each × number = price of each × number", ["fixed", "cost", "price", "n"], (v) => v.fixed + v.cost * v.n - v.price * v.n),
        ],
    relations: profitMode
      ? relations("profit = (price − cost) × number sold − hire fee", ["profit = price × number sold − hire fee", "That leaves out what each one cost to make."], ["profit = (price − cost) × number sold", "That forgets the hire fee."], ["profit = price − cost − hire fee", "That is for one sale only; there were many."])
      : relations("hire fee + (cost of each × number) = price of each × number", ["hire fee + cost of each = price of each", "That only covers a single one being sold."], ["price of each − cost of each = hire fee", "That is the profit on one. The hire fee needs many sales to pay it off."], ["hire fee × cost of each = price of each × number", "The fee is added to the costs, not multiplied by them."]),
    steps,
    idea: profitMode ? "Every sale earns the price less what it cost to make; the hire fee is paid once. Profit is what the sales earn, less the fee." : "Break-even is where the money taken equals the money spent. The profit on each one pays off the fixed cost a little at a time.",
    hints: profitMode
      ? ["What does one sale earn once the cost of making it is taken off?", "The hire fee is paid once, not for each one. Do it after the sales are added up."]
      : ["What does one sale earn once the cost of making it is taken off?", "The hire fee has to be paid back by that profit. How many sales does that take?"],
    mistakes,
    keyWords: ["costs", "sells for"],
    answer,
    scene: { groups: [], props: [stall ? { kind: "price-tag", label: money(priceEach, k.cash.currency, true) } : { kind: "till", label: money(priceEach, k.cash.currency, true) }], caption: `Each one earns ${money(margin, k.cash.currency, true)}`, people: c.people },
    diagram: graph,
  };
}

/* Two plans that cost the same at one count. */

type Plan = {
  worlds?: WorldId[];
  /** The unit the count is in, and how the story names it. */
  unit: UnitId;
  one: string;
  many: string;
  /** What is hired: "firm" or "hall". */
  who: { one: string; many: string };
  /** The rate's range in cents, in steps of `rateStep`. */
  rate: [number, number];
  rateStep: number;
  /** The rate's drop between the two plans, in cents. */
  drop: [number, number];
  dropStep: number;
  /** How many they may meet at. */
  meets: [number, number];
  fee: [number, number];
  /** The distractor: a plain fact about the thing hired. */
  extra: (k: Kit, ctx: MakeContext) => { q: Quantity; line: Paragraph };
  opening: (k: Kit) => Paragraph;
  firms: (k: Kit, a: Run[], b: Run[]) => Paragraph;
  noun: string;
  prop: Prop["kind"];
  graph: string;
};

const PLANS: Record<PlansFrame, Plan> = {
  "van-hire": {
    worlds: ["garage", "construction", "harbour", "farm"],
    unit: "day",
    one: "day",
    many: "days",
    who: { one: "firm", many: "firms" },
    rate: [2000, 4500],
    rateStep: 100,
    drop: [400, 1500],
    dropStep: 100,
    meets: [3, 12],
    fee: [2000, 8000],
    extra: (_k, ctx) => {
      const q = quantity("payload", "load the van can carry", 100 * between(ctx.rng, 8, 16), "kg", "distractor");
      return { q, line: para`The van can carry up to ${given(q)}.` };
    },
    opening: (k) => para`${k.at}, ${k.c.friend.run} needs to hire a van for a few days and has found two hire firms.`,
    firms: (_k, a, b) => para`Firm A charges a fixed fee of ${a[0]} plus ${a[1]} for each day. Firm B charges a fixed fee of ${b[0]} plus ${b[1]} for each day.`,
    noun: "day",
    prop: "delivery-van",
    graph: "days",
  },
  "hall-hire": {
    worlds: ["music-hall", "school", "football"],
    unit: "h",
    one: "hour",
    many: "hours",
    who: { one: "hall", many: "halls" },
    rate: [1500, 4000],
    rateStep: 100,
    drop: [300, 1000],
    dropStep: 50,
    meets: [3, 10],
    fee: [2000, 6000],
    extra: (_k, ctx) => {
      const q = quantity("guests", "guests at the party", between(ctx.rng, 30, 120), "item", "distractor");
      return { q, line: para`About ${given(q, `${q.value} guests`)} have said they will come.` };
    },
    opening: (k) => para`${k.at}, ${k.c.friend.run} is choosing a hall for a party and has found two that can be hired.`,
    firms: (_k, a, b) => para`Hall A charges a booking fee of ${a[0]} plus ${a[1]} for each hour. Hall B charges a booking fee of ${b[0]} plus ${b[1]} for each hour.`,
    noun: "hour",
    prop: "price-tag",
    graph: "hours",
  },
  taxi: {
    unit: "km",
    one: "kilometre",
    many: "kilometres",
    who: { one: "firm", many: "firms" },
    rate: [100, 250],
    rateStep: 10,
    drop: [30, 100],
    dropStep: 10,
    meets: [4, 20],
    fee: [200, 800],
    extra: (_k, ctx) => {
      const q = quantity("leaves", "time the journey starts", 60 * between(ctx.rng, 7, 21) + 15 * between(ctx.rng, 0, 3), "clock", "distractor");
      return { q, line: para`The journey starts at ${given(q)}.` };
    },
    opening: (k) => para`${k.at}, ${k.c.friend.run} is comparing two taxi firms for a journey. Each firm sends a car with a meter.`,
    firms: (_k, a, b) => para`Firm A charges a fixed fee of ${a[0]} plus ${a[1]} for each kilometre. Firm B charges a fixed fee of ${b[0]} plus ${b[1]} for each kilometre.`,
    noun: "kilometre",
    prop: "car",
    graph: "kilometres",
  },
};

function plansDraft(k: Kit, frame: PlansFrame): Draft {
  const { ctx, c } = k;
  const rng = ctx.rng;
  const plan = PLANS[frame];
  const stepsOf = (range: [number, number], size: number) => size * between(rng, Math.ceil(range[0] / size), Math.floor(range[1] / size));
  const rateB = stepsOf(plan.rate, plan.rateStep);
  const drop = stepsOf(plan.drop, plan.dropStep);
  const rateA = rateB + drop;
  const meet = between(rng, plan.meets[0], plan.meets[1]);
  const feeA = stepsOf(plan.fee, 100);
  const feeB = feeA + drop * meet;
  const costMode = rng.float() < 0.5;
  const charge = feeA + rateA * meet;

  const feeAq = quantity("feeA", `fixed fee of ${plan.who.one} A`, feeA, k.cash.unit);
  const rateAq = quantity("rateA", `${capitalise(plan.who.one)} A's charge for each ${plan.one}`, rateA, k.cash.unit);
  const feeBq = quantity("feeB", `fixed fee of ${plan.who.one} B`, feeB, k.cash.unit);
  const rateBq = quantity("rateB", `${capitalise(plan.who.one)} B's charge for each ${plan.one}`, rateB, k.cash.unit);
  const feeGap = quantity("feeGap", "how much more B's fixed fee is", feeB - feeA, k.cash.unit, "between");
  const rateGap = quantity("rateGap", `how much less B charges for each ${plan.one}`, drop, k.cash.unit, "between");
  const meetQ = quantity("meet", `${plan.many} for the same cost`, meet, plan.unit, costMode ? "between" : "asked");
  const chargeQ = quantity("charge", "the charge at that point", charge, k.cash.unit, "asked");
  const extra = plan.extra(k, ctx);
  const target = costMode ? chargeQ : meetQ;

  const d = dollarsOf;
  const [fA, rA, fB, rB] = [reads(d(feeA)), reads(d(rateA)), reads(d(feeB)), reads(d(rateB))];
  const gapFee = reads(d(feeB - feeA));
  const gapRate = reads(d(drop));
  const runsA = [cashRun(k, feeAq), cashRun(k, rateAq)];
  const runsB = [cashRun(k, feeBq), cashRun(k, rateBq)];
  const equal = "fee A + rate A × count = fee B + rate B × count";
  const equalText = `fee A + rate A × ${plan.one}s = fee B + rate B × ${plan.one}s`;

  const countStep = (finds: Quantity, withGaps: boolean) =>
    worked(
      `The two ${plan.who.many} charge the same when the number of ${plan.many} makes up for the gap in fixed fees. Divide the gap in fees by the gap in rates.`,
      `${equalText}, so (rate A − rate B) × ${plan.one}s = fee B − fee A`,
      withGaps ? `${gapFee} ÷ ${gapRate}` : `(${fB} − ${fA}) ÷ (${rA} − ${rB})`,
      meet,
      plan.unit,
      finds.id,
      [
        [`${gapFee} ÷ ${rA}`, "Only A's rate is used. The gap between the two rates is what closes the gap in fees."],
        [`(${fA} + ${fB}) ÷ (${rA} + ${rB})`, "The two fees are subtracted, and so are the two rates, not added."],
        [`${gapRate} ÷ ${gapFee}`, "The gap in fees is shared out over the rate, so the fees go on top."],
      ],
    );
  const steps: Step[] = costMode
    ? [
        countStep(meetQ, false),
        worked(`Use ${capitalise(plan.who.one)} A's plan for that number of ${plan.many} to find the charge.`, "charge = fee A + rate A × count", `${fA} + ${rA} × ${meet}`, d(charge), k.cash.major, "charge", [
          [`${rA} × ${meet}`, "That leaves out the fixed fee."],
          [`(${fA} + ${rA}) × ${meet}`, `The fixed fee is paid once, not for each ${plan.one}.`],
          [`${fA} + ${rB} × ${meet}`, `${capitalise(plan.who.one)} A's fee goes with ${capitalise(plan.who.one)} A's rate.`],
        ]),
      ]
    : [
        worked(`Find how much more ${capitalise(plan.who.one)} B's fixed fee is.`, "fee B − fee A", `${fB} − ${fA}`, d(feeB - feeA), k.cash.major, "feeGap", [[`${fA} − ${fB}`, `${capitalise(plan.who.one)} B's fee is the larger, so it goes first.`]]),
        worked(`Find how much less ${capitalise(plan.who.one)} B charges for each ${plan.one}.`, "rate A − rate B", `${rA} − ${rB}`, d(drop), k.cash.major, "rateGap", [[`${rB} − ${rA}`, `${capitalise(plan.who.one)} A's rate is the larger, so it goes first.`]]),
        countStep(meetQ, true),
      ];
  const mistakes = costMode
    ? exactMistakes(charge, [
        mistake(meet, `That is the number of ${plan.many}, not the charge.`, 0),
        mistake(rateA * meet, "That leaves out the fixed fee.", 1),
        mistake(feeA + rateB * meet, `${capitalise(plan.who.one)} A's fee goes with ${capitalise(plan.who.one)} A's rate.`, 1),
        mistake((feeA + rateA) * meet, `The fixed fee is paid once, not for each ${plan.one}.`, 1),
      ])
    : exactMistakes(meet, [
        mistake((feeB - feeA) / rateA, "Only A's rate is used; it is the gap between the two rates that closes the gap in fees.", 2),
        mistake((feeB - feeA) / rateB, "Only B's rate is used; it is the gap between the two rates that closes the gap in fees.", 2),
        mistake((feeB - feeA) / (rateA + rateB), "The two rates are subtracted, not added: it is the gap between them that closes the gap in fees.", 2),
        mistake((feeA + feeB) / (rateA + rateB), "The fees and rates are subtracted, not added.", 2),
        mistake(feeB - feeA, "That is the gap in fees. It still has to be divided by the gap in rates.", 0),
      ]);
  const reach = niceReach(meet);
  const asks = costMode ? para`There is one number of ${plan.many} for which both ${plan.who.many} charge the same. How much is that ${asked("charge")}?` : para`For how many ${asked(plan.many)} would the two ${plan.who.many} charge exactly the same?`;

  return {
    story: [plan.opening(k), plan.firms(k, runsA, runsB), extra.line],
    question: asks,
    quantities: costMode ? [feeAq, rateAq, feeBq, rateBq, extra.q, meetQ, chargeQ] : [feeAq, rateAq, feeBq, rateBq, extra.q, feeGap, rateGap, meetQ],
    asked: target,
    equations: [
      equation(equal, ["feeA", "rateA", "feeB", "rateB", "meet"], (v) => v.feeA + v.rateA * v.meet - v.feeB - v.rateB * v.meet),
      ...(costMode
        ? [equation("charge = fee A + rate A × count", ["charge", "feeA", "rateA", "meet"], (v: Record<string, number>) => v.charge - v.feeA - v.rateA * v.meet)]
        : [equation("gap in fees = fee B − fee A", ["feeGap", "feeA", "feeB"], (v: Record<string, number>) => v.feeGap - v.feeB + v.feeA), equation("gap in rates = rate A − rate B", ["rateGap", "rateA", "rateB"], (v: Record<string, number>) => v.rateGap - v.rateA + v.rateB)]),
    ],
    relations: relations(
      `fee A + (rate A × ${plan.many}) = fee B + (rate B × ${plan.many})`,
      [`fee A + fee B = rate A × ${plan.many} + rate B × ${plan.many}`, `That mixes the fees with the charges for time. Each ${plan.who.one}'s total has to be set equal to the other's.`],
      [`(fee A + rate A) × ${plan.many} = (fee B + rate B) × ${plan.many}`, `The fixed fee is paid once, so it cannot be multiplied by the number of ${plan.many}.`],
      ["fee A × rate A = fee B × rate B", "A fee and a rate multiplied together mean nothing here."],
    ),
    steps,
    idea: "Two plans cost the same where their totals are equal. Set the two expressions equal and solve for the count; the higher fixed fee is paid back by the lower rate.",
    hints: [`Write each ${plan.who.one}'s total as a fixed fee plus a rate times the number of ${plan.many}.`, `The ${plan.who.many} cost the same when those two totals are equal. What equation is that?`, "Collect the counts on one side and the fees on the other."],
    mistakes,
    keyWords: ["fee", "for each"],
    answer: costMode ? exactAnswer(charge, k.cash.unit, "money") : exactAnswer(meet, plan.unit, "whole"),
    scene: { groups: [], props: [{ kind: plan.prop, label: money(feeA, k.cash.currency, true) }], caption: "Two plans, one meeting point", people: c.people },
    diagram: linesGraph({
      first: { fee: d(feeA), rate: d(rateA), label: `${capitalise(plan.who.one)} A`, ref: "feeA" },
      second: { fee: d(feeB), rate: d(rateB), label: `${capitalise(plan.who.one)} B`, ref: "feeB" },
      reach,
      xLabel: plan.graph,
      yLabel: k.cash.currency === "dollar" ? "dollars" : "pounds",
      meet: { x: meet, ref: costMode ? "charge" : "meet" },
    }),
  };
}

const breakEven: Generator = {
  id: "high.linear.break-even",
  level: "high",
  topic: TOPIC,
  title: "Where the lines meet",
  frames: ["stall", "badges", "van-hire", "hall-hire", "taxi"],
  frameWorlds: {
    stall: ["bakery", "farm", "market", "kitchen"],
    "van-hire": ["garage", "construction", "harbour", "farm"],
    "hall-hire": ["music-hall", "school", "football"],
  },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    return frame === "stall" || frame === "badges" ? marginDraft(kit, frame) : plansDraft(kit, frame as PlansFrame);
  },
};

export const LINEAR_SIMULTANEOUS: Generator[] = [twoPrices, breakEven];
