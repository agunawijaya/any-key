import { asked, between, castFor, distinctMistakes, equation, given, mistake, para, quantity, relations, step, type Cast } from "../../author";
import { withAside } from "../../asides";
import { clean, shown } from "../../numbers";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step, Tolerance } from "../../types";
import type { UnitId } from "../../units";
import { worldOf, type World } from "../../worlds";

/*
 * Unit conversion. The metric chains (millimetres up to metres, grams to
 * kilograms, millilitres to litres), the counts that need a conversion before
 * a division, time from minutes to seconds in a few days, speeds in km/h and
 * m/s, areas in square metres and square centimetres, and the conversions
 * that come with a factor printed in the story. That last one tells its
 * stories in imperial units when the player's setting asks for them, and in
 * metric ones that need the factor stated otherwise. Every number is chosen
 * so that the converted answer is a whole number or has at most two decimals.
 */

const TOPIC = "unit-conversion";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

const EXACT: Tolerance = { kind: "exact" };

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

/** Whether a number has no more than two decimals, so it reads as a measurement. */
const readsAsMeasurement = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

/** The scale a measuring tool needs to show `value`: 1, 2, 5 or 10 times a power of ten. */
function niceMax(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].map((m) => m * power).find((m) => m >= value) ?? 10 * power;
}

const num = (q: Quantity): Run => given(q, shown(q.value));

/* ---------- Metric chains: pieces added up, then converted ---------- */

type TotalFrame = "ribbon" | "laps" | "flour" | "juice";

type TotalSpec = {
  small: UnitId;
  big: UnitId;
  /** The unit passed through on the way, when the chain has a middle link. */
  via?: { unit: UnitId; per: number };
  /** How many of the small unit make one of the big one. */
  factor: number;
  each: number[];
  count: [number, number];
  asideWord: string;
  prop: (each: Quantity, count: number) => Prop;
};

const TOTALS: Record<TotalFrame, TotalSpec> = {
  ribbon: { small: "mm", big: "m", via: { unit: "cm", per: 10 }, factor: 1000, each: [120, 150, 175, 200, 250, 280, 300, 350, 400, 450, 500], count: [4, 12], asideWord: "ribbon", prop: (each) => ({ kind: "tape-measure", label: shown(each.value) + " mm" }) },
  laps: { small: "m", big: "km", factor: 1000, each: [200, 250, 300, 400, 500, 800], count: [3, 16], asideWord: "laps", prop: (each) => ({ kind: "running-track", label: shown(each.value) + " m" }) },
  flour: { small: "g", big: "kg", factor: 1000, each: [250, 300, 400, 450, 500, 750], count: [4, 20], asideWord: "flour", prop: (each) => ({ kind: "kitchen-scale", label: shown(each.value) + " g" }) },
  juice: { small: "ml", big: "l", factor: 1000, each: [150, 200, 250, 300, 330, 350, 500], count: [4, 20], asideWord: "juice", prop: (each) => ({ kind: "measuring-jug", label: shown(each.value) + " ml" }) },
};

const TOTAL_LABELS: Record<TotalFrame, { each: string; total: string; answer: string }> = {
  ribbon: { each: "length of one piece", total: "length of all the pieces", answer: "length in metres" },
  laps: { each: "length of one lap", total: "distance run", answer: "distance in kilometres" },
  flour: { each: "flour in one bag", total: "flour in all the bags", answer: "flour in kilograms" },
  juice: { each: "juice in one cup", total: "juice in all the cups", answer: "juice in litres" },
};

/** A piece size and a count whose total reads as a clean number once converted. */
function totalCase(ctx: MakeContext, spec: TotalSpec): { each: number; count: number } {
  for (let tries = 0; tries < 400; tries++) {
    const each = ctx.rng.pick(spec.each);
    const count = between(ctx.rng, ...spec.count);
    if (readsAsMeasurement((each * count) / spec.factor)) return { each, count };
  }
  return { each: spec.each[0], count: 10 };
}

const metricTotal: Generator = {
  id: "middle.units.metric-total",
  level: "middle",
  topic: TOPIC,
  title: "Add up, then convert",
  frames: ["ribbon", "laps", "flour", "juice"],
  make(ctx, frame) {
    const spec = TOTALS[frame as TotalFrame];
    return totalDraft(kitFor(ctx), frame as TotalFrame, spec, totalCase(ctx, spec));
  },
};

function totalStory({ c, w }: Kit, frame: TotalFrame, each: Quantity, count: Quantity): Paragraph[] {
  const stories: Record<TotalFrame, Paragraph[]> = {
    ribbon: [
      para`${c.local.name}, ${c.local.role}, cuts ${given(count, `${count.value} pieces`)} of ribbon for the decorations near ${w.places[2]}. Each piece is ${given(each)} long.`,
      para`The ribbon is sold by the metre, so ${c.local.they} will have to say how much to order.`,
    ],
    laps: [
      para`${c.friend.run} runs ${given(count, `${count.value} laps`)} of a track ${w.at}. One lap is ${given(each)} all the way round.`,
      para`A fitness watch counts ${c.friend.their} progress in kilometres, and ${c.friend.they} ${c.friend.does("want")} to check it.`,
    ],
    flour: [
      para`${c.local.name}, ${c.local.role}, fills ${given(count, `${count.value} bags`)} with flour, ${given(each)} in each, ready for ${w.places[1]}.`,
      para`The flour supplier's invoice is written in kilograms.`,
    ],
    juice: [
      para`${c.friend.run} pours juice into ${given(count, `${count.value} cups`)} for a party ${w.at}. Each cup gets ${given(each)}.`,
      para`The juice is bought in litre cartons, so the amount has to be found in litres.`,
    ],
  };
  return stories[frame];
}

const TOTAL_QUESTION: Record<TotalFrame, Paragraph> = {
  ribbon: para`How many ${asked("metres")} of ribbon is that altogether?`,
  laps: para`How many ${asked("kilometres")} is that altogether?`,
  flour: para`How many ${asked("kilograms")} of flour is that altogether?`,
  juice: para`How many ${asked("litres")} of juice is that altogether?`,
};

/** The first three pieces laid end to end, the rest left to the reader's imagination. */
function totalLine(each: number, unit: UnitId): Diagram {
  const marks = [0, 1, 2, 3].map((i) => ({ at: i * each, label: i === 0 ? "0" : shown(i * each), ...(i === 1 ? { ref: "each" } : {}) }));
  const jumps = [0, 1, 2].map((i) => ({ from: i * each, to: (i + 1) * each, label: `${shown(each)} ${unit}` }));
  return { kind: "number-line", from: 0, to: 3.4 * each, marks, jumps };
}

function totalDraft(kit: Kit, frame: TotalFrame, spec: TotalSpec, pick: { each: number; count: number }): Draft {
  const { c, ctx } = kit;
  const label = TOTAL_LABELS[frame];
  const totalSmall = pick.each * pick.count;
  const each = quantity("each", label.each, pick.each, spec.small);
  const count = quantity("count", "how many pieces", pick.count, "item");
  const total = quantity("total", label.total, totalSmall, spec.small, "between");
  const via = spec.via ? quantity("via", `${label.total} in ${spec.via.unit}`, totalSmall / spec.via.per, spec.via.unit, "between") : undefined;
  const answerValue = clean(totalSmall / spec.factor);
  const answer = quantity("answer", label.answer, answerValue, spec.big, "asked");
  const told = withAside(ctx, [each, count, total, ...(via ? [via] : []), answer], totalStory(kit, frame, each, count));
  const finalFrom = via ?? total;
  const finalBy = via && spec.via ? spec.factor / spec.via.per : spec.factor;
  const steps: Step[] = [
    step("Add up all the pieces.", `${pick.each} × ${pick.count}`, totalSmall, spec.small, "total"),
    ...(via && spec.via ? [step(`There are ${spec.via.per} ${spec.small} in each ${spec.via.unit}.`, `${totalSmall} ÷ ${spec.via.per}`, via.value, spec.via.unit, "via")] : []),
    step(`There are ${finalBy} ${finalFrom.unit} in each ${spec.big}.`, `${finalFrom.value} ÷ ${finalBy}`, answerValue, spec.big, "answer"),
  ];
  const last = steps.length - 1;
  return withAnswer({
    story: told.story,
    question: TOTAL_QUESTION[frame],
    quantities: told.quantities,
    asked: answer,
    equations: [
      equation("total = one piece × how many", ["total", "each", "count"], (v) => v.total - v.each * v.count),
      ...(via && spec.via ? [equation(`${spec.via.unit} = ${spec.small} ÷ ${spec.via.per}`, ["via", "total"], (v) => v.via * spec.via!.per - v.total)] : []),
      equation(`${spec.big} = ${finalFrom.unit} ÷ ${finalBy}`, ["answer", finalFrom.id], (v) => v.answer * finalBy - v[finalFrom.id]),
    ],
    relations: relations(
      `${spec.big} = (one piece × how many) ÷ ${spec.factor}`,
      [`${spec.big} = (one piece × how many) × ${spec.factor}`, `A ${spec.big} is a bigger unit, so there are fewer ${spec.big} than ${spec.small}: divide, don't multiply.`],
      [`${spec.big} = (one piece × how many) ÷ ${spec.factor / 10}`, `Check how many ${spec.small} go into one ${spec.big}. It is ${spec.factor}, not ${spec.factor / 10}.`],
      [`${spec.big} = one piece ÷ ${spec.factor}`, "The amount is for all of the pieces together, so multiply by how many first."],
    ),
    steps,
    idea: `Add the pieces in the small unit first, then divide by how many of them make one ${spec.big}.`,
    hints: ["Work in one unit until you have the total, then convert.", `How many ${spec.small} make one ${spec.big}?`, "Bigger unit, smaller number: divide."],
    mistakes: plausibleMistakes(answerValue, [
      mistake(totalSmall, `That's the total in ${spec.small}. The question wants ${spec.big}, so divide by ${spec.factor}.`, last),
      mistake(totalSmall / (spec.factor / 10), `That divides by ${spec.factor / 10}. There are ${spec.factor} ${spec.small} in a ${spec.big}.`, last),
      mistake(totalSmall / (spec.factor * 10), `That divides by ${spec.factor * 10}, one zero too many. There are ${spec.factor} ${spec.small} in a ${spec.big}.`, last),
      mistake(pick.each / spec.factor, "That converts one piece but forgets that there are several of them.", 0),
    ]),
    keyWords: ["metres", "kilometres", "kilograms", "litres", "altogether"],
    scene: { groups: [], props: [spec.prop(each, pick.count)], caption: `${pick.count} lots of ${shown(pick.each)} ${spec.small}`, people: c.people },
    diagram: totalLine(pick.each, spec.small),
  });
}

/* ---------- Convert, then divide: how many fit ---------- */

type FitFrame = "bucket" | "sack" | "rope" | "path";

type FitSpec = { big: UnitId; small: UnitId; factor: number; piece: number[]; count: [number, number] };

const FITS: Record<FitFrame, FitSpec> = {
  bucket: { big: "l", small: "ml", factor: 1000, piece: [150, 200, 250, 300, 500], count: [6, 30] },
  sack: { big: "kg", small: "g", factor: 1000, piece: [50, 100, 120, 150, 200, 250, 300, 400], count: [6, 30] },
  rope: { big: "m", small: "cm", factor: 100, piece: [20, 25, 30, 40, 45, 50, 60, 75], count: [4, 30] },
  path: { big: "km", small: "m", factor: 1000, piece: [100, 150, 200, 250, 300, 400, 500], count: [5, 30] },
};

const metricCount: Generator = {
  id: "middle.units.fit-count",
  level: "middle",
  topic: TOPIC,
  title: "How many fit",
  frames: ["bucket", "sack", "rope", "path"],
  make(ctx, frame) {
    const spec = FITS[frame as FitFrame];
    for (let tries = 0; tries < 400; tries++) {
      const piece = ctx.rng.pick(spec.piece);
      const count = between(ctx.rng, ...spec.count);
      const big = (piece * count) / spec.factor;
      if (readsAsMeasurement(big) && big >= 0.5) return fitDraft(kitFor(ctx), frame as FitFrame, spec, big, piece, count);
    }
    return fitDraft(kitFor(ctx), frame as FitFrame, spec, (spec.piece[0] * 10) / spec.factor, spec.piece[0], 10);
  },
};

function fitStory({ c, w }: Kit, frame: FitFrame, big: Quantity, piece: Quantity): Paragraph[] {
  const stories: Record<FitFrame, Paragraph[]> = {
    bucket: [
      para`${c.local.name}, ${c.local.role}, fills a bucket ${w.at} with ${num(big)} litres of water.`,
      para`Then ${c.local.they} ${c.local.does("scoop")} it out with a small cup that holds ${given(piece)}, one cupful at a time, until the bucket is empty.`,
    ],
    sack: [
      para`A sack of rice ${w.at} has ${num(big)} kilograms in it.`,
      para`${c.friend.run} shares it out with a scoop that holds ${given(piece)} of rice, and ${c.friend.they} ${c.friend.does("fill")} the scoop level each time.`,
    ],
    rope: [
      para`${c.local.name}, ${c.local.role}, has a length of rope ${num(big)} metres long, kept near ${w.places[2]}.`,
      para`${c.local.They} ${c.local.does("cut")} it into pieces that are each ${given(piece)} long, with no rope left over.`,
    ],
    path: [
      para`A footpath near ${w.places[0]} is ${num(big)} kilometres long.`,
      para`${c.friend.run} wants to mark it out in sections, each ${given(piece)} long, starting at one end and finishing exactly at the other.`,
    ],
  };
  return stories[frame];
}

const FIT_QUESTION: Record<FitFrame, Paragraph> = {
  bucket: para`How many ${asked("cupfuls")} does it take to empty the bucket?`,
  sack: para`How many ${asked("scoops")} does the sack hold?`,
  rope: para`How many ${asked("pieces")} does the rope make?`,
  path: para`How many ${asked("sections")} is that?`,
};

const FIT_PROPS: Record<FitFrame, (big: number) => Prop> = {
  bucket: (big) => ({ kind: "measuring-jug", label: `${shown(big)} l` }),
  sack: (big) => ({ kind: "kitchen-scale", label: `${shown(big)} kg` }),
  rope: (big) => ({ kind: "tape-measure", label: `${shown(big)} m` }),
  path: (big) => ({ kind: "signpost", label: `${shown(big)} km` }),
};

function fitDiagram(frame: FitFrame, big: number, pieceKm: number, spec: FitSpec): Diagram {
  if (frame === "path") {
    return { kind: "number-line", from: 0, to: big, marks: [{ at: 0, label: "0" }, { at: big, label: `${shown(big)} km`, ref: "big" }], jumps: [{ from: 0, to: Math.min(pieceKm, big / 3), label: "one section" }] };
  }
  const tool = frame === "bucket" ? "jug" : frame === "sack" ? "scale" : "ruler";
  return { kind: "measure", tool, value: big, unit: spec.big, max: niceMax(big) };
}

function fitDraft(kit: Kit, frame: FitFrame, spec: FitSpec, bigValue: number, pieceValue: number, countValue: number): Draft {
  const { c, ctx } = kit;
  const names = { bucket: ["water in the bucket", "water in one cup"], sack: ["rice in the sack", "rice in one scoop"], rope: ["length of the rope", "length of one piece"], path: ["length of the path", "length of one section"] }[frame];
  const big = quantity("big", names[0], bigValue, spec.big);
  const piece = quantity("piece", names[1], pieceValue, spec.small);
  const converted = quantity("converted", `${names[0]} in ${spec.small}`, clean(bigValue * spec.factor), spec.small, "between");
  const count = quantity("count", { bucket: "cupfuls", sack: "scoops", rope: "pieces", path: "sections" }[frame], countValue, "item", "asked");
  const told = withAside(ctx, [big, piece, converted, count], fitStory(kit, frame, big, piece));
  const wrongScale = (bigValue * spec.factor) / pieceValue;
  return withAnswer({
    story: told.story,
    question: FIT_QUESTION[frame],
    quantities: told.quantities,
    asked: count,
    equations: [
      equation(`${spec.small} = ${spec.big} × ${spec.factor}`, ["converted", "big"], (v) => v.converted - v.big * spec.factor),
      equation("how many × one piece = the whole amount", ["count", "piece", "converted"], (v) => v.count * v.piece - v.converted),
    ],
    relations: relations(
      `how many = (${spec.big} × ${spec.factor}) ÷ one piece`,
      [`how many = ${spec.big} ÷ one piece`, `The two amounts are in different units (${spec.big} and ${spec.small}), so they can't be divided as they stand.`],
      [`how many = (${spec.big} ÷ ${spec.factor}) ÷ one piece`, `Going from ${spec.big} to ${spec.small} makes the number bigger, so multiply by ${spec.factor}.`],
      [`how many = (${spec.big} × ${spec.factor}) × one piece`, "How many fit is a division: the whole amount shared out in pieces."],
    ),
    steps: [
      step(`Put the whole amount in ${spec.small}: there are ${spec.factor} ${spec.small} in a ${spec.big}.`, `${shown(bigValue)} × ${spec.factor}`, converted.value, spec.small, "converted"),
      step("Now see how many pieces fit.", `${converted.value} ÷ ${pieceValue}`, countValue, "item", "count"),
    ],
    idea: `Put both amounts in the same unit first, ${spec.small}, and then divide.`,
    hints: [`The two amounts are in different units. Change one so that they match.`, `How many ${spec.small} make one ${spec.big}?`, "Then it is a division: how many of the small piece fit into the whole."],
    mistakes: plausibleMistakes(countValue, [
      mistake(bigValue / pieceValue, `That divides ${spec.big} by ${spec.small} without changing either. Put them in the same unit first.`, 1),
      mistake(wrongScale / 10, `That uses ${spec.factor / 10} for the conversion. There are ${spec.factor} ${spec.small} in a ${spec.big}.`, 0),
      mistake(wrongScale * 10, `That uses ${spec.factor * 10} for the conversion. There are ${spec.factor} ${spec.small} in a ${spec.big}.`, 0),
      mistake(bigValue * spec.factor, "That's the whole amount in the small unit. Now see how many pieces fit into it.", 1),
    ]),
    keyWords: ["litres", "kilograms", "metres", "kilometres", "millilitres"],
    scene: { groups: [], props: [FIT_PROPS[frame](bigValue)], caption: `${shown(bigValue)} ${spec.big} to share out in ${shown(pieceValue)} ${spec.small} pieces`, people: c.people },
    diagram: fitDiagram(frame, bigValue, pieceValue / spec.factor, spec),
  });
}

/* ---------- Time: minutes and hours, a day of seconds ---------- */

type TimeFrame = "films" | "flight" | "stopwatch" | "naps";

const timeConversion: Generator = {
  id: "middle.units.time",
  level: "middle",
  topic: TOPIC,
  title: "Hours, minutes and seconds",
  frames: ["films", "flight", "stopwatch", "naps"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as TimeFrame) {
      case "films":
        return filmsDraft(kit);
      case "flight":
        return flightDraft(kit);
      case "stopwatch":
        return stopwatchDraft(kit);
      default:
        return napsDraft(kit);
    }
  },
};

function filmsDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  let first = 90;
  let second = 105;
  for (let tries = 0; tries < 200; tries++) {
    first = 5 * between(ctx.rng, 14, 30);
    second = 5 * between(ctx.rng, 14, 30);
    if ((first + second) % 3 === 0) break;
  }
  const a = quantity("first", "length of the first film", first, "min");
  const b = quantity("second", "length of the second film", second, "min");
  const total = quantity("total", "length of both films", first + second, "min", "between");
  const hours = quantity("hours", "length of both films in hours", clean((first + second) / 60), "h", "asked");
  const told = withAside(ctx, [a, b, total, hours], [
    para`${c.friend.run} plans a double feature ${w.at}. The first film runs ${given(a)} and the second runs ${given(b)}, with no break between them.`,
    para`The ticket says the whole show is measured in hours.`,
  ]);
  const lastStep = 1;
  return withAnswer({
    story: told.story,
    question: para`Written as a decimal, how many ${asked("hours")} long is the double feature?`,
    quantities: told.quantities,
    asked: hours,
    equations: [equation("total = first film + second film", ["total", "first", "second"], (v) => v.total - v.first - v.second), equation("hours × 60 = minutes", ["hours", "total"], (v) => v.hours * 60 - v.total)],
    relations: relations(
      "hours = (first + second) minutes ÷ 60",
      ["hours = (first + second) minutes ÷ 100", "An hour has 60 minutes, not 100. A time like 135 minutes isn't 1.35 hours."],
      ["hours = (first + second) minutes × 60", "Minutes are the smaller unit, so there are fewer hours than minutes: divide."],
      ["hours = first film ÷ 60", "Both films are in the show. Add them before converting."],
    ),
    steps: [
      step("Add the two films, in minutes.", `${first} + ${second}`, first + second, "min", "total"),
      step("There are 60 minutes in an hour.", `${first + second} ÷ 60`, hours.value, "h", "hours"),
    ],
    idea: "Add in minutes, then divide by 60 to get hours. An hour is 60 minutes, not 100.",
    hints: ["Put both films in the same unit and add them.", "How many minutes in an hour?", "Divide by that. A decimal part of an hour is part of 60 minutes."],
    mistakes: plausibleMistakes(hours.value, [
      mistake(first + second, "That's the show in minutes. The question wants hours, so divide by 60.", lastStep),
      mistake((first + second) / 100, "That divides by 100. An hour has 60 minutes, so divide by 60.", lastStep),
      mistake(first / 60, "That converts only the first film. The show has both of them.", 0),
    ]),
    keyWords: ["hours", "minutes", "double feature"],
    scene: { groups: [], props: [{ kind: "clock-face", label: `${first} + ${second} min` }], caption: "Two films, one after the other", people: c.people },
    diagram: { kind: "number-line", from: 0, to: first + second + 15, marks: [{ at: 0, label: "0" }, { at: first, label: `${first} min`, ref: "first" }, { at: first + second, label: "?", ref: "total" }], jumps: [{ from: 0, to: first, label: "film 1" }, { from: first, to: first + second, label: `${second} min` }] },
  });
}

function flightDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const flightHours = ctx.rng.pick([1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5.5, 6]);
  const wait = 5 * between(ctx.rng, 4, 12);
  const flight = quantity("flight", "length of the flight", flightHours, "h");
  const stop = quantity("stop", "time waiting on the ground", wait, "min");
  const flightMinutes = quantity("flightMinutes", "length of the flight in minutes", flightHours * 60, "min", "between");
  const trip = quantity("trip", "time for the whole trip", flightHours * 60 + wait, "min", "asked");
  const told = withAside(ctx, [flight, stop, flightMinutes, trip], [
    para`${c.local.name}, ${c.local.role}, takes a small plane from ${w.places[0]}. The flight lasts ${num(flight)} hours, and there is a wait of ${given(stop)} on the ground before it leaves.`,
    para`${c.local.They} ${c.local.does("keep")} a log of every trip in minutes.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("minutes")} does the whole trip take?`,
    quantities: told.quantities,
    asked: trip,
    equations: [equation("flight in minutes = hours × 60", ["flightMinutes", "flight"], (v) => v.flightMinutes - v.flight * 60), equation("trip = flight + wait", ["trip", "flightMinutes", "stop"], (v) => v.trip - v.flightMinutes - v.stop)],
    relations: relations(
      "trip = (flight hours × 60) + wait in minutes",
      ["trip = flight hours + wait in minutes", "The two times are in different units. Change the hours to minutes before adding."],
      ["trip = (flight hours × 100) + wait in minutes", "There are 60 minutes in an hour, not 100."],
      ["trip = flight hours × 60", "The wait on the ground is part of the trip too."],
    ),
    steps: [
      step("Change the flight to minutes: 60 minutes in each hour.", `${shown(flightHours)} × 60`, flightMinutes.value, "min", "flightMinutes"),
      step("Add the wait.", `${flightMinutes.value} + ${wait}`, trip.value, "min", "trip"),
    ],
    idea: "Put every time in the same unit before adding. An hour is 60 minutes.",
    hints: ["The flight is in hours and the wait is in minutes. Change one so they match.", "How many minutes in an hour?", "Convert the hours, then add."],
    mistakes: plausibleMistakes(trip.value, [
      mistake(flightHours + wait, "That adds hours to minutes as if they were the same. Change the hours to minutes first.", 0),
      mistake(flightHours * 100 + wait, "That uses 100 minutes in an hour. There are 60.", 0),
      mistake(flightHours * 60, "That's the flight alone. The wait on the ground counts towards the trip.", 1),
    ]),
    keyWords: ["hours", "minutes", "wait"],
    scene: { groups: [], props: [{ kind: "timetable", label: `${shown(flightHours)} h flight` }], caption: "A flight and a wait", people: c.people },
    diagram: { kind: "number-line", from: 0, to: trip.value + 20, marks: [{ at: 0, label: "0" }, { at: flightMinutes.value, label: `${shown(flightHours)} h`, ref: "flight" }, { at: trip.value, label: "?", ref: "trip" }], jumps: [{ from: 0, to: flightMinutes.value, label: "flight" }, { from: flightMinutes.value, to: trip.value, label: `${wait} min` }] },
  });
}

function stopwatchDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const daysValue = between(ctx.rng, 2, 12);
  const days = quantity("days", "days the stopwatch ran", daysValue, "day");
  const hoursQ = quantity("hours", "hours it ran", daysValue * 24, "h", "between");
  const minutesQ = quantity("minutes", "minutes it ran", daysValue * 24 * 60, "min", "between");
  const seconds = quantity("seconds", "seconds it ran", daysValue * 86400, "s", "asked");
  const told = withAside(ctx, [days, hoursQ, minutesQ, seconds], [
    para`${c.friend.run} starts a stopwatch ${w.at} and then forgets it. It keeps running, without a pause, for ${given(days)}.`,
    para`Stopwatches show seconds, so that is the number ${c.friend.they} would like to know.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("seconds")} does it count in that time?`,
    quantities: told.quantities,
    asked: seconds,
    equations: [
      equation("hours = days × 24", ["hours", "days"], (v) => v.hours - v.days * 24),
      equation("minutes = hours × 60", ["minutes", "hours"], (v) => v.minutes - v.hours * 60),
      equation("seconds = minutes × 60", ["seconds", "minutes"], (v) => v.seconds - v.minutes * 60),
    ],
    relations: relations(
      "seconds = days × 24 × 60 × 60",
      ["seconds = days × 24 × 100 × 100", "Hours, minutes and seconds go up in sixties, not hundreds."],
      ["seconds = days × 60 × 60", "A day has 24 hours, so the hours have to come in too."],
      ["seconds = days × 24 × 60", "That stops at minutes. There are 60 seconds in each of those."],
    ),
    steps: [
      step("A day has 24 hours.", `${daysValue} × 24`, hoursQ.value, "h", "hours"),
      step("An hour has 60 minutes.", `${hoursQ.value} × 60`, minutesQ.value, "min", "minutes"),
      step("A minute has 60 seconds.", `${minutesQ.value} × 60`, seconds.value, "s", "seconds"),
    ],
    idea: "Go down the units one at a time: days to hours, hours to minutes, minutes to seconds. Each step multiplies.",
    hints: ["How many hours are in a day?", "Then minutes in an hour, and seconds in a minute.", "Each step goes to a smaller unit, so each one multiplies."],
    mistakes: plausibleMistakes(seconds.value, [
      mistake(daysValue * 24 * 100 * 100, "That uses 100 for the minutes and the seconds. Both are 60.", 1),
      mistake(daysValue * 60 * 60, "That forgets the 24 hours in each day.", 0),
      mistake(daysValue * 24 * 100 * 60, "That uses 100 minutes in an hour. There are 60.", 1),
      mistake(daysValue * 24 * 60, "That's the number of minutes. There are 60 seconds in each of them.", 2),
    ]),
    keyWords: ["seconds", "days", "stopwatch"],
    scene: { groups: [], props: [{ kind: "calendar", label: `${daysValue} days` }], caption: "A stopwatch that nobody stopped", people: c.people },
    diagram: { kind: "number-line", from: 0, to: daysValue, marks: Array.from({ length: daysValue + 1 }, (_, i) => ({ at: i, label: `${i}`, ...(i === daysValue ? { ref: "days" } : {}) })), jumps: [{ from: 0, to: daysValue, label: "days" }] },
  });
}

function napsDraft(kit: Kit): Draft {
  const { c, ctx } = kit;
  const sleep = between(ctx.rng, 10, 18);
  const daysValue = between(ctx.rng, 3, 14);
  const perDay = quantity("perDay", "hours slept in one day", sleep, "h");
  const days = quantity("days", "number of days", daysValue, "day");
  const hoursQ = quantity("hours", "hours slept altogether", sleep * daysValue, "h", "between");
  const minutes = quantity("minutes", "minutes slept altogether", sleep * daysValue * 60, "min", "asked");
  const told = withAside(ctx, [perDay, days, hoursQ, minutes], [
    para`${c.friend.run}'s cat sleeps for ${num(perDay)} hours in every day, and the cat is not a bit sorry about it.`,
    para`${c.friend.They} ${c.friend.does("keep")} a chart for ${given(days)} in a row, and the vet wants the total in minutes.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("minutes")} does the cat sleep in that time?`,
    quantities: told.quantities,
    asked: minutes,
    equations: [equation("hours = hours a day × days", ["hours", "perDay", "days"], (v) => v.hours - v.perDay * v.days), equation("minutes = hours × 60", ["minutes", "hours"], (v) => v.minutes - v.hours * 60)],
    relations: relations(
      "minutes = (hours a day × days) × 60",
      ["minutes = hours a day × days", "That's the total in hours. The question wants minutes, so change the unit."],
      ["minutes = (hours a day × days) × 100", "An hour is 60 minutes, not 100."],
      ["minutes = hours a day × 60", "That's one day's sleep. The chart covers all the days."],
    ),
    steps: [
      step("Hours slept in all the days.", `${sleep} × ${daysValue}`, hoursQ.value, "h", "hours"),
      step("There are 60 minutes in an hour.", `${hoursQ.value} × 60`, minutes.value, "min", "minutes"),
    ],
    idea: "Find the total in hours first, then multiply by 60 to turn hours into minutes.",
    hints: ["How many hours does the cat sleep in all the days?", "Then change hours into minutes. How many in one hour?", "Hours to minutes goes to a smaller unit, so multiply."],
    mistakes: plausibleMistakes(minutes.value, [
      mistake(sleep * daysValue * 100, "That uses 100 minutes in an hour. There are 60.", 1),
      mistake(sleep * 60, "That's the minutes in one day. The chart covers all the days.", 1),
      mistake(daysValue * 60, "That uses the days where the hours of sleep belong.", 0),
    ]),
    keyWords: ["minutes", "hours", "days"],
    scene: { groups: [], props: [{ kind: "calendar", label: `${daysValue} days` }, { kind: "clock-face" }], caption: "A very long nap, in instalments", people: c.people },
    diagram: { kind: "bar", parts: Array.from({ length: daysValue }, (_, i) => ({ value: sleep, label: i === 0 ? `${sleep} h` : "", ref: i === 0 ? "perDay" : undefined })), whole: { value: sleep * daysValue, label: "hours in all", ref: "hours" } },
  });
}

/* ---------- Speed: km/h and m/s ---------- */

type SpeedFrame = "cyclist" | "sprinter" | "train" | "ferry";

const FERRY_WORLDS = ["harbour"] as const;

const speedConversion: Generator = {
  id: "middle.units.speed",
  level: "middle",
  topic: TOPIC,
  title: "Kilometres an hour and metres a second",
  frames: ["cyclist", "sprinter", "train", "ferry"],
  frameWorlds: { ferry: [...FERRY_WORLDS] },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as SpeedFrame) {
      case "cyclist":
        return cyclistDraft(kit);
      case "sprinter":
        return sprinterDraft(kit);
      case "train":
        return trainDraft(kit);
      default:
        return ferryDraft(kit);
    }
  },
};

const KMH_PER_MS = 3.6;

function speedLine(value: number, label: string): Diagram {
  return { kind: "number-line", from: 0, to: value * 1.25, marks: [{ at: 0, label: "0" }, { at: value, label, ref: "speed" }], jumps: [] };
}

function cyclistDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const metresPerSecond = ctx.rng.pick([5, 6, 7, 7.5, 8, 9, 10, 12, 12.5, 15, 17.5, 20, 22.5, 25, 30]);
  const kmh = clean(metresPerSecond * KMH_PER_MS);
  const speed = quantity("speed", "speed in km/h", kmh, "kmh");
  const answer = quantity("answer", "speed in m/s", metresPerSecond, "ms", "asked");
  const told = withAside(ctx, [speed, answer], [
    para`${c.friend.run} cycles along the road by ${w.places[0]}, and the bike's computer shows ${given(speed)}.`,
    para`A sign at the side of the road gives the speed limit in metres a second, so ${c.friend.they} ${c.friend.does("want")} to compare.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("metres a second")} is that?`,
    quantities: told.quantities,
    asked: answer,
    equations: [equation("km/h = m/s × 3.6", ["speed", "answer"], (v) => v.speed - v.answer * KMH_PER_MS)],
    relations: relations(
      "m/s = km/h ÷ 3.6",
      ["m/s = km/h × 3.6", "A metre a second is a smaller speed than a kilometre an hour would suggest: the number in m/s is the smaller one."],
      ["m/s = km/h ÷ 36", "A kilometre is 1000 m and an hour is 3600 s, which is 3.6, not 36."],
      ["m/s = km/h ÷ 60", "That divides by the minutes in an hour. Metres a second needs the seconds, and the kilometres to metres too."],
    ),
    steps: [step("1 km/h is 1000 m in 3600 s, which is 1 ÷ 3.6 m/s.", `${shown(kmh)} ÷ 3.6`, metresPerSecond, "ms", "answer")],
    idea: "A kilometre is 1000 metres and an hour is 3600 seconds, so km/h → m/s means dividing by 3.6.",
    hints: ["How many metres in a kilometre? How many seconds in an hour?", "Put those two together: how many metres a second is 1 km/h?", "To go from km/h to m/s, divide by 3.6."],
    mistakes: plausibleMistakes(metresPerSecond, [
      mistake(kmh * KMH_PER_MS, "That multiplies by 3.6. Going to m/s makes the number smaller, so divide.", 0),
      mistake(kmh / 36, "That divides by 36. The factor is 3.6.", 0),
      mistake(kmh / 60, "That divides by 60, the minutes in an hour. The conversion needs 3600 seconds and 1000 metres.", 0),
      mistake(kmh / 3, "That divides by 3. The right factor is 3.6.", 0),
    ]),
    keyWords: ["metres a second", "speed"],
    scene: { groups: [], props: [{ kind: "bicycle", label: `${shown(kmh)} km/h` }], caption: "A bike and its computer", people: c.people },
    diagram: speedLine(kmh, `${shown(kmh)} km/h`),
  });
}

function sprinterDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const metresPerSecond = ctx.rng.pick([4, 5, 6, 7, 8, 9, 10, 12]);
  const kmh = clean(metresPerSecond * KMH_PER_MS);
  const speed = quantity("speed", "speed in m/s", metresPerSecond, "ms");
  const answer = quantity("answer", "speed in km/h", kmh, "kmh", "asked");
  const told = withAside(ctx, [speed, answer], [
    para`${c.local.name}, ${c.local.role}, sprints down the finishing straight of the track ${w.at}, and a radar gun reads ${given(speed)}.`,
    para`The radar gun reports metres a second, but the car park sign next to it is in kilometres an hour.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("kilometres an hour")} is that?`,
    quantities: told.quantities,
    asked: answer,
    equations: [equation("km/h = m/s × 3.6", ["answer", "speed"], (v) => v.answer - v.speed * KMH_PER_MS)],
    relations: relations(
      "km/h = m/s × 3.6",
      ["km/h = m/s ÷ 3.6", "A kilometre an hour is a smaller speed than a metre a second, so the km/h number is the bigger one."],
      ["km/h = m/s × 36", "A kilometre is 1000 m and an hour is 3600 s, which is 3.6, not 36."],
      ["km/h = m/s × 60", "That multiplies by the minutes in an hour. The conversion needs 3600 seconds and 1000 metres."],
    ),
    steps: [step("1 m/s is 3600 m in an hour, which is 3.6 km/h.", `${metresPerSecond} × 3.6`, kmh, "kmh", "answer")],
    idea: "A metre a second covers 3600 m, which is 3.6 km, in an hour, so m/s → km/h means multiplying by 3.6.",
    hints: ["How far would that speed carry you in one minute? In an hour?", "Change the metres into kilometres.", "To go from m/s to km/h, multiply by 3.6."],
    mistakes: plausibleMistakes(kmh, [
      mistake(metresPerSecond / KMH_PER_MS, "That divides by 3.6. Going to km/h makes the number bigger, so multiply.", 0),
      mistake(metresPerSecond * 36, "That multiplies by 36. The factor is 3.6.", 0),
      mistake(metresPerSecond * 3, "That multiplies by 3. The right factor is 3.6.", 0),
      mistake(metresPerSecond * 60, "That multiplies by 60, the minutes in an hour. The conversion needs 3600 seconds and 1000 metres.", 0),
    ]),
    keyWords: ["kilometres an hour", "metres a second", "sprints"],
    scene: { groups: [], props: [{ kind: "running-track", label: `${metresPerSecond} m/s` }], caption: "A sprint, measured twice", people: c.people },
    diagram: speedLine(metresPerSecond, `${metresPerSecond} m/s`),
  });
}

function trainDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const metresPerSecond = ctx.rng.pick([10, 15, 20, 25, 30, 35, 40]);
  const kmh = metresPerSecond * KMH_PER_MS;
  const secondsValue = between(ctx.rng, 4, 30);
  const speed = quantity("speed", "speed of the train in km/h", kmh, "kmh");
  const time = quantity("time", "time for the train to pass", secondsValue, "s");
  const inMetres = quantity("inMetres", "speed in m/s", metresPerSecond, "ms", "between");
  const distance = quantity("distance", "distance covered", metresPerSecond * secondsValue, "m", "asked");
  const told = withAside(ctx, [speed, time, inMetres, distance], [
    para`A train leaves ${w.places[0]} at a steady ${given(speed)}. ${c.friend.run} watches from the platform and times it with a stopwatch.`,
    para`The train takes ${given(time)} to pass the length of the platform.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("metres")} long is the platform?`,
    quantities: told.quantities,
    asked: distance,
    equations: [equation("km/h = m/s × 3.6", ["speed", "inMetres"], (v) => v.speed - v.inMetres * KMH_PER_MS), equation("distance = speed × time", ["distance", "inMetres", "time"], (v) => v.distance - v.inMetres * v.time)],
    relations: relations(
      "distance in m = (km/h ÷ 3.6) × seconds",
      ["distance in m = km/h × seconds", "The speed is in kilometres an hour but the time is in seconds. Change the speed to m/s first."],
      ["distance in m = (km/h × 3.6) × seconds", "Going from km/h to m/s makes the number smaller, so divide by 3.6."],
      ["distance in m = (km/h ÷ 3.6) ÷ seconds", "Distance is speed times time, not speed divided by time."],
    ),
    steps: [
      step("Change the speed to metres a second.", `${shown(kmh)} ÷ 3.6`, metresPerSecond, "ms", "inMetres"),
      step("Distance is speed times time.", `${metresPerSecond} × ${secondsValue}`, distance.value, "m", "distance"),
    ],
    idea: "Make the units agree first: the time is in seconds, so use the speed in metres a second.",
    hints: ["The speed is in km/h but the time is in seconds. Which unit do you need to change?", "Change km/h to m/s by dividing by 3.6.", "Then distance = speed × time."],
    mistakes: plausibleMistakes(distance.value, [
      mistake(kmh * secondsValue, "That multiplies km/h by seconds. The units don't match: change the speed to m/s first.", 1),
      mistake(kmh * KMH_PER_MS * secondsValue, "That multiplies by 3.6 instead of dividing. A speed in m/s is a smaller number than in km/h.", 0),
      mistake(metresPerSecond / secondsValue, "That divides speed by time. Distance is speed times time.", 1),
    ]),
    keyWords: ["kilometres an hour", "seconds", "platform"],
    scene: { groups: [], props: [{ kind: "train", label: `${shown(kmh)} km/h` }], caption: "A train passing in front of a stopwatch", people: c.people },
    diagram: speedLine(kmh, `${shown(kmh)} km/h`),
  });
}

function ferryDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const metresPerSecond = ctx.rng.pick([1, 1.5, 2, 2.5, 3, 4, 5, 6]);
  const hoursValue = between(ctx.rng, 1, 5);
  const speed = quantity("speed", "speed of the ferry in m/s", metresPerSecond, "ms");
  const time = quantity("time", "time of the crossing", hoursValue, "h");
  const inKmh = quantity("inKmh", "speed in km/h", clean(metresPerSecond * KMH_PER_MS), "kmh", "between");
  const distance = quantity("distance", "distance of the crossing", clean(metresPerSecond * KMH_PER_MS * hoursValue), "km", "asked");
  const told = withAside(ctx, [speed, time, inKmh, distance], [
    para`The ferry from ${w.places[0]} to ${w.places[3]} moves at a steady ${given(speed)} all the way across.`,
    para`${c.local.name}, ${c.local.role}, times the crossing and finds that it lasts ${given(time)}.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("kilometres")} is the crossing?`,
    quantities: told.quantities,
    asked: distance,
    equations: [equation("km/h = m/s × 3.6", ["inKmh", "speed"], (v) => v.inKmh - v.speed * KMH_PER_MS), equation("distance = speed × time", ["distance", "inKmh", "time"], (v) => v.distance - v.inKmh * v.time)],
    relations: relations(
      "distance in km = (m/s × 3.6) × hours",
      ["distance in km = m/s × hours", "That is a distance in metres only if the time is in seconds. Here the time is in hours, so change the speed to km/h."],
      ["distance in km = (m/s ÷ 3.6) × hours", "Going from m/s to km/h makes the number bigger, so multiply by 3.6."],
      ["distance in km = (m/s × 3.6) ÷ hours", "Distance is speed times time, not speed divided by time."],
    ),
    steps: [
      step("Change the speed to kilometres an hour.", `${shown(metresPerSecond)} × 3.6`, inKmh.value, "kmh", "inKmh"),
      step("Distance is speed times time.", `${shown(inKmh.value)} × ${hoursValue}`, distance.value, "km", "distance"),
    ],
    idea: "Make the units agree first: the time is in hours, so use the speed in kilometres an hour.",
    hints: ["The speed is in m/s but the time is in hours. Which one do you change?", "To go from m/s to km/h, multiply by 3.6.", "Then distance = speed × time."],
    mistakes: plausibleMistakes(distance.value, [
      mistake(metresPerSecond * hoursValue, "That multiplies m/s by hours. The units don't match: change the speed to km/h first.", 1),
      mistake((metresPerSecond / KMH_PER_MS) * hoursValue, "That divides by 3.6. Going from m/s to km/h makes the number bigger, so multiply.", 0),
      mistake(metresPerSecond * 60 * hoursValue, "That multiplies by 60, the minutes in an hour. Use 3.6 to change m/s into km/h.", 0),
    ]),
    keyWords: ["metres a second", "hours", "crossing"],
    scene: { groups: [], props: [{ kind: "ferry", label: `${shown(metresPerSecond)} m/s` }], caption: "A ferry crossing at a steady speed", people: c.people },
    diagram: speedLine(metresPerSecond, `${shown(metresPerSecond)} m/s`),
  });
}

/* ---------- Area: the square of the length factor ---------- */

type AreaFrame = "rug" | "tiles" | "stickers" | "pane";

const areaConversion: Generator = {
  id: "middle.units.area",
  level: "middle",
  topic: TOPIC,
  title: "Square metres and square centimetres",
  frames: ["rug", "tiles", "stickers", "pane"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as AreaFrame) {
      case "rug":
        return rugDraft(kit);
      case "tiles":
        return tilesDraft(kit);
      case "stickers":
        return stickersDraft(kit);
      default:
        return paneDraft(kit);
    }
  },
};

const SQUARE_FACTOR = 10000;

function rectangleOf(width: number, height: number, unit: UnitId, widthQ: Quantity, heightQ: Quantity, inside = "?"): Diagram {
  return { kind: "rectangle", width, height, unit, labels: { width: shown(widthQ.value), height: shown(heightQ.value), inside }, refs: { width: widthQ.id, height: heightQ.id } };
}

function rugDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const widthValue = 10 * between(ctx.rng, 8, 24);
  const lengthValue = 10 * between(ctx.rng, 12, 40);
  const width = quantity("width", "width of the rug", widthValue, "cm");
  const length = quantity("length", "length of the rug", lengthValue, "cm");
  const small = quantity("small", "area in square centimetres", widthValue * lengthValue, "cm2", "between");
  const area = quantity("area", "area in square metres", clean((widthValue * lengthValue) / SQUARE_FACTOR), "m2", "asked");
  const told = withAside(ctx, [width, length, small, area], [
    para`A rectangular rug ${w.at} measures ${given(width)} wide and ${given(length)} long. ${c.local.name}, ${c.local.role}, has measured it with a tape.`,
    para`A carpet shop will sell a matching one by the square metre.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`What is the ${asked("area")} of the rug in square metres?`,
    quantities: told.quantities,
    asked: area,
    equations: [equation("area in cm² = width × length", ["small", "width", "length"], (v) => v.small - v.width * v.length), equation("area in m² = area in cm² ÷ 10 000", ["area", "small"], (v) => v.area * SQUARE_FACTOR - v.small)],
    relations: relations(
      "area in m² = (width × length in cm) ÷ 10 000",
      ["area in m² = (width × length in cm) ÷ 100", "100 is for lengths. A square metre is 100 cm by 100 cm, which is 10 000 cm²."],
      ["area in m² = width × length in cm", "That's the area in square centimetres. A square metre is much bigger, so divide."],
      ["area in m² = (width × length in cm) × 10 000", "A square metre is bigger than a square centimetre, so there are fewer of them: divide."],
    ),
    steps: [
      step("Area in square centimetres: width times length.", `${widthValue} × ${lengthValue}`, small.value, "cm2", "small"),
      step("A square metre is 100 cm by 100 cm, which is 10 000 cm².", `${small.value} ÷ 10000`, area.value, "m2", "area"),
    ],
    idea: "A square metre is 100 cm by 100 cm, so it holds 100 × 100 = 10 000 square centimetres: area units change by the square of the length factor.",
    hints: ["Find the area in square centimetres first.", "How many square centimetres fit in one square metre? It is a 100 cm by 100 cm square.", "Divide by that number."],
    mistakes: plausibleMistakes(area.value, [
      mistake(small.value, "That's the area in square centimetres. The question wants square metres.", 1),
      mistake(small.value / 100, "That divides by 100, the length factor. For area it is 100 × 100 = 10 000.", 1),
      mistake(small.value / 1000, "That divides by 1000. A square metre is 100 × 100 = 10 000 square centimetres.", 1),
      mistake(((widthValue / 100) * lengthValue) / 10, "That converts the two sides in different ways. Use the same one for both: 100 cm to a metre.", 0),
    ]),
    keyWords: ["square metres", "area", "wide", "long"],
    scene: { groups: [], props: [{ kind: "carpet", label: `${widthValue} × ${lengthValue} cm` }], caption: "A rug, measured in centimetres", people: c.people },
    diagram: rectangleOf(widthValue, lengthValue, "cm", width, length),
  });
}

/** Tile sizes in centimetres, with the sides of rooms that tile them exactly. */
const TILE_SIZES = [20, 25, 50];

function tilesDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const side = ctx.rng.pick(TILE_SIZES);
  const widthTiles = between(ctx.rng, 6, 16);
  const lengthTiles = between(ctx.rng, 8, 20);
  const widthValue = clean((widthTiles * side) / 100);
  const lengthValue = clean((lengthTiles * side) / 100);
  const width = quantity("width", "width of the floor", widthValue, "m");
  const length = quantity("length", "length of the floor", lengthValue, "m");
  const tile = quantity("tile", "side of one tile", side, "cm");
  const floor = quantity("floor", "area of the floor", clean(widthValue * lengthValue), "m2", "between");
  const floorSmall = quantity("floorSmall", "area of the floor in cm²", clean(widthValue * lengthValue * SQUARE_FACTOR), "cm2", "between");
  const one = quantity("one", "area of one tile", side * side, "cm2", "between");
  const count = quantity("count", "number of tiles", widthTiles * lengthTiles, "item", "asked");
  const told = withAside(ctx, [width, length, tile, floor, floorSmall, one, count], [
    para`The floor of ${w.places[1]} is a rectangle ${given(width)} wide and ${given(length)} long.`,
    para`${c.local.name}, ${c.local.role}, plans to cover it with square tiles, each ${given(tile)} along a side, laid edge to edge with no gaps.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("tiles")} are needed?`,
    quantities: told.quantities,
    asked: count,
    equations: [
      equation("floor = width × length", ["floor", "width", "length"], (v) => v.floor - v.width * v.length),
      equation("floor in cm² = floor in m² × 10 000", ["floorSmall", "floor"], (v) => v.floorSmall - v.floor * SQUARE_FACTOR),
      equation("one tile = side × side", ["one", "tile"], (v) => v.one - v.tile * v.tile),
      equation("tiles × one tile = floor in cm²", ["count", "one", "floorSmall"], (v) => v.count * v.one - v.floorSmall),
    ],
    relations: relations(
      "tiles = (floor in cm²) ÷ (one tile in cm²)",
      ["tiles = floor in m² ÷ one tile in cm²", "The two areas are in different units. Put them in the same one before dividing."],
      ["tiles = (floor in m² × 100) ÷ one tile in cm²", "A square metre is 100 × 100 = 10 000 cm², not 100."],
      ["tiles = floor in cm² × one tile in cm²", "How many tiles fit is a division."],
    ),
    steps: [
      step("The floor's area in square metres.", `${shown(widthValue)} × ${shown(lengthValue)}`, floor.value, "m2", "floor"),
      step("A square metre is 10 000 square centimetres.", `${shown(floor.value)} × 10000`, floorSmall.value, "cm2", "floorSmall"),
      step("One tile covers its side times its side.", `${side} × ${side}`, one.value, "cm2", "one"),
      step("How many tiles cover the floor.", `${floorSmall.value} ÷ ${one.value}`, count.value, "item", "count"),
    ],
    idea: "Put the floor and the tile in the same area unit, square centimetres, remembering that one square metre is 10 000 of them.",
    hints: ["The floor is in metres and the tile is in centimetres. Pick one unit for both.", "A square metre holds 100 × 100 square centimetres.", "Then the number of tiles is the floor's area divided by one tile's area."],
    mistakes: plausibleMistakes(count.value, [
      mistake((floor.value * 100) / one.value, "That treats a square metre as 100 square centimetres. It is 100 × 100 = 10 000.", 1),
      mistake((floor.value * 1000) / one.value, "That treats a square metre as 1000 square centimetres. It is 100 × 100 = 10 000.", 1),
      mistake(floor.value / one.value, "That divides square metres by square centimetres without changing either.", 3),
      mistake(floorSmall.value / side, "That divides by the side of a tile, not by its area.", 3),
    ]),
    keyWords: ["tiles", "square", "wide", "long"],
    scene: { groups: [], props: [{ kind: "tiled-floor", label: `${side} cm tiles` }], caption: "A floor and its tiles", people: c.people },
    diagram: rectangleOf(widthValue, lengthValue, "m", width, length),
  });
}

function stickersDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  let picks = { widthValue: 2, heightValue: 1.5, stickerArea: 250 };
  for (let tries = 0; tries < 500; tries++) {
    const widthValue = clean(between(ctx.rng, 10, 40) / 10);
    const heightValue = clean(between(ctx.rng, 5, 20) / 10);
    const stickerArea = ctx.rng.pick([100, 200, 250, 400, 500, 1000]);
    if (Number.isInteger((widthValue * heightValue * SQUARE_FACTOR) / stickerArea)) {
      picks = { widthValue, heightValue, stickerArea };
      break;
    }
  }
  const { widthValue, heightValue, stickerArea } = picks;
  const width = quantity("width", "width of the banner", widthValue, "m");
  const height = quantity("height", "height of the banner", heightValue, "m");
  const sticker = quantity("sticker", "area of one sticker", stickerArea, "cm2");
  const banner = quantity("banner", "area of the banner", clean(widthValue * heightValue), "m2", "between");
  const bannerSmall = quantity("bannerSmall", "area of the banner in cm²", clean(widthValue * heightValue * SQUARE_FACTOR), "cm2", "between");
  const count = quantity("count", "number of stickers", clean((widthValue * heightValue * SQUARE_FACTOR) / stickerArea), "item", "asked");
  const told = withAside(ctx, [width, height, sticker, banner, bannerSmall, count], [
    para`${c.friend.run} is covering a banner ${w.at}. It is ${given(width)} wide and ${given(height)} high.`,
    para`Each sticker covers ${given(sticker)}, and ${c.friend.they} ${c.friend.does("stick")} them on edge to edge, with no gaps and no overlaps.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`How many ${asked("stickers")} does it take to cover the banner?`,
    quantities: told.quantities,
    asked: count,
    equations: [
      equation("banner = width × height", ["banner", "width", "height"], (v) => v.banner - v.width * v.height),
      equation("banner in cm² = banner in m² × 10 000", ["bannerSmall", "banner"], (v) => v.bannerSmall - v.banner * SQUARE_FACTOR),
      equation("stickers × one sticker = banner in cm²", ["count", "sticker", "bannerSmall"], (v) => v.count * v.sticker - v.bannerSmall),
    ],
    relations: relations(
      "stickers = (banner in cm²) ÷ (one sticker in cm²)",
      ["stickers = banner in m² ÷ one sticker in cm²", "The two areas are in different units. Put them in the same one before dividing."],
      ["stickers = (banner in m² × 100) ÷ one sticker in cm²", "A square metre is 100 × 100 = 10 000 cm², not 100."],
      ["stickers = banner in cm² × one sticker in cm²", "How many stickers fit is a division."],
    ),
    steps: [
      step("The banner's area in square metres.", `${shown(widthValue)} × ${shown(heightValue)}`, banner.value, "m2", "banner"),
      step("A square metre is 10 000 square centimetres.", `${shown(banner.value)} × 10000`, bannerSmall.value, "cm2", "bannerSmall"),
      step("How many stickers cover that.", `${bannerSmall.value} ÷ ${stickerArea}`, count.value, "item", "count"),
    ],
    idea: "Change the banner's area to square centimetres to match the stickers: one square metre is 10 000 of them.",
    hints: ["The banner is in square metres and a sticker in square centimetres. Match them up.", "A square metre holds 100 × 100 square centimetres.", "Then it is a division."],
    mistakes: plausibleMistakes(count.value, [
      mistake((banner.value * 100) / stickerArea, "That treats a square metre as 100 square centimetres. It is 100 × 100 = 10 000.", 1),
      mistake((banner.value * 1000) / stickerArea, "That treats a square metre as 1000 square centimetres. It is 100 × 100 = 10 000.", 1),
      mistake(banner.value / stickerArea, "That divides square metres by square centimetres without changing either.", 2),
    ]),
    keyWords: ["banner", "stickers", "square"],
    scene: { groups: [], props: [{ kind: "banner", label: `${shown(widthValue)} m × ${shown(heightValue)} m` }], caption: "A banner waiting for its stickers", people: c.people },
    diagram: rectangleOf(widthValue, heightValue, "m", width, height),
  });
}

function paneDraft(kit: Kit): Draft {
  const { c, w, ctx } = kit;
  const widthValue = clean(between(ctx.rng, 6, 30) / 10);
  const heightValue = clean(between(ctx.rng, 5, 24) / 10);
  const width = quantity("width", "width of the pane", widthValue, "m");
  const height = quantity("height", "height of the pane", heightValue, "m");
  const wideCm = quantity("wideCm", "width in centimetres", clean(widthValue * 100), "cm", "between");
  const highCm = quantity("highCm", "height in centimetres", clean(heightValue * 100), "cm", "between");
  const area = quantity("area", "area in square centimetres", clean(widthValue * heightValue * SQUARE_FACTOR), "cm2", "asked");
  const told = withAside(ctx, [width, height, wideCm, highCm, area], [
    para`A glass pane for the window frame of ${w.places[1]} is ${given(width)} wide and ${given(height)} high.`,
    para`${c.local.name}, ${c.local.role}, has to fill in the order form, which asks for the area in square centimetres.`,
  ]);
  return withAnswer({
    story: told.story,
    question: para`What is the ${asked("area")} of the pane in square centimetres?`,
    quantities: told.quantities,
    asked: area,
    equations: [
      equation("width in cm = width in m × 100", ["wideCm", "width"], (v) => v.wideCm - v.width * 100),
      equation("height in cm = height in m × 100", ["highCm", "height"], (v) => v.highCm - v.height * 100),
      equation("area = width × height, both in cm", ["area", "wideCm", "highCm"], (v) => v.area - v.wideCm * v.highCm),
    ],
    relations: relations(
      "area in cm² = (width in cm) × (height in cm)",
      ["area in cm² = (width × height in m) × 100", "100 is for lengths. A square metre is 100 cm by 100 cm, which is 10 000 cm²."],
      ["area in cm² = (width × height in m) ÷ 10 000", "A square centimetre is smaller than a square metre, so there are more of them: multiply."],
      ["area in cm² = width × height in m", "That's the area in square metres. The order form wants square centimetres."],
    ),
    steps: [
      step("Change the width to centimetres: 100 cm in a metre.", `${shown(widthValue)} × 100`, wideCm.value, "cm", "wideCm"),
      step("Change the height the same way.", `${shown(heightValue)} × 100`, highCm.value, "cm", "highCm"),
      step("Area is width times height, now both in centimetres.", `${shown(wideCm.value)} × ${shown(highCm.value)}`, area.value, "cm2", "area"),
    ],
    idea: "Change both lengths to centimetres before multiplying. Doing it afterwards means multiplying by 100 × 100, because area has two lengths in it.",
    hints: ["Change the sides to centimetres first. How many centimetres in a metre?", "Then find the area, width times height.", "Both sides were multiplied by 100, so the area is multiplied by 100 twice."],
    mistakes: plausibleMistakes(area.value, [
      mistake(widthValue * heightValue, "That's the area in square metres. The form wants square centimetres.", 2),
      mistake(widthValue * heightValue * 100, "That multiplies the area by 100, once. Both sides changed by 100, so the area changes by 100 × 100 = 10 000.", 2),
      mistake(widthValue * heightValue * 1000, "That multiplies by 1000. A square metre is 100 × 100 = 10 000 square centimetres.", 2),
    ]),
    keyWords: ["square centimetres", "area", "wide", "high"],
    scene: { groups: [], props: [{ kind: "picture-frame", label: `${shown(widthValue)} m × ${shown(heightValue)} m` }], caption: "A pane of glass, measured in metres", people: c.people },
    diagram: rectangleOf(widthValue, heightValue, "m", width, height),
  });
}

/* ---------- A conversion factor in the story ---------- */

type FactorFrame = "distance" | "length" | "mass" | "volume";

/**
 * One conversion with its factor told in the story. The imperial ones go to
 * metric and come up when the player's setting asks for imperial units; the
 * others use a metric or nautical unit that still needs its factor spelled out.
 */
type FactorCase = {
  values: number[];
  factor: number;
  /** The unit the number starts in and the unit the answer is in. */
  from: UnitId;
  to: UnitId;
  /** The start unit in words, one and many, and what the factor says. */
  fromWord: [string, string];
  toWord: string;
  /** The label of the thing measured and a prop that shows it. */
  thing: string;
  prop: (x: number) => Prop;
  story: (kit: Kit, x: Quantity, factor: Quantity) => Paragraph[];
  question: Paragraph;
  keyWords: string[];
  /** A second step that divides by a constant, for a conversion that passes through a smaller unit. */
  then?: { by: number; unit: UnitId; word: string };
};

const FACTOR_CASES: Record<"imperial" | "metric", Record<FactorFrame, FactorCase>> = {
  imperial: {
    distance: {
      values: [5, 10, 15, 20, 25, 30, 40, 50, 75, 100],
      factor: 1.6,
      from: "mi",
      to: "km",
      fromWord: ["mile", "miles"],
      toWord: "kilometres",
      thing: "distance",
      prop: (x) => ({ kind: "signpost", label: `${x} miles` }),
      story: ({ c, w }, x, factor) => [
        para`A road sign near ${w.places[0]} says that ${c.friend.run} still has ${given(x, `${x.value} miles`)} to go.`,
        para`A chart beside the sign says that one mile is about ${given(factor, `${factor.value} kilometres`)}, and ${c.friend.their} map is marked in kilometres only.`,
      ],
      question: para`How many ${asked("kilometres")} is that?`,
      keyWords: ["miles", "kilometres"],
    },
    length: {
      values: [10, 20, 25, 30, 40, 50],
      factor: 2.54,
      from: "in",
      to: "cm",
      fromWord: ["inch", "inches"],
      toWord: "centimetres",
      thing: "length",
      prop: (x) => ({ kind: "tape-measure", label: `${x} in` }),
      story: ({ c, w }, x, factor) => [
        para`${c.local.name}, ${c.local.role}, has a plank ${w.at} that is ${given(x, `${x.value} inches`)} long.`,
        para`The saw's guide is marked in centimetres. ${c.local.They} ${c.local.does("know")} that one inch is ${given(factor, `${factor.value} centimetres`)}.`,
      ],
      question: para`How many ${asked("centimetres")} is the plank?`,
      keyWords: ["inches", "centimetres"],
    },
    mass: {
      values: [10, 20, 30, 40, 50, 60, 80, 100],
      factor: 0.45,
      from: "lb",
      to: "kg",
      fromWord: ["pound", "pounds"],
      toWord: "kilograms",
      thing: "mass",
      prop: (x) => ({ kind: "kitchen-scale", label: `${x} lb` }),
      story: ({ c, w }, x, factor) => [
        para`A parcel ${w.at} weighs ${given(x, `${x.value} pounds`)}. ${c.friend.run} wants to post it abroad.`,
        para`The overseas post office charges by the kilogram. For the sums, take one pound to be ${given(factor, `${factor.value} kilograms`)}.`,
      ],
      question: para`How many ${asked("kilograms")} does the parcel weigh?`,
      keyWords: ["pounds", "kilograms"],
    },
    volume: {
      values: [2, 4, 5, 8, 10, 20, 25, 50],
      factor: 0.57,
      from: "pt",
      to: "l",
      fromWord: ["pint", "pints"],
      toWord: "litres",
      thing: "volume",
      prop: (x) => ({ kind: "measuring-jug", label: `${x} pints` }),
      story: ({ c, w }, x, factor) => [
        para`${c.local.name}, ${c.local.role}, pours ${given(x, `${x.value} pints`)} of milk into a churn ${w.at}.`,
        para`The recipe book is in litres. It says to take one pint to be ${given(factor, `${factor.value} litres`)}.`,
      ],
      question: para`How many ${asked("litres")} of milk is that?`,
      keyWords: ["pints", "litres"],
    },
  },
  metric: {
    distance: {
      values: [4, 6, 8, 10, 12, 20, 30],
      factor: 1.85,
      from: "item",
      to: "km",
      fromWord: ["nautical mile", "nautical miles"],
      toWord: "kilometres",
      thing: "distance",
      prop: (x) => ({ kind: "ferry", label: `${x} nautical miles` }),
      story: ({ c }, x, factor) => [
        para`A ferry between two islands sails ${given(x, `${x.value} nautical miles`)} each way. Sailors measure the sea in nautical miles.`,
        para`${c.friend.run} reads on the chart that one nautical mile is ${given(factor, `${factor.value} kilometres`)}, and wants the distance in kilometres.`,
      ],
      question: para`How many ${asked("kilometres")} does the ferry sail each way?`,
      keyWords: ["nautical miles", "kilometres"],
    },
    length: {
      values: [12, 13, 14, 15, 16, 17],
      factor: 10,
      from: "item",
      to: "m",
      fromWord: ["hand", "hands"],
      toWord: "metres",
      thing: "height",
      prop: (x) => ({ kind: "tape-measure", label: `${x} hands` }),
      story: ({ c, w }, x, factor) => [
        para`A horse at ${w.places[1]} stands ${given(x, `${x.value} hands`)} tall. Horse height is traditionally measured in hands.`,
        para`${c.local.name}, ${c.local.role}, says to take one hand to be ${given(factor, `${factor.value} centimetres`)} for the sums, and the form wants the height in metres.`,
      ],
      question: para`How many ${asked("metres")} tall is the horse?`,
      keyWords: ["hands", "metres"],
      then: { by: 100, unit: "cm", word: "centimetres" },
    },
    mass: {
      values: [1, 1.5, 2, 2.5, 3, 4, 5, 6],
      factor: 1000,
      from: "item",
      to: "kg",
      fromWord: ["tonne", "tonnes"],
      toWord: "kilograms",
      thing: "mass",
      prop: (x) => ({ kind: "delivery-van", label: `${x} tonnes` }),
      story: ({ c, w }, x, factor) => [
        para`A lorry brings ${given(x, `${x.value} tonnes`)} of grain to ${w.places[1]}. One tonne is ${given(factor, `${factor.value} kilograms`)}.`,
        para`${c.local.name}, ${c.local.role}, checks it against the order, which is written in kilograms.`,
      ],
      question: para`How many ${asked("kilograms")} of grain is that?`,
      keyWords: ["tonnes", "kilograms"],
    },
    volume: {
      values: [0.5, 1.2, 2, 2.5, 3.5, 4.8, 6],
      factor: 1000,
      from: "m3",
      to: "l",
      fromWord: ["cubic metre", "cubic metres"],
      toWord: "litres",
      thing: "volume",
      prop: (x) => ({ kind: "fish-tank", label: `${x} m³` }),
      story: ({ c, w }, x, factor) => [
        para`The water tank ${w.at} holds ${given(x, `${x.value} m³`)} of water. The label on the tank says that one cubic metre is ${given(factor, `${factor.value} litres`)}.`,
        para`${c.friend.run} reads litres on the tap's meter, so ${c.friend.they} ${c.friend.does("need")} the tank's capacity in litres.`,
      ],
      question: para`How many ${asked("litres")} does the tank hold?`,
      keyWords: ["cubic metre", "litres"],
    },
  },
};

const statedFactor: Generator = {
  id: "middle.units.stated-factor",
  level: "middle",
  topic: TOPIC,
  title: "A conversion with its factor",
  frames: ["distance", "length", "mass", "volume"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const spec = FACTOR_CASES[ctx.units][frame as FactorFrame];
    return factorDraft(kit, frame as FactorFrame, spec, ctx.rng.pick(spec.values));
  },
};

function factorDraft(kit: Kit, frame: FactorFrame, spec: FactorCase, xValue: number): Draft {
  const { c, ctx } = kit;
  const fromLabel = `${spec.thing} in ${spec.fromWord[1]}`;
  const x = quantity("x", fromLabel, xValue, spec.from);
  const factor = quantity("factor", `${spec.toWord} in one ${spec.fromWord[0]}`, spec.factor, "ratio");
  const hopValue = clean(xValue * spec.factor);
  const finalValue = spec.then ? clean(hopValue / spec.then.by) : hopValue;
  const hop = spec.then ? quantity("hop", `${spec.thing} in ${spec.then.word}`, hopValue, spec.then.unit, "between") : undefined;
  const answer = quantity("answer", `${spec.thing} in ${spec.toWord}`, finalValue, spec.to, "asked");
  const told = withAside(ctx, [x, factor, ...(hop ? [hop] : []), answer], spec.story(kit, x, factor));
  const steps: Step[] = [
    step(`Each ${spec.fromWord[0]} is ${shown(spec.factor)} ${hop ? spec.then!.word : spec.toWord}, so multiply.`, `${shown(xValue)} × ${shown(spec.factor)}`, hopValue, hop ? spec.then!.unit : spec.to, hop ? "hop" : "answer"),
    ...(hop && spec.then ? [step(`There are ${spec.then.by} ${spec.then.word} in a ${spec.to === "m" ? "metre" : spec.toWord}.`, `${shown(hopValue)} ÷ ${spec.then.by}`, finalValue, spec.to, "answer")] : []),
  ];
  const last = steps.length - 1;
  const rule = spec.then ? `${spec.toWord} = (number of ${spec.fromWord[1]} × ${spec.factor}) ÷ ${spec.then.by}` : `${spec.toWord} = number of ${spec.fromWord[1]} × ${shown(spec.factor)}`;
  return withAnswer({
    story: told.story,
    question: spec.question,
    quantities: told.quantities,
    asked: answer,
    equations: [
      equation(`${hop ? spec.then!.word : spec.toWord} = ${spec.fromWord[1]} × the factor`, [hop ? "hop" : "answer", "x", "factor"], (v) => v[hop ? "hop" : "answer"] - v.x * v.factor),
      ...(hop && spec.then ? [equation(`${spec.toWord} = ${spec.then.word} ÷ ${spec.then.by}`, ["answer", "hop"], (v) => v.answer * spec.then!.by - v.hop)] : []),
    ],
    relations: relations(
      rule,
      [spec.then ? `${spec.toWord} = number of ${spec.fromWord[1]} × ${spec.factor}` : `${spec.toWord} = number of ${spec.fromWord[1]} ÷ ${shown(spec.factor)}`, spec.then ? `That's in ${spec.then.word}. The question wants ${spec.toWord}, so divide by ${spec.then.by} as well.` : `The factor says how many ${spec.toWord} make one ${spec.fromWord[0]}, so each one is worth that many: multiply, don't divide.`],
      [`${spec.toWord} = number of ${spec.fromWord[1]} + ${shown(spec.factor)}`, "A conversion factor is a multiplier: every one of the units is worth that many of the new ones."],
      [`${spec.toWord} = number of ${spec.fromWord[1]}`, "The number changes when the unit does. The factor in the story says how."],
    ),
    steps,
    idea: `The story tells you what one ${spec.fromWord[0]} is worth. Every ${spec.fromWord[0]} is worth that much, so multiply by the factor.`,
    hints: [`How many ${spec.toWord} is one ${spec.fromWord[0]}? The story says.`, `You have several ${spec.fromWord[1]}, so how do you use that?`, "Multiply the number by the factor." + (hop ? ` Then change ${spec.then!.word} into ${spec.toWord}.` : "")],
    mistakes: plausibleMistakes(finalValue, [
      mistake(xValue / spec.factor, "That divides by the factor. Each one is worth that many of the new unit, so multiply.", 0),
      mistake(xValue, `That's the number in ${spec.fromWord[1]}, unchanged. Use the factor in the story to change the unit.`, last),
      ...(hop && spec.then ? [mistake(hopValue, `That's the answer in ${spec.then.word}. The question wants ${spec.toWord}.`, last), mistake(hopValue / 10, `That divides by 10. There are ${spec.then.by} ${spec.then.word} in a metre.`, last)] : []),
      mistake(xValue + spec.factor, "That adds the factor. A conversion factor multiplies.", 0),
    ]),
    keyWords: spec.keyWords,
    scene: { groups: [], props: [spec.prop(xValue)], caption: `${shown(xValue)} ${xValue === 1 ? spec.fromWord[0] : spec.fromWord[1]}, to be told in ${spec.toWord}`, people: c.people },
    diagram: { kind: "number-line", from: 0, to: xValue * 1.2, marks: [{ at: 0, label: "0" }, { at: xValue, label: `${shown(xValue)} ${spec.fromWord[1]}`, ref: "x" }], jumps: [{ from: 0, to: xValue, label: `into ${spec.toWord}?` }] },
  });
}

export const UNIT_CONVERSION: Generator[] = [metricTotal, metricCount, timeConversion, speedConversion, areaConversion, statedFactor];
