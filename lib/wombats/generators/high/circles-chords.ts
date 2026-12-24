import { asked, between, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import type { Draft, Generator, Quantity, Run, Step } from "../../types";
import { article } from "../../words";
import type { WorldId } from "../../worlds";
import { carried, circleDiagram, finish, kitFor, measureText, props, roundThing, sizeMark, type Kit, type Round } from "./circles-kit";
import { degreesText, mistakesFor, num, onGrid, toDegrees, toRadians } from "./mechanics-kit";

/*
 * Chords and segments: the straight line across a circle between two points
 * on its edge. The stories fit an arched window, bridge a pond, flatten a
 * table's edge and cut pizzas and ponds in two, and ask for the chord, the
 * radius it implies, how far the chord lies from the centre, or the area of
 * the piece cut off.
 */

const TOPIC = "circles";

/** "has a radius of 15 cm" or "is 30 cm across". */
const sizeRuns = (r: Round): Run[] => (r.kind === "radius" ? ["has a radius of ", given(r.q)] : ["is ", given(r.q), " across"]);

/** The angle at the centre that a chord of this length makes, in degrees. */
const chordAngle = (chord: number, radius: number) => toDegrees(2 * Math.asin(chord / (2 * radius)));

/** Grid values on a step, between a share of a size and another share of it. */
const withinShare = (size: number, low: number, high: number, grid: number) => ({ min: Math.ceil((size * low) / grid) * grid, max: Math.floor((size * high) / grid) * grid });

/* ---------- The radius from a chord and its rise: an arched window ---------- */

function windowRadius({ ctx, c, w }: Kit): Draft {
  const width = quantity("width", "width of the window across its base", onGrid(ctx.rng, 0.8, 2, 0.05), "m");
  const range = withinShare(width.value, 0.2, 0.3, 0.05);
  const rise = quantity("rise", "height of the arch above its base", onGrid(ctx.rng, range.min, range.max, 0.05), "m");
  const straight = quantity("straight", "height of the straight sides below the arch", onGrid(ctx.rng, 1, 1.8, 0.1), "m", "distractor");
  const sum = quantity("sum", "half the width squared plus the rise squared", (width.value / 2) ** 2 + rise.value ** 2, "m2", "between");
  const radius = quantity("radius", "radius of the circle the arch belongs to", sum.value / (2 * rise.value), "m", "asked");
  const sumWork = `(${num(width.value)} ÷ 2)^2 + ${num(rise.value)}^2`;
  const total = carried(sumWork);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, is measuring up an arched window ${w.at}. The straight sides are ${given(straight)} tall, and the window is ${given(width)} wide across the bottom of its arch.`,
      para`The arch on top is part of a circle. Its highest point is ${given(rise)} above the level of its two ends.`,
    ],
    question: para`What is the ${asked("radius")} of the circle that the arch belongs to?`,
    quantities: [width, rise, straight, sum, radius],
    asked: radius,
    equations: [equation("sum = (width ÷ 2)² + rise²", ["sum", "width", "rise"], (v) => v.sum - (v.width / 2) ** 2 - v.rise ** 2), equation("radius = sum ÷ (2 × rise)", ["radius", "sum", "rise"], (v) => v.radius * 2 * v.rise - v.sum)],
    relations: relations("radius = ((width ÷ 2)² + rise²) ÷ (2 × rise)", ["radius = width ÷ 2", "That is the radius only if the arch is a full half circle. A flatter arch belongs to a bigger circle."], ["radius = rise + width ÷ 2", "Adding the two lengths does not follow from any right-angled triangle in the picture."]),
    steps: [
      { ...step("A right-angled triangle links the radius, half the width and the rise. Square half the width and the rise, and add them.", sumWork, sum.value, "m2", "sum"), show: "r² = (w ÷ 2)² + (r − h)², so 2rh = (w ÷ 2)² + h²", wrong: [[`${num(width.value)}^2 + ${num(rise.value)}^2`, "The width must be halved first: the right-angled triangle uses half the chord."], [`(${num(width.value)} ÷ 2) + ${num(rise.value)}`, "Each length needs squaring before they are added."]] },
      { ...step("That sum equals twice the radius times the rise, so divide it by twice the rise.", `${num(total)} ÷ (2 × ${num(rise.value)})`, radius.value, "m", "radius"), show: "r = ((w ÷ 2)² + h²) ÷ (2h)", wrong: [[`${num(total)} ÷ ${num(rise.value)}`, "That leaves out the 2 in 2h, so it comes out as the whole diameter."], [`√${num(total)}`, "That is the slanting distance from an end to the top of the arch, not the radius."]] },
    ],
    idea: "A chord, its rise and the radius sit in a right-angled triangle: r² = (w ÷ 2)² + (r − h)², which gives r = ((w ÷ 2)² + h²) ÷ 2h.",
    hints: ["Draw the circle's centre below the window and join it to one corner and to the top of the arch.", "Half the width, the radius and the distance from the centre up to the base make a right-angled triangle.", "The centre lies r − h below the base. Use Pythagoras and tidy the algebra."],
    mistakes: mistakesFor(radius.value, [
      mistake((width.value ** 2 + rise.value ** 2) / (2 * rise.value), "That forgets to halve the width before squaring.", 0),
      mistake(sum.value / rise.value, "That divides by h instead of 2h, so it gives the diameter.", 1),
      mistake(width.value / 2, "That is the radius of a half circle. This arch is flatter than that, so its circle is bigger.", 0),
    ]),
    keyWords: ["arched window", "arch", "highest point"],
    scene: { groups: [], props: props("arched-window"), caption: `An arch ${width.value} m wide and ${rise.value} m high`, people: c.people },
    diagram: circleDiagram({ radius: radius.value, unit: "m", show: "radius", measure: { label: "r = ?", ref: "radius" }, sector: { degrees: chordAngle(width.value, radius.value), chord: { label: measureText(width.value, "m"), ref: "width" }, rise: { label: measureText(rise.value, "m"), ref: "rise" } } }),
  });
}

/* ---------- The chord from the radius and the angle: another arched window ---------- */

function windowWidth({ ctx, c, w }: Kit): Draft {
  const radius = quantity("radius", "radius of the arch's circle", onGrid(ctx.rng, 0.5, 1.6, 0.05), "m");
  const angle = quantity("angle", "angle the arch makes at the centre of its circle", onGrid(ctx.rng, 70, 160, 5), "deg");
  const sill = quantity("sill", "height of the sill above the floor", onGrid(ctx.rng, 0.6, 1.2, 0.05), "m", "distractor");
  const half = quantity("half", "half the angle at the centre", angle.value / 2, "deg", "between");
  const width = quantity("width", "width of the window across its base", 2 * radius.value * Math.sin(toRadians(half.value)), "m", "asked");
  const halfAngle = half.value;
  return finish({
    story: [
      para`The arched window ${w.at} is set into a wall with its sill ${given(sill)} above the floor. The curve of the arch is part of a circle of radius ${given(radius)}.`,
      para`If you drew lines from the centre of that circle to the two ends of the arch, they would make an ${key("angle")} of ${given(angle)}. ${c.friend.run} wants to hang a curtain rail straight across the bottom of the arch, from one end to the other.`,
    ],
    question: para`How long must the ${asked("curtain rail")} be?`,
    quantities: [radius, angle, sill, half, width],
    asked: width,
    equations: [equation("half angle = angle ÷ 2", ["half", "angle"], (v) => v.half * 2 - v.angle), equation("width = 2 × radius × sin(half angle)", ["width", "radius", "half"], (v) => v.width - 2 * v.radius * Math.sin(toRadians(v.half)))],
    relations: relations("chord = 2 × radius × sin(angle ÷ 2)", ["chord = 2 × radius × sin(angle)", "The chord's right-angled triangle uses half the angle, because the line from the centre to the middle of the chord splits it in two."], ["chord = radius × angle", "That is roughly the curved arch's length (in radians), not the straight line across."]),
    steps: [
      { ...step("The line from the centre to the middle of the chord splits the angle in two, so start with half of it.", `${num(angle.value)} ÷ 2`, half.value, "deg", "half"), wrong: [[`${num(angle.value)} × 2`, "Splitting an angle in two halves it."]] },
      { ...step("Half the chord is the radius times the sine of that half angle, so the whole chord is twice that.", `2 × ${num(radius.value)} × sin(${degreesText(halfAngle)})`, width.value, "m", "width"), show: "chord = 2r sin(θ ÷ 2)", wrong: [[`${num(radius.value)} × sin(${degreesText(halfAngle)})`, "That is only half of the chord."], [`2 × ${num(radius.value)} × cos(${degreesText(halfAngle)})`, "Cosine gives the distance from the centre to the chord, not half the chord."]] },
    ],
    idea: "A chord of a circle of radius r that makes an angle θ at the centre has length 2r sin(θ ÷ 2).",
    hints: ["Draw the two lines from the centre to the ends, and the chord between them. It is an isosceles triangle.", "Cut it in two with a line from the centre to the middle of the chord, and use the right-angled half.", "Half the chord is r sin(θ ÷ 2)."],
    mistakes: mistakesFor(width.value, [
      mistake(radius.value * Math.sin(toRadians(half.value)), "That is half of the chord. The curtain rail goes the whole way across.", 1),
      mistake(2 * radius.value * Math.sin(toRadians(angle.value)), "That uses the whole angle. The right-angled triangle only has half of it.", 1),
      mistake(2 * radius.value * Math.sin(half.value), "That has the calculator in radian mode. Put it in degrees.", 1),
      mistake(radius.value * toRadians(angle.value), "That is the length of the curved arch, not the straight rail.", 1),
    ]),
    keyWords: ["arched window", "angle", "curtain rail"],
    scene: { groups: [], props: props("arched-window"), caption: `An arch of radius ${radius.value} m over ${angle.value}°`, people: c.people },
    diagram: circleDiagram({ radius: radius.value, unit: "m", show: "radius", measure: sizeMark({ q: radius, kind: "radius", radius: radius.value }, "m"), sector: { degrees: angle.value, angle: { label: degreesText(angle.value), ref: "angle" }, chord: { label: "?", ref: "width" } } }),
  });
}

/* ---------- The distance from the centre: a footbridge across a pond ---------- */

const POND_WORLDS: WorldId[] = ["farm", "school", "hospital", "football", "market", "rainforest", "bakery", "music-hall", "garage", "construction", "harbour"];

function bridgeDistance({ ctx, c, w }: Kit): Draft {
  const pond = roundThing(ctx.rng, { min: 12, max: 40, step: 1, unit: "m", radiusLabel: "radius of the pond", diameterLabel: "width of the pond" });
  const span = withinShare(pond.radius * 2, 0.4, 0.95, 1);
  const bridge = quantity("bridge", "length of the footbridge", between(ctx.rng, span.min, span.max), "m");
  const deck = quantity("deck", "width of the bridge's deck", onGrid(ctx.rng, 1.2, 2.4, 0.1), "m", "distractor");
  const needsRadius = pond.kind === "diameter";
  const radius = quantity("radius", "radius of the pond", pond.radius, "m", "between");
  const half = quantity("half", "half the length of the bridge", bridge.value / 2, "m", "between");
  const gap = quantity("gap", "distance from the bridge to the centre of the pond", Math.sqrt(pond.radius ** 2 - half.value ** 2), "m", "asked");
  const halfBridge = half.value;
  const radiusShown = pond.radius;
  const steps: Step[] = [
    ...(needsRadius ? [{ ...step("The pond is measured across, so halve that to get the radius.", `${num(pond.q.value)} ÷ 2`, pond.radius, "m", "radius"), wrong: [[`${num(pond.q.value)} × 2`, "The radius is half the way across, so halve it."]] as [string, string][] }] : []),
    { ...step("A line from the centre to the middle of the bridge meets it at a right angle, and splits it in two. Start with half the bridge.", `${num(bridge.value)} ÷ 2`, half.value, "m", "half"), wrong: [[`${num(bridge.value)} × 2`, "Halving the bridge splits it in two; doubling it does not."]] },
    { ...step("Half the bridge, the distance to the centre and the radius make a right-angled triangle, with the radius as the longest side.", `√(${num(radiusShown)}^2 − ${num(halfBridge)}^2)`, gap.value, "m", "gap"), show: "d² = r² − (c ÷ 2)²", wrong: [[`√(${num(radiusShown)}^2 + ${num(halfBridge)}^2)`, "The radius is the longest side, so the other two squares are taken from its square, not added to it."], [`${num(radiusShown)} − ${num(halfBridge)}`, "Subtracting the lengths ignores the right angle. Square them first."]] },
  ];
  return finish({
    story: [
      para`A round pond ${w.at} ${sizeRuns(pond)}. A straight footbridge, ${given(bridge)} long and ${given(deck)} wide, crosses it from one bank to the other without passing through the middle.`,
      para`${c.friend.run} stands in the middle of the bridge, and ${c.friend.their} ${c.thing.name} waits at the very centre of the pond on a floating island.`,
    ],
    question: para`How far is ${c.friend.run} from the ${asked("centre of the pond")}?`,
    quantities: needsRadius ? [pond.q, bridge, deck, radius, half, gap] : [pond.q, bridge, deck, half, gap],
    asked: gap,
    equations: [...(needsRadius ? [equation("radius = diameter ÷ 2", ["radius", "diameter"], (v) => v.radius * 2 - v.diameter)] : []), equation("half = bridge ÷ 2", ["half", "bridge"], (v) => v.half * 2 - v.bridge), equation("radius² = distance² + half²", ["radius", "gap", "half"], (v) => v.radius ** 2 - v.gap ** 2 - v.half ** 2)],
    relations: relations("distance² = radius² − (bridge ÷ 2)²", ["distance² = radius² + (bridge ÷ 2)²", "The radius is the long side of the right-angled triangle, so the other two squares add up to it."], ["distance = radius − bridge ÷ 2", "That ignores the right angle: lengths in a right-angled triangle don't subtract like that."]),
    steps,
    idea: "The line from a circle's centre to the middle of a chord meets it at a right angle, so r² = d² + (c ÷ 2)².",
    hints: ["Draw the pond as a circle, the bridge as a chord, and a line from the centre to the middle of the bridge.", "That line meets the bridge at a right angle. Which sides of the right-angled triangle do you know?", "The radius is the longest side, so d² = r² − (half the bridge)²."],
    mistakes: mistakesFor(gap.value, [
      mistake(Math.sqrt(pond.radius ** 2 - bridge.value ** 2), "That forgets to halve the bridge before squaring.", needsRadius ? 2 : 1),
      mistake(Math.sqrt(pond.radius ** 2 + half.value ** 2), "That adds the squares. The radius is the longest side, so subtract.", needsRadius ? 2 : 1),
      mistake(pond.radius ** 2 - half.value ** 2, "That is the distance squared. Take the square root to get the distance.", needsRadius ? 2 : 1),
      mistake(pond.radius - half.value, "That subtracts the lengths without using the right angle.", needsRadius ? 2 : 1),
    ]),
    keyWords: ["pond", "bridge", "centre"],
    scene: { groups: [], props: props("round-pond"), caption: `A ${bridge.value} m bridge across a pond`, people: c.people },
    diagram: circleDiagram({ radius: pond.radius, unit: "m", show: pond.kind, measure: sizeMark(pond, "m"), sector: { degrees: chordAngle(bridge.value, pond.radius), chord: { label: measureText(bridge.value, "m"), ref: "bridge" }, distance: { label: "?", ref: "gap" } } }),
  });
}

/* ---------- A chord from its distance to the centre: a table with a flat edge ---------- */

function flatEdge({ ctx, c, w }: Kit): Draft {
  const radius = quantity("radius", "radius of the round table", onGrid(ctx.rng, 0.8, 1.5, 0.05), "m");
  const range = withinShare(radius.value, 0.4, 0.85, 0.05);
  const gap = quantity("gap", "distance from the centre to the flat edge", onGrid(ctx.rng, range.min, range.max, 0.05), "m");
  const chairs = quantity("chairs", "number of chairs", between(ctx.rng, 4, 10), "item", "distractor");
  const rest = quantity("rest", "difference of the squares of the radius and the distance", radius.value ** 2 - gap.value ** 2, "m2", "between");
  const edge = quantity("edge", "length of the flat edge", 2 * Math.sqrt(rest.value), "m", "asked");
  const restWork = `${num(radius.value)}^2 − ${num(gap.value)}^2`;
  const left = carried(restWork);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, has a round table ${w.at} with a radius of ${given(radius)}. It has ${given(chairs, `${chairs.value} chairs`)} round it.`,
      para`To fit the table against a wall, ${c.local.they} ${c.local.does("saw")} one straight edge across it. The saw cut runs ${given(gap)} from the centre of the table and leaves a flat edge where the table touches the wall.`,
    ],
    question: para`How long is the flat ${asked("edge")}?`,
    quantities: [radius, gap, chairs, rest, edge],
    asked: edge,
    equations: [equation("rest = radius² − distance²", ["rest", "radius", "gap"], (v) => v.rest - v.radius ** 2 + v.gap ** 2), equation("edge = 2 × √rest", ["edge", "rest"], (v) => v.edge - 2 * Math.sqrt(v.rest))],
    relations: relations("edge = 2 × √(radius² − distance²)", ["edge = √(radius² − distance²)", "That is only half of the flat edge. The cut runs to both sides of the line from the centre."], ["edge = 2 × (radius − distance)", "Subtracting the lengths ignores the right angle. The edge needs Pythagoras."]),
    steps: [
      { ...step("The line from the centre to the middle of the edge, half the edge and a radius make a right-angled triangle. Find the square of half the edge.", restWork, rest.value, "m2", "rest"), show: "(c ÷ 2)² = r² − d²", wrong: [[`${num(radius.value)}^2 + ${num(gap.value)}^2`, "The radius is the longest side, so subtract the other square."], [`(${num(radius.value)} − ${num(gap.value)})^2`, "That squares the difference of the lengths, which is not the same as the difference of the squares."]] },
      { ...step("Take the square root to get half the edge, then double it.", `2 × √(${num(left)})`, edge.value, "m", "edge"), wrong: [[`√(${num(left)})`, "That is half of the edge. The flat edge runs both sides of the middle."], [`2 × ${num(left)}`, "The square needs undoing with a square root first."]] },
    ],
    idea: "A chord at distance d from the centre of a circle of radius r has length 2√(r² − d²).",
    hints: ["Draw the table as a circle and the flat edge as a chord, with a line from the centre to the middle of the chord.", "That line is at a right angle to the chord. Which two sides of the right-angled triangle do you know?", "Half the chord is √(r² − d²), and the chord is twice that."],
    mistakes: mistakesFor(edge.value, [
      mistake(Math.sqrt(rest.value), "That is half of the flat edge. The edge runs both sides of the middle.", 1),
      mistake(2 * Math.sqrt(radius.value ** 2 + gap.value ** 2), "That adds the squares. The radius is the long side, so the squares must be subtracted.", 0),
      mistake(2 * rest.value, "That is double the square of half the edge. Take the square root before doubling.", 1),
      mistake(2 * (radius.value - gap.value), "That subtracts the lengths without using the right angle.", 0),
    ]),
    keyWords: ["round table", "straight edge", "centre"],
    scene: { groups: [], props: props("round-table"), caption: `A table of radius ${radius.value} m cut flat`, people: c.people },
    diagram: circleDiagram({ radius: radius.value, unit: "m", show: "radius", measure: sizeMark({ q: radius, kind: "radius", radius: radius.value }, "m"), sector: { degrees: toDegrees(2 * Math.acos(gap.value / radius.value)), chord: { label: "?", ref: "edge" }, distance: { label: measureText(gap.value, "m"), ref: "gap" } } }),
  });
}

/* ---------- The area of a segment: sector minus triangle ---------- */

/** A segment's three quantities and four-line working, shared by the pizza cut and the pond fence. */
function segmentMath(round: Round, angle: Quantity, areaUnit: "cm2" | "m2") {
  const r = round.radius;
  const radiusWork = round.kind === "radius" ? num(round.q.value) : `(${num(round.q.value)} ÷ 2)`;
  const sector = quantity("sector", "area of the sector between the two radii", (angle.value / 360) * Math.PI * r * r, areaUnit, "between");
  const triangle = quantity("triangle", "area of the triangle between the two radii and the chord", 0.5 * r * r * Math.sin(toRadians(angle.value)), areaUnit, "between");
  const segment = quantity("segment", "area of the segment cut off by the chord", sector.value - triangle.value, areaUnit, "asked");
  const radiusTerm = round.kind === "radius" ? (v: Record<string, number>) => v[round.q.id] : (v: Record<string, number>) => v[round.q.id] / 2;
  const sectorWork = `${num(angle.value)} ÷ 360 × π × ${radiusWork}^2`;
  const triangleWork = `0.5 × ${radiusWork}^2 × sin(${degreesText(angle.value)})`;
  const [sectorShown, triangleShown] = [carried(sectorWork), carried(triangleWork)];
  const equations = [
    equation("sector = (angle ÷ 360) × π × radius²", ["sector", "angle", round.q.id], (v) => v.sector - (v.angle / 360) * Math.PI * radiusTerm(v) ** 2),
    equation("triangle = ½ × radius² × sin(angle)", ["triangle", "angle", round.q.id], (v) => v.triangle - 0.5 * radiusTerm(v) ** 2 * Math.sin(toRadians(v.angle))),
    equation("segment = sector − triangle", ["segment", "sector", "triangle"], (v) => v.segment - v.sector + v.triangle),
  ];
  const steps: Step[] = [
    { ...step("Start with the whole sector, the slice from the centre out to the chord's two ends.", sectorWork, sector.value, areaUnit, "sector"), show: "sector = (θ ÷ 360) × πr²", wrong: [[`${num(angle.value)} ÷ 360 × 2 × π × ${radiusWork}`, "That uses the circumference, a length. An area has the radius squared."], [`${num(angle.value)} × π × ${radiusWork}^2`, "The angle has to become a share of a full turn by dividing by 360."]] },
    { ...step("The sector includes the triangle made by the two radii and the chord. Its area is half the product of the two radii and the sine of the angle between them.", triangleWork, triangle.value, areaUnit, "triangle"), show: "triangle = ½ r² sin θ", wrong: [[`0.5 × ${radiusWork}^2 × cos(${degreesText(angle.value)})`, "Cosine would pick out the other side of the triangle. The angle between the radii goes with sine."], [`${radiusWork}^2 × sin(${degreesText(angle.value)})`, "That leaves out the ½ in the triangle's area."]] },
    { ...step("The segment is what is left of the sector when the triangle is taken away.", `${num(sectorShown)} − ${num(triangleShown)}`, segment.value, areaUnit, "segment"), wrong: [[`${num(sectorShown)} + ${num(triangleShown)}`, "The triangle is part of the sector, so it is taken away, not added on."]] },
  ];
  return { sector, triangle, segment, equations, steps };
}

function segmentFrame(kit: Kit, piece: "pizza" | "pond"): Draft {
  const { ctx, c, w } = kit;
  const pizza = piece === "pizza";
  const unit = pizza ? "cm" : "m";
  const areaUnit = pizza ? "cm2" : "m2";
  const round = roundThing(ctx.rng, pizza ? { min: 9, max: 22, step: 1, unit, radiusLabel: "radius of the pizza", diameterLabel: "width of the pizza", forceKind: "radius" } : { min: 8, max: 25, step: 1, unit, radiusLabel: "radius of the pond", diameterLabel: "width of the pond" });
  const angle = quantity("angle", pizza ? "angle between the lines from the centre to the ends of the cut" : "angle between the lines from the centre to the ends of the fence", onGrid(ctx.rng, 70, 150, 5), "deg");
  const extra = pizza ? quantity("weight", "mass of the whole pizza", onGrid(ctx.rng, 300, 900, 50), "g", "distractor") : quantity("depth", "depth of the pond", onGrid(ctx.rng, 1, 2.5, 0.1), "m", "distractor");
  const math = segmentMath(round, angle, areaUnit);
  const story = pizza
    ? [
        para`${c.local.name}, ${c.local.role}, bakes a round pizza ${w.at}. The pizza ${sizeRuns(round)} and weighs ${given(extra)}.`,
        para`${c.local.They} ${c.local.does("make")} one straight cut from one point on the crust to another, not through the middle. If you drew lines from the two ends of the cut to the middle of the pizza, they would make an ${key("angle")} of ${given(angle)}. The smaller piece beyond the cut is for ${article(c.thing.name)}.`,
      ]
    : [
        para`A round pond ${w.at} ${sizeRuns(round)} and is ${given(extra)} deep. A straight fence runs across it from one bank to the other, not through the middle, to keep the ducklings in one corner.`,
        para`Lines drawn from the middle of the pond to the two ends of the fence make an ${key("angle")} of ${given(angle)}. The ducklings stay in the smaller part of the pond, on the far side of the fence from the middle.`,
      ];
  return finish({
    story,
    question: para`What is the ${asked("area")} of the smaller part, ${pizza ? "the piece of pizza beyond the cut" : "the water behind the fence"}, in ${pizza ? "square centimetres" : "square metres"}?`,
    quantities: [round.q, angle, extra, math.sector, math.triangle, math.segment],
    asked: math.segment,
    equations: math.equations,
    relations: relations("segment = sector − triangle", ["segment = sector + triangle", "The triangle lies inside the sector, so adding it would count it twice."], ["segment = ½ × radius² × sin(angle)", "That is just the area of the triangle. The segment is what is left of the sector beyond it."]),
    steps: math.steps,
    idea: "A segment is the sector's area minus the triangle between its radii and its chord: ½r²(θ − sin θ) with θ in radians.",
    hints: [`Join the ends of the ${pizza ? "cut" : "fence"} to the centre. That splits the ${pizza ? "pizza" : "pond"} into a triangle and the piece you want, inside a bigger slice.`, "The sector, with its point at the centre, includes the triangle. Find both areas.", "Take the triangle away from the sector."],
    mistakes: mistakesFor(math.segment.value, [
      mistake(math.sector.value, "That is the whole sector. The triangle has to be taken away to leave the segment.", 2),
      mistake(math.sector.value + math.triangle.value, "That adds the triangle. It is part of the sector, so it should be subtracted.", 2),
      mistake(math.triangle.value, "That is the triangle between the radii and the chord, not the piece beyond the chord.", 2),
      mistake(math.sector.value - 0.5 * round.radius * round.radius * Math.sin(angle.value), "That has the calculator in radian mode. Put it in degrees.", 1),
    ]),
    keyWords: pizza ? ["pizza", "cut", "angle"] : ["pond", "fence", "angle"],
    scene: { groups: [], props: props(pizza ? "pizza" : "round-pond"), caption: pizza ? `A cut across a pizza, ${angle.value}° at the middle` : `A fence across a pond, ${angle.value}° at the middle`, people: c.people },
    diagram: circleDiagram({ radius: round.radius, unit, show: round.kind, measure: sizeMark(round, unit), sector: { degrees: angle.value, angle: { label: degreesText(angle.value), ref: "angle" }, chord: { label: pizza ? "cut" : "fence" }, area: { label: "?", ref: "segment" }, segment: true } }),
  });
}

/* ---------- The generator ---------- */

type ChordFrame = "window-radius" | "window-width" | "bridge" | "table" | "cut" | "pond-fence";

const BUILDERS: Record<ChordFrame, (kit: Kit) => Draft> = {
  "window-radius": windowRadius,
  "window-width": windowWidth,
  bridge: bridgeDistance,
  table: flatEdge,
  cut: (kit) => segmentFrame(kit, "pizza"),
  "pond-fence": (kit) => segmentFrame(kit, "pond"),
};

const chords: Generator = {
  id: "high.circles.chords",
  level: "high",
  topic: TOPIC,
  title: "Chords and segments",
  frames: Object.keys(BUILDERS),
  frameWorlds: { bridge: POND_WORLDS, "pond-fence": POND_WORLDS.filter((id) => id !== "harbour") },
  make: (ctx, frame) => BUILDERS[frame as ChordFrame](kitFor(ctx)),
};

export const CHORDS: Generator[] = [chords];
