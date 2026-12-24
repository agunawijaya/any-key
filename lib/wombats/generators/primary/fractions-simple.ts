import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import type { Draft, Generator, MakeContext, PropKind, Quantity } from "../../types";
import { worldOf, type World } from "../../worlds";
import { article, capitalise } from "../../words";
import { containerProp, nearMistakes, plainProp } from "./support";

/*
 * Simple fractions: a half, a third, a quarter, a fifth, a tenth, and the
 * two "several parts" ones children meet first (three quarters, two thirds).
 * The stories ask for a fraction of an amount, the whole from one part, what
 * is left once a fraction has gone, and which fraction is left or used.
 * Every amount is built from equal parts, so every answer is a whole number
 * or a plain fraction.
 */

/** How many things the story page will count out one by one. */
const COUNTABLE = 24;

/** The most things a fraction story uses, however large the player's biggest number. */
const LARGEST_AMOUNT = 100;

type Fraction = { n: number; d: number; name: string; piece: string };

const FRACTIONS: Fraction[] = [
  { n: 1, d: 2, name: "half", piece: "half" },
  { n: 1, d: 3, name: "a third", piece: "third" },
  { n: 1, d: 4, name: "a quarter", piece: "quarter" },
  { n: 1, d: 5, name: "a fifth", piece: "fifth" },
  { n: 1, d: 10, name: "a tenth", piece: "tenth" },
  { n: 3, d: 4, name: "three quarters", piece: "quarter" },
  { n: 2, d: 3, name: "two thirds", piece: "third" },
];

/** A fraction whose bottom number fits under the player's biggest number. */
const pickFraction = (ctx: MakeContext): Fraction => ctx.rng.pick(FRACTIONS.filter((f) => f.d <= ctx.numberSize));

/** How many things sit in each equal part, so that the whole is d parts of that size. */
function sizeOfPart(ctx: MakeContext, d: number): number {
  const most = Math.max(1, Math.floor(Math.min(ctx.numberSize, LARGEST_AMOUNT) / d));
  return between(ctx.rng, Math.min(2, most), most);
}

/**
 * A container from the world that isn't also the thing being counted
 * ("baskets in a basket"). When the picture will draw the container, it is one the picture has.
 */
function containerFor(ctx: MakeContext, w: World, c: ReturnType<typeof castFor>, drawn: boolean) {
  const others = w.containers.filter((box) => box.one !== c.thing.name && (!drawn || containerProp(box.one)));
  return ctx.rng.pick(others.length ? others : w.containers);
}

const fractionQuantity = (f: Fraction) => quantity("fraction", "the fraction", f.n / f.d, "ratio");

/** The fraction as the story says it ("a quarter"), marked so the walk can find it. */
const fractionRun = (q: Quantity, f: Fraction, atStart = false) => given(q, atStart ? capitalise(f.name) : f.name);

const countOf = (q: Quantity, plural: string) => given(q, `${q.value} ${plural}`);

const oneRelations = (right: string) =>
  relations(right, ["the part = the whole + the fraction", "A fraction says how much of the amount to take. It isn't added to it."], ["the part = the whole × the bottom number", "That gives more than you started with, and a part is never more than the whole."]);

type Parts = Omit<Draft, "answer" | "scene"> & { value: number; scene: Draft["scene"]; form?: "whole" | "fraction"; unit?: "item" | "ratio" };

/** Whole-number answers (or fractions, where the question wants one), marked exact. */
function draft({ value, form = "whole", unit = "item", ...rest }: Parts): Draft {
  return { ...rest, answer: { kind: "number", value, unit, form, tolerance: { kind: "exact" }, units: [unit] } };
}

/** What the picture shows: the things counted out, or, when there are too many, a prop that holds them. */
function sceneOf(c: ReturnType<typeof castFor>, counts: { count: number; gone?: boolean }[], caption: string, holder: PropKind): Draft["scene"] {
  const total = counts.reduce((sum, g) => sum + g.count, 0);
  const groups = total <= COUNTABLE ? counts.map((g) => ({ object: c.thing.id, label: c.thing.name, count: g.count, arrangement: "row" as const, ...(g.gone ? { gone: true } : {}) })) : [];
  return { groups, props: total > COUNTABLE ? [plainProp(holder)] : undefined, caption: total > COUNTABLE ? caption : undefined, people: c.people };
}

const holderOf = <F extends string>(table: Record<F, PropKind>, frame: string) => table[frame as F];

/* ---------- A fraction of an amount ---------- */

const partOf: Generator = {
  id: "primary.fractions.part-of",
  level: "primary",
  topic: "fractions-simple",
  title: "A fraction of the lot",
  frames: ["eaten", "given", "fell-out", "keep", "sold", "wombat"],
  make(ctx, frame) {
    const f = pickFraction(ctx);
    const size = sizeOfPart(ctx, f.d);
    const amount = f.d * size;
    const part = f.n * size;
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const box = containerFor(ctx, w, c, amount > COUNTABLE);
    const all = quantity("all", `${c.thing.plural} altogether`, amount, "item");
    const fr = fractionQuantity(f);
    const one = quantity("one", `${c.thing.plural} in one ${f.piece}`, size, "item", "between");
    const asksPart = quantity("part", `${c.thing.plural} in the part`, part, "item", "asked");
    const tell = {
      eaten: () => [
        para`${w.moments[0]}, ${c.friend.run} counted ${countOf(all, c.thing.plural)} on a plate ${w.at}.`,
        para`A very hungry goat ${key("ate")} ${fractionRun(fr, f)} of them.`,
      ],
      given: () => [
        para`${c.friend.run} had a bag holding ${countOf(all, c.thing.plural)}.`,
        para`${c.friend.They} ${key("gave")} ${fractionRun(fr, f)} of them to ${c.local.name}, ${c.local.role}.`,
      ],
      "fell-out": () => [
        para`${c.local.name}, ${c.local.role}, packed ${countOf(all, c.thing.plural)} into ${article(box.one)}.`,
        para`On the way to ${w.places[1]}, ${fractionRun(fr, f)} of them ${key("fell out")}.`,
      ],
      keep: () => [
        para`${c.youRun}, you were handed a bag of ${countOf(all, c.thing.plural)}.`,
        para`You decide to ${key("keep")} ${fractionRun(fr, f)} of them and pass the rest on.`,
      ],
      sold: () => [
        para`${c.other.name}, ${c.other.role}, set out ${countOf(all, c.thing.plural)} on a table.`,
        para`${fractionRun(fr, f, true)} of them were ${key("sold")} before lunch.`,
      ],
      wombat: () => [
        para`A wombat wandered through ${w.places[2]} and knocked over a bag holding ${countOf(all, c.thing.plural)}.`,
        para`${fractionRun(fr, f, true)} of them ${key("rolled")} into ${w.places[0]}.`,
      ],
    }[frame as "eaten"];
    const question = {
      eaten: para`How many ${asked(c.thing.plural)} did the goat ${key("eat")}?`,
      given: para`How many ${asked(c.thing.plural)} did ${c.local.name} ${key("get")}?`,
      "fell-out": para`How many ${asked(c.thing.plural)} ${key("fell out")}?`,
      keep: para`How many ${asked(c.thing.plural)} do you ${key("keep")}?`,
      sold: para`How many ${asked(c.thing.plural)} were ${key("sold")}?`,
      wombat: para`How many ${asked(c.thing.plural)} rolled into ${w.places[0]}?`,
    }[frame as "eaten"];
    const steps =
      f.n === 1
        ? [step(`Split the whole into ${f.d} equal parts. One part is ${f.name}.`, `${amount} ÷ ${f.d}`, part, "item", "part")]
        : [
            step(`Split the whole into ${f.d} equal parts: each part is one ${f.piece}.`, `${amount} ÷ ${f.d}`, size, "item", "one"),
            step(`Take ${f.n} of those parts.`, `${size} × ${f.n}`, part, "item", "part"),
          ];
    return draft({
      story: tell(),
      question,
      quantities: f.n === 1 ? [all, fr, asksPart] : [all, fr, one, asksPart],
      asked: asksPart,
      equations: [equation("part = fraction × whole", ["part", "fraction", "all"], (v) => v.part - v.fraction * v.all), ...(f.n === 1 ? [] : [equation("one part = whole ÷ bottom number", ["one", "all"], (v) => v.one * f.d - v.all)])],
      relations: oneRelations("the part = the whole ÷ the bottom number × the top number"),
      steps,
      idea: "The bottom number says how many equal parts to split the amount into. The top number says how many of those parts you take.",
      hints: ["What does the bottom number of the fraction tell you to split the amount into?", f.n === 1 ? "Split the amount into that many equal parts. How many are in one part?" : "Find the size of one part first, then take as many parts as the top number says."],
      mistakes: nearMistakes(part, [
        mistake(amount - part, "That's how many are left over, not the fraction you were asked about.", steps.length - 1),
        mistake(amount * f.d, `Multiplying makes a bigger number than the whole. Split the ${amount} into ${f.d} equal parts instead.`, 0),
        ...(f.n > 1 ? [mistake(size, `That's only one ${f.piece}. The question wants ${f.n} of them.`, 1)] : []),
        ...(f.d !== 2 ? [mistake(amount / 2, "That's half. Look at the bottom number: it says how many equal parts to make.", 0)] : []),
      ]),
      keyWords: ["half", "third", "quarter", "fifth", "tenth", "of them", "eat", "sold", "keep"],
      value: part,
      scene: sceneOf(c, [{ count: amount }], `${amount} ${c.thing.plural}: too many to draw them all`, holderOf({ eaten: "plate", given: "shopping-bag", "fell-out": containerProp(box.one) ?? "shipping-crate", keep: "counter-bag", sold: "round-table", wombat: "shopping-bag" }, frame)),
      diagram: { kind: "fraction", parts: f.d, shaded: f.n, of: amount },
    });
  },
};

/* ---------- The whole, from one part ---------- */

const wholeFromPart: Generator = {
  id: "primary.fractions.whole-from-part",
  level: "primary",
  topic: "fractions-simple",
  title: "Back to the whole",
  frames: ["collection", "magpie", "market", "cracked", "birthday"],
  make(ctx, frame) {
    const f = pickFraction(ctx);
    const size = sizeOfPart(ctx, f.d);
    const amount = f.d * size;
    const part = f.n * size;
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const box = containerFor(ctx, w, c, amount > COUNTABLE);
    const fr = fractionQuantity(f);
    const partQ = quantity("part", `${c.thing.plural} in the part`, part, "item");
    const one = quantity("one", `${c.thing.plural} in one ${f.piece}`, size, "item", "between");
    const all = quantity("all", `${c.thing.plural} altogether`, amount, "item", "asked");
    const tell = {
      collection: () => [
        para`${c.friend.run} keeps a collection of ${c.thing.plural} in a bag.`,
        para`${fractionRun(fr, f, true)} of them are ${key("red")}, and that makes ${countOf(partQ, "red ones")}.`,
      ],
      magpie: () => [
        para`A cheeky magpie ${key("took")} ${fractionRun(fr, f)} of the ${c.thing.plural} on the plate ${w.at}.`,
        para`${c.local.name}, ${c.local.role}, counted what it took: ${given(partQ, `${part} ${c.thing.plural}`)}.`,
      ],
      market: () => [
        para`${c.other.name}, ${c.other.role}, ${key("sold")} ${fractionRun(fr, f)} of ${c.other.their} ${c.thing.plural} from a plate before lunch.`,
        para`That was ${countOf(partQ, c.thing.plural)}.`,
      ],
      cracked: () => [
        para`${fractionRun(fr, f, true)} of the ${c.thing.plural} in ${article(box.one)} turned out to be ${key("cracked")}.`,
        para`There were ${countOf(partQ, "cracked ones")}.`,
      ],
      birthday: () => [
        para`${c.youRun}, you ${key("gave away")} ${fractionRun(fr, f)} of the ${c.thing.plural} in your bag on your birthday.`,
        para`That was ${countOf(partQ, c.thing.plural)}.`,
      ],
    }[frame as "collection"];
    const question = {
      collection: para`How many ${asked(c.thing.plural)} are in the collection ${key("altogether")}?`,
      magpie: para`How many ${asked(c.thing.plural)} were there ${key("to begin with")}?`,
      market: para`How many ${asked(c.thing.plural)} did ${c.other.name} ${key("start with")}?`,
      cracked: para`How many ${asked(c.thing.plural)} were in the ${box.one}?`,
      birthday: para`How many ${asked(c.thing.plural)} did you have ${key("before")} the party?`,
    }[frame as "collection"];
    const steps =
      f.n === 1
        ? [step(`The part is ${f.name}, so the whole is ${f.d} times as many.`, `${part} × ${f.d}`, amount, "item", "all")]
        : [
            step(`The part is ${f.n} equal parts, so share it out to find one ${f.piece}.`, `${part} ÷ ${f.n}`, size, "item", "one"),
            step(`The whole is ${f.d} of those parts.`, `${size} × ${f.d}`, amount, "item", "all"),
          ];
    return draft({
      story: tell(),
      question,
      quantities: f.n === 1 ? [partQ, fr, all] : [partQ, fr, one, all],
      asked: all,
      equations: [equation("part = fraction × whole", ["part", "fraction", "all"], (v) => v.part - v.fraction * v.all), ...(f.n === 1 ? [] : [equation("one part = whole ÷ bottom number", ["one", "all"], (v) => v.one * f.d - v.all)])],
      relations: relations("the whole = the part ÷ the top number × the bottom number", ["the whole = the part ÷ the bottom number", "That would find one equal part, not the whole."], ["the whole = the part + the fraction", "A fraction isn't a number of things to add."]),
      steps,
      idea: "A part is some of the equal pieces of the whole. Find the size of one piece, then count all the pieces.",
      hints: ["The part you know is only some of the equal pieces. How many pieces does it cover?", `The whole is ${f.d} equal pieces. How many things are in one piece?`],
      mistakes: nearMistakes(amount, [
        ...(part % f.d === 0 ? [mistake(part / f.d, `Dividing by ${f.d} goes the wrong way. The part is smaller than the whole, so the whole is more.`, 0)] : []),
        ...(f.n > 1 ? [mistake(part * f.d, `That forgets that ${part} is ${f.n} parts. Find the size of one part first.`, 0)] : []),
        mistake(part + f.d, "Adding the bottom number doesn't rebuild the whole. Think about how many equal parts it takes.", 0),
      ]),
      keyWords: ["half", "third", "quarter", "fifth", "tenth", "of", "altogether", "to begin with"],
      value: amount,
      scene: sceneOf(c, [{ count: part }], `${part} ${c.thing.plural}, and they are only part of the lot`, holderOf({ collection: "counter-bag", magpie: "plate", market: "plate", cracked: containerProp(box.one) ?? "shipping-crate", birthday: "shopping-bag" }, frame)),
      diagram: { kind: "fraction", parts: f.d, shaded: f.n },
    });
  },
};

/* ---------- What is left ---------- */

const restOfAmount: Generator = {
  id: "primary.fractions.left-over",
  level: "primary",
  topic: "fractions-simple",
  title: "What the fraction leaves",
  frames: ["goat", "lent", "rain", "stall", "wombat"],
  make(ctx, frame) {
    const f = pickFraction(ctx);
    const size = sizeOfPart(ctx, f.d);
    const amount = f.d * size;
    const part = f.n * size;
    const left = amount - part;
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const all = quantity("all", `${c.thing.plural} at the start`, amount, "item");
    const fr = fractionQuantity(f);
    const one = quantity("one", `${c.thing.plural} in one ${f.piece}`, size, "item", "between");
    const goneQ = quantity("part", `${c.thing.plural} that went`, part, "item", "between");
    const leftQ = quantity("left", `${c.thing.plural} left`, left, "item", "asked");
    const tell = {
      goat: () => [
        para`There were ${countOf(all, c.thing.plural)} on the table ${w.at}.`,
        para`A suspiciously happy goat ${key("ate")} ${fractionRun(fr, f)} of them.`,
      ],
      lent: () => [
        para`${c.friend.run} owned a bag of ${countOf(all, c.thing.plural)}.`,
        para`${c.friend.They} ${key("lent")} ${fractionRun(fr, f)} of them to ${c.local.name}, ${c.local.role}, and never saw them again.`,
      ],
      rain: () => [
        para`${w.moments[1]}, ${c.local.name}, ${c.local.role}, laid out ${countOf(all, c.thing.plural)} on a table to dry.`,
        para`The rain ${key("ruined")} ${fractionRun(fr, f)} of them.`,
      ],
      stall: () => [
        para`${c.youRun}, you started the morning with ${countOf(all, c.thing.plural)} for sale.`,
        para`By noon you had ${key("sold")} ${fractionRun(fr, f)} of them.`,
      ],
      wombat: () => [
        para`A wombat dug a hole in the flower bed by ${w.places[3]} and ${key("buried")} ${fractionRun(fr, f)} of the ${given(all, `${amount} ${c.thing.plural}`)}.`,
        para`${c.other.name}, ${c.other.role}, watched it happen and did nothing.`,
      ],
    }[frame as "goat"];
    const question = {
      goat: para`How many ${asked(c.thing.plural)} are ${key("left")} on the table?`,
      lent: para`How many ${asked(c.thing.plural)} does ${c.friend.name} still ${key("have")}?`,
      rain: para`How many ${asked(c.thing.plural)} are ${key("left")} to use?`,
      stall: para`How many ${asked(c.thing.plural)} do you have ${key("left")}?`,
      wombat: para`How many ${asked(c.thing.plural)} are ${key("still")} above ground?`,
    }[frame as "goat"];
    const steps = [
      ...(f.n === 1 ? [] : [step(`Split the whole into ${f.d} equal parts: each part is one ${f.piece}.`, `${amount} ÷ ${f.d}`, size, "item", "one")]),
      step(`Work out how many went: ${f.name} of the whole.`, f.n === 1 ? `${amount} ÷ ${f.d}` : `${size} × ${f.n}`, part, "item", "part"),
      step("Take those away from the whole.", `${amount} − ${part}`, left, "item", "left"),
    ];
    return draft({
      story: tell(),
      question,
      quantities: f.n === 1 ? [all, fr, goneQ, leftQ] : [all, fr, one, goneQ, leftQ],
      asked: leftQ,
      equations: [
        equation("part that went = fraction × whole", ["part", "fraction", "all"], (v) => v.part - v.fraction * v.all),
        equation("left = whole − part that went", ["left", "all", "part"], (v) => v.left - (v.all - v.part)),
        ...(f.n === 1 ? [] : [equation("one part = whole ÷ bottom number", ["one", "all"], (v) => v.one * f.d - v.all)]),
      ],
      relations: relations("left = whole − (the fraction of the whole)", ["left = the fraction of the whole", "That's how many went, not how many stayed."], ["left = whole + the fraction of the whole", "Some went away, so there are fewer, not more."]),
      steps,
      idea: "Find the part that went by splitting into equal parts, then take it away from the whole.",
      hints: [`Start by finding ${f.name} of the ${amount}. How many is that?`, "That number went away. What is the question asking for: the ones that went, or the ones that stayed?"],
      mistakes: nearMistakes(left, [
        mistake(part, "Close: that's how many went, not how many are left. Take it away from the whole.", steps.length - 1),
        ...(f.n > 1 ? [mistake(amount - size, `That only takes away one ${f.piece}. The story took ${f.n} of them.`, 1)] : []),
        mistake(amount + part, "Some went, so there are fewer than you started with. Take away instead of adding.", steps.length - 1),
      ]),
      keyWords: ["half", "third", "quarter", "fifth", "tenth", "of them", "left", "ate", "sold"],
      value: left,
      scene: sceneOf(c, [{ count: left }, { count: part, gone: true }], `${amount} ${c.thing.plural}, and some of them gone`, holderOf({ goat: "round-table", lent: "shopping-bag", rain: "round-table", stall: "price-tag", wombat: "garden-bed" }, frame)),
      diagram: { kind: "bar", parts: [{ value: left, label: "?", ref: "left" }, { value: part, label: String(part), ref: "part" }], whole: { value: amount, label: String(amount), ref: "all" }, unknown: 0 },
    });
  },
};

/* ---------- Which fraction ---------- */

type Ask = "left" | "share";

const ASKS: Record<string, Ask> = { "eaten-left": "left", "sold-left": "left", "marbles-left": "left", "painted-share": "share", "red-share": "share", "team-share": "share" };

const whichFraction: Generator = {
  id: "primary.fractions.which-fraction",
  level: "primary",
  topic: "fractions-simple",
  title: "What fraction?",
  frames: Object.keys(ASKS),
  make(ctx, frame) {
    const ask = ASKS[frame];
    const parts = between(ctx.rng, 3, Math.min(10, Math.max(3, ctx.numberSize)));
    const size = sizeOfPart(ctx, parts);
    const total = parts * size;
    const used = between(ctx.rng, 1, parts - 1) * size;
    const left = total - used;
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const all = quantity("all", `${c.thing.plural} altogether`, total, "item");
    const some = quantity("some", ask === "left" ? `${c.thing.plural} that went` : `${c.thing.plural} that count`, used, "item");
    const leftQ = quantity("left", `${c.thing.plural} left`, left, "item", "between");
    const share = ask === "left" ? left : used;
    const answerQ = quantity("fraction", ask === "left" ? "the fraction left" : "the fraction", share / total, "ratio", "asked");
    const tell = {
      "eaten-left": () => [para`A big plate ${w.at} held ${countOf(all, c.thing.plural)}.`, para`${c.friend.run} and ${c.friend.their} cousins ${key("ate")} ${countOf(some, "of them")}.`],
      "sold-left": () => [para`${c.local.name}, ${c.local.role}, had ${countOf(all, c.thing.plural)} to sell.`, para`By closing time ${countOf(some, "of them")} had been ${key("sold")}.`],
      "marbles-left": () => [para`${c.youRun}, you started the game with a bag of ${countOf(all, c.thing.plural)}.`, para`You ${key("lost")} ${countOf(some, "of them")} to ${c.friend.run}.`],
      "painted-share": () => [para`${c.friend.run} had ${countOf(all, c.thing.plural)} and a pot of green paint.`, para`${c.friend.They} painted ${countOf(some, "of them")}.`],
      "red-share": () => [para`${c.other.name}, ${c.other.role}, sorted a bag of ${countOf(all, c.thing.plural)} into a big pile.`, para`${countOf(some, "of them")} were ${key("red")}.`],
      "team-share": () => [para`A delivery brought a crate holding ${countOf(all, c.thing.plural)} ${w.at}.`, para`${countOf(some, "of them")} were ${key("chipped")}.`],
    }[frame as "eaten-left"];
    const question = {
      "eaten-left": para`What ${asked("fraction")} of the ${c.thing.plural} is ${key("left")}?`,
      "sold-left": para`What ${asked("fraction")} of the ${c.thing.plural} is ${key("still")} for sale?`,
      "marbles-left": para`What ${asked("fraction")} of your ${c.thing.plural} do you have ${key("left")}?`,
      "painted-share": para`What ${asked("fraction")} of the ${c.thing.plural} did ${c.friend.name} ${key("paint")}?`,
      "red-share": para`What ${asked("fraction")} of the ${c.thing.plural} are ${key("red")}?`,
      "team-share": para`What ${asked("fraction")} of the ${c.thing.plural} are ${key("chipped")}?`,
    }[frame as "eaten-left"];
    const steps =
      ask === "left"
        ? [
            step("Take away the ones that went to see how many stayed.", `${total} − ${used}`, left, "item", "left"),
            step("Compare what stayed with the whole, and write it in its simplest form.", `${left} ÷ ${total}`, left / total, "ratio", "fraction"),
          ]
        : [step("Put the ones that count over the whole, and write it in its simplest form.", `${used} ÷ ${total}`, used / total, "ratio", "fraction")];
    const wrongKind = ask === "left" ? used / total : left / total;
    return draft({
      story: tell(),
      question,
      quantities: ask === "left" ? [all, some, leftQ, answerQ] : [all, some, answerQ],
      asked: answerQ,
      equations: [...(ask === "left" ? [equation("left = whole − the ones that went", ["left", "all", "some"], (v) => v.left - (v.all - v.some))] : []), equation("fraction = the ones that count ÷ the whole", ask === "left" ? ["fraction", "all", "left"] : ["fraction", "all", "some"], (v) => v.fraction * v.all - (ask === "left" ? v.left : v.some))],
      relations: relations(ask === "left" ? "the fraction left = the ones left ÷ the whole" : "the fraction = the ones that count ÷ the whole", ["the fraction = the ones that count ÷ the ones that don't", "A fraction compares a part with the whole, not with the rest."], ["the fraction = the whole ÷ the ones that count", "That puts the whole on top, which makes more than one whole."]),
      steps,
      idea: "A fraction is a part over the whole: how many of the equal pieces count, out of all of them.",
      hints: ["A fraction has the part on top and the whole on the bottom. What is the whole here?", ask === "left" ? "Work out how many are left first, then write it over the total." : "How many count, out of how many altogether? Then make it as simple as you can."],
      mistakes: nearMistakes(share / total, [
        mistake(wrongKind, ask === "left" ? "That's the fraction that went. The question asks about the ones that stayed." : "That's the fraction that doesn't count. Check which ones the question asks about.", steps.length - 1),
        mistake(share / (total - share), "That compares with the rest, not with the whole. Put the whole on the bottom.", steps.length - 1),
        mistake(1 / parts, "That's one equal part out of all of them. Count how many parts the story means.", steps.length - 1),
      ]),
      keyWords: ["fraction", "left", "ate", "sold", "lost", "red", "chipped", "still"],
      value: share / total,
      form: "fraction",
      unit: "ratio",
      scene: sceneOf(c, [{ count: total }], `${total} ${c.thing.plural}, and ${used} of them are the odd ones out`, holderOf({ "eaten-left": "plate", "sold-left": "price-tag", "marbles-left": "counter-bag", "painted-share": "paint-pots", "red-share": "counter-bag", "team-share": "shipping-crate" }, frame)),
      diagram: { kind: "fraction", parts: parts, shaded: ask === "left" ? parts - used / size : used / size },
    });
  },
};

export const SIMPLE_FRACTIONS: Generator[] = [partOf, wholeFromPart, restOfAmount, whichFraction];
