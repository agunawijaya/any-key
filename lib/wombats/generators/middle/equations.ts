import { asked, between, castFor, type Cast, distinctMistakes, equation, given, key, mistake, para, quantity, quantityText, relations, step } from "../../author";
import { pickAside } from "../../asides";
import { money, shown } from "../../numbers";
import type { Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity } from "../../types";
import type { UnitId } from "../../units";
import { worldOf } from "../../worlds";

/*
 * Simple equations, told as stories: a number someone is thinking of, a
 * mystery bag on a balance scale, a ticket price hidden behind a booking fee,
 * ages, the same weight on both pans, and a perimeter with one side unknown.
 * Every equation is solved by undoing one operation at a time, so each worked
 * step is one undoing and the wrong answers are the usual slips: undoing in
 * the wrong order, forgetting one undoing, or adding where it should subtract.
 */

const TOPIC = "equations";

const EXACT = { kind: "exact" } as const;

const UNIT_WORDS: Partial<Record<UnitId, string>> = { m: "metres", ft: "feet", cm: "centimetres", in: "inches" };

const unitWords = (unit: UnitId) => UNIT_WORDS[unit] ?? "units";

/** Wrong answers a player could type: whole, positive, near the answer's size and different from the answer and each other. */
function sensible(answer: number, list: Mistake[]): Mistake[] {
  const near = (v: number) => v > 0 && v / answer <= 40 && answer / v <= 40;
  return distinctMistakes(
    answer,
    list.filter((m) => Number.isFinite(m.value) && Number.isInteger(m.value) && near(m.value)),
  );
}

/** An aside, when this problem has one, goes last, so the story's own sentences stay together. */
function withClosingAside(ctx: MakeContext, quantities: Quantity[], story: Paragraph[]): { quantities: Quantity[]; story: Paragraph[] } {
  const extra = pickAside(ctx, quantities);
  return extra ? { quantities: [...quantities, extra.quantity], story: [...story, extra.line] } : { quantities, story };
}

const counts = (n: number, one: string, many = `${one}s`) => `${shown(n)} ${n === 1 ? one : many}`;

const coinOf = (ctx: MakeContext) => (ctx.currency === "pound" ? "penny" : "cent");
const majorOf = (ctx: MakeContext) => (ctx.currency === "pound" ? "pound" : "dollar");

/* ---------- One or two undoings: "I think of a number" and its cousins ---------- */

type PuzzleFrame = "think" | "bags" | "tickets" | "taxi";

type Shape = "mul-add" | "mul-sub" | "add-mul" | "div-add";

const SHAPES: Record<PuzzleFrame, Shape[]> = {
  think: ["mul-add", "mul-sub", "add-mul", "div-add"],
  bags: ["mul-add"],
  tickets: ["mul-add", "mul-sub"],
  taxi: ["mul-add"],
};

type Puzzle = { x: number; a: number; b: number; c: number };

function puzzleNumbers(ctx: MakeContext, frame: PuzzleFrame, shape: Shape): Puzzle {
  const pick = (lo: number, hi: number, step = 1) => step * between(ctx.rng, lo, hi);
  if (frame === "tickets") {
    const x = pick(10, 80, 25);
    const a = between(ctx.rng, 2, 8);
    const b = pick(2, shape === "mul-add" ? 24 : Math.min(24, Math.floor((a * x - 50) / 50)), 50);
    return { x, a, b, c: shape === "mul-add" ? a * x + b : a * x - b };
  }
  if (frame === "taxi") {
    const x = between(ctx.rng, 3, 25);
    const a = pick(8, 30, 10);
    const b = pick(4, 14, 50);
    return { x, a, b, c: a * x + b };
  }
  if (frame === "bags") {
    const x = between(ctx.rng, 2, 12);
    const a = between(ctx.rng, 2, 6);
    const b = between(ctx.rng, 1, 15);
    return { x, a, b, c: a * x + b };
  }
  switch (shape) {
    case "mul-add": {
      const x = between(ctx.rng, 2, 15);
      const a = between(ctx.rng, 2, 9);
      const b = between(ctx.rng, 1, 20);
      return { x, a, b, c: a * x + b };
    }
    case "mul-sub": {
      const x = between(ctx.rng, 3, 15);
      const a = between(ctx.rng, 2, 9);
      const b = between(ctx.rng, 1, Math.min(20, a * x - 1));
      return { x, a, b, c: a * x - b };
    }
    case "add-mul": {
      const x = between(ctx.rng, 2, 15);
      const a = between(ctx.rng, 2, 6);
      const b = between(ctx.rng, 1, 12);
      return { x, a, b, c: a * (x + b) };
    }
    case "div-add": {
      const a = between(ctx.rng, 2, 6);
      const t = between(ctx.rng, 2, 12);
      const b = between(ctx.rng, 1, 20);
      return { x: a * t, a, b, c: t + b };
    }
  }
}

type Undo = { op: "+" | "−" | "×" | "÷"; by: "a" | "b" };

/** The two undoings in order, with the value in the middle and what each step says. */
function undoing(shape: Shape, { a, b, c }: Puzzle): { middle: number; first: Undo; second: Undo; say: [string, string] } {
  switch (shape) {
    case "mul-add":
      return { middle: c - b, first: { op: "−", by: "b" }, second: { op: "÷", by: "a" }, say: ["Undo the adding: take away the amount that was added.", `Now undo the multiplying: divide by ${a}.`] };
    case "mul-sub":
      return { middle: c + b, first: { op: "+", by: "b" }, second: { op: "÷", by: "a" }, say: ["Undo the taking away: put the amount back.", `Now undo the multiplying: divide by ${a}.`] };
    case "add-mul":
      return { middle: c / a, first: { op: "÷", by: "a" }, second: { op: "−", by: "b" }, say: [`Undo the multiplying first, since it came last: divide by ${a}.`, "Now undo the adding: take it away."] };
    case "div-add":
      return { middle: c - b, first: { op: "−", by: "b" }, second: { op: "×", by: "a" }, say: ["Undo the adding: take away the amount that was added.", `Now undo the dividing: multiply by ${a}.`] };
  }
}

function puzzleMistakes(shape: Shape, { a, b, c }: Puzzle, halfway: boolean): Mistake[] {
  const list: Record<Shape, Mistake[]> = {
    "mul-add": [
      mistake(c / a, "That divides without first taking away the amount that was added. Undo the last thing that happened first.", 0),
      mistake((c + b) / a, "That adds when it should take away. Undoing an addition is subtracting.", 0),
      mistake(c / a - b, "That divides first and then takes away, but the amount was added to the whole, so it comes off the whole first.", 0),
      mistake(c - b - a, "That takes the multiplier away, but a multiplier is undone by dividing.", 1),
      ...(halfway ? [mistake(c - b, "That's the answer to the first undoing only: there's still a multiplying to undo.", 1)] : []),
    ],
    "mul-sub": [
      mistake(c / a, "That divides without first putting back the amount that was taken away.", 0),
      mistake((c - b) / a, "That takes away again, but undoing a taking-away means adding it back.", 0),
      mistake(c / a + b, "That divides first and then adds, but the amount was taken from the whole, so it goes back on the whole first.", 0),
      mistake(c + b - a, "That takes the multiplier away, but a multiplier is undone by dividing.", 1),
      ...(halfway ? [mistake(c + b, "That's the answer to the first undoing only: there's still a multiplying to undo.", 1)] : []),
    ],
    "add-mul": [
      mistake((c - b) / a, "That takes away first, but the adding happened first and the multiplying last, so undo the multiplying first.", 0),
      mistake(c / a, "That undoes the multiplying but not the adding.", 1),
      mistake(c / a + b, "That adds again, but undoing an addition is taking away.", 1),
      mistake(c - b, "That takes the amount off the total, but the total is a multiple of something that had the amount added.", 0),
      mistake(c - a - b, "That takes the multiplier away, but a multiplier is undone by dividing.", 0),
    ],
    "div-add": [
      mistake((c - b) / a, "That divides again, but undoing a division is multiplying.", 1),
      mistake(c * a, "That multiplies without first undoing the adding.", 0),
      mistake((c + b) * a, "That adds when it should take away. Undoing an addition is subtracting.", 0),
      mistake(c - b - a, "That takes the divisor away, but dividing is undone by multiplying.", 1),
      ...(halfway ? [mistake(c - b, "That's the answer to the first undoing only: there's still a dividing to undo.", 1)] : []),
    ],
  };
  return list[shape];
}

const NUMBER_WORDS = ["", "", "twice", "three times", "four times", "five times"];

const THINK_LINES: Record<Shape, (a: Paragraph[number], b: Paragraph[number]) => Paragraph> = {
  "mul-add": (a, b) => para`"I multiply my number by ${a}, then add ${b}"`,
  "mul-sub": (a, b) => para`"I multiply my number by ${a}, then take away ${b}"`,
  "add-mul": (a, b) => para`"I add ${b} to my number, then multiply the result by ${a}"`,
  "div-add": (a, b) => para`"I divide my number by ${a}, then add ${b}"`,
};

const EVENTS = ["the puppet show", "the science fair", "the boat trip", "the brass-band concert", "the rock-pool walk"];

const numberPuzzle: Generator = {
  id: "middle.equations.number-puzzle",
  level: "middle",
  topic: TOPIC,
  title: "Undoing the steps",
  frames: ["think", "bags", "tickets", "taxi"],
  make(ctx, frame) {
    const f = frame as PuzzleFrame;
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const shape = ctx.rng.pick(SHAPES[f]);
    const p = puzzleNumbers(ctx, f, shape);
    const isMoney = f === "tickets" || f === "taxi";
    const coin = coinOf(ctx);
    const major = majorOf(ctx);
    const valueUnit: UnitId = f === "think" ? "none" : f === "bags" ? "kg" : coin;
    const xUnit: UnitId = f === "taxi" ? "km" : valueUnit;
    const aUnit: UnitId = f === "taxi" ? coin : "none";
    const moneyText = (cents: number) => money(cents, ctx.currency, true);

    const x = quantity("x", { think: "the number", bags: "mass of one bag", tickets: "price of one ticket", taxi: "distance of the ride" }[f], p.x, xUnit, "asked");
    const a = quantity("a", { think: "the multiplier", bags: "number of bags", tickets: "number of tickets", taxi: "price per kilometre" }[f], p.a, aUnit);
    const b = quantity("b", { think: "the amount added or taken", bags: "mass of the loose weight", tickets: shape === "mul-add" ? "booking fee" : "voucher", taxi: "flag-fall charge" }[f], p.b, valueUnit);
    const cc = quantity("c", { think: "the result", bags: "mass on the other pan", tickets: "total paid", taxi: "fare paid" }[f], p.c, valueUnit);
    const undo = undoing(shape, p);
    const t = undo.middle;
    const middle = quantity("t", "the value after the first undoing", t, valueUnit, "between");

    const shownB = f === "bags" ? `${p.b} kg` : isMoney ? moneyText(p.b) : shown(p.b);
    const shownC = f === "bags" ? `${p.c} kg` : isMoney ? moneyText(p.c) : shown(p.c);
    const bags = c.thing.plural;
    const event = ctx.rng.pick(EVENTS);
    const story: Record<PuzzleFrame, Paragraph[]> = {
      think: [
        para`${c.local.name}, ${c.local.role}, is playing a guessing game and says: ${THINK_LINES[shape](given(a), given(b))}.`,
        para`${c.local.They} ${c.local.does("end")} up with ${given(cc)}.`,
      ],
      bags: [
        para`${c.friend.run} has a balance scale. On the left pan sit ${given(a, `${p.a} identical mystery bags`)} of ${bags} and one loose weight of ${given(b, shownB)}.`,
        para`The right pan holds weights worth ${given(cc, shownC)}, and the scale is ${key("exactly level")}.`,
      ],
      tickets: [
        para`${c.friend.run} buys ${given(a, `${p.a} tickets`)} for ${event}, all at the same price.`,
        shape === "mul-add"
          ? para`A ${key("booking fee")} of ${given(b, shownB)} is added once to the whole order, and the bill comes to ${given(cc, shownC)}.`
          : para`A ${key("voucher")} takes ${given(b, shownB)} off the whole order, and the bill comes to ${given(cc, shownC)}.`,
      ],
      taxi: [
        para`A taxi from ${w.places[0]} charges a ${key("flag-fall")} of ${given(b, shownB)}, plus ${given(a, `${moneyText(p.a)} for every kilometre`)} driven.`,
        para`${c.friend.run} pays ${given(cc, shownC)} for the ride.`,
      ],
    };
    const question: Record<PuzzleFrame, Paragraph> = {
      think: ctx.rng.float() < 0.5 ? para`What ${asked("number")} is ${c.local.name} thinking of?` : para`What was the starting ${asked("number")}?`,
      bags: para`What is the ${asked("mass")} of one bag?`,
      tickets: para`What does one ${asked("ticket")} cost?`,
      taxi: para`How many ${asked("kilometres")} long was the ride?`,
    };
    const quantities = [a, b, cc, middle, x];
    const aside = withClosingAside(ctx, quantities, story[f]);

    /** Money is held in cents but worked in dollars or pounds; counts and kilograms stay as they are. */
    const centsKeys = new Set<string>(f === "tickets" ? ["b", "c", "t"] : f === "taxi" ? ["a", "b", "c", "t"] : []);
    const written = (id: string, v: number) => (centsKeys.has(id) ? shown(v / 100, 2) : shown(v));
    const valueOf: Record<string, number> = { a: p.a, b: p.b, c: p.c, t };
    const stepUnit = (u: UnitId): UnitId => (u === coin ? major : u);
    const firstStep = step(undo.say[0], `${written("c", p.c)} ${undo.first.op} ${written(undo.first.by, valueOf[undo.first.by])}`, centsKeys.has("t") ? t / 100 : t, stepUnit(valueUnit), "t");
    const secondStep = step(undo.say[1], `${written("t", t)} ${undo.second.op} ${written(undo.second.by, valueOf[undo.second.by])}`, f === "tickets" ? p.x / 100 : p.x, stepUnit(xUnit), "x");

    return {
      story: aside.story,
      question: question[f],
      quantities: aside.quantities,
      asked: x,
      equations: [
        ...(shape === "mul-add"
          ? [equation("a × number + b = result", ["t", "b", "c"], (v) => v.t + v.b - v.c), equation("a × number = value", ["x", "a", "t"], (v) => v.a * v.x - v.t)]
          : shape === "mul-sub"
            ? [equation("a × number − b = result", ["t", "b", "c"], (v) => v.t - v.b - v.c), equation("a × number = value", ["x", "a", "t"], (v) => v.a * v.x - v.t)]
            : shape === "add-mul"
              ? [equation("a × (number + b) = result", ["t", "a", "c"], (v) => v.a * v.t - v.c), equation("number + b = value", ["x", "b", "t"], (v) => v.x + v.b - v.t)]
              : [equation("number ÷ a + b = result", ["t", "b", "c"], (v) => v.t + v.b - v.c), equation("number ÷ a = value", ["x", "a", "t"], (v) => v.x / v.a - v.t)]),
      ],
      relations: relations(RELATION[shape], ...WRONG_RELATIONS[shape]),
      steps: [firstStep, secondStep],
      idea: "To find the unknown, undo what was done to it, last operation first, one at a time.",
      hints: ["Write the story as a line of steps starting from the unknown, then read it backwards.", "Undo the last thing that was done first: addition is undone by subtraction, multiplication by division.", "Check your answer by doing the steps forwards from it."],
      mistakes: sensible(p.x, puzzleMistakes(shape, p, f !== "taxi")),
      keyWords: ["booking fee", "voucher", "flag-fall", "exactly level"],
      answer: { kind: "number", value: p.x, unit: xUnit, form: f === "tickets" ? "money" : "whole", tolerance: EXACT, units: f === "tickets" ? [coin] : [] },
      scene: { groups: [], props: puzzleProps(f, quantityText(cc, ctx.currency), moneyText(p.c)), caption: "The relation, set out", people: c.people },
      diagram: puzzleBar(shape, p, { a, b, c: cc, t: middle }, f, ctx),
    };
  },
};

const RELATION: Record<Shape, string> = {
  "mul-add": "number = (result − added amount) ÷ multiplier",
  "mul-sub": "number = (result + amount taken) ÷ multiplier",
  "add-mul": "number = result ÷ multiplier − added amount",
  "div-add": "number = (result − added amount) × divisor",
};

const WRONG_RELATIONS: Record<Shape, [string, string][]> = {
  "mul-add": [["number = result ÷ multiplier + amount", "Going backwards, the adding becomes taking away, and it comes first."], ["number = result − amount − multiplier", "A multiplier is undone by dividing, not subtracting."]],
  "mul-sub": [["number = (result − amount) ÷ multiplier", "A taking-away is undone by adding back, not by taking away again."], ["number = result × multiplier", "A multiplier is undone by dividing."]],
  "add-mul": [["number = (result − amount) ÷ multiplier", "The multiplying happened last, so it is undone first."], ["number = result × multiplier − amount", "Multiplying isn't undone by multiplying."]],
  "div-add": [["number = (result − amount) ÷ divisor", "Dividing is undone by multiplying."], ["number = result × divisor − amount", "The adding came last, so it is undone first."]],
};

function puzzleProps(frame: PuzzleFrame, totalLabel: string, shortLabel: string): Prop[] {
  switch (frame) {
    case "think":
      return [{ kind: "number-cards" }];
    case "bags":
      return [{ kind: "balance-scale", label: totalLabel }];
    case "tickets":
      return [{ kind: "receipt", label: shortLabel }];
    case "taxi":
      return [{ kind: "car", label: shortLabel }];
  }
}

function puzzleBar(shape: Shape, p: Puzzle, q: { a: Quantity; b: Quantity; c: Quantity; t: Quantity }, frame: PuzzleFrame, ctx: MakeContext): Draft["diagram"] {
  const text = (quantityItem: Quantity) => (frame === "think" ? shown(quantityItem.value) : quantityText(quantityItem, ctx.currency));
  const times = frame === "taxi" ? "km" : "?";
  const copies = frame === "taxi" ? `${text(q.a)} × ${times}` : `${p.a} × ?`;
  switch (shape) {
    case "mul-add":
      return { kind: "bar", parts: [{ value: q.t.value, label: copies, ref: "t" }, { value: p.b, label: text(q.b), ref: "b" }], whole: { value: p.c, label: text(q.c), ref: "c" } };
    case "mul-sub":
      return { kind: "bar", parts: [{ value: p.c, label: text(q.c), ref: "c" }, { value: p.b, label: `−${text(q.b)}`, ref: "b" }], whole: { value: q.t.value, label: copies, ref: "t" } };
    case "add-mul":
      return { kind: "bar", parts: Array.from({ length: p.a }, () => ({ value: q.t.value, label: `? + ${p.b}`, ref: "t" })), whole: { value: p.c, label: text(q.c), ref: "c" } };
    case "div-add":
      return { kind: "bar", parts: [{ value: q.t.value, label: `? ÷ ${p.a}`, ref: "t" }, { value: p.b, label: text(q.b), ref: "b" }], whole: { value: p.c, label: text(q.c), ref: "c" } };
  }
}

/* ---------- Ages ---------- */

type AgeFrame = "parent" | "pets" | "siblings" | "family";

const ages: Generator = {
  id: "middle.equations.ages",
  level: "middle",
  topic: TOPIC,
  title: "How old now",
  frames: ["parent", "pets", "siblings", "family"],
  make(ctx, frame) {
    const f = frame as AgeFrame;
    const c = castFor(ctx);
    const kind = f === "parent" || f === "pets" ? "times-plus" : f === "siblings" ? "gap-sum" : "times-sum";

    if (kind === "times-plus") {
      const k = between(ctx.rng, 2, 4);
      const d = between(ctx.rng, 1, 8);
      const y = f === "pets" ? between(ctx.rng, 2, 9) : between(ctx.rng, 5, 15);
      const E = k * y + d;
      const elder = quantity("elder", "the older age", E, "none");
      const times = quantity("k", "how many times as old", k, "none");
      const extra = quantity("d", "extra years", d, "none");
      const rest = quantity("t", "the age that is a multiple", E - d, "none", "between");
      const young = quantity("y", "the younger age", y, "none", "asked");
      const who = f === "parent" ? { young: c.friend.run } : { young: "the goldfish" };
      const story = [
        f === "parent" ? para`${c.local.name}, ${c.local.role}, is ${given(elder, `${E} years old`)}.` : para`The old tortoise at the garden pond is ${given(elder, `${E} years old`)}.`,
        para`That is ${given(extra, counts(d, "year"))} more than ${given(times, NUMBER_WORDS[k])} ${who.young}'s age.`,
      ];
      const quantities = [elder, times, extra, rest, young];
      const aside = withClosingAside(ctx, quantities, story);
      const wrong: Mistake[] = [
        mistake(E / k, "That divides the older age without first taking away the extra years.", 0),
        mistake((E + d) / k, "That adds the extra years. They are extra on top, so take them away.", 0),
        mistake(E - d, "That's the age that is a multiple, but you still need to divide to get one age.", 1),
        mistake(E / k - d, "That divides first, but the extra years were added after the multiplying, so take them off first.", 0),
        mistake(E, "That's the older age, given in the story. The question asks for the younger.", 0),
      ];
      return {
        story: aside.story,
        question: para`How old is ${who.young}, in ${asked("years")}?`,
        quantities: aside.quantities,
        asked: young,
        equations: [equation("multiple + extra = older age", ["t", "d", "elder"], (v) => v.t + v.d - v.elder), equation("k × younger age = multiple", ["y", "k", "t"], (v) => v.k * v.y - v.t)],
        relations: relations("younger = (older − extra) ÷ times", ["younger = older ÷ times − extra", "The extra years are added after the multiplying, so they come off the older age first."], ["younger = (older + extra) ÷ times", "Going backwards, adding becomes taking away."]),
        steps: [step("Take away the extra years first.", `${E} − ${d}`, E - d, "none", "t"), step(`Now divide by ${k}.`, `${E - d} ÷ ${k}`, y, "none", "y")],
        idea: "Turn the sentence into steps done to the younger age (times, then plus), then undo them backwards.",
        hints: ["Write it as: younger age × times + extra = older age.", "Undo the last thing: take away the extra years.", "Then undo the multiplying."],
        mistakes: sensible(y, wrong),
        keyWords: ["twice", "three times", "four times", "more than"],
        answer: { kind: "number", value: y, unit: "none", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props: [{ kind: "calendar", label: `${E} years` }], caption: "Two ages", people: c.people },
        diagram: { kind: "bar", parts: [{ value: E - d, label: `${k} × ?`, ref: "t" }, { value: d, label: String(d), ref: "d" }], whole: { value: E, label: String(E), ref: "elder" } },
      };
    }

    if (kind === "gap-sum") {
      const d = between(ctx.rng, 2, 9);
      const y = between(ctx.rng, 4, 16);
      const S = 2 * y + d;
      const total = quantity("S", "their ages together", S, "none");
      const gap = quantity("d", "the age gap", d, "none");
      const twice = quantity("t", "twice the younger age", S - d, "none", "between");
      const young = quantity("y", "the younger age", y, "none", "asked");
      const story = [
        para`${c.friend.run} is ${given(gap, counts(d, "year"))} ${key("older")} than ${c.other.name}, ${c.other.role}.`,
        para`Added together, their ages come to ${given(total, `${S} years`)}.`,
      ];
      const quantities = [total, gap, twice, young];
      const aside = withClosingAside(ctx, quantities, story);
      const wrong: Mistake[] = [
        mistake(S / 2, "That halves the total without allowing for the gap: the two ages are not equal.", 0),
        mistake((S + d) / 2, "That adds the gap, but the older one has the extra years, so take them away from the total first.", 0),
        mistake(S - d, "That's twice the younger age: divide by two to get one.", 1),
        mistake(y + d, "That's the older person's age. The question asks for the younger.", 1),
      ];
      return {
        story: aside.story,
        question: para`How old is ${c.other.name}, in ${asked("years")}?`,
        quantities: aside.quantities,
        asked: young,
        equations: [equation("two younger ages + gap = total", ["t", "d", "S"], (v) => v.t + v.d - v.S), equation("2 × younger age = two younger ages", ["y", "t"], (v) => 2 * v.y - v.t)],
        relations: relations("younger = (total − gap) ÷ 2", ["younger = total ÷ 2", "The ages differ by the gap, so the total doesn't split in half."], ["younger = (total + gap) ÷ 2", "Taking the gap away makes the two ages equal; adding makes them further apart."]),
        steps: [step("Take the gap away so both ages are the same size.", `${S} − ${d}`, S - d, "none", "t"), step("Now there are two equal ages: share them.", `${S - d} ÷ 2`, y, "none", "y")],
        idea: "Taking the extra years off the total leaves two equal ages, which are then shared out.",
        hints: ["If you took the gap away from the older one, what would the two ages be?", "Take the gap away from the total, then split the rest between two equal ages."],
        mistakes: sensible(y, wrong),
        keyWords: ["older", "together"],
        answer: { kind: "number", value: y, unit: "none", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props: [{ kind: "calendar", label: `${S} years` }], caption: "Two ages", people: c.people },
        diagram: { kind: "bar", parts: [{ value: y, label: "?", ref: "y" }, { value: y, label: "?", ref: "y" }, { value: d, label: String(d), ref: "d" }], whole: { value: S, label: String(S), ref: "S" } },
      };
    }

    const k = between(ctx.rng, 3, 5);
    const y = between(ctx.rng, 4, 11);
    const S = (k + 1) * y;
    const times = quantity("k", "how many times as old", k, "none");
    const total = quantity("S", "their ages together", S, "none");
    const parts = quantity("n", "equal parts in all", k + 1, "none", "between");
    const young = quantity("y", "the younger age", y, "none", "asked");
    const story = [
      para`${c.local.name}, ${c.local.role}, is ${given(times, NUMBER_WORDS[k])} as old as ${c.friend.run}.`,
      para`Together they are ${given(total, `${S} years old`)}.`,
    ];
    const quantities = [times, total, parts, young];
    const aside = withClosingAside(ctx, quantities, story);
    const wrong: Mistake[] = [
      mistake(S / k, "That forgets the younger person's own share: the total is made of the younger age and then the other one's multiples.", 1),
      mistake(S / (k + 2), "That counts one part too many. Count the younger person's part and the multiples once each.", 1),
      mistake(k * y, "That's the older person's age. The question asks for the younger.", 1),
      mistake(S - k, "That takes the multiplier away from the total, but the multiplier says how many parts, not how many years.", 1),
    ];
    return {
      story: aside.story,
      question: para`How old is ${c.friend.run}, in ${asked("years")}?`,
      quantities: aside.quantities,
      asked: young,
      equations: [equation("parts = 1 + times", ["n", "k"], (v) => v.n - (1 + v.k)), equation("parts × younger age = total", ["y", "n", "S"], (v) => v.n * v.y - v.S)],
      relations: relations("younger = total ÷ (times + 1)", ["younger = total ÷ times", "The younger person is one more equal part of the total."], ["younger = total × (times + 1)", "Sharing the total into parts means dividing, not multiplying."]),
      steps: [step("The younger person is one part and the other is that many more parts.", `${k} + 1`, k + 1, "none", "n"), step("The total is that many equal parts, so share it.", `${S} ÷ ${k + 1}`, y, "none", "y")],
      idea: "Count the equal parts in the total: one for the younger person and the multiple for the other. Then share the total across the parts.",
      hints: ["Draw a bar for the younger age. How many bars of the same length make the other person's age?", "How many equal bars are there in all?", "Share the total across them."],
      mistakes: sensible(y, wrong),
      keyWords: ["twice", "three times", "four times", "five times", "together"],
      answer: { kind: "number", value: y, unit: "none", form: "whole", tolerance: EXACT, units: [] },
      scene: { groups: [], props: [{ kind: "calendar", label: `${S} years` }], caption: "Two ages", people: c.people },
      diagram: { kind: "bar", parts: Array.from({ length: k + 1 }, () => ({ value: y, label: "?", ref: "y" })), whole: { value: S, label: String(S), ref: "S" } },
    };
  },
};

/* ---------- The same on both sides ---------- */

type BothFrame = "balance" | "plans" | "savings" | "race";

type Sides = { x: number; a: number; b: number; c: number; d: number };

type SidesUnits = { rate: UnitId; level: UnitId; x: UnitId };

function sidesNumbers(ctx: MakeContext, frame: BothFrame): Sides {
  const x = between(ctx.rng, 2, 12);
  if (frame === "plans" || frame === "savings") {
    const a = 25 * between(ctx.rng, 4, 14);
    const c = 25 * between(ctx.rng, 1, a / 25 - 1);
    const b = 25 * between(ctx.rng, frame === "plans" ? 4 : 8, 40);
    return { x, a, b, c, d: b + (a - c) * x };
  }
  if (frame === "race") {
    const a = between(ctx.rng, 3, 9);
    const c = between(ctx.rng, 1, a - 1);
    const b = between(ctx.rng, 4, 20);
    return { x, a, b, c, d: b + (a - c) * x };
  }
  const a = between(ctx.rng, 3, 7);
  const c = between(ctx.rng, 1, a - 1);
  const b = between(ctx.rng, 1, 10);
  return { x, a, b, c, d: b + (a - c) * x };
}

const bothSides: Generator = {
  id: "middle.equations.both-sides",
  level: "middle",
  topic: TOPIC,
  title: "The same on both sides",
  frames: ["balance", "plans", "savings", "race"],
  make(ctx, frame) {
    const f = frame as BothFrame;
    const c = castFor(ctx);
    const s = sidesNumbers(ctx, f);
    const coin = coinOf(ctx);
    const major = majorOf(ctx);
    const isMoney = f === "plans" || f === "savings";
    const units: SidesUnits = { balance: { rate: "none", level: "kg", x: "kg" }, plans: { rate: coin, level: coin, x: "none" }, savings: { rate: coin, level: coin, x: "none" }, race: { rate: "ms", level: "m", x: "s" } }[f] as SidesUnits;
    const moneyText = (cents: number) => money(cents, ctx.currency, true);
    const showLevel = (v: number) => (f === "balance" ? `${v} kg` : f === "race" ? `${v} m` : moneyText(v));
    const showRate = (v: number) => (f === "balance" ? shown(v) : f === "race" ? `${v} m/s` : moneyText(v));

    const a = quantity("a", { balance: "bags on the left", plans: "first price per visit", savings: "first weekly saving", race: "first speed" }[f], s.a, units.rate);
    const b = quantity("b", { balance: "loose weight on the left", plans: "first joining fee", savings: "first starting amount", race: "first starting point" }[f], s.b, units.level);
    const cc = quantity("c", { balance: "bags on the right", plans: "second price per visit", savings: "second weekly saving", race: "second speed" }[f], s.c, units.rate);
    const d = quantity("d", { balance: "weights on the right", plans: "second joining fee", savings: "second starting amount", race: "second starting point" }[f], s.d, units.level);
    const net = quantity("n", { balance: "extra bags on the left", plans: "difference in price per visit", savings: "difference in weekly saving", race: "difference in speed" }[f], s.a - s.c, units.rate, "between");
    const gapQ = quantity("g", { balance: "difference in loose weights", plans: "difference in fees", savings: "difference in starting amounts", race: "difference in starting points" }[f], s.d - s.b, units.level, "between");
    const x = quantity("x", { balance: "mass of one bag", plans: "number of visits", savings: "number of weeks", race: "time to draw level" }[f], s.x, units.x, "asked");

    const pool = c.thing.plural;
    const story: Record<BothFrame, Paragraph[]> = {
      balance: [
        para`${c.friend.run}'s balance scale has ${given(a, `${s.a} identical bags`)} of ${pool} and a ${given(b, `${s.b} kg`)} weight on the left pan.`,
        para`On the right pan sit ${given(cc, `${s.c} of the same bags`)} and weights totalling ${given(d, `${s.d} kg`)}. The scale is ${key("perfectly level")}.`,
      ],
      plans: [
        para`The swimming pool charges ${given(b, moneyText(s.b))} to join, and then ${given(a, `${moneyText(s.a)} a visit`)}.`,
        para`The climbing wall charges ${given(d, moneyText(s.d))} to join, and then ${given(cc, `${moneyText(s.c)} a visit`)}. ${c.friend.run} wants to know when the two ${key("cost the same")}.`,
      ],
      savings: [
        para`${c.friend.run} has ${given(b, moneyText(s.b))} saved and adds ${given(a, `${moneyText(s.a)} every week`)}.`,
        para`${c.other.name}, ${c.other.role}, has ${given(d, moneyText(s.d))} saved and adds ${given(cc, `${moneyText(s.c)} every week`)}.`,
      ],
      race: [
        para`${c.friend.run} jogs at ${given(a, `${s.a} m/s`)}, starting ${given(b, `${s.b} m`)} along a straight track.`,
        para`${c.local.name}, ${c.local.role}, strolls at ${given(cc, `${s.c} m/s`)} but starts ${given(d, `${s.d} m`)} along the same track, ${key("ahead")} of ${c.friend.them}.`,
      ],
    };
    const question: Record<BothFrame, Paragraph> = {
      balance: para`What is the ${asked("mass")} of one bag?`,
      plans: para`After how many ${asked("visits")} do the two cost the same?`,
      savings: para`After how many ${asked("weeks")} will they have the same amount?`,
      race: para`After how many ${asked("seconds")} does ${c.friend.run} draw level?`,
    };
    const quantities = [a, b, cc, d, net, gapQ, x];
    const aside = withClosingAside(ctx, quantities, story[f]);
    const rateStep = (v: number) => (isMoney ? shown(v / 100, 2) : shown(v));
    const stepUnit = (u: UnitId): UnitId => (u === coin ? major : u);
    const wrong: Mistake[] = [
      mistake((s.d + s.b) / (s.a - s.c), "That adds the two fixed amounts. Take the smaller one away from both sides instead.", 1),
      mistake((s.d - s.b) / (s.a + s.c), "That adds the two rates. Take the smaller from the bigger instead.", 0),
      mistake((s.d - s.b) / s.a, "That divides by only one side's amount of the unknown. Both sides have some, so use the difference of the two.", 2),
      mistake((s.d - s.b) / s.c, "That divides by only one side's amount of the unknown. Both sides have some, so use the difference of the two.", 2),
    ];
    const equalWord = { balance: "balances", plans: "cost the same", savings: "are equal", race: "are level" }[f];
    return {
      story: aside.story,
      question: question[f],
      quantities: aside.quantities,
      asked: x,
      equations: [
        equation("extra = a − c", ["n", "a", "c"], (v) => v.n - (v.a - v.c)),
        equation("gap = d − b", ["g", "d", "b"], (v) => v.g - (v.d - v.b)),
        equation(`a × x + b = c × x + d (the two sides ${equalWord})`, ["x", "g", "n"], (v) => v.n * v.x - v.g),
      ],
      relations: relations("x = (d − b) ÷ (a − c)", ["x = (d + b) ÷ (a − c)", "The smaller fixed amount comes off both sides."], ["x = (d − b) ÷ (a + c)", "The rates are taken away from each other, not added."]),
      steps: [
        step("Take the smaller rate away from both sides.", `${rateStep(s.a)} − ${rateStep(s.c)}`, isMoney ? (s.a - s.c) / 100 : s.a - s.c, stepUnit(units.rate), "n"),
        step("Take the smaller fixed amount away from both sides.", `${rateStep(s.d)} − ${rateStep(s.b)}`, isMoney ? (s.d - s.b) / 100 : s.d - s.b, stepUnit(units.level), "g"),
        step("What is left on each side is a number of x on one side and a fixed amount on the other: divide.", `${rateStep(s.d - s.b)} ÷ ${rateStep(s.a - s.c)}`, s.x, units.x, "x"),
      ],
      idea: "When the unknown is on both sides, take the smaller amount of it away from both, so that it is on one side only.",
      hints: ["Both sides have some of the unknown. Which side has more?", "Take the smaller amount of the unknown away from both sides, then the smaller loose amount away from both.", "Then divide what is left by the number of unknowns."],
      mistakes: sensible(s.x, wrong),
      keyWords: ["perfectly level", "cost the same", "ahead"],
      answer: { kind: "number", value: s.x, unit: units.x, form: "whole", tolerance: EXACT, units: [] },
      scene: { groups: [], props: sidesProps(f, showLevel(s.d)), caption: "Two sides to match", people: c.people },
      diagram: sidesDiagram(f, s, { showLevel, showRate }),
    };
  },
};

function sidesProps(frame: BothFrame, total: string): Prop[] {
  switch (frame) {
    case "balance":
      return [{ kind: "balance-scale" }];
    case "plans":
      return [{ kind: "price-tag" }];
    case "savings":
      return [{ kind: "piggy-bank", label: total }];
    case "race":
      return [{ kind: "running-track" }];
  }
}

function sidesDiagram(frame: BothFrame, s: Sides, text: { showLevel: (v: number) => string; showRate: (v: number) => string }): Draft["diagram"] {
  if (frame === "balance") {
    return { kind: "ratio", sides: [{ label: "left pan", parts: s.a, value: `+ ${s.b} kg` }, { label: "right pan", parts: s.c, value: `+ ${s.d} kg` }] };
  }
  if (frame === "race") {
    return { kind: "number-line", from: 0, to: Math.round(s.d * 1.15), marks: [{ at: s.b, label: text.showLevel(s.b), ref: "b" }, { at: s.d, label: text.showLevel(s.d), ref: "d" }], jumps: [{ from: s.b, to: s.d, label: "gap" }] };
  }
  return { kind: "bar", parts: [{ value: s.a - s.c, label: text.showRate(s.a - s.c), ref: "n" }, { value: Math.max(1, s.d - s.b - (s.a - s.c)), label: "?" }], whole: { value: s.d - s.b, label: `gap: ${text.showLevel(s.d - s.b)}`, ref: "g" } };
}

/* ---------- Perimeters with a side to find ---------- */

type PerimeterFrame = "garden" | "poster" | "sail" | "fence" | "pennant";

const perimeter: Generator = {
  id: "middle.equations.perimeter-side",
  level: "middle",
  topic: TOPIC,
  title: "Round the edge",
  frames: ["garden", "poster", "sail", "fence", "pennant"],
  make(ctx, frame) {
    const f = frame as PerimeterFrame;
    const c = castFor(ctx);
    const imperial = ctx.units === "imperial";
    const roomy = f === "garden" || f === "fence";
    const unit: UnitId = roomy ? (imperial ? "ft" : "m") : imperial ? "in" : "cm";
    const u = ` ${unit}`;
    const x = between(ctx.rng, 3, 15);
    const side = quantity("x", { garden: "width of the bed", poster: "width of the banner", sail: "shortest side of the sail", fence: "width of the paddock", pennant: "length of each equal side" }[f], x, unit, "asked");

    if (f === "garden" || f === "poster") return rectangleOf(ctx, c, f, unit, u, side);
    if (f === "sail") return sailOf(ctx, c, unit, u, side);
    if (f === "fence") return paddockOf(ctx, c, unit, u, side);
    return pennantOf(ctx, c, unit, u, side);
  },
};

function rectangleOf(ctx: MakeContext, c: Cast, frame: "garden" | "poster", unit: UnitId, u: string, side: Quantity): Draft {
  const x = side.value;
  const times = frame === "poster" ? between(ctx.rng, 2, 4) : 0;
  const d = frame === "garden" ? between(ctx.rng, 1, 8) : 0;
  const length = frame === "garden" ? x + d : times * x;
  const P = 2 * (x + length);
  const perimeterQ = quantity("P", "perimeter", P, unit);
  const semi = quantity("s", "half the perimeter", P / 2, unit, "between");
  const extra = quantity("d", "extra length", d, unit);
  const factor = quantity("k", "times as long", times, "none");
  const twoX = quantity("w", "two widths", P / 2 - d, unit, "between");
  const quantities = frame === "garden" ? [perimeterQ, extra, semi, twoX, side] : [perimeterQ, factor, semi, side];
  const story =
    frame === "garden"
      ? [
          para`${c.friend.run} is digging a rectangular vegetable bed. It is ${given(extra, `${d}${u}`)} ${key("longer")} than it is wide.`,
          para`Fencing all the way round it takes exactly ${given(perimeterQ, `${P}${u}`)} of fence.`,
        ]
      : [
          para`${c.local.name}, ${c.local.role}, is making a paper banner for a cake, whose length is ${given(factor, NUMBER_WORDS[times])} its width.`,
          para`The braid sewn all the way round the edge is ${given(perimeterQ, `${P}${u}`)} long.`,
        ];
  const aside = withClosingAside(ctx, quantities, story);
  const wrong: Mistake[] =
    frame === "garden"
      ? [
          mistake(P / 2, "That's the width and the length added: half way round. The width is a part of it.", 0),
          mistake(P / 4, "That treats the bed as a square. The length is longer than the width.", 0),
          mistake((P - d) / 4, "That takes the extra off once, but it is in both lengths.", 0),
          mistake(P / 2 - d, "That's two widths: divide it by two for one.", 1),
        ]
      : [
          mistake(P / 2, "That's the width and the length together. The length is several widths.", 0),
          mistake(P / 4, "That treats the poster as a square. The length is longer than the width.", 0),
          mistake(P / (2 * times), "That counts the width as only the multiple. The width is one part and the length is the rest.", 1),
        ];
  const steps =
    frame === "garden"
      ? [
          step("Half way round is one width and one length.", `${P} ÷ 2`, P / 2, unit, "s"),
          step("Take away the extra length to leave two equal widths.", `${P / 2} − ${d}`, P / 2 - d, unit, "w"),
          step("Share the two widths.", `${P / 2 - d} ÷ 2`, x, unit, "x"),
        ]
      : [step("Half way round is one width and one length.", `${P} ÷ 2`, P / 2, unit, "s"), step(`That's ${times + 1} widths altogether (1 for the width and ${times} for the length).`, `${P / 2} ÷ ${times + 1}`, x, unit, "x")];
  return {
    story: aside.story,
    question: para`How wide is the ${frame === "garden" ? "bed" : "banner"}, in ${asked(unitWords(unit))}?`,
    quantities: aside.quantities,
    asked: side,
    equations:
      frame === "garden"
        ? [
            equation("half the perimeter = P ÷ 2", ["s", "P"], (v) => 2 * v.s - v.P),
            equation("two widths + extra = half the perimeter", ["w", "d", "s"], (v) => v.w + v.d - v.s),
            equation("2 × width = two widths", ["x", "w"], (v) => 2 * v.x - v.w),
          ]
        : [equation("half the perimeter = P ÷ 2", ["s", "P"], (v) => 2 * v.s - v.P), equation("width + length = half the perimeter", ["x", "k", "s"], (v) => v.x + v.k * v.x - v.s)],
    relations: relations(
      frame === "garden" ? "2 × (width + width + extra) = perimeter" : "2 × (width + times × width) = perimeter",
      ["width + length = perimeter", "The perimeter goes all the way round, so it counts each side twice."],
      ["perimeter = width × length", "That's the area of a rectangle, not the distance round it."],
    ),
    steps,
    idea: "A perimeter is the distance all the way round. Half of it is one width plus one length, and the story says how the length is made from the width.",
    hints: ["Draw the rectangle and label the unknown width, then the length in terms of it.", "Half the perimeter is one width plus one length.", frame === "garden" ? "Take the extra length away to leave two widths." : "Count how many widths are in half the perimeter."],
    mistakes: sensible(x, wrong),
    keyWords: ["longer", "twice", "three times", "four times"],
    answer: { kind: "number", value: x, unit, form: "whole", tolerance: EXACT, units: [] },
    scene: { groups: [], props: [{ kind: frame === "garden" ? "garden-bed" : "banner", label: `${P}${u} round` }], caption: "The distance all the way round", people: c.people },
    diagram: {
      kind: "rectangle",
      width: length,
      height: x,
      unit,
      labels: { width: frame === "garden" ? `? + ${d}` : `${times} × ?`, height: "?", inside: `perimeter ${P}${u}` },
      refs: { width: frame === "garden" ? "d" : "k", height: "x", inside: "P" },
    },
  };
}

function sailOf(ctx: MakeContext, c: Cast, unit: UnitId, u: string, side: Quantity): Draft {
  const x = side.value;
  const a = between(ctx.rng, 1, Math.min(6, x));
  const b = between(ctx.rng, a + 1, Math.min(x + a - 1, Math.max(a + 1, 8)));
  const P = 3 * x + a + b;
  const perimeterQ = quantity("P", "perimeter", P, unit);
  const first = quantity("a", "extra on the second side", a, unit);
  const second = quantity("b", "extra on the third side", b, unit);
  const extras = quantity("e", "both extras together", a + b, unit, "between");
  const threeX = quantity("w", "three shortest sides", P - a - b, unit, "between");
  const story = [
    para`${c.friend.run} is stitching a triangular sail for a model boat. Its shortest side is the unknown length.`,
    para`The second side is ${given(first, `${a}${u}`)} ${key("longer")} than the shortest, and the third side is ${given(second, `${b}${u}`)} longer than the shortest. All three sides add up to ${given(perimeterQ, `${P}${u}`)}.`,
  ];
  const quantities = [perimeterQ, first, second, extras, threeX, side];
  const aside = withClosingAside(ctx, quantities, story);
  const wrong: Mistake[] = [
    mistake(P / 3, "That shares the perimeter equally, but the sides are not equal: two of them have extra length.", 0),
    mistake((P - a) / 3, "That takes away only one of the extras. Both longer sides have extra length.", 0),
    mistake(P - a - b, "That's three shortest sides together: divide by three to get one.", 1),
    mistake((P + a + b) / 3, "That adds the extras. They are extra on top, so take them off the perimeter.", 0),
  ];
  return {
    story: aside.story,
    question: para`How long is the ${asked("shortest")} side, in ${unitWords(unit)}?`,
    quantities: aside.quantities,
    asked: side,
    equations: [
      equation("extras = a + b", ["e", "a", "b"], (v) => v.e - v.a - v.b),
      equation("three shortest sides + extras = perimeter", ["w", "e", "P"], (v) => v.w + v.e - v.P),
      equation("3 × shortest = three shortest sides", ["x", "w"], (v) => 3 * v.x - v.w),
    ],
    relations: relations("shortest = (perimeter − extras) ÷ 3", ["shortest = perimeter ÷ 3", "The sides differ, so the perimeter doesn't split into three equal parts."], ["shortest = (perimeter + extras) ÷ 3", "The extras are on top of the shortest side, so take them away."]),
    steps: [
      step("Add the extra lengths.", `${a} + ${b}`, a + b, unit, "e"),
      step("Take them off the perimeter to leave three equal shortest sides.", `${P} − ${a + b}`, P - a - b, unit, "w"),
      step("Share the three equal sides.", `${P - a - b} ÷ 3`, x, unit, "x"),
    ],
    idea: "Each side is the shortest one plus something extra, so take the extras away and what is left is three equal sides.",
    hints: ["Write each side using the shortest side and its extra.", "Add all three sides: you have three shortest sides plus the extras.", "Take the extras away, then divide by three."],
    mistakes: sensible(x, wrong),
    keyWords: ["longer", "shortest"],
    answer: { kind: "number", value: x, unit, form: "whole", tolerance: EXACT, units: [] },
    scene: { groups: [], props: [{ kind: "sail", label: `${P}${u} round` }], caption: "A sail with three different sides", people: c.people },
    diagram: { kind: "triangle", a: x, b: x + a, c: x + b, unit, labels: { a: "?", b: `? + ${a}`, c: `? + ${b}` }, refs: { a: "x", b: "a", c: "b" }, right: false },
  };
}

function paddockOf(ctx: MakeContext, c: Cast, unit: UnitId, u: string, side: Quantity): Draft {
  const x = side.value;
  const length = between(ctx.rng, x + 2, x + 14);
  const P = 2 * (length + x);
  const lengthQ = quantity("L", "length of the paddock", length, unit);
  const perimeterQ = quantity("P", "perimeter", P, unit);
  const twoL = quantity("l2", "both lengths", 2 * length, unit, "between");
  const twoX = quantity("w2", "both widths", P - 2 * length, unit, "between");
  const story = [
    para`${c.friend.run} is fencing a rectangular paddock for a goat. The long sides are each ${given(lengthQ, `${length}${u}`)}.`,
    para`There is ${given(perimeterQ, `${P}${u}`)} of fencing, and ${key("every bit of it")} goes round the edge.`,
  ];
  const quantities = [lengthQ, perimeterQ, twoL, twoX, side];
  const aside = withClosingAside(ctx, quantities, story);
  const wrong: Mistake[] = [
    mistake((P - length) / 2, "That takes away only one length, but a rectangle has two long sides.", 0),
    mistake(P - 2 * length, "That's both short sides together. Divide by two for one.", 1),
    mistake(P / 2, "That's one length and one width together. Take the length away.", 0),
    mistake(P / 4, "That treats the paddock as a square, but its long sides are longer.", 0),
  ];
  return {
    story: aside.story,
    question: para`How wide is the paddock, in ${asked(unitWords(unit))}?`,
    quantities: aside.quantities,
    asked: side,
    equations: [
      equation("both lengths = 2 × L", ["l2", "L"], (v) => v.l2 - 2 * v.L),
      equation("both lengths + both widths = perimeter", ["l2", "w2", "P"], (v) => v.l2 + v.w2 - v.P),
      equation("2 × width = both widths", ["x", "w2"], (v) => 2 * v.x - v.w2),
    ],
    relations: relations("width = (perimeter − 2 × length) ÷ 2", ["width = perimeter − length", "There are two long sides and two short sides to account for."], ["width = perimeter ÷ 4", "That treats all four sides as equal."]),
    steps: [
      step("A rectangle has two long sides.", `2 × ${length}`, 2 * length, unit, "l2"),
      step("What is left of the fencing is the two short sides.", `${P} − ${2 * length}`, P - 2 * length, unit, "w2"),
      step("Share it between the two short sides.", `${P - 2 * length} ÷ 2`, x, unit, "x"),
    ],
    idea: "The fence runs round two long sides and two short sides: take the long ones away and share what is left.",
    hints: ["Sketch the paddock with all four sides labelled.", "How much fence goes along the two long sides?", "Take that away, then share the rest between the two short sides."],
    mistakes: sensible(x, wrong),
    keyWords: ["every bit of it", "long sides"],
    answer: { kind: "number", value: x, unit, form: "whole", tolerance: EXACT, units: [] },
    scene: { groups: [], props: [{ kind: "paddock-fence", label: `${P}${u} of fence` }], caption: "A fence all the way round", people: c.people },
    diagram: { kind: "rectangle", width: length, height: x, unit, labels: { width: `${length}${u}`, height: "?", inside: `perimeter ${P}${u}` }, refs: { width: "L", height: "x", inside: "P" } },
  };
}

function pennantOf(ctx: MakeContext, c: Cast, unit: UnitId, u: string, side: Quantity): Draft {
  const x = side.value;
  const base = between(ctx.rng, 2, 2 * x - 1);
  const P = 2 * x + base;
  const baseQ = quantity("b", "length of the base", base, unit);
  const perimeterQ = quantity("P", "perimeter", P, unit);
  const both = quantity("e", "the two equal sides together", P - base, unit, "between");
  const story = [
    para`${c.local.name}, ${c.local.role}, is cutting a pennant in the shape of an ${key("isosceles")} triangle, with two equal sides and a ${given(baseQ, `${base}${u}`)} base.`,
    para`The edging round the whole pennant is ${given(perimeterQ, `${P}${u}`)} long.`,
  ];
  const quantities = [baseQ, perimeterQ, both, side];
  const aside = withClosingAside(ctx, quantities, story);
  const wrong: Mistake[] = [
    mistake(P - base, "That's both equal sides together. Divide by two for one.", 1),
    mistake(P / 3, "That treats all three sides as equal, but the base is different.", 0),
    mistake((P + base) / 2, "That adds the base. It is part of the edging, so take it away.", 0),
    mistake(P / 2, "That halves the perimeter without taking the base away first.", 0),
  ];
  return {
    story: aside.story,
    question: para`How long is each of the two ${asked("equal")} sides, in ${unitWords(unit)}?`,
    quantities: aside.quantities,
    asked: side,
    equations: [equation("two equal sides + base = perimeter", ["e", "b", "P"], (v) => v.e + v.b - v.P), equation("2 × side = the two equal sides", ["x", "e"], (v) => 2 * v.x - v.e)],
    relations: relations("side = (perimeter − base) ÷ 2", ["side = perimeter ÷ 3", "The base isn't the same length as the other two sides."], ["side = (perimeter + base) ÷ 2", "The base is part of the perimeter: take it away."]),
    steps: [step("Take the base off the edging.", `${P} − ${base}`, P - base, unit, "e"), step("Share the rest between the two equal sides.", `${P - base} ÷ 2`, x, unit, "x")],
    idea: "Take away the side you know and share what is left between the sides that are equal.",
    hints: ["Which sides are equal? Which one is different?", "Take the base off the perimeter first.", "The rest is two equal sides: share it."],
    mistakes: sensible(x, wrong),
    keyWords: ["isosceles"],
    answer: { kind: "number", value: x, unit, form: "whole", tolerance: EXACT, units: [] },
    scene: { groups: [], props: [{ kind: "pennant", label: `${P}${u} round` }], caption: "Two equal sides and a base", people: c.people },
    diagram: { kind: "triangle", a: x, b: x, c: base, unit, labels: { a: "?", b: "?", c: `${base}${u}` }, refs: { a: "x", b: "x", c: "b" }, right: false },
  };
}

export const EQUATIONS: Generator[] = [numberPuzzle, ages, bothSides, perimeter];
