import { asked, castFor, equation, given, key, mistake, nounFor, para, quantity, relations, step, type Cast } from "../../author";
import { forReader } from "../../tidy";
import type { Answer, Diagram, Draft, Generator, MakeContext, Mistake, Quantity, Step } from "../../types";
import { worldOf, type World } from "../../worlds";
import { mistakesFor, num, numberAnswer, onGrid } from "./mechanics-kit";
import { BELT_ITEMS, BELT_WORLDS, listRuns, props, sum, twoDiceChart, waysToTotal } from "./probability-kit";

/*
 * What to expect on average: the tokens a spinner pays, the points on a
 * dice game's prize table, tickets drawn from a raffle bag, and how many
 * faulty parts a batch holds. Everything is points, tokens or parts: the
 * book has no stakes in money.
 */

const TOPIC = "probability-statistics";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

type Case = Pick<Parts, "quantities" | "equations" | "relations" | "steps" | "mistakes" | "hints" | "idea">;

/** A gain that may be a loss is typed with a minus sign; everything else is a plain decimal. */
const finish = (parts: Parts): Draft => ({ ...parts, answer: parts.asked.signed ? signedAnswer(parts.asked) : numberAnswer(parts.asked) });

const signedAnswer = (q: Quantity): Answer => ({ kind: "number", value: q.value, unit: q.unit, form: "signed", tolerance: { kind: "relative", share: 0.01 }, units: [] });

/* ---------- Prize tables: spinner, dice, raffle bag ---------- */

type PayAsk = "prize" | "fair" | "net" | "many";

/** One tier of a prize table: how many of the equally likely outcomes pay it, and what it pays. */
type Tier = { ways: number; prize: number };

type PayPlan = {
  ask: PayAsk;
  tiers: Tier[];
  /** All the equally likely outcomes, those that pay nothing included. */
  outcomes: number;
  /** What the prizes are counted in: "tokens" or "points". */
  unit: "tokens" | "points";
  /** One play in the story's words ("spin", "throw", "ticket") and several of them. */
  play: string;
  plays: string;
  /** What the sum over the table covers: "a full turn of the wheel". */
  coverage: string;
  /** What the equally likely outcomes are called: "sectors", "throws", "tickets". */
  outcomeWord: string;
  /** How the sum multiplies: "each prize times the sectors that pay it". */
  tally: string;
  /** A sentence on how the table's outcomes are counted, ahead of the sum. */
  tierSay: string;
  /** The quantities that make up the table, so the tokens equation can find them. */
  tableIds: string[];
  /** Σ prize × outcomes, from the solver's values. */
  tokensOf: (v: Record<string, number>) => number;
  entry?: Quantity;
  repeats?: Quantity;
};

/** The sum, the average, then the entry or the repeats: the steps every prize table has. */
function payCase(p: PayPlan): Case & { result: Quantity } {
  const grand = sum(p.tiers.map((t) => t.ways * t.prize));
  const average = grand / p.outcomes;
  const entry = p.entry?.value ?? 0;
  const repeats = p.repeats?.value ?? 1;
  const averageId = p.ask === "fair" ? "fair" : "prize";
  const tokens = quantity("tokens", `tokens over ${p.coverage}`, grand, "none", "between");
  const averageQ = quantity(averageId, `average tokens per ${p.play}`, average, "none", p.ask === "prize" || p.ask === "fair" ? "asked" : "between");
  const net = quantity("net", "average gain per play", average - entry, "none", "asked", true);
  const many = quantity("many", `expected total over the ${p.plays}`, average * repeats, "none", "asked");
  const result = p.ask === "net" ? net : p.ask === "many" ? many : averageQ;
  const paying = sum(p.tiers.map((t) => t.ways));

  const sumStep: Step = {
    ...step(`${p.tierSay} Add up the tokens paid over ${p.coverage}: ${p.tally}.`, p.tiers.map((t) => `${t.ways} × ${t.prize}`).join(" + "), grand, "none", "tokens"),
    wrong: [[p.tiers.map((t) => `${t.ways} + ${t.prize}`).join(" + "), "Each prize is paid once for every outcome that earns it: multiply the prize by those outcomes."]],
  };
  const averageStep: Step = {
    ...step(`The ${p.outcomes} ${p.outcomeWord} are equally likely, so the average per ${p.play} is the tokens over ${p.coverage} divided by ${p.outcomes}.`, `${grand} ÷ ${p.outcomes}`, average, "none", averageId),
    show: "expected tokens = Σ (prize × outcomes) ÷ all outcomes",
    wrong: [
      [`${grand} ÷ ${p.tiers.length}`, "That divides by the number of different prizes. Divide by every outcome, including the ones that pay nothing."],
      [`${grand} ÷ ${paying}`, "That leaves out the outcomes that pay nothing. They count as outcomes too."],
    ],
  };
  const steps: Step[] = [sumStep, averageStep];
  if (p.ask === "net")
    steps.push({
      ...step(`Entering costs ${entry} tokens each ${p.play}, so the average gain is the average prize less the entry.`, `${num(average)} − ${entry}`, average - entry, "none", "net"),
      wrong: [
        [`${entry} − ${num(average)}`, "That is the stall's average gain. The player's is the prize less the entry."],
        [`${num(average)}`, "That forgets the entry cost, which is paid every time."],
      ],
    });
  if (p.ask === "many")
    steps.push({
      ...step(`Each ${p.play} is worth ${num(average)} tokens on average, so ${repeats} of them are worth ${repeats} times that.`, `${num(average)} × ${repeats}`, average * repeats, "none", "many"),
      wrong: [
        [`${num(average)} + ${repeats}`, `Each ${p.play} adds the average: multiply by the number of ${p.plays}, don't add.`],
        [`${grand} × ${repeats}`, `That counts each ${p.play} as worth all of ${p.coverage}. One ${p.play} is worth the average.`],
      ],
    });

  const equations = [
    equation(`tokens over ${p.coverage} = Σ prize × outcomes that pay it`, ["tokens", ...p.tableIds], (v) => v.tokens - p.tokensOf(v)),
    equation("average = tokens ÷ all outcomes", [averageId, "tokens"], (v) => v[averageId] * p.outcomes - v.tokens),
    ...(p.ask === "net" && p.entry ? [equation("gain = average prize − entry", ["net", averageId, p.entry.id], (v) => v.net - (v[averageId] - v[p.entry!.id]))] : []),
    ...(p.ask === "many" && p.repeats ? [equation("total = average × number of plays", ["many", averageId, p.repeats.id], (v) => v.many - v[averageId] * v[p.repeats!.id])] : []),
  ];

  const everyPrizeEqual = sum(p.tiers.map((t) => t.prize)) / p.tiers.length;
  const dividedByPrizes = "That divides by the number of different prizes. Divide by every outcome, including the ones that pay nothing.";
  const mistakesBy: Record<PayAsk, Mistake[]> = {
    prize: [mistake(grand / p.tiers.length, dividedByPrizes, 1), mistake(grand / paying, "That leaves out the outcomes that pay nothing. They count as outcomes too.", 1), mistake(everyPrizeEqual, "That averages the prizes as if each were equally likely. Weigh each by how many outcomes pay it.", 0)],
    fair: [],
    net: [mistake(entry - average, "That is the stall's average gain. The player's is the average prize less the entry.", 2), mistake(average, "That forgets the entry cost, which is paid every time.", 2), mistake(grand / p.tiers.length - entry, dividedByPrizes, 1)],
    many: [
      mistake(average, `That is the average for one ${p.play}. Multiply by the number of ${p.plays}.`, 2),
      mistake(grand * repeats, `That counts each ${p.play} as worth all of ${p.coverage}. One ${p.play} is worth the average.`, 2),
      mistake((grand / p.tiers.length) * repeats, dividedByPrizes, 1),
    ],
  };
  mistakesBy.fair = mistakesBy.prize;

  const relationText: Record<PayAsk, string> = {
    prize: "expected tokens = Σ (prize × outcomes that pay it) ÷ all outcomes",
    fair: "fair entry price = expected tokens won in one play",
    net: "expected gain = expected tokens won − entry price",
    many: "expected total = expected tokens in one play × number of plays",
  };
  const wrongRelations: Record<PayAsk, [string, string][]> = {
    prize: [["expected tokens = (the prizes added) ÷ (number of prizes)", "That treats every prize as equally likely. Weigh each by how often it comes up."], ["expected tokens = the biggest prize", "That is the best case, not the average."]],
    fair: [["fair entry price = the biggest prize", "Then players would lose on average. The fair price is the average prize."], ["fair entry price = (the prizes added) ÷ (number of prizes)", "That treats every prize as equally likely. Weigh each by how often it comes up."]],
    net: [["expected gain = entry price − expected tokens won", "That is the stall's gain, not the player's."], ["expected gain = expected tokens won", "The entry price is paid every time, so it comes off."]],
    many: [["expected total = expected tokens + number of plays", "Each play adds the average, so multiply rather than add."], ["expected total = biggest prize × number of plays", "Not every play wins the biggest prize."]],
  };
  const hints: Record<PayAsk, string[]> = {
    prize: ["Each outcome is equally likely. How many tokens do they all pay, added up?", "Outcomes that pay nothing still count when you divide.", "The average is the total tokens divided by the number of outcomes."],
    fair: ["A fair game is one where the player gets back exactly what they pay, on average.", "So the fair price is the average prize.", "Add up the tokens over every outcome and divide by the number of outcomes."],
    net: ["First find the average prize per play.", "Then think about what the player pays each time.", "Average prize less the entry price: a negative answer is an average loss."],
    many: ["First find the average prize for one play.", "Each play is worth the same on average.", "Multiply the average by the number of plays."],
  };
  const ideas: Record<PayAsk, string> = {
    prize: "The expected value is each prize weighed by its chance, which for equally likely outcomes is the total over all outcomes divided by how many there are.",
    fair: "A game is fair when the price of playing equals the expected prize, so that neither side wins on average.",
    net: "The expected gain is the expected prize less what is paid to play; a negative value is a loss that shows over many plays.",
    many: "Expected values add: the expected total of several plays is the number of plays times the expected value of one.",
  };

  const between = p.ask === "net" || p.ask === "many" ? [tokens, averageQ, result] : [tokens, result];
  const inUnit = (text: string) => text.replace(/tokens/g, p.unit);
  return {
    quantities: between.map((q) => ({ ...q, label: inUnit(q.label) })),
    equations: equations.map((e) => ({ ...e, says: inUnit(e.says) })),
    relations: relations(inUnit(relationText[p.ask]), ...wrongRelations[p.ask].map(([says, why]): [string, string] => [inUnit(says), inUnit(why)])),
    steps: steps.map((s) => ({ ...s, say: inUnit(s.say), ...(s.show ? { show: inUnit(s.show) } : {}), ...(s.wrong ? { wrong: s.wrong.map(([work, why]): [string, string] => [work, inUnit(why)]) } : {}) })),
    mistakes: mistakesFor(result.value, mistakesBy[p.ask]).map((m) => ({ ...m, why: inUnit(m.why) })),
    hints: hints[p.ask].map(inUnit),
    idea: inUnit(ideas[p.ask]),
    result: { ...result, label: inUnit(result.label) },
  };
}

/** Whether the printed working stays within a hair of the exact gain once the average is rounded the way the book prints it. */
const printedGainAgrees = (average: number, entry: number) => {
  const gain = average - entry;
  return Math.abs(gain) >= 0.5 && Math.abs(forReader(average) - entry - gain) <= 0.004 * Math.abs(gain);
};

/** The first draw whose numbers keep a net gain's printed working accurate; any draw will do for the other questions. */
function drawEntry<T extends { average: number; entry: number }>(ask: PayAsk, tries: () => T): T {
  let draw = tries();
  for (let i = 0; i < 80 && ask === "net" && !printedGainAgrees(draw.average, draw.entry); i++) draw = tries();
  return draw;
}

const PAY_ASKS: PayAsk[] = ["prize", "fair", "net", "many"];

/* ---------- The spinner ---------- */

function spinnerStall({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick(PAY_ASKS);
  const sectors = ctx.rng.pick([8, 10, 12]);
  const plan = drawEntry(ask, () => {
    const prizes = ctx.rng.shuffle([1, 2, 3, 4, 5, 6, 8, 10]).slice(0, 3).sort((a, b) => a - b);
    const counts = [ctx.rng.int(2, 4), ctx.rng.int(1, 3), 1].sort((a, b) => b - a);
    const tiers = prizes.map((prize, i) => ({ ways: counts[i], prize }));
    const average = sum(tiers.map((t) => t.ways * t.prize)) / sectors;
    return { tiers, average, entry: ctx.rng.int(1, 4) };
  });
  const { tiers } = plan;
  const sectorsQ = quantity("sectors", "sectors on the spinner", sectors, "none");
  const wayQs = tiers.map((t, i) => quantity(`ways${i}`, `sectors paying ${t.prize} tokens`, t.ways, "none"));
  const prizeQs = tiers.map((t, i) => quantity(`pays${i}`, `tokens paid by tier ${i + 1}`, t.prize, "none"));
  const width = quantity("width", "width of the spinner", onGrid(ctx.rng, 30, 50, 5), "cm", "distractor");
  const entry = quantity("entry", "entry price in tokens", plan.entry, "none");
  const repeats = quantity("plays", "number of spins", ctx.rng.pick([20, 30, 40, 50, 60]), "none");
  const tableIds = [...wayQs, ...prizeQs].map((q) => q.id);
  const built = payCase({
    ask,
    tiers,
    outcomes: sectors,
    unit: "tokens",
    play: "spin",
    plays: "spins",
    coverage: "a full turn of the wheel",
    outcomeWord: "sectors",
    tally: "each prize times the sectors that pay it",
    tierSay: "The sectors fall into kinds, each paying one prize.",
    tableIds,
    tokensOf: (v) => sum(tiers.map((_, i) => v[`ways${i}`] * v[`pays${i}`])),
    entry: ask === "net" ? entry : undefined,
    repeats: ask === "many" ? repeats : undefined,
  });
  const blank = sectors - sum(tiers.map((t) => t.ways));
  const chart: Diagram = { kind: "chart", x: "tokens paid", y: "sectors", bars: [{ label: "0", value: blank }, ...tiers.map((t) => ({ label: String(t.prize), value: t.ways }))] };
  const questions: Record<PayAsk, ReturnType<typeof para>> = {
    prize: para`What is the ${asked("expected number of tokens")} paid out by one spin?`,
    fair: para`What ${asked("entry price")}, in tokens, would make the game fair?`,
    net: para`On average, how many tokens does a player ${asked("gain")} on one spin once the entry price is paid?`,
    many: para`How many tokens should a player ${asked("expect to win")} in all?`,
  };
  const tableText = listRuns(tiers.map((t, i) => [given(wayQs[i], `${t.ways} ${nounFor(t.ways, "sector")}`), t.ways === 1 ? " pays " : " pay ", given(prizeQs[i], `${t.prize} ${nounFor(t.prize, "token")}`)]));
  const extra = ask === "net" ? para`It costs ${given(entry, `${entry.value} ${nounFor(entry.value, "token")}`)} to spin. A loss is written with a minus sign.` : ask === "many" ? para`A player spins ${given(repeats)} times.` : ask === "fair" ? para`The stall wants the entry price, in tokens, to be fair: what a player pays should match what they win on average.` : null;
  const { result, ...rest } = built;
  return finish({
    story: [
      para`${c.local.Name}, ${c.local.role}, runs a game stall ${w.at}. The ${key("spinner")} is ${given(width)} across and has ${given(sectorsQ)} equal sectors, each as likely as the others to be where the pointer stops.`,
      para`On the wheel, ${tableText}, and every other sector pays nothing.`,
      ...(extra ? [extra] : []),
    ],
    asked: result,
    ...rest,
    quantities: [sectorsQ, ...wayQs, ...prizeQs, width, ...(ask === "net" ? [entry] : []), ...(ask === "many" ? [repeats] : []), ...built.quantities],
    question: questions[ask],
    keyWords: ["spinner", "equal sectors"],
    scene: { groups: [], props: props("spinner"), caption: `A spinner with ${sectors} sectors paying tokens`, people: c.people },
    diagram: chart,
  });
}

/* ---------- Two dice and a prize table ---------- */

/** Ranges of totals a prize table can use, two to four totals wide, chosen so they never overlap. */
function disjointRanges(rng: MakeContext["rng"], count: number): [number, number][] {
  const pool: [number, number][] = [];
  for (let low = 2; low <= 11; low++) for (let width = 1; width <= 3; width++) if (low + width <= 12) pool.push([low, low + width]);
  const chosen: [number, number][] = [];
  for (const [low, high] of rng.shuffle(pool)) {
    if (chosen.every(([a, b]) => high < a || low > b)) chosen.push([low, high]);
    if (chosen.length === count) break;
  }
  return chosen;
}

const waysInRange = (low: number, high: number) => sum(Array.from({ length: high - low + 1 }, (_, i) => waysToTotal(low + i)));

function diceTable({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick(PAY_ASKS);
  const plan = drawEntry(ask, () => {
    const ranges = disjointRanges(ctx.rng, ctx.rng.int(2, 3));
    const prizes = ctx.rng.shuffle([2, 3, 4, 5, 6, 8, 10, 12, 15, 20]).slice(0, ranges.length);
    const waysList = ranges.map(([low, high]) => waysInRange(low, high));
    const order = waysList.map((ways, i) => ({ ways, i })).sort((a, b) => a.ways - b.ways);
    const largest = [...prizes].sort((a, b) => b - a);
    const paid = ranges.map(() => 0);
    order.forEach(({ i }, rank) => (paid[i] = largest[rank]));
    const tiers = ranges.map((_, i) => ({ ways: waysList[i], prize: paid[i] }));
    return { ranges, tiers, average: sum(tiers.map((t) => t.ways * t.prize)) / 36, entry: ctx.rng.int(1, 4) };
  });
  const { ranges, tiers } = plan;
  const lows = ranges.map(([low], i) => quantity(`low${i}`, `lowest winning total of prize ${i + 1}`, low, "none"));
  const highs = ranges.map(([, high], i) => quantity(`high${i}`, `highest winning total of prize ${i + 1}`, high, "none"));
  const prizeQs = tiers.map((t, i) => quantity(`pays${i}`, `tokens paid by prize ${i + 1}`, t.prize, "none"));
  const size = quantity("size", "width of each die", onGrid(ctx.rng, 14, 20, 1), "mm", "distractor");
  const entry = quantity("entry", "entry price in tokens", plan.entry, "none");
  const repeats = quantity("plays", "number of throws", ctx.rng.pick([18, 24, 36, 48, 72]), "none");
  const tableIds = [...lows, ...highs, ...prizeQs].map((q) => q.id);
  const waysOf = (v: Record<string, number>, i: number) => {
    let ways = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b >= v[`low${i}`] && a + b <= v[`high${i}`]) ways++;
    return ways;
  };
  const built = payCase({
    ask,
    tiers,
    outcomes: 36,
    unit: "tokens",
    play: "throw",
    plays: "throws",
    coverage: "the 36 throws",
    outcomeWord: "throws",
    tally: "each prize times the throws that earn it",
    tierSay: `Count the throws that earn each prize: ${ranges.map(([low, high]) => `${Array.from({ length: high - low + 1 }, (_, i) => waysToTotal(low + i)).join(" + ")} = ${waysInRange(low, high)} ways for ${low} to ${high}`).join("; ")}.`,
    tableIds,
    tokensOf: (v) => sum(tiers.map((_, i) => waysOf(v, i) * v[`pays${i}`])),
    entry: ask === "net" ? entry : undefined,
    repeats: ask === "many" ? repeats : undefined,
  });
  const questions: Record<PayAsk, ReturnType<typeof para>> = {
    prize: para`What is the ${asked("expected number of tokens")} won by one throw?`,
    fair: para`What ${asked("entry price")}, in tokens, would make the game fair?`,
    net: para`On average, how many tokens does a player ${asked("gain")} on one throw once the entry price is paid?`,
    many: para`How many tokens should a player ${asked("expect to win")} in all?`,
  };
  const tableText = listRuns(ranges.map((_, i) => [i === 0 ? "A total from " : "a total from ", given(lows[i]), " to ", given(highs[i]), " wins ", given(prizeQs[i], `${tiers[i].prize} ${nounFor(tiers[i].prize, "token")}`)]));
  const extra = ask === "net" ? para`It costs ${given(entry, `${entry.value} ${nounFor(entry.value, "token")}`)} to throw. A loss is written with a minus sign.` : ask === "many" ? para`A player throws ${given(repeats)} times.` : ask === "fair" ? para`The stall wants the entry price, in tokens, to be fair: what a player pays should match what they win on average.` : null;
  const { result, ...rest } = built;
  return finish({
    story: [
      para`${c.local.Name}, ${c.local.role}, runs a ${key("dice")} game ${w.at}. A player throws two ordinary dice, each ${given(size)} across, and adds the two numbers.`,
      para`${tableText}; any other total wins nothing.`,
      ...(extra ? [extra] : []),
    ],
    asked: result,
    ...rest,
    quantities: [...lows, ...highs, ...prizeQs, size, ...(ask === "net" ? [entry] : []), ...(ask === "many" ? [repeats] : []), ...built.quantities],
    question: questions[ask],
    keyWords: ["dice", "adds the two numbers"],
    scene: { groups: [], props: props("dice"), caption: "A prize table on two dice", people: c.people },
    diagram: twoDiceChart({ pays: ranges.map(([low, high], i) => ({ low, high, tokens: tiers[i].prize, ref: `pays${i}` })) }),
  });
}

/* ---------- The raffle bag ---------- */

type DrawAsk = "prize" | "many";

function raffleBag({ ctx, c, w }: Kit): Draft {
  const ask: DrawAsk = ctx.rng.pick(["prize", "many"] as const);
  const values = ctx.rng.shuffle([1, 2, 3, 4, 5, 8, 10]).slice(0, 3).sort((a, b) => a - b);
  const counts = [ctx.rng.int(3, 6), ctx.rng.int(2, 4), ctx.rng.int(1, 3)];
  const tiers = values.map((prize, i) => ({ ways: counts[i], prize }));
  const tickets = sum(counts);
  const wayQs = tiers.map((t, i) => quantity(`ways${i}`, `tickets worth ${t.prize} points`, t.ways, "item"));
  const prizeQs = tiers.map((t, i) => quantity(`pays${i}`, `points on tier ${i + 1}`, t.prize, "none"));
  const bagMass = quantity("bag", "mass of the full bag", onGrid(ctx.rng, 150, 400, 10), "g", "distractor");
  const draws = quantity("plays", "tickets drawn", ctx.rng.int(2, 3), "none");
  const built = payCase({
    ask,
    tiers,
    outcomes: tickets,
    unit: "points",
    play: "ticket",
    plays: "tickets",
    coverage: "the whole bag",
    outcomeWord: "tickets",
    tally: "the points on each kind of ticket times how many tickets carry them",
    tierSay: "The tickets fall into kinds, each worth the same points.",
    tableIds: [...wayQs, ...prizeQs].map((q) => q.id),
    tokensOf: (v) => sum(tiers.map((_, i) => v[`ways${i}`] * v[`pays${i}`])),
    repeats: ask === "many" ? draws : undefined,
  });
  const chart: Diagram = { kind: "chart", x: "points on a ticket", y: "tickets", bars: tiers.map((t) => ({ label: String(t.prize), value: t.ways })) };
  const tableText = listRuns(tiers.map((t, i) => [given(wayQs[i], String(t.ways)), t.ways === 1 ? " is worth " : " are worth ", given(prizeQs[i], `${t.prize} ${nounFor(t.prize, "point")}`)]));
  const questions: Record<DrawAsk, ReturnType<typeof para>> = {
    prize: para`What is the ${asked("expected number of points")} on a ticket drawn from the bag?`,
    many: para`Without looking, ${c.friend.name} draws ${given(draws)} tickets and keeps them. What is the ${asked("expected total")} of their points?`,
  };
  const { result, ...rest } = built;
  return finish({
    story: [
      para`At the fête ${w.at}, ${c.local.Name}, ${c.local.role}, keeps a ${key("raffle bag")} holding ${tickets} tickets, the full bag having a mass of ${given(bagMass)}.`,
      para`Of these, ${tableText}. Each ticket is as likely as any other to be drawn.`,
    ],
    asked: result,
    ...rest,
    quantities: [...wayQs, ...prizeQs, bagMass, ...(ask === "many" ? [draws] : []), ...built.quantities],
    question: ask === "many" ? questions.many : questions.prize,
    keyWords: ["raffle bag", "as likely as any other"],
    scene: { groups: [], props: props("counter-bag"), caption: `${tickets} tickets in a bag`, people: c.people },
    diagram: chart,
  });
}

/* ---------- Faulty parts in a batch ---------- */

type BatchAsk = "faulty" | "sound" | "repair";

const BATCH_ASKS: BatchAsk[] = ["faulty", "sound", "repair"];

function batchOfParts({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick(BATCH_ASKS);
  const item = BELT_ITEMS[ctx.world];
  const batchSize = 20 * ctx.rng.int(6, 30);
  const percent = ctx.rng.int(2, 15);
  const minutes = ctx.rng.int(3, 12);
  const batch = quantity("batch", "parts in the batch", batchSize, "item");
  const rate = quantity("rate", "share that come out faulty", percent, "percent");
  const fix = quantity("fix", "time to put right one faulty part", minutes, "min");
  const speed = quantity("speed", "speed of the belt", onGrid(ctx.rng, 0.2, 0.8, 0.1), "ms", "distractor");
  const share = quantity("share", "faulty share as a decimal", percent / 100, "ratio", "between");
  const faulty = quantity("faulty", "faulty parts expected", (batchSize * percent) / 100, "item", ask === "faulty" ? "asked" : "between");
  const sound = quantity("sound", "sound parts expected", batchSize - faulty.value, "item", "asked");
  const repair = quantity("repair", "repair time expected", faulty.value * minutes, "min", "asked");
  const result = ask === "faulty" ? faulty : ask === "sound" ? sound : repair;

  const shareStep: Step = { ...step(`${percent}% means ${percent} out of every 100, which is ${num(percent / 100)} as a decimal.`, `${percent} ÷ 100`, share.value, "ratio", "share"), wrong: [[`${percent} × 100`, "To turn a percentage into a decimal, divide by 100."]] };
  const faultyStep: Step = {
    ...step(`Each of the ${batchSize} ${item.many} is faulty with chance ${num(share.value)}, so the expected number is the batch times that chance.`, `${batchSize} × ${num(share.value)}`, faulty.value, "item", "faulty"),
    show: "expected faulty = batch × chance of a fault",
    wrong: [[`${batchSize} × ${percent}`, "The percentage must become a decimal first: 5% is 0.05, not 5."], [`${batchSize} ÷ ${num(share.value)}`, "Multiply by the chance of a fault: a batch has fewer faulty parts than parts."]],
  };
  const faultyEquations = [equation("share = percentage ÷ 100", ["share", "rate"], (v) => v.share - v.rate / 100), equation("expected faulty = batch × share", ["faulty", "batch", "share"], (v) => v.faulty - v.batch * v.share)];

  const cases: Record<BatchAsk, Case & { question: ReturnType<typeof para> }> = {
    faulty: {
      quantities: [batch, rate, speed, share, faulty],
      equations: faultyEquations,
      relations: relations("expected faulty = batch × chance of a fault", ["expected faulty = batch × percentage", "The percentage must become a decimal first: 5% is 0.05."], ["expected faulty = batch ÷ chance of a fault", "A batch has fewer faulty parts than parts, so multiply by a chance below 1."]),
      steps: [shareStep, faultyStep],
      mistakes: mistakesFor(faulty.value, [mistake(batchSize * percent, "That multiplies by the percentage without turning it into a decimal. 5% is 0.05.", 1), mistake(batchSize * (1 - share.value), "That is the number expected to be sound, not faulty.", 1), mistake(batchSize / percent, "That divides by the percentage instead of taking that share of the batch.", 1)]),
      hints: ["What chance does each part have of being faulty, as a decimal?", "Every part has the same chance, so the expected number is the batch times the chance.", "5% of a batch is 5 ÷ 100 of it."],
      idea: "The expected number of times something happens in many tries is the number of tries times the chance each time.",
      question: para`How many ${item.many} would you ${asked("expect to be faulty")} in the batch?`,
    },
    sound: {
      quantities: [batch, rate, speed, share, faulty, sound],
      equations: [...faultyEquations, equation("sound = batch − expected faulty", ["sound", "batch", "faulty"], (v) => v.sound - (v.batch - v.faulty))],
      relations: relations("expected sound = batch − batch × chance of a fault", ["expected sound = batch × chance of a fault", "That is the faulty ones. The sound ones are the rest."], ["expected sound = batch − percentage", "A percentage is not a count: find that share of the batch first."]),
      steps: [shareStep, faultyStep, { ...step(`Whatever is not faulty is sound, so take the expected faulty ones from the batch.`, `${batchSize} − ${num(faulty.value)}`, sound.value, "item", "sound"), wrong: [[`${num(faulty.value)}`, "That is how many are expected to be faulty. The sound ones are the rest."]] }],
      mistakes: mistakesFor(sound.value, [mistake(faulty.value, "That is the number expected to be faulty. The sound ones are the rest.", 2), mistake(batchSize - percent, "That takes the percentage off as if it were a count of parts. Find that share of the batch first.", 2), mistake(batchSize * share.value * share.value, "That multiplies by the chance of a fault twice.", 2)]),
      hints: ["First find how many are expected to be faulty.", "Every part is either faulty or sound.", "Take the faulty ones away from the whole batch."],
      idea: "Expected counts add up: the expected sound parts and the expected faulty parts together make the whole batch.",
      question: para`How many ${item.many} would you ${asked("expect to be sound")} in the batch?`,
    },
    repair: {
      quantities: [batch, rate, fix, speed, share, faulty, repair],
      equations: [...faultyEquations, equation("repair time = expected faulty × time for one", ["repair", "faulty", "fix"], (v) => v.repair - v.faulty * v.fix)],
      relations: relations("expected repair time = batch × chance of a fault × time per fault", ["expected repair time = batch × time per fault", "Only the faulty parts need putting right, not the whole batch."], ["expected repair time = chance of a fault × time per fault", "That is the expected time for one part. The batch has many."]),
      steps: [shareStep, faultyStep, { ...step(`Each faulty part takes ${minutes} minutes, so multiply the expected faulty parts by that.`, `${num(faulty.value)} × ${minutes}`, repair.value, "min", "repair"), wrong: [[`${num(faulty.value)} + ${minutes}`, "Each faulty part takes the time: multiply, don't add."]] }],
      mistakes: mistakesFor(repair.value, [mistake(batchSize * minutes, "That puts every part in the batch right. Only the faulty ones need it.", 2), mistake(faulty.value, "That is how many parts are expected to be faulty, not the minutes to mend them.", 2), mistake(share.value * minutes, "That is the expected time for a single part. The batch has many.", 2)]),
      hints: ["First find how many parts are expected to be faulty.", "Each of those takes the same time to put right.", "Multiply the expected faulty parts by the time for one."],
      idea: "Expected values scale and add: the expected total time is the expected number of faults times the time each one takes.",
      question: para`How many minutes of putting right should the team ${asked("expect")} to spend on the batch?`,
    },
  };
  const picked = cases[ask];
  const diagram: Diagram | undefined = ask === "repair" ? undefined : { kind: "percent", whole: batchSize, percent: ask === "faulty" ? percent : 100 - percent, label: item.many, part: ask === "faulty" ? "faulty" : "sound", result: "?" };
  return finish({
    story: [
      para`${c.local.Name}, ${c.local.role}, watches a ${key("conveyor belt")}, moving at ${given(speed)}, carry a batch of ${given(batch)} ${item.many} ${w.at}.`,
      ask === "repair" ? para`Past records say that ${given(rate)} of the ${item.many} come out faulty, and putting right a faulty one takes ${given(fix)}.` : para`Past records say that ${given(rate)} of the ${item.many} come out faulty.`,
    ],
    asked: result,
    ...picked,
    keyWords: ["conveyor belt", "faulty"],
    scene: { groups: [], props: props("conveyor-belt"), caption: `A batch of ${batchSize} on a conveyor belt`, people: c.people },
    ...(diagram ? { diagram } : {}),
  });
}

/* ---------- The generator ---------- */

type ExpectationFrame = "spinner" | "dice" | "raffle" | "batch";

const EXPECTATION_BUILDERS: Record<ExpectationFrame, (kit: Kit) => Draft> = { spinner: spinnerStall, dice: diceTable, raffle: raffleBag, batch: batchOfParts };

const expectation: Generator = {
  id: "high.probability-statistics.expectation",
  level: "high",
  topic: TOPIC,
  title: "Expected value",
  frames: ["spinner", "dice", "raffle", "batch"],
  frameWorlds: { batch: BELT_WORLDS },
  make: (ctx, frame) => EXPECTATION_BUILDERS[frame as ExpectationFrame](kitFor(ctx)),
};

export const EXPECTATION: Generator[] = [expectation];
