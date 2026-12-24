import { asked, between, castFor, distinctMistakes, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import { withAside } from "../../asides";
import { fraction, shown } from "../../numbers";
import type { Diagram, Draft, Equation, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step, Tolerance } from "../../types";
import type { UnitId } from "../../units";
import { article } from "../../words";
import { worldOf, type World, type WorldId } from "../../worlds";

/*
 * Averages and probability. The first half asks about a short list of
 * numbers: its mean, the value that would reach a target mean, the median and
 * the range. The second half asks about chance: a fraction in lowest terms
 * for a bag of counters, a spinner, a die or a pile of numbered cards, the
 * chance of the opposite outcome, and how many times to expect an outcome in
 * a run of tries. Every list is built backwards from its answer so that the
 * means come out whole and the medians are never the number in the middle of
 * the page.
 */

const TOPIC = "averages-probability";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

const EXACT: Tolerance = { kind: "exact" };

const sumOf = (values: number[]) => values.reduce((total, v) => total + v, 0);

/** The worlds where a rain gauge on the roof is not a joke about the weather. */
const RAINY: WorldId[] = ["farm", "rainforest", "harbour", "school", "construction", "football", "market", "bakery"];

/** A draft with its answer read off the asked quantity: whole when it is whole, otherwise a decimal. */
function withAnswer(parts: Omit<Draft, "answer">): Draft {
  const { value, unit } = parts.asked;
  return { ...parts, answer: { kind: "number", value, unit, form: Number.isInteger(value) ? "whole" : "decimal", tolerance: EXACT, units: [] } };
}

/**
 * A wrong answer a player might really type: not negative, within a factor of
 * forty of the right one, or off by a power of ten. Whole answers compare
 * after rounding, as the engine rounds the mistake that way.
 */
function plausibleMistakes(answer: number, list: Mistake[]): Mistake[] {
  const whole = Number.isInteger(answer);
  const sensible = (wrong: number) => {
    const w = whole ? Math.round(wrong) : wrong;
    if (w <= 0) return false;
    const ratio = w > answer ? w / answer : answer / w;
    if (ratio <= 40) return true;
    const power = Math.log10(ratio);
    return Math.abs(power - Math.round(power)) < 0.01;
  };
  return distinctMistakes(
    answer,
    list.filter((m) => sensible(m.value)),
  );
}

/* ---------- Lists of numbers ---------- */

type Kind = "scores" | "rain" | "heights" | "minutes";

type KindSpec = {
  unit: UnitId;
  /** The range of the mean, and how far a value may stray from it. */
  mean: [number, number];
  spread: number;
  count: [number, number];
  /** What the numbers are called in a label, and what follows a list of them. */
  value: (i: number) => string;
  meanLabel: string;
  after: string;
  prop: (n: number) => Prop;
};

const KINDS: Record<Kind, KindSpec> = {
  scores: { unit: "item", mean: [9, 40], spread: 6, count: [4, 6], value: (i) => `score in round ${i}`, meanLabel: "mean score", after: " points", prop: (n) => ({ kind: "scoreboard", label: `${n} rounds` }) },
  rain: { unit: "mm", mean: [4, 22], spread: 4, count: [5, 7], value: (i) => `rain on day ${i}`, meanLabel: "mean rainfall", after: " mm", prop: (n) => ({ kind: "bar-chart", label: `${n} days` }) },
  heights: { unit: "cm", mean: [40, 170], spread: 14, count: [4, 6], value: (i) => `height of sunflower ${i}`, meanLabel: "mean height", after: " cm", prop: () => ({ kind: "tape-measure" }) },
  minutes: { unit: "min", mean: [14, 55], spread: 9, count: [5, 6], value: (i) => `time on morning ${i}`, meanLabel: "mean time", after: " minutes", prop: (n) => ({ kind: "clock-face", label: `${n} mornings` }) },
};

const KIND_FRAMES: Kind[] = ["scores", "rain", "heights", "minutes"];

/** Whole numbers around `mean` that average to it exactly, at least three of them different. */
function listWithMean(ctx: MakeContext, n: number, mean: number, spread: number): number[] {
  for (let tries = 0; tries < 300; tries++) {
    const rest = Array.from({ length: n - 1 }, () => mean + between(ctx.rng, -spread, spread));
    const last = mean * n - sumOf(rest);
    const all = [...rest, last];
    if (all.every((v) => v >= 1 && Math.abs(v - mean) <= spread * 1.6) && new Set(all).size >= 3) return all;
  }
  return Array.from({ length: n }, () => mean);
}

const valueQuantities = (kind: Kind, values: number[]) => values.map((v, i) => quantity(`x${i + 1}`, KINDS[kind].value(i + 1), v, KINDS[kind].unit));

/** "12, 18, 9 and 21" with each number marked as the quantity it is. */
function listRuns(qs: Quantity[]): Run[] {
  const runs: Run[] = [];
  qs.forEach((q, i) => {
    if (i > 0) runs.push(i === qs.length - 1 ? " and " : ", ");
    runs.push(given(q, shown(q.value)));
  });
  return runs;
}

/** A quantity as plain digits, for stories that put the unit in words. */
const num = (q: Quantity): Run => given(q, shown(q.value));

const addUp = (qs: Quantity[]) => qs.map((q) => q.value).join(" + ");

const sumEquation = (total: string, parts: Quantity[]): Equation =>
  equation(`${total} = all the numbers added`, [total, ...parts.map((q) => q.id)], (v) => v[total] - parts.reduce((s, q) => s + v[q.id], 0));

const barOf = (qs: Quantity[], whole: Quantity): Diagram => ({
  kind: "bar",
  parts: qs.map((q) => ({ value: q.value, label: shown(q.value), ref: q.id })),
  whole: { value: whole.value, label: "total", ref: whole.id },
});

const pictureOf = (kind: Kind, c: Cast, n: number, caption: string) => ({ groups: [], props: [KINDS[kind].prop(n)], caption, people: c.people });

/* ---------- The mean of a list ---------- */

function meanStory({ c, w }: Kit, kind: Kind, xs: Quantity[], count: Quantity): Paragraph[] {
  const list = listRuns(xs);
  const n = xs.length;
  const stories: Record<Kind, Paragraph[]> = {
    scores: [
      para`${c.friend.run} plays ${given(count, `${n} rounds`)} of ring toss ${w.at}, and the ${key("scores")} come out as ${list} points.`,
      para`A scoreboard hangs over the stall, and every round gets its own chalk mark.`,
    ],
    rain: [
      para`${c.local.name}, ${c.local.role}, keeps a rain gauge and chart ${w.at}. Over ${given(count, `${n} days`)} it collects ${list} mm of ${key("rain")}.`,
      para`The gauge is emptied every morning, so each figure is one day on its own.`,
    ],
    heights: [
      para`${c.friend.run} grows ${given(count, `${n} sunflowers`)} in a row ${w.at}. Measured against a tape, their ${key("heights")} are ${list} cm.`,
      para`Nobody has tried to talk them into growing faster.`,
    ],
    minutes: [
      para`Every morning ${c.local.name}, ${c.local.role}, times the walk from ${w.places[0]} to ${w.places[1]}. Over ${given(count, `${n} mornings`)} the ${key("times")} are ${list} minutes.`,
      para`It is the same route every day, with a short wait at the door.`,
    ],
  };
  return stories[kind];
}

const MEAN_QUESTION: Record<Kind, Paragraph> = {
  scores: para`What is the ${asked("mean")} score per round?`,
  rain: para`What is the ${asked("mean")} rainfall per day?`,
  heights: para`What is the ${asked("mean")} height of the sunflowers?`,
  minutes: para`What is the ${asked("mean")} time the walk takes?`,
};

const theMean: Generator = {
  id: "middle.avg.mean",
  level: "middle",
  topic: TOPIC,
  title: "The mean",
  frames: KIND_FRAMES,
  frameWorlds: { rain: RAINY },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const spec = KINDS[frame as Kind];
    const n = between(ctx.rng, ...spec.count);
    const average = between(ctx.rng, ...spec.mean);
    return meanOf(kit, frame as Kind, listWithMean(ctx, n, average, spec.spread), average);
  },
};

function meanOf(kit: Kit, kind: Kind, values: number[], average: number): Draft {
  const spec = KINDS[kind];
  const n = values.length;
  const xs = valueQuantities(kind, values);
  const count = quantity("count", "how many numbers", n, "item");
  const total = quantity("sum", "total of the numbers", sumOf(values), spec.unit, "between");
  const mean = quantity("mean", spec.meanLabel, average, spec.unit, "asked");
  const told = withAside(kit.ctx, [...xs, count, total, mean], meanStory(kit, kind, xs, count));
  return withAnswer({
    story: told.story,
    question: MEAN_QUESTION[kind],
    quantities: told.quantities,
    asked: mean,
    equations: [sumEquation("sum", xs), equation("mean × how many = total", ["mean", "count", "sum"], (v) => v.mean * v.count - v.sum)],
    relations: relations(
      "mean = total ÷ how many numbers",
      ["mean = total × how many numbers", "The mean is each number's fair share, so it can't be bigger than the biggest number."],
      ["mean = total ÷ (how many − 1)", "Share the total between every number in the list, counting all of them."],
      ["mean = the middle number of the list", "That is a different kind of average. The mean uses every number, added up and shared out."],
    ),
    steps: [
      step("Add all the numbers.", addUp(xs), total.value, spec.unit, "sum"),
      step("Share the total out equally.", `${total.value} ÷ ${n}`, average, spec.unit, "mean"),
    ],
    idea: "The mean is what every number would be if the total were shared out equally.",
    hints: ["Add every number in the list first.", "How many numbers are there? That is how many ways the total is shared.", "Mean = total ÷ how many."],
    mistakes: plausibleMistakes(average, [
      mistake(total.value, "That's the total. The mean is that total shared out between the numbers, so divide by how many there are.", 1),
      mistake(total.value / (n + 1), `That divides by ${n + 1}. There are ${n} numbers, so share the total ${n} ways.`, 1),
      mistake(total.value / (n - 1), `That divides by ${n - 1}. Count every number in the list: there are ${n}.`, 1),
      mistake(values[Math.floor(n / 2)], "That's just one of the numbers. The mean uses all of them, added and shared out.", 0),
    ]),
    keyWords: ["scores", "rain", "heights", "times", "mean"],
    scene: pictureOf(kind, kit.c, n, `${n} numbers to share out evenly`),
    diagram: barOf(xs, total),
  });
}

/* ---------- The value that reaches a target mean ---------- */

type NeededText = { story: (kit: Kit, list: Run[], count: Quantity, target: Quantity) => Paragraph[]; question: Paragraph; missingLabel: string };

const NEEDED: Record<Kind, NeededText> = {
  scores: {
    story: ({ c, w }, list, count, target) => [
      para`${c.friend.run} is playing ${given(count, `${count.value} rounds`)} of ring toss ${w.at}. After all but the last round, the ${key("scores")} are ${list} points.`,
      para`${c.friend.They} ${c.friend.does("want")} a ${key("mean")} score of ${num(target)} points over the whole game.`,
    ],
    question: para`What ${asked("score")} does the last round need, to reach that mean?`,
    missingLabel: "score needed in the last round",
  },
  rain: {
    story: ({ c, w }, list, count, target) => [
      para`${c.local.name}, ${c.local.role}, is keeping a rain gauge and chart ${w.at} for ${given(count, `${count.value} days`)}. So far the ${key("rain")} has been ${list} mm on the days before the last one.`,
      para`The forecast is for a ${key("mean")} of ${num(target)} mm a day over the whole spell.`,
    ],
    question: para`How many millimetres of ${asked("rain")} must fall on the last day for that to be true?`,
    missingLabel: "rain needed on the last day",
  },
  heights: {
    story: ({ c, w }, list, count, target) => [
      para`${c.friend.run} grows ${given(count, `${count.value} sunflowers`)} in a row ${w.at}. The first ones measure ${list} cm.`,
      para`${c.friend.They} ${c.friend.does("hope")} that the ${key("mean")} height of the whole row will be ${num(target)} cm.`,
    ],
    question: para`How ${asked("tall")} must the last sunflower grow to make that happen?`,
    missingLabel: "height needed for the last sunflower",
  },
  minutes: {
    story: ({ c, w }, list, count, target) => [
      para`${c.local.name}, ${c.local.role}, times the walk from ${w.places[0]} to ${w.places[1]} over ${given(count, `${count.value} mornings`)}. The first walks took ${list} minutes.`,
      para`${c.local.They} would like the ${key("mean")} time over all the mornings to be ${num(target)} minutes.`,
    ],
    question: para`How many ${asked("minutes")} can the last walk take, to reach that mean?`,
    missingLabel: "time allowed for the last walk",
  },
};

const NEEDED_UNITS: Record<Kind, string> = { scores: "points", rain: "mm", heights: "cm", minutes: "minutes" };

const neededValue: Generator = {
  id: "middle.avg.needed-value",
  level: "middle",
  topic: TOPIC,
  title: "The number that is needed",
  frames: KIND_FRAMES,
  frameWorlds: { rain: RAINY },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const spec = KINDS[frame as Kind];
    const n = between(ctx.rng, Math.max(spec.count[0], 4), spec.count[1]);
    const average = between(ctx.rng, ...spec.mean);
    return needed(kit, frame as Kind, listWithMean(ctx, n, average, spec.spread), average);
  },
};

function needed(kit: Kit, kind: Kind, values: number[], average: number): Draft {
  const spec = KINDS[kind];
  const text = NEEDED[kind];
  const n = values.length;
  const before = valueQuantities(kind, values.slice(0, -1));
  const lastValue = values[n - 1];
  const count = quantity("count", "how many in the whole list", n, "item");
  const target = quantity("target", `target ${spec.meanLabel}`, average, spec.unit);
  const total = quantity("total", "total the whole list must reach", average * n, spec.unit, "between");
  const known = quantity("known", "total so far", sumOf(values) - lastValue, spec.unit, "between");
  const last = quantity("last", text.missingLabel, lastValue, spec.unit, "asked");
  const told = withAside(kit.ctx, [...before, count, target, total, known, last], text.story(kit, listRuns(before), count, target));
  return withAnswer({
    story: told.story,
    question: text.question,
    quantities: told.quantities,
    asked: last,
    equations: [
      equation("total needed = target mean × how many", ["total", "target", "count"], (v) => v.total - v.target * v.count),
      sumEquation("known", before),
      equation("last = total needed − total so far", ["last", "total", "known"], (v) => v.last - (v.total - v.known)),
    ],
    relations: relations(
      "last = (target mean × how many) − total so far",
      ["last = target mean × how many", "That's the total the whole list must reach. What's already there has to come off."],
      ["last = target mean − total so far", "The mean has to be turned into a total first, by multiplying by how many numbers there are."],
      ["last = target mean", "The last number has to make up for the ones before it, so it is rarely the target itself."],
    ),
    steps: [
      step("The whole list must reach the target mean times how many numbers.", `${average} × ${n}`, total.value, spec.unit, "total"),
      step("Add up what is already there.", addUp(before), known.value, spec.unit, "known"),
      step("The last number makes up the difference.", `${total.value} − ${known.value}`, lastValue, spec.unit, "last"),
    ],
    idea: "A mean is a total shared out, so run it backwards: the total is mean × how many, and the missing number is what the others leave over.",
    hints: ["Turn the target mean into the total the whole list must reach.", "How much do the numbers you already have add up to?", "The last number is the total needed minus the total so far."],
    mistakes: plausibleMistakes(lastValue, [
      mistake(total.value, "That's the total for the whole list. The numbers already there are part of it, so take them away.", 2),
      mistake(average * (n - 1) - known.value, `That uses ${n - 1} numbers for the total. The target mean is over all ${n} of them.`, 0),
      mistake(known.value / (n - 1), "That's the mean of the numbers so far. The last one has to pull it up or down to the target.", 1),
      mistake(average, "That's the target itself. The last number has to cover what the others fall short of, or go over.", 0),
    ]),
    keyWords: ["scores", "rain", "mean", "last"],
    scene: pictureOf(kind, kit.c, n, `${n - 1} numbers, and one still to come, aiming at ${average} ${NEEDED_UNITS[kind]}`),
    diagram: {
      kind: "bar",
      parts: [...before.map((q) => ({ value: q.value, label: shown(q.value), ref: q.id })), { value: lastValue, label: "?", ref: "last" }],
      whole: { value: total.value, label: "total needed", ref: "total" },
    },
  });
}

/* ---------- The new mean after one more ---------- */

type NewMeanText = { story: (kit: Kit, before: Quantity, count: Quantity, after: Quantity) => Paragraph[]; question: Paragraph; label: string };

const NEW_MEAN: Record<Kind, NewMeanText> = {
  scores: {
    story: ({ c, w }, before, count, after) => [
      para`After ${given(count, `${count.value} rounds`)} of ring toss ${w.at}, ${c.friend.run}'s ${key("mean")} score is ${num(before)} points.`,
      para`Then ${c.friend.they} ${c.friend.does("play")} one more round, and the mean over all the rounds becomes ${num(after)} points.`,
    ],
    question: para`What ${asked("score")} did that last round bring?`,
    label: "score in the extra round",
  },
  rain: {
    story: ({ c, w }, before, count, after) => [
      para`For ${given(count, `${count.value} days`)} the rain chart ${w.at} has shown a ${key("mean")} of ${num(before)} mm a day, as ${c.local.name}, ${c.local.role}, keeps the log.`,
      para`After one more day the mean over all the days so far is ${num(after)} mm.`,
    ],
    question: para`How many millimetres of ${asked("rain")} fell on that last day?`,
    label: "rain on the extra day",
  },
  heights: {
    story: ({ c, w }, before, count, after) => [
      para`${given(count, `${count.value} sunflowers`)} stand in a row ${w.at}, with a ${key("mean")} height of ${num(before)} cm.`,
      para`${c.friend.run} plants one more at the end of the row. Now the mean height of the whole row is ${num(after)} cm.`,
    ],
    question: para`How ${asked("tall")} is the new sunflower?`,
    label: "height of the new sunflower",
  },
  minutes: {
    story: ({ c, w }, before, count, after) => [
      para`Over ${given(count, `${count.value} mornings`)}, the walk from ${w.places[0]} to ${w.places[1]} took ${c.local.name}, ${c.local.role}, a ${key("mean")} of ${num(before)} minutes.`,
      para`After one more morning, the mean time over all the mornings is ${num(after)} minutes.`,
    ],
    question: para`How many ${asked("minutes")} did that last walk take?`,
    label: "time of the extra walk",
  },
};

const newMean: Generator = {
  id: "middle.avg.new-mean",
  level: "middle",
  topic: TOPIC,
  title: "One more number",
  frames: KIND_FRAMES,
  frameWorlds: { rain: RAINY },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const spec = KINDS[frame as Kind];
    for (let tries = 0; tries < 200; tries++) {
      const n = between(ctx.rng, 3, 7);
      const oldMean = between(ctx.rng, ...spec.mean);
      const change = between(ctx.rng, -3, 5);
      const newMean = oldMean + change;
      const extra = newMean + n * change;
      if (change !== 0 && extra >= 2 && extra <= oldMean * 2.2 + 8) return withExtra(kit, frame as Kind, n, oldMean, newMean, extra);
    }
    return withExtra(kit, frame as Kind, 4, spec.mean[0], spec.mean[0] + 1, spec.mean[0] + 5);
  },
};

function withExtra(kit: Kit, kind: Kind, n: number, oldMean: number, newAverage: number, extra: number): Draft {
  const spec = KINDS[kind];
  const text = NEW_MEAN[kind];
  const count = quantity("count", "how many numbers before", n, "item");
  const before = quantity("before", `${spec.meanLabel} before`, oldMean, spec.unit);
  const after = quantity("after", `${spec.meanLabel} after`, newAverage, spec.unit);
  const oldTotal = quantity("oldTotal", "total before", oldMean * n, spec.unit, "between");
  const newTotal = quantity("newTotal", "total after", newAverage * (n + 1), spec.unit, "between");
  const added = quantity("added", text.label, extra, spec.unit, "asked");
  const told = withAside(kit.ctx, [count, before, after, oldTotal, newTotal, added], text.story(kit, before, count, after));
  return withAnswer({
    story: told.story,
    question: text.question,
    quantities: told.quantities,
    asked: added,
    equations: [
      equation("total before = mean before × how many", ["oldTotal", "before", "count"], (v) => v.oldTotal - v.before * v.count),
      equation("total after = mean after × (how many + 1)", ["newTotal", "after", "count"], (v) => v.newTotal - v.after * (v.count + 1)),
      equation("new number = total after − total before", ["added", "newTotal", "oldTotal"], (v) => v.added - (v.newTotal - v.oldTotal)),
    ],
    relations: relations(
      "new number = (mean after × one more) − (mean before × how many)",
      ["new number = mean after", "The new mean is for every number together, not for the new one alone."],
      ["new number = mean after − mean before", "The mean moved by that much, but the new number has to cover that across everybody."],
      ["new number = (mean after − mean before) × how many", "The new list has one more number in it, so the new total is mean after × (how many + 1)."],
    ),
    steps: [
      step("The total before is the old mean times how many there were.", `${oldMean} × ${n}`, oldTotal.value, spec.unit, "oldTotal"),
      step("The total after is the new mean times one more.", `${newAverage} × ${n + 1}`, newTotal.value, spec.unit, "newTotal"),
      step("The new number is what the total grew by.", `${newTotal.value} − ${oldTotal.value}`, extra, spec.unit, "added"),
    ],
    idea: "Turn each mean back into a total. The new number is the difference between the two totals.",
    hints: ["What total do the first numbers add up to? A mean times how many gives a total.", "Do the same for the new mean, remembering there is one more number now.", "Take the old total from the new total."],
    mistakes: plausibleMistakes(extra, [
      mistake(newAverage, "That's the new mean. The new number has to push all the others' mean there, so it is further away.", 2),
      mistake((newAverage - oldMean) * n, `That multiplies the change in the mean by ${n}. There are ${n + 1} numbers in the new mean.`, 1),
      mistake(newTotal.value, "That's the total of all the numbers. Take away the total from before to find the new one alone.", 2),
      mistake(newAverage * n - oldTotal.value, `That uses ${n} numbers for the new total. With the new one there are ${n + 1}.`, 1),
    ]),
    keyWords: ["mean", "one more", "last"],
    scene: pictureOf(kind, kit.c, n + 1, `${n} numbers and one more, with the mean moving from ${oldMean} to ${newAverage}`),
    diagram: {
      kind: "bar",
      parts: [
        { value: oldTotal.value, label: `${n} numbers`, ref: "oldTotal" },
        { value: extra, label: "?", ref: "added" },
      ],
      whole: { value: newTotal.value, label: "total after", ref: "newTotal" },
    },
  });
}

/* ---------- The median and the range ---------- */

type SpreadFrame = "median-scores" | "median-times" | "range-heights" | "range-rain";

type SpreadSpec = { kind: Kind; count: number[]; start: [number, number]; gap: [number, number] };

const SPREADS: Record<SpreadFrame, SpreadSpec> = {
  "median-scores": { kind: "scores", count: [5, 7], start: [3, 20], gap: [2, 6] },
  "median-times": { kind: "minutes", count: [4, 6], start: [8, 30], gap: [2, 7] },
  "range-heights": { kind: "heights", count: [5, 6, 7], start: [60, 120], gap: [3, 11] },
  "range-rain": { kind: "rain", count: [5, 6, 7], start: [1, 8], gap: [1, 4] },
};

/** Distinct values with room between them for the number line, in a shuffled order that is not already sorted. */
function spreadList(ctx: MakeContext, spec: SpreadSpec, n: number): number[] {
  const sorted: number[] = [between(ctx.rng, ...spec.start)];
  while (sorted.length < n) sorted.push(sorted[sorted.length - 1] + between(ctx.rng, ...spec.gap));
  for (let tries = 0; tries < 50; tries++) {
    const shuffled = ctx.rng.shuffle(sorted);
    const middleOfPage = shuffled[Math.floor((n - 1) / 2)];
    const median = sorted[Math.floor((n - 1) / 2)];
    const ordered = shuffled.every((v, i) => v === sorted[i]);
    if (!ordered && middleOfPage !== median && shuffled[0] !== sorted[n - 1]) return shuffled;
  }
  return ctx.rng.shuffle(sorted);
}

const SPREAD_STORY: Record<SpreadFrame, (kit: Kit, list: Run[], count: Quantity) => Paragraph[]> = {
  "median-scores": ({ c, w }, list, count) => [
    para`${c.friend.run} plays ${given(count, `${count.value} rounds`)} of ring toss ${w.at}. In the order played, the ${key("scores")} are ${list} points.`,
    para`The scoreboard does not sort them, so they are still in the order they were written down.`,
  ],
  "median-times": ({ c, w }, list, count) => [
    para`${c.local.name}, ${c.local.role}, times ${given(count, `${count.value} walks`)} from ${w.places[0]} to ${w.places[1]}. The ${key("times")} are ${list} minutes, in the order they happened.`,
    para`Nobody has put them in order yet.`,
  ],
  "range-heights": ({ c, w }, list) => [
    para`${c.friend.run} grows a row of sunflowers ${w.at}. Their ${key("heights")} are ${list} cm, written down from left to right.`,
    para`The row looks like a very slow, very green staircase.`,
  ],
  "range-rain": ({ c, w }, list) => [
    para`${c.local.name}, ${c.local.role}, keeps a rain gauge and chart ${w.at}. Over the last few days it collected ${list} mm of ${key("rain")}, one figure for each day.`,
    para`The gauge was emptied every morning.`,
  ],
};

const SPREAD_QUESTION: Record<SpreadFrame, Paragraph> = {
  "median-scores": para`What is the ${asked("median")} score?`,
  "median-times": para`What is the ${asked("median")} time, in minutes?`,
  "range-heights": para`How much ${asked("taller")} is the tallest sunflower than the shortest, in centimetres?`,
  "range-rain": para`What is the ${asked("range")} of the rainfall: how many millimetres more fell on the wettest day than on the driest?`,
};

const medianRange: Generator = {
  id: "middle.avg.median-range",
  level: "middle",
  topic: TOPIC,
  title: "The middle and the spread",
  frames: ["median-scores", "median-times", "range-heights", "range-rain"],
  frameWorlds: { "range-rain": RAINY },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const spec = SPREADS[frame as SpreadFrame];
    const values = spreadList(ctx, spec, ctx.rng.pick(spec.count));
    return frame.startsWith("median") ? medianOf(kit, frame as SpreadFrame, spec, values) : rangeOf(kit, frame as SpreadFrame, spec, values);
  },
};

const lineOf = (xs: Quantity[], range?: { from: number; to: number }): Diagram => {
  const values = xs.map((q) => q.value);
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const margin = (highest - lowest) * 0.08;
  return {
    kind: "number-line",
    from: lowest - margin,
    to: highest + margin,
    marks: xs.map((q) => ({ at: q.value, label: shown(q.value), ref: q.id })),
    jumps: range ? [{ from: range.from, to: range.to, label: "range?" }] : [],
  };
};

const middleIndex = (n: number) => Math.floor((n - 1) / 2);

function medianOf(kit: Kit, frame: SpreadFrame, spec: SpreadSpec, values: number[]): Draft {
  const n = values.length;
  const sorted = [...values].sort((a, b) => a - b);
  const odd = n % 2 === 1;
  const unit = KINDS[spec.kind].unit;
  const xs = valueQuantities(spec.kind, values);
  const count = quantity("count", "how many numbers", n, "item");
  const medianValue = odd ? sorted[middleIndex(n)] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  const median = quantity("median", `median ${KINDS[spec.kind].meanLabel.replace("mean ", "")}`, medianValue, unit, "asked");
  const at = (value: number) => xs[values.indexOf(value)].id;
  const sortedText = sorted.join(", ");
  const baseMistakes = [
    mistake(sumOf(values) / n, "That's the mean, every number added and shared out. The median is the middle number once they are in order.", 0),
    mistake(values[middleIndex(n)], "That's the middle of the list as it was written down. Put the numbers in order first.", 0),
  ];
  const common = { question: SPREAD_QUESTION[frame], keyWords: ["median", "order", "scores", "times"], scene: pictureOf(spec.kind, kit.c, n, `${n} numbers waiting to be put in order`), diagram: lineOf(xs) };
  if (odd) {
    const position = quantity("position", "place of the middle number", (n + 1) / 2, "item", "between");
    const told = withAside(kit.ctx, [...xs, count, position, median], SPREAD_STORY[frame](kit, listRuns(xs), count));
    return withAnswer({
      ...common,
      story: told.story,
      quantities: told.quantities,
      asked: median,
      equations: [
        equation("middle place = (how many + 1) ÷ 2", ["position", "count"], (v) => 2 * v.position - (v.count + 1)),
        equation("median = the number in the middle once they are sorted", ["median", at(medianValue)], (v) => v.median - v[at(medianValue)]),
      ],
      relations: relations(
        "median = the middle number of the sorted list",
        ["median = the middle number of the list as written", "The list has to be put in order first, or the middle of the page means nothing."],
        ["median = total ÷ how many", "That's the mean. The median is the one in the middle."],
        ["median = (smallest + largest) ÷ 2", "That's halfway between the ends. The median is the middle number itself, whatever the ends are."],
      ),
      steps: [
        step("With an odd number of values, the middle one is at this place once they are sorted.", `(${n} + 1) ÷ 2`, position.value, "item", "position"),
        step(`Sorted: ${sortedText}. The middle one is the number at that place.`, `${medianValue}`, medianValue, unit, "median"),
      ],
      idea: "The median is the middle value once the numbers are in order: half of them are smaller and half are bigger.",
      hints: ["Put the numbers in order, smallest to biggest.", "How many numbers are there? Which place is exactly in the middle?", "Read off the number at that place."],
      mistakes: plausibleMistakes(medianValue, [...baseMistakes, mistake((sorted[0] + sorted[n - 1]) / 2, "That's halfway between the smallest and the biggest. The median is a number from the list itself.", 0)]),
    });
  }
  const lower = sorted[n / 2 - 1];
  const upper = sorted[n / 2];
  const place = quantity("place", "place of the lower middle number", n / 2, "item", "between");
  const pair = quantity("pair", "the two middle numbers added", lower + upper, unit, "between");
  const told = withAside(kit.ctx, [...xs, count, place, pair, median], SPREAD_STORY[frame](kit, listRuns(xs), count));
  return withAnswer({
    ...common,
    story: told.story,
    quantities: told.quantities,
    asked: median,
    equations: [
      equation("lower middle place = how many ÷ 2", ["place", "count"], (v) => 2 * v.place - v.count),
      equation("the two middle numbers added", ["pair", at(lower), at(upper)], (v) => v.pair - v[at(lower)] - v[at(upper)]),
      equation("median × 2 = the two middle numbers added", ["median", "pair"], (v) => 2 * v.median - v.pair),
    ],
    relations: relations(
      "median = the two middle numbers, added and halved",
      ["median = the larger of the two middle numbers", "With an even number of values there is no single middle one, so use halfway between the two."],
      ["median = total ÷ how many", "That's the mean. The median comes from the middle of the sorted list."],
      ["median = the two middle numbers added", "Added is only half the job: the median is halfway between them, so halve it."],
    ),
    steps: [
      step("With an even number of values, the two in the middle start at this place once they are sorted.", `${n} ÷ 2`, place.value, "item", "place"),
      step(`Sorted: ${sortedText}. The two middle numbers are ${lower} and ${upper}: add them.`, `${lower} + ${upper}`, lower + upper, unit, "pair"),
      step("The median is halfway between them.", `${lower + upper} ÷ 2`, medianValue, unit, "median"),
    ],
    idea: "With an even number of values the median sits between the two middle ones, so it is their mean.",
    hints: ["Put the numbers in order, smallest to biggest.", "There is an even number of them, so two numbers share the middle. Which two?", "Add them and halve."],
    mistakes: plausibleMistakes(medianValue, [...baseMistakes, mistake(upper, "That's only one of the two middle numbers. The median is halfway between them.", 2), mistake(lower + upper, "That's the two middle numbers added. Halve it to find the number halfway between them.", 2)]),
  });
}

function rangeOf(kit: Kit, frame: SpreadFrame, spec: SpreadSpec, values: number[]): Draft {
  const unit = KINDS[spec.kind].unit;
  const xs = valueQuantities(spec.kind, values);
  const highest = Math.max(...values);
  const lowest = Math.min(...values);
  const spread = quantity("range", frame === "range-rain" ? "range of the rainfall" : "difference in height", highest - lowest, unit, "asked");
  const idOf = (value: number) => xs[values.indexOf(value)].id;
  const told = withAside(kit.ctx, [...xs, spread], SPREAD_STORY[frame](kit, listRuns(xs), quantity("count", "how many numbers", values.length, "item")));
  return withAnswer({
    story: told.story,
    question: SPREAD_QUESTION[frame],
    quantities: told.quantities,
    asked: spread,
    equations: [equation("range = largest − smallest", ["range", idOf(highest), idOf(lowest)], (v) => v.range - (v[idOf(highest)] - v[idOf(lowest)]))],
    relations: relations(
      "range = largest − smallest",
      ["range = largest", "That's just the biggest number. The range is how far the biggest is from the smallest."],
      ["range = largest + smallest", "The range measures the gap between the ends, so take the smallest away."],
      ["range = total ÷ how many", "That's the mean. The range only looks at the two ends."],
    ),
    steps: [step(`The largest is ${highest} and the smallest is ${lowest}.`, `${highest} − ${lowest}`, highest - lowest, unit, "range")],
    idea: "The range is the gap from the smallest value to the largest: it says how spread out the numbers are.",
    hints: ["Which is the biggest number in the list? Which is the smallest?", "The range is how far apart those two are."],
    mistakes: plausibleMistakes(highest - lowest, [
      mistake(highest, "That's the largest value. The range is the gap from the smallest to the largest, so take the smallest away.", 0),
      mistake(highest + lowest, "That adds the two ends. The range is the gap between them, so subtract.", 0),
      mistake(Math.abs(values[0] - values[values.length - 1]), "That's the gap between the first and the last as written. The range uses the smallest and the largest, wherever they are.", 0),
      mistake(sumOf(values) / values.length, "That's the mean. The range only needs the biggest and the smallest.", 0),
    ]),
    keyWords: ["taller", "range", "heights", "rain"],
    scene: pictureOf(spec.kind, kit.c, values.length, "the tallest and the shortest, side by side"),
    diagram: lineOf(xs, { from: lowest, to: highest }),
  });
}

/* ---------- Chance ---------- */

/**
 * One chance situation told one way. The counts it needs (all the outcomes,
 * and the ones that make the event happen) come with the equations and the
 * first worked steps that find them.
 */
type Setting = {
  story: Paragraph[];
  /** Quantities the story or the question states. */
  stated: Quantity[];
  /** Quantities worked out on the way to the two counts. */
  between: Quantity[];
  equations: Equation[];
  steps: Step[];
  total: Quantity;
  wanted: Quantity;
  verb: { ing: string; to: string };
  what: { yes: Run[]; no: Run[] };
  /** How the tries repeat, for the stories that count how often. */
  again: string;
  diagram: Diagram;
  props: Prop[];
  keyWords: string[];
};

type ChanceFrame = "bag" | "spinner" | "dice" | "cards";

const CHANCE_FRAMES: ChanceFrame[] = ["bag", "spinner", "dice", "cards"];

const COLOURS = ["red", "blue", "green", "yellow", "purple", "orange", "pink", "white"];

const countOf = (id: string, label: string, n: number, role: Quantity["role"] = "given") => quantity(id, label, n, "item", role);

function bagSetting({ ctx, c }: Kit): Setting {
  const colours = ctx.rng.shuffle(COLOURS).slice(0, 3);
  const counts = colours.map(() => between(ctx.rng, 2, 9));
  const parts = colours.map((colour, i) => countOf(`n${i}`, `${colour} counters`, counts[i]));
  const total = countOf("total", "counters in the bag", sumOf(counts), "between");
  const pick = ctx.rng.int(0, 2);
  const list: Run[] = parts.flatMap((q, i): Run[] => [i === 0 ? "" : i === 2 ? " and " : ", ", given(q, `${q.value} ${colours[i]} counters`)]);
  return {
    story: [
      para`${c.friend.run} has an opaque bag holding ${list}. They are all the same size, and the bag is given a good shake.`,
      para`Then ${c.friend.they} ${c.friend.does("reach")} in and ${c.friend.does("take")} one counter without looking.`,
    ],
    stated: parts,
    between: [total],
    equations: [sumEquation("total", parts)],
    steps: [step("Count every counter in the bag.", addUp(parts), total.value, "item", "total")],
    total,
    wanted: parts[pick],
    verb: { ing: "taking", to: "take" },
    what: { yes: [article(colours[pick]).split(" ")[0], " ", key(colours[pick]), " counter"], no: ["a counter that is ", key("not"), ` ${colours[pick]}`] },
    again: "putting the counter back and shaking the bag each time",
    diagram: {
      kind: "bar",
      parts: parts.map((q) => ({ value: q.value, label: `${q.value}`, ref: q.id })),
      whole: { value: total.value, label: "counters in the bag", ref: "total" },
    },
    props: [{ kind: "counter-bag", label: `${counts[pick]} ${colours[pick]}` }],
    keyWords: ["counters", "bag", "without looking"],
  };
}

function spinnerSetting({ ctx, c, w }: Kit): Setting {
  const sections = ctx.rng.pick([6, 8, 10, 12]);
  const [first, second, third] = ctx.rng.shuffle(COLOURS).slice(0, 3);
  const a = between(ctx.rng, 1, Math.floor((sections - 2) / 2));
  const b = between(ctx.rng, 1, sections - a - 1);
  const rest = sections - a - b;
  const all = countOf("sections", "sections on the spinner", sections);
  const stated = [all, countOf("a", `${first} sections`, a), countOf("b", `${second} sections`, b)];
  const remainder = countOf("rest", `${third} sections`, rest, "between");
  const pick = ctx.rng.int(0, 2);
  const names = [first, second, third];
  const wanted = pick === 0 ? stated[1] : pick === 1 ? stated[2] : remainder;
  const lead = pick === 2 ? [step(`The ${third} sections are what is left after the others.`, `${sections} − ${a} − ${b}`, rest, "item", "rest")] : [];
  return {
    story: [
      para`The spinner ${w.at} has ${given(all)} equal sections. ${given(stated[1], `${a}`)} of them ${a === 1 ? "is" : "are"} ${first}, ${given(stated[2], `${b}`)} ${b === 1 ? "is" : "are"} ${second}, and the rest ${rest === 1 ? "is" : "are"} ${third}.`,
      para`${c.friend.run} gives the pointer a flick. It is just as likely to stop on any one section as on any other.`,
    ],
    stated,
    between: [remainder],
    equations: [equation("sections left over = all the sections − the first colour − the second colour", ["rest", "sections", "a", "b"], (v) => v.rest - (v.sections - v.a - v.b))],
    steps: lead,
    total: all,
    wanted,
    verb: { ing: "spinning", to: "spin" },
    what: { yes: [key(names[pick])], no: ["a colour that is ", key("not"), ` ${names[pick]}`] },
    again: "flicking it again each time",
    diagram: {
      kind: "bar",
      parts: [
        { value: a, label: `${a}`, ref: "a" },
        { value: b, label: `${b}`, ref: "b" },
        { value: rest, label: `${rest}`, ref: "rest" },
      ],
      whole: { value: sections, label: "sections", ref: "sections" },
    },
    props: [{ kind: "spinner", label: `${sections} sections` }],
    keyWords: ["equal sections", "pointer", "flick"],
  };
}

type FaceEvent = {
  yes: (t: Quantity) => Run[];
  no: (t: Quantity) => Run[];
  /** Whether it needs a number the question states, and what the number may be for this many faces. */
  threshold?: (faces: number) => [number, number];
  needs?: (faces: number) => boolean;
  count: (faces: number, t: number) => number;
  equation: (faces: number, t: number) => { says: string; vars: string[]; residual: (v: Record<string, number>) => number };
  work: (faces: number, t: number) => string;
  say: string;
};

/** The events a numbered die or a pile of numbered cards can ask about. */
const FACE_EVENTS: Record<string, FaceEvent> = {
  even: {
    yes: () => ["an ", key("even"), " number"],
    no: () => ["a number that is ", key("not"), " even"],
    needs: (faces) => faces % 2 === 0,
    count: (faces) => faces / 2,
    equation: () => ({ says: "even numbers = half of all the numbers", vars: ["wanted", "faces"], residual: (v) => 2 * v.wanted - v.faces }),
    work: (faces) => `${faces} ÷ 2`,
    say: "Every second number is even, so half of them count.",
  },
  above: {
    yes: (t) => ["a number ", key("greater than"), " ", given(t)],
    no: (t) => ["a number that is ", key("not"), " greater than ", given(t)],
    threshold: (faces) => [1, faces - 1],
    count: (faces, t) => faces - t,
    equation: () => ({ says: "numbers above the target = all the numbers − the target", vars: ["wanted", "faces", "t"], residual: (v) => v.wanted - (v.faces - v.t) }),
    work: (faces, t) => `${faces} − ${t}`,
    say: "The numbers above the target are all but the first few.",
  },
  below: {
    yes: (t) => ["a number ", key("less than"), " ", given(t)],
    no: (t) => ["a number that is ", key("not"), " less than ", given(t)],
    threshold: (faces) => [2, faces - 1],
    count: (_, t) => t - 1,
    equation: () => ({ says: "numbers below the target = the target − 1", vars: ["wanted", "t"], residual: (v) => v.wanted - (v.t - 1) }),
    work: (_, t) => `${t} − 1`,
    say: "The numbers below the target are 1, 2, 3 and so on up to one less than it.",
  },
  multiple: {
    yes: (t) => ["a ", key("multiple"), " of ", given(t)],
    no: (t) => ["a number that is ", key("not"), " a multiple of ", given(t)],
    threshold: (faces) => [3, Math.min(6, faces / 2)],
    needs: (faces) => faces >= 6,
    count: (faces, t) => faces / t,
    equation: () => ({ says: "multiples of the target = all the numbers ÷ the target", vars: ["wanted", "faces", "t"], residual: (v) => v.wanted * v.t - v.faces }),
    work: (faces, t) => `${faces} ÷ ${t}`,
    say: "Count up in steps of the target: each step is one number that counts.",
  },
};

/** The events that suit this many numbers, each with a target it can use. */
function faceEventFor(ctx: MakeContext, faces: number, allowed: string[]): { event: FaceEvent; target?: number } {
  const options = allowed.filter((name) => {
    const e = FACE_EVENTS[name];
    if (e.needs && !e.needs(faces)) return false;
    if (name === "multiple") return [3, 4, 5, 6].some((t) => faces % t === 0 && t < faces / 2);
    return true;
  });
  const event = FACE_EVENTS[ctx.rng.pick(options)];
  if (!event.threshold) return { event };
  const [low, high] = event.threshold(faces);
  if (event === FACE_EVENTS.multiple) return { event, target: ctx.rng.pick([3, 4, 5, 6].filter((t) => faces % t === 0 && t < faces / 2)) };
  return { event, target: between(ctx.rng, low, high) };
}

function numberedSetting(kit: Kit, cards: boolean): Setting {
  const { ctx, c, w } = kit;
  const faces = cards ? ctx.rng.pick([10, 12, 15, 18, 20, 24]) : ctx.rng.pick([6, 6, 6, 8, 10, 12]);
  const { event, target } = faceEventFor(ctx, faces, cards ? ["even", "above", "multiple"] : ["even", "above", "below", "multiple"]);
  const all = countOf("faces", cards ? "cards in the pile" : "faces on the die", faces);
  const t = target === undefined ? undefined : countOf("t", "the number in the question", target);
  const wantedCount = event.count(faces, target ?? 0);
  const wanted = countOf("wanted", cards ? "cards that count" : "faces that count", wantedCount, "between");
  const story = cards
    ? [
        para`${c.friend.run} has ${given(all, `${faces} cards`)} numbered 1 to ${faces}, one number on each card. They are shuffled face down on a table ${w.at}.`,
        para`${c.friend.They} ${c.friend.does("turn")} over the top card. Every card is equally likely to be on top.`,
      ]
    : [
        para`${c.friend.run} has a fair die ${w.at}. It has ${given(all, `${faces} faces`)}, numbered 1 to ${faces}, and every face is equally likely to land on top.`,
        para`${c.friend.They} ${c.friend.does("roll")} it once and ${c.friend.does("watch")} it settle.`,
      ];
  const unused = countOf("t", "", 0);
  const yes = event.yes(t ?? unused);
  const no = event.no(t ?? unused);
  return {
    story,
    stated: [all, ...(t ? [t] : [])],
    between: [wanted],
    equations: [event.equation(faces, target ?? 0)],
    steps: [step(event.say, event.work(faces, target ?? 0), wantedCount, "item", "wanted")],
    total: all,
    wanted,
    verb: cards ? { ing: "drawing", to: "draw" } : { ing: "rolling", to: "roll" },
    what: cards ? { yes: ["a card showing ", ...yes], no: ["a card showing ", ...no] } : { yes, no },
    again: cards ? "shuffling the cards again each time" : "rolling it again each time",
    diagram: {
      kind: "bar",
      parts: Array.from({ length: faces }, (_, i) => ({ value: 1, label: `${i + 1}` })),
      whole: { value: faces, label: cards ? "cards" : "faces", ref: "faces" },
    },
    props: [cards ? { kind: "number-cards", label: `1 to ${faces}` } : { kind: "dice", label: `${faces} faces` }],
    keyWords: ["fair", "equally likely", "numbered"],
  };
}

const settingFor = (kit: Kit, frame: ChanceFrame): Setting => (frame === "bag" ? bagSetting(kit) : frame === "spinner" ? spinnerSetting(kit) : numberedSetting(kit, frame === "cards"));

const chanceScene = (kit: Kit, s: Setting) => ({ groups: [], props: s.props, caption: `${s.total.value} equally likely outcomes`, people: kit.c.people });

/** Everything a chance draft needs from a setting, once its quantities are listed. */
function chanceBase(kit: Kit, s: Setting) {
  return { keyWords: s.keyWords, scene: chanceScene(kit, s), diagram: s.diagram };
}

const chanceEvent: Generator = {
  id: "middle.avg.chance",
  level: "middle",
  topic: TOPIC,
  title: "What are the chances",
  frames: CHANCE_FRAMES,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    return chanceDraft(kit, settingFor(kit, frame as ChanceFrame), false);
  },
};

const chanceOther: Generator = {
  id: "middle.avg.chance-not",
  level: "middle",
  topic: TOPIC,
  title: "The chance of the other outcome",
  frames: CHANCE_FRAMES,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    return chanceDraft(kit, settingFor(kit, frame as ChanceFrame), true);
  },
};

function chanceDraft(kit: Kit, s: Setting, negate: boolean): Draft {
  const total = s.total.value;
  const wanted = s.wanted.value;
  const others = total - wanted;
  const count = negate ? others : wanted;
  const rest = quantity("others", "outcomes that don't count", others, "item", "between");
  const chance = quantity("chance", negate ? "chance of the opposite" : "chance of the event", count / total, "ratio", "asked");
  const leading = negate ? [rest] : [];
  const told = withAside(kit.ctx, [...s.stated, ...s.between, ...leading, chance], s.story);
  const lowest = fraction(count, total);
  const event = negate ? s.what.no : s.what.yes;
  const right = negate ? "chance = (all the outcomes − the ones named) ÷ all the outcomes" : "chance = outcomes that count ÷ all the outcomes";
  const all = s.total.id;
  const named = s.wanted.id;
  const counted = negate ? "others" : named;
  const flipped = (negate ? wanted : others) / total;
  return {
    story: told.story,
    question: para`As a fraction in lowest terms, what is the ${asked("chance")} of ${s.verb.ing} ${event}?`,
    quantities: told.quantities,
    asked: chance,
    equations: [
      ...s.equations,
      ...(negate ? [equation("opposite outcomes = all the outcomes − the ones named", ["others", all, named], (v) => v.others - (v[all] - v[named]))] : []),
      equation("chance × all the outcomes = outcomes that count", ["chance", all, counted], (v) => v.chance * v[all] - v[counted]),
    ],
    relations: relations(
      right,
      [negate ? "chance = the ones named ÷ all the outcomes" : "chance = outcomes that count ÷ the outcomes that don't", negate ? "That's the chance that the named thing does happen. The question wants the opposite." : "Compare with all the outcomes, not only with the others."],
      ["chance = outcomes that count × all the outcomes", "A chance is a fraction between 0 and 1. Multiplying makes it bigger than any count."],
      ["chance = outcomes that count", "That's a count, not a chance. A chance says how many out of how many."],
    ),
    steps: [
      ...s.steps,
      ...(negate ? [step("Take the outcomes named away from all of them.", `${total} − ${wanted}`, others, "item", "others")] : []),
      step(`Outcomes that count over all the outcomes. In lowest terms that is ${lowest}.`, `${count} ÷ ${total}`, count / total, "ratio", "chance"),
    ],
    idea: "A chance is the outcomes you are asking about, out of all the equally likely outcomes, as a fraction in lowest terms.",
    hints: negate
      ? ["How many different outcomes are there altogether? Are they all equally likely?", "Count the outcomes that are not the one named. Taking the named ones away from all of them does it.", "Chance = those outcomes out of all of them. Then simplify."]
      : ["How many different outcomes are there altogether? Are they all equally likely?", "How many of them make the event happen?", "Chance = those out of all of them, written as a fraction and simplified."],
    mistakes: plausibleChances(count / total, [
      mistake(flipped, negate ? `That's ${fraction(wanted, total)}, the chance that it does happen. The question asks for the other way round.` : `That's ${fraction(others, total)}, the chance of the other outcome. Check which one the question names.`, s.steps.length + (negate ? 1 : 0)),
      mistake(count, "That's a count, not a chance. A chance is that count out of all the outcomes.", s.steps.length + (negate ? 1 : 0)),
      mistake(count / (total - count), `That compares with only the other outcomes. A chance is out of all ${total} of them.`, s.steps.length + (negate ? 1 : 0)),
      mistake(count / (total + 1), "That leaves out or adds an outcome when counting them all. Count every one, once.", s.steps.length + (negate ? 1 : 0)),
    ]),
    ...chanceBase(kit, s),
    answer: { kind: "number", value: count / total, unit: "ratio", form: "fraction", tolerance: EXACT, units: [] },
  };
}

/** Within forty times the answer either way, never negative, and not the answer itself. */
function plausibleChances(answer: number, list: Mistake[]): Mistake[] {
  return distinctMistakes(
    answer,
    list.filter((m) => m.value > 0 && Math.max(m.value / answer, answer / m.value) <= 40),
  );
}

/* ---------- How many times to expect it ---------- */

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const TRY_NAMES: Record<ChanceFrame, { one: string; many: string }> = {
  bag: { one: "draw", many: "draws" },
  spinner: { one: "spin", many: "spins" },
  dice: { one: "roll", many: "rolls" },
  cards: { one: "draw", many: "draws" },
};

const expectedCount: Generator = {
  id: "middle.avg.expected",
  level: "middle",
  topic: TOPIC,
  title: "How often to expect it",
  frames: CHANCE_FRAMES,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    return expectation(kit, frame as ChanceFrame, settingFor(kit, frame as ChanceFrame));
  },
};

function expectation(kit: Kit, frame: ChanceFrame, s: Setting): Draft {
  const { ctx, c } = kit;
  const total = s.total.value;
  const wanted = s.wanted.value;
  const lowestDenominator = total / gcd(wanted, total);
  const groups = Math.max(1, Math.round(between(ctx.rng, 40, 360) / lowestDenominator));
  const tries = lowestDenominator * groups;
  const tried = quantity("tries", "number of tries", tries, "item");
  const expected = quantity("expected", "times it is expected to happen", (tries * wanted) / total, "item", "asked");
  const names = TRY_NAMES[frame];
  const repeat = para`${c.friend.They} ${c.friend.does("do")} this ${given(tried, `${tries} times`)} in a row, ${s.again}.`;
  const told = withAside(kit.ctx, [...s.stated, ...s.between, tried, expected], [...s.story, repeat]);
  const answer = expected.value;
  const lowest = fraction(wanted, total);
  const last = s.steps.length;
  return {
    story: told.story,
    question: para`About how many times would you ${asked("expect")} ${c.friend.them} to ${s.verb.to} ${s.what.yes}?`,
    quantities: told.quantities,
    asked: expected,
    equations: [...s.equations, equation("expected × all the outcomes = tries × outcomes that count", ["expected", "tries", s.total.id, s.wanted.id], (v) => v.expected * v[s.total.id] - v.tries * v[s.wanted.id])],
    relations: relations(
      "expected = chance × number of tries",
      ["expected = number of tries ÷ chance", "Dividing by a chance makes the count bigger than the number of tries, and it can't be."],
      ["expected = chance + number of tries", "A chance is a share of the tries, so it multiplies them."],
      ["expected = number of tries × outcomes that count", "The chance is those outcomes out of all of them, so divide by all of them too."],
    ),
    steps: [...s.steps, step(`The chance is ${lowest}, so expect that share of the ${names.many}.`, `${tries} × ${wanted} ÷ ${total}`, answer, "item", "expected")],
    idea: "If the chance is a fraction, you expect about that fraction of your tries to come out that way.",
    hints: ["First work out the chance of one try, as a fraction.", "Expect that share of all the tries.", "Multiply the number of tries by the fraction."],
    mistakes: plausibleMistakes(answer, [
      mistake(tries * wanted, "That multiplies by the count but never divides by all the outcomes. The chance is that count out of all of them.", last),
      mistake((tries * (total - wanted)) / total, "That's the number of times you'd expect the other outcome. Check which one the question names.", last),
      mistake(tries / total, "That shares the tries over all the outcomes but forgets how many of them count.", last),
      mistake((tries * total) / wanted, "That divides by the chance instead of multiplying by it, so it comes out bigger than the number of tries.", last),
    ]),
    keyWords: ["expect", "chance", "tries"],
    scene: { groups: [], props: s.props, caption: `${tries} tries at ${lowest}`, people: c.people },
    diagram: s.diagram,
    answer: { kind: "number", value: answer, unit: "item", form: "whole", tolerance: EXACT, units: [] },
  };
}

export const AVERAGES_PROBABILITY: Generator[] = [theMean, neededValue, newMean, medianRange, chanceEvent, chanceOther, expectedCount];
