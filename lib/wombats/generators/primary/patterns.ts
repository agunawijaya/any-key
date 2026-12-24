import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import { shown } from "../../numbers";
import type { Draft, Generator, MakeContext, Paragraph, Prop, PropKind, Quantity, Run } from "../../types";
import type { UnitId } from "../../units";
import { worldOf } from "../../worlds";
import { nearMistakes, plainProp, propWith } from "./support";

/*
 * Number patterns that climb or fall by the same step each time: the next
 * term, the term in a given place, which place holds a given number, and the
 * term that has been smudged out. Each is told as a story (rows of seats, a
 * snail on a wall, a burning candle) so the pattern has something to be about.
 * The player's number size sets the step and how far along the pattern goes.
 */

/** The step between terms, kept small enough to count by for the chosen size. */
const stepSize = (ctx: MakeContext) => (ctx.numberSize === 9 ? between(ctx.rng, 1, 4) : ctx.numberSize === 99 ? between(ctx.rng, 2, 9) : between(ctx.rng, 5, 25));

/** How far along the pattern a question reaches. */
const farPosition = (ctx: MakeContext) => (ctx.numberSize === 9 ? between(ctx.rng, 5, 8) : ctx.numberSize === 99 ? between(ctx.rng, 6, 12) : between(ctx.rng, 7, 14));

/** A starting term; falling patterns start high enough to stay above zero for `reach` terms. */
function startingTerm(ctx: MakeContext, step: number, reach: number, up: boolean): number {
  if (up) return ctx.numberSize === 9 ? between(ctx.rng, 1, 9) : ctx.numberSize === 99 ? between(ctx.rng, 2, 30) : between(ctx.rng, 10, 100);
  return (reach - 1) * step + between(ctx.rng, 1, 2 * step);
}

const termAt = (first: number, step: number, up: boolean, position: number) => first + (up ? 1 : -1) * (position - 1) * step;

function listRuns(items: Run[]): Run[] {
  return items.flatMap((item, i) => (i === 0 ? [item] : [i === items.length - 1 ? " and " : ", ", item]));
}

const answerOf = (value: number, unit: UnitId): Draft["answer"] => ({ kind: "number", value, unit, form: "whole", tolerance: { kind: "exact" }, units: [unit] });

const rule = (step: number, up: boolean) => `${up ? "+" : "−"}${shown(step)}`;

/** A pattern quantity: a count, or a length when the story measures one. */
const term = (id: string, label: string, value: number, unit: UnitId, role: Quantity["role"] = "given") => quantity(id, label, value, unit, role);

/** A term as the story says it: "5 seats", or "5 cm" when it is a length. */
const said = (q: Quantity, noun: string) => (q.unit === "item" ? given(q, `${shown(q.value)} ${noun}`) : given(q));

/** The prop that stands for a pattern's story, with the first term written on it when it is a measure. */
const patternProp = (table: Record<string, PropKind>, frame: string, first?: Quantity): Prop[] => [first ? propWith(table[frame], first) : plainProp(table[frame])];

/* ---------- The next term ---------- */

const nextTerm: Generator = {
  id: "primary.patterns.next-term",
  level: "primary",
  topic: "patterns",
  title: "What comes next?",
  frames: ["seats", "tower", "jars", "candle", "tins"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const up = frame === "seats" || frame === "tower" || frame === "jars";
    const unit: UnitId = frame === "candle" ? "cm" : "item";
    const stepBy = stepSize(ctx);
    const first = startingTerm(ctx, stepBy, 5, up);
    const values = [1, 2, 3, 4, 5].map((k) => termAt(first, stepBy, up, k));
    const shownTerms = values.slice(0, 4).map((v, i) => term(`t${i + 1}`, `term ${i + 1}`, v, unit));
    const stepQ = term("step", "the step each time", stepBy, unit, "between");
    const nextQ = term("next", "the next term", values[4], unit, "asked");
    const noun = frame === "seats" ? "seats" : c.thing.plural;
    const readout = (i: number) => said(shownTerms[i], noun);
    const story: Paragraph[] = {
      seats: [para`${c.friend.run} counted the seats on the stepped rows ${w.at}.`, para`Row 1 has ${readout(0)}, row 2 has ${readout(1)}, row 3 has ${readout(2)} and row 4 has ${readout(3)}.`],
      tower: [para`${c.local.name}, ${c.local.role}, builds a stepped tower of ${c.thing.plural} in layers.`, para`The first four layers use ${listRuns(shownTerms.map((_, i) => readout(i)))}.`],
      jars: [para`${c.friend.run} fills jars with ${c.thing.plural} from a bag.`, para`The first jar holds ${readout(0)}, the second ${readout(1)}, the third ${readout(2)} and the fourth ${readout(3)}.`],
      candle: [para`A candle burns down ${w.at}, and ${c.friend.run} measures it each hour.`, para`It stands ${readout(0)} after hour 1, ${readout(1)} after hour 2, ${readout(2)} after hour 3 and ${readout(3)} after hour 4.`],
      tins: [para`${c.local.name}, ${c.local.role}, keeps ${c.thing.plural} in a cupboard and counts them every evening.`, para`The evening count was ${readout(0)} on day 1, ${readout(1)} on day 2, ${readout(2)} on day 3 and ${readout(3)} on day 4.`],
    }[frame as "seats"];
    const question = {
      seats: para`If the pattern goes on, how many ${asked("seats")} will row 5 have?`,
      tower: para`How many ${asked(c.thing.plural)} will the ${key("fifth")} layer use if the pattern goes on?`,
      jars: para`If the pattern goes on, how many ${asked(c.thing.plural)} will the fifth jar hold?`,
      candle: para`If it keeps burning at the same rate, how tall will it be after ${key("hour 5")}?`,
      tins: para`If the pattern goes on, how many ${asked(c.thing.plural)} will there be on ${key("day 5")}?`,
    }[frame as "seats"];
    const last = values[3];
    const slips = [
      mistake(up ? last - stepBy : last + stepBy, `That goes the wrong way. The terms are ${up ? "growing" : "shrinking"}, so keep going ${up ? "up" : "down"}.`, 1),
      mistake(up ? last + 2 * stepBy : last - 2 * stepBy, "That skips a term. The next one is only one step on.", 1),
      mistake(last, "That's the last term again. The pattern needs one more step.", 1),
    ];
    return {
      story,
      question,
      quantities: [...shownTerms, stepQ, nextQ],
      asked: nextQ,
      equations: [
        equation("step = the change over three jumps ÷ 3", ["step", "t1", "t4"], (v) => (up ? v.step * 3 - (v.t4 - v.t1) : v.step * 3 - (v.t1 - v.t4))),
        equation("next = last term " + (up ? "+" : "−") + " step", ["next", "t4", "step"], (v) => v.next - (up ? v.t4 + v.step : v.t4 - v.step)),
      ],
      relations: relations(up ? "next = last term + the step" : "next = last term − the step", [up ? "next = last term − the step" : "next = last term + the step", "The terms go the other way."], ["next = last term + first term", "The step is the change from term to term, not the first term."]),
      steps: [
        step("Four terms make three jumps: share the change between them to find the step.", `(${up ? `${values[3]} − ${values[0]}` : `${values[0]} − ${values[3]}`}) ÷ 3`, stepBy, unit, "step"),
        step(`${up ? "Add" : "Take away"} one more step to the last term.`, `${last} ${up ? "+" : "−"} ${stepBy}`, values[4], unit, "next"),
      ],
      idea: "In a pattern like this, every term changes by the same step. Find the step, then take one more.",
      hints: ["How much does it change from one term to the next?", "Is that change the same every time?"],
      mistakes: nearMistakes(values[4], slips),
      keyWords: ["pattern", "goes on", "next", rule(stepBy, up)],
      answer: answerOf(values[4], unit),
      scene: {
        groups: [],
        props: patternProp({ seats: "staircase", tower: "staircase", jars: "counter-bag", candle: "tape-measure", tins: "cupboard" }, frame, unit === "cm" ? shownTerms[0] : undefined),
        caption: `${values.slice(0, 4).join(", ")}, and then?`,
        people: c.people,
      },
      diagram: { kind: "pattern", terms: [...values.slice(0, 4), null], rule: rule(stepBy, up) },
    };
  },
};

/* ---------- The term in a given place ---------- */

/** The frames that count down rather than up. */
const FALLING = new Set(["countdown"]);

const nthTerm: Generator = {
  id: "primary.patterns.nth-term",
  level: "primary",
  topic: "patterns",
  title: "Far along the pattern",
  frames: ["cups", "seats", "snail", "countdown", "display"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const up = !FALLING.has(frame);
    const unit: UnitId = frame === "cups" || frame === "snail" ? "cm" : "item";
    const stepBy = stepSize(ctx);
    const position = farPosition(ctx);
    const first = startingTerm(ctx, stepBy, position, up);
    const value = termAt(first, stepBy, up, position);
    const firstQ = term("first", "the first term", first, unit);
    const stepQ = term("step", "the change each time", stepBy, unit);
    const placeQ = quantity("place", "which term", position, "item");
    const jumpsQ = quantity("jumps", "jumps from the first term", position - 1, "item", "between");
    const nthQ = term("nth", "the term asked for", value, unit, "asked");
    const story: Paragraph[] = {
      cups: [para`${c.friend.run} is stacking paper cups ${w.at}. One cup on its own stands ${given(firstQ)} tall.`, para`Every extra cup that goes inside the stack makes it just ${given(stepQ)} taller, and ${c.friend.they} ${c.friend.does("stack")} ${given(placeQ, `${position} cups`)} in all.`],
      seats: [para`At ${w.places[1]}, the front row of the stepped seats has ${given(firstQ, `${first} seats`)}.`, para`Each row behind has ${given(stepQ, `${stepBy} more seats`)} than the row in front, and ${c.friend.run} sits in row ${given(placeQ)}.`],
      snail: [para`A snail crawls up a wall ${w.at}, and after its first hour it is ${given(firstQ)} up.`, para`It climbs ${given(stepQ)} further every hour, and it never slips back.`],
      countdown: [para`On day 1, the cupboard by ${w.places[2]} holds ${given(firstQ, `${first} ${c.thing.plural}`)}.`, para`Every day after that there are ${given(stepQ, `${stepBy}`)} fewer, because ${c.local.name} keeps borrowing some.`],
      display: [para`${c.local.name}, ${c.local.role}, builds a stepped display of ${c.thing.plural} ${w.at}. The top row has ${given(firstQ, `${first} ${c.thing.plural}`)}.`, para`Each row below has ${given(stepQ, `${stepBy}`)} more than the row above it, and the display is ${given(placeQ, `${position} rows`)} deep.`],
    }[frame as "cups"];
    const question = {
      cups: para`How tall is the ${asked("stack")} at the end?`,
      seats: para`How many ${asked("seats")} are in ${c.friend.their} row?`,
      snail: para`How high up the wall is the ${asked("snail")} after ${given(placeQ, `${position} hours`)}?`,
      countdown: para`How many ${asked(c.thing.plural)} are on the shelf on day ${given(placeQ)}?`,
      display: para`How many ${asked(c.thing.plural)} are in the ${key("bottom")} row?`,
    }[frame as "cups"];
    const sign = up ? 1 : -1;
    const slips = [
      mistake(first + sign * position * stepBy, `That counts one jump too many. The first term needs no jump, so there are ${position - 1} jumps.`, 1),
      mistake(position * stepBy, "That forgets where the pattern starts. Start from the first term.", 1),
      mistake(first + sign * stepBy, "That's only the second term. Take every jump.", 1),
    ];
    return {
      story,
      question,
      quantities: [firstQ, stepQ, placeQ, jumpsQ, nthQ],
      asked: nthQ,
      equations: [
        equation("jumps = place − 1", ["jumps", "place"], (v) => v.jumps - (v.place - 1)),
        equation(up ? "term = first + jumps × step" : "term = first − jumps × step", ["nth", "first", "jumps", "step"], (v) => v.nth - (v.first + sign * v.jumps * v.step)),
      ],
      relations: relations(up ? "term = first + (place − 1) × step" : "term = first − (place − 1) × step", [up ? "term = first + place × step" : "term = first − place × step", "That takes one jump too many: the first term is already there."], ["term = place × step", "That forgets the starting term."]),
      steps: [
        step(`The first term needs no jump, so the ${position}${suffix(position)} term is ${position - 1} jumps on.`, `${position} − 1`, position - 1, "item", "jumps"),
        step(`Take every one of those jumps, ${up ? "adding to" : "taking from"} the first term.`, `${first} ${up ? "+" : "−"} ${position - 1} × ${stepBy}`, value, unit, "nth"),
      ],
      idea: "To reach the term far along, count the jumps from the first term (one fewer than the place) and take them all.",
      hints: ["How many jumps does it take to get from the first term to this one?", "The first term is already there: it needs no jump."],
      mistakes: nearMistakes(value, slips),
      keyWords: ["each", "every", "more", "fewer"],
      answer: answerOf(value, unit),
      scene: {
        groups: [],
        props: patternProp({ cups: "stacked-cups", seats: "staircase", snail: "snail-wall", countdown: "cupboard", display: "staircase" }, frame, unit === "cm" ? firstQ : undefined),
        caption: `${termAt(first, stepBy, up, 1)}, ${termAt(first, stepBy, up, 2)}, ${termAt(first, stepBy, up, 3)} and so on`,
        people: c.people,
      },
      diagram: { kind: "pattern", terms: [1, 2, 3, 4].map((k) => termAt(first, stepBy, up, k)), rule: rule(stepBy, up) },
    };
  },
};

/** "th", "st", "nd", "rd" for a place in a pattern. */
function suffix(n: number): string {
  if (n % 100 >= 11 && n % 100 <= 13) return "th";
  return ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
}

/* ---------- Which place holds this number? ---------- */

const whichTerm: Generator = {
  id: "primary.patterns.which-term",
  level: "primary",
  topic: "patterns",
  title: "Which one is it?",
  frames: ["seats", "snail", "cups", "countdown", "wall"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const up = !FALLING.has(frame);
    const unit: UnitId = frame === "cups" || frame === "snail" ? "cm" : "item";
    const stepBy = stepSize(ctx);
    const position = farPosition(ctx);
    const first = startingTerm(ctx, stepBy, position, up);
    const target = termAt(first, stepBy, up, position);
    const firstQ = term("first", "the first term", first, unit);
    const stepQ = term("step", "the change each time", stepBy, unit);
    const targetQ = term("target", "the term to find", target, unit);
    const jumpsQ = quantity("jumps", "jumps from the first term", position - 1, "item", "between");
    const placeQ = quantity("place", "the place of that term", position, "item", "asked");
    const story: Paragraph[] = {
      seats: [para`At ${w.places[1]}, the front row of the stepped seats has ${given(firstQ, `${first} seats`)}.`, para`Each row behind has ${given(stepQ, `${stepBy} more seats`)} than the row in front. ${c.friend.run} counted exactly ${given(targetQ, `${target} seats`)} in one row.`],
      snail: [para`A snail crawls up a wall ${w.at}, and after its first hour it is ${given(firstQ)} up.`, para`It climbs ${given(stepQ)} further each hour. Then it stops, exactly ${given(targetQ)} up, for a rest.`],
      cups: [para`One paper cup stands ${given(firstQ)} tall. Each extra cup stacked inside it adds only ${given(stepQ)}.`, para`${c.friend.run} builds a stack that is exactly ${given(targetQ)} tall.`],
      countdown: [para`On day 1, the cupboard ${w.at} holds ${given(firstQ, `${first} ${c.thing.plural}`)}.`, para`Every day after that there are ${given(stepQ, `${stepBy}`)} fewer. On one day, exactly ${given(targetQ, `${target}`)} are left.`],
      wall: [para`${c.local.name}, ${c.local.role}, lays ${c.thing.plural} in rows on a patio ${w.at}. The first row has ${given(firstQ, `${first}`)}.`, para`Each row after that has ${given(stepQ, `${stepBy}`)} more, and one row has ${given(targetQ, `${target}`)}.`],
    }[frame as "seats"];
    const question = {
      seats: para`Which ${asked("row")} is that?`,
      snail: para`After how many ${asked("hours")} does it stop?`,
      cups: para`How many ${asked("cups")} are in the stack?`,
      countdown: para`Which ${asked("day")} is that?`,
      wall: para`Which ${asked("row")} has that many?`,
    }[frame as "seats"];
    const slips = [
      mistake(position - 1, `That's the number of jumps. The first term is also one of the ${frame === "snail" ? "hours" : frame === "cups" ? "cups" : "places"}, so add one.`, 1),
      mistake(position + 1, "That's one too many. Count the jumps, then add the first term only once.", 1),
      mistake(Math.round(target / stepBy), "That divides the term by the step, which ignores the start of the pattern.", 0),
    ];
    return {
      story,
      question,
      quantities: [firstQ, stepQ, targetQ, jumpsQ, placeQ],
      asked: placeQ,
      equations: [
        equation("jumps × step = the change from the first term to the target", ["jumps", "step", "first", "target"], (v) => v.jumps * v.step - (up ? v.target - v.first : v.first - v.target)),
        equation("place = jumps + 1", ["place", "jumps"], (v) => v.place - (v.jumps + 1)),
      ],
      relations: relations("place = (change ÷ step) + 1", ["place = change ÷ step", "That counts the jumps, but the first term has a place too."], ["place = target ÷ step", "That ignores where the pattern starts."]),
      steps: [
        step("Share the whole change into jumps of the same size.", `(${up ? `${target} − ${first}` : `${first} − ${target}`}) ÷ ${stepBy}`, position - 1, "item", "jumps"),
        step("The first term is in place 1, so add 1.", `${position - 1} + 1`, position, "item", "place"),
      ],
      idea: "Work out how many jumps it takes to get from the start to the number, then remember the first term itself counts as one place.",
      hints: ["How much has the number changed since the first term?", "How many jumps of the step is that? Does the first term need a jump?"],
      mistakes: nearMistakes(position, slips),
      keyWords: ["each", "every", "exactly", "which"],
      answer: answerOf(position, "item"),
      scene: {
        groups: [],
        props: patternProp({ seats: "staircase", snail: "snail-wall", cups: "stacked-cups", countdown: "cupboard", wall: "patio" }, frame, unit === "cm" ? firstQ : undefined),
        caption: `${first}, ${termAt(first, stepBy, up, 2)}, ${termAt(first, stepBy, up, 3)} ... ${target}`,
        people: c.people,
      },
      diagram: { kind: "pattern", terms: [1, 2, 3, 4].map((k) => termAt(first, stepBy, up, k)), rule: rule(stepBy, up) },
    };
  },
};

/* ---------- The term that has been smudged out ---------- */

const missingTerm: Generator = {
  id: "primary.patterns.missing-term",
  level: "primary",
  topic: "patterns",
  title: "The smudged number",
  frames: ["tickets", "stones", "lockers", "signposts", "pegs"],
  make(ctx, frame) {
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const up = ctx.rng.float() < 0.6;
    const stepBy = stepSize(ctx);
    const first = startingTerm(ctx, stepBy, 5, up);
    const values = [1, 2, 3, 4, 5].map((k) => termAt(first, stepBy, up, k));
    const hidden = between(ctx.rng, 1, 3);
    const shownIds = values.map((_, i) => i).filter((i) => i !== hidden);
    const quantities = shownIds.map((i) => term(`p${i}`, `number ${i + 1}`, values[i], "item"));
    const stepQ = term("step", "the step each time", stepBy, "item", "between");
    const missingQ = term("missing", "the smudged number", values[hidden], "item", "asked");
    const listing = values.map((v, i) => (i === hidden ? "a smudge" : given(quantities[shownIds.indexOf(i)])));
    const readList = listRuns(listing);
    const story: Paragraph[] = {
      tickets: [para`A roll of cloakroom tickets ${w.at} is numbered in a pattern.`, para`The first five read ${readList}.`],
      stones: [para`The stepping stones along the path by ${w.places[1]} are painted with numbers in a pattern.`, para`Going across, they read ${readList}, but rain has washed one away.`],
      lockers: [para`${c.local.name}, ${c.local.role}, labels the lockers ${w.at} in a pattern.`, para`The first five read ${readList}.`],
      signposts: [para`Posts along the road to ${w.places[3]} are numbered in a pattern.`, para`The first five say ${readList}, with one smudged.`],
      pegs: [para`${c.friend.run} hangs a coat on a row of pegs numbered in a pattern.`, para`The first five pegs read ${readList}.`],
    }[frame as "tickets"];
    const question = para`What number is under the ${key("smudge")}?`;
    const lastIndex = 4;
    const sign = up ? 1 : -1;
    const slips = [
      mistake(values[hidden] + sign * stepBy, `That's the term after the smudged one. Count only from the number before it.`, 1),
      mistake(values[hidden] - sign * stepBy, "That's the term before the smudged one. Count on from it.", 1),
      mistake(stepBy, "That's the step, not the number. The step is how much it changes each time.", 0),
    ];
    return {
      story,
      question,
      quantities: [...quantities, stepQ, missingQ],
      asked: missingQ,
      equations: [
        equation("step = the change over four jumps ÷ 4", ["step", "p0", `p${lastIndex}`], (v) => (up ? v.step * 4 - (v[`p${lastIndex}`] - v.p0) : v.step * 4 - (v.p0 - v[`p${lastIndex}`]))),
        equation(up ? "smudged = first + jumps × step" : "smudged = first − jumps × step", ["missing", "p0", "step"], (v) => v.missing - (v.p0 + sign * hidden * v.step)),
      ],
      relations: relations("work out the step from the ends, then count on from the first number", ["smudged = the number before + the number after", "Adding two terms makes something far too big."], ["smudged = the step", "The step is how much the numbers change, not a number in the pattern."]),
      steps: [
        step("The first and fifth numbers are four jumps apart: share the change between them.", `(${up ? `${values[4]} − ${values[0]}` : `${values[0]} − ${values[4]}`}) ÷ 4`, stepBy, "item", "step"),
        step("Count on from the first number to the smudge.", `${values[0]} ${up ? "+" : "−"} ${hidden} × ${stepBy}`, values[hidden], "item", "missing"),
      ],
      idea: "Even with one number missing, the others show the step: it is the same every time. Use it to fill the gap.",
      hints: ["How much do the numbers change from one to the next?", "Count on from the number before the smudge."],
      mistakes: nearMistakes(values[hidden], slips),
      keyWords: ["pattern", "smudge", "numbered"],
      answer: answerOf(values[hidden], "item"),
      scene: {
        groups: [],
        props: patternProp({ tickets: "number-cards", stones: "park-paths", lockers: "cupboard", signposts: "signpost", pegs: "number-cards" }, frame),
        caption: `One of five numbers is smudged out`,
        people: c.people,
      },
      diagram: { kind: "pattern", terms: values.map((v, i) => (i === hidden ? null : v)), rule: rule(stepBy, up) },
    };
  },
};

export const PATTERNS: Generator[] = [nextTerm, nthTerm, whichTerm, missingTerm];
