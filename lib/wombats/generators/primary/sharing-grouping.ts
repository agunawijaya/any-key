import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import type { Diagram, Draft, Generator, MakeContext, PropKind, Quantity } from "../../types";
import { worldOf, type World } from "../../worlds";
import { containerProp, nearMistakes, plainProp } from "./support";

/*
 * Sharing and grouping with whole numbers. A share or a group of a given size
 * rarely comes out even, so the stories leave something over: they ask how
 * many each person gets, how many are left over, how many full boxes can be
 * made, or how many boxes are needed to hold everything (the round-up case).
 * Each problem asks for one of these, never two at once. A last pair of
 * generators lays things out in rows and columns, asking for the total or for
 * the missing row or column count.
 */

/** How many things the story page will count out one by one. */
const COUNTABLE = 24;

/** The biggest share or group size: children meet dozens, not scores. */
const LARGEST_SIZE = 12;

type Division = { size: number; quotient: number; left: number; total: number };

/**
 * A total that doesn't divide evenly: `size` shares or boxes, `quotient` in
 * each (or full boxes), and 1 to size − 1 left over. All of it fits under the
 * player's largest number.
 */
function divisionNumbers(ctx: MakeContext): Division {
  const top = ctx.numberSize;
  const size = between(ctx.rng, 2, Math.min(LARGEST_SIZE, Math.max(2, Math.floor(top / 3))));
  const quotientMax = Math.min(LARGEST_SIZE, Math.max(1, Math.floor((top - (size - 1)) / size)));
  const quotient = between(ctx.rng, Math.min(2, quotientMax), quotientMax);
  const left = between(ctx.rng, 1, size - 1);
  return { size, quotient, left, total: size * quotient + left };
}

type Parts = Omit<Draft, "answer"> & { value: number };

/** Whole-number answers, marked exact. */
function draft({ value, ...rest }: Parts): Draft {
  return { ...rest, answer: { kind: "number", value, unit: "item", form: "whole", tolerance: { kind: "exact" }, units: ["item"] } };
}

type Cast = ReturnType<typeof castFor>;

/**
 * A container from the world that isn't also the thing being packed
 * ("baskets in a basket"). When the picture will draw the container, it is one the picture has.
 */
function containerFor(ctx: MakeContext, w: World, c: Cast, drawn: boolean) {
  const others = w.containers.filter((box) => box.one !== c.thing.name && (!drawn || containerProp(box.one)));
  return ctx.rng.pick(others.length ? others : w.containers);
}

/** Each frame's holder or place, drawn when there is nothing small enough to count out. */
const holderOf = (table: Record<string, PropKind>, frame: string) => plainProp(table[frame]);

/** The things laid out loose when there are few enough to count; a prop and a caption when there are not. */
function looseScene(c: Cast, total: number, usesThing: boolean, holder: ReturnType<typeof plainProp>): Draft["scene"] {
  if (!usesThing) return { groups: [], props: [holder], caption: `${total} of them, and not quite a tidy number`, people: c.people };
  return total <= COUNTABLE
    ? { groups: [{ object: c.thing.id, label: c.thing.name, count: total, arrangement: "row" }], people: c.people }
    : { groups: [], props: [holder], caption: `${total} ${c.thing.plural}: too many to draw them all`, people: c.people };
}

/**
 * The whole as a bar split into what the shares or boxes hold and what is
 * left, with no numbers that would give the answer away. When the leftover is
 * the answer, it carries the question mark.
 */
const handedAndLeft = (division: Division, leftIsAsked = false): Diagram => ({
  kind: "bar",
  parts: [
    { value: division.total - division.left, label: "", ref: "handed" },
    { value: division.left, label: leftIsAsked ? "?" : "", ref: "left" },
  ],
  whole: { value: division.total, label: String(division.total), ref: "total" },
  ...(leftIsAsked ? { unknown: 1 } : {}),
});

const countingStep = (d: Division) => {
  const handed = d.size * d.quotient;
  return step(`Count up in ${d.size}s and stop before you pass the total.`, `${d.size} × ${d.quotient}`, handed, "item", "handed");
};

const commonQuantities = (d: Division, sizeLabel: string, left: Quantity["role"]) => ({
  total: quantity("total", "how many altogether", d.total, "item"),
  size: quantity("size", sizeLabel, d.size, "item"),
  handed: quantity("handed", "how many go in the equal shares", d.size * d.quotient, "item", "between"),
  left: quantity("left", "how many are left over", d.left, "item", left),
});

const sharingRelations = (right: string) =>
  relations(right, ["the answer = the total − the number of shares", "Taking away the number of shares doesn't make equal shares."], ["the answer = the total × the number of shares", "Multiplying makes more, but sharing out makes less."]);

/* ---------- Sharing: how many each ---------- */

const SHARE_FRAMES = ["tea-tin", "cousins", "crates", "team", "friends"];

const sharedEach: Generator = {
  id: "primary.sharing.each",
  level: "primary",
  topic: "sharing-grouping",
  title: "How many each",
  frames: SHARE_FRAMES,
  make(ctx, frame) {
    const d = divisionNumbers(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const box = containerFor(ctx, w, c, d.total > COUNTABLE);
    const q = commonQuantities(d, "how many shares", "between");
    const each = quantity("each", "how many in each share", d.quotient, "item", "asked");
    const things = c.thing.plural;
    const tell = {
      "tea-tin": () => [
        para`A tea tin in the cupboard ${w.at} held ${given(q.total, `${d.total} ${things}`)}.`,
        para`${c.friend.run} ${key("shared")} them ${key("equally")} between ${given(q.size, `${d.size} guests`)}. Whatever couldn't be shared evenly stayed in the tin.`,
      ],
      cousins: () => [
        para`${c.friend.run} found a bag of ${given(q.total, `${d.total} ${things}`)}.`,
        para`${c.friend.They} ${key("dealt")} them out, one at a time, between ${given(q.size, `${d.size} cousins`)}, until there weren't enough left to go round.`,
      ],
      crates: () => [
        para`${c.local.name}, ${c.local.role}, had ${given(q.total, `${d.total} ${things}`)} to store.`,
        para`${c.local.They} filled ${given(q.size, `${d.size} ${box.many}`)} with the same number in each, and left the odd ones on the floor.`,
      ],
      team: () => [
        para`${c.youRun}, you had ${given(q.total, `${d.total} ${things}`)} to give to your team.`,
        para`There were ${given(q.size, `${d.size} players`)}, and everyone had to get the same, so the extras went back in the bag.`,
      ],
      friends: () => [
        para`A wombat dropped a bag of ${given(q.total, `${d.total} ${things}`)} through ${w.places[1]}.`,
        para`${c.friend.run} split them ${key("equally")} between ${given(q.size, `${d.size} friends`)}, ${c.friend.them} included, and put the leftovers back.`,
      ],
    }[frame as "tea-tin"];
    const question = {
      "tea-tin": para`How many ${asked(things)} did ${key("each")} guest get?`,
      cousins: para`How many ${asked(things)} did ${key("each")} cousin end up with?`,
      crates: para`How many ${asked(things)} went in ${key("each")} ${box.one}?`,
      team: para`How many ${asked(things)} did ${key("each")} player get?`,
      friends: para`How many ${asked(things)} did ${key("each")} friend get?`,
    }[frame as "tea-tin"];
    const handed = d.size * d.quotient;
    const steps = [countingStep(d), step("Share what fits equally.", `${handed} ÷ ${d.size}`, d.quotient, "item", "each")];
    return draft({
      story: tell(),
      question,
      quantities: [q.total, q.size, q.handed, q.left, each],
      asked: each,
      equations: [
        equation("each = the whole shares only (total ÷ shares, left over ignored)", ["each", "total", "size"], (v) => v.each - Math.floor(v.total / v.size + 1e-9)),
        equation("shared out = shares × each", ["handed", "size", "each"], (v) => v.handed - v.size * v.each),
        equation("left over = total − shared out", ["left", "total", "handed"], (v) => v.left - (v.total - v.handed)),
      ],
      relations: sharingRelations("each = how many times the shares fit into the total (and some left over)"),
      steps,
      idea: "Sharing equally is dividing, and when it doesn't come out even, what can't be shared is left over.",
      hints: [`How many times can you give everyone one, then another? Try counting in ${d.size}s.`, `What is the biggest number of ${d.size}s that doesn't go past ${d.total}?`],
      mistakes: nearMistakes(d.quotient, [
        mistake(d.quotient + 1, `One too many: ${d.size} × ${d.quotient + 1} is ${d.size * (d.quotient + 1)}, more than there are.`, 0),
        mistake(d.left, "That's how many are left over, not how many each person gets.", 1),
        mistake(d.total - d.size, `That takes the number of shares away. Sharing equally is ${d.total} shared between ${d.size}: divide.`, 0),
        mistake(d.total / d.size, "Dividing gives a part of a thing. You can only give out whole ones, and the rest are left over.", 1),
      ]),
      keyWords: ["shared", "equally", "each", "between", "same number"],
      value: d.quotient,
      scene: looseScene(c, d.total, true, holderOf({ "tea-tin": "cupboard", cousins: "shopping-bag", crates: containerProp(box.one) ?? "shipping-crate", team: "counter-bag", friends: "shopping-bag" }, frame)),
      diagram: handedAndLeft(d),
    });
  },
};

/* ---------- Sharing or grouping: how many are left over ---------- */

const LEFT_FRAMES = ["tea-tin", "cousins", "boxes", "coaches", "teams"];

const leftOver: Generator = {
  id: "primary.sharing.left-over",
  level: "primary",
  topic: "sharing-grouping",
  title: "The ones left over",
  frames: LEFT_FRAMES,
  make(ctx, frame) {
    const d = divisionNumbers(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const box = containerFor(ctx, w, c, d.total > COUNTABLE);
    const q = commonQuantities(d, "the size of a share or a group", "asked");
    const things = c.thing.plural;
    const usesThing = frame !== "coaches" && frame !== "teams";
    const tell = {
      "tea-tin": () => [
        para`A tea tin in the cupboard ${w.at} held ${given(q.total, `${d.total} ${things}`)}.`,
        para`${c.friend.run} ${key("shared")} them ${key("equally")} between ${given(q.size, `${d.size} guests`)}, and nobody was allowed a part of a thing.`,
      ],
      cousins: () => [
        para`${c.friend.run} found a bag of ${given(q.total, `${d.total} ${things}`)}.`,
        para`${c.friend.They} ${key("dealt")} them out, one at a time, between ${given(q.size, `${d.size} cousins`)}, until there weren't enough left to go round.`,
      ],
      boxes: () => [
        para`${c.other.name}, ${c.other.role}, had ${given(q.total, `${d.total} ${things}`)} to pack.`,
        para`Each ${box.one} held exactly ${given(q.size, `${d.size}`)}, and ${c.other.they} filled as many as ${c.other.they} could.`,
      ],
      coaches: () => [
        para`${given(q.total, `${d.total} children`)} turned up at ${w.places[0]} for a trip.`,
        para`Each coach carries exactly ${given(q.size, `${d.size}`)}, and the ${key("full")} coaches left one after another.`,
      ],
      teams: () => [
        para`${given(q.total, `${d.total} players`)} turned up ${w.at} for a match on a wet afternoon.`,
        para`A team needs exactly ${given(q.size, `${d.size} players`)}, and ${c.local.name}, ${c.local.role}, made as many ${key("full")} teams as possible.`,
      ],
    }[frame as "tea-tin"];
    const question = {
      "tea-tin": para`How many ${asked(things)} stayed in the tin?`,
      cousins: para`How many ${asked(things)} were ${key("left over")}?`,
      boxes: para`How many ${asked(things)} were ${key("left over")}, outside the ${box.many}?`,
      coaches: para`How many ${asked("children")} were ${key("left behind")}?`,
      teams: para`How many ${asked("players")} were ${key("left over")} without a team?`,
    }[frame as "tea-tin"];
    const handed = d.size * d.quotient;
    const steps = [countingStep(d), step("Take away the ones that fit to see what is over.", `${d.total} − ${handed}`, d.left, "item", "left")];
    return draft({
      story: tell(),
      question,
      quantities: [q.total, q.size, q.handed, q.left],
      asked: q.left,
      equations: [
        equation("shared out = the most whole shares that fit", ["handed", "total", "size"], (v) => v.handed - v.size * Math.floor(v.total / v.size + 1e-9)),
        equation("left over = total − shared out", ["left", "total", "handed"], (v) => v.left - (v.total - v.handed)),
      ],
      relations: relations("left over = total − (the most whole shares that fit)", ["left over = total ÷ the size of a share", "Dividing tells you how many shares, not how many are left over."], ["left over = total − the size of a share", "Taking away just one share doesn't use up every whole share."]),
      steps,
      idea: "Take away as many whole shares as will fit. What can't make a whole share is what is left over.",
      hints: [`Count in ${d.size}s and stop before you pass ${d.total}. Where do you stop?`, "The ones left over are the ones you didn't count."],
      mistakes: nearMistakes(d.left, [
        mistake(d.quotient, "That's how many shares or full groups you can make. The question asks about what's left over.", 1),
        mistake(d.size - d.left, `That's how many more it would take to make one more whole share. The question asks how many are over.`, 1),
        mistake(d.total - d.size, `That only takes away one share of ${d.size}. Take away all the whole shares that fit.`, 1),
      ]),
      keyWords: ["shared", "equally", "left over", "left behind", "full", "exactly"],
      value: d.left,
      scene: looseScene(c, d.total, usesThing, holderOf({ "tea-tin": "cupboard", cousins: "shopping-bag", boxes: containerProp(box.one) ?? "shipping-crate", coaches: "bus", teams: "scoreboard" }, frame)),
      diagram: handedAndLeft(d, true),
    });
  },
};

/* ---------- Grouping: how many full boxes ---------- */

const FULL_FRAMES = ["packing", "bags", "teams", "bus", "trays"];

const fullBoxes: Generator = {
  id: "primary.grouping.full-boxes",
  level: "primary",
  topic: "sharing-grouping",
  title: "Full boxes",
  frames: FULL_FRAMES,
  make(ctx, frame) {
    const d = divisionNumbers(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const box = containerFor(ctx, w, c, d.total > COUNTABLE);
    const q = commonQuantities(d, "how many in a box", "between");
    const boxes = quantity("boxes", "full boxes", d.quotient, "item", "asked");
    const things = c.thing.plural;
    const tell = {
      packing: () => [
        para`${c.local.name}, ${c.local.role}, had ${given(q.total, `${d.total} ${things}`)} to pack ${w.at}.`,
        para`Each ${box.one} takes exactly ${given(q.size, `${d.size}`)}, and only ${key("full")} ones are sent out.`,
      ],
      bags: () => [
        para`${c.friend.run} put ${given(q.total, `${d.total} ${things}`)} into bags of ${given(q.size, `${d.size}`)}.`,
        para`Anything that didn't fill a bag was eaten on the spot.`,
      ],
      teams: () => [
        para`${given(q.total, `${d.total} players`)} turned up ${w.at} for a match.`,
        para`A team needs exactly ${given(q.size, `${d.size} players`)}, and a team that isn't ${key("full")} can't play.`,
      ],
      bus: () => [
        para`${given(q.total, `${d.total} children`)} queued for the buses at ${w.places[0]}.`,
        para`Every bus seats exactly ${given(q.size, `${d.size}`)}, and the driver only leaves when ${key("every seat")} is taken.`,
      ],
      trays: () => [
        para`${c.other.name}, ${c.other.role}, baked ${given(q.total, `${d.total} ${things}`)}.`,
        para`A plate holds ${given(q.size, `${d.size}`)}, and ${c.other.they} only counts a plate when it's full to the edge.`,
      ],
    }[frame as "packing"];
    const question = {
      packing: para`How many ${asked(`full ${box.many}`)} can ${c.local.name} send out?`,
      bags: para`How many ${asked("full bags")} did ${c.friend.name} make?`,
      teams: para`How many ${asked("full teams")} can play?`,
      bus: para`How many buses leave ${key("full")}?`,
      trays: para`How many ${asked("full plates")} are there?`,
    }[frame as "packing"];
    const handed = d.size * d.quotient;
    const steps = [countingStep(d), step("Count how many full boxes those fill.", `${handed} ÷ ${d.size}`, d.quotient, "item", "boxes")];
    return draft({
      story: tell(),
      question,
      quantities: [q.total, q.size, q.handed, q.left, boxes],
      asked: boxes,
      equations: [
        equation("full boxes = how many whole boxes fit", ["boxes", "total", "size"], (v) => v.boxes - Math.floor(v.total / v.size + 1e-9)),
        equation("packed = boxes × size", ["handed", "boxes", "size"], (v) => v.handed - v.boxes * v.size),
        equation("left over = total − packed", ["left", "total", "handed"], (v) => v.left - (v.total - v.handed)),
      ],
      relations: sharingRelations("full boxes = how many times the box size fits into the total"),
      steps,
      idea: "How many full groups is dividing, and the ones that don't fill a group are left over, not counted.",
      hints: [`How many times does ${d.size} go into ${d.total} without going over?`, "Count up in the size of one box. Where do you have to stop?"],
      mistakes: nearMistakes(d.quotient, [
        mistake(d.quotient + 1, "That counts a box that isn't full. The ones left over don't fill another.", 1),
        mistake(d.left, "That's how many are left over, not how many full boxes there are.", 1),
        mistake(d.total - d.size, "That takes the size of one box away. Find how many boxes fit: divide.", 0),
      ]),
      keyWords: ["full", "each", "exactly", "only", "every seat"],
      value: d.quotient,
      scene: looseScene(c, d.total, frame === "packing" || frame === "bags" || frame === "trays", holderOf({ packing: containerProp(box.one) ?? "shipping-crate", bags: "shopping-bag", teams: "scoreboard", bus: "bus", trays: "plate" }, frame)),
      diagram: handedAndLeft(d),
    });
  },
};

/* ---------- Grouping: how many boxes to hold them all ---------- */

const NEEDED_FRAMES = ["pack-all", "minibuses", "cartons", "benches", "pots"];

const boxesNeeded: Generator = {
  id: "primary.grouping.boxes-needed",
  level: "primary",
  topic: "sharing-grouping",
  title: "Boxes to hold them all",
  frames: NEEDED_FRAMES,
  make(ctx, frame) {
    const d = divisionNumbers(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const box = containerFor(ctx, w, c, d.total > COUNTABLE);
    const q = commonQuantities(d, "how many in a box", "between");
    const needed = d.quotient + 1;
    const boxes = quantity("boxes", "boxes needed", needed, "item", "asked");
    const things = c.thing.plural;
    const tell = {
      "pack-all": () => [
        para`${c.local.name}, ${c.local.role}, had ${given(q.total, `${d.total} ${things}`)} to pack ${w.at}.`,
        para`Each ${box.one} holds at most ${given(q.size, `${d.size}`)}, and ${key("every one")} had to go in a ${box.one}.`,
      ],
      minibuses: () => [
        para`${given(q.total, `${d.total} children`)} were going on a trip from ${w.places[0]}.`,
        para`Each minibus seats ${given(q.size, `${d.size}`)}, and nobody was ${key("left behind")}.`,
      ],
      cartons: () => [
        para`${c.friend.run} collected ${given(q.total, `${d.total} ${things}`)}.`,
        para`A carton holds ${given(q.size, `${d.size}`)}, and ${c.friend.they} wanted to carry ${key("all")} of them home.`,
      ],
      benches: () => [
        para`${given(q.total, `${d.total} guests`)} came to the show ${w.at}, under a big banner.`,
        para`Every bench seats ${given(q.size, `${d.size}`)}, and ${key("nobody")} would stand.`,
      ],
      pots: () => [
        para`${c.youRun}, you had ${given(q.total, `${d.total} ${things}`)} to plant.`,
        para`A pot has room for ${given(q.size, `${d.size}`)}, and you wanted ${key("all")} of them in soil by tonight.`,
      ],
    }[frame as "pack-all"];
    const question = {
      "pack-all": para`How many ${asked(box.many)} did ${c.local.name} ${key("need")}?`,
      minibuses: para`How many ${asked("minibuses")} were ${key("needed")}?`,
      cartons: para`How many ${asked("cartons")} did ${c.friend.name} ${key("need")}?`,
      benches: para`How many ${asked("benches")} were ${key("needed")}?`,
      pots: para`How many ${asked("pots")} do you ${key("need")}?`,
    }[frame as "pack-all"];
    const handed = d.size * d.quotient;
    const steps = [
      countingStep(d),
      step("Take away the ones that fit to see what is over.", `${d.total} − ${handed}`, d.left, "item", "left"),
      step("The ones left over still need a box of their own: one more than the full ones.", `${d.quotient} + 1`, needed, "item", "boxes"),
    ];
    return draft({
      story: tell(),
      question,
      quantities: [q.total, q.size, q.handed, q.left, boxes],
      asked: boxes,
      equations: [
        equation("packed full = the most whole boxes that fit", ["handed", "total", "size"], (v) => v.handed - v.size * Math.floor(v.total / v.size + 1e-9)),
        equation("left over = total − packed full", ["left", "total", "handed"], (v) => v.left - (v.total - v.handed)),
        equation("boxes needed = full boxes + one more for the leftovers", ["boxes", "handed", "size", "left"], (v) => v.boxes - (v.handed / v.size + (v.left > 0 ? 1 : 0))),
      ],
      relations: relations("boxes = full boxes, and one more for the ones left over", ["boxes = only the full boxes", "The ones left over need somewhere to go too."], ["boxes = the total − the size of a box", "Taking away one box size doesn't count how many boxes."]),
      steps,
      idea: "When everything must fit, the ones left over still need a box. Work out the full boxes, then add one.",
      hints: [`How many full boxes of ${d.size} do you get from ${d.total}?`, "Are there any left over? Do they need a box too?"],
      mistakes: nearMistakes(needed, [
        mistake(d.quotient, "That's only the full ones. The few left over still need a box of their own.", 2),
        mistake(needed + 1, "That's one box too many: the ones left over all fit in one more.", 2),
        mistake(d.left, "That's how many are left over, not how many boxes are needed.", 1),
      ]),
      keyWords: ["every one", "all", "nobody", "left behind", "needed", "at most"],
      value: needed,
      scene: looseScene(c, d.total, frame === "pack-all" || frame === "cartons" || frame === "pots", holderOf({ "pack-all": containerProp(box.one) ?? "shipping-crate", minibuses: "bus", cartons: "shipping-crate", benches: "banner", pots: "soil-sacks" }, frame)),
      diagram: handedAndLeft(d),
    });
  },
};

/* ---------- Arrays: rows and columns ---------- */

type Array2D = { rows: number; columns: number; total: number };

/** Rows and columns whose product stays under the player's largest number, or 100 at most. */
function arrayNumbers(ctx: MakeContext): Array2D {
  const cap = Math.min(ctx.numberSize, 100);
  const rows = between(ctx.rng, 2, Math.min(10, Math.max(2, Math.floor(cap / 2))));
  const columnsMax = Math.min(12, Math.max(2, Math.floor(cap / rows)));
  const columns = between(ctx.rng, 2, columnsMax);
  return { rows, columns, total: rows * columns };
}

function arrayScene(c: Cast, a: Array2D, usesThing: boolean, frame: string): Draft["scene"] {
  if (usesThing && a.total <= COUNTABLE * 2) return { groups: [{ object: c.thing.id, label: c.thing.name, count: a.columns, groups: a.rows, arrangement: "shelves" }], people: c.people };
  const place = holderOf({ "lined-up": "mat", seats: "room-floor", tiles: "tiled-floor", orchard: "field-paths", windows: "gable-roof" }, frame);
  return { groups: [], props: [place], caption: `${a.rows} rows of ${a.columns}`, people: c.people };
}

const ARRAY_FRAMES = ["lined-up", "seats", "tiles", "orchard", "windows"];

const arrayTotal: Generator = {
  id: "primary.arrays.total",
  level: "primary",
  topic: "sharing-grouping",
  title: "Rows and columns",
  frames: ARRAY_FRAMES,
  make(ctx, frame) {
    const a = arrayNumbers(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const rows = quantity("rows", "rows", a.rows, "item");
    const columns = quantity("columns", "in each row", a.columns, "item");
    const all = quantity("total", "how many altogether", a.total, "item", "asked");
    const things = c.thing.plural;
    const tell = {
      "lined-up": () => [para`${c.friend.run} lined up ${things} on a mat in ${given(rows, `${a.rows} rows`)}.`, para`There were ${given(columns)} in ${key("every row")}.`],
      seats: () => [para`The seats ${w.at} are set out across the floor in ${given(rows, `${a.rows} rows`)}.`, para`${c.local.name}, ${c.local.role}, counted ${given(columns, `${a.columns} seats`)} in ${key("each row")}.`],
      tiles: () => [para`${c.local.name}, ${c.local.role}, is tiling a floor in ${given(rows, `${a.rows} rows`)}.`, para`${key("Every row")} takes ${given(columns, `${a.columns} tiles`)}.`],
      orchard: () => [para`${c.friend.run} planted a ${ctx.rng.pick(["peach", "plum", "cherry", "lemon"])} orchard in a field with ${given(rows, `${a.rows} rows`)} of trees.`, para`${key("Each row")} has ${given(columns, `${a.columns} trees`)}.`],
      windows: () => [para`A tall building ${w.at} has a sloping roof and ${given(rows, `${a.rows} floors`)}.`, para`${key("Every floor")} has ${given(columns, `${a.columns} windows`)} in a line.`],
    }[frame as "lined-up"];
    const question = {
      "lined-up": para`How many ${asked(things)} are there ${key("altogether")}?`,
      seats: para`How many ${asked("seats")} are there ${key("altogether")}?`,
      tiles: para`How many ${asked("tiles")} does the floor ${key("need")}?`,
      orchard: para`How many ${asked("trees")} are in the orchard ${key("altogether")}?`,
      windows: para`How many ${asked("windows")} does the building have?`,
    }[frame as "lined-up"];
    return draft({
      story: tell(),
      question,
      quantities: [rows, columns, all],
      asked: all,
      equations: [equation("total = rows × in each row", ["total", "rows", "columns"], (v) => v.total - v.rows * v.columns)],
      relations: relations("altogether = rows × in each row", ["altogether = rows + in each row", "Adding counts the rows and one row's worth, not every one."], ["altogether = rows ÷ in each row", "Dividing would split them up, not count them all."]),
      steps: [step("Every row is the same, so multiply the rows by the number in each.", `${a.rows} × ${a.columns}`, a.total, "item", "total")],
      idea: "A grid of equal rows is equal groups: multiply the number of rows by the number in a row.",
      hints: ["How many rows are there, and how many in each?", "You could add up the same number again and again, or multiply."],
      mistakes: nearMistakes(a.total, [
        mistake(a.rows + a.columns, "That adds the number of rows and the number in a row. Every row has the same, so multiply.", 0),
        mistake(a.total - a.columns, "Close: that's one row short. Count every row.", 0),
        mistake(a.total + a.columns, "Close: that's one row too many. Count only the rows there are.", 0),
      ]),
      keyWords: ["rows", "every row", "each row", "altogether", "every floor"],
      value: a.total,
      scene: arrayScene(c, a, frame === "lined-up", frame),
      diagram: { kind: "bar", parts: Array.from({ length: a.rows }, () => ({ value: a.columns, label: String(a.columns), ref: "columns" })), whole: { value: a.total, label: "?", ref: "total" }, unknown: "whole" },
    });
  },
};

const arrayMissing: Generator = {
  id: "primary.arrays.missing",
  level: "primary",
  topic: "sharing-grouping",
  title: "Rows or columns, which is missing",
  frames: ARRAY_FRAMES,
  make(ctx, frame) {
    const a = arrayNumbers(ctx);
    const asksRows = ctx.rng.float() < 0.5;
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const all = quantity("total", "how many altogether", a.total, "item");
    const rows = quantity("rows", "rows", a.rows, "item", asksRows ? "asked" : "given");
    const columns = quantity("columns", "in each row", a.columns, "item", asksRows ? "given" : "asked");
    const things = c.thing.plural;
    const noun = { "lined-up": things, seats: "seats", tiles: "tiles", orchard: "trees", windows: "windows" }[frame as "lined-up"];
    const rowWord = frame === "windows" ? "floor" : "row";
    const on = frame === "windows" ? "on" : "in";
    const rowsWord = frame === "windows" ? "floors" : "rows";
    const opening = {
      "lined-up": () => para`${c.friend.run} laid out ${given(all, `${a.total} ${things}`)} on a mat in neat lines.`,
      seats: () => para`There are ${given(all, `${a.total} seats`)} on the floor ${w.at}.`,
      tiles: () => para`${c.local.name}, ${c.local.role}, has ${given(all, `${a.total} tiles`)} for a floor.`,
      orchard: () => para`${c.friend.run} planted ${given(all, `${a.total} trees`)} in a square-ish orchard field.`,
      windows: () => para`A tall building ${w.at} has a sloping roof and ${given(all, `${a.total} windows`)}.`,
    }[frame as "lined-up"]();
    const detail = asksRows
      ? para`There are ${given(columns, `${a.columns} ${noun}`)} ${on} ${key(`every ${rowWord}`)}, and ${key(`every ${rowWord}`)} is full.`
      : para`They are spread over ${given(rows, `${a.rows} equal ${rowsWord}`)}, with the same number ${on} ${key(`every ${rowWord}`)}.`;
    const question = asksRows
      ? para`How many ${asked(rowsWord)} are there?`
      : para`How many ${asked(noun)} are ${on} ${key(`each ${rowWord}`)}?`;
    const answer = asksRows ? a.rows : a.columns;
    const divisor = asksRows ? a.columns : a.rows;
    return draft({
      story: [opening, detail],
      question,
      quantities: [all, asksRows ? columns : rows, asksRows ? rows : columns],
      asked: asksRows ? rows : columns,
      equations: [equation("total = rows × in each row", ["total", "rows", "columns"], (v) => v.total - v.rows * v.columns)],
      relations: relations(asksRows ? "rows = total ÷ in each row" : "in each row = total ÷ rows", ["the answer = total − the other number", "Taking away doesn't split a grid into equal lines."], ["the answer = total × the other number", "Multiplying makes a number bigger than the whole grid."]),
      steps: [step("Share the total into equal lines.", `${a.total} ÷ ${divisor}`, answer, "item", asksRows ? "rows" : "columns")],
      idea: "A grid has equal rows, so total = rows × in each row. To find a missing one, divide the total by the one you know.",
      hints: ["Rows times the number in each row gives the total. Which of those two do you know?", `What number multiplied by ${divisor} makes ${a.total}?`],
      mistakes: nearMistakes(answer, [
        mistake(a.total - divisor, "That takes one number away from the total. The total is rows times the number in a row: divide.", 0),
        mistake(a.total * divisor, "Multiplying makes a number bigger than the whole grid. Share the total into equal lines instead.", 0),
        mistake(asksRows ? a.columns : a.rows, "That's the number you were told. The question asks for the other one.", 0),
      ]),
      keyWords: ["every row", "each row", "equal", "neat", "full"],
      value: answer,
      scene: arrayScene(c, a, frame === "lined-up", frame),
      diagram: asksRows ? undefined : { kind: "bar", parts: Array.from({ length: a.rows }, (_, i) => ({ value: a.columns, label: i === 0 ? "?" : "", ref: "columns" })), whole: { value: a.total, label: String(a.total), ref: "total" }, unknown: 0 },
    });
  },
};

export const SHARING_GROUPING: Generator[] = [sharedEach, leftOver, fullBoxes, boxesNeeded, arrayTotal, arrayMissing];
