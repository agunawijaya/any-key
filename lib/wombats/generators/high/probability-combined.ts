import { asked, castFor, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import { fraction } from "../../numbers";
import { article } from "../../words";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Quantity, Step } from "../../types";
import { worldOf, type World } from "../../worlds";
import { mistakesFor, num, onGrid } from "./mechanics-kit";
import { BELT_ITEMS, BELT_WORLDS, chanceAnswer, drawUntil, listRuns, plusJoin, props, readsAsFraction, sum, twoDiceChart, waysToTotal } from "./probability-kit";

/*
 * Chances of two things happening together: two counters drawn from a bag
 * without putting the first back, a bus that is late more often in the rain,
 * a part that must pass two independent checks, and two thrown dice. Every
 * answer is a chance, marked as a fraction or a decimal.
 */

const TOPIC = "probability-statistics";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

const finish = (parts: Parts): Draft => ({ ...parts, answer: chanceAnswer(parts.asked) });

const chance = (id: string, label: string, value: number, role: Quantity["role"] = "between") => quantity(id, label, value, "ratio", role);

/** A chance can't be above 1 or below 0, and is shown as a fraction, so a slip must be a chance with a small denominator to be one a player could type. */
const chanceMistakes = (answer: number, list: Mistake[]) => mistakesFor(answer, list.filter((m) => m.value > 0 && m.value < 1 && readsAsFraction(m.value)));

const PUT_BACK_SLIP = "That puts the first one back before the second draw. It is not put back, so the second chance has one fewer to choose from.";

/* ---------- Two counters from a bag, the first not put back ---------- */

type BagAsk = "both" | "atleast" | "differ" | "cond";

const BAG_ASKS: BagAsk[] = ["both", "atleast", "differ", "cond"];

const PIECES = [
  { one: "counter", many: "counters" },
  { one: "marble", many: "marbles" },
  { one: "bead", many: "beads" },
  { one: "token", many: "tokens" },
];

const CONTAINERS = ["bag", "jar", "pouch", "tin"];

const COLOURS = ["red", "blue", "green", "yellow", "white", "black", "pink", "orange"];

/** The chance each bag question has, from how many of each colour the bag holds (the first colour is the one asked about). */
function bagChance(ask: BagAsk, counts: number[]): number {
  const all = sum(counts);
  const pairs = all * (all - 1);
  const matching = sum(counts.map((n) => n * (n - 1)));
  const bothFirst = counts[0] * (counts[0] - 1);
  switch (ask) {
    case "both":
      return bothFirst / pairs;
    case "atleast":
      return 1 - ((all - counts[0]) * (all - counts[0] - 1)) / pairs;
    case "differ":
      return 1 - matching / pairs;
    case "cond":
      return bothFirst / matching;
  }
}

/** The tree of two draws, each leaf named by the colours drawn; the leaves the question is about end in "= ?". */
function bagTree(colours: string[], counts: number[], inEvent: (first: number, second: number) => boolean, refs: { first?: string; second?: string; event: string; mark?: boolean; given?: string }): Diagram {
  const all = sum(counts);
  const mark = refs.mark ?? true;
  return {
    kind: "tree",
    branches: colours.map((first, i) => ({
      label: first,
      p: fraction(counts[i], all),
      ...(i === 0 && refs.first ? { ref: refs.first } : {}),
      then: colours.map((second, j) => ({
        label: second,
        p: fraction(counts[j] - (i === j ? 1 : 0), all - 1),
        ...(i === 0 && j === 0 && refs.second ? { ref: refs.second } : {}),
        outcome: inEvent(i, j) ? { label: mark ? `${first}, ${second} = ?` : `${first}, ${second}${refs.given ? `, ${refs.given} = ?` : ""}`, ref: refs.event } : { label: `${first}, ${second}` },
      })),
    })),
  };
}

type BagCase = Pick<Parts, "steps" | "mistakes" | "hints" | "idea" | "equations" | "quantities" | "diagram" | "relations">;

function twoFromTheBag({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick(BAG_ASKS);
  const piece = ctx.rng.pick(PIECES);
  const container = ctx.rng.pick(CONTAINERS);
  const names = ctx.rng.shuffle(COLOURS);
  const counts = drawUntil(
    () => [ctx.rng.int(3, 6), ctx.rng.int(2, 5), ctx.rng.int(2, 4)].slice(0, ctx.rng.int(2, 3)),
    (candidate) => readsAsFraction(bagChance(ask, candidate)),
  );
  const colours = names.slice(0, counts.length);
  const held = counts.map((n, i) => quantity(`c${i}`, `${colours[i]} ${piece.many}`, n, "item"));
  const width = quantity("width", `width of each ${piece.one}`, onGrid(ctx.rng, 2, 4, 0.5), "cm", "distractor");
  const ids = held.map((q) => q.id);
  const all = sum(counts);
  const target = colours[0];
  const c0 = counts[0];
  const others = all - c0;
  const total = (v: Record<string, number>) => sum(ids.map((id) => v[id]));
  const matching = sum(counts.map((n) => n * (n - 1)));
  const matchingWork = counts.map((n) => `${n} × ${n - 1}`).join(" + ");

  const first = chance("first", `chance the first is ${target}`, c0 / all);
  const second = chance("second", `chance the second is ${target} too`, (c0 - 1) / (all - 1));
  const both = chance("both", `chance both are ${target}`, first.value * second.value, ask === "both" ? "asked" : "between");
  const neither = chance("neither", `chance neither is ${target}`, (others / all) * ((others - 1) / (all - 1)));
  const same = chance("same", "chance the two match", matching / (all * (all - 1)));
  const result = ask === "both" ? both : chance(ask, "chance asked", bagChance(ask, counts), "asked");

  const bothWork = `(${c0} ÷ ${all}) × (${c0 - 1} ÷ ${all - 1})`;
  const bothSays = `${fraction(c0, all)} × ${fraction(c0 - 1, all - 1)} = ${fraction(c0 * (c0 - 1), all * (all - 1))}`;
  const firstStep: Step = {
    ...step(`There are ${all} ${piece.many} and ${c0} of them are ${target}, so the first one is ${target} with chance ${c0} out of ${all}.`, `${c0} ÷ ${all}`, first.value, "ratio", "first"),
    show: `P(first is ${target}) = ${target} ÷ all`,
    wrong: [[`${c0} ÷ ${others}`, `That sets the ${target} ones against the others. A chance compares them with all the ${piece.many}.`]],
  };
  const secondStep: Step = {
    ...step(`One ${target} ${piece.one} has gone and nothing was put back, so ${c0 - 1} ${target} are left among ${all - 1} ${piece.many}.`, `${c0 - 1} ÷ ${all - 1}`, second.value, "ratio", "second"),
    wrong: [
      [`${c0} ÷ ${all - 1}`, `The ${piece.one} taken first was ${target}, so there is one fewer ${target} as well as one fewer in all.`],
      [`${c0} ÷ ${all}`, "Nothing is put back, so the bag now holds one fewer."],
    ],
  };
  const bothStep: Step = {
    ...step(`Along a branch the chances multiply: ${bothSays}.`, bothWork, both.value, "ratio", "both"),
    show: "P(both) = P(first) × P(second, after the first)",
    wrong: [
      [`(${c0} ÷ ${all}) + (${c0 - 1} ÷ ${all - 1})`, "Adding the chances would mean either could happen. Both must happen, so multiply."],
      [`(${c0} ÷ ${all}) × (${c0} ÷ ${all})`, "That puts the first one back. Here the second draw is from a smaller bag."],
    ],
  };
  const sameStep: Step = {
    ...step(`The two match when both are ${colours.map((name, i) => `${name} (${counts[i]} × ${counts[i] - 1} ways)`).join(", or both ")}, out of ${all} × ${all - 1} ways to take two in order.`, `(${matchingWork}) ÷ (${all} × ${all - 1})`, same.value, "ratio", "same"),
    show: "P(match) = Σ over colours of P(first is it) × P(second is it too)",
    wrong: [[`(${counts.map((n) => `${n} × ${n}`).join(" + ")}) ÷ (${all} × ${all})`, "That puts the first one back each time. The second draw has one fewer to choose from."]],
  };

  const cases: Record<BagAsk, BagCase> = {
    both: {
      quantities: [...held, width, first, second, result],
      equations: [
        equation(`chance the first is ${target} = ${target} ÷ all`, ["first", ...ids], (v) => v.first * total(v) - v.c0),
        equation(`chance the second is ${target} = ${target} left ÷ all left`, ["second", ...ids], (v) => v.second * (total(v) - 1) - (v.c0 - 1)),
        equation("both = first × second", ["both", "first", "second"], (v) => v.both - v.first * v.second),
      ],
      relations: relations("P(both) = P(first) × P(second, after the first has gone)", ["P(both) = P(first) × P(first)", "The first one is not put back, so the second chance has one fewer in the bag."], ["P(both) = P(first) + P(second)", "Chances along a branch multiply. Adding is for 'either', not 'both'."]),
      steps: [firstStep, secondStep, bothStep],
      mistakes: chanceMistakes(result.value, [
        mistake((c0 / all) ** 2, PUT_BACK_SLIP, 1),
        mistake(first.value + second.value, "Chances along a branch multiply. Adding them would mean either could happen.", 2),
        mistake(first.value, `That is only the chance the first one is ${target}. The second must be ${target} too.`, 0),
      ]),
      hints: ["Draw the tree: the first draw, then the second draw from what is left.", `After one ${target} ${piece.one} is taken, how many ${target} are left, and how many ${piece.many} in all?`, "Both must happen, so multiply along the branch."],
      idea: "Without putting the first back, the second chance is worked out from a smaller bag; along a branch the chances multiply.",
      diagram: bagTree(colours, counts, (i, j) => i === 0 && j === 0, { first: "first", second: "second", event: "both" }),
    },
    atleast: {
      quantities: [...held, width, neither, result],
      equations: [
        equation("neither = (others ÷ all) × (others left ÷ all left)", ["neither", ...ids], (v) => v.neither * total(v) * (total(v) - 1) - (total(v) - v.c0) * (total(v) - v.c0 - 1)),
        equation("at least one = 1 − neither", ["atleast", "neither"], (v) => v.atleast - (1 - v.neither)),
      ],
      relations: relations("P(at least one) = 1 − P(none)", ["P(at least one) = P(first) + P(second)", "That counts the draws where both are the colour twice."], ["P(at least one) = P(none)", "That is the opposite event: none of the colour at all."]),
      steps: [
        {
          ...step(`The opposite of "at least one ${target}" is "no ${target} at all": both come from the other ${others} ${piece.many}, first ${others} out of ${all}, then ${others - 1} out of ${all - 1}.`, `(${others} ÷ ${all}) × (${others - 1} ÷ ${all - 1})`, neither.value, "ratio", "neither"),
          wrong: [
            [`(${others} ÷ ${all}) × (${others} ÷ ${all})`, "That puts the first one back. The second draw has one fewer to choose from."],
            [`(${c0} ÷ ${all}) × (${c0 - 1} ÷ ${all - 1})`, `That is the chance both are ${target}, not the chance neither is.`],
          ],
        },
        { ...step(`"At least one" and "none" cover every case between them, so take the chance of none away from 1.`, `1 − ${num(neither.value)}`, result.value, "ratio", ask), wrong: [[`${num(neither.value)}`, "That is the chance of none, the opposite event."]] },
      ],
      mistakes: chanceMistakes(result.value, [
        mistake(neither.value, `That is the chance neither is ${target}. Take it away from 1 for "at least one".`, 1),
        mistake(1 - (others / all) ** 2, PUT_BACK_SLIP, 0),
        mistake(first.value + c0 / all, `That adds the chance the first is ${target} to the chance the second is ${target}, which counts the draws where both are ${target} twice.`, 0),
      ]),
      hints: [`"At least one" is awkward to count directly. What is the opposite event?`, `Work out the chance that neither is ${target}, keeping in mind nothing is put back.`, "The two events cover every case, so their chances add to 1."],
      idea: `It is easier to find the chance of no ${target} at all and take it from 1 than to add up every way of getting one or two.`,
      diagram: bagTree(colours, counts, (i, j) => i === 0 || j === 0, { event: ask }),
    },
    differ: {
      quantities: [...held, width, same, result],
      equations: [
        equation("the two match = Σ colour × (colour − 1) ÷ (all × (all − 1))", ["same", ...ids], (v) => v.same * total(v) * (total(v) - 1) - sum(ids.map((id) => v[id] * (v[id] - 1)))),
        equation("different = 1 − the two match", ["differ", "same"], (v) => v.differ - (1 - v.same)),
      ],
      relations: relations("P(different) = 1 − P(the two match)", ["P(different) = P(the two match)", "That is the opposite event. The question asks for different colours."], ["P(different) = 1 − P(first)", "The first colour alone does not say whether the second one differs."]),
      steps: [sameStep, { ...step("The two either match or differ, so take the chance they match away from 1.", `1 − ${num(same.value)}`, result.value, "ratio", ask), wrong: [[`${num(same.value)}`, "That is the chance the two match. The question asks for different colours."]] }],
      mistakes: chanceMistakes(result.value, [
        mistake(same.value, "That is the chance the two match. Take it away from 1 for different colours.", 1),
        mistake(1 - sum(counts.map((n) => (n / all) ** 2)), PUT_BACK_SLIP, 0),
        mistake(1 - first.value, `That is only the chance the first one is not ${target}.`, 0),
      ]),
      hints: ["Two cases cover everything: the colours match, or they differ.", "Which is quicker to count: all the ways to differ, or the ways to match?", "Add the chances of matching in each colour, then take the total from 1."],
      idea: "When the two draws either match or differ, the chance of differing is 1 minus the chance of matching.",
      diagram: bagTree(colours, counts, (i, j) => i !== j, { event: ask }),
    },
    cond: {
      quantities: [...held, width, both, same, result],
      equations: [
        equation(`both ${target} = (${target} ÷ all) × (${target} left ÷ all left)`, ["both", ...ids], (v) => v.both * total(v) * (total(v) - 1) - v.c0 * (v.c0 - 1)),
        equation("the two match = Σ colour × (colour − 1) ÷ (all × (all − 1))", ["same", ...ids], (v) => v.same * total(v) * (total(v) - 1) - sum(ids.map((id) => v[id] * (v[id] - 1)))),
        equation("chance given they match = both ÷ they match", ["cond", "both", "same"], (v) => v.cond * v.same - v.both),
      ],
      relations: relations("P(both | the two match) = P(both) ÷ P(the two match)", ["P(both | the two match) = P(both)", "Knowing the two match shrinks the cases, so the chance changes."], ["P(both | the two match) = P(the two match) ÷ P(both)", "The part goes on top: the chance of both, out of the cases that match."]),
      steps: [
        { ...bothStep, say: `First the chance both are ${target}: ${bothSays}.` },
        sameStep,
        {
          ...step(`Among the draws where the two match, the share that are both ${target} is the chance of both divided by the chance they match.`, `${num(both.value)} ÷ ${num(same.value)}`, result.value, "ratio", ask),
          show: "P(both | match) = P(both) ÷ P(match)",
          wrong: [
            [`${num(same.value)} ÷ ${num(both.value)}`, "The part goes on top: both, out of the cases that match."],
            [`${num(both.value)} × ${num(same.value)}`, "Dividing narrows the cases down to the matching ones; multiplying would shrink the chance instead."],
          ],
        },
      ],
      mistakes: chanceMistakes(result.value, [
        mistake(both.value, `That is the chance both are ${target} out of every possible pair. Knowing they match narrows the cases down.`, 2),
        mistake(same.value / both.value, "That divides the wrong way round: the part goes on top.", 2),
        mistake(c0 / all, `That is only the chance the first one is ${target}.`, 0),
      ]),
      hints: ["Once you know the two match, only the matching pairs are still possible.", `Find the chance both are ${target}, and the chance the two match at all.`, "The chance you want is the first, as a share of the second."],
      idea: "Knowing something has happened shrinks the cases to those that fit: divide the chance of both by the chance of what you know.",
      diagram: bagTree(colours, counts, (i, j) => i === 0 && j === 0, { event: ask, mark: false, given: "given a match" }),
    },
  };
  const questions = {
    both: para`As a fraction or a decimal, what is the ${asked("chance")} that both ${piece.many} are ${target}?`,
    atleast: para`As a fraction or a decimal, what is the ${asked("chance")} that at least one of the two ${piece.many} is ${target}?`,
    differ: para`As a fraction or a decimal, what is the ${asked("chance")} that the two ${piece.many} are different colours?`,
    cond: para`${c.friend.Name} peeks and sees that the two ${piece.many} match. Given that, and as a fraction or a decimal, what is the ${asked("chance")} that both are ${target}?`,
  };
  const picked = cases[ask];
  return finish({
    story: [
      para`${c.local.Name}, ${c.local.role}, keeps a ${container} of ${piece.many} ${w.at}. It holds ${listRuns(held.map((q, i) => [given(q), ` ${colours[i]}`]))} ${piece.many}, and each one is ${given(width)} across.`,
      para`${c.friend.run} shuts ${c.friend.their} eyes and takes out two ${piece.many}, ${key("one after the other")}, and ${c.friend.they} ${c.friend.does("do")} ${key("not put the first one back")}.`,
    ],
    question: questions[ask],
    asked: result,
    ...picked,
    keyWords: ["one after the other", "not put the first one back"],
    scene: { groups: [], props: props("counter-bag"), caption: `${all} ${piece.many} in a ${container}, two drawn`, people: c.people },
  });
}

/* ---------- A bus that is late more often in the rain ---------- */

type RainAsk = "late" | "cond" | "dot";

const RAIN_ASKS: RainAsk[] = ["late", "cond", "dot"];

type Weather = { rain: number; lateRain: number; lateDry: number };

function rainChance(ask: RainAsk, { rain, lateRain, lateDry }: Weather): number {
  const [pr, a, b] = [rain / 100, lateRain / 100, lateDry / 100];
  const late = pr * a + (1 - pr) * b;
  if (ask === "late") return late;
  if (ask === "cond") return (pr * a) / late;
  return (1 - pr) * (1 - b);
}

function busInTheRain({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick(RAIN_ASKS);
  // Rain a multiple of 10 and the late chances multiples of 5 keep every product to three decimals, so the printed working is exact.
  const weather = drawUntil(
    (): Weather => ({ rain: 10 * ctx.rng.int(1, 6), lateRain: 5 * ctx.rng.int(3, 12), lateDry: 5 * ctx.rng.int(1, 6) }),
    (d) => readsAsFraction(rainChance(ask, d)) && d.lateRain > d.lateDry,
  );
  const rain = quantity("rain", "chance of rain", weather.rain, "percent");
  const lateRain = quantity("lateRain", "chance the bus is late when it rains", weather.lateRain, "percent");
  const lateDry = quantity("lateDry", "chance the bus is late when it is dry", weather.lateDry, "percent");
  const ride = quantity("ride", "length of the ride", onGrid(ctx.rng, 15, 45, 5), "min", "distractor");
  const [pr, a, b] = [weather.rain / 100, weather.lateRain / 100, weather.lateDry / 100];

  const rl = chance("rl", "chance of rain and a late bus", pr * a);
  const dl = chance("dl", "chance of a dry morning and a late bus", (1 - pr) * b);
  const late = chance("late", "chance the bus is late", pr * a + (1 - pr) * b, ask === "late" ? "asked" : "between");
  const dry = chance("dry", "chance of a dry morning", 1 - pr);
  const dot = chance("dot", "chance of a dry morning and an on-time bus", (1 - pr) * (1 - b), "asked");
  const cond = chance("cond", "chance it is raining given the bus is late", (pr * a) / late.value, "asked");

  const rlStep: Step = {
    ...step(`It rains on ${num(pr)} of mornings and then the bus is late ${num(a)} of the time, so rain and a late bus together have chance ${num(pr)} × ${num(a)}.`, `${num(pr)} × ${num(a)}`, rl.value, "ratio", "rl"),
    show: "P(rain and late) = P(rain) × P(late, given rain)",
    wrong: [
      [`${num(pr)} + ${num(a)}`, "Both things happen together, so multiply; adding would be for either one."],
      [`${num(1 - pr)} × ${num(a)}`, "The morning has to be rainy here, and a dry morning has chance 1 − the chance of rain."],
    ],
  };
  const dlStep: Step = {
    ...step(`A dry morning has chance 1 − ${num(pr)} = ${num(1 - pr)}, and then the bus is late ${num(b)} of the time.`, `(1 − ${num(pr)}) × ${num(b)}`, dl.value, "ratio", "dl"),
    wrong: [[`${num(pr)} × ${num(b)}`, "The morning has to be dry: that is 1 minus the chance of rain, not the chance of rain."]],
  };
  const lateTotalWork = `${num(rl.value)} + (1 − ${num(pr)}) × ${num(b)}`;

  const treeLeaf = (label: string, event: boolean, ref: string) => (event ? { label: `${label} = ?`, ref } : { label });
  const tree = (events: { rainLate?: string; dryLate?: string; dryOnTime?: string; mark?: boolean; given?: boolean }): Diagram => ({
    kind: "tree",
    branches: [
      {
        label: "rain",
        p: `${weather.rain}%`,
        ref: "rain",
        then: [
          { label: "late", p: `${weather.lateRain}%`, ref: "lateRain", outcome: events.rainLate ? { label: events.mark === false ? (events.given ? "rain, given late = ?" : "rain, late") : "rain, late = ?", ref: events.rainLate } : { label: "rain, late" } },
          { label: "on time", p: `${100 - weather.lateRain}%`, outcome: { label: "rain, on time" } },
        ],
      },
      {
        label: "dry",
        p: `${100 - weather.rain}%`,
        then: [
          { label: "late", p: `${weather.lateDry}%`, ref: "lateDry", outcome: events.dryLate ? treeLeaf("dry, late", true, events.dryLate) : { label: "dry, late" } },
          { label: "on time", p: `${100 - weather.lateDry}%`, outcome: events.dryOnTime ? treeLeaf("dry, on time", true, events.dryOnTime) : { label: "dry, on time" } },
        ],
      },
    ],
  });

  const cases: Record<RainAsk, Pick<Parts, "quantities" | "equations" | "relations" | "steps" | "mistakes" | "hints" | "idea" | "diagram" | "question">> = {
    late: {
      quantities: [rain, lateRain, lateDry, ride, rl, dl, late],
      equations: [
        equation("rain and late = chance of rain × chance late in rain", ["rl", "rain", "lateRain"], (v) => v.rl - (v.rain / 100) * (v.lateRain / 100)),
        equation("dry and late = chance of dry × chance late when dry", ["dl", "rain", "lateDry"], (v) => v.dl - (1 - v.rain / 100) * (v.lateDry / 100)),
        equation("late = rain and late + dry and late", ["late", "rl", "dl"], (v) => v.late - v.rl - v.dl),
      ],
      relations: relations("P(late) = P(rain and late) + P(dry and late)", ["P(late) = P(late, given rain) + P(late, given dry)", "Each late chance only counts on its own kind of morning, so weigh it by how often that morning comes."], ["P(late) = P(late, given rain) × P(late, given dry)", "The bus is late in one way or the other, not both at once, so add the two ways."]),
      steps: [
        rlStep,
        dlStep,
        { ...step("The bus is late after a rainy morning or after a dry one, never both, so add the two chances.", `${num(rl.value)} + ${num(dl.value)}`, late.value, "ratio", "late"), wrong: [[`${num(rl.value)} × ${num(dl.value)}`, "The bus is late in one way or the other, not both at once, so add."]] },
      ],
      mistakes: chanceMistakes(late.value, [
        mistake((a + b) / 2, "That averages the two late chances as if rain and dry mornings were equally common.", 2),
        mistake(rl.value, "That counts only the rainy mornings. A late bus on a dry morning counts too.", 2),
        mistake(a, "That is the chance the bus is late when it rains, not on any morning.", 0),
      ]),
      hints: ["Draw a tree: first rain or dry, then late or on time.", "In how many kinds of morning can the bus be late? Find the chance of each.", "The two kinds never happen together, so add their chances."],
      idea: "To find the overall chance of an event that can happen in several separate ways, find the chance of each way and add them.",
      diagram: tree({ rainLate: "late", dryLate: "late" }),
      question: para`As a fraction or a decimal, what is the ${asked("chance")} that the bus is late on a morning picked at random?`,
    },
    cond: {
      quantities: [rain, lateRain, lateDry, ride, rl, late, cond],
      equations: [
        equation("rain and late = chance of rain × chance late in rain", ["rl", "rain", "lateRain"], (v) => v.rl - (v.rain / 100) * (v.lateRain / 100)),
        equation("late = rain and late + dry and late", ["late", "rl", "rain", "lateDry"], (v) => v.late - v.rl - (1 - v.rain / 100) * (v.lateDry / 100)),
        equation("chance of rain given late = rain and late ÷ late", ["cond", "rl", "late"], (v) => v.cond * v.late - v.rl),
      ],
      relations: relations("P(rain | late) = P(rain and late) ÷ P(late)", ["P(rain | late) = P(late, given rain)", "That answers the question the other way round: it starts from rain, not from the late bus."], ["P(rain | late) = P(rain)", "Hearing the bus is late is news, so the chance of rain changes."]),
      steps: [
        rlStep,
        { ...step("The bus is late after a rainy morning or after a dry one, so add the two chances.", lateTotalWork, late.value, "ratio", "late"), wrong: [[`${num(rl.value)} × (1 − ${num(pr)}) × ${num(b)}`, "The bus is late in one way or the other, not both at once, so add."]] },
        {
          ...step("Out of all the mornings the bus is late, the share that were rainy is the chance of rain and late, divided by the chance of late.", `${num(rl.value)} ÷ ${num(late.value)}`, cond.value, "ratio", "cond"),
          show: "P(rain | late) = P(rain and late) ÷ P(late)",
          wrong: [[`${num(late.value)} ÷ ${num(rl.value)}`, "The part goes on top: rain and late, out of all the late mornings."]],
        },
      ],
      mistakes: chanceMistakes(cond.value, [
        mistake(a, "That is the chance the bus is late given rain. The question runs the other way: rain, given a late bus.", 2),
        mistake(rl.value, "That is rain and late out of all mornings, not out of the late ones. Divide by the chance of a late bus.", 2),
        mistake(pr, "That is the chance of rain before hearing the bus is late. The news changes it.", 0),
      ]),
      hints: ["Hearing the bus is late narrows the mornings you are thinking about to the late ones.", "Find the chance the bus is late at all, by adding the rainy and dry ways.", "Then ask what share of those late mornings were rainy."],
      idea: "A conditional chance is the chance of both things, as a share of the chance of the thing you know.",
      diagram: tree({ rainLate: "cond", mark: false, given: true }),
      question: para`This morning the bus is late. As a fraction or a decimal, what is the ${asked("chance")} that it is raining?`,
    },
    dot: {
      quantities: [rain, lateRain, lateDry, ride, dry, dot],
      equations: [equation("dry = 1 − chance of rain", ["dry", "rain"], (v) => v.dry - (1 - v.rain / 100)), equation("dry and on time = dry × on time when dry", ["dot", "dry", "lateDry"], (v) => v.dot - v.dry * (1 - v.lateDry / 100))],
      relations: relations("P(dry and on time) = P(dry) × P(on time, given dry)", ["P(dry and on time) = P(dry) × P(late, given dry)", "On time is the opposite of late: take the late chance away from 1."], ["P(dry and on time) = P(on time, given dry)", "That ignores how often the morning is dry in the first place."]),
      steps: [
        { ...step(`A dry morning is the opposite of a rainy one, so its chance is 1 − ${num(pr)}.`, `1 − ${num(pr)}`, dry.value, "ratio", "dry"), wrong: [[`${num(pr)}`, "That is the chance of rain, not of a dry morning."]] },
        {
          ...step(`On a dry morning the bus is on time ${num(1 - b)} of the time (1 − ${num(b)}), so multiply.`, `${num(dry.value)} × (1 − ${num(b)})`, dot.value, "ratio", "dot"),
          wrong: [
            [`${num(dry.value)} × ${num(b)}`, "That is a dry morning and a late bus. On time is 1 minus the late chance."],
            [`${num(dry.value)} + (1 − ${num(b)})`, "Both things must happen on the same morning, so multiply."],
          ],
        },
      ],
      mistakes: chanceMistakes(dot.value, [
        mistake(1 - b, "That is the chance the bus is on time given a dry morning. Weigh it by how often the morning is dry.", 1),
        mistake(dl.value, "That is a dry morning and a late bus. On time is 1 minus the late chance.", 1),
        mistake(pr * (1 - b), "That uses the chance of rain where the morning must be dry.", 1),
      ]),
      hints: ["Two things must both happen on the same morning: dry, and on time.", "Find the chance the morning is dry, then the chance the bus is on time on a dry morning.", "Multiply along the branch."],
      idea: "Both things must happen, so multiply the chance of the first by the chance of the second given the first.",
      diagram: tree({ dryOnTime: "dot" }),
      question: para`As a fraction or a decimal, what is the ${asked("chance")} that a morning is dry and the bus is on time?`,
    },
  };
  const picked = cases[ask];
  return finish({
    story: [
      para`${c.friend.run} rides the bus to work ${w.at}, a journey of ${given(ride)}.`,
      para`It rains on ${given(rain)} of mornings. On a rainy morning the bus is ${key("late")} ${given(lateRain)} of the time, and on a dry morning only ${given(lateDry)} of the time.`,
    ],
    asked: ask === "late" ? late : ask === "cond" ? cond : dot,
    ...picked,
    keyWords: ["late", "rains"],
    scene: { groups: [], props: props("bus"), caption: `A bus that is late more often when it rains`, people: c.people },
  });
}

/* ---------- A part that must pass two independent checks ---------- */

type BeltAsk = "clean" | "atleast" | "exactly";

const BELT_ASKS: BeltAsk[] = ["clean", "atleast", "exactly"];

function beltChance(ask: BeltAsk, x: number, y: number): number {
  if (ask === "clean") return (1 - x) * (1 - y);
  if (ask === "atleast") return 1 - (1 - x) * (1 - y);
  return x * (1 - y) + (1 - x) * y;
}

function twoChecks({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick(BELT_ASKS);
  const item = BELT_ITEMS[ctx.world];
  // One check is a multiple of 5 and the other of 10, so every product has at most three decimals.
  const [percentX, percentY] = ctx.rng.shuffle([5 * ctx.rng.int(1, 10), 10 * ctx.rng.int(1, 5)]);
  const x = percentX / 100;
  const y = percentY / 100;
  const weight = quantity("weight", "share rejected by the weight check", percentX, "percent");
  const shape = quantity("shape", "share rejected by the shape check", percentY, "percent");
  const speed = quantity("speed", "speed of the belt", onGrid(ctx.rng, 0.2, 0.8, 0.1), "ms", "distractor");

  const passWeight = chance("passWeight", "chance of passing the weight check", 1 - x);
  const passShape = chance("passShape", "chance of passing the shape check", 1 - y);
  const clean = chance("clean", "chance of passing both checks", (1 - x) * (1 - y), ask === "clean" ? "asked" : "between");
  const onlyWeight = chance("onlyWeight", "chance only the weight check rejects", x * (1 - y));
  const onlyShape = chance("onlyShape", "chance only the shape check rejects", (1 - x) * y);
  const result = ask === "clean" ? clean : chance(ask, "chance asked", beltChance(ask, x, y), "asked");

  const passWeightStep: Step = { ...step(`The weight check rejects ${num(x)} of the ${item.many}, so ${num(1 - x)} pass it (1 − ${num(x)}).`, `1 − ${num(x)}`, passWeight.value, "ratio", "passWeight"), wrong: [[`${num(x)}`, "That is the share rejected. Passing is the rest, 1 minus it."]] };
  const passShapeStep: Step = { ...step(`In the same way ${num(1 - y)} pass the shape check (1 − ${num(y)}).`, `1 − ${num(y)}`, passShape.value, "ratio", "passShape"), wrong: [[`${num(y)}`, "That is the share rejected. Passing is the rest, 1 minus it."]] };
  const cleanStep: Step = {
    ...step(`The checks are independent, so the chance of passing both is the two chances multiplied.`, `${num(passWeight.value)} × ${num(passShape.value)}`, clean.value, "ratio", "clean"),
    show: "P(pass both) = P(pass weight) × P(pass shape)",
    wrong: [[`${num(passWeight.value)} + ${num(passShape.value)}`, "Both checks must be passed, so multiply; adding would give more than 1."]],
  };
  const cleanInline: Step = {
    ...step(`The checks are independent, so the chance of passing both is (1 − ${num(x)}) × (1 − ${num(y)}).`, `(1 − ${num(x)}) × (1 − ${num(y)})`, clean.value, "ratio", "clean"),
    show: "P(pass both) = P(pass weight) × P(pass shape)",
    wrong: [[`(1 − ${num(x)}) + (1 − ${num(y)})`, "Both checks must be passed, so multiply; adding would give more than 1."]],
  };

  const eventOf: Record<BeltAsk, (rejectedWeight: boolean, rejectedShape: boolean) => boolean> = {
    clean: (rw, rs) => !rw && !rs,
    atleast: (rw, rs) => rw || rs,
    exactly: (rw, rs) => rw !== rs,
  };
  const tree: Diagram = {
    kind: "tree",
    branches: [true, false].map((rw) => ({
      label: rw ? "rejected" : "passes",
      p: `${rw ? percentX : 100 - percentX}%`,
      ref: "weight",
      then: [true, false].map((rs) => ({
        label: rs ? "rejected" : "passes",
        p: `${rs ? percentY : 100 - percentY}%`,
        ref: "shape",
        outcome: { label: `${rw ? "weight rejects" : "weight passes"}, ${rs ? "shape rejects" : "shape passes"}${eventOf[ask](rw, rs) ? " = ?" : ""}`, ...(eventOf[ask](rw, rs) ? { ref: result.id } : {}) },
      })),
    })),
  };

  const cases: Record<BeltAsk, Pick<Parts, "quantities" | "equations" | "relations" | "steps" | "mistakes" | "hints" | "idea" | "question">> = {
    clean: {
      quantities: [weight, shape, speed, passWeight, passShape, clean],
      equations: [
        equation("pass the weight check = 1 − share rejected", ["passWeight", "weight"], (v) => v.passWeight - (1 - v.weight / 100)),
        equation("pass the shape check = 1 − share rejected", ["passShape", "shape"], (v) => v.passShape - (1 - v.shape / 100)),
        equation("pass both = pass weight × pass shape", ["clean", "passWeight", "passShape"], (v) => v.clean - v.passWeight * v.passShape),
      ],
      relations: relations("P(pass both) = P(pass weight) × P(pass shape)", ["P(pass both) = P(pass weight) + P(pass shape)", "Both checks must be passed together, so multiply; adding would give more than 1."], ["P(pass both) = 1 − P(reject weight) − P(reject shape)", "That subtracts the ones rejected by both checks twice, so it is too small."]),
      steps: [passWeightStep, passShapeStep, cleanStep],
      mistakes: chanceMistakes(clean.value, [
        mistake(1 - x - y, `Taking both reject shares away from 1 takes the ${item.many} rejected by both checks away twice.`, 2),
        mistake(x * y, "That is the chance of being rejected by both checks, not of passing both.", 2),
        mistake(1 - x, "That is only the chance of passing the weight check. It must pass the shape check too.", 0),
      ]),
      hints: ["What is the chance of passing each check on its own?", "The checks are independent, so what happens at one tells nothing about the other.", "Passing both means passing one and passing the other: multiply."],
      idea: "For independent events, the chance that both happen is the product of their chances.",
      question: para`As a fraction or a decimal, what is the ${asked("chance")} that ${article(item.one)} passes both checks?`,
    },
    atleast: {
      quantities: [weight, shape, speed, clean, result],
      equations: [equation("pass both = (1 − weight share) × (1 − shape share)", ["clean", "weight", "shape"], (v) => v.clean - (1 - v.weight / 100) * (1 - v.shape / 100)), equation("rejected at least once = 1 − pass both", ["atleast", "clean"], (v) => v.atleast - (1 - v.clean))],
      relations: relations("P(at least one rejects) = 1 − P(pass both)", ["P(at least one rejects) = P(reject weight) + P(reject shape)", `That counts a ${item.one} rejected by both checks twice.`], ["P(at least one rejects) = P(reject weight) × P(reject shape)", "That is the chance both reject, a smaller event."]),
      steps: [cleanInline, { ...step(`Every ${item.one} either passes both checks or is rejected at least once, so take the chance of passing both away from 1.`, `1 − ${num(clean.value)}`, result.value, "ratio", ask), wrong: [[`${num(clean.value)}`, "That is the chance of passing both, the opposite event."]] }],
      mistakes: chanceMistakes(result.value, [
        mistake(x + y, `Adding the two reject shares counts the ${item.many} rejected by both checks twice.`, 1),
        mistake(clean.value, "That is the chance of passing both. Take it away from 1 for being rejected at least once.", 1),
        mistake(x * y, "That is the chance of being rejected by both checks, a smaller event.", 0),
      ]),
      hints: [`"At least one" is awkward to count directly. What is the opposite event?`, "Find the chance of passing both, using independence.", "The opposite events cover every case, so their chances add to 1."],
      idea: "The chance of at least one of several events is 1 minus the chance that none of them happens.",
      question: para`As a fraction or a decimal, what is the ${asked("chance")} that ${article(item.one)} is rejected by at least one of the checks?`,
    },
    exactly: {
      quantities: [weight, shape, speed, onlyWeight, onlyShape, result],
      equations: [
        equation("only the weight check rejects = weight share × (1 − shape share)", ["onlyWeight", "weight", "shape"], (v) => v.onlyWeight - (v.weight / 100) * (1 - v.shape / 100)),
        equation("only the shape check rejects = (1 − weight share) × shape share", ["onlyShape", "weight", "shape"], (v) => v.onlyShape - (1 - v.weight / 100) * (v.shape / 100)),
        equation("exactly one rejects = the two ways added", ["exactly", "onlyWeight", "onlyShape"], (v) => v.exactly - v.onlyWeight - v.onlyShape),
      ],
      relations: relations("P(exactly one) = P(only weight rejects) + P(only shape rejects)", ["P(exactly one) = P(reject weight) + P(reject shape)", "That also counts the ones both checks reject, which is two rejections, not exactly one."], ["P(exactly one) = P(reject weight) × P(reject shape)", "That is the chance that both reject."]),
      steps: [
        { ...step(`Only the weight check rejects: it rejects (chance ${num(x)}) and the shape check passes (chance 1 − ${num(y)}).`, `${num(x)} × (1 − ${num(y)})`, onlyWeight.value, "ratio", "onlyWeight"), wrong: [[`${num(x)} × ${num(y)}`, "That has the shape check rejecting too. Here it must pass, which is 1 minus its reject share."]] },
        { ...step(`Only the shape check rejects: the weight check passes (1 − ${num(x)}) and the shape check rejects (chance ${num(y)}).`, `(1 − ${num(x)}) × ${num(y)}`, onlyShape.value, "ratio", "onlyShape"), wrong: [[`${num(x)} × ${num(y)}`, "That has the weight check rejecting too. Here it must pass, which is 1 minus its reject share."]] },
        { ...step("The two ways can't happen together, so add them.", `${num(onlyWeight.value)} + ${num(onlyShape.value)}`, result.value, "ratio", ask), wrong: [[`${num(onlyWeight.value)} × ${num(onlyShape.value)}`, "These are two separate ways of the same event, so add them."]] },
      ],
      mistakes: chanceMistakes(result.value, [
        mistake(x + y, `That adds the two reject shares, which counts the ${item.many} rejected by both checks twice, and they are not exactly one.`, 2),
        mistake(beltChance("atleast", x, y), "That is the chance of at least one rejection, which includes the ones both checks reject.", 2),
        mistake(onlyWeight.value, "That is only one of the two ways: the shape check might be the one that rejects.", 0),
      ]),
      hints: ["There are two ways to have exactly one rejection. Name them.", "For each way, one check must reject and the other must pass. Multiply.", "The two ways can't both happen, so add them."],
      idea: "When an event can happen in separate ways, find the chance of each way (multiplying for independent checks) and add them.",
      question: para`As a fraction or a decimal, what is the ${asked("chance")} that ${article(item.one)} is rejected by exactly one of the checks?`,
    },
  };
  const picked = cases[ask];
  return finish({
    story: [
      para`At the packing line ${w.at}, every ${item.one} rides a ${key("conveyor belt")} that moves at ${given(speed)}, past two checks.`,
      para`The weight check rejects ${given(weight)} of the ${item.many}, and the shape check rejects ${given(shape)}. The two checks ${key("work separately")}: what one finds tells the other nothing.`,
    ],
    asked: result,
    ...picked,
    keyWords: ["conveyor belt", "work separately"],
    scene: { groups: [], props: props("conveyor-belt"), caption: `Two checks on a conveyor belt`, people: c.people },
    diagram: tree,
  });
}

/* ---------- Two thrown dice ---------- */

type DiceAsk = "win" | "six" | "cond";

const DICE_ASKS: DiceAsk[] = ["win", "six", "cond"];

const throwsWithTotalAtLeast = (target: number) => sum(Array.from({ length: 13 - target }, (_, i) => waysToTotal(target + i)));

/** Winning throws (total at least `target`) that show a six, as the first die's choices and then the second's. */
const sixesWhenWon = (target: number): [first: number, second: number] => [13 - target, 12 - target];

function twoDice({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick(DICE_ASKS);
  const targetValue = ask === "win" ? ctx.rng.int(7, 11) : ctx.rng.int(7, 10);
  const size = quantity("size", "width of each die", onGrid(ctx.rng, 14, 20, 1), "mm", "distractor");
  const target = quantity("target", "total needed to win", targetValue, "none");
  const winning = throwsWithTotalAtLeast(targetValue);
  const [bySix, byOther] = sixesWhenWon(targetValue);
  const ways = quantity("ways", "throws that win", winning, "item", "between");
  const sixes = quantity("sixes", "winning throws that show a six", bySix + byOther, "item", "between");
  const none = chance("none", "chance neither die is a six", 25 / 36);
  const win = chance("win", "chance a throw wins", winning / 36, ask === "win" ? "asked" : "between");
  const six = chance("six", "chance of at least one six", 11 / 36, "asked");
  const cond = chance("cond", "chance of a six given the throw won", (bySix + byOther) / winning, "asked");
  const totals = Array.from({ length: 13 - targetValue }, (_, i) => waysToTotal(targetValue + i));
  const countWhere = (test: (a: number, b: number) => boolean) => {
    let n = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (test(a, b)) n++;
    return n;
  };

  const waysStep: Step = {
    ...step(`Each total can be made in a different number of ways out of the 36 throws; the totals from ${targetValue} to 12 can be made in ${totals.join(", ")} ways, which add up to ${winning}.`, plusJoin(totals), winning, "item", "ways"),
    wrong: [[`${waysToTotal(targetValue)}`, `That counts only the total of exactly ${targetValue}. The totals above it win as well.`]],
  };

  const cases: Record<DiceAsk, Pick<Parts, "quantities" | "equations" | "relations" | "steps" | "mistakes" | "hints" | "idea" | "question" | "diagram" | "story">> = {
    win: {
      story: [para`${c.local.Name}, ${c.local.role}, runs a dice game ${w.at}. A player throws two ordinary dice, each ${given(size)} across, and adds the two numbers.`, para`A player ${key("wins")} when the total is ${given(target)} or more.`],
      quantities: [size, target, ways, win],
      equations: [equation("winning throws = throws with a total of at least the target", ["ways", "target"], (v) => v.ways - countWhere((a, b) => a + b >= v.target)), equation("chance = winning throws ÷ 36", ["win", "ways"], (v) => v.win * 36 - v.ways)],
      relations: relations("chance = (throws with a big enough total) ÷ 36", ["chance = (number of winning totals) ÷ 11", "The totals are not equally likely: 7 can be made six ways, 12 only one."], ["chance = (throws that make exactly the target) ÷ 36", "'Or more' includes every higher total as well."]),
      steps: [waysStep, { ...step(`All 36 throws are equally likely, so the chance is the winning ones out of 36.`, `${winning} ÷ 36`, win.value, "ratio", "win"), wrong: [[`${winning} ÷ 12`, "There are 36 equally likely throws of two dice, not 12."]] }],
      mistakes: chanceMistakes(win.value, [
        mistake((13 - targetValue) / 11, "That treats the 11 possible totals as equally likely. They are not: middle totals come up more often.", 1),
        mistake(waysToTotal(targetValue) / 36, `That is the chance of exactly ${targetValue}, not ${targetValue} or more.`, 0),
        mistake(winning / 21, "There are 36 equally likely throws of two dice, not 21 pairs of numbers.", 1),
      ]),
      hints: ["How many different throws are there altogether, counting (1, 2) and (2, 1) as different?", `Count the throws that make ${targetValue}, then ${targetValue + 1}, and so on up to 12.`, "The chance is the winning throws out of all of them."],
      idea: "With equally likely outcomes, a chance is the number of outcomes that count out of all the outcomes.",
      diagram: twoDiceChart({ wins: { from: targetValue, ref: "ways", unknown: true } }),
      question: para`As a fraction or a decimal, what is the ${asked("chance")} that a player wins on one throw?`,
    },
    six: {
      story: [para`${c.local.Name}, ${c.local.role}, runs a dice game ${w.at}. A player throws two ordinary dice, each ${given(size)} across.`, para`A player ${key("wins")} with a throw that shows at least one six.`],
      quantities: [size, none, six],
      equations: [equation("neither is a six = 5 × 5 ÷ 36", ["none"], (v) => v.none * 36 - 25), equation("at least one six = 1 − neither", ["six", "none"], (v) => v.six - (1 - v.none))],
      relations: relations("P(at least one six) = 1 − P(no six on either die)", ["P(at least one six) = 1/6 + 1/6", "That counts the double six twice."], ["P(at least one six) = 1/6 × 1/6", "That is the chance of two sixes, not at least one."]),
      steps: [
        { ...step("A die is not a six with chance 5 out of 6, and the two dice are independent, so neither is a six with chance 5/6 × 5/6.", "(5 ÷ 6) × (5 ÷ 6)", none.value, "ratio", "none"), wrong: [["(1 ÷ 6) × (1 ÷ 6)", "That is two sixes. Neither die being a six has chance 5/6 each."]] },
        { ...step("At least one six is the opposite of no six at all, so take it away from 1.", `1 − ${num(none.value)}`, six.value, "ratio", "six"), wrong: [[`${num(none.value)}`, "That is the chance of no six, the opposite event."]] },
      ],
      mistakes: chanceMistakes(six.value, [
        mistake(1 / 3, "That adds 1/6 and 1/6, which counts the throw with two sixes twice.", 1),
        mistake(1 / 36, "That is the chance of two sixes, not at least one.", 0),
        mistake(none.value, "That is the chance of no six at all. Take it away from 1.", 1),
      ]),
      hints: ["Counting every way to get at least one six is fiddly. What is the opposite event?", "The chance that one die is not a six is 5 out of 6; the dice are independent.", "Take the chance of no six at all away from 1."],
      idea: "At least one is easiest as 1 minus none: find the chance that nothing happens and take it from 1.",
      question: para`As a fraction or a decimal, what is the ${asked("chance")} that a player wins on one throw?`,
    },
    cond: {
      story: [para`${c.local.Name}, ${c.local.role}, runs a dice game ${w.at}. A player throws two ordinary dice, each ${given(size)} across, and adds the two numbers.`, para`A player ${key("wins")} when the total is ${given(target)} or more.`],
      quantities: [size, target, ways, sixes, cond],
      equations: [
        equation("winning throws = throws with a total of at least the target", ["ways", "target"], (v) => v.ways - countWhere((a, b) => a + b >= v.target)),
        equation("winning throws showing a six", ["sixes", "target"], (v) => v.sixes - countWhere((a, b) => a + b >= v.target && (a === 6 || b === 6))),
        equation("chance of a six given a win = those with a six ÷ winning throws", ["cond", "sixes", "ways"], (v) => v.cond * v.ways - v.sixes),
      ],
      relations: relations("P(six | win) = (winning throws with a six) ÷ (winning throws)", ["P(six | win) = (throws with a six) ÷ 36", "Knowing the throw won leaves only the winning throws to choose from, not all 36."], ["P(six | win) = (winning throws) ÷ 36", "That is the chance of winning, not the chance of a six given a win."]),
      steps: [
        waysStep,
        {
          ...step(`Now count the winning throws that show a six: with a six on the first die, the second die has ${bySix} winning choices; with a six on the second die only, the first die has ${byOther}.`, `${bySix} + ${byOther}`, bySix + byOther, "item", "sixes"),
          wrong: [[`${bySix} + ${bySix}`, "A throw of two sixes would be counted twice. The second case is a six on the second die with the first die not a six."]],
        },
        { ...step("Knowing the throw won, the possible throws are the winning ones, so the chance is the winning throws with a six out of all winning throws.", `${bySix + byOther} ÷ ${winning}`, cond.value, "ratio", "cond"), wrong: [[`${bySix + byOther} ÷ 36`, "That is out of all 36 throws. Knowing the throw won leaves only the winning throws."]] },
      ],
      mistakes: chanceMistakes(cond.value, [
        mistake((bySix + byOther) / 36, "That is out of all 36 throws. Knowing the throw won leaves only the winning throws.", 2),
        mistake(winning / 36, "That is the chance of winning. The question asks about a six, given a win.", 1),
        mistake(11 / 36, "That is the chance of a six on any throw. Knowing the throw won changes it.", 2),
      ]),
      hints: ["Knowing the throw won leaves only the winning throws to think about.", "Count the winning throws, then the winning throws that include a six.", "Divide the second count by the first."],
      idea: "Knowing something already happened leaves only the outcomes that fit it, so count within them.",
      diagram: twoDiceChart({ wins: { from: targetValue, ref: "ways", unknown: false } }),
      question: para`A throw has won. As a fraction or a decimal, what is the ${asked("chance")} that at least one of the two dice shows a six?`,
    },
  };
  const picked = cases[ask];
  return finish({
    asked: ask === "win" ? win : ask === "six" ? six : cond,
    ...picked,
    keyWords: ["wins", "dice"],
    scene: { groups: [], props: props("dice"), caption: "Two dice thrown together", people: c.people },
  });
}

/* ---------- The generator ---------- */

type CombinedFrame = "bag" | "bus" | "belt" | "dice";

const COMBINED_BUILDERS: Record<CombinedFrame, (kit: Kit) => Draft> = { bag: twoFromTheBag, bus: busInTheRain, belt: twoChecks, dice: twoDice };

const combined: Generator = {
  id: "high.probability-statistics.combined-events",
  level: "high",
  topic: TOPIC,
  title: "Combined events",
  frames: ["bag", "bus", "belt", "dice"],
  frameWorlds: { belt: BELT_WORLDS },
  make: (ctx, frame) => COMBINED_BUILDERS[frame as CombinedFrame](kitFor(ctx)),
};

export const COMBINED_EVENTS: Generator[] = [combined];
