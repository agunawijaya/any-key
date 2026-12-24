import { withAside } from "../../asides";
import { asked, between, castFor, distinctMistakes, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import { clean, fraction as lowestTerms, shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Answer, Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, PropKind, Quantity, Run, Tolerance } from "../../types";
import type { UnitId } from "../../units";
import { worldOf, type World } from "../../worlds";
import { sensibleMistakes } from "./sensible-mistakes";

/*
 * Fractions and decimals, part two: multiplying and dividing fractions (a
 * fraction of a fraction, a fraction of an amount, how many pieces of a
 * fractional size fit in a length), moving between fractions and decimals
 * (including recurring ones, rounded as asked), and ordering fractions and
 * decimals told in different forms. Fractions are written "3/4" and mixed
 * numbers "2 1/2"; every number a step prints has at most two decimals, or
 * three figures below one.
 */

const TOPIC = "fractions-decimals";

const EXACT: Tolerance = { kind: "exact" };

/* ---------- Shared pieces ---------- */

type Frac = { n: number; d: number };

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const written = (f: Frac) => `${f.n}/${f.d}`;

const valueOf = (f: Frac) => f.n / f.d;

/** A proper fraction in lowest terms with one of the given bottoms. */
function properFraction(ctx: MakeContext, denominators: number[]): Frac {
  for (;;) {
    const d = ctx.rng.pick(denominators);
    const n = between(ctx.rng, 1, d - 1);
    if (gcd(n, d) === 1) return { n, d };
  }
}

/** A whole number and a proper fraction as a reader writes them: "2 1/3", "6", "3/4". */
function mixedText(whole: number, part: Frac | null): string {
  if (!part) return String(whole);
  return whole ? `${whole} ${written(part)}` : written(part);
}

/** An improper fraction split into its whole part and a proper fraction in lowest terms, or none if it divides exactly. */
function splitMixed(top: number, bottom: number): { whole: number; part: Frac | null } {
  const g = gcd(top, bottom);
  const n = top / g;
  const d = bottom / g;
  const whole = Math.floor(n / d);
  return { whole, part: n % d === 0 ? null : { n: n % d, d } };
}

/** The top and bottom of a fraction as the story gives them, each a number the walk can point at. */
const overRuns = (top: Quantity, bottom: Quantity): Run[] => [given(top), "/", given(bottom)];

/** A number as a worked step prints it: two decimals, or three figures below one. */
const printed = (n: number) => shown(forReader(n));

/** A quantity the book prints as a fraction ("3/4") or, where the story says so, a mixed number ("2 1/3"). */
const asFraction = (q: Quantity, form: "improper" | "mixed" = "improper"): Quantity => ({ ...q, fraction: form });

const sceneOf = (c: Cast, caption: string, kind: PropKind, label?: string): Draft["scene"] => ({ groups: [], props: [{ kind, label }], caption, people: c.people });

const numberAnswer = (value: number, unit: UnitId, form: Extract<Answer, { kind: "number" }>["form"], tolerance: Tolerance = EXACT, places?: number): Answer => ({
  kind: "number",
  value,
  unit,
  form,
  tolerance,
  units: [],
  ...(places === undefined ? {} : { places }),
});

/* ---------- Multiplying and dividing fractions ---------- */

type Operation = "fraction-of-fraction" | "fraction-of-amount" | "fitting";

const OPERATIONS: Record<string, Operation> = {
  cake: "fraction-of-fraction",
  garden: "fraction-of-fraction",
  paint: "fraction-of-fraction",
  tank: "fraction-of-fraction",
  flour: "fraction-of-amount",
  rope: "fraction-of-amount",
  juice: "fraction-of-amount",
  walk: "fraction-of-amount",
  ribbon: "fitting",
  scoops: "fitting",
  bottles: "fitting",
  shelves: "fitting",
};

const BOTTOMS = [2, 3, 4, 5, 6, 8, 10];

/** Two proper fractions whose product keeps its bottom number under sixty. */
function twoFractions(ctx: MakeContext): [Frac, Frac] {
  for (;;) {
    const first = properFraction(ctx, BOTTOMS);
    const second = properFraction(ctx, BOTTOMS);
    if (first.d * second.d <= 60) return [first, second];
  }
}

function fractionOfFraction(ctx: MakeContext, frame: string): Draft {
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const [first, second] = twoFractions(ctx);
  const top = first.n * second.n;
  const bottom = first.d * second.d;
  const firstQ = asFraction(quantity("first", "the fraction you start with", valueOf(first), "ratio"));
  const secondQ = asFraction(quantity("second", "the fraction taken of it", valueOf(second), "ratio"));
  const result = asFraction(quantity("product", "the fraction of the whole", top / bottom, "ratio", "asked"));
  const tell = {
    cake: () => [
      para`${c.friend.run} opens the cake tin ${w.at} and finds ${given(firstQ, written(first))} of a cake ${key("left")}.`,
      para`${c.friend.They} ${c.friend.does("eat")} ${given(secondQ, written(second))} ${key("of what is left")} before anyone notices.`,
    ],
    garden: () => [
      para`${c.local.name}, ${c.local.role}, has turned ${given(firstQ, written(first))} of the garden ${w.at} into a ${key("vegetable bed")}.`,
      para`${c.friend.run} ${c.friend.does("plant", true)} beans in ${given(secondQ, written(second))} ${key("of the bed")}.`,
    ],
    paint: () => [
      para`A tin of paint ${w.at} is ${given(firstQ, written(first))} ${key("full")}.`,
      para`${c.friend.run} ${c.friend.does("use", true)} ${given(secondQ, written(second))} ${key("of the paint in the tin")} on a fence.`,
    ],
    tank: () => [
      para`The water tank ${w.at} is ${given(firstQ, written(first))} ${key("full")}.`,
      para`${c.local.name}, ${c.local.role}, pumps out ${given(secondQ, written(second))} ${key("of the water in it")}.`,
    ],
  }[frame as "cake"];
  const question = {
    cake: para`What ${asked("fraction of the whole cake")} did ${c.friend.run} eat?`,
    garden: para`What ${asked("fraction of the whole garden")} has beans in it?`,
    paint: para`What ${asked("fraction of a full tin")} did ${c.friend.run} use?`,
    tank: para`What ${asked("fraction of a full tank")} was pumped out?`,
  }[frame as "cake"];
  const firstLabel = { cake: "left", garden: "bed", paint: "full", tank: "full" }[frame as "cake"];
  const prop = { cake: "cake", garden: "garden-bed", paint: "tin-can", tank: "fish-tank" }[frame as "cake"] as PropKind;
  const told = withAside(ctx, [firstQ, secondQ, result], tell());
  const lowest = lowestTerms(top, bottom);
  const simplify = lowest === `${top}/${bottom}` ? "" : `, then simplify ${top}/${bottom} to ${lowest}`;
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: result,
    equations: [equation("fraction of a fraction = first × second", ["product", "first", "second"], (v) => v.product - v.first * v.second)],
    relations: relations(
      "fraction of a fraction = first fraction × second fraction",
      ["fraction of a fraction = first fraction + second fraction", "A part of a part is smaller than either, and adding makes a bigger number."],
      ["fraction of a fraction = first fraction ÷ second fraction", "Dividing asks how many times the second fits into the first. Here we take a part of the first."],
    ),
    steps: [{ ...step(`A fraction of a fraction means multiply: multiply the tops together and the bottoms together${simplify}.`, `${written(first)} × ${written(second)}`, top / bottom, "ratio", "product"), fraction: "improper" }],
    idea: "A fraction of a fraction is a product: multiply the tops, multiply the bottoms, then simplify.",
    hints: ["Which fraction is the whole you are taking a part of? The answer is a part of that part.", "'Of' between two fractions means multiply. What do you do with the tops, and with the bottoms?", "Can the top and bottom of the answer be divided by the same number?"],
    mistakes: sensibleMistakes(top / bottom, [
      mistake((first.n * second.d) / (first.d * second.n), "That cross-multiplies, which divides one fraction by the other. A fraction of a fraction multiplies straight across: top × top over bottom × bottom.", 0),
      mistake((first.n + second.n) / (first.d + second.d), "That adds the tops and adds the bottoms. Multiply them instead.", 0),
      mistake(valueOf(first), "That is the first fraction on its own. The story then takes a part of it, so the answer is smaller.", 0),
      mistake(valueOf(first) + valueOf(second), "That adds the two fractions. A part of a part is smaller than either.", 0),
    ]),
    keyWords: ["left", "full", "of what is left", "of the bed", "of the paint in the tin", "of the water in it", "vegetable bed"],
    answer: numberAnswer(top / bottom, "ratio", "fraction"),
    scene: sceneOf(c, `${written(first)}, then ${written(second)} of that`, prop),
    diagram: {
      kind: "fraction",
      parts: first.d,
      shaded: first.n,
      bars: [
        { parts: first.d, shaded: first.n, label: `${written(first)} ${firstLabel}`, ref: "first" },
        { parts: second.d, shaded: second.n, label: `${written(second)} of that`, ref: "second", of: 0 },
      ],
      total: { label: "? of the whole", ref: "product" },
    },
  };
}

type AmountFrame = { unit: UnitId; prop: PropKind; most: number };

/** The biggest whole amounts a story may use: a flour sack is 25 kg, a rope is a few tens of metres, a drinks dispenser holds about 30 litres, a long day's walk is 30 km. */
const AMOUNT_FRAMES: Record<string, AmountFrame> = {
  flour: { unit: "kg", prop: "kitchen-scale", most: 25 },
  rope: { unit: "m", prop: "tape-measure", most: 48 },
  juice: { unit: "l", prop: "juice-jug", most: 30 },
  walk: { unit: "km", prop: "signpost", most: 30 },
};

/** An amount whose share is a whole number or has no more than two decimals. */
function amountForShare(ctx: MakeContext, f: Frac, most: number): number {
  for (let tries = 0; tries < 200; tries++) {
    const amount = between(ctx.rng, 2, most);
    if ((amount * f.n * 100) % f.d === 0) return amount;
  }
  return f.d * 4;
}

function fractionOfAmount(ctx: MakeContext, frame: string): Draft {
  const { unit, prop, most } = AMOUNT_FRAMES[frame];
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const f = properFraction(ctx, BOTTOMS);
  const total = amountForShare(ctx, f, most);
  const part = clean((total * f.n) / f.d);
  const amountQ = quantity("amount", "the whole amount", total, unit);
  const amountRun = given(amountQ, `${shown(total)} ${unit === "l" ? "litres" : unit}`);
  const fractionQ = asFraction(quantity("fraction", "the fraction taken", valueOf(f), "ratio"));
  const partQ = quantity("part", "the part taken", part, unit, "asked");
  const tell = {
    flour: () => [para`${c.friend.run} weighs out ${amountRun} of flour ${w.at}.`, para`A big batch of dough takes ${given(fractionQ, written(f))} ${key("of")} the flour.`],
    rope: () => [
      para`${c.local.name}, ${c.local.role}, has a rope ${amountRun} long.`,
      para`${c.friend.run} ${c.friend.does("cut", true)} ${given(fractionQ, written(f))} ${key("of it")} off for a washing line.`,
    ],
    juice: () => [para`There are ${amountRun} of juice ${w.at}.`, para`${c.friend.run} ${c.friend.does("pour", true)} ${given(fractionQ, written(f))} ${key("of it")} into cups for a party.`],
    walk: () => [para`${c.friend.run} sets out on a ${amountRun} walk, starting ${w.at}.`, para`Lunch is waiting ${given(fractionQ, written(f))} ${key("of the way")} along.`],
  }[frame as "flour"];
  const question = {
    flour: para`How much flour goes ${asked("into the dough")}?`,
    rope: para`How long is the ${asked("piece that was cut off")}?`,
    juice: para`How much juice ${asked("goes into the cups")}?`,
    walk: para`How far is it ${asked("from the start to lunch")}?`,
  }[frame as "flour"];
  const told = withAside(ctx, [amountQ, fractionQ, partQ], tell());
  const whole = `${shown(total)} ${unit === "l" ? "litres" : unit}`;
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: partQ,
    equations: [equation("part = whole amount × fraction", ["part", "amount", "fraction"], (v) => v.part - v.amount * v.fraction)],
    relations: relations(
      "part = fraction × the whole amount",
      ["part = whole amount ÷ fraction", "Dividing by a fraction makes the number bigger. A part of the amount is smaller than the amount."],
      ["part = whole amount − fraction", "A fraction is a share of the amount, not a number to take away."],
    ),
    steps: [
      step(f.n === 1 ? `Split the amount into ${f.d} equal parts and take one.` : `Split the amount into ${f.d} equal parts and take ${f.n} of them.`, `${written(f)} × ${shown(total)}`, part, unit, "part"),
    ],
    idea: "A fraction of an amount means divide the amount by the bottom, then multiply by the top.",
    hints: ["Is the part you want more or less than the whole amount?", "What does 'of' mean when a fraction sits next to an amount?", "Find one equal part first, then take as many of them as the top says."],
    mistakes: sensibleMistakes(part, [
      mistake(clean((total * f.d) / f.n), "That divides by the fraction, which makes the number bigger. A part of the amount is smaller than the amount.", 0),
      mistake(clean(total / f.d), `That finds one of the ${f.d} equal parts. The story takes ${f.n} of them.`, 0),
      mistake(total * f.n, "That multiplies by the top and forgets to divide by the bottom.", 0),
      mistake(clean(total - part), "That is what is left over after the part. The question asks for the part itself.", 0),
    ]),
    keyWords: ["of", "of it", "of the way"],
    answer: numberAnswer(part, unit, "decimal"),
    scene: sceneOf(c, `${written(f)} of ${whole}`, prop, whole),
    diagram: {
      kind: "fraction",
      parts: f.d,
      shaded: f.n,
      bars: [{ parts: f.d, shaded: f.n, label: `${written(f)} of ${whole}`, ref: "fraction" }],
      total: { label: `? ${unit}`, ref: "part" },
    },
  };
}

type FitFrame = { unit: UnitId; words: [one: string, many: string]; prop: PropKind };

const FIT_FRAMES: Record<string, FitFrame> = {
  ribbon: { unit: "m", words: ["m", "m"], prop: "tape-measure" },
  scoops: { unit: "none", words: ["cup", "cups"], prop: "recipe-card" },
  bottles: { unit: "l", words: ["litre", "litres"], prop: "juice-jug" },
  shelves: { unit: "m", words: ["m", "m"], prop: "cupboard" },
};

/** Sizes of piece, bottom numbers chosen so the lengths they measure are easy to say. */
const PIECES: Frac[] = [
  { n: 1, d: 2 },
  { n: 1, d: 3 },
  { n: 1, d: 4 },
  { n: 2, d: 3 },
  { n: 3, d: 4 },
  { n: 1, d: 5 },
  { n: 2, d: 5 },
  { n: 3, d: 5 },
  { n: 1, d: 6 },
  { n: 5, d: 6 },
  { n: 1, d: 8 },
  { n: 3, d: 8 },
  { n: 5, d: 8 },
  { n: 3, d: 10 },
];

/**
 * Piece sizes a real object has: kitchen scoops come in eighths, quarters, thirds, halves and
 * three-quarters of a cup; a shelf is at least a quarter of a metre long; a bow or a bottle can be small.
 */
const realPiece: Record<string, (f: Frac) => boolean> = {
  ribbon: () => true,
  scoops: (f) => [[1, 8], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4]].some(([n, d]) => f.n === n && f.d === d),
  bottles: () => true,
  shelves: (f) => valueOf(f) >= 0.25,
};

function fittingPieces(ctx: MakeContext, frame: string): Draft {
  const { unit, words, prop } = FIT_FRAMES[frame];
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const piece = ctx.rng.pick(PIECES.filter(realPiece[frame as "ribbon"]));
  const pieces = between(ctx.rng, 3, 14);
  const amount = splitMixed(pieces * piece.n, piece.d);
  const length = (pieces * piece.n) / piece.d;
  const lengthText = mixedText(amount.whole, amount.part);
  const amountText = `${lengthText} ${length > 1 ? words[1] : words[0]}`;
  const pieceText = `${written(piece)} ${words[0]}`;
  const scooping = frame === "scoops";
  const amountQ = asFraction(quantity("amount", scooping ? "the flour to scoop" : "the whole length", length, unit), "mixed");
  const pieceQ = asFraction(quantity("piece", scooping ? "the size of the scoop" : "the size of one piece", valueOf(piece), unit));
  const countQ = quantity("count", "how many fit", pieces, "item", "asked");
  const tell = {
    ribbon: () => [para`${c.friend.run} has ${given(amountQ, amountText)} of ribbon ${w.at}.`, para`Each bow needs ${given(pieceQ, pieceText)} ${key("of ribbon")}.`],
    scoops: () => [
      para`${c.local.name}, ${c.local.role}, measures ${given(amountQ, amountText)} of flour ${w.at}, following a recipe.`,
      para`The only scoop in the drawer holds ${given(pieceQ, pieceText)}.`,
    ],
    bottles: () => [
      para`${c.local.name}, ${c.local.role}, has ${given(amountQ, amountText)} of juice ${w.at}.`,
      para`${c.local.They} ${c.local.does("fill")} small bottles that each hold ${given(pieceQ, pieceText)}.`,
    ],
    shelves: () => [
      para`${c.friend.run} is building a cupboard ${w.at} from a plank ${given(amountQ, amountText)} long.`,
      para`Each shelf needs a piece ${given(pieceQ, pieceText)} long.`,
    ],
  }[frame as "ribbon"];
  const question = {
    ribbon: para`How many ${asked("bows")} can ${c.friend.run} ${key("make")}?`,
    scoops: para`How many ${asked("scoops")} does it take to ${key("empty")} the flour?`,
    bottles: para`How many ${asked("bottles")} can be ${key("filled")} completely?`,
    shelves: para`How many ${asked("shelves")} can be cut ${key("from the plank")}?`,
  }[frame as "ribbon"];
  const told = withAside(ctx, [amountQ, pieceQ, countQ], tell());
  const improper = amount.part ? { n: amount.whole * amount.part.d + amount.part.n, d: amount.part.d } : { n: amount.whole, d: 1 };
  const dividend = amount.part ? `(${written(improper)})` : shown(amount.whole);
  const turnOver = amount.part ? `Write ${lengthText} as ${written(improper)}. ` : "";
  const flipped = (piece.n * improper.d) / (piece.d * improper.n);
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: countQ,
    equations: [equation("whole amount = number of pieces × size of one piece", ["amount", "count", "piece"], (v) => v.amount - v.count * v.piece)],
    relations: relations(
      "number of pieces = whole amount ÷ size of one piece",
      ["number of pieces = whole amount × size of one piece", "Multiplying finds a part of the amount. The question asks how many times the piece fits into it."],
      ["number of pieces = size of one piece ÷ whole amount", "That divides the small number by the big one, so it comes out less than 1."],
    ),
    steps: [
      step(`${turnOver}Dividing by ${written(piece)} means turning it over and multiplying by ${piece.n === 1 ? piece.d : `${piece.d}/${piece.n}`}.`, `${dividend} ÷ (${written(piece)})`, pieces, "item", "count"),
    ],
    idea: "To see how many pieces fit, divide the whole by the size of one piece. Dividing by a fraction means turning it over and multiplying.",
    hints: ["Does the question ask for a part of the amount, or how many times a piece fits into it?", "Fitting pieces into a whole is a division. What is divided by what?", "To divide by a fraction, turn it upside down and multiply."],
    mistakes: sensibleMistakes(pieces, [
      mistake(clean(length * valueOf(piece)), "That multiplies. How many pieces fit is a division: how many times does the piece go into the whole?", 0),
      mistake(clean(flipped), "That turns the whole amount over instead of the piece, so the division is the wrong way round.", 0),
      mistake(clean(length - valueOf(piece)), "That takes away one piece. To find how many fit, divide the whole by the piece.", 0),
      mistake(clean(length / piece.n), "That divides by the top number only. The bottom number says each piece is smaller than a whole, so more of them fit.", 0),
      mistake(clean(length * piece.d), `That turns the piece over but multiplies by ${piece.d} and forgets to divide by ${piece.n}.`, 0),
      mistake(clean(length / piece.d), `That divides by the bottom number only. Dividing by ${written(piece)} also means multiplying by ${piece.d}.`, 0),
    ]),
    keyWords: ["of ribbon", "recipe", "make", "empty", "filled", "from the plank"],
    answer: numberAnswer(pieces, "item", "decimal"),
    scene: sceneOf(c, `${amountText}, pieces of ${pieceText}`, prop, amountText),
    diagram: fittingBar(length, piece, amountText, pieceText),
  };
}

/** The whole length with one piece marked off and the rest asking how many more; true to scale. */
function fittingBar(length: number, piece: Frac, amountText: string, pieceText: string): Diagram {
  return {
    kind: "bar",
    parts: [
      { value: valueOf(piece), label: pieceText, ref: "piece" },
      { value: length - valueOf(piece), label: "", ref: "count" },
    ],
    whole: { value: length, label: `${amountText}: how many ${pieceText}? = ?`, ref: "amount" },
  };
}

const multiplyDivide: Generator = {
  id: "middle.fractions.multiply-divide",
  level: "middle",
  topic: TOPIC,
  title: "Fractions of fractions, and how many fit",
  frames: Object.keys(OPERATIONS),
  make(ctx, frame) {
    const operation = OPERATIONS[frame];
    if (operation === "fraction-of-fraction") return fractionOfFraction(ctx, frame);
    return operation === "fraction-of-amount" ? fractionOfAmount(ctx, frame) : fittingPieces(ctx, frame);
  },
};

/* ---------- Fractions to decimals and back ---------- */

type Conversion = "to-decimal" | "mixed-to-decimal" | "to-fraction" | "recurring";

const CONVERSIONS: Record<string, Conversion> = {
  fuel: "to-decimal",
  torch: "to-decimal",
  pool: "to-decimal",
  race: "mixed-to-decimal",
  plank: "mixed-to-decimal",
  field: "to-fraction",
  recipe: "to-fraction",
  share: "recurring",
  lap: "recurring",
};

/** Bottoms whose decimals stop within three places. */
const TERMINATING = [2, 4, 5, 8, 10, 20, 25];

/** Bottoms whose decimals run on for ever. */
const RECURRING = [3, 6, 7, 9, 11, 12];

/** A reading line from one whole number to the next (or 0 to 1), with the value asked and a halfway mark where there is room. */
function conversionLine(value: number, from: number, label: string, ref: string): Diagram {
  const marks: { at: number; label: string; ref?: string }[] = [{ at: value, label, ref }];
  const room = (at: number, share: number) => Math.abs(value - at) > share;
  if (room(from, 0.14)) marks.push({ at: from, label: String(from) });
  if (room(from + 1, 0.14)) marks.push({ at: from + 1, label: String(from + 1) });
  if (room(from + 0.5, 0.22)) marks.push({ at: from + 0.5, label: `${mixedText(from, { n: 1, d: 2 })} = ${shown(from + 0.5)}` });
  return { kind: "number-line", from, to: from + 1, marks, jumps: [] };
}

/** The first three digits after the point of a recurring decimal, cut off (not rounded) and followed by dots. */
const runningOn = (value: number) => `${(Math.floor(value * 1000) / 1000).toFixed(3).replace(/0$/, "")}…`;

function toDecimal(ctx: MakeContext, frame: string): Draft {
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const f = properFraction(ctx, TERMINATING);
  const value = valueOf(f);
  const topQ = quantity("top", "the top of the fraction", f.n, "none");
  const bottomQ = quantity("bottom", "the bottom of the fraction", f.d, "none");
  const result = quantity("decimal", "the fraction as a decimal", value, "ratio", "asked");
  const fr = overRuns(topQ, bottomQ);
  const tell = {
    fuel: () => [para`${c.friend.run} checks the ${key("fuel gauge")} of the car ${w.at}.`, para`It points at ${fr} of a tank.`],
    torch: () => [para`${c.local.name}, ${c.local.role}, checks the battery of a torch ${w.at}.`, para`The torch says it is ${fr} ${key("full")}.`],
    pool: () => [para`The paddling pool ${w.at} has been filling all morning.`, para`${c.friend.run} marks it ${fr} ${key("full")}.`],
  }[frame as "fuel"];
  const question = {
    fuel: para`What is that ${asked("as a decimal")}?`,
    torch: para`How full is the battery, ${asked("written as a decimal")}?`,
    pool: para`What ${asked("decimal")} of the pool is full?`,
  }[frame as "fuel"];
  const prop = { fuel: "car", torch: "battery-circuit", pool: "paddling-pool" }[frame as "fuel"] as PropKind;
  const told = withAside(ctx, [topQ, bottomQ, result], tell());
  const joined = Number(`0.${f.n}${f.d}`);
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: result,
    equations: [equation("decimal × bottom = top", ["decimal", "bottom", "top"], (v) => v.decimal * v.bottom - v.top)],
    relations: relations(
      "decimal = top ÷ bottom",
      ["decimal = bottom ÷ top", "That turns the fraction upside down, and comes out bigger than 1 for a fraction of a whole."],
      ["decimal = the top, then a point, then the bottom", "A fraction is a division, not two numbers either side of a decimal point."],
    ),
    steps: [step("A fraction is a division: divide the top by the bottom.", `${f.n} ÷ ${f.d}`, value, "ratio", "decimal")],
    idea: "A fraction is a division in disguise: the top divided by the bottom is the decimal.",
    hints: ["What does the bar in a fraction mean, if you read it as an operation?", "Divide the top by the bottom. If it does not divide evenly, carry on past the point.", "Check: a fraction of a whole is below 1, so the decimal starts with 0."],
    mistakes: sensibleMistakes(value, [
      mistake(joined, "That writes the top and the bottom either side of a point. A fraction is a division: top ÷ bottom.", 0),
      mistake(f.d / f.n, "That divides the bottom by the top, the wrong way round.", 0),
      mistake(clean(value / 10), "That puts the decimal point one place too far left.", 0),
      mistake(clean(value * 100), "That is the percent. As a decimal it is a hundredth of that.", 0),
    ]),
    keyWords: ["fuel gauge", "full", "decimal"],
    answer: numberAnswer(value, "ratio", "decimal"),
    scene: sceneOf(c, `${written(f)}`, prop, written(f)),
    diagram: conversionLine(value, 0, `${written(f)} = ?`, "decimal"),
  };
}

type MixedFrame = { unit: UnitId; words: string; prop: PropKind };

const MIXED_FRAMES: Record<string, MixedFrame> = {
  race: { unit: "min", words: "minutes", prop: "scoreboard" },
  plank: { unit: "m", words: "metres", prop: "tape-measure" },
};

function mixedToDecimal(ctx: MakeContext, frame: string): Draft {
  const { unit, words, prop } = MIXED_FRAMES[frame];
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const f = properFraction(ctx, [2, 4, 5, 10, 20, 25]);
  const wholes = between(ctx.rng, 1, 5);
  const part = valueOf(f);
  const value = clean(wholes + part);
  const wholeQ = quantity("whole", "the whole number", wholes, unit);
  const topQ = quantity("top", "the top of the fraction", f.n, "none");
  const bottomQ = quantity("bottom", "the bottom of the fraction", f.d, "none");
  const partQ = quantity("part", "the fraction part as a decimal", part, "ratio", "between");
  const result = quantity("decimal", "the whole time or length as a decimal", value, unit, "asked");
  const mixed = [given(wholeQ, String(wholes)), " ", ...overRuns(topQ, bottomQ)];
  const tell = {
    race: () => [para`${c.friend.run} runs the ${key("race")} ${w.at} in ${mixed} ${words}.`, para`The scoreboard can only show decimals.`],
    plank: () => [para`${c.local.name}, ${c.local.role}, ${key("measures")} a plank at ${mixed} ${words}.`, para`The order form wants every length written as a decimal.`],
  }[frame as "race"];
  const question = {
    race: para`What time, in ${asked("decimal minutes")}, should the scoreboard show?`,
    plank: para`What length goes on the form, in ${asked("decimal metres")}?`,
  }[frame as "race"];
  const told = withAside(ctx, [wholeQ, topQ, bottomQ, partQ, result], tell());
  const text = mixedText(wholes, f);
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: result,
    equations: [
      equation("fraction part × bottom = top", ["part", "bottom", "top"], (v) => v.part * v.bottom - v.top),
      equation("decimal = whole number + fraction part", ["decimal", "whole", "part"], (v) => v.decimal - v.whole - v.part),
    ],
    relations: relations(
      "decimal = whole number + top ÷ bottom",
      ["decimal = whole number + bottom ÷ top", "That turns the fraction part upside down. The top goes over the bottom."],
      ["decimal = (whole number + top) ÷ bottom", "Only the fraction part is divided. The whole number is added afterwards."],
    ),
    steps: [
      step(`Turn the fraction part, ${written(f)}, into a decimal.`, `${f.n} ÷ ${f.d}`, part, "ratio", "part"),
      step("Add the whole number back on.", `${wholes} + ${printed(part)}`, value, unit, "decimal"),
    ],
    idea: "A mixed number is a whole number plus a fraction: change the fraction to a decimal and add the whole number back.",
    hints: ["The whole number stays as it is. Which part has to change?", "Divide the top of the fraction by its bottom to get the decimal part.", "Put the whole number in front of that decimal part."],
    mistakes: sensibleMistakes(value, [
      mistake(Number(`${wholes}.${f.n}${f.d}`), "That writes the top and the bottom after the point. The fraction part is top ÷ bottom.", 0),
      mistake(part, "That is only the fraction part. The whole number is still to be added.", 1),
      mistake(clean(wholes + f.d / f.n), "That turns the fraction part upside down: it should be top ÷ bottom.", 0),
      mistake(clean((wholes + f.n) / f.d), "That adds the whole number to the top before dividing. Only the fraction part is divided.", 0),
    ]),
    keyWords: ["race", "measures", "decimals", "decimal"],
    answer: numberAnswer(value, unit, "decimal"),
    scene: sceneOf(c, `${text} ${words}`, prop, `${text} ${unit === "min" ? "min" : "m"}`),
    diagram: conversionLine(value, wholes, `${text} = ?`, "decimal"),
  };
}

/** The decimals a story may state: tenths, hundredths, and the eighths that run to three places. */
function decimalFor(ctx: MakeContext): { value: number; places: 1 | 2 | 3 } {
  const roll = ctx.rng.float();
  if (roll < 0.15) return { value: between(ctx.rng, 1, 9) / 10, places: 1 };
  if (roll < 0.85) return { value: between(ctx.rng, 3, 97) / 100, places: 2 };
  return { value: ctx.rng.pick([0.125, 0.375, 0.625, 0.875]), places: 3 };
}

function toFraction(ctx: MakeContext, frame: string): Draft {
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const { value, places } = decimalFor(ctx);
  const scale = 10 ** places;
  const parts = Math.round(value * scale);
  const lowest = lowestTerms(parts, scale);
  const decimalQ = quantity("decimal", "the decimal", value, "ratio");
  const partsQ = quantity("parts", `the number of ${places === 1 ? "tenths" : places === 2 ? "hundredths" : "thousandths"}`, parts, "none", "between");
  const result = asFraction(quantity("fraction", "the decimal as a fraction", value, "ratio", "asked"));
  const tell = {
    field: () => [para`${c.local.name}, ${c.local.role}, has sown ${given(decimalQ, shown(value))} of the field ${w.at} with wheat.`, para`The rest is still waiting for the weather.`],
    recipe: () => [para`A ${key("recipe")} ${w.at} says to use ${given(decimalQ, shown(value))} of a tin of beans.`, para`The measuring jug at hand is marked only in fractions.`],
  }[frame as "field"];
  const question = {
    field: para`What ${asked("fraction")} of the field is that, in lowest terms?`,
    recipe: para`Written ${asked("as a fraction")} in lowest terms, how much of the tin is that?`,
  }[frame as "field"];
  const prop = { field: "field-paths", recipe: "recipe-card" }[frame as "field"] as PropKind;
  const told = withAside(ctx, [decimalQ, partsQ, result], tell());
  const unit = places === 1 ? "tenths" : places === 2 ? "hundredths" : "thousandths";
  const tens = Math.floor(parts / 10);
  const ones = parts % 10;
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: result,
    equations: [
      equation(`${unit} = decimal × ${scale}`, ["parts", "decimal"], (v) => v.parts - v.decimal * scale),
      equation(`fraction × ${scale} = ${unit}`, ["fraction", "parts"], (v) => v.fraction * scale - v.parts),
    ],
    relations: relations(
      `fraction = the digits over ${scale}, then simplified`,
      [`fraction = the digits over ${scale / 10 || 1}`, "The last digit sits in a smaller place than that: count the places after the point."],
      ["fraction = 1 over the digits", "The digits are the top of the fraction. The place they reach gives the bottom."],
    ),
    steps: [
      step(`The last digit is in the ${unit.replace(/s$/, "")} place, so the decimal is a number of ${unit}.`, `${shown(value)} × ${scale}`, parts, "none", "parts"),
      { ...step(lowest === `${parts}/${scale}` ? `So the decimal is ${parts}/${scale}, already in lowest terms.` : `So the decimal is ${parts}/${scale}, which is ${lowest} in lowest terms.`, `${parts} ÷ ${scale}`, value, "ratio", "fraction"), fraction: "improper" as const },
    ],
    idea: "A decimal is a number of tenths, hundredths or thousandths: write the digits over 10, 100 or 1000, then simplify.",
    hints: ["Count the digits after the decimal point. What place does the last one sit in?", `Write the digits as the top, with ${scale} as the bottom.`, "Then divide the top and bottom by any number they share."],
    mistakes: sensibleMistakes(value, [
      ...(places > 1 ? [mistake(parts / (scale / 10), `That puts the digits over ${scale / 10}, one zero too few for ${places} decimal places.`, 0)] : []),
      mistake(parts / (scale * 10), `That puts the digits over ${scale * 10}, one zero too many for ${places} decimal place${places === 1 ? "" : "s"}.`, 0),
      ...(places === 2 && tens > 0 && ones > 0 ? [mistake(tens / ones, "That uses the two digits as the top and the bottom. The place the digits sit in gives the bottom.", 0)] : []),
      mistake(1 / parts, "That puts 1 over the digits. The digits make the top, and the place gives the bottom.", 0),
    ]),
    keyWords: ["recipe", "field", "fraction"],
    answer: numberAnswer(value, "ratio", "fraction"),
    scene: sceneOf(c, `${shown(value)} of it`, prop, shown(value)),
    diagram: conversionLine(value, 0, `${shown(value)} = ?`, "fraction"),
  };
}

/** Wrong answers only count if the book would mark them wrong: outside the half-hundredth accepted around the right one. */
const outsideRounding = (answer: number, list: Mistake[]) => list.filter((m) => Math.abs(m.value - answer) > 0.0051);

function recurring(ctx: MakeContext, frame: string): Draft {
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const f = properFraction(ctx, RECURRING);
  const value = valueOf(f);
  const rounded = Number(value.toFixed(2));
  const topQ = quantity("top", frame === "share" ? "slices eaten" : "laps run", f.n, "none");
  const bottomQ = quantity("bottom", frame === "share" ? "slices in the pizza" : "laps in the run", f.d, "none");
  const result = quantity("decimal", "the share as a decimal", value, "ratio", "asked");
  const tell = {
    share: () => [
      para`${c.friend.run} ${c.friend.does("cut", true)} a pizza into ${given(bottomQ)} equal slices ${w.at}.`,
      para`${c.friend.They} ${c.friend.does("eat")} ${given(topQ)} of them.`,
    ],
    lap: () => [
      para`${c.local.name}, ${c.local.role}, marks out ${given(bottomQ)} laps of the running track ${w.at}.`,
      para`${c.friend.run} has finished ${given(topQ)} of them so far.`,
    ],
  }[frame as "share"];
  const question = {
    share: para`As a decimal, to ${asked("2 decimal places")}, how much of the pizza was eaten?`,
    lap: para`As a decimal, to ${asked("2 decimal places")}, how much of the run is done?`,
  }[frame as "share"];
  const prop = { share: "pizza", lap: "running-track" }[frame as "share"] as PropKind;
  const told = withAside(ctx, [topQ, bottomQ, result], tell());
  const oneDecimal = Number(value.toFixed(1));
  const cutOff = Math.floor(value * 100) / 100;
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: result,
    equations: [equation("decimal × bottom = top", ["decimal", "bottom", "top"], (v) => v.decimal * v.bottom - v.top)],
    relations: relations(
      "decimal = top ÷ bottom, rounded to 2 places",
      ["decimal = top ÷ bottom, cut off after one place", "Two decimal places means two digits after the point."],
      ["decimal = bottom ÷ top", "That turns the share upside down, and comes out bigger than 1."],
    ),
    steps: [
      step(`Divide the top by the bottom. It never stops: ${runningOn(value)} To 2 decimal places that is ${shown(rounded)}.`, `${f.n} ÷ ${f.d}`, value, "ratio", "decimal"),
    ],
    idea: "Some fractions never stop as decimals. Divide, then round to the places asked, looking at the digit after the last one you keep.",
    hints: ["A fraction is a division. Which number is divided by which?", "The decimal goes on and on. How many digits do you keep?", "Look at the third digit after the point to decide whether the second one goes up."],
    mistakes: sensibleMistakes(
      rounded,
      outsideRounding(value, [
        mistake(oneDecimal, "That stops after one decimal place. The question asks for two.", 0),
        mistake(cutOff, "That cuts the digits off instead of rounding. The next digit is 5 or more, so the last place goes up by one.", 0),
        mistake(f.d / f.n, "That divides the bottom by the top, the wrong way round.", 0),
        mistake(Number(`0.${f.n}${f.d}`), "That writes the top and the bottom either side of a point. A fraction is a division: top ÷ bottom.", 0),
      ]),
      2,
    ),
    keyWords: ["decimal", "2 decimal places", "equal slices", "laps"],
    answer: numberAnswer(value, "ratio", "decimal", { kind: "absolute", within: 0.005 }, 2),
    scene: sceneOf(c, `${written(f)}`, prop, written(f)),
    diagram: conversionLine(value, 0, `${written(f)} = ?`, "decimal"),
  };
}

const decimals: Generator = {
  id: "middle.fractions.decimals",
  level: "middle",
  topic: TOPIC,
  title: "Fractions and decimals, both ways",
  frames: Object.keys(CONVERSIONS),
  make(ctx, frame) {
    switch (CONVERSIONS[frame]) {
      case "to-decimal":
        return toDecimal(ctx, frame);
      case "mixed-to-decimal":
        return mixedToDecimal(ctx, frame);
      case "to-fraction":
        return toFraction(ctx, frame);
      default:
        return recurring(ctx, frame);
    }
  },
};

/* ---------- Ordering fractions and decimals ---------- */

type Extreme = "largest" | "smallest" | "gap";

type Form = "fraction" | "mixed" | "decimal";

/** One of the three values a story compares, in the form the story writes it. */
type Item = { form: Form; value: number; top?: number; bottom?: number };

const NEAR_TIES_TERMINATING = [2, 4, 5, 8, 10, 20];

const ANY_BOTTOM = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

/** Decimals as a story writes them below the whole part: tenths, hundredths, or (below one) eighths. */
function decimalPart(ctx: MakeContext, whole: number): number {
  const roll = ctx.rng.float();
  if (roll < 0.35) return between(ctx.rng, 1, 9) / 10;
  if (roll < 0.85 || whole > 0) return between(ctx.rng, 6, 94) / 100;
  return ctx.rng.pick([0.125, 0.375, 0.625, 0.875]);
}

function itemFor(ctx: MakeContext, form: Form, whole: number, bottoms: number[]): Item {
  if (form === "decimal") return { form, value: clean(whole + decimalPart(ctx, whole)) };
  const f = properFraction(ctx, bottoms);
  return { form, value: clean(whole + valueOf(f)), top: f.n, bottom: f.d };
}

/** Three values far enough apart to read on a line, each at least a sixth of the spread from its neighbour. */
function wellSpaced(items: Item[]): boolean {
  const sorted = items.map((i) => i.value).sort((a, b) => a - b);
  const spread = sorted[2] - sorted[0];
  const smallestGap = Math.min(sorted[1] - sorted[0], sorted[2] - sorted[1]);
  return spread >= 0.2 && smallestGap >= Math.max(0.035, 0.17 * spread);
}

const SHARE_MIXES: Form[][] = [["fraction", "decimal", "decimal"], ["fraction", "decimal", "decimal"], ["fraction", "fraction", "decimal"], ["decimal", "decimal", "decimal"]];

const MEASURE_MIXES: Form[][] = [["mixed", "decimal", "decimal"], ["mixed", "decimal", "decimal"], ["mixed", "mixed", "decimal"], ["decimal", "decimal", "decimal"]];

function threeItems(ctx: MakeContext, whole: number, terminating: boolean): Item[] {
  const bottoms = whole > 0 ? [2, 4, 5, 10] : terminating ? NEAR_TIES_TERMINATING : ANY_BOTTOM;
  for (let tries = 0; tries < 400; tries++) {
    const mix = ctx.rng.pick(whole > 0 ? MEASURE_MIXES : SHARE_MIXES);
    const items = ctx.rng.shuffle(mix).map((form) => itemFor(ctx, form, whole, bottoms));
    if (wellSpaced(items)) return items;
  }
  return [
    { form: "decimal", value: whole + 0.3 },
    { form: "decimal", value: whole + 0.5 },
    { form: "decimal", value: whole + 0.9 },
  ];
}

const digitsAfterPoint = (value: number) => Number((value - Math.floor(value + 1e-9)).toFixed(3).slice(2).replace(/0+$/, "") || "0");

/** The size a player who reads the digits as a whole number gives a value: 0.125 looks bigger than 0.5. */
const digitsRank = (item: Item) => Math.floor(item.value + 1e-9) * 1000 + digitsAfterPoint(item.value);

const extremeOf = (items: Item[], end: "max" | "min", rank: (i: Item) => number = (i) => i.value) =>
  items.reduce((best, i) => ((end === "max" ? rank(i) > rank(best) : rank(i) < rank(best)) ? i : best));

/** Who wins if two fractions are ranked by their tops alone: the fraction with the smaller top is thought smaller, and drops out of a contest for the largest. */
function topsOnlyPick(items: Item[], end: "max" | "min"): Item | null {
  const fractions = items.filter((i) => i.form === "fraction").sort((a, b) => a.top! - b.top!);
  if (fractions.length < 2 || fractions[0].top === fractions[fractions.length - 1].top) return null;
  const dropped = end === "max" ? fractions[0] : fractions[fractions.length - 1];
  return extremeOf(
    items.filter((i) => i !== dropped),
    end,
  );
}

type OrderingFrame = {
  unit: UnitId;
  suffix: string;
  wholes: boolean;
  prop: PropKind;
  tell: (c: Cast, w: World, values: Run[][]) => Paragraph[];
  ask: (c: Cast) => Record<Extreme, Paragraph>;
};

const ORDERING_FRAMES: Record<string, OrderingFrame> = {
  pizzas: {
    unit: "ratio",
    suffix: "",
    wholes: false,
    prop: "pizza",
    tell: (c, w, [a, b, d]) => [
      para`${c.friend.run}, ${c.local.name} and ${c.other.name} each ${key("order")} a pizza ${w.at}, all the same size.`,
      para`${c.friend.run} eats ${a} of a pizza, ${c.local.name} eats ${b} of one, and ${c.other.name} eats ${d} of one.`,
    ],
    ask: () => ({
      largest: para`Who ate the ${asked("most")} pizza?`,
      smallest: para`Who ate the ${asked("least")} pizza?`,
      gap: para`Written as a decimal, ${asked("how much more")} pizza did the hungriest friend eat than the least hungry one?`,
    }),
  },
  fuel: {
    unit: "ratio",
    suffix: "",
    wholes: false,
    prop: "car",
    tell: (c, w, [a, b, d]) => [
      para`${c.friend.run}, ${c.local.name} and ${c.other.name} each ${key("drive")} a car ${w.at}, and every car has a tank of the same size.`,
      para`${c.friend.run}'s gauge shows ${a} of a tank, ${c.local.name}'s shows ${b}, and ${c.other.name}'s shows ${d}.`,
    ],
    ask: () => ({
      largest: para`Whose car has the ${asked("most fuel")}?`,
      smallest: para`Whose car has the ${asked("least fuel")}?`,
      gap: para`Written as a decimal, ${asked("how much more")} of a tank does the fullest car have than the emptiest?`,
    }),
  },
  jumps: {
    unit: "m",
    suffix: " m",
    wholes: true,
    prop: "tape-measure",
    tell: (c, w, [a, b, d]) => [
      para`${c.friend.run}, ${c.local.name} and ${c.other.name} line up at the long-jump pit ${w.at}.`,
      para`${c.friend.run} ${key("jumps")} ${a}, ${c.local.name} jumps ${b}, and ${c.other.name} jumps ${d}.`,
    ],
    ask: () => ({
      largest: para`Whose jump went the ${asked("furthest")}?`,
      smallest: para`Whose jump was the ${asked("shortest")}?`,
      gap: para`By how many metres was the longest jump ${asked("longer")} than the shortest?`,
    }),
  },
  flour: {
    unit: "kg",
    suffix: " kg",
    wholes: true,
    prop: "kitchen-scale",
    tell: (c, w, [a, b, d]) => [
      para`${c.friend.run}, ${c.local.name} and ${c.other.name} each ${key("weigh")} out a bag of flour ${w.at}.`,
      para`${c.friend.run}'s bag comes to ${a}, ${c.local.name}'s to ${b}, and ${c.other.name}'s to ${d}.`,
    ],
    ask: () => ({
      largest: para`Whose bag is the ${asked("heaviest")}?`,
      smallest: para`Whose bag is the ${asked("lightest")}?`,
      gap: para`How many kilograms ${asked("heavier")} is the heaviest bag than the lightest?`,
    }),
  },
  ribbons: {
    unit: "m",
    suffix: " m",
    wholes: true,
    prop: "tape-measure",
    tell: (c, w, [a, b, d]) => [
      para`Three ribbons hang on the rack ${w.at}, cut by ${c.friend.run}, ${c.local.name} and ${c.other.name}.`,
      para`${c.friend.run}'s is ${a} ${key("long")}, ${c.local.name}'s is ${b} long, and ${c.other.name}'s is ${d} long.`,
    ],
    ask: () => ({
      largest: para`Whose ribbon is the ${asked("longest")}?`,
      smallest: para`Whose ribbon is the ${asked("shortest")}?`,
      gap: para`How many metres ${asked("longer")} is the longest ribbon than the shortest?`,
    }),
  },
  jugs: {
    unit: "l",
    suffix: " litres",
    wholes: true,
    prop: "juice-jug",
    tell: (c, w, [a, b, d]) => [
      para`${c.friend.run}, ${c.local.name} and ${c.other.name} each ${key("pour")} a jug of juice for the party ${w.at}.`,
      para`${c.friend.run}'s jug holds ${a}, ${c.local.name}'s holds ${b}, and ${c.other.name}'s holds ${d}.`,
    ],
    ask: () => ({
      largest: para`Whose jug holds the ${asked("most")}?`,
      smallest: para`Whose jug holds the ${asked("least")}?`,
      gap: para`How many litres ${asked("more")} does the biggest jug hold than the smallest?`,
    }),
  },
};

const ORDERING_KINDS: Extreme[] = ["largest", "smallest", "gap"];

/** The kind of question each seed asks, spread over the three ways. */
const questionKind = (ctx: MakeContext): Extreme => ctx.rng.pick(ORDERING_KINDS);

function ordering(ctx: MakeContext, frame: string): Draft {
  const spec = ORDERING_FRAMES[frame];
  const kind = questionKind(ctx);
  const c = castFor(ctx);
  const w = worldOf(ctx.world);
  const whole = spec.wholes ? between(ctx.rng, 1, 5) : 0;
  const items = threeItems(ctx, whole, kind === "gap");
  const unit = spec.unit;
  const names = [c.friend.name, c.local.name, c.other.name];
  const wholeQ = quantity("whole", "the whole number of each", whole, unit);
  const valueQs = items.map((item, i) => quantity(`v${i}`, `${names[i]}'s value as a decimal`, item.value, unit, item.form === "decimal" ? "given" : "between"));
  const topQs = items.map((item, i) => (item.top === undefined ? null : quantity(`n${i}`, `the top of ${names[i]}'s fraction`, item.top, "none")));
  const bottomQs = items.map((item, i) => (item.bottom === undefined ? null : quantity(`d${i}`, `the bottom of ${names[i]}'s fraction`, item.bottom, "none")));
  const runs = items.map((item, i): Run[] => {
    if (item.form === "decimal") return [given(valueQs[i], `${shown(item.value)}${spec.suffix}`)];
    const over = overRuns(topQs[i]!, bottomQs[i]!);
    return item.form === "mixed" ? [given(wholeQ, String(whole)), " ", ...over, spec.suffix] : [...over, spec.suffix];
  });
  const sorted = [...items].sort((a, b) => a.value - b.value);
  const largest = sorted[2];
  const smallest = sorted[0];
  const target = kind === "largest" ? largest.value : kind === "smallest" ? smallest.value : clean(largest.value - smallest.value);
  const resultId = kind === "gap" ? "gap" : kind;
  const label = { largest: "the biggest value", smallest: "the smallest value", gap: "how much more the biggest is than the smallest" }[kind];
  const result = quantity(resultId, label, target, unit, "asked");
  const mixedHere = items.some((i) => i.form === "mixed");
  const told = withAside(ctx, [...(mixedHere ? [wholeQ] : []), ...valueQs, ...topQs.filter((q): q is Quantity => q !== null), ...bottomQs.filter((q): q is Quantity => q !== null), result], spec.tell(c, w, runs));
  const ids = items.map((_, i) => `v${i}`);
  const conversions = items.flatMap((item, i) => {
    if (item.form === "fraction") return [equation(`${names[i]}'s decimal × bottom = top`, [ids[i], `d${i}`, `n${i}`], (v) => v[ids[i]] * v[`d${i}`] - v[`n${i}`])];
    if (item.form === "mixed") return [equation(`${names[i]}'s decimal = whole number + top ÷ bottom`, [ids[i], "whole", `n${i}`, `d${i}`], (v) => (v[ids[i]] - v.whole) * v[`d${i}`] - v[`n${i}`])];
    return [];
  });
  const finalEquation =
    kind === "largest"
      ? equation("the biggest = the greatest of the three decimals", ["largest", ...ids], (v) => v.largest - Math.max(...ids.map((id) => v[id])))
      : kind === "smallest"
        ? equation("the smallest = the least of the three decimals", ["smallest", ...ids], (v) => v.smallest - Math.min(...ids.map((id) => v[id])))
        : equation("how much more = the greatest − the least", ["gap", ...ids], (v) => v.gap - (Math.max(...ids.map((id) => v[id])) - Math.min(...ids.map((id) => v[id]))));
  const conversionSteps = items.flatMap((item, i) => {
    if (item.form === "fraction") return [step(`Write ${names[i]}'s ${item.top}/${item.bottom} as a decimal: divide the top by the bottom.`, `${item.top} ÷ ${item.bottom}`, item.value, unit, ids[i])];
    if (item.form === "mixed") return [step(`Write ${names[i]}'s ${mixedText(whole, { n: item.top!, d: item.bottom! })} as a decimal: the whole number plus the top ÷ the bottom.`, `${whole} + ${item.top} ÷ ${item.bottom}`, item.value, unit, ids[i])];
    return [];
  });
  const ranking = (kind === "smallest" ? sorted : [...sorted].reverse()).map((i) => `${kind === "gap" ? "" : `${names[items.indexOf(i)]} `}${printed(i.value)}`).join(kind === "smallest" ? " < " : " > ");
  const finalStep =
    kind === "gap"
      ? { ...step("Put the three in order, then take the smallest from the biggest.", `${printed(largest.value)} − ${printed(smallest.value)}`, target, unit, resultId), show: ranking }
      : {
          ...step(`Compare place by place, tenths first. The ${kind === "largest" ? "biggest" : "smallest"} is ${names[items.indexOf(kind === "largest" ? largest : smallest)]}'s.`, printed(target), target, unit, resultId),
          show: ranking,
        };
  const index = items.indexOf(kind === "smallest" ? smallest : largest);
  const wrongBy = (rank: (i: Item) => number) => ({
    max: extremeOf(items, "max", rank),
    min: extremeOf(items, "min", rank),
  });
  const digits = wrongBy(digitsRank);
  const topsMax = topsOnlyPick(items, "max");
  const topsMin = topsOnlyPick(items, "min");
  const lastStep = conversionSteps.length;
  const answerFor = (hi: Item, lo: Item) => clean(Math.abs(hi.value - lo.value));
  const picked = (item: Item, why: string): Mistake => ({ ...mistake(item.value, why, lastStep), option: items.indexOf(item) });
  const wrongPicks = (): Mistake[] => {
    const end = kind === "largest" ? "max" : "min";
    const byTops = topsOnlyPick(items, end);
    return [
      picked(digits[end], "That reads a decimal with more digits as bigger. Compare tenths first, then hundredths."),
      ...(byTops ? [picked(byTops, "That compares the fractions by their tops alone. Tops only compare when the bottoms match.")] : []),
      picked(kind === "largest" ? smallest : largest, "That is the other end of the list. Check whether the question wants the most or the least."),
    ].filter((m) => m.option !== index);
  };
  const wrongValues =
    kind === "gap"
      ? [
          mistake(answerFor(digits.max, digits.min), "That compares the decimals by how many digits they have, so a long decimal looks big. Compare tenths first, then hundredths.", lastStep),
          ...(topsMax && topsMin ? [mistake(answerFor(topsMax, topsMin), "That compares the fractions by their tops alone. Tops only compare when the bottoms match.", lastStep)] : []),
          mistake(largest.value, "That is the biggest value itself. The question asks how much more it is than the smallest, so take the smallest away.", lastStep),
          mistake(clean(largest.value - sorted[1].value), "That compares the biggest with the middle one. The question asks about the smallest.", lastStep),
        ]
      : wrongPicks();
  const options = optionsFor(names, [c.friend.name, c.local.name, c.other.name], [c.local.role, c.other.role]);
  const answer: Answer = kind === "gap" ? numberAnswer(target, unit, "decimal") : { kind: "choice", options, correct: index, value: target };
  const mistakes = kind === "gap" ? sensibleMistakes(target, wrongValues) : distinctMistakes(target, wrongValues);
  const diagram = orderingLine(items, names, whole, ids);
  const rightWord = kind === "gap" ? "how much more = the biggest − the smallest, with every value in the same form" : `the ${kind === "largest" ? "biggest" : "smallest"} = compare all the values in the same form, place by place`;
  return {
    story: told.story,
    question: spec.ask(c)[kind],
    quantities: told.quantities,
    asked: result,
    equations: [...conversions, finalEquation],
    relations: relations(
      rightWord,
      kind === "gap"
        ? ["how much more = the biggest + the smallest", "Adding gives a total. The question asks for the gap between them."]
        : ["the biggest = the fraction with the biggest top", "Tops only compare when the bottoms are the same. Write everything as decimals first."],
      kind === "gap" ? ["how much more = the biggest ÷ the smallest", "Dividing says how many times as big. The question asks how much more."] : ["the biggest = the decimal with the most digits", "More digits does not mean bigger: 0.5 is bigger than 0.125."],
    ),
    steps: [...conversionSteps, finalStep],
    idea: "To compare numbers told in different forms, write them all the same way, as decimals, then compare place by place.",
    hints: ["Put the numbers into the same form so they can be compared.", "A fraction becomes a decimal when you divide its top by its bottom.", kind === "gap" ? "Find the biggest and the smallest first. Then take one from the other." : "Compare the tenths first. If they match, move on to the hundredths."],
    mistakes,
    keyWords: ["order", "drive", "jumps", "weigh", "long", "pour"],
    answer,
    scene: sceneOf(c, items.map((i) => markLabel(i, whole)).join(", "), spec.prop),
    diagram,
  };
}

/** Room a name and value label needs on the line, as a share of one whole: about 110 of its 440 pixels, plus a margin. */
const LABEL_ROOM = 0.26;

/** A name on a mark is its last word, so "Old Fergus" and "Dr Luz" fit: "Fergus 4.55". */
const shortName = (name: string) => name.split(" ").pop() ?? name;

/**
 * The line every value sits on, from the whole number to the next. Only values the story already gives as
 * decimals are placed (with their owner's name): a fraction or mixed number is for the player to convert and
 * place, and the line's range never depends on the values, so the picture cannot give the order away. Where
 * all three are decimals nothing is placed and the line is a scale to read them against.
 */
function orderingLine(items: Item[], names: string[], whole: number, ids: string[]): Diagram {
  const marks: { at: number; label: string; ref?: string }[] = [];
  const needsConversion = items.some((i) => i.form !== "decimal");
  if (needsConversion) {
    items.forEach((item, i) => {
      if (item.form !== "decimal") return;
      const inside = item.value >= whole + 0.13 && item.value <= whole + 0.87;
      if (inside && marks.every((m) => Math.abs(m.at - item.value) >= LABEL_ROOM)) marks.push({ at: item.value, label: `${shortName(names[i])} ${shown(item.value)}`, ref: ids[i] });
    });
  }
  const clear = (at: number) => marks.every((m) => Math.abs(m.at - at) >= LABEL_ROOM * 0.75);
  const scale = [whole, whole + 0.5, whole + 1].filter((at) => at === whole || at === whole + 1 || clear(at));
  return { kind: "number-line", from: whole, to: whole + 1, marks: [...marks, ...scale.map((at) => ({ at, label: shown(at) }))], jumps: [] };
}

/** What the number line writes under a value: the form the story used. */
function markLabel(item: Item, whole: number): string {
  if (item.form === "decimal") return shown(item.value);
  const f = { n: item.top!, d: item.bottom! };
  return item.form === "mixed" ? mixedText(whole, f) : written(f);
}

/** The choices for a "whose" question: the three names, told apart by role if two share a name. */
function optionsFor(names: string[], fallbackNames: string[], roles: string[]): string[] {
  if (new Set(names).size === names.length) return names;
  return fallbackNames.map((name, i) => (i === 0 ? `${name} (the friend)` : `${name}, ${roles[i - 1]}`));
}

const orderingGenerator: Generator = {
  id: "middle.fractions.ordering",
  level: "middle",
  topic: TOPIC,
  title: "Which is biggest",
  frames: Object.keys(ORDERING_FRAMES),
  make: ordering,
};

export const FRACTIONS_TIMES: Generator[] = [multiplyDivide, decimals, orderingGenerator];
