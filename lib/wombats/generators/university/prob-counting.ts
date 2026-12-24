import { asked, castFor, equation, given, key, mistake, nounFor, para, quantity, relations, type Cast } from "../../author";
import { evaluate, shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Equation, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { worldOf, type WorldId } from "../../worlds";
import { carriesStale, differentWrongs, distinctSlips, firstGood, numberAnswer, withWrong, written } from "./la-prob-kit";

/*
 * Counting chances: the binomial distribution (defective parts, seeds that
 * germinate, shots that go in) and the Poisson distribution (cars at a
 * junction, customers at a till, colonies on a dish). A problem asks for the
 * chance of exactly k, of at most k or at least k, or for the spread of the
 * count. Chances are worked term by term and given as percentages.
 */

const TOPIC = "linear-algebra-probability";

type Ask = "exact" | "atMost" | "atLeast" | "sd" | "variance";
type Kind = "exact" | "atMost" | "atLeast";

/** The chance asked for stays clear of the ends, so rounded terms cannot swing it by a visible share. */
const MIN_CHANCE = 5;
const MAX_CHANCE = 95;

/** The most the printed working may stray from the exact answer: well inside the book's one percent. */
const WORKING_SHARE = 0.008;

/* ---------- The mathematics of the two distributions ---------- */

const choose = (n: number, k: number) => {
  let ways = 1;
  for (let i = 1; i <= k; i++) ways = (ways * (n - k + i)) / i;
  return Math.round(ways);
};

const factorial = (j: number): number => (j < 2 ? 1 : j * factorial(j - 1));

const binomialPercent = (n: number, p: number, j: number) => 100 * choose(n, j) * p ** j * (1 - p) ** (n - j);

const poissonPercent = (lambda: number, j: number) => (100 * Math.exp(-lambda) * lambda ** j) / factorial(j);

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/* ---------- The six settings ---------- */

type Words = {
  /** The event about the count: "exactly 3 parts are defective". */
  event: (kind: Kind, k: Run, kv: number) => Run[];
  /** The count itself, for the spread questions: "the number of defective parts in a batch". */
  count: string;
  distractor: { id: string; label: string; unit: UnitId; values: number[]; sentence: (q: Quantity) => Run[] };
  caption: string;
  keyWords: string[];
  propLabel: string;
  axis: string;
};

type Site = { at: string };

type BinomialSetting = {
  family: "binomial";
  worlds: WorldId[];
  prop: Prop["kind"];
  trials: [number, number];
  chances: number[];
  /** What the trials are called after their number ("parts", "seeds"), or nothing. */
  noun: (n: number) => string;
  intro: (c: Cast, w: Site, n: Run, p: Run, world: WorldId) => Paragraph;
  words: (world: WorldId) => Words;
};

type PoissonSetting = {
  family: "poisson";
  worlds: WorldId[];
  prop: Prop["kind"];
  /** An average to scale by a length of time: the rates, the spans, their units, and the seconds in the rate's unit of time. */
  scaling?: { rates: number[]; spans: number[]; rateUnit: UnitId; spanUnit: UnitId; rateText: (r: number) => string; spanText: (s: number) => string; perSpan: number };
  intro: (c: Cast, w: Site, average: Run) => Paragraph;
  words: (world: WorldId) => Words;
};

type Setting = BinomialSetting | PoissonSetting;

const eventOf = (phrase: (kv: number) => string) => (kind: Kind, k: Run, kv: number): Run[] => [kind === "exact" ? "exactly " : kind === "atMost" ? "at most " : "at least ", k, ` ${phrase(kv)}`];

type Shot = { act: (n: Run, p: Run, c: Cast) => Paragraph; phrase: (kv: number) => string; count: string; axis: string; extra: Words["distractor"] };

const SHOTS: Partial<Record<WorldId, Shot>> = {
  football: {
    act: (n, p, c) => para`${c.local.Name}, ${c.local.role}, takes ${n} penalties in training. Each one scores a goal with probability ${p}, independently of the others, and every goal goes up on the ${key("scoreboard")}.`,
    phrase: (kv) => `${nounFor(kv, "goal is", "goals are")} scored`,
    count: "the number of goals scored",
    axis: "goals scored",
    extra: { id: "spot", label: "distance of the penalty spot", unit: "m", values: [11], sentence: (q) => ["The penalty spot is ", given(q), " from the goal line."] },
  },
  school: {
    act: (n, p, c) => para`${c.friend.Name} takes ${n} free throws in a basketball ${key("game")}. Each one goes in with probability ${p}, independently of the others, and the ${key("score")} is updated after every throw.`,
    phrase: (kv) => `${nounFor(kv, "throw goes", "throws go")} in`,
    count: "the number of throws that go in",
    axis: "throws that go in",
    extra: { id: "hoop", label: "height of the hoop", unit: "m", values: [3.05], sentence: (q) => ["The hoop is ", given(q), " high."] },
  },
  circus: {
    act: (n, p, c) => para`At the ring-toss ${key("game")} at the circus, ${c.friend.Name} has ${n} throws. Each ring lands on a peg with probability ${p}, independently of the others, and every ring on a peg adds to the ${key("score")}.`,
    phrase: (kv) => `${nounFor(kv, "ring lands", "rings land")} on a peg`,
    count: "the number of rings that land on a peg",
    axis: "rings on a peg",
    extra: { id: "line", label: "distance from the line to the pegs", unit: "m", values: [2, 2.5, 3], sentence: (q) => ["The pegs are ", given(q), " from the throwing line."] },
  },
};

const SETTINGS: Record<string, Setting> = {
  batch: {
    family: "binomial",
    worlds: ["garage", "construction", "space-station", "laboratory"],
    prop: "conveyor-belt",
    trials: [8, 30],
    chances: [0.02, 0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12, 0.15],
    noun: (n) => nounFor(n, "part"),
    intro: (_c, w, n, p) => para`A ${key("production line")} ${w.at} makes small parts. Each part is independently defective with probability ${p}, and a ${key("batch")} of ${n} is taken at random.`,
    words: () => ({
      event: eventOf((kv) => `${nounFor(kv, "part is", "parts are")} defective`),
      count: "the number of defective parts in a batch",
      distractor: { id: "daily", label: "parts made in a day", unit: "item", values: [400, 600, 800, 1200], sentence: (q) => ["The line makes ", given(q, `${shown(q.value)} parts`), " a day."] },
      caption: "A batch of parts from a production line",
      keyWords: ["production line", "batch"],
      propLabel: "one production line",
      axis: "defective parts in a batch",
    }),
  },
  seeds: {
    family: "binomial",
    worlds: ["farm", "rainforest", "school", "laboratory", "kitchen"],
    prop: "petri-dish",
    trials: [6, 20],
    chances: [0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9],
    noun: (n) => nounFor(n, "seed"),
    intro: (c, w, n, p) => para`${c.friend.Name} tests ${n} on a damp ${key("dish")} ${w.at}. Each seed germinates with probability ${p}, independently of the others.`,
    words: () => ({
      event: eventOf((kv) => nounFor(kv, "seed germinates", "seeds germinate")),
      count: "the number of seeds that germinate",
      distractor: { id: "packet", label: "seeds in a packet", unit: "item", values: [25, 40, 50], sentence: (q) => ["A packet holds ", given(q, `${q.value} seeds`), "."] },
      caption: "Seeds on a damp dish",
      keyWords: ["seed", "germinates"],
      propLabel: "seeds on a dish",
      axis: "seeds that germinate",
    }),
  },
  shots: {
    family: "binomial",
    worlds: ["football", "school", "circus"],
    prop: "scoreboard",
    trials: [5, 14],
    chances: [0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85],
    noun: () => "",
    intro: (c, _w, n, p, world) => (SHOTS[world] ?? SHOTS.football!).act(n, p, c),
    words: (world) => {
      const shot = SHOTS[world] ?? SHOTS.football!;
      return {
        event: eventOf(shot.phrase),
        count: shot.count,
        distractor: shot.extra,
        caption: "A scoreboard after a run of shots",
        keyWords: ["score", "independently"],
        propLabel: "the scoreboard",
        axis: shot.axis,
      };
    },
  },
  cars: {
    family: "poisson",
    worlds: ["school", "harbour", "football", "market", "construction", "garage", "hospital"],
    prop: "traffic-junction",
    scaling: { rates: [0.6, 0.8, 1, 1.2, 1.5, 1.8, 2, 2.5, 3, 3.5, 4], spans: [1, 2, 3, 4], rateUnit: "permin", spanUnit: "min", rateText: (r) => `${shown(r)} ${nounFor(r, "car")} a minute`, spanText: (s) => `${s} ${nounFor(s, "minute")}`, perSpan: 1 },
    intro: (_c, w, rate) => para`Cars arrive at a ${key("junction")} ${w.at} at an average of ${rate}, independently of one another, so the number arriving in a spell follows a Poisson distribution.`,
    words: () => ({
      event: eventOf((kv) => nounFor(kv, "car arrives", "cars arrive")),
      count: "the number of cars that arrive",
      distractor: { id: "limit", label: "speed limit at the junction", unit: "mph", values: [20, 30, 40], sentence: (q) => ["The speed limit there is ", given(q), "."] },
      caption: "Cars arriving at a junction",
      keyWords: ["junction", "Poisson"],
      propLabel: "a busy junction",
      axis: "cars arriving",
    }),
  },
  tills: {
    family: "poisson",
    worlds: ["bakery", "market", "kitchen", "circus", "music-hall"],
    prop: "till",
    scaling: { rates: [6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36], spans: [10, 15, 20, 30], rateUnit: "perh", spanUnit: "min", rateText: (r) => `${r} customers an hour`, spanText: (s) => `${s} minutes`, perSpan: 60 },
    intro: (_c, w, rate) => para`Customers arrive at the ${key("till")} ${w.at} at an average of ${rate}, independently of one another, so the number arriving in a spell follows a Poisson distribution.`,
    words: () => ({
      event: eventOf((kv) => nounFor(kv, "customer arrives", "customers arrive")),
      count: "the number of customers that arrive",
      distractor: { id: "open", label: "hours the shop is open", unit: "h", values: [8, 9, 10, 12], sentence: (q) => ["The shop is open for ", given(q, `${q.value} hours`), " a day."] },
      caption: "Customers arriving at a till",
      keyWords: ["till", "Poisson"],
      propLabel: "the till",
      axis: "customers arriving",
    }),
  },
  colonies: {
    family: "poisson",
    worlds: ["laboratory", "hospital", "school", "kitchen"],
    prop: "petri-dish",
    intro: (c, w, average) => para`${c.friend.Name} counts bacterial colonies on culture ${key("dishes")} ${w.at}. A dish carries ${average} on average, scattered at random, so the count on a dish follows a Poisson distribution.`,
    words: () => ({
      event: (kind, k, kv) => ["a dish carries ", kind === "exact" ? "exactly " : kind === "atMost" ? "at most " : "at least ", k, ` ${nounFor(kv, "colony", "colonies")}`],
      count: "the number of colonies on a dish",
      distractor: { id: "across", label: "width of a dish", unit: "cm", values: [8, 9, 10], sentence: (q) => ["Each dish is ", given(q), " across."] },
      caption: "Colonies on a culture dish",
      keyWords: ["colonies", "Poisson"],
      propLabel: "a culture dish",
      axis: "colonies on a dish",
    }),
  },
};

/* ---------- A drawn distribution ---------- */

/** What a problem needs to know about its distribution, whichever family it is. */
type Dist = {
  family: "binomial" | "poisson";
  /** The chance of exactly j, as a percentage, from the closed form. */
  percent: (j: number) => number;
  /** The arithmetic for the chance of exactly j, as a percentage. */
  termWork: (j: number) => string;
  termSay: (j: number) => string;
  termShow: (j: number) => string;
  termWrongs: (j: number) => { work: string; why: string }[];
  /** The residual that ties term t_j to the stated quantities. */
  termEquation: (j: number) => Equation;
  mean: number;
  variance: number;
  /** Quantities stated in the story. */
  stated: Quantity[];
  /** Steps and quantities worked before any chance (a Poisson average scaled to a spell). */
  prefix: Step[];
  prefixQuantities: Quantity[];
  prefixEquations: Equation[];
  intro: (c: Cast, w: Site, world: WorldId) => Paragraph;
  /** "In a spell of 2 minutes, " before a question, or nothing. */
  spell: Run[];
  /** The most terms the chance steps may use. */
  largest: number;
  /** The chart quantity that is the mean, when it is a quantity of the problem. */
  meanRef?: string;
};

const power = (base: string, exponent: number) => (exponent === 0 ? "" : exponent === 1 ? base : `${base}^${exponent}`);

const joinFactors = (parts: string[]) => parts.filter(Boolean).join(" × ");

/** C(n, j) as a short product over the smaller side, with its value. */
function coefficientWork(n: number, j: number): { text: string; value: number } {
  const m = Math.min(j, n - j);
  if (m === 0) return { text: "1", value: 1 };
  const top = Array.from({ length: m }, (_, i) => n - i).join(" × ");
  const bottom = Array.from({ length: m }, (_, i) => m - i).join(" × ");
  return { text: m === 1 ? top : `${top} ÷ (${bottom})`, value: choose(n, j) };
}

/** P(X = j) for a binomial count, written without a factor that is one. */
const binomialShow = (n: number, j: number) => `P(X = ${j}) = ${[j === 0 ? "" : `C(${n}, ${j})`, power("p", j), power("(1 − p)", n - j)].filter(Boolean).join(" ")}`;

function binomialDist(f: Frame, setting: BinomialSetting): Dist {
  const n = f.ctx.rng.int(setting.trials[0], setting.trials[1]);
  const p = f.ctx.rng.pick(setting.chances);
  const nQ = quantity("n", "number of trials", n, "item");
  const pQ = quantity("p", "chance on each trial", p, "none");
  const q = written(p);
  const failure = `(1 − ${q})`;
  return {
    family: "binomial",
    percent: (j) => binomialPercent(n, p, j),
    termWork: (j) => joinFactors([choose(n, j) === 1 ? "" : String(choose(n, j)), power(q, j), power(failure, n - j), "100"]),
    termSay: (j) => {
      if (j === 0) return `For none of the ${n} to happen, every one of them must fail, each with chance 1 − p.`;
      const ways = coefficientWork(n, j);
      const count = ways.text === String(ways.value) ? String(ways.value) : `${ways.text} = ${ways.value}`;
      return `There are C(${n}, ${j}) = ${count} ways to pick which ${j} of the ${n} are the ones. Each way has chance p for each of those ${j} and 1 − p for each of the other ${n - j}.`;
    },
    termShow: (j) => binomialShow(n, j),
    termWrongs: (j) => [
      { work: joinFactors([power(q, j), power(failure, n - j), "100"]), why: "That counts one arrangement only. Multiply by C(n, k), the number of ways to choose which ones." },
      { work: joinFactors([choose(n, j) === 1 ? "" : String(choose(n, j)), power(failure, j), power(q, n - j), "100"]), why: "That swaps the two chances: p goes with the ones that happen and 1 − p with the rest." },
    ],
    termEquation: (j) => equation(`the chance of exactly ${j}: C(n, ${j}) p^${j} (1 − p)^(n − ${j})`, [`t${j}`, "n", "p"], (v) => v[`t${j}`] - binomialPercent(v.n, v.p, j)),
    mean: n * p,
    variance: n * p * (1 - p),
    stated: [nQ, pQ],
    prefix: [],
    prefixQuantities: [],
    prefixEquations: [],
    intro: (c, w, world) => setting.intro(c, w, given(nQ, setting.noun(n) ? `${n} ${setting.noun(n)}` : String(n)), given(pQ, shown(p)), world),
    spell: [],
    largest: n,
  };
}

const factorialWork = (j: number) => (j < 2 ? "" : j === 2 ? "2" : `(${Array.from({ length: j - 1 }, (_, i) => j - i).join(" × ")})`);

function poissonWork(lambda: number, j: number): string {
  const lead = joinFactors([`exp(−${written(lambda)})`, power(written(lambda), j)]);
  const bottom = factorialWork(j);
  return `${bottom ? `${lead} ÷ ${bottom}` : lead} × 100`;
}

const poissonFormula = (j: number) => ["e^(−λ)", power("λ", j), j < 2 ? "" : `÷ ${j}!`].filter(Boolean).join(" ");

function poissonDist(f: Frame, setting: PoissonSetting): Dist | null {
  const rng = f.ctx.rng;
  let lambda: number;
  let stated: Quantity[];
  let prefix: Step[] = [];
  let prefixQuantities: Quantity[] = [];
  let prefixEquations: Equation[] = [];
  let spell: Run[] = [];
  let average: Run;
  let meanRef: string;
  let slipRate: number | null = null;

  if (setting.scaling) {
    const { rates, spans, rateUnit, spanUnit, rateText, spanText, perSpan } = setting.scaling;
    const rate = rng.pick(rates);
    const span = rng.pick(spans);
    lambda = Number(((rate * span) / perSpan).toFixed(6));
    if (Math.abs(lambda * 100 - Math.round(lambda * 100)) > 1e-6 || lambda < 0.8 || lambda > 7) return null;
    const rateQ = quantity("rate", "average arrivals per unit of time", rate, rateUnit);
    const spanQ = quantity("span", "length of the spell", span, spanUnit);
    const lambdaQ = quantity("lambda", "average number in the spell", lambda, "none", "between");
    const work = perSpan === 1 ? `${written(rate)} × ${written(span)}` : `${written(rate)} × ${written(span)} ÷ ${perSpan}`;
    prefix = [
      withWrong(
        { say: `The average is for one ${perSpan === 1 ? "minute" : "hour"}, so scale it to the whole spell of ${spanText(span)}.`, show: "λ = rate × length of the spell", work, value: lambda, unit: "none", finds: "lambda" },
        differentWrongs(lambda, [
          perSpan === 1 ? { work: `${written(rate)} ÷ ${written(span)}`, why: "That divides by the length of the spell. A longer spell brings more arrivals, so multiply." } : { work: `${written(rate)} × ${written(span)}`, why: `That mixes hours and minutes: ${written(span)} minutes is ${written(span)} ÷ 60 of an hour.` },
          { work: written(rate), why: "That is the average for one unit of time, not for the whole spell." },
        ]),
      ),
    ];
    prefixQuantities = [lambdaQ];
    prefixEquations = [equation("the average for the spell = the rate × the length of the spell", ["lambda", "rate", "span"], (v) => v.lambda - (perSpan === 1 ? v.rate * v.span : (v.rate * v.span) / perSpan))];
    stated = [rateQ, spanQ];
    average = given(rateQ, rateText(rate));
    spell = ["In a spell of ", given(spanQ, spanText(span)), ", "];
    meanRef = "lambda";
    slipRate = rate;
  } else {
    lambda = rng.int(10, 60) / 10;
    const averageQ = quantity("average", "average number on a dish", lambda, "none");
    stated = [averageQ];
    average = given(averageQ, `${shown(lambda)} ${nounFor(lambda, "colony", "colonies")}`);
    meanRef = "average";
  }
  const sayLambda = shown(lambda);
  const lambdaId = setting.scaling ? "lambda" : "average";
  return {
    family: "poisson",
    percent: (j) => poissonPercent(lambda, j),
    termWork: (j) => poissonWork(lambda, j),
    termSay: (j) => `With an average of ${sayLambda}, the chance of ${j === 0 ? "none" : `exactly ${j}`} is ${poissonFormula(j)}.`,
    termShow: (j) => `P(X = ${j}) = ${poissonFormula(j)}`,
    termWrongs: (j) => [
      ...(j < 2 ? [] : [{ work: `${joinFactors([`exp(−${written(lambda)})`, power(written(lambda), j)])} × 100`, why: `That leaves out the division by ${j}!, which allows for the orderings of the ${j} arrivals.` }]),
      { work: `${j === 0 ? "1" : power(written(lambda), j)}${factorialWork(j) ? ` ÷ ${factorialWork(j)}` : ""} × 100`, why: "That leaves out the factor e^(−λ)." },
      ...(slipRate === null ? [] : [{ work: poissonWork(slipRate, j), why: "That uses the rate for one unit of time as the average. The average must be scaled to the whole spell." }]),
    ],
    termEquation: (j) => equation(`the chance of exactly ${j}: e^(−λ) λ^${j} ÷ ${j}!`, [`t${j}`, lambdaId], (v) => v[`t${j}`] - poissonPercent(v[lambdaId], j)),
    mean: lambda,
    variance: lambda,
    stated,
    prefix,
    prefixQuantities,
    prefixEquations,
    intro: (c, w) => setting.intro(c, w, average),
    spell,
    largest: 99,
    meanRef,
  };
}

/* ---------- Plans for each kind of question ---------- */

type Frame = { ctx: MakeContext; setting: Setting; words: Words };

type Plan = {
  steps: Step[];
  worked: Quantity[];
  asked: Quantity;
  equations: Equation[];
  slips: Mistake[];
  question: Paragraph;
  chart: Diagram;
  unit: UnitId;
  stated: Quantity[];
  hints: string[];
  relation: Draft["relations"];
  idea: string;
};

/** "What" to begin a question, or the spell it is about followed by "what". */
const opening = (dist: Dist): Run[] => (dist.spell.length ? [...dist.spell, "what"] : ["What"]);

const percentOf = (value: number) => quantity("prob", "chance asked for", value, "percent", "asked");

function chartFor(dist: Dist, words: Words, marked: { from: number; to: number; ref: (j: number) => string } | null): Diagram {
  const reach = Math.max(4 * Math.sqrt(dist.variance), 4);
  const first = Math.min(Math.max(0, Math.floor(dist.mean - reach)), marked?.from ?? Infinity);
  const last = Math.max(Math.min(dist.largest, Math.ceil(dist.mean + reach)), Math.min(marked?.to ?? 0, dist.largest));
  const bars = range(first, last).map((j) => {
    const isMarked = marked !== null && j >= marked.from && j <= marked.to;
    return { label: String(j), value: Number(dist.percent(j).toFixed(2)), ...(isMarked ? { shown: "?", missing: true, ref: marked.ref(j) } : {}) };
  });
  return { kind: "chart", x: words.axis, y: "chance (%)", bars, marker: { at: Number(dist.mean.toFixed(2)), label: `mean ${shown(Number(dist.mean.toFixed(2)))}`, ...(dist.meanRef ? { ref: dist.meanRef } : {}) } };
}

const CHANCE_IDEA = "A count of independent yes-or-no trials follows the binomial distribution, and a count of random arrivals at a steady average rate follows the Poisson distribution: in either, add the terms for each count you want.";

function chancePlan(f: Frame, dist: Dist, kind: Kind): Plan | null {
  const rng = f.ctx.rng;
  const prefixCount = dist.prefix.length;
  const direct = prefixCount === 0 && dist.family === "poisson";
  const spare = 4 - prefixCount;
  const mean = Math.round(dist.mean);
  let k: number;
  if (kind === "exact") {
    k = Math.max(2, Math.min(dist.family === "binomial" ? dist.stated[0].value - 2 : 99, mean + rng.int(-2, 2)));
  } else if (kind === "atMost") {
    k = rng.int(1, spare - 2);
  } else {
    k = rng.int(1, spare - 1);
  }
  const kv = k;
  const kQ = quantity(kind === "exact" ? "k" : kind, "the count asked about", k, "item");
  const kRun = given(kQ, String(k));
  const event = f.words.event(kind, kRun, kv);
  const stated = [...dist.stated, kQ];

  if (kind === "exact") {
    const exact = dist.percent(k);
    const probQ = percentOf(exact);
    let steps: Step[];
    let worked: Quantity[];
    let equations: Equation[];
    let slips: Mistake[];
    if (dist.family === "binomial") {
      const n = dist.stated[0].value;
      const ways = coefficientWork(n, k);
      if (Math.min(k, n - k) > 6) return null;
      const coeffStep = withWrong(
        { say: `Count the ways to pick which ${k} of the ${n} are the ones: C(${n}, ${k}), written over the smaller side.`, show: "C(n, k) = n! ÷ (k! (n − k)!)", work: ways.text, value: ways.value, unit: "none", finds: "coeff" },
        differentWrongs(ways.value, [
          { work: `${written(n)} ÷ ${written(k)}`, why: "That divides n by k. The number of ways is a ratio of products, not a single quotient." },
          ...(Math.min(k, n - k) >= 2 ? [{ work: Array.from({ length: Math.min(k, n - k) }, (_, i) => n - i).join(" × "), why: "That counts ordered picks. Divide by the ways to order the chosen ones." }] : []),
        ]),
      );
      const p = dist.stated[1].value;
      const q = written(p);
      const work = joinFactors([String(ways.value), power(q, k), power(`(1 − ${q})`, n - k), "100"]);
      const probStep = withWrong(
        { say: "Multiply the number of ways by the chance of any one way: p for each of the ones that happen and 1 − p for each of the rest.", show: binomialShow(n, k), work, value: exact, unit: "percent", finds: "prob" },
        differentWrongs(evaluate(work), [
          { work: joinFactors([power(q, k), power(`(1 − ${q})`, n - k), "100"]), why: "That counts one arrangement only. Multiply by C(n, k)." },
          { work: joinFactors([String(ways.value), power(`(1 − ${q})`, k), power(q, n - k), "100"]), why: "That swaps the two chances: p goes with the ones that happen and 1 − p with the rest." },
        ]),
      );
      steps = [coeffStep, probStep];
      worked = [quantity("coeff", "ways to choose which ones", ways.value, "none", "between"), probQ];
      equations = [
        equation("the number of ways to choose k of n", ["coeff", "n", "k"], (v) => v.coeff - choose(v.n, v.k)),
        equation("P(X = k) = C(n, k) p^k (1 − p)^(n − k), as a percentage", ["prob", "coeff", "p", "n", "k"], (v) => v.prob - 100 * v.coeff * v.p ** v.k * (1 - v.p) ** (v.n - v.k)),
      ];
      slips = [
        mistake(100 * p ** k * (1 - p) ** (n - k), "That counts one arrangement only. Multiply by C(n, k), the number of ways to choose which ones.", 1),
        mistake(100 * ways.value * (1 - p) ** k * p ** (n - k), "That swaps the two chances: p goes with the ones that happen and 1 − p with the rest.", 1),
        mistake(sum(range(0, k).map((j) => binomialPercent(n, p, j))), `That is the chance of ${k} or fewer, not exactly ${k}.`, 1),
      ];
    } else {
      const lambda = dist.mean;
      const expo = Math.exp(-lambda);
      const exponent = forReader(expo);
      const expoStep = withWrong(
        { say: "Every term shares the factor e^(−λ), so work it out first.", show: "e^(−λ)", work: `exp(−${written(lambda)})`, value: expo, unit: "none", finds: "expo" },
        differentWrongs(expo, [{ work: `exp(${written(lambda)})`, why: "That raises e to a positive power. The factor is e to the minus λ." }]),
      );
      const rest = joinFactors([written(exponent), power(written(lambda), k)]);
      const bottom = factorialWork(k);
      const work = `${bottom ? `${rest} ÷ ${bottom}` : rest} × 100`;
      const probStep = withWrong(
        { say: `Multiply by λ^${k} and divide by ${k}!, then write the chance as a percentage.`, show: `P(X = ${k}) = ${poissonFormula(k)}`, work, value: exact, unit: "percent", finds: "prob" },
        differentWrongs(evaluate(work), [
          ...(k >= 2 ? [{ work: `${joinFactors([written(exponent), power(written(lambda), k)])} × 100`, why: `That leaves out the division by ${k}!, which allows for the orderings of the ${k} arrivals.` }] : []),
          { work: `${power(written(lambda), k)}${bottom ? ` ÷ ${bottom}` : ""} × 100`, why: "That leaves out the factor e^(−λ)." },
        ]),
      );
      steps = [...dist.prefix, expoStep, probStep];
      worked = [...dist.prefixQuantities, quantity("expo", "e to the minus the average", expo, "none", "between"), probQ];
      const lambdaId = direct ? "average" : "lambda";
      equations = [
        ...dist.prefixEquations,
        equation("e^(−λ), the factor every term shares", ["expo", lambdaId], (v) => v.expo - Math.exp(-v[lambdaId])),
        equation("P(X = k) = e^(−λ) λ^k ÷ k!, as a percentage", ["prob", "expo", lambdaId, "k"], (v) => v.prob - (100 * v.expo * v[lambdaId] ** v.k) / factorial(v.k)),
      ];
      const slipWorks = [
        k >= 2 ? mistake((100 * expo * lambda ** k), `That leaves out the division by ${k}!, which allows for the orderings.`, steps.length - 1) : null,
        mistake((100 * lambda ** k) / factorial(k), "That leaves out the factor e^(−λ).", steps.length - 1),
        mistake(sum(range(0, k).map((j) => poissonPercent(lambda, j))), `That is the chance of ${k} or fewer, not exactly ${k}.`, steps.length - 1),
      ];
      slips = slipWorks.filter((m): m is Mistake => m !== null);
    }
    return {
      steps,
      worked,
      asked: probQ,
      equations,
      slips,
      question: para`${opening(dist)} is the ${asked("probability")}, as a percentage, that ${event}?`,
      chart: chartFor(dist, f.words, { from: k, to: k, ref: () => "prob" }),
      unit: "percent",
      stated,
      hints: CHANCE_HINTS.exact,
      relation: CHANCE_RELATIONS.exact,
      idea: CHANCE_IDEA,
    };
  }

  const lowTerms = kind === "atMost" ? range(0, k) : range(0, k - 1);
  const terms = lowTerms.map((j) => ({ j, step: termStepFor(dist, j) }));
  const printed = lowTerms.map((j) => forReader(evaluate(dist.termWork(j))));
  const answer = kind === "atMost" ? sum(lowTerms.map((j) => dist.percent(j))) : 100 - sum(lowTerms.map((j) => dist.percent(j)));
  const probQ = percentOf(answer);
  const closing: Step =
    kind === "atMost"
      ? withWrong(
          { say: "At most k means 0, 1, up to k, so add the chances of each.", show: `P(X ≤ ${k}) = P(0) + … + P(${k})`, work: printed.map(written).join(" + "), value: sum(printed), unit: "percent", finds: "prob" },
          differentWrongs(sum(printed), [{ work: printed.slice(1).map(written).join(" + "), why: "That leaves out the chance of exactly 0, which belongs in 'at most'." }]),
        )
      : withWrong(
          { say: `At least ${k} is everything except 0 up to ${k - 1}, so take their total away from 100%.`, show: `P(X ≥ ${k}) = 100% − (P(0) + … + P(${k - 1}))`, work: `100 − ${printed.map(written).join(" − ")}`, value: 100 - sum(printed), unit: "percent", finds: "prob" },
          differentWrongs(100 - sum(printed), [{ work: printed.map(written).join(" + "), why: `That is the chance of fewer than ${k}, the other side of the question.` }]),
        );
  const termQuantities = lowTerms.map((j) => quantity(`t${j}`, `chance of exactly ${j}`, dist.percent(j), "percent", "between"));
  const equations = [
    ...dist.prefixEquations,
    ...lowTerms.map((j) => dist.termEquation(j)),
    equation(kind === "atMost" ? "the chance of at most k adds the chances of 0 up to k" : "the chance of at least k is 100% less the chances of 0 up to k − 1", ["prob", ...lowTerms.map((j) => `t${j}`)], (v) => (kind === "atMost" ? v.prob - sum(lowTerms.map((j) => v[`t${j}`])) : v.prob - (100 - sum(lowTerms.map((j) => v[`t${j}`]))))),
  ];
  const closingIndex = dist.prefix.length + terms.length;
  const slips: Mistake[] =
    kind === "atMost"
      ? [
          mistake(sum(range(1, k).map((j) => dist.percent(j))), "That leaves out the chance of exactly 0, which belongs in 'at most'.", closingIndex),
          mistake(sum(range(0, k + 1).map((j) => dist.percent(j))), `That adds one term too many: at most ${k} stops at ${k}.`, closingIndex),
          mistake(100 - answer, `That is the chance of more than ${k}, the other side of the question.`, closingIndex),
        ]
      : [
          mistake(100 - sum(range(0, k).map((j) => dist.percent(j))), `That also takes away the chance of exactly ${k}, which should stay in.`, closingIndex),
          mistake(100 - answer, `That is the chance of fewer than ${k}, the other side of the question.`, closingIndex),
          mistake(dist.percent(k), `That is exactly ${k}, but at least ${k} includes every larger count too.`, closingIndex),
        ];
  return {
    steps: [...dist.prefix, ...terms.map((t) => t.step), closing],
    worked: [...dist.prefixQuantities, ...termQuantities, probQ],
    asked: probQ,
    equations,
    slips,
    question: para`${opening(dist)} is the ${asked("probability")}, as a percentage, that ${event}?`,
    chart: kind === "atMost" ? chartFor(dist, f.words, { from: 0, to: k, ref: (j) => `t${j}` }) : chartFor(dist, f.words, { from: k, to: Infinity, ref: () => "prob" }),
    unit: "percent",
    stated,
    hints: kind === "atMost" ? CHANCE_HINTS.atMost : CHANCE_HINTS.atLeast,
    relation: CHANCE_RELATIONS[kind],
    idea: CHANCE_IDEA,
  };
}

function termStepFor(dist: Dist, j: number): Step {
  const work = dist.termWork(j);
  const value = evaluate(work);
  return withWrong({ say: dist.termSay(j), show: dist.termShow(j), work, value, unit: "percent", finds: `t${j}` }, differentWrongs(value, dist.termWrongs(j)));
}

const CHANCE_HINTS = {
  exact: ["Is this a fixed number of independent trials, or arrivals at a steady average rate? That tells you which distribution to use.", "Write the formula for the chance of exactly k, then put in the numbers one piece at a time.", "Give the answer as a percentage: multiply the probability by 100."],
  atMost: ["'At most k' means a count of 0, 1, and so on up to k. Find the chance of each.", "Write the formula for the chance of exactly j, and use it for every j from 0 up to k.", "Add the chances. Give the total as a percentage."],
  atLeast: ["'At least k' has no top end, so it is easier to work out the chance of the counts below k.", "Find the chance of each count from 0 up to k − 1, and add them.", "Take that total away from 100% to get the chance of k or more."],
};

const CHANCE_RELATIONS = {
  exact: relations(
    "Use the formula for the chance of exactly k, then give the answer as a percentage",
    ["Multiply the chance of one trial by the number of trials", "That gives the mean count, not the chance of one particular count."],
    ["Take the chance of one trial to the power k", "That is the chance of one particular arrangement of k, with nothing allowed for the rest or for the other ways to arrange them."],
    ["Divide k by the number of trials", "That is the share of trials in which the event happened, not a probability of the count."],
  ),
  atMost: relations(
    "Add the chances of exactly 0, 1, up to k",
    ["Use the chance of exactly k only", "That leaves out every smaller count that also satisfies 'at most k'."],
    ["Multiply the chances of exactly 0, 1, up to k", "The counts are alternatives, not things that must all happen, so the chances add."],
    ["Take the chance of exactly k from 100%", "That is the chance of any count other than k, which includes counts larger than k."],
  ),
  atLeast: relations(
    "Add the chances of the counts below k and take that total from 100%",
    ["Use the chance of exactly k only", "'At least k' also includes every larger count."],
    ["Add the chances of exactly 0, 1, up to k", "That is the chance of at most k, which is the opposite end of the distribution."],
    ["Multiply the chance of exactly k by the number of trials", "That is not a probability and can pass 100%."],
  ),
};

function spreadPlan(f: Frame, dist: Dist, ask: "sd" | "variance"): Plan | null {
  const sdValue = Math.sqrt(dist.variance);
  const value = ask === "sd" ? sdValue : dist.variance;
  const target = quantity(ask, ask === "sd" ? "standard deviation of the count" : "variance of the count", value, "none", "asked");
  let steps: Step[];
  let worked: Quantity[];
  let equations: Equation[];
  let slips: Mistake[];
  if (dist.family === "binomial") {
    const n = dist.stated[0].value;
    const p = dist.stated[1].value;
    const q = written(p);
    const varianceWork = `${written(n)} × ${q} × (1 − ${q})`;
    const meanWork = `${written(n)} × ${q}`;
    if (ask === "sd") {
      const varianceStep = withWrong(
        { say: "The variance of a binomial count is n p (1 − p).", show: "Var(X) = n p (1 − p)", work: varianceWork, value: dist.variance, unit: "none", finds: "variance" },
        differentWrongs(dist.variance, [
          { work: meanWork, why: "That is the mean n p. The variance also has the factor 1 − p." },
          { work: `${written(n)} × ${q}^2`, why: "That squares p instead of multiplying by 1 − p." },
        ]),
      );
      const printedVar = forReader(evaluate(varianceWork));
      const sdStep = withWrong(
        { say: "The standard deviation is the square root of the variance.", show: "σ = √Var(X)", work: `√${written(printedVar)}`, value: sdValue, unit: "none", finds: "sd" },
        differentWrongs(sdValue, [{ work: written(printedVar), why: "That is the variance. Take its square root to get the standard deviation." }]),
      );
      steps = [varianceStep, sdStep];
      worked = [quantity("variance", "variance of the count", dist.variance, "none", "between"), target];
      equations = [equation("Var(X) = n p (1 − p)", ["variance", "n", "p"], (v) => v.variance - v.n * v.p * (1 - v.p)), equation("σ² = Var(X)", ["sd", "variance"], (v) => v.sd * v.sd - v.variance)];
      slips = [mistake(dist.variance, "That is the variance. Take its square root to get the standard deviation.", 1), mistake(dist.mean, "That is the mean n p, not the spread.", 0), mistake(Math.sqrt(dist.mean), "That is √(n p), which leaves out the factor 1 − p.", 0)];
    } else {
      const meanStep = withWrong(
        { say: "The mean of a binomial count is the number of trials times the chance on each.", show: "μ = n p", work: meanWork, value: dist.mean, unit: "none", finds: "mean" },
        differentWrongs(dist.mean, [{ work: `${written(n)} ÷ ${q}`, why: "That divides by p. The mean is n times p." }]),
      );
      const printedMean = forReader(evaluate(meanWork));
      const varianceStep = withWrong(
        { say: "The variance is the mean times 1 − p.", show: "Var(X) = n p (1 − p)", work: `${written(printedMean)} × (1 − ${q})`, value: dist.variance, unit: "none", finds: "variance" },
        differentWrongs(dist.variance, [{ work: `${written(printedMean)} × ${q}`, why: "That multiplies by p again. The extra factor is 1 − p." }]),
      );
      steps = [meanStep, varianceStep];
      worked = [quantity("mean", "mean of the count", dist.mean, "none", "between"), target];
      equations = [equation("μ = n p", ["mean", "n", "p"], (v) => v.mean - v.n * v.p), equation("Var(X) = μ (1 − p)", ["variance", "mean", "p"], (v) => v.variance - v.mean * (1 - v.p))];
      slips = [mistake(dist.mean, "That is the mean n p. The variance also has the factor 1 − p.", 1), mistake(n * (1 - p), "That is the mean count of the other outcome, n (1 − p), not the variance.", 1), mistake(sdValue, "That is the standard deviation. The variance is its square.", 1)];
    }
  } else {
    const lambdaId = dist.prefix.length ? "lambda" : "average";
    const lambdaText = written(dist.mean);
    const needsVariance = dist.prefix.length === 0;
    const varianceStep: Step[] = needsVariance
      ? [{ say: "For a Poisson count the variance equals the mean.", show: "Var(X) = λ", work: lambdaText, value: dist.mean, unit: "none", finds: "variance" }]
      : [];
    const sdStep = withWrong(
      { say: needsVariance ? "The standard deviation is the square root of the variance." : "For a Poisson count the variance equals the average λ, so the standard deviation is √λ.", show: needsVariance ? "σ = √Var(X)" : "σ = √λ", work: `√${lambdaText}`, value: sdValue, unit: "none", finds: "sd" },
      differentWrongs(sdValue, [{ work: lambdaText, why: "That is the variance. Take its square root to get the standard deviation." }]),
    );
    steps = [...dist.prefix, ...varianceStep, sdStep];
    worked = [...dist.prefixQuantities, ...(needsVariance ? [quantity("variance", "variance of the count", dist.mean, "none", "between")] : []), target];
    equations = [...dist.prefixEquations, ...(needsVariance ? [equation("for a Poisson count the variance equals the mean", ["variance", "average"], (v) => v.variance - v.average)] : []), equation("σ² = λ", ["sd", needsVariance ? "variance" : lambdaId], (v) => v.sd * v.sd - v[needsVariance ? "variance" : lambdaId])];
    slips = [mistake(dist.mean, "That is the variance. Take its square root to get the standard deviation.", steps.length - 1)];
  }
  const meaning = ask === "sd" ? "standard deviation" : "variance";
  return {
    steps,
    worked,
    asked: target,
    equations,
    slips,
    question: para`${opening(dist)} is the ${asked(meaning)} of ${f.words.count}?`,
    chart: chartFor(dist, f.words, null),
    unit: "none",
    stated: dist.stated,
    hints: ["Identify the distribution first: fixed trials with a chance on each, or arrivals at an average rate.", "Look up (or recall) the mean and the variance of that distribution in terms of the numbers you were given.", "The standard deviation is the square root of the variance."],
    relation: relations(
      "Use the variance formula for the distribution, and take its square root for the standard deviation",
      ["Add up the numbers in the story", "The spread of a count comes from the distribution's own formula, not from adding the stated numbers."],
      ["Use the mean as the spread", "The mean says where the count centres, not how far it wanders from there."],
      ["Divide the mean by the number of trials", "That gives the chance on each trial, which is neither the mean nor the spread."],
    ),
    idea: "A count's mean says where it centres and its variance how far it spreads: n p and n p (1 − p) for a binomial count, and λ for both in a Poisson count.",
  };
}

/* ---------- Assembling the draft ---------- */

function attempt(ctx: MakeContext, frame: string): Draft | null {
  const setting = SETTINGS[frame];
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const words = setting.words(ctx.world);
  const f: Frame = { ctx, setting, words };
  const dist = setting.family === "binomial" ? binomialDist(f, setting) : poissonDist(f, setting);
  if (!dist) return null;
  const asks: Ask[] = setting.family === "binomial" ? ["exact", "atMost", "atLeast", "sd", "variance"] : ["exact", "atMost", "atLeast", "sd"];
  const ask = ctx.rng.pick(asks);
  const plan = ask === "sd" || ask === "variance" ? spreadPlan(f, dist, ask) : chancePlan(f, dist, ask);
  if (!plan) return null;
  if (plan.steps.length < 2 || plan.steps.length > 4 || carriesStale(plan.steps)) return null;
  if (plan.unit === "percent" && (plan.asked.value < MIN_CHANCE || plan.asked.value > MAX_CHANCE)) return null;

  const extra = ctx.rng.float() < 0.8 ? quantity(words.distractor.id, words.distractor.label, ctx.rng.pick(words.distractor.values), words.distractor.unit, "distractor") : null;
  if (!printedWorkingHolds(plan.steps, plan.worked)) return null;

  const intro = dist.intro(c, w, ctx.world);
  return {
    story: [intro, ...(extra ? [para`${words.distractor.sentence(extra)}`] : [])],
    question: plan.question,
    quantities: [...plan.stated, ...(extra ? [extra] : []), ...plan.worked],
    asked: plan.asked,
    equations: plan.equations,
    relations: plan.relation,
    steps: plan.steps,
    idea: plan.idea,
    hints: plan.hints,
    mistakes: distinctSlips(plan.asked.value, plan.slips),
    keyWords: words.keyWords,
    answer: numberAnswer(plan.asked.value, plan.unit),
    scene: { groups: [], props: [{ kind: setting.prop, label: words.propLabel }], caption: words.caption, people: c.people },
    diagram: plan.chart,
  };
}

/** Each step's printed arithmetic stays close to the exact quantity it finds, so a student who copies the working lands inside the tolerance. */
function printedWorkingHolds(steps: Step[], quantities: Quantity[]): boolean {
  const byId = new Map(quantities.map((q) => [q.id, q]));
  return steps.every((s) => {
    const target = byId.get(s.finds);
    if (!target) return false;
    return Math.abs(evaluate(s.work) - target.value) <= WORKING_SHARE * Math.abs(target.value) + 1e-9;
  });
}

export const COUNTING_CHANCES: Generator = {
  id: "university.probability.counting",
  level: "university",
  topic: TOPIC,
  title: "Counting chances",
  frames: ["batch", "seeds", "shots", "cars", "tills", "colonies"],
  frameWorlds: Object.fromEntries(Object.entries(SETTINGS).map(([frame, setting]) => [frame, setting.worlds])),
  make: (ctx, frame) => firstGood(120, () => attempt(ctx, frame)),
};
