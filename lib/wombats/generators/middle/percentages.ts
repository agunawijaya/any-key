import { withAside } from "../../asides";
import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step, things, type Cast } from "../../author";
import { clean, money, shown } from "../../numbers";
import type { Answer, AnswerForm, Draft, Generator, MakeContext, Prop, PropKind, Quantity } from "../../types";
import type { UnitId } from "../../units";
import { capitalise, article } from "../../words";
import { worldOf } from "../../worlds";
import { sensibleMistakes } from "./sensible-mistakes";

/*
 * Fractions, decimals and percentages: sale prices and the price before the
 * sale, how much something grew or shrank, simple interest, mixtures, and a
 * part of a whole told as a fraction, a decimal or a count. Money is held in
 * cents (or pence); the worked steps are written in whole dollars (or
 * pounds) so the arithmetic on the page is the arithmetic a person would do.
 */

const TOPIC = "fractions-decimals-percentages";

/* ---------- Shared pieces ---------- */

const centsOf = (ctx: MakeContext): UnitId => (ctx.currency === "pound" ? "penny" : "cent");
const wholesOf = (ctx: MakeContext): UnitId => (ctx.currency === "pound" ? "pound" : "dollar");

/** A price as the story states it: "$24" for whole amounts, "$18.40" otherwise. */
const priceRun = (ctx: MakeContext, q: Quantity) => given(q, money(q.value, ctx.currency, true));

const toWhole = (cents: number) => clean(cents / 100);

const exactNumber = (value: number, unit: UnitId, form: AnswerForm, units: UnitId[] = [unit]): Answer => ({ kind: "number", value, unit, form, tolerance: { kind: "exact" }, units });

const thingScene = (c: Cast, caption: string, props: Prop[]) => ({
  groups: [{ object: c.thing.id, label: c.thing.name, count: 1, arrangement: "loose" as const }],
  props,
  caption,
  people: c.people,
});

const propOf = (kind: PropKind, label?: string): Prop[] => [{ kind, label }];

/* ---------- A percent more or less ---------- */

const RISES = new Set(["price-rise", "service-charge"]);

const newAmount: Generator = {
  id: "middle.percent.new-amount",
  level: "middle",
  topic: TOPIC,
  title: "A percent more or less",
  frames: ["sale", "clearance", "price-rise", "service-charge", "members-day"],
  make(ctx, frame) {
    const cents = centsOf(ctx);
    const whole = wholesOf(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const direction = RISES.has(frame) ? 1 : -1;
    const dollars = between(ctx.rng, 8, 150);
    const percent = 5 * between(ctx.rng, 1, 12);
    const changeCents = dollars * percent;
    const newCents = dollars * 100 + direction * changeCents;
    const before = quantity("before", "the price to start with", dollars * 100, cents);
    const rate = quantity("rate", direction > 0 ? "the percent added" : "the percent taken off", percent, "percent");
    const change = quantity("change", direction > 0 ? "the amount added" : "the amount taken off", changeCents, cents, "between");
    const after = quantity("after", "the new price", newCents, cents, "asked");
    const a = article(c.thing.name);
    const tell = {
      sale: () => [
        para`${c.friend.run} has been saving up for ${a} that costs ${priceRun(ctx, before)} ${w.at}.`,
        para`This week there is a sale: ${given(rate)} ${key("off")} everything.`,
      ],
      clearance: () => [
        para`The last ${c.thing.name} ${w.at} is dusty, and its tag says ${priceRun(ctx, before)}.`,
        para`${c.local.name}, ${c.local.role}, takes ${given(rate)} ${key("off")} the price to clear the shelf.`,
      ],
      "price-rise": () => [
        para`${capitalise(a)} used to cost ${priceRun(ctx, before)} ${w.at}.`,
        para`${c.local.name}, ${c.local.role}, has ${key("put the price up")} by ${given(rate)}.`,
      ],
      "service-charge": () => [
        para`${c.friend.run} and you share lunch ${w.at}, and the food comes to ${priceRun(ctx, before)}.`,
        para`The bill ${key("adds")} a service charge of ${given(rate)}.`,
      ],
      "members-day": () => [
        para`On members' day, ${c.local.name}, ${c.local.role}, gives ${given(rate)} ${key("off")} to anyone who waves a club card.`,
        para`${c.friend.run} waves one at ${a} marked ${priceRun(ctx, before)}.`,
      ],
    }[frame as "sale"];
    const question = {
      sale: para`What is the ${asked("sale price")} of ${a}?`,
      clearance: para`What does the ${c.thing.name} cost ${asked("now")}?`,
      "price-rise": para`What is the ${asked("new price")}?`,
      "service-charge": para`What is the ${asked("total bill")}?`,
      "members-day": para`How much does ${c.friend.run} ${asked("pay")}?`,
    }[frame as "sale"];
    const told = withAside(ctx, [before, rate, change, after], tell());
    const sign = direction > 0 ? "+" : "−";
    const changeWhole = toWhole(changeCents);
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: after,
      equations: [
        equation("amount changed = price × percent ÷ 100", ["change", "before", "rate"], (v) => v.change - (v.before * v.rate) / 100),
        equation(direction > 0 ? "new price = price + amount added" : "new price = price − amount taken off", ["after", "before", "change"], (v) => v.after - (v.before + direction * v.change)),
      ],
      relations: relations(
        direction > 0 ? "new price = price + the percent of the price" : "new price = price − the percent of the price",
        ["new price = price ± the percent as a plain number", "A percent is a share of the price, not an amount of money to add or take off."],
        ["new price = the percent of the price", "That is only the part that changes, not the new price."],
        [direction > 0 ? "new price = price − the percent of the price" : "new price = price + the percent of the price", "Check the story: does the price go up or down?"],
      ),
      steps: [
        step(`Find ${percent}% of the starting price.`, `${percent}% × ${shown(dollars)}`, changeWhole, whole, "change"),
        step(direction > 0 ? "Add that to the starting price." : "Take that off the starting price.", `${shown(dollars)} ${sign} ${shown(changeWhole)}`, toWhole(newCents), whole, "after"),
      ],
      idea: "A percent is a share of the starting amount: find that share first, then add it on or take it off.",
      hints: ["What is the percent worth, as a share of the starting price?", "Does the price end up higher or lower than it began? Then add or take away that share."],
      mistakes: sensibleMistakes(newCents, [
        mistake(changeCents, `That is the amount ${direction > 0 ? "added" : "taken off"}. The question wants the new price, so use it on the starting price.`, 1),
        mistake(clean(newCents * (1 + (direction * percent) / 100)), "That takes the percent of a price that has already changed. Use the starting price, once.", 1),
        mistake(dollars * 100 - direction * changeCents, direction > 0 ? "That takes the amount off, but this price goes up." : "That adds it on, but this price goes down.", 1),
        ...(dollars * 100 + direction * percent * 100 > 0
          ? [mistake(dollars * 100 + direction * percent * 100, "That treats the percent as an amount of money. A percent is a share of the price.", 0)]
          : []),
      ]),
      keyWords: ["off", "put the price up", "adds", "now", "pay"],
      answer: exactNumber(newCents, cents, "money"),
      scene: thingScene(
        c,
        `${percent}% ${direction > 0 ? "on" : "off"}`,
        {
          sale: propOf("sale-sign", `${percent}% off`),
          clearance: propOf("price-tag", money(dollars * 100, ctx.currency, true)),
          "price-rise": propOf("price-tag", money(dollars * 100, ctx.currency, true)),
          "service-charge": propOf("receipt", money(dollars * 100, ctx.currency, true)),
          "members-day": propOf("sale-sign", `${percent}% off`),
        }[frame as "sale"],
      ),
      diagram: { kind: "percent", whole: dollars, percent, label: direction > 0 ? "price, then up" : "price, then off", result: "?" },
    } satisfies Draft;
  },
};

/* ---------- Back to the price before the sale ---------- */

const ORIGINAL_OFFS = [10, 15, 20, 25, 30, 40, 50];

const originalPrice: Generator = {
  id: "middle.percent.original-price",
  level: "middle",
  topic: TOPIC,
  title: "The price before the sale",
  frames: ["receipt", "bargain", "end-of-season", "haggle", "torn-tag"],
  make(ctx, frame) {
    const cents = centsOf(ctx);
    const whole = wholesOf(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const dollars = between(ctx.rng, 20, 200);
    const off = ctx.rng.pick(ORIGINAL_OFFS);
    const paidShare = 100 - off;
    const saleCents = dollars * paidShare;
    const sale = quantity("sale", "the sale price", saleCents, cents);
    const rate = quantity("rate", "the percent taken off", off, "percent");
    const paid = quantity("paid", "the percent still paid", paidShare, "percent", "between");
    const original = quantity("original", "the price before the sale", dollars * 100, cents, "asked");
    const a = article(c.thing.name);
    const tell = {
      receipt: () => [
        para`${c.friend.run} paid ${priceRun(ctx, sale)} for ${a} ${w.at}.`,
        para`The receipt says ${given(rate)} was taken ${key("off")} the label price.`,
      ],
      bargain: () => [
        para`${c.local.name}, ${c.local.role}, sold ${a} to ${c.friend.run} for ${priceRun(ctx, sale)}.`,
        para`That was ${given(rate)} ${key("less")} than the price on the label.`,
      ],
      "end-of-season": () => [
        para`At the end-of-season sale ${w.at}, every price was ${key("reduced")} by ${given(rate)}.`,
        para`${c.friend.run} took ${a} home for ${priceRun(ctx, sale)}.`,
      ],
      haggle: () => [
        para`${c.friend.run} haggled over ${a} at a stall ${w.at}.`,
        para`After ${given(rate)} was ${key("knocked off")}, the price came to ${priceRun(ctx, sale)}.`,
      ],
      "torn-tag": () => [
        para`The tag on ${a} is torn, but you can read that it is on sale at ${given(rate)} ${key("off")}.`,
        para`${c.friend.run} paid ${priceRun(ctx, sale)} at the till.`,
      ],
    }[frame as "receipt"];
    const question = {
      receipt: para`What was the ${asked("label price")}?`,
      bargain: para`What was the ${asked("price on the label")}?`,
      "end-of-season": para`What did it cost ${asked("before the sale")}?`,
      haggle: para`What was the ${asked("starting price")}?`,
      "torn-tag": para`What was the ${asked("original price")} on the tag?`,
    }[frame as "receipt"];
    const told = withAside(ctx, [sale, rate, paid, original], tell());
    const saleWhole = toWhole(saleCents);
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: original,
      equations: [
        equation("percent still paid = 100% − percent off", ["paid", "rate"], (v) => v.paid - (100 - v.rate)),
        equation("sale price = original price × percent still paid ÷ 100", ["sale", "original", "paid"], (v) => v.sale * 100 - v.original * v.paid),
      ],
      relations: relations(
        "sale price = original price × (100 − percent off)%",
        ["original price = sale price + the percent off of the sale price", "The percent off is a share of the original price, which is bigger than the sale price."],
        ["original price = sale price × (100 − percent off)%", "That would take the percent off a price that is already reduced."],
        ["original price = sale price + the percent off as a number", "A percent is a share, not an amount to add."],
      ),
      steps: [
        step(`If ${off}% comes off, ${paidShare}% is still paid.`, `100 − ${off}`, paidShare, "percent", "paid"),
        step(`${saleWhole} is ${paidShare}% of the original, so divide by ${paidShare}%.`, `${shown(saleWhole)} ÷ ${paidShare}%`, dollars, whole, "original"),
      ],
      idea: "The sale price is what is left after the discount, a percent of the original. Divide it by that percent to get back to the whole.",
      hints: ["What percent of the original price was actually paid?", "The sale price stands for that percent. What would 100% of it be?"],
      mistakes: sensibleMistakes(dollars * 100, [
        mistake(clean(saleCents * (1 + off / 100)), `That adds ${off}% of the sale price. The discount was ${off}% of the original, a bigger amount.`, 1),
        mistake(saleCents + off * 100, "That treats the percent as an amount of money. A percent is a share of the price.", 1),
        mistake(clean((saleCents * 100) / off), `That divides by the ${off}% taken off. The sale price is the ${paidShare}% left.`, 1),
      ]),
      keyWords: ["off", "less", "reduced", "knocked off"],
      answer: exactNumber(dollars * 100, cents, "money"),
      scene: thingScene(
        c,
        `${off}% off, now ${money(saleCents, ctx.currency, true)}`,
        {
          receipt: propOf("receipt", money(saleCents, ctx.currency, true)),
          bargain: propOf("price-tag", money(saleCents, ctx.currency, true)),
          "end-of-season": propOf("sale-sign", `${off}% off`),
          haggle: propOf("coins", money(saleCents, ctx.currency, true)),
          "torn-tag": propOf("price-tag", `${off}% off`),
        }[frame as "receipt"],
      ),
      diagram: {
        kind: "bar",
        parts: [
          { value: paidShare, label: `${paidShare}% paid`, ref: "paid" },
          { value: off, label: `${off}% off`, ref: "rate" },
        ],
        whole: { value: 100, label: "original price = ?", ref: "original" },
        unknown: "whole",
      },
    } satisfies Draft;
  },
};

/* ---------- By what percent ---------- */

type Measure = "money" | "count" | "cm";

const CHANGE_FRAMES: Record<string, { up: boolean; measure: Measure }> = {
  ticket: { up: true, measure: "money" },
  "sale-tag": { up: false, measure: "money" },
  colony: { up: true, measure: "count" },
  crowd: { up: false, measure: "count" },
  sunflower: { up: true, measure: "cm" },
};

const percentChange: Generator = {
  id: "middle.percent.percent-change",
  level: "middle",
  topic: TOPIC,
  title: "By what percent",
  frames: Object.keys(CHANGE_FRAMES),
  make(ctx, frame) {
    const { up, measure } = CHANGE_FRAMES[frame];
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const cents = centsOf(ctx);
    const unit: UnitId = measure === "money" ? cents : measure === "cm" ? "cm" : "item";
    const stepUnit: UnitId = measure === "money" ? wholesOf(ctx) : unit;
    const scale = measure === "money" ? 100 : 1;
    const start = 20 * (measure === "count" ? between(ctx.rng, 2, 20) : between(ctx.rng, 1, measure === "cm" ? 8 : 10));
    const percent = 5 * between(ctx.rng, 1, up ? 12 : 10);
    const moved = (start * percent) / 100;
    const end = up ? start + moved : start - moved;
    const before = quantity("before", "the starting amount", start * scale, unit);
    const after = quantity("after", "the amount afterwards", end * scale, unit);
    const change = quantity("change", up ? "the increase" : "the decrease", moved * scale, unit, "between");
    const result = quantity("percent", up ? "the percentage increase" : "the percentage decrease", percent, "percent", "asked");
    const show = (q: Quantity) => (measure === "money" ? priceRun(ctx, q) : measure === "count" ? given(q, things(q.value, c.thing).join("")) : given(q));
    const tell = {
      ticket: () => [para`A ticket to ${w.places[0]} ${key("used to cost")} ${show(before)}.`, para`Now it costs ${show(after)}.`],
      "sale-tag": () => [para`${c.friend.run} saw ${article(c.thing.name)} marked ${show(before)} ${w.at}.`, para`A week later the tag said ${show(after)}.`],
      colony: () => [para`Last spring ${c.local.name}, ${c.local.role}, put ${show(before)} on the colony chart.`, para`This spring the chart shows ${show(after)}.`],
      crowd: () => [para`${w.moments[0]}, ${show(before)} turned up ${w.at}, and the gate chart counted them.`, para`By the end of the day, only ${given(after)} were ${key("left")}.`],
      sunflower: () => [para`${c.friend.run} measured a sunflower in June and it was ${show(before)} tall.`, para`By August it stood ${show(after)} tall.`],
    }[frame as "ticket"];
    const question = {
      ticket: para`By what ${asked("percent")} did the price ${key("rise")}?`,
      "sale-tag": para`By what ${asked("percent")} was the price ${key("cut")}?`,
      colony: para`By what ${asked("percent")} did the colony ${key("grow")}?`,
      crowd: para`By what ${asked("percent")} did the crowd ${key("shrink")}?`,
      sunflower: para`By what ${asked("percent")} did the sunflower ${key("grow")}?`,
    }[frame as "ticket"];
    const told = withAside(ctx, [before, after, change, result], tell());
    const shownStart = shown(start);
    const shownEnd = shown(end);
    const shownMoved = shown(moved);
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: result,
      equations: [
        equation(up ? "increase = new − old" : "decrease = old − new", ["change", "before", "after"], (v) => v.change - (up ? v.after - v.before : v.before - v.after)),
        equation("percent = change ÷ old × 100", ["percent", "change", "before"], (v) => v.percent * v.before - v.change * 100),
      ],
      relations: relations(
        "percent change = change ÷ the starting amount × 100",
        ["percent change = change ÷ the new amount × 100", "The change is measured against where it started, not where it ended."],
        ["percent change = new amount ÷ old amount × 100", "That compares the whole new amount with the old one, not just the change."],
        ["percent change = the change itself", "That is an amount, not a percent: it needs comparing with the starting amount."],
      ),
      steps: [
        step(up ? "Find how much it went up." : "Find how much it went down.", up ? `${shownEnd} − ${shownStart}` : `${shownStart} − ${shownEnd}`, moved, stepUnit, "change"),
        step("Compare the change with the amount it started at, as a percent.", `${shownMoved} ÷ ${shownStart} × 100`, percent, "percent", "percent"),
      ],
      idea: "A percentage change compares the change with where you started: change ÷ original, then × 100.",
      hints: ["First find how much it changed, ignoring the percent for now.", "Which amount does the change get compared with: the one before, or the one after?"],
      mistakes: sensibleMistakes(percent, [
        mistake(clean((moved / end) * 100), "That compares the change with the new amount. A percent change always compares with the starting amount.", 1),
        mistake(moved, "That is how much it changed. The question wants that as a percent of the starting amount.", 1),
        mistake(clean((end / start) * 100), up ? "That is the new amount as a percent of the old one. Take off the 100% you began with." : "That is what is left as a percent of the old amount. The question asks about the part lost.", 1),
      ]),
      keyWords: ["used to cost", "rise", "cut", "grow", "shrink", "left"],
      answer: exactNumber(percent, "percent", "whole"),
      scene:
        measure === "count"
          ? { groups: [], props: propOf("bar-chart", `${shownStart} then ${shownEnd}`), caption: `${shownStart} then ${shownEnd} ${c.thing.plural}`, people: c.people }
          : thingScene(
              c,
              up ? "going up" : "coming down",
              measure === "cm" ? propOf("tape-measure", `${shownStart} cm`) : propOf("price-tag", money(start * scale, ctx.currency, true)),
            ),
      diagram: {
        kind: "number-line",
        from: 0,
        to: Math.ceil((Math.max(start, end) * 1.15) / 10) * 10,
        marks: [
          { at: start, label: shownStart, ref: "before" },
          { at: end, label: shownEnd, ref: "after" },
        ],
        jumps: [{ from: start, to: end, label: "?%" }],
      },
    } satisfies Draft;
  },
};

/* ---------- Simple interest ---------- */

const RATES = [2, 2.5, 3, 3.5, 4, 5, 6, 7.5];

const interest: Generator = {
  id: "middle.percent.simple-interest",
  level: "middle",
  topic: TOPIC,
  title: "Interest over the years",
  frames: ["savings", "loan", "bond", "club", "fund"],
  make(ctx, frame) {
    const cents = centsOf(ctx);
    const whole = wholesOf(ctx);
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const principalWhole = 50 * between(ctx.rng, 2, 40);
    const percent = ctx.rng.pick(RATES);
    const span = between(ctx.rng, 2, 8);
    const yearly = principalWhole * percent;
    const earned = yearly * span;
    const principal = quantity("principal", "the money to start with", principalWhole * 100, cents);
    const rate = quantity("rate", "the interest rate each year", percent, "percent");
    const years = quantity("years", "the number of years", span, "none");
    const perYear = quantity("perYear", "the interest for one year", yearly, cents, "between");
    const total = quantity("interest", "the interest for all the years", earned, cents, "between");
    const final = quantity("total", "the money at the end", principalWhole * 100 + earned, cents, "asked");
    const time = given(years, `${span} years`);
    const tell = {
      savings: () => [
        para`${c.friend.run} puts ${priceRun(ctx, principal)} into a savings account ${w.at}. The bank pays ${key("simple interest")} of ${given(rate)} a year.`,
        para`${c.friend.They} ${c.friend.does("leave")} it there for ${time}.`,
      ],
      loan: () => [
        para`${c.local.name}, ${c.local.role}, lends ${c.friend.run} ${priceRun(ctx, principal)}.`,
        para`${c.friend.They} must pay ${key("simple interest")} of ${given(rate)} a year, and repay everything after ${time}.`,
      ],
      bond: () => [
        para`Years ago, ${c.local.name} bought ${article(c.thing.name)} bond for ${priceRun(ctx, principal)}.`,
        para`It pays ${key("simple interest")} of ${given(rate)} each year, and it matures after ${time}.`,
      ],
      club: () => [
        para`The ${w.name.replace(/^The /, "")} Savings Club pays ${key("simple interest")} of ${given(rate)} a year.`,
        para`${c.friend.run} joins and pays in ${priceRun(ctx, principal)}, then ${c.friend.does("leave", true)} it alone for ${time}.`,
      ],
      fund: () => [
        para`${c.local.name}, ${c.local.role}, sets up a savings fund for ${c.friend.run} with ${priceRun(ctx, principal)}.`,
        para`Each year it earns ${given(rate)} of the ${key("original")} amount, never more, and nobody touches it for ${time}.`,
      ],
    }[frame as "savings"];
    const question = {
      savings: para`How much is in the account ${asked("at the end")}?`,
      loan: para`How much ${c.friend.ask(false)} repay ${asked("altogether")}?`,
      bond: para`What is the bond worth ${asked("at the end")}?`,
      club: para`How much is in the account ${asked("at the end")}?`,
      fund: para`How much is in the fund ${asked("when the time is up")}?`,
    }[frame as "savings"];
    const told = withAside(ctx, [principal, rate, years, perYear, total, final], tell());
    const yearlyWhole = toWhole(yearly);
    const earnedWhole = toWhole(earned);
    const compound = Math.round(principalWhole * 100 * (1 + percent / 100) ** span);
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: final,
      equations: [
        equation("interest for one year = money × rate ÷ 100", ["perYear", "principal", "rate"], (v) => v.perYear - (v.principal * v.rate) / 100),
        equation("interest for all the years = one year's × years", ["interest", "perYear", "years"], (v) => v.interest - v.perYear * v.years),
        equation("money at the end = money at the start + interest", ["total", "principal", "interest"], (v) => v.total - v.principal - v.interest),
      ],
      relations: relations(
        "end = start + (start × rate × years)",
        ["end = start + one year's interest", "The interest is paid every year, not just the first."],
        ["end = start × rate × years", "That leaves out the money you started with, and counts only the interest."],
        ["end = start × (1 + rate)^years", "That is compound interest, where interest earns interest. Here it is simple."],
      ),
      steps: [
        step(`Interest for one year: ${percent}% of the starting amount.`, `${shown(principalWhole)} × ${shown(percent)}%`, yearlyWhole, whole, "perYear"),
        step(`The same interest is paid each of the ${span} years.`, `${shown(yearlyWhole)} × ${span}`, earnedWhole, whole, "interest"),
        step("Add the interest to the money it started with.", `${shown(principalWhole)} + ${shown(earnedWhole)}`, principalWhole + earnedWhole, whole, "total"),
      ],
      idea: "Simple interest is the same share of the starting amount every year, so work out one year, multiply by the years, then add it to the start.",
      hints: ["How much interest does one year bring?", "Simple interest is the same each year. How many years are there?", "Does the question want the interest alone, or the interest and the money you started with?"],
      mistakes: sensibleMistakes(principalWhole * 100 + earned, [
        mistake(principalWhole * 100 + yearly, "That has one year's interest only. Interest is paid every year, so multiply by the years.", 1),
        mistake(earned, "That is the interest alone. The question asks for the money at the end, which includes what it started with.", 2),
        mistake(compound, "That lets the interest earn interest. This is simple interest: the same amount every year.", 1),
      ]),
      keyWords: ["simple interest", "a year", "each year", "at the end", "altogether"],
      answer: exactNumber(principalWhole * 100 + earned, cents, "money"),
      scene: {
        groups: [],
        props: propOf({ savings: "bank-book", loan: "coins", bond: "receipt", club: "bank-book", fund: "piggy-bank" }[frame as "savings"] as PropKind, money(principalWhole * 100, ctx.currency, true)),
        caption: `${money(principalWhole * 100, ctx.currency, true)} at ${shown(percent)}% for ${span} years`,
        people: c.people,
      },
      diagram: {
        kind: "bar",
        parts: [{ value: principalWhole, label: "start", ref: "principal" }, ...Array.from({ length: span }, (_, i) => ({ value: yearlyWhole, label: i === 0 ? "?" : "", ref: "perYear" }))],
        whole: { value: principalWhole + earnedWhole, label: "?", ref: "total" },
        unknown: "whole",
      },
    } satisfies Draft;
  },
};

/* ---------- Mixtures: how much is in it ---------- */

const VOLUMES = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10, 12];

/** Each frame names what is measured, and whether the question wants the part that is or the part that isn't. */
const MIXTURE_FRAMES: Record<string, { unit: UnitId; wantsRest: boolean }> = {
  juice: { unit: "l", wantsRest: false },
  paint: { unit: "l", wantsRest: true },
  compost: { unit: "kg", wantsRest: false },
  "trail-mix": { unit: "kg", wantsRest: true },
  concrete: { unit: "kg", wantsRest: false },
};

const mixtureAmount: Generator = {
  id: "middle.percent.mixture-amount",
  level: "middle",
  topic: TOPIC,
  title: "How much is in the mix",
  frames: Object.keys(MIXTURE_FRAMES),
  make(ctx, frame) {
    const { unit, wantsRest } = MIXTURE_FRAMES[frame];
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const volume = ctx.rng.pick(VOLUMES);
    const percent = 5 * between(ctx.rng, 1, 12);
    const part = clean((volume * percent) / 100);
    const remainder = clean(volume - part);
    const total = quantity("total", "the whole mix", volume, unit);
    const strength = quantity("strength", "the percent that is the one ingredient", percent, "percent");
    const partQ = quantity("part", "the amount of that ingredient", part, unit, wantsRest ? "between" : "asked");
    const restQ = quantity("rest", "the amount of everything else", remainder, unit, "asked");
    const target = wantsRest ? restQ : partQ;
    const tell = {
      juice: () => [
        para`${c.local.name}, ${c.local.role}, pours ${given(total)} of orange drink ${w.at}.`,
        para`The label says it is ${given(strength)} real orange juice, and the rest is water and wishful thinking.`,
      ],
      paint: () => [para`${c.friend.run} mixes ${given(total)} of sea-green paint.`, para`${given(strength)} of it is blue, and the rest is yellow.`],
      compost: () => [
        para`A planter for ${c.thing.plural} needs ${given(total)} of potting mix.`,
        para`The recipe is ${given(strength)} sand, and the rest is compost.`,
      ],
      "trail-mix": () => [para`${c.friend.run} packs ${given(total)} of trail mix for the long walk.`, para`${given(strength)} of it is nuts, and the rest is raisins.`],
      concrete: () => [
        para`${c.local.name}, ${c.local.role}, mixes ${given(total)} of concrete.`,
        para`${given(strength)} of the mix is cement; the rest is sand and gravel.`,
      ],
    }[frame as "juice"];
    const question = {
      juice: para`How much ${asked("real orange juice")} is in the jug?`,
      paint: para`How much ${asked("yellow paint")} went in?`,
      compost: para`How much ${asked("sand")} is needed?`,
      "trail-mix": para`How much ${asked("raisin")} is in the bag?`,
      concrete: para`How much ${asked("cement")} is in it?`,
    }[frame as "juice"];
    const told = withAside(ctx, wantsRest ? [total, strength, partQ, restQ] : [total, strength, partQ], tell());
    const steps = [step(`${percent}% of the mix is that ingredient.`, `${percent}% × ${shown(volume)}`, part, unit, "part")];
    if (wantsRest) steps.push(step("Everything else is what is left of the whole.", `${shown(volume)} − ${shown(part)}`, remainder, unit, "rest"));
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: target,
      equations: [
        equation("part = whole × percent ÷ 100", ["part", "total", "strength"], (v) => v.part - (v.total * v.strength) / 100),
        ...(wantsRest ? [equation("rest = whole − part", ["rest", "total", "part"], (v) => v.rest - (v.total - v.part))] : []),
      ],
      relations: relations(
        wantsRest ? "rest = whole − (whole × percent)" : "amount = whole × percent",
        ["amount = whole ÷ percent", "A part of a mix is smaller than the whole, and dividing by a percent makes it bigger."],
        ["amount = whole + percent", "A percent is a share of the whole, not an amount to add."],
      ),
      steps,
      idea: "A percent of a mix is a share of the whole amount: multiply the whole by the percent.",
      hints: ["What share of the whole is that ingredient?", wantsRest ? "Find that ingredient first. What is left over?" : "Turn the percent into a share of the whole and multiply."],
      mistakes: sensibleMistakes(
        target.value,
        wantsRest
          ? [mistake(part, "That is the amount of the other ingredient. The question asks about the rest.", 1), mistake(clean(100 - percent), "That is the percent that is left, not an amount. Find that share of the whole mix.", 1), mistake(clean(volume * percent), "A percent means out of 100: divide by 100 too.", 0), mistake(clean(remainder * 10), "That divides by 10 where a percent needs 100.", 0)]
          : [mistake(remainder, "That is the amount of everything else. The question asks about this one ingredient.", 0), mistake(clean(volume * percent), "A percent means out of 100: divide by 100 too.", 0), mistake(clean(percent / 100), "That is the share as a number. Multiply it by the amount of the whole mix.", 0), mistake(clean(part * 10), "That divides by 10 where a percent needs 100.", 0)],
      ),
      keyWords: ["real orange juice", "blue", "sand", "nuts", "cement", "the rest"],
      answer: exactNumber(target.value, unit, "decimal", []),
      scene: {
        groups: [],
        props: propOf({ juice: "juice-jug", paint: "paint-pots", compost: "soil-sacks", "trail-mix": "kitchen-scale", concrete: "mixing-bowl" }[frame as "juice"] as PropKind, `${shown(volume)} ${unit}`),
        caption: `${shown(volume)} ${unit} of mix`,
        people: c.people,
      },
      diagram: { kind: "percent", whole: volume, percent, label: "the mix", result: "?" },
    } satisfies Draft;
  },
};

/* ---------- Mixtures: how strong is the blend ---------- */

const BLEND_FRAMES: Record<string, { unit: UnitId }> = {
  squash: { unit: "l" },
  cleaner: { unit: "l" },
  paint: { unit: "l" },
  soil: { unit: "kg" },
  punch: { unit: "l" },
};

/** Two amounts and two strengths whose blend comes out at half a percent or better. */
function blendNumbers(ctx: MakeContext) {
  const amounts = [1, 2, 3, 4, 5, 6, 8, 10];
  for (let tries = 0; tries < 200; tries++) {
    const [a, b] = [ctx.rng.pick(amounts), ctx.rng.pick(amounts)];
    const [x, y] = [5 * between(ctx.rng, 1, 18), 5 * between(ctx.rng, 1, 18)];
    if (x !== y && a !== b && ((a * x + b * y) * 2) % (a + b) === 0) return { a, b, x, y };
  }
  return { a: 4, b: 4, x: 20, y: 40 };
}

const mixtureStrength: Generator = {
  id: "middle.percent.blend-strength",
  level: "middle",
  topic: TOPIC,
  title: "How strong is the blend",
  frames: Object.keys(BLEND_FRAMES),
  make(ctx, frame) {
    const { unit } = BLEND_FRAMES[frame];
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const { a, b, x, y } = blendNumbers(ctx);
    const pureA = clean((a * x) / 100);
    const pureB = clean((b * y) / 100);
    const blended = a + b;
    const blend = clean(((pureA + pureB) / blended) * 100);
    const firstAmount = quantity("a", "the first amount", a, unit);
    const firstStrength = quantity("x", "the strength of the first", x, "percent");
    const secondAmount = quantity("b", "the second amount", b, unit);
    const secondStrength = quantity("y", "the strength of the second", y, "percent");
    const pureFirst = quantity("pureA", "the pure part of the first", pureA, unit, "between");
    const pureSecond = quantity("pureB", "the pure part of the second", pureB, unit, "between");
    const whole = quantity("whole", "the amount of the blend", blended, unit, "between");
    const result = quantity("strength", "the strength of the blend", blend, "percent", "asked");
    const tell = {
      squash: () => [
        para`${c.friend.run} has ${given(firstAmount)} of squash that is ${given(firstStrength)} real fruit juice.`,
        para`${c.friend.They} ${c.friend.does("stir")} in ${given(secondAmount)} of a second squash that is ${given(secondStrength)} fruit juice.`,
      ],
      cleaner: () => [
        para`${c.local.name}, ${c.local.role}, has ${given(firstAmount)} of cleaning fluid that is ${given(firstStrength)} soap.`,
        para`Then ${c.local.they} ${c.local.does("add")} ${given(secondAmount)} of another fluid that is ${given(secondStrength)} soap.`,
      ],
      paint: () => [
        para`${c.friend.run} mixes ${given(firstAmount)} of paint that is ${given(firstStrength)} blue pigment with ${given(secondAmount)} of paint that is ${given(secondStrength)} blue.`,
        para`The new tin will be used ${w.at}.`,
      ],
      soil: () => [
        para`A gardener ${w.at} blends ${given(firstAmount)} of soil that is ${given(firstStrength)} sand with ${given(secondAmount)} of soil that is ${given(secondStrength)} sand.`,
        para`The blend is meant for a bed of ${c.thing.plural}.`,
      ],
      punch: () => [
        para`For the party ${w.at}, ${c.friend.run} pours ${given(firstAmount)} of punch that is ${given(firstStrength)} fruit juice into a bowl.`,
        para`The bowl already holds ${given(secondAmount)} of punch that is ${given(secondStrength)} fruit juice.`,
      ],
    }[frame as "squash"];
    const stuff = { squash: "fruit juice", cleaner: "soap", paint: "blue pigment", soil: "sand", punch: "fruit juice" }[frame as "squash"];
    const told = withAside(ctx, [firstAmount, firstStrength, secondAmount, secondStrength, pureFirst, pureSecond, whole, result], tell());
    return {
      story: told.story,
      question: para`What percent of the blend is ${asked(stuff)}?`,
      quantities: told.quantities,
      asked: result,
      equations: [
        equation("pure part of the first = first amount × its percent ÷ 100", ["pureA", "a", "x"], (v) => v.pureA - (v.a * v.x) / 100),
        equation("pure part of the second = second amount × its percent ÷ 100", ["pureB", "b", "y"], (v) => v.pureB - (v.b * v.y) / 100),
        equation("blend = first amount + second amount", ["whole", "a", "b"], (v) => v.whole - v.a - v.b),
        equation("strength = pure parts ÷ blend × 100", ["strength", "pureA", "pureB", "whole"], (v) => v.strength * v.whole - (v.pureA + v.pureB) * 100),
      ],
      relations: relations(
        "strength = (pure in the first + pure in the second) ÷ whole blend × 100",
        ["strength = (first percent + second percent) ÷ 2", "That only works when both amounts are the same size."],
        ["strength = first percent + second percent", "Adding percents of different amounts doesn't give the percent of the blend."],
      ),
      steps: [
        step(`${x}% of ${shown(a)} is the pure part of the first.`, `${x}% × ${shown(a)}`, pureA, unit, "pureA"),
        step(`${y}% of ${shown(b)} is the pure part of the second.`, `${y}% × ${shown(b)}`, pureB, unit, "pureB"),
        step("Add the two amounts for the size of the blend.", `${shown(a)} + ${shown(b)}`, blended, unit, "whole"),
        step("Pure parts as a percent of the whole blend.", `(${shown(pureA)} + ${shown(pureB)}) ÷ ${shown(blended)} × 100`, blend, "percent", "strength"),
      ],
      idea: "Mixing strengths means mixing amounts: add up the pure stuff, add up the whole, then compare.",
      hints: ["How much of the pure ingredient is in each part?", "Add the pure amounts, and add the two whole amounts.", "Pure amount ÷ whole amount, times 100, gives the new percent."],
      mistakes: sensibleMistakes(blend, [
        mistake(clean((x + y) / 2), "That averages the two percents as if there were equal amounts. These amounts are different, so the bigger one counts for more.", 3),
        mistake(clean(pureA + pureB), "That is the amount of pure ingredient. The question wants it as a percent of the whole blend.", 3),
        mistake(clean(((pureA + pureB) / a) * 100), "That divides by the first amount only. The pure parts sit in the whole blend.", 3),
      ]),
      keyWords: ["percent", "blend", "mixes", "stir in", "adds"],
      answer: exactNumber(blend, "percent", "decimal"),
      scene: {
        groups: [],
        props: propOf({ squash: "juice-jug", cleaner: "measuring-jug", paint: "paint-pots", soil: "soil-sacks", punch: "mixing-bowl" }[frame as "squash"] as PropKind, `${shown(a)} ${unit}`),
        caption: `${shown(a)} ${unit} and ${shown(b)} ${unit}`,
        people: c.people,
      },
      diagram: {
        kind: "bar",
        parts: [
          { value: a, label: `${shown(a)} at ${x}%`, ref: "a" },
          { value: b, label: `${shown(b)} at ${y}%`, ref: "b" },
        ],
        whole: { value: blended, label: "blend: ?%", ref: "whole" },
      },
    } satisfies Draft;
  },
};

/* ---------- A part of a whole: fraction, decimal, or count ---------- */

type PortionKind = "count" | "fraction" | "decimal";

const PORTION_FRAMES: Record<string, { kind: PortionKind; wantsRest: boolean }> = {
  quiz: { kind: "count", wantsRest: false },
  votes: { kind: "count", wantsRest: true },
  pizza: { kind: "fraction", wantsRest: false },
  battery: { kind: "decimal", wantsRest: true },
  tank: { kind: "fraction", wantsRest: true },
  homework: { kind: "decimal", wantsRest: false },
};

/** Whole numbers whose parts come out at half a percent or better. */
const COUNT_WHOLES = [8, 20, 25, 40, 50, 125, 200, 250];
const FRACTION_DENOMINATORS = [4, 5, 8, 10, 20, 25];

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

function properFraction(ctx: MakeContext) {
  for (;;) {
    const d = ctx.rng.pick(FRACTION_DENOMINATORS);
    const n = between(ctx.rng, 1, d - 1);
    if (gcd(n, d) === 1) return { n, d };
  }
}

const portion: Generator = {
  id: "middle.percent.portion",
  level: "middle",
  topic: TOPIC,
  title: "A part of the whole",
  frames: Object.keys(PORTION_FRAMES),
  make(ctx, frame) {
    const { kind, wantsRest } = PORTION_FRAMES[frame];
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const { n, d } = kind === "fraction" ? properFraction(ctx) : { n: between(ctx.rng, 1, 19) * 5, d: 100 };
    const everyone = kind === "count" ? ctx.rng.pick(COUNT_WHOLES) : d;
    const counted = kind === "count" ? between(ctx.rng, 1, everyone - 1) : n;
    const asPercent = clean(kind === "count" ? (counted / everyone) * 100 : (n / d) * 100);
    const restPercent = clean(100 - asPercent);
    const decimalText = shown(n / 100);
    const fractionText = `${n}/${d}`;
    const wholeQ = quantity("whole", "the whole amount", everyone, "item");
    const partQ = quantity("part", "the part", counted, "item");
    const shareQ = quantity("share", "the part as a decimal or fraction", clean(n / d), "none");
    const percentQ = quantity("percent", "the part as a percent", asPercent, "percent", wantsRest ? "between" : "asked");
    const restQ = quantity("rest", "the percent that is left", restPercent, "percent", "asked");
    const target = wantsRest ? restQ : percentQ;
    const portionText = kind === "fraction" ? fractionText : decimalText;
    const tell = {
      quiz: () => [para`${c.friend.run} sat a quiz of ${given(wholeQ)} questions about ${c.thing.plural}.`, para`${c.friend.They} got ${given(partQ)} ${key("right")}, and the scoreboard showed it.`],
      votes: () => [
        para`${given(wholeQ)} people voted on a name for the new ${c.thing.name} ${w.at}.`,
        para`Only ${given(partQ)} ${key("voted for")} "Sir Waddles".`,
      ],
      pizza: () => [para`${c.friend.run} and friends ${key("ate")} ${given(shareQ, fractionText)} of a giant pizza.`],
      battery: () => [para`The battery in ${c.friend.run}'s torch has ${key("used up")} ${given(shareQ, decimalText)} of its charge.`],
      tank: () => [para`A water tank ${w.at} was full this morning.`, para`Since then, ${given(shareQ, fractionText)} of the water has been ${key("used")}.`],
      homework: () => [para`${c.friend.run} has ${key("finished")} ${given(shareQ, decimalText)} of the ${c.thing.name} project, says the progress chart.`],
    }[frame as "quiz"];
    const question = {
      quiz: para`What ${asked("percent")} of the questions did ${c.friend.they} get ${key("right")}?`,
      votes: para`What percent of the voters ${asked("did not")} choose "Sir Waddles"?`,
      pizza: para`What ${asked("percent")} of the pizza was ${key("eaten")}?`,
      battery: para`What percent of the charge is ${asked("left")}?`,
      tank: para`What percent of the water is ${asked("left")}?`,
      homework: para`What ${asked("percent")} of the project is ${key("done")}?`,
    }[frame as "quiz"];
    const told = withAside(ctx, kind === "count" ? (wantsRest ? [wholeQ, partQ, percentQ, restQ] : [wholeQ, partQ, percentQ]) : wantsRest ? [shareQ, percentQ, restQ] : [shareQ, percentQ], tell());
    const firstWork = kind === "count" ? `${shown(counted)} ÷ ${shown(everyone)} × 100` : kind === "fraction" ? `${n} ÷ ${d} × 100` : `${decimalText} × 100`;
    const firstSay = kind === "count" ? "Divide the part by the whole, then times 100 to make it a percent." : kind === "fraction" ? "A fraction is a division: top ÷ bottom. Times 100 makes it a percent." : "Times 100 turns a decimal into a percent.";
    const steps = [step(firstSay, firstWork, asPercent, "percent", "percent")];
    if (wantsRest) steps.push(step("The rest is what is left out of 100%.", `100 − ${shown(asPercent)}`, restPercent, "percent", "rest"));
    const slip = kind === "count" ? clean((everyone / counted) * 100) : kind === "fraction" ? clean((d / n) * 100) : clean(n / 100 / 100);
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: target,
      equations: [
        kind === "count"
          ? equation("percent = part ÷ whole × 100", ["percent", "part", "whole"], (v) => v.percent * v.whole - v.part * 100)
          : equation("percent = fraction or decimal × 100", ["percent", "share"], (v) => v.percent - v.share * 100),
        ...(wantsRest ? [equation("left = 100% − percent", ["rest", "percent"], (v) => v.rest - (100 - v.percent))] : []),
      ],
      relations: relations(
        kind === "count" ? "percent = part ÷ whole × 100" : kind === "fraction" ? "percent = top ÷ bottom × 100" : "percent = decimal × 100",
        [kind === "count" ? "percent = whole ÷ part × 100" : kind === "fraction" ? "percent = bottom ÷ top × 100" : "percent = decimal ÷ 100", "The part goes over the whole, and the percent comes from multiplying by 100."],
        ["percent = part + whole", "A percent compares the part with the whole; adding them doesn't do that."],
      ),
      steps,
      idea: "A percent is a part out of 100: turn the fraction, decimal or count into a share of 1 and multiply by 100.",
      hints: ["What share of the whole is it, written as a fraction or a decimal?", "To make a percent, multiply that share by 100.", ...(wantsRest ? ["The question asks about the other part. What is left of 100%?"] : [])],
      mistakes: sensibleMistakes(target.value, [
        mistake(slip, kind === "decimal" ? "That moves the decimal point the wrong way. A percent is bigger than the decimal: times 100." : "That turns the division upside down. The part goes on top and the whole underneath.", 0),
        mistake(kind === "count" ? counted : clean(n / d), kind === "count" ? "That is the count itself. Compare it with the whole, then times 100." : "That is the fraction or decimal. Multiply by 100 to make it a percent.", 0),
        ...(wantsRest
          ? [
              mistake(asPercent, "That is the percent for the first part. The question asks about the other part.", 1),
              mistake(kind === "count" ? everyone - counted : clean(1 - n / d), kind === "count" ? "That counts the others, not a percent. Compare it with the whole, then times 100." : "That is the share left, but not yet a percent. Multiply by 100.", 1),
            ]
          : [mistake(restPercent, "That is the percent that is not in the part. The question asks about the part itself.", 0)]),
        mistake(clean(target.value / 10), "That multiplies by 10 where a percent needs 100.", 0),
      ]),
      keyWords: ["right", "voted for", "ate", "used up", "used", "finished", "left"],
      answer: exactNumber(target.value, "percent", "decimal"),
      scene: {
        groups: [],
        props: propOf(
          { quiz: "scoreboard", votes: "bar-chart", pizza: "pizza", battery: "battery-circuit", tank: "fish-tank", homework: "bar-chart" }[frame as "quiz"] as PropKind,
          kind === "count" ? `${counted} of ${everyone}` : portionText,
        ),
        caption: kind === "count" ? `${counted} out of ${everyone}` : portionText,
        people: c.people,
      },
      diagram:
        kind === "count"
          ? { kind: "bar", parts: [{ value: counted, label: String(counted), ref: "part" }, { value: everyone - counted, label: String(everyone - counted) }], whole: { value: everyone, label: String(everyone), ref: "whole" } }
          : kind === "fraction"
            ? { kind: "fraction", parts: d, shaded: n }
            : { kind: "number-line", from: 0, to: 1, marks: [{ at: n / 100, label: decimalText, ref: "share" }], jumps: [] },
    } satisfies Draft;
  },
};

export const PERCENTAGES: Generator[] = [newAmount, originalPrice, percentChange, interest, mixtureAmount, mixtureStrength, portion];
