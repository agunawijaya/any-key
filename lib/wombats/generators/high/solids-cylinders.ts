import { asked, equation, given, key, mistake, para, quantity, relations } from "../../author";
import { shown } from "../../numbers";
import type { Draft, Equation, Prop, Generator, Mistake, Quantity, Step } from "../../types";
import type { UnitId } from "../../units";
import type { WorldId } from "../../worlds";
import {
  acrossSlip, acrossText, carried, DIAMETER_AS_RADIUS, finish, halveNote, introduce, kitFor, measured, mistakesFor, num, onGrid, props, radiusIn, radiusText, sizeRuns, solidDiagram, worked, wrongs,
  type Kit, type Measured,
} from "./solids-kit";

/*
 * Cylinders: the volume of a tank, a tin or a barrel (and the litres it
 * holds), the label round a tin, the paint for a silo, the sheet metal of a
 * closed can, and the depth of water a number of litres makes. The area of
 * the circular end is always the first thing found; the height does the rest.
 */

const TOPIC = "solids";

export const entryFor = <T>(table: Partial<Record<WorldId, T>>, world: WorldId): T => {
  const entry = table[world];
  if (!entry) throw new Error(`No entry for ${world}`);
  return entry;
};

export const worldsOf = (table: Partial<Record<WorldId, unknown>>) => Object.keys(table) as WorldId[];

/* ---------- Volume and capacity ---------- */

type Conversion = "m3-to-litres" | "cm3-to-litres" | "cm3-to-ml";

type Chain = { between: Quantity[]; asked: Quantity; equations: Equation[]; steps: Step[]; slips: Mistake[] };

/** The area of the end, the volume and the unit change: everything a full cylinder's capacity needs. */
function cylinderVolume(m: Measured, height: Quantity, conversion: Conversion): Chain {
  const inMetres = conversion === "m3-to-litres";
  const areaUnit: UnitId = inMetres ? "m2" : "cm2";
  const volumeUnit: UnitId = inMetres ? "m3" : "cm3";
  const factor = conversion === "m3-to-litres" ? 1000 : conversion === "cm3-to-litres" ? 0.001 : 1;
  const r = radiusText(m);
  const baseValue = Math.PI * m.radius ** 2;
  const volumeValue = baseValue * height.value;
  const area = quantity("area", "area of the circular end", baseValue, areaUnit, "between");
  const baseWork = `π × ${r}^2`;
  const base = carried(baseWork);
  const endStep = worked(`The flat end of a cylinder is a circle, and a circle's area is π times the radius squared.${halveNote(m)}`, baseWork, baseValue, areaUnit, "area", {
    show: "A = πr²",
    wrong: wrongs(m.kind === "diameter" && [`π × ${acrossText(m)}^2`, DIAMETER_AS_RADIUS], [`2 × π × ${r}`, "That is the distance round the edge, not the area inside it."], [`π × ${r}`, "That forgets to square the radius."]),
  });
  const equations = [equation("area of the end = π × radius²", ["area", m.q.id], (v) => v.area - Math.PI * radiusIn(m, v) ** 2)];
  const slips = mistakesFor(volumeValue * factor, [
    ...acrossSlip(m, (across) => Math.PI * across ** 2 * height.value * factor, "That uses the distance across as the radius, which makes the end four times too big.", 0),
    mistake(Math.PI * m.radius * height.value * factor, "That forgets to square the radius: the end's area is πr², not πr.", 0),
    mistake((volumeValue * factor) / 3, "That has a ⅓ in it. The ⅓ belongs to cones; a cylinder is as wide at the top as at the bottom.", 1),
  ]);
  const wrongHeight = [`${num(base)} + ${num(height.value)}`, "That adds the height to the area. A volume is the end's area multiplied by the height."] as [string, string];

  if (conversion === "cm3-to-ml") {
    const volume = quantity("volume", "volume it holds", volumeValue, "ml", "asked");
    const volumeStep = worked("The volume is the area of the end times the height. Each cubic centimetre holds one millilitre, so the number is the same in millilitres.", `${num(base)} × ${num(height.value)}`, volumeValue, "ml", "volume", {
      show: "V = Ah",
      wrong: [wrongHeight, [`${num(base)} × ${num(height.value)} ÷ 3`, "The ⅓ belongs to cones, not cylinders."]],
    });
    return { between: [area], asked: volume, equations: [...equations, equation("volume = area of the end × height", ["volume", "area", height.id], (v) => v.volume - v.area * v[height.id])], steps: [endStep, volumeStep], slips };
  }

  const volume = quantity("vol", `volume in ${inMetres ? "cubic metres" : "cubic centimetres"}`, volumeValue, volumeUnit, "between");
  const litres = quantity("litres", "volume in litres", volumeValue * factor, "l", "asked");
  const volumeStep = worked("The volume is the area of the end times the height.", `${num(base)} × ${num(height.value)}`, volumeValue, volumeUnit, "vol", {
    show: "V = Ah",
    wrong: [wrongHeight, [`${num(base)} × ${num(height.value)} ÷ 3`, "The ⅓ belongs to cones, not cylinders."]],
  });
  const printedVolume = carried(`${num(base)} × ${num(height.value)}`);
  const litresStep = inMetres
    ? worked("A cubic metre holds 1000 litres, so multiply by 1000.", `${num(printedVolume)} × 1000`, litres.value, "l", "litres", {
        wrong: [[`${num(printedVolume)} ÷ 1000`, "A cubic metre is a lot of litres, so the number grows."], [`${num(printedVolume)} × 100`, "A cubic metre holds 1000 litres, not 100."]],
      })
    : worked("A litre is 1000 cubic centimetres, so divide by 1000.", `${num(printedVolume)} ÷ 1000`, litres.value, "l", "litres", {
        wrong: [[`${num(printedVolume)} × 1000`, "A litre is much bigger than a cubic centimetre, so the number shrinks."], [`${num(printedVolume)} ÷ 100`, "A litre is 1000 cubic centimetres, not 100."]],
      });
  return {
    between: [area, volume],
    asked: litres,
    equations: [
      ...equations,
      equation("volume = area of the end × height", ["vol", "area", height.id], (v) => v.vol - v.area * v[height.id]),
      equation(inMetres ? "litres = cubic metres × 1000" : "litres = cubic centimetres ÷ 1000", ["litres", "vol"], (v) => (inMetres ? v.litres - v.vol * 1000 : v.litres * 1000 - v.vol)),
    ],
    steps: [endStep, volumeStep, litresStep],
    slips: [...slips, mistake(volumeValue, `That is still in ${inMetres ? "cubic metres" : "cubic centimetres"}. Change it to litres.`, 2), mistake(volumeValue / factor, inMetres ? "That divides by 1000 when it should multiply." : "That multiplies by 1000 when it should divide.", 2)],
  };
}

const cylinderRelation = (name: string) =>
  relations(`${name} = area of the end × height`, [`${name} = area of the end × height ÷ 3`, "The ⅓ belongs to cones and pyramids. A cylinder is the same width all the way up."], [`${name} = 2 × π × radius × height`, "That is the curved surface of the cylinder, an area. A volume needs the area of the end."]);

const askedRun = (text: string) => asked(text);

const litresText = (q: Quantity) => `${shown(q.value)} ${q.value === 1 ? "litre" : "litres"}`;

/* ---------- A tank in metres, in litres ---------- */

type Named = { name: string; uses: string };

const TANKS: Partial<Record<WorldId, Named>> = {
  farm: { name: "water tank", uses: "waters the animals from it every morning" },
  construction: { name: "water tank", uses: "mixes the concrete with water from it" },
  harbour: { name: "fresh-water tank", uses: "tops up the boats from it" },
  rainforest: { name: "rainwater tank", uses: "collects the afternoon storms in it" },
  football: { name: "water tank", uses: "sprinkles the pitch from it" },
  school: { name: "rainwater tank", uses: "waters the school garden from it" },
  hospital: { name: "water tank", uses: "keeps it as a reserve for the wards" },
  laboratory: { name: "cooling tank", uses: "keeps the cooling water in it" },
  garage: { name: "wash-bay tank", uses: "washes the cars with water from it" },
  "space-station": { name: "water tank", uses: "keeps the crew's reserve water in it" },
  bakery: { name: "water tank", uses: "draws the dough water from it" },
  market: { name: "rainwater tank", uses: "washes down the stalls from it" },
  circus: { name: "water tank", uses: "fills the buckets for the elephants from it" },
};

function tank({ ctx, c, w }: Kit): Draft {
  const t = entryFor(TANKS, ctx.world);
  const m = measured(ctx.rng, { min: 0.6, max: 2, step: 0.1, unit: "m", radiusLabel: "radius of the tank", diameterLabel: "width of the tank" });
  const height = quantity("height", "height of the tank", onGrid(ctx.rng, 1.2, 3.5, 0.1), "m");
  const mass = quantity("mass", "mass of the empty tank", onGrid(ctx.rng, 50, 180, 5), "kg", "distractor");
  const chain = cylinderVolume(m, height, "m3-to-litres");
  const question = ctx.rng.pick([para`How many ${askedRun("litres")} of water does the tank hold when it is full?`, para`What is the ${askedRun("capacity")} of the tank, in litres?`]);
  return finish({
    story: [
      para`The ${t.name} ${w.at} is an upright cylinder. It ${sizeRuns(m)} and is ${given(height)} high.`,
      para`${c.local.name} ${t.uses}. Empty, the tank weighs ${given(mass)}.`,
    ],
    question,
    quantities: [m.q, height, mass, ...chain.between, chain.asked],
    asked: chain.asked,
    equations: chain.equations,
    relations: cylinderRelation("volume"),
    steps: chain.steps,
    idea: "A cylinder's volume is the area of its circular end times its height, and a cubic metre holds 1000 litres.",
    hints: ["What shape is the flat end of the tank, and how do you find its area?", "The volume of a cylinder is the area of the end multiplied by the height.", "The answer is wanted in litres, and a cubic metre holds 1000 of them."],
    mistakes: chain.slips,
    keyWords: ["cylinder", "tank", "high"],
    scene: { groups: [], props: props("draining-tank"), caption: `A tank ${height.value} m high`, people: c.people },
    diagram: solidDiagram("cylinder", m, { height, asked: { label: "V = ?", ref: chain.asked.id } }),
  });
}

/* ---------- A tin in centimetres, in millilitres ---------- */

export type Tin = { item: string; contents: string; metal: boolean };

export const TINS: Partial<Record<WorldId, Tin>> = {
  bakery: { item: "tin", contents: "golden syrup", metal: true },
  construction: { item: "can", contents: "wood stain", metal: true },
  farm: { item: "tin", contents: "hoof oil", metal: true },
  "space-station": { item: "canister", contents: "drinking water", metal: true },
  school: { item: "tin", contents: "poster paint", metal: true },
  hospital: { item: "tub", contents: "ointment", metal: false },
  harbour: { item: "can", contents: "boat varnish", metal: true },
  "music-hall": { item: "tin", contents: "valve oil", metal: true },
  kitchen: { item: "tin", contents: "tomato soup", metal: true },
  garage: { item: "can", contents: "engine oil", metal: true },
  rainforest: { item: "flask", contents: "drinking water", metal: false },
  football: { item: "flask", contents: "sports drink", metal: false },
  market: { item: "tin", contents: "olive oil", metal: true },
  laboratory: { item: "jar", contents: "stock solution", metal: false },
  circus: { item: "tin", contents: "face paint", metal: true },
};

/** The tin-can picture for a tin or can; any other container keeps the prop that suits it. */
export const tinProp = (item: string, other: Prop["kind"]): Prop["kind"][] => (/^(tin|can)$/.test(item) ? ["tin-can"] : [other]);

export const tinPhrase = (t: Tin) => `a ${t.item} of ${t.contents}`;

const METAL_TINS = worldsOf(TINS).filter((id) => TINS[id]?.metal);

function tin({ ctx, c, w }: Kit): Draft {
  const t = entryFor(TINS, ctx.world);
  const m = measured(ctx.rng, { min: 2.5, max: 8, step: 0.5, unit: "cm", radiusLabel: "radius of the container", diameterLabel: "width of the container" });
  const height = quantity("height", "height of the container", onGrid(ctx.rng, 6, 20, 0.5), "cm");
  const mass = quantity("mass", "mass of the empty container", onGrid(ctx.rng, 40, 160, 10), "g", "distractor");
  const chain = cylinderVolume(m, height, "cm3-to-ml");
  return finish({
    story: [
      para`${introduce(c, w)} ${key("holds")} ${tinPhrase(t)} in one hand. The ${t.item} is a cylinder: it ${sizeRuns(m)} and is ${given(height)} tall inside.`,
      para`Empty, the ${t.item} weighs ${given(mass)}, and ${c.friend.run} wonders how much of the ${t.contents} fits in when it is full to the brim.`,
    ],
    question: para`How many ${askedRun("millilitres")} of ${t.contents} fit in the ${t.item}?`,
    quantities: [m.q, height, mass, ...chain.between, chain.asked],
    asked: chain.asked,
    equations: chain.equations,
    relations: cylinderRelation("volume"),
    steps: chain.steps,
    idea: "A cylinder's volume is the area of its circular end times its height, and one cubic centimetre is one millilitre.",
    hints: ["Start with the flat end: it is a circle.", "Multiply the area of the end by the height.", "A cubic centimetre holds exactly one millilitre."],
    mistakes: chain.slips,
    keyWords: ["cylinder", "tall", "holds"],
    scene: { groups: [], props: props(...tinProp(t.item, "measuring-jug")), caption: `A ${t.item} ${height.value} cm tall`, people: c.people },
    diagram: solidDiagram("cylinder", m, { height, asked: { label: "V = ?", ref: chain.asked.id } }),
  });
}

/* ---------- A barrel in centimetres, in litres ---------- */

type Barrel = { name: string; contents: string; radius: [number, number]; height: [number, number] };

const BIG: Pick<Barrel, "radius" | "height"> = { radius: [20, 40], height: [50, 100] };
const SMALL: Pick<Barrel, "radius" | "height"> = { radius: [15, 25], height: [20, 40] };

const BARRELS: Partial<Record<WorldId, Barrel>> = {
  farm: { name: "rain barrel", contents: "rainwater", ...BIG },
  garage: { name: "oil drum", contents: "oil", ...BIG },
  rainforest: { name: "water butt", contents: "water", ...BIG },
  school: { name: "water butt", contents: "water", ...BIG },
  construction: { name: "mixing drum", contents: "cement slurry", ...BIG },
  harbour: { name: "fuel drum", contents: "diesel", ...BIG },
  market: { name: "pickle barrel", contents: "brine", ...BIG },
  kitchen: { name: "stock pot", contents: "stock", ...SMALL },
  bakery: { name: "dough tub", contents: "dough", ...SMALL },
  football: { name: "drinks cooler", contents: "water", ...SMALL },
  hospital: { name: "sterilising drum", contents: "cleaning fluid", ...SMALL },
  laboratory: { name: "storage drum", contents: "solvent", ...SMALL },
  "space-station": { name: "water drum", contents: "water", ...SMALL },
  circus: { name: "water barrel", contents: "water", ...BIG },
};

function barrelSize(kit: Kit, b: Barrel) {
  const m = measured(kit.ctx.rng, { min: b.radius[0], max: b.radius[1], step: 1, unit: "cm", radiusLabel: "radius of the barrel", diameterLabel: "width of the barrel" });
  const height = quantity("height", "height of the barrel", onGrid(kit.ctx.rng, b.height[0], b.height[1], 5), "cm");
  return { m, height };
}

function barrel(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const b = entryFor(BARRELS, ctx.world);
  const { m, height } = barrelSize(kit, b);
  const mass = quantity("mass", "mass of the empty barrel", onGrid(ctx.rng, 4, 20, 1), "kg", "distractor");
  const chain = cylinderVolume(m, height, "cm3-to-litres");
  return finish({
    story: [
      para`The ${b.name} ${w.at} is a cylinder: it ${sizeRuns(m)} and is ${given(height)} tall inside.`,
      para`${c.local.name} fills it to the brim with ${b.contents}. Empty, it weighs ${given(mass)}.`,
    ],
    question: para`How many ${askedRun("litres")} of ${b.contents} does the ${b.name} hold?`,
    quantities: [m.q, height, mass, ...chain.between, chain.asked],
    asked: chain.asked,
    equations: chain.equations,
    relations: cylinderRelation("volume"),
    steps: chain.steps,
    idea: "A cylinder's volume is the area of its circular end times its height; centimetres give cubic centimetres, and 1000 of those make a litre.",
    hints: ["Find the area of the circular end first.", "Multiply by the height to get the volume in cubic centimetres.", "A litre is 1000 cubic centimetres."],
    mistakes: chain.slips,
    keyWords: ["cylinder", "tall", "brim"],
    scene: { groups: [], props: props("measuring-jug"), caption: `A ${b.name} holding litres`, people: c.people },
    diagram: solidDiagram("cylinder", m, { height, asked: { label: "V = ?", ref: chain.asked.id } }),
  });
}

/* ---------- The height from the litres ---------- */

function depth(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const b = entryFor(BARRELS, ctx.world);
  const { m, height } = barrelSize(kit, b);
  const area = Math.PI * m.radius ** 2;
  const target = onGrid(ctx.rng, 10, Math.floor(height.value * 0.8 / 5) * 5, 5);
  const poured = quantity("poured", `${b.contents} poured in`, Math.max(5, Math.round((area * target) / 1000)), "l");
  const base = quantity("base", "area of the circular bottom", area, "cm2", "between");
  const volume = quantity("volume", "volume poured in, in cubic centimetres", poured.value * 1000, "cm3", "between");
  const level = quantity("level", "depth of the liquid", volume.value / area, "cm", "asked");
  const r = radiusText(m);
  const volumeWork = `${num(poured.value)} × 1000`;
  const baseWork = `π × ${r}^2`;
  const printedBase = carried(baseWork);
  const printedVolume = carried(volumeWork);
  return finish({
    story: [
      para`The ${b.name} ${w.at} is a cylinder that ${sizeRuns(m)}. It stands ${given(height)} tall.`,
      para`${c.local.name} pours ${given(poured, litresText(poured))} of ${b.contents} into the empty ${b.name} and lets it settle flat.`,
    ],
    question: para`How ${askedRun("deep")} is the ${b.contents} now, in centimetres?`,
    quantities: [m.q, height, poured, base, volume, level],
    asked: level,
    equations: [
      equation("volume in cm³ = litres × 1000", ["volume", "poured"], (v) => v.volume - v.poured * 1000),
      equation("area of the bottom = π × radius²", ["base", m.q.id], (v) => v.base - Math.PI * radiusIn(m, v) ** 2),
      equation("volume = area of the bottom × depth", ["volume", "base", "level"], (v) => v.volume - v.base * v.level),
    ],
    relations: relations("depth = volume ÷ area of the bottom", ["depth = volume × area of the bottom", "That would make a wider barrel hold the liquid deeper. Wider means shallower."], ["depth = volume ÷ (2 × π × radius × height)", "That divides by a curved surface, an area of the wrong part of the barrel."]),
    steps: [
      worked("The volume is in litres. A litre is 1000 cubic centimetres, so multiply by 1000.", volumeWork, volume.value, "cm3", "volume", { wrong: wrongs([`${num(poured.value)} ÷ 1000`, "A litre is bigger than a cubic centimetre, so there are more of them."]) }),
      worked(`The liquid fills a cylinder as wide as the barrel, so find the area of the circular bottom.${halveNote(m)}`, baseWork, area, "cm2", "base", {
        show: "A = πr²",
        wrong: wrongs(m.kind === "diameter" && [`π × ${acrossText(m)}^2`, DIAMETER_AS_RADIUS], [`π × ${r}`, "That forgets to square the radius."]),
      }),
      worked("Volume is area times depth, so the depth is the volume divided by the area.", `${num(printedVolume)} ÷ ${num(printedBase)}`, level.value, "cm", "level", {
        show: "V = Ah, so h = V ÷ A",
        wrong: [[`${num(printedVolume)} × ${num(printedBase)}`, "Multiplying gives a huge number. The depth is how many times the bottom's area fits into the volume."]],
      }),
    ],
    idea: "The liquid is itself a cylinder, so its depth is its volume divided by the area of the circular bottom.",
    hints: ["Turn the litres into cubic centimetres.", "Find the area of the circular bottom of the barrel.", "Volume = area × depth, so divide to find the depth."],
    mistakes: mistakesFor(level.value, [
      mistake(level.value / 1000, "That uses the litres as if they were cubic centimetres. Multiply by 1000 first.", 0),
      ...acrossSlip(m, (across) => volume.value / (Math.PI * across ** 2), "That uses the distance across as the radius, so the bottom looks four times too big and the liquid too shallow.", 1),
      mistake(volume.value / (Math.PI * m.radius), "That divides by πr instead of πr². The bottom's area has the radius squared.", 1),
    ]),
    keyWords: ["pours", "cylinder", "settle"],
    scene: { groups: [], props: props("measuring-jug"), caption: `${poured.value} litres poured in`, people: c.people },
    diagram: solidDiagram("cylinder", m, { height, level: { share: Math.min(level.value / height.value, 0.95), label: "depth = ?", ref: level.id }, note: { label: litresText(poured), ref: poured.id } }),
  });
}

/* ---------- The label round a tin ---------- */

function label({ ctx, c, w }: Kit): Draft {
  const t = entryFor(TINS, ctx.world);
  const m = measured(ctx.rng, { min: 3, max: 8, step: 0.5, unit: "cm", radiusLabel: "radius of the container", diameterLabel: "width of the container" });
  const height = quantity("height", "height of the container", onGrid(ctx.rng, 6, 20, 0.5), "cm");
  const mass = quantity("mass", "mass of the full container", onGrid(ctx.rng, 250, 900, 10), "g", "distractor");
  const round = quantity("round", "distance once round the tin", m.kind === "radius" ? 2 * Math.PI * m.radius : Math.PI * m.q.value, "cm", "between");
  const surface = quantity("surface", "area of the label", round.value * height.value, "cm2", "asked");
  const roundWork = m.kind === "radius" ? `2 × π × ${num(m.q.value)}` : `π × ${num(m.q.value)}`;
  const printedRound = carried(roundWork);
  return finish({
    story: [
      para`${introduce(c, w)} is printing a label for ${tinPhrase(t)}. The ${t.item} is a cylinder: it ${sizeRuns(m)} and is ${given(height)} tall.`,
      para`The label wraps once round the side, from the bottom edge to the top edge, with no overlap and nothing on the lid. The full ${t.item} weighs ${given(mass)}.`,
    ],
    question: para`What ${askedRun("area")} of paper does the label need, in square centimetres?`,
    quantities: [m.q, height, mass, round, surface],
    asked: surface,
    equations: [
      m.kind === "radius" ? equation("distance round = 2 × π × radius", ["round", m.q.id], (v) => v.round - 2 * Math.PI * v[m.q.id]) : equation("distance round = π × distance across", ["round", m.q.id], (v) => v.round - Math.PI * v[m.q.id]),
      equation("area of the label = distance round × height", ["surface", "round", height.id], (v) => v.surface - v.round * v[height.id]),
    ],
    relations: relations("curved surface = distance round × height", ["curved surface = π × radius² × height", "That is a volume. The label covers the side only, so it is the distance round times the height."], ["curved surface = π × radius²", "That is the area of the lid, which the label does not cover."]),
    steps: [
      worked(
        m.kind === "radius" ? `Peel the label off and it lies flat as a rectangle. One side is the distance round the ${t.item}, which is the circumference.` : `Peel the label off and it lies flat as a rectangle. One side is the distance round the ${t.item}, which is π times the distance across.`,
        roundWork,
        round.value,
        "cm",
        "round",
        { show: m.kind === "radius" ? "C = 2πr" : "C = πd", wrong: wrongs(m.kind === "diameter" && [`2 × π × ${num(m.q.value)}`, "That puts the distance across where the radius belongs, which doubles the way round."], [`π × ${num(m.radius)}^2`, "That is the area of a circle, not the distance round it."]) },
      ),
      worked(`The other side of the rectangle is the height of the ${t.item}, so multiply.`, `${num(printedRound)} × ${num(height.value)}`, surface.value, "cm2", "surface", {
        show: "S = 2πr × h",
        wrong: [[`${num(printedRound)} + ${num(height.value)}`, "Adding two lengths gives a length. An area needs them multiplied."]],
      }),
    ],
    idea: "The curved side of a cylinder unrolls into a rectangle: one side is the distance round, the other the height.",
    hints: ["Imagine peeling the label off and laying it flat. What shape is it?", "One side of that shape is the distance once round the container.", "Multiply the two sides of the rectangle."],
    mistakes: mistakesFor(surface.value, [
      ...acrossSlip(m, (across) => 2 * Math.PI * across * height.value, "That uses the distance across as the radius, which doubles the distance round.", 0),
      mistake(Math.PI * m.radius * height.value, "That is π × r × h, which is only half the label: the distance round is 2πr.", 0),
      mistake(2 * Math.PI * m.radius * height.value + 2 * Math.PI * m.radius ** 2, "That covers the lid and the base as well. The label wraps round the side only.", 1),
      mistake(Math.PI * m.radius ** 2 * height.value, "That is the volume, π r² h. The label is a surface.", 1),
    ]),
    keyWords: ["label", "cylinder", "wraps"],
    scene: { groups: [], props: props(...tinProp(t.item, "tape-measure")), caption: `A label ${height.value} cm tall`, people: c.people },
    diagram: solidDiagram("cylinder", m, { height, asked: { label: "label = ?", ref: surface.id } }),
  });
}

/* ---------- Paint for a silo ---------- */

export type Silo = { name: string; holds: string };

export const SILOS: Partial<Record<WorldId, Silo>> = {
  farm: { name: "grain silo", holds: "grain" },
  bakery: { name: "flour silo", holds: "flour" },
  construction: { name: "cement silo", holds: "cement" },
  harbour: { name: "sugar silo", holds: "sugar" },
  garage: { name: "salt silo for the winter roads", holds: "salt" },
  rainforest: { name: "cocoa silo", holds: "cocoa beans" },
};

function silo({ ctx, c, w }: Kit): Draft {
  const s = entryFor(SILOS, ctx.world);
  const m = measured(ctx.rng, { min: 1.5, max: 4, step: 0.5, unit: "m", radiusLabel: "radius of the silo", diameterLabel: "width of the silo" });
  const height = quantity("height", "height of the silo's wall", onGrid(ctx.rng, 5, 14, 0.5), "m");
  const load = quantity("load", "mass of the stored goods", onGrid(ctx.rng, 20000, 80000, 5000), "kg", "distractor");
  const r = radiusText(m);
  const roof = quantity("roof", "area of the flat roof", Math.PI * m.radius ** 2, "m2", "between");
  const wall = quantity("wall", "area of the curved wall", 2 * Math.PI * m.radius * height.value, "m2", "between");
  const total = quantity("total", "area to paint", roof.value + wall.value, "m2", "asked");
  const roofWork = `π × ${r}^2`;
  const wallWork = `2 × π × ${r} × ${num(height.value)}`;
  const [printedRoof, printedWall] = [carried(roofWork), carried(wallWork)];
  return finish({
    story: [
      para`The ${s.name} ${w.at} is an upright cylinder with a flat roof. It ${sizeRuns(m)} and its wall is ${given(height)} high.`,
      para`${c.local.name} will paint the wall all the way round and the flat roof, but not the ground it stands on. The silo holds ${given(load)} of ${s.holds} when full.`,
    ],
    question: para`What ${askedRun("area")} must be painted, in square metres?`,
    quantities: [m.q, height, load, roof, wall, total],
    asked: total,
    equations: [
      equation("roof = π × radius²", ["roof", m.q.id], (v) => v.roof - Math.PI * radiusIn(m, v) ** 2),
      equation("wall = 2 × π × radius × height", ["wall", m.q.id, height.id], (v) => v.wall - 2 * Math.PI * radiusIn(m, v) * v[height.id]),
      equation("area to paint = roof + wall", ["total", "roof", "wall"], (v) => v.total - v.roof - v.wall),
    ],
    relations: relations("area = π × radius² + 2 × π × radius × height", ["area = 2 × π × radius² + 2 × π × radius × height", "That counts a second circle for the bottom, but the silo stands on the ground."], ["area = π × radius² × height", "That is the volume. Paint covers surfaces, so each part is an area."]),
    steps: [
      worked(`The flat roof is a circle.${halveNote(m)}`, roofWork, roof.value, "m2", "roof", { show: "A = πr²", wrong: wrongs(m.kind === "diameter" && [`π × ${acrossText(m)}^2`, DIAMETER_AS_RADIUS]) }),
      worked("The wall unrolls into a rectangle: the distance round the silo times its height.", wallWork, wall.value, "m2", "wall", {
        show: "A = 2πr × h",
        wrong: wrongs(m.kind === "diameter" && [`2 × π × ${acrossText(m)} × ${num(height.value)}`, DIAMETER_AS_RADIUS], [`π × ${r} × ${num(height.value)}`, "That is only half the distance round, so only half the wall."]),
      }),
      worked("Add the roof and the wall.", `${num(printedRoof)} + ${num(printedWall)}`, total.value, "m2", "total", { wrong: [[`${num(printedWall)} − ${num(printedRoof)}`, "Both parts get paint, so they are added."]] }),
    ],
    idea: "Add up the parts of the surface that are painted: the circle on top and the curved wall, which unrolls into a rectangle.",
    hints: ["Which parts of the silo get paint?", "The roof is a circle. The wall unrolls into a rectangle.", "Add the two areas."],
    mistakes: mistakesFor(total.value, [
      ...acrossSlip(m, (across) => Math.PI * across ** 2 + 2 * Math.PI * across * height.value, "That uses the distance across as the radius throughout.", 0),
      mistake(wall.value, "That is the wall alone. The roof gets paint too.", 2),
      mistake(2 * roof.value + wall.value, "That paints the bottom circle as well, but the silo stands on it.", 2),
      mistake(roof.value + wall.value / 2, "That uses π × r × h for the wall, which is half the distance round times the height.", 1),
    ]),
    keyWords: ["silo", "paint", "roof"],
    scene: { groups: [], props: props("silo"), caption: `A silo ${height.value} m high`, people: c.people },
    diagram: solidDiagram("cylinder", m, { height, asked: { label: "paint = ?", ref: total.id } }),
  });
}

/* ---------- Sheet metal for a closed tin ---------- */

function closedTin({ ctx, c }: Kit): Draft {
  const t = entryFor(TINS, ctx.world);
  const m = measured(ctx.rng, { min: 3, max: 8, step: 0.5, unit: "cm", radiusLabel: "radius of the container", diameterLabel: "width of the container" });
  const height = quantity("height", "height of the container", onGrid(ctx.rng, 5, 16, 0.5), "cm");
  const mass = quantity("mass", "mass of the empty container", onGrid(ctx.rng, 30, 150, 10), "g", "distractor");
  const r = radiusText(m);
  const end = quantity("end", "area of one end", Math.PI * m.radius ** 2, "cm2", "between");
  const side = quantity("side", "area of the curved side", 2 * Math.PI * m.radius * height.value, "cm2", "between");
  const total = quantity("total", "area of sheet metal", 2 * end.value + side.value, "cm2", "asked");
  const endWork = `π × ${r}^2`;
  const sideWork = `2 × π × ${r} × ${num(height.value)}`;
  const [printedEnd, printedSide] = [carried(endWork), carried(sideWork)];
  return finish({
    story: [
      para`${c.local.name} is making a ${t.item} for ${t.contents} out of thin sheet metal, with a lid and a base. The ${t.item} is a cylinder: it ${sizeRuns(m)} and is ${given(height)} tall.`,
      para`The finished, empty ${t.item} weighs ${given(mass)}. Ignore any overlap at the seams.`,
    ],
    question: para`What ${askedRun("area")} of sheet metal makes the whole ${t.item}, in square centimetres?`,
    quantities: [m.q, height, mass, end, side, total],
    asked: total,
    equations: [
      equation("area of one end = π × radius²", ["end", m.q.id], (v) => v.end - Math.PI * radiusIn(m, v) ** 2),
      equation("curved side = 2 × π × radius × height", ["side", m.q.id, height.id], (v) => v.side - 2 * Math.PI * radiusIn(m, v) * v[height.id]),
      equation("sheet metal = 2 × one end + curved side", ["total", "end", "side"], (v) => v.total - 2 * v.end - v.side),
    ],
    relations: relations("sheet metal = 2 × π × radius² + 2 × π × radius × height", ["sheet metal = π × radius² + 2 × π × radius × height", "A closed tin has two ends, a lid and a base."], ["sheet metal = 2 × π × radius² × height", "That mixes the ends and the side into one product. Each part is its own area, then added."]),
    steps: [
      worked(`Each end is a circle.${halveNote(m)}`, endWork, end.value, "cm2", "end", { show: "A = πr²", wrong: wrongs(m.kind === "diameter" && [`π × ${acrossText(m)}^2`, DIAMETER_AS_RADIUS]) }),
      worked("The curved side unrolls into a rectangle: the distance round times the height.", sideWork, side.value, "cm2", "side", {
        show: "A = 2πr × h",
        wrong: wrongs(m.kind === "diameter" && [`2 × π × ${acrossText(m)} × ${num(height.value)}`, DIAMETER_AS_RADIUS], [`π × ${r} × ${num(height.value)}`, "That is only half the distance round, so only half the side."]),
      }),
      worked("There are two ends, a lid and a base, and one side.", `2 × ${num(printedEnd)} + ${num(printedSide)}`, total.value, "cm2", "total", { wrong: [[`${num(printedEnd)} + ${num(printedSide)}`, "That counts only one end."]] }),
    ],
    idea: "A closed cylinder has three parts to its surface: two circles and a curved side that unrolls into a rectangle.",
    hints: ["List the pieces of metal: how many circles, and what else?", "The side unrolls into a rectangle as long as the distance round the tin.", "Add the two ends and the side."],
    mistakes: mistakesFor(total.value, [
      ...acrossSlip(m, (across) => 2 * Math.PI * across ** 2 + 2 * Math.PI * across * height.value, "That uses the distance across as the radius throughout.", 0),
      mistake(end.value + side.value, "That has only one end. The tin has a lid and a base.", 2),
      mistake(2 * end.value, "That is the two ends alone, with no side.", 2),
      mistake(Math.PI * m.radius ** 2 * height.value, "That is the volume, not the area of the metal.", 1),
    ]),
    keyWords: ["sheet metal", "lid", "base"],
    scene: { groups: [], props: props(...tinProp(t.item, "tape-measure")), caption: `A ${t.item} ${height.value} cm tall`, people: c.people },
    diagram: solidDiagram("cylinder", m, { height, asked: { label: "metal = ?", ref: total.id } }),
  });
}

/* ---------- The generator ---------- */

type CylinderFrame = "tank" | "tin" | "barrel" | "depth" | "label" | "silo" | "closed";

const BUILDERS: Record<CylinderFrame, (kit: Kit) => Draft> = { tank, tin, barrel, depth, label, silo, closed: closedTin };

const cylinders: Generator = {
  id: "high.solids.cylinders",
  level: "high",
  topic: TOPIC,
  title: "Cylinders",
  frames: Object.keys(BUILDERS),
  frameWorlds: { tank: worldsOf(TANKS), tin: worldsOf(TINS), barrel: worldsOf(BARRELS), depth: worldsOf(BARRELS), label: worldsOf(TINS), silo: worldsOf(SILOS), closed: METAL_TINS },
  make: (ctx, frame) => BUILDERS[frame as CylinderFrame](kitFor(ctx)),
};

export const CYLINDERS: Generator[] = [cylinders];
