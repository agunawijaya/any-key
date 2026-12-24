import { asked, between, castFor, equation, given, key, mistake, para, quantity, quantityText, relations, step, type Cast } from "../../author";
import { shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Draft, Generator, MakeContext, Mistake, Quantity, Run, Step, Tolerance } from "../../types";
import type { UnitId } from "../../units";
import { worldOf, type World } from "../../worlds";
import { aOrAn, introduce } from "./mechanics-kit";
import { sensibleMistakes } from "../middle/sensible-mistakes";

/*
 * Electricity at High School level: Ohm's law in a single loop and the
 * mains in a workshop. The series problems ask for a current, the voltage
 * across one part, or a resistance worked back from a meter; the parallel
 * ones for a total current, the power of one lamp, and the energy and cost
 * of leaving several things on. Every problem states its numbers with their
 * units, and the slips are the real ones: resistances combined the wrong
 * way, V ÷ R taken for a power, minutes left as minutes.
 */

const TOPIC = "electricity";

/** A number as a step writes it: two decimals, or three figures below one. */
const num = (x: number) => shown(forReader(x));

const NEAREST_PERCENT: Tolerance = { kind: "relative", share: 0.01 };

const decimalAnswer = (q: Quantity): Draft["answer"] => ({ kind: "number", value: q.value, unit: q.unit, form: "decimal", tolerance: NEAREST_PERCENT, units: [] });

/**
 * The slips worth showing: ones a player could type, and ones the answer's
 * own tolerance would not already accept as right.
 */
const slips = (answer: number, list: Mistake[]): Mistake[] => sensibleMistakes(answer, list.filter((m) => Math.abs(m.value - answer) > 0.03 * Math.max(1, Math.abs(answer), Math.abs(m.value))));

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

/** One worked step with its algebra and the arithmetic slips a student really writes. */
function worked(say: string, show: string, work: string, value: number, unit: UnitId, finds: string, wrong: [string, string][]): Step {
  return { ...step(say, work, value, unit, finds), show, wrong };
}

const ORDINAL = ["first", "second", "third"];

const sumOf = (xs: number[]) => xs.reduce((total, x) => total + x, 0);

/** The resistance of parts side by side: the slip a player makes when parts are in a line. */
const sideBySide = (ohms: number[]) => 1 / sumOf(ohms.map((r) => 1 / r));

/** "4 Ω, 6 Ω and 8 Ω" as marked runs, each tied to its quantity. */
function listRuns(items: Quantity[], text: (q: Quantity) => string = quantityText): Run[] {
  return items.flatMap((q, i): Run[] => {
    const joiner = i === 0 ? "" : i === items.length - 1 ? " and " : ", ";
    return joiner ? [joiner, given(q, text(q))] : [given(q, text(q))];
  });
}

/** A time in minutes, written out in full in a story. */
const minutesText = (q: Quantity) => `${shown(q.value)} minutes`;

type Circuit = Extract<NonNullable<Draft["diagram"]>, { kind: "circuit" }>;

/**
 * The drawing of a circuit with each part labelled by its own number. A part
 * whose value is the answer is named in `hidden` and drawn as a "?".
 */
function circuitOf(layout: Circuit["layout"], battery: Quantity, kind: Circuit["parts"][number]["kind"], parts: Quantity[], meter?: Circuit["meter"], hidden: string[] = []): Circuit {
  return {
    kind: "circuit",
    layout,
    battery: { label: quantityText(battery), ref: battery.id },
    parts: parts.map((q) => ({ kind, label: hidden.includes(q.id) ? "?" : quantityText(q), ref: q.id })),
    ...(meter ? { meter } : {}),
  };
}

const batteryScene = (c: Cast, caption: string, prop: "battery-circuit" | "radiator" = "battery-circuit") => ({ groups: [], props: [{ kind: prop }], caption, people: c.people });

/* ---------- One loop: the series circuit ---------- */

type SeriesFrame = "torch" | "fairy" | "current-meter" | "voltage-meter" | "board";

const SERIES_FRAMES: SeriesFrame[] = ["torch", "fairy", "current-meter", "voltage-meter", "board"];

const SUPPLIES = [3, 4.5, 6, 9, 12];

const OHMS = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20];

const KILOOHMS = [1, 2.2, 3.3, 4.7, 6.8, 10];

const SERIES_IDEA = "In a single loop the same current flows through every part, and the resistances add. Ohm's law, voltage = current × resistance, then links the three.";

const series: Generator = {
  id: "high.electricity.series",
  level: "high",
  topic: TOPIC,
  title: "Parts in a line",
  frames: SERIES_FRAMES,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as SeriesFrame) {
      case "torch":
        return currentInLoop(kit);
      case "fairy":
        return voltageAcrossBulb(kit);
      case "current-meter":
        return resistanceFromAmmeter(kit);
      case "voltage-meter":
        return resistanceFromVoltmeter(kit);
      default:
        return voltageOnBoard(kit);
    }
  },
};

/** A battery and `count` resistances in a line that draw a current worth measuring. */
function loopNumbers(ctx: MakeContext, count: number): { volts: number; ohms: number[] } {
  for (;;) {
    const volts = ctx.rng.pick(SUPPLIES);
    const ohms = Array.from({ length: count }, () => ctx.rng.pick(OHMS));
    const current = volts / sumOf(ohms);
    if (current >= 0.1 && current <= 1.5) return { volts, ohms };
  }
}

const resistances = (ohms: number[], noun: string): Quantity[] => ohms.map((r, i) => quantity(`r${i + 1}`, `resistance of the ${ORDINAL[i]} ${noun}`, r, "ohm"));

/** The current in a loop of lamps. */
function currentInLoop({ ctx, c }: Kit): Draft {
  const { volts: supply, ohms } = loopNumbers(ctx, ctx.rng.pick([2, 3]));
  const totalOhms = sumOf(ohms);
  const currentA = supply / totalOhms;
  const volts = quantity("volts", "voltage of the battery", supply, "V");
  const lamps = resistances(ohms, "lamp");
  const extra = quantity("extra", "time the torch has been lit", between(ctx.rng, 5, 40), "min", "distractor");
  const total = quantity("total", "total resistance", totalOhms, "ohm", "between");
  const current = quantity("current", "current in the loop", currentA, "A", "asked");
  const ids = lamps.map((q) => q.id);
  const sum = ohms.map(num).join(" + ");
  const slip = ohms.map((r) => `1 ÷ ${num(r)}`).join(" + ");
  return {
    story: [
      para`${c.friend.run} builds a torch from ${aOrAn(volts)} ${given(volts)} battery and ${ohms.length} lamps wired one after another in a single loop. The lamps have resistances of ${listRuns(lamps)}, and the torch has been lit for ${given(extra, minutesText(extra))}.`,
      para`The ${key("same current")} flows through every lamp in turn, and the battery's voltage is shared out between them.`,
    ],
    question: para`What ${asked("current")} flows round the loop?`,
    quantities: [volts, ...lamps, extra, total, current],
    asked: current,
    equations: [
      equation("total resistance = sum of the resistances", ["total", ...ids], (v) => v.total - sumOf(ids.map((id) => v[id]))),
      equation("voltage = current × total resistance", ["volts", "current", "total"], (v) => v.volts - v.current * v.total),
    ],
    relations: relations(
      "current = voltage ÷ (the resistances added together)",
      ["current = voltage ÷ (the resistances combined as 1 ÷ (1/R₁ + 1/R₂))", "That is how parts side by side combine. In one loop the resistances simply add."],
      ["current = voltage × total resistance", "A bigger resistance lets less current through, so it divides."],
      ["current = voltage ÷ one lamp's resistance", "The current passes through every lamp, so all their resistances count."],
    ),
    steps: [
      worked("In a single loop the resistances add.", "R = R₁ + R₂ + …", sum, totalOhms, "ohm", "total", [
        [`1 ÷ (${slip})`, "That is how parts side by side combine. In one loop the resistances simply add."],
        [ohms.map(num).join(" × "), "Resistances in a line are added, not multiplied."],
      ]),
      worked("Ohm's law gives the current: the voltage divided by the total resistance.", "I = V ÷ R", `${num(supply)} ÷ ${num(totalOhms)}`, currentA, "A", "current", [
        [`${num(totalOhms)} ÷ ${num(supply)}`, "Current is voltage over resistance, not the other way round."],
        [`${num(supply)} ÷ ${num(ohms[0])}`, "That only counts the first lamp, but the current has to pass through them all."],
      ]),
    ],
    idea: SERIES_IDEA,
    hints: ["Sketch the loop. Does the current split anywhere, or is it the same all the way round?", "What single resistance would do the work of all the lamps together?", "Then use Ohm's law: voltage = current × resistance."],
    mistakes: slips(currentA, [
      mistake(supply / sideBySide(ohms), "That combines the lamps as if they were side by side. In one loop the resistances add.", 0),
      mistake(supply / ohms[0], "That counts only the first lamp. The current has to pass through every one.", 1),
      mistake(totalOhms / supply, "That turns Ohm's law upside down: current is voltage divided by resistance.", 1),
      mistake(totalOhms, "That is the total resistance, not the current. Divide the voltage by it.", 1),
    ]),
    keyWords: ["same current", "one after another"],
    answer: decimalAnswer(current),
    scene: batteryScene(c, `${aOrAn(volts, true)} ${quantityText(volts)} battery and ${ohms.length} lamps in a loop`),
    diagram: circuitOf("series", volts, "lamp", lamps, { kind: "ammeter", label: "?", ref: "current" }),
  };
}

/** The voltage across one of three bulbs on a string. */
function voltageAcrossBulb({ ctx, c }: Kit): Draft {
  const { volts: supply, ohms } = loopNumbers(ctx, 3);
  const which = between(ctx.rng, 0, 2);
  const totalOhms = sumOf(ohms);
  const currentA = supply / totalOhms;
  const dropV = currentA * ohms[which];
  const volts = quantity("volts", "voltage of the battery pack", supply, "V");
  const bulbs = resistances(ohms, "bulb");
  const extra = quantity("extra", "length of the string", between(ctx.rng, 2, 8), "m", "distractor");
  const total = quantity("total", "total resistance", totalOhms, "ohm", "between");
  const current = quantity("current", "current in the string", currentA, "A", "between");
  const drop = quantity(`drop${which + 1}`, `voltage across the ${ORDINAL[which]} bulb`, dropV, "V", "asked");
  const ids = bulbs.map((q) => q.id);
  const here = bulbs[which];
  return {
    story: [
      para`A string of fairy lights has three bulbs wired one after another, and it runs from ${aOrAn(volts)} ${given(volts)} battery pack. The bulbs have resistances of ${listRuns(bulbs)}, and the string is ${given(extra)} long.`,
      para`The battery's voltage is shared out between the bulbs, and the ${key("same current")} flows through each of them.`,
    ],
    question: para`What is the ${asked("voltage")} across the ${ORDINAL[which]} bulb?`,
    quantities: [volts, ...bulbs, extra, total, current, drop],
    asked: drop,
    equations: [
      equation("total resistance = sum of the resistances", ["total", ...ids], (v) => v.total - sumOf(ids.map((id) => v[id]))),
      equation("voltage = current × total resistance", ["volts", "current", "total"], (v) => v.volts - v.current * v.total),
      equation(`voltage across the ${ORDINAL[which]} bulb = current × its resistance`, [drop.id, "current", here.id], (v) => v[drop.id] - v.current * v[here.id]),
    ],
    relations: relations(
      "voltage across a bulb = current × that bulb's resistance",
      ["voltage across a bulb = battery voltage ÷ number of bulbs", "The voltage is shared in proportion to the resistances, not equally."],
      ["voltage across a bulb = battery voltage", "The battery's voltage is shared out between the bulbs, so each gets only part of it."],
      ["voltage across a bulb = current ÷ that bulb's resistance", "Voltage is current times resistance."],
    ),
    steps: [
      worked("In a single loop the resistances add.", "R = R₁ + R₂ + R₃", ohms.map(num).join(" + "), totalOhms, "ohm", "total", [
        [`1 ÷ (${ohms.map((r) => `1 ÷ ${num(r)}`).join(" + ")})`, "That is how parts side by side combine. In one loop the resistances simply add."],
        [ohms.map(num).join(" × "), "Resistances in a line are added, not multiplied."],
      ]),
      worked("The current is the same everywhere in the loop: the battery voltage over the total resistance.", "I = V ÷ R", `${num(supply)} ÷ ${num(totalOhms)}`, currentA, "A", "current", [
        [`${num(totalOhms)} ÷ ${num(supply)}`, "Current is voltage over resistance, not the other way round."],
        [`${num(supply)} ÷ ${num(ohms[which])}`, "That puts the whole battery across one bulb. The voltage is shared between all three."],
      ]),
      worked(`The voltage across the ${ORDINAL[which]} bulb is the current times that bulb's resistance.`, "V = I R", `${num(currentA)} × ${num(ohms[which])}`, dropV, "V", drop.id, [
        [`${num(currentA)} ÷ ${num(ohms[which])}`, "Voltage is current times resistance, not divided."],
        [`${num(supply)} ÷ 3`, "The voltage is shared in proportion to the resistances, not equally."],
      ]),
    ],
    idea: `${SERIES_IDEA} The voltage across one part is the current times that part's resistance.`,
    hints: ["Find the one current that flows through all three bulbs.", "What is the total resistance of the string?", "Then apply voltage = current × resistance to the bulb you want."],
    mistakes: slips(dropV, [
      mistake(supply, "That puts the whole battery voltage across one bulb. It is shared between all three.", 2),
      mistake(supply / 3, "That shares the voltage equally. A bigger resistance takes a bigger share.", 2),
      mistake(currentA, "That is the current, not the voltage across the bulb. Multiply by its resistance.", 2),
      mistake(supply / ohms[which], "That divides the battery voltage by one bulb's resistance, which gives a current, and a wrong one.", 1),
    ]),
    keyWords: ["same current", "one after another"],
    answer: decimalAnswer(drop),
    scene: batteryScene(c, `Three bulbs in a line on ${aOrAn(volts)} ${quantityText(volts)} battery pack`),
    diagram: circuitOf("series", volts, "lamp", bulbs, { kind: "voltmeter", label: "?", ref: drop.id, across: which }),
  };
}

/** A resistance worked back from the current an ammeter reads. */
function resistanceFromAmmeter({ ctx, c }: Kit): Draft {
  const { volts: supply, readingA, knownOhms, totalOhms } = meterNumbers(ctx, (volts, reading) => {
    const total = volts / reading;
    return Number.isInteger(total) && total >= 6 && total <= 120;
  });
  const unknownOhms = totalOhms - knownOhms;
  const volts = quantity("volts", "voltage of the battery", supply, "V");
  const r1 = quantity("r1", "resistance of the known resistor", knownOhms, "ohm");
  const reading = quantity("reading", "reading of the ammeter", readingA, "A");
  const extra = quantity("extra", "time the experiment ran", between(ctx.rng, 3, 15), "min", "distractor");
  const total = quantity("total", "total resistance", totalOhms, "ohm", "between");
  const r2 = quantity("r2", "resistance of the unknown resistor", unknownOhms, "ohm", "asked");
  return {
    story: [
      para`${c.friend.run} joins ${aOrAn(volts)} ${given(volts)} battery in a single loop with a resistor of ${given(r1)} and a second resistor whose value is unknown. An ammeter in the loop reads ${given(reading)}.`,
      para`The leads and the ammeter have almost no resistance, and the experiment ran for ${given(extra, minutesText(extra))}. The ${key("same current")} passes through both resistors.`,
    ],
    question: para`What is the ${asked("resistance")} of the unknown resistor?`,
    quantities: [volts, r1, reading, extra, total, r2],
    asked: r2,
    equations: [
      equation("voltage = current × total resistance", ["volts", "reading", "total"], (v) => v.volts - v.reading * v.total),
      equation("unknown resistance = total resistance − known resistance", ["r2", "total", "r1"], (v) => v.r2 - (v.total - v.r1)),
    ],
    relations: relations(
      "unknown resistance = (voltage ÷ current) − known resistance",
      ["unknown resistance = voltage ÷ current", "That is the resistance of the whole loop. The known resistor is part of it."],
      ["unknown resistance = (voltage ÷ current) + known resistance", "The known resistor is part of the total, so take it away rather than adding it."],
      ["unknown resistance = voltage × current − known resistance", "Voltage divided by current gives resistance, not voltage times current."],
    ),
    steps: [
      worked("The ammeter shows the current in the whole loop, so the voltage over the current is the total resistance.", "R = V ÷ I", `${num(supply)} ÷ ${num(readingA)}`, totalOhms, "ohm", "total", [
        [`${num(supply)} × ${num(readingA)}`, "Resistance is voltage divided by current, not multiplied."],
        [`${num(readingA)} ÷ ${num(supply)}`, "Resistance is voltage over current, not the other way round."],
      ]),
      worked("The two resistances add to the total, so take the known one away.", "R₂ = R − R₁", `${num(totalOhms)} − ${num(knownOhms)}`, unknownOhms, "ohm", "r2", [
        [`${num(totalOhms)} + ${num(knownOhms)}`, "The known resistor is part of the total, so subtract it."],
        [`${num(totalOhms)}`, "That is the whole loop's resistance, including the known resistor."],
      ]),
    ],
    idea: "The ammeter reads the one current in the loop, so the voltage over that current is the total resistance. The unknown resistor is what is left after the known one is taken away.",
    hints: ["What does the ammeter tell you about the whole loop?", "What total resistance does that voltage and current make?", "How much of the total is the known resistor?"],
    mistakes: slips(unknownOhms, [
      mistake(totalOhms, "That is the resistance of the whole loop. Take the known resistor away.", 1),
      mistake(totalOhms + knownOhms, "That adds the known resistor instead of taking it away from the total.", 1),
      mistake(supply * readingA - knownOhms, "That starts from voltage × current, which is a power. The total resistance is voltage ÷ current.", 0),
      mistake(1 / (readingA / supply - 1 / knownOhms), "That treats the two resistors as side by side. In one loop they add.", 1),
    ]),
    keyWords: ["same current", "ammeter"],
    answer: decimalAnswer(r2),
    scene: batteryScene(c, `${aOrAn(volts, true)} ${quantityText(volts)} battery, a known resistor and an unknown one`),
    diagram: circuitOf("series", volts, "resistor", [r1, r2], { kind: "ammeter", label: quantityText(reading), ref: "reading" }, ["r2"]),
  };
}

/** A battery, a known resistor and an ammeter reading with a total that comes out whole, so the unknown resistor is tidy. */
function meterNumbers(ctx: MakeContext, fits: (volts: number, reading: number) => boolean) {
  const readings = [0.1, 0.2, 0.25, 0.4, 0.5, 0.6, 0.8, 1, 1.5];
  for (;;) {
    const volts = ctx.rng.pick(SUPPLIES);
    const readingA = ctx.rng.pick(readings);
    if (!fits(volts, readingA)) continue;
    const totalOhms = volts / readingA;
    const knownOhms = ctx.rng.pick(OHMS.filter((r) => r <= totalOhms - 2));
    if (knownOhms !== undefined) return { volts, readingA, knownOhms, totalOhms };
  }
}

/** A resistance worked back from the voltage a voltmeter reads across the known resistor. */
function resistanceFromVoltmeter({ ctx, c }: Kit): Draft {
  const { supply, knownOhms, unknownOhms, currentA } = voltmeterNumbers(ctx);
  const readingV = currentA * knownOhms;
  const volts = quantity("volts", "voltage of the battery", supply, "V");
  const r1 = quantity("r1", "resistance of the known resistor", knownOhms, "ohm");
  const reading = quantity("reading", "reading of the voltmeter", readingV, "V");
  const extra = quantity("extra", "time the experiment ran", between(ctx.rng, 3, 15), "min", "distractor");
  const left = quantity("left", "voltage across the unknown resistor", supply - readingV, "V", "between");
  const current = quantity("current", "current in the loop", currentA, "A", "between");
  const r2 = quantity("r2", "resistance of the unknown resistor", unknownOhms, "ohm", "asked");
  return {
    story: [
      para`${c.friend.run} joins ${aOrAn(volts)} ${given(volts)} battery in a single loop with a resistor of ${given(r1)} and a second resistor whose value is unknown. A voltmeter placed across the known resistor reads ${given(reading)}.`,
      para`The experiment ran for ${given(extra, minutesText(extra))}. The ${key("same current")} passes through both resistors, and the battery's voltage is shared out between them.`,
    ],
    question: para`What is the ${asked("resistance")} of the unknown resistor?`,
    quantities: [volts, r1, reading, extra, left, current, r2],
    asked: r2,
    equations: [
      equation("voltage across the unknown = battery voltage − voltmeter reading", ["left", "volts", "reading"], (v) => v.left - (v.volts - v.reading)),
      equation("reading = current × known resistance", ["reading", "current", "r1"], (v) => v.reading - v.current * v.r1),
      equation("voltage across the unknown = current × unknown resistance", ["left", "current", "r2"], (v) => v.left - v.current * v.r2),
    ],
    relations: relations(
      "unknown resistance = (battery voltage − voltmeter reading) ÷ current",
      ["unknown resistance = battery voltage ÷ current", "That would put the whole battery across the unknown resistor. The known one takes its share."],
      ["unknown resistance = voltmeter reading ÷ current", "The voltmeter is across the known resistor, so that is the known resistor's resistance."],
      ["unknown resistance = (battery voltage − voltmeter reading) × current", "Resistance is voltage divided by current, not multiplied."],
    ),
    steps: [
      worked("The voltage not across the known resistor is across the unknown one.", "V₂ = battery voltage − reading", `${num(supply)} − ${num(readingV)}`, supply - readingV, "V", "left", [
        [`${num(supply)} + ${num(readingV)}`, "The unknown resistor gets what is left, so subtract."],
        [`${num(readingV)}`, "That is the voltage across the known resistor, not the unknown one."],
      ]),
      worked("Ohm's law on the known resistor gives the current in the loop.", "I = V ÷ R", `${num(readingV)} ÷ ${num(knownOhms)}`, currentA, "A", "current", [
        [`${num(knownOhms)} ÷ ${num(readingV)}`, "Current is voltage over resistance, not the other way round."],
        [`${num(supply)} ÷ ${num(knownOhms)}`, "The battery's whole voltage isn't across the known resistor; the meter shows its share."],
      ]),
      worked("The same current crosses the unknown resistor, so its resistance is its voltage over that current.", "R₂ = V₂ ÷ I", `${num(supply - readingV)} ÷ ${num(currentA)}`, unknownOhms, "ohm", "r2", [
        [`${num(supply)} ÷ ${num(currentA)}`, "That uses the whole battery voltage, which is shared by both resistors."],
        [`${num(supply - readingV)} × ${num(currentA)}`, "Resistance is voltage divided by current, not multiplied."],
      ]),
    ],
    idea: "The voltmeter gives one resistor's share of the battery. That share over its resistance is the current, and the rest of the voltage over that same current is the other resistance.",
    hints: ["The voltmeter is across the known resistor only. How much voltage is left for the unknown one?", "What current does the known resistor's reading tell you?", "The same current flows through the unknown resistor."],
    mistakes: slips(unknownOhms, [
      mistake(supply / currentA, "That puts the whole battery voltage across the unknown resistor, but the known one takes some of it.", 2),
      mistake(knownOhms, "The voltmeter reading over the current is the known resistor again, not the unknown one.", 2),
      mistake((supply - readingV) * currentA, "That multiplies voltage by current. Resistance is voltage divided by current.", 2),
      mistake((supply * knownOhms) / readingV, "That is the resistance of the whole loop. Take the known resistor away.", 2),
    ]),
    keyWords: ["same current", "voltmeter"],
    answer: decimalAnswer(r2),
    scene: batteryScene(c, `${aOrAn(volts, true)} ${quantityText(volts)} battery with a voltmeter across the known resistor`),
    diagram: circuitOf("series", volts, "resistor", [r1, r2], { kind: "voltmeter", label: quantityText(reading), ref: "reading" }, ["r2"]),
  };
}

/** Two resistors and a current chosen so the battery voltage comes out in whole halves of a volt. */
function voltmeterNumbers(ctx: MakeContext) {
  const currents = [0.1, 0.2, 0.25, 0.4, 0.5, 0.6, 0.8, 1];
  for (;;) {
    const knownOhms = ctx.rng.pick(OHMS);
    const unknownOhms = ctx.rng.pick(OHMS.filter((r) => r !== knownOhms));
    const currentA = ctx.rng.pick(currents);
    const supply = currentA * (knownOhms + unknownOhms);
    if (supply >= 3 && supply <= 24 && Number.isInteger(supply * 2)) return { supply, knownOhms, unknownOhms, currentA };
  }
}

/** The voltage across the second of two resistors on a hobby board, in kilohms and milliamps. */
function voltageOnBoard({ ctx, c }: Kit): Draft {
  const supply = ctx.rng.pick([5, 9, 12]);
  const first = ctx.rng.pick(KILOOHMS);
  const second = ctx.rng.pick(KILOOHMS.filter((r) => r !== first));
  const totalK = first + second;
  const currentMa = supply / totalK;
  const dropV = currentMa * second;
  const volts = quantity("volts", "voltage of the battery", supply, "V");
  const r1 = quantity("r1", "resistance of the first resistor", first, "kohm");
  const r2 = quantity("r2", "resistance of the second resistor", second, "kohm");
  const extra = quantity("extra", "width of the board", between(ctx.rng, 4, 12), "cm", "distractor");
  const total = quantity("total", "total resistance", totalK, "kohm", "between");
  const current = quantity("current", "current in the loop", currentMa, "mA", "between");
  const drop = quantity("drop2", "voltage across the second resistor", dropV, "V", "asked");
  return {
    story: [
      para`${c.friend.run} wires ${aOrAn(volts)} ${given(volts)} battery to two resistors on a hobby board, one after another in a single loop. The first is ${given(r1)} and the second is ${given(r2)}, and the board is ${given(extra)} wide.`,
      para`Resistances in kilohms and currents in milliamps work together: a volt across a kilohm drives a milliamp. The ${key("same current")} flows through both resistors.`,
    ],
    question: para`What is the ${asked("voltage")} across the second resistor?`,
    quantities: [volts, r1, r2, extra, total, current, drop],
    asked: drop,
    equations: [
      equation("total resistance = sum of the resistances", ["total", "r1", "r2"], (v) => v.total - v.r1 - v.r2),
      equation("voltage = current × total resistance (kilohms and milliamps)", ["volts", "current", "total"], (v) => v.volts - v.current * v.total),
      equation("voltage across the second = current × its resistance", ["drop2", "current", "r2"], (v) => v.drop2 - v.current * v.r2),
    ],
    relations: relations(
      "voltage across the second resistor = current × its own resistance",
      ["voltage across the second resistor = battery voltage ÷ 2", "The voltage is shared in proportion to the resistances, not equally."],
      ["voltage across the second resistor = battery voltage × its resistance ÷ the first resistor's", "The share depends on the second resistance against the total of both, not against the first alone."],
      ["voltage across the second resistor = battery voltage", "The two resistors share the battery's voltage between them."],
    ),
    steps: [
      worked("In a single loop the resistances add.", "R = R₁ + R₂", `${num(first)} + ${num(second)}`, totalK, "kohm", "total", [
        [`${num(first)} × ${num(second)}`, "Resistances in a line are added, not multiplied."],
        [`1 ÷ (1 ÷ ${num(first)} + 1 ÷ ${num(second)})`, "That is how parts side by side combine. In one loop the resistances add."],
      ]),
      worked("Ohm's law gives the current. Volts over kilohms come out in milliamps.", "I = V ÷ R", `${num(supply)} ÷ ${num(totalK)}`, currentMa, "mA", "current", [
        [`${num(totalK)} ÷ ${num(supply)}`, "Current is voltage over resistance, not the other way round."],
        [`${num(supply)} ÷ ${num(first)}`, "That counts only the first resistor. The current has to pass through both."],
      ]),
      worked("The voltage across the second resistor is the current times its resistance.", "V = I R", `${num(currentMa)} × ${num(second)}`, dropV, "V", "drop2", [
        [`${num(currentMa)} × ${num(first)}`, "That is the voltage across the first resistor."],
        [`${num(supply)} ÷ 2`, "The voltage is shared in proportion to the resistances, not equally."],
      ]),
    ],
    idea: `${SERIES_IDEA} With resistance in kilohms the current comes out in milliamps.`,
    hints: ["What single resistance is the whole loop?", "Volts divided by kilohms gives milliamps. What current is that?", "Multiply that current by the second resistor's resistance."],
    mistakes: slips(dropV, [
      mistake(supply / 2, "That shares the voltage equally. The bigger resistance takes the bigger share.", 2),
      mistake(currentMa * first, "That is the voltage across the first resistor. The question asks about the second.", 2),
      mistake(supply, "That puts the whole battery across one resistor, but the two share it.", 2),
      mistake(currentMa, "That is the current in milliamps, not a voltage. Multiply by the second resistance.", 2),
    ]),
    keyWords: ["same current", "kilohm"],
    answer: decimalAnswer(drop),
    scene: batteryScene(c, `Two resistors in a line on ${aOrAn(volts)} ${quantityText(volts)} battery`),
    diagram: circuitOf("series", volts, "resistor", [r1, r2], { kind: "voltmeter", label: "?", ref: "drop2", across: 1 }),
  };
}

/* ---------- Side by side: the parallel circuit and the bill ---------- */

type ParallelFrame = "heaters" | "coils" | "lamps" | "workshop" | "bill";

const PARALLEL_FRAMES: ParallelFrame[] = ["heaters", "coils", "lamps", "workshop", "bill"];

const PARALLEL_IDEA = "Parts side by side each get the full supply voltage, so each draws its own current and the supply gives the sum of them.";

const parallel: Generator = {
  id: "high.electricity.parallel-power",
  level: "high",
  topic: TOPIC,
  title: "Side by side",
  frames: PARALLEL_FRAMES,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as ParallelFrame) {
      case "heaters":
        return currentOfHeaters(kit);
      case "coils":
        return currentOfCoils(kit);
      case "lamps":
        return powerOfOneLamp(kit);
      case "workshop":
        return energyUsed(kit, "workshop");
      default:
        return energyUsed(kit, "bill");
    }
  },
};

/** The supply a mains story uses: 230 V where the story counts in pounds, 120 V in dollars. */
const mainsFor = (ctx: MakeContext) => (ctx.currency === "pound" ? 230 : 120);

/** The total current drawn by heaters of stated power on one supply. */
function currentOfHeaters({ ctx, c, w }: Kit): Draft {
  const count = ctx.rng.pick([2, 3]);
  const supply = mainsFor(ctx);
  const powers = drawPowers(ctx, count, [0.5, 0.8, 1, 1.2, 1.5, 1.8, 2], (supply * CIRCUIT_AMPS) / 1000);
  const totalKw = sumOf(powers);
  const currentA = (totalKw * 1000) / supply;
  const volts = quantity("volts", "supply voltage", supply, "V");
  const rated = powers.map((p, i) => quantity(`p${i + 1}`, `power of the ${ORDINAL[i]} heater`, p, "kW"));
  const extra = quantity("extra", "time the heaters have been on", between(ctx.rng, 2, 6), "h", "distractor");
  const total = quantity("total", "total power", totalKw, "kW", "between");
  const current = quantity("current", "total current drawn", currentA, "A", "asked");
  const ids = rated.map((q) => q.id);
  const kw = (q: Quantity) => `${shown(q.value)} kW`;
  return {
    story: [
      para`${introduce(c, w)} plugs ${count} heaters into ${aOrAn(volts)} ${given(volts)} supply ${w.at}. The heaters are wired ${key("side by side")}, each with its own switch, and they are rated at ${listRuns(rated, kw)}.`,
      para`They have been on for ${given(extra, `${extra.value} hours`)}, and each one works from the full supply voltage.`,
    ],
    question: para`What ${asked("total current")} do the heaters draw from the supply?`,
    quantities: [volts, ...rated, extra, total, current],
    asked: current,
    equations: [
      equation("total power = sum of the powers", ["total", ...ids], (v) => v.total - sumOf(ids.map((id) => v[id]))),
      equation("current × voltage = total power × 1,000", ["current", "volts", "total"], (v) => v.current * v.volts - v.total * 1000),
    ],
    relations: relations(
      "total current = (sum of the powers) ÷ supply voltage",
      ["total current = one heater's power ÷ supply voltage", "The supply feeds every heater, so all their powers count."],
      ["total current = supply voltage ÷ (sum of the powers)", "Power equals voltage times current, so current is power over voltage."],
      ["total current = (sum of the powers) × supply voltage", "Current is power divided by voltage, not multiplied."],
    ),
    steps: [
      worked("Every heater draws from the same supply, so the powers add.", "P = P₁ + P₂ + …", powers.map(num).join(" + "), totalKw, "kW", "total", [
        [powers.map(num).join(" × "), "Powers add; they are not multiplied."],
        [`${num(powers[0])}`, "That counts only the first heater."],
      ]),
      worked("Power is voltage times current, so the current is the power over the voltage. A kilowatt is a thousand watts.", "I = P ÷ V", `${num(totalKw)} × 1,000 ÷ ${num(supply)}`, currentA, "A", "current", [
        [`${num(totalKw)} ÷ ${num(supply)}`, "The power is in kilowatts, so change it to watts before dividing by volts."],
        [`${num(supply)} ÷ (${num(totalKw)} × 1,000)`, "Current is power over voltage, not the other way round."],
      ]),
    ],
    idea: `${PARALLEL_IDEA} Each heater's current is its power over the voltage, so the total current is the total power over the voltage.`,
    hints: ["Does each heater get the full supply voltage, or a share of it?", "What is the total power of all the heaters together, in watts?", "Power = voltage × current. Which of those two do you know?"],
    mistakes: slips(currentA, [
      mistake((powers[0] * 1000) / supply, "That is the current of the first heater only. The supply feeds them all.", 1),
      mistake(totalKw / supply, "That leaves the power in kilowatts. Change it to watts before dividing by volts.", 1),
      mistake((totalKw * 1000) / count / supply, "That is the average current of one heater. The question asks for the total.", 1),
      mistake(((totalKw * 1000) / supply) * count, "That multiplies the total by the number of heaters, which counts them twice.", 1),
    ]),
    keyWords: ["side by side", "full supply voltage"],
    answer: decimalAnswer(current),
    scene: batteryScene(c, `${count} heaters on one ${quantityText(volts)} supply`, "radiator"),
    diagram: circuitOf("parallel", volts, "heater", rated, { kind: "ammeter", label: "?", ref: "current" }),
  };
}

/** The most a household circuit is asked to carry. */
const CIRCUIT_AMPS = 20;

/** Distinct-enough powers in kilowatts that stay under a limit together. */
function drawPowers(ctx: MakeContext, count: number, choices: number[], limit: number): number[] {
  for (;;) {
    const powers = Array.from({ length: count }, () => ctx.rng.pick(choices));
    if (sumOf(powers) <= limit) return powers;
  }
}

/** Two coil resistances that together draw no more than a circuit can carry. */
function coilPair(ctx: MakeContext, supply: number, choices: number[]): [number, number] {
  for (;;) {
    const first = ctx.rng.pick(choices);
    const second = ctx.rng.pick(choices.filter((r) => r !== first));
    if (supply / first + supply / second <= CIRCUIT_AMPS) return [first, second];
  }
}

/** The total current in the two coils of a heater, from their resistances. */
function currentOfCoils({ ctx, c, w }: Kit): Draft {
  const supply = mainsFor(ctx);
  const choices = [20, 24, 30, 40, 48, 60, 80, 100, 120];
  const [first, second] = coilPair(ctx, supply, choices);
  const firstA = supply / first;
  const secondA = supply / second;
  const totalA = firstA + secondA;
  const volts = quantity("volts", "supply voltage", supply, "V");
  const r1 = quantity("r1", "resistance of the first coil", first, "ohm");
  const r2 = quantity("r2", "resistance of the second coil", second, "ohm");
  const extra = quantity("extra", "width of the heater", between(ctx.rng, 30, 60), "cm", "distractor");
  const i1 = quantity("i1", "current in the first coil", firstA, "A", "between");
  const i2 = quantity("i2", "current in the second coil", secondA, "A", "between");
  const current = quantity("current", "total current drawn", totalA, "A", "asked");
  return {
    story: [
      para`An electric heater ${w.at} has two heating coils wired ${key("side by side")} across ${aOrAn(volts)} ${given(volts)} supply. One coil has a resistance of ${given(r1)} and the other ${given(r2)}, and the heater is ${given(extra)} wide.`,
      para`${introduce(c, w)} wants to know what the heater draws, and each coil works from the full supply voltage.`,
    ],
    question: para`What ${asked("total current")} does the heater draw?`,
    quantities: [volts, r1, r2, extra, i1, i2, current],
    asked: current,
    equations: [
      equation("current in the first coil = voltage ÷ its resistance", ["i1", "volts", "r1"], (v) => v.i1 * v.r1 - v.volts),
      equation("current in the second coil = voltage ÷ its resistance", ["i2", "volts", "r2"], (v) => v.i2 * v.r2 - v.volts),
      equation("total current = sum of the coils' currents", ["current", "i1", "i2"], (v) => v.current - (v.i1 + v.i2)),
    ],
    relations: relations(
      "total current = voltage ÷ R₁ + voltage ÷ R₂",
      ["total current = voltage ÷ (R₁ + R₂)", "That adds the resistances, which is for parts in a line. Side by side, the currents add."],
      ["total current = voltage ÷ one coil's resistance", "Both coils draw current from the supply, so both count."],
      ["total current = voltage × (R₁ + R₂)", "Current is voltage divided by resistance, never multiplied."],
    ),
    steps: [
      worked("Each coil has the full supply voltage across it, so Ohm's law gives its current.", "I₁ = V ÷ R₁", `${num(supply)} ÷ ${num(first)}`, firstA, "A", "i1", [
        [`${num(first)} ÷ ${num(supply)}`, "Current is voltage over resistance, not the other way round."],
        [`${num(supply)} × ${num(first)}`, "Voltage is divided by resistance, not multiplied."],
      ]),
      worked("The same goes for the second coil.", "I₂ = V ÷ R₂", `${num(supply)} ÷ ${num(second)}`, secondA, "A", "i2", [
        [`${num(second)} ÷ ${num(supply)}`, "Current is voltage over resistance, not the other way round."],
        [`${num(supply)} ÷ (${num(first)} + ${num(second)})`, "That adds the resistances, which is for parts in a line."],
      ]),
      worked("The supply gives the current of both coils, so add them.", "I = I₁ + I₂", `${num(firstA)} + ${num(secondA)}`, totalA, "A", "current", [
        [`${num(firstA)}`, "That is the first coil only. The second draws current too."],
        [`${num(firstA)} × ${num(secondA)}`, "The currents add; they are not multiplied."],
      ]),
    ],
    idea: `${PARALLEL_IDEA} Side by side, it is the currents that add, not the resistances.`,
    hints: ["How much voltage is across each coil?", "What current does each coil draw on its own?", "What does the supply have to provide for both together?"],
    mistakes: slips(totalA, [
      mistake(supply / (first + second), "That adds the resistances, which only works for parts in a line. Side by side, add the currents.", 2),
      mistake(firstA, "That is the current in the first coil only. The second coil draws current as well.", 2),
      mistake((firstA + secondA) / 2, "That averages the two currents. The supply must give both, so add them.", 2),
    ]),
    keyWords: ["side by side", "full supply voltage"],
    answer: decimalAnswer(current),
    scene: batteryScene(c, `Two heating coils side by side across ${quantityText(volts)}`, "radiator"),
    diagram: circuitOf("parallel", volts, "heater", [r1, r2], { kind: "ammeter", label: "?", ref: "current" }),
  };
}

/** Lamps side by side with the power asked of one of them: the first lamp carries the "?", as the question is about one lamp and not the whole supply. */
function lampsDiagram(volts: Quantity, lampOhms: Quantity, power: Quantity, count: number): Circuit {
  const drawn = circuitOf("parallel", volts, "lamp", Array.from({ length: Math.min(count, 3) }, () => lampOhms));
  const [first, ...rest] = drawn.parts;
  return { ...drawn, parts: [{ ...first, label: `${quantityText(lampOhms)}, P = ?`, ref: power.id }, ...rest] };
}

/** The power of one of several identical lamps wired side by side on a low-voltage supply. */
function powerOfOneLamp({ ctx, c, w }: Kit): Draft {
  const supply = ctx.rng.pick([6, 12, 12, 24]);
  const ohms = ctx.rng.pick([6, 8, 9, 12, 15, 16, 18, 24, 30, 36, 48]);
  const count = between(ctx.rng, 2, 6);
  const currentA = supply / ohms;
  const powerW = supply * currentA;
  const volts = quantity("volts", "supply voltage", supply, "V");
  const lampOhms = quantity("r", "resistance of each lamp", ohms, "ohm");
  const lamps = quantity("lamps", "number of lamps", count, "item", "distractor");
  const current = quantity("current", "current in one lamp", currentA, "A", "between");
  const power = quantity("power", "power of one lamp", powerW, "W", "asked");
  return {
    story: [
      para`${introduce(c, w)} hangs ${given(lamps, `${count} identical lamps`)} ${w.at}, wired ${key("side by side")} across ${aOrAn(volts)} ${given(volts)} supply.`,
      para`Each lamp has a resistance of ${given(lampOhms)}, and each works from the full supply voltage.`,
    ],
    question: para`What is the ${asked("power")} of one lamp?`,
    quantities: [volts, lampOhms, lamps, current, power],
    asked: power,
    equations: [
      equation("current = voltage ÷ resistance", ["current", "volts", "r"], (v) => v.current * v.r - v.volts),
      equation("power = voltage × current", ["power", "volts", "current"], (v) => v.power - v.volts * v.current),
    ],
    relations: relations(
      "power = voltage² ÷ resistance",
      ["power = voltage ÷ resistance", "That is the current, not the power. Power also needs the voltage."],
      ["power = voltage × resistance", "A bigger resistance passes less current, so power falls as resistance rises."],
      ["power = (number of lamps × voltage²) ÷ resistance", "That is the power of all the lamps together. The question asks for one."],
    ),
    steps: [
      worked("Each lamp has the whole supply across it, so Ohm's law gives its current.", "I = V ÷ R", `${num(supply)} ÷ ${num(ohms)}`, currentA, "A", "current", [
        [`${num(ohms)} ÷ ${num(supply)}`, "Current is voltage over resistance, not the other way round."],
        [`${num(supply)} ÷ ${num(ohms)} ÷ ${num(count)}`, "The lamps are side by side, so the current in one doesn't depend on how many there are."],
      ]),
      worked("Power is voltage times current.", "P = V I = V² ÷ R", `${num(supply)} × ${num(currentA)}`, powerW, "W", "power", [
        [`${num(supply)} ÷ ${num(ohms)}`, "That is only the current. Multiply it by the voltage to get the power."],
        [`${num(supply)} × ${num(ohms)}`, "Power is voltage times current, and current is voltage over resistance."],
      ]),
    ],
    idea: `${PARALLEL_IDEA} Power is voltage times current, which for a resistance is V² ÷ R.`,
    hints: ["How much voltage is across one lamp when they are side by side?", "What current does one lamp draw?", "Power = voltage × current."],
    mistakes: slips(powerW, [
      mistake(currentA, "That is V ÷ R, the current. Power needs the voltage squared over the resistance, or voltage times current.", 1),
      mistake(supply * ohms, "That multiplies voltage by resistance. A bigger resistance passes less current.", 1),
      mistake(powerW * count, "That is the power of all the lamps together. The question asks for one lamp.", 1),
      mistake(powerW / count, "That shares one lamp's power between the lamps. Each lamp has the full voltage across it.", 1),
    ]),
    keyWords: ["side by side", "full supply voltage"],
    answer: decimalAnswer(power),
    scene: batteryScene(c, `${count} lamps side by side on ${quantityText(volts)}`),
    diagram: lampsDiagram(volts, lampOhms, power, count),
  };
}

type Device = { one: string; many: string; kind: "heater" | "lamp"; watts: number[] };

const DEVICES: Device[] = [
  { one: "heater", many: "heaters", kind: "heater", watts: [500, 800, 1000, 1200, 1500, 2000] },
  { one: "floodlight", many: "floodlights", kind: "lamp", watts: [200, 300, 400, 500] },
  { one: "oven", many: "ovens", kind: "heater", watts: [1000, 1500, 2000, 2400] },
];

/** Rated powers in watts that one circuit can carry together. */
function drawWatts(ctx: MakeContext, count: number, choices: number[], limit: number): number[] {
  for (;;) {
    const watts = Array.from({ length: count }, () => ctx.rng.pick(choices));
    if (sumOf(watts) <= limit) return watts;
  }
}

/** The energy in kilowatt-hours, or its cost, of leaving several devices on for some hours. */
function energyUsed({ ctx, c, w }: Kit, frame: "workshop" | "bill"): Draft {
  const bill = frame === "bill";
  const device = ctx.rng.pick(DEVICES);
  // Three ovens would overload a household circuit, so ovens come in pairs.
  const count = device.one === "oven" ? 2 : ctx.rng.pick([2, 3]);
  const supply = mainsFor(ctx);
  const watts = drawWatts(ctx, count, device.watts, supply * CIRCUIT_AMPS);
  const hoursUsed = bill ? between(ctx.rng, 2, 8) : 0.5 * between(ctx.rng, 3, 16);
  const totalKw = sumOf(watts) / 1000;
  const energyKwh = totalKw * hoursUsed;
  const coin: UnitId = ctx.currency === "pound" ? "penny" : "cent";
  const major: UnitId = ctx.currency === "pound" ? "pound" : "dollar";
  const priceMinor = ctx.rng.pick([20, 30, 40]);
  const costMinor = Math.round(energyKwh * priceMinor);
  const rated = watts.map((p, i) => quantity(`p${i + 1}`, `power of the ${ORDINAL[i]} ${device.one}`, p, "W"));
  const volts = quantity("volts", "supply voltage", supply, "V", "distractor");
  const hours = quantity("hours", "time they stay on", hoursUsed, "h");
  const price = quantity("price", "price of one kilowatt-hour", priceMinor, coin);
  const total = quantity("total", "total power", totalKw, "kW", "between");
  const energy = quantity("energy", "energy used", energyKwh, "kWh", bill ? "between" : "asked");
  const cost = quantity("cost", "cost of the energy", costMinor, coin, "asked");
  const ids = rated.map((q) => q.id);
  const watt = (q: Quantity) => `${shown(q.value)} W`;
  const thing = device.many;
  const allOn = count === 2 ? "Both are" : `All ${count} are`;
  const story = [
    para`${introduce(c, w)} runs ${count} ${thing} at once ${w.at}, ${count === 2 ? "both" : "all"} on one circuit, wired ${key("side by side")}. They are rated at ${listRuns(rated, watt)}, and the supply is ${given(volts)}.`,
    bill ? para`${c.local.Name} leaves them on for ${given(hours, `${hoursUsed} hours`)}, and the electricity costs ${given(price)} for every ${key("kilowatt-hour")}.` : para`${c.local.Name} leaves them on for ${given(hours, `${shown(hoursUsed)} hours`)}.`,
  ];
  const sum = `(${watts.map(num).join(" + ")}) ÷ 1,000`;
  const moneyText = (minor: number) => (minor / 100).toFixed(2);
  const steps: Step[] = [
    worked(`The ${thing} work side by side, so their powers add. Change watts to kilowatts.`, "P = P₁ + P₂ + …", sum, totalKw, "kW", "total", [
      [watts.map(num).join(" + "), "That leaves the total in watts. Divide by a thousand for kilowatts."],
      [`${num(watts[0])} ÷ 1,000`, `That counts only the first ${device.one}.`],
    ]),
    worked("Energy is power times time, in kilowatt-hours when the power is in kilowatts and the time in hours.", "E = P t", `${num(totalKw)} × ${num(hoursUsed)}`, energyKwh, "kWh", "energy", [
      [`${num(totalKw)} ÷ ${num(hoursUsed)}`, "Energy is power times time, not divided."],
      [`${num(totalKw)} × ${num(hoursUsed)} × 60`, "The time is already in hours, so there is no need to change it to minutes."],
    ]),
  ];
  if (bill) {
    steps.push(
      worked("Each kilowatt-hour costs the stated price, so multiply.", "cost = E × price", `${num(energyKwh)} × ${moneyText(priceMinor)}`, costMinor / 100, major, "cost", [
        [`${num(energyKwh)} ÷ ${moneyText(priceMinor)}`, "More energy costs more, so multiply by the price."],
        [`${num(totalKw)} × ${moneyText(priceMinor)}`, "That is the cost of one hour. The energy is for the whole time."],
      ]),
    );
  }
  const answerQuantity = bill ? cost : energy;
  const energyMistakes: Mistake[] = [
    mistake(sumOf(watts) * hoursUsed, "That leaves the power in watts, which gives watt-hours. Change to kilowatts first.", 1),
    mistake(totalKw, "That is the power in kilowatts. Energy also needs the time.", 1),
    mistake((watts[0] / 1000) * hoursUsed, `That counts only the first ${device.one}. ${allOn} on.`, 1),
    mistake(totalKw * hoursUsed * 60, "That changes hours to minutes. The time is already in hours.", 1),
  ];
  const costMistakes: Mistake[] = [
    mistake(sumOf(watts) * hoursUsed * priceMinor, "That leaves the power in watts, so the energy is a thousand times too big.", 2),
    mistake(totalKw * priceMinor, "That is the cost of one hour. The energy is for the whole time.", 2),
    mistake((watts[0] / 1000) * hoursUsed * priceMinor, `That counts only the first ${device.one}. ${allOn} on.`, 2),
    mistake(energyKwh / priceMinor, "That divides by the price. More energy costs more, so multiply.", 2),
  ];
  return {
    story,
    question: bill ? para`What is the ${asked("cost")} of the electricity they use?` : para`How much ${asked("energy")} do they use, in kilowatt-hours?`,
    quantities: bill ? [...rated, volts, hours, price, total, energy, cost] : [...rated, volts, hours, total, energy],
    asked: answerQuantity,
    equations: [
      equation("total power × 1,000 = sum of the powers (in watts)", ["total", ...ids], (v) => v.total * 1000 - sumOf(ids.map((id) => v[id]))),
      equation("energy = total power × time", ["energy", "total", "hours"], (v) => v.energy - v.total * v.hours),
      ...(bill ? [equation("cost = energy × price of one kilowatt-hour", ["cost", "energy", "price"], (v: Record<string, number>) => v.cost - v.energy * v.price)] : []),
    ],
    relations: relations(
      bill ? "cost = (sum of the powers in kW × hours) × price per kilowatt-hour" : "energy = (sum of the powers in kW) × hours",
      [bill ? "cost = (sum of the powers in W × hours) × price per kilowatt-hour" : "energy = (sum of the powers in W) × hours", "A kilowatt-hour needs the power in kilowatts, so change watts first."],
      [bill ? "cost = (power of one × hours) × price per kilowatt-hour" : "energy = (power of one) × hours", "They are all on at once, so every one of them uses energy."],
      [bill ? "cost = (sum of the powers ÷ hours) × price per kilowatt-hour" : "energy = (sum of the powers) ÷ hours", "Energy grows with time, so the time multiplies."],
    ),
    steps,
    idea: `Devices side by side each draw their own power, so the powers simply add. Energy is power times time: with the power in kilowatts and the time in hours it comes out in kilowatt-hours${bill ? ", and each one has a price" : ""}.`,
    hints: ["How much power do all of them draw together, in kilowatts?", "How long are they on? What does power times time give?", bill ? "Each kilowatt-hour costs the stated price. How many are used?" : "Is the supply voltage needed to find the energy?"],
    mistakes: slips(answerQuantity.value, bill ? costMistakes : energyMistakes),
    keyWords: bill ? ["side by side", "kilowatt-hour"] : ["side by side", "circuit"],
    answer: bill ? { kind: "number", value: costMinor, unit: coin, form: "money", tolerance: { kind: "exact" }, units: [coin] } : decimalAnswer(energy),
    scene: batteryScene(c, `${count} ${thing} on one circuit`, device.one === "heater" ? "radiator" : "battery-circuit"),
    diagram: circuitOf("parallel", volts, device.kind, rated),
  };
}

export const ELECTRICITY: Generator[] = [series, parallel];
