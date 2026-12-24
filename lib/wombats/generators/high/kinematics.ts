import { between, asked, equation, given, key, mistake, para, quantity, quantityText, relations, step } from "../../author";
import type { Diagram, Draft, Generator, Mark } from "../../types";
import type { WorldId } from "../../worlds";
import { article } from "../../words";
import { forReader } from "../../tidy";
import { aOrAn, finish, G, kitFor, mistakesFor, num, onGrid, props, type Kit, introduce } from "./mechanics-kit";
import { HORIZONTAL_LAUNCH } from "./kinematics-launch";

/*
 * Motion in a straight line under a steady acceleration: a vehicle braking
 * to a stop, and something dropped or thrown straight up. The stories give
 * every number the solver needs, in the units a real driver or builder would
 * use (km/h, a reaction time), and the walk converts them to SI.
 */

const TOPIC = "kinematics";

/** A speed in km/h as metres a second. */
const metresPerSecond = (kmh: number) => kmh / 3.6;

/* ---------- Braking ---------- */

type BrakingFrame = "car" | "bike" | "camera" | "train" | "van";

const ROAD_WORLDS: WorldId[] = ["bakery", "construction", "farm", "school", "harbour", "music-hall", "garage", "rainforest", "football", "market", "circus", "hospital"];

const BIKE_WORLDS: WorldId[] = ["bakery", "market", "school", "farm", "football", "harbour", "rainforest"];

const VAN_WORLDS: WorldId[] = ["bakery", "market", "farm", "construction", "garage", "hospital", "school"];

type StopMarks = {
  /** The shaded area under the line: the distance, labelled with the number the story gives or a "?". */
  area?: Mark;
  /** The line itself, named where its slope is what the question asks about. */
  slope?: Mark;
  /** The speed the stop starts from. */
  start?: Mark;
  /** The moment the vehicle stands still. */
  end?: Mark;
};

/** The speed–time graph of a steady stop: a straight line down to zero, with the area under it as the distance. */
function stopGraph(speed: number, deceleration: number, marks: StopMarks): Diagram {
  const stopTime = speed / deceleration;
  return {
    kind: "graph",
    x: { from: 0, to: Number((stopTime * 1.1).toFixed(2)), label: "time (s)" },
    y: { from: 0, to: Number((speed * 1.15).toFixed(2)), label: "speed (m/s)" },
    curves: [{ expr: `${num(speed)} - ${num(deceleration)}x`, label: marks.slope?.label ?? "speed", ...(marks.slope?.ref ? { ref: marks.slope.ref } : {}) }],
    ...(marks.area ? { shade: { from: 0, to: Number(stopTime.toFixed(2)), curve: 0, label: marks.area.label, ...(marks.area.ref ? { ref: marks.area.ref } : {}) } } : {}),
    points: [...(marks.start ? [{ x: 0, y: Number(speed.toFixed(2)), ...marks.start }] : []), ...(marks.end ? [{ x: Number(stopTime.toFixed(2)), y: 0, ...marks.end }] : [])],
  };
}

/** The speed–time graph of reaction then braking: level for the reaction time, then a steady fall to rest. */
function reactionGraph(speed: number, reactionTime: number, deceleration: number, marks: { start: Mark; reaction: Mark; total: Mark }): Diagram {
  const stopTime = reactionTime + speed / deceleration;
  // max(0, x − T) written with abs, which the graph's expression reader knows.
  const braking = `((x - ${num(reactionTime)}) + abs(x - ${num(reactionTime)})) ÷ 2`;
  return {
    kind: "graph",
    x: { from: 0, to: Number((stopTime * 1.1).toFixed(2)), label: "time (s)" },
    y: { from: 0, to: Number((speed * 1.15).toFixed(2)), label: "speed (m/s)" },
    curves: [{ expr: `${num(speed)} - ${num(deceleration)} × ${braking}`, label: "speed" }],
    shade: { from: 0, to: Number(stopTime.toFixed(2)), curve: 0, label: marks.total.label, ...(marks.total.ref ? { ref: marks.total.ref } : {}) },
    points: [
      { x: 0, y: Number(speed.toFixed(2)), ...marks.start },
      { x: reactionTime, y: Number(speed.toFixed(2)), ...marks.reaction },
    ],
  };
}

const STOPPING_DISTANCE = "stopping distance = u² ÷ (2 × deceleration)";

function carStops({ ctx, c, w }: Kit): Draft {
  const speed = quantity("speed", "speed of the car", onGrid(ctx.rng, 30, 110, 5), "kmh");
  const decel = quantity("decel", "deceleration of the car", onGrid(ctx.rng, 4, 8, 0.5), "ms2");
  const mass = quantity("mass", "mass of the car", onGrid(ctx.rng, 900, 1800, 50), "kg", "distractor");
  const u = quantity("u", "speed in metres a second", metresPerSecond(speed.value), "ms", "between");
  const dist = quantity("dist", "stopping distance", u.value ** 2 / (2 * decel.value), "m", "asked");
  return finish({
    story: [
      para`${aOrAn(mass, true)} ${given(mass)} car is travelling at ${given(speed)} along a straight, level road ${w.at}, with ${article(c.thing.name)} on the back seat. ${introduce(c, w)} is at the wheel.`,
      para`A dog trots into the road, and the driver ${key("brakes hard")}. The brakes slow the car at a steady ${given(decel)} until it stops.`,
    ],
    question: para`How far does the car travel while ${asked("stopping")}?`,
    quantities: [speed, decel, mass, u, dist],
    asked: dist,
    equations: [
      equation("u = speed ÷ 3.6", ["u", "speed"], (v) => v.u - v.speed / 3.6),
      equation("u² = 2 × deceleration × distance", ["dist", "u", "decel"], (v) => v.u * v.u - 2 * v.decel * v.dist),
    ],
    relations: relations(STOPPING_DISTANCE, ["stopping distance = u ÷ deceleration", "That is the time to stop, in seconds, not a distance."], ["stopping distance = u² ÷ deceleration", "The 2 is missing. From v² = u² + 2as with v = 0, the distance is u² ÷ 2a."]),
    steps: [
      { ...step("The deceleration is in metres per second squared, so change the speed from kilometres an hour to metres a second.", `${num(speed.value)} ÷ 3.6`, u.value, "ms", "u"), wrong: [[`${num(speed.value)} × 3.6`, "A kilometre an hour is slower than a metre a second, so divide by 3.6."]] },
      { ...step("It ends at rest, so v = 0 in v² = u² + 2as, with the deceleration as a negative acceleration.", `${num(u.value)}^2 ÷ (2 × ${num(decel.value)})`, dist.value, "m", "dist"), show: "0 = u² − 2ad, so d = u² ÷ 2a", wrong: [[`${num(u.value)}^2 ÷ ${num(decel.value)}`, "The 2 in 2a is missing."], [`${num(u.value)} ÷ (2 × ${num(decel.value)})`, "The speed must be squared: distance goes with u², not u."]] },
    ],
    idea: "A steady braking stops in a distance of u² ÷ 2a, because the speed falls to zero over that distance.",
    hints: ["Do the speed and the deceleration use the same units? Convert before anything else.", "The car ends at rest. Which equation of motion links speed, acceleration and distance, with no time?", "Use v² = u² + 2as with v = 0 and the acceleration negative."],
    mistakes: mistakesFor(dist.value, [
      mistake(speed.value ** 2 / (2 * decel.value), "That uses the speed in km/h without converting. Divide by 3.6 to get metres a second first.", 0),
      mistake(u.value ** 2 / decel.value, "That leaves out the 2 in 2a. The distance is u² ÷ 2a.", 1),
      mistake(u.value / decel.value, "That is the time to stop. The distance needs u², not u.", 1),
    ]),
    keyWords: ["brakes hard", "steady", "level road"],
    scene: { groups: [], props: props("car"), caption: `A car at ${speed.value} km/h braking at ${decel.value} m/s²`, people: c.people },
    diagram: stopGraph(u.value, decel.value, { area: { label: "distance = ?", ref: "dist" }, start: { label: quantityText(speed), ref: "speed" } }),
  });
}

function bikeDeceleration({ ctx, c, w }: Kit): Draft {
  const speed = quantity("speed", "speed of the bike", onGrid(ctx.rng, 12, 27, 1), "kmh");
  // A loaded front basket limits a bicycle to about 4 m/s² before it tips forwards.
  const target = onGrid(ctx.rng, 2, 3.5, 0.5);
  const stop = quantity("stop", "distance to stop", Number((metresPerSecond(speed.value) ** 2 / (2 * target)).toFixed(1)), "m");
  const load = quantity("load", "mass of the deliveries in the basket", between(ctx.rng, 6, 30), "kg", "distractor");
  const u = quantity("u", "speed in metres a second", metresPerSecond(speed.value), "ms", "between");
  const decel = quantity("decel", "deceleration of the bike", u.value ** 2 / (2 * stop.value), "ms2", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} rides a delivery bicycle at ${given(speed)}, with ${given(load)} of deliveries in the basket on the front.`,
      para`At the corner ${c.local.they} ${c.local.does("squeeze")} both brakes ${key("evenly")} and the bicycle rolls ${given(stop)} before it stops, losing speed at a steady rate.`,
    ],
    question: para`What is the bicycle's ${asked("deceleration")}?`,
    quantities: [speed, stop, load, u, decel],
    asked: decel,
    equations: [
      equation("u = speed ÷ 3.6", ["u", "speed"], (v) => v.u - v.speed / 3.6),
      equation("u² = 2 × deceleration × distance", ["decel", "u", "stop"], (v) => v.u * v.u - 2 * v.decel * v.stop),
    ],
    relations: relations("deceleration = u² ÷ (2 × stopping distance)", ["deceleration = u ÷ stopping distance", "That mixes up a speed with a distance. The speed has to be squared."], ["deceleration = u² × stopping distance ÷ 2", "The distance divides; a longer stop means a gentler deceleration."]),
    steps: [
      { ...step("Change the speed from kilometres an hour to metres a second.", `${num(speed.value)} ÷ 3.6`, u.value, "ms", "u"), wrong: [[`${num(speed.value)} × 3.6`, "Divide by 3.6 to go from km/h to m/s."]] },
      { ...step("The bicycle ends at rest, so all its speed is lost over the stopping distance.", `${num(u.value)}^2 ÷ (2 × ${num(stop.value)})`, decel.value, "ms2", "decel"), show: "0 = u² − 2ad, so a = u² ÷ 2d", wrong: [[`${num(u.value)}^2 ÷ ${num(stop.value)}`, "The 2 in 2d is missing."], [`${num(u.value)} ÷ (2 × ${num(stop.value)})`, "The speed has to be squared."]] },
    ],
    idea: "The deceleration that stops a body in a given distance is u² ÷ 2d, so the same distance from a higher speed needs a harder stop.",
    hints: ["Make the speed and the distance use the same unit system first.", "There is no time in the story, so choose the equation of motion without t.", "v² = u² + 2as with v = 0, solved for a, gives a negative result: the size is the deceleration."],
    mistakes: mistakesFor(decel.value, [
      mistake(speed.value ** 2 / (2 * stop.value), "That uses the speed in km/h. Convert to m/s first by dividing by 3.6.", 0),
      mistake(u.value ** 2 / stop.value, "That leaves out the 2 in 2d. It should be u² ÷ 2d.", 1),
      mistake(u.value / (2 * stop.value), "That forgets to square the speed.", 1),
    ]),
    keyWords: ["brakes", "stops", "steady rate"],
    scene: { groups: [], props: props("bicycle"), caption: `A bike at ${speed.value} km/h stopping in ${stop.value} m`, people: c.people },
    diagram: stopGraph(u.value, decel.value, { area: { label: quantityText(stop), ref: "stop" }, slope: { label: "slope = −a, a = ?", ref: "decel" }, start: { label: quantityText(speed), ref: "speed" } }),
  });
}

function cameraStopping({ ctx, c }: Kit): Draft {
  const speed = quantity("speed", "speed past the camera", onGrid(ctx.rng, 40, 100, 5), "kmh");
  const reaction = quantity("reaction", "reaction time", onGrid(ctx.rng, 0.5, 1.5, 0.1), "s");
  const decel = quantity("decel", "deceleration once braking", onGrid(ctx.rng, 4, 8, 0.5), "ms2");
  const height = quantity("height", "height of the camera above the road", onGrid(ctx.rng, 4, 7, 0.5), "m", "distractor");
  const u = quantity("u", "speed in metres a second", metresPerSecond(speed.value), "ms", "between");
  const thinking = quantity("thinking", "distance travelled while reacting", u.value * reaction.value, "m", "between");
  const total = quantity("total", "total stopping distance", thinking.value + u.value ** 2 / (2 * decel.value), "m", "asked");
  // Later steps are written from the earlier results as printed, so copying the working reaches the same figure.
  const uShown = forReader(u.value);
  const thinkingShown = forReader(uShown * reaction.value);
  return finish({
    story: [
      para`A speed camera, mounted ${given(height)} above the road, records a car passing at ${given(speed)}. Just beyond it, ${c.friend.run} ${c.friend.does("step", true)} out to cross.`,
      para`The driver takes ${given(reaction)} to react, and the car carries on at ${key("the same speed")} during that time. Then the brakes slow it at a steady ${given(decel)} until it stops.`,
    ],
    question: para`What is the car's ${asked("total stopping distance")}, from the moment the driver notices?`,
    quantities: [speed, reaction, decel, height, u, thinking, total],
    asked: total,
    equations: [
      equation("u = speed ÷ 3.6", ["u", "speed"], (v) => v.u - v.speed / 3.6),
      equation("thinking distance = u × reaction time", ["thinking", "u", "reaction"], (v) => v.thinking - v.u * v.reaction),
      equation("total = thinking distance + u² ÷ 2a", ["total", "thinking", "u", "decel"], (v) => v.total - v.thinking - v.u * v.u / (2 * v.decel)),
    ],
    relations: relations("total = u × reaction time + u² ÷ (2 × deceleration)", ["total = u² ÷ (2 × deceleration)", "That is only the braking part. The car also moves while the driver is still reacting."], ["total = u × (reaction time + u ÷ deceleration) ÷ 2", "The reaction part is at the full speed, with no ½: only the braking part is a slowing-down."]),
    steps: [
      { ...step("Change the speed to metres a second.", `${num(speed.value)} ÷ 3.6`, u.value, "ms", "u") },
      { ...step("During the reaction time the car doesn't slow down, so it covers speed × time.", `${num(uShown)} × ${num(reaction.value)}`, thinking.value, "m", "thinking"), wrong: [[`${num(u.value)} ÷ ${num(reaction.value)}`, "Distance is speed times time, not divided by it."]] },
      { ...step("Once the brakes bite, the car stops in u² ÷ 2a. Add the reaction distance.", `${num(thinkingShown)} + ${num(uShown)}^2 ÷ (2 × ${num(decel.value)})`, total.value, "m", "total"), show: "total = thinking distance + braking distance", wrong: [[`${num(u.value)}^2 ÷ (2 × ${num(decel.value)})`, "That is only the braking distance; the reaction distance is missing."], [`${num(thinking.value)} + ${num(u.value)}^2 ÷ ${num(decel.value)}`, "The 2 in 2a is missing from the braking part."]] },
    ],
    idea: "Stopping takes two stretches: at full speed while the driver reacts, then slowing down steadily under the brakes.",
    hints: ["The car doesn't begin to slow until the brakes are on. What is it doing in the reaction time?", "Find the reaction distance (speed × time) and the braking distance separately.", "Convert the speed to metres a second before anything else."],
    mistakes: mistakesFor(total.value, [
      mistake(u.value ** 2 / (2 * decel.value), "That is only the braking distance. Add the distance covered while the driver reacts.", 2),
      mistake(speed.value * reaction.value + speed.value ** 2 / (2 * decel.value), "That uses the speed in km/h. Convert to m/s first.", 0),
      mistake(thinking.value + u.value ** 2 / decel.value, "That leaves out the 2 in 2a in the braking part.", 2),
      mistake(thinking.value, "That is only the reaction distance. The car still has to brake to a stop.", 2),
    ]),
    keyWords: ["speed camera", "react", "brakes"],
    scene: { groups: [], props: props("speed-camera"), caption: `A car at ${speed.value} km/h, ${reaction.value} s to react`, people: c.people },
    diagram: reactionGraph(u.value, reaction.value, decel.value, { start: { label: quantityText(speed), ref: "speed" }, reaction: { label: `reacts for ${quantityText(reaction)}`, ref: "reaction" }, total: { label: "total = ?", ref: "total" } }),
  });
}

function trainStopTime({ ctx, c, w }: Kit): Draft {
  const speed = quantity("speed", "speed of the train", onGrid(ctx.rng, 50, 120, 5), "kmh");
  const decel = quantity("decel", "deceleration of the train", onGrid(ctx.rng, 0.5, 1.2, 0.1), "ms2");
  const carriages = quantity("carriages", "carriages", between(ctx.rng, 4, 12), "item", "distractor");
  const u = quantity("u", "speed in metres a second", metresPerSecond(speed.value), "ms", "between");
  const time = quantity("time", "time to stop", u.value / decel.value, "s", "asked");
  return finish({
    story: [
      para`A train of ${given(carriages, `${carriages.value} carriages`)} is running at ${given(speed)} towards a station. ${introduce(c, w)} waits on the station platform.`,
      para`The driver applies the brakes ${key("smoothly")}, and the train slows at a steady ${given(decel)} until it stops.`,
    ],
    question: para`How many seconds does the train take to ${asked("stop")}?`,
    quantities: [speed, decel, carriages, u, time],
    asked: time,
    equations: [
      equation("u = speed ÷ 3.6", ["u", "speed"], (v) => v.u - v.speed / 3.6),
      equation("v = u − a × t, with v = 0", ["time", "u", "decel"], (v) => v.u - v.decel * v.time),
    ],
    relations: relations("time = u ÷ deceleration", ["time = u² ÷ (2 × deceleration)", "That is the stopping distance, not the time."], ["time = deceleration ÷ u", "A gentler deceleration takes longer, so the deceleration is on the bottom."]),
    steps: [
      { ...step("Change the speed to metres a second.", `${num(speed.value)} ÷ 3.6`, u.value, "ms", "u"), wrong: [[`${num(speed.value)} × 3.6`, "Divide by 3.6 to go from km/h to m/s."]] },
      { ...step("The speed falls by the deceleration every second, from u down to zero.", `${num(u.value)} ÷ ${num(decel.value)}`, time.value, "s", "time"), show: "v = u − at, with v = 0, so t = u ÷ a", wrong: [[`${num(u.value)} × ${num(decel.value)}`, "Time is speed over deceleration, not speed times it."]] },
    ],
    idea: "A steady deceleration takes off the same speed every second, so the time to stop is the speed divided by the deceleration.",
    hints: ["Which units does the deceleration use? Make the speed match.", "The speed drops by the deceleration each second until it is zero.", "Use v = u + at with v = 0 and a negative."],
    mistakes: mistakesFor(time.value, [
      mistake(speed.value / decel.value, "That uses the speed in km/h without converting. Divide by 3.6 first.", 0),
      mistake(u.value ** 2 / (2 * decel.value), "That is the stopping distance in metres, not the time in seconds.", 1),
      mistake(u.value * decel.value, "That multiplies. The time is the speed divided by the deceleration.", 1),
    ]),
    keyWords: ["brakes", "steady", "station"],
    scene: { groups: [], props: props("train"), caption: `A train at ${speed.value} km/h braking at ${decel.value} m/s²`, people: c.people },
    diagram: stopGraph(u.value, decel.value, { start: { label: quantityText(speed), ref: "speed" }, end: { label: "t = ?", ref: "time" } }),
  });
}

function vanTopSpeed({ ctx, c, w }: Kit): Draft {
  const gap = quantity("gap", "gap to the junction", onGrid(ctx.rng, 20, 80, 5), "m");
  const decel = quantity("decel", "deceleration of the van", onGrid(ctx.rng, 4, 7, 0.5), "ms2");
  const load = quantity("load", "load in the van", onGrid(ctx.rng, 150, 600, 50), "kg", "distractor");
  const u = quantity("u", "greatest speed in metres a second", Math.sqrt(2 * decel.value * gap.value), "ms", "between");
  const kmh = quantity("kmh", "greatest speed in kilometres an hour", u.value * 3.6, "kmh", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} drives a delivery van ${w.at} with ${given(load)} of parcels in the back. A junction lies ${given(gap)} ahead, and the van must be able to stop before it.`,
      para`The brakes can slow the van at a steady ${given(decel)} at best, and the driver brakes ${key("the instant")} the van is level with the sign.`,
    ],
    question: para`What is the ${asked("greatest speed")}, in kilometres an hour, from which the van can still stop in time?`,
    quantities: [gap, decel, load, u, kmh],
    asked: kmh,
    equations: [
      equation("u² = 2 × deceleration × distance", ["u", "decel", "gap"], (v) => v.u * v.u - 2 * v.decel * v.gap),
      equation("km/h = m/s × 3.6", ["kmh", "u"], (v) => v.kmh - v.u * 3.6),
    ],
    relations: relations("u = √(2 × deceleration × distance)", ["u = 2 × deceleration × distance", "That is u², not u. Take the square root."], ["u = distance ÷ deceleration", "A speed can't come from a distance divided by an acceleration. The units don't fit."]),
    steps: [
      { ...step("With v = 0, v² = u² + 2as gives u² = 2ad. Take the square root.", `√(2 × ${num(decel.value)} × ${num(gap.value)})`, u.value, "ms", "u"), show: "u² = 2ad, so u = √(2ad)", wrong: [[`2 × ${num(decel.value)} × ${num(gap.value)}`, "That is u². Take the square root to get u itself."], [`√(${num(decel.value)} × ${num(gap.value)})`, "The 2 in 2ad is missing."]] },
      { ...step("A metre a second is 3.6 kilometres an hour.", `${num(u.value)} × 3.6`, kmh.value, "kmh", "kmh"), wrong: [[`${num(u.value)} ÷ 3.6`, "To get km/h from m/s multiply by 3.6."]] },
    ],
    idea: "The greatest speed that stops within a gap is the one whose stopping distance u² ÷ 2a just equals the gap.",
    hints: ["Turn the question round: which speed has a stopping distance exactly equal to the gap?", "Use v² = u² + 2as with v = 0, then solve for u.", "The answer comes out in metres a second, so convert to km/h at the end."],
    mistakes: mistakesFor(kmh.value, [
      mistake(u.value, "That is the speed in metres a second. Multiply by 3.6 for kilometres an hour.", 1),
      mistake(Math.sqrt(decel.value * gap.value) * 3.6, "That leaves out the 2 in 2ad.", 0),
      mistake(2 * decel.value * gap.value * 3.6, "That never takes the square root of 2ad.", 0),
    ]),
    keyWords: ["junction", "stop", "steady"],
    scene: { groups: [], props: props("delivery-van"), caption: `A van with ${gap.value} m to stop in`, people: c.people },
    diagram: stopGraph(u.value, decel.value, { area: { label: quantityText(gap), ref: "gap" }, start: { label: "top speed = ?", ref: "kmh" } }),
  });
}

const BRAKING_BUILDERS: Record<BrakingFrame, (kit: Kit) => Draft> = {
  car: carStops,
  bike: bikeDeceleration,
  camera: cameraStopping,
  train: trainStopTime,
  van: vanTopSpeed,
};

const braking: Generator = {
  id: "high.kinematics.braking",
  level: "high",
  topic: TOPIC,
  title: "Braking distance",
  frames: ["car", "bike", "camera", "train", "van"],
  frameWorlds: { car: ROAD_WORLDS, bike: BIKE_WORLDS, camera: ROAD_WORLDS, van: VAN_WORLDS },
  make: (ctx, frame) => BRAKING_BUILDERS[frame as BrakingFrame](kitFor(ctx)),
};

/* ---------- Dropped and thrown ---------- */

type VerticalFrame = "spanner" | "balcony" | "juggler" | "catch" | "toss";

const GRAVITY_NOTE = "Ignore air resistance.";

const BUILDING_WORLDS: WorldId[] = ["bakery", "school", "hospital", "music-hall", "garage", "market", "construction", "football", "circus", "farm", "harbour"];

const CATCH_WORLDS: WorldId[] = ["football", "school", "circus", "market"];

type FlightMarks = {
  /** Where it starts, when that is above the ground: the height the story gives. */
  start?: Mark;
  landing?: Mark;
  top?: Mark;
  /** The slope of the curve at the landing, which is the speed there. */
  speedAtLanding?: Mark;
};

/** Height against time for something dropped or thrown: a downward parabola, drawn up to the moment it lands. */
function flightGraph(start: number, speed: number, g: number, marks: FlightMarks): Diagram {
  const landsAt = (speed + Math.sqrt(speed * speed + 2 * g * start)) / g;
  const peak = start + (speed * speed) / (2 * g);
  const terms = [start > 0 ? num(start) : "", speed > 0 ? `${num(speed)}x` : ""].filter(Boolean).join(" + ");
  const withRef = (mark: Mark) => ({ label: mark.label, ...(mark.ref ? { ref: mark.ref } : {}) });
  return {
    kind: "graph",
    x: { from: 0, to: Number((landsAt * 1.1).toFixed(2)), label: "time (s)" },
    y: { from: 0, to: Number((peak * 1.15).toFixed(2)), label: "height (m)" },
    curves: [{ expr: `${terms ? `${terms} ` : ""}− ${num(g / 2)}x^2`, label: "height" }],
    points: [
      ...(marks.start ? [{ x: 0, y: Number(start.toFixed(2)), ...withRef(marks.start) }] : []),
      ...(marks.landing ? [{ x: Number(landsAt.toFixed(2)), y: 0, ...withRef(marks.landing) }] : []),
      ...(marks.top ? [{ x: Number((speed / g).toFixed(2)), y: Number(peak.toFixed(2)), ...withRef(marks.top) }] : []),
    ],
    ...(marks.speedAtLanding ? { tangent: { curve: 0, at: Number(landsAt.toFixed(2)), ...withRef(marks.speedAtLanding) } } : {}),
  };
}

const gravity = () => quantity("g", "acceleration of gravity", G, "ms2");

function spannerFall({ ctx, c, w }: Kit): Draft {
  const height = quantity("height", "height above the ground", between(ctx.rng, 8, 45), "m");
  const g = gravity();
  const mass = quantity("mass", "mass of the spanner", onGrid(ctx.rng, 0.3, 1.2, 0.1), "kg", "distractor");
  const landing = quantity("landing", "speed on landing", Math.sqrt(2 * g.value * height.value), "ms", "between");
  const time = quantity("time", "time to fall", landing.value / g.value, "s", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} rides a builders' lift up the side of a building. At ${given(height)} above the ground ${c.local.they} ${c.local.does("drop")} ${aOrAn(mass)} ${given(mass)} spanner. It falls from rest and lands on the ground below.`,
      para`Take the acceleration of gravity to be ${given(g)}. ${GRAVITY_NOTE}`,
    ],
    question: para`How many seconds does the spanner take to ${asked("reach the ground")}?`,
    quantities: [height, g, mass, landing, time],
    asked: time,
    equations: [
      equation("v² = 2gh", ["landing", "g", "height"], (v) => v.landing * v.landing - 2 * v.g * v.height),
      equation("v = g × t", ["time", "landing", "g"], (v) => v.landing - v.g * v.time),
    ],
    relations: relations("v² = 2gh, then t = v ÷ g", ["t = h ÷ g", "A distance over an acceleration isn't a time. The fall is not at a steady speed."], ["t = 2h ÷ g", "That is the time squared. The time itself is the square root of 2h ÷ g."]),
    steps: [
      { ...step("The spanner starts from rest, so after falling h it has speed √(2gh).", `√(2 × ${num(g.value)} × ${num(height.value)})`, landing.value, "ms", "landing"), show: "v² = u² + 2gh with u = 0", wrong: [[`2 × ${num(g.value)} × ${num(height.value)}`, "That is v². Take the square root."], [`√(${num(g.value)} × ${num(height.value)})`, "The 2 in 2gh is missing."]] },
      { ...step("Gravity adds g to the speed every second, from rest, so the time is v ÷ g.", `${num(landing.value)} ÷ ${num(g.value)}`, time.value, "s", "time"), show: "v = u + gt with u = 0, so t = v ÷ g", wrong: [[`${num(landing.value)} × ${num(g.value)}`, "Time is the speed divided by g, not multiplied."]] },
    ],
    idea: "Something dropped from rest gains speed at g every second, so its speed and its fall time follow from the height.",
    hints: ["It starts from rest, so the starting speed is zero.", "Find the speed on landing from the height first, with the equation that has no time in it.", "Then use v = u + gt to turn that speed into a time."],
    mistakes: mistakesFor(time.value, [
      mistake(Math.sqrt(height.value / g.value), "That leaves out the 2 in 2h ÷ g.", 0),
      mistake(height.value / g.value, "That uses h ÷ g, which drops both the 2 and the square root of 2h ÷ g.", 0),
      mistake(landing.value, "That is the speed on landing in m/s. The question wants the time.", 1),
    ]),
    keyWords: ["lift", "drop", "from rest"],
    scene: { groups: [], props: props("lift-car"), caption: `A spanner dropped from ${height.value} m`, people: c.people },
    diagram: flightGraph(height.value, 0, g.value, { start: { label: quantityText(height), ref: "height" }, landing: { label: "lands: t = ?", ref: "time" } }),
  });
}

function balconyLanding({ ctx, c, w }: Kit): Draft {
  const height = quantity("height", "height of the balcony", onGrid(ctx.rng, 4, 30, 0.5), "m");
  const g = gravity();
  const mass = quantity("mass", "mass of the ball", onGrid(ctx.rng, 0.1, 0.8, 0.05), "kg", "distractor");
  const landing = quantity("landing", "speed on landing in metres a second", Math.sqrt(2 * g.value * height.value), "ms", "between");
  const kmh = quantity("kmh", "speed on landing in kilometres an hour", landing.value * 3.6, "kmh", "asked");
  return finish({
    story: [
      para`${c.friend.run} leans over a balcony ${w.at} and lets go of ${aOrAn(mass)} ${given(mass)} ball, which drops from rest. The balcony is ${given(height)} above the ground.`,
      para`Use ${given(g)} for gravity. ${GRAVITY_NOTE}`,
    ],
    question: para`How fast, in kilometres an hour, is the ball moving when it ${asked("hits the ground")}?`,
    quantities: [height, g, mass, landing, kmh],
    asked: kmh,
    equations: [
      equation("v² = 2gh", ["landing", "g", "height"], (v) => v.landing * v.landing - 2 * v.g * v.height),
      equation("km/h = m/s × 3.6", ["kmh", "landing"], (v) => v.kmh - v.landing * 3.6),
    ],
    relations: relations("v² = 2gh, from rest", ["v = g × h", "Gravity times a height has no sensible unit. The speed squared is 2gh."], ["v² = gh", "The 2 is missing: from rest, v² = 2gh."]),
    steps: [
      { ...step("From rest, falling a height h gives v² = 2gh.", `√(2 × ${num(g.value)} × ${num(height.value)})`, landing.value, "ms", "landing"), show: "v² = u² + 2gh with u = 0", wrong: [[`2 × ${num(g.value)} × ${num(height.value)}`, "That is v². Take the square root."], [`√(${num(g.value)} × ${num(height.value)})`, "The 2 in 2gh is missing."]] },
      { ...step("A metre a second is 3.6 kilometres an hour.", `${num(landing.value)} × 3.6`, kmh.value, "kmh", "kmh"), wrong: [[`${num(landing.value)} ÷ 3.6`, "Going from m/s to km/h makes the number bigger."]] },
    ],
    idea: "The energy a ball loses in height, mgh, becomes the energy of its motion, so v² = 2gh whatever the mass.",
    hints: ["Does the ball's mass matter for how fast it falls?", "It starts from rest. Which equation links speed, gravity and height?", "The answer is wanted in kilometres an hour."],
    mistakes: mistakesFor(kmh.value, [
      mistake(landing.value, "That is the speed in metres a second. Multiply by 3.6 for kilometres an hour.", 1),
      mistake(Math.sqrt(g.value * height.value) * 3.6, "That leaves out the 2 in v² = 2gh.", 0),
      mistake(2 * g.value * height.value * 3.6, "That is 2gh converted, but the square root is missing.", 0),
    ]),
    keyWords: ["balcony", "from rest", "ground"],
    scene: { groups: [], props: props("launched-ball"), caption: `A ball dropped from ${height.value} m`, people: c.people },
    diagram: flightGraph(height.value, 0, g.value, { start: { label: quantityText(height), ref: "height" }, landing: { label: "lands" }, speedAtLanding: { label: "speed = ?", ref: "kmh" } }),
  });
}

function jugglerPeak({ ctx, c, w }: Kit): Draft {
  // A juggled club peaks 1 to 3 m above the hand, which takes a throw of about 4.5 to 7.5 m/s.
  const speed = quantity("speed", "speed of the throw", onGrid(ctx.rng, 4.5, 7.5, 0.5), "ms");
  const hand = quantity("hand", "height of the hand above the floor", onGrid(ctx.rng, 1.1, 1.6, 0.1), "m");
  const g = gravity();
  const mass = quantity("mass", "mass of the club", onGrid(ctx.rng, 0.2, 0.4, 0.05), "kg", "distractor");
  const rise = quantity("rise", "rise above the hand", speed.value ** 2 / (2 * g.value), "m", "between");
  const peak = quantity("peak", "greatest height above the floor", hand.value + rise.value, "m", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} throws ${aOrAn(mass)} ${given(mass)} club straight up at ${given(speed)} from a hand ${given(hand)} above the floor.`,
      para`The club turns over and over, but only its up-and-down motion matters. Use ${given(g)} for gravity. ${GRAVITY_NOTE}`,
    ],
    question: para`What is the ${asked("greatest height")} the club reaches above the floor?`,
    quantities: [speed, hand, g, mass, rise, peak],
    asked: peak,
    equations: [
      equation("rise = u² ÷ 2g", ["rise", "speed", "g"], (v) => v.rise * 2 * v.g - v.speed * v.speed),
      equation("peak = hand + rise", ["peak", "hand", "rise"], (v) => v.peak - v.hand - v.rise),
    ],
    relations: relations("rise = u² ÷ 2g, since the club stops for an instant at the top", ["rise = u ÷ g", "That is the time to the top, not the height."], ["rise = u² ÷ g", "The 2 is missing: with v = 0 at the top, v² = u² − 2gh gives h = u² ÷ 2g."]),
    steps: [
      { ...step("At the top the club is momentarily at rest, so the speed it was thrown with is used up in the climb.", `${num(speed.value)}^2 ÷ (2 × ${num(g.value)})`, rise.value, "m", "rise"), show: "0 = u² − 2gh, so h = u² ÷ 2g", wrong: [[`${num(speed.value)}^2 ÷ ${num(g.value)}`, "The 2 in 2g is missing."], [`${num(speed.value)} ÷ (2 × ${num(g.value)})`, "The speed has to be squared."]] },
      { ...step("The rise is measured from the hand, so add the hand's height.", `${num(hand.value)} + ${num(rise.value)}`, peak.value, "m", "peak"), wrong: [[`${num(rise.value)}`, "That is the height above the hand, not above the floor."]] },
    ],
    idea: "On the way up, gravity takes off the club's speed; the height at which it hits zero is u² ÷ 2g.",
    hints: ["At the very top, what is the club's speed?", "Use the equation of motion that links speed, acceleration and height, with no time.", "The throw starts at the hand, not at the floor."],
    mistakes: mistakesFor(peak.value, [
      mistake(rise.value, "That is the height above the hand. Add the height of the hand.", 1),
      mistake(hand.value + speed.value ** 2 / g.value, "That leaves out the 2 in 2g.", 0),
      mistake(hand.value + speed.value / g.value, "That is the time to the top added to the hand's height. Height needs u² ÷ 2g.", 0),
    ]),
    keyWords: ["straight up", "club", "above the floor"],
    scene: { groups: [], props: props("launched-ball"), caption: `A club thrown up at ${speed.value} m/s`, people: c.people },
    diagram: flightGraph(hand.value, speed.value, g.value, { start: { label: `hand ${quantityText(hand)}`, ref: "hand" }, top: { label: "top: h = ?", ref: "peak" } }),
  });
}

function airTime({ ctx, c, w }: Kit): Draft {
  const speed = quantity("speed", "speed of the throw", onGrid(ctx.rng, 8, 20, 1), "ms");
  const g = gravity();
  const mass = quantity("mass", "mass of the ball", onGrid(ctx.rng, 0.35, 0.45, 0.01), "kg", "distractor");
  const up = quantity("up", "time to reach the top", speed.value / g.value, "s", "between");
  const total = quantity("total", "time in the air", 2 * up.value, "s", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} throws ${aOrAn(mass)} ${given(mass)} ball straight up at ${given(speed)} and catches it again at exactly the height it left ${c.local.their} hands.`,
      para`Use ${given(g)} for gravity. ${GRAVITY_NOTE}`,
    ],
    question: para`How many seconds is the ball ${asked("in the air")}?`,
    quantities: [speed, g, mass, up, total],
    asked: total,
    equations: [
      equation("time up = u ÷ g", ["up", "speed", "g"], (v) => v.up * v.g - v.speed),
      equation("time in the air = 2 × time up", ["total", "up"], (v) => v.total - 2 * v.up),
    ],
    relations: relations("time in the air = 2 × (u ÷ g), up and back down", ["time in the air = u ÷ g", "That is only the trip up. The ball must come down again."], ["time in the air = 2u ÷ g²", "Gravity is not squared here: the speed drops by g every second."]),
    steps: [
      { ...step("Gravity takes g off the speed every second until the ball stops at the top.", `${num(speed.value)} ÷ ${num(g.value)}`, up.value, "s", "up"), show: "v = u − gt with v = 0, so t = u ÷ g", wrong: [[`${num(speed.value)} × ${num(g.value)}`, "Time is the speed divided by g."]] },
      { ...step("The way down takes just as long, so double it.", `2 × ${num(up.value)}`, total.value, "s", "total"), wrong: [[`${num(up.value)}`, "That is only the way up."]] },
    ],
    idea: "Going up and coming down at the same height take equal times, so the time in the air is twice the time to the top.",
    hints: ["Find how long the ball takes to stop rising. What is its speed at the top?", "Is the climb back down any quicker or slower than the climb up?", "Two equal trips make the whole flight."],
    mistakes: mistakesFor(total.value, [
      mistake(up.value, "That is the time to the top only. Double it for the whole flight.", 1),
      mistake(speed.value ** 2 / g.value, "That is the distance-style formula, in metres. The flight time is 2u ÷ g.", 0),
      mistake(2 * speed.value * g.value, "That multiplies the speed by g. Time is the speed divided by g.", 0),
    ]),
    keyWords: ["straight up", "catches", "same height"],
    scene: { groups: [], props: props("launched-ball"), caption: `A ball thrown up at ${speed.value} m/s`, people: c.people },
    diagram: flightGraph(0, speed.value, g.value, { landing: { label: "caught: t = ?", ref: "total" } }),
  });
}

function tossFromBalcony({ ctx, c, w }: Kit): Draft {
  const height = quantity("height", "height of the balcony", between(ctx.rng, 4, 20), "m");
  const speed = quantity("speed", "speed of the throw", onGrid(ctx.rng, 3, 10, 0.5), "ms");
  const g = gravity();
  const mass = quantity("mass", "mass of the ball", onGrid(ctx.rng, 0.1, 0.6, 0.05), "kg", "distractor");
  const landing = quantity("landing", "speed on reaching the ground", Math.sqrt(speed.value ** 2 + 2 * g.value * height.value), "ms", "between");
  const time = quantity("time", "time until it lands", (speed.value + landing.value) / g.value, "s", "asked");
  return finish({
    story: [
      para`${c.friend.run} stands on a balcony ${given(height)} above the ground ${w.at} and throws ${aOrAn(mass)} ${given(mass)} ball straight up at ${given(speed)}. The ball misses the balcony on the way down and lands on the ground below.`,
      para`Use ${given(g)} for gravity. ${GRAVITY_NOTE}`,
    ],
    question: para`How many seconds after the throw does the ball ${asked("land")}?`,
    quantities: [height, speed, g, mass, landing, time],
    asked: time,
    equations: [
      equation("v² = u² + 2gh, taking down as positive", ["landing", "speed", "g", "height"], (v) => v.landing * v.landing - v.speed * v.speed - 2 * v.g * v.height),
      equation("v = −u + g × t, taking down as positive", ["time", "speed", "landing", "g"], (v) => v.landing - (v.g * v.time - v.speed)),
    ],
    relations: relations("find the landing speed with v² = u² + 2gh, then t = (u + v) ÷ g", ["t = (v − u) ÷ g", "The ball starts going up, so its velocity changes by u + v in total, not v − u."], ["t = √(2h ÷ g)", "That is the time for a ball dropped from rest. This one is thrown upward first."]),
    steps: [
      { ...step("On the way down the ball passes the balcony at speed u, then falls a further h.", `√(${num(speed.value)}^2 + 2 × ${num(g.value)} × ${num(height.value)})`, landing.value, "ms", "landing"), show: "v² = u² + 2gh", wrong: [[`${num(speed.value)}^2 + 2 × ${num(g.value)} × ${num(height.value)}`, "That is v². Take the square root."], [`√(${num(speed.value)}^2 − 2 × ${num(g.value)} × ${num(height.value)})`, "The ball ends up lower than it started, so the 2gh is added."]] },
      { ...step("The speed changes from u upward to v downward, a total change of u + v, at g per second.", `(${num(speed.value)} + ${num(landing.value)}) ÷ ${num(g.value)}`, time.value, "s", "time"), show: "t = (u + v) ÷ g", wrong: [[`(${num(landing.value)} − ${num(speed.value)}) ÷ ${num(g.value)}`, "The ball changes direction, so the speeds add rather than subtract."]] },
    ],
    idea: "A ball thrown up first slows to a stop, then falls back and speeds up: its velocity changes by u + v in total, at g every second.",
    hints: ["Choose a positive direction, say down, and write the starting velocity with a minus sign.", "Find the speed on landing with v² = u² + 2gh, which doesn't mind the direction.", "Then use v = u + gt with the signs carefully chosen."],
    mistakes: mistakesFor(time.value, [
      mistake((landing.value - speed.value) / g.value, "That takes the speeds away, as if the ball was thrown downward. It went up first.", 1),
      mistake(Math.sqrt((2 * height.value) / g.value), "That is the time for a ball dropped from rest. This ball was thrown upward first.", 1),
      mistake(landing.value / g.value, "That leaves out the climb to the top: the whole motion is a change of u + v.", 1),
    ]),
    keyWords: ["balcony", "straight up", "lands"],
    scene: { groups: [], props: props("launched-ball"), caption: `A ball thrown up from ${height.value} m at ${speed.value} m/s`, people: c.people },
    diagram: flightGraph(height.value, speed.value, g.value, { start: { label: quantityText(height), ref: "height" }, landing: { label: "lands: t = ?", ref: "time" } }),
  });
}

const VERTICAL_BUILDERS: Record<VerticalFrame, (kit: Kit) => Draft> = {
  spanner: spannerFall,
  balcony: balconyLanding,
  juggler: jugglerPeak,
  catch: airTime,
  toss: tossFromBalcony,
};

const vertical: Generator = {
  id: "high.kinematics.vertical",
  level: "high",
  topic: TOPIC,
  title: "Up and down",
  frames: ["spanner", "balcony", "juggler", "catch", "toss"],
  frameWorlds: { spanner: ["construction"], balcony: BUILDING_WORLDS, juggler: ["circus"], catch: CATCH_WORLDS, toss: BUILDING_WORLDS },
  make: (ctx, frame) => VERTICAL_BUILDERS[frame as VerticalFrame](kitFor(ctx)),
};

export const KINEMATICS: Generator[] = [braking, vertical, HORIZONTAL_LAUNCH];
