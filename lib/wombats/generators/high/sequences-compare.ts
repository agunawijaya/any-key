import { asked, between, equation, given, mistake, para, quantity, relations } from "../../author";
import { money, shown } from "../../numbers";
import type { Draft, Generator, MakeContext, Paragraph, Prop, Quantity, Step } from "../../types";
import type { WorldId } from "../../worlds";
import { exactAnswer, exactMistakes, plausibleMistakes, reads, worked } from "./linear-simultaneous";
import { cashOf, drawUntil, kitFor, type Cash, type Kit } from "./sequences-kit";

/*
 * Two ways of growing, side by side: one adds the same amount each time (an
 * arithmetic sequence), the other grows by the same share each time (a
 * geometric one). Four frames. Two savings accounts and two colonies ask
 * when the one that grows by a share first overtakes the other, which no
 * formula answers in one go, so the working tries the weeks in turn. Two job
 * offers and two market stalls ask how far apart the totals are after a
 * number of years or days, which needs both sum formulas.
 *
 * Money is held in cents or pence, with the worked steps in dollars or pounds.
 */

const TOPIC = "sequences";

type FrameId = "accounts" | "colonies" | "offers" | "stalls";

/* ---------- The first week in which the share-grower is ahead ---------- */

/** After how many whole periods the amount that grows by a share first beats the one that adds a fixed amount. */
function firstAhead(start: number, step: number, rivalStart: number, rate: number): number {
  let adding = start;
  let growing = rivalStart;
  let periods = 0;
  while (growing <= adding && periods < 10000) {
    adding += step;
    growing *= 1 + rate / 100;
    periods++;
  }
  return periods;
}

const sumAdding = (first: number, step: number, n: number) => (n / 2) * (2 * first + (n - 1) * step);
const sumGrowing = (first: number, ratio: number, n: number) => (first * (ratio ** n - 1)) / (ratio - 1);

/* ---------- When the one that grows by a share overtakes ---------- */

type Setting = {
  prop: Prop["kind"];
  axes: { x: string; y: string };
  /** "year" */
  period: string;
  periods: string;
  rateRange: number[];
  startRange: [number, number];
  stepRange: [number, number];
  /** The second one starts at this share of the first, from the low end to the high end. */
  rivalShare: [number, number];
  intro: (k: Kit, a: Quantity, step: Quantity, rival: Quantity, rate: Quantity) => Paragraph;
  aside: (k: Kit) => { quantity: Quantity; line: Paragraph };
  ask: (k: Kit) => Paragraph;
  title: (rate: number) => string;
  /** The unit amounts are held in, the unit the steps write them in, and how many held units make one step unit. */
  unit: { held: Quantity["unit"]; step: Quantity["unit"]; scale: number };
  keyWords: string[];
  names: { a: string; step: string; rival: string };
  /** What each curve is called on the graph: the owners where the story names them, else first and second. */
  curves: [first: string, second: string];
};

function accountsSetting(k: Kit): Setting {
  const cash: Cash = cashOf(k.ctx);
  const { friend, local } = k.c;
  const text = (q: Quantity) => money(Math.round(q.value), cash.currency, true);
  return {
    prop: "bank-book",
    axes: { x: "year", y: cash.currency === "dollar" ? "dollars" : "pounds" },
    period: "year",
    periods: "years",
    rateRange: [3, 4, 5, 6, 7, 8],
    startRange: [20, 60],
    stepRange: [1, 4],
    rivalShare: [0.35, 0.7],
    intro: (kit, a, step, rival, rate) => para`${kit.at}, ${friend.run} has ${given(a, text(a))} in a savings account and adds ${given(step, text(step))} to it every year. ${local.run} has ${given(rival, text(rival))} in a savings club account that pays ${given(rate, `${rate.value}%`)} interest every year, which stays in the account, and adds nothing else.`,
    aside: () => {
      const q = quantity("years", "years since the club opened", between(k.ctx.rng, 2, 9), "item", "distractor");
      return { quantity: q, line: para`The savings club opened ${given(q, `${q.value} years`)} ago.` };
    },
    ask: () => para`After how many whole ${asked("years")} does ${local.run}'s account first hold more than ${friend.run}'s?`,
    title: (rate) => `${rate}% interest a year`,
    unit: { held: cash.unit, step: cash.major, scale: 100 },
    keyWords: ["every year", "interest"],
    names: { a: "first account at the start", step: "added each year", rival: "second account at the start" },
    curves: [friend.name, local.name],
  };
}

type Habitat = { group: string; noun: string; lead: (k: Kit) => Paragraph };

const COLONIES: Partial<Record<WorldId, Habitat>> = {
  farm: { group: "flock", noun: "sheep", lead: (k) => para`${k.at}, ${k.c.friend.run} is comparing two flocks of sheep.` },
  rainforest: { group: "colony", noun: "tree frogs", lead: (k) => para`${k.at}, ${k.c.friend.run} is comparing two colonies of tree frogs.` },
  harbour: { group: "colony", noun: "seals", lead: (k) => para`${k.at}, ${k.c.friend.run} is comparing two colonies of seals.` },
  market: { group: "town", noun: "people", lead: (k) => para`${k.at}, ${k.c.friend.run} is comparing the populations of two towns.` },
};

const COLONY_WORLDS = Object.keys(COLONIES) as WorldId[];

function coloniesSetting(k: Kit): Setting {
  const habitat = COLONIES[k.ctx.world] ?? COLONIES.farm!;
  const count = (q: Quantity) => given(q, `${shown(q.value)} ${habitat.noun}`);
  return {
    prop: "population-sign",
    axes: { x: "year", y: "number" },
    period: "year",
    periods: "years",
    rateRange: [5, 8, 10, 12, 15],
    startRange: [200, 600],
    stepRange: [10, 40],
    rivalShare: [0.4, 0.8],
    intro: (kit, a, step, rival, rate) =>
      [...habitat.lead(kit), " ", ...para`The first has ${count(a)} and gains ${given(step, `${shown(step.value)} more`)} every year. The second has ${count(rival)} and grows by ${given(rate, `${rate.value}%`)} every year.`],
    aside: () => {
      const q = quantity("road", "distance to the nearest road", between(k.ctx.rng, 2, 40), "km", "distractor");
      return { quantity: q, line: para`The nearest road is ${given(q)} away.` };
    },
    ask: () => para`After how many whole ${asked("years")} does the second ${habitat.group} first have more ${habitat.noun} than the first?`,
    title: (rate) => `Growing ${rate}% a year`,
    unit: { held: "item", step: "item", scale: 1 },
    keyWords: ["every year", "grows by"],
    names: { a: "first group at the start", step: "gained each year", rival: "second group at the start" },
    curves: ["first", "second"],
  };
}

function overtakeDraft(k: Kit, frame: "accounts" | "colonies"): Draft {
  const setting = frame === "accounts" ? accountsSetting(k) : coloniesSetting(k);
  const { rng } = k.ctx;
  const scale = setting.unit.scale;
  const { start, step, rival, rate, weeks } = drawUntil(
    () => {
      const start = between(rng, setting.startRange[0], setting.startRange[1]) * (frame === "accounts" ? 100 : 1);
      const step = between(rng, setting.stepRange[0], setting.stepRange[1]) * (frame === "accounts" ? 100 : 1);
      const rival = Math.round((start * (setting.rivalShare[0] + (setting.rivalShare[1] - setting.rivalShare[0]) * rng.float())) / 10) * 10;
      const rate = rng.pick(setting.rateRange);
      return { start, step, rival, rate, weeks: firstAhead(start, step, rival, rate) };
    },
    (x) => {
      if (x.weeks < 5 || x.weeks > 40) return false;
      // The two amounts sit close at the crossing by nature; a whole unit of room on each side keeps the printed figures unambiguous.
      const gapBefore = Math.abs(x.rival * (1 + x.rate / 100) ** (x.weeks - 1) - (x.start + x.step * (x.weeks - 1)));
      const gapAfter = Math.abs(x.rival * (1 + x.rate / 100) ** x.weeks - (x.start + x.step * x.weeks));
      return gapBefore >= 1 && gapAfter >= 1;
    },
  );
  const ratio = 1 + rate / 100;
  const aBefore = start + step * (weeks - 1);
  const bBefore = rival * ratio ** (weeks - 1);
  const aNow = start + step * weeks;
  const bNow = rival * ratio ** weeks;
  const aQ = quantity("sa", setting.names.a, start * scale, setting.unit.held);
  const stepQ = quantity("d", setting.names.step, step * scale, setting.unit.held);
  const rivalQ = quantity("sb", setting.names.rival, rival * scale, setting.unit.held);
  const rateQ = quantity("rate", "growth each time", rate, "percent");
  const extra = setting.aside(k);
  const aNowQ = quantity("anow", "first amount when the second passes it", aNow * scale, setting.unit.held, "between");
  const bNowQ = quantity("bnow", "second amount when it passes", bNow * scale, setting.unit.held, "between");
  const placeQ = quantity("place", `whole ${setting.periods} needed`, weeks, "item", "asked");
  const unit = setting.unit.step;
  const p = setting.period;
  const steps: Step[] = [
    worked(`Try ${weeks} ${setting.periods}, trying the ${setting.periods} in turn until the second one is ahead. The first one adds ${reads(step)} every ${p}, so it has the start plus ${weeks} lots of that.`, "first after n = start + n × amount added", `${reads(start)} + ${reads(step)} × ${weeks}`, aNow, unit, "anow", [
      [`${reads(start)} × ${weeks}`, `Only the amount added is repeated ${weeks} times; the start is counted once.`],
      [`${reads(start)} + ${weeks}`, `Every ${p} adds ${reads(step)}, not 1.`],
    ]),
    worked(`The second one is multiplied by ${reads(ratio)} every ${p}, so after ${weeks} ${setting.periods} it has its start times that to the power ${weeks}.`, "second after n = start × (1 + rate)^n", `${reads(rival)} × ${reads(ratio)}^${weeks}`, bNow, unit, "bnow", [
      [`${reads(rival)} × ${reads(ratio)} × ${weeks}`, "Growth by a share is repeated multiplying, which is a power."],
      [`${reads(rival)} + ${reads(rival)} × ${rate}% × ${weeks}`, "That adds the same amount every time. A share of a bigger amount is more each time."],
      [`${reads(rival)} × ${rate}^${weeks}`, "The ratio is 1 plus the rate as a decimal, not the percentage itself."],
    ]),
    worked(
      `After ${weeks - 1} ${setting.periods} the first had ${reads(aBefore)} and the second only ${reads(bBefore)}, so the second was still behind. After ${weeks} ${setting.periods} it has ${reads(bNow)} against ${reads(aNow)}: it is ahead for the first time.`,
      `${p} ${weeks - 1} to ${p} ${weeks}`,
      `${weeks - 1} + 1`,
      weeks,
      "item",
      "place",
      [
        [`${weeks - 1}`, `After that long the second one is still behind.`],
        [`${weeks} + 1`, `The second one is already ahead after ${weeks} ${setting.periods}.`],
      ],
    ),
  ];
  // Slips: stopping a period early, a period late, and comparing what each adds in one period instead of what each has.
  const gainsMore = (() => {
    let at = 0;
    let growing = rival;
    while (growing * (rate / 100) <= step && at < 10000) {
      growing *= ratio;
      at++;
    }
    return at + 1;
  })();
  const mistakes = exactMistakes(weeks, [
    mistake(weeks - 1, `After that long the second one is still behind, ${reads(bBefore)} against ${reads(aBefore)}.`, 2),
    mistake(weeks + 1, `That is one ${p} late: the second one is already ahead the ${p} before.`, 2),
    mistake(gainsMore, `That is when the second one gains more in one ${p} than the first. It still has to catch up the gap.`, 2),
  ]);
  const top = Math.max(start + step * (weeks + 3), rival * ratio ** (weeks + 3));
  return {
    story: [setting.intro(k, aQ, stepQ, rivalQ, rateQ), extra.line],
    question: setting.ask(k),
    quantities: [aQ, stepQ, rivalQ, rateQ, extra.quantity, aNowQ, bNowQ, placeQ],
    asked: placeQ,
    equations: [
      equation(`first amount = start + amount added × ${p}s`, ["anow", "sa", "d", "place"], (x) => x.anow - (x.sa + x.d * x.place)),
      equation(`second amount = start × (1 + rate)^${p}s`, ["bnow", "sb", "rate", "place"], (x) => x.bnow - x.sb * (1 + x.rate / 100) ** x.place),
      equation(`the first ${p} in which the second is ahead`, ["place", "sa", "d", "sb", "rate"], (x) => x.place - firstAhead(x.sa, x.d, x.sb, x.rate)),
    ],
    relations: relations(
      `first: start + amount added × n, second: start × (1 + rate)^n, tried ${p} by ${p} until the second is bigger`,
      ["start + amount added × n = start × rate × n", "Both amounts grow, so they are compared at the same time, not set equal to a formula that mixes them up."],
      ["the second is ahead once its share of growth is bigger than the amount the first adds", "That compares what each gains in one period. The second still has to make up the gap it started with."],
      ["the second is ahead when its start × rate is bigger than the first's start", "The two amounts have to be compared as they stand at the same time."],
    ),
    steps,
    idea: `One amount grows by the same ${setting.axes.y === "number" ? "number" : "sum"} each ${p}, the other by the same share. The share-grower starts behind and speeds up; no single formula says when it passes, so work out both ${p} by ${p} until it does.`,
    hints: [`What does each one have after 1 ${p}, after 2 ${setting.periods}?`, `The second one gains more each ${p}, because the share is of a bigger amount. Will it overtake?`, `Keep going ${p} by ${p}, or jump ahead and check, until the second is bigger.`],
    mistakes,
    keyWords: setting.keyWords,
    answer: exactAnswer(weeks, "item", "whole"),
    scene: { groups: [], props: [{ kind: setting.prop } as Prop], caption: setting.title(rate), people: k.c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: weeks + 3, label: setting.axes.x },
      y: { from: 0, to: Math.ceil(top * 1.1), label: setting.axes.y },
      curves: [
        { expr: `${reads(start)} + ${reads(step)} × x`, label: setting.curves[0], ref: "sa" },
        { expr: `${reads(rival)} × ${reads(ratio)}^x`, label: setting.curves[1], ref: "sb" },
      ],
      points: [{ x: weeks, y: bNow, label: "?", ref: "place" }],
    },
  };
}

/* ---------- How far apart the totals are ---------- */

function offersDraft(k: Kit): Draft {
  const cash = cashOf(k.ctx);
  const { friend } = k.c;
  const { rng } = k.ctx;
  const { pay, raise, rate, years } = drawUntil(
    () => {
      const pay = between(rng, 26, 44) * 1000;
      const rate = rng.pick([3, 4, 5, 6]);
      // The fixed raise is a good share of what the percentage raise gives in the first year, so the two stay close at first.
      const raise = Math.round((pay * (rate / 100) * (0.35 + 0.4 * rng.float())) / 100) * 100;
      return { pay, raise, rate, years: between(rng, 6, 12) };
    },
    (x) => x.raise >= 300,
  );
  const ratio = 1 + rate / 100;
  const totalA = sumAdding(pay, raise, years);
  const totalB = sumGrowing(pay, ratio, years);
  const gap = Math.round(totalB - totalA);
  const text = (q: Quantity) => money(Math.round(q.value), cash.currency, true);
  const payQ = quantity("pay", "pay in the first year", pay * 100, cash.unit);
  const raiseQ = quantity("raise", "fixed raise each year", raise * 100, cash.unit);
  const rateQ = quantity("rate", "yearly raise as a share", rate, "percent");
  const nQ = quantity("n", "years", years, "item");
  const apart = quantity("apart", "distance between the firms", between(rng, 5, 30), "km", "distractor");
  const totalAQ = quantity("totala", "total pay from Firm A", Math.round(totalA * 100), cash.unit, "between");
  const totalBQ = quantity("totalb", "total pay from Firm B", Math.round(totalB * 100), cash.unit, "between");
  const gapQ = quantity("gap", "how much more Firm B pays in total", gap * 100, cash.unit, "asked");
  const a = reads(totalA);
  const b = reads(totalB);
  const r = reads(ratio);
  const steps: Step[] = [
    worked(`Firm A's pay goes up by the same amount each year, so its ${years} years of pay add up like an arithmetic sequence: n ÷ 2 × (2 × first + (n − 1) × raise).`, "total A = n ÷ 2 × (2 × first + (n − 1) × raise)", `${years} ÷ 2 × (2 × ${reads(pay)} + (${years} − 1) × ${reads(raise)})`, totalA, cash.major, "totala", [
      [`${years} × (${reads(pay)} + ${reads(raise)})`, "That adds the raise only once, and the pay changes every year."],
      [`${years} ÷ 2 × (2 × ${reads(pay)} + ${years} × ${reads(raise)})`, "The last year has had only n − 1 raises."],
    ]),
    worked(`Firm B's pay is multiplied by ${r} each year, so its ${years} years of pay add up like a geometric sequence: first × (ratio^n − 1) ÷ (ratio − 1).`, "total B = first × (ratio^n − 1) ÷ (ratio − 1)", `${reads(pay)} × (${r}^${years} − 1) ÷ (${r} − 1)`, totalB, cash.major, "totalb", [
      [`${reads(pay)} × ${r}^${years}`, "That is one year's pay, the last, and not the total of all the years."],
      [`${reads(pay)} × (${r}^${years} − 1) ÷ ${r}`, `The divisor is the ratio less 1, which is ${reads(ratio - 1)}.`],
    ]),
    worked(`Subtract to see how much more Firm B pays.`, "gap = total B − total A", `${b} − ${a}`, totalB - totalA, cash.major, "gap", [[`${a} − ${b}`, "Firm B pays more, so its total goes first."]]),
  ];
  const lastB = pay * ratio ** (years - 1);
  const lastA = pay + raise * (years - 1);
  const mistakes = plausibleMistakes(
    gap * 100,
    [
      mistake(Math.round((lastB - lastA) * 100), "That compares the last year's pay only, not the totals over all the years.", 2),
      mistake(Math.round(((pay * ratio ** years) / (ratio - 1) - totalA) * 100), "The 1 must be taken off the power before dividing.", 1),
      mistake(Math.round((totalB - (years / 2) * (2 * pay + years * raise)) * 100), "Firm A's last year has had only n − 1 raises.", 0),
      mistake(Math.round((sumAdding(pay, (pay * rate) / 100, years) - totalA) * 100), "A percentage raise is not the same sum every year: it is a share of a pay that keeps growing.", 1),
    ],
    undefined,
    0.03,
  );
  return {
    story: [para`${k.at}, ${friend.run} is offered a job by two firms. Both pay ${given(payQ, text(payQ))} in the first year. Firm A then adds ${given(raiseQ, text(raiseQ))} to the pay every year. Firm B raises the pay by ${given(rateQ, `${rate}%`)} every year, on the pay of the year before.`, para`The two firms are ${given(apart)} apart.`],
    question: para`How much ${asked("more")} would Firm B pay in total over the first ${given(nQ, `${years} years`)}, to the nearest ${cash.currency}?`,
    quantities: [payQ, raiseQ, rateQ, nQ, apart, totalAQ, totalBQ, gapQ],
    asked: gapQ,
    equations: [
      equation("total A = n ÷ 2 × (2 × first + (n − 1) × raise)", ["totala", "n", "pay", "raise"], (x) => x.totala - (x.n / 2) * (2 * x.pay + (x.n - 1) * x.raise)),
      equation("total B × (ratio − 1) = first × (ratio^n − 1)", ["totalb", "pay", "rate", "n"], (x) => x.totalb * (x.rate / 100) - x.pay * ((1 + x.rate / 100) ** x.n - 1)),
      equation("gap = total B − total A", ["gap", "totalb", "totala"], (x) => x.gap - (x.totalb - x.totala)),
    ],
    relations: relations(
      "gap = first × (ratio^n − 1) ÷ (ratio − 1) − n ÷ 2 × (2 × first + (n − 1) × raise)",
      ["gap = last year's pay at B − last year's pay at A", "The question is about the total over all the years, not the last year alone."],
      ["gap = first × ratio^n − (first + n × raise)", "Each of those is one year's pay, not the total of all the years."],
      ["gap = rate × n × first − raise × n", "A share of a growing pay is not the same share every year, so the raises do not repeat."],
    ),
    steps,
    idea: "Total up each offer with its own sum formula: the arithmetic one for the fixed raise, the geometric one for the percentage raise. Then subtract.",
    hints: ["Which offer's pay is an arithmetic sequence, and which a geometric one?", "Each has its own formula for adding up the first n years.", "Work out both totals, then take the difference."],
    mistakes,
    keyWords: ["every year", "raises"],
    answer: { kind: "number", value: gap * 100, unit: cash.unit, form: "money", tolerance: { kind: "relative", share: 0.01 }, units: [] },
    scene: { groups: [], props: [{ kind: "coins" } as Prop], caption: `${rate}% a year against ${text(raiseQ)} a year`, people: k.c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: years, label: "year" },
      y: { from: 0, to: Math.ceil(Math.max(lastA, lastB) * 1.2), label: cash.currency === "dollar" ? "dollars" : "pounds" },
      curves: [
        { expr: `${reads(pay)} + ${reads(raise)} × (x − 1)`, label: "Firm A", ref: "raise" },
        { expr: `${reads(pay)} × ${r}^(x − 1)`, label: "Firm B", ref: "rate" },
      ],
      // Firm B's raise is the bigger from the second year on, so B's curve is the upper one and the gap between them is what B pays extra.
      shade: { from: 1, to: years, curve: 1, down: 0, label: "extra Firm B pays = ?", ref: "gap" },
      segments: [{ from: [years, 0], to: [years, Math.max(lastA, lastB)], label: `year ${years}`, dashed: true }],
      points: [{ x: 1, y: pay, label: text(payQ), ref: "pay" }],
    },
  };
}

function stallsDraft(k: Kit): Draft {
  const { friend } = k.c;
  const { rng } = k.ctx;
  const { a0, d, b0, times, n } = drawUntil(
    () => ({ a0: between(rng, 10, 30), d: between(rng, 3, 12), b0: between(rng, 2, 6), times: rng.pick([2, 3]), n: between(rng, 4, 6) }),
    (x) => {
      const totalA = sumAdding(x.a0, x.d, x.n);
      const totalB = sumGrowing(x.b0, x.times, x.n);
      return Math.abs(totalA - totalB) >= 0.05 * Math.max(totalA, totalB) && totalA < 5000 && totalB < 5000;
    },
  );
  const totalA = sumAdding(a0, d, n);
  const totalB = sumGrowing(b0, times, n);
  const gap = Math.abs(totalA - totalB);
  const bigger = totalA > totalB ? "A" : "B";
  const a0Q = quantity("a0", "jars Stall A sold on day 1", a0, "item");
  const dQ = quantity("d", "extra jars Stall A sells each day", d, "item");
  const b0Q = quantity("b0", "jars Stall B sold on day 1", b0, "item");
  const timesQ = quantity("times", "how many times as many Stall B sells each day", times, "item");
  const nQ = quantity("n", "days", n, "item");
  const mass = quantity("mass", "mass of a jar", between(rng, 2, 8) * 50, "g", "distractor");
  const totalAQ = quantity("totala", "jars Stall A sells in total", totalA, "item", "between");
  const totalBQ = quantity("totalb", "jars Stall B sells in total", totalB, "item", "between");
  const gapQ = quantity("gap", "difference between the totals", gap, "item", "asked");
  const high = bigger === "A" ? totalA : totalB;
  const low = bigger === "A" ? totalB : totalA;
  const steps: Step[] = [
    worked(`Stall A sells ${d} more each day, so its ${n} days add up like an arithmetic sequence: n ÷ 2 × (2 × first + (n − 1) × extra).`, "total A = n ÷ 2 × (2 × first + (n − 1) × extra)", `${n} ÷ 2 × (2 × ${a0} + (${n} − 1) × ${d})`, totalA, "item", "totala", [
      [`${n} × (${a0} + ${d})`, "The extra is added once for each day after the first, not once altogether."],
      [`${n} ÷ 2 × (2 × ${a0} + ${n} × ${d})`, "The last day has had only n − 1 lots of the extra."],
    ]),
    worked(`Stall B sells ${times === 2 ? "twice" : "three times"} as many each day, so its ${n} days add up like a geometric sequence: first × (ratio^n − 1) ÷ (ratio − 1).`, "total B = first × (ratio^n − 1) ÷ (ratio − 1)", `${b0} × (${times}^${n} − 1) ÷ (${times} − 1)`, totalB, "item", "totalb", [
      [`${b0} × ${times}^${n}`, "That is the last day's sales alone, not the total of all the days."],
      [`${b0} × (${times}^${n} − 1) ÷ ${times}`, `The divisor is the ratio less 1, which is ${times - 1}.`],
    ]),
    worked(`Subtract the smaller total from the bigger.`, "difference = bigger total − smaller total", `${reads(high)} − ${reads(low)}`, gap, "item", "gap", [[`${reads(high)} + ${reads(low)}`, "The difference is found by subtracting, not adding."]]),
  ];
  const lastA = a0 + d * (n - 1);
  const lastB = b0 * times ** (n - 1);
  const mistakes = exactMistakes(gap, [
    mistake(Math.abs(lastA - lastB), "That compares only the last day's sales, not the totals over all the days.", 2),
    mistake(Math.abs(totalA - (b0 * times ** n) / (times - 1)), "The 1 must be taken off the power before dividing.", 1),
    mistake(Math.abs((n / 2) * (2 * a0 + n * d) - totalB), "Stall A's last day has had only n − 1 lots of the extra.", 0),
  ]);
  return {
    story: [para`${k.at}, ${friend.run} is watching two stalls that sell jars of jam. Stall A sold ${given(a0Q, `${a0} jars`)} on the first day, and sells ${given(dQ, `${d} more`)} each day than the day before. Stall B sold ${given(b0Q, `${b0} jars`)} on the first day, and each day sells ${given(timesQ, times === 2 ? "twice" : "three times")} as many as the day before.`, para`Each jar weighs ${given(mass, `${mass.value} g`)}.`],
    question: para`By how many ${asked("jars")} do the totals of the two stalls differ after ${given(nQ, `${n} days`)}?`,
    quantities: [a0Q, dQ, b0Q, timesQ, nQ, mass, totalAQ, totalBQ, gapQ],
    asked: gapQ,
    equations: [
      equation("total A = n ÷ 2 × (2 × first + (n − 1) × extra)", ["totala", "n", "a0", "d"], (x) => x.totala - (x.n / 2) * (2 * x.a0 + (x.n - 1) * x.d)),
      equation("total B × (ratio − 1) = first × (ratio^n − 1)", ["totalb", "b0", "times", "n"], (x) => x.totalb * (x.times - 1) - x.b0 * (x.times ** x.n - 1)),
      equation("difference = the bigger total − the smaller", ["gap", "totala", "totalb"], (x) => x.gap - Math.abs(x.totala - x.totalb)),
    ],
    relations: relations(
      "difference = |n ÷ 2 × (2 × first + (n − 1) × extra) − first × (ratio^n − 1) ÷ (ratio − 1)|",
      ["difference = |last day's sales at A − last day's sales at B|", "The question is about the totals over all the days, not the last day alone."],
      ["difference = |first A × n + extra − first B × ratio^n|", "Neither total is that simple: A's extra repeats each day, and B's sales are all added up, not just the last."],
      ["difference = |extra × n − ratio × n|", "Each stall's total needs its own sum formula."],
    ),
    steps,
    idea: "Total up each stall with its own sum formula: the arithmetic one for the fixed extra, the geometric one for multiplying each day. Then take the difference.",
    hints: ["Which stall's daily sales are an arithmetic sequence, and which a geometric one?", "Each has its own formula for adding up the first n terms.", "Work out both totals, then subtract the smaller from the bigger."],
    mistakes,
    keyWords: ["each day", "more"],
    answer: exactAnswer(gap, "item", "whole"),
    scene: { groups: [], props: [{ kind: "calendar" } as Prop], caption: `${n} days of sales`, people: k.c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: n, label: "day" },
      y: { from: 0, to: Math.ceil(Math.max(lastA, lastB) * 1.2), label: "jars" },
      curves: [
        { expr: `${a0} + ${d} × (x − 1)`, label: "Stall A", ref: "d" },
        { expr: `${b0} × ${times}^(x − 1)`, label: "Stall B", ref: "times" },
      ],
      segments: [{ from: [n, 0], to: [n, Math.max(lastA, lastB)], label: `day ${n}: totals differ by ?`, ref: "gap", dashed: true }],
      points: [{ x: 1, y: a0, label: String(a0), ref: "a0" }, { x: 1, y: b0, label: String(b0), ref: "b0" }],
    },
  };
}

/* ---------- The generator ---------- */

const FRAMES: FrameId[] = ["accounts", "colonies", "offers", "stalls"];

function draftFor(ctx: MakeContext, frame: FrameId): Draft {
  const k = kitFor(ctx);
  switch (frame) {
    case "accounts":
    case "colonies":
      return overtakeDraft(k, frame);
    case "offers":
      return offersDraft(k);
    case "stalls":
      return stallsDraft(k);
  }
}

export const compare: Generator = {
  id: "high.sequences.compare",
  level: "high",
  topic: TOPIC,
  title: "Adding against multiplying",
  frames: FRAMES,
  frameWorlds: { colonies: COLONY_WORLDS },
  make: (ctx, frame) => draftFor(ctx, frame as FrameId),
};
