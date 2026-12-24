import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import type { Diagram, Draft, Generator, MakeContext, Prop } from "../../types";
import { worldOf, type World, type WorldId } from "../../worlds";
import { VECTORS_RESULTANT } from "./vectors-resultant";
import { degreesText, mistakesFor, num, numberAnswer, onGrid, toDegrees, toRadians } from "./mechanics-kit";

/*
 * Vectors on moving water and moving air: a canoe or a drone that points one
 * way while the current or the wind carries it another. The two velocities
 * add as vectors; the problems ask for the resultant speed, the angle it
 * drifts off course, how far downstream it lands, how long the crossing
 * takes, or how it must be aimed to land straight across.
 */

const TOPIC = "vectors";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

const finish = (parts: Parts): Draft => ({ ...parts, answer: numberAnswer(parts.asked) });

const props = (...kinds: Prop["kind"][]): Prop[] => kinds.map((kind) => ({ kind }));

const sinOf = (degrees: number) => Math.sin(toRadians(degrees));
const cosOf = (degrees: number) => Math.cos(toRadians(degrees));

type CrossingFrame = "canoe" | "drone" | "ferry" | "swimmer" | "aim" | "angled";

/** Worlds with a river or channel to cross. */
const RIVER_WORLDS: WorldId[] = ["rainforest", "farm", "harbour"];

/** Worlds with open air for a drone. */
const OUTDOOR_WORLDS: WorldId[] = ["bakery", "construction", "farm", "school", "harbour", "music-hall", "garage", "rainforest", "football", "market", "circus"];

type VectorsDiagram = Extract<Diagram, { kind: "vectors" }>;

type Labelled = { label: string; ref: string };

/**
 * A heading arrow from the origin, the push of the current or wind drawn from
 * its tip (nose to tail), and the resultant from the origin to the end of the
 * push. Lengths are in metres a second, the drawing's own units.
 */
function resultantDiagram(heading: Labelled & { to: [number, number] }, push: Labelled & { size: number }, resultant: Labelled, angle?: VectorsDiagram["angle"]): VectorsDiagram {
  const tip = heading.to;
  const end: [number, number] = [tip[0] + push.size, tip[1]];
  return {
    kind: "vectors",
    arrows: [
      { from: [0, 0], to: tip, label: heading.label, ref: heading.ref },
      { from: tip, to: end, label: push.label, ref: push.ref },
      { from: [0, 0], to: end, label: resultant.label, ref: resultant.ref, resultant: true },
    ],
    ...(angle ? { angle } : {}),
  };
}

/* ---------- The resultant speed over the ground ---------- */

function canoeSpeed({ ctx, c }: Kit): Draft {
  const boat = quantity("boat", "paddling speed in still water", onGrid(ctx.rng, 1.5, 3.5, 0.5), "ms");
  const current = quantity("current", "speed of the current", onGrid(ctx.rng, 0.5, 2, 0.5), "ms");
  const width = quantity("width", "width of the river", between(ctx.rng, 25, 90), "m", "distractor");
  const speed = quantity("speed", "speed over the ground", Math.hypot(boat.value, current.value), "ms", "between");
  const kmh = quantity("kmh", "speed over the ground in kilometres an hour", speed.value * 3.6, "kmh", "asked");
  return finish({
    story: [
      para`${c.friend.run} paddles a canoe, a small boat, with its bow pointing ${key("straight across")} a river, at ${given(boat)} through still water. The river is ${given(width)} wide.`,
      para`The current carries the water ${given(current)} along the river, at right angles to the way the canoe points, so the canoe slides sideways as it crosses towards the opposite shore.`,
    ],
    question: para`How fast is the canoe moving ${asked("over the ground")}, in kilometres an hour?`,
    quantities: [boat, current, width, speed, kmh],
    asked: kmh,
    equations: [
      equation("speed² = paddling² + current²", ["speed", "boat", "current"], (v) => v.speed * v.speed - v.boat * v.boat - v.current * v.current),
      equation("km/h = m/s × 3.6", ["kmh", "speed"], (v) => v.kmh - v.speed * 3.6),
    ],
    relations: relations("speed² = paddling² + current², because the two velocities are at right angles", ["speed = paddling + current", "The speeds only add directly when they point the same way. These are at right angles."], ["speed² = paddling² − current²", "That would be for a canoe working against the current. Here the two velocities add as vectors."]),
    steps: [
      { ...step("The paddling and the current are at right angles, so the speed over the ground is the long side of a right-angled triangle.", `√(${num(boat.value)}^2 + ${num(current.value)}^2)`, speed.value, "ms", "speed"), show: "v² = paddling² + current²", wrong: [[`${num(boat.value)} + ${num(current.value)}`, "Adding the speeds gives the sum of two sides, which is longer than the straight route across the triangle."], [`√(${num(boat.value)}^2 − ${num(current.value)}^2)`, "The squares are added for velocities at right angles, not subtracted."]] },
      { ...step("A metre a second is 3.6 kilometres an hour.", `${num(speed.value)} × 3.6`, kmh.value, "kmh", "kmh"), wrong: [[`${num(speed.value)} ÷ 3.6`, "Going from m/s to km/h makes the number bigger, so multiply."]] },
    ],
    idea: "Velocities at right angles combine like the sides of a right-angled triangle: the resultant is the long side.",
    hints: ["Draw the paddling as one arrow and the current as another, at right angles. What is the single arrow that does both jobs?", "The resultant is the long side of the right-angled triangle, so use Pythagoras.", "The answer wants kilometres an hour, so convert from metres a second at the end."],
    mistakes: mistakesFor(kmh.value, [
      mistake((boat.value + current.value) * 3.6, "That adds the two speeds. At right angles they combine by Pythagoras instead.", 0),
      mistake(speed.value, "That is the speed in metres a second. Multiply by 3.6 for kilometres an hour.", 1),
      mistake(Math.sqrt(boat.value ** 2 - current.value ** 2) * 3.6, "That takes the squares away. For velocities at right angles they are added.", 0),
    ]),
    keyWords: ["straight across", "current", "right angles"],
    scene: { groups: [], props: props("ferry"), caption: `Paddling ${boat.value} m/s across a ${current.value} m/s current`, people: c.people },
    diagram: resultantDiagram({ to: [0, boat.value], label: `${num(boat.value)} m/s`, ref: "boat" }, { size: current.value, label: `${num(current.value)} m/s`, ref: "current" }, { label: "?", ref: "kmh" }),
  });
}

/* ---------- The angle off course ---------- */

function droneDrift({ ctx, c, w }: Kit): Draft {
  const airspeed = quantity("airspeed", "speed of the drone through the air", between(ctx.rng, 12, 20), "ms");
  const wind = quantity("wind", "speed of the crosswind", between(ctx.rng, 3, 9), "ms");
  const battery = quantity("battery", "battery left", between(ctx.rng, 35, 95), "percent", "distractor");
  const ratio = quantity("ratio", "crosswind over airspeed", wind.value / airspeed.value, "ratio", "between");
  const angle = quantity("angle", "angle between the path and the heading", toDegrees(Math.atan(ratio.value)), "deg", "asked");
  const direction = toDegrees(Math.atan2(airspeed.value, wind.value));
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, flies a delivery drone ${w.at}. The drone's nose points ${key("straight at")} its landing mat, and it travels at ${given(airspeed)} through the air. The battery shows ${given(battery)}.`,
      para`A steady ${key("crosswind")} of ${given(wind)} blows at right angles to the drone's heading, and a pennant on a pole nearby snaps out flat in it.`,
    ],
    question: para`By what ${asked("angle")}, in degrees, does the wind push the drone's real path away from its heading?`,
    quantities: [airspeed, wind, battery, ratio, angle],
    asked: angle,
    equations: [
      equation("tan(angle) = crosswind ÷ airspeed", ["ratio", "wind", "airspeed"], (v) => v.ratio - v.wind / v.airspeed),
      equation("angle = tan⁻¹(ratio)", ["angle", "ratio"], (v) => v.angle - toDegrees(Math.atan(v.ratio))),
    ],
    relations: relations("tan(angle) = crosswind ÷ airspeed", ["tan(angle) = airspeed ÷ crosswind", "That ratio gives the angle between the path and the wind, not between the path and the heading."], ["sin(angle) = crosswind ÷ airspeed", "The airspeed is a short side of the triangle here, not the long one, so sine is not the match."]),
    steps: [
      { ...step("The heading and the crosswind are the two short sides of a right-angled triangle. The angle at the start is opposite the crosswind.", `${num(wind.value)} ÷ ${num(airspeed.value)}`, ratio.value, "ratio", "ratio"), show: "tan θ = opposite ÷ adjacent = crosswind ÷ airspeed", wrong: [[`${num(airspeed.value)} ÷ ${num(wind.value)}`, "That ratio is upside down: the wind is the opposite side."]] },
      { ...step("The angle is the number whose tangent is that ratio.", `tan⁻¹(${num(ratio.value)})`, angle.value, "deg", "angle"), show: "θ = tan⁻¹(ratio)", wrong: [[`sin⁻¹(${num(ratio.value)})`, "Inverse sine goes with a ratio to the long side, but this ratio is of the two short sides."]] },
    ],
    idea: "The drift angle sits between the heading and the resultant, and its tangent is the sideways speed over the forward speed.",
    hints: ["Draw the heading arrow and, from its tip, the wind arrow at right angles. Which arrow is the real path?", "The angle you want is opposite the wind and next to the heading.", "Opposite over adjacent is the tangent, so finish with the inverse tangent."],
    mistakes: mistakesFor(angle.value, [
      mistake(toDegrees(Math.atan(airspeed.value / wind.value)), "That has the ratio upside down, which gives the angle from the wind instead of the heading.", 0),
      mistake(toDegrees(Math.asin(ratio.value)), "That uses inverse sine. The two speeds are both short sides, so inverse tangent is the match.", 1),
      mistake(direction, "That is the angle between the real path and the wind, not the heading.", 1),
    ]),
    keyWords: ["straight at", "crosswind", "right angles"],
    scene: { groups: [], props: props("pennant"), caption: `A drone at ${airspeed.value} m/s in a ${wind.value} m/s crosswind`, people: c.people },
    diagram: resultantDiagram({ to: [0, airspeed.value], label: `${num(airspeed.value)} m/s`, ref: "airspeed" }, { size: wind.value, label: `${num(wind.value)} m/s`, ref: "wind" }, { label: "path", ref: "angle" }, { at: [0, 0], from: direction, to: 90, label: "?", ref: "angle" }),
  });
}

/* ---------- How far downstream it lands ---------- */

function ferryLanding({ ctx, c }: Kit): Draft {
  const width = quantity("width", "width of the channel", onGrid(ctx.rng, 150, 450, 10), "m");
  const boat = quantity("boat", "speed of the ferry through the water", onGrid(ctx.rng, 4, 8, 0.5), "ms");
  const current = quantity("current", "speed of the current along the channel", onGrid(ctx.rng, 1, 3, 0.5), "ms");
  const passengers = quantity("passengers", "passengers on board", between(ctx.rng, 40, 220), "item", "distractor");
  const time = quantity("time", "time to cross", width.value / boat.value, "s", "between");
  const drift = quantity("drift", "distance carried along the channel", current.value * time.value, "m", "asked");
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, steers a ferry across a channel ${given(width)} wide, with its bow ${key("pointing straight across")}. The ferry makes ${given(boat)} through the water and carries ${given(passengers, `${passengers.value} passengers`)}.`,
      para`The current sweeps the whole channel along at ${given(current)}, at right angles to the ferry's heading, and nobody corrects the steering.`,
    ],
    question: para`How far ${asked("along the channel")} from the point directly opposite its start does the ferry land?`,
    quantities: [width, boat, current, passengers, time, drift],
    asked: drift,
    equations: [
      equation("time = width ÷ ferry speed", ["time", "width", "boat"], (v) => v.time * v.boat - v.width),
      equation("distance carried = current speed × time", ["drift", "current", "time"], (v) => v.drift - v.current * v.time),
    ],
    relations: relations("distance carried = current speed × time to cross", ["distance carried = current speed × width", "A speed times a distance isn't a distance. The time of the crossing is needed in between."], ["distance carried = ferry speed × time to cross", "The ferry's own speed carries it across. Only the current carries it along the channel."]),
    steps: [
      { ...step("The current doesn't change how fast the ferry crosses, so the crossing time is the width over the ferry's speed.", `${num(width.value)} ÷ ${num(boat.value)}`, time.value, "s", "time"), show: "time = width ÷ speed across", wrong: [[`${num(width.value)} ÷ ${num(current.value)}`, "That uses the current's speed, but the ferry crosses at its own speed."], [`${num(width.value)} × ${num(boat.value)}`, "Time is distance divided by speed, not multiplied."]] },
      { ...step("For all that time the current carries the ferry along the channel.", `${num(current.value)} × ${num(time.value)}`, drift.value, "m", "drift"), wrong: [[`${num(current.value)} ÷ ${num(time.value)}`, "Distance is speed times time, not speed divided by time."]] },
    ],
    idea: "Perpendicular velocities act independently: the crossing time depends on the speed across alone, and the drift is the sideways speed times that time.",
    hints: ["The current is at right angles to the heading. Does it speed up or slow down the crossing?", "Find how long the crossing takes using only the ferry's speed and the width.", "Then ask how far the current carries things in that time."],
    mistakes: mistakesFor(drift.value, [
      mistake(current.value * width.value, "That multiplies the current's speed by the width. Use the time of the crossing, not the distance.", 1),
      mistake(boat.value * time.value, "That is the width again. The ferry's own speed takes it across, not along the channel.", 1),
      mistake((width.value / (boat.value + current.value)) * current.value, "That adds the speeds to find the crossing time. They are at right angles, so the current doesn't change it.", 0),
    ]),
    keyWords: ["pointing straight across", "current", "right angles"],
    scene: { groups: [], props: props("ferry"), caption: `${boat.value} m/s across a ${current.value} m/s current`, people: c.people },
    diagram: resultantDiagram({ to: [0, boat.value], label: `${num(boat.value)} m/s over ${width.value} m`, ref: "boat" }, { size: current.value, label: `${num(current.value)} m/s: drift = ?`, ref: "drift" }, { label: "path", ref: "time" }),
  });
}

/* ---------- The crossing time, whatever the current does ---------- */

function swimmerTime({ ctx, c }: Kit): Draft {
  const width = quantity("width", "width of the river", onGrid(ctx.rng, 90, 240, 10), "m");
  const stroke = quantity("stroke", "swimming speed in still water", onGrid(ctx.rng, 0.8, 1.4, 0.1), "ms");
  const current = quantity("current", "speed of the current", onGrid(ctx.rng, 0.3, 1, 0.1), "ms", "distractor");
  const seconds = quantity("seconds", "time to cross in seconds", width.value / stroke.value, "s", "between");
  const minutes = quantity("minutes", "time to cross", seconds.value / 60, "min", "asked");
  return finish({
    story: [
      para`${c.friend.run} swims ${key("straight across")} a river ${given(width)} wide, aiming at a tree on the far shore, at ${given(stroke)} in still water.`,
      para`The current runs at ${given(current)} along the river, parallel to the banks, so ${c.friend.they} ${c.friend.does("land")} some way downstream of the tree. ${c.friend.They} never ${c.friend.does("turn")} to correct for it.`,
    ],
    question: para`How many ${asked("minutes")} does the crossing take?`,
    quantities: [width, stroke, current, seconds, minutes],
    asked: minutes,
    equations: [
      equation("time = width ÷ swimming speed", ["seconds", "width", "stroke"], (v) => v.seconds * v.stroke - v.width),
      equation("minutes = seconds ÷ 60", ["minutes", "seconds"], (v) => v.minutes * 60 - v.seconds),
    ],
    relations: relations("time = width ÷ swimming speed, since the current acts along the river, not across it", ["time = width ÷ resultant speed", "The resultant covers a longer path along the diagonal, but the width is only measured straight across."], ["time = width ÷ (swimming speed − current)", "The current is at right angles to the swimming, so it doesn't slow the crossing."]),
    steps: [
      { ...step("The current is parallel to the banks, so it adds nothing to the speed across. The time is the width over the swimming speed.", `${num(width.value)} ÷ ${num(stroke.value)}`, seconds.value, "s", "seconds"), show: "time = width ÷ speed across", wrong: [[`${num(width.value)} ÷ (${num(stroke.value)} − ${num(current.value)})`, "The current runs along the river, so it doesn't slow the swimmer across it."], [`${num(width.value)} ÷ √(${num(stroke.value)}^2 + ${num(current.value)}^2)`, "That uses the speed along the diagonal, but the width is measured straight across."]] },
      { ...step("There are 60 seconds in a minute.", `${num(seconds.value)} ÷ 60`, minutes.value, "min", "minutes"), wrong: [[`${num(seconds.value)} × 60`, "Seconds become minutes by dividing, because a minute is the longer unit."]] },
    ],
    idea: "Motions at right angles are independent: only the part of the velocity across the river gets the swimmer across.",
    hints: ["Split the swimmer's motion into a part across the river and a part along it. Which part gets them to the far bank?", "Does a current parallel to the banks change the speed across?", "Divide the width by the speed across, then change seconds into minutes."],
    mistakes: mistakesFor(minutes.value, [
      mistake(width.value / Math.hypot(stroke.value, current.value) / 60, "That divides by the speed along the diagonal. The width is measured straight across, so use the speed across.", 0),
      mistake(width.value / (stroke.value - current.value) / 60, "That takes the current away from the swimming speed. It acts along the river, not against the swimmer.", 0),
      mistake(seconds.value, "That is the time in seconds. The question asks for minutes.", 1),
    ]),
    keyWords: ["straight across", "current", "parallel to the banks"],
    scene: { groups: [], props: props("tape-measure"), caption: `A ${width.value} m river crossed at ${stroke.value} m/s`, people: c.people },
    diagram: resultantDiagram({ to: [0, stroke.value], label: `${num(stroke.value)} m/s over ${width.value} m`, ref: "stroke" }, { size: current.value, label: `${num(current.value)} m/s`, ref: "current" }, { label: "t = ?", ref: "minutes" }),
  });
}

/* ---------- Aiming upstream to land straight across ---------- */

function aimUpstream({ ctx, c }: Kit): Draft {
  const boat = quantity("boat", "paddling speed in still water", onGrid(ctx.rng, 2.5, 5, 0.5), "ms");
  const current = quantity("current", "speed of the current", onGrid(ctx.rng, 0.5, boat.value * 0.7, 0.5), "ms");
  const width = quantity("width", "width of the river", onGrid(ctx.rng, 40, 160, 10), "m");
  const depth = quantity("depth", "depth of the river", onGrid(ctx.rng, 1, 4, 0.5), "m", "distractor");
  const across = quantity("across", "speed straight across", Math.sqrt(boat.value ** 2 - current.value ** 2), "ms", "between");
  const time = quantity("time", "time to cross", width.value / across.value, "s", "asked");
  const heading = { to: [-current.value, across.value] as [number, number] };
  return finish({
    story: [
      para`${c.friend.run} wants to paddle a kayak, a narrow boat, from one shore of a river to the spot exactly opposite, which is ${given(width)} away straight across. The river is only ${given(depth)} deep, and flows at ${given(current)}.`,
      para`${c.friend.They} ${c.friend.does("paddle")} at ${given(boat)} in still water and ${c.friend.does("point")} the bow ${key("upstream")} by just the right angle, so the current cancels the sideways drift and the kayak travels in a perfectly straight line across.`,
    ],
    question: para`How many seconds does the ${asked("crossing")} take?`,
    quantities: [boat, current, width, depth, across, time],
    asked: time,
    equations: [
      equation("paddling² = across² + current²", ["across", "boat", "current"], (v) => v.boat * v.boat - v.across * v.across - v.current * v.current),
      equation("time = width ÷ speed across", ["time", "width", "across"], (v) => v.time * v.across - v.width),
    ],
    relations: relations("speed across = √(paddling² − current²), because the paddling is the long side", ["speed across = √(paddling² + current²)", "That is for paddling straight across. Here the paddling is the long side, with the current as a short side."], ["speed across = paddling − current", "A speed isn't taken away like that. The two are at an angle, so use a right-angled triangle."]),
    steps: [
      { ...step("The paddling is aimed upstream so that its sideways part cancels the current. It is the long side of the triangle, so the speed across is a short side.", `√(${num(boat.value)}^2 − ${num(current.value)}^2)`, across.value, "ms", "across"), show: "across² = paddling² − current²", wrong: [[`${num(boat.value)} − ${num(current.value)}`, "A speed isn't taken away like that. Use the right-angled triangle."], [`√(${num(boat.value)}^2 + ${num(current.value)}^2)`, "That is for paddling straight across. Here the paddling is the long side, so the squares are subtracted."]] },
      { ...step("Divide the width by that speed across.", `${num(width.value)} ÷ ${num(across.value)}`, time.value, "s", "time"), wrong: [[`${num(width.value)} ÷ ${num(boat.value)}`, "The kayak only moves across at the speed across, not at its full paddling speed."]] },
    ],
    idea: "To go straight across, the paddling must cancel the current along the river; what is left of the paddling carries the kayak across.",
    hints: ["Draw the paddling as the long side of a right-angled triangle, with the current as one short side.", "The other short side is the speed straight across the river.", "Use Pythagoras for that short side, then divide the width by it."],
    mistakes: mistakesFor(time.value, [
      mistake(width.value / boat.value, "That uses the full paddling speed. Part of it goes into cancelling the current, so less is left for crossing.", 1),
      mistake(width.value / (boat.value - current.value), "That takes the current off the paddling speed. The two are at an angle, so use Pythagoras.", 0),
      mistake(width.value / Math.hypot(boat.value, current.value), "That adds the squares. The paddling is the long side here, so the squares are taken away.", 0),
    ]),
    keyWords: ["upstream", "exactly opposite", "current"],
    scene: { groups: [], props: props("ferry"), caption: `A ${width.value} m crossing against a ${current.value} m/s current`, people: c.people },
    diagram: { kind: "vectors", arrows: [{ from: [0, 0], to: heading.to, label: `${num(boat.value)} m/s`, ref: "boat" }, { from: heading.to, to: [0, across.value], label: `${num(current.value)} m/s`, ref: "current" }, { from: [0, 0], to: [0, across.value], label: `${width.value} m across: t = ?`, ref: "time", resultant: true }] },
  });
}

/* ---------- Aimed at a stated angle ---------- */

function angledBow({ ctx, c }: Kit): Draft {
  const boat = quantity("boat", "speed of the ferry through the water", onGrid(ctx.rng, 4, 8, 0.5), "ms");
  const angle = quantity("angle", "angle of the bow upstream of straight across", between(ctx.rng, 6, 14), "deg");
  const sideways = boat.value * sinOf(angle.value);
  const current = quantity("current", "speed of the current along the channel", onGrid(ctx.rng, Math.ceil((sideways + 0.5) * 2) / 2, sideways + 1.5, 0.5), "ms");
  const width = quantity("width", "width of the channel", onGrid(ctx.rng, 150, 450, 10), "m");
  const crew = quantity("crew", "crew on board", between(ctx.rng, 3, 9), "item", "distractor");
  const time = quantity("time", "time to cross", width.value / (boat.value * cosOf(angle.value)), "s", "between");
  const net = quantity("net", "speed downstream", current.value - sideways, "ms", "between");
  const drift = quantity("drift", "distance landed downstream of the point opposite", net.value * time.value, "m", "asked");
  const crossWork = `${num(boat.value)} × cos(${degreesText(angle.value)})`;
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, steers a ferry with ${given(crew, `${crew.value} crew`)} across a channel ${given(width)} wide. The ferry moves at ${given(boat)} through the water, with its bow ${key("pointing upstream")} by ${given(angle)} from straight across.`,
      para`The current carries the water ${given(current)} downstream, along the channel.`,
    ],
    question: para`How far ${asked("downstream")} of the point directly opposite its start does the ferry land?`,
    quantities: [boat, angle, current, width, crew, time, net, drift],
    asked: drift,
    equations: [
      equation("time = width ÷ (speed × cos(angle))", ["time", "width", "boat", "angle"], (v) => v.time * v.boat * cosOf(v.angle) - v.width),
      equation("net speed downstream = current − speed × sin(angle)", ["net", "current", "boat", "angle"], (v) => v.net - (v.current - v.boat * sinOf(v.angle))),
      equation("distance downstream = net speed × time", ["drift", "net", "time"], (v) => v.drift - v.net * v.time),
    ],
    relations: relations("Split the ferry's speed into across (× cos) and upstream (× sin); the current takes away the upstream part", ["Split the ferry's speed into across (× sin) and upstream (× cos)", "The angle is measured from straight across, so the part across goes with cosine."], ["The crossing time is the width ÷ the whole boat speed", "Only the part of the speed pointing across the channel brings the ferry to the far side."]),
    steps: [
      { ...step("Only the part of the ferry's speed pointing across the channel brings it to the far side. That part is the speed times cos of the angle.", `${num(width.value)} ÷ (${crossWork})`, time.value, "s", "time"), show: "speed across = speed × cos θ, time = width ÷ speed across", wrong: [[`${num(width.value)} ÷ ${num(boat.value)}`, "That uses the whole speed, but only the part pointing across counts."], [`${num(width.value)} ÷ (${num(boat.value)} × sin(${degreesText(angle.value)}))`, "The angle is measured from straight across, so the part across goes with cosine."]] },
      { ...step("The part of the speed pointing upstream is the speed times sin of the angle. The current pushes downstream, so subtract.", `${num(current.value)} − ${num(boat.value)} × sin(${degreesText(angle.value)})`, net.value, "ms", "net"), wrong: [[`${num(current.value)} + ${num(boat.value)} × sin(${degreesText(angle.value)})`, "The ferry's bow points upstream, so its sideways part works against the current."]] },
      { ...step("The ferry drifts downstream at that net speed for the whole crossing.", `${num(net.value)} × ${num(time.value)}`, drift.value, "m", "drift") },
    ],
    idea: "Resolve the ferry's velocity into a part across the channel and a part along it, then treat the two directions separately.",
    hints: ["Draw the ferry's velocity and split it into a part across and a part upstream.", "The crossing time uses only the part across. The drift uses the current minus the upstream part.", "Remember the angle is measured from the across direction, not from the bank."],
    mistakes: mistakesFor(drift.value, [
      mistake(net.value * (width.value / boat.value), "That finds the crossing time with the whole boat speed. Only the part across counts.", 0),
      mistake((current.value + sideways) * time.value, "That adds the ferry's upstream part to the current. The bow points upstream, so it works against the current.", 1),
      mistake(current.value * time.value, "That forgets the ferry's own push upstream, which takes some of the current away.", 1),
    ]),
    keyWords: ["pointing upstream", "current", "downstream"],
    scene: { groups: [], props: props("ferry"), caption: `A bow ${angle.value}° upstream in a ${current.value} m/s current`, people: c.people },
    diagram: {
      kind: "vectors",
      arrows: [
        { from: [0, 0], to: [-sideways, boat.value * cosOf(angle.value)], label: `${num(boat.value)} m/s over ${width.value} m`, ref: "boat" },
        { from: [-sideways, boat.value * cosOf(angle.value)], to: [current.value - sideways, boat.value * cosOf(angle.value)], label: `${num(current.value)} m/s`, ref: "current" },
        { from: [0, 0], to: [current.value - sideways, boat.value * cosOf(angle.value)], label: "drift = ?", ref: "drift", resultant: true },
      ],
      angle: { at: [0, 0], from: 90, to: 90 + angle.value, label: degreesText(angle.value), ref: "angle" },
    },
  });
}

const BUILDERS: Record<CrossingFrame, (kit: Kit) => Draft> = {
  canoe: canoeSpeed,
  drone: droneDrift,
  ferry: ferryLanding,
  swimmer: swimmerTime,
  aim: aimUpstream,
  angled: angledBow,
};

const crossing: Generator = {
  id: "high.vectors.crossing",
  level: "high",
  topic: TOPIC,
  title: "Across the current",
  frames: ["canoe", "drone", "ferry", "swimmer", "aim", "angled"],
  frameWorlds: { canoe: ["rainforest", "farm"], drone: OUTDOOR_WORLDS, ferry: ["harbour"], swimmer: RIVER_WORLDS, aim: RIVER_WORLDS, angled: ["harbour"] },
  make: (ctx, frame) => BUILDERS[frame as CrossingFrame](kitFor(ctx)),
};

export const VECTORS: Generator[] = [crossing, ...VECTORS_RESULTANT];
