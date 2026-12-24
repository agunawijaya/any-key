import { asked, between, equation, given, key, mistake, para, quantity, relations } from "../../author";
import type { Diagram, Draft, Generator, Mark, Quantity } from "../../types";
import type { WorldId } from "../../worlds";
import { measureText } from "./circles-kit";
import { entryFor, SILOS, TINS, tinProp, worldsOf } from "./solids-cylinders";
import {
  acrossSlip, acrossText, carried, DIAMETER_AS_RADIUS, finish, halveNote, introduce, kitFor, measured, mistakesFor, num, onGrid, props, radiusIn, radiusText, sizeRuns, solidDiagram, worked, wrongs,
  type Kit,
} from "./solids-kit";

/*
 * Composite solids and comparisons: a silo under a cone or a dome, a buoy
 * and a capsule built from a cylinder and hemispheres, balloons of water
 * emptied into a tub, and two tins of the same shape where a length scale
 * of k makes the area grow by k² and the volume by k³.
 */

const TOPIC = "solids";

const askedRun = (text: string) => asked(text);

/** The slant height as the story states it: a length to the nearest millimetre. */
const slantOf = (radius: number, height: number) => Math.round(Math.hypot(radius, height) * 10) / 10;

const holdsRelation = (right: string, ...wrong: [string, string][]) => relations(right, ...wrong);

/* ---------- A silo with a cone for a roof ---------- */

function siloCone(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const silo = entryFor(SILOS, ctx.world);
  const m = measured(ctx.rng, { min: 1.5, max: 3.5, step: 0.5, unit: "m", radiusLabel: "radius of the silo", diameterLabel: "width of the silo" });
  const wall = quantity("height", "height of the straight wall", onGrid(ctx.rng, 4, 10, 0.5), "m");
  const roofHeight = quantity("roofHeight", "height of the roof above the wall", onGrid(ctx.rng, 1, 3, 0.5), "m");
  const slant = quantity("slant", "length of the sloping roof", slantOf(m.radius, roofHeight.value), "m", "distractor");
  const r = radiusText(m);
  const body = quantity("body", "volume of the straight part", Math.PI * m.radius ** 2 * wall.value, "m3", "between");
  const roof = quantity("roof", "volume of the cone-shaped roof", (Math.PI * m.radius ** 2 * roofHeight.value) / 3, "m3", "between");
  const total = quantity("total", "volume of the whole silo", body.value + roof.value, "m3", "asked");
  const bodyWork = `π × ${r}^2 × ${num(wall.value)}`;
  const roofWork = `π × ${r}^2 × ${num(roofHeight.value)} ÷ 3`;
  const [printedBody, printedRoof] = [carried(bodyWork), carried(roofWork)];
  return finish({
    story: [
      para`The ${silo.name} ${w.at} is an upright cylindrical tank with a cone-shaped roof. The cylinder ${sizeRuns(m)} and its straight wall is ${given(wall)} high.`,
      para`The roof is a cone that rises a further ${given(roofHeight)} to its peak, and its sloping side measures ${given(slant)}. ${c.local.name} will fill the whole ${silo.name} with ${silo.holds}, right up to the peak.`,
    ],
    question: para`What ${askedRun("volume")} of ${silo.holds} does the ${silo.name} hold, in cubic metres?`,
    quantities: [m.q, wall, roofHeight, slant, body, roof, total],
    asked: total,
    equations: [
      equation("straight part = π × radius² × wall height", ["body", m.q.id, "height"], (v) => v.body - Math.PI * radiusIn(m, v) ** 2 * v.height),
      equation("roof = ⅓ × π × radius² × roof height", ["roof", m.q.id, "roofHeight"], (v) => v.roof * 3 - Math.PI * radiusIn(m, v) ** 2 * v.roofHeight),
      equation("whole silo = straight part + roof", ["total", "body", "roof"], (v) => v.total - v.body - v.roof),
    ],
    relations: holdsRelation("volume = π × radius² × wall height + ⅓ × π × radius² × roof height", ["volume = π × radius² × wall height + π × radius² × roof height", "A cone is a third of the cylinder with the same base and height, so the roof needs the ⅓."], ["volume = π × radius² × (wall height + slant)", "That treats the roof as another cylinder as long as its slope. A roof is a cone, and its height is the vertical rise."]),
    steps: [
      worked(`The straight part is a cylinder: the area of its circular end times its height.${halveNote(m)}`, bodyWork, body.value, "m3", "body", {
        show: "V = πr²h",
        wrong: wrongs(m.kind === "diameter" && [`π × ${acrossText(m)}^2 × ${num(wall.value)}`, DIAMETER_AS_RADIUS], [`π × ${r} × ${num(wall.value)}`, "That forgets to square the radius."]),
      }),
      worked("The roof is a cone on the same circle: a third of the cylinder with that base and the roof's vertical height.", roofWork, roof.value, "m3", "roof", {
        show: "V = ⅓πr²h",
        wrong: wrongs([`π × ${r}^2 × ${num(slant.value)} ÷ 3`, "That uses the sloping side. The volume needs the vertical rise of the roof."], [`π × ${r}^2 × ${num(roofHeight.value)}`, "That forgets the ⅓, which makes the roof a cylinder."]),
      }),
      worked("The silo holds both parts, so add them.", `${num(printedBody)} + ${num(printedRoof)}`, total.value, "m3", "total", { wrong: [[`${num(printedBody)} × ${num(printedRoof)}`, "Volumes of two parts are added, not multiplied."]] }),
    ],
    idea: "Split the silo into a cylinder and a cone on top of it, find each volume (the cone gets a ⅓ and its vertical height) and add.",
    hints: ["Split the silo into two simple solids.", "The roof's volume uses its vertical rise, not the sloping side.", "A cone is a third of the cylinder with the same base and height. Add the two volumes."],
    mistakes: mistakesFor(total.value, [
      mistake(body.value + (Math.PI * m.radius ** 2 * slant.value) / 3, "That uses the sloping side as the height of the roof cone.", 1),
      mistake(body.value + 3 * roof.value, "That forgets the ⅓ on the roof, so the roof counts as a cylinder.", 1),
      mistake(body.value, "That leaves out the roof. The silo is filled right up to the peak.", 2),
      ...acrossSlip(m, (across) => Math.PI * across ** 2 * wall.value + (Math.PI * across ** 2 * roofHeight.value) / 3, "That uses the distance across as the radius for both parts.", 0),
    ]),
    keyWords: ["silo", "cone-shaped roof", "peak"],
    scene: { groups: [], props: props("silo"), caption: `A silo ${wall.value} m high under a cone`, people: c.people },
    diagram: solidDiagram("cone-on-cylinder", m, { height: wall, topHeight: roofHeight, slant, asked: { label: "V = ?", ref: total.id } }),
  });
}

/* ---------- A store with a dome ---------- */

type Domed = { name: string; holds: string };

const DOMED: Partial<Record<WorldId, Domed>> = {
  farm: { name: "grain store", holds: "grain" },
  "space-station": { name: "habitat module", holds: "air" },
  harbour: { name: "oil tank", holds: "oil" },
  hospital: { name: "oxygen tank", holds: "oxygen" },
  laboratory: { name: "reaction vessel", holds: "solution" },
  construction: { name: "cement store", holds: "cement" },
  school: { name: "water tower", holds: "water" },
};

function siloDome(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const store = entryFor(DOMED, ctx.world);
  const m = measured(ctx.rng, { min: 2, max: 5, step: 0.5, unit: "m", radiusLabel: "radius of the cylinder", diameterLabel: "width of the cylinder" });
  const wall = quantity("height", "height of the straight wall", onGrid(ctx.rng, 3, 10, 0.5), "m");
  const mass = quantity("mass", "mass of the empty structure", onGrid(ctx.rng, 4000, 20000, 500), "kg", "distractor");
  const r = radiusText(m);
  const body = quantity("body", "volume of the straight part", Math.PI * m.radius ** 2 * wall.value, "m3", "between");
  const dome = quantity("dome", "volume of the dome", (2 / 3) * Math.PI * m.radius ** 3, "m3", "between");
  const total = quantity("total", "volume of the whole structure", body.value + dome.value, "m3", "asked");
  const bodyWork = `π × ${r}^2 × ${num(wall.value)}`;
  const domeWork = `2 ÷ 3 × π × ${r}^3`;
  const [printedBody, printedDome] = [carried(bodyWork), carried(domeWork)];
  return finish({
    story: [
      para`The ${store.name} ${w.at} is an upright cylindrical tank capped with a dome shaped like exactly half of a sphere, fitting the top of the cylinder. The cylinder ${sizeRuns(m)} and its straight wall is ${given(wall)} high.`,
      para`${c.local.name} fills the ${store.name} with ${store.holds}, dome and all. When empty, the ${store.name} weighs ${given(mass)}.`,
    ],
    question: para`What ${askedRun("volume")} of ${store.holds} fits inside, in cubic metres?`,
    quantities: [m.q, wall, mass, body, dome, total],
    asked: total,
    equations: [
      equation("straight part = π × radius² × wall height", ["body", m.q.id, "height"], (v) => v.body - Math.PI * radiusIn(m, v) ** 2 * v.height),
      equation("dome = ⅔ × π × radius³", ["dome", m.q.id], (v) => v.dome - (2 / 3) * Math.PI * radiusIn(m, v) ** 3),
      equation("whole structure = straight part + dome", ["total", "body", "dome"], (v) => v.total - v.body - v.dome),
    ],
    relations: holdsRelation("volume = π × radius² × wall height + ⅔ × π × radius³", ["volume = π × radius² × wall height + ⁴⁄₃ × π × radius³", "That adds a whole sphere. The dome is only half of one."], ["volume = π × radius² × (wall height + radius)", "That treats the dome as a cylinder one radius tall. A dome is rounder, and holds less."]),
    steps: [
      worked(`The straight part is a cylinder.${halveNote(m)}`, bodyWork, body.value, "m3", "body", {
        show: "V = πr²h",
        wrong: wrongs(m.kind === "diameter" && [`π × ${acrossText(m)}^2 × ${num(wall.value)}`, DIAMETER_AS_RADIUS], [`π × ${r} × ${num(wall.value)}`, "That forgets to square the radius."]),
      }),
      worked("The dome is half a sphere, and a whole sphere has volume ⁴⁄₃πr³.", domeWork, dome.value, "m3", "dome", {
        show: "V = ½ × ⁴⁄₃πr³",
        wrong: wrongs([`4 ÷ 3 × π × ${r}^3`, "That is a whole sphere. The dome is half of one."], [`π × ${r}^2 × ${r}`, "That is a cylinder one radius tall. A dome holds less than that."]),
      }),
      worked("Add the straight part and the dome.", `${num(printedBody)} + ${num(printedDome)}`, total.value, "m3", "total", { wrong: [[`${num(printedBody)} + ${num(printedDome)} + ${num(printedDome)}`, "The dome is counted twice."]] }),
    ],
    idea: "Split the shape into a cylinder and a hemisphere; the hemisphere is half of ⁴⁄₃πr³.",
    hints: ["Split the shape into two simple solids.", "The dome is half of a sphere with the cylinder's radius.", "Add the two volumes."],
    mistakes: mistakesFor(total.value, [
      mistake(body.value + 2 * dome.value, "That puts a whole sphere on top. The dome is only half of one.", 1),
      mistake(body.value, "That leaves out the dome.", 2),
      mistake(body.value + (Math.PI * m.radius ** 3) / 3, "That treats the dome as a cone of height r, which holds only half as much as the half-sphere.", 1),
      ...acrossSlip(m, (across) => Math.PI * across ** 2 * wall.value + (2 / 3) * Math.PI * across ** 3, "That uses the distance across as the radius for both parts.", 0),
    ]),
    keyWords: ["dome", "half of a sphere", "cylinder"],
    scene: { groups: [], props: props("draining-tank"), caption: `A ${store.name} with a dome`, people: c.people },
    diagram: solidDiagram("hemisphere-on-cylinder", m, { height: wall, asked: { label: "V = ?", ref: total.id } }),
  });
}

/* ---------- A bullet-shaped body to paint ---------- */

type Bullet = { name: string };

const BULLETS: Partial<Record<WorldId, Bullet>> = {
  harbour: { name: "bullet-shaped buoy" },
  garage: { name: "bullet-shaped fuel tank" },
  farm: { name: "bullet-shaped milk tank" },
  "space-station": { name: "bullet-shaped probe" },
  construction: { name: "bullet-shaped boiler" },
};

function bullet(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const body = entryFor(BULLETS, ctx.world);
  const m = measured(ctx.rng, { min: 0.4, max: 1, step: 0.1, unit: "m", radiusLabel: "radius of the cylinder", diameterLabel: "width of the cylinder" });
  const wall = quantity("height", "height of the straight part", onGrid(ctx.rng, 0.8, 2.5, 0.1), "m");
  const mass = quantity("mass", "mass of the body", onGrid(ctx.rng, 80, 400, 10), "kg", "distractor");
  const r = radiusText(m);
  const side = quantity("side", "area of the straight side", 2 * Math.PI * m.radius * wall.value, "m2", "between");
  const cap = quantity("cap", "area of the rounded top", 2 * Math.PI * m.radius ** 2, "m2", "between");
  const total = quantity("total", "area to paint", side.value + cap.value, "m2", "asked");
  const sideWork = `2 × π × ${r} × ${num(wall.value)}`;
  const capWork = `2 × π × ${r}^2`;
  const [printedSide, printedCap] = [carried(sideWork), carried(capWork)];
  return finish({
    story: [
      para`${introduce(c, w)} is painting a ${body.name} ${w.at}. It is a cylinder with a dome shaped like half a sphere fitted to the top, and a flat bottom. The cylinder ${sizeRuns(m)} and is ${given(wall)} high.`,
      para`The curved side and the rounded top get paint, but not the flat bottom. The ${body.name} weighs ${given(mass)}.`,
    ],
    question: para`What ${askedRun("area")} gets painted, in square metres?`,
    quantities: [m.q, wall, mass, side, cap, total],
    asked: total,
    equations: [
      equation("straight side = 2 × π × radius × height", ["side", m.q.id, "height"], (v) => v.side - 2 * Math.PI * radiusIn(m, v) * v.height),
      equation("rounded top = 2 × π × radius²", ["cap", m.q.id], (v) => v.cap - 2 * Math.PI * radiusIn(m, v) ** 2),
      equation("area to paint = side + rounded top", ["total", "side", "cap"], (v) => v.total - v.side - v.cap),
    ],
    relations: holdsRelation("area = 2 × π × radius × height + 2 × π × radius²", ["area = 2 × π × radius × height + 4 × π × radius²", "That puts a whole sphere on top. The top is half of one."], ["area = 2 × π × radius × height + π × radius²", "That is a flat circle on top. The rounded top has twice the area of the flat circle under it."]),
    steps: [
      worked(`The straight side unrolls into a rectangle: the distance round times the height.${halveNote(m)}`, sideWork, side.value, "m2", "side", {
        show: "A = 2πr × h",
        wrong: wrongs(m.kind === "diameter" && [`2 × π × ${acrossText(m)} × ${num(wall.value)}`, DIAMETER_AS_RADIUS], [`π × ${r} × ${num(wall.value)}`, "That is only half the distance round, so only half the side."]),
      }),
      worked("The rounded top is half of a sphere's surface, and a whole sphere has 4πr².", capWork, cap.value, "m2", "cap", {
        show: "A = ½ × 4πr²",
        wrong: wrongs([`4 × π × ${r}^2`, "That is a whole sphere. The top is half of one."], [`π × ${r}^2`, "That is a flat circle. The rounded top is twice as big."]),
      }),
      worked("Add the side and the rounded top.", `${num(printedSide)} + ${num(printedCap)}`, total.value, "m2", "total", { wrong: [[`${num(printedSide)} + ${num(printedCap)} + ${num(printedCap)}`, "That counts the top twice, or paints the flat bottom as if it were rounded."]] }),
    ],
    idea: "Paint covers surfaces, so add the curved side of the cylinder and the curved surface of the half-sphere: 2πrh and 2πr².",
    hints: ["List the parts that get paint. The flat bottom is not one of them.", "The side unrolls into a rectangle; the top is half of a sphere's surface.", "Add the two areas."],
    mistakes: mistakesFor(total.value, [
      mistake(side.value + 2 * cap.value, "That puts a whole sphere's surface on top. The top is half of one.", 1),
      mistake(side.value + Math.PI * m.radius ** 2, "That treats the top as a flat circle. A rounded top has twice the area.", 1),
      mistake(side.value + cap.value + Math.PI * m.radius ** 2, "That paints the flat bottom too, but it is left bare.", 2),
      ...acrossSlip(m, (across) => 2 * Math.PI * across * wall.value + 2 * Math.PI * across ** 2, "That uses the distance across as the radius throughout.", 0),
    ]),
    keyWords: ["paint", "half a sphere", "flat bottom"],
    scene: { groups: [], props: props("paint-pots"), caption: `A ${body.name} to paint`, people: c.people },
    diagram: solidDiagram("hemisphere-on-cylinder", m, { height: wall, asked: { label: "paint = ?", ref: total.id } }),
  });
}

/* ---------- A capsule: hemispheres at both ends ---------- */

type Capsule = { name: string; holds: string };

const CAPSULES: Partial<Record<WorldId, Capsule>> = {
  "space-station": { name: "fuel capsule", holds: "fuel" },
  garage: { name: "gas bottle", holds: "gas" },
  harbour: { name: "diesel tank", holds: "diesel" },
  laboratory: { name: "gas cylinder", holds: "gas" },
  farm: { name: "propane tank", holds: "propane" },
  hospital: { name: "oxygen tank", holds: "oxygen" },
};

function capsule(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const body = entryFor(CAPSULES, ctx.world);
  const m = measured(ctx.rng, { min: 0.3, max: 1.2, step: 0.1, unit: "m", radiusLabel: "radius of the capsule", diameterLabel: "width of the capsule" });
  const straight = onGrid(ctx.rng, 1, 6, 0.1);
  const length = quantity("length", `overall length of the ${body.name}`, Number((straight + 2 * m.radius).toFixed(6)), "m");
  const mass = quantity("mass", `mass of the empty ${body.name}`, onGrid(ctx.rng, 60, 600, 10), "kg", "distractor");
  const r = radiusText(m);
  const middle = quantity("middle", "length of the straight part", straight, "m", "between");
  const barrel = quantity("barrel", "volume of the straight part", Math.PI * m.radius ** 2 * straight, "m3", "between");
  const total = quantity("total", "volume of the capsule", barrel.value + (4 / 3) * Math.PI * m.radius ** 3, "m3", "asked");
  const middleWork = `${num(length.value)} − 2 × ${r}`;
  const printedMiddle = carried(middleWork);
  const barrelWork = `π × ${r}^2 × ${num(printedMiddle)}`;
  const printedBarrel = carried(barrelWork);
  const endsWork = `${num(printedBarrel)} + 4 ÷ 3 × π × ${r}^3`;
  return finish({
    story: [
      para`The ${body.name} ${w.at} is a closed tank: a cylinder with a half-sphere fixed to each end, rounded like a pill. From tip to tip it is ${given(length)} long, and it ${sizeRuns(m)}.`,
      para`${c.local.name} fills it with ${body.holds}. Empty, it weighs ${given(mass)}.`,
    ],
    question: para`What ${askedRun("volume")} of ${body.holds} does the ${body.name} hold, in cubic metres?`,
    quantities: [m.q, length, mass, middle, barrel, total],
    asked: total,
    equations: [
      equation("straight part = overall length − 2 × radius", ["middle", "length", m.q.id], (v) => v.middle - (v.length - 2 * radiusIn(m, v))),
      equation("straight volume = π × radius² × straight part", ["barrel", m.q.id, "middle"], (v) => v.barrel - Math.PI * radiusIn(m, v) ** 2 * v.middle),
      equation("capsule = straight volume + ⁴⁄₃ × π × radius³", ["total", "barrel", m.q.id], (v) => v.total - v.barrel - (4 / 3) * Math.PI * radiusIn(m, v) ** 3),
    ],
    relations: holdsRelation("volume = π × radius² × (length − 2 × radius) + ⁴⁄₃ × π × radius³", ["volume = π × radius² × length + ⁴⁄₃ × π × radius³", "The overall length includes both rounded ends, so the straight part is shorter."], ["volume = π × radius² × (length − 2 × radius) + ⅔ × π × radius³", "There are two half-spheres, which together make one whole sphere, ⁴⁄₃πr³."]),
    steps: [
      worked(`Each rounded end takes one radius off the overall length, so the straight part is the length minus two radii.${halveNote(m)}`, middleWork, middle.value, "m", "middle", {
        show: "straight = L − 2r",
        wrong: wrongs([`${num(length.value)} − ${r}`, "There are two rounded ends, so two radii come off."], m.kind === "diameter" && [`${num(length.value)} − 2 × ${acrossText(m)}`, DIAMETER_AS_RADIUS]),
      }),
      worked("The straight part is a cylinder.", barrelWork, barrel.value, "m3", "barrel", { show: "V = πr²h", wrong: wrongs([`π × ${r}^2 × ${num(length.value)}`, "That uses the overall length. The straight part is shorter."], [`π × ${r} × ${num(printedMiddle)}`, "That forgets to square the radius."]) }),
      worked("Two half-spheres together make one whole sphere, ⁴⁄₃πr³. Add it to the straight part.", endsWork, total.value, "m3", "total", {
        show: "V = πr²h + ⁴⁄₃πr³",
        wrong: wrongs([`${num(printedBarrel)} + 2 ÷ 3 × π × ${r}^3`, "That is only one half-sphere. There is one at each end."], [`${num(printedBarrel)} + 2 × 4 ÷ 3 × π × ${r}^3`, "That counts two whole spheres. Two halves make one."]),
      }),
    ],
    idea: "A capsule is a cylinder plus one whole sphere (two halves), but the cylinder is shorter than the overall length by two radii.",
    hints: ["How long is the straight part, once the two rounded ends are taken off?", "Find the volume of that cylinder.", "The two half-spheres make one whole sphere. Add its volume."],
    mistakes: mistakesFor(total.value, [
      mistake(Math.PI * m.radius ** 2 * length.value + (4 / 3) * Math.PI * m.radius ** 3, "That uses the whole length for the cylinder, so the rounded ends are counted twice.", 1),
      mistake(barrel.value, "That leaves out the rounded ends.", 2),
      mistake(barrel.value + (2 / 3) * Math.PI * m.radius ** 3, "That adds only one half-sphere.", 2),
      mistake(Math.PI * m.radius ** 2 * (length.value - m.radius) + (4 / 3) * Math.PI * m.radius ** 3, "That takes only one radius off the length. There are two rounded ends.", 0),
    ]),
    keyWords: ["half-sphere", "rounded", "tip to tip"],
    scene: { groups: [], props: props("draining-tank"), caption: `A capsule ${length.value} m long`, people: c.people },
    diagram: solidDiagram("capsule", m, { height: length, asked: { label: "V = ?", ref: total.id } }),
  });
}

/* ---------- Water balloons emptied into a tub ---------- */

type Setting = { event: string };

const BALLOON_WORLDS: Partial<Record<WorldId, Setting>> = {
  circus: { event: "for the clowns' last trick" },
  school: { event: "on sports day" },
  football: { event: "to celebrate the cup" },
  farm: { event: "at the summer fair" },
  market: { event: "for a stall game" },
};

function balloons(kit: Kit): Draft {
  const { ctx, c } = kit;
  const setting = entryFor(BALLOON_WORLDS, ctx.world);
  const balloon = measured(ctx.rng, { prefix: "ball", min: 3, max: 6, step: 0.5, unit: "cm", radiusLabel: "radius of a water balloon", diameterLabel: "width of a water balloon" });
  const tub = measured(ctx.rng, { min: 20, max: 30, step: 1, unit: "cm", radiusLabel: "radius of the tub", diameterLabel: "width of the tub" });
  const tubHeight = quantity("height", "height of the tub", onGrid(ctx.rng, 60, 90, 5), "cm", "distractor");
  const perCentimetre = (Math.PI * tub.radius ** 2) / ((4 / 3) * Math.PI * balloon.radius ** 3);
  const count = quantity("count", "number of water balloons", between(ctx.rng, Math.max(20, Math.ceil(6 * perCentimetre)), Math.min(150, Math.floor(0.85 * tubHeight.value * perCentimetre))), "item");
  const rb = radiusText(balloon);
  const rt = radiusText(tub);
  const each = quantity("each", "water in one balloon", (4 / 3) * Math.PI * balloon.radius ** 3, "cm3", "between");
  const all = quantity("all", "water in all the balloons", each.value * count.value, "cm3", "between");
  const level = quantity("level", "depth of the water", all.value / (Math.PI * tub.radius ** 2), "cm", "asked");
  const eachWork = `4 ÷ 3 × π × ${rb}^3`;
  const printedEach = carried(eachWork);
  const allWork = `${num(count.value)} × ${num(printedEach)}`;
  const printedAll = carried(allWork);
  return finish({
    story: [
      para`${c.local.name} has ${given(count, `${count.value} water balloons`)} ${setting.event}. Each one holds a ball of water, a sphere that ${sizeRuns(balloon)}.`,
      para`All the balloons are ${key("burst")} into an empty round tub that ${sizeRuns(tub)} and stands ${given(tubHeight)} tall. No water is spilled.`,
    ],
    question: para`How ${askedRun("deep")} is the water in the tub, in centimetres?`,
    quantities: [balloon.q, count, tub.q, tubHeight, each, all, level],
    asked: level,
    equations: [
      equation("water in one balloon = ⁴⁄₃ × π × radius³", ["each", balloon.q.id], (v) => v.each - (4 / 3) * Math.PI * radiusIn(balloon, v) ** 3),
      equation("water in all = number × water in one", ["all", "count", "each"], (v) => v.all - v.count * v.each),
      equation("water = π × tub radius² × depth", ["all", tub.q.id, "level"], (v) => v.all - Math.PI * radiusIn(tub, v) ** 2 * v.level),
    ],
    relations: holdsRelation("depth = (number × ⁴⁄₃πr³ of a balloon) ÷ (π × radius² of the tub)", ["depth = (number × ⁴⁄₃πr³ of a balloon) × (π × radius² of the tub)", "A wider tub spreads the water thinner, so the tub's area divides."], ["depth = (number × 4πr² of a balloon) ÷ (π × radius² of the tub)", "That uses a balloon's skin area. The water inside is its volume."]),
    steps: [
      worked(`Each balloon holds a sphere of water, ⁴⁄₃πr³.${halveNote(balloon)}`, eachWork, each.value, "cm3", "each", {
        show: "V = ⁴⁄₃πr³",
        wrong: wrongs(balloon.kind === "diameter" && [`4 ÷ 3 × π × ${acrossText(balloon)}^3`, DIAMETER_AS_RADIUS], [`4 × π × ${rb}^2`, "That is the area of the balloon's skin, not the water inside."]),
      }),
      worked("Every balloon holds the same, so multiply by the number of balloons.", allWork, all.value, "cm3", "all", { wrong: [[`${num(count.value)} + ${num(printedEach)}`, "A number of equal balloons means multiplying."]] }),
      worked(`In the tub the water makes a cylinder as wide as the tub, so its depth is the volume divided by the area of the tub's bottom.${halveNote(tub)}`, `${num(printedAll)} ÷ (π × ${rt}^2)`, level.value, "cm", "level", {
        show: "h = V ÷ πr²",
        wrong: wrongs(tub.kind === "diameter" && [`${num(printedAll)} ÷ (π × ${acrossText(tub)}^2)`, DIAMETER_AS_RADIUS], [`${num(printedAll)} ÷ (π × ${rt})`, "That forgets to square the tub's radius."]),
      }),
    ],
    idea: "The water from all the balloons is a sum of equal spheres, and in the tub it becomes a cylinder, so its depth is the volume divided by the area of the tub's bottom.",
    hints: ["How much water is in one balloon?", "Multiply by the number of balloons to get all the water.", "In the tub the water is a cylinder. Divide its volume by the area of the bottom."],
    mistakes: mistakesFor(level.value, [
      ...acrossSlip(balloon, (across) => (count.value * (4 / 3) * Math.PI * across ** 3) / (Math.PI * tub.radius ** 2), "That uses a balloon's width as its radius, which makes the water eight times too much.", 0),
      ...acrossSlip(tub, (across) => all.value / (Math.PI * across ** 2), "That uses the tub's width as its radius, which makes the bottom four times too big.", 2),
      mistake((count.value * 4 * Math.PI * balloon.radius ** 2) / (Math.PI * tub.radius ** 2), "That uses the area of a balloon's skin where the volume of its water belongs.", 0),
      mistake(all.value / (Math.PI * tub.radius), "That forgets to square the tub's radius.", 2),
    ]),
    keyWords: ["water balloons", "burst", "tub"],
    scene: { groups: [], props: props("launched-ball"), caption: `${count.value} balloons into a tub`, people: c.people },
    diagram: solidDiagram("cylinder", tub, { height: tubHeight, level: { share: Math.min(level.value / tubHeight.value, 0.95), label: "depth = ?", ref: level.id }, note: { label: `${count.value} balloons, ${balloon.kind === "radius" ? "r" : "width"} = ${measureText(balloon.q.value, "cm")}`, ref: count.id } }),
  });
}

/* ---------- Two tins of the same shape ---------- */

const SCALES = [1.5, 2, 2.5, 3];

/** The small tin beside the large one, with the thing that scales ("500 ml → ?") between them. */
const tinsDiagram = (small: Quantity, large: Quantity, factor: Mark): Diagram => ({
  kind: "similar",
  scene: "tins",
  small: { height: { label: measureText(small.value, "cm"), ref: small.id } },
  large: { height: { label: measureText(large.value, "cm"), ref: large.id } },
  factor,
});

function sameShape(kit: Kit) {
  const { ctx } = kit;
  const t = entryFor(TINS, ctx.world);
  const scale = ctx.rng.pick(SCALES);
  const small = quantity("small", "height of the small container", onGrid(ctx.rng, 8, 14, 1), "cm");
  const large = quantity("large", "height of the large container", small.value * scale, "cm");
  const factor = quantity("factor", "how many times taller the large container is", scale, "ratio", "between");
  const mass = quantity("mass", "mass of the small container", onGrid(ctx.rng, 60, 200, 10), "g", "distractor");
  const factorWork = `${num(large.value)} ÷ ${num(small.value)}`;
  return { t, scale, small, large, factor, mass, factorWork };
}

function scaledVolume(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const { t, scale, small, large, factor, mass, factorWork } = sameShape(kit);
  const radius = onGrid(ctx.rng, 3, 5, 0.5);
  const holds = quantity("holds", `volume the small ${t.item} holds`, Math.round((Math.PI * radius ** 2 * small.value) / 10) * 10, "ml");
  const cubed = quantity("cubed", "how many times more the large tin holds", scale ** 3, "ratio", "between");
  const bigMl = quantity("bigMl", "volume the large tin holds, in millilitres", holds.value * cubed.value, "ml", "between");
  const litres = quantity("litres", "volume the large tin holds", bigMl.value / 1000, "l", "asked");
  const printedFactor = carried(factorWork);
  const cubedWork = `${num(printedFactor)}^3`;
  const printedCubed = carried(cubedWork);
  const bigWork = `${num(holds.value)} × ${num(printedCubed)}`;
  const printedBig = carried(bigWork);
  return finish({
    story: [
      para`${introduce(c, w)} has two ${t.item}s of ${t.contents}, made in exactly the same shape. The small ${t.item} is ${given(small)} tall and holds ${given(holds)}, and it weighs ${given(mass)} when empty.`,
      para`The big ${t.item} is ${given(large)} tall, and every length on it is scaled up by the same amount.`,
    ],
    question: para`How many ${askedRun("litres")} of ${t.contents} does the big ${t.item} hold?`,
    quantities: [small, large, holds, mass, factor, cubed, bigMl, litres],
    asked: litres,
    equations: [
      equation("scale factor = big height ÷ small height", ["factor", "large", "small"], (v) => v.factor * v.small - v.large),
      equation("volume ratio = scale factor³", ["cubed", "factor"], (v) => v.cubed - v.factor ** 3),
      equation("big volume = small volume × volume ratio", ["bigMl", "holds", "cubed"], (v) => v.bigMl - v.holds * v.cubed),
      equation("litres = millilitres ÷ 1000", ["litres", "bigMl"], (v) => v.litres * 1000 - v.bigMl),
    ],
    relations: holdsRelation("big volume = small volume × (scale factor)³", ["big volume = small volume × scale factor", "Volume has three lengths multiplied together, so scaling every length by k scales the volume by k³."], ["big volume = small volume × (scale factor)²", "A square is for areas. Volume has three dimensions."]),
    steps: [
      worked(`Every length on the big ${t.item} is the same number of times longer, so compare the heights.`, factorWork, factor.value, "ratio", "factor", { show: "k = H ÷ h", wrong: [[`${num(small.value)} ÷ ${num(large.value)}`, "That is upside down: the big one is taller, so the factor is more than 1."]] }),
      worked("Scale a length by k and a volume grows by k × k × k.", cubedWork, cubed.value, "ratio", "cubed", { show: "volume ratio = k³", wrong: [[`${num(printedFactor)}^2`, "A square is for areas. A volume grows by the cube."], [`${num(printedFactor)} × 3`, "Cubing is multiplying the factor by itself three times, not by 3."]] }),
      worked("Multiply the small one's volume by that ratio, then change millilitres into litres.", `${num(holds.value)} × ${num(printedCubed)} ÷ 1000`, litres.value, "l", "litres", {
        wrong: wrongs([`${num(holds.value)} × ${num(printedCubed)}`, "That is in millilitres. The question asks for litres: divide by 1000."], [`${num(holds.value)} × ${num(printedFactor)} ÷ 1000`, "That multiplies by k, not k³."]),
      }),
    ],
    idea: "Scaling every length by k multiplies areas by k² and volumes by k³.",
    hints: ["How many times taller is the big one?", "A volume has three dimensions, so it grows by that factor cubed.", "Change millilitres into litres at the end: 1000 ml make a litre."],
    mistakes: mistakesFor(litres.value, [
      mistake((holds.value * scale) / 1000, "That scales the volume by k, as if the container only grew taller.", 2),
      mistake((holds.value * scale ** 2) / 1000, "That scales the volume by k², which is how an area grows.", 2),
      mistake(printedBig, "That is still in millilitres. Change it to litres.", 2),
    ]),
    keyWords: ["same shape", "scaled up", "tall"],
    scene: { groups: [], props: props(...tinProp(t.item, "measuring-jug")), caption: `A ${t.item} scaled up ${scale} times`, people: c.people },
    diagram: tinsDiagram(small, large, { label: `${measureText(holds.value, "ml")} → ?`, ref: litres.id }),
  });
}

function scaledLabel(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const { t, scale, small, large, factor, mass, factorWork } = sameShape(kit);
  const radius = onGrid(ctx.rng, 3, 5, 0.5);
  const label = quantity("label", `area of the small ${t.item}'s label`, Math.round((2 * Math.PI * radius * small.value) / 5) * 5, "cm2");
  const squared = quantity("squared", "how many times larger the big label is", scale ** 2, "ratio", "between");
  const bigLabel = quantity("bigLabel", "area of the big label", label.value * squared.value, "cm2", "asked");
  const printedFactor = carried(factorWork);
  const squaredWork = `${num(printedFactor)}^2`;
  const printedSquared = carried(squaredWork);
  return finish({
    story: [
      para`${introduce(c, w)} has two ${t.item}s of ${t.contents}, made in exactly the same shape. The small ${t.item} is ${given(small)} tall and weighs ${given(mass)}, and the label that wraps round its side has an area of ${given(label)}.`,
      para`The big ${t.item} is ${given(large)} tall, and every length on it is scaled up by the same amount. Its label also wraps round the side with no overlap.`,
    ],
    question: para`What ${askedRun("area")} does the big label have, in square centimetres?`,
    quantities: [small, large, label, mass, factor, squared, bigLabel],
    asked: bigLabel,
    equations: [
      equation("scale factor = big height ÷ small height", ["factor", "large", "small"], (v) => v.factor * v.small - v.large),
      equation("area ratio = scale factor²", ["squared", "factor"], (v) => v.squared - v.factor ** 2),
      equation("big label = small label × area ratio", ["bigLabel", "label", "squared"], (v) => v.bigLabel - v.label * v.squared),
    ],
    relations: holdsRelation("big area = small area × (scale factor)²", ["big area = small area × scale factor", "An area has two lengths multiplied together, so scaling every length by k scales the area by k²."], ["big area = small area × (scale factor)³", "A cube is for volumes. An area has two dimensions."]),
    steps: [
      worked(`Every length on the big ${t.item} is the same number of times longer, so compare the heights.`, factorWork, factor.value, "ratio", "factor", { show: "k = H ÷ h", wrong: [[`${num(small.value)} ÷ ${num(large.value)}`, "That is upside down: the big one is taller, so the factor is more than 1."]] }),
      worked("Scale a length by k and an area grows by k × k.", squaredWork, squared.value, "ratio", "squared", { show: "area ratio = k²", wrong: [[`${num(printedFactor)}^3`, "A cube is for volumes. An area grows by the square."], [`${num(printedFactor)} × 2`, "Squaring is multiplying the factor by itself, not doubling it."]] }),
      worked("Multiply the small label's area by that ratio.", `${num(label.value)} × ${num(printedSquared)}`, bigLabel.value, "cm2", "bigLabel", {
        wrong: wrongs([`${num(label.value)} × ${num(printedFactor)}`, "That multiplies by k, not k²."], [`${num(label.value)} + ${num(printedSquared)}`, "A ratio multiplies the area. It isn't added to it."]),
      }),
    ],
    idea: "Scaling every length by k multiplies areas by k² and volumes by k³.",
    hints: ["How many times taller is the big one?", "An area has two dimensions, so it grows by that factor squared.", "Multiply the small label's area by the result."],
    mistakes: mistakesFor(bigLabel.value, [
      mistake(label.value * scale, "That scales the area by k, as if only one length had grown.", 2),
      mistake(label.value * scale ** 3, "That scales the area by k³, which is how a volume grows.", 2),
      mistake(label.value * scale * 2, "That doubles the factor instead of squaring it.", 1),
    ]),
    keyWords: ["same shape", "label", "scaled up"],
    scene: { groups: [], props: props(...tinProp(t.item, "tape-measure")), caption: `A label scaled up ${scale} times`, people: c.people },
    diagram: tinsDiagram(small, large, { label: `${measureText(label.value, "cm2")} → ?`, ref: bigLabel.id }),
  });
}

/* ---------- The generator ---------- */

type CompositeFrame = "silo-cone" | "silo-dome" | "bullet" | "capsule" | "balloons" | "scale-volume" | "scale-label";

const BUILDERS: Record<CompositeFrame, (kit: Kit) => Draft> = {
  "silo-cone": siloCone,
  "silo-dome": siloDome,
  bullet,
  capsule,
  balloons,
  "scale-volume": scaledVolume,
  "scale-label": scaledLabel,
};

const composite: Generator = {
  id: "high.solids.composite",
  level: "high",
  topic: TOPIC,
  title: "Composite solids",
  frames: Object.keys(BUILDERS),
  frameWorlds: {
    "silo-cone": worldsOf(SILOS),
    "silo-dome": worldsOf(DOMED),
    bullet: worldsOf(BULLETS),
    capsule: worldsOf(CAPSULES),
    balloons: worldsOf(BALLOON_WORLDS),
    "scale-volume": worldsOf(TINS),
    "scale-label": worldsOf(TINS),
  },
  make: (ctx, frame) => BUILDERS[frame as CompositeFrame](kitFor(ctx)),
};

export const COMPOSITE: Generator[] = [composite];
