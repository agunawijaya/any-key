import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import { shown } from "../../numbers";
import type { Draft, Generator, MakeContext, Paragraph, PropKind, Run } from "../../types";
import { worldOf } from "../../worlds";
import { nearMistakes, plainProp, propWith } from "./support";

/*
 * Place value: what a digit is worth, how many hundreds, tens and ones make a
 * number, the biggest or smallest number from a few digit cards, and rounding
 * a count in a story. The player's number size sets how far the digits reach:
 * 9 stays within two places, 99 reaches hundreds up to four, 443 all the way
 * to nine hundred and ninety-nine (or four digits where a digit is the point).
 */

/** How many digits a number may have for the player's chosen size. */
const digitCount = (ctx: MakeContext) => (ctx.numberSize === 9 ? 2 : ctx.numberSize === 99 ? 3 : 4);

/** The largest number of boxes of a hundred a story may use. */
const mostHundreds = (ctx: MakeContext) => (ctx.numberSize === 9 ? 0 : ctx.numberSize === 99 ? 4 : 9);

const lots = (n: number, one: string, many: string) => `${shown(n)} ${n === 1 ? one : many}`;

/** "a, b and c" as runs, so each part can carry its own mark. */
function listOf(items: Run[]): Run[] {
  return items.flatMap((item, i) => (i === 0 ? [item] : [i === items.length - 1 ? " and " : ", ", item]));
}

type Parts = Omit<Draft, "answer"> & { value: number };

/** Whole-number answers, exact: place value has one right number. */
function draft({ value, ...rest }: Parts): Draft {
  return { ...rest, answer: { kind: "number", value, unit: "item", form: "whole", tolerance: { kind: "exact" }, units: ["item"] } };
}

/* ---------- Boxes of a hundred, bags of ten, loose ones ---------- */

const build: Generator = {
  id: "primary.place-value.build",
  level: "primary",
  topic: "place-value",
  title: "Boxes, bags and loose ones",
  frames: ["packing", "stockroom", "collection", "harvest", "delivery"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const topHundreds = mostHundreds(ctx);
    const h = topHundreds ? between(ctx.rng, 1, topHundreds) : 0;
    const t = between(ctx.rng, 1, 9);
    const o = between(ctx.rng, 1, 9);
    const total = h * 100 + t * 10 + o;
    const { big, small } = {
      packing: { big: ["box", "boxes"], small: ["bag", "bags"] },
      stockroom: { big: ["crate", "crates"], small: ["sack", "sacks"] },
      collection: { big: ["jar", "jars"], small: ["pot", "pots"] },
      harvest: { big: ["basket", "baskets"], small: ["bundle", "bundles"] },
      delivery: { big: ["carton", "cartons"], small: ["packet", "packets"] },
    }[frame as "packing"];

    const hundreds = quantity("hundreds", `${big[1]} of 100`, h, "item");
    const tens = quantity("tens", `${small[1]} of 10`, t, "item");
    const ones = quantity("ones", `loose ${c.thing.plural}`, o, "item");
    const hundredsWorth = quantity("hundreds-worth", `${c.thing.plural} in the ${big[1]}`, h * 100, "item", "between");
    const tensWorth = quantity("tens-worth", `${c.thing.plural} in the ${small[1]}`, t * 10, "item", "between");
    const all = quantity("total", `${c.thing.plural} altogether`, total, "item", "asked");

    const counted = [
      ...(h ? [given(hundreds, lots(h, big[0], big[1]))] : []),
      given(tens, lots(t, small[0], small[1])),
      given(ones, `${o} loose ${o === 1 ? c.thing.name : c.thing.plural}`),
    ];
    const rule = `every ${big[0]} holds 100 and every ${small[0]} holds 10`;
    const smallRule = `every ${small[0]} holds 10`;
    const holds = h ? rule : smallRule;
    const story: Paragraph[] = {
      packing: [para`${w.moments[0]}, ${c.friend.run} packed ${c.thing.plural} ${w.at}: ${holds}.`, para`${c.friend.They} ended up with ${listOf(counted)}.`],
      stockroom: [para`${c.local.name}, ${c.local.role}, counted the stock of ${c.thing.plural}. ${holds[0].toUpperCase() + holds.slice(1)}.`, para`On the shelf there were ${listOf(counted)}.`],
      collection: [para`${c.youRun}, you sort a bag of ${c.thing.plural} into ${h ? `${big[1]} and ` : ""}${small[1]}: ${holds}.`, para`When you finish there are ${listOf(counted)}.`],
      harvest: [para`${w.moments[2]}, ${c.friend.run} and ${c.local.name} tied up the ${c.thing.plural} for the basket: ${holds}.`, para`In the end they had ${listOf(counted)}.`],
      delivery: [para`A van delivery for ${c.local.name} arrived ${w.at}: ${holds}.`, para`The note lists ${listOf(counted)}.`],
    }[frame as "packing"];
    const question = {
      packing: para`How many ${asked(c.thing.plural)} is that ${key("altogether")}?`,
      stockroom: para`How many ${asked(c.thing.plural)} are there ${key("in all")}?`,
      collection: para`How many ${asked(c.thing.plural)} do you have ${key("altogether")}?`,
      harvest: para`How many ${asked(c.thing.plural)} did they ${key("count")} in all?`,
      delivery: para`How many ${asked(c.thing.plural)} came ${key("in all")}?`,
    }[frame as "packing"];

    const tensLine = step(`Each ${small[0]} holds 10.`, `${t} × 10`, t * 10, "item", "tens-worth");
    const hundredsLine = step(`Each ${big[0]} holds 100.`, `${h} × 100`, h * 100, "item", "hundreds-worth");
    const addLine = step(`Add the parts and the loose ones.`, h ? `${h * 100} + ${t * 10} + ${o}` : `${t * 10} + ${o}`, total, "item", "total");
    const slips = [
      mistake(h + t + o, `That counts the ${h ? "boxes, bags" : "bags"} and loose ones as if each were one ${c.thing.name}. A ${small[0]} holds 10.`, h ? 2 : 1),
      mistake(h ? h * 100 + t + o : t + o, `Close: the ${small[1]} are worth 10 each, not 1.`, 0),
      ...(h ? [mistake(h * 10 + t * 100 + o, "Careful: a big one holds 100 and a small one holds 10, not the other way round.", 0)] : []),
    ];
    const countable = !h && total <= 40;
    return draft({
      story,
      question,
      quantities: [...(h ? [hundreds, hundredsWorth] : []), tens, tensWorth, ones, all],
      asked: all,
      equations: [
        ...(h ? [equation("hundreds' worth = boxes × 100", ["hundreds-worth", "hundreds"], (v) => v["hundreds-worth"] - v.hundreds * 100)] : []),
        equation("tens' worth = bags × 10", ["tens-worth", "tens"], (v) => v["tens-worth"] - v.tens * 10),
        equation(h ? "total = hundreds' worth + tens' worth + loose" : "total = tens' worth + loose", ["total", ...(h ? ["hundreds-worth"] : []), "tens-worth", "ones"], (v) => v.total - (v["hundreds-worth"] ?? 0) - v["tens-worth"] - v.ones),
      ],
      relations: relations(h ? "altogether = boxes × 100 + bags × 10 + loose" : "altogether = bags × 10 + loose", [
        "altogether = boxes + bags + loose",
        "That counts each box and bag as one thing.",
      ], [h ? "altogether = boxes × 10 + bags × 100" : "altogether = bags + loose × 10", "The big containers hold the big number."]),
      steps: [...(h ? [hundredsLine] : []), tensLine, addLine],
      idea: "Each place has its own worth: a hundred, a ten, a one. Work out each part, then put them together.",
      hints: [`How many ${c.thing.plural} does one ${small[0]} hold?`, `Work out the ${small[1]}${h ? ` and the ${big[1]}` : ""} first, one at a time. Then add the loose ones.`],
      mistakes: nearMistakes(total, slips),
      keyWords: ["holds", "loose", "altogether", "in all"],
      value: total,
      scene: {
        groups: countable
          ? [{ object: c.thing.id, label: c.thing.name, count: 10, groups: t, arrangement: "bags" }, { object: c.thing.id, label: c.thing.name, count: o, arrangement: "loose" }]
          : [],
        props: countable ? undefined : [plainProp({ packing: h ? "shipping-crate" : "shopping-bag", stockroom: h ? "shipping-crate" : "soil-sacks", collection: "counter-bag", harvest: "shopping-bag", delivery: "delivery-van" }[frame as "packing"] as PropKind)],
        caption: countable ? undefined : `${h ? `${h} of 100, ` : ""}${t} of 10 and ${o} on their own`,
        people: c.people,
      },
      diagram: {
        kind: "bar",
        parts: [...(h ? [{ value: h * 100, label: String(h * 100), ref: "hundreds-worth" }] : []), { value: t * 10, label: String(t * 10), ref: "tens-worth" }, { value: o, label: String(o), ref: "ones" }],
        whole: { value: total, label: "?", ref: "total" },
        unknown: "whole",
      },
    });
  },
};

/* ---------- What a digit is worth ---------- */

/** A number whose digits are random, the first not zero, and `digit` appears exactly once in it. */
function numberWithOnce(ctx: MakeContext, length: number, digit: number, at: number): number {
  const others = Array.from({ length: 10 }, (_, d) => d).filter((d) => d !== digit);
  const digits = Array.from({ length }, (_, i) => (i === at ? digit : ctx.rng.pick(i === 0 ? others.filter((d) => d !== 0) : others)));
  return Number(digits.join(""));
}

const placeOfDigit = (n: number, digit: number) => 10 ** (String(n).length - 1 - String(n).indexOf(String(digit)));

const PLACE_NAMES: Record<number, string> = { 1: "ones", 10: "tens", 100: "hundreds", 1000: "thousands" };

const digitWorth: Generator = {
  id: "primary.place-value.digit-worth",
  level: "primary",
  topic: "place-value",
  title: "What a digit is worth",
  frames: ["locker", "parcel-tag", "scoreboard", "counter", "index-card"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const length = digitCount(ctx);
    // The ones place is the plain case, so it comes up now and then; the other places are the lesson.
    const at = ctx.rng.float() < 0.2 ? length - 1 : between(ctx.rng, 0, length - 2);
    const digit = between(ctx.rng, 1, 9);
    const n = numberWithOnce(ctx, length, digit, at);
    const place = placeOfDigit(n, digit);
    const worth = digit * place;
    const number = quantity("number", "the number", n, "item");
    const digitQ = quantity("digit", "the digit", digit, "item");
    const placeQ = quantity("place", "the place value of the digit", place, "item", "between");
    const worthQ = quantity("worth", "what the digit is worth", worth, "item", "asked");
    const story = {
      locker: [para`${c.friend.run}'s locker ${w.at} is number ${given(number)}.`, para`${c.friend.They} ${c.friend.does("say")} the digit ${given(digitQ)} is the lucky one.`],
      "parcel-tag": [para`${c.local.name}, ${c.local.role}, stuck a tag reading ${given(number)} on a parcel.`, para`Someone has circled the digit ${given(digitQ)} in red pen.`],
      scoreboard: [para`${w.moments[1]}, the scoreboard counted up to ${given(number)} ${c.thing.plural}.`, para`${c.friend.run} points at the digit ${given(digitQ)} and wonders about it.`],
      counter: [para`The counter on an old machine ${w.at} reads ${given(number)}.`, para`The digit ${given(digitQ)} is the one that keeps sticking.`],
      "index-card": [para`${c.friend.run} wrote ${given(number)} on an index card for ${c.local.name}.`, para`${c.local.name} puts a finger on the digit ${given(digitQ)}.`],
    }[frame as "locker"];
    const question = {
      locker: para`What is that digit ${key("worth")} in the locker number?`,
      "parcel-tag": para`What is the circled digit ${key("worth")} in the number?`,
      scoreboard: para`What is that digit ${key("worth")} in the ${asked("score")}?`,
      counter: para`How much is that digit ${key("worth")} in the number on the counter?`,
      "index-card": para`What is that digit ${key("worth")} in the number on the card?`,
    }[frame as "locker"];
    const placeName = PLACE_NAMES[place];
    return draft({
      story,
      question,
      quantities: [number, digitQ, placeQ, worthQ],
      asked: worthQ,
      equations: [
        equation("place value = the place the digit sits in", ["place", "number", "digit"], (v) => v.place - placeOfDigit(v.number, v.digit)),
        equation("worth = digit × place value", ["worth", "digit", "place"], (v) => v.worth - v.digit * v.place),
      ],
      relations: relations("worth = the digit × the value of its place", ["worth = the digit itself", "A digit is worth more than itself when it sits further left."], ["worth = the digit + its place", "Each place multiplies the digit; it doesn't add to it."]),
      steps: [
        step(`The ${digit} sits in the ${placeName} place. Find what one in that place is worth.`, `10 ^ ${String(n).length - 1 - String(n).indexOf(String(digit))}`, place, "item", "place"),
        step(`There are ${digit} of them.`, `${digit} × ${shown(place)}`, worth, "item", "worth"),
      ],
      idea: "A digit's worth depends on where it stands: the same 7 is 7, 70 or 700.",
      hints: [`Which place is the ${digit} in: ones, tens, hundreds?`, "Count the places from the right, starting at ones."],
      mistakes: nearMistakes(worth, [
        mistake(digit, "That's the digit by itself. Its place makes it worth more.", 1),
        mistake(digit * place * 10, "That's one place too far left. Count from the ones place on the right.", 0),
        ...(place > 1 ? [mistake((digit * place) / 10, "That's one place too far right. Count from the ones place on the right.", 0)] : []),
      ]),
      keyWords: ["worth", "digit"],
      value: worth,
      scene: { groups: [], props: [propWith(frame === "scoreboard" ? "scoreboard" : "number-cards", undefined, shown(n))], caption: `The number ${shown(n)}, with the ${digit} picked out`, people: c.people },
    });
  },
};

/* ---------- Biggest and smallest from digit cards ---------- */

/** The biggest or smallest number that uses every digit once, never starting with zero. */
function arranged(digits: number[], biggest: boolean): number {
  const sorted = [...digits].sort((a, b) => (biggest ? b - a : a - b));
  if (!biggest && sorted[0] === 0) {
    const firstReal = sorted.findIndex((d) => d !== 0);
    [sorted[0], sorted[firstReal]] = [sorted[firstReal], sorted[0]];
  }
  return Number(sorted.join(""));
}

const digitCards: Generator = {
  id: "primary.place-value.digit-cards",
  level: "primary",
  topic: "place-value",
  title: "Biggest and smallest",
  frames: ["cards", "tiles", "door-sign", "magnets", "stamps"],
  make(ctx, frame) {
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const length = digitCount(ctx);
    const biggest = ctx.rng.float() < 0.5;
    const withZero = !biggest && length >= 3 && ctx.rng.float() < 0.4;
    const pool = ctx.rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, withZero ? length - 1 : length);
    const digits = ctx.rng.shuffle(withZero ? [0, ...pool] : pool);
    const cards = digits.map((d, i) => quantity(`card${i}`, `card ${i + 1}`, d, "item", "given"));
    const result = arranged(digits, biggest);
    const answerQ = quantity("result", `the ${biggest ? "biggest" : "smallest"} number`, result, "item", "asked");
    const list = listOf(cards.map((q) => given(q)));
    const zeroRule = withZero ? " A number may not start with 0." : "";
    const word = biggest ? "biggest" : "smallest";
    const story = {
      cards: [para`${c.friend.run} has ${length} number cards: ${list}.`, para`${c.friend.They} ${c.friend.does("lay")} every card in a row, using each one once, to make a number.${zeroRule}`],
      tiles: [para`${c.local.name}, ${c.local.role}, has ${length} number tiles: ${list}.`, para`The tiles go side by side to spell one number, and each tile is used once.${zeroRule}`],
      "door-sign": [para`The door sign ${w.at} has movable digits: ${list}.`, para`${c.friend.run} must hang all of them, each once, to show a number.${zeroRule}`],
      magnets: [para`On the fridge, ${c.friend.run} has magnetic digits: ${list}.`, para`${c.friend.They} ${c.friend.does("line")} up every magnet once to make one number.${zeroRule}`],
      stamps: [para`${c.youRun}, you have rubber stamps for the digits ${list}.`, para`You stamp each one once, side by side, to print a house number.${zeroRule}`],
    }[frame as "cards"];
    const question = {
      cards: para`What is the ${asked(word)} number ${c.friend.they} can make?`,
      tiles: para`What is the ${asked(word)} number the tiles can spell?`,
      "door-sign": para`What is the ${asked(word)} number ${c.friend.run} can show?`,
      magnets: para`What is the ${asked(word)} number the magnets can make?`,
      stamps: para`What is the ${asked(word)} house number you can print?`,
    }[frame as "cards"];
    const order = String(result).split("").join(", ");
    const slips = [
      mistake(arranged(digits, !biggest), `That's the ${biggest ? "smallest" : "biggest"}. The question wants the ${word}.`, 0),
      mistake(Number(digits.join("")), "That uses the cards in the order they were given. Put them in the best order.", 0),
      ...(withZero ? [mistake(Number([...digits].sort((a, b) => a - b).join("")), "A number can't start with 0, or it turns into a shorter number.", 0)] : []),
    ];
    return draft({
      story,
      question,
      quantities: [...cards, answerQ],
      asked: answerQ,
      equations: [equation(`the ${word} number from the cards`, [...cards.map((q) => q.id), "result"], (v) => v.result - arranged(cards.map((q) => v[q.id]), biggest))],
      relations: relations(biggest ? "biggest number = biggest digit in the highest place, and so on down" : "smallest number = smallest digit in the highest place, and so on down", [
        biggest ? "biggest number = the digits in the order given" : "smallest number = the digits in the order given",
        "The order the cards are given in is just luck.",
      ], [biggest ? "biggest number = the smallest digits first" : "smallest number = the biggest digits first", "The leftmost digit is worth the most, so it decides."]),
      steps: [step(`Place the digits in the order ${order}, so the leftmost place gets the ${biggest ? "biggest" : "smallest"} one that is allowed.`, String(result).split("").map((d, i, a) => `${d} × ${10 ** (a.length - 1 - i)}`).join(" + "), result, "item", "result")],
      idea: "The leftmost place is worth the most, so it decides how big a number is.",
      hints: [`Which place is worth the most: the leftmost or the rightmost?`, biggest ? "Put the biggest digit there first." : "Put the smallest digit there first, as long as it isn't zero."],
      mistakes: nearMistakes(result, slips),
      keyWords: ["biggest", "smallest", "each once"],
      value: result,
      scene: { groups: [], props: [propWith("number-cards", undefined, digits.join(" "))], caption: `Digits ${digits.join(", ")}`, people: c.people },
    });
  },
};

/* ---------- Bundles of ten or a hundred ---------- */

const bundles: Generator = {
  id: "primary.place-value.bundles",
  level: "primary",
  topic: "place-value",
  title: "Full bundles and left-overs",
  frames: ["full-bags", "left-over", "bags-needed", "towers"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const size = ctx.numberSize > 9 && ctx.rng.float() < 0.4 ? 100 : 10;
    const full = between(ctx.rng, 2, size === 10 ? 9 : ctx.numberSize === 99 ? 4 : 9);
    const rest = between(ctx.rng, 1, size - 1);
    const n = full * size + rest;
    const nQ = quantity("n", `${c.thing.plural} in all`, n, "item");
    const sizeQ = quantity("size", `${c.thing.plural} in each ${frame === "towers" ? "tower" : "bag"}`, size, "item");
    const fullQ = quantity("full", frame === "towers" ? "full towers" : "full bags", full, "item", frame === "full-bags" || frame === "towers" ? "asked" : "between");
    const restQ = quantity("rest", `${c.thing.plural} left over`, rest, "item", frame === "left-over" ? "asked" : "between");
    const needQ = quantity("needed", "bags needed", full + 1, "item", "asked");
    const target = frame === "left-over" ? restQ : frame === "bags-needed" ? needQ : fullQ;
    const holder = frame === "towers" ? "tower" : "bag";
    const story = {
      "full-bags": [para`${c.friend.run} has ${given(nQ, `${shown(n)} ${c.thing.plural}`)} ${w.at} to put into bags.`, para`Each bag holds exactly ${given(sizeQ)}, and ${c.friend.they} ${c.friend.does("fill")} a bag only when it is full.`],
      "left-over": [para`${w.moments[0]}, ${c.local.name}, ${c.local.role}, counted ${given(nQ, `${shown(n)} ${c.thing.plural}`)}.`, para`They are packed into bags of ${given(sizeQ)}, and whatever doesn't fill a bag stays loose.`],
      "bags-needed": [para`${c.youRun}, you must carry ${given(nQ, `${shown(n)} ${c.thing.plural}`)} home.`, para`A bag holds ${given(sizeQ)} at most, and bags can be left partly full.`],
      towers: [para`${c.friend.run} stacks ${given(nQ, `${shown(n)} ${c.thing.plural}`)} into towers of ${given(sizeQ)}.`, para`${c.friend.They} only ${c.friend.does("count")} a tower once it is complete.`],
    }[frame as "towers"];
    const question = {
      "full-bags": para`How many ${asked("full bags")} can ${c.friend.they} make?`,
      "left-over": para`How many ${asked(c.thing.plural)} are ${key("left over")}, not in a bag?`,
      "bags-needed": para`What is the smallest number of ${asked("bags")} that will ${key("carry")} them all?`,
      towers: para`How many ${asked("full towers")} are there?`,
    }[frame as "towers"];
    const fullStep = step(`${size} goes into ${shown(n)} ${full} times, with ${rest} left over.`, `${shown(n - rest)} ÷ ${size}`, full, "item", "full");
    const stepsFor = {
      "full-bags": [fullStep],
      towers: [fullStep],
      "left-over": [fullStep, step(`Take away what the full ${holder}s hold. What is left is loose.`, `${shown(n)} − ${full} × ${size}`, rest, "item", "rest")],
      "bags-needed": [fullStep, step(`The ${rest} left over still need one more bag.`, `${full} + 1`, full + 1, "item", "needed")],
    }[frame as "towers"];
    const slips = {
      "full-bags": [mistake(full + 1, "That counts the bag that isn't full. Only full bags count here.", 0), mistake(rest, "That's the number left over, not the full bags.", 0)],
      towers: [mistake(full + 1, "That counts the tower that isn't finished. Only complete towers count.", 0), mistake(rest, "That's the number left over, not the towers.", 0)],
      "left-over": [mistake(full, "That's how many full bags there are. The question asks about the ones left over.", 1), mistake(size - rest, "Close: that's how many more would fill the last bag.", 1)],
      "bags-needed": [mistake(full, "That leaves the last loose ones without a bag. Bags can be part full.", 1), mistake(rest, "That's the number left over, not the bags.", 1)],
    }[frame as "towers"];
    return draft({
      story,
      question,
      quantities: frame === "left-over" ? [nQ, sizeQ, fullQ, restQ] : frame === "bags-needed" ? [nQ, sizeQ, fullQ, needQ] : [nQ, sizeQ, fullQ],
      asked: target,
      equations: [
        equation("full = the whole number of times size goes into total", ["full", "n", "size"], (v) => v.full - Math.floor(v.n / v.size + 1e-9)),
        ...(frame === "left-over" ? [equation("left over = total − full × size", ["rest", "n", "full", "size"], (v) => v.rest - (v.n - v.full * v.size))] : []),
        ...(frame === "bags-needed" ? [equation("bags needed = full bags + 1, since some are left", ["needed", "full"], (v) => v.needed - (v.full + 1))] : []),
      ],
      relations: relations(
        frame === "left-over" ? "left over = total − full bags × size" : frame === "bags-needed" ? "bags needed = full bags + one more for the rest" : "full = how many times the size goes into the total",
        ["answer = total × size", "Multiplying makes a bigger number than the total."],
        ["answer = total − size", "That takes away just one bag's worth."],
      ),
      steps: stepsFor,
      idea: "Dividing by ten or a hundred tells you how many full bundles there are; what doesn't fit is the remainder.",
      hints: [`How many ${c.thing.plural} does one ${holder} take?`, "How many times does that go into the total without going over?"],
      mistakes: nearMistakes(target.value, slips),
      keyWords: ["each", "full", "left over", "bag", "holds"],
      value: target.value,
      scene: { groups: [], props: [propWith(frame === "towers" ? "stacked-cups" : "shopping-bag", undefined, `${size} each`)], caption: `${shown(n)} ${c.thing.plural}, ${holder}s of ${size}`, people: c.people },
    });
  },
};

/* ---------- Rounding a count in a story ---------- */

const rounding: Generator = {
  id: "primary.place-value.rounding",
  level: "primary",
  topic: "place-value",
  title: "About how many?",
  frames: ["crowd", "stock", "steps", "seeds", "pages"],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const base = ctx.numberSize === 9 ? 10 : ctx.rng.pick(ctx.numberSize === 99 ? [10, 100] : [10, 100, 1000]);
    const top = ctx.numberSize === 9 ? 99 : ctx.numberSize === 99 ? 999 : 9999;
    const n = nearestNoMidpoint(ctx, Math.max(base + 1, 11), top, base);
    const rounded = base * Math.round(n / base);
    const lower = base * Math.floor(n / base);
    const upper = lower + base;
    const nQ = quantity("n", frame === "crowd" ? "people counted" : `${c.thing.plural} counted`, n, "item");
    const baseQ = quantity("base", "what to round to", base, "item");
    const lowerQ = quantity("lower", "the round number just below", lower, "item", "between");
    const upperQ = quantity("upper", "the round number just above", upper, "item", "between");
    const answerQ = quantity("rounded", "the rounded number", rounded, "item", "asked");
    const count = given(nQ, shown(n));
    const rule = para`The sign only gives numbers to the nearest ${given(baseQ, shown(base))}.`;
    const story = {
      crowd: [para`${w.moments[1]}, a gate clicker counted ${count} people going in ${w.at}.`, rule],
      stock: [para`${c.local.name}, ${c.local.role}, counted ${count} ${c.thing.plural} in the back room.`, rule],
      steps: [para`${c.friend.run} wore a step counter all week, and it said ${count} steps by Friday.`, para`The school chart only shows steps to the nearest ${given(baseQ, shown(base))}.`],
      seeds: [para`${c.youRun}, you counted ${count} ${c.thing.name} seeds in the seed bag.`, para`The label on the bag gives the number to the nearest ${given(baseQ, shown(base))}.`],
      pages: [para`${c.friend.run}'s notebook has ${count} pages.`, para`The shop's price list rounds page counts to the nearest ${given(baseQ, shown(base))}.`],
    }[frame as "crowd"];
    const question = {
      crowd: para`What number goes on the ${key("sign")}?`,
      stock: para`What number goes on the ${key("sign")}?`,
      steps: para`What ${asked("number of steps")} goes on the chart?`,
      seeds: para`What number goes on the ${key("label")}?`,
      pages: para`How many ${asked("pages")} does the price list show?`,
    }[frame as "crowd"];
    const other = base === 10 ? 100 : base / 10;
    const roundedOther = other * Math.round(n / other);
    const slips = [
      mistake(rounded === upper ? lower : upper, `That's the other round number. Check which one ${shown(n)} is closer to.`, 2),
      mistake(roundedOther, `That rounds to the nearest ${shown(other)}. The sign wants the nearest ${shown(base)}.`, 2),
    ];
    return draft({
      story,
      question,
      quantities: [nQ, baseQ, lowerQ, upperQ, answerQ],
      asked: answerQ,
      equations: [
        equation("lower = base × (how many whole bases fit in the number)", ["lower", "n", "base"], (v) => v.lower - v.base * Math.floor(v.n / v.base + 1e-9)),
        equation("upper = lower + base", ["upper", "lower", "base"], (v) => v.upper - v.lower - v.base),
        equation("rounded = whichever of lower and upper is nearer to the number", ["rounded", "n", "lower", "upper"], (v) => v.rounded - (v.n - v.lower < v.upper - v.n ? v.lower : v.upper)),
      ],
      relations: relations("rounded = the nearer of the two round numbers on each side", ["rounded = always the round number above", "Rounding up is only for numbers halfway or past halfway."], ["rounded = always the round number below", "Rounding down is only for numbers before halfway."]),
      steps: [
        step("Find the round number just below.", `${lower / base} × ${shown(base)}`, lower, "item", "lower"),
        step("The next round number is one more step up.", `${shown(lower)} + ${shown(base)}`, upper, "item", "upper"),
        step(`${shown(n)} is ${shown(n - lower)} above the lower one and ${shown(upper - n)} below the upper one, so pick the nearer.`, `${shown(rounded)}`, rounded, "item", "rounded"),
      ],
      idea: "To round, find the round numbers on both sides and pick the one the number is closer to.",
      hints: [`Which two multiples of ${shown(base)} is ${shown(n)} between?`, "Which one is it closer to?"],
      mistakes: nearMistakes(rounded, slips),
      keyWords: ["nearest", "about", "round"],
      value: rounded,
      scene: {
        groups: [],
        props: [propWith({ crowd: "banner", stock: "banner", steps: "bar-chart", seeds: "counter-bag", pages: "price-tag" }[frame as "crowd"] as PropKind, undefined, shown(n))],
        caption: `${shown(n)}, rounded to the nearest ${shown(base)}`,
        people: c.people,
      },
      diagram: { kind: "number-line", from: lower, to: upper, marks: [{ at: lower, label: shown(lower), ref: "lower" }, { at: n, label: shown(n), ref: "n" }, { at: upper, label: shown(upper), ref: "upper" }], jumps: [] },
    });
  },
};

/** A number in range that isn't exactly halfway between two round numbers, so rounding has one answer. */
function nearestNoMidpoint(ctx: MakeContext, min: number, max: number, base: number): number {
  for (;;) {
    const n = between(ctx.rng, min, max);
    if (n % base !== base / 2) return n;
  }
}

export const PLACE_VALUE: Generator[] = [build, digitWorth, digitCards, bundles, rounding];
