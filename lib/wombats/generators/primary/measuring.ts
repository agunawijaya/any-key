import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import { shown } from "../../numbers";
import type { Draft, Generator, MakeContext, Prop, PropKind, Quantity } from "../../types";
import { unitInfo, type UnitId } from "../../units";
import { worldOf } from "../../worlds";
import { nearMistakes, propWith } from "./support";

/*
 * Measuring in metric: length (centimetres and metres), mass (grams and
 * kilograms) and capacity (millilitres and litres). The stories add, compare
 * and take away measures, cut a length or pour a jug into equal parts, and
 * join a measure in big units to one in small units, which is the only place
 * a conversion is needed (1 m = 100 cm, 1 kg = 1000 g, 1 l = 1000 ml).
 * Imperial units are not used in this first stage; the player's choice of
 * system is read but metric is always what the stories speak.
 */

type KindName = "length" | "mass" | "capacity";

type Kind = { small: UnitId; big: UnitId; factor: number; tool: "ruler" | "scale" | "jug"; noun: string };

const KINDS: Record<KindName, Kind> = {
  length: { small: "cm", big: "m", factor: 100, tool: "ruler", noun: "length" },
  mass: { small: "g", big: "kg", factor: 1000, tool: "scale", noun: "mass" },
  capacity: { small: "ml", big: "l", factor: 1000, tool: "jug", noun: "amount" },
};

const LIQUIDS = ["orange juice", "soup", "lemonade", "green paint", "cold tea"];
const DRY_GOODS = ["flour", "sand", "rice", "birdseed", "sugar"];

/** The biggest measure a story uses, whatever the player's largest number. */
const LARGEST_MEASURE = 200;

type Scale = { unit: UnitId; /** The biggest number of steps. */ top: number; /** What one step is worth: grams and millilitres come in tens, as real jugs and bags do. */ step: number };

/**
 * Most measuring stories speak in the small unit; some in the big one, with
 * smaller numbers. Grams and millilitres need numbers big enough to sound
 * real, so a small largest-number gives kilograms and litres instead.
 */
function scaleFor(ctx: MakeContext, kind: Kind, bigOnly = false): Scale {
  const top = Math.min(ctx.numberSize, LARGEST_MEASURE);
  const big: Scale = { unit: kind.big, top: Math.min(top, 20), step: 1 };
  if (kind.factor === 1000) return bigOnly || top < 20 || ctx.rng.float() < 0.3 ? big : { unit: kind.small, top: Math.min(top, 100), step: 10 };
  return bigOnly || ctx.rng.float() < 0.3 ? big : { unit: kind.small, top, step: 1 };
}

/** A measure as the story says it, in words a child reads aloud: "35 centimetres". */
function spelled(q: Quantity) {
  const info = unitInfo(q.unit);
  return given(q, `${shown(q.value)} ${q.value === 1 ? info.one : info.many}`);
}

const INSTRUMENTS: Record<Kind["tool"], PropKind> = { ruler: "tape-measure", scale: "kitchen-scale", jug: "measuring-jug" };

/** The instrument that measures this kind, with a measure the story gives written on it. */
const instrument = (kind: Kind, given: Quantity): Prop[] => [propWith(INSTRUMENTS[kind.tool], given)];

/** A round number just above the value, for the far end of the ruler, jug or scale. */
function scaleEnd(value: number): number {
  for (let magnitude = 1; ; magnitude *= 10) {
    const end = [1, 2, 3, 5, 10].map((m) => m * magnitude).find((candidate) => candidate >= value);
    if (end !== undefined) return end;
  }
}

function dial(kind: Kind, value: number, unit: UnitId, reach = value): Draft["diagram"] {
  return { kind: "measure", tool: kind.tool, value, unit, max: scaleEnd(reach) };
}

const sameUnitRelations = (right: string, wrong: [string, string]) =>
  relations(right, wrong, ["the answer = the first × the second", "Measures are added or taken away. They aren't multiplied."]);

type Parts = Omit<Draft, "answer"> & { value: number; unit: UnitId };

/** Whole-number measures, exact, with the engine offering the unit choices. */
function draft({ value, unit, ...rest }: Parts): Draft {
  return { ...rest, answer: { kind: "number", value, unit, form: "whole", tolerance: { kind: "exact" }, units: [] } };
}

/** Off-by-ten slips in the tens column, the usual wrong answers of adding and taking away. */
const tensSlips = (answer: number, stepIndex: number, what: string) => [
  ...(answer > 10 ? [mistake(answer - 10, `Close, but one ten too few. Check the tens column when you ${what}.`, stepIndex)] : []),
  mistake(answer + 10, `Close, but one ten too many. Check the tens column when you ${what}.`, stepIndex),
];

/* ---------- Putting two measures together ---------- */

const TOTAL_FRAMES: Record<string, KindName> = { ribbons: "length", planks: "length", parcels: "mass", sacks: "mass", jugs: "capacity", tanks: "capacity" };

const total: Generator = {
  id: "primary.measuring.total",
  level: "primary",
  topic: "measuring",
  title: "Measures put together",
  frames: Object.keys(TOTAL_FRAMES),
  make(ctx, frame) {
    const kind = KINDS[TOTAL_FRAMES[frame]];
    const { unit, top, step: size } = scaleFor(ctx, kind);
    const a = between(ctx.rng, Math.min(2, top), top) * size;
    const b = between(ctx.rng, 1, top) * size;
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const liquid = ctx.rng.pick(LIQUIDS);
    const stuff = ctx.rng.pick(DRY_GOODS);
    const first = quantity("first", `first ${kind.noun}`, a, unit);
    const second = quantity("second", `second ${kind.noun}`, b, unit);
    const both = quantity("total", `${kind.noun} altogether`, a + b, unit, "asked");
    const tell = {
      ribbons: () => [para`A red ribbon is ${spelled(first)} long and a blue ribbon is ${spelled(second)} long.`, para`${c.friend.run} ${key("ties")} them end to end.`],
      planks: () => [para`${c.local.name}, ${c.local.role}, laid two planks end to end beside ${w.places[0]}.`, para`One is ${spelled(first)} long and the other is ${spelled(second)} long.`],
      parcels: () => [para`${c.friend.run} put two parcels on the scales ${w.at}.`, para`One ${key("weighed")} ${spelled(first)} and the other ${spelled(second)}.`],
      sacks: () => [para`${c.other.name}, ${c.other.role}, tipped a sack of ${stuff} weighing ${spelled(first)} into a big bin.`, para`Then ${c.other.they} ${key("added")} another sack weighing ${spelled(second)}.`],
      jugs: () => [para`${c.friend.run} poured ${spelled(first)} of ${liquid} into a pan.`, para`Then ${c.friend.they} ${key("poured in")} ${spelled(second)} more.`],
      tanks: () => [para`Two small tanks ${w.at} hold ${spelled(first)} and ${spelled(second)} of ${liquid}.`, para`${c.local.name}, ${c.local.role}, empties both into one big tank.`],
    }[frame as "ribbons"];
    const question = {
      ribbons: para`How ${asked("long")} is the joined ribbon ${key("altogether")}?`,
      planks: para`How ${asked("far")} do the two planks ${key("reach")} ${key("altogether")}?`,
      parcels: para`How ${asked("heavy")} are the two parcels ${key("together")}?`,
      sacks: para`How ${asked("much")} ${stuff} is in the bin ${key("now")}?`,
      jugs: para`How ${asked("much")} ${liquid} is in the pan ${key("now")}?`,
      tanks: para`How ${asked("much")} ${liquid} is in the big tank ${key("altogether")}?`,
    }[frame as "ribbons"];
    const word = unitInfo(unit).many;
    return draft({
      story: tell(),
      question,
      quantities: [first, second, both],
      asked: both,
      equations: [equation("altogether = first + second", ["total", "first", "second"], (v) => v.total - v.first - v.second)],
      relations: sameUnitRelations("altogether = first + second", ["altogether = first − second", "Taking away would find a difference. These are put together."]),
      steps: [step(`Both are in ${word}, so just add.`, `${a} + ${b}`, a + b, unit, "total")],
      idea: "Measures in the same unit add up like ordinary numbers; the unit just comes along.",
      hints: ["Are the two measures being joined, or compared?", `Both are in ${word}. Can you add them straight away?`],
      mistakes: nearMistakes(a + b, [mistake(Math.abs(a - b), "That's the difference. The two are joined together, so add them.", 0), ...tensSlips(a + b, 0, "add")]),
      keyWords: ["altogether", "together", "end to end", "added", "poured in", "now"],
      value: a + b,
      unit,
      scene: { groups: [], props: instrument(kind, first), caption: `Two measures to put together: ${a} and ${b} ${word}`, people: c.people },
      diagram: dial(kind, a, unit, a + b),
    });
  },
};

/* ---------- Which is more, and by how much ---------- */

const DIFFERENCE_FRAMES: Record<string, KindName> = { "long-things": "length", "heavy-things": "mass", kites: "length", flour: "mass", jugs: "capacity", kettles: "capacity" };
const COLOURS = ["red", "blue", "green", "yellow", "purple", "orange"];

const difference: Generator = {
  id: "primary.measuring.difference",
  level: "primary",
  topic: "measuring",
  title: "How much more",
  frames: Object.keys(DIFFERENCE_FRAMES),
  make(ctx, frame) {
    const kind = KINDS[DIFFERENCE_FRAMES[frame]];
    const { unit, top, step: size } = scaleFor(ctx, kind, frame === "heavy-things");
    const smallSteps = between(ctx.rng, 1, Math.max(1, top - 1));
    const smaller = smallSteps * size;
    const bigger = between(ctx.rng, smallSteps + 1, Math.max(smallSteps + 1, top)) * size;
    const gap = bigger - smaller;
    const [bigColour, smallColour] = ctx.rng.shuffle(COLOURS);
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const liquid = ctx.rng.pick(LIQUIDS);
    const stuff = ctx.rng.pick(DRY_GOODS);
    const bigQ = quantity("bigger", `the bigger ${kind.noun}`, bigger, unit);
    const smallQ = quantity("smaller", `the smaller ${kind.noun}`, smaller, unit);
    const gapQ = quantity("gap", "the difference", gap, unit, "asked");
    const bigFirst = ctx.rng.float() < 0.5;
    const [firstQ, secondQ, firstColour, secondColour] = bigFirst ? [bigQ, smallQ, bigColour, smallColour] : [smallQ, bigQ, smallColour, bigColour];
    const tell = {
      "long-things": () => [para`${c.friend.run} measured two ${c.thing.plural} ${w.at}.`, para`The ${firstColour} one was ${spelled(firstQ)} long and the ${secondColour} one was ${spelled(secondQ)} long.`],
      "heavy-things": () => [para`${c.friend.run} weighed two ${c.thing.plural} ${w.at}.`, para`The ${firstColour} one weighed ${spelled(firstQ)} and the ${secondColour} one weighed ${spelled(secondQ)}.`],
      kites: () => [para`${c.friend.run} flew two kites on the hill behind ${w.places[0]}.`, para`The ${firstColour} kite's string was ${spelled(firstQ)} long and the ${secondColour} kite's string was ${spelled(secondQ)} long.`],
      flour: () => [para`${c.local.name}, ${c.local.role}, weighed two sacks of ${stuff}.`, para`The ${firstColour} sack held ${spelled(firstQ)} and the ${secondColour} sack held ${spelled(secondQ)}.`],
      jugs: () => [para`Two jugs of ${liquid} stood on a shelf ${w.at}.`, para`The ${firstColour} jug held ${spelled(firstQ)} and the ${secondColour} jug held ${spelled(secondQ)}.`],
      kettles: () => [para`${c.other.name}, ${c.other.role}, filled two kettles with water.`, para`The ${firstColour} kettle took ${spelled(firstQ)} and the ${secondColour} kettle took ${spelled(secondQ)}.`],
    }[frame as "kites"];
    const question = {
      "long-things": para`How much ${asked("longer")} was the ${bigColour} one?`,
      "heavy-things": para`How much ${asked("heavier")} was the ${bigColour} one?`,
      kites: para`How much ${asked("longer")} was the ${bigColour} kite's string?`,
      flour: para`How much ${asked("more")} ${stuff} was in the ${bigColour} sack?`,
      jugs: para`How much ${asked("more")} ${liquid} did the ${bigColour} jug hold?`,
      kettles: para`How much ${asked("less")} water went into the ${smallColour} kettle?`,
    }[frame as "kites"];
    const word = unitInfo(unit).many;
    return draft({
      story: tell(),
      question,
      quantities: [firstQ, secondQ, gapQ],
      asked: gapQ,
      equations: [equation("difference = bigger − smaller", ["gap", "bigger", "smaller"], (v) => v.gap - (v.bigger - v.smaller))],
      relations: sameUnitRelations("difference = bigger − smaller", ["difference = bigger + smaller", "Adding finds how much they come to together, not how much one has over the other."]),
      steps: [step(`Take the smaller ${kind.noun} from the bigger one: both are in ${word}.`, `${bigger} − ${smaller}`, gap, unit, "gap")],
      idea: "To find how much more, take the smaller measure away from the bigger one.",
      hints: ["Which of the two is the bigger measure?", "How much more is that? Count up from the smaller one, or take it away."],
      mistakes: nearMistakes(gap, [mistake(bigger + smaller, "That adds them. The question asks how much more one is than the other.", 0), ...tensSlips(gap, 0, "take away")]),
      keyWords: ["longer", "heavier", "more", "less", "how much"],
      value: gap,
      unit,
      scene: { groups: [], props: instrument(kind, firstQ), caption: `One measures ${bigger} ${word}, the other ${smaller}`, people: c.people },
      diagram: dial(kind, bigger, unit),
    });
  },
};

/* ---------- Using some up ---------- */

const LEFT_FRAMES: Record<string, KindName> = { rope: "length", bread: "mass", glasses: "capacity", tape: "length", barrow: "mass", leak: "capacity" };

const whatIsLeft: Generator = {
  id: "primary.measuring.left",
  level: "primary",
  topic: "measuring",
  title: "How much is left",
  frames: Object.keys(LEFT_FRAMES),
  make(ctx, frame) {
    const kind = KINDS[LEFT_FRAMES[frame]];
    const { unit, top, step: size } = scaleFor(ctx, kind);
    const startSteps = between(ctx.rng, Math.min(3, top), top);
    const start = startSteps * size;
    const used = between(ctx.rng, 1, startSteps - 1) * size;
    const left = start - used;
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const liquid = ctx.rng.pick(LIQUIDS);
    const stuff = ctx.rng.pick(DRY_GOODS);
    const startQ = quantity("start", `${kind.noun} at the start`, start, unit);
    const usedQ = quantity("used", `${kind.noun} used`, used, unit);
    const leftQ = quantity("left", `${kind.noun} left`, left, unit, "asked");
    const tell = {
      rope: () => [para`${c.friend.run} had a rope ${spelled(startQ)} long.`, para`${c.friend.They} ${key("cut off")} ${spelled(usedQ)} to tie up a very large parcel.`],
      bread: () => [para`${c.local.name}, ${c.local.role}, opened a bag holding ${spelled(startQ)} of ${stuff}.`, para`The first batch ${key("used")} ${spelled(usedQ)}.`],
      glasses: () => [para`A jug ${w.at} held ${spelled(startQ)} of ${liquid}.`, para`${c.friend.run} ${key("poured")} ${spelled(usedQ)} of it into glasses.`],
      tape: () => [para`A roll of sticky tape was ${spelled(startQ)} long.`, para`${c.other.name}, ${c.other.role}, ${key("used")} ${spelled(usedQ)} of it to mend a kite.`],
      barrow: () => [para`${c.youRun}, you filled a wheelbarrow with ${spelled(startQ)} of ${stuff}.`, para`Half way to ${w.places[1]} you ${key("tipped out")} ${spelled(usedQ)}.`],
      leak: () => [para`A tank of ${liquid} held ${spelled(startQ)}.`, para`A small ${key("leak")} let ${spelled(usedQ)} drip away before anyone noticed.`],
    }[frame as "rope"];
    const question = {
      rope: para`How much rope was ${asked("left")}?`,
      bread: para`How much ${stuff} was ${asked("left")} in the bag?`,
      glasses: para`How much ${liquid} was ${asked("left")} in the jug?`,
      tape: para`How much tape was ${asked("left")} on the roll?`,
      barrow: para`How much ${stuff} was ${asked("left")} in the wheelbarrow?`,
      leak: para`How much ${liquid} was ${asked("left")} in the tank?`,
    }[frame as "rope"];
    const word = unitInfo(unit).many;
    return draft({
      story: tell(),
      question,
      quantities: [startQ, usedQ, leftQ],
      asked: leftQ,
      equations: [equation("left = start − used", ["left", "start", "used"], (v) => v.left - (v.start - v.used))],
      relations: sameUnitRelations("left = at the start − used", ["left = at the start + used", "Some was used up, so there is less, not more."]),
      steps: [step("Take away what was used from what there was at the start.", `${start} − ${used}`, left, unit, "left")],
      idea: "What is left is what you began with, take away what was used.",
      hints: ["Is there more or less at the end than at the start?", "Which of the two numbers did the story start with?"],
      mistakes: nearMistakes(left, [mistake(start + used, "That adds them. Some was used up, so take it away instead.", 0), ...tensSlips(left, 0, "take away")]),
      keyWords: ["left", "cut off", "used", "poured", "tipped out", "leak"],
      value: left,
      unit,
      scene: { groups: [], props: instrument(kind, startQ), caption: `${start} ${word} to begin with, and some of it gone`, people: c.people },
      diagram: dial(kind, start, unit),
    });
  },
};

/* ---------- Equal pieces and equal cups ---------- */

type Piecing = { kind: KindName; asks: "each" | "count" };

const PIECING_FRAMES: Record<string, Piecing> = {
  "ribbon-cut": { kind: "length", asks: "each" },
  cups: { kind: "capacity", asks: "count" },
  "litre-jug": { kind: "capacity", asks: "count" },
  bags: { kind: "mass", asks: "count" },
  "grain-share": { kind: "mass", asks: "each" },
  "paint-pots": { kind: "capacity", asks: "each" },
};

/** Cup sizes in millilitres that make whole cups from a litre. */
const CUP_SIZES = [100, 125, 200, 250, 500];

const equalPieces: Generator = {
  id: "primary.measuring.equal-pieces",
  level: "primary",
  topic: "measuring",
  title: "Equal pieces and cups",
  frames: Object.keys(PIECING_FRAMES),
  make(ctx, frame) {
    const { kind: kindName, asks } = PIECING_FRAMES[frame];
    const kind = KINDS[kindName];
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const liquid = ctx.rng.pick(LIQUIDS);
    const stuff = ctx.rng.pick(DRY_GOODS);
    const litreJug = frame === "litre-jug";
    const cupsFrame = frame === "cups" || litreJug;
    const scale = scaleFor(ctx, kind);
    const count = cupsFrame ? between(ctx.rng, 3, 8) : between(ctx.rng, 2, Math.min(9, Math.max(2, Math.floor(scale.top / 2))));
    const unit = cupsFrame ? kind.small : scale.unit;
    const eachMax = Math.max(1, Math.floor(scale.top / count));
    const cup = ctx.rng.pick(CUP_SIZES);
    const jugLitres = litreJug ? between(ctx.rng, 1, 3) : 0;
    const countForLitre = (jugLitres * 1000) / cup;
    const eachValue = cupsFrame ? cup : between(ctx.rng, Math.min(2, eachMax), eachMax) * scale.step;
    const pieces = litreJug ? countForLitre : count;
    const wholeValue = litreJug ? jugLitres : eachValue * count;
    const wholeUnit: UnitId = litreJug ? "l" : unit;
    const eachUnit: UnitId = cupsFrame ? "ml" : unit;
    const wholeQ = quantity("whole", `${kind.noun} to divide`, wholeValue, wholeUnit);
    const eachQ = quantity("each", `${kind.noun} in each one`, eachValue, eachUnit, asks === "each" ? "asked" : "given");
    const countQ = quantity("count", frame === "cups" || litreJug ? "cups" : "pieces", pieces, "item", asks === "count" ? "asked" : "given");
    const askedQ = asks === "each" ? eachQ : countQ;
    const wholeWord = unitInfo(wholeUnit).many;
    const eachWord = unitInfo(eachUnit).many;
    const tell = {
      "ribbon-cut": () => [para`${c.local.name}, ${c.local.role}, had a ribbon ${spelled(wholeQ)} long.`, para`${c.local.They} ${key("cut it")} into ${given(countQ, `${count} equal pieces`)} for a very long line of party hats.`],
      cups: () => [para`A jug held ${spelled(wholeQ)} of ${liquid}.`, para`${c.friend.run} filled cups that each held ${spelled(eachQ)}, right up to the top.`],
      "litre-jug": () => [para`A jug held ${spelled(wholeQ)} of ${liquid}.`, para`${c.friend.run} filled cups that each held ${spelled(eachQ)}, right up to the top.`],
      bags: () => [para`${c.other.name}, ${c.other.role}, had ${spelled(wholeQ)} of ${stuff} to pack.`, para`Every bag was filled with exactly ${spelled(eachQ)}.`],
      "grain-share": () => [para`${c.friend.run} had ${spelled(wholeQ)} of ${stuff}.`, para`${c.friend.They} ${key("shared")} it ${key("equally")} between ${given(countQ, `${count} bags`)}.`],
      "paint-pots": () => [para`A big tin ${w.at} held ${spelled(wholeQ)} of ${liquid}.`, para`${c.youRun}, you ${key("shared")} it ${key("equally")} between ${given(countQ, `${count} small pots`)}.`],
    }[frame as "cups"];
    const question = {
      "ribbon-cut": para`How ${asked("long")} is ${key("each")} piece?`,
      cups: para`How many ${asked("cups")} did ${c.friend.name} ${key("fill")}?`,
      "litre-jug": para`How many ${asked("cups")} did ${c.friend.name} ${key("fill")}?`,
      bags: para`How many ${asked("bags")} could ${c.other.name} ${key("fill")}?`,
      "grain-share": para`How much ${stuff} goes in ${key("each")} bag?`,
      "paint-pots": para`How much ${liquid} goes in ${key("each")} pot?`,
    }[frame as "cups"];
    const inSmall = litreJug ? jugLitres * 1000 : wholeValue;
    const wholeSmall = quantity("wholeSmall", `${kind.noun} to divide, in millilitres`, inSmall, "ml", "between");
    const steps = litreJug
      ? [step("A litre is 1000 millilitres, so change the jug to millilitres first.", `${jugLitres} × 1000`, inSmall, "ml", "wholeSmall"), step("Now see how many cups fit in the jug.", `${inSmall} ÷ ${cup}`, pieces, "item", "count")]
      : asks === "each"
        ? [step("Share the whole into equal parts.", `${wholeValue} ÷ ${count}`, eachValue, eachUnit, "each")]
        : [step(`How many times does one fit into the whole? Both are in ${eachWord}.`, `${wholeValue} ÷ ${eachValue}`, pieces, "item", "count")];
    const scene: Draft["scene"] =
      cupsFrame && pieces <= 24 ? { groups: [{ object: "teacup", label: "cup", count: pieces, arrangement: "row" }], props: instrument(kind, wholeQ), people: c.people } : { groups: [], props: instrument(kind, wholeQ), caption: `${wholeValue} ${wholeWord} to divide`, people: c.people };
    const wholeMistakes = {
      each: [
        mistake(wholeValue - count, "That takes the number of pieces away. Sharing equally means dividing.", 0),
        mistake(count, "That's how many pieces there are. The question asks how big each one is.", 0),
        mistake(wholeValue * count, "Multiplying makes a bigger number. Share the whole into equal parts: divide.", 0),
      ],
      count: [
        mistake(pieces + 1, "One too many: check that this many really fit, with none left over.", 0),
        mistake(pieces - 1, "One too few: there is room for another.", 0),
        mistake(eachValue, "That's the size of one. The question asks how many fit.", 0),
      ],
    }[asks];
    const answer = askedQ.value;
    return draft({
      story: tell(),
      question,
      quantities: litreJug ? [wholeQ, eachQ, wholeSmall, countQ] : [wholeQ, eachQ, countQ],
      asked: askedQ,
      equations: litreJug
        ? [equation("in millilitres = litres × 1000", ["wholeSmall", "whole"], (v) => v.wholeSmall - v.whole * 1000), equation("whole = cup × cups", ["wholeSmall", "each", "count"], (v) => v.wholeSmall - v.each * v.count)]
        : [equation("whole = each × how many", ["whole", "each", "count"], (v) => v.whole - v.each * v.count)],
      relations: relations(asks === "each" ? "each = whole ÷ how many pieces" : "how many = whole ÷ the size of one", ["the answer = whole − the other number", "Taking away doesn't make equal pieces or fill equal cups."], ["the answer = whole × the other number", "Multiplying makes more, not equal parts."]),
      steps,
      idea: asks === "each" ? "Cutting or sharing into equal parts is dividing the whole by the number of parts." : "How many fit is dividing the whole by the size of one, once both are in the same unit.",
      hints: asks === "each" ? ["Is the whole being cut into equal parts? How many parts?", "Which number is the whole, and which is how many parts?"] : ["How big is one cup, or one bag? Is it in the same unit as the whole?", litreJug ? "A litre is 1000 millilitres. Change the jug first." : "How many of the small amount fit into the big one?"],
      mistakes: nearMistakes(answer, [...wholeMistakes, ...(litreJug ? [mistake((jugLitres * 100) / cup, "A litre is 1000 millilitres, not 100.", 0), mistake(1000 / cup, "That's the cups from one litre only. Count the whole jug.", 1)] : [])]),
      keyWords: ["cut", "equal", "shared", "each", "filled", "fill"],
      value: answer,
      unit: askedQ.unit,
      scene,
      diagram: dial(kind, litreJug ? jugLitres : wholeValue, wholeUnit),
    });
  },
};

/* ---------- Big units and small units in one sum ---------- */

const MIXED_FRAMES: Record<string, KindName> = { ribbon: "length", fence: "length", flour: "mass", potatoes: "mass", paint: "capacity", soup: "capacity" };

const mixedUnits: Generator = {
  id: "primary.measuring.mixed-units",
  level: "primary",
  topic: "measuring",
  title: "Metres and centimetres together",
  frames: Object.keys(MIXED_FRAMES),
  make(ctx, frame) {
    const kind = KINDS[MIXED_FRAMES[frame]];
    const top = Math.min(ctx.numberSize, LARGEST_MEASURE);
    const bigAmount = between(ctx.rng, 1, Math.min(9, top));
    const roundSmall = kind.factor === 1000 && top >= 99;
    const smallAmount = roundSmall ? 50 * between(ctx.rng, 1, 19) : between(ctx.rng, 1, Math.min(kind.factor - 1, Math.max(9, top)));
    const asSmall = bigAmount * kind.factor;
    const sum = asSmall + smallAmount;
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const liquid = ctx.rng.pick(LIQUIDS);
    const bigQ = quantity("bigPart", `the part in ${unitInfo(kind.big).many}`, bigAmount, kind.big);
    const smallQ = quantity("smallPart", `the part in ${unitInfo(kind.small).many}`, smallAmount, kind.small);
    const bigAsSmall = quantity("bigAsSmall", `the first part in ${unitInfo(kind.small).many}`, asSmall, kind.small, "between");
    const sumQ = quantity("total", `the total in ${unitInfo(kind.small).many}`, sum, kind.small, "asked");
    const smallWord = unitInfo(kind.small).many;
    const bigWord = unitInfo(kind.big).many;
    const tell = {
      ribbon: () => [para`${c.friend.run} had a red ribbon ${spelled(bigQ)} long and a blue ribbon ${spelled(smallQ)} long.`, para`${c.friend.They} ${key("tied")} them end to end.`],
      fence: () => [para`${c.local.name}, ${c.local.role}, built a fence from two pieces ${w.at}: one ${spelled(bigQ)} long and one ${spelled(smallQ)} long.`],
      flour: () => [para`${c.other.name}, ${c.other.role}, poured ${spelled(bigQ)} of flour into a bowl.`, para`Then ${c.other.they} ${key("added")} ${spelled(smallQ)} more.`],
      potatoes: () => [para`${c.youRun}, you carried a sack of potatoes weighing ${spelled(bigQ)}.`, para`You ${key("put in")} another bag of ${spelled(smallQ)}.`],
      paint: () => [para`${c.friend.run} had ${spelled(bigQ)} of ${liquid} in a bucket.`, para`${c.friend.They} ${key("topped it up")} with ${spelled(smallQ)}.`],
      soup: () => [para`One pot ${w.at} held ${spelled(bigQ)} of soup and a small pot held ${spelled(smallQ)}.`, para`${c.local.name}, ${c.local.role}, tipped both into a giant bowl.`],
    }[frame as "ribbon"];
    const question = {
      ribbon: para`How many ${asked(smallWord)} long is the ribbon ${key("altogether")}?`,
      fence: para`How many ${asked(smallWord)} long is the fence ${key("altogether")}?`,
      flour: para`How many ${asked(smallWord)} of flour are in the bowl ${key("now")}?`,
      potatoes: para`How many ${asked(smallWord)} do the potatoes weigh ${key("altogether")}?`,
      paint: para`How many ${asked(smallWord)} of ${liquid} are in the bucket ${key("now")}?`,
      soup: para`How many ${asked(smallWord)} of soup are in the giant bowl?`,
    }[frame as "ribbon"];
    return draft({
      story: tell(),
      question,
      quantities: [bigQ, smallQ, bigAsSmall, sumQ],
      asked: sumQ,
      equations: [
        equation(`in ${smallWord} = ${bigWord} × ${kind.factor}`, ["bigAsSmall", "bigPart"], (v) => v.bigAsSmall - v.bigPart * kind.factor),
        equation("total = both parts, in the small unit", ["total", "bigAsSmall", "smallPart"], (v) => v.total - v.bigAsSmall - v.smallPart),
      ],
      relations: relations(`change the ${bigWord} to ${smallWord}, then add`, ["add the two numbers as they are", `One is in ${bigWord} and one in ${smallWord}. Change one so both are in the same unit first.`], ["take the small number from the big one", "The two are put together, so add."]),
      steps: [
        step(`1 ${unitInfo(kind.big).one} is ${kind.factor} ${smallWord}, so change the ${bigWord} first.`, `${bigAmount} × ${kind.factor}`, asSmall, kind.small, "bigAsSmall"),
        step(`Now both are in ${smallWord}, so add.`, `${asSmall} + ${smallAmount}`, sum, kind.small, "total"),
      ],
      idea: `You can only add measures in the same unit. 1 ${unitInfo(kind.big).one} = ${kind.factor} ${smallWord}.`,
      hints: ["Are both measures in the same unit?", `How many ${smallWord} are there in 1 ${unitInfo(kind.big).one}?`],
      mistakes: nearMistakes(sum, [
        mistake(bigAmount + smallAmount, `That adds ${bigWord} to ${smallWord} as if they were the same. Change the ${bigWord} first.`, 0),
        mistake(asSmall, `That's only the first part. Don't forget to add the ${smallAmount} ${smallWord}.`, 1),
        mistake(bigAmount * (kind.factor / 10) + smallAmount, `Close: 1 ${unitInfo(kind.big).one} is ${kind.factor} ${smallWord}, not ${kind.factor / 10}.`, 0),
      ]),
      keyWords: ["altogether", "end to end", "added", "now", "tied"],
      value: sum,
      unit: kind.small,
      scene: { groups: [], props: instrument(kind, bigQ), caption: `${bigAmount} ${bigWord} and ${smallAmount} ${smallWord}`, people: c.people },
      diagram: dial(kind, bigAmount, kind.big, sum / kind.factor),
    });
  },
};

export const MEASURING: Generator[] = [total, difference, whatIsLeft, equalPieces, mixedUnits];
