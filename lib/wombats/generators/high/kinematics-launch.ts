import { asked, equation, given, key, mistake, para, quantity, quantityText, relations, step } from "../../author";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Generator, Mark } from "../../types";
import type { WorldId } from "../../worlds";
import { aOrAn, finish, G, kitFor, mistakesFor, num, onGrid, props, type Kit, introduce } from "./mechanics-kit";

/*
 * Something leaves an edge moving level and then falls: a ball rolled off a
 * table, a parcel let go by a drone, a stone thrown from a quay. The sideways
 * speed never changes and the fall is a drop from rest, so the two are worked
 * apart and joined by the one thing they share, the time in the air.
 */

type LaunchFrame = "table" | "drone" | "speed" | "ledge" | "impact" | "flight";

const BUILDING_WORLDS: WorldId[] = ["bakery", "school", "hospital", "music-hall", "garage", "market", "construction", "football", "circus", "farm", "harbour"];

const DRONE_WORLDS: WorldId[] = ["farm", "hospital", "harbour", "construction", "market", "bakery", "school"];

const gravity = () => quantity("g", "acceleration of gravity", G, "ms2");

const IDEA = "A level launch splits in two: sideways the speed never changes, and downwards the object simply drops from rest. The time in the air is the one thing the two motions share.";

const NO_AIR = "Ignore air resistance.";

type LaunchMarks = {
  start?: Mark;
  landing?: Mark;
  path?: Mark;
  /** The slope of the path at the landing, which is the direction the speed points in. */
  speedAtLanding?: Mark;
};

/** The path of a level launch: height against distance along the ground, a parabola that starts flat. */
function launchGraph(height: number, speed: number, range: number, marks: LaunchMarks): Diagram {
  const bend = G / (2 * speed * speed);
  const withRef = (mark: Mark) => ({ label: mark.label, ...(mark.ref ? { ref: mark.ref } : {}) });
  return {
    kind: "graph",
    x: { from: 0, to: Number((range * 1.1).toFixed(2)), label: "distance along the ground (m)" },
    y: { from: 0, to: Number((height * 1.2).toFixed(2)), label: "height (m)" },
    curves: [{ expr: `${num(height)} − ${num(bend)}x^2`, label: marks.path?.label ?? "path", ...(marks.path?.ref ? { ref: marks.path.ref } : {}) }],
    points: [...(marks.start ? [{ x: 0, y: Number(height.toFixed(2)), ...withRef(marks.start) }] : []), ...(marks.landing ? [{ x: Number(range.toFixed(2)), y: 0, ...withRef(marks.landing) }] : [])],
    ...(marks.speedAtLanding ? { tangent: { curve: 0, at: Number(range.toFixed(2)), ...withRef(marks.speedAtLanding) } } : {}),
  };
}

const fallTime = (height: number) => Math.sqrt((2 * height) / G);

/** The step every frame shares: how long a drop from rest of this height takes. */
const fallStep = (height: number, time: number, thing: string) => ({
  ...step(`Downwards the ${thing} starts from rest, so the height it falls fixes the time in the air.`, `√(2 × ${num(height)} ÷ ${num(G)})`, time, "s", "time"),
  show: "h = ½gt², so t = √(2h ÷ g)",
  wrong: [
    [`2 × ${num(height)} ÷ ${num(G)}`, "That is t², the time squared. Take the square root."],
    [`√(${num(height)} ÷ ${num(G)})`, "The 2 in 2h is missing."],
  ] as [string, string][],
});

/* ---------- A ball rolled off a table ---------- */

function tableRoll({ ctx, c, w }: Kit): Draft {
  const speed = quantity("speed", "speed at the edge", onGrid(ctx.rng, 0.5, 3, 0.25), "ms");
  const height = quantity("height", "height of the table top", onGrid(ctx.rng, 0.6, 1.1, 0.05), "m");
  const g = gravity();
  const mass = quantity("mass", "mass of the ball", onGrid(ctx.rng, 0.05, 0.4, 0.05), "kg", "distractor");
  const time = quantity("time", "time in the air", fallTime(height.value), "s", "between");
  const dist = quantity("dist", "distance from the foot of the table", speed.value * time.value, "m", "asked");
  const timeShown = forReader(time.value);
  return finish({
    story: [
      para`${introduce(c, w)} rolls ${aOrAn(mass)} ${given(mass)} ball along a table ${w.at}. The table top is ${given(height)} above the floor, and the ball leaves the edge moving level at ${given(speed)}.`,
      para`The ball ${key("rolls off the edge")} and falls to the floor. Take gravity as ${given(g)}. ${NO_AIR}`,
    ],
    question: para`How far from the foot of the table does the ball ${asked("land")}, measured along the floor?`,
    quantities: [speed, height, g, mass, time, dist],
    asked: dist,
    equations: [
      equation("height = ½ × g × time²", ["height", "g", "time"], (v) => v.height - 0.5 * v.g * v.time * v.time),
      equation("distance = speed × time", ["dist", "speed", "time"], (v) => v.dist - v.speed * v.time),
    ],
    relations: relations("distance = speed × √(2h ÷ g)", ["distance = speed × √(h ÷ g)", "The fall is h = ½gt², so the time is √(2h ÷ g): the 2 belongs in it."], ["distance = speed × 2h ÷ g", "That is the time squared times the speed. The time is the square root of 2h ÷ g."]),
    steps: [
      fallStep(height.value, time.value, "ball"),
      { ...step("Sideways nothing speeds the ball up or slows it down, so it covers speed × time.", `${num(speed.value)} × ${num(timeShown)}`, dist.value, "m", "dist"), show: "distance = u × t", wrong: [[`${num(speed.value)} ÷ ${num(timeShown)}`, "Distance is speed times time, not divided."], [`${num(timeShown)}`, "That is the time in the air. The question asks how far it travels sideways."]] },
    ],
    idea: IDEA,
    hints: ["Does the ball's sideways speed change while it falls? What does that leave you to find?", "How long does something take to fall the height of the table, starting from rest?", "Multiply that time by the sideways speed."],
    mistakes: mistakesFor(dist.value, [
      mistake(speed.value * Math.sqrt(height.value / G), "That leaves out the 2 in 2h ÷ g when finding the time.", 0),
      mistake((speed.value * 2 * height.value) / G, "That never takes the square root, so it uses t² as the time.", 0),
      mistake(time.value, "That is the time in the air, in seconds. The distance is speed × time.", 1),
      mistake(speed.value * height.value, "That multiplies the speed by the height. The sideways distance needs the time in the air.", 1),
    ]),
    keyWords: ["rolls off the edge", "level", "table"],
    scene: { groups: [], props: props("launched-ball"), caption: `A ball rolling off a ${height.value} m table at ${speed.value} m/s`, people: c.people },
    diagram: launchGraph(height.value, speed.value, dist.value, { start: { label: quantityText(height), ref: "height" }, landing: { label: "lands: d = ?", ref: "dist" }, path: { label: `leaves at ${quantityText(speed)}`, ref: "speed" } }),
  });
}

/* ---------- A parcel let go by a drone ---------- */

function droneDrop({ ctx, c, w }: Kit): Draft {
  const speed = quantity("speed", "speed of the drone", onGrid(ctx.rng, 18, 60, 6), "kmh");
  const height = quantity("height", "height of the drone", onGrid(ctx.rng, 20, 80, 5), "m");
  const g = gravity();
  const load = quantity("load", "mass of the crate", onGrid(ctx.rng, 0.5, 3, 0.5), "kg", "distractor");
  const u = quantity("u", "speed in metres a second", speed.value / 3.6, "ms", "between");
  const time = quantity("time", "time in the air", fallTime(height.value), "s", "between");
  const dist = quantity("dist", "distance ahead of the release point", u.value * time.value, "m", "asked");
  const uShown = forReader(u.value);
  const timeShown = forReader(time.value);
  return finish({
    story: [
      para`${c.friend.run} flies a delivery drone ${w.at} in a straight, level line at ${given(speed)}, ${given(height)} above the ground. It carries ${aOrAn(load)} ${given(load)} crate of supplies.`,
      para`Without slowing down, the drone ${key("lets go")} of the crate, which leaves it with the drone's own speed and falls freely. Take gravity as ${given(g)}. ${NO_AIR}`,
    ],
    question: para`How far ahead of the release point, along the ground, does the crate ${asked("land")}?`,
    quantities: [speed, height, g, load, u, time, dist],
    asked: dist,
    equations: [
      equation("speed in m/s = speed in km/h ÷ 3.6", ["u", "speed"], (v) => v.u - v.speed / 3.6),
      equation("height = ½ × g × time²", ["height", "g", "time"], (v) => v.height - 0.5 * v.g * v.time * v.time),
      equation("distance = speed × time", ["dist", "u", "time"], (v) => v.dist - v.u * v.time),
    ],
    relations: relations("distance = (speed ÷ 3.6) × √(2h ÷ g)", ["distance = (speed ÷ 3.6) × h ÷ g", "A height divided by g is not a time. The fall time is √(2h ÷ g)."], ["distance = speed × √(2h ÷ g)", "The speed is in km/h. Change it to metres a second before multiplying by a time in seconds."]),
    steps: [
      { ...step("The fall time will be in seconds, so change the drone's speed from kilometres an hour to metres a second.", `${num(speed.value)} ÷ 3.6`, u.value, "ms", "u"), wrong: [[`${num(speed.value)} × 3.6`, "A kilometre an hour is slower than a metre a second, so divide by 3.6."]] },
      fallStep(height.value, time.value, "crate"),
      { ...step("The crate keeps the drone's sideways speed all the way down, so it covers speed × time.", `${num(uShown)} × ${num(timeShown)}`, dist.value, "m", "dist"), show: "distance = u × t", wrong: [[`${num(speed.value)} × ${num(timeShown)}`, "That uses the speed in km/h. Use metres a second."], [`${num(uShown)} ÷ ${num(timeShown)}`, "Distance is speed times time, not divided."]] },
    ],
    idea: IDEA,
    hints: ["Convert the drone's speed to metres a second first.", "The crate falls from rest vertically. How long does the height take?", "Meanwhile it keeps moving sideways at the drone's speed."],
    mistakes: mistakesFor(dist.value, [
      mistake(speed.value * time.value, "That uses the speed in km/h without converting. Divide by 3.6 first.", 2),
      mistake(u.value * Math.sqrt(height.value / G), "That leaves out the 2 in 2h ÷ g when finding the time.", 1),
      mistake(time.value, "That is the time in the air, in seconds. The distance is speed × time.", 2),
      mistake(u.value * (2 * height.value) / G, "That never takes the square root, so it uses t² as the time.", 1),
    ]),
    keyWords: ["lets go", "level line", "falls freely"],
    scene: { groups: [], props: props("shipping-crate"), caption: `A crate dropped from a drone at ${speed.value} km/h, ${height.value} m up`, people: c.people },
    diagram: launchGraph(height.value, u.value, dist.value, { start: { label: quantityText(height), ref: "height" }, landing: { label: "lands: d = ?", ref: "dist" }, path: { label: `drone at ${quantityText(speed)}`, ref: "speed" } }),
  });
}

/* ---------- The speed worked back from where it landed ---------- */

function speedFromLanding({ ctx, c, w }: Kit): Draft {
  const height = quantity("height", "height of the bench", onGrid(ctx.rng, 0.8, 1.2, 0.05), "m");
  const range = quantity("dist", "distance from the foot of the bench", onGrid(ctx.rng, 0.4, 1.6, 0.05), "m");
  const g = gravity();
  const mass = quantity("mass", "mass of the ball", onGrid(ctx.rng, 0.05, 0.4, 0.05), "kg", "distractor");
  const time = quantity("time", "time in the air", fallTime(height.value), "s", "between");
  const speed = quantity("speed", "speed at the edge", range.value / time.value, "ms", "asked");
  const timeShown = forReader(time.value);
  return finish({
    story: [
      para`A ${given(mass)} ball rolls along a bench ${w.at} and leaves the end moving level. ${introduce(c, w)} marks where it first hits the floor: ${given(range)} from the foot of the bench, which is ${given(height)} high.`,
      para`Take gravity as ${given(g)}. ${NO_AIR}`,
    ],
    question: para`How fast was the ball ${asked("rolling")} as it left the end of the bench?`,
    quantities: [height, range, g, mass, time, speed],
    asked: speed,
    equations: [
      equation("height = ½ × g × time²", ["height", "g", "time"], (v) => v.height - 0.5 * v.g * v.time * v.time),
      equation("distance = speed × time", ["dist", "speed", "time"], (v) => v.dist - v.speed * v.time),
    ],
    relations: relations("speed = distance ÷ √(2h ÷ g)", ["speed = distance × √(2h ÷ g)", "Speed is distance over time, so the time divides."], ["speed = distance ÷ h", "The time in the air comes from the drop, √(2h ÷ g). The height alone is not a time."]),
    steps: [
      fallStep(height.value, time.value, "ball"),
      { ...step("Sideways the ball covered the distance in that time, at a steady speed.", `${num(range.value)} ÷ ${num(timeShown)}`, speed.value, "ms", "speed"), show: "u = distance ÷ t", wrong: [[`${num(range.value)} × ${num(timeShown)}`, "Speed is distance over time, so divide."]] },
    ],
    idea: `${IDEA} Worked backwards, the drop gives the time and the distance over that time gives the speed.`,
    hints: ["How long must the ball have been falling, from the height of the bench?", "It covered the sideways distance in that same time.", "Speed is distance over time."],
    mistakes: mistakesFor(speed.value, [
      mistake(range.value * time.value, "That multiplies the distance by the time. Speed is distance divided by time.", 1),
      mistake(range.value / Math.sqrt(height.value / G), "That leaves out the 2 in 2h ÷ g when finding the time.", 0),
      mistake(range.value / ((2 * height.value) / G), "That never takes the square root, so it divides by t² instead of t.", 0),
      mistake(range.value / height.value, "That divides the distance by the height. The time in the air comes from the fall.", 0),
    ]),
    keyWords: ["leaves the end", "level", "first hits the floor"],
    scene: { groups: [], props: props("launched-ball"), caption: `A ball landing ${range.value} m from a ${height.value} m bench`, people: c.people },
    diagram: launchGraph(height.value, speed.value, range.value, { start: { label: `${quantityText(height)}, leaves at ? m/s`, ref: "speed" }, landing: { label: quantityText(range), ref: "dist" } }),
  });
}

/* ---------- The height worked back from the speed and the distance ---------- */

function ledgeHeight({ ctx, c }: Kit): Draft {
  const { speedMs, rangeM } = ledgeNumbers(ctx);
  const speed = quantity("speed", "speed of the throw", speedMs, "ms");
  const range = quantity("dist", "distance from the foot of the quay wall", rangeM, "m");
  const g = gravity();
  const mass = quantity("mass", "mass of the stone", onGrid(ctx.rng, 0.1, 0.5, 0.05), "kg", "distractor");
  const time = quantity("time", "time in the air", range.value / speed.value, "s", "between");
  const height = quantity("height", "height of the quay above the water", 0.5 * G * time.value * time.value, "m", "asked");
  const timeShown = forReader(time.value);
  return finish({
    story: [
      para`${c.friend.run} stands at the edge of the quay and throws ${aOrAn(mass)} ${given(mass)} stone level out over the water at ${given(speed)}. It hits the water ${given(range)} from the foot of the quay wall.`,
      para`Take gravity as ${given(g)}. ${NO_AIR}`,
    ],
    question: para`How high above the water is the ${asked("top of the quay")}?`,
    quantities: [speed, range, g, mass, time, height],
    asked: height,
    equations: [
      equation("distance = speed × time", ["dist", "speed", "time"], (v) => v.dist - v.speed * v.time),
      equation("height = ½ × g × time²", ["height", "g", "time"], (v) => v.height - 0.5 * v.g * v.time * v.time),
    ],
    relations: relations("height = ½ × g × (distance ÷ speed)²", ["height = ½ × g × (distance ÷ speed)", "The fall height goes with the square of the time: h = ½gt²."], ["height = g × (distance ÷ speed)²", "The ½ is missing: a drop from rest is h = ½gt²."]),
    steps: [
      { ...step("Sideways the stone moves at a steady speed, so the distance gives the time in the air.", `${num(range.value)} ÷ ${num(speed.value)}`, time.value, "s", "time"), show: "t = distance ÷ u", wrong: [[`${num(range.value)} × ${num(speed.value)}`, "Time is distance over speed, so divide."]] },
      { ...step("Downwards the stone started from rest, so in that time it fell ½gt².", `0.5 × ${num(G)} × ${num(timeShown)}^2`, height.value, "m", "height"), show: "h = ½gt²", wrong: [[`${num(G)} × ${num(timeShown)}^2`, "The ½ is missing: a drop from rest is ½gt²."], [`0.5 × ${num(G)} × ${num(timeShown)}`, "The time must be squared."]] },
    ],
    idea: `${IDEA} Here the sideways motion gives the time, and the time gives the drop.`,
    hints: ["The stone covers the distance sideways at a steady speed. How long does that take?", "That is also how long it spent falling.", "Use h = ½gt² for something that starts falling from rest."],
    mistakes: mistakesFor(height.value, [
      mistake(G * time.value * time.value, "That leaves out the ½ in h = ½gt².", 1),
      mistake(0.5 * G * time.value, "That never squares the time.", 1),
      mistake(G * time.value, "That is the downward speed on landing in m/s, not a height.", 1),
      mistake(range.value, "That is the sideways distance. The height is the drop, ½gt².", 1),
    ]),
    keyWords: ["quay", "level", "hits the water"],
    scene: { groups: [], props: props("quay-wall"), caption: `A stone thrown level at ${speed.value} m/s from a quay`, people: c.people },
    diagram: launchGraph(height.value, speed.value, range.value, { start: { label: "height = ?", ref: "height" }, landing: { label: quantityText(range), ref: "dist" }, path: { label: `thrown at ${quantityText(speed)}`, ref: "speed" } }),
  });
}

/** A throw speed and a landing distance that put the quay at a believable height. */
function ledgeNumbers(ctx: Kit["ctx"]): { speedMs: number; rangeM: number } {
  for (;;) {
    const speedMs = onGrid(ctx.rng, 4, 12, 0.5);
    const rangeM = onGrid(ctx.rng, 3, 12, 0.5);
    const heightM = 0.5 * G * (rangeM / speedMs) ** 2;
    if (heightM >= 1.5 && heightM <= 9) return { speedMs, rangeM };
  }
}

/* ---------- How hard it lands ---------- */

function landingSpeed({ ctx, c, w }: Kit): Draft {
  const speed = quantity("speed", "speed of the throw", onGrid(ctx.rng, 8, 20, 1), "ms");
  const height = quantity("height", "height of the window", onGrid(ctx.rng, 4, 12, 0.5), "m");
  const g = gravity();
  const mass = quantity("mass", "mass of the ball", onGrid(ctx.rng, 0.15, 0.45, 0.01), "kg", "distractor");
  const time = quantity("time", "time in the air", fallTime(height.value), "s", "between");
  const down = quantity("down", "downward speed on landing", G * time.value, "ms", "between");
  const impact = quantity("impact", "speed on landing", Math.hypot(speed.value, down.value), "ms", "asked");
  const timeShown = forReader(time.value);
  const downShown = forReader(G * timeShown);
  return finish({
    story: [
      para`${c.friend.run} throws ${aOrAn(mass)} ${given(mass)} ball level out of a window ${w.at} at ${given(speed)}. The window is ${given(height)} above the lawn below.`,
      para`Take gravity as ${given(g)}. ${NO_AIR}`,
    ],
    question: para`With what ${asked("speed")} does the ball hit the lawn?`,
    quantities: [speed, height, g, mass, time, down, impact],
    asked: impact,
    equations: [
      equation("height = ½ × g × time²", ["height", "g", "time"], (v) => v.height - 0.5 * v.g * v.time * v.time),
      equation("downward speed = g × time", ["down", "g", "time"], (v) => v.down - v.g * v.time),
      equation("speed on landing² = sideways speed² + downward speed²", ["impact", "speed", "down"], (v) => v.impact * v.impact - v.speed * v.speed - v.down * v.down),
    ],
    relations: relations("speed on landing = √(sideways speed² + downward speed²)", ["speed on landing = sideways speed + downward speed", "The two speeds are at right angles, so they combine by Pythagoras, not by adding."], ["speed on landing = sideways speed", "The ball also gains downward speed as it falls, so it hits faster than it left."]),
    steps: [
      fallStep(height.value, time.value, "ball"),
      { ...step("Gravity has been speeding the ball up downwards for that long, from rest.", `${num(G)} × ${num(timeShown)}`, down.value, "ms", "down"), show: "v = gt", wrong: [[`${num(G)} ÷ ${num(timeShown)}`, "The downward speed is g times the time, not divided."]] },
      { ...step("The sideways speed and the downward speed are at right angles, so the speed on landing is the hypotenuse.", `√(${num(speed.value)}^2 + ${num(downShown)}^2)`, impact.value, "ms", "impact"), show: "v = √(u² + v↓²)", wrong: [[`${num(speed.value)} + ${num(downShown)}`, "The two speeds are at right angles, so add their squares and take the root."], [`${num(downShown)}`, "That is only the downward part of the speed."]] },
    ],
    idea: `${IDEA} At the end the two speeds are at right angles, and the speed on landing is the hypotenuse of the pair.`,
    hints: ["Find how long the ball is in the air from the height of the window.", "How fast is it moving downwards by then? Its sideways speed has not changed.", "Which way do the two speeds point? How do you combine them?"],
    mistakes: mistakesFor(impact.value, [
      mistake(speed.value + down.value, "That adds the two speeds as if they pointed the same way. They are at right angles.", 2),
      mistake(down.value, "That is only the downward speed. The ball is still moving sideways too.", 2),
      mistake(speed.value, "That is only the sideways speed. The ball has also gained speed downwards.", 2),
    ]),
    keyWords: ["level", "window", "hit the lawn"],
    scene: { groups: [], props: props("launched-ball"), caption: `A ball thrown level at ${speed.value} m/s from ${height.value} m up`, people: c.people },
    diagram: launchGraph(height.value, speed.value, speed.value * time.value, { start: { label: quantityText(height), ref: "height" }, landing: { label: "lands" }, path: { label: `thrown at ${quantityText(speed)}`, ref: "speed" }, speedAtLanding: { label: "speed = ?", ref: "impact" } }),
  });
}

/* ---------- Only the time ---------- */

function timeInAir({ ctx, c, w }: Kit): Draft {
  const height = quantity("height", "height of the roof edge", onGrid(ctx.rng, 3, 14, 0.5), "m");
  const speed = quantity("speed", "speed at the edge", onGrid(ctx.rng, 1, 4, 0.5), "ms", "distractor");
  const g = gravity();
  const mass = quantity("mass", "mass of the ball", onGrid(ctx.rng, 0.35, 0.45, 0.01), "kg", "distractor");
  const time = quantity("time", "time in the air", fallTime(height.value), "s", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} rolls ${aOrAn(mass)} ${given(mass)} ball along a flat roof so that it leaves the edge moving level at ${given(speed)}. The edge is ${given(height)} above the ground.`,
      para`Take gravity as ${given(g)}. ${NO_AIR}`,
    ],
    question: para`How many seconds after leaving the roof does the ball ${asked("reach the ground")}?`,
    quantities: [height, speed, g, mass, time],
    asked: time,
    equations: [equation("height = ½ × g × time²", ["height", "g", "time"], (v) => v.height - 0.5 * v.g * v.time * v.time)],
    relations: relations("time = √(2h ÷ g), whatever the sideways speed", ["time = height ÷ sideways speed", "The sideways speed only decides how far the ball goes. The time comes from the drop."], ["time = √(2h ÷ g) × sideways speed", "A time cannot grow with the sideways speed: it depends only on how far the ball falls."]),
    steps: [fallStep(height.value, time.value, "ball")],
    idea: `${IDEA} So how fast the ball is rolling changes where it lands, not when.`,
    hints: ["Does the sideways speed affect how long the ball takes to fall?", "Treat the fall as a drop from rest through the height of the edge."],
    mistakes: mistakesFor(time.value, [
      mistake(Math.sqrt(height.value / G), "That leaves out the 2 in 2h ÷ g.", 0),
      mistake((2 * height.value) / G, "That is the time squared. Take the square root.", 0),
      mistake(height.value / speed.value, "That divides the height by the sideways speed. The sideways speed plays no part in the fall.", 0),
    ]),
    keyWords: ["level", "flat roof", "ground"],
    scene: { groups: [], props: props("launched-ball"), caption: `A ball rolled off a roof ${height.value} m up`, people: c.people },
    diagram: launchGraph(height.value, speed.value, speed.value * time.value, { start: { label: quantityText(height), ref: "height" }, landing: { label: "lands: t = ?", ref: "time" }, path: { label: `rolls at ${quantityText(speed)}`, ref: "speed" } }),
  });
}

const BUILDERS: Record<LaunchFrame, (kit: Kit) => Draft> = {
  table: tableRoll,
  drone: droneDrop,
  speed: speedFromLanding,
  ledge: ledgeHeight,
  impact: landingSpeed,
  flight: timeInAir,
};

export const HORIZONTAL_LAUNCH: Generator = {
  id: "high.kinematics.horizontal-launch",
  level: "high",
  topic: "kinematics",
  title: "Rolled off an edge",
  frames: ["table", "drone", "speed", "ledge", "impact", "flight"],
  frameWorlds: { drone: DRONE_WORLDS, ledge: ["harbour"], impact: BUILDING_WORLDS },
  make: (ctx, frame) => BUILDERS[frame as LaunchFrame](kitFor(ctx)),
};

