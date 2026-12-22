import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import { shown } from "../../numbers";
import { storyThing } from "../../objects";
import type { Draft, Generator, MakeContext, Paragraph, Prop, Quantity, Step } from "../../types";
import { worldOf } from "../../worlds";
import { article } from "../../words";
import { nearMistakes, plainProp, propWith } from "./support";

/*
 * Money in the shop: paying and getting change, the cost of several things,
 * how many a purse will buy, and the price of one from the price of several.
 * Amounts are held in cents or pence so every sum stays whole; the worked
 * steps are written in dollars or pounds, the way a child would write them.
 */

const coinOf = (ctx: MakeContext) => (ctx.currency === "pound" ? "penny" : "cent");
const majorOf = (ctx: MakeContext) => (ctx.currency === "pound" ? "pound" : "dollar");

/** An amount of cents as the arithmetic of a step shows it: 275 reads 2.75. */
const major = (minor: number) => (minor / 100).toFixed(2);

/** A step in money: written in dollars or pounds, whatever the quantity it finds is held in. */
const moneyStep = (ctx: MakeContext, say: string, work: string, minor: number, finds: string): Step => step(say, work, minor / 100, majorOf(ctx), finds);

const money = (ctx: MakeContext, id: string, label: string, minor: number, role: Quantity["role"] = "given") => quantity(id, label, minor, coinOf(ctx), role);

/** A price a child can handle: whole halves for the smallest numbers, fives for bigger ones. */
function price(ctx: MakeContext, several = false): number {
  if (ctx.numberSize === 9) return 50 * between(ctx.rng, 1, 9);
  if (ctx.numberSize === 99) return 5 * between(ctx.rng, 5, 60);
  return 5 * between(ctx.rng, 10, several ? 99 : 199);
}

/** How many of a thing is bought at once. */
const howMany = (ctx: MakeContext) => (ctx.numberSize === 9 ? between(ctx.rng, 2, 5) : ctx.numberSize === 99 ? between(ctx.rng, 2, 9) : between(ctx.rng, 3, 12));

const NOTES = [500, 1000, 2000, 5000, 10000, 20000];

/** A note worth more than the cost: the smallest that covers it, or the next one up when that isn't wildly more. */
function noteAbove(ctx: MakeContext, cost: number): number {
  const covering = NOTES.filter((n, i, all) => n > cost && (all[i - 1] === undefined || all[i - 1] <= cost || n <= cost * 3));
  return ctx.rng.pick(covering.slice(0, 2));
}

const asMoney = (ctx: MakeContext, value: number): Draft["answer"] => ({ kind: "number", value, unit: coinOf(ctx), form: "money", tolerance: { kind: "exact" }, units: [coinOf(ctx)] });
const asCount = (value: number): Draft["answer"] => ({ kind: "number", value, unit: "item", form: "whole", tolerance: { kind: "exact" }, units: ["item"] });

const sceneOf = (count: number): number => Math.min(count, 24);

/* ---------- Paying and getting change ---------- */

const change: Generator = {
  id: "primary.money.change",
  level: "primary",
  topic: "money",
  title: "Change from a note",
  frames: ["stall", "counter", "machine", "present", "ticket"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const cost = price(ctx);
    const paid = noteAbove(ctx, cost);
    const back = paid - cost;
    const costQ = money(ctx, "cost", "the price", cost);
    const paidQ = money(ctx, "paid", "the money handed over", paid);
    const changeQ = money(ctx, "change", "the change", back, "asked");
    const story: Paragraph[] = {
      stall: [para`${w.moments[0]}, ${c.friend.run} bought ${article(c.thing.name)} from a stall ${w.at}. It cost ${given(costQ)}.`, para`${c.friend.They} ${c.friend.does("hand")} over ${given(paidQ)}.`],
      counter: [para`${c.local.name}, ${c.local.role}, sells ${c.thing.plural} ${w.at}. One costs ${given(costQ)}.`, para`You buy one and pay with ${given(paidQ)}.`],
      machine: [para`A rattly machine ${w.at} sells ${c.thing.plural} for ${given(costQ)} each.`, para`${c.youRun}, you want just one, and you push in ${given(paidQ)}.`],
      present: [para`${c.friend.run} is buying ${article(c.thing.name)} as a present for ${c.local.name}. It costs ${given(costQ)}.`, para`${c.friend.They} ${c.friend.does("give")} the shopkeeper ${given(paidQ)}.`],
      ticket: [para`A ticket to ${w.places[1]} costs ${given(costQ)}.`, para`${c.friend.run} pays with ${given(paidQ)}.`],
    }[frame as "stall"];
    const question = {
      stall: para`How much ${asked("change")} ${c.friend.ask(false)} get ${key("back")}?`,
      counter: para`How much ${asked("change")} do you get ${key("back")}?`,
      machine: para`How much ${asked("change")} should drop out of the machine?`,
      present: para`How much money ${c.friend.ask(false)} get ${asked("back")}?`,
      ticket: para`How much ${asked("change")} ${c.friend.ask(false)} get?`,
    }[frame as "stall"];
    const props: Prop[] = {
      stall: [propWith("price-tag", costQ)],
      counter: [propWith("till", paidQ)],
      machine: [propWith("coins", paidQ)],
      present: [plainProp("shopping-bag"), propWith("price-tag", costQ)],
      ticket: [propWith("price-tag", costQ)],
    }[frame as "stall"];
    const slips = [
      mistake(paid + cost, "That adds the price to the money handed over. Change is what is left of the money handed over.", 0),
      ...(cost % 100 ? [mistake(back + 100, "Close: check the borrowing between the whole amounts and the small ones.", 0)] : []),
      mistake(cost, "That's the price again. Change is the money handed over, less the price.", 0),
    ];
    return {
      story,
      question,
      quantities: [costQ, paidQ, changeQ],
      asked: changeQ,
      equations: [equation("change = money handed over − price", ["change", "paid", "cost"], (v) => v.change - (v.paid - v.cost))],
      relations: relations("change = handed over − price", ["change = handed over + price", "Paying more than the price doesn't add to what you get back."], ["change = price − handed over", "The price is the smaller number here, so that can't come out right."]),
      steps: [moneyStep(ctx, `Take the price away from what was handed over.`, `${major(paid)} − ${major(cost)}`, back, "change")],
      idea: "Change is what is left when you take the price away from the money you handed over.",
      hints: ["Is the price more or less than the money handed over?", "Which way round does the subtraction go?"],
      mistakes: nearMistakes(back, slips),
      keyWords: ["change", "back", "pays", "costs"],
      answer: asMoney(ctx, back),
      scene: { groups: [{ object: c.thing.id, label: c.thing.name, count: 1, arrangement: "loose" }], props, people: c.people },
      diagram: { kind: "coins", paid, cost, currency: ctx.currency },
    };
  },
};

/* ---------- The cost of several things ---------- */

const totalCost: Generator = {
  id: "primary.money.total-cost",
  level: "primary",
  topic: "money",
  title: "Adding up the bill",
  frames: ["stall", "party", "gift-bags", "snack-bar", "tuck-shop"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const second = ctx.rng.pick(c.things.filter((t) => t.small && t.id !== c.thing.id).concat(storyThing("sandwich")));
    const twoKinds = frame === "party" || frame === "snack-bar" || frame === "tuck-shop";
    const a = howMany(ctx);
    const b = twoKinds ? howMany(ctx) : 0;
    const priceA = price(ctx, true);
    const priceB = twoKinds ? price(ctx, true) : 0;
    const lineA = a * priceA;
    const lineB = b * priceB;
    const bill = lineA + lineB;
    const aQ = quantity("a", c.thing.plural, a, "item");
    const priceAQ = money(ctx, "price-a", `price of one ${c.thing.name}`, priceA);
    const bQ = quantity("b", second.plural, b, "item");
    const priceBQ = money(ctx, "price-b", `price of one ${second.name}`, priceB);
    const lineAQ = money(ctx, "line-a", `cost of the ${c.thing.plural}`, lineA, twoKinds ? "between" : "asked");
    const lineBQ = money(ctx, "line-b", `cost of the ${second.plural}`, lineB, "between");
    const billQ = twoKinds ? money(ctx, "bill", "the whole bill", bill, "asked") : lineAQ;
    const nA = `${shown(a)} ${a === 1 ? c.thing.name : c.thing.plural}`;
    const nB = `${shown(b)} ${b === 1 ? second.name : second.plural}`;
    const story: Paragraph[] = {
      stall: [para`${c.friend.run} buys ${given(aQ, nA)} ${w.at}.`, para`They cost ${given(priceAQ)} each.`],
      party: [para`For a party, ${c.friend.run} buys ${given(aQ, nA)} at ${given(priceAQ)} each.`, para`${c.friend.They} also ${c.friend.does("buy")} ${given(bQ, nB)} at ${given(priceBQ)} each.`],
      "gift-bags": [para`${c.local.name}, ${c.local.role}, is filling gift bags ${w.at}.`, para`${c.local.They} ${c.local.does("need")} ${given(aQ, nA)}, and each one costs ${given(priceAQ)}.`],
      "snack-bar": [para`${w.moments[1]}, you go to the snack bar. ${given(aQ, nA)} cost ${given(priceAQ)} each.`, para`You add ${given(bQ, nB)} at ${given(priceBQ)} each.`],
      "tuck-shop": [para`${w.moments[2]}, ${c.friend.run} puts ${given(aQ, nA)} in a basket, ${given(priceAQ)} each.`, para`Then ${c.friend.they} ${c.friend.does("add")} ${given(bQ, nB)} at ${given(priceBQ)} each.`],
    }[frame as "stall"];
    const question = {
      stall: para`How much does ${c.friend.run} ${key("pay")} ${key("altogether")}?`,
      party: para`How much does it all ${key("cost")}?`,
      "gift-bags": para`How much do they ${key("cost")} ${key("altogether")}?`,
      "snack-bar": para`What is the ${asked("total")} you ${key("pay")}?`,
      "tuck-shop": para`How much is in the basket ${key("altogether")}?`,
    }[frame as "stall"];
    const stepA = moneyStep(ctx, `${a} at ${major(priceA)} each.`, `${a} × ${major(priceA)}`, lineA, "line-a");
    const stepB = moneyStep(ctx, `${b} at ${major(priceB)} each.`, `${b} × ${major(priceB)}`, lineB, "line-b");
    const joined = moneyStep(ctx, "Add the two parts of the bill.", `${major(lineA)} + ${major(lineB)}`, bill, "bill");
    const slips = twoKinds
      ? [mistake(lineA, "That's only the first kind. Add the second kind too.", 2), mistake((a + b) * (priceA + priceB), "That multiplies the number of things by the two prices added together. Each kind has its own price.", 2), mistake(priceA + priceB, "That adds the two prices. Each is paid for several times.", 2)]
      : [mistake(a + priceA, "That adds the number to the price. Each one costs the same, so multiply.", 0), mistake(lineA - priceA, "Close: that's one short. Count every one.", 0)];
    return {
      story,
      question,
      quantities: twoKinds ? [aQ, priceAQ, bQ, priceBQ, lineAQ, lineBQ, billQ] : [aQ, priceAQ, lineAQ],
      asked: billQ,
      equations: [
        equation("cost of the first kind = number × price of one", ["line-a", "a", "price-a"], (v) => v["line-a"] - v.a * v["price-a"]),
        ...(twoKinds
          ? [
              equation("cost of the second kind = number × price of one", ["line-b", "b", "price-b"], (v) => v["line-b"] - v.b * v["price-b"]),
              equation("bill = first kind + second kind", ["bill", "line-a", "line-b"], (v) => v.bill - v["line-a"] - v["line-b"]),
            ]
          : []),
      ],
      relations: relations(twoKinds ? "bill = number × price of each kind, added up" : "total = how many × price of one", ["total = how many + price of one", "Adding the count to a price mixes up two different things."], [twoKinds ? "bill = both prices added, then times the first count" : "total = price of one ÷ how many", "Dividing would be for sharing a total, not building one."]),
      steps: twoKinds ? [stepA, stepB, joined] : [stepA],
      idea: "Each kind has its own price: multiply the number by its price, then add the kinds together.",
      hints: ["How much does one cost? How many are bought?", twoKinds ? "Find what each kind costs on its own first." : "Count in jumps of the price, or multiply."],
      mistakes: nearMistakes(bill, slips),
      keyWords: ["each", "altogether", "pay", "cost"],
      answer: asMoney(ctx, bill),
      scene: {
        groups: [
          { object: c.thing.id, label: c.thing.name, count: sceneOf(a), arrangement: "row" },
          ...(twoKinds ? [{ object: second.id, label: second.name, count: sceneOf(b), arrangement: "row" as const }] : []),
        ],
        props: {
          stall: [propWith("price-tag", priceAQ)],
          party: [plainProp("shopping-bag")],
          "gift-bags": [propWith("price-tag", priceAQ), plainProp("shopping-bag")],
          "snack-bar": [plainProp("till")],
          "tuck-shop": [plainProp("receipt")],
        }[frame as "stall"],
        people: c.people,
      },
    };
  },
};

/* ---------- How many can be bought ---------- */

const afford: Generator = {
  id: "primary.money.afford",
  level: "primary",
  topic: "money",
  title: "How many can you afford?",
  frames: ["how-many", "most", "left-after", "pocket-money", "tickets"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const each = price(ctx, true);
    const countOf = ctx.numberSize === 9 ? between(ctx.rng, 2, 5) : between(ctx.rng, 3, 9);
    const step_ = ctx.numberSize === 9 ? 10 : 5;
    const rest = step_ * between(ctx.rng, 1, Math.max(1, Math.floor((each - 1) / step_)));
    const purse = countOf * each + rest;
    const asksLeft = frame === "left-after" || frame === "pocket-money";
    const purseQ = money(ctx, "purse", "the money to spend", purse);
    const eachQ = money(ctx, "each", frame === "tickets" ? "price of a ticket" : `price of one ${c.thing.name}`, each);
    const countQ = quantity("count", frame === "tickets" ? "tickets bought" : `${c.thing.plural} bought`, countOf, "item", asksLeft ? "between" : "asked");
    const leftQ = money(ctx, "left", "the money left", rest, "asked");
    const story: Paragraph[] = {
      "how-many": [para`${c.friend.run} has ${given(purseQ)} to spend ${w.at}.`, para`${c.thing.plural[0].toUpperCase() + c.thing.plural.slice(1)} cost ${given(eachQ)} each.`],
      most: [para`${c.youRun}, you find ${given(purseQ)} in an old coat.`, para`${c.local.name}, ${c.local.role}, sells ${c.thing.plural} for ${given(eachQ)} each, and you want as many as you can get.`],
      "left-after": [para`${c.friend.run} has ${given(purseQ)}.`, para`${c.friend.They} ${c.friend.does("buy")} as many ${c.thing.plural} as possible, at ${given(eachQ)} each.`],
      "pocket-money": [para`${w.moments[2]}, you take ${given(purseQ)} of pocket money to ${w.places[1]}.`, para`You spend it on ${c.thing.plural} at ${given(eachQ)} each, buying as many as you can.`],
      tickets: [para`Tickets for ${w.places[0]} cost ${given(eachQ)} each.`, para`${c.friend.run} has ${given(purseQ)} and wants as many tickets as ${c.friend.they} can buy.`],
    }[frame as "most"];
    const question = {
      "how-many": para`How many ${asked(c.thing.plural)} can ${c.friend.they} ${key("buy")}?`,
      most: para`What is the ${key("greatest number")} of ${asked(c.thing.plural)} you can buy?`,
      "left-after": para`How much money is ${asked("left over")} afterwards?`,
      "pocket-money": para`How much pocket money is ${asked("left")} afterwards?`,
      tickets: para`How many ${asked("tickets")} can ${c.friend.they} buy?`,
    }[frame as "most"];
    const fits = step(`${major(each)} fits into ${major(purse)} ${countOf} whole times, with a little left.`, `${major(purse - rest)} ÷ ${major(each)}`, countOf, "item", "count");
    const remainder = moneyStep(ctx, `${countOf} cost ${major(countOf * each)}, so take that from the purse.`, `${major(purse)} − ${countOf} × ${major(each)}`, rest, "left");
    const target = asksLeft ? leftQ : countQ;
    const slips = asksLeft
      ? [mistake(each - rest, "Close: that's how much more you would need for one more.", 1), mistake(countOf * each, "That's the money spent, not the money left.", 1)]
      : [mistake(countOf + 1, "That counts one you can't quite pay for. Only whole ones you can afford.", 0), mistake(countOf - 1, "That's one too few: there is enough money for another.", 0)];
    return {
      story,
      question,
      quantities: asksLeft ? [purseQ, eachQ, countQ, leftQ] : [purseQ, eachQ, countQ],
      asked: target,
      equations: [
        equation("count = the whole number of times the price goes into the money", ["count", "purse", "each"], (v) => v.count - Math.floor(v.purse / v.each + 1e-9)),
        ...(asksLeft ? [equation("left = money − count × price", ["left", "purse", "count", "each"], (v) => v.left - (v.purse - v.count * v.each))] : []),
      ],
      relations: relations(asksLeft ? "left = money − (how many × price)" : "how many = how many times the price fits into the money", ["answer = money × price", "Multiplying makes a number far too big."], ["answer = money − price", "That takes away only one."]),
      steps: asksLeft ? [fits, remainder] : [fits],
      idea: "How many can you afford? See how many times the price fits in the money; what doesn't fit is left over.",
      hints: ["How much does just one cost?", "How many of those can you pay for before the money runs short?"],
      mistakes: nearMistakes(target.value, slips),
      keyWords: ["each", "as many as", "left", "most"],
      answer: asksLeft ? asMoney(ctx, rest) : asCount(countOf),
      scene: {
        groups: [{ object: c.thing.id, label: c.thing.name, count: sceneOf(countOf), arrangement: "row" }],
        props: {
          "how-many": [propWith("piggy-bank", purseQ)],
          most: [propWith("coins", purseQ)],
          "left-after": [propWith("till", eachQ)],
          "pocket-money": [propWith("piggy-bank", purseQ)],
          tickets: [propWith("price-tag", eachQ)],
        }[frame as "most"],
        people: c.people,
      },
    };
  },
};

/* ---------- The price of one ---------- */

const priceOfOne: Generator = {
  id: "primary.money.price-of-one",
  level: "primary",
  topic: "money",
  title: "What does one cost?",
  frames: ["pack", "tickets", "party-bags", "crate", "bill"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const n = howMany(ctx);
    const each = price(ctx, true);
    const total = n * each;
    const nQ = quantity("n", frame === "tickets" ? "tickets" : frame === "bill" ? "people" : c.thing.plural, n, "item");
    const totalQ = money(ctx, "total", frame === "bill" ? "the bill" : "the total cost", total);
    const eachQ = money(ctx, "each", frame === "bill" ? "what each person pays" : `price of one ${c.thing.name}`, each, "asked");
    const both = `${shown(n)} ${c.thing.plural}`;
    const story: Paragraph[] = {
      pack: [para`A pack of ${given(nQ, both)} costs ${given(totalQ)}.`, para`Every ${c.thing.name} in the pack costs the same.`],
      tickets: [para`${c.friend.run} bought ${given(nQ, `${shown(n)} tickets`)} for ${w.places[2]}, and paid ${given(totalQ)} in all.`, para`The tickets all had the same price.`],
      "party-bags": [para`${c.local.name}, ${c.local.role}, put ${given(nQ, both)} into party bags and was charged ${given(totalQ)}.`, para`${c.local.They} ${c.local.does("say")} each one cost the same.`],
      crate: [para`${c.youRun}, you sold ${given(nQ, both)} ${w.at} and took ${given(totalQ)}.`, para`You charged the same price for each one.`],
      bill: [para`${c.friend.run} and friends had a meal, and the bill came to ${given(totalQ)}.`, para`There were ${given(nQ, `${shown(n)} people`)}, and they shared the bill equally.`],
    }[frame as "pack"];
    const question = {
      pack: para`How much does ${key("one")} ${asked(c.thing.name)} cost?`,
      tickets: para`How much did ${key("one")} ${asked("ticket")} cost?`,
      "party-bags": para`How much does ${key("one")} ${asked(c.thing.name)} cost?`,
      crate: para`How much did you charge for ${key("one")} ${asked(c.thing.name)}?`,
      bill: para`How much does ${key("each")} ${asked("person")} pay?`,
    }[frame as "pack"];
    const slips = [
      mistake(total - n, "That takes the number of things away from the cost. Sharing a cost equally is dividing.", 0),
      mistake(total, "That's what all of them cost together. One costs less, so share it out.", 0),
      mistake(total * n, "That multiplies. Each one costs less than the whole, so divide.", 0),
    ];
    return {
      story,
      question,
      quantities: [nQ, totalQ, eachQ],
      asked: eachQ,
      equations: [equation("total = how many × price of one", ["total", "n", "each"], (v) => v.total - v.n * v.each)],
      relations: relations("price of one = total ÷ how many", ["price of one = total × how many", "That would make one cost more than all of them."], ["price of one = total − how many", "Money and counts can't be taken away from each other."]),
      steps: [moneyStep(ctx, `Share ${major(total)} equally between ${n}.`, `${major(total)} ÷ ${n}`, each, "each")],
      idea: "If each costs the same, the price of one is the total shared equally: divide.",
      hints: [`Would one cost more or less than all ${n}?`, `Try it backwards: what price times ${n} makes the total?`],
      mistakes: nearMistakes(each, slips),
      keyWords: ["each", "same", "equally", "one"],
      answer: asMoney(ctx, each),
      scene: {
        groups: [{ object: c.thing.id, label: c.thing.name, count: sceneOf(n), arrangement: "row" }],
        props: {
          pack: [propWith("price-tag", totalQ)],
          tickets: [propWith("receipt", totalQ)],
          "party-bags": [plainProp("shopping-bag"), propWith("receipt", totalQ)],
          crate: [propWith("till", totalQ)],
          bill: [propWith("receipt", totalQ)],
        }[frame as "pack"],
        people: c.people,
      },
    };
  },
};

/* ---------- Buying several and paying with a note ---------- */

const shoppingChange: Generator = {
  id: "primary.money.shopping-change",
  level: "primary",
  topic: "money",
  title: "The shopping trip",
  frames: ["market", "bake-sale", "workshop", "school-fair", "late-shop"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const n = howMany(ctx);
    const each = price(ctx, true);
    const spent = n * each;
    const paid = noteAbove(ctx, spent);
    const back = paid - spent;
    const nQ = quantity("n", c.thing.plural, n, "item");
    const eachQ = money(ctx, "each", `price of one ${c.thing.name}`, each);
    const spentQ = money(ctx, "spent", "the cost of them all", spent, "between");
    const paidQ = money(ctx, "paid", "the money handed over", paid);
    const changeQ = money(ctx, "change", "the change", back, "asked");
    const bought = `${shown(n)} ${c.thing.plural}`;
    const story: Paragraph[] = {
      market: [para`${w.moments[0]}, ${c.friend.run} buys ${given(nQ, bought)} at ${given(eachQ)} each.`, para`${c.friend.They} ${c.friend.does("pay")} with ${given(paidQ)}.`],
      "bake-sale": [para`At the bake sale ${w.at}, ${c.local.name} sells ${given(nQ, bought)} to you, ${given(eachQ)} each.`, para`You hand over ${given(paidQ)}.`],
      workshop: [para`${c.friend.run} needs ${given(nQ, bought)} for a project. A shop ${w.at} sells them for ${given(eachQ)} each.`, para`${c.friend.They} ${c.friend.does("pay")} with ${given(paidQ)}.`],
      "school-fair": [para`${c.youRun}, you buy ${given(nQ, bought)} at the school fair, ${given(eachQ)} each.`, para`You give the stallholder ${given(paidQ)}.`],
      "late-shop": [para`Just before closing, ${c.friend.run} grabs ${given(nQ, bought)}. Each costs ${given(eachQ)}.`, para`${c.friend.They} ${c.friend.does("put")} down ${given(paidQ)}.`],
    }[frame as "market"];
    const question = {
      market: para`How much ${asked("change")} ${c.friend.ask(false)} get ${key("back")}?`,
      "bake-sale": para`How much ${asked("change")} should ${c.local.name} give you?`,
      workshop: para`How much ${asked("change")} ${c.friend.ask(false)} get?`,
      "school-fair": para`How much ${asked("change")} do you get ${key("back")}?`,
      "late-shop": para`How much ${asked("money")} ${c.friend.ask(false)} get ${key("back")}?`,
    }[frame as "market"];
    const slips = [
      mistake(paid - each, "That takes away the price of only one. Work out the cost of all of them first.", 1),
      mistake(spent, "That's what they cost altogether, not the change.", 1),
      mistake(paid + spent, "That adds the cost to the money handed over. Change is what's left after paying.", 1),
    ];
    return {
      story,
      question,
      quantities: [nQ, eachQ, spentQ, paidQ, changeQ],
      asked: changeQ,
      equations: [
        equation("cost of them all = how many × price of one", ["spent", "n", "each"], (v) => v.spent - v.n * v.each),
        equation("change = handed over − cost of them all", ["change", "paid", "spent"], (v) => v.change - (v.paid - v.spent)),
      ],
      relations: relations("change = handed over − (how many × price of one)", ["change = handed over − price of one", "That only pays for one of them."], ["change = handed over + how many × price of one", "Paying doesn't make the money you hand over grow."]),
      steps: [moneyStep(ctx, `${n} at ${major(each)} each.`, `${n} × ${major(each)}`, spent, "spent"), moneyStep(ctx, "Take that from the money handed over.", `${major(paid)} − ${major(spent)}`, back, "change")],
      idea: "Two steps: first what they all cost, then what's left of the money handed over.",
      hints: ["What do they all cost together?", "Then take that away from what was handed over."],
      mistakes: nearMistakes(back, slips),
      keyWords: ["each", "pay", "change", "back"],
      answer: asMoney(ctx, back),
      scene: {
        groups: [{ object: c.thing.id, label: c.thing.name, count: sceneOf(n), arrangement: "row" }],
        props: {
          market: [plainProp("shopping-bag"), propWith("price-tag", eachQ)],
          "bake-sale": [propWith("price-tag", eachQ)],
          workshop: [propWith("till", paidQ)],
          "school-fair": [propWith("coins", paidQ)],
          "late-shop": [plainProp("receipt")],
        }[frame as "market"],
        people: c.people,
      },
      diagram: { kind: "coins", paid, cost: spent, currency: ctx.currency },
    };
  },
};

export const MONEY: Generator[] = [change, totalCost, afford, priceOfOne, shoppingChange];
