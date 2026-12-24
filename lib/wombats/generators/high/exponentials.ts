import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { clean, money, shown } from "../../numbers";
import type { Answer, Draft, Generator, MakeContext, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { capitalise } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { exactAnswer, exactMistakes, plausibleMistakes, reads, withinOnePercent, worked } from "./linear-simultaneous";

/*
 * Growth and decay. "Growth" is money at compound interest, a population
 * growing by a share each year, and cultures that double: asked for the
 * amount after a time, or the time to reach an amount (with logarithms;
 * whole periods where the story counts whole years or months). "Half-life"
 * is a medicine, a tracer, a fizzy drink going flat, a pool losing its
 * chlorine and a cup of tea cooling: the amount left, the time to fall to a
 * level, or the half-life from two readings.
 */

const TOPIC = "exponentials";

type Kit = { ctx: MakeContext; c: Cast; at: string };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), at: capitalise(worldOf(ctx.world).at) });

/** A rate as a decimal in a step: 3.5% is 0.035. */
const asDecimal = (percent: number) => reads(clean(percent / 100, 6));

type Clock = "h" | "min";

const timeWords = (value: number, unit: Clock) => `${reads(value)} ${unit === "h" ? (value === 1 ? "hour" : "hours") : value === 1 ? "minute" : "minutes"}`;

const timeRun = (q: Quantity): Run => given(q, timeWords(q.value, q.unit as Clock));

type Money = { unit: UnitId; major: UnitId; currency: "dollar" | "pound" };

const moneyOf = (ctx: MakeContext): Money => (ctx.currency === "pound" ? { unit: "penny", major: "pound", currency: "pound" } : { unit: "cent", major: "dollar", currency: "dollar" });

/* ---------- Growth that adds on whole periods: interest and populations ---------- */

type PeriodFrame = "bank-yearly" | "bank-monthly" | "population";
type DoublingFrame = "dish" | "dough";

type Habitat = { many: string; line: (k: Kit, n: Run) => Paragraph };

const HABITATS: Partial<Record<WorldId, Habitat>> = {
  farm: { many: "sheep", line: (k, n) => para`${k.at}, ${k.c.friend.run} looks after a flock of ${n}.` },
  rainforest: { many: "tree frogs", line: (k, n) => para`${k.at}, ${k.c.friend.run} is studying a colony of ${n}.` },
  harbour: { many: "seals", line: (k, n) => para`${k.at}, ${k.c.friend.run} is counting a colony of ${n} on the rocks.` },
  market: { many: "people", line: (k, n) => para`${k.at}, ${k.c.friend.run} is writing about the town's population, which stands at ${n}.` },
};

const HABITAT_WORLDS = Object.keys(HABITATS) as WorldId[];

/** How many whole periods of growth by `factor` it takes for an amount to be `ratio` times bigger, before rounding up. */
const periodsFor = (ratio: number, factor: number) => Math.log(ratio) / Math.log(factor);

function periodsDraft(k: Kit, frame: PeriodFrame): Draft {
  const { ctx, c } = k;
  const { rng } = ctx;
  const cash = moneyOf(ctx);
  const isMoney = frame !== "population";
  const monthly = frame === "bank-monthly";
  const perYear = monthly ? 12 : 1;
  const habitat = HABITATS[ctx.world] ?? HABITATS.farm!;
  const period = monthly ? "month" : "year";
  // Years and months are counted, not measured: the unit list's "year" stops at ten, and a savings plan may run for thirty.
  const periodUnit: UnitId = "item";
  // Money is held in cents, populations as plain counts; steps are written in dollars and plain counts.
  const valueUnit: UnitId = isMoney ? cash.unit : "item";
  const scale = isMoney ? 100 : 1;
  const stepUnit: UnitId = isMoney ? cash.major : "item";

  const start = isMoney ? 100 * between(rng, 5, 50) : 100 * between(rng, 10, 40);
  const rate = isMoney ? between(rng, monthly ? 8 : 6, monthly ? 18 : 14) / 2 : between(rng, 3, 12);
  const growth = 1 + rate / 100 / perYear;
  const rd = asDecimal(rate);
  const perPeriod = monthly ? `${rd} ÷ 12` : rd;
  const startText = reads(start);

  const startQ = quantity("start", isMoney ? "money put in" : "starting number", start * scale, valueUnit);
  const rateQ = quantity("rate", "yearly rate", rate, "percent");
  const startRun = isMoney ? given(startQ, money(start * 100, cash.currency, true)) : given(startQ, `${shown(start)} ${habitat.many}`);
  const rateRun = given(rateQ, `${reads(rate)}%`);
  const aside = isMoney ? quantity("pages", "pages in the passbook", between(rng, 12, 48), "item", "distractor") : quantity("road", "distance to the nearest road", between(rng, 2, 40), "km", "distractor");
  const asideLine = isMoney ? para`The passbook has ${given(aside, `${aside.value} pages`)}.` : para`The nearest road is ${given(aside)} away.`;
  const opening = isMoney ? para`${c.friend.run} puts ${startRun} into a savings account.` : habitat.line(k, startRun);
  const growthLine = isMoney
    ? monthly
      ? para`The bank pays ${rateRun} interest a year, added in twelve equal steps: each month the account earns one twelfth of the yearly rate, and that stays in the account to earn interest too.`
      : para`The bank pays ${rateRun} interest a year, added at the end of each year and left in the account, so it earns interest too.`
    : para`Each year the number grows by ${rateRun} of the number there was at the start of that year.`;
  const prop: Prop = isMoney ? { kind: "bank-book", label: money(start * 100, cash.currency, true) } : { kind: "population-sign", label: shown(start) };
  const scenePeople = c.people;
  const graphUnit = isMoney ? (cash.currency === "dollar" ? "dollars" : "pounds") : "number";
  const curve = (label: string, ref: string) => ({ expr: `${startText} × (1 + ${perPeriod})^${monthly ? "(12x)" : "x"}`, label, ref });
  const startPoint = { x: 0, y: start, label: isMoney ? money(start * 100, cash.currency, true) : shown(start), ref: "start" };

  if (rng.float() < 0.5) {
    // Long enough that growth on growth differs from simple growth by more than the marking allows.
    let years = 0;
    for (let tries = 0; tries < 100; tries++) {
      years = monthly ? between(rng, 5, 12) : between(rng, 8, 20);
      if (growth ** (years * perYear) / (1 + (rate / 100) * years) > 1.045) break;
    }
    const periods = years * perYear;
    const final = Math.round(start * growth ** periods * scale);
    const timeQ = quantity("time", "time", years, periodUnit);
    const monthsQ = quantity("months", "number of months", periods, "item", "between");
    const finalQ = quantity("final", isMoney ? "balance at the end" : "number at the end", final, valueUnit, "asked");
    const lastLine = isMoney ? para`${c.friend.run} leaves it alone for ${given(timeQ, `${years} years`)}.` : para`${c.friend.run} counts them again after ${given(timeQ, `${years} years`)}.`;

    const power = `${startText} × (1 + ${perPeriod})^${periods}`;
    const steps: Step[] = [
      ...(monthly
        ? [worked("There are twelve months in a year.", "months = 12 × years", `12 × ${years}`, periods, "item", "months", [[`${years} ÷ 12`, "Years turn into months by multiplying by 12."], [`12 + ${years}`, "Twelve months come in every year, so multiply."]])]
        : []),
      worked(
        monthly
          ? `Each month multiplies the balance by 1 + ${perPeriod}, and that happens ${periods} times, so the factor is raised to the power ${periods}.`
          : `Each year multiplies the ${isMoney ? "balance" : "number"} by 1 + ${rd}, and that happens ${years} times, so the factor is raised to the power ${years}.`,
        `end = start × (1 + ${perPeriod})^${periods}`,
        power,
        final / scale,
        stepUnit,
        "final",
        [
          [`${startText} × (1 + ${perPeriod} × ${periods})`, "That is simple growth: the same amount each time. Growth earns growth, so the factor is raised to a power."],
          [`${startText} × (1 + ${perPeriod}) × ${periods}`, "Each period multiplies, so the factor is raised to the power of the periods, not multiplied by them."],
          [monthly ? `${startText} × (1 + ${rd})^${periods}` : `${startText} × (1 + ${perPeriod})`, monthly ? "A month earns a twelfth of the yearly rate, not all of it." : `That is one year's growth. It happens ${years} times.`],
        ],
      ),
    ];
    const last = steps.length - 1;
    const mistakes = plausibleMistakes(final, [
      mistake(start * (1 + (rate / 100) * years) * scale, "That is simple growth: the same amount every year, never growth on growth.", last),
      mistake(start * growth * periods * scale, "Each period multiplies, so the factor is raised to the power of the periods, not multiplied by them.", last),
      mistake(start * growth * scale, "That is one period's growth. It happens every period, so the factor is raised to a power.", last),
      ...(monthly ? [mistake(start * (1 + rate / 100) ** periods * scale, "A month earns one twelfth of the yearly rate, not the whole of it.", last)] : []),
    ]);
    const answer: Answer = { kind: "number", value: final, unit: valueUnit, form: isMoney ? "money" : "whole", tolerance: { kind: "relative", share: 0.01 }, units: [] };
    return {
      story: [opening, growthLine, lastLine, asideLine],
      question: isMoney ? para`What will the ${asked("balance")} be at the end of that time?` : para`How many ${asked(habitat.many)} will there be at the end of that time?`,
      quantities: [startQ, rateQ, timeQ, aside, ...(monthly ? [monthsQ] : []), finalQ],
      asked: finalQ,
      equations: monthly
        ? [
            equation("months = 12 × years", ["months", "time"], (v) => v.months - 12 * v.time),
            equation("end = start × (1 + rate ÷ 12)^months", ["final", "start", "rate", "months"], (v) => v.final - v.start * (1 + v.rate / 1200) ** v.months),
          ]
        : [equation("end = start × (1 + rate)^years", ["final", "start", "rate", "time"], (v) => v.final - v.start * (1 + v.rate / 100) ** v.time)],
      relations: relations(
        monthly ? "end = start × (1 + rate ÷ 12)^(12 × years)" : "end = start × (1 + rate)^years",
        ["end = start × (1 + rate × years)", "That is simple growth. Each period's growth is added to the amount that grows next time."],
        [monthly ? "end = start × (1 + rate)^(12 × years)" : "end = start × rate^years", monthly ? "A month gets one twelfth of the yearly rate." : "The factor is 1 plus the rate, not the rate alone."],
        ["end = start + rate × years", "That adds a fixed amount each time. Growth by a share is repeated multiplying."],
      ),
      steps,
      idea: "Growth by a share each period multiplies by the same factor every time, so after n periods the amount is the start times that factor to the power n.",
      hints: [`What is the amount multiplied by after one ${period}?`, "Doing that again and again is a power. How many times does it happen?", `Raise the factor to the number of ${period}s, then multiply the ${isMoney ? "money put in" : "starting number"} by it.`],
      mistakes,
      keyWords: isMoney ? ["interest"] : ["grows by"],
      answer,
      scene: { groups: [], props: [prop], caption: isMoney ? `${reads(rate)}% a year, left to grow` : `Growing ${reads(rate)}% a year`, people: scenePeople },
      diagram: {
        kind: "graph",
        x: { from: 0, to: years, label: "years" },
        y: { from: 0, to: Math.ceil((final / scale) * 1.1), label: graphUnit },
        curves: [curve(isMoney ? "balance" : "number", "start")],
        points: [startPoint, { x: years, y: final / scale, label: "?", ref: "final" }],
      },
    };
  }

  // Until: the first whole period at which the amount passes a goal. The goal is chosen so that the exact answer sits well inside a period.
  let goal = start;
  let exact = 0;
  // The target is at least 1.8 times the start, so the ratio shown to two decimals still gives its logarithm to within a hundredth.
  const soonest = Math.ceil(periodsFor(1.8, growth)) + 1;
  for (let tries = 0; tries < 200; tries++) {
    const whole = between(rng, soonest, soonest + (monthly ? 40 : 12));
    const into = 0.2 + 0.6 * rng.float();
    goal = Math.round((start * growth ** (whole - 1 + into)) / 10) * 10;
    exact = periodsFor(goal / start, growth);
    const part = exact - Math.floor(exact);
    if (part > 0.15 && part < 0.85) break;
  }
  const whole = Math.ceil(exact);
  const ratio = goal / start;
  const goalQ = quantity("goal", "target", goal * scale, valueUnit);
  const ratioQ = quantity("ratio", "target divided by start", ratio, "ratio", "between");
  const exactQ = quantity("exact", `${period}s needed, not yet rounded`, exact, periodUnit, "between");
  const wholeQ = quantity("whole", `whole ${period}s needed`, whole, periodUnit, "asked");
  const goalRun = isMoney ? given(goalQ, money(goal * 100, cash.currency, true)) : given(goalQ, `${shown(goal)} ${habitat.many}`);
  const goalLine = isMoney ? para`${c.friend.run} wants the balance to go past ${goalRun}.` : para`${c.friend.run} wants to know when there will first be more than ${goalRun}.`;
  const ratioText = reads(ratio);
  const exactText = reads(exact);
  const thing = isMoney ? "balance" : "number";
  const steps: Step[] = [
    worked(`Divide the target by the ${isMoney ? "money put in" : "starting number"}: that is how many times bigger it has to become.`, `start × (1 + ${perPeriod})^n = target, so (1 + ${perPeriod})^n = target ÷ start`, `${reads(goal)} ÷ ${startText}`, ratio, "ratio", "ratio", [
      [`${startText} ÷ ${reads(goal)}`, "The target is the bigger number, so it goes on top."],
      [`${reads(goal)} − ${startText}`, "That is how much has to be gained. The factor needs the target divided by the start."],
    ]),
    worked(`Take logs to bring the power down.`, `(1 + ${perPeriod})^n = ${ratioText}, so n = ln(${ratioText}) ÷ ln(1 + ${perPeriod})`, `ln(${reads(goal)} ÷ ${startText}) ÷ ln(1 + ${perPeriod})`, exact, periodUnit, "exact", [
      [`(${ratioText} − 1) ÷ ${perPeriod}`, "That is simple growth again; growth on growth gets there sooner."],
      [`ln(${ratioText}) ÷ (1 + ${perPeriod})`, "It is the log of the growth factor that goes underneath."],
      [`ln(${ratioText}) × ln(1 + ${perPeriod})`, "The two logs are divided, not multiplied."],
    ]),
    worked(`The ${thing} only changes at the end of a ${period}, so ${exactText} is rounded up to the next whole ${period}.`, `${exactText} → ${whole}`, `ceil(${exactText})`, whole, periodUnit, "whole", [
      [`${whole - 1}`, `At the end of that ${period} it is still short of the target.`],
      [`${exactText}`, `A whole number of ${period}s is wanted.`],
    ]),
  ];
  const simple = (ratio - 1) / (rate / 100 / perYear);
  return {
    story: [opening, growthLine, goalLine, asideLine],
    question: para`After how many ${asked(`whole ${period}s`)} will the ${thing} first pass the target?`,
    quantities: [startQ, rateQ, goalQ, aside, ratioQ, exactQ, wholeQ],
    asked: wholeQ,
    equations: [
      equation("ratio = target ÷ start", ["ratio", "goal", "start"], (v) => v.ratio - v.goal / v.start),
      equation(monthly ? "ratio = (1 + rate ÷ 12)^months" : "ratio = (1 + rate)^years", ["ratio", "rate", "exact"], (v) => v.ratio - (1 + v.rate / 100 / perYear) ** v.exact),
      equation(`whole ${period}s = ${period}s needed, rounded up`, ["whole", "exact"], (v) => v.whole - Math.ceil(v.exact)),
    ],
    relations: relations(
      `start × (1 + rate${monthly ? " ÷ 12" : ""})^n = target, solved for n with logarithms`,
      ["start + rate × n = target", "That adds the same amount every period instead of growing by a share each time."],
      ["start × rate^n = target", "The factor is 1 plus the rate, not the rate alone."],
      ["start × (1 + rate) × n = target", "The growth factor is raised to the power n, not multiplied by n."],
    ),
    steps,
    idea: "To find when growth by a share reaches a target, write the target as the start times the growth factor to the power n, use logarithms to bring n down, and round up to a whole period.",
    hints: ["How many times bigger than the start does the target have to be?", "The growth factor is raised to a power n. What can bring a power down to ground level?", `Divide logs to find n, then think: does the ${thing} change part-way through a ${period}?`],
    mistakes: exactMistakes(whole, [
      mistake(Math.ceil(simple), "That is simple growth, the same amount every time. Growth on growth gets there sooner.", 1),
      mistake(whole - 1, `At the end of that ${period} it is still short of the target.`, 2),
      mistake(Math.ceil(ratio), "That is how many times bigger it must become, not how many periods that takes.", 0),
    ]),
    keyWords: isMoney ? ["interest", "past"] : ["grows by", "more than"],
    answer: exactAnswer(whole, periodUnit, "whole"),
    scene: { groups: [], props: [prop], caption: isMoney ? `Target ${money(goal * 100, cash.currency, true)}` : `Growing ${reads(rate)}% a year`, people: scenePeople },
    diagram: {
      kind: "graph",
      x: { from: 0, to: Math.ceil(exact * 1.2), label: `${period}s` },
      y: { from: 0, to: Math.ceil(goal * 1.15), label: graphUnit },
      curves: [curve(thing, "start"), { expr: reads(goal), label: "target", ref: "goal", dashed: true }],
      points: [startPoint, { x: exact, y: goal, label: "?", ref: "whole" }],
    },
  };
}

/* ---------- Cultures that double ---------- */

type Doubling = {
  worlds: WorldId[];
  /** Whether the elapsed time is stated in hours (the time to double is always in minutes). */
  hours: boolean;
  times: number[];
  prop: Prop["kind"];
  /** What the count is a count of: "bacteria", "million yeast cells". */
  noun: string;
  /** Whether the count is in millions, and so worked to one decimal place. */
  millions?: boolean;
};

const DOUBLERS: Record<DoublingFrame, Doubling> = {
  dish: { worlds: ["laboratory", "hospital", "school", "space-station"], hours: false, times: [20, 25, 30, 40, 45, 60], prop: "petri-dish", noun: "bacteria" },
  dough: { worlds: ["bakery", "kitchen"], hours: true, times: [60, 75, 90, 100, 120], prop: "mixing-bowl", noun: "million yeast cells", millions: true },
};

function doublingDraft(k: Kit, frame: DoublingFrame): Draft {
  const { ctx, c } = k;
  const { rng } = ctx;
  const d = DOUBLERS[frame];
  const minutesPer = d.hours ? 60 : 1;
  const timeUnit: Clock = d.hours ? "h" : "min";
  const countText = (n: number) => `${shown(n)} ${d.noun}`;
  const start = d.millions ? between(rng, 2, 12) : 100 * between(rng, 4, 20);
  const every = rng.pick(d.times);
  const startQ = quantity("start", "starting number", start, "item");
  const everyQ = quantity("double", "time to double", every, "min");
  const aside = d.hours ? quantity("bowl", "size of the bowl", between(rng, 2, 6), "l", "distractor") : quantity("across", "width of the dish", between(rng, 8, 14), "cm", "distractor");
  const asideLine = d.hours ? para`The bowl holds ${given(aside, `${aside.value} litres`)}.` : para`The dish is ${given(aside)} across.`;
  const opening = d.hours
    ? para`${k.at}, ${c.friend.run} mixes a drop of starter into a bowl of dough. The starter holds ${given(startQ, countText(start))}.`
    : para`${k.at}, ${c.friend.run} is growing ${d.noun} in a petri dish. The dish starts with ${given(startQ, countText(start))}.`;
  const doubling = para`The number ${key("doubles")} every ${given(everyQ, timeWords(every, "min"))}.`;
  const prop: Prop = { kind: d.prop, label: countText(start) };
  const caption = `Doubles every ${timeWords(every, "min")}`;
  const curve = { expr: `${start} × 2^(${d.hours ? "60x" : "x"} ÷ ${every})`, label: "number", ref: "start" };
  const yLabel = d.hours ? "million cells" : "bacteria";
  const startPoint = { x: 0, y: start, label: countText(start), ref: "start" };
  const xLabel = d.hours ? "hours" : "minutes";

  if (rng.float() < 0.5) {
    const designed = rng.float() < 0.5 ? between(rng, 2, 8) : between(rng, 5, 16) / 2;
    const rawTime = (designed * every) / minutesPer;
    const time = d.hours ? Math.max(1, Math.round(rawTime * 2) / 2) : Math.max(5, Math.round(rawTime / 5) * 5);
    const doublings = (time * minutesPer) / every;
    const exactCount = start * 2 ** doublings;
    const final = d.millions ? exactCount : Math.round(exactCount);
    const timeQ = quantity("time", "time that passes", time, timeUnit);
    const doublingsQ = quantity("doublings", "number of doublings", doublings, "ratio", "between");
    const finalQ = quantity("final", "number at the end", final, "item", "asked");
    const timeWord = timeWords(time, timeUnit);
    const ks = reads(doublings);
    const steps: Step[] = [
      worked(
        `Count how many doublings fit into ${timeWord}.`,
        d.hours ? "doublings = (hours × 60) ÷ minutes to double" : "doublings = time ÷ time to double",
        d.hours ? `${reads(time)} × 60 ÷ ${every}` : `${reads(time)} ÷ ${every}`,
        doublings,
        "ratio",
        "doublings",
        [
          [d.hours ? `${reads(time)} ÷ ${every}` : `${every} ÷ ${reads(time)}`, d.hours ? "The time is in hours but the time to double is in minutes: turn the hours into minutes first." : "The whole time goes on top; it is the time that is being counted out in doublings."],
          [`${reads(time)} × ${every}`, "Doublings are found by dividing the time by how long one takes."],
        ],
      ),
      worked(`Each doubling multiplies by 2, so ${ks} doublings multiply by 2^${ks}.`, "number = start × 2^doublings", `${start} × 2^${ks}`, final, "item", "final", [
        [`${start} × 2 × ${ks}`, "Doubling means multiplying by 2 each time, so the 2 is raised to the power."],
        [`${start} × ${ks}`, "That multiplies by the number of doublings, not by 2 raised to that many."],
        [`${start} × 2^${reads(time)}`, "That counts every minute (or hour) as a doubling. Only a whole time to double counts."],
      ]),
    ];
    return {
      story: [opening, doubling, para`${c.friend.run} looks again after ${given(timeQ, timeWord)}.`, asideLine],
      question: d.millions ? para`How many ${asked(d.noun)} are there then, to 1 decimal place?` : para`How many ${asked(d.noun)} are there then?`,
      quantities: [startQ, everyQ, timeQ, aside, doublingsQ, finalQ],
      asked: finalQ,
      equations: [
        equation(d.hours ? "doublings = hours × 60 ÷ minutes to double" : "doublings = time ÷ time to double", ["doublings", "time", "double"], (v) => v.doublings - (v.time * minutesPer) / v.double),
        equation("number = start × 2^doublings", ["final", "start", "doublings"], (v) => v.final - v.start * 2 ** v.doublings),
      ],
      relations: relations(
        "number = start × 2^(time ÷ time to double)",
        ["number = start × 2 × (time ÷ time to double)", "Doubling means multiplying by 2 each time, so the 2 is raised to a power."],
        ["number = start × (time ÷ time to double)", "That would add the start again each time, not double what is there."],
        ["number = start × 2^time", "Only whole times to double count, not every minute."],
      ),
      steps,
      idea: "A quantity that doubles every fixed time is multiplied by 2 once per doubling. After a time t it has doubled t ÷ (time to double) times, so it is the start times 2 to that power.",
      hints: ["How many times has the number doubled in that time?", "Each doubling multiplies by 2. What does doing it again and again make?", d.hours ? "The time is in hours and the time to double is in minutes. Match them first." : "Divide the time by the time to double to count the doublings, then use that as a power of 2."],
      mistakes: plausibleMistakes(final, [
        mistake(start * 2 * doublings, "Doubling means multiplying by 2 each time, so the 2 is raised to a power.", 1),
        mistake(start * doublings, "That multiplies the start by the number of doublings, instead of by 2 raised to that many.", 1),
        mistake(start * 2 ** Math.floor(doublings), "That ignores the part of a doubling at the end.", 1),
        mistake(start * 2 ** Math.ceil(doublings), "That counts a doubling that has not finished.", 1),
        mistake(start * 2 ** (doublings - 1), "That is one doubling too few: the first doubling counts too.", 1),
        mistake(start * (1 + doublings), "That adds the start once for each doubling instead of doubling what is there.", 1),
      ]),
      keyWords: ["doubles"],
      answer: d.millions ? withinOnePercent(final, "item", 1) : { kind: "number", value: final, unit: "item", form: "whole", tolerance: { kind: "relative", share: 0.01 }, units: [] },
      scene: { groups: [], props: [prop], caption, people: c.people },
      diagram: {
        kind: "graph",
        x: { from: 0, to: time, label: xLabel },
        y: { from: 0, to: Math.ceil(exactCount * 1.1), label: yLabel },
        curves: [curve],
        points: [startPoint, { x: time, y: exactCount, label: "?", ref: "final" }],
      },
    };
  }

  const aimed = 2.4 + rng.float() * 6.5;
  const goal = Math.max(start * 4, d.millions ? Math.round(start * 2 ** aimed) : Math.round((start * 2 ** aimed) / 100) * 100);
  const ratio = goal / start;
  const doublings = Math.log2(ratio);
  const elapsed = (doublings * every) / minutesPer;
  const goalQ = quantity("goal", "target number", goal, "item");
  const ratioQ = quantity("ratio", "target divided by start", ratio, "ratio", "between");
  const doublingsQ = quantity("doublings", "number of doublings", doublings, "ratio", "between");
  const waitQ = quantity("wait", "time to reach it", elapsed, timeUnit, "asked");
  const places = d.hours ? 2 : 1;
  const ratioText = reads(ratio);
  const ks = reads(doublings);
  const steps: Step[] = [
    worked("Divide the target by the start: how many times bigger it has to become.", "2^doublings = target ÷ start", `${goal} ÷ ${start}`, ratio, "ratio", "ratio", [
      [`${start} ÷ ${goal}`, "The target is bigger, so it goes on top."],
      [`${goal} − ${start}`, "That is how many more are wanted, not how many times bigger."],
    ]),
    worked(`Use logs to find the power of 2 that gives ${ratioText}.`, `2^doublings = ${ratioText}, so doublings = ln(${ratioText}) ÷ ln(2)`, `ln(${goal} ÷ ${start}) ÷ ln(2)`, doublings, "ratio", "doublings", [
      [`${ratioText} ÷ 2`, "That only takes off one doubling's worth. The power of 2 comes from logs."],
      [`ln(${ratioText})`, "ln gives the power of e. Divide by ln 2 to count doublings."],
      [`ln(${ratioText}) × ln(2)`, "The logs are divided, not multiplied."],
    ]),
    worked(d.hours ? `Each doubling takes ${every} minutes; divide by 60 for hours.` : `Each doubling takes ${every} minutes.`, d.hours ? "hours = doublings × minutes to double ÷ 60" : "minutes = doublings × minutes to double", d.hours ? `${ks} × ${every} ÷ 60` : `${ks} × ${every}`, elapsed, timeUnit, "wait", [
      [d.hours ? `${ks} × ${every}` : `${ks} ÷ ${every}`, d.hours ? "That is in minutes. The question wants hours." : "The time is the number of doublings times how long each takes."],
      [`${ratioText} × ${every}${d.hours ? " ÷ 60" : ""}`, "It is the number of doublings, not the ratio, that is multiplied by the time to double."],
    ]),
  ];
  return {
    story: [opening, doubling, para`${c.friend.run} wants to know when there will be more than ${given(goalQ, countText(goal))}.`, asideLine],
    question: para`How long does it take to ${asked("reach that")}, ${d.hours ? "in hours, to 2 decimal places" : "to 1 decimal place"}?`,
    quantities: [startQ, everyQ, goalQ, aside, ratioQ, doublingsQ, waitQ],
    asked: waitQ,
    equations: [
      equation("ratio = target ÷ start", ["ratio", "goal", "start"], (v) => v.ratio - v.goal / v.start),
      equation("ratio = 2^doublings", ["ratio", "doublings"], (v) => v.ratio - 2 ** v.doublings),
      equation(d.hours ? "time = doublings × minutes to double ÷ 60" : "time = doublings × time to double", ["wait", "doublings", "double"], (v) => v.wait - (v.doublings * v.double) / minutesPer),
    ],
    relations: relations(
      "target = start × 2^(time ÷ time to double), solved for the time with logarithms",
      ["target = start × 2 × (time ÷ time to double)", "Doubling is repeated multiplying, so the 2 is raised to a power."],
      ["time = (target ÷ start) × time to double", "That uses the ratio, not the number of doublings. The ratio is 2 to the power of the doublings."],
      ["target = start + 2 × time", "Doubling is not a fixed amount each time."],
    ),
    steps,
    idea: "To find the time for something that doubles to reach a target, find how many times bigger it must become, use a logarithm to turn that into a number of doublings, then multiply by how long one doubling takes.",
    hints: ["How many times bigger than the start does it have to become?", "That ratio is 2 raised to some power. Which operation undoes a power?", "Divide ln of the ratio by ln 2 to get the number of doublings, then multiply by the time for one."],
    mistakes: plausibleMistakes(
      elapsed,
      [
        mistake((ratio * every) / minutesPer, "That uses the ratio, not the number of doublings. The doublings come from a logarithm.", 2),
        mistake((Math.log(ratio) * every) / minutesPer, "ln alone gives the power of e. It must be divided by ln 2.", 2),
        mistake(doublings, "That is the number of doublings, not the time they take.", 2),
        mistake((Math.ceil(doublings) * every) / minutesPer, "The doublings need not be a whole number: the target is reached part-way through one.", 2),
        mistake(((doublings + 1) * every) / minutesPer, "That is one doubling too many.", 2),
      ],
      places,
    ),
    keyWords: ["doubles"],
    answer: withinOnePercent(elapsed, timeUnit, places),
    scene: { groups: [], props: [prop], caption, people: c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: Math.ceil(elapsed * 1.2), label: xLabel },
      y: { from: 0, to: Math.ceil(goal * 1.15), label: yLabel },
      curves: [curve, { expr: `${goal}`, label: "target", ref: "goal", dashed: true }],
      points: [startPoint, { x: elapsed, y: goal, label: "?", ref: "wait" }],
    },
  };
}

const growth: Generator = {
  id: "high.exponential.growth",
  level: "high",
  topic: TOPIC,
  title: "Growing by a share",
  frames: ["bank-yearly", "bank-monthly", "population", "dish", "dough"],
  frameWorlds: { population: HABITAT_WORLDS, dish: DOUBLERS.dish.worlds, dough: DOUBLERS.dough.worlds },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    return frame === "dish" || frame === "dough" ? doublingDraft(kit, frame) : periodsDraft(kit, frame as PeriodFrame);
  },
};

/* ---------- Half-life ---------- */

type DecayFrame = "medicine" | "tracer" | "fizz" | "pool" | "tea";
type DecayMode = "left" | "level" | "halflife";

type Decay = {
  worlds?: WorldId[];
  /** The amount's unit and how a number of it reads. */
  unit: UnitId;
  amount: (v: number) => string;
  /** What the graph's amount axis says: the amount and its unit. */
  axis: string;
  /** Range and step of the starting amount. */
  start: [number, number, number];
  /** The step the amounts are rounded to when a story states one. */
  grain: number;
  /** Half-lives in `halfUnit`; times are stated in `timeUnit`. */
  halves: number[];
  halfUnit: Clock;
  timeUnit: Clock;
  times: number[];
  prop: Prop["kind"];
  aside: (rng: MakeContext["rng"]) => { q: Quantity; line: Paragraph };
  intro: (k: Kit, a: Run) => Paragraph;
  /** A sentence stating the half-life, with the subject in front. */
  subject: string;
  left: (k: Kit, t: Run) => Paragraph;
  level: (k: Kit, target: Run) => Paragraph;
  then: (k: Kit, second: Run, span: Run) => Paragraph;
  leftAsk: () => Paragraph;
  levelNoun: string;
  /** What is measured, for the half-life question. */
  thing: string;
};

const DECAYS: Record<Exclude<DecayFrame, "tea">, Decay> = {
  medicine: {
    axis: "medicine in the body (mg)",
    unit: "item",
    amount: (v) => `${reads(v)} mg`,
    start: [200, 800, 50],
    grain: 5,
    halves: [2, 3, 4, 5, 6, 8, 10, 12],
    halfUnit: "h",
    timeUnit: "h",
    times: [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 24, 30],
    prop: "clock-face",
    aside: (rng) => {
      const q = quantity("tablets", "tablets in the bottle", between(rng, 20, 90), "item", "distractor");
      return { q, line: para`The bottle holds ${given(q, `${q.value} tablets`)}.` };
    },
    intro: (k, a) => para`${k.at}, ${k.c.friend.run} takes a medicine, and the blood test result shows ${a} in ${k.c.friend.their} body.`,
    subject: "The medicine",
    left: (k, t) => para`${t} after that, ${k.c.friend.run} wonders how much is still in ${k.c.friend.their} body.`,
    level: (_k, target) => para`The medicine stops working once less than ${target} is left.`,
    then: (_k, second, span) => para`${span} later, a second test result shows ${second}.`,
    leftAsk: () => para`How many ${asked("milligrams")} of the medicine are left?`,
    levelNoun: "amount in the body",
    thing: "medicine",
  },
  tracer: {
    axis: "counts a second",
    unit: "item",
    amount: (v) => `${reads(v)} counts a second`,
    start: [800, 4000, 100],
    grain: 10,
    halves: [20, 68, 110, 360],
    halfUnit: "min",
    timeUnit: "h",
    times: [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 18, 24],
    prop: "flasks",
    aside: (rng) => {
      const q = quantity("lead", "thickness of the lead flask", between(rng, 2, 6), "cm", "distractor");
      return { q, line: para`The tracer is kept in a lead flask ${given(q)} thick.` };
    },
    intro: (k, a) => para`${k.at}, ${k.c.friend.run} is working with a radioactive tracer. The counter's first result is ${a}.`,
    subject: "The tracer's activity",
    left: (k, t) => para`${t} later, ${k.c.friend.run} measures it again.`,
    level: (_k, target) => para`The tracer is no use for a scan once the counter reads less than ${target}.`,
    then: (_k, second, span) => para`${span} later it reads ${second}.`,
    leftAsk: () => para`How many ${asked("counts a second")} does the counter read then?`,
    levelNoun: "reading",
    thing: "tracer",
  },
  fizz: {
    axis: "dissolved gas (g)",
    worlds: ["kitchen", "market", "football", "circus", "music-hall", "school"],
    unit: "g",
    amount: (v) => `${reads(v)} g`,
    start: [1.5, 4, 0.1],
    grain: 0.1,
    halves: [3, 4, 5, 6, 8],
    halfUnit: "h",
    timeUnit: "h",
    times: [2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 24],
    prop: "juice-jug",
    aside: (rng) => {
      const q = quantity("bottle", "size of the bottle", between(rng, 1, 4) / 2, "l", "distractor");
      return { q, line: para`The bottle holds ${given(q, `${reads(q.value)} ${q.value === 1 ? "litre" : "litres"}`)} of drink.` };
    },
    intro: (k, a) => para`${k.at}, ${k.c.friend.run} opens a bottle of fizzy drink and leaves it on the side. It holds ${a} of dissolved gas.`,
    subject: "The gas in the drink",
    left: (k, t) => para`${t} later, ${k.c.friend.run} pours a glass.`,
    level: (k, target) => para`${k.c.friend.run} thinks the drink is flat once less than ${target} of gas is left.`,
    then: (_k, second, span) => para`${span} later it holds ${second}.`,
    leftAsk: () => para`How much dissolved gas is ${asked("left")} in the drink?`,
    levelNoun: "gas in the drink",
    thing: "gas",
  },
  pool: {
    axis: "chlorine (ppm)",
    worlds: ["school", "hospital", "football"],
    unit: "item",
    amount: (v) => `${reads(v)} ppm`,
    start: [2, 6, 0.2],
    grain: 0.1,
    halves: [2, 3, 4, 5, 6],
    halfUnit: "h",
    timeUnit: "h",
    times: [2, 3, 4, 5, 6, 8, 9, 10, 12, 15],
    prop: "paddling-pool",
    aside: (rng) => {
      const q = quantity("length", "length of the pool", between(rng, 10, 25), "m", "distractor");
      return { q, line: para`The pool is ${given(q)} long.` };
    },
    intro: (k, a) => para`${k.at}, ${k.c.friend.run} tests the water in a swimming pool. The chlorine level is ${a}.`,
    subject: "The chlorine",
    left: (k, t) => para`${t} later, ${k.c.friend.run} tests it again.`,
    level: (_k, target) => para`The pool is not safe to swim in once the chlorine drops below ${target}.`,
    then: (_k, second, span) => para`${span} later it reads ${second}.`,
    leftAsk: () => para`What chlorine level, in ppm, does the test ${asked("show")}?`,
    levelNoun: "chlorine level",
    thing: "chlorine",
  },
};

/** The hours-to-minutes factor between a time and a half-life stated in different units. */
const unitFactor = (timeUnit: Clock, halfUnit: Clock) => (timeUnit === halfUnit ? 1 : timeUnit === "h" ? 60 : 1 / 60);

const roundTo = (value: number, grain: number) => clean(Math.round(value / grain) * grain, 6);

/** Draws a half-life and a time that give between `lo` and `hi` half-lives. */
function drawTimes(rng: MakeContext["rng"], decay: { halves: number[]; times: number[]; halfUnit: Clock; timeUnit: Clock }, lo: number, hi: number): { half: number; time: number } {
  const f = unitFactor(decay.timeUnit, decay.halfUnit);
  for (let tries = 0; tries < 200; tries++) {
    const half = rng.pick(decay.halves);
    const time = rng.pick(decay.times);
    const k = (time * f) / half;
    if (k >= lo && k <= hi) return { half, time };
  }
  return { half: decay.halves[0], time: decay.times[0] };
}

function decayDraft(k: Kit, frame: Exclude<DecayFrame, "tea">): Draft {
  const { ctx, c } = k;
  const { rng } = ctx;
  const d = DECAYS[frame];
  const mode: DecayMode = rng.pick(["left", "level", "halflife"]);
  const f = unitFactor(d.timeUnit, d.halfUnit);
  const grainStart = Math.round((d.start[0] + rng.float() * (d.start[1] - d.start[0])) / d.start[2]) * d.start[2];
  const start = roundTo(grainStart, d.start[2]);
  const aside = d.aside(rng);
  const startQ = quantity("start", "amount at the start", start, d.unit);
  const talk = (n: number) => d.amount(n);
  const halfSentence = (half: Quantity) => para`${d.subject} has a ${key("half-life")} of ${timeRun(half)}: half of what is there goes in that time, and half of what is left goes in the next.`;

  if (mode === "left") {
    const { half: halfValue, time: timeValue } = drawTimes(rng, d, 1.2, frame === "pool" ? 4.5 : 5);
    const halfQ = quantity("half", "half-life", halfValue, d.halfUnit);
    const timeQ = quantity("time", "time that passes", timeValue, d.timeUnit);
    const periods = (timeValue * f) / halfValue;
    const left = start * 0.5 ** periods;
    const periodsQ = quantity("periods", "half-lives that have passed", periods, "ratio", "between");
    const leftQ = quantity("left", "amount left", left, d.unit, "asked");
    const ks = reads(periods);
    const steps: Step[] = [
      worked(
        "Count how many half-lives have passed.",
        f === 1 ? "half-lives = time ÷ half-life" : "half-lives = (time × 60) ÷ half-life, since the half-life is in minutes",
        f === 1 ? `${reads(timeValue)} ÷ ${halfValue}` : `${reads(timeValue)} × 60 ÷ ${halfValue}`,
        periods,
        "ratio",
        "periods",
        [
          [f === 1 ? `${halfValue} ÷ ${reads(timeValue)}` : `${reads(timeValue)} ÷ ${halfValue}`, f === 1 ? "The time that passes goes on top; it is being counted out in half-lives." : "The time is in hours but the half-life is in minutes: turn hours into minutes first."],
          [`${reads(timeValue)} × ${halfValue}`, "Half-lives are found by dividing the time by how long one lasts."],
        ],
      ),
      worked("Each half-life halves what is left, so multiply the start by ½ that many times.", "amount left = start × (½)^half-lives", f === 1 ? `${reads(start)} × 0.5^(${reads(timeValue)} ÷ ${halfValue})` : `${reads(start)} × 0.5^(${reads(timeValue)} × 60 ÷ ${halfValue})`, left, d.unit, "left", [
        [`${reads(start)} × 0.5 × ${ks}`, "Halving happens once per half-life, so the ½ is raised to a power."],
        [`${reads(start)} ÷ ${ks}`, "Each half-life halves what is left. Dividing by the count ignores that."],
        [`${reads(start)} × 0.5^${reads(timeValue)}`, "That counts every hour (or minute) as a half-life. Only the half-lives count."],
      ]),
    ];
    return {
      story: [d.intro(k, given(startQ, talk(start))), halfSentence(halfQ), d.left(k, timeRun(timeQ)), aside.line],
      question: d.leftAsk(),
      quantities: [startQ, halfQ, timeQ, aside.q, periodsQ, leftQ],
      asked: leftQ,
      equations: [
        equation(f === 1 ? "half-lives = time ÷ half-life" : "half-lives = time × 60 ÷ half-life", ["periods", "time", "half"], (v) => v.periods - (v.time * f) / v.half),
        equation("amount left = start × (½)^half-lives", ["left", "start", "periods"], (v) => v.left - v.start * 0.5 ** v.periods),
      ],
      relations: relations(
        "amount left = start × (½)^(time ÷ half-life)",
        ["amount left = start − time ÷ half-life", "That removes the same amount each half-life. Each one halves what is left, which is a smaller amount every time."],
        ["amount left = start × ½ × (time ÷ half-life)", "Halving is repeated, so the ½ is raised to the number of half-lives, not multiplied by it."],
        ["amount left = start × (½)^time", "Only the half-lives count. Divide the time by the half-life first."],
      ),
      steps,
      idea: "Each half-life halves what is left, so after a time t the amount is the start times ½ raised to the number of half-lives, t ÷ half-life.",
      hints: ["How many half-lives have gone by?", "Each half-life halves what is left. What does halving again and again look like as a power?", "Work out time ÷ half-life first, then use it as the power of ½."],
      mistakes: plausibleMistakes(left, [
        mistake(start * 0.5 ** Math.floor(periods), "That only counts the whole half-lives and ignores the part of one at the end.", 1),
        mistake(start * 0.5 ** (periods + 1), "That is one half-life too many.", 1),
        mistake(start * 0.5 ** (periods - 1), "That is one half-life too few.", 1),
        mistake(start * 0.5 ** Math.ceil(periods), "That counts a half-life that has not finished.", 1),
        mistake(start / 2, "That halves once. It halves once for every half-life that passes.", 1),
        mistake(start / periods, "Each half-life halves what is left. Dividing by the count ignores that.", 1),
      ]),
      keyWords: ["half-life"],
      answer: withinOnePercent(left, d.unit),
      scene: { groups: [], props: [{ kind: d.prop, label: talk(start) }], caption: `Half-life ${timeWords(halfValue, d.halfUnit)}`, people: c.people },
      diagram: {
        kind: "graph",
        x: { from: 0, to: timeValue, label: d.timeUnit === "h" ? "hours" : "minutes" },
        y: { from: 0, to: Math.ceil(start * 1.1), label: d.axis },
        curves: [{ expr: `${reads(start)} × 0.5^(${f === 1 ? "x" : "60x"} ÷ ${halfValue})`, label: "amount", ref: "start" }],
        points: [{ x: 0, y: start, label: talk(start), ref: "start" }, { x: timeValue, y: left, label: "?", ref: "left" }],
      },
    };
  }

  if (mode === "level") {
    const { half: halfValue } = drawTimes(rng, d, 1.2, 5);
    const halfQ = quantity("half", "half-life", halfValue, d.halfUnit);
    const aimed = 1.3 + rng.float() * 3.5;
    const targetValue = Math.max(d.grain, roundTo(start * 0.5 ** aimed, d.grain));
    const ratio = start / targetValue;
    const periods = Math.log2(ratio);
    const wait = (periods * halfValue) / f;
    const targetQ = quantity("target", "level to fall to", targetValue, d.unit);
    const ratioQ = quantity("ratio", "start divided by that level", ratio, "ratio", "between");
    const waitQ = quantity("wait", "time to fall to that level", wait, d.timeUnit, "asked");
    const ratioText = reads(ratio);
    const places = 2;
    const steps: Step[] = [
      worked("Divide the start by the level: how many times smaller it has to become.", "(½)^half-lives = level ÷ start, so 2^half-lives = start ÷ level", `${reads(start)} ÷ ${reads(targetValue)}`, ratio, "ratio", "ratio", [
        [`${reads(targetValue)} ÷ ${reads(start)}`, "The amount falls, so the start is the bigger number and goes on top."],
        [`${reads(start)} − ${reads(targetValue)}`, "That is how much has to be lost, not how many times smaller it has to be."],
      ]),
      worked(
        f === 1 ? "Use logs to find how many half-lives that is, then multiply by the half-life." : "Use logs to find how many half-lives that is, multiply by the half-life, and divide by 60 for hours.",
        `half-lives = ln(${ratioText}) ÷ ln(2), and time = half-lives × half-life${f === 1 ? "" : " ÷ 60"}`,
        `${halfValue} × ln(${reads(start)} ÷ ${reads(targetValue)}) ÷ ln(2)${f === 1 ? "" : " ÷ 60"}`,
        wait,
        d.timeUnit,
        "wait",
        [
          [`${halfValue} × ${ratioText}${f === 1 ? "" : " ÷ 60"}`, "That uses the ratio, not the number of half-lives. The ratio is 2 to the power of the half-lives."],
          [`${halfValue} × ln(${ratioText})${f === 1 ? "" : " ÷ 60"}`, "ln gives the power of e. Divide by ln 2 to count halvings."],
          [`${halfValue} ÷ ln(${ratioText}) × ln(2)${f === 1 ? "" : " ÷ 60"}`, "The log of the ratio is on top, and ln 2 underneath."],
        ],
      ),
    ];
    return {
      story: [d.intro(k, given(startQ, talk(start))), halfSentence(halfQ), d.level(k, given(targetQ, talk(targetValue))), aside.line],
      question: para`How long does it take for the ${d.levelNoun} to ${asked("fall to that level")}, in ${d.timeUnit === "h" ? "hours" : "minutes"}, to 2 decimal places?`,
      quantities: [startQ, halfQ, targetQ, aside.q, ratioQ, waitQ],
      asked: waitQ,
      equations: [
        equation("ratio = start ÷ level", ["ratio", "start", "target"], (v) => v.ratio - v.start / v.target),
        equation(f === 1 ? "ratio = 2^(time ÷ half-life)" : "ratio = 2^(time × 60 ÷ half-life)", ["ratio", "wait", "half"], (v) => v.ratio - 2 ** ((v.wait * f) / v.half)),
      ],
      relations: relations(
        "level = start × (½)^(time ÷ half-life), solved for the time with logarithms",
        ["time = (start ÷ level) × half-life", "That uses the ratio, not the number of half-lives. The ratio is 2 to the power of the half-lives."],
        ["time = (start − level) × half-life", "A half-life does not remove a fixed amount. It halves what is left."],
        ["level = start × ½ × time", "Halving is repeated once per half-life, so the ½ is raised to a power."],
      ),
      steps,
      idea: "To find when a decaying amount reaches a level, find how many times smaller it must become, turn that into a number of half-lives with a logarithm, and multiply by the half-life.",
      hints: ["How many times smaller than the start does the amount have to become?", "That ratio is 2 raised to the number of half-lives. Which operation undoes a power?", "Divide ln of the ratio by ln 2 to count the half-lives, then multiply by how long one lasts."],
      mistakes: plausibleMistakes(
        wait,
        [mistake((ratio * halfValue) / f, "That uses the ratio, not the number of half-lives. The half-lives come from a logarithm.", 1), mistake((Math.log(ratio) * halfValue) / f, "ln alone gives the power of e. It must be divided by ln 2.", 1), mistake(periods, "That is the number of half-lives, not the time they take.", 1)],
        places,
      ),
      keyWords: ["half-life"],
      answer: withinOnePercent(wait, d.timeUnit, places),
      scene: { groups: [], props: [{ kind: d.prop, label: talk(start) }], caption: `Half-life ${timeWords(halfValue, d.halfUnit)}`, people: c.people },
      diagram: {
        kind: "graph",
        x: { from: 0, to: Math.ceil(wait * 1.25), label: d.timeUnit === "h" ? "hours" : "minutes" },
        y: { from: 0, to: Math.ceil(start * 1.1), label: d.axis },
        curves: [{ expr: `${reads(start)} × 0.5^(${f === 1 ? "x" : "60x"} ÷ ${halfValue})`, label: "amount", ref: "start" }, { expr: reads(targetValue), label: "level", ref: "target", dashed: true }],
        points: [{ x: 0, y: start, label: talk(start), ref: "start" }, { x: wait, y: targetValue, label: "?", ref: "wait" }],
      },
    };
  }

  // Two readings, and the half-life they imply.
  const { half: designedHalf, time: span } = drawTimes(rng, { ...d, times: d.times.filter((t) => t <= 24) }, 0.6, 2.8);
  const designed = (span * f) / designedHalf;
  const first = start;
  const second = Math.max(d.grain, roundTo(first * 0.5 ** designed, d.grain));
  const ratio = first / second;
  const half = (span * f * Math.LN2) / Math.log(ratio);
  const firstQ = quantity("first", "first reading", first, d.unit);
  const secondQ = quantity("second", "second reading", second, d.unit);
  const spanQ = quantity("span", "time between the readings", span, d.timeUnit);
  const ratioQ = quantity("ratio", "first reading divided by second", ratio, "ratio", "between");
  const halfQ = quantity("half", "half-life", half, d.halfUnit, "asked");
  const ratioText = reads(ratio);
  const places = 2;
  const steps: Step[] = [
    worked("Divide the first reading by the second: how many times smaller it has become.", "(½)^(time ÷ half-life) = second ÷ first", `${reads(first)} ÷ ${reads(second)}`, ratio, "ratio", "ratio", [
      [`${reads(second)} ÷ ${reads(first)}`, "The amount fell, so the first reading is bigger and goes on top."],
      [`${reads(first)} − ${reads(second)}`, "That is how much was lost. The half-life depends on how many times smaller it became."],
    ]),
    worked(
      f === 1 ? "Take logs: the time between the readings is that many half-lives." : "Take logs; the time is in hours, so turn it into minutes.",
      `2^(time ÷ half-life) = ${ratioText}, so half-life = time × ln(2) ÷ ln(${ratioText})`,
      `${reads(span)}${f === 1 ? "" : " × 60"} × ln(2) ÷ ln(${reads(first)} ÷ ${reads(second)})`,
      half,
      d.halfUnit,
      "half",
      [
        [`${reads(span)}${f === 1 ? "" : " × 60"} ÷ ${ratioText}`, "That divides by the ratio itself. The number of halvings comes from a logarithm."],
        [`${reads(span)}${f === 1 ? "" : " × 60"} × ln(${ratioText}) ÷ ln(2)`, "That is the other way up. The half-life is the time divided by the number of halvings."],
        [`${reads(span)}${f === 1 ? "" : " × 60"} ÷ 2`, "That is only the half-life if the amount exactly halved between the readings."],
      ],
    ),
  ];
  return {
    story: [d.intro(k, given(firstQ, talk(first))), d.then(k, given(secondQ, talk(second)), timeRun(spanQ)), aside.line],
    question: para`What is the ${d.thing}'s ${asked("half-life")}, in ${d.halfUnit === "h" ? "hours" : "minutes"}, to 2 decimal places?`,
    quantities: [firstQ, secondQ, spanQ, aside.q, ratioQ, halfQ],
    asked: halfQ,
    equations: [
      equation("ratio = first reading ÷ second reading", ["ratio", "first", "second"], (v) => v.ratio - v.first / v.second),
      equation(f === 1 ? "ratio = 2^(time between ÷ half-life)" : "ratio = 2^(time between × 60 ÷ half-life)", ["ratio", "span", "half"], (v) => v.ratio - 2 ** ((v.span * f) / v.half)),
    ],
    relations: relations(
      "second = first × (½)^(time between ÷ half-life), solved for the half-life",
      ["half-life = time between ÷ 2", "That is only the half-life if the amount exactly halved between the readings."],
      ["half-life = time between × (first ÷ second)", "The ratio is 2 to the power of the half-lives, so it is not itself a number of half-lives."],
      ["half-life = (first − second) ÷ time between", "That is a rate of loss. A half-life is a time."],
    ),
    steps,
    idea: "The two readings tell you how many times smaller the amount became. A logarithm turns that into a number of half-lives, and the time between the readings divided by that is the half-life.",
    hints: ["How many times smaller is the second reading than the first?", "That ratio is 2 to the power of the number of half-lives that passed. Which operation undoes a power?", "Number of half-lives = ln of the ratio ÷ ln 2. The time between ÷ that is one half-life."],
    mistakes: plausibleMistakes(
      half,
      [mistake((span * f) / ratio, "That divides by the ratio. The number of halvings comes from a logarithm.", 1), mistake(span * f * Math.log2(ratio), "That is upside down. The half-life is the time divided by the number of halvings.", 1), mistake((span * f) / 2, "That is only the half-life if the amount exactly halved.", 1), mistake((span * f) / Math.log(ratio), "ln of the ratio counts powers of e. Multiply by ln 2 to count halvings.", 1)],
      places,
    ),
    keyWords: ["later"],
    answer: withinOnePercent(half, d.halfUnit, places),
    scene: { groups: [], props: [{ kind: d.prop, label: talk(first) }], caption: `${talk(first)} falling to ${talk(second)}`, people: c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: Math.ceil(span * 1.5), label: d.timeUnit === "h" ? "hours" : "minutes" },
      y: { from: 0, to: Math.ceil(first * 1.1), label: d.axis },
      curves: [{ expr: `${reads(first)} × 0.5^(${f === 1 ? "x" : "60x"} ÷ ${reads(half)})`, label: "amount", ref: "first" }],
      points: [
        { x: 0, y: first, label: talk(first), ref: "first" },
        { x: span, y: second, label: talk(second), ref: "second" },
      ],
    },
  };
}

/* A cup of tea: the gap between the tea and the room halves, so the room's temperature is the floor the tea falls towards. */

function teaDraft(k: Kit): Draft {
  const { ctx, c } = k;
  const { rng } = ctx;
  const mode: DecayMode = rng.pick(["left", "level", "halflife"]);
  const room = between(rng, 15, 24);
  const tea = 5 * between(rng, 14, 19);
  const halfValue = rng.pick([8, 10, 12, 15, 18]);
  const gap0 = tea - room;
  const degrees = (n: number) => `${reads(n)}°C`;
  const cup = quantity("cup", "size of the cup", 10 * between(rng, 20, 35), "ml", "distractor");
  const roomQ = quantity("room", "temperature of the room", room, "degC");
  const roomRun = given(roomQ, degrees(room));
  const asideLine = para`The cup holds ${given(cup)} of tea.`;
  const opening = para`${k.at}, ${c.friend.run} makes a cup of tea in a room at ${roomRun}.`;
  const halves = (half: Run) => para`The gap between the tea and the room ${key("halves")} every ${half}.`;
  const prop: Prop = { kind: "teacup", label: degrees(tea) };
  const curve = (half: number) => ({ expr: `${room} + ${gap0} × 0.5^(x ÷ ${reads(half)})`, label: "tea", ref: "room" });
  const roomLine = { expr: `${room}`, label: `room ${room}°C`, ref: "room", dashed: true };
  const teaStart = (ref: string) => ({ x: 0, y: tea, label: degrees(tea), ref });
  const gapQuantity = (id: string, label: string, value: number, role: Quantity["role"] = "between") => quantity(id, label, value, "K", role);

  if (mode === "left") {
    const choices = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60].filter((t) => t / halfValue >= 0.8 && t / halfValue <= 4);
    const time = rng.pick(choices);
    const periods = time / halfValue;
    const now = gap0 * 0.5 ** periods;
    const temp = room + now;
    const teaQ = quantity("tea", "temperature of the tea", tea, "degC");
    const halfQ = quantity("half", "half-life of the gap", halfValue, "min");
    const timeQ = quantity("time", "time since pouring", time, "min");
    const gap0Q = gapQuantity("gap0", "gap at the start", gap0);
    const nowQ = gapQuantity("now", "gap now", now);
    const tempQ = quantity("temp", "temperature of the tea now", temp, "degC", "asked");
    const steps: Step[] = [
      worked("Find how far the tea is above the room.", "gap = tea − room", `${tea} − ${room}`, gap0, "K", "gap0", [[`${room} − ${tea}`, "The tea is the hotter, so it goes first."], [`${tea} + ${room}`, "The gap is a difference, so take one from the other."]]),
      worked("The gap halves once for every half-life, so multiply it by ½ that many times.", "gap now = gap × (½)^(time ÷ half-life)", `${gap0} × 0.5^(${time} ÷ ${halfValue})`, now, "K", "now", [
        [`${gap0} × 0.5 × ${time} ÷ ${halfValue}`, "Halving is repeated, so the ½ is raised to the number of half-lives."],
        [`${gap0} × 0.5^${time}`, "Only the half-lives count: divide the time by the half-life first."],
      ]),
      worked("The tea is that gap above the room.", "tea now = room + gap now", `${room} + ${reads(now)}`, temp, "degC", "temp", [
        [`${reads(now)}`, "That is the gap above the room. Add the room's temperature back."],
        [`${tea} − ${reads(now)}`, "The gap has to be added to the room's temperature, not taken from the tea's."],
      ]),
    ];
    return {
      story: [opening, para`The tea is ${given(teaQ, degrees(tea))} when it is poured. ${halves(timeRun(halfQ))}`, para`${timeRun(timeQ)} after pouring, ${c.friend.run} takes a sip.`, asideLine],
      question: para`What ${asked("temperature")} is the tea then?`,
      quantities: [roomQ, teaQ, halfQ, timeQ, cup, gap0Q, nowQ, tempQ],
      asked: tempQ,
      equations: [
        equation("gap = tea − room", ["gap0", "tea", "room"], (v) => v.gap0 - v.tea + v.room),
        equation("gap now = gap × (½)^(time ÷ half-life)", ["now", "gap0", "time", "half"], (v) => v.now - v.gap0 * 0.5 ** (v.time / v.half)),
        equation("tea now = room + gap now", ["temp", "room", "now"], (v) => v.temp - v.room - v.now),
      ],
      relations: relations(
        "tea now = room + (tea − room) × (½)^(time ÷ half-life)",
        ["tea now = tea × (½)^(time ÷ half-life)", "It is the gap above the room that halves, not the tea's temperature itself."],
        ["tea now = tea − time ÷ half-life", "The gap halves each time; it does not lose a fixed amount."],
        ["tea now = room × (½)^(time ÷ half-life)", "The room stays as it is. It is the gap that halves."],
      ),
      steps,
      idea: "Tea cools towards the room's temperature: it is the gap above the room that halves every half-life, so add the shrunken gap back onto the room.",
      hints: ["What is it that halves every half-life: the tea's temperature, or something else?", "Work out the gap above the room first.", "Halve the gap once per half-life, then add the room's temperature back."],
      mistakes: plausibleMistakes(temp, [mistake(tea * 0.5 ** periods, "That halves the tea's temperature, but it is the gap above the room that halves.", 1), mistake(now, "That is the gap above the room. The room's temperature has to be added back.", 2), mistake(tea - now, "The shrunken gap goes on top of the room's temperature, not off the tea's.", 2)]),
      keyWords: ["halves"],
      answer: withinOnePercent(temp, "degC"),
      scene: { groups: [], props: [prop], caption: `The gap halves every ${timeWords(halfValue, "min")}`, people: c.people },
      diagram: { kind: "graph", x: { from: 0, to: time, label: "minutes" }, y: { from: 0, to: Math.ceil(tea * 1.1), label: "°C" }, curves: [curve(halfValue), roomLine], points: [teaStart("tea"), { x: time, y: temp, label: "?", ref: "temp" }] },
    };
  }

  if (mode === "level") {
    const goalChoices = [40, 45, 50, 55, 60].filter((g) => g - room >= 12 && gap0 / (g - room) >= 1.5);
    const goal = rng.pick(goalChoices.length ? goalChoices : [45]);
    const gapGoal = goal - room;
    const periods = Math.log2(gap0 / gapGoal);
    const wait = periods * halfValue;
    const teaQ = quantity("tea", "temperature of the tea", tea, "degC");
    const halfQ = quantity("half", "half-life of the gap", halfValue, "min");
    const goalQ = quantity("goal", "temperature to drink at", goal, "degC");
    const gap0Q = gapQuantity("gap0", "gap at the start", gap0);
    const gapGoalQ = gapQuantity("gapGoal", "gap at that temperature", gapGoal);
    const waitQ = quantity("wait", "time to cool to that", wait, "min", "asked");
    const ratioText = `${gap0} ÷ ${gapGoal}`;
    const steps: Step[] = [
      worked("Find how far the tea starts above the room.", "gap = tea − room", `${tea} − ${room}`, gap0, "K", "gap0", [[`${room} − ${tea}`, "The tea is the hotter, so it goes first."]]),
      worked("Find how far above the room it will be when it is ready to drink.", "gap = temperature − room", `${goal} − ${room}`, gapGoal, "K", "gapGoal", [[`${goal}`, "That is the temperature, not the gap above the room."]]),
      worked("The gap shrinks by 2 for each half-life, so use logs to count the half-lives, then multiply by the half-life.", `2^half-lives = ${ratioText}, so time = half-life × ln(${ratioText}) ÷ ln(2)`, `${halfValue} × ln(${ratioText}) ÷ ln(2)`, wait, "min", "wait", [
        [`${halfValue} × (${ratioText})`, "That uses the ratio, not the number of half-lives. The half-lives come from a logarithm."],
        [`${halfValue} × ln(${ratioText})`, "ln alone gives the power of e. Divide by ln 2 to count halvings."],
        [`${halfValue} × ln(${tea} ÷ ${goal}) ÷ ln(2)`, "It is the gaps above the room that halve, not the temperatures themselves."],
      ]),
    ];
    return {
      story: [opening, para`The tea is ${given(teaQ, degrees(tea))} when it is poured. ${halves(timeRun(halfQ))}`, para`${c.friend.run} will drink it once it has cooled to ${given(goalQ, degrees(goal))}.`, asideLine],
      question: para`How long after pouring does it take to ${asked("cool to that")}, in minutes, to 2 decimal places?`,
      quantities: [roomQ, teaQ, halfQ, goalQ, cup, gap0Q, gapGoalQ, waitQ],
      asked: waitQ,
      equations: [
        equation("gap = tea − room", ["gap0", "tea", "room"], (v) => v.gap0 - v.tea + v.room),
        equation("gap at that temperature = temperature − room", ["gapGoal", "goal", "room"], (v) => v.gapGoal - v.goal + v.room),
        equation("gap = gap at that temperature × 2^(time ÷ half-life)", ["gap0", "gapGoal", "wait", "half"], (v) => v.gap0 - v.gapGoal * 2 ** (v.wait / v.half)),
      ],
      relations: relations(
        "room + (tea − room) × (½)^(time ÷ half-life) = temperature, solved for the time with logarithms",
        ["tea × (½)^(time ÷ half-life) = temperature", "It is the gap above the room that halves, not the tea's temperature."],
        ["time = (tea − temperature) × half-life", "The tea does not lose a fixed amount per half-life; the gap halves."],
        ["time = (gap ÷ gap at that temperature) × half-life", "That uses the ratio, not the number of half-lives. The ratio is 2 to the power of the half-lives."],
      ),
      steps,
      idea: "Tea cools until the gap above the room has shrunk to the right size. Find how many times smaller the gap must become, count the half-lives with a logarithm, and multiply by the half-life.",
      hints: ["Is it the temperature that halves, or something else?", "Work out the gap above the room now, and the gap you want.", "The ratio of the two gaps is 2 to the power of the half-lives. Take logs."],
      mistakes: plausibleMistakes(
        wait,
        [mistake((gap0 / gapGoal) * halfValue, "That uses the ratio, not the number of half-lives. The half-lives come from a logarithm.", 2), mistake(Math.log(gap0 / gapGoal) * halfValue, "ln alone gives the power of e. It must be divided by ln 2.", 2), mistake(halfValue * Math.log2(tea / goal), "It is the gaps above the room that halve, not the temperatures.", 2)],
        2,
      ),
      keyWords: ["halves"],
      answer: withinOnePercent(wait, "min", 2),
      scene: { groups: [], props: [prop], caption: `The gap halves every ${timeWords(halfValue, "min")}`, people: c.people },
      diagram: { kind: "graph", x: { from: 0, to: Math.ceil(wait * 1.25), label: "minutes" }, y: { from: 0, to: Math.ceil(tea * 1.1), label: "°C" }, curves: [curve(halfValue), roomLine, { expr: `${goal}`, label: "drinking", ref: "goal", dashed: true }], points: [teaStart("tea"), { x: wait, y: goal, label: "?", ref: "wait" }] },
    };
  }

  const spans = [5, 10, 15, 20, 25, 30, 40].filter((t) => t / halfValue >= 0.5 && t / halfValue <= 2.5);
  const span = rng.pick(spans);
  const second = room + Math.max(8, Math.round(gap0 * 0.5 ** (span / halfValue)));
  const gap2 = second - room;
  const half = (span * Math.LN2) / Math.log(gap0 / gap2);
  const firstQ = quantity("first", "first temperature", tea, "degC");
  const secondQ = quantity("second", "second temperature", second, "degC");
  const spanQ = quantity("span", "time between the readings", span, "min");
  const gap1Q = gapQuantity("gap1", "first gap", gap0);
  const gap2Q = gapQuantity("gap2", "second gap", gap2);
  const halfQ = quantity("half", "half-life of the gap", half, "min", "asked");
  const ratioText = `${gap0} ÷ ${gap2}`;
  const steps: Step[] = [
    worked("Find the gap above the room at the first reading.", "gap = tea − room", `${tea} − ${room}`, gap0, "K", "gap1", [[`${room} − ${tea}`, "The tea is the hotter, so it goes first."]]),
    worked("Find the gap above the room at the second reading.", "gap = tea − room", `${second} − ${room}`, gap2, "K", "gap2", [[`${second}`, "That is the temperature, not the gap above the room."]]),
    worked("Take logs to count the halvings, then divide the time between the readings by that.", `2^(time ÷ half-life) = ${ratioText}, so half-life = time × ln(2) ÷ ln(${ratioText})`, `${span} × ln(2) ÷ ln(${ratioText})`, half, "min", "half", [
      [`${span} × ln(${ratioText}) ÷ ln(2)`, "That is the other way up. The half-life is the time divided by the number of halvings."],
      [`${span} × ln(2) ÷ ln(${tea} ÷ ${second})`, "It is the gaps above the room that halve, not the temperatures."],
      [`${span} ÷ 2`, "That is only the half-life if the gap exactly halved between the readings."],
    ]),
  ];
  return {
    story: [opening, para`The tea measures ${given(firstQ, degrees(tea))} when it is poured, and ${timeRun(spanQ)} later it measures ${given(secondQ, degrees(second))}. The gap between the tea and the room ${key("halves")} again and again after equal times.`, asideLine],
    question: para`What is the ${asked("half-life")} of that gap, in minutes, to 2 decimal places?`,
    quantities: [roomQ, firstQ, secondQ, spanQ, cup, gap1Q, gap2Q, halfQ],
    asked: halfQ,
    equations: [
      equation("first gap = first temperature − room", ["gap1", "first", "room"], (v) => v.gap1 - v.first + v.room),
      equation("second gap = second temperature − room", ["gap2", "second", "room"], (v) => v.gap2 - v.second + v.room),
      equation("first gap = second gap × 2^(time between ÷ half-life)", ["gap1", "gap2", "span", "half"], (v) => v.gap1 - v.gap2 * 2 ** (v.span / v.half)),
    ],
    relations: relations(
      "second gap = first gap × (½)^(time between ÷ half-life), solved for the half-life",
      ["half-life = time between ÷ 2", "That is only the half-life if the gap exactly halved between the readings."],
      ["second temperature = first temperature × (½)^(time between ÷ half-life)", "It is the gap above the room that halves, not the temperature."],
      ["half-life = (first − second) ÷ time between", "That is a rate of cooling. A half-life is a time."],
    ),
    steps,
    idea: "Tea's gap above the room halves every half-life. Two readings give two gaps; the ratio of the gaps is 2 to the power of the half-lives between, which a logarithm turns into the half-life.",
    hints: ["What halves: the temperature, or the gap above the room?", "Work out the gap above the room at each reading.", "The ratio of the gaps is 2 to the power of the half-lives. Take logs, then divide the time by that number."],
    mistakes: plausibleMistakes(half, [mistake((span * Math.LN2) / Math.log(tea / second), "It is the gaps above the room that halve, not the temperatures.", 2), mistake(span / 2, "That is only the half-life if the gap exactly halved.", 2), mistake((span * Math.log(gap0 / gap2)) / Math.LN2, "That is the other way up. The half-life is the time divided by the number of halvings.", 2)], 2),
    keyWords: ["halves"],
    answer: withinOnePercent(half, "min", 2),
    scene: { groups: [], props: [prop], caption: `${degrees(tea)} cooling to ${degrees(second)}`, people: c.people },
    diagram: { kind: "graph", x: { from: 0, to: Math.ceil(span * 1.5), label: "minutes" }, y: { from: 0, to: Math.ceil(tea * 1.1), label: "°C" }, curves: [curve(half), roomLine], points: [teaStart("first"), { x: span, y: second, label: degrees(second), ref: "second" }] },
  };
}

const halfLife: Generator = {
  id: "high.exponential.half-life",
  level: "high",
  topic: TOPIC,
  title: "Half-life",
  frames: ["medicine", "tracer", "fizz", "pool", "tea"],
  frameWorlds: { tracer: ["hospital", "laboratory", "space-station"], fizz: DECAYS.fizz.worlds ?? [], pool: DECAYS.pool.worlds ?? [] },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    return frame === "tea" ? teaDraft(kit) : decayDraft(kit, frame as Exclude<DecayFrame, "tea">);
  },
};

export const EXPONENTIALS: Generator[] = [growth, halfLife];
