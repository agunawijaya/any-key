import { withAside } from "../../asides";
import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import { clean } from "../../numbers";
import type { Draft, Generator, MakeContext, Mistake, PropKind, Quantity, Step } from "../../types";
import { unitInfo, type UnitId } from "../../units";
import { article } from "../../words";
import { worldOf, type World } from "../../worlds";
import { sensibleMistakes } from "./sensible-mistakes";

/*
 * Adding and taking away fractions: first with unlike bottom numbers (3/4 cup
 * and 2/3 cup of flour), then with mixed numbers, where wholes carry over or
 * have to be borrowed. Fractions are held as plain numbers (3/4 is 0.75) and
 * written in the story and the working as "3/4" and "2 1/2". The answer form
 * is "fraction": the book reads "17/12", "1 5/12" and "34/24" alike, so a
 * correct answer is never marked down for being unsimplified or improper.
 */

const TOPIC = "fractions-decimals";

/* ---------- Fractions as numbers and as text ---------- */

type Fraction = { n: number; d: number };

type Mixed = { w: number; n: number; d: number };

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

/** A fraction as text, with a proper minus sign when it is below zero. */
const slash = (n: number, d: number) => `${n < 0 ? "−" : ""}${Math.abs(n)}/${d}`;

const valueOf = ({ n, d }: Fraction) => n / d;

const mixedValue = ({ w, n, d }: Mixed) => w + n / d;

const mixedText = ({ w, n, d }: Mixed) => `${w} ${slash(n, d)}`;

/** A fraction in lowest terms. */
function lowest(n: number, d: number): Fraction {
  const g = gcd(Math.abs(n), d) || 1;
  return { n: n / g, d: d / g };
}

/** Whole and part of an improper fraction in lowest terms: 17/12 as 1 5/12. */
function asMixed(n: number, d: number): string {
  const r = lowest(n, d);
  const whole = Math.floor(r.n / r.d);
  const rest = r.n - whole * r.d;
  if (rest === 0) return String(whole);
  return whole === 0 ? slash(rest, r.d) : `${whole} ${slash(rest, r.d)}`;
}

/** A sum as the working reads it: "34/24 = 17/12 = 1 5/12", stopping where nothing changes. */
function simplified(n: number, d: number): string {
  const r = lowest(n, d);
  const steps = [slash(n, d)];
  if (r.d === 1) steps.push(String(r.n));
  else {
    if (r.n !== n) steps.push(slash(r.n, r.d));
    if (r.n > r.d) steps.push(asMixed(r.n, r.d));
  }
  return steps.join(" = ");
}

/** Whether a fraction is already in lowest terms. */
const isLowestTerms = (n: number, d: number) => gcd(n, d) === 1;

/** The measure words a fraction of a unit needs: "3/4 of a metre", "2 1/2 hours". */
const unitWord = (unit: UnitId) => unitInfo(unit);

const fractionOfUnit = (n: number, d: number, unit: UnitId) => `${slash(n, d)} of ${article(unitWord(unit).one)}`;

const mixedOfUnit = (m: Mixed, unit: UnitId) => `${mixedText(m)} ${unitWord(unit).many}`;

const exactFraction = (value: number, unit: UnitId, mixed = false): Draft["answer"] => ({ kind: "number", value, unit, form: "fraction", tolerance: { kind: "exact" }, units: [], ...(mixed ? { mixed } : {}) });

type FractionStyle = "improper" | "mixed";

/** A quantity the book prints as a fraction ("17/12") or a mixed number ("1 5/12"), never a decimal. */
const asFractionQ = (q: Quantity, style: FractionStyle): Quantity => ({ ...q, fraction: style });

/** The same for a worked step's result. */
const asFractionStep = (s: Step, style: FractionStyle): Step => ({ ...s, fraction: style });

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

type Operation = "add" | "take";

const signOf = (op: Operation) => (op === "add" ? "+" : "−");

/* ---------- Adding and taking away with unlike bottom numbers ---------- */

const BOTTOMS = [2, 3, 4, 5, 6, 8, 10, 12];

/** The biggest common bottom number a story asks a reader to find. */
const LARGEST_COMMON = 40;

type Pair = { a: Fraction; b: Fraction; common: number };

/**
 * Two fractions in lowest terms with different bottom numbers. A take-away
 * pair puts the bigger first, so the answer is never below zero.
 */
function unlikePair(ctx: MakeContext, op: Operation): Pair {
  for (let tries = 0; tries < 500; tries++) {
    const da = ctx.rng.pick(BOTTOMS);
    const db = ctx.rng.pick(BOTTOMS);
    const common = lcm(da, db);
    if (da === db || common > LARGEST_COMMON) continue;
    const na = between(ctx.rng, 1, da - 1);
    const nb = between(ctx.rng, 1, db - 1);
    if (!isLowestTerms(na, da) || !isLowestTerms(nb, db)) continue;
    const a = { n: na, d: da };
    const b = { n: nb, d: db };
    if (op === "take" && valueOf(a) <= valueOf(b)) continue;
    if (op === "add" && valueOf(a) + valueOf(b) > 1.75) continue;
    return { a, b, common };
  }
  return { a: { n: 3, d: 4 }, b: { n: 2, d: 3 }, common: 12 };
}

type SumFrame = "flour" | "ribbon" | "pizza" | "fuel" | "juice" | "signpost";

const SUM_OPERATION: Record<SumFrame, Operation> = { flour: "add", ribbon: "add", pizza: "add", fuel: "take", juice: "take", signpost: "take" };

/** What each frame measures: the unit, and what the three quantities are called. */
function sumUnit(ctx: MakeContext, frame: SumFrame): UnitId {
  const imperial = ctx.units === "imperial";
  return { flour: "ratio", ribbon: imperial ? "yd" : "m", pizza: "ratio", fuel: "ratio", juice: imperial ? "pt" : "l", signpost: imperial ? "mi" : "km" }[frame] as UnitId;
}

const SUM_LABELS: Record<SumFrame, [string, string, string]> = {
  flour: ["flour in the first bowl", "flour in the second bowl", "flour altogether"],
  ribbon: ["the first piece of ribbon", "the second piece of ribbon", "ribbon altogether"],
  pizza: ["the part of the first pizza eaten", "the part of the second pizza eaten", "pizza eaten altogether"],
  fuel: ["the fuel at the start", "the fuel at the stop", "the fuel used"],
  juice: ["the juice in the jug", "the juice poured out", "the juice left"],
  signpost: ["the distance on the signpost", "the distance already walked", "the distance still to go"],
};

const SUM_PROP: Record<SumFrame, PropKind> = { flour: "mixing-bowl", ribbon: "tape-measure", pizza: "pizza", fuel: "delivery-van", juice: "juice-jug", signpost: "signpost" };

function sumMistakes(op: Operation, { a, b, common }: Pair, answer: number): Mistake[] {
  const top = op === "add" ? a.n + b.n : a.n - b.n;
  const bottom = op === "add" ? a.d + b.d : a.d - b.d;
  const verb = op === "add" ? "adds" : "takes away";
  const word = op === "add" ? "add" : "take away";
  const bigger = Math.max(a.d, b.d);
  return sensibleMistakes(answer, [
    ...(top > 0 && bottom > 0 ? [mistake(top / bottom, `That ${verb} the tops and the bottoms (${slash(top, bottom)}). The bottom number says how big the pieces are, so it doesn't change when you ${word}.`, 0)] : []),
    mistake(top / common, `You found the common bottom number, ${common}, but the tops stayed as they were. Each top has to be scaled up with its bottom first.`, 1),
    mistake(top / bigger, `That ${verb} the tops over the bigger bottom number (${slash(top, bigger)}) without changing them to match. Pieces of different sizes can't be counted together.`, 0),
  ]);
}

/** The sentence that gives both fractions the common bottom number, leaving alone one that already has it. */
function rewritten(a: Fraction, scaledA: number, b: Fraction, scaledB: number, common: number): string {
  const text = (f: Fraction) => slash(f.n, f.d);
  if (a.d === common) return `${text(a)} already has ${common} on the bottom. Rewrite ${text(b)} as ${slash(scaledB, common)}.`;
  if (b.d === common) return `${text(b)} already has ${common} on the bottom. Rewrite ${text(a)} as ${slash(scaledA, common)}.`;
  return `Rewrite ${text(a)} as ${slash(scaledA, common)} and ${text(b)} as ${slash(scaledB, common)}.`;
}

/** The picture: both fractions redrawn over the common bottom number, the result left as a question. */
const barLabel = (f: Fraction, common: number) => (f.d === common ? slash(f.n, f.d) : `${slash(f.n, f.d)} = ${slash((f.n * common) / f.d, common)}`);

/** What the "?" under the bars stands for: nothing to name when adding, the thing asked about when taking away. */
const TOTAL_LABEL: Record<SumFrame, string> = { flour: "?", ribbon: "?", pizza: "?", fuel: "used = ?", juice: "left = ?", signpost: "still to go = ?" };

/** The pieces of the first bar that the story uses up: what the van burned (start minus stop), or what was poured or walked. */
function takenPieces({ a, b, common }: Pair, frame: SumFrame): number {
  const over = (f: Fraction) => (f.n * common) / f.d;
  return frame === "fuel" ? over(a) - over(b) : over(b);
}

function sumDiagram(pair: Pair, frame: SumFrame): Draft["diagram"] {
  const { a, b, common } = pair;
  const over = (f: Fraction) => (f.n * common) / f.d;
  const total = { label: TOTAL_LABEL[frame], ref: "result" };
  if (SUM_OPERATION[frame] === "take") {
    return {
      kind: "fraction",
      parts: common,
      shaded: over(a),
      bars: [{ parts: common, shaded: over(a), label: barLabel(a, common), ref: "first", taken: takenPieces(pair, frame) }],
      total,
    };
  }
  return {
    kind: "fraction",
    parts: common,
    shaded: over(a),
    bars: [
      { parts: common, shaded: over(a), label: barLabel(a, common), ref: "first" },
      { parts: common, shaded: over(b), label: barLabel(b, common), ref: "second" },
    ],
    total,
  };
}

/** Why the common bottom number is the one it is: one bottom may simply go into the other, else it is the first number both count up to. */
function commonBottomSay(bottomA: number, bottomB: number, common: number): string {
  const big = Math.max(bottomA, bottomB);
  const small = Math.min(bottomA, bottomB);
  if (big === common) return `The bottom numbers are ${bottomA} and ${bottomB}. ${small} goes into ${big} (${big} ÷ ${small} = ${big / small}), so use ${common} as the common bottom number.`;
  return `The bottom numbers are ${bottomA} and ${bottomB}. The smallest number they both go into is ${common} (${bottomA} goes into it ${common / bottomA} times, ${bottomB} goes into it ${common / bottomB} times), so use ${common} as the common bottom number.`;
}

/** The sum that lands on the common bottom number: the smaller bottom times its multiplier when it goes into the bigger, else the bigger times its multiplier. */
function commonBottomWork(bottomA: number, bottomB: number, common: number): string {
  const big = Math.max(bottomA, bottomB);
  const base = big === common ? Math.min(bottomA, bottomB) : big;
  return `${base} × ${common / base}`;
}

function unlikeSum(kit: Kit, frame: SumFrame, pair: Pair): Draft {
  const { ctx, c, w } = kit;
  const { a, b, common } = pair;
  const op = SUM_OPERATION[frame];
  const unit = sumUnit(ctx, frame);
  const [labelA, labelB, labelAnswer] = SUM_LABELS[frame];
  const first = asFractionQ(quantity("first", labelA, valueOf(a), unit), "improper");
  const second = asFractionQ(quantity("second", labelB, valueOf(b), unit), "improper");
  const bottom = quantity("common", "the common bottom number", common, "none", "between");
  const resultTop = op === "add" ? (a.n * common) / a.d + (b.n * common) / b.d : (a.n * common) / a.d - (b.n * common) / b.d;
  const result = resultTop / common;
  const answerQ = asFractionQ(quantity("result", labelAnswer, result, unit, "asked"), "improper");
  const metric = unitWord(unit);
  const text = (f: Fraction) => slash(f.n, f.d);
  const story: Record<SumFrame, ReturnType<typeof para>[]> = {
    flour: [
      para`${c.local.name}, ${c.local.role}, is making dough ${w.at}. The first mixing bowl takes ${given(first, `${text(a)} cup`)} of flour.`,
      para`The second bowl needs ${given(second, `${text(b)} cup`)}, and both go into one big ${key("tub")}.`,
    ],
    ribbon: [
      para`${c.friend.run} is wrapping a present for ${c.local.name}, ${c.local.role}. One piece of ribbon is ${given(first, fractionOfUnit(a.n, a.d, unit))} long.`,
      para`A second piece measures ${given(second, fractionOfUnit(b.n, b.d, unit))}. ${c.friend.They} ${c.friend.does("check")} both with a tape measure and ${key(`${c.friend.does("tie")} them end to end`)}.`,
    ],
    pizza: [
      para`${c.friend.run} and ${c.local.name}, ${c.local.role}, share two pizzas of the same size ${w.at}.`,
      para`${c.friend.run} ${key("eats")} ${given(first, text(a))} of the first pizza and ${given(second, text(b))} of the second.`,
    ],
    fuel: [
      para`A little van leaves ${w.places[0]} with its fuel gauge showing ${given(first, text(a))} of a tank.`,
      para`When the van ${key("stops")} beside ${w.places[2]}, the gauge shows ${given(second, text(b))} of a tank.`,
    ],
    juice: [
      para`A jug of juice on the table ${w.at} holds ${given(first, fractionOfUnit(a.n, a.d, unit))}.`,
      para`${c.local.name}, ${c.local.role}, ${key("pours out")} ${given(second, fractionOfUnit(b.n, b.d, unit))} for the thirsty queue.`,
    ],
    signpost: [
      para`A signpost beside ${w.places[1]} says the village is ${given(first, fractionOfUnit(a.n, a.d, unit))} away.`,
      para`${c.friend.run} has already ${key("walked")} ${given(second, fractionOfUnit(b.n, b.d, unit))} so far.`,
    ],
  };
  const question: Record<SumFrame, ReturnType<typeof para>> = {
    flour: para`How much flour, as a fraction of a cup, is that ${asked("altogether")}?`,
    ribbon: para`How ${asked("long")} is the ribbon now, written as a fraction of ${article(metric.one)}?`,
    pizza: para`How much pizza does ${c.friend.run} eat ${asked("in all")}, as a fraction of one whole pizza?`,
    fuel: para`What fraction of a tank did the van ${asked("use")} on the way?`,
    juice: para`How much juice is ${asked("left")} in the jug, as a fraction of ${article(metric.one)}?`,
    signpost: para`How much ${asked("farther")} does ${c.friend.run} have to walk, as a fraction of ${article(metric.one)}?`,
  };
  const told = withAside(ctx, [first, second, bottom, answerQ], story[frame]);
  const scaledA = (a.n * common) / a.d;
  const scaledB = (b.n * common) / b.d;
  const joined = op === "add" ? "add" : "take away";
  const kind = op === "add" ? "total" : "amount left";
  const wrongRelations: [string, string][] =
    op === "add"
      ? [
          ["total = (top + top) over (bottom + bottom)", "The bottom number is the size of the pieces. Adding it would change the pieces instead of counting them."],
          ["total = top + top over one of the bottoms", "The two fractions have different sized pieces. Make the bottoms match before you add the tops."],
        ]
      : [
          ["left = (top − top) over (bottom − bottom)", "The bottom number is the size of the pieces. Taking it away would change the pieces instead of counting them."],
          ["left = top − top over one of the bottoms", "The two fractions have different sized pieces. Make the bottoms match before you take the tops away."],
        ];
  return {
    story: told.story,
    question: question[frame],
    quantities: told.quantities,
    asked: answerQ,
    equations: [
      equation("common bottom number = smallest number both bottoms go into", ["common"], (v) => v.common - common),
      equation(op === "add" ? "total = first + second" : "left = start − taken away", ["result", "first", "second"], (v) => v.result - (op === "add" ? v.first + v.second : v.first - v.second)),
    ],
    relations: relations(
      op === "add" ? "total = first + second, once both have the same bottom number" : "left = start − taken away, once both have the same bottom number",
      ...wrongRelations,
    ),
    steps: [
      step(
        commonBottomSay(a.d, b.d, common),
        commonBottomWork(a.d, b.d, common),
        common,
        "none",
        "common",
      ),
      asFractionStep(
        step(
          `${rewritten(a, scaledA, b, scaledB, common)} Now ${joined} the tops and keep ${common} on the bottom: ${simplified(resultTop, common)}.`,
          `${slash(scaledA, common)} ${signOf(op)} ${slash(scaledB, common)}`,
          result,
          unit,
          "result",
        ),
        "improper",
      ),
    ],
    idea: `Fractions can only be put together or taken apart when their pieces are the same size, so give them the same bottom number first, then work with the tops. The ${kind} comes out as a fraction.`,
    hints: [
      "Are the pieces of the two fractions the same size? What bottom number could both of them share?",
      `Rewrite each fraction with that bottom number. Multiply the top by whatever you multiplied the bottom by.`,
      op === "add" ? "Now add the tops only. If the top is bigger than the bottom, the answer is more than one whole." : "Now take away the tops only, and keep the common bottom number.",
    ],
    mistakes: sumMistakes(op, pair, result),
    keyWords: ["altogether", "end to end", "eats", "stops", "pours out", "walked"],
    answer: exactFraction(result, unit),
    scene: {
      groups: [],
      props: [{ kind: SUM_PROP[frame], label: text(a) }],
      caption: `${text(a)} and ${text(b)}, to be ${op === "add" ? "added" : "taken apart"}`,
      people: c.people,
    },
    diagram: sumDiagram(pair, frame),
  };
}

const addUnlike: Generator = {
  id: "middle.fractions.add-unlike",
  level: "middle",
  topic: TOPIC,
  title: "Fractions with different bottoms",
  frames: ["flour", "ribbon", "pizza", "fuel", "juice", "signpost"],
  make(ctx, frame) {
    return unlikeSum(kitFor(ctx), frame as SumFrame, unlikePair(ctx, SUM_OPERATION[frame as SumFrame]));
  },
};

/* ---------- Mixed numbers ---------- */

const MIXED_BOTTOMS = [2, 3, 4, 5, 6, 8];

const LARGEST_MIXED_COMMON = 24;

type MixedFrame = "practice" | "plank" | "jug" | "trail" | "scale";

const MIXED_OPERATION: Record<MixedFrame, Operation> = { practice: "add", plank: "take", jug: "take", trail: "add", scale: "add" };

/** The wholes each frame's mixed numbers range over: a plank is longer than a practice session, and two sessions in a day stay under five hours. */
const MIXED_WHOLES: Record<MixedFrame, [number, number]> = { practice: [1, 2], plank: [2, 6], jug: [3, 8], trail: [1, 5], scale: [1, 5] };

function mixedUnit(ctx: MakeContext, frame: MixedFrame): UnitId {
  const imperial = ctx.units === "imperial";
  return { practice: "h", plank: imperial ? "ft" : "m", jug: imperial ? "pt" : "l", trail: imperial ? "mi" : "km", scale: imperial ? "lb" : "kg" }[frame] as UnitId;
}

type MixedPair = { a: Mixed; b: Mixed; common: number; carries: boolean };

/** Whether adding the fractions passes a whole (carry), or taking them away dips below zero (borrow). */
const needsCarry = (op: Operation, a: Mixed, b: Mixed) => (op === "add" ? a.n / a.d + b.n / b.d >= 1 : a.n / a.d < b.n / b.d);

/**
 * Two mixed numbers, most of them with a carry or a borrow, because that is
 * where the slips are. Bottoms differ in most pairs and match in a few, and
 * a take-away never ends at zero or below.
 */
function mixedPair(ctx: MakeContext, frame: MixedFrame): MixedPair {
  const op = MIXED_OPERATION[frame];
  const [fewest, most] = MIXED_WHOLES[frame];
  const wantsCarry = ctx.rng.float() < 0.65;
  const unlike = ctx.rng.float() < 0.85;
  for (let tries = 0; tries < 800; tries++) {
    const da = ctx.rng.pick(MIXED_BOTTOMS);
    const db = unlike ? ctx.rng.pick(MIXED_BOTTOMS) : da;
    if (unlike && da === db) continue;
    const common = lcm(da, db);
    if (common > LARGEST_MIXED_COMMON) continue;
    const a = { w: between(ctx.rng, fewest, most), n: between(ctx.rng, 1, da - 1), d: da };
    const b = { w: between(ctx.rng, fewest, most), n: between(ctx.rng, 1, db - 1), d: db };
    if (!isLowestTerms(a.n, a.d) || !isLowestTerms(b.n, b.d)) continue;
    if (needsCarry(op, a, b) !== wantsCarry) continue;
    const total = op === "add" ? mixedValue(a) + mixedValue(b) : mixedValue(a) - mixedValue(b);
    if (op === "take" && (a.w <= b.w || total < 1)) continue;
    const fractionPart = total - Math.floor(total + 1e-9);
    if (fractionPart < 1e-9 || fractionPart > 1 - 1e-9) continue;
    return { a, b, common, carries: wantsCarry };
  }
  return op === "add"
    ? { a: { w: 2, n: 1, d: 2 }, b: { w: 1, n: 3, d: 4 }, common: 4, carries: true }
    : { a: { w: 3, n: 1, d: 3 }, b: { w: 1, n: 5, d: 6 }, common: 6, carries: true };
}

const MIXED_LABELS: Record<MixedFrame, [string, string, string]> = {
  practice: ["the first practice", "the second practice", "the practice altogether"],
  plank: ["the length of the plank", "the length cut off", "the length left"],
  jug: ["the juice in the jug", "the juice poured out", "the juice left"],
  trail: ["the morning walk", "the afternoon walk", "the distance walked altogether"],
  scale: ["the mass of the sack", "the mass of the extra", "the mass altogether"],
};

const MIXED_PROP: Record<MixedFrame, PropKind> = { practice: "clock-face", plank: "tape-measure", jug: "measuring-jug", trail: "signpost", scale: "kitchen-scale" };

/** The number line: the first amount, then a jump for the wholes and a jump for the fraction, ending at the question mark. */
function mixedLine(op: Operation, a: Mixed, b: Mixed, total: number): Draft["diagram"] {
  const start = mixedValue(a);
  const direction = op === "add" ? 1 : -1;
  const halfway = start + direction * b.w;
  const ends = [start, total, halfway];
  const from = Math.floor(Math.min(...ends));
  const to = Math.ceil(Math.max(...ends));
  const pixels = 440 / (to - from);
  const apart = (x: number, others: number[]) => others.every((o) => Math.abs(o - x) * pixels >= 38);
  const marks: { at: number; label: string; ref?: string }[] = [{ at: start, label: mixedText(a), ref: "first" }];
  if (apart(halfway, [start, total])) marks.push({ at: halfway, label: `${op === "add" ? a.w + b.w : a.w - b.w} ${slash(a.n, a.d)}` });
  marks.push({ at: total, label: "?", ref: "total" });
  for (let whole = from; whole <= to; whole++) if (apart(whole, marks.map((m) => m.at))) marks.push({ at: whole, label: String(whole) });
  return {
    kind: "number-line",
    from,
    to,
    marks,
    jumps: [
      { from: start, to: halfway, label: `${signOf(op)} ${b.w}` },
      { from: halfway, to: total, label: `${signOf(op)} ${slash(b.n, b.d)}` },
    ],
  };
}

function mixedMistakes(op: Operation, { a, b, carries }: MixedPair, answer: number): Mistake[] {
  const fa = a.n / a.d;
  const fb = b.n / b.d;
  const improperSlip = op === "add" ? (a.w + a.n) / a.d + (b.w + b.n) / b.d : (a.w + a.n) / a.d - (b.w + b.n) / b.d;
  const improperWhy = `That turns each mixed number into a fraction by adding the whole to the top (${slash(a.w + a.n, a.d)}). The whole has to be multiplied by the bottom first: ${a.w} × ${a.d} + ${a.n} = ${a.w * a.d + a.n}.`;
  if (op === "add") {
    return sensibleMistakes(answer, [
      ...(carries ? [mistake(answer - 1, "You left out the whole that the fractions make. Together they come to more than 1, so that extra whole is added to the wholes.", 1)] : []),
      mistake(a.w + b.w + (a.n + b.n) / (a.d + b.d), `That adds the tops and the bottoms of the fractions (${slash(a.n + b.n, a.d + b.d)}). Give them the same bottom number and add only the tops.`, 0),
      mistake(improperSlip, improperWhy, 0),
      mistake(a.w + b.w + (a.n + b.n) / a.d, `That adds the tops over the first bottom number. The fractions' pieces are different sizes, so match the bottoms first.`, 0),
    ]);
  }
  return sensibleMistakes(answer, [
    ...(carries ? [mistake(a.w - b.w + (fb - fa), "That takes the smaller fraction from the bigger one, the wrong way round. The first fraction is too small, so borrow a whole from the wholes.", 0)] : []),
    ...(carries ? [mistake(answer + 1, "You borrowed a whole but left the wholes as they were. After borrowing, the wholes go down by one.", 1)] : []),
    mistake(improperSlip, improperWhy, 0),
    mistake(a.w - b.w + (fa + fb), "That adds the two fractions instead of taking one from the other. Only the wholes and the fractions are taken away, never put together.", 0),
    ...(a.d > b.d && a.n > b.n ? [mistake(a.w - b.w + (a.n - b.n) / (a.d - b.d), `That takes the tops and the bottoms away from each other (${slash(a.n - b.n, a.d - b.d)}). Give the fractions the same bottom number and take away only the tops.`, 0)] : []),
  ]);
}

function mixedStory(kit: Kit, frame: MixedFrame, a: Mixed, b: Mixed, unit: UnitId, first: Quantity, second: Quantity) {
  const { c, w } = kit;
  const tell = { first: given(first, mixedOfUnit(a, unit)), second: given(second, mixedOfUnit(b, unit)) };
  const story: Record<MixedFrame, ReturnType<typeof para>[]> = {
    practice: [
      para`${c.friend.run} spends ${tell.first} practising for the big show before lunch ${w.at}.`,
      para`After lunch there is ${tell.second} more, and ${c.local.name}, ${c.local.role}, ${key("keeps count")} of every minute.`,
    ],
    plank: [
      para`${c.local.name}, ${c.local.role}, has a plank ${tell.first} long and ${key("saws off")} a piece ${tell.second} long.`,
      para`${c.local.They} ${c.local.does("mark")} the cut with a tape measure first, because nobody likes a plank that is a bit short.`,
    ],
    jug: [
      para`A big jug ${w.at} holds ${tell.first} of juice.`,
      para`${c.friend.run} ${key("pours out")} ${tell.second} for ${c.local.name}, ${c.local.role}, and the rest stays in the jug.`,
    ],
    trail: [
      para`${c.friend.run} hikes from ${w.places[0]} to a village. A signpost shows ${c.friend.their} first stretch: ${tell.first}.`,
      para`After a rest ${c.friend.they} ${c.friend.does("walk")} another ${tell.second} ${key("further")} along the same trail.`,
    ],
    scale: [
      para`${c.local.name}, ${c.local.role}, puts a sack on a kitchen scale ${w.at}, and it weighs ${tell.first}.`,
      para`Then ${c.friend.run} ${key("adds")} a second parcel that weighs ${tell.second}, and the sack goes back on the scale.`,
    ],
  };
  return story[frame];
}

function mixedNumbers(kit: Kit, frame: MixedFrame, pair: MixedPair): Draft {
  const { ctx, c } = kit;
  const { a, b, common } = pair;
  const op = MIXED_OPERATION[frame];
  const unit = mixedUnit(ctx, frame);
  const [labelA, labelB, labelAnswer] = MIXED_LABELS[frame];
  const first = asFractionQ(quantity("first", labelA, mixedValue(a), unit), "mixed");
  const second = asFractionQ(quantity("second", labelB, mixedValue(b), unit), "mixed");
  const borrows = op === "take" && pair.carries;
  const rawTop = op === "add" ? (a.n * common) / a.d + (b.n * common) / b.d : (a.n * common) / a.d - (b.n * common) / b.d;
  // After borrowing, the fractions are worked out with the borrowed whole already added to the first one, so the result is never below zero.
  const partsTop = borrows ? rawTop + common : rawTop;
  const parts = asFractionQ(quantity("parts", borrows ? "the fractions after borrowing a whole" : "the two fractions together", partsTop / common, unit, "between", true), "improper");
  const totalValue = clean(op === "add" ? mixedValue(a) + mixedValue(b) : mixedValue(a) - mixedValue(b));
  const total = asFractionQ(quantity("total", labelAnswer, totalValue, unit, "asked"), "mixed");
  const word = unitWord(unit);
  const question: Record<MixedFrame, ReturnType<typeof para>> = {
    practice: para`As a mixed number of hours, how long does ${c.friend.run} practise ${asked("altogether")}?`,
    plank: para`How long is the plank that ${asked("is left")}, as a mixed number of ${word.many}?`,
    jug: para`How much juice is ${asked("left")} in the jug, as a mixed number of ${word.many}?`,
    trail: para`How ${asked("far")} has ${c.friend.run} walked in all, as a mixed number of ${word.many}?`,
    scale: para`What does the sack weigh ${asked("now")}, as a mixed number of ${word.many}?`,
  };
  const told = withAside(ctx, [first, second, parts, total], mixedStory(kit, frame, a, b, unit, first, second));
  const scaledA = (a.n * common) / a.d;
  const scaledB = (b.n * common) / b.d;
  const partsWork = borrows ? `${slash(scaledA + common, common)} − ${slash(scaledB, common)}` : `${slash(a.n, a.d)} ${signOf(op)} ${slash(b.n, b.d)}`;
  const partsSay = borrowSay(op, pair, partsTop, scaledA, scaledB);
  const wholesLeft = a.w - (borrows ? 1 : 0);
  const finishWork = op === "add" ? `${a.w + b.w} + ${slash(partsTop, common)}` : `${wholesLeft - b.w} + ${slash(partsTop, common)}`;
  const finishSay =
    op === "add"
      ? `Add the wholes (${a.w} + ${b.w} = ${a.w + b.w}), then the fractions' ${slash(partsTop, common)}: that makes ${mixedAnswer(totalValue, common)}.`
      : `Take the wholes away (${wholesLeft} − ${b.w} = ${wholesLeft - b.w}${borrows ? `, with one whole already borrowed from the ${a.w}` : ""}), then add the fractions' ${slash(partsTop, common)}: that leaves ${mixedAnswer(totalValue, common)}.`;
  return {
    story: told.story,
    question: question[frame],
    quantities: told.quantities,
    asked: total,
    equations: [
      equation(
        op === "add" ? "fractions together = fraction of first + fraction of second" : borrows ? "fractions after borrowing = 1 + fraction of first − fraction of second" : "fractions together = fraction of first − fraction of second",
        ["parts", "first", "second"],
        (v) => v.parts - (op === "add" ? v.first - a.w + (v.second - b.w) : (borrows ? 1 : 0) + v.first - a.w - (v.second - b.w)),
      ),
      equation(op === "add" ? "total = first + second" : "left = first − second", ["total", "first", "second"], (v) => v.total - (op === "add" ? v.first + v.second : v.first - v.second)),
    ],
    relations: relations(
      op === "add" ? "total = first + second, wholes and fractions both counted, carrying any whole the fractions make" : "left = first − second, borrowing a whole when the first fraction is too small",
      ...(op === "add"
        ? ([
            ["total = wholes + wholes, with the fractions just stuck on", "When the fractions come to more than 1, that extra whole has to be counted with the wholes."],
            ["total = (top + top) over (bottom + bottom) for the fractions", "The bottom number is the size of the pieces, so it can't be added."],
          ] as [string, string][])
        : ([
            ["left = wholes − wholes, and the smaller fraction taken from the bigger", "That swaps the fractions round when the first is the smaller one. Borrow a whole instead."],
            ["left = first + second", "Taking away makes less, not more."],
          ] as [string, string][])),
    ),
    steps: [
      asFractionStep(step(partsSay, partsWork, partsTop / common, unit, "parts"), "improper"),
      asFractionStep(step(finishSay, finishWork, totalValue, unit, "total"), "mixed"),
    ],
    idea: `Work with the wholes and the fractions separately, then put them together. ${op === "add" ? "If the fractions pass a whole, carry that whole over to the wholes." : "If the first fraction is too small to take the second from, borrow one whole."}`,
    hints: [
      `What bottom number can both fractions share? Work out the fractions on their own first.`,
      op === "add" ? "If the fractions come to 1 or more, move that whole over and add it to the wholes." : "If the first fraction is smaller than the second, borrow 1 from the whole and add it to the first fraction.",
      "You could also turn both into improper fractions over the same bottom number, and do one sum with the tops.",
    ],
    mistakes: mixedMistakes(op, pair, totalValue),
    keyWords: ["keeps count", "saws off", "pours out", "further", "adds"],
    answer: exactFraction(totalValue, unit, true),
    scene: {
      groups: [],
      props: [{ kind: MIXED_PROP[frame] }],
      caption: `${mixedText(a)} and ${mixedText(b)}`,
      people: c.people,
    },
    diagram: mixedLine(op, a, b, totalValue),
  };
}

/** What step one says: how the two fractions are worked out, borrowing or carrying a whole where the numbers call for it. */
function borrowSay(op: Operation, { a, common, carries }: MixedPair, partsTop: number, scaledA: number, scaledB: number): string {
  const over = (n: number) => slash(n, common);
  if (op === "add") {
    return carries
      ? `Over ${common}, the fractions are ${over(scaledA)} + ${over(scaledB)} = ${over(partsTop)}, which is more than 1 whole: ${asMixed(partsTop, common)}. A whole will carry over.`
      : `Over ${common}, the fractions are ${over(scaledA)} + ${over(scaledB)} = ${over(partsTop)}, which is less than 1 whole, so nothing carries.`;
  }
  if (!carries) return `Over ${common}, the fractions are ${over(scaledA)} − ${over(scaledB)} = ${over(partsTop)}, so nothing needs borrowing.`;
  return `Over ${common}, ${over(scaledA)} is too small to take ${over(scaledB)} from, so borrow 1 whole from the ${a.w}: ${a.w} ${slash(a.n, a.d)} = ${a.w - 1} + ${over(scaledA + common)}. Now ${over(scaledA + common)} − ${over(scaledB)} = ${over(partsTop)}.`;
}

/** A total as a mixed number over the common bottom: 4.25 as "4 1/4". */
function mixedAnswer(value: number, common: number): string {
  return asMixed(Math.round(value * common), common);
}

const mixedAddTake: Generator = {
  id: "middle.fractions.mixed-numbers",
  level: "middle",
  topic: TOPIC,
  title: "Mixed numbers",
  frames: ["practice", "plank", "jug", "trail", "scale"],
  make(ctx, frame) {
    return mixedNumbers(kitFor(ctx), frame as MixedFrame, mixedPair(ctx, frame as MixedFrame));
  },
};

export const FRACTION_ADDING: Generator[] = [addUnlike, mixedAddTake];
