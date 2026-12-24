import { asked, between, equation, given, key, mistake, para, quantity, relations, step } from "../../author";
import type { Draft, Generator, Run } from "../../types";
import type { WorldId } from "../../worlds";
import { carried, circleDiagram, circumferenceOf, finish, kitFor, measureText, props, roundThing, sizeMark, type Kit, type Round } from "./circles-kit";
import { mistakesFor, num, onGrid, toDegrees } from "./mechanics-kit";

/*
 * Turning wheels: the distance a wheel rolls is its circumference for every
 * turn, and the speed of a point on its rim is its angular speed times the
 * radius. The stories ride a bicycle, roll a cart, drive a car, take a ride
 * on a big wheel and spin a playground roundabout, in turns, minutes,
 * metres, radians a second and kilometres an hour.
 */

const TOPIC = "circles";

/** "has a radius of 15 cm" or "is 30 cm across". */
const sizeRuns = (r: Round): Run[] => (r.kind === "radius" ? ["has a radius of ", given(r.q)] : ["is ", given(r.q), " across"]);

/* ---------- Distance from the turns: a bicycle ---------- */

function bicycleDistance({ ctx, c, w }: Kit): Draft {
  const wheel = roundThing(ctx.rng, { min: 25, max: 36, step: 1, unit: "cm", radiusLabel: "radius of the wheel", diameterLabel: "width of the wheel" });
  const turns = quantity("turns", "number of times the wheel turns", between(ctx.rng, 150, 900), "item");
  const weight = quantity("weight", "mass of the bicycle", between(ctx.rng, 9, 17), "kg", "distractor");
  const whole = circumferenceOf(wheel, "cm");
  const distance = quantity("distance", "distance the bicycle travels", (whole.circ.value * turns.value) / 100, "m", "asked");
  const circ = carried(whole.step.work);
  const slip =
    wheel.kind === "radius"
      ? mistake(distance.value / 2, "That uses π × r for each turn, which is only half the way round the wheel.", 0)
      : mistake(distance.value * 2, "That uses the distance across as the radius in 2πr, which doubles the way round.", 0);
  return finish({
    story: [
      para`${c.friend.run} rides a bicycle ${w.at}, and ${c.friend.their} ${c.thing.name} counts the turns of the front wheel from the saddle. The wheel ${sizeRuns(wheel)} and rolls without slipping.`,
      para`By the time ${c.friend.they} ${c.friend.does("arrive")}, the wheel has turned ${given(turns, `${turns.value} times`)}. The bicycle itself weighs ${given(weight)}.`,
    ],
    question: para`How far has the ${asked("bicycle travelled")}, in metres?`,
    quantities: [wheel.q, turns, weight, whole.circ, distance],
    asked: distance,
    equations: [whole.equation, equation("distance = turns × circumference", ["distance", "turns", "circ"], (v) => v.distance * 100 - v.turns * v.circ)],
    relations: relations("distance = turns × circumference", ["distance = turns × π × radius²", "That multiplies the turns by the wheel's area. A wheel rolls one circumference for each turn."], ["distance = turns ÷ circumference", "Dividing would make a bigger wheel cover less ground."]),
    steps: [
      whole.step,
      { ...step("Each turn rolls the bicycle one circumference forward. Multiply by the turns, and divide by 100 to change centimetres to metres.", `${num(circ)} × ${num(turns.value)} ÷ 100`, distance.value, "m", "distance"), wrong: [[`${num(circ)} × ${num(turns.value)}`, "That is in centimetres. The question asks for metres, so divide by 100."], [`${num(circ)} × ${num(turns.value)} × 100`, "A metre is 100 centimetres, so centimetres turn into metres by dividing."]] },
    ],
    idea: "A wheel that rolls without slipping moves forward one circumference every turn.",
    hints: ["How far does the bicycle move forward during one turn of the wheel?", "That distance is the distance round the edge of the wheel.", "Multiply it by the number of turns, and watch the units: the wheel is in centimetres and the answer is in metres."],
    mistakes: mistakesFor(distance.value, [
      mistake(whole.circ.value * turns.value, "That is the distance in centimetres. Divide by 100 to get metres.", 1),
      slip,
      mistake(wheel.kind === "radius" ? (wheel.radius * 2 * turns.value) / 100 : (wheel.q.value * turns.value) / 100, "That counts only the distance across the wheel for each turn, leaving out the π.", 0),
    ]),
    keyWords: ["wheel", "turns", "bicycle"],
    scene: { groups: [], props: props("bicycle"), caption: `${turns.value} turns of a wheel`, people: c.people },
    diagram: circleDiagram({ radius: wheel.radius, unit: "cm", show: wheel.kind, measure: sizeMark(wheel, "cm"), around: { label: "once round", ref: "circ" }, inside: { label: `${turns.value} turns: distance = ?`, ref: "distance" } }),
  });
}

/* ---------- Turns for a distance: a cart wheel ---------- */

const CART_WORLDS: WorldId[] = ["farm", "market", "bakery", "construction", "school", "harbour", "circus", "garage"];

function cartTurns({ ctx, c, w }: Kit): Draft {
  const wheel = roundThing(ctx.rng, { min: 20, max: 60, step: 1, unit: "cm", radiusLabel: "radius of the wheel", diameterLabel: "width of the wheel" });
  const lane = quantity("lane", "length of the lane", onGrid(ctx.rng, 100, 2000, 50), "m");
  const load = quantity("load", "mass of the load on the cart", onGrid(ctx.rng, 40, 300, 10), "kg", "distractor");
  const whole = circumferenceOf(wheel, "cm");
  const turns = quantity("turns", "number of times the wheel turns", (lane.value * 100) / whole.circ.value, "item", "asked");
  const circ = carried(whole.step.work);
  const slip =
    wheel.kind === "radius"
      ? mistake(turns.value * 2, "That uses π × r for the distance round the wheel, which is only half the true distance, so it counts twice as many turns.", 0)
      : mistake(turns.value / 2, "That uses the distance across as the radius in 2πr, which doubles the way round and halves the turns.", 0);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, pushes a cart carrying ${given(load)} of goods along the lane ${w.at}. Each wheel of the cart ${sizeRuns(wheel)}.`,
      para`The lane is ${given(lane)} long, and the wheels roll along it without slipping from one end to the other.`,
    ],
    question: para`How many ${asked("times")} does one wheel turn on the way?`,
    quantities: [wheel.q, lane, load, whole.circ, turns],
    asked: turns,
    equations: [whole.equation, equation("turns = distance ÷ circumference", ["turns", "lane", "circ"], (v) => v.turns * v.circ - v.lane * 100)],
    relations: relations("turns = distance ÷ circumference", ["turns = distance × circumference", "A longer lane needs more turns, but a bigger wheel needs fewer, so the circumference must be on the bottom."], ["turns = distance ÷ (π × radius²)", "That divides by the wheel's area. A turn rolls one circumference, a length."]),
    steps: [
      whole.step,
      { ...step("The lane is in metres and the wheel in centimetres, so turn the lane into centimetres. Then see how many circumferences fit into it.", `${num(lane.value)} × 100 ÷ ${num(circ)}`, turns.value, "item", "turns"), wrong: [[`${num(lane.value)} ÷ ${num(circ)}`, "The lane is in metres and the circumference in centimetres. Convert one of them first."], [`${num(circ)} ÷ (${num(lane.value)} × 100)`, "That has the division upside down."]] },
    ],
    idea: "Each turn of a rolling wheel covers one circumference, so the number of turns is the distance divided by the circumference.",
    hints: ["How far along the lane does the cart move in one turn of a wheel?", "The lane is in metres and the wheel is in centimetres. Pick one unit.", "Divide the length of the lane by the distance round the wheel."],
    mistakes: mistakesFor(turns.value, [
      mistake(lane.value / whole.circ.value, "That divides metres by centimetres. Change the lane to centimetres first.", 1),
      slip,
      mistake((lane.value * 100) / (wheel.radius * 2), "That divides by the distance across the wheel, leaving out the π.", 1),
    ]),
    keyWords: ["wheel", "lane", "cart"],
    scene: { groups: [], props: props("wheel"), caption: `A wheel rolling ${lane.value} m`, people: c.people },
    diagram: circleDiagram({ radius: wheel.radius, unit: "cm", show: wheel.kind, measure: sizeMark(wheel, "cm"), around: { label: "once round", ref: "circ" }, inside: { label: `turns in ${lane.value} m = ?`, ref: "turns" } }),
  });
}

/* ---------- Speed to turns a minute: a car's wheel ---------- */

const ROAD_WORLDS: WorldId[] = ["garage", "school", "market", "farm", "construction", "hospital", "football", "bakery", "harbour"];

function carWheel({ ctx, c, w }: Kit): Draft {
  const tyre = roundThing(ctx.rng, { min: 28, max: 38, step: 1, unit: "cm", radiusLabel: "radius of the tyre", diameterLabel: "width of the tyre" });
  const speed = quantity("speed", "speed of the car", between(ctx.rng, 40, 110), "kmh");
  const mass = quantity("mass", "mass of the car", onGrid(ctx.rng, 900, 1800, 50), "kg", "distractor");
  const mps = quantity("mps", "speed of the car in metres a second", speed.value / 3.6, "ms", "between");
  const omega = quantity("omega", "angular speed of the wheel in radians a second", mps.value / (tyre.radius / 100), "rads", "between");
  const turns = quantity("turns", "turns of the wheel in a minute", (omega.value * 60) / (2 * Math.PI), "rpm", "asked");
  const paceWork = `${num(speed.value)} ÷ 3.6`;
  const pace = carried(paceWork);
  const radiusWork = tyre.kind === "radius" ? `${num(tyre.q.value)} ÷ 100` : `${num(tyre.q.value)} ÷ 2 ÷ 100`;
  const radiusEquation = tyre.kind === "radius" ? equation("speed = angular speed × radius", ["mps", "omega", "radius"], (v) => v.mps - v.omega * (v.radius / 100)) : equation("speed = angular speed × radius", ["mps", "omega", "diameter"], (v) => v.mps - v.omega * (v.diameter / 200));
  const spinWork = `${num(pace)} ÷ (${radiusWork})`;
  const spin = carried(spinWork);
  const slip =
    tyre.kind === "radius"
      ? mistake(turns.value * 2, "That halves the radius, as if it were the width across, so the wheel seems to turn twice as often.", 1)
      : mistake(turns.value / 2, "That uses the width across the tyre as its radius, so the wheel seems to turn half as often.", 1);
  return finish({
    story: [
      para`${c.friend.run} is a passenger in a car ${w.at}, weighing ${given(mass)} with everyone in it. The car travels along a flat road at a steady ${given(speed)}.`,
      para`Each tyre ${sizeRuns(tyre)}, and no tyre slips on the road.`,
    ],
    question: para`How many ${asked("turns a minute")} does each wheel make?`,
    quantities: [tyre.q, speed, mass, mps, omega, turns],
    asked: turns,
    equations: [
      equation("speed in m/s = speed in km/h ÷ 3.6", ["mps", "speed"], (v) => v.mps * 3.6 - v.speed),
      radiusEquation,
      equation("turns a minute = angular speed × 60 ÷ 2π", ["turns", "omega"], (v) => v.turns * 2 * Math.PI - v.omega * 60),
    ],
    relations: relations("turns a minute = (speed ÷ radius) × 60 ÷ 2π", ["turns a minute = (speed × radius) × 60 ÷ 2π", "A bigger wheel turns more slowly at the same speed, so the radius divides the speed."], ["turns a minute = speed ÷ radius", "That is the angular speed in radians a second. Turns a minute needs the 60 and the 2π too."]),
    steps: [
      { ...step("Change the speed from kilometres an hour into metres a second.", paceWork, mps.value, "ms", "mps"), wrong: [[`${num(speed.value)} × 3.6`, "A kilometre an hour is slower than a metre a second, so divide."]] },
      { ...step("The point at the bottom of the tyre moves as fast as the car, so the car's speed is the angular speed times the radius. The radius needs to be in metres.", spinWork, omega.value, "rads", "omega"), show: "v = ωr, so ω = v ÷ r", wrong: [[`${num(pace)} × (${radiusWork})`, "That multiplies by the radius. The angular speed is the speed divided by the radius."], [`${num(pace)} ÷ ${num(tyre.q.value)}`, "The radius is in centimetres here and the speed in metres a second. Convert first."]] },
      { ...step("There are 2π radians in a turn and 60 seconds in a minute.", `${num(spin)} × 60 ÷ (2 × π)`, turns.value, "rpm", "turns"), wrong: [[`${num(spin)} ÷ (2 × π)`, "That is turns a second. Multiply by 60 for a minute."], [`${num(spin)} × 60`, "That is radians a minute. Divide by 2π to count whole turns."]] },
    ],
    idea: "A rolling wheel's rim moves at the car's speed, v = ωr, and every 2π radians is one turn.",
    hints: ["Put the speed in metres a second and the radius in metres.", "The speed of the car is the angular speed of the wheel times the radius.", "Turn radians a second into turns a minute: divide by 2π, multiply by 60."],
    mistakes: mistakesFor(turns.value, [
      mistake(omega.value, "That is the angular speed in radians a second. The question wants turns a minute.", 2),
      mistake(turns.value * 3.6, "That leaves the speed in kilometres an hour. Divide by 3.6 for metres a second first.", 0),
      mistake(turns.value / 100, "That uses the radius in centimetres. Turn it into metres, as the speed is in metres a second.", 1),
      slip,
    ]),
    keyWords: ["car", "tyre", "turns"],
    scene: { groups: [], props: props("wheel"), caption: `A tyre at ${speed.value} km/h`, people: c.people },
    diagram: circleDiagram({ radius: tyre.radius, unit: "cm", show: tyre.kind, measure: sizeMark(tyre, "cm"), around: { label: `${speed.value} km/h`, ref: "speed" }, inside: { label: "turns a minute = ?", ref: "turns" } }),
  });
}

/* ---------- Speed on a big wheel ---------- */

const FAIR_WORLDS: WorldId[] = ["circus", "market", "harbour", "school", "football"];

function bigWheelSpeed({ ctx, c, w }: Kit): Draft {
  const wheel = roundThing(ctx.rng, { min: 8, max: 40, step: 1, unit: "m", radiusLabel: "radius of the big wheel", diameterLabel: "height of the big wheel" });
  const period = quantity("period", "time for one turn", between(ctx.rng, 4, 14), "min");
  const cabins = quantity("cabins", "number of cabins", between(ctx.rng, 12, 40), "item", "distractor");
  const omega = quantity("omega", "angular speed in radians a second", (2 * Math.PI) / (period.value * 60), "rads", "between");
  const mps = quantity("mps", "speed of a cabin in metres a second", omega.value * wheel.radius, "ms", "between");
  const speed = quantity("speed", "speed of a cabin", mps.value * 3.6, "kmh", "asked");
  const spinWork = `2 × π ÷ (${num(period.value)} × 60)`;
  const spin = carried(spinWork);
  const speedWork = wheel.kind === "radius" ? `${num(spin)} × ${num(wheel.q.value)}` : `${num(spin)} × (${num(wheel.q.value)} ÷ 2)`;
  const pace = carried(speedWork);
  const speedEquation = wheel.kind === "radius" ? equation("speed = angular speed × radius", ["mps", "omega", "radius"], (v) => v.mps - v.omega * v.radius) : equation("speed = angular speed × radius", ["mps", "omega", "diameter"], (v) => v.mps - (v.omega * v.diameter) / 2);
  const slip =
    wheel.kind === "radius"
      ? mistake(speed.value / 2, "That halves the radius, as if the story had given the height of the wheel. Here it gives the radius already.", 1)
      : mistake(speed.value * 2, "That uses the full height of the wheel as the radius. The radius is half of it.", 1);
  return finish({
    story: [
      para`The Ferris wheel ${w.at} ${sizeRuns(wheel)}, and it carries ${given(cabins, `${cabins.value} cabins`)} round its rim.`,
      para`It turns at a steady rate, taking ${given(period)} for each ${key("full turn")}. ${c.friend.run} and ${c.friend.their} ${c.thing.name} sit in one of the cabins.`,
    ],
    question: para`How fast does ${c.friend.run}'s ${asked("cabin")} move, in kilometres an hour?`,
    quantities: [wheel.q, period, cabins, omega, mps, speed],
    asked: speed,
    equations: [
      equation("angular speed = 2π ÷ (time for a turn × 60)", ["omega", "period"], (v) => v.omega * v.period * 60 - 2 * Math.PI),
      speedEquation,
      equation("speed in km/h = speed in m/s × 3.6", ["speed", "mps"], (v) => v.speed - v.mps * 3.6),
    ],
    relations: relations("speed = (2π ÷ time for a turn) × radius", ["speed = (2π ÷ time for a turn) × radius²", "A cabin's speed grows with the radius, not with its square."], ["speed = radius ÷ time for a turn", "A cabin goes all the way round, 2π radii, in one turn. That is the distance to divide by the time."]),
    steps: [
      { ...step("A turn is 2π radians and takes the time given, so work out the angular speed in radians a second. The time must be in seconds.", spinWork, omega.value, "rads", "omega"), show: "ω = 2π ÷ T", wrong: [[`2 × π ÷ ${num(period.value)}`, "That leaves the time in minutes, so it gives radians a minute."], [`${num(period.value)} × 60 ÷ (2 × π)`, "That is upside down: it is the seconds for one radian."]] },
      { ...step("The cabin moves round a circle of the wheel's radius, so its speed is the angular speed times that radius.", speedWork, mps.value, "ms", "mps"), show: "v = ωr", wrong: [[`${num(spin)} ÷ ${num(wheel.radius)}`, "Speed is the angular speed multiplied by the radius, not divided."]] },
      { ...step("Change metres a second into kilometres an hour.", `${num(pace)} × 3.6`, speed.value, "kmh", "speed"), wrong: [[`${num(pace)} ÷ 3.6`, "A metre a second is faster than a kilometre an hour, so the number gets bigger."]] },
    ],
    idea: "A point on a turning wheel moves at v = ωr, where ω is 2π over the time of one turn.",
    hints: ["How many radians does the wheel turn through in one turn, and how many seconds does that take?", "The speed of a cabin is its angular speed times the radius of the wheel.", "Your answer will be in metres a second. Change it to kilometres an hour at the end."],
    mistakes: mistakesFor(speed.value, [
      mistake(speed.value * 60, "That leaves the time of a turn in minutes. Change it to seconds first.", 0),
      mistake(mps.value, "That is the speed in metres a second. The question asks for kilometres an hour.", 2),
      mistake(speed.value / 12.96, "That divides by 3.6 instead of multiplying, so the conversion goes the wrong way.", 2),
      slip,
    ]),
    keyWords: ["Ferris wheel", "full turn", "cabins"],
    scene: { groups: [], props: props("ferris-wheel"), caption: `A wheel taking ${period.value} min a turn`, people: c.people },
    diagram: circleDiagram({ radius: wheel.radius, unit: "m", show: wheel.kind, measure: sizeMark(wheel, "m"), around: { label: `${period.value} min a turn`, ref: "period" }, inside: { label: "v = ?", ref: "speed" } }),
  });
}

/* ---------- Radians swept in part of a turn ---------- */

function bigWheelSweep({ ctx, c, w }: Kit): Draft {
  const period = quantity("period", "time for one turn", between(ctx.rng, 8, 30), "min");
  const wait = quantity("wait", "time the cabin has moved", between(ctx.rng, 2, period.value - 2), "min");
  const height = quantity("height", "height of the wheel", between(ctx.rng, 20, 90), "m", "distractor");
  const share = quantity("share", "share of a full turn made", wait.value / period.value, "ratio", "between");
  const angle = quantity("angle", "angle the cabin has turned through", share.value * 2 * Math.PI, "rad", "asked");
  const shareWork = `${num(wait.value)} ÷ ${num(period.value)}`;
  const part = carried(shareWork);
  return finish({
    story: [
      para`The big wheel ${w.at} stands ${given(height)} tall and takes ${given(period)} to make one ${key("full turn")}, at a steady speed.`,
      para`${c.friend.run} gets into a cabin at the very bottom, and the wheel turns for ${given(wait)} before ${c.friend.they} ${c.friend.does("look")} out at ${c.friend.their} ${c.thing.name} waving from the ground.`,
    ],
    question: para`Through what ${asked("angle")}, in radians, has ${c.friend.run}'s cabin turned about the middle of the wheel?`,
    quantities: [period, wait, height, share, angle],
    asked: angle,
    equations: [equation("share = time moved ÷ time for a turn", ["share", "wait", "period"], (v) => v.share * v.period - v.wait), equation("angle = share × 2π", ["angle", "share"], (v) => v.angle - v.share * 2 * Math.PI)],
    relations: relations("angle = (time moved ÷ time for a turn) × 2π", ["angle = (time moved ÷ time for a turn) × π", "A full turn is 2π radians, not π."], ["angle = (time for a turn ÷ time moved) × 2π", "That share is upside down: the cabin has gone only part of the way round."]),
    steps: [
      { ...step("The wheel turns steadily, so the share of a full turn is the share of the time.", shareWork, share.value, "ratio", "share"), wrong: [[`${num(period.value)} ÷ ${num(wait.value)}`, "That share is upside down: the cabin has turned less than one full turn."]] },
      { ...step("A full turn is 2π radians, so the cabin has turned that share of 2π.", `${num(part)} × 2 × π`, angle.value, "rad", "angle"), show: "θ = share × 2π", wrong: [[`${num(part)} × 360`, "That is in degrees. The question asks for radians, and a full turn is 2π of those."], [`${num(part)} × π`, "A full turn is 2π radians, not π."]] },
    ],
    idea: "A full turn is 2π radians, so a share of the turn is that share of 2π.",
    hints: ["What share of its full turn has the wheel made?", "A full turn is 2π radians.", "Multiply the share by 2π."],
    mistakes: mistakesFor(angle.value, [
      mistake(share.value * Math.PI, "That uses π for a full turn. A full turn is 2π radians.", 1),
      mistake(share.value, "That is the share of a turn. Multiply by 2π to get radians.", 1),
      mistake(period.value / wait.value, "That has the share upside down.", 0),
      mistake(share.value * 360, "That is in degrees. The question asks for radians.", 1),
    ]),
    keyWords: ["big wheel", "full turn", "cabin"],
    scene: { groups: [], props: props("ferris-wheel"), caption: `${wait.value} of ${period.value} minutes round`, people: c.people },
    diagram: circleDiagram({ radius: height.value / 2, unit: "m", show: "diameter", measure: { label: measureText(height.value, "m"), ref: "height" }, sector: { degrees: toDegrees(angle.value), start: 270, angle: { label: "?", ref: "angle" } } }),
  });
}

/* ---------- Speed of a child on a roundabout ---------- */

const PLAYGROUND_WORLDS: WorldId[] = ["school", "hospital", "farm", "football", "market", "rainforest", "harbour"];

function playgroundSpeed({ ctx, c, w }: Kit): Draft {
  const rate = quantity("rate", "turns of the roundabout in a minute", between(ctx.rng, 8, 30), "rpm");
  const distance = quantity("distance", "distance of the seat from the centre", onGrid(ctx.rng, 0.8, 2.4, 0.1), "m");
  const mass = quantity("mass", "mass of the child", between(ctx.rng, 20, 45), "kg", "distractor");
  const omega = quantity("omega", "angular speed in radians a second", (2 * Math.PI * rate.value) / 60, "rads", "between");
  const speed = quantity("speed", "speed of the child", omega.value * distance.value, "ms", "asked");
  const spinWork = `2 × π × ${num(rate.value)} ÷ 60`;
  const spin = carried(spinWork);
  return finish({
    story: [
      para`There is a roundabout ${w.at}: a flat disc that spins about its middle. ${c.friend.run} pushes it until it turns steadily, ${given(rate, `${rate.value} times a minute`)}.`,
      para`A ${given(mass)} child sits on the disc, ${given(distance)} from the centre, holding on tight. ${c.friend.They} ${c.friend.does("wonder")} how fast the child is going.`,
    ],
    question: para`How fast is the ${asked("child")} moving, in metres a second?`,
    quantities: [rate, distance, mass, omega, speed],
    asked: speed,
    equations: [equation("angular speed = 2π × turns a minute ÷ 60", ["omega", "rate"], (v) => v.omega * 60 - 2 * Math.PI * v.rate), equation("speed = angular speed × distance from the centre", ["speed", "omega", "distance"], (v) => v.speed - v.omega * v.distance)],
    relations: relations("speed = (2π × turns a minute ÷ 60) × distance", ["speed = (turns a minute ÷ 60) × distance", "Turns are not radians: each turn is 2π radians, which the speed formula needs."], ["speed = (2π × turns a minute ÷ 60) ÷ distance", "A child further out moves faster, so the distance multiplies."]),
    steps: [
      { ...step("Each turn is 2π radians, and a minute is 60 seconds, so work out the angular speed in radians a second.", spinWork, omega.value, "rads", "omega"), show: "ω = 2π × n ÷ 60", wrong: [[`2 × π × ${num(rate.value)}`, "That is radians a minute. Divide by 60 for radians a second."], [`${num(rate.value)} ÷ 60`, "That is turns a second. Multiply by 2π to count radians."]] },
      { ...step("The child moves round a circle of that radius, so the speed is the angular speed times the distance from the centre.", `${num(spin)} × ${num(distance.value)}`, speed.value, "ms", "speed"), show: "v = ωr", wrong: [[`${num(spin)} ÷ ${num(distance.value)}`, "The speed grows with the distance from the centre, so multiply."]] },
    ],
    idea: "Each turn is 2π radians, and a point at distance r from the centre moves at v = ωr.",
    hints: ["How many radians does the roundabout turn through in one second?", "The child's speed depends on how far from the centre the child sits.", "Speed is the angular speed multiplied by the distance from the centre."],
    mistakes: mistakesFor(speed.value, [
      mistake(speed.value * 60, "That leaves the rate in turns a minute. Divide by 60 to get seconds.", 0),
      mistake(rate.value * distance.value, "That counts turns as if they were radians, and leaves the minutes. Each turn is 2π radians, and a minute is 60 seconds.", 0),
      mistake((rate.value / 60) * distance.value, "That is turns a second times the distance. Each turn is 2π radians.", 0),
      mistake(spin / distance.value, "That divides by the distance. A child further out goes faster.", 1),
    ]),
    keyWords: ["roundabout", "centre", "turns"],
    scene: { groups: [], props: props("roundabout"), caption: `A roundabout at ${rate.value} turns a minute`, people: c.people },
    diagram: circleDiagram({ radius: distance.value, unit: "m", show: "radius", measure: { label: measureText(distance.value, "m"), ref: "distance" }, around: { label: `${rate.value} turns a minute`, ref: "rate" }, inside: { label: "v = ?", ref: "speed" } }),
  });
}

/* ---------- The generator ---------- */

type WheelFrame = "bicycle" | "cart" | "car" | "ferris" | "sweep" | "playground";

const BUILDERS: Record<WheelFrame, (kit: Kit) => Draft> = {
  bicycle: bicycleDistance,
  cart: cartTurns,
  car: carWheel,
  ferris: bigWheelSpeed,
  sweep: bigWheelSweep,
  playground: playgroundSpeed,
};

const wheels: Generator = {
  id: "high.circles.wheels",
  level: "high",
  topic: TOPIC,
  title: "Turning wheels",
  frames: Object.keys(BUILDERS),
  frameWorlds: { cart: CART_WORLDS, car: ROAD_WORLDS, ferris: FAIR_WORLDS, sweep: FAIR_WORLDS, playground: PLAYGROUND_WORLDS },
  make: (ctx, frame) => BUILDERS[frame as WheelFrame](kitFor(ctx)),
};

export const WHEELS: Generator[] = [wheels];
