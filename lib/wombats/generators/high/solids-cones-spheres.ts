import { asked, between, equation, given, mistake, para, quantity, relations } from "../../author";
import { shown } from "../../numbers";
import type { Draft, Generator, Prop, Quantity } from "../../types";
import type { UnitId } from "../../units";
import type { WorldId } from "../../worlds";
import {
  acrossSlip, acrossText, carried, DIAMETER_AS_RADIUS, finish, halveNote, introduce, kitFor, measured, mistakesFor, num, onGrid, props, radiusIn, radiusText, sizeRuns, solidDiagram, worked, wrongs,
  type Kit,
} from "./solids-kit";
import { entryFor } from "./solids-cylinders";

/*
 * Cones and spheres: the slant height and curved surface of a cone, a
 * cone's volume, a ball's surface and volume, a hemispherical dome and bowl,
 * and the radius of a sphere that holds a given number of litres. The cone's
 * vertical height and its slant are kept apart on purpose: Pythagoras joins
 * them, and mixing them up is the cone's classic slip.
 */

const TOPIC = "solids";

type Range = [min: number, max: number, step: number];
type Mass = { range: Range; unit: UnitId };

const worldsWhere = <T>(table: Partial<Record<WorldId, T>>, test: (entry: T) => boolean = () => true) => (Object.keys(table) as WorldId[]).filter((id) => test(table[id] as T));

const [GRAMS, KILOS] = [(min: number, max: number, step: number): Mass => ({ range: [min, max, step], unit: "g" }), (min: number, max: number, step: number): Mass => ({ range: [min, max, step], unit: "kg" })];

const massOf = (kit: Kit, spec: Mass, label: string) => quantity("mass", label, onGrid(kit.ctx.rng, ...spec.range), spec.unit, "distractor");

const askedRun = (text: string) => asked(text);

const withArticle = (noun: string) => `${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}`;

const litresText = (q: Quantity) => `${shown(q.value)} ${q.value === 1 ? "litre" : "litres"}`;

/* ---------- Cones ---------- */

type Cone = { item: string; covering: string; holds?: string; radius: Range; height: Range; mass: Mass };

const CONES: Partial<Record<WorldId, Cone>> = {
  bakery: { item: "paper piping cone", covering: "baking paper", holds: "icing", radius: [2.5, 4, 0.5], height: [12, 20, 0.5], mass: GRAMS(4, 12, 1) },
  construction: { item: "traffic cone", covering: "reflective paint", radius: [10, 18, 1], height: [40, 70, 5], mass: KILOS(2, 5, 0.5) },
  farm: { item: "feed funnel", covering: "sheet metal", holds: "grain", radius: [6, 12, 1], height: [10, 20, 1], mass: GRAMS(150, 400, 10) },
  "space-station": { item: "nose cone of a test rocket", covering: "heat-shield coating", radius: [8, 15, 1], height: [30, 60, 5], mass: KILOS(1, 6, 0.5) },
  school: { item: "paper party hat", covering: "coloured card", radius: [6, 10, 0.5], height: [14, 22, 1], mass: GRAMS(20, 60, 5) },
  hospital: { item: "paper cup from the water cooler", covering: "waxed paper", holds: "water", radius: [3, 4.5, 0.5], height: [7, 11, 0.5], mass: GRAMS(3, 8, 1) },
  harbour: { item: "cone-shaped marker buoy", covering: "orange paint", radius: [15, 30, 1], height: [40, 80, 5], mass: KILOS(6, 20, 1) },
  "music-hall": { item: "paper megaphone", covering: "painted paper", radius: [8, 14, 1], height: [20, 35, 1], mass: GRAMS(40, 120, 5) },
  kitchen: { item: "ice-cream cone", covering: "wafer", holds: "ice cream", radius: [2.5, 3.5, 0.5], height: [9, 14, 0.5], mass: GRAMS(8, 20, 1) },
  garage: { item: "oil funnel", covering: "sheet metal", holds: "oil", radius: [4, 8, 0.5], height: [7, 12, 0.5], mass: GRAMS(80, 250, 10) },
  rainforest: { item: "rolled-leaf cup", covering: "palm leaf", holds: "water", radius: [3, 5, 0.5], height: [8, 13, 0.5], mass: GRAMS(5, 15, 1) },
  football: { item: "training cone", covering: "plastic", radius: [8, 14, 1], height: [25, 40, 1], mass: GRAMS(150, 500, 10) },
  market: { item: "paper cone of roasted nuts", covering: "paper", holds: "roasted nuts", radius: [3.5, 5, 0.5], height: [12, 17, 0.5], mass: GRAMS(5, 15, 1) },
  laboratory: { item: "glass funnel", covering: "glass", holds: "solution", radius: [4, 7, 0.5], height: [8, 14, 0.5], mass: GRAMS(60, 200, 10) },
  circus: { item: "cone of popcorn", covering: "striped card", holds: "popcorn", radius: [5, 6.5, 0.5], height: [13, 19, 0.5], mass: GRAMS(20, 60, 5) },
};

const HOLDING_CONES = worldsWhere(CONES, (cone) => Boolean(cone.holds));

/** A cone from a world whose cone holds something, with what it holds. */
function holdingCone(world: WorldId): Cone & { holds: string } {
  const cone = entryFor(CONES, world);
  if (!cone.holds) throw new Error(`The cone in ${world} holds nothing`);
  return { ...cone, holds: cone.holds };
}

function coneSize(kit: Kit, cone: Cone) {
  const m = measured(kit.ctx.rng, { min: cone.radius[0], max: cone.radius[1], step: cone.radius[2], unit: "cm", radiusLabel: "radius of the cone's base", diameterLabel: "width of the cone's base" });
  const height = quantity("height", "height of the cone", onGrid(kit.ctx.rng, ...cone.height), "cm");
  return { m, height };
}

/** The slant height as the story states it: a length to the nearest millimetre. */
const slantOf = (radius: number, height: number) => Math.round(Math.hypot(radius, height) * 10) / 10;

const coneRelation = (right: string, ...wrong: [string, string][]) => relations(right, ...wrong);

function coneSurface(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const cone = entryFor(CONES, ctx.world);
  const { m, height } = coneSize(kit, cone);
  const mass = massOf(kit, cone.mass, `mass of the ${cone.item}`);
  const r = radiusText(m);
  const slant = quantity("slant", "slant height of the cone", Math.hypot(m.radius, height.value), "cm", "between");
  const surface = quantity("surface", "area of the curved surface", Math.PI * m.radius * slant.value, "cm2", "asked");
  const slantWork = `√(${r}^2 + ${num(height.value)}^2)`;
  const printedSlant = carried(slantWork);
  return finish({
    story: [
      para`${introduce(c, w)} is covering ${withArticle(cone.item)} with ${cone.covering}. The shape is a cone. The base ${sizeRuns(m)} and the tip is ${given(height)} straight above the middle of the base.`,
      para`The ${cone.covering} goes over the curved side only, never the base. The ${cone.item} itself weighs ${given(mass)}.`,
    ],
    question: para`What ${askedRun("area")} of ${cone.covering} covers the curved side, in square centimetres?`,
    quantities: [m.q, height, mass, slant, surface],
    asked: surface,
    equations: [
      equation("slant² = radius² + height²", ["slant", m.q.id, height.id], (v) => v.slant ** 2 - radiusIn(m, v) ** 2 - v[height.id] ** 2),
      equation("curved surface = π × radius × slant", ["surface", m.q.id, "slant"], (v) => v.surface - Math.PI * radiusIn(m, v) * v.slant),
    ],
    relations: coneRelation("curved surface = π × radius × slant height", ["curved surface = π × radius × vertical height", "The curved side leans, so it is longer than the height. It needs the slant height."], ["curved surface = π × radius² × slant height ÷ 3", "That mixes in the ⅓ from the volume. The curved surface has no ⅓."]),
    steps: [
      worked(`The curved side is measured along the slope, from the rim to the tip. The radius, the height and the slant make a right-angled triangle, so Pythagoras gives the slant.${halveNote(m)}`, slantWork, slant.value, "cm", "slant", {
        show: "l² = r² + h²",
        wrong: wrongs(m.kind === "diameter" && [`√(${acrossText(m)}^2 + ${num(height.value)}^2)`, DIAMETER_AS_RADIUS], [`${r} + ${num(height.value)}`, "Lengths in a right-angled triangle don't add: the slant is the hypotenuse."], [`√(${num(height.value)}^2 − ${r}^2)`, "That subtracts, which finds a shorter side. The slant is the longest side, so squares are added."]),
      }),
      worked("The curved surface of a cone is π times the radius times the slant height.", `π × ${r} × ${num(printedSlant)}`, surface.value, "cm2", "surface", {
        show: "S = πrl",
        wrong: wrongs([`π × ${r} × ${num(height.value)}`, "That uses the vertical height where the slant belongs."], m.kind === "diameter" && [`π × ${acrossText(m)} × ${num(printedSlant)}`, DIAMETER_AS_RADIUS], [`π × ${r}^2 × ${num(printedSlant)} ÷ 3`, "That is a volume. The curved surface is πrl."]),
      }),
    ],
    idea: "The curved surface of a cone is πrl, where l is the slant height, found from the radius and the vertical height by Pythagoras.",
    hints: ["The covering follows the sloping side. How long is that slope?", "Find the slant height with Pythagoras, using the radius and the vertical height.", "The curved surface is π × radius × slant height."],
    mistakes: mistakesFor(surface.value, [
      mistake(Math.PI * m.radius * height.value, "That uses the vertical height instead of the slant height. The covering follows the slope, which is longer.", 1),
      mistake(Math.PI * m.radius * slant.value + Math.PI * m.radius ** 2, "That covers the base as well. The question asks for the curved side only.", 1),
      ...acrossSlip(m, (across) => Math.PI * across * Math.hypot(across, height.value), "That uses the distance across as the radius all through.", 0),
      mistake((Math.PI * m.radius * slant.value) / 3, "That has a ⅓, which belongs to the volume of a cone but not to its curved surface.", 1),
      mistake(2 * Math.PI * m.radius * slant.value, "That is 2πrl. The cone's curved surface is πrl: half of a cylinder's with the same slant.", 1),
    ]),
    keyWords: ["cone", "curved side", "covering"],
    scene: { groups: [], props: props("cone-tank"), caption: `A cone ${height.value} cm high`, people: c.people },
    diagram: solidDiagram("cone", m, { height, slant: { label: "slant", ref: "slant" }, asked: { label: "area = ?", ref: surface.id } }),
  });
}

function coneVolume(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const cone = holdingCone(ctx.world);
  const { m, height } = coneSize(kit, cone);
  const slant = quantity("slant", "slant height of the cone", slantOf(m.radius, height.value), "cm", "distractor");
  const base = quantity("base", "area of the circular base", Math.PI * m.radius ** 2, "cm2", "between");
  const volume = quantity("volume", "volume of the cone", (base.value * height.value) / 3, "ml", "asked");
  const r = radiusText(m);
  const baseWork = `π × ${r}^2`;
  const printedBase = carried(baseWork);
  return finish({
    story: [
      para`${introduce(c, w)} fills ${withArticle(cone.item)} with ${cone.holds}. The shape is a cone. The open end ${sizeRuns(m)} and the cone is ${given(height)} deep, measured straight down from the middle of the top to the tip.`,
      para`Along the sloping inside it measures ${given(slant)} from the rim to the tip.`,
    ],
    question: para`How many ${askedRun("millilitres")} of ${cone.holds} fill the ${cone.item} to the brim?`,
    quantities: [m.q, height, slant, base, volume],
    asked: volume,
    equations: [
      equation("area of the base = π × radius²", ["base", m.q.id], (v) => v.base - Math.PI * radiusIn(m, v) ** 2),
      equation("volume = ⅓ × area of the base × height", ["volume", "base", height.id], (v) => v.volume * 3 - v.base * v[height.id]),
    ],
    relations: coneRelation("volume = ⅓ × area of the base × height", ["volume = area of the base × height", "That is a cylinder's volume. A cone is a third of the cylinder with the same base and height."], ["volume = ⅓ × area of the base × slant height", "The volume needs the vertical height, straight down, not the sloping side."]),
    steps: [
      worked(`The open end of the cone is a circle.${halveNote(m)}`, baseWork, base.value, "cm2", "base", { show: "A = πr²", wrong: wrongs(m.kind === "diameter" && [`π × ${acrossText(m)}^2`, DIAMETER_AS_RADIUS], [`π × ${r}`, "That forgets to square the radius."]) }),
      worked("A cone holds a third of the cylinder with the same base and height. One cubic centimetre is one millilitre.", `${num(printedBase)} × ${num(height.value)} ÷ 3`, volume.value, "ml", "volume", {
        show: "V = ⅓Ah",
        wrong: wrongs([`${num(printedBase)} × ${num(height.value)}`, "That forgets the ⅓: it is the volume of a cylinder."], [`${num(printedBase)} × ${num(slant.value)} ÷ 3`, "That uses the slant height. The volume needs the vertical height."]),
      }),
    ],
    idea: "A cone holds one third of the cylinder with the same base and height. The height is the vertical one, not the slant.",
    hints: ["Which of the lengths in the story is the vertical height?", "Find the area of the circular end, then multiply by that height.", "A cone holds only a third of what the cylinder with the same base and height would."],
    mistakes: mistakesFor(volume.value, [
      mistake((base.value * slant.value) / 3, "That uses the slant height instead of the vertical height.", 1),
      mistake(base.value * height.value, "That forgets the ⅓, so it is the volume of a cylinder.", 1),
      ...acrossSlip(m, (across) => (Math.PI * across ** 2 * height.value) / 3, "That uses the distance across as the radius, so the base is four times too big.", 0),
      mistake((base.value * height.value) / 2, "That halves where it should take a third.", 1),
    ]),
    keyWords: ["cone", "deep", "sloping"],
    scene: { groups: [], props: props("cone-tank"), caption: `A cone ${height.value} cm deep`, people: c.people },
    diagram: solidDiagram("cone", m, { height, slant, inverted: true, asked: { label: "V = ?", ref: volume.id } }),
  });
}

function coneFromSlant(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const cone = holdingCone(ctx.world);
  const { m, height: tall } = coneSize(kit, cone);
  const slant = quantity("slant", "slant height of the cone", Math.max(slantOf(m.radius, tall.value), Math.ceil(m.radius * 1.3 * 10) / 10), "cm");
  const mass = massOf(kit, cone.mass, `mass of the ${cone.item}`);
  const height = quantity("height", "vertical height of the cone", Math.sqrt(slant.value ** 2 - m.radius ** 2), "cm", "between");
  const volume = quantity("volume", "volume of the cone", (Math.PI * m.radius ** 2 * height.value) / 3, "ml", "asked");
  const r = radiusText(m);
  const heightWork = `√(${num(slant.value)}^2 − ${r}^2)`;
  const printedHeight = carried(heightWork);
  const volumeWork = `π × ${r}^2 × ${num(printedHeight)} ÷ 3`;
  return finish({
    story: [
      para`${introduce(c, w)} measures ${withArticle(cone.item)} that is full of ${cone.holds}. The shape is a cone. The open end ${sizeRuns(m)}, and from the rim down the slope to the tip it measures ${given(slant)}.`,
      para`The ${cone.item} itself weighs ${given(mass)}.`,
    ],
    question: para`How many ${askedRun("millilitres")} of ${cone.holds} does it hold?`,
    quantities: [m.q, slant, mass, height, volume],
    asked: volume,
    equations: [
      equation("slant² = radius² + height²", ["slant", m.q.id, "height"], (v) => v.slant ** 2 - radiusIn(m, v) ** 2 - v.height ** 2),
      equation("volume = ⅓ × π × radius² × height", ["volume", m.q.id, "height"], (v) => v.volume * 3 - Math.PI * radiusIn(m, v) ** 2 * v.height),
    ],
    relations: coneRelation("volume = ⅓ × π × radius² × √(slant² − radius²)", ["volume = ⅓ × π × radius² × slant", "The slant is the sloping side. The volume needs the vertical height, which is shorter."], ["volume = ⅓ × π × radius² × (slant − radius)", "Lengths in a right-angled triangle don't subtract like that. Use Pythagoras."]),
    steps: [
      worked(`The vertical height, the radius and the slant make a right-angled triangle with the slant as the longest side.${halveNote(m)}`, heightWork, height.value, "cm", "height", {
        show: "h² = l² − r²",
        wrong: wrongs(m.kind === "diameter" && [`√(${num(slant.value)}^2 − ${acrossText(m)}^2)`, DIAMETER_AS_RADIUS], [`${num(slant.value)} − ${r}`, "Lengths in a right-angled triangle don't subtract like that. Square them first."], [`√(${num(slant.value)}^2 + ${r}^2)`, "That adds, which makes something longer than the slant. The height is a shorter side."]),
      }),
      worked("A cone holds a third of π r² h. One cubic centimetre is one millilitre.", volumeWork, volume.value, "ml", "volume", {
        show: "V = ⅓πr²h",
        wrong: wrongs([`π × ${r}^2 × ${num(slant.value)} ÷ 3`, "That uses the slant height. The volume needs the vertical height."], [`π × ${r}^2 × ${num(printedHeight)}`, "That forgets the ⅓: it is the volume of a cylinder."]),
      }),
    ],
    idea: "The slant of a cone is the hypotenuse of a triangle with the radius and the vertical height, so the height comes from Pythagoras before the volume does.",
    hints: ["The volume needs the vertical height. Is that the length the story gives?", "Draw the right-angled triangle inside the cone and use Pythagoras to find the height.", "Then take a third of π × radius² × height."],
    mistakes: mistakesFor(volume.value, [
      mistake((Math.PI * m.radius ** 2 * slant.value) / 3, "That uses the slant as the height.", 1),
      mistake(Math.PI * m.radius ** 2 * height.value, "That forgets the ⅓.", 1),
      mistake((Math.PI * m.radius ** 2 * (slant.value - m.radius)) / 3, "That takes the height as slant minus radius. Pythagoras says √(slant² − radius²).", 0),
      mistake((Math.PI * m.radius ** 2 * Math.hypot(slant.value, m.radius)) / 3, "That adds the squares when finding the height. The slant is the longest side, so the height comes from subtracting.", 0),
      ...acrossSlip(m, (across) => (Math.PI * across ** 2 * Math.sqrt(Math.max(slant.value ** 2 - across ** 2, 0))) / 3, "That uses the distance across as the radius.", 0),
    ]),
    keyWords: ["cone", "slope", "tip"],
    scene: { groups: [], props: props("cone-tank"), caption: `A cone with a ${slant.value} cm slope`, people: c.people },
    diagram: solidDiagram("cone", m, { slant, height: { label: "height", ref: "height" }, inverted: true, asked: { label: "V = ?", ref: volume.id } }),
  });
}

/* ---------- Spheres ---------- */

type VolumeUnit = "l" | "ml" | "m3";

type Sphere = {
  a: string;
  item: string;
  unit: "cm" | "m";
  radius: Range;
  mass: Mass;
  prop: Prop["kind"];
  covering: string;
  /** What the sphere holds, and the unit its capacity is asked in, if it holds anything. */
  holds?: { contents: string; unit: VolumeUnit };
};

const SPHERES: Partial<Record<WorldId, Sphere>> = {
  football: { a: "a football", item: "football", unit: "cm", radius: [9, 12, 0.5], mass: GRAMS(350, 450, 10), prop: "launched-ball", covering: "leather", holds: { contents: "air", unit: "l" } },
  school: { a: "a school globe", item: "globe", unit: "cm", radius: [12, 30, 1], mass: GRAMS(600, 2500, 50), prop: "globe", covering: "map paper" },
  "music-hall": { a: "a mirror ball", item: "mirror ball", unit: "cm", radius: [20, 50, 5], mass: KILOS(3, 15, 1), prop: "launched-ball", covering: "mirror tiles" },
  harbour: { a: "a glass fishing buoy", item: "glass buoy", unit: "cm", radius: [8, 25, 1], mass: KILOS(1, 8, 0.5), prop: "wave-buoy", covering: "rope netting", holds: { contents: "air", unit: "l" } },
  "space-station": { a: "a spherical fuel tank", item: "tank", unit: "m", radius: [1, 3, 0.25], mass: KILOS(300, 900, 50), prop: "draining-tank", covering: "insulating foil", holds: { contents: "fuel", unit: "m3" } },
  construction: { a: "a spherical gas tank", item: "tank", unit: "m", radius: [4, 9, 0.5], mass: KILOS(40000, 90000, 5000), prop: "draining-tank", covering: "paint", holds: { contents: "gas", unit: "m3" } },
  circus: { a: "a giant balloon", item: "balloon", unit: "cm", radius: [40, 80, 5], mass: GRAMS(300, 900, 50), prop: "launched-ball", covering: "rubber", holds: { contents: "air", unit: "l" } },
  laboratory: { a: "a round-bottomed glass flask", item: "flask", unit: "cm", radius: [4, 9, 0.5], mass: GRAMS(60, 400, 10), prop: "flasks", covering: "glass", holds: { contents: "solution", unit: "ml" } },
};

const HOLDING_SPHERES = worldsWhere(SPHERES, (sphere) => Boolean(sphere.holds));

const unitWords: Record<VolumeUnit, string> = { l: "litres", ml: "millilitres", m3: "cubic metres" };

const sphereMeasure = (kit: Kit, sphere: Sphere, prefix?: string) =>
  measured(kit.ctx.rng, { prefix, min: sphere.radius[0], max: sphere.radius[1], step: sphere.radius[2], unit: sphere.unit, radiusLabel: `radius of the ${sphere.item}`, diameterLabel: `width of the ${sphere.item}` });

const areaUnitOf = (unit: "cm" | "m"): UnitId => (unit === "cm" ? "cm2" : "m2");
const cubeUnitOf = (unit: "cm" | "m"): UnitId => (unit === "cm" ? "cm3" : "m3");

const ballRelation = (right: string, ...wrong: [string, string][]) => relations(right, ...wrong);

function sphereSurface(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const sphere = entryFor(SPHERES, ctx.world);
  const m = sphereMeasure(kit, sphere);
  const mass = massOf(kit, sphere.mass, `mass of the ${sphere.item}`);
  const areaUnit = areaUnitOf(sphere.unit);
  const r = radiusText(m);
  const surface = quantity("surface", `area of the outside of the ${sphere.item}`, 4 * Math.PI * m.radius ** 2, areaUnit, "asked");
  const unitWord = sphere.unit === "cm" ? "square centimetres" : "square metres";
  return finish({
    story: [
      para`${introduce(c, w)} is looking at ${sphere.a}, a perfect sphere. It ${sizeRuns(m)}.`,
      para`The whole outside is to be covered with ${sphere.covering}, with nothing left over. The ${sphere.item} weighs ${given(mass)}.`,
    ],
    question: para`What ${askedRun("area")} of ${sphere.covering} is needed, in ${unitWord}?`,
    quantities: [m.q, mass, surface],
    asked: surface,
    equations: [equation("surface = 4 × π × radius²", ["surface", m.q.id], (v) => v.surface - 4 * Math.PI * radiusIn(m, v) ** 2)],
    relations: ballRelation("surface = 4 × π × radius²", ["surface = π × radius²", "That is the area of one flat circle through the middle. The whole outside is four times as big."], ["surface = 4 ÷ 3 × π × radius³", "That is the volume. Covering the outside needs an area."]),
    steps: [
      worked(`The surface of a sphere is four times the area of its great circle.${halveNote(m)}`, `4 × π × ${r}^2`, surface.value, areaUnit, "surface", {
        show: "S = 4πr²",
        wrong: wrongs(m.kind === "diameter" && [`4 × π × ${acrossText(m)}^2`, DIAMETER_AS_RADIUS], [`π × ${r}^2`, "That is one flat circle through the middle. A sphere's surface is four of them."], [`4 ÷ 3 × π × ${r}^3`, "That is the volume formula, not the surface."]),
      }),
    ],
    idea: "The surface of a sphere is 4πr²: exactly four times the area of the circle through its middle.",
    hints: ["Think of the area of a circle with the same radius as the sphere.", "A sphere's surface is four times that.", "Take care whether the story gave the radius or the width."],
    mistakes: mistakesFor(surface.value, [
      ...acrossSlip(m, (across) => 4 * Math.PI * across ** 2, "That uses the distance across as the radius, which makes the area four times too big.", 0),
      mistake(Math.PI * m.radius ** 2, "That is the area of just one flat circle through the middle.", 0),
      mistake(2 * Math.PI * m.radius ** 2, "That is half the surface: it is the area of a hemisphere's curved side.", 0),
      mistake((4 / 3) * Math.PI * m.radius ** 3, "That is the volume formula. The question asks about the outside surface.", 0),
    ]),
    keyWords: ["sphere", "outside", "covered"],
    scene: { groups: [], props: props(sphere.prop), caption: `A sphere, ${sphere.unit === "cm" ? "in centimetres" : "in metres"}`, people: c.people },
    diagram: solidDiagram("sphere", m, { asked: { label: "area = ?", ref: surface.id } }),
  });
}

/** The volume of a sphere: cubic units first, then litres if the story asks for them. */
function sphereVolume(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const sphere = entryFor(SPHERES, ctx.world);
  const holds = sphere.holds as NonNullable<Sphere["holds"]>;
  const m = sphereMeasure(kit, sphere);
  const mass = massOf(kit, sphere.mass, `mass of the empty ${sphere.item}`);
  const r = radiusText(m);
  const cubic = (4 / 3) * Math.PI * m.radius ** 3;
  const inLitres = holds.unit === "l";
  const cubeWork = `4 ÷ 3 × π × ${r}^3`;
  const cubeStep = (unit: UnitId, finds: string, say: string) =>
    worked(say, cubeWork, cubic, unit, finds, {
      show: "V = ⁴⁄₃πr³",
      wrong: wrongs(m.kind === "diameter" && [`4 ÷ 3 × π × ${acrossText(m)}^3`, DIAMETER_AS_RADIUS], [`4 × π × ${r}^2`, "That is the surface-area formula, not the volume."], [`4 ÷ 3 × π × ${r}^2`, "The radius is cubed in a volume, not squared."], [`π × ${r}^3`, "That leaves out the ⁴⁄₃."]),
    });
  const slips = (factor: number) => [
    ...acrossSlip(m, (across) => (4 / 3) * Math.PI * across ** 3 * factor, "That uses the distance across as the radius, which makes the volume eight times too big.", 0),
    mistake(4 * Math.PI * m.radius ** 2 * factor, "That is the surface-area formula. A volume has the radius cubed.", 0),
    mistake((4 / 3) * Math.PI * m.radius ** 2 * factor, "That squares the radius where a volume cubes it.", 0),
    mistake(Math.PI * m.radius ** 3 * factor, "That leaves out the ⁴⁄₃.", 0),
  ];
  const question = (unit: VolumeUnit) => para`How many ${askedRun(unitWords[unit])} of ${holds.contents} does the ${sphere.item} hold when it is full?`;
  const story = [
    para`${introduce(c, w)} is filling ${sphere.a} with ${holds.contents}. It is a perfect sphere: it ${sizeRuns(m)} inside.`,
    para`Empty, the ${sphere.item} weighs ${given(mass)}.`,
  ];
  const common = { story, question: question(holds.unit), keyWords: ["sphere", "full", "inside"], scene: { groups: [], props: props(sphere.prop), caption: `A sphere holding ${holds.contents}`, people: c.people } };
  const relation = ballRelation("volume = 4 ÷ 3 × π × radius³", ["volume = 4 × π × radius²", "That is the surface area. A volume has the radius cubed."], ["volume = π × radius³", "That leaves out the ⁴⁄₃: a sphere fills 4/3 of what π r³ suggests."]);
  const idea = "The volume of a sphere is ⁴⁄₃πr³.";
  const hints = ["Which formula has the radius cubed?", "Use V = ⁴⁄₃πr³, halving the width first if that is what the story gives."];

  if (inLitres) {
    const cm3 = quantity("cm3", "volume in cubic centimetres", cubic, "cm3", "between");
    const litres = quantity("litres", "volume in litres", cubic / 1000, "l", "asked");
    const printed = carried(cubeWork);
    return finish({
      ...common,
      quantities: [m.q, mass, cm3, litres],
      asked: litres,
      equations: [equation("volume = 4 ÷ 3 × π × radius³", ["cm3", m.q.id], (v) => v.cm3 - (4 / 3) * Math.PI * radiusIn(m, v) ** 3), equation("litres = cubic centimetres ÷ 1000", ["litres", "cm3"], (v) => v.litres * 1000 - v.cm3)],
      relations: relation,
      steps: [
        cubeStep("cm3", "cm3", `The volume of a sphere is ⁴⁄₃ times π times the radius cubed.${halveNote(m)}`),
        worked("A litre is 1000 cubic centimetres, so divide by 1000.", `${num(printed)} ÷ 1000`, litres.value, "l", "litres", { wrong: [[`${num(printed)} × 1000`, "A litre is much bigger than a cubic centimetre, so the number shrinks."], [`${num(printed)} ÷ 100`, "A litre is 1000 cubic centimetres, not 100."]] }),
      ],
      idea: `${idea} A litre is 1000 cubic centimetres.`,
      hints: [...hints, "Change cubic centimetres into litres at the end."],
      mistakes: mistakesFor(litres.value, [...slips(0.001), mistake(cubic, "That is still in cubic centimetres. Change it to litres.", 1), mistake(cubic * 1000, "That multiplies by 1000 when it should divide.", 1)]),
      diagram: solidDiagram("sphere", m, { asked: { label: "V = ?", ref: "litres" } }),
    });
  }
  const volume = quantity("volume", `volume of the ${sphere.item}`, cubic, holds.unit, "asked");
  return finish({
    ...common,
    quantities: [m.q, mass, volume],
    asked: volume,
    equations: [equation("volume = 4 ÷ 3 × π × radius³", ["volume", m.q.id], (v) => v.volume - (4 / 3) * Math.PI * radiusIn(m, v) ** 3)],
    relations: relation,
    steps: [cubeStep(holds.unit, "volume", `The volume of a sphere is ⁴⁄₃ times π times the radius cubed.${halveNote(m)} ${holds.unit === "ml" ? "One cubic centimetre is one millilitre." : ""}`.trim())],
    idea,
    hints,
    mistakes: mistakesFor(volume.value, slips(1)),
    diagram: solidDiagram("sphere", m, { asked: { label: "V = ?", ref: "volume" } }),
  });
}

/* ---------- Domes and bowls: hemispheres ---------- */

type Dome = { item: string };

const DOMES: Partial<Record<WorldId, Dome>> = {
  school: { item: "planetarium dome" },
  laboratory: { item: "observatory dome" },
  "space-station": { item: "observation dome" },
  rainforest: { item: "glass greenhouse dome" },
  "music-hall": { item: "concert-hall dome" },
  market: { item: "market-hall dome" },
  hospital: { item: "atrium dome" },
  harbour: { item: "lighthouse dome" },
  construction: { item: "storage dome" },
  farm: { item: "greenhouse dome" },
};

const domeSurface = (kit: Kit): Draft => {
  const { ctx, c, w } = kit;
  const dome = entryFor(DOMES, ctx.world);
  const m = measured(ctx.rng, { min: 4, max: 15, step: 0.5, unit: "m", radiusLabel: "radius of the dome", diameterLabel: "width of the dome" });
  const windows = quantity("windows", "number of windows", between(ctx.rng, 6, 24), "item", "distractor");
  const r = radiusText(m);
  const surface = quantity("surface", "area of the curved roof", 2 * Math.PI * m.radius ** 2, "m2", "asked");
  return finish({
    story: [
      para`The ${dome.item} ${w.at} is exactly half of a sphere, sitting on a flat circular floor. Its floor ${sizeRuns(m)}.`,
      para`${c.local.name} will paint the outside of the curved roof with weatherproof paint. The dome has ${given(windows, `${windows.value} windows`)}, which will be painted over.`,
    ],
    question: para`What ${askedRun("area")} of the dome's curved outside must be painted, in square metres?`,
    quantities: [m.q, windows, surface],
    asked: surface,
    equations: [equation("curved surface = 2 × π × radius²", ["surface", m.q.id], (v) => v.surface - 2 * Math.PI * radiusIn(m, v) ** 2)],
    relations: ballRelation("curved surface = 2 × π × radius²", ["curved surface = 4 × π × radius²", "That is a whole sphere. The dome is only the top half."], ["curved surface = π × radius²", "That is the area of the flat floor, not the curved roof above it."]),
    steps: [
      worked(`A hemisphere's curved surface is half of the whole sphere's 4πr².${halveNote(m)}`, `2 × π × ${r}^2`, surface.value, "m2", "surface", {
        show: "S = ½ × 4πr² = 2πr²",
        wrong: wrongs(m.kind === "diameter" && [`2 × π × ${acrossText(m)}^2`, DIAMETER_AS_RADIUS], [`4 × π × ${r}^2`, "That is the whole sphere. A dome is half of one."], [`π × ${r}^2`, "That is the flat floor under the dome."]),
      }),
    ],
    idea: "A hemisphere's curved surface is half a sphere's, 2πr²; the flat floor is a separate circle.",
    hints: ["The dome is half a sphere. What is the whole sphere's surface?", "Only the curved roof is painted, not the floor.", "Halve the sphere's surface area."],
    mistakes: mistakesFor(surface.value, [
      mistake(4 * Math.PI * m.radius ** 2, "That is the surface of a whole sphere. A dome is half of one.", 0),
      mistake(Math.PI * m.radius ** 2, "That is the area of the flat floor, a circle. The curved roof is twice as much.", 0),
      mistake(3 * Math.PI * m.radius ** 2, "That adds the flat floor. Only the curved outside is painted.", 0),
      ...acrossSlip(m, (across) => 2 * Math.PI * across ** 2, "That uses the distance across as the radius, which makes the area four times too big.", 0),
    ]),
    keyWords: ["dome", "half of a sphere", "paint"],
    scene: { groups: [], props: props("paint-pots"), caption: "A dome to be painted", people: c.people },
    diagram: solidDiagram("hemisphere", m, { asked: { label: "area = ?", ref: surface.id } }),
  });
};

type Bowl = { item: string; contents: string };

const BOWLS: Partial<Record<WorldId, Bowl>> = {
  kitchen: { item: "mixing bowl", contents: "cake batter" },
  bakery: { item: "proving bowl", contents: "dough" },
  hospital: { item: "steel basin", contents: "water" },
  laboratory: { item: "round-bottomed glass bowl", contents: "salt solution" },
  garage: { item: "parts-washing bowl", contents: "solvent" },
  market: { item: "salad bowl", contents: "salad" },
  "music-hall": { item: "punch bowl", contents: "fruit punch" },
  school: { item: "science-room bowl", contents: "water" },
};

function bowlVolume(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const bowl = entryFor(BOWLS, ctx.world);
  const m = measured(ctx.rng, { min: 8, max: 20, step: 1, unit: "cm", radiusLabel: "radius of the bowl", diameterLabel: "width of the bowl" });
  const mass = quantity("mass", "mass of the empty bowl", onGrid(ctx.rng, 150, 900, 50), "g", "distractor");
  const r = radiusText(m);
  const cubic = quantity("cm3", "volume in cubic centimetres", (2 / 3) * Math.PI * m.radius ** 3, "cm3", "between");
  const litres = quantity("litres", "volume in litres", cubic.value / 1000, "l", "asked");
  const cubeWork = `2 ÷ 3 × π × ${r}^3`;
  const printed = carried(cubeWork);
  return finish({
    story: [
      para`${introduce(c, w)} has ${withArticle(bowl.item)} shaped like exactly half of a sphere, with its flat rim level at the top. The rim ${sizeRuns(m)}.`,
      para`The ${bowl.item} weighs ${given(mass)} empty, and ${c.local.name} fills it to the rim with ${bowl.contents}.`,
    ],
    question: para`How many ${askedRun("litres")} of ${bowl.contents} does the bowl hold?`,
    quantities: [m.q, mass, cubic, litres],
    asked: litres,
    equations: [equation("volume = ⅔ × π × radius³", ["cm3", m.q.id], (v) => v.cm3 - (2 / 3) * Math.PI * radiusIn(m, v) ** 3), equation("litres = cubic centimetres ÷ 1000", ["litres", "cm3"], (v) => v.litres * 1000 - v.cm3)],
    relations: ballRelation("volume = ½ × ⁴⁄₃ × π × radius³", ["volume = ⁴⁄₃ × π × radius³", "That is the whole sphere. The bowl is only half of one."], ["volume = ½ × π × radius²", "A volume has the radius cubed, and that leaves out the ⁴⁄₃."]),
    steps: [
      worked(`The bowl is half a sphere, and a whole sphere has volume ⁴⁄₃πr³.${halveNote(m)}`, cubeWork, cubic.value, "cm3", "cm3", {
        show: "V = ½ × ⁴⁄₃πr³ = ⅔πr³",
        wrong: wrongs(m.kind === "diameter" && [`2 ÷ 3 × π × ${acrossText(m)}^3`, DIAMETER_AS_RADIUS], [`4 ÷ 3 × π × ${r}^3`, "That is the whole sphere. The bowl is half of one."], [`2 ÷ 3 × π × ${r}^2`, "The radius is cubed in a volume, not squared."]),
      }),
      worked("A litre is 1000 cubic centimetres, so divide by 1000.", `${num(printed)} ÷ 1000`, litres.value, "l", "litres", { wrong: [[`${num(printed)} × 1000`, "A litre is much bigger than a cubic centimetre, so the number shrinks."]] }),
    ],
    idea: "A hemisphere holds half the volume of the sphere, ⅔πr³, and 1000 cubic centimetres make a litre.",
    hints: ["The bowl is half of a sphere. What is the whole sphere's volume?", "Take half of it.", "Turn cubic centimetres into litres."],
    mistakes: mistakesFor(litres.value, [
      mistake((4 / 3) * Math.PI * m.radius ** 3 * 0.001, "That is the whole sphere. The bowl is only the lower half.", 0),
      ...acrossSlip(m, (across) => ((2 / 3) * Math.PI * across ** 3) / 1000, "That uses the distance across as the radius, which makes the volume eight times too big.", 0),
      mistake(cubic.value, "That is still in cubic centimetres. Change it to litres.", 1),
      mistake(((2 / 3) * Math.PI * m.radius ** 2) / 1000, "That squares the radius where a volume cubes it.", 0),
      mistake(((1 / 3) * Math.PI * m.radius ** 3) / 1000, "That takes a third of π r³, which is the cone's rule, not the hemisphere's.", 0),
    ]),
    keyWords: ["half of a sphere", "bowl", "rim"],
    scene: { groups: [], props: props("mixing-bowl"), caption: "A bowl, half a sphere", people: c.people },
    diagram: solidDiagram("bowl", m, { asked: { label: "V = ?", ref: litres.id } }),
  });
}

/* ---------- The radius from the litres ---------- */

function sphereRadius(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const sphere = entryFor(SPHERES, ctx.world);
  const grown = sphereMeasure(kit, sphere);
  const mass = massOf(kit, sphere.mass, `mass of the empty ${sphere.item}`);
  const litresFor = (radius: number) => (4 / 3) * Math.PI * radius ** 3 * (sphere.unit === "cm" ? 0.001 : 1000);
  const capacity = quantity("capacity", `capacity of the ${sphere.item}`, Number(litresFor(grown.radius).toPrecision(3)), "l");
  const holds = sphere.holds as NonNullable<Sphere["holds"]>;
  const cubeUnit = cubeUnitOf(sphere.unit);
  const centimetres = sphere.unit === "cm";
  const cubed = quantity("cubed", "volume in cubic units", capacity.value * (centimetres ? 1000 : 0.001), cubeUnit, "between");
  const cubedRadius = quantity("cubedRadius", "radius cubed", (3 * cubed.value) / (4 * Math.PI), cubeUnit, "between");
  const radius = quantity("radiusFound", `radius of the ${sphere.item}`, Math.cbrt(cubedRadius.value), sphere.unit, "asked");
  const toCubeWork = centimetres ? `${num(capacity.value)} × 1000` : `${num(capacity.value)} ÷ 1000`;
  const printedCube = carried(toCubeWork);
  const cubedWork = `3 × ${num(printedCube)} ÷ (4 × π)`;
  const printedCubed = carried(cubedWork);
  const radiusWord = sphere.unit === "cm" ? "centimetres" : "metres";
  const factor = centimetres ? 1000 : 0.001;
  return finish({
    story: [
      para`${introduce(c, w)} is told that ${sphere.a} holds ${given(capacity, litresText(capacity))} of ${holds.contents} when full. It is a perfect sphere.`,
      para`Empty, the ${sphere.item} weighs ${given(mass)}, and ${c.friend.run} needs to know how big it is before ${c.friend.they} ${c.friend.does("build")} a stand for it.`,
    ],
    question: para`What is the ${askedRun("radius")} of the ${sphere.item}, in ${radiusWord}?`,
    quantities: [capacity, mass, cubed, cubedRadius, radius],
    asked: radius,
    equations: [
      equation(centimetres ? "cubic centimetres = litres × 1000" : "cubic metres = litres ÷ 1000", ["cubed", "capacity"], (v) => v.cubed - v.capacity * factor),
      equation("volume = 4 ÷ 3 × π × radius³", ["cubed", "radiusFound"], (v) => v.cubed - (4 / 3) * Math.PI * v.radiusFound ** 3),
      equation("radius cubed = 3 × volume ÷ (4 × π)", ["cubedRadius", "cubed"], (v) => v.cubedRadius * 4 * Math.PI - 3 * v.cubed),
    ],
    relations: ballRelation("radius = ∛(3 × volume ÷ 4π)", ["radius = √(3 × volume ÷ 4π)", "A volume has the radius cubed, so undoing it takes a cube root, not a square root."], ["radius = 3 × volume ÷ 4π", "That stops at the radius cubed. The last move is a cube root."]),
    steps: [
      worked(centimetres ? "The radius will come out in centimetres, so change the litres into cubic centimetres: a litre is 1000 of them." : "The radius will come out in metres, so change the litres into cubic metres: 1000 litres make one.", toCubeWork, cubed.value, cubeUnit, "cubed", {
        wrong: [centimetres ? [`${num(capacity.value)} ÷ 1000`, "A litre holds many cubic centimetres, so there are more of them than litres."] : [`${num(capacity.value)} × 1000`, "A cubic metre holds 1000 litres, so there are fewer of them than litres."]],
      }),
      worked("Rearrange V = ⁴⁄₃πr³ for r³: multiply by 3 and divide by 4π.", cubedWork, cubedRadius.value, cubeUnit, "cubedRadius", {
        show: "r³ = 3V ÷ 4π",
        wrong: [[`3 × ${num(printedCube)} × (4 × π)`, "That multiplies by 4π. To undo the 4π in the formula, divide by it."], [`${num(printedCube)} ÷ (4 × π)`, "That forgets the 3: the formula has ⁴⁄₃, so multiplying by 3 and dividing by 4 undoes it."]],
      }),
      worked("Take the cube root to undo the cubing.", `${num(printedCubed)}^(1 ÷ 3)`, radius.value, sphere.unit, "radiusFound", {
        show: "r = ∛(r³)",
        wrong: [[`√${num(printedCubed)}`, "A square root undoes a square. The radius was cubed, so take the cube root."], [`${num(printedCubed)} ÷ 3`, "Dividing by 3 doesn't undo a cube. Use the cube root."]],
      }),
    ],
    idea: "To find the radius from a sphere's volume, undo V = ⁴⁄₃πr³: multiply by 3, divide by 4π, then take the cube root.",
    hints: ["Put the capacity into cubic units that match the radius you want.", "Rearrange V = ⁴⁄₃πr³ to get r³ on its own.", "A cube root undoes a cube; use the ∛ or ^(1/3) key."],
    mistakes: mistakesFor(radius.value, [
      mistake(cubedRadius.value, "That is the radius cubed. The last move is a cube root.", 2),
      mistake(Math.sqrt(cubedRadius.value), "That takes a square root. The radius was cubed, so it needs a cube root.", 2),
      mistake(Math.cbrt((4 * cubed.value) / (3 * Math.PI)), "That multiplies by ⁴⁄₃ where it should multiply by ¾. Undoing a ⁴⁄₃ means multiplying by its flip.", 1),
      mistake(Math.cbrt((3 * capacity.value) / (4 * Math.PI)), "That uses the litres as if they were already cubic units of the radius's length.", 0),
    ]),
    keyWords: ["sphere", "holds", "full"],
    scene: { groups: [], props: props(sphere.prop), caption: `A sphere of ${capacity.value} litres`, people: c.people },
    diagram: solidDiagram("sphere", undefined, { radius: { label: "r = ?", ref: radius.id }, note: { label: litresText(capacity), ref: capacity.id } }),
  });
}

/* ---------- The generators ---------- */

type ConeFrame = "cone-surface" | "cone-volume" | "cone-slant";
type SphereFrame = "sphere-surface" | "sphere-volume" | "dome" | "bowl" | "sphere-radius";

const BUILDERS: Record<ConeFrame | SphereFrame, (kit: Kit) => Draft> = {
  "cone-surface": coneSurface,
  "cone-volume": coneVolume,
  "cone-slant": coneFromSlant,
  "sphere-surface": sphereSurface,
  "sphere-volume": sphereVolume,
  dome: domeSurface,
  bowl: bowlVolume,
  "sphere-radius": sphereRadius,
};

const conesAndSpheres: Generator = {
  id: "high.solids.cones-spheres",
  level: "high",
  topic: TOPIC,
  title: "Cones and spheres",
  frames: Object.keys(BUILDERS),
  frameWorlds: {
    "cone-surface": worldsWhere(CONES),
    "cone-volume": HOLDING_CONES,
    "cone-slant": HOLDING_CONES,
    "sphere-surface": worldsWhere(SPHERES),
    "sphere-volume": HOLDING_SPHERES,
    dome: worldsWhere(DOMES),
    bowl: worldsWhere(BOWLS),
    "sphere-radius": HOLDING_SPHERES.filter((id) => id !== "construction"),
  },
  make: (ctx, frame) => BUILDERS[frame as ConeFrame | SphereFrame](kitFor(ctx)),
};

export const CONES_AND_SPHERES: Generator[] = [conesAndSpheres];
