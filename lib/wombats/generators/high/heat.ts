import { asked, between, castFor, equation, given, key, mistake, para, quantity, quantityText, relations, step, type Cast } from "../../author";
import { LATENT_HEAT, METALS, SCHOOL_SPECIFIC_HEAT, type Metal } from "../../data/materials";
import { clean, shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Draft, Generator, MakeContext, Mistake, PropKind, Quantity, Step, Tolerance } from "../../types";
import type { UnitId } from "../../units";
import { article, capitalise } from "../../words";
import { worldOf, type World, type WorldId } from "../../worlds";
import { aOrAn, introduce } from "./mechanics-kit";
import { sensibleMistakes } from "../middle/sensible-mistakes";

/*
 * Heat at High School level. The welded bar is steady conduction: the ends
 * are held at two temperatures, so the temperature falls in a straight line
 * and the flow of heat is conductivity × area × difference ÷ length. The
 * warming problems are Q = m c ΔT, with a heater's power when the story
 * wants a time or a final temperature, and with the latent heat of ice when
 * it melts first. Constants come from data/materials.ts and are always
 * stated in the story.
 */

const TOPIC = "heat";

/** A number as a step writes it: two decimals, or three figures below one. */
const num = (x: number) => shown(forReader(x));

/** A time in minutes, written out in full in a story. */
const minutesText = (q: Quantity) => `${shown(q.value)} minutes`;

/** A small number as a step writes it: plain down to a thousandth, standard form below, so no step carries a long run of zeros. */
function small(x: number): string {
  if (x >= 1e-3) return num(x);
  const exponent = Math.floor(Math.log10(x));
  return `${Number((x / 10 ** exponent).toPrecision(3))} × 10^${exponent}`;
}

/**
 * The slips worth showing: ones a player could type, and ones the answer's
 * own tolerance would not already accept as right.
 */
const slips = (answer: number, list: Mistake[]): Mistake[] => sensibleMistakes(answer, list.filter((m) => Math.abs(m.value - answer) > 0.03 * Math.max(1, Math.abs(answer), Math.abs(m.value))));

const NEAREST_PERCENT: Tolerance = { kind: "relative", share: 0.01 };

const decimalAnswer = (q: Quantity): Draft["answer"] => ({ kind: "number", value: q.value, unit: q.unit, form: "decimal", tolerance: NEAREST_PERCENT, units: [] });

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

/** One worked step with its algebra and the arithmetic slips a student really writes. */
function worked(say: string, show: string, work: string, value: number, unit: UnitId, finds: string, wrong: [string, string][]): Step {
  return { ...step(say, work, value, unit, finds), show, wrong };
}

/* ---------- The welded bar ---------- */

type BarFrame = "bracket" | "poker" | "railing" | "strut" | "plate" | "forge";
type BarAsk = "temperature" | "position" | "rate";

const BAR_FRAMES: Record<BarFrame, { ask: BarAsk; worlds?: WorldId[] }> = {
  bracket: { ask: "temperature", worlds: ["construction"] },
  poker: { ask: "temperature", worlds: ["kitchen", "farm"] },
  railing: { ask: "position", worlds: ["harbour"] },
  strut: { ask: "position", worlds: ["space-station", "laboratory", "garage"] },
  plate: { ask: "rate" },
  forge: { ask: "rate", worlds: ["farm", "circus", "construction", "garage"] },
};

const BAR_FRAME_IDS = Object.keys(BAR_FRAMES) as BarFrame[];

const BAR_FRAME_WORLDS = Object.fromEntries(BAR_FRAME_IDS.flatMap((id) => (BAR_FRAMES[id].worlds ? [[id, BAR_FRAMES[id].worlds as WorldId[]]] : [])));

const STEADY_IDEA = "When the bar is lagged so no heat leaves its sides, the same heat flows through every part of it, so the temperature falls in a straight line from the hot end to the cold end.";

/** Where along the bar a mark sits in the picture: whole quarters, so it hints at the place without giving the answer away. */
const nearestQuarter = (share: number) => Math.min(0.75, Math.max(0.25, Math.round(share * 4) / 4));

type BarEnds = { hot: Quantity; air: Quantity; k: Quantity };

function barEnds(metal: Metal, hotLabel: string, hotC: number, airC: number, kRole: Quantity["role"]): BarEnds {
  return {
    hot: quantity("hot", hotLabel, hotC, "degC"),
    air: quantity("air", "air temperature at the cold end", airC, "degC"),
    k: quantity("k", `thermal conductivity of ${metal.name}`, metal.conductivity, "WmK", kRole),
  };
}

const welded: Generator = {
  id: "high.heat.welded-bar",
  level: "high",
  topic: TOPIC,
  title: "The welded bar",
  frames: BAR_FRAME_IDS,
  frameWorlds: BAR_FRAME_WORLDS,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const ask = BAR_FRAMES[frame as BarFrame].ask;
    if (ask === "temperature") return temperatureAlongBar(kit, frame as "bracket" | "poker");
    if (ask === "position") return placeOnBar(kit, frame as "railing" | "strut");
    return heatFlowThroughStrip(kit, frame as "plate" | "forge");
  },
};

/** What is the temperature a stated distance from the hot end? */
function temperatureAlongBar({ ctx, c, w }: Kit, frame: "bracket" | "poker"): Draft {
  const metal = ctx.rng.pick(METALS);
  const poker = frame === "poker";
  const lengthCm = 10 * (poker ? between(ctx.rng, 3, 7) : between(ctx.rng, 4, 12));
  const hotC = 10 * (poker ? between(ctx.rng, 40, 70) : between(ctx.rng, 30, 60));
  const airC = poker ? between(ctx.rng, 15, 24) : between(ctx.rng, 10, 26);
  const spotCm = 5 * between(ctx.rng, Math.ceil((lengthCm * 0.2) / 5), Math.floor((lengthCm * 0.8) / 5));
  const gapC = hotC - airC;
  const tempC = hotC - (gapC * spotCm) / lengthCm;
  const { hot, air, k } = barEnds(metal, poker ? "temperature of the tip in the coals" : "temperature at the weld", hotC, airC, "distractor");
  const length = quantity("length", "length of the bar", lengthCm, "cm");
  const spot = quantity("spot", "distance from the hot end", spotCm, "cm");
  const gap = quantity("gap", "difference between the ends", gapC, "K", "between");
  const temp = quantity("temp", "temperature at that point", tempC, "degC", "asked");
  const story = poker
    ? [
        para`${c.friend.run} uses ${article(`${metal.name} rod`)}, ${given(length)} long, as a poker, with its tip in the coals. The coals hold the tip at ${given(hot)}.`,
        para`The handle end stays at the air temperature of ${given(air)}. ${capitalise(metal.name)} conducts heat at ${given(k)}. The rod is lagged along its length, so no heat leaves its sides. The heat flows ${key("steadily")} along it, so the temperature falls in a ${key("straight line")} from the tip to the handle.`,
      ]
    : [
        para`${introduce(c, w)} is welding ${article(`${metal.name} bar`)}, ${given(length)} long, to a girder ${w.at}. The weld holds one end at ${given(hot)}.`,
        para`The other end is clamped to a cold post and stays at the air temperature of ${given(air)}. ${capitalise(metal.name)} conducts heat at ${given(k)}, the bar is lagged along its length so no heat leaves its sides, and the heat flows ${key("steadily")} along it, so the temperature falls in a ${key("straight line")} from the hot end to the cold one.`,
      ];
  const question = poker ? para`How ${asked("hot")} is the rod ${given(spot)} from the tip?` : para`What is the ${asked("temperature")} of the bar ${given(spot)} from the weld?`;
  const fall = `${num(gapC)} × ${num(spotCm)} ÷ ${num(lengthCm)}`;
  return {
    story,
    question,
    quantities: [hot, air, length, spot, k, gap, temp],
    asked: temp,
    equations: [
      equation("difference = hot end − cold end", ["gap", "hot", "air"], (v) => v.gap - (v.hot - v.air)),
      equation("temperature = hot end − difference × (distance ÷ length)", ["temp", "hot", "gap", "spot", "length"], (v) => v.temp - (v.hot - (v.gap * v.spot) / v.length)),
    ],
    relations: relations(
      "temperature = hot end − (distance ÷ length) × difference between the ends",
      ["temperature = hot end ÷ length × distance", "The temperature doesn't start from nothing: it falls from the hot end's value."],
      ["temperature = hot end − distance", "A distance in centimetres can't be taken away from a temperature."],
      ["temperature = cold end + (distance ÷ length) × difference between the ends", "That measures the distance from the cold end, but it is given from the hot end."],
    ),
    steps: [
      worked("Find how far apart the two end temperatures are.", "ΔT = hot end − cold end", `${num(hotC)} − ${num(airC)}`, gapC, "K", "gap", [
        [`${num(hotC)} + ${num(airC)}`, "A difference is found by subtracting, not adding."],
        [`${num(hotC)} ÷ ${num(airC)}`, "Temperatures are compared by subtracting them, not dividing."],
      ]),
      worked("The temperature falls in a straight line, so by this point it has lost the same share of that difference as the share of the length covered.", "T = hot end − ΔT × (distance ÷ length)", `${num(hotC)} − ${fall}`, tempC, "degC", "temp", [
        [fall, "That is only how far the temperature has fallen. Take it away from the hot end's temperature."],
        [`${num(airC)} + ${fall}`, "That measures the distance from the cold end, but it is given from the hot end."],
        [`${num(hotC)} × (1 − ${num(spotCm)} ÷ ${num(lengthCm)})`, "That treats the cold end as 0°C, but it sits at the air temperature."],
      ]),
    ],
    idea: `${STEADY_IDEA} A point a share of the way along has lost that same share of the whole temperature difference.`,
    hints: ["Sketch the bar with its two end temperatures. What does a straight-line fall tell you about the temperature halfway along?", "What share of the whole length is the point from the hot end?", "Take that share of the temperature difference and subtract it from the hot end's temperature."],
    mistakes: slips(tempC, [
      mistake(gapC, "That is the difference between the two ends, not a temperature along the bar. Use it to find how much has been lost, then take that from the hot end.", 0),
      mistake((gapC * spotCm) / lengthCm, "That is only how far the temperature has fallen. The bar's temperature is the hot end's value less that fall.", 1),
      mistake(airC + (gapC * spotCm) / lengthCm, "That measures the distance from the cold end. The distance is given from the hot end.", 1),
      mistake(hotC * (1 - spotCm / lengthCm), "That treats the cold end as 0°C. It sits at the air temperature, so use the difference.", 1),
    ]),
    keyWords: ["steadily", "straight line", "air temperature"],
    answer: decimalAnswer(temp),
    scene: { groups: [], props: [{ kind: "metal-bar", label: quantityText(length) }], caption: `A ${metal.name} ${poker ? "rod" : "bar"} between ${quantityText(hot)} and ${quantityText(air)}`, people: c.people },
    diagram: { kind: "heat", shape: "bar", hot: { label: quantityText(hot), ref: "hot" }, cold: { label: quantityText(air), ref: "air" }, length: { label: quantityText(length), ref: "length" }, point: { at: spotCm / lengthCm, label: "?", ref: "temp", along: { label: quantityText(spot), ref: "spot" } }, ...(poker ? { coldEnd: "air" as const } : {}) },
  };
}

/** How far from the hot end is the place with a stated temperature? */
function placeOnBar({ ctx, c, w }: Kit, frame: "railing" | "strut"): Draft {
  const metal = ctx.rng.pick(METALS);
  const lengthCm = 10 * between(ctx.rng, 5, 15);
  const railing = frame === "railing";
  const hotC = 10 * (railing ? between(ctx.rng, 25, 45) : between(ctx.rng, 30, 65));
  const airC = between(ctx.rng, 10, 26);
  const gapC = hotC - airC;
  // A railing is gripped only where it is cool enough for a hand; a strut's place can be anywhere along it.
  const wantedC = railing ? 5 * between(ctx.rng, 8, 10) : 5 * between(ctx.rng, Math.ceil((airC + gapC * 0.15) / 5), Math.floor((airC + gapC * 0.75) / 5));
  const fallC = hotC - wantedC;
  const positionCm = (lengthCm * fallC) / gapC;
  const { hot, air, k } = barEnds(metal, railing ? "temperature at the weld" : "temperature at the torch end", hotC, airC, "distractor");
  const length = quantity("length", "length of the bar", lengthCm, "cm");
  const target = quantity("target", "temperature at the place wanted", wantedC, "degC");
  const gap = quantity("gap", "difference between the ends", gapC, "K", "between");
  const fall = quantity("fall", "fall in temperature needed", fallC, "K", "between");
  const position = quantity("position", "distance from the hot end", positionCm, "cm", "asked");
  const story = railing
    ? [
        para`On the quay, ${introduce(c, w)} is welding ${article(`${metal.name} bar`)}, ${given(length)} long, into a ship's railing. The weld holds one end at ${given(hot)}.`,
        para`The far end is bolted to a large cold post and stays at the air temperature of ${given(air)}. ${capitalise(metal.name)} conducts heat at ${given(k)}, the bar is lagged along its length so no heat leaves its sides, and the heat flows ${key("steadily")} along it, so the temperature falls in a ${key("straight line")} from the weld to the far end.`,
        para`The lagging is cut away where a clamp must grip the bar, and the clamp needs the bar to have cooled to ${given(target)}.`,
      ]
    : [
        para`${introduce(c, w)} heats one end of ${article(`${metal.name} strut`)} with a torch ${w.at}. The strut is a bar ${given(length)} long, and the torch holds its end at ${given(hot)}.`,
        para`The other end is bolted to a cold frame at the air temperature of ${given(air)}. ${capitalise(metal.name)} conducts heat at ${given(k)}, the bar is lagged along its length so no heat leaves its sides, and the heat flows ${key("steadily")} along it, so the temperature falls in a ${key("straight line")}.`,
      ];
  const question = railing ? para`How ${asked("far from the weld")} is the nearest place where the clamp can grip the bar?` : para`How ${asked("far from the torch")} along the bar is the point where the temperature is ${given(target)}?`;
  return {
    story,
    question,
    quantities: [hot, air, length, target, k, gap, fall, position],
    asked: position,
    equations: [
      equation("difference = hot end − cold end", ["gap", "hot", "air"], (v) => v.gap - (v.hot - v.air)),
      equation("fall needed = hot end − wanted temperature", ["fall", "hot", "target"], (v) => v.fall - (v.hot - v.target)),
      equation("distance × difference = length × fall needed", ["position", "gap", "length", "fall"], (v) => v.position * v.gap - v.length * v.fall),
    ],
    relations: relations(
      "distance = length × (fall needed ÷ difference between the ends)",
      ["distance = length × (wanted temperature ÷ hot end)", "The temperature falls from the hot end, so compare falls: the fall needed against the whole fall."],
      ["distance = length × (wanted temperature − cold end) ÷ difference between the ends", "That is the distance from the cold end, not from the hot end."],
      ["distance = length − fall needed", "A length and a temperature can't be subtracted."],
    ),
    steps: [
      worked("Find how far apart the end temperatures are.", "ΔT = hot end − cold end", `${num(hotC)} − ${num(airC)}`, gapC, "K", "gap", [
        [`${num(hotC)} + ${num(airC)}`, "A difference is found by subtracting, not adding."],
        [`${num(hotC)} − ${num(wantedC)}`, "That is the fall needed, not the whole difference between the ends."],
      ]),
      worked("The place wanted is cooler than the hot end by this much.", "fall needed = hot end − wanted temperature", `${num(hotC)} − ${num(wantedC)}`, fallC, "K", "fall", [
        [`${num(wantedC)} − ${num(airC)}`, "That is how far the place is above the air temperature, not how far it has fallen from the hot end."],
        [`${num(hotC)} + ${num(wantedC)}`, "The fall is found by subtracting the wanted temperature from the hot end's."],
      ]),
      worked("The temperature falls in a straight line, so the distance is the same share of the length as the fall needed is of the whole fall.", "distance = length × (fall needed ÷ ΔT)", `${num(lengthCm)} × ${num(fallC)} ÷ ${num(gapC)}`, positionCm, "cm", "position", [
        [`${num(lengthCm)} × ${num(wantedC)} ÷ ${num(gapC)}`, "That uses the wanted temperature itself where the fall belongs."],
        [`${num(lengthCm)} × ${num(gapC)} ÷ ${num(fallC)}`, "The share is the fall needed over the whole fall, not the other way up."],
      ]),
    ],
    idea: `${STEADY_IDEA} The distance from the hot end is the same share of the length as the fall wanted is of the whole fall.`,
    hints: ["How far must the temperature fall from the hot end to reach the place wanted?", "What share of the whole temperature difference between the ends is that fall?", "On a straight-line fall, that same share of the length is the distance."],
    mistakes: slips(positionCm, [
      mistake((lengthCm * (wantedC - airC)) / gapC, "That is the distance from the cold end. The question measures from the hot end.", 2),
      mistake((lengthCm * fallC) / hotC, "That treats the cold end as 0°C. The whole fall is the difference between the ends.", 2),
      mistake((lengthCm * wantedC) / gapC, "That uses the wanted temperature where the fall belongs. Subtract it from the hot end's temperature first.", 1),
    ]),
    keyWords: railing ? ["steadily", "straight line", "air temperature", "grip"] : ["steadily", "straight line", "air temperature"],
    answer: decimalAnswer(position),
    scene: { groups: [], props: [{ kind: "metal-bar", label: quantityText(length) }], caption: `A ${metal.name} bar between ${quantityText(hot)} and ${quantityText(air)}`, people: c.people },
    diagram: { kind: "heat", shape: "bar", hot: { label: quantityText(hot), ref: "hot" }, cold: { label: quantityText(air), ref: "air" }, length: { label: quantityText(length), ref: "length" }, point: { at: nearestQuarter(positionCm / lengthCm), label: quantityText(target), ref: "target", along: { label: "?", ref: "position" } } },
  };
}

/** At what rate does heat flow through a strip held hot at one end and at air temperature at the other? */
function heatFlowThroughStrip({ ctx, c }: Kit, frame: "plate" | "forge"): Draft {
  const metal = ctx.rng.pick(METALS);
  const plate = frame === "plate";
  const lengthM = plate ? clean(between(ctx.rng, 4, 12) * 0.05) : clean(between(ctx.rng, 3, 12) * 0.1);
  const hotC = 10 * (plate ? between(ctx.rng, 30, 60) : between(ctx.rng, 40, 70));
  let airC = between(ctx.rng, 10, 25);
  // A difference that lands on the conductivity's own digits would look like a reused number in the working.
  if (Math.abs(hotC - airC - metal.conductivity) < 0.02 * metal.conductivity) airC += 3;
  const gapC = hotC - airC;
  const { widthMm, thicknessMm } = stripSides(ctx);
  const sectionCm2 = clean(between(ctx.rng, 2, 12) * 0.5);
  const areaM2 = plate ? (widthMm * thicknessMm) / 1e6 : sectionCm2 / 1e4;
  const rateW = (metal.conductivity * areaM2 * gapC) / lengthM;
  const { hot, air, k } = barEnds(metal, plate ? "temperature at the weld" : "temperature of the end in the coals", hotC, airC, "given");
  const length = quantity("length", plate ? "length of the tab" : "length of the rod", lengthM, "m");
  const width = quantity("width", "width of the tab", widthMm, "mm");
  const thickness = quantity("thickness", "thickness of the tab", thicknessMm, "mm");
  const section = quantity("section", "cross-section of the rod", sectionCm2, "cm2");
  const extra = plate ? quantity("post", "height of the post", clean(between(ctx.rng, 8, 20) * 0.1), "m", "distractor") : quantity("mass", "mass of the rod", Math.round(metal.density * areaM2 * lengthM * 10) / 10, "kg", "distractor");
  const area = quantity("area", "area of the cross-section", areaM2, "m2", "between");
  const gap = quantity("gap", "difference between the ends", gapC, "K", "between");
  const rate = quantity("rate", "rate of heat flow", rateW, "W", "asked");
  const story = plate
    ? [
        para`${c.friend.run} is welding the hanger for a sign in the shape of ${article(c.thing.name)}. The hanger is a flat ${metal.name} tab, ${given(width)} wide and ${given(thickness)} thick, welded across one end to a steel post ${given(extra)} tall, and it reaches ${given(length)} out to a clamp.`,
        para`${capitalise(metal.name)} conducts heat at ${given(k)}. Once the temperatures have settled after a long weld, the weld holds the post end of the tab at ${given(hot)}, while the clamp keeps the far end at the air temperature of ${given(air)}.`,
        para`The tab is lagged along its length, so none of the heat escapes from its sides, and the heat flows ${key("steadily")} from the weld to the clamp.`,
      ]
    : [
        para`At the forge, ${c.friend.run} holds one end of ${article(`${metal.name} rod`)} in the coals, which keep that end at ${given(hot)}. The rod has a mass of ${given(extra)}, is ${given(length)} long and has a cross-section of ${given(section)}.`,
        para`The other end stays at the air temperature of ${given(air)}. ${capitalise(metal.name)} conducts heat at ${given(k)}, and the heat flows ${key("steadily")} along the rod, with none escaping from its sides.`,
      ];
  const question = plate ? para`At what ${asked("rate")} does heat flow along the tab, from the weld to the clamp?` : para`At what ${asked("rate")} does heat flow along the rod from the coals to the cold end?`;
  const areaStep = plate
    ? worked("Find the cross-section in square metres: millimetres times millimetres, then a million to the square metre.", "A = width × thickness", `${num(widthMm)} × ${num(thicknessMm)} ÷ 1,000,000`, areaM2, "m2", "area", [
        [`${num(widthMm)} × ${num(thicknessMm)} ÷ 1,000`, "A square metre holds a million square millimetres, not a thousand."],
        [`${num(widthMm)} + ${num(thicknessMm)}`, "An area is a product of the two sides, not a sum."],
      ])
    : worked("Change the cross-section into square metres: a square metre holds ten thousand square centimetres.", "A = section ÷ 10,000", `${num(sectionCm2)} ÷ 10,000`, areaM2, "m2", "area", [
        [`${num(sectionCm2)} ÷ 100`, "A square metre holds ten thousand square centimetres, not a hundred."],
        [`${num(sectionCm2)} × 10,000`, "Square centimetres are smaller than square metres, so divide."],
      ]);
  const flow = `${num(metal.conductivity)} × ${small(areaM2)} × ${num(gapC)} ÷ ${num(lengthM)}`;
  return {
    story,
    question,
    quantities: plate ? [hot, air, length, width, thickness, k, extra, area, gap, rate] : [hot, air, length, section, k, extra, area, gap, rate],
    asked: rate,
    equations: [
      plate ? equation("area × 1,000,000 = width × thickness (in millimetres)", ["area", "width", "thickness"], (v) => v.area * 1e6 - v.width * v.thickness) : equation("area × 10,000 = section (in square centimetres)", ["area", "section"], (v) => v.area * 1e4 - v.section),
      equation("difference = hot end − cold end", ["gap", "hot", "air"], (v) => v.gap - (v.hot - v.air)),
      equation("rate × length = conductivity × area × difference", ["rate", "length", "k", "area", "gap"], (v) => v.rate * v.length - v.k * v.area * v.gap),
    ],
    relations: relations(
      "rate = conductivity × area × temperature difference ÷ length",
      ["rate = conductivity × area × temperature difference × length", "A longer path slows the flow, so the length divides."],
      ["rate = conductivity × temperature difference ÷ (area × length)", "A thicker strip carries more heat, so the area multiplies."],
      ["rate = conductivity × area × hot end ÷ length", "It is the difference between the ends that drives the heat, not the hot end's temperature."],
    ),
    steps: [
      areaStep,
      worked("Find how far apart the end temperatures are.", "ΔT = hot end − cold end", `${num(hotC)} − ${num(airC)}`, gapC, "K", "gap", [
        [`${num(hotC)} + ${num(airC)}`, "A difference is found by subtracting, not adding."],
        [`${num(hotC)} ÷ ${num(airC)}`, "Temperatures are compared by subtracting them, not dividing."],
      ]),
      worked("Heat flows at the conductivity times the area times the temperature difference, shared over the length.", "Q/t = kAΔT ÷ L", flow, rateW, "W", "rate", [
        [`${num(metal.conductivity)} × ${small(areaM2)} × ${num(hotC)} ÷ ${num(lengthM)}`, "That uses the weld's temperature where the difference between the ends belongs."],
        [`${num(metal.conductivity)} × ${small(areaM2)} × ${num(gapC)}`, "The heat flow falls with the length of the path, so divide by it."],
        [`${num(metal.conductivity)} × ${small(areaM2)} × ${num(gapC)} × ${num(lengthM)}`, "A longer path slows the flow, so the length divides rather than multiplies."],
      ]),
    ],
    idea: "Steady heat flow through a uniform solid is the conductivity times the area times the temperature difference, divided by the length of the path.",
    hints: ["What is the cross-section, in square metres? Watch the units of the sides.", `What temperature difference drives the heat along the ${plate ? "tab" : "rod"}?`, "Put conductivity, area and difference over the length."],
    mistakes: slips(rateW, [
      mistake(plate ? rateW * 1000 : rateW * 100, plate ? "That treats the area as thousandths of a square metre. A million square millimetres make a square metre." : "That divides the section by a hundred. A square metre holds ten thousand square centimetres.", 0),
      mistake((metal.conductivity * areaM2 * hotC) / lengthM, "That uses the hot end's temperature as the temperature difference. Subtract the air temperature first.", 1),
      mistake(metal.conductivity * areaM2 * gapC, "That forgets to divide by the length of the path.", 2),
      mistake(metal.conductivity * areaM2 * gapC * lengthM, "That multiplies by the length. A longer path slows the heat, so divide.", 2),
    ]),
    keyWords: ["steadily", "air temperature"],
    answer: decimalAnswer(rate),
    scene: {
      groups: [],
      props: [plate ? { kind: "welded-plate", label: quantityText(hot) } : { kind: "metal-bar", label: quantityText(length) }],
      caption: plate ? `A ${metal.name} tab welded across one end of a post, for a sign in the shape of ${article(c.thing.name)}` : `A ${metal.name} rod in the coals`,
      people: c.people,
    },
    diagram: {
      kind: "heat",
      shape: plate ? "plate" : "bar",
      hot: { label: quantityText(hot), ref: "hot" },
      cold: { label: quantityText(air), ref: "air" },
      length: { label: quantityText(length), ref: "length" },
      flow: { label: "Q = ?", ref: "rate" },
      ...(plate ? { lagged: true } : {}),
      section: plate ? { label: `${num(widthMm)} mm × ${num(thicknessMm)} mm`, ref: "width" } : { label: quantityText(section), ref: "section" },
      ...(plate ? {} : { coldEnd: "air" as const }),
    },
  };
}

/** Side lengths in whole millimetres, with a cross-section of at least a hundred square millimetres so it reads without a power of ten. */
function stripSides(ctx: MakeContext): { widthMm: number; thicknessMm: number } {
  for (;;) {
    const widthMm = 5 * between(ctx.rng, 2, 8);
    const thicknessMm = between(ctx.rng, 3, 10);
    if (widthMm * thicknessMm >= 100) return { widthMm, thicknessMm };
  }
}

/* ---------- Warming, melting and the heater's time ---------- */

type WarmFrame = "kettle" | "bath" | "soup" | "tray" | "oil" | "ice";

const WARM_FRAMES: WarmFrame[] = ["kettle", "bath", "soup", "tray", "oil", "ice"];

const WARM_HINT_ENERGY = "Heat needed to warm something is its mass times its specific heat capacity times the rise in temperature.";

/** A liquid or metal and how the story names its specific heat. */
type Substance = { name: string; c: number };

const WATER: Substance = { name: "water", c: SCHOOL_SPECIFIC_HEAT.water };

const warming: Generator = {
  id: "high.heat.warming",
  level: "high",
  topic: TOPIC,
  title: "Warming things up",
  frames: WARM_FRAMES,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as WarmFrame) {
      case "kettle":
        return timeToHeat(kit, "kettle");
      case "oil":
        return timeToHeat(kit, "oil");
      case "bath":
        return energyToHeat(kit, "bath");
      case "tray":
        return energyToHeat(kit, "tray");
      case "soup":
        return finalTemperature(kit);
      default:
        return meltThenWarm(kit);
    }
  },
};

const thermometerScene = (c: Cast, caption: string, prop: PropKind = "thermometer") => ({ groups: [], props: [{ kind: prop }], caption, people: c.people });

/** How long a heater of stated power takes to bring a liquid up to a stated temperature. */
function timeToHeat({ ctx, c, w }: Kit, frame: "kettle" | "oil"): Draft {
  const kettle = frame === "kettle";
  const liquid: Substance = kettle ? WATER : { name: "olive oil", c: SCHOOL_SPECIFIC_HEAT["olive oil"] };
  const massKg = kettle ? clean(between(ctx.rng, 4, 8) * 0.25) : clean(between(ctx.rng, 2, 6) * 0.25);
  const startC = kettle ? between(ctx.rng, 8, 24) : between(ctx.rng, 18, 24);
  const targetC = kettle ? 100 : 10 * between(ctx.rng, 17, 19);
  const powerKw = kettle ? clean(between(ctx.rng, 9, 15) * 0.2) : clean(between(ctx.rng, 5, 12) * 0.2);
  const riseK = targetC - startC;
  const energyKj = (massKg * liquid.c * riseK) / 1000;
  const timeS = energyKj / powerKw;
  const mass = quantity("mass", kettle ? "mass of water" : "mass of oil", massKg, "kg");
  const specific = quantity("c", `specific heat capacity of ${liquid.name}`, liquid.c, "JkgK");
  const start = quantity("start", "starting temperature", startC, "degC");
  const target = quantity("target", kettle ? "boiling temperature" : "frying temperature", targetC, "degC");
  const power = quantity("power", kettle ? "power of the element" : "power of the burner", powerKw, "kW");
  const extra = kettle ? quantity("extra", "mass of the empty kettle", clean(between(ctx.rng, 4, 12) * 0.1), "kg", "distractor") : quantity("extra", "width of the pan's lid", between(ctx.rng, 22, 32), "cm", "distractor");
  const rise = quantity("rise", "rise in temperature", riseK, "K", "between");
  const energy = quantity("energy", "heat the liquid needs", energyKj, "kJ", "between");
  const time = quantity("time", "time taken", kettle ? timeS : timeS / 60, kettle ? "s" : "min", "asked");
  const story = kettle
    ? [
        para`${introduce(c, w)} fills a kettle ${w.at} with ${given(mass)} of water at ${given(start)}. The empty kettle has a mass of ${given(extra)}, and its element is rated at ${given(power)}.`,
        para`Water has a specific heat capacity of ${given(specific)}, and it ${key("boils")} at ${given(target)}. All of the element's heat goes into the water.`,
      ]
    : [
        para`${introduce(c, w)} warms ${given(mass)} of olive oil for frying ${w.at}, starting at ${given(start)}. The pan's lid is ${given(extra)} across.`,
        para`Olive oil has a specific heat capacity of ${given(specific)}. The ${given(power)} burner must ${key("heat")} it to ${given(target)}, and all of the burner's heat goes into the oil.`,
      ];
  const question = kettle ? para`How ${asked("long")} does the kettle take to boil?` : para`How many ${asked("minutes")} does that take?`;
  const heatingWork = `${num(massKg)} × ${num(liquid.c)} × ${num(riseK)} ÷ 1,000`;
  const lastWork = kettle ? `${num(energyKj)} ÷ ${num(powerKw)}` : `${num(energyKj)} ÷ ${num(powerKw)} ÷ 60`;
  const scale = kettle ? 1 : 1 / 60;
  return {
    story,
    question,
    quantities: [mass, specific, start, target, power, extra, rise, energy, time],
    asked: time,
    equations: [
      equation("rise = final temperature − starting temperature", ["rise", "target", "start"], (v) => v.rise - (v.target - v.start)),
      equation("heat (kJ) × 1,000 = mass × specific heat capacity × rise", ["energy", "mass", "c", "rise"], (v) => v.energy * 1000 - v.mass * v.c * v.rise),
      kettle ? equation("time (s) × power (kW) = heat (kJ)", ["time", "power", "energy"], (v) => v.time * v.power - v.energy) : equation("time (min) × 60 × power (kW) = heat (kJ)", ["time", "power", "energy"], (v) => v.time * 60 * v.power - v.energy),
    ],
    relations: relations(
      "time = (mass × specific heat capacity × rise in temperature) ÷ power",
      ["time = (mass × specific heat capacity × final temperature) ÷ power", "The heat goes into the rise in temperature, not into the final temperature itself."],
      ["time = power ÷ (mass × specific heat capacity × rise in temperature)", "A bigger heater takes less time, so power divides rather than being divided."],
      ["time = mass × specific heat capacity × rise in temperature × power", "A bigger heater takes less time, so power divides."],
    ),
    steps: [
      worked("Find how far the temperature has to rise.", "ΔT = final − starting temperature", `${num(targetC)} − ${num(startC)}`, riseK, "K", "rise", [
        [`${num(targetC)} + ${num(startC)}`, "A rise is found by subtracting the start from the end."],
        [`${num(targetC)}`, "That is the final temperature, not the rise from where it started."],
      ]),
      worked("The heat needed is the mass times the specific heat capacity times the rise, in kilojoules.", "Q = m c ΔT", heatingWork, energyKj, "kJ", "energy", [
        [`${num(massKg)} × ${num(liquid.c)} × ${num(targetC)} ÷ 1,000`, "That uses the final temperature where the rise in temperature belongs."],
        [`${num(massKg)} × ${num(liquid.c)} × ${num(riseK)}`, "That leaves the answer in joules. Divide by a thousand for kilojoules."],
      ]),
      worked(kettle ? "A kilojoule per kilowatt is a second, so divide the heat by the power." : "A kilojoule per kilowatt is a second, so divide the heat by the power, then by sixty for minutes.", kettle ? "t = Q ÷ P" : "t = Q ÷ P, then ÷ 60", lastWork, kettle ? timeS : timeS / 60, kettle ? "s" : "min", "time", [
        [`${num(powerKw)} ÷ ${num(energyKj)}`, "The heat is divided by the power, not the other way round."],
        [`${num(energyKj)} × ${num(powerKw)}`, "A stronger heater takes less time, so divide by the power."],
      ]),
    ],
    idea: `${WARM_HINT_ENERGY} A heater delivers that heat at a steady rate, so the time is the heat divided by the power.`,
    hints: ["How far does the temperature rise, from the start to the end?", "How much heat does that rise take? Use mass, specific heat capacity and the rise.", "The heater supplies its power every second. How many seconds does it need to supply that heat?"],
    mistakes: slips(time.value, [
      mistake(((massKg * liquid.c * targetC) / 1000 / powerKw) * scale, `That uses the final temperature as if it were the rise. The ${kettle ? "water" : "oil"} started at ${num(startC)}°C, so it only needs heating through the rise from there.`, 1),
      mistake(time.value / 1000, "That divides the heat in kilojoules by the power in watts. Put both in matching units.", 2),
      mistake(((liquid.c * riseK) / 1000 / powerKw) * scale, "That leaves out the mass. Heat needed grows with how much there is to warm.", 1),
      kettle ? mistake(((massKg + extra.value) * liquid.c * riseK) / 1000 / powerKw, "That heats the kettle's mass as if it were water. Only the water's mass goes in.", 1) : mistake(timeS, "That is the time in seconds. The question asks for minutes, so divide by sixty.", 2),
    ]),
    keyWords: kettle ? ["boils", "specific heat capacity"] : ["heat", "specific heat capacity"],
    answer: decimalAnswer(time),
    scene: thermometerScene(c, kettle ? `A kettle taking ${quantityText(mass)} of water from ${quantityText(start)} to ${quantityText(target)}` : `A pan of oil being warmed to ${quantityText(target)}`, kettle ? "kettle" : "thermometer"),
    diagram: { kind: "thermometer", from: startC, to: targetC, unit: "degC", toLabel: `${shown(targetC)}°C: t = ?` },
  };
}

/** How much heat a bath of water or a baking tray takes to reach its temperature. */
function energyToHeat({ ctx, c, w }: Kit, frame: "bath" | "tray"): Draft {
  const bath = frame === "bath";
  const substance: Substance = bath ? WATER : { name: "aluminium", c: SCHOOL_SPECIFIC_HEAT.aluminium };
  const massKg = bath ? 10 * between(ctx.rng, 6, 12) : clean(between(ctx.rng, 5, 16) * 0.05);
  const startC = bath ? between(ctx.rng, 10, 16) : between(ctx.rng, 15, 25);
  const targetC = bath ? between(ctx.rng, 36, 42) : 10 * between(ctx.rng, 16, 24);
  const riseK = targetC - startC;
  const energyUnit: UnitId = bath ? "MJ" : "kJ";
  const divisor = bath ? 1_000_000 : 1000;
  const energyValue = (massKg * substance.c * riseK) / divisor;
  const mass = quantity("mass", bath ? "mass of the bathwater" : "mass of the tray", massKg, "kg");
  const specific = quantity("c", `specific heat capacity of ${substance.name}`, substance.c, "JkgK");
  const start = quantity("start", "starting temperature", startC, "degC");
  const target = quantity("target", bath ? "temperature the bath must reach" : "temperature of the oven", targetC, "degC");
  const extra = bath ? quantity("extra", "air temperature in the bathroom", between(ctx.rng, 18, 24), "degC", "distractor") : quantity("extra", "time the oven has been on", between(ctx.rng, 10, 25), "min", "distractor");
  const rise = quantity("rise", "rise in temperature", riseK, "K", "between");
  const energy = quantity("energy", "heat energy needed", energyValue, energyUnit, "asked");
  const story = bath
    ? [
        para`${c.friend.run} runs a bath ${w.at}: ${given(mass)} of water at ${given(start)}, which has to be warmed to ${given(target)} before ${c.friend.they} ${c.friend.does("climb")} in.`,
        para`The water has a specific heat capacity of ${given(specific)}, and the bathroom air is at ${given(extra)}.`,
      ]
    : [
        para`${introduce(c, w)} slides an aluminium baking tray of mass ${given(mass)} into an oven ${w.at}. The tray starts at ${given(start)}, and the oven has already been on for ${given(extra, minutesText(extra))}.`,
        para`Aluminium has a specific heat capacity of ${given(specific)}. The tray ends up at the oven's temperature, ${given(target)}.`,
      ];
  const question = bath ? para`How much ${asked("heat energy")} must the heater supply to the water?` : para`How much ${asked("heat energy")} does the tray take in?`;
  const wholeWork = bath ? `${num(massKg)} × ${num(substance.c)} × ${num(riseK)} ÷ 1,000,000` : `${num(massKg)} × ${num(substance.c)} × ${num(riseK)} ÷ 1,000`;
  const scale = bath ? "MJ" : "kJ";
  return {
    story,
    question,
    quantities: [mass, specific, start, target, extra, rise, energy],
    asked: energy,
    equations: [
      equation("rise = final temperature − starting temperature", ["rise", "target", "start"], (v) => v.rise - (v.target - v.start)),
      equation(`heat (${scale}) × ${bath ? "1,000,000" : "1,000"} = mass × specific heat capacity × rise`, ["energy", "mass", "c", "rise"], (v) => v.energy * divisor - v.mass * v.c * v.rise),
    ],
    relations: relations(
      "heat = mass × specific heat capacity × rise in temperature",
      ["heat = mass × specific heat capacity × final temperature", "Heat goes into the rise in temperature, not into the final temperature."],
      ["heat = mass × rise in temperature ÷ specific heat capacity", "A bigger specific heat capacity needs more heat, so it multiplies."],
      ["heat = specific heat capacity × rise in temperature", "The more there is to warm, the more heat it takes, so the mass multiplies too."],
    ),
    steps: [
      worked("Find how far the temperature has to rise.", "ΔT = final − starting temperature", `${num(targetC)} − ${num(startC)}`, riseK, "K", "rise", [
        [`${num(targetC)} + ${num(startC)}`, "A rise is found by subtracting the start from the end."],
        [`${num(targetC)}`, "That is the final temperature, not the rise from where it started."],
      ]),
      worked(`The heat is the mass times the specific heat capacity times the rise, changed from joules to ${bath ? "megajoules" : "kilojoules"}.`, "Q = m c ΔT", wholeWork, energyValue, energyUnit, "energy", [
        [`${num(massKg)} × ${num(substance.c)} × ${num(targetC)} ÷ ${bath ? "1,000,000" : "1,000"}`, "That uses the final temperature where the rise in temperature belongs."],
        [`${num(massKg)} × ${num(substance.c)} × ${num(riseK)}`, `That leaves the answer in joules. Divide to get ${bath ? "megajoules" : "kilojoules"}.`],
        [`${num(massKg)} × ${num(riseK)} ÷ ${num(substance.c)}`, "A bigger specific heat capacity needs more heat, so it multiplies."],
      ]),
    ],
    idea: WARM_HINT_ENERGY,
    hints: ["How much does the temperature have to rise?", "Which three things multiply to give the heat: mass, specific heat capacity and the rise?", `The answer is wanted in ${bath ? "megajoules" : "kilojoules"}: how many joules make one?`],
    mistakes: slips(energyValue, [
      mistake((massKg * substance.c * targetC) / divisor, `That uses the final temperature as if it were the rise. The ${bath ? "water" : "tray"} started at ${num(startC)}°C, so only the rise needs heat.`, 1),
      bath ? mistake(energyValue * 1000, "That divides by a thousand, but a megajoule is a million joules.", 1) : mistake(energyValue / 1000, "That divides by a million, but a kilojoule is a thousand joules.", 1),
      mistake((substance.c * riseK) / divisor, "That leaves out the mass. Heat needed grows with how much there is to warm.", 1),
    ]),
    keyWords: ["specific heat capacity", bath ? "warmed" : "oven"],
    answer: decimalAnswer(energy),
    scene: thermometerScene(c, bath ? `${quantityText(mass)} of bathwater being warmed` : `A ${quantityText(mass)} aluminium tray going into the oven`),
    diagram: { kind: "thermometer", from: startC, to: targetC, unit: "degC", toLabel: `${shown(targetC)}°C: Q = ?` },
  };
}

/** What temperature a pan of soup reaches after a heater has run for some minutes. */
function finalTemperature({ ctx, c, w }: Kit): Draft {
  const { massKg, powerW, minutes, startC, riseK } = soupNumbers(ctx);
  const energyKj = (powerW * minutes * 60) / 1000;
  const finalC = startC + riseK;
  const mass = quantity("mass", "mass of the soup", massKg, "kg");
  const specific = quantity("c", "specific heat capacity of the soup", WATER.c, "JkgK");
  const start = quantity("start", "starting temperature", startC, "degC");
  const power = quantity("power", "power of the heater", powerW, "W");
  const duration = quantity("duration", "time the heater runs", minutes, "min");
  const extra = quantity("extra", "width of the pan", between(ctx.rng, 18, 28), "cm", "distractor");
  const energy = quantity("energy", "heat the heater delivers", energyKj, "kJ", "between");
  const rise = quantity("rise", "rise in temperature", riseK, "K", "between");
  const final = quantity("final", "final temperature of the soup", finalC, "degC", "asked");
  const sum = `${num(powerW)} × ${num(minutes)} × 60 ÷ 1,000`;
  return {
    story: [
      para`${introduce(c, w)} puts a pan holding ${given(mass)} of soup at ${given(start)} on ${aOrAn(power)} ${given(power)} heater ${w.at}. The pan is ${given(extra)} wide.`,
      para`The soup holds heat just like water, with a specific heat capacity of ${given(specific)}. The heater runs for ${given(duration, minutesText(duration))}, and all of its heat goes into the soup.`,
    ],
    question: para`What is the ${asked("temperature")} of the soup when the heater is switched off?`,
    quantities: [mass, specific, start, power, duration, extra, energy, rise, final],
    asked: final,
    equations: [
      equation("heat (kJ) × 1,000 = power × time (minutes) × 60", ["energy", "power", "duration"], (v) => v.energy * 1000 - v.power * v.duration * 60),
      equation("rise × mass × specific heat capacity = heat (kJ) × 1,000", ["rise", "mass", "c", "energy"], (v) => v.rise * v.mass * v.c - v.energy * 1000),
      equation("final = starting temperature + rise", ["final", "start", "rise"], (v) => v.final - (v.start + v.rise)),
    ],
    relations: relations(
      "final temperature = starting temperature + (power × time) ÷ (mass × specific heat capacity)",
      ["final temperature = (power × time) ÷ (mass × specific heat capacity)", "That is only the rise. The soup began above zero, so add the rise to the temperature it started at."],
      ["final temperature = starting temperature + power × time × mass × specific heat capacity", "A bigger mass warms less, so mass and specific heat capacity divide."],
      ["final temperature = starting temperature + (power × minutes) ÷ (mass × specific heat capacity)", "Power times minutes isn't energy: change the minutes to seconds first."],
    ),
    steps: [
      worked("The heater delivers its power for every second it runs: change the minutes to seconds.", "Q = P t", sum, energyKj, "kJ", "energy", [
        [`${num(powerW)} × ${num(minutes)} ÷ 1,000`, "A minute is sixty seconds, so the minutes must be multiplied by sixty."],
        [`${num(powerW)} × ${num(minutes)} × 60`, "That leaves the heat in joules. Divide by a thousand for kilojoules."],
      ]),
      worked("The heat raises the temperature by the heat divided by mass times specific heat capacity.", "ΔT = Q ÷ (m c)", `${num(energyKj)} × 1,000 ÷ (${num(massKg)} × ${num(WATER.c)})`, riseK, "K", "rise", [
        [`${num(energyKj)} ÷ (${num(massKg)} × ${num(WATER.c)})`, "The heat is in kilojoules but the specific heat capacity is in joules: change to joules first."],
        [`${num(energyKj)} × 1,000 × ${num(massKg)} × ${num(WATER.c)}`, "More soup warms less, so the mass and the specific heat capacity divide."],
      ]),
      worked("The soup did not start at 0°C, so add the rise to the starting temperature.", "T = starting temperature + ΔT", `${num(startC)} + ${num(riseK)}`, finalC, "degC", "final", [
        [`${num(riseK)}`, "That is the rise, not the final temperature. Add it to where the soup started."],
        [`${num(startC)} − ${num(riseK)}`, "The heater warms the soup, so the rise is added."],
      ]),
    ],
    idea: "A heater's energy is its power times the time in seconds. Divide that by mass times specific heat capacity to get the rise, then add it to the starting temperature.",
    hints: ["How much heat does the heater deliver? Remember the time must be in seconds.", "How far does that heat raise the temperature of this much soup?", "The soup did not start at zero. Where does the rise start from?"],
    mistakes: slips(finalC, [
      mistake(startC + riseK / 60, "That treats the minutes as seconds, so the heat is sixty times too small. Convert the minutes to seconds.", 0),
      mistake(riseK, "That is how far the temperature rises, not the temperature the soup reaches. Add it to the start.", 2),
      mistake(startC + riseK / 1000, "That leaves the heat in kilojoules but divides by a specific heat capacity in joules. Match the units.", 1),
      mistake(startC + riseK * massKg, "That multiplies by the mass. A bigger mass warms less, so the mass divides.", 1),
    ]),
    keyWords: ["specific heat capacity", "heater"],
    answer: decimalAnswer(final),
    scene: thermometerScene(c, `A pan of soup on ${aOrAn(power)} ${quantityText(power)} heater`, "teacup"),
    diagram: { kind: "thermometer", from: startC, to: Number(finalC.toFixed(1)), unit: "degC", toLabel: "?" },
  };
}

/** Numbers for the soup that end well under boiling and warm it by a worthwhile amount. */
function soupNumbers(ctx: MakeContext) {
  for (;;) {
    const massKg = clean(between(ctx.rng, 3, 6) * 0.5);
    const powerW = 100 * between(ctx.rng, 8, 20);
    const minutes = between(ctx.rng, 3, 10);
    const startC = between(ctx.rng, 8, 25);
    const riseK = (powerW * minutes * 60) / (massKg * WATER.c);
    if (riseK >= 20 && startC + riseK <= 95) return { massKg, powerW, minutes, startC, riseK };
  }
}

/** Ice at its melting point is melted and then warmed, by a heater of stated power: the time for both. */
function meltThenWarm({ ctx, c, w }: Kit): Draft {
  const massKg = clean(between(ctx.rng, 2, 10) * 0.05);
  const targetC = 5 * between(ctx.rng, 2, 8);
  const powerW = 50 * between(ctx.rng, 3, 12);
  const latentKj = LATENT_HEAT.fusion / 1000;
  const meltKj = massKg * latentKj;
  const warmKj = (massKg * WATER.c * targetC) / 1000;
  const timeS = ((meltKj + warmKj) * 1000) / powerW;
  const mass = quantity("mass", "mass of ice", massKg, "kg");
  const latent = quantity("latent", "heat to melt one kilogram of ice", latentKj, "kJ");
  const specific = quantity("c", "specific heat capacity of water", WATER.c, "JkgK");
  const target = quantity("target", "temperature of the water at the end", targetC, "degC");
  const power = quantity("power", "power of the heater", powerW, "W");
  const extra = quantity("extra", "temperature of the room", between(ctx.rng, 18, 24), "degC", "distractor");
  const melt = quantity("melt", "heat to melt the ice", meltKj, "kJ", "between");
  const warm = quantity("warm", "heat to warm the meltwater", warmKj, "kJ", "between");
  const time = quantity("time", "time taken", timeS, "s", "asked");
  return {
    story: [
      para`${c.friend.run} puts ${given(mass)} of ice, just starting to ${key("melt")} at 0°C, into a pot ${w.at} and switches on ${aOrAn(power)} ${given(power)} immersion heater.`,
      para`Melting each kilogram of ice takes ${given(latent)}, and water has a specific heat capacity of ${given(specific)}. The room is at ${given(extra)}, and all of the heater's heat goes into the pot.`,
    ],
    question: para`How many ${asked("seconds")} pass until all the ice has melted and the water has warmed to ${given(target)}?`,
    quantities: [mass, latent, specific, target, power, extra, melt, warm, time],
    asked: time,
    equations: [
      equation("melting heat (kJ) = mass × heat to melt one kilogram", ["melt", "mass", "latent"], (v) => v.melt - v.mass * v.latent),
      equation("warming heat (kJ) × 1,000 = mass × specific heat capacity × rise (from 0°C)", ["warm", "mass", "c", "target"], (v) => v.warm * 1000 - v.mass * v.c * v.target),
      equation("time × power = (melting heat + warming heat) × 1,000", ["time", "power", "melt", "warm"], (v) => v.time * v.power - (v.melt + v.warm) * 1000),
    ],
    relations: relations(
      "time = (heat to melt + heat to warm) ÷ power",
      ["time = heat to warm ÷ power", "The ice has to melt first, and melting takes heat too, with no change in temperature."],
      ["time = heat to melt ÷ power", "After the ice has melted the water still has to be warmed to the final temperature."],
      ["time = power ÷ (heat to melt + heat to warm)", "A stronger heater takes less time, so power divides the heat."],
    ),
    steps: [
      worked("Melting takes the heat for each kilogram times the number of kilograms.", "Q₁ = m L", `${num(massKg)} × ${num(latentKj)}`, meltKj, "kJ", "melt", [
        [`${num(massKg)} × ${num(WATER.c)} × ${num(targetC)} ÷ 1,000`, "That is the heat to warm the water. Melting has its own heat per kilogram."],
        [`${num(latentKj)} ÷ ${num(massKg)}`, "More ice needs more heat to melt, so the mass multiplies."],
      ]),
      worked("The meltwater then warms from 0°C, so its rise is the final temperature.", "Q₂ = m c ΔT", `${num(massKg)} × ${num(WATER.c)} × ${num(targetC)} ÷ 1,000`, warmKj, "kJ", "warm", [
        [`${num(massKg)} × ${num(WATER.c)} × ${num(targetC)}`, "That leaves the heat in joules. Divide by a thousand for kilojoules."],
        [`${num(massKg)} × ${num(targetC)} ÷ ${num(WATER.c)}`, "A bigger specific heat capacity needs more heat, so it multiplies."],
      ]),
      worked("Both heats come from the heater: add them, change to joules, and divide by the power.", "t = (Q₁ + Q₂) ÷ P", `(${num(meltKj)} + ${num(warmKj)}) × 1,000 ÷ ${num(powerW)}`, timeS, "s", "time", [
        [`(${num(meltKj)} + ${num(warmKj)}) ÷ ${num(powerW)}`, "The heat is in kilojoules but the power is in watts: change to joules first."],
        [`${num(warmKj)} × 1,000 ÷ ${num(powerW)}`, "That leaves out the heat that melts the ice."],
      ]),
    ],
    idea: "Melting takes heat without any rise in temperature, and warming takes more after that. The heater supplies both, so the time is their total divided by the power.",
    hints: ["Does melting ice change its temperature? Does it still need heat?", "After melting, how much heat does the water need to warm from 0°C to the final temperature?", "Add the two amounts of heat and divide by the heater's power, in matching units."],
    mistakes: slips(timeS, [
      mistake((warmKj * 1000) / powerW, "That leaves out the heat that melts the ice. Melting takes heat even though the temperature doesn't change.", 2),
      mistake((meltKj * 1000) / powerW, "That stops when the ice has melted. The water still has to warm to the final temperature.", 2),
      mistake(timeS / 1000, "That divides kilojoules by watts. Change the heat to joules first.", 2),
    ]),
    keyWords: ["melt", "specific heat capacity"],
    answer: decimalAnswer(time),
    scene: thermometerScene(c, `${quantityText(mass)} of ice melting in a pot`),
    diagram: { kind: "thermometer", from: 0, to: targetC, unit: "degC", toLabel: `${shown(targetC)}°C: t = ?` },
  };
}

export const HEAT: Generator[] = [welded, warming];
