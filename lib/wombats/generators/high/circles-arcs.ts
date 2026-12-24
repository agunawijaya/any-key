import { asked, between, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import type { Draft, Generator, Run, Step } from "../../types";
import type { WorldId } from "../../worlds";
import { carried, circleDiagram, circumferenceOf, finish, kitFor, measureText, props, roundThing, sizeMark, type Kit, type Round } from "./circles-kit";
import { degreesText, mistakesFor, num, onGrid, toDegrees } from "./mechanics-kit";

/*
 * Arcs and sectors: a slice of something round is the same share of the
 * whole as its angle is of a full turn. The stories cut pizzas,
 * sweep a wiper, water a garden, space guests round a table and time a
 * runner on a bend; the question asks for the arc, the area, the angle or a
 * time that follows from them, in degrees and in radians.
 */

const TOPIC = "circles";

/** "has a radius of 15 cm" or "is 30 cm across", whichever way the story measures its round thing. */
const sizeRuns = (r: Round): Run[] => (r.kind === "radius" ? ["has a radius of ", given(r.q)] : ["is ", given(r.q), " across"]);

/* ---------- Arc length from the angle: a wedge of pizza ---------- */

function pizzaCrust({ ctx, c, w }: Kit): Draft {
  const pizza = roundThing(ctx.rng, { min: 9, max: 20, step: 1, unit: "cm", radiusLabel: "radius of the pizza", diameterLabel: "width of the pizza" });
  const angle = quantity("angle", "angle of the wedge at the middle", onGrid(ctx.rng, 25, 135, 5), "deg");
  const weight = quantity("weight", "mass of the whole pizza", onGrid(ctx.rng, 300, 900, 50), "g", "distractor");
  const whole = circumferenceOf(pizza, "cm");
  const arc = quantity("arc", "length of the crust on the wedge", (whole.circ.value * angle.value) / 360, "cm", "asked");
  const circ = carried(whole.step.work);
  const slip =
    pizza.kind === "radius"
      ? mistake(arc.value / 2, "That is π × r, only half the way round, so the crust comes out half as long as it should.", 0)
      : mistake(arc.value * 2, "That uses the distance across as the radius in 2πr, which doubles everything.", 0);
  return finish({
    story: [
      para`${c.friend.run} cuts a round pizza ${w.at}. The pizza ${sizeRuns(pizza)} and weighs ${given(weight)}.`,
      para`${c.friend.They} ${c.friend.does("slice")} out a wedge, with its point at the middle of the pizza and the two straight cuts making an ${key("angle")} of ${given(angle)}. The wedge's outer edge is a curved ${key("crust")}.`,
    ],
    question: para`How long is the ${asked("crust")} on the wedge?`,
    quantities: [pizza.q, angle, weight, whole.circ, arc],
    asked: arc,
    equations: [whole.equation, equation("arc = (angle ÷ 360) × circumference", ["arc", "angle", "circ"], (v) => v.arc * 360 - v.angle * v.circ)],
    relations: relations("arc = (angle ÷ 360) × circumference", ["arc = (360 ÷ angle) × circumference", "That share is upside down: a wedge is only part of the circle, so its crust is shorter than the whole way round."], ["arc = (angle ÷ 360) × π × radius²", "That is the wedge's area. A crust is a length."]),
    steps: [
      whole.step,
      {
        ...step("The wedge takes its angle out of the 360° of a full turn, so it gets that share of the way round.", `${num(circ)} × ${num(angle.value)} ÷ 360`, arc.value, "cm", "arc"),
        show: "arc = (angle ÷ 360) × C",
        wrong: [
          [`${num(circ)} × ${num(angle.value)} ÷ 180`, "A full turn is 360°, not 180°."],
          [`${num(circ)} × 360 ÷ ${num(angle.value)}`, "That share is upside down: the wedge is smaller than the whole pizza."],
        ],
      },
    ],
    idea: "An arc is the same fraction of the circumference as its angle is of a full turn: arc = (angle ÷ 360) × 2πr.",
    hints: ["What share of a whole turn is the wedge? A full turn is 360°.", "The crust is that same share of the way round the pizza. How far is it all the way round?", "Find the circumference first, then take the wedge's share of it."],
    mistakes: mistakesFor(arc.value, [
      mistake(whole.circ.value, "That is the whole way round the pizza. The wedge only gets its share of the crust.", 1),
      slip,
      mistake((whole.circ.value * angle.value) / 180, "That divides by 180, but a full turn is 360°.", 1),
    ]),
    keyWords: ["angle", "crust", "wedge"],
    scene: { groups: [], props: props("pizza"), caption: `A wedge of ${angle.value}° from a pizza`, people: c.people },
    diagram: circleDiagram({ radius: pizza.radius, unit: "cm", show: pizza.kind, measure: sizeMark(pizza, "cm"), sector: { degrees: angle.value, angle: { label: degreesText(angle.value), ref: "angle" }, arc: { label: "?", ref: "arc" } } }),
  });
}

/* ---------- Sector area from the angle: a sprinkler's reach ---------- */

const GARDEN_WORLDS: WorldId[] = ["farm", "school", "hospital", "football", "bakery", "market", "harbour", "music-hall", "kitchen", "garage", "rainforest"];

function sprinklerPatch({ ctx, c, w }: Kit): Draft {
  const reach = quantity("reach", "distance the water reaches", onGrid(ctx.rng, 3, 12, 0.5), "m");
  const angle = quantity("angle", "angle the sprinkler swings through", onGrid(ctx.rng, 40, 270, 10), "deg");
  const flow = quantity("flow", "flow of water through the sprinkler", onGrid(ctx.rng, 8, 30, 2), "lmin", "distractor");
  const disc = quantity("disc", "area of the full circle of water", Math.PI * reach.value ** 2, "m2", "between");
  const patch = quantity("patch", "area of the garden the sprinkler waters", (disc.value * angle.value) / 360, "m2", "asked");
  const discStep = { ...step("If it turned all the way round, the water would cover a full circle of that radius.", `π × ${num(reach.value)}^2`, disc.value, "m2", "disc"), show: "A = πr²", wrong: [[`2 × π × ${num(reach.value)}`, "That is the circumference, a length, not an area."], [`π × 2 × ${num(reach.value)}`, "The radius is squared in an area, not doubled."]] as [string, string][] };
  const full = carried(discStep.work);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, connects a sprinkler to the garden tap ${w.at}. Water runs through it at ${given(flow)}.`,
      para`The sprinkler sits at one corner of a flower bed and swings back and forth through an ${key("angle")} of ${given(angle)}. In every direction it faces, the water lands up to ${given(reach)} away.`,
    ],
    question: para`What ${asked("area")} of the garden does the sprinkler water?`,
    quantities: [reach, angle, flow, disc, patch],
    asked: patch,
    equations: [equation("circle area = π × reach²", ["disc", "reach"], (v) => v.disc - Math.PI * v.reach ** 2), equation("watered area = (angle ÷ 360) × circle area", ["patch", "angle", "disc"], (v) => v.patch * 360 - v.angle * v.disc)],
    relations: relations("area = (angle ÷ 360) × π × reach²", ["area = (angle ÷ 360) × 2 × π × reach", "That is the length of the curved edge. An area has the radius squared in it."], ["area = π × reach²", "That would be the area if the sprinkler turned through a full circle."]),
    steps: [
      discStep,
      { ...step("It only swings through part of a turn, so it waters that share of the circle.", `${num(full)} × ${num(angle.value)} ÷ 360`, patch.value, "m2", "patch"), show: "area = (angle ÷ 360) × πr²", wrong: [[`${num(full)} × 360 ÷ ${num(angle.value)}`, "That share is upside down: the patch is smaller than the full circle."]] },
    ],
    idea: "A sector's area is the same share of the circle's area as its angle is of a full turn: (angle ÷ 360) × πr².",
    hints: ["Picture the area it would water if the sprinkler turned through a full circle.", "How much of a full turn does it actually swing through?", "Find the full circle's area first, then take that share of it."],
    mistakes: mistakesFor(patch.value, [
      mistake(disc.value, "That is the whole circle. The sprinkler only waters the share its angle covers.", 1),
      mistake((2 * Math.PI * reach.value * angle.value) / 360, "That finds the curved edge's length. An area needs πr², not 2πr.", 0),
      mistake((Math.PI * (2 * reach.value) ** 2 * angle.value) / 360, "That doubles the reach before squaring it. The reach is already the radius.", 0),
    ]),
    keyWords: ["angle", "sprinkler", "flower bed"],
    scene: { groups: [], props: props("garden-bed"), caption: `A sprinkler swinging through ${angle.value}°`, people: c.people },
    diagram: circleDiagram({ radius: reach.value, unit: "m", show: "radius", measure: sizeMark({ q: reach, kind: "radius", radius: reach.value }, "m"), sector: { degrees: angle.value, angle: { label: degreesText(angle.value), ref: "angle" }, area: { label: "?", ref: "patch" } } }),
  });
}

/* ---------- Radians: the area a wiper sweeps ---------- */

const BUS_WORLDS: WorldId[] = ["garage", "school", "market", "harbour", "football", "hospital", "circus", "farm"];

function wiperSweep({ ctx, c, w }: Kit): Draft {
  const blade = quantity("blade", "length of the wiper blade", between(ctx.rng, 38, 72), "cm");
  const angle = quantity("angle", "angle the wiper sweeps through", onGrid(ctx.rng, 1.6, 2.6, 0.1), "rad");
  const rate = quantity("rate", "number of sweeps each minute", between(ctx.rng, 30, 70), "permin", "distractor");
  const square = quantity("square", "square of the blade's length", blade.value ** 2, "cm2", "between");
  const swept = quantity("swept", "area of the windscreen the blade sweeps", 0.5 * angle.value * square.value, "cm2", "asked");
  const squareStep = { ...step("The blade is the radius of the sector it sweeps, so square its length.", `${num(blade.value)}^2`, square.value, "cm2", "square"), show: "r²", wrong: [[`2 × ${num(blade.value)}`, "Squaring multiplies the length by itself, not by 2."]] as [string, string][] };
  const squared = carried(squareStep.work);
  return finish({
    story: [
      para`The bus ${w.at} has a single windscreen wiper, pivoting at the bottom of the glass. The blade runs the whole length of its arm and is ${given(blade)} long.`,
      para`On its slowest setting it makes ${given(rate, `${rate.value} sweeps a minute`)}. Each sweep carries the blade through an ${key("angle")} of ${given(angle)}.`,
    ],
    question: para`What ${asked("area")} of the windscreen does the blade sweep clean, in square centimetres?`,
    quantities: [blade, angle, rate, square, swept],
    asked: swept,
    equations: [equation("square = blade²", ["square", "blade"], (v) => v.square - v.blade ** 2), equation("area = ½ × angle × blade²", ["swept", "angle", "square"], (v) => v.swept - 0.5 * v.angle * v.square)],
    relations: relations("area = ½ × blade² × angle (angle in radians)", ["area = blade × angle", "That is the length of the arc the tip draws, not the area the blade sweeps."], ["area = π × blade² × angle", "A full circle would be πr². With the angle in radians the sector is ½r²θ."]),
    steps: [
      squareStep,
      { ...step("The sector's area is half the radius squared times the angle in radians.", `0.5 × ${num(angle.value)} × ${num(squared)}`, swept.value, "cm2", "swept"), show: "A = ½ r² θ", wrong: [[`${num(angle.value)} × ${num(squared)}`, "That leaves out the ½ in ½r²θ."], [`0.5 × ${num(angle.value)} × ${num(blade.value)}`, "That forgets that the radius is squared."]] },
    ],
    idea: "With the angle in radians, a sector's area is ½r²θ and its arc is rθ.",
    hints: ["The wiper pivots at one end, so the area it sweeps is a sector with the blade as its radius.", "The angle is in radians already, so there is no 360 in this one.", "The area of a sector is ½ × radius² × angle."],
    mistakes: mistakesFor(swept.value, [
      mistake(angle.value * square.value, "That leaves out the ½. The sector is half of r² × θ.", 1),
      mistake(0.5 * angle.value * blade.value, "That forgets to square the blade's length.", 0),
      mistake(Math.PI * square.value, "That is the area of a whole circle, but the blade only sweeps part of one.", 1),
    ]),
    keyWords: ["wiper", "blade", "angle"],
    scene: { groups: [], props: props("bus"), caption: `A ${blade.value} cm blade sweeping ${angle.value} rad`, people: c.people },
    diagram: circleDiagram({ radius: blade.value, unit: "cm", show: "radius", measure: sizeMark({ q: blade, kind: "radius", radius: blade.value }, "cm"), sector: { degrees: toDegrees(angle.value), angle: { label: measureText(angle.value, "rad"), ref: "angle" }, area: { label: "?", ref: "swept" } } }),
  });
}

/* ---------- The angle from an arc: guests round a table ---------- */

function tableSpacing({ ctx, c, w }: Kit): Draft {
  const table = roundThing(ctx.rng, { min: 0.75, max: 1.6, step: 0.05, unit: "m", radiusLabel: "radius of the table", diameterLabel: "width of the table" });
  // The edge each guest gets is kept between about a third of a radian and a little over one and a half.
  const room = (share: number) => Math.round((table.radius * share) / 0.05) * 0.05;
  const edge = quantity("edge", "length of table edge for each guest", onGrid(ctx.rng, room(0.35), room(1.6), 0.05), "m");
  const thickness = quantity("thickness", "thickness of the table top", between(ctx.rng, 3, 6), "cm", "distractor");
  const whole = circumferenceOf(table, "m");
  const angle = quantity("angle", "angle each guest's place makes at the middle", (edge.value / whole.circ.value) * 360, "deg", "asked");
  const circ = carried(whole.step.work);
  const slip =
    table.kind === "radius"
      ? mistake(angle.value * 2, "That divides by π × r, only half the way round the table, so the angle comes out twice too big.", 1)
      : mistake(angle.value / 2, "That uses the distance across as the radius in 2πr, so the way round is twice too long.", 0);
  return finish({
    story: [
      para`A round table ${w.at} ${sizeRuns(table)}, and its top is ${given(thickness)} thick. ${c.friend.run} is laying places for a party, and every guest gets an equal stretch of the table's curved edge, ${given(edge)} long.`,
      para`If you drew a line from the middle of the table to each end of a guest's stretch of edge, the two lines would make an ${key("angle")}.`,
    ],
    question: para`How big is that ${asked("angle")}, in degrees?`,
    quantities: [table.q, edge, thickness, whole.circ, angle],
    asked: angle,
    equations: [whole.equation, equation("angle = (arc ÷ circumference) × 360", ["angle", "edge", "circ"], (v) => v.angle * v.circ - v.edge * 360)],
    relations: relations("angle = (arc ÷ circumference) × 360", ["angle = (circumference ÷ arc) × 360", "That ratio is upside down: a guest's stretch is a small part of the whole edge."], ["angle = arc ÷ circumference", "That is the share of the table's edge, not yet an angle. It still needs multiplying by 360."]),
    steps: [
      whole.step,
      { ...step("A guest's stretch is a share of the whole edge, and the angle is the same share of a full turn.", `${num(edge.value)} ÷ ${num(circ)} × 360`, angle.value, "deg", "angle"), show: "angle = (arc ÷ C) × 360°", wrong: [[`${num(edge.value)} ÷ ${num(circ)}`, "That is the share, not the angle. A full turn is 360°."], [`${num(circ)} ÷ ${num(edge.value)} × 360`, "That has the share upside down."]] },
    ],
    idea: "An arc and its angle are the same share of the whole: angle ÷ 360 = arc ÷ circumference.",
    hints: ["What share of the table's whole edge does one guest get?", "A full turn at the middle is 360°. The angle is the same share of it.", "Find the circumference first, then divide the stretch by it and multiply by 360."],
    mistakes: mistakesFor(angle.value, [
      slip,
      mistake((edge.value / whole.circ.value) * 100, "That is the share of the edge as a percentage. The question asks for degrees, so multiply the share by 360 instead.", 1),
      mistake(whole.circ.value / edge.value, "That is the number of guests who fit round the table, not the angle for one of them.", 1),
    ]),
    keyWords: ["round table", "edge", "angle"],
    scene: { groups: [], props: props("round-table"), caption: `${edge.value} m of edge for each guest`, people: c.people },
    diagram: circleDiagram({ radius: table.radius, unit: "m", show: table.kind, measure: sizeMark(table, "m"), sector: { degrees: angle.value, angle: { label: "?", ref: "angle" }, arc: { label: measureText(edge.value, "m"), ref: "edge" } } }),
  });
}

/* ---------- Radians from an arc: a path round a pond ---------- */

const POND_WORLDS: WorldId[] = ["farm", "school", "hospital", "football", "market", "rainforest", "bakery", "music-hall", "garage", "construction"];

function pondPath({ ctx, c, w }: Kit): Draft {
  const pond = roundThing(ctx.rng, { min: 12, max: 40, step: 1, unit: "m", radiusLabel: "radius of the pond", diameterLabel: "width of the pond" });
  const path = quantity("path", "length of the path along the bank", between(ctx.rng, Math.ceil(pond.radius * 0.7), Math.floor(pond.radius * 3)), "m");
  const depth = quantity("depth", "depth of the pond at its middle", onGrid(ctx.rng, 1, 3, 0.1), "m", "distractor");
  const angle = quantity("angle", "angle the path makes at the middle of the pond", path.value / pond.radius, "rad", "asked");
  const radius = quantity("radius", "radius of the pond", pond.radius, "m", "between");
  const needsRadius = pond.kind === "diameter";
  const finalStep: Step = { ...step("In radians, an arc is the angle times the radius, so the angle is the arc divided by the radius.", `${num(path.value)} ÷ ${num(pond.radius)}`, angle.value, "rad", "angle"), show: "θ = s ÷ r (in radians)", wrong: [[`${num(path.value)} × ${num(pond.radius)}`, "That multiplies, which turns an angle into a length. The angle is the arc divided by the radius."], [`${num(path.value)} ÷ ${num(pond.radius)} × 360`, "That is heading for degrees, and the 360 does not belong in a radian answer."]] };
  return finish({
    story: [
      para`A round pond ${w.at} ${sizeRuns(pond)}, and it is ${given(depth)} deep at its middle. ${c.local.name}, ${c.local.role}, walks ${c.local.their} ${c.thing.name} along a footpath that follows the water's edge for ${given(path)}.`,
      para`Two lines drawn from the middle of the pond to the two ends of that path would make an ${key("angle")}.`,
    ],
    question: para`What is that ${asked("angle")}, in radians?`,
    quantities: needsRadius ? [pond.q, path, depth, radius, angle] : [pond.q, path, depth, angle],
    asked: angle,
    equations: [...(needsRadius ? [equation("radius = diameter ÷ 2", ["radius", "diameter"], (v) => v.radius * 2 - v.diameter)] : []), equation("arc = radius × angle (radians)", ["path", "radius", "angle"], (v) => v.path - v.radius * v.angle)],
    relations: relations("angle = arc ÷ radius", ["angle = arc × radius", "Multiplying would give a length, not an angle."], ["angle = (arc ÷ circumference) × 360", "That finds degrees. The question asks for radians."]),
    steps: needsRadius ? [{ ...step("The pond is measured across, so halve that to get the radius.", `${num(pond.q.value)} ÷ 2`, pond.radius, "m", "radius"), wrong: [[`${num(pond.q.value)} × 2`, "Half of the width is the radius, so halve it rather than double it."]] }, finalStep] : [finalStep],
    idea: "An angle in radians is the arc length divided by the radius, so one radian is the angle whose arc is as long as the radius.",
    hints: ["Radians count how many radius-lengths fit along the arc.", "You need the radius, which is half the distance across.", "Divide the path's length by the radius."],
    mistakes: mistakesFor(angle.value, [
      mistake(toDegrees(angle.value), "That is the angle in degrees. The question asks for radians, which is just arc ÷ radius.", needsRadius ? 1 : 0),
      mistake(path.value / pond.q.value, needsRadius ? "That divides by the distance across instead of the radius." : "That divides by the radius twice over.", needsRadius ? 1 : 0),
      mistake(pond.radius / path.value, "That has the division upside down: the angle is the arc over the radius.", needsRadius ? 1 : 0),
    ]),
    keyWords: ["pond", "path", "angle"],
    scene: { groups: [], props: props("round-pond"), caption: `A path of ${path.value} m round a pond`, people: c.people },
    diagram: circleDiagram({ radius: pond.radius, unit: "m", show: pond.kind, measure: sizeMark(pond, "m"), sector: { degrees: toDegrees(angle.value), angle: { label: "?", ref: "angle" }, arc: { label: measureText(path.value, "m"), ref: "path" } } }),
  });
}

/* ---------- The angle from an area: a slice of a cake ---------- */

function cakeSlice({ ctx, c, w }: Kit): Draft {
  const cake = roundThing(ctx.rng, { min: 8, max: 16, step: 1, unit: "cm", radiusLabel: "radius of the cake", diameterLabel: "width of the cake" });
  const share = onGrid(ctx.rng, 0.1, 0.4, 0.01);
  const area = quantity("area", "area of the top of the slice", Number((share * Math.PI * cake.radius ** 2).toFixed(0)), "cm2");
  const height = quantity("height", "height of the cake", between(ctx.rng, 5, 11), "cm", "distractor");
  const whole = quantity("whole", "area of the top of the whole cake", Math.PI * cake.radius ** 2, "cm2", "between");
  const angle = quantity("angle", "angle of the slice at the middle", (area.value / whole.value) * 360, "deg", "asked");
  const topWork = cake.kind === "radius" ? `π × ${num(cake.q.value)}^2` : `π × (${num(cake.q.value)} ÷ 2)^2`;
  const topEquation = cake.kind === "radius" ? equation("whole top = π × radius²", ["whole", "radius"], (v) => v.whole - Math.PI * v.radius ** 2) : equation("whole top = π × (diameter ÷ 2)²", ["whole", "diameter"], (v) => v.whole - Math.PI * (v.diameter / 2) ** 2);
  const topWrong: [string, string][] = cake.kind === "radius" ? [[`2 × π × ${num(cake.q.value)}`, "That is the circumference, a length, not the area of the top."], [`π × 2 × ${num(cake.q.value)}`, "The radius is squared in an area, not doubled."]] : [[`π × ${num(cake.q.value)}^2`, "That uses the distance across as the radius. The radius is half of it."], [`2 × π × (${num(cake.q.value)} ÷ 2)`, "That is the circumference, a length, not an area."]];
  const slip =
    cake.kind === "radius"
      ? mistake((area.value / (2 * Math.PI * cake.radius)) * 360, "That divides by the circumference, 2πr, which is a length. An area goes with πr².", 0)
      : mistake(angle.value / 4, "That uses the distance across as the radius in πr², which makes the whole top four times too big, so the angle comes out four times too small. Halve the width first.", 0);
  const whole2 = carried(topWork);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, bakes a round, deep cake ${w.at}. It ${sizeRuns(cake)} and stands ${given(height)} tall, and ${c.local.they} ${c.local.does("cut")} a slice for ${c.friend.run}.`,
      para`The slice is a wedge with its point at the middle of the cake. Seen from above, its top has an area of ${given(area)}.`,
    ],
    question: para`What ${asked("angle")}, in degrees, does the point of the slice make?`,
    quantities: [cake.q, area, height, whole, angle],
    asked: angle,
    equations: [topEquation, equation("angle = (slice area ÷ whole area) × 360", ["angle", "area", "whole"], (v) => v.angle * v.whole - v.area * 360)],
    relations: relations("angle = (slice area ÷ whole area) × 360", ["angle = (slice area ÷ circumference) × 360", "A circumference is a length, and the slice's top is an area, so they cannot be compared."], ["angle = (whole area ÷ slice area) × 360", "That ratio is upside down: the slice is smaller than the whole top."]),
    steps: [
      { ...step("First find the area of the top of the whole cake.", topWork, whole.value, "cm2", "whole"), show: "A = πr²", wrong: topWrong },
      { ...step("The slice is a share of the whole top, and its angle is the same share of a full turn.", `${num(area.value)} ÷ ${num(whole2)} × 360`, angle.value, "deg", "angle"), show: "angle = (slice ÷ whole) × 360°", wrong: [[`${num(area.value)} ÷ ${num(whole2)}`, "That is the share, not yet an angle. Multiply it by 360."], [`${num(whole2)} ÷ ${num(area.value)} × 360`, "That has the share upside down."]] },
    ],
    idea: "The slice's area and its angle are the same share of their wholes: angle ÷ 360 = slice area ÷ πr².",
    hints: ["Work out the area of the whole top of the cake first.", "What share of the whole top is the slice?", "That same share of 360° is the angle."],
    mistakes: mistakesFor(angle.value, [
      slip,
      mistake((area.value / whole.value) * 180, "That takes the share of 180°. A full turn is 360°.", 1),
      mistake(whole.value / area.value, "That is how many slices like this would make the whole cake, not the angle of one.", 1),
    ]),
    keyWords: ["cake", "slice", "area"],
    scene: { groups: [], props: props("cake"), caption: `A slice with a top of ${area.value} cm²`, people: c.people },
    diagram: circleDiagram({ radius: cake.radius, unit: "cm", show: cake.kind, measure: sizeMark(cake, "cm"), sector: { degrees: angle.value, angle: { label: "?", ref: "angle" }, area: { label: measureText(area.value, "cm2"), ref: "area" } } }),
  });
}

/* ---------- Radians and time: a runner on the bend ---------- */

const TRACK_WORLDS: WorldId[] = ["football", "school", "farm", "rainforest", "hospital"];

function trackBend({ ctx, c, w }: Kit): Draft {
  const radius = quantity("radius", "radius of the bend", between(ctx.rng, 28, 45), "m");
  const angle = quantity("angle", "angle the bend turns through", onGrid(ctx.rng, 0.8, 3.1, 0.1), "rad");
  const speed = quantity("speed", "speed of the runner", onGrid(ctx.rng, 3.5, 8, 0.1), "ms");
  const lane = quantity("lane", "width of a lane", onGrid(ctx.rng, 1.1, 1.3, 0.01), "m", "distractor");
  const bend = quantity("bend", "length of the bend", radius.value * angle.value, "m", "between");
  const time = quantity("time", "time to run the bend", bend.value / speed.value, "s", "asked");
  const bendWork = `${num(radius.value)} × ${num(angle.value)}`;
  const length = carried(bendWork);
  return finish({
    story: [
      para`The running track ${w.at} has lanes ${given(lane)} wide. Where the track curves round at one end, the inside lane is part of a circle of radius ${given(radius)}, and the curve turns through an ${key("angle")} of ${given(angle)}.`,
      para`${c.friend.run} jogs round that bend at a steady ${given(speed)}, keeping to the inside lane.`,
    ],
    question: para`How long does the ${asked("bend")} take to run?`,
    quantities: [radius, angle, speed, lane, bend, time],
    asked: time,
    equations: [equation("bend = radius × angle (radians)", ["bend", "radius", "angle"], (v) => v.bend - v.radius * v.angle), equation("time = bend ÷ speed", ["time", "bend", "speed"], (v) => v.time * v.speed - v.bend)],
    relations: relations("time = (radius × angle) ÷ speed", ["time = (2 × π × radius × angle) ÷ speed", "A radian angle already holds the 2π, so the arc is just radius × angle."], ["time = speed ÷ (radius × angle)", "Dividing the other way round would give a number that gets smaller as the bend gets longer."]),
    steps: [
      { ...step("With the angle in radians, the length of the curve is the radius times the angle.", bendWork, bend.value, "m", "bend"), show: "s = rθ", wrong: [[`2 × π × ${num(radius.value)} × ${num(angle.value)}`, "The 2π is already part of how radians work, so it isn't needed again."], [`${num(radius.value)} ÷ ${num(angle.value)}`, "An arc is the radius times the angle, not divided by it."]] },
      { ...step("Time is distance divided by speed.", `${num(length)} ÷ ${num(speed.value)}`, time.value, "s", "time"), wrong: [[`${num(length)} × ${num(speed.value)}`, "Multiplying gives a distance times a speed, not a time."]] },
    ],
    idea: "In radians, an arc is the radius times the angle (s = rθ), and time is distance over speed.",
    hints: ["First find how long the curve of the bend is. The angle is in radians.", "Arc length in radians is the radius times the angle.", "Then divide the length of the bend by the runner's speed."],
    mistakes: mistakesFor(time.value, [
      mistake((2 * Math.PI * radius.value * angle.value) / speed.value, "That puts a 2π into the arc, but radians already carry it.", 0),
      mistake(radius.value / speed.value, "That leaves the angle out of the arc length.", 0),
      mistake((bend.value * speed.value), "That multiplies by the speed. Time is distance divided by speed.", 1),
    ]),
    keyWords: ["running track", "angle", "bend"],
    scene: { groups: [], props: props("running-track"), caption: `A bend of radius ${radius.value} m turning through ${angle.value} rad`, people: c.people },
    diagram: circleDiagram({ radius: radius.value, unit: "m", show: "radius", measure: sizeMark({ q: radius, kind: "radius", radius: radius.value }, "m"), sector: { degrees: toDegrees(angle.value), angle: { label: measureText(angle.value, "rad"), ref: "angle" }, arc: { label: "bend: t = ?", ref: "time" } } }),
  });
}

/* ---------- Degrees, conversions and time: round a roundabout ---------- */

const ROAD_WORLDS: WorldId[] = ["garage", "school", "market", "harbour", "football", "hospital", "construction", "farm", "bakery"];

function roundaboutRoute({ ctx, c, w }: Kit): Draft {
  const radius = quantity("radius", "radius of the roundabout", between(ctx.rng, 12, 32), "m");
  const angle = quantity("angle", "angle between the entrance and the exit", onGrid(ctx.rng, 60, 270, 10), "deg");
  const speed = quantity("speed", "speed of the car", between(ctx.rng, 14, 30), "kmh");
  const mass = quantity("mass", "mass of the car", onGrid(ctx.rng, 900, 1800, 50), "kg", "distractor");
  const arc = quantity("arc", "distance driven round the roundabout", (angle.value / 360) * 2 * Math.PI * radius.value, "m", "between");
  const metres = quantity("metres", "speed of the car in metres a second", speed.value / 3.6, "ms", "between");
  const time = quantity("time", "time spent on the roundabout", arc.value / metres.value, "s", "asked");
  const routeWork = `${num(angle.value)} ÷ 360 × 2 × π × ${num(radius.value)}`;
  const paceWork = `${num(speed.value)} ÷ 3.6`;
  const route = carried(routeWork);
  const pace = carried(paceWork);
  return finish({
    story: [
      para`${c.friend.run} is driven round a roundabout ${w.at} in a car that weighs ${given(mass)}. The roundabout is a perfect circle with a radius of ${given(radius)}.`,
      para`The car goes in at the entrance, follows the curve and leaves by an exit that lies ${given(angle)} round from the entrance, measured at the centre of the roundabout. It holds a steady ${given(speed)} all the way.`,
    ],
    question: para`How many ${asked("seconds")} does the car spend on the roundabout?`,
    quantities: [radius, angle, speed, mass, arc, metres, time],
    asked: time,
    equations: [
      equation("arc = (angle ÷ 360) × 2πr", ["arc", "angle", "radius"], (v) => v.arc - (v.angle / 360) * 2 * Math.PI * v.radius),
      equation("speed in m/s = speed in km/h ÷ 3.6", ["metres", "speed"], (v) => v.metres * 3.6 - v.speed),
      equation("time = arc ÷ speed", ["time", "arc", "metres"], (v) => v.time * v.metres - v.arc),
    ],
    relations: relations("time = arc ÷ speed in m/s", ["time = arc ÷ speed in km/h", "The arc is in metres, so the speed has to be in metres a second too."], ["time = circumference ÷ speed", "The car only drives part of the way round, so it needs the arc, not the whole circumference."]),
    steps: [
      { ...step("The car drives the share of the circle that its angle covers.", routeWork, arc.value, "m", "arc"), show: "arc = (angle ÷ 360) × 2πr", wrong: [[`${num(angle.value)} ÷ 360 × π × ${num(radius.value)}`, "That is half the circumference's worth: the circle's whole way round is 2πr."], [`${num(angle.value)} × 2 × π × ${num(radius.value)}`, "The angle has to be divided by 360 to make it a share of a full turn."]] },
      { ...step("The distance is in metres, so turn the speed from kilometres an hour into metres a second.", paceWork, metres.value, "ms", "metres"), wrong: [[`${num(speed.value)} × 3.6`, "A kilometre an hour is slower than a metre a second, so divide."], [`${num(speed.value)} ÷ 60`, "That turns it into kilometres a minute, not metres a second."]] },
      { ...step("Time is distance divided by speed.", `${num(route)} ÷ ${num(pace)}`, time.value, "s", "time"), wrong: [[`${num(pace)} ÷ ${num(route)}`, "That is speed over distance, upside down."]] },
    ],
    idea: "Find the arc the car drives (a share of 2πr), put the speed in the same units, then divide distance by speed.",
    hints: ["How much of the full circle does the car drive? A full turn is 360°.", "The speed is in kilometres an hour but the distance will be in metres. Which unit do you want?", "Time is the distance round the roundabout divided by the speed."],
    mistakes: mistakesFor(time.value, [
      mistake(arc.value / speed.value, "That divides metres by kilometres an hour. Convert the speed to metres a second first.", 2),
      mistake((2 * Math.PI * radius.value) / metres.value, "That is the time for the whole circle. The car only drives the part between entrance and exit.", 0),
      mistake(arc.value / (speed.value * 3.6), "That multiplies the speed by 3.6. To get metres a second from kilometres an hour, divide.", 1),
    ]),
    keyWords: ["roundabout", "entrance", "exit"],
    scene: { groups: [], props: props("roundabout"), caption: `${angle.value}° of a roundabout of radius ${radius.value} m`, people: c.people },
    diagram: circleDiagram({ radius: radius.value, unit: "m", show: "radius", measure: sizeMark({ q: radius, kind: "radius", radius: radius.value }, "m"), sector: { degrees: angle.value, angle: { label: degreesText(angle.value), ref: "angle" }, arc: { label: "route: t = ?", ref: "time" } } }),
  });
}

/* ---------- Minutes become degrees: the tip of a clock's hand ---------- */

function clockHand({ ctx, c, w }: Kit): Draft {
  const hand = quantity("hand", "length of the minute hand", between(ctx.rng, 9, 28), "cm");
  const hourHand = quantity("hourHand", "length of the hour hand", Math.max(5, Math.round(hand.value * 0.7)), "cm", "distractor");
  const minutes = quantity("minutes", "time that passes", between(ctx.rng, 5, 55), "min");
  const turned = quantity("turned", "angle the minute hand turns through", minutes.value * 6, "deg", "between");
  const tip = quantity("tip", "distance the tip travels", (turned.value / 360) * 2 * Math.PI * hand.value, "cm", "asked");
  const slip = mistake((minutes.value * 30 * 2 * Math.PI * hand.value) / 360, "That turns the hand 30° a minute. It turns 6° a minute, because the whole 360° takes 60 minutes.", 0);
  return finish({
    story: [
      para`The big clock ${w.at} has a minute hand ${given(hand)} long, measured from its pivot to its tip, and an hour hand ${given(hourHand)} long.`,
      para`${c.friend.run} watches the clock for ${given(minutes)} and notices that the tip of the minute hand moves along part of a circle, one full circle in an hour.`,
    ],
    question: para`How far does the ${asked("tip of the minute hand")} travel in that time?`,
    quantities: [hand, hourHand, minutes, turned, tip],
    asked: tip,
    equations: [equation("angle = minutes × 6", ["turned", "minutes"], (v) => v.turned - v.minutes * 6), equation("distance = (angle ÷ 360) × 2πr", ["tip", "turned", "hand"], (v) => v.tip - (v.turned / 360) * 2 * Math.PI * v.hand)],
    relations: relations("distance = (angle ÷ 360) × 2π × hand", ["distance = (angle ÷ 360) × π × hand²", "That is an area. The tip travels a length."], ["distance = minutes × 2π × hand", "The minutes need turning into a share of the hour's full turn first."]),
    steps: [
      { ...step("The hand turns 360° in 60 minutes, which is 6° every minute.", `${num(minutes.value)} × 6`, turned.value, "deg", "turned"), show: "360° ÷ 60 = 6° a minute", wrong: [[`${num(minutes.value)} × 30`, "30° is what the hand turns in five minutes, not one."], [`${num(minutes.value)} ÷ 6`, "The hand turns 6° every minute, so multiply."]] },
      { ...step("The tip travels that share of the circle it draws, whose radius is the hand.", `${num(turned.value)} ÷ 360 × 2 × π × ${num(hand.value)}`, tip.value, "cm", "tip"), show: "arc = (angle ÷ 360) × 2πr", wrong: [[`${num(turned.value)} ÷ 360 × π × ${num(hand.value)}`, "The whole way round is 2πr, so this gives half of the distance."], [`${num(turned.value)} ÷ 360 × 2 × π × ${num(hourHand.value)}`, "The tip belongs to the minute hand, not the hour hand."]] },
    ],
    idea: "A clock hand is a radius turning through the same share of a circle as the time is of the hour.",
    hints: ["How many degrees does the minute hand turn every minute?", "The tip draws part of a circle whose radius is the length of the minute hand.", "Take the angle's share of the circle's circumference."],
    mistakes: mistakesFor(tip.value, [
      slip,
      mistake((turned.value / 360) * 2 * Math.PI * hourHand.value, "That uses the hour hand's length. The question is about the tip of the minute hand.", 1),
      mistake(2 * Math.PI * hand.value, "That is once all the way round, a full hour. The tip only travels part of a circle.", 1),
    ]),
    keyWords: ["clock", "minute hand", "tip"],
    scene: { groups: [], props: props("clock-face"), caption: `${minutes.value} minutes on a clock`, people: c.people },
    diagram: circleDiagram({ radius: hand.value, unit: "cm", show: "radius", measure: sizeMark({ q: hand, kind: "radius", radius: hand.value }, "cm"), sector: { degrees: turned.value, angle: { label: degreesText(turned.value), ref: "turned" }, arc: { label: "?", ref: "tip" } } }),
  });
}

/* ---------- The generator ---------- */

type SectorFrame = "pizza" | "sprinkler" | "wiper" | "table" | "pond" | "cake" | "track" | "roundabout" | "clock";

const BUILDERS: Record<SectorFrame, (kit: Kit) => Draft> = {
  pizza: pizzaCrust,
  sprinkler: sprinklerPatch,
  wiper: wiperSweep,
  table: tableSpacing,
  pond: pondPath,
  cake: cakeSlice,
  track: trackBend,
  roundabout: roundaboutRoute,
  clock: clockHand,
};

const sectors: Generator = {
  id: "high.circles.sectors",
  level: "high",
  topic: TOPIC,
  title: "Arcs and sectors",
  frames: Object.keys(BUILDERS),
  frameWorlds: { sprinkler: GARDEN_WORLDS, wiper: BUS_WORLDS, pond: POND_WORLDS, track: TRACK_WORLDS, roundabout: ROAD_WORLDS },
  make: (ctx, frame) => BUILDERS[frame as SectorFrame](kitFor(ctx)),
};

export const SECTORS: Generator[] = [sectors];
