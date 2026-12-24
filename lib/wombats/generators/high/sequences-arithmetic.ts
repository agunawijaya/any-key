import { asked, between, equation, given, mistake, para, quantity, relations } from "../../author";
import { money, shown } from "../../numbers";
import type { Rng } from "../../../kit/rng";
import type { Answer, Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import type { WorldId } from "../../worlds";
import { exactAnswer, exactMistakes, plausibleMistakes, reads, withinOnePercent, worked } from "./linear-simultaneous";
import { cashOf, cashRun, drawUntil, kitFor, wellInside, type Kit } from "./sequences-kit";

/*
 * Arithmetic sequences: a quantity that changes by the same amount every
 * time. Four frames (seats in the rows of a hall, a piggy bank filled a
 * little more each week, a stack of nesting cups, a staircase of blocks
 * that narrows as it climbs), and the question asked several ways: a term,
 * the sum of the first few, the first term past a limit, a later term from
 * two known ones, and (for the piggy bank) when the running total passes a
 * goal.
 *
 * Money is held in cents or pence; the worked steps are written in dollars
 * or pounds, so `scale` is the number of held units in one step unit.
 */

const TOPIC = "sequences";

type Kind = "term" | "sum" | "pass" | "between" | "total-pass";
type FrameId = "seats" | "savings" | "cups" | "stairs";

type Units = { held: UnitId; step: UnitId; scale: number };

type Voice = {
  kinds: Kind[];
  prop: Prop["kind"];
  axes: { x: string; y: string };
  names: { first: string; change: string; term: string; count: string; total: string; place: string };
  units: Units;
  /** The terms get smaller each time (a staircase narrows as it climbs). */
  falling?: boolean;
  /** Answers with decimals (cup stacks, in centimetres); everything else is a whole number. */
  decimals?: boolean;
  /** "row", "week", "cup", "step": what the terms are counted along. */
  place: string;
  places: string;
  draw: (rng: Rng) => { a: number; d: number; cap: number };
  /** A limit drawn inside the sequence, rounded the way this frame writes its numbers. */
  tidy: (n: number) => number;
  /** The smallest step that leaves a rounded limit room to sit between two terms. */
  roomyStep: number;
  amount: (q: Quantity) => Run;
  at: (q: Quantity) => Run;
  many: (q: Quantity) => Run;
  intro: (a: Quantity, d: Quantity) => Paragraph;
  /** For "two terms known": the setting without the first term and the step, and the two facts. */
  twoKnown?: { intro: () => Paragraph; facts: (j: Quantity, vj: Quantity, k: Quantity, vk: Quantity) => Paragraph };
  aside: () => { quantity: Quantity; line: Paragraph };
  /** The question for each kind this frame asks, given the quantity it names (the count, the limit, the goal or the place). */
  ask: Partial<Record<Kind, (q: Quantity) => Paragraph>>;
  keyWords: string[];
};

/* ---------- The four voices ---------- */

const VENUES: Partial<Record<WorldId, string>> = { "music-hall": "the concert hall", school: "the school hall", circus: "the big top", football: "the new stand" };
const SEAT_WORLDS = Object.keys(VENUES) as WorldId[];

function seats(k: Kit): Voice {
  const venue = VENUES[k.ctx.world] ?? "the hall";
  const { friend } = k.c;
  const amount = (q: Quantity) => given(q, `${shown(q.value)} seats`);
  const at = (q: Quantity) => given(q, `row ${shown(q.value)}`);
  const many = (q: Quantity) => given(q, `${shown(q.value)} rows`);
  return {
    kinds: ["term", "sum", "pass", "between"],
    prop: "seating-rows",
    axes: { x: "row", y: "seats" },
    names: { first: "seats in the front row", change: "extra seats per row", term: "seats in that row", count: "row number", total: "seats in all those rows", place: "row number" },
    units: { held: "item", step: "item", scale: 1 },
    place: "row",
    places: "rows",
    draw: (rng) => ({ a: between(rng, 10, 24), d: between(rng, 2, 6), cap: 20 }),
    tidy: Math.round,
    roomyStep: 2,
    amount,
    at,
    many,
    intro: (a, d) => para`${k.at}, ${friend.run} is counting the seats in ${venue}. The front row has ${amount(a)}, and each row behind it has ${given(d, `${shown(d.value)} more seats`)} than the row in front of it.`,
    twoKnown: {
      intro: () => para`${k.at}, ${friend.run} is counting the seats in ${venue}. Each row has the same number of seats more than the row in front of it.`,
      facts: (j, vj, kk, vk) => para`${given(j, `Row ${shown(j.value)}`)} has ${amount(vj)}, and ${at(kk)} has ${amount(vk)}.`,
    },
    aside: () => {
      const q = quantity("exits", "exits", between(k.ctx.rng, 3, 8), "item", "distractor");
      return { quantity: q, line: para`There are ${given(q, `${q.value} exits`)} in all.` };
    },
    ask: {
      term: (n) => para`How many ${asked("seats")} are there in ${at(n)}, counting the front row as row 1?`,
      sum: (n) => para`How many ${asked("seats")} are there altogether in the first ${many(n)}?`,
      pass: (limit) => para`What is the number of the first ${asked("row")} that has more than ${amount(limit)}?`,
      between: (m) => para`How many ${asked("seats")} are there in ${at(m)}?`,
    },
    keyWords: ["more seats", "each row"],
  };
}

function savings(k: Kit): Voice {
  const cash = cashOf(k.ctx);
  const { friend } = k.c;
  const text = (q: Quantity) => money(Math.round(q.value), cash.currency, true);
  const amount = (q: Quantity) => cashRun(q, cash);
  const at = (q: Quantity) => given(q, `week ${shown(q.value)}`);
  const many = (q: Quantity) => given(q, `${shown(q.value)} weeks`);
  return {
    kinds: ["term", "sum", "pass", "between", "total-pass"],
    prop: "piggy-bank",
    axes: { x: "week", y: cash.currency === "dollar" ? "dollars" : "pounds" },
    names: { first: "put in during week 1", change: "extra put in each week", term: "put in that week", count: "number of weeks", total: "in the piggy bank", place: "week number" },
    units: { held: cash.unit, step: cash.major, scale: 100 },
    place: "week",
    places: "weeks",
    draw: (rng) => ({ a: between(rng, 3, 12), d: between(rng, 1, 4), cap: 20 }),
    tidy: Math.round,
    roomyStep: 2,
    amount,
    at,
    many,
    intro: (a, d) => para`${k.at}, ${friend.run} starts a piggy bank with nothing in it. In the first week ${friend.run} puts in ${amount(a)}, and each week after that puts in ${given(d, `${text(d)} more`)} than the week before.`,
    twoKnown: {
      intro: () => para`${k.at}, ${friend.run} starts a piggy bank with nothing in it. Each week ${friend.run} puts in the same amount more than the week before.`,
      facts: (j, vj, kk, vk) => para`In ${at(j)}, ${friend.run} puts in ${amount(vj)}, and in ${at(kk)}, ${friend.run} puts in ${amount(vk)}.`,
    },
    aside: () => {
      const q = quantity("years", "years in the family", between(k.ctx.rng, 3, 9), "item", "distractor");
      return { quantity: q, line: para`The piggy bank has been in the family for ${given(q, `${q.value} years`)}.` };
    },
    ask: {
      term: (n) => para`How much ${asked("money")} does ${friend.run} put in during ${at(n)}?`,
      sum: (n) => para`How much ${asked("money")} is in the piggy bank after ${many(n)}, if nothing is taken out?`,
      pass: (limit) => para`In which ${asked("week")} does ${friend.run} first put in more than ${amount(limit)}?`,
      between: (m) => para`How much ${asked("money")} does ${friend.run} put in during ${at(m)}?`,
      "total-pass": (goal) => para`After how many ${asked("weeks")} will the piggy bank first hold more than ${amount(goal)}?`,
    },
    keyWords: ["more than the week before", "each week"],
  };
}

function cups(k: Kit): Voice {
  const { friend } = k.c;
  const length = (q: Quantity) => given(q, `${shown(q.value)} cm`);
  const at = (q: Quantity) => given(q, `${shown(q.value)} cups`);
  return {
    kinds: ["term", "pass", "between"],
    prop: "stacked-cups",
    axes: { x: "cups", y: "cm" },
    names: { first: "height of one cup", change: "height each extra cup adds", term: "height of the stack", count: "number of cups", total: "", place: "number of cups" },
    units: { held: "cm", step: "cm", scale: 1 },
    decimals: true,
    place: "cup",
    places: "cups",
    draw: (rng) => ({ a: between(rng, 16, 28) / 2, d: between(rng, 1, 5) / 2, cap: 30 }),
    tidy: (n) => Math.round(n * 2) / 2,
    roomyStep: 1.5,
    amount: length,
    at,
    many: at,
    intro: (a, d) => para`${k.at}, ${friend.run} is stacking paper cups that nest inside each other. One cup is ${length(a)} tall, and every extra cup makes the stack ${length(d)} taller.`,
    twoKnown: {
      intro: () => para`${k.at}, ${friend.run} is stacking paper cups that nest inside each other. Every extra cup makes the stack the same amount taller.`,
      facts: (j, vj, kk, vk) => para`A stack of ${at(j)} is ${length(vj)} tall, and a stack of ${at(kk)} is ${length(vk)} tall.`,
    },
    aside: () => {
      const q = quantity("volume", "water one cup holds", between(k.ctx.rng, 4, 12) * 25, "ml", "distractor");
      return { quantity: q, line: para`Each cup holds ${given(q, `${q.value} ml`)} of water.` };
    },
    ask: {
      term: (n) => para`How ${asked("tall")} is a stack of ${at(n)}, in centimetres?`,
      pass: (limit) => para`What is the smallest number of ${asked("cups")} that makes a stack taller than ${length(limit)}?`,
      between: (m) => para`How ${asked("tall")} is a stack of ${at(m)}, in centimetres?`,
    },
    keyWords: ["taller", "every extra cup"],
  };
}

function stairs(k: Kit): Voice {
  const { friend } = k.c;
  const blocks = (q: Quantity) => given(q, `${shown(q.value)} blocks`);
  const at = (q: Quantity) => given(q, `step ${shown(q.value)}`);
  const many = (q: Quantity) => given(q, `${shown(q.value)} steps`);
  return {
    kinds: ["term", "sum"],
    prop: "staircase",
    axes: { x: "step", y: "blocks" },
    names: { first: "blocks in the bottom step", change: "fewer blocks each step up", term: "blocks in that step", count: "number of steps", total: "blocks in the whole staircase", place: "step number" },
    units: { held: "item", step: "item", scale: 1 },
    falling: true,
    place: "step",
    places: "steps",
    draw: (rng) => {
      const d = between(rng, 2, 3);
      const height = between(rng, 7, 12);
      return { a: (height - 1) * d + between(rng, 3, 8), d, cap: height };
    },
    tidy: Math.round,
    roomyStep: 2,
    amount: blocks,
    at,
    many,
    intro: (a, d) => para`${k.at}, ${friend.run} is building a staircase out of toy blocks. The bottom step uses ${blocks(a)}, and each step above it uses ${given(d, `${shown(d.value)} fewer blocks`)} than the step below.`,
    aside: () => {
      const q = quantity("length", "length of a block", between(k.ctx.rng, 2, 6), "cm", "distractor");
      return { quantity: q, line: para`Each block is ${given(q, `${q.value} cm`)} long.` };
    },
    ask: {
      term: (n) => para`How many ${asked("blocks")} does ${at(n)} use, counting the bottom step as step 1?`,
      sum: (n) => para`How many ${asked("blocks")} does the staircase use altogether if it has ${many(n)}?`,
    },
    keyWords: ["fewer blocks", "each step"],
  };
}

const VOICES: Record<FrameId, (k: Kit) => Voice> = { seats, savings, cups, stairs };

/* ---------- What every kind of question builds on ---------- */

type Base = {
  k: Kit;
  v: Voice;
  /** +1 when the terms grow, −1 when they fall. */
  s: 1 | -1;
  a: number;
  d: number;
  cap: number;
  aQ: Quantity;
  dQ: Quantity;
  extra: { quantity: Quantity; line: Paragraph };
};

function question(b: Base, kind: Kind, q: Quantity): Paragraph {
  const ask = b.v.ask[kind];
  if (!ask) throw new Error(`arithmetic: the ${b.v.place} frame has no ${kind} question`);
  return ask(q);
}

const sign = (b: Base) => (b.s > 0 ? "+" : "−");
const termAt = (b: Base, n: number) => b.a + b.s * (n - 1) * b.d;
const held = (b: Base, value: number) => value * b.v.units.scale;
const stepUnit = (b: Base) => b.v.units.step;

/** The answer as the book marks it: money to the cent, counts exactly, centimetres within a share. */
function answerOf(b: Base, value: number, isCount = false): Answer {
  if (isCount) return exactAnswer(value, "item", "whole");
  if (b.v.decimals) return withinOnePercent(value, b.v.units.held, 1);
  if (b.v.units.scale === 100) return exactAnswer(Math.round(held(b, value)), b.v.units.held, "money");
  return exactAnswer(value, b.v.units.held, "whole");
}

/** Slips as the answer is marked: exact for counts and money, near misses dropped for centimetres. */
function slips(b: Base, answer: number, list: Mistake[], isCount = false): Mistake[] {
  if (b.v.decimals && !isCount) return plausibleMistakes(answer, list, 1);
  return exactMistakes(answer, list);
}

const heldMistake = (b: Base, value: number, why: string, at: number) => mistake(held(b, value), why, at);

/** The straight line through the terms, drawn dashed because only the whole-number places are terms. */
const lineCurve = (b: Base) => ({ expr: `${reads(b.a)} ${sign(b)} ${reads(b.d)} × (x − 1)`, dashed: true });

const graphOf = (b: Base, xTo: number, top: number, extra: Partial<Extract<Diagram, { kind: "graph" }>>): Diagram => ({
  kind: "graph",
  x: { from: 0, to: xTo, label: b.v.axes.x },
  y: { from: 0, to: Math.ceil(top * 1.1), label: b.v.axes.y },
  curves: [lineCurve(b)],
  ...extra,
});

function sceneOf(b: Base, caption: string) {
  return { groups: [], props: [{ kind: b.v.prop } as Prop], caption, people: b.k.c.people };
}

const stepWord = (b: Base) => (b.s > 0 ? "add" : "take away");

/* ---------- A term ---------- */

function termDraft(b: Base): Draft {
  const { v } = b;
  const n = between(b.k.ctx.rng, 5, b.cap);
  const nQ = quantity("n", v.names.count, n, "item");
  const gaps = n - 1;
  const gapsQ = quantity("gaps", `steps on from the first ${v.place}`, gaps, "item", "between");
  const value = termAt(b, n);
  const termQ = quantity("term", v.names.term, held(b, value), v.units.held, "asked");
  const steps: Step[] = [
    worked(`Count the steps from the first ${v.place} to ${v.place} ${n}: one fewer than the number of the ${v.place}.`, "steps = n − 1", `${n} − 1`, gaps, "item", "gaps", [
      [`${n}`, `The first ${v.place} is where we start, so only n − 1 steps are taken.`],
      [`${n} + 1`, `The steps are counted from the first ${v.place}, so take one off, not add one.`],
    ]),
    worked(`Start from the first term and ${stepWord(b)} that many steps of ${reads(b.d)}.`, `term = first ${sign(b)} (n − 1) × difference`, `${reads(b.a)} ${sign(b)} ${gaps} × ${reads(b.d)}`, value, stepUnit(b), "term", [
      [`${reads(b.a)} ${sign(b)} ${n} × ${reads(b.d)}`, `That takes n steps. There are only n − 1, because the first term is where we start.`],
      [`${gaps} × ${reads(b.d)}`, "That leaves out the first term the steps start from."],
      [`(${reads(b.a)} ${sign(b)} ${reads(b.d)}) × ${gaps}`, "The difference is applied once for each step. It is not combined with the first term and then multiplied."],
    ]),
  ];
  const mistakes = slips(b, held(b, value), [
    heldMistake(b, termAt(b, n + 1), `That takes n steps from the first term. There are only n − 1, because the first term is where we start.`, 0),
    heldMistake(b, b.s * gaps * b.d, "That leaves out the first term the steps start from.", 1),
    heldMistake(b, (b.a + b.s * b.d) * gaps, "The difference is applied once for each step. It is not combined with the first term and then multiplied.", 1),
    ...(b.s < 0 ? [heldMistake(b, b.a + gaps * b.d, "That goes up instead of down: each step above uses fewer blocks, so the difference is taken away.", 1)] : []),
  ]);
  const cells = Array.from({ length: n }, (_, i) => (i === n - 1 ? null : termAt(b, i + 1)));
  const small = n <= 7 && !v.decimals && v.units.scale === 1;
  const diagram: Diagram = small
    ? { kind: "pattern", terms: cells, rule: `each ${v.place}: ${b.s > 0 ? "+" : "−"}${shown(b.d)}` }
    : graphOf(b, n + 1, Math.max(b.a, value), { points: [{ x: 1, y: b.a, label: shown(b.a), ref: "a" }, { x: n, y: value, label: "?", ref: "term" }] });
  return {
    story: [v.intro(b.aQ, b.dQ), b.extra.line],
    question: question(b, "term", nQ),
    quantities: [b.aQ, b.dQ, nQ, b.extra.quantity, gapsQ, termQ],
    asked: termQ,
    equations: [
      equation("steps = n − 1", ["gaps", "n"], (x) => x.gaps - (x.n - 1)),
      equation(`term = first ${sign(b)} steps × difference`, ["term", "a", "gaps", "d"], (x) => x.term - (x.a + b.s * x.gaps * x.d)),
    ],
    relations: relations(
      `term n = first ${sign(b)} (n − 1) × difference`,
      [`term n = first ${sign(b)} n × difference`, "That takes one step too many: the first term needs no step to reach it."],
      ["term n = n × difference", "That forgets the first term, which the steps start from."],
      ["term n = first × difference ^ (n − 1)", "That multiplies each time. Here the same amount is added each time."],
    ),
    steps,
    idea: `When the same amount is ${b.s > 0 ? "added" : "taken away"} each time, the n-th term is the first term ${b.s > 0 ? "plus" : "minus"} n − 1 steps of that amount.`,
    hints: [`How much does each ${v.place} differ from the one before?`, `How many steps are there between the first ${v.place} and ${v.place} ${n}?`, "Start at the first term and make that many steps."],
    mistakes,
    keyWords: v.keyWords,
    answer: answerOf(b, value),
    scene: sceneOf(b, `${shown(b.a)} to start, ${sign(b)}${shown(b.d)} each ${v.place}`),
    diagram,
  };
}

/* ---------- The sum of the first n ---------- */

function sumDraft(b: Base): Draft {
  const { v } = b;
  const n = between(b.k.ctx.rng, Math.min(6, b.cap), Math.min(12, b.cap));
  const nQ = quantity("n", v.names.count, n, "item");
  const last = termAt(b, n);
  const total = (n * (b.a + last)) / 2;
  const lastQ = quantity("last", `terms in ${v.place} ${n}`, held(b, last), v.units.held, "between");
  const totalQ = quantity("total", v.names.total, held(b, total), v.units.held, "asked");
  const steps: Step[] = [
    worked(`Find the last term: start from the first and take n − 1 steps of ${reads(b.d)}.`, `last = first ${sign(b)} (n − 1) × difference`, `${reads(b.a)} ${sign(b)} (${n} − 1) × ${reads(b.d)}`, last, stepUnit(b), "last", [
      [`${reads(b.a)} ${sign(b)} ${n} × ${reads(b.d)}`, "That takes n steps. There are only n − 1 from the first term."],
      [`${reads(b.d)} × ${n}`, "That leaves out the first term the steps start from."],
    ]),
    worked(`Pair the biggest term with the smallest: every pair adds up to first + last, and there are n ÷ 2 pairs.`, "sum = n ÷ 2 × (first + last)", `${n} ÷ 2 × (${reads(b.a)} + ${reads(last)})`, total, stepUnit(b), "total", [
      [`${n} × (${reads(b.a)} + ${reads(last)})`, "That counts every pair twice: there are n ÷ 2 pairs, not n."],
      [`${n} ÷ 2 × ${reads(last)}`, "Each pair adds the first and the last, not the last alone."],
      [`${n} × ${reads(last)}`, "That treats every term as if it were as big as the last one."],
    ]),
  ];
  const mistakes = slips(b, held(b, total), [
    heldMistake(b, n * (b.a + last), "That counts every pair twice. There are n ÷ 2 pairs, so halve it.", 1),
    heldMistake(b, n * last, "That treats every term as if it were as big as the last one.", 1),
    heldMistake(b, (n * (b.a + termAt(b, n + 1))) / 2, "That finds the last term with n steps instead of n − 1.", 0),
    heldMistake(b, last, "That is only the last term, not the whole total.", 1),
  ]);
  const bars = Array.from({ length: n }, (_, i) => ({ label: String(i + 1), value: termAt(b, i + 1), ...(i === 0 ? { ref: "a" } : i === n - 1 ? { ref: "last" } : {}) }));
  return {
    story: [v.intro(b.aQ, b.dQ), b.extra.line],
    question: question(b, "sum", nQ),
    quantities: [b.aQ, b.dQ, nQ, b.extra.quantity, lastQ, totalQ],
    asked: totalQ,
    equations: [
      equation(`last = first ${sign(b)} (n − 1) × difference`, ["last", "a", "n", "d"], (x) => x.last - (x.a + b.s * (x.n - 1) * x.d)),
      equation("sum = n ÷ 2 × (first + last)", ["total", "n", "a", "last"], (x) => x.total - (x.n / 2) * (x.a + x.last)),
    ],
    relations: relations(
      "sum = n ÷ 2 × (first + last)",
      ["sum = n × (first + last)", "That counts every pair twice."],
      ["sum = n × last", "That treats every term as if it were as big as the last one."],
      ["sum = first + last", "That is two terms, not all n of them."],
    ),
    steps,
    idea: "Add the sequence to itself written backwards and every pair makes the same total, first plus last. So the sum is half of n lots of that.",
    hints: ["What is the very last term?", "Pair the first term with the last, the second with the one before the last. What does each pair add up to?", "How many pairs are there?"],
    mistakes,
    keyWords: v.keyWords,
    answer: answerOf(b, total),
    scene: sceneOf(b, `The first ${n} ${v.places}`),
    diagram: { kind: "chart", x: v.axes.x, y: `${v.axes.y} (sum of the first ${n} = ?)`, bars },
  };
}

/* ---------- The first term past a limit ---------- */

function passDraft(b: Base): Draft {
  const { v } = b;
  // The place that first passes the limit, and a limit that sits well inside the step before it.
  const { limit, steps: gapsNeeded } = drawUntil(
    () => {
      const place = between(b.k.ctx.rng, 6, 22);
      const part = 0.2 + 0.6 * b.k.ctx.rng.float();
      const limit = v.tidy(b.a + (place - 2 + part) * b.d);
      return { limit, steps: (limit - b.a) / b.d };
    },
    (x) => wellInside(x.steps, 0.15) && x.steps > 4,
  );
  const place = Math.ceil(gapsNeeded) + 1;
  const limitQ = quantity("limit", "limit to pass", held(b, limit), v.units.held);
  const gapsQ = quantity("gaps", `steps from the first ${v.place} to the limit`, gapsNeeded, "item", "between");
  const placeQ = quantity("place", v.names.place, place, "item", "asked");
  const g = reads(gapsNeeded);
  const steps: Step[] = [
    worked(`The terms start at ${reads(b.a)} and rise by ${reads(b.d)} a step. Find how many steps it takes to reach the limit of ${reads(limit)}.`, "steps = (limit − first) ÷ difference", `(${reads(limit)} − ${reads(b.a)}) ÷ ${reads(b.d)}`, gapsNeeded, "item", "gaps", [
      [`${reads(limit)} ÷ ${reads(b.d)}`, "The first term is already there, so take it off before dividing."],
      [`(${reads(limit)} + ${reads(b.a)}) ÷ ${reads(b.d)}`, "The distance still to climb is the difference, so subtract."],
    ]),
    worked(`${g} is not a whole number of steps, so round up to the next whole step. The first ${v.place} needs no step, so its number is one more than the steps taken.`, "n = ⌈steps⌉ + 1", `ceil(${g}) + 1`, place, "item", "place", [
      [`${g} + 1`, `A ${v.place} number has to be a whole number.`],
      [`ceil(${g})`, `The first ${v.place} needs no step, so the ${v.place} number is one more than the steps taken.`],
      [`floor(${g})`, "Rounding down stops short of the limit."],
    ]),
  ];
  const mistakes = exactMistakes(place, [
    mistake(place - 1, `That is the number of steps. The first ${v.place} needs none, so the ${v.place} number is one more.`, 1),
    mistake(place + 1, `That is one ${v.place} too many: the ${v.place} before already passes the limit.`, 1),
    mistake(Math.ceil(limit / b.d), "That divides the whole limit by the difference and forgets the first term is already there.", 0),
  ]);
  const top = Math.max(termAt(b, place), limit);
  return {
    story: [v.intro(b.aQ, b.dQ), b.extra.line],
    question: question(b, "pass", limitQ),
    quantities: [b.aQ, b.dQ, limitQ, b.extra.quantity, gapsQ, placeQ],
    asked: placeQ,
    equations: [
      equation("limit = first + steps × difference", ["limit", "a", "gaps", "d"], (x) => x.limit - (x.a + x.gaps * x.d)),
      equation(`${v.place} number = steps rounded up + 1`, ["place", "gaps"], (x) => x.place - (Math.ceil(x.gaps) + 1)),
    ],
    relations: relations(
      "the first term past the limit is number ⌈(limit − first) ÷ difference⌉ + 1",
      ["the first term past the limit is number (limit − first) ÷ difference", "That counts steps, and it is rarely a whole number. The first term needs no step, so add one after rounding up."],
      ["the first term past the limit is number limit ÷ difference", "That forgets the first term is already part of the way there."],
      ["the first term past the limit is number limit − first", "That subtracts quantities of different kinds: a distance and a number of steps."],
    ),
    steps,
    idea: "The terms climb in equal steps, so the number of steps needed is the distance to climb divided by the size of a step. Round up to the next whole step, then remember the first term sits at step zero.",
    hints: ["How far is the limit from the first term?", "How many steps of the difference fit in that distance? It will not come out whole.", "Round up, then think: is the first term number 0 or number 1?"],
    mistakes,
    keyWords: ["more than"],
    answer: answerOf(b, place, true),
    scene: sceneOf(b, `Climbing past the limit`),
    diagram: graphOf(b, place + 2, top, {
      curves: [lineCurve(b), { expr: String(limit), label: "limit", ref: "limit", dashed: true }],
      points: [{ x: place, y: termAt(b, place), label: "?", ref: "place" }],
    }),
  };
}

/* ---------- A later term from two known ones ---------- */

function betweenDraft(b: Base): Draft {
  const { v } = b;
  const two = v.twoKnown;
  if (!two) throw new Error("arithmetic: this frame cannot give two known terms");
  const { rng } = b.k.ctx;
  const j = between(rng, 2, 5);
  const kk = j + between(rng, 3, 7);
  const m = kk + between(rng, 4, 12);
  const vj = termAt(b, j);
  const vk = termAt(b, kk);
  const value = termAt(b, m);
  const jQ = quantity("j", `first known ${v.place}`, j, "item");
  const kQ = quantity("k", `second known ${v.place}`, kk, "item");
  const mQ = quantity("m", `${v.place} asked about`, m, "item");
  const vjQ = quantity("vj", `term ${j}`, held(b, vj), v.units.held);
  const vkQ = quantity("vk", `term ${kk}`, held(b, vk), v.units.held);
  const dQ = quantity("d", v.names.change, held(b, b.d), v.units.held, "between");
  const laterQ = quantity("later", v.names.term, held(b, value), v.units.held, "asked");
  const steps: Step[] = [
    worked(`From ${v.place} ${j} to ${v.place} ${kk} the terms rise by ${reads(vk - vj)} in ${kk - j} equal steps, so share the rise between the steps.`, "difference = (term k − term j) ÷ (k − j)", `(${reads(vk)} − ${reads(vj)}) ÷ (${kk} − ${j})`, b.d, stepUnit(b), "d", [
      [`${reads(vk)} − ${reads(vj)}`, `That is the whole rise. Share it between the ${kk - j} steps.`],
      [`(${reads(vk)} − ${reads(vj)}) ÷ ${kk}`, `Divide by the steps between the two ${v.places}, ${kk} − ${j}, not by ${v.place} ${kk}.`],
    ]),
    worked(`From ${v.place} ${kk}, make ${m - kk} more steps of ${reads(b.d)}.`, "term m = term k + (m − k) × difference", `${reads(vk)} + (${m} − ${kk}) × ${reads(b.d)}`, value, stepUnit(b), "later", [
      [`${reads(vk)} + ${m} × ${reads(b.d)}`, `Only ${m} − ${kk} more steps are needed from ${v.place} ${kk}.`],
      [`${reads(vj)} + (${m} − ${kk}) × ${reads(b.d)}`, `The steps start from the term at ${v.place} ${kk}, not ${v.place} ${j}.`],
      [`${reads(vk)} × (${m} − ${kk}) × ${reads(b.d)}`, "The steps are added to the term, not multiplied by it."],
    ]),
  ];
  const mistakes = slips(b, held(b, value), [
    heldMistake(b, vk + (m - kk) * (vk - vj), "That adds the whole rise between the known terms at every step. Share it between their steps first.", 0),
    heldMistake(b, vk + m * b.d, `Only ${m} − ${kk} more steps are needed from ${v.place} ${kk}.`, 1),
    heldMistake(b, vj + (m - kk) * b.d, `The steps start from the term at ${v.place} ${kk}, not ${v.place} ${j}.`, 1),
  ]);
  return {
    story: [two.intro(), two.facts(jQ, vjQ, kQ, vkQ), b.extra.line],
    question: question(b, "between", mQ),
    quantities: [jQ, vjQ, kQ, vkQ, mQ, b.extra.quantity, dQ, laterQ],
    asked: laterQ,
    equations: [
      equation("term k = term j + (k − j) × difference", ["vk", "vj", "k", "j", "d"], (x) => x.vk - (x.vj + (x.k - x.j) * x.d)),
      equation("term m = term k + (m − k) × difference", ["later", "vk", "m", "k", "d"], (x) => x.later - (x.vk + (x.m - x.k) * x.d)),
    ],
    relations: relations(
      "difference = (term k − term j) ÷ (k − j), then term m = term k + (m − k) × difference",
      ["difference = term k − term j", "That is the rise over all the steps between them, not the rise of one step."],
      [`term m = term k × m ÷ k`, "That only works when the terms start from zero. These start from a first term and rise by a step."],
      ["difference = (term k − term j) ÷ k", "Divide by the number of steps between the two known terms, not by k."],
    ),
    steps,
    idea: "Two terms of an arithmetic sequence fix its step: the rise between them divided by the steps between them. Then walk from either one to the term you want.",
    hints: ["How much do the terms rise between the two known places?", "How many equal steps is that?", "Once you have one step, how many more steps do you need from the later known term?"],
    mistakes,
    keyWords: ["same"],
    answer: answerOf(b, value),
    scene: sceneOf(b, `${v.place} ${j} and ${v.place} ${kk} known`),
    diagram: graphOf(b, m + 1, value, {
      points: [{ x: j, y: vj, label: shown(vj), ref: "vj" }, { x: kk, y: vk, label: shown(vk), ref: "vk" }, { x: m, y: value, label: "?", ref: "later" }],
    }),
  };
}

/* ---------- When the running total passes a goal (the piggy bank) ---------- */

function totalPassDraft(b: Base): Draft {
  const { v } = b;
  const cash = cashOf(b.k.ctx);
  const total = (x: number) => (x / 2) * (2 * b.a + (x - 1) * b.d);
  const { goal, exact } = drawUntil(
    () => {
      const place = between(b.k.ctx.rng, 6, 24);
      const goal = Math.round(total(place - 1 + 0.2 + 0.6 * b.k.ctx.rng.float()));
      const root = (Math.sqrt((2 * b.a - b.d) ** 2 + 8 * b.d * goal) - (2 * b.a - b.d)) / (2 * b.d);
      return { goal, exact: root };
    },
    (x) => wellInside(x.exact, 0.15) && x.exact > 4,
  );
  const place = Math.ceil(exact);
  const discriminant = (2 * b.a - b.d) ** 2 + 8 * b.d * goal;
  const goalQ = quantity("goal", "goal for the piggy bank", held(b, goal), v.units.held);
  const discQ = quantity("disc", "number under the square root", discriminant, "item", "between");
  const exactQ = quantity("exact", "weeks needed, not yet rounded up", exact, "item", "between");
  const placeQ = quantity("place", "whole weeks needed", place, "item", "asked");
  const e = reads(exact);
  const lead = 2 * b.a - b.d;
  const steps: Step[] = [
    worked(
      "After n weeks the piggy bank holds n ÷ 2 × (2 × first + (n − 1) × difference). Setting that equal to the goal and tidying gives a quadratic in n; find the number under its square root.",
      `${b.d === 1 ? "" : reads(b.d)}n² + (2 × ${reads(b.a)} − ${reads(b.d)})n − 2 × ${reads(goal)} = 0, with discriminant (2a − d)² + 8 × d × goal`,
      `(2 × ${reads(b.a)} − ${reads(b.d)})^2 + 8 × ${reads(b.d)} × ${reads(goal)}`,
      discriminant,
      "item",
      "disc",
      [
        [`(2 × ${reads(b.a)} − ${reads(b.d)})^2 − 8 × ${reads(b.d)} × ${reads(goal)}`, "The constant is −2 × goal, so subtracting 4ac adds 8 × difference × goal."],
        [`(${reads(b.a)} − ${reads(b.d)})^2 + 8 × ${reads(b.d)} × ${reads(goal)}`, "The middle coefficient is 2 × first − difference, not first − difference."],
      ],
    ),
    worked(`Use the quadratic formula and keep the positive root, because a number of weeks cannot be negative.`, "n = (−(2a − d) + √discriminant) ÷ (2d)", `(√${reads(discriminant)} − ${reads(lead)}) ÷ (2 × ${reads(b.d)})`, exact, "item", "exact", [
      [`(${reads(discriminant)} − ${reads(lead)}) ÷ (2 × ${reads(b.d)})`, "The formula takes the square root of the discriminant."],
      [`(√${reads(discriminant)} + ${reads(lead)}) ÷ (2 × ${reads(b.d)})`, "The formula starts with minus the middle coefficient, so it is taken away."],
    ]),
    worked(`The total only changes at the end of a week, so ${e} is rounded up to the next whole week.`, "n = ⌈n⌉", `ceil(${e})`, place, "item", "place", [
      [`floor(${e})`, "After that many weeks the piggy bank is still short of the goal."],
      [`${e}`, "A whole number of weeks is wanted."],
    ]),
  ];
  const mistakes = exactMistakes(place, [
    mistake(place - 1, "After that many weeks the piggy bank is still short of the goal.", 2),
    mistake(place + 1, "That is one week too many: the total already passes the goal a week earlier.", 2),
    mistake(Math.ceil((goal - b.a) / b.d) + 1, "That finds the week when a single week's deposit passes the goal, not the running total.", 0),
  ]);
  return {
    story: [v.intro(b.aQ, b.dQ), b.extra.line],
    question: question(b, "total-pass", goalQ),
    quantities: [b.aQ, b.dQ, goalQ, b.extra.quantity, discQ, exactQ, placeQ],
    asked: placeQ,
    equations: [
      equation("discriminant = (2 × first − difference)² + 8 × difference × goal", ["disc", "a", "d", "goal"], (x) => x.disc - ((2 * x.a - x.d) ** 2 + 8 * x.d * x.goal) / v.units.scale ** 2),
      equation("goal = n ÷ 2 × (2 × first + (n − 1) × difference)", ["goal", "exact", "a", "d"], (x) => x.goal - (x.exact / 2) * (2 * x.a + (x.exact - 1) * x.d)),
      equation("whole weeks = weeks needed, rounded up", ["place", "exact"], (x) => x.place - Math.ceil(x.exact)),
    ],
    relations: relations(
      "n ÷ 2 × (2 × first + (n − 1) × difference) = goal, solved for n with the quadratic formula and rounded up",
      ["first + (n − 1) × difference = goal", "That is when one week's deposit reaches the goal. The piggy bank holds the total of all the weeks."],
      ["n × first + difference = goal", "Each week adds a bigger deposit, so the total is not just n lots of the first deposit."],
      ["goal ÷ first = n", "That ignores that each week's deposit grows."],
    ),
    steps,
    idea: "The total after n weeks is a quadratic in n. Set it equal to the goal, solve for the positive root, and round up to the first whole week that has passed it.",
    hints: ["What does the piggy bank hold after n weeks, in terms of n?", "Set that equal to the goal. What kind of equation is it?", "Solve it, keep the positive answer, then think about whole weeks."],
    mistakes,
    keyWords: ["more than"],
    answer: answerOf(b, place, true),
    scene: sceneOf(b, `Saving towards ${money(Math.round(held(b, goal)), cash.currency, true)}`),
    diagram: graphOf(b, place + 2, Math.max(total(place), goal), {
      curves: [{ expr: `x ÷ 2 × (2 × ${reads(b.a)} + (x − 1) × ${reads(b.d)})`, label: "total" }, { expr: String(goal), label: "goal", ref: "goal", dashed: true }],
      points: [{ x: place, y: total(place), label: "?", ref: "place" }],
    }),
  };
}

/* ---------- The generator ---------- */

const FRAMES: FrameId[] = ["seats", "savings", "cups", "stairs"];

function draftFor(ctx: MakeContext, frame: FrameId): Draft {
  const k = kitFor(ctx);
  const v = VOICES[frame](k);
  const kind = ctx.rng.pick(v.kinds);
  const { a, d, cap } = drawUntil(() => v.draw(ctx.rng), (x) => kind !== "pass" || x.d >= v.roomyStep);
  const s = v.falling ? -1 : 1;
  const aQ = quantity("a", v.names.first, a * v.units.scale, v.units.held);
  const dQ = quantity("d", v.names.change, d * v.units.scale, v.units.held);
  const base: Base = { k, v, s, a, d, cap, aQ, dQ, extra: v.aside() };
  switch (kind) {
    case "term":
      return termDraft(base);
    case "sum":
      return sumDraft(base);
    case "pass":
      return passDraft(base);
    case "between":
      return betweenDraft(base);
    case "total-pass":
      return totalPassDraft(base);
  }
}

export const arithmetic: Generator = {
  id: "high.sequences.arithmetic",
  level: "high",
  topic: TOPIC,
  title: "Adding the same each time",
  frames: FRAMES,
  frameWorlds: { seats: SEAT_WORLDS },
  make: (ctx, frame) => draftFor(ctx, frame as FrameId),
};
