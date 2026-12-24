import { arrangementFor, between, castFor, equation, given, key, mistake, para, quantity, relations, step, things, asked } from "../../author";
import type { Draft, Generator, MakeContext, Prop, PropKind } from "../../types";
import { worldOf } from "../../worlds";
import { containerProp, nearMistakes, plainProp } from "./support";

/*
 * The four operations, the 1981 program's whole repertoire. Its stories
 * (a machine that makes things, a hat by the road, a box in the mail, a
 * bag shared with sisters) are retold here in new words and spread across
 * the story worlds, with the player's names and things dropped in.
 */

/** How many of a thing the story page will count out one by one. */
const COUNTABLE = 24;

/** What holds the things in the picture when there are too many to draw one by one. */
const holderOf = (table: Record<string, PropKind>, frame: string, tooMany: boolean): Prop[] | undefined => (tooMany ? [plainProp(table[frame])] : undefined);

/** The two numbers of a sum, no bigger than the largest number the player chose. */
function addends(ctx: MakeContext) {
  const top = ctx.numberSize;
  return { a: between(ctx.rng, Math.min(2, top), top), b: between(ctx.rng, 1, top) };
}

/* ---------- Adding ---------- */

const addition: Generator = {
  id: "primary.add.more",
  level: "primary",
  topic: "four-operations",
  title: "Some more",
  frames: ["machine", "pocket", "shop", "found", "delivery"],
  make(ctx, frame) {
    const { a, b } = addends(ctx);
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const first = quantity("first", `${c.thing.plural} at the start`, a, "item");
    const more = quantity("more", `${c.thing.plural} added`, b, "item");
    const total = quantity("total", `${c.thing.plural} altogether`, a + b, "item", "asked");
    const tell = {
      machine: () => [
        para`On Monday, ${c.friend.run} built a machine that makes ${c.thing.plural} and packs them into crates. That day it made ${given(first, things(a, c.thing).join(""))}.`,
        para`On Tuesday it made ${given(more)} ${key("more")}.`,
      ],
      pocket: () => [
        para`${w.moments[0]}, ${c.friend.run} checked a bag in ${c.friend.their} coat pocket and found ${given(first, things(a, c.thing).join(""))}.`,
        para`Later ${c.local.name}, ${c.local.role}, gave ${c.friend.them} ${given(more)} ${key("more")}.`,
      ],
      shop: () => [
        para`Yesterday, ${c.friend.run} bought ${given(first, things(a, c.thing).join(""))} ${w.at}.`,
        para`Today ${c.friend.they} went back and bought ${given(more)} ${key("more")}.`,
      ],
      found: () => [
        para`${c.youRun}, you keep a collection of ${c.thing.plural} in a bag, and it has ${given(first)} in it.`,
        para`${c.friend.run} gives you ${given(more)} ${key("more")} for your birthday.`,
      ],
      delivery: () => [
        para`A van brought ${given(first, things(a, c.thing).join(""))} to ${w.places[1]}.`,
        para`An hour later a second van brought ${given(more)} ${key("more")}.`,
      ],
    }[frame as "machine"];
    const owner = frame === "found" ? "you" : frame === "delivery" ? "there" : c.friend.they;
    const question =
      owner === "there"
        ? para`How many ${asked(c.thing.plural)} are there ${key("altogether")}?`
        : owner === "you"
          ? para`How many ${asked(c.thing.plural)} do you have now?`
          : para`How many ${asked(c.thing.plural)} ${c.friend.ask()} have ${key("altogether")}?`;
    return draft({
      story: tell(),
      question,
      quantities: [first, more, total],
      asked: total,
      equations: [equation("total = first + more", ["total", "first", "more"], (v) => v.total - v.first - v.more)],
      relations: relations("altogether = at the start + more", ["altogether = at the start − more", "Taking away makes fewer, but more came."], ["altogether = at the start × more", "Multiplying is for equal groups."]),
      steps: [step("Start with the first number and add the ones that came.", `${a} + ${b}`, a + b, "item", "total")],
      idea: "When more arrive, the total grows: add.",
      hints: ["How many were there to begin with?", `The word "more" is a clue. Does the number go up or down?`],
      mistakes: nearMistakes(a + b, [mistake(Math.abs(a - b), "That's the difference between the two numbers. More arrived, so add them.")]),
      keyWords: ["more", "altogether"],
      value: a + b,
      scene: { groups: a + b <= COUNTABLE ? [{ object: c.thing.id, label: c.thing.name, count: a, arrangement: "row" }, { object: c.thing.id, label: c.thing.name, count: b, arrangement: "row" }] : [], props: holderOf({ machine: "shipping-crate", pocket: "counter-bag", shop: "shopping-bag", found: "counter-bag", delivery: "delivery-van" }, frame, a + b > COUNTABLE), caption: a + b > COUNTABLE ? `${a} and ${b} ${c.thing.plural}: too many to draw them all` : undefined, people: c.people },
      diagram: { kind: "bar", parts: [{ value: a, label: String(a), ref: "first" }, { value: b, label: String(b), ref: "more" }], whole: { value: a + b, label: "?", ref: "total" }, unknown: "whole" },
    });
  },
};

/* ---------- Taking away ---------- */

const subtraction: Generator = {
  id: "primary.subtract.left",
  level: "primary",
  topic: "four-operations",
  title: "How many are left",
  frames: ["birthday", "gave-away", "rolled", "borrowed", "eaten"],
  make(ctx, frame) {
    const top = ctx.numberSize;
    const a = between(ctx.rng, Math.min(3, top), top);
    const b = between(ctx.rng, 1, a - 1 || 1);
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const start = quantity("start", `${c.thing.plural} at the start`, a, "item");
    const gone = quantity("gone", `${c.thing.plural} gone`, b, "item");
    const left = quantity("left", `${c.thing.plural} left`, a - b, "item", "asked");
    const story = {
      birthday: [
        para`For ${c.friend.their} birthday, ${c.friend.run} was given a bag holding ${given(start, things(a, c.thing).join(""))}.`,
        para`By Saturday ${c.friend.they} had ${key("lost")} ${given(gone)} of them.`,
      ],
      "gave-away": [
        para`${c.youRun}, you made ${given(start, things(a, c.thing).join(""))} ${w.at} and packed them in a bag.`,
        para`On the way home you ${key("gave")} ${given(gone)} of them ${key("away")} to ${c.friend.run}.`,
      ],
      rolled: [
        para`${c.friend.run} was carrying ${given(start, things(a, c.thing).join(""))} in a crate past ${w.places[2]}.`,
        para`${c.friend.They} tripped, and ${given(gone)} of them ${key("rolled away")} for ever.`,
      ],
      borrowed: [
        para`${c.local.name}, ${c.local.role}, keeps ${given(start, things(a, c.thing).join(""))} in a cupboard.`,
        para`${c.friend.run} ${key("borrowed")} ${given(gone)} and hasn't brought them back.`,
      ],
      eaten: [
        para`${w.moments[1]}, there were ${given(start, things(a, c.thing).join(""))} on a plate on the table.`,
        para`A suspiciously happy goat ${key("ate")} ${given(gone)} of them.`,
      ],
    }[frame as "birthday"];
    const whose = frame === "gave-away" ? ["do you"] : frame === "borrowed" ? c.local.ask() : c.friend.ask(false);
    const question = frame === "eaten" ? para`How many ${asked(c.thing.plural)} are ${key("left")} on the table?` : para`How many ${asked(c.thing.plural)} ${whose} have ${key("left")}?`;
    return draft({
      story,
      question,
      quantities: [start, gone, left],
      asked: left,
      equations: [equation("left = start − gone", ["left", "start", "gone"], (v) => v.left - (v.start - v.gone))],
      relations: relations("left = at the start − gone", ["left = at the start + gone", "Some went away, so there are fewer, not more."], ["left = at the start ÷ gone", "Nothing is being shared out."]),
      steps: [step("Start with how many there were and take away the ones that went.", `${a} − ${b}`, a - b, "item", "left")],
      idea: "When some go away, take them from what you started with.",
      hints: ["Are there more or fewer at the end than at the start?", "Which number did the story start with?"],
      mistakes: nearMistakes(a - b, [mistake(a + b, "That adds them, but these went away. Take them away instead.")]),
      keyWords: ["left", "lost", "gave away", "rolled away", "ate", "borrowed"],
      value: a - b,
      scene: { groups: a <= COUNTABLE ? [{ object: c.thing.id, label: c.thing.name, count: a - b, arrangement: "row" }, { object: c.thing.id, label: c.thing.name, count: b, arrangement: "row", gone: true }] : [], props: holderOf({ birthday: "counter-bag", "gave-away": "shopping-bag", rolled: "shipping-crate", borrowed: "cupboard", eaten: "plate" }, frame, a > COUNTABLE), caption: a > COUNTABLE ? `${a} ${c.thing.plural}, and ${b} of them gone` : undefined, people: c.people },
      diagram: { kind: "bar", parts: [{ value: a - b, label: "?", ref: "left" }, { value: b, label: String(b), ref: "gone" }], whole: { value: a, label: String(a), ref: "start" }, unknown: 0 },
    });
  },
};

/* ---------- Equal groups ---------- */

/** Numbers for a product: the 1981 program kept them to half and a third of the largest number. */
function factors(ctx: MakeContext) {
  const top = ctx.numberSize;
  const groups = between(ctx.rng, 2, Math.max(2, Math.min(12, Math.floor(top / 2))));
  const each = between(ctx.rng, 2, Math.max(2, Math.min(12, Math.floor(top / 3))));
  return { groups, each };
}

const multiplication: Generator = {
  id: "primary.multiply.groups",
  level: "primary",
  topic: "four-operations",
  title: "Equal groups",
  frames: ["parcel", "tickets", "spaceship", "dug-up", "shelves"],
  make(ctx, frame) {
    const { groups, each } = factors(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const box = ctx.rng.pick(groups * each > 64 ? w.containers.filter((b) => containerProp(b.one)) : w.containers);
    const g = quantity("groups", `${box.many}`, groups, "item");
    const e = quantity("each", `${c.thing.plural} in each ${box.one}`, each, "item");
    const total = quantity("total", `${c.thing.plural} in all`, groups * each, "item", "asked");
    const story = {
      parcel: [
        para`Surprise! ${c.friend.run} posted you ${given(g, `${groups} ${box.many}`)}.`,
        para`There are ${given(e)} ${c.thing.plural} ${key(`in each ${box.one}`)}.`,
      ],
      tickets: [
        para`${c.friend.run} won ${given(g, `${groups} tickets`)} at the fair.`,
        para`Each ticket swaps for ${given(e)} ${c.thing.plural}, so ${c.friend.they} ${c.friend.does("trade")} in ${key("every one")} of them.`,
      ],
      spaceship: [
        para`A small, polite spaceship landed by ${w.places[0]} and left a crate with ${given(g, `${groups} shiny pods`)} in it.`,
        para`When ${c.friend.run} opened them, ${given(e)} ${c.thing.plural} hopped out of ${key("each one")}.`,
      ],
      "dug-up": [
        para`${c.local.name}, ${c.local.role}, dug up a crate holding ${given(g, `${groups} old tins`)}.`,
        para`${key("Every tin")} was packed with ${given(e)} ${c.thing.plural}.`,
      ],
      shelves: [
        para`${c.friend.run} filled ${given(g, `${groups} ${box.many}`)} ${w.at}.`,
        para`${c.friend.They} put ${given(e)} ${c.thing.plural} ${key(`in each ${box.one}`)}.`,
      ],
    }[frame as "parcel"];
    const product = groups * each;
    return draft({
      story,
      question: para`How many ${asked(c.thing.plural)} is that ${key("in all")}?`,
      quantities: [g, e, total],
      asked: total,
      equations: [equation("total = groups × each", ["total", "groups", "each"], (v) => v.total - v.groups * v.each)],
      relations: relations("in all = groups × in each", ["in all = groups + in each", "Adding the two numbers counts the boxes and one box's worth."], ["in all = groups ÷ in each", "Dividing would share them out."]),
      steps: [step("Equal groups: multiply how many groups by how many in each.", `${groups} × ${each}`, product, "item", "total")],
      idea: "Equal groups: multiply how many groups by how many in each.",
      hints: ["How many groups are there? How many in each?", "Could you count in jumps of the same size?"],
      mistakes: nearMistakes(product, [mistake(groups + each, "That adds the groups and the number in one group. Each group has the same, so multiply."), mistake(product - each, "Close: that's one group short. Count every group.")]),
      keyWords: ["in each", "every", "each one", "in all"],
      value: product,
      scene: { groups: product <= 64 ? [{ object: c.thing.id, label: c.thing.name, count: each, groups, arrangement: frame === "spaceship" ? "cans" : frame === "tickets" ? "plates" : frame === "dug-up" ? "cans" : arrangementFor(box.one) }] : [], props: holderOf({ parcel: containerProp(box.one) ?? "shipping-crate", tickets: "counter-bag", spaceship: "shipping-crate", "dug-up": "shipping-crate", shelves: containerProp(box.one) ?? "shipping-crate" }, frame, product > 64), caption: product > 64 ? `${groups} lots of ${each}` : undefined, people: c.people },
      diagram: { kind: "bar", parts: Array.from({ length: groups }, () => ({ value: each, label: String(each), ref: "each" })), whole: { value: product, label: "?", ref: "total" }, unknown: "whole" },
    });
  },
};

/* ---------- Sharing out ---------- */

const division: Generator = {
  id: "primary.divide.share",
  level: "primary",
  topic: "four-operations",
  title: "Sharing out",
  frames: ["bag", "tea-party", "seed-packet", "workshop", "traps"],
  make(ctx, frame) {
    const { groups, each } = factors(ctx);
    const whole = groups * each;
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const all = quantity("all", `${c.thing.plural} to share`, whole, "item");
    const people = quantity("ways", frame === "seed-packet" ? "seeds in each hole" : "shares", groups, "item");
    const share = quantity("share", frame === "seed-packet" ? "holes" : "in each share", each, "item", "asked");
    const friends = groups - 1;
    const story = {
      bag: [
        para`${c.friend.run} found a bag with ${given(all, things(whole, c.thing).join(""))} in it.`,
        para`${c.friend.They} ${key("shared")} them ${key("equally")} with ${friends === 1 ? "a cousin" : `${friends} cousins`}, so ${given(people, `${groups} people`)} get some.`,
      ],
      "tea-party": [
        para`${c.local.name}, ${c.local.role}, handed you a tin of ${given(all, things(whole, c.thing).join(""))}.`,
        para`You ${key("share them out equally")} on plates at a tea party for ${given(people, `${groups} guests`)}, you included.`,
      ],
      "seed-packet": [
        para`A packet holds ${given(all, `${whole} ${c.thing.name} seeds`)}. (Nobody knows what grows from them.)`,
        para`${c.friend.run} plants ${given(people, `${groups} seeds`)} ${key("in each hole")} of soft soil.`,
      ],
      workshop: [
        para`${c.friend.run} packed ${given(all, things(whole, c.thing).join(""))} ${w.at}.`,
        para`${c.friend.They} split them ${key("equally")} between ${given(people, `${groups} crates`)}.`,
      ],
      traps: [
        para`You and ${c.friend.run} caught ${given(all, things(whole, c.thing).join(""))} near ${w.places[3]} and kept them in a bag.`,
        para`You had set ${given(people, `${groups} gentle traps`)}, and they ${key("each")} caught the same number.`,
      ],
    }[frame as "bag"];
    const question = {
      bag: para`How many ${asked(c.thing.plural)} does ${key("each")} person get?`,
      "tea-party": para`How many ${asked(c.thing.plural)} does ${key("each")} guest get?`,
      "seed-packet": para`How many ${asked("holes")} does ${c.friend.run} need?`,
      workshop: para`How many ${asked(c.thing.plural)} go in ${key("each")} crate?`,
      traps: para`How many ${asked(c.thing.plural)} did ${key("each")} trap catch?`,
    }[frame as "bag"];
    return draft({
      story,
      question,
      quantities: [all, people, share],
      asked: share,
      equations: [equation("share = all ÷ ways", ["share", "all", "ways"], (v) => v.share * v.ways - v.all)],
      relations: relations("each = all ÷ how many ways", ["each = all − how many ways", "Taking away doesn't make equal shares."], ["each = all × how many ways", "Multiplying would make more, not share them."]),
      steps: [step("Share the whole into equal parts.", `${whole} ÷ ${groups}`, each, "item", "share")],
      idea: "Sharing equally is dividing: the whole split into equal parts.",
      hints: ["How many are being shared, and between how many?", `Try it the other way: what times ${groups} makes ${whole}?`],
      mistakes: nearMistakes(each, [mistake(whole - groups, "That takes the number of shares away. Sharing splits the whole into equal parts: divide."), ...(frame === "bag" ? [mistake(whole / Math.max(1, friends), `That shares between the ${friends} ${friends === 1 ? "cousin" : "cousins"} only. ${c.friend.Name} gets some too.`)] : [])]),
      keyWords: ["share", "equally", "each", "in each hole"],
      value: each,
      scene: { groups: whole <= 64 ? [{ object: c.thing.id, label: c.thing.name, count: each, groups, arrangement: frame === "seed-packet" ? "holes" : "bags" }] : [], props: holderOf({ bag: "shopping-bag", "tea-party": "plate", "seed-packet": "soil-sacks", workshop: "shipping-crate", traps: "counter-bag" }, frame, whole > 64), caption: whole > 64 ? `${whole} shared ${groups} ways` : undefined, people: c.people },
      diagram: { kind: "bar", parts: Array.from({ length: groups }, (_, i) => ({ value: each, label: i === 0 ? "?" : "", ref: "share" })), whole: { value: whole, label: String(whole), ref: "all" }, unknown: 0 },
    });
  },
};

/* ---------- The shared tail of every four-operations problem ---------- */

type Parts = Omit<Draft, "answer" | "scene"> & { value: number; scene: Draft["scene"] };

/** Whole-number answers, marked exact: the 1981 program wanted the number on the nose. */
function draft({ value, ...rest }: Parts): Draft {
  return { ...rest, answer: { kind: "number", value, unit: "item", form: "whole", tolerance: { kind: "exact" }, units: ["item"] } };
}

export const FOUR_OPERATIONS: Generator[] = [addition, subtraction, multiplication, division];
