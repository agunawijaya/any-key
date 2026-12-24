import { asked, between, castFor, distinctMistakes, equation, given, key, mistake, para, quantity, quantityText, relations, step, type Cast } from "../../author";
import { pickAside } from "../../asides";
import { money, shown } from "../../numbers";
import type { Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run } from "../../types";
import { worldOf, type World } from "../../worlds";

/*
 * Negative numbers: temperatures that fall below zero, depths below sea level,
 * floors under the ground, bank balances that go overdrawn, and picking the
 * coldest of a list. Every reading is a signed quantity; the changes made to
 * them are plain amounts, so the story says "fell by 7" and the sum subtracts.
 * The wrong answers are the classic ones: losing the minus sign, treating -2
 * as colder than -15, and working out the gap as if both numbers sat above zero.
 */

const TOPIC = "negative-numbers";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

const EXACT = { kind: "exact" } as const;

const degrees = (n: number) => `${n} degree${n === 1 ? "" : "s"}`;

/** An aside, when this problem has one, goes last, so the story's own sentences stay together. */
function withClosingAside(ctx: MakeContext, quantities: Quantity[], story: Paragraph[]): { quantities: Quantity[]; story: Paragraph[] } {
  const extra = pickAside(ctx, quantities);
  return extra ? { quantities: [...quantities, extra.quantity], story: [...story, extra.line] } : { quantities, story };
}

/** Whether a wrong answer is the sort of number a player could type: not zero, near the answer's size, or a unit slip away. */
function believable(value: number, answer: number): boolean {
  const x = Math.abs(value);
  const y = Math.abs(answer);
  if (!Number.isFinite(value) || x < 1e-9) return false;
  if (y < 1e-9) return x <= 40;
  const ratio = x > y ? x / y : y / x;
  if (ratio <= 40) return true;
  const power = Math.log10(ratio);
  return Math.abs(power - Math.round(power)) < 0.01;
}

/** The mistakes worth offering: distinct, believable, whole where the answer is, and never negative where the answer can't be. */
function sensible(answer: number, canBeNegative: boolean, list: Mistake[]): Mistake[] {
  return distinctMistakes(
    answer,
    list.filter((m) => believable(m.value, answer) && Number.isInteger(m.value) && (canBeNegative || m.value >= 0)),
  );
}

/** Readings that sit far enough apart for their labels not to overlap on a number line. */
function spreadOut(values: number[], share = 0.1): boolean {
  const sorted = [...values].sort((a, b) => a - b);
  const span = sorted[sorted.length - 1] - sorted[0];
  return span > 0 && sorted.every((v, i) => i === 0 || v - sorted[i - 1] >= span * share);
}

const signText = (rise: boolean) => (rise ? "+" : "−");

/** "a, b and c" for runs that carry their own marks. */
function listOf(items: Run[][]): Run[] {
  return items.flatMap((item, i) => [...(i === 0 ? [] : i === items.length - 1 ? [" and "] : [", "]), ...item]);
}

/* ---------- A temperature, then one or two changes ---------- */

type AfterFrame = "night" | "freezer" | "hill" | "lab" | "greenhouse";

type Move = { rise: boolean; amount: number };

/** One or two changes from a start that may begin below zero, spaced so the number line stays readable. */
function temperatureMoves(ctx: MakeContext): { start: number; moves: Move[] } {
  for (let tries = 0; tries < 200; tries++) {
    const start = between(ctx.rng, -14, 8);
    const count = ctx.rng.float() < 0.5 ? 1 : 2;
    const firstRise = ctx.rng.float() < 0.5;
    const moves: Move[] = [{ rise: firstRise, amount: between(ctx.rng, 3, 14) }];
    if (count === 2) moves.push({ rise: ctx.rng.float() < 0.75 ? !firstRise : firstRise, amount: between(ctx.rng, 3, 12) });
    const readings = [start];
    for (const m of moves) readings.push(readings[readings.length - 1] + (m.rise ? m.amount : -m.amount));
    const final = readings[readings.length - 1];
    if (final >= -25 && final <= 20 && spreadOut(readings) && new Set(readings).size === readings.length) return { start, moves };
  }
  return { start: -4, moves: [{ rise: false, amount: 9 }] };
}

const MOVE_TEXT: Record<AfterFrame, (m: Move, q: Quantity, later: boolean, kit: Kit) => Paragraph> = {
  night: (m, q, later) =>
    later
      ? para`Before dawn the temperature ${m.rise ? "climbs" : "drops"} by ${given(q, degrees(q.value))}.`
      : para`By midnight the temperature has ${m.rise ? "risen" : "fallen"} by ${given(q, degrees(q.value))}.`,
  freezer: (m, q, later) =>
    m.rise
      ? para`${later ? "Then" : "Soon after"} a trolley of warm crates comes in, and the temperature ${key("climbs")} by ${given(q, degrees(q.value))}.`
      : para`${later ? "Then" : "Soon after"} the cooling fans go on, and the temperature ${key("drops")} by ${given(q, degrees(q.value))}.`,
  hill: (m, q, later) =>
    para`${later ? "On the far side of the top" : "Halfway up the hill"} it is ${given(q, degrees(q.value))} ${key(m.rise ? "warmer" : "colder")} than ${later ? "halfway up" : "at the foot"}.`,
  lab: (m, q, later, { c }) =>
    m.rise
      ? para`${later ? "Then" : "First"} ${c.local.name} stands the flask on a warm plate until it has warmed by ${given(q, degrees(q.value))}.`
      : para`${later ? "Then" : "First"} ${c.local.name} packs ice round the flask until it has cooled by ${given(q, degrees(q.value))}.`,
  greenhouse: (m, q, later) =>
    m.rise
      ? para`${later ? "Later" : "At noon"} the sun comes out and the greenhouse ${key("heats up")} by ${given(q, degrees(q.value))}.`
      : para`${later ? "Later" : "At noon"} a cold wind blows in and the greenhouse ${key("cools")} by ${given(q, degrees(q.value))}.`,
};

const afterChange: Generator = {
  id: "middle.negative.temperature-after",
  level: "middle",
  topic: TOPIC,
  title: "Warmer and colder",
  frames: ["night", "freezer", "hill", "lab", "greenhouse"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const { c, w } = kit;
    const f = frame as AfterFrame;
    const { start: startValue, moves } = temperatureMoves(ctx);
    const start = quantity("start", "starting temperature", startValue, "degC", "given", true);
    const changes = moves.map((m, i) => quantity(`change${i + 1}`, i === 0 ? "first change" : "second change", m.amount, "degC"));
    const readings = [startValue];
    for (const m of moves) readings.push(readings[readings.length - 1] + (m.rise ? m.amount : -m.amount));
    const middle = moves.length === 2 ? quantity("mid", "temperature after the first change", readings[1], "degC", "between", true) : undefined;
    const final = quantity("final", "final temperature", readings[readings.length - 1], "degC", "asked", true);

    const openings: Record<AfterFrame, Paragraph> = {
      night: para`${c.local.name}, ${c.local.role}, reads the thermometer outside ${w.places[0]} at dusk: ${given(start)}.`,
      freezer: para`${c.friend.run} checks the walk-in freezer ${w.at}, where the dial reads ${given(start)}.`,
      hill: para`${c.friend.run} sets off from the foot of the hill, where the temperature is ${given(start)}.`,
      lab: para`${c.local.name}, ${c.local.role}, has a flask of liquid that stands at ${given(start)}.`,
      greenhouse: para`The thermostat in the greenhouse behind ${w.places[1]} reads ${given(start)} at breakfast time.`,
    };
    const decoys: Record<AfterFrame, Decoy> = {
      night: decoy("wind", "speed of the wind", between(ctx.rng, 12, 45), "kmh", (q) => para`A wind of ${given(q)} blew from the north all night.`),
      freezer: decoy("tubs", "tubs of ice cream", between(ctx.rng, 20, 90), "item", (q) => para`The freezer holds ${given(q, `${q.value} tubs`)} of ice cream.`),
      hill: decoy("height", "height of the hill", 10 * between(ctx.rng, 20, 90), "m", (q) => para`The hill is ${given(q)} high.`),
      lab: decoy("volume", "liquid in the flask", 50 * between(ctx.rng, 4, 20), "ml", (q) => para`The flask holds ${given(q)} of the liquid.`),
      greenhouse: decoy("plants", "tomato plants", between(ctx.rng, 6, 40), "item", (q) => para`It is home to ${given(q, `${q.value} tomato plants`)}.`),
    };
    const decoyHere = ctx.rng.float() < 0.5 ? decoys[f] : undefined;
    const moveParagraphs = moves.map((m, i) => MOVE_TEXT[f](m, changes[i], i > 0, kit));
    const story = [openings[f], ...(decoyHere ? [decoyHere.line] : []), ...moveParagraphs];
    const quantities = [start, changes[0], ...(middle ? [middle, changes[1]] : []), ...(decoyHere ? [decoyHere.quantity] : []), final];

    const equations = moves.map((m, i) => {
      const from = i === 0 ? "start" : "mid";
      const to = i === moves.length - 1 ? "final" : "mid";
      const sign = m.rise ? 1 : -1;
      return equation(m.rise ? "new reading = old reading + rise" : "new reading = old reading − fall", [to, from, `change${i + 1}`], (v) => v[to] - (v[from] + sign * v[`change${i + 1}`]));
    });
    const steps = moves.map((m, i) => {
      const result = readings[i + 1];
      const unit = "degC" as const;
      const say = i === 0 ? (m.rise ? "A rise moves the reading up the scale, so add." : "A fall moves the reading down the scale, so subtract: below zero it gets more negative.") : "The next change starts from the new reading.";
      return step(say, `${shown(readings[i])} ${signText(m.rise)} ${m.amount}`, result, unit, i === moves.length - 1 ? "final" : "mid");
    });

    const first = moves[0];
    const last = moves[moves.length - 1];
    const wrong: Mistake[] = [
      mistake(Math.abs(final.value), "The size is right, but this reading is below zero: it needs a minus sign.", steps.length - 1),
      mistake(Math.abs(startValue) + (first.rise ? first.amount : -first.amount) + (moves[1] ? (moves[1].rise ? moves[1].amount : -moves[1].amount) : 0), "That treats the starting reading as if it were above zero. Below zero it is a negative number.", 0),
      mistake(readings[steps.length - 1] - (last.rise ? last.amount : -last.amount), "That changes the temperature the wrong way: a rise adds, a fall takes away.", steps.length - 1),
      ...(middle ? [mistake(middle.value, "That's the reading after the first change only. There's a second change to add on.", 1)] : []),
    ];
    return {
      story,
      question: para`What is the ${asked("temperature")} at the end (a minus sign means below zero)?`,
      quantities,
      asked: final,
      equations,
      relations: relations(
        moves.length === 1 ? "end = start + rise, or start − fall" : "work through the changes in order, each from the last reading",
        ["end = the size of the change", "The start matters too: the change is made to the reading you begin with."],
        ["end = start × change", "A change in temperature is added or taken away, not multiplied."],
      ),
      steps,
      idea: "Temperatures sit on a number line: a rise moves right, a fall moves left, and zero is not the end of the line.",
      hints: ["Picture the thermometer, with zero in the middle. Does this change move the reading up or down?", "A fall takes away. If you are already below zero, taking away takes you further below.", "Do the changes in the order of the story, each one from the reading before."],
      mistakes: sensible(final.value, true, wrong),
      keyWords: ["risen", "fallen", "climbs", "drops", "warmer", "colder", "heats up", "cools"],
      answer: { kind: "number", value: final.value, unit: "degC", form: "signed", tolerance: EXACT, units: [] },
      scene: { groups: [], props: afterProps(f, start), caption: `Starting at ${quantityText(start)}`, people: c.people },
      diagram: lineDiagram(readings, moves, middle ? ["start", "mid", "final"] : ["start", "final"]),
    };
  },
};

/** A fact that belongs to the situation but isn't needed: the quantity and the sentence that states it. */
type Decoy = { quantity: Quantity; line: Paragraph };

function decoy(id: string, label: string, value: number, unit: Quantity["unit"], say: (q: Quantity) => Paragraph): Decoy {
  const q = quantity(id, label, value, unit, "distractor");
  return { quantity: q, line: say(q) };
}

function afterProps(frame: AfterFrame, start: Quantity): Prop[] {
  const label = quantityText(start);
  if (frame === "freezer") return [{ kind: "freezer" }, { kind: "thermometer", label }];
  if (frame === "lab") return [{ kind: "thermometer", label }];
  if (frame === "hill") return [{ kind: "thermometer", label }, { kind: "signpost" }];
  return [{ kind: "thermometer", label }];
}

/** A number line with the readings marked, each jump labelled by its change. */
function lineDiagram(readings: number[], moves: Move[], ids: string[]): Draft["diagram"] {
  const low = Math.min(...readings, 0) - 2;
  const high = Math.max(...readings, 0) + 2;
  const zeroClear = readings.every((v) => Math.abs(v) >= 3);
  return {
    kind: "number-line",
    from: low,
    to: high,
    marks: [
      ...readings.map((v, i) => ({ at: v, label: i === readings.length - 1 ? "?" : shown(v), ref: ids[i] })),
      ...(zeroClear ? [{ at: 0, label: "0" }] : []),
    ],
    jumps: moves.map((m, i) => ({ from: readings[i], to: readings[i + 1], label: `${signText(m.rise)}${m.amount}` })),
  };
}

/* ---------- How far apart two readings are ---------- */

type GapFrame = "cities" | "fridge" | "cliff" | "trench" | "lift";

type Pair = { high: number; low: number };

function pairFor(ctx: MakeContext, frame: GapFrame): Pair {
  const pick = (lo: number, hi: number, step = 1) => step * between(ctx.rng, Math.ceil(lo / step), Math.floor(hi / step));
  switch (frame) {
    case "cities": {
      const high = pick(-6, 14);
      return { high, low: pick(-22, high - 5) };
    }
    case "fridge":
      return { high: pick(2, 6), low: pick(-26, -10) };
    case "cliff":
      return { high: pick(8, 45), low: -pick(5, 32) };
    case "trench": {
      const high = -pick(15, 120, 5);
      return { high, low: high - pick(20, 160, 5) };
    }
    case "lift":
      return { high: between(ctx.rng, 2, 9), low: -between(ctx.rng, 1, 4) };
  }
}

const gap: Generator = {
  id: "middle.negative.gap",
  level: "middle",
  topic: TOPIC,
  title: "How far apart",
  frames: ["cities", "fridge", "cliff", "trench", "lift"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const { c } = kit;
    const f = frame as GapFrame;
    const { high: highValue, low: lowValue } = pairFor(ctx, f);
    const span = highValue - lowValue;
    const unit = f === "cities" || f === "fridge" ? "degC" : f === "lift" ? "item" : "m";
    const high = quantity("high", { cities: "afternoon reading", fridge: "fridge temperature", cliff: "height of the gull", trench: "depth of the platform", lift: "top floor" }[f], highValue, unit, "given", true);
    const low = quantity("low", { cities: "morning reading", fridge: "freezer temperature", cliff: "depth of the fish", trench: "depth of the submarine", lift: "bottom floor" }[f], lowValue, unit, "given", true);
    const below = (v: number) => `${Math.abs(v)} m below sea level`;

    if (f === "lift") return liftTrip(kit, high, low, span);

    const story: Record<Exclude<GapFrame, "lift">, Paragraph[]> = {
      cities: [
        para`${c.local.name}, ${c.local.role}, keeps a weather diary. At dawn the thermometer in the yard read ${given(low)}.`,
        para`By the middle of the afternoon the same thermometer read ${given(high)}.`,
      ],
      fridge: [
        para`${c.friend.run} is testing the kitchen ${key("fridge")} and the ${key("freezer")} above it with the same thermometer.`,
        para`In the fridge it reads ${given(high)}, and in the freezer it reads ${given(low)}.`,
      ],
      cliff: [
        para`A gull glides ${given(high, `${high.value} m above sea level`)}, right over a diver's boat.`,
        para`Far below, a diver is hovering ${given(low, below(low.value))}, watching a fish.`,
      ],
      trench: [
        para`A research boat lowers a platform into the water, and it hangs ${given(high, below(high.value))}.`,
        para`A little submarine sits much deeper, ${given(low, below(low.value))}, and its pilot ${c.local.name} wants to bring it up to the platform.`,
      ],
    };
    const question: Record<Exclude<GapFrame, "lift">, Paragraph> = {
      cities: para`By how many ${asked("degrees")} did the temperature rise?`,
      fridge: para`How many ${asked("degrees")} colder is the freezer than the fridge?`,
      cliff: para`How many ${asked("metres")} is the gull above the diver?`,
      trench: para`How many ${asked("metres")} must the submarine rise?`,
    };
    const crossesZero = highValue > 0 && lowValue < 0;
    const wrong: Mistake[] = crossesZero
      ? [
          mistake(Math.abs(Math.abs(highValue) - Math.abs(lowValue)), "That subtracts the two sizes as if both were on the same side of zero. One is above and one below, so the gap goes across zero: add the two distances.", 0),
          mistake(Math.min(Math.abs(highValue), Math.abs(lowValue)), "That only measures the distance from zero to the nearer reading. The gap runs all the way from one reading to the other.", 0),
          mistake(Math.abs(highValue + lowValue), "That adds the readings. A gap is a difference: take the lower reading away from the higher.", 0),
        ]
      : [
          mistake(Math.abs(highValue) + Math.abs(lowValue), "That adds the two sizes. Both readings are on the same side of zero, so the gap is the difference between them.", 0),
          mistake(Math.abs(lowValue), "That's the distance of the lower reading from zero, not from the other reading.", 0),
          mistake(Math.abs(highValue), "That's the distance of the higher reading from zero, not the gap between the two.", 0),
        ];
    const unitWord = unit === "degC" ? "degrees" : "metres";
    const quantities = [high, low, quantity("gap", "gap between the readings", span, unit, "asked")];
    const withExtra = f === "cities" || f === "fridge" ? { story: story[f], quantities } : withClosingAside(ctx, quantities, story[f as Exclude<GapFrame, "lift">]);
    return {
      story: withExtra.story,
      question: question[f as Exclude<GapFrame, "lift">],
      quantities: withExtra.quantities,
      asked: quantities[2],
      equations: [equation("gap = higher reading − lower reading", ["gap", "high", "low"], (v) => v.gap - (v.high - v.low))],
      relations: relations("gap = higher − lower", ["gap = higher + lower", "Adding the readings doesn't give the distance between them."], ["gap = the lower reading", "The gap depends on both readings, not just one."]),
      steps: [step("Take the lower reading away from the higher one. Taking away a negative moves you up.", `${shown(highValue)} − ${lowValue < 0 ? `(${shown(lowValue)})` : shown(lowValue)}`, span, unit, "gap")],
      idea: `The distance between two numbers on the number line is the higher one minus the lower one, and a negative lower one makes the gap bigger. The answer is in ${unitWord}.`,
      hints: ["Sketch the number line with zero marked. Where do the two readings sit?", "Is one above zero and the other below? Then the gap goes across zero.", "Higher minus lower always gives a distance you can trust."],
      mistakes: sensible(span, false, wrong),
      keyWords: ["above sea level", "below sea level", "colder", "rise"],
      answer: { kind: "number", value: span, unit, form: "whole", tolerance: EXACT, units: [] },
      scene: { groups: [], props: gapProps(f, high), caption: `${shown(highValue)} and ${shown(lowValue)} on one scale`, people: c.people },
      diagram: f === "cities" || f === "fridge" ? { kind: "thermometer", from: lowValue, to: highValue, unit: "degC" } : gapLine(highValue, lowValue, unit),
    };
  },
};

function gapProps(frame: GapFrame, high: Quantity): Prop[] {
  switch (frame) {
    case "cities":
      return [{ kind: "thermometer", label: quantityText(high) }];
    case "fridge":
      return [{ kind: "freezer" }, { kind: "thermometer" }];
    case "cliff":
    case "trench":
      return [{ kind: "ferry" }];
    case "lift":
      return [{ kind: "staircase" }];
  }
}

function gapLine(high: number, low: number, unit: Quantity["unit"]): Draft["diagram"] {
  const from = Math.min(low, 0) - Math.abs(high - low) * 0.1;
  const to = Math.max(high, 0) + Math.abs(high - low) * 0.1;
  const label = (v: number) => (unit === "m" ? `${shown(v)} m` : shown(v));
  return { kind: "number-line", from, to, marks: [{ at: high, label: label(high), ref: "high" }, { at: low, label: label(low), ref: "low" }, ...(Math.abs(high) > 0.15 * (to - from) && Math.abs(low) > 0.15 * (to - from) ? [{ at: 0, label: "0" }] : [])], jumps: [{ from: low, to: high, label: "?" }] };
}

/** The lift variant: floors travelled, then the time for the trip. */
function liftTrip({ ctx, c }: Kit, high: Quantity, low: Quantity, floorsValue: number): Draft {
  const seconds = between(ctx.rng, 3, 6);
  const floors = quantity("floors", "floors between", floorsValue, "item", "between");
  const pace = quantity("pace", "time for one floor", seconds, "s");
  const time = quantity("time", "time for the whole trip", floorsValue * seconds, "s", "asked");
  const goingUp = ctx.rng.float() < 0.5;
  const [from, to] = goingUp ? [low, high] : [high, low];
  const floorText = (q: Quantity) => `floor ${shown(q.value)}`;
  const quantities = [high, low, pace, floors, time];
  const story = [
    para`In the tall building where ${c.local.name}, ${c.local.role}, works, the lift and the staircase both stop at every floor. Floor 0 is the ground floor, and the basements have ${key("minus numbers")}.`,
    para`The lift ${goingUp ? "starts" : "begins"} at ${given(from, floorText(from))} and ${goingUp ? "rises" : "sinks"} to ${given(to, floorText(to))}, taking ${given(pace, `${seconds} seconds`)} for every floor it passes.`,
  ];
  const wrong: Mistake[] = [
    mistake(floorsValue, "That's the number of floors, not the time. Each floor takes a few seconds.", 1),
    mistake((Math.abs(high.value) - Math.abs(low.value)) * seconds, "That takes the floor numbers away as if both were above ground. The ground floor is zero, so the lift passes through it.", 0),
    mistake(Math.abs(high.value + low.value) * seconds, "That adds the two floor numbers. Count the floors between them instead.", 0),
  ];
  const withExtra = withClosingAside(ctx, quantities, story);
  return {
    story: withExtra.story,
    question: para`How many ${asked("seconds")} does the whole trip take?`,
    quantities: withExtra.quantities,
    asked: time,
    equations: [
      equation("floors passed = top − bottom", ["floors", "high", "low"], (v) => v.floors - (v.high - v.low)),
      equation("time = floors × time for one floor", ["time", "floors", "pace"], (v) => v.time - v.floors * v.pace),
    ],
    relations: relations("time = (top − bottom) × seconds per floor", ["time = (top + bottom) × seconds per floor", "Adding floor numbers doesn't count the floors between them."], ["time = seconds per floor ÷ floors", "More floors take more time, so multiply."]),
    steps: [
      step("Count the floors between: top minus bottom, going through zero.", `${high.value} − (${shown(low.value)})`, floorsValue, "item", "floors"),
      step("Each floor takes the same time.", `${floorsValue} × ${seconds}`, time.value, "s", "time"),
    ],
    idea: "The number of steps between two places on a number line is the higher number minus the lower one, even when one is negative.",
    hints: ["How many floors does the lift pass between the two ends? Remember the ground floor is zero.", "Floors above and below the ground both count.", "Then use the time for one floor."],
    mistakes: sensible(time.value, false, wrong),
    keyWords: ["minus numbers"],
    answer: { kind: "number", value: time.value, unit: "s", form: "whole", tolerance: EXACT, units: [] },
    scene: { groups: [], props: [{ kind: "staircase" }], caption: `From ${floorText(from)} to ${floorText(to)}`, people: c.people },
    diagram: { kind: "number-line", from: low.value - 1, to: high.value + 1, marks: [{ at: high.value, label: shown(high.value), ref: "high" }, { at: low.value, label: shown(low.value), ref: "low" }, { at: 0, label: "0" }], jumps: [{ from: low.value, to: high.value, label: "?" }] },
  };
}

/* ---------- Where a diver, a lift or a cage ends up ---------- */

type DepthFrame = "diver" | "submarine" | "lift" | "mine";

type Leg = { up: boolean; amount: number };

type DepthSpec = { unit: "m" | "item"; start: [number, number, number]; amount: [number, number, number]; floor: number; ceiling: number };

/** Ranges as [low, high, step], with the lowest and highest the trip may reach. */
const DEPTH_SPECS: Record<DepthFrame, DepthSpec> = {
  diver: { unit: "m", start: [-25, -6, 1], amount: [3, 18, 1], floor: -40, ceiling: -1 },
  submarine: { unit: "m", start: [-180, -40, 5], amount: [10, 90, 5], floor: -300, ceiling: -5 },
  lift: { unit: "item", start: [-3, 5, 1], amount: [1, 7, 1], floor: -4, ceiling: 9 },
  mine: { unit: "m", start: [-90, -20, 5], amount: [10, 60, 5], floor: -150, ceiling: 20 },
};

function depthTrip(ctx: MakeContext, frame: DepthFrame): { start: number; legs: Leg[]; positions: number[] } {
  const spec = DEPTH_SPECS[frame];
  const pick = ([lo, hi, step]: [number, number, number]) => step * between(ctx.rng, Math.ceil(lo / step), Math.floor(hi / step));
  for (let tries = 0; tries < 300; tries++) {
    const start = pick(spec.start);
    const firstUp = ctx.rng.float() < 0.5;
    const legs: Leg[] = [
      { up: firstUp, amount: pick(spec.amount) },
      { up: ctx.rng.float() < 0.8 ? !firstUp : firstUp, amount: pick(spec.amount) },
    ];
    const positions = [start];
    for (const leg of legs) positions.push(positions[positions.length - 1] + (leg.up ? leg.amount : -leg.amount));
    const inside = positions.every((p) => p >= spec.floor && p <= spec.ceiling);
    if (inside && new Set(positions).size === 3 && spreadOut(positions, spec.unit === "item" ? 0.08 : 0.1)) return { start, legs, positions };
  }
  return { start: spec.start[0], legs: [{ up: false, amount: spec.amount[0] }, { up: true, amount: spec.amount[0] }], positions: [spec.start[0], spec.start[0] - spec.amount[0], spec.start[0]] };
}

const depthChange: Generator = {
  id: "middle.negative.depth",
  level: "middle",
  topic: TOPIC,
  title: "Up and down from sea level",
  frames: ["diver", "submarine", "lift", "mine"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const { c, w } = kit;
    const f = frame as DepthFrame;
    const spec = DEPTH_SPECS[f];
    const { start: startValue, legs, positions } = depthTrip(ctx, f);
    const unit = spec.unit;
    const [midValue, finalValue] = [positions[1], positions[2]];
    const start = quantity("start", "starting position", startValue, unit, "given", true);
    const moves = legs.map((l, i) => quantity(`move${i + 1}`, i === 0 ? "first move" : "second move", l.amount, unit));
    const asDepth = f !== "lift" && f !== "mine" && finalValue < 0 && ctx.rng.float() < 0.4;
    const mid = quantity("mid", "position after the first move", midValue, unit, "between", true);
    const position = quantity("final", "final position", finalValue, unit, asDepth ? "between" : "asked", true);
    const depth = quantity("depth", "depth now", -finalValue, unit, "asked");
    const amountText = (q: Quantity) => (unit === "m" ? `${q.value} m` : `${q.value} floor${q.value === 1 ? "" : "s"}`);
    const startText = (): string => {
      if (unit === "item") return `floor ${shown(startValue)}`;
      return startValue < 0 ? `${Math.abs(startValue)} m below ${f === "mine" ? "the surface" : "sea level"}` : `${startValue} m above ${f === "mine" ? "the surface" : "sea level"}`;
    };

    const verbs: Record<DepthFrame, [string, string]> = { diver: ["swim", "dive"], submarine: ["rise", "dive"], lift: ["go", "go"], mine: ["rise", "sink"] };
    const move = (leg: Leg, q: Quantity, later: boolean): Paragraph => {
      const lead = later ? "Then" : "First";
      const [upVerb, downVerb] = verbs[f];
      if (f === "diver") return para`${lead} ${c.friend.they} ${c.friend.does(leg.up ? upVerb : downVerb)} ${leg.up ? "up" : "down"} ${given(q, amountText(q))}.`;
      if (f === "submarine") return para`${lead} the submarine ${leg.up ? "rises" : "dives"} ${given(q, amountText(q))}.`;
      if (f === "lift") return para`${lead} the lift goes ${leg.up ? "up" : "down"} ${given(q, amountText(q))}.`;
      return para`${lead} the cage ${leg.up ? "is wound up" : "sinks"} ${given(q, amountText(q))}.`;
    };
    const opening: Record<DepthFrame, Paragraph> = {
      diver: para`${c.friend.run} is diving off a boat near ${w.places[0]}, now ${given(start, startText())}.`,
      submarine: para`The research submarine ${key("Dolly")} is cruising ${given(start, startText())} under the harbour ferry.`,
      lift: para`The lift in a tall building, beside the main staircase, starts at ${given(start, startText())}. Floor 0 is the ground floor, and the basements have ${key("minus numbers")}.`,
      mine: para`In an old mine ${c.local.name}, ${c.local.role}, rides a cage on a winch, and it stands ${given(start, startText())}.`,
    };
    const story = [opening[f], move(legs[0], moves[0], false), move(legs[1], moves[1], true)];
    const quantities = [start, moves[0], mid, moves[1], position, ...(asDepth ? [depth] : [])];
    const asker = asDepth ? depth : position;

    const sign = (l: Leg) => (l.up ? 1 : -1);
    const askText: Record<DepthFrame, Paragraph> = {
      diver: asDepth ? para`How ${asked("deep")} is ${c.friend.run} below sea level now?` : para`What is ${c.friend.run}'s ${asked("height")} above sea level now (a minus sign means below it)?`,
      submarine: asDepth ? para`How ${asked("deep")} below sea level is the submarine now?` : para`What is the submarine's ${asked("height")} above sea level now (a minus sign means below it)?`,
      lift: para`Which ${asked("floor")} is the lift at now?`,
      mine: para`What is the cage's ${asked("height")} above the surface now (a minus sign means below it)?`,
    };
    const wrong: Mistake[] = asDepth
      ? [
          mistake(Math.abs(startValue) + legs[0].amount + legs[1].amount, "That adds every move to the starting depth. A move up makes the depth smaller, not bigger.", 1),
          mistake(Math.abs(midValue), "That's the depth after the first move only. There's a second move to make.", 1),
          mistake(Math.abs(startValue + sign(legs[0]) * legs[0].amount - sign(legs[1]) * legs[1].amount), "That makes the second move the wrong way round. Up lessens the depth, down deepens it.", 1),
        ]
      : [
          mistake(Math.abs(finalValue), "The size is right, but the place is below zero, so it needs a minus sign.", 1),
          mistake(midValue, "That's the position after the first move only. There's a second move to make.", 1),
          mistake(midValue - sign(legs[1]) * legs[1].amount, "That makes the second move the wrong way round: a move up adds, a move down takes away.", 1),
          mistake(Math.abs(startValue) + sign(legs[0]) * legs[0].amount + sign(legs[1]) * legs[1].amount, "That treats the starting place as above zero. Below zero, it's a negative number.", 0),
        ];

    const steps = [
      step(legs[0].up ? "Going up adds to the position." : "Going down takes away from the position, so a negative number gets more negative.", `${shown(startValue)} ${signText(legs[0].up)} ${legs[0].amount}`, midValue, unit, "mid"),
      step("The second move starts from the new position.", `${shown(midValue)} ${signText(legs[1].up)} ${legs[1].amount}`, finalValue, unit, "final"),
      ...(asDepth ? [step("A depth is how far below zero it is, so flip the sign.", `0 − (${shown(finalValue)})`, -finalValue, unit, "depth")] : []),
    ];
    const asProp: Record<DepthFrame, Prop[]> = {
      diver: [{ kind: "ferry" }],
      submarine: [{ kind: "ferry" }],
      lift: [{ kind: "staircase", label: `floor ${shown(startValue)}` }],
      mine: [{ kind: "crane-load" }],
    };
    const withExtra = withClosingAside(ctx, quantities, story);
    return {
      story: withExtra.story,
      question: askText[f],
      quantities: withExtra.quantities,
      asked: asker,
      equations: [
        equation("after first move = start ± move", ["mid", "start", "move1"], (v) => v.mid - (v.start + sign(legs[0]) * v.move1)),
        equation("after second move = middle ± move", ["final", "mid", "move2"], (v) => v.final - (v.mid + sign(legs[1]) * v.move2)),
        ...(asDepth ? [equation("depth = −position", ["depth", "final"], (v) => v.depth + v.final)] : []),
      ],
      relations: relations("new position = old position + move up, or − move down", ["new position = the size of the move", "The move starts from where you already are."], ["new position = old position × move", "A move up or down is added or taken away, not multiplied."]),
      steps,
      idea: "Height and depth live on one number line through zero: up is positive, down is negative, and each move adds or takes away from where you are.",
      hints: ["Mark sea level (or the ground floor) as zero. Is the start above or below it?", "Each move up adds and each move down takes away, starting from the last position.", asDepth ? "At the end, a depth is how far below zero you are, written without the minus." : "Write the answer with a minus sign if it ends below zero."],
      mistakes: sensible(asker.value, !asDepth, wrong),
      keyWords: ["minus numbers", "below sea level", "above sea level", "below the surface"],
      answer: { kind: "number", value: asker.value, unit, form: asDepth ? "whole" : "signed", tolerance: EXACT, units: [] },
      scene: { groups: [], props: asProp[f], caption: `Starting ${startText()}`, people: c.people },
      diagram: lineDiagram(positions, legs.map((l) => ({ rise: l.up, amount: l.amount })), ["start", "mid", "final"]),
    };
  },
};

/* ---------- A balance that can go below zero ---------- */

type BalanceFrame = "bank" | "tab" | "club" | "ledger";

type Entry = { pay: boolean; cents: number };

const balanceWords: Record<BalanceFrame, { pay: (cents: Run) => Run[]; spend: (cents: Run) => Run[]; clear: string }> = {
  bank: { pay: (a) => ["pays in ", a], spend: (a) => ["takes out ", a], clear: "How much must be paid in to bring the account back to zero?" },
  tab: { pay: (a) => ["puts ", a, " on account"], spend: (a) => ["buys ", a, " of goods on the tab"], clear: "How much must be paid to clear the tab completely?" },
  club: { pay: (a) => ["collects ", a, " in fees"], spend: (a) => ["spends ", a, " on a trip"], clear: "How much must the club raise to bring the fund back to zero?" },
  ledger: { pay: (a) => ["earns ", a, " doing chores"], spend: (a) => ["borrows ", a, " for a game"], clear: "How much must be earned to clear the debt?" },
};

const balance: Generator = {
  id: "middle.negative.balance",
  level: "middle",
  topic: TOPIC,
  title: "In the red",
  frames: ["bank", "tab", "club", "ledger"],
  make(ctx, frame) {
    const { c } = kitFor(ctx);
    const f = frame as BalanceFrame;
    const coin = ctx.currency === "pound" ? "penny" : "cent";
    const major = ctx.currency === "pound" ? "pound" : "dollar";
    const asMoney = (cents: number, show = false) => (show ? money(cents, ctx.currency) : money(cents, ctx.currency, true));
    const quarters = (lo: number, hi: number) => 25 * between(ctx.rng, lo, hi);

    let trip: { start: number; entries: Entry[]; marks: number[] } | undefined;
    for (let tries = 0; tries < 300 && !trip; tries++) {
      const start = (ctx.rng.float() < 0.7 ? -1 : 1) * quarters(8, 160);
      const firstPay = ctx.rng.float() < 0.5;
      const entries: Entry[] = [
        { pay: firstPay, cents: quarters(8, 120) },
        { pay: !firstPay, cents: quarters(6, 140) },
      ];
      const marks = [start];
      for (const e of entries) marks.push(marks[marks.length - 1] + (e.pay ? e.cents : -e.cents));
      if (Math.abs(marks[2]) <= 20000 && marks[2] !== 0 && new Set(marks).size === 3 && spreadOut(marks, 0.16)) trip = { start, entries, marks };
    }
    const { start: startValue, entries, marks } = trip ?? { start: -2500, entries: [{ pay: true, cents: 4000 }, { pay: false, cents: 1500 }], marks: [-2500, 1500, 0] };
    const finalValue = marks[2];
    const clearing = finalValue < 0 && ctx.rng.float() < 0.45;

    const start = quantity("start", "balance at the start", startValue, coin, "given", true);
    const amounts = entries.map((e, i) => quantity(`entry${i + 1}`, e.pay ? "money paid in" : "money paid out", e.cents, coin));
    const mid = quantity("mid", "balance after the first entry", marks[1], coin, "between", true);
    const final = quantity("final", "balance at the end", finalValue, coin, clearing ? "between" : "asked", true);
    const toClear = quantity("clear", "amount to clear the debt", -finalValue, coin, "asked");

    const words = balanceWords[f];
    const startLines: Record<BalanceFrame, (owes: boolean, amount: Run) => Paragraph> = {
      bank: (owes, amount) => (owes ? para`${c.friend.run}'s account is overdrawn by ${amount}.` : para`${c.friend.run}'s account holds ${amount}.`),
      tab: (owes, amount) => (owes ? para`${c.friend.run} owes the corner stall ${amount} on the tab.` : para`${c.friend.run} has a credit of ${amount} at the corner stall.`),
      club: (owes, amount) => (owes ? para`The ${c.thing.name} club owes its treasurer ${amount}.` : para`The ${c.thing.name} club's fund holds ${amount}.`),
      ledger: (owes, amount) => (owes ? para`${c.friend.run} owes Dad ${amount} in pocket-money advances.` : para`${c.friend.run} has ${amount} saved up with Dad.`),
    };
    const startLine = startLines[f](startValue < 0, given(start, asMoney(Math.abs(startValue))));
    const entryLine = (e: Entry, q: Quantity, later: boolean): Paragraph => {
      const subject: Run[] = f === "club" ? ["the club"] : [c.friend.run];
      const act = e.pay ? words.pay(given(q, asMoney(q.value))) : words.spend(given(q, asMoney(q.value)));
      return para`${later ? "Then" : "First"}, ${subject} ${act}.`;
    };
    const story = [startLine, entryLine(entries[0], amounts[0], false), entryLine(entries[1], amounts[1], true)];
    const quantities = [start, amounts[0], mid, amounts[1], final, ...(clearing ? [toClear] : [])];
    const asker = clearing ? toClear : final;
    const sign = (e: Entry) => (e.pay ? 1 : -1);
    const dollars = (cents: number) => shown(cents / 100, 2);

    const wrong: Mistake[] = clearing
      ? [
          mistake(Math.abs(startValue), "That's how far from zero the account started. The paying in and taking out come first.", 0),
          mistake(Math.abs(marks[1]), "That's how much was owed after the first entry only. Make the second entry, too.", 1),
          mistake(Math.abs(startValue + sign(entries[0]) * entries[0].cents - sign(entries[1]) * entries[1].cents), "That makes the second entry the wrong way round: paying in adds and taking out subtracts.", 1),
        ]
      : [
          mistake(Math.abs(finalValue), "The size is right, but the balance is below zero: it needs a minus sign.", 1),
          mistake(Math.abs(startValue) + sign(entries[0]) * entries[0].cents + sign(entries[1]) * entries[1].cents, "That treats the starting overdraft as money in the account. A debt counts as a negative number.", 0),
          mistake(marks[1], "That's the balance after the first entry only. Make the second entry too.", 1),
          mistake(startValue - sign(entries[0]) * entries[0].cents - sign(entries[1]) * entries[1].cents, "That does both entries the wrong way round: paying in adds, and taking out subtracts.", 0),
        ];
    const steps = [
      step(entries[0].pay ? "Paying in adds to the balance, even when it starts below zero." : "Taking out subtracts, so a balance below zero goes lower still.", `${shown(startValue / 100, 2)} ${signText(entries[0].pay)} ${dollars(entries[0].cents)}`, marks[1] / 100, major, "mid"),
      step("The second entry works from the new balance.", `${shown(marks[1] / 100, 2)} ${signText(entries[1].pay)} ${dollars(entries[1].cents)}`, finalValue / 100, major, "final"),
      ...(clearing ? [step("To get back to zero, you need the opposite of the balance.", `0 − (${shown(finalValue / 100, 2)})`, -finalValue / 100, major, "clear")] : []),
    ];
    const propFor: Record<BalanceFrame, Prop> = { bank: { kind: "bank-book" }, tab: { kind: "receipt" }, club: { kind: "coins" }, ledger: { kind: "coins" } };
    const aside = withClosingAside(ctx, quantities, story);
    const labelOf = (v: number) => money(v, ctx.currency, true);
    const asProps: Prop[] = [{ ...propFor[f], label: labelOf(startValue) }];
    return {
      story: aside.story,
      question: clearing ? para`${asked(words.clear)}` : para`What is the ${asked("balance")} at the end (a minus sign means below zero)?`,
      quantities: aside.quantities,
      asked: asker,
      equations: [
        equation("after first entry = start ± amount", ["mid", "start", "entry1"], (v) => v.mid - (v.start + sign(entries[0]) * v.entry1)),
        equation("at the end = middle ± amount", ["final", "mid", "entry2"], (v) => v.final - (v.mid + sign(entries[1]) * v.entry2)),
        ...(clearing ? [equation("to clear = −balance", ["clear", "final"], (v) => v.clear + v.final)] : []),
      ],
      relations: relations("balance = balance + money in − money out, taken in order", ["balance = money in − money out, ignoring the start", "The balance at the start counts too, even when it is a debt."], ["balance = the size of the debt + money in + money out", "Money taken out lowers the balance; it is not added."]),
      steps,
      idea: "A balance is a number on the line through zero: money in moves it up, money out moves it down, and a debt is a negative balance.",
      hints: ["Is the starting balance above zero or a debt? A debt is a negative number.", "Paying in moves the balance up the line, taking out moves it down. Do the entries in order.", clearing ? "To get back to zero from a debt, you need to add the same amount as the debt." : "If the balance ends below zero, say so with a minus sign."],
      mistakes: sensible(asker.value, asker.value < 0, wrong),
      keyWords: ["overdrawn", "debt", "owes", "credit"],
      answer: { kind: "number", value: asker.value, unit: coin, form: "money", tolerance: EXACT, units: [coin] },
      scene: { groups: [], props: asProps, caption: startValue < 0 ? "Starting below zero" : "Starting above zero", people: c.people },
      diagram: moneyLine(marks, entries, labelOf),
    };
  },
};

function moneyLine(marks: number[], entries: Entry[], label: (v: number) => string): Draft["diagram"] {
  const low = Math.min(...marks, 0);
  const high = Math.max(...marks, 0);
  const pad = (high - low) * 0.12;
  return {
    kind: "number-line",
    from: low - pad,
    to: high + pad,
    marks: marks.map((v, i) => ({ at: v, label: i === marks.length - 1 ? "?" : label(v), ref: ["start", "mid", "final"][i] })),
    jumps: entries.map((e, i) => ({ from: marks[i], to: marks[i + 1], label: `${signText(e.pay)}${label(e.cents)}` })),
  };
}

/* ---------- The coldest, the warmest, the spread ---------- */

type ExtremeFrame = "mornings" | "shelves" | "stations" | "tents";

type Ask = "coldest" | "warmest" | "spread";

const READING_NAMES: Record<ExtremeFrame, string[]> = {
  mornings: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  shelves: ["the top shelf", "the second shelf", "the middle shelf", "the fourth shelf", "the bottom shelf"],
  stations: ["Low Station", "the Mill", "the Pass", "the Ridge", "the Summit"],
  tents: ["tent 1", "tent 2", "tent 3", "tent 4", "tent 5"],
};

const SCOPE: Record<ExtremeFrame, string> = { mornings: "this week", shelves: "in the cold store", stations: "on the mountain", tents: "at the camp" };

/** Five distinct readings, at least two below zero and one above, far enough apart to label. */
function fiveReadings(ctx: MakeContext): number[] {
  for (let tries = 0; tries < 400; tries++) {
    const readings = Array.from({ length: 5 }, () => between(ctx.rng, -16, 12));
    const sorted = [...readings].sort((a, b) => a - b);
    const gapsOk = sorted.every((v, i) => i === 0 || v - sorted[i - 1] >= 3);
    if (gapsOk && readings.filter((r) => r < 0).length >= 2 && readings.some((r) => r > 0)) return readings;
  }
  return [-9, 4, -2, 11, -14];
}

const extremes: Generator = {
  id: "middle.negative.extremes",
  level: "middle",
  topic: TOPIC,
  title: "Coldest and warmest",
  frames: ["mornings", "shelves", "stations", "tents"],
  make(ctx, frame) {
    const { c } = kitFor(ctx);
    const f = frame as ExtremeFrame;
    const values = fiveReadings(ctx);
    const names = READING_NAMES[f];
    const readings = values.map((v, i) => quantity(`t${i + 1}`, `reading at ${names[i]}`, v, "degC", "given", true));
    const coldValue = Math.min(...values);
    const warmValue = Math.max(...values);
    const ask: Ask = ctx.rng.pick(["coldest", "warmest", "spread"] as Ask[]);
    const coldest = quantity("coldest", "coldest reading", coldValue, "degC", ask === "coldest" ? "asked" : "between", true);
    const warmest = quantity("warmest", "warmest reading", warmValue, "degC", ask === "warmest" ? "asked" : "between", true);
    const spread = quantity("spread", "gap from coldest to warmest", warmValue - coldValue, "degC", "asked");
    const asker = ask === "coldest" ? coldest : ask === "warmest" ? warmest : spread;
    const ids = readings.map((r) => r.id);
    const listing = listOf(readings.map((q, i) => [`${names[i]}: `, given(q)]));
    const opening: Record<ExtremeFrame, string> = {
      mornings: `${c.friend.name} wrote down the temperature at dawn on five frosty mornings.`,
      shelves: `A thermometer was left on each of the five shelves of the freezer.`,
      stations: `Five weather stations are marked on a map of the mountain railway.`,
      tents: `An expedition pitched five tents at different spots on the ice.`,
    };
    const story = [
      para`${opening[f]} The readings were ${listing}.`,
      para`${c.local.name}, ${c.local.role}, wants to know how the ${key("lowest")} and ${key("highest")} readings compare.`,
    ];
    const question: Record<Ask, Paragraph> = {
      coldest: para`What is the ${asked("lowest")} reading ${SCOPE[f]} (a minus sign means below zero)?`,
      warmest: para`What is the ${asked("highest")} reading ${SCOPE[f]} (a minus sign means below zero)?`,
      spread: para`How many ${asked("degrees")} lower is the coldest reading than the warmest ${SCOPE[f]}?`,
    };
    const negatives = values.filter((v) => v < 0);
    const nearestZeroBelow = Math.max(...negatives);
    const bigDigits = values.reduce((best, v) => (Math.abs(v) > Math.abs(best) ? v : best), values[0]);
    const smallDigits = values.reduce((best, v) => (Math.abs(v) < Math.abs(best) ? v : best), values[0]);
    const wrong: Record<Ask, Mistake[]> = {
      coldest: [
        mistake(nearestZeroBelow, "That's the negative reading nearest to zero, so it is the warmest of the cold ones. The more digits after the minus, the colder it is.", 0),
        mistake(smallDigits, "That has the smallest digits, but digits alone don't decide it: below zero, the bigger the digits after the minus, the colder it is.", 0),
        mistake(Math.abs(coldValue), "The size is right, but the reading is below zero: it needs a minus sign.", 0),
      ],
      warmest: [
        mistake(bigDigits, "That's the reading with the biggest digits, but a number with a minus sign is below zero and so is colder.", 0),
        mistake(coldValue, "That's the coldest reading, the other end of the list.", 0),
        mistake(Math.abs(coldValue), "That drops the minus sign of the coldest reading. A reading below zero is never the warmest if any is above zero.", 0),
      ],
      spread: [
        mistake(warmValue + coldValue, "That adds the two readings. The gap between them is the warmest minus the coldest.", 1),
        mistake(Math.abs(Math.abs(warmValue) - Math.abs(coldValue)), "That subtracts the sizes as if both were on the same side of zero. The coldest is below zero, so the gap crosses it.", 1),
        mistake(warmValue, "That only measures from zero up to the warmest reading. The gap runs all the way down to the coldest.", 1),
        mistake(Math.abs(coldValue), "That only measures from the coldest reading up to zero. The gap runs all the way up to the warmest.", 1),
      ],
    };
    const steps = ask === "spread"
      ? [
          step("Find the lowest number on the number line: the one furthest below zero.", `${shown(coldValue)}`, coldValue, "degC", "coldest"),
          step("Find the highest number on the number line.", `${shown(warmValue)}`, warmValue, "degC", "warmest"),
          step("The gap is the warmest minus the coldest; taking away a negative moves you up.", `${shown(warmValue)} − (${shown(coldValue)})`, warmValue - coldValue, "degC", "spread"),
        ]
      : ask === "coldest"
        ? [step("Colder means further down the number line: the reading furthest below zero is the lowest.", shown(coldValue), coldValue, "degC", "coldest")]
        : [step("Warmer means further up the number line: the biggest reading is the highest.", shown(warmValue), warmValue, "degC", "warmest")];
    const equations = [
      ...(ask !== "warmest" ? [equation("coldest = the lowest reading", ["coldest", ...ids], (v) => v.coldest - Math.min(...ids.map((id) => v[id])))] : []),
      ...(ask !== "coldest" ? [equation("warmest = the highest reading", ["warmest", ...ids], (v) => v.warmest - Math.max(...ids.map((id) => v[id])))] : []),
      ...(ask === "spread" ? [equation("gap = warmest − coldest", ["spread", "warmest", "coldest"], (v) => v.spread - (v.warmest - v.coldest))] : []),
    ];
    const quantities = ask === "spread" ? [...readings, coldest, warmest, spread] : [...readings, asker];
    const propFor: Record<ExtremeFrame, Prop[]> = { mornings: [{ kind: "thermometer" }], shelves: [{ kind: "freezer" }], stations: [{ kind: "map" }], tents: [{ kind: "thermometer" }] };
    const low = Math.min(...values, 0) - 2;
    const high = Math.max(...values, 0) + 2;
    return {
      story,
      question: question[ask],
      quantities,
      asked: asker,
      equations,
      relations: relations(
        ask === "coldest" ? "coldest = the reading furthest below zero" : ask === "warmest" ? "warmest = the reading furthest above zero" : "gap = warmest − coldest",
        ["coldest = the reading with the smallest digits", "Digits after a minus sign work backwards: −15 is colder than −2."],
        ["the biggest digits are the biggest number", "Below zero, bigger digits mean a smaller number."],
      ),
      steps,
      idea: "On the number line, the further left a number sits the smaller it is: below zero, the bigger the digits, the colder the reading.",
      hints: ["Put the readings on a number line with zero marked. Which one sits furthest to the left?", "A reading with a minus sign is below zero; bigger digits after the minus mean colder.", ask === "spread" ? "The gap is the warmest minus the coldest." : "Compare readings by their place on the line, not by the size of the digits."],
      mistakes: sensible(asker.value, ask !== "spread", wrong[ask]),
      keyWords: ["lowest", "highest"],
      answer: { kind: "number", value: asker.value, unit: "degC", form: ask === "spread" ? "whole" : "signed", tolerance: EXACT, units: [] },
      scene: { groups: [], props: propFor[f], caption: "Five readings", people: c.people },
      diagram: {
        kind: "number-line",
        from: low,
        to: high,
        marks: [...readings.map((q) => ({ at: q.value, label: shown(q.value), ref: q.id })), ...(values.every((v) => Math.abs(v) >= 3) ? [{ at: 0, label: "0" }] : [])],
        jumps: [],
      },
    };
  },
};

export const NEGATIVE_NUMBERS: Generator[] = [afterChange, gap, depthChange, balance, extremes];
