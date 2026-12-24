import { asked, between, equation, given, key, mistake, para, quantity, quantityText, relations, step } from "../../author";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Generator } from "../../types";
import type { WorldId } from "../../worlds";
import { aOrAn, degreesText, finish, G, introduce, kitFor, mistakesFor, num, onGrid, props, toDegrees, toRadians, type Kit } from "./mechanics-kit";

/*
 * Two places where the weight is not simply "down": a slope, where the weight
 * splits into a part along it and a part into it, and a lift, where the floor
 * or the cable must supply more or less than the weight to give the lift its
 * acceleration. The slope frames ask for the angle where a box starts to
 * slide, the friction measured from that angle, and how fast and how soon a
 * sled reaches the bottom. The lift frames ask for a scale's reading and a
 * cable's tension.
 */

type SlopeLiftFrame = "tilt" | "grip" | "sled-speed" | "sled-time" | "lift-up" | "lift-down" | "lift-cable";

const RAMP_WORLDS: WorldId[] = ["construction", "harbour", "garage", "farm", "market", "bakery"];

const SNOW_WORLDS: WorldId[] = ["farm", "school", "football", "market"];

const LIFT_WORLDS: WorldId[] = ["hospital", "school", "music-hall", "market", "laboratory", "garage", "construction"];

const gravity = () => quantity("g", "acceleration of gravity", G, "ms2");

const sinOf = (degrees: number) => Math.sin(toRadians(degrees));
const cosOf = (degrees: number) => Math.cos(toRadians(degrees));

type ForcesDiagram = Extract<Diagram, { kind: "forces" }>;

/** A body on a slope with its weight, the slope's push and friction up the slope; the drawing's own sizes are in newtons. */
function slopeDiagram(body: ForcesDiagram["body"], angle: number, slopeLabel: string, weight: number, friction: { size: number; label: string; ref?: string }, motion: ForcesDiagram["motion"]): ForcesDiagram {
  return {
    kind: "forces",
    body,
    slope: angle,
    slopeLabel,
    forces: [
      { direction: 270, size: weight, label: "weight" },
      { direction: 90 + angle, size: weight * cosOf(angle), label: "normal force" },
      { direction: angle, size: friction.size, label: friction.label, ...(friction.ref ? { ref: friction.ref } : {}) },
    ],
    motion,
  };
}

/* ---------- The angle where a box just starts to slide ---------- */

function tiltAngle({ ctx, c, w }: Kit): Draft {
  const mu = quantity("mu", "coefficient of friction", onGrid(ctx.rng, 0.3, 0.8, 0.05), "ratio");
  const mass = quantity("mass", "mass of the box", between(ctx.rng, 20, 90), "kg", "distractor");
  const ramp = quantity("ramp", "length of the ramp", onGrid(ctx.rng, 2, 6, 0.5), "m", "distractor");
  const angle = quantity("angle", "angle where the box starts to slide", toDegrees(Math.atan(mu.value)), "deg", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} tests a loading ramp ${w.at}. ${aOrAn(ramp, true)} ${given(ramp)} ramp starts flat with ${aOrAn(mass)} ${given(mass)} box standing on it, and is raised slowly at one end.`,
      para`The coefficient of friction between the box and the ramp is ${given(mu)}. At the angle where the box ${key("just starts to slide")}, friction has reached its greatest value, μ times the push of the ramp on the box.`,
    ],
    question: para`At what ${asked("angle")} to the horizontal does the box just start to slide?`,
    quantities: [mu, mass, ramp, angle],
    asked: angle,
    equations: [equation("angle = tan⁻¹(μ)", ["angle", "mu"], (v) => v.angle - toDegrees(Math.atan(v.mu)))],
    relations: relations("tan(angle) = μ, because mg sin θ = μ × mg cos θ", ["sin(angle) = μ", "The weight's part along the ramp is mg sin θ but friction is μ × mg cos θ. Divide one by the other and a tangent is left."], ["tan(angle) = 1 ÷ μ", "That is the wrong way up: mg sin θ = μ mg cos θ gives sin θ ÷ cos θ = μ."]),
    steps: [
      { ...step("At the point of slipping, the part of the weight along the ramp, mg sin θ, equals the greatest friction, μ × mg cos θ. The mass cancels, leaving tan θ = μ.", `tan⁻¹(${num(mu.value)})`, angle.value, "deg", "angle"), show: "mg sin θ = μ mg cos θ, so tan θ = μ", wrong: [[`sin⁻¹(${num(mu.value)})`, "The two parts of the weight leave a tangent, not a sine: sin θ ÷ cos θ = μ."], [`tan⁻¹(1 ÷ ${num(mu.value)})`, "tan θ = μ, not 1 ÷ μ."], [`${num(mu.value)}`, "That is the coefficient, which has no unit. Take tan⁻¹ of it to get an angle."]] },
    ],
    idea: "A box is on the point of sliding when the weight's pull down the ramp equals the greatest friction; the mass cancels, so the angle depends only on the coefficient: tan θ = μ.",
    hints: ["Which two forces along the ramp are equal at the moment the box starts to slide?", "Write the part of the weight along the ramp and the friction using mg, sin θ and cos θ.", "The mass cancels. Divide both sides by mg cos θ."],
    mistakes: mistakesFor(angle.value, [
      mistake(toDegrees(Math.asin(mu.value)), "That uses sin⁻¹. The two parts of the weight leave sin θ ÷ cos θ, which is a tangent.", 0),
      mistake(toDegrees(Math.atan(1 / mu.value)), "That turns the ratio upside down: tan θ = μ, not 1 ÷ μ.", 0),
      mistake(mu.value, "That is the coefficient itself. Take tan⁻¹ of it to get the angle.", 0),
    ]),
    keyWords: ["just starts to slide", "coefficient of friction", "raised slowly"],
    scene: { groups: [], props: props("ramp"), caption: `A box on a ramp with friction ${mu.value}`, people: c.people },
    diagram: slopeDiagram("crate", Math.round(toDegrees(Math.atan(mu.value))), "θ = ?", mass.value * G, { size: mass.value * G * sinOf(toDegrees(Math.atan(mu.value))), label: "friction at its greatest" }, { direction: 180 + toDegrees(Math.atan(mu.value)), label: "about to slide", ref: "angle" }),
  });
}

/* ---------- The friction worked out from the angle where it slid ---------- */

function gripFromAngle({ ctx, c, w }: Kit): Draft {
  const angle = quantity("angle", "angle where the load starts to slide", between(ctx.rng, 14, 38), "deg");
  const mass = quantity("mass", "mass of the load", between(ctx.rng, 5, 40), "kg", "distractor");
  const mu = quantity("mu", "coefficient of friction", Math.tan(toRadians(angle.value)), "ratio", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} wants to know how well a rubber mat grips a steel ramp ${w.at}. ${aOrAn(mass, true)} ${given(mass)} load sits on the mat, and the ramp is tilted very slowly.`,
      para`The load ${key("just starts to slide")} when the ramp has been tilted to ${given(angle)} from the horizontal.`,
    ],
    question: para`What is the ${asked("coefficient of friction")} between the mat and the ramp?`,
    quantities: [angle, mass, mu],
    asked: mu,
    equations: [equation("μ = tan(angle)", ["mu", "angle"], (v) => v.mu - Math.tan(toRadians(v.angle)))],
    relations: relations("μ = tan(angle), because friction balances the weight's part along the ramp", ["μ = sin(angle)", "Friction balances mg sin θ but is μ × mg cos θ, so the ratio is sin θ ÷ cos θ, a tangent."], ["μ = angle ÷ 45", "A coefficient is not found by scaling the angle: it comes from the balance of forces, μ = tan θ."]),
    steps: [
      { ...step("At the point of slipping, friction μ × mg cos θ equals the part of the weight along the ramp, mg sin θ. The mass cancels, so μ = tan θ.", `tan(${degreesText(angle.value)})`, mu.value, "ratio", "mu"), show: "μ mg cos θ = mg sin θ, so μ = tan θ", wrong: [[`sin(${degreesText(angle.value)})`, "Dividing mg sin θ by mg cos θ leaves a tangent, not a sine."], [`cos(${degreesText(angle.value)})`, "That is cos θ. The coefficient is sin θ ÷ cos θ."]] },
    ],
    idea: "On the point of sliding, friction equals the weight's pull along the slope, and the mass cancels: the coefficient of friction is the tangent of the angle.",
    hints: ["Which two forces along the ramp are equal when the load is about to slide?", "Write both using mg, sin θ and cos θ. What cancels?", "What is left when you divide the two sides?"],
    mistakes: mistakesFor(mu.value, [
      mistake(sinOf(angle.value), "That is sin θ alone. Friction is μ × mg cos θ, so μ = sin θ ÷ cos θ.", 0),
      mistake(cosOf(angle.value), "That is cos θ. The coefficient is sin θ ÷ cos θ.", 0),
      ...(Math.tan(angle.value) > 0 ? [mistake(Math.tan(angle.value), "That has the calculator in radian mode. The angle is in degrees.", 0)] : []),
    ]),
    keyWords: ["just starts to slide", "tilted", "grips"],
    scene: { groups: [], props: props("ramp"), caption: `A load starting to slide when the ramp tilts to ${angle.value}°`, people: c.people },
    diagram: slopeDiagram("crate", angle.value, quantityText(angle), mass.value * G, { size: mass.value * G * sinOf(angle.value), label: "friction" }, { direction: 180 + angle.value, label: "μ = ?", ref: "mu" }),
  });
}

/* ---------- A sled from rest to the bottom of the slope ---------- */

/** A slope, a snow and a length whose sled picks up speed without flying: friction well under what would hold it. */
function sledNumbers(ctx: Kit["ctx"]) {
  for (;;) {
    const angleDeg = between(ctx.rng, 12, 30);
    const muValue = onGrid(ctx.rng, 0.04, Math.min(0.2, Math.tan(toRadians(angleDeg)) * 0.6), 0.01);
    const lengthM = onGrid(ctx.rng, 20, 120, 10);
    // A sled run ends at 6 to 18 m/s (22 to 65 km/h); steeper and longer would be racing speed.
    const bottom = Math.sqrt(2 * G * (sinOf(angleDeg) - muValue * cosOf(angleDeg)) * lengthM);
    if (bottom >= 6 && bottom <= 18) return { angleDeg, muValue, lengthM };
  }
}

function sledBottom({ ctx, c, w }: Kit, frame: "sled-speed" | "sled-time"): Draft {
  const speedAsked = frame === "sled-speed";
  const { angleDeg, muValue, lengthM } = sledNumbers(ctx);
  const angle = quantity("angle", "angle of the slope", angleDeg, "deg");
  const mu = quantity("mu", "coefficient of friction", muValue, "ratio");
  const length = quantity("length", "length of the slope", lengthM, "m");
  const g = gravity();
  const mass = quantity("mass", "mass of the sled and rider", between(ctx.rng, 25, 80), "kg", "distractor");
  const accel = quantity("accel", "acceleration down the slope", G * (sinOf(angleDeg) - muValue * cosOf(angleDeg)), "ms2", "between");
  const speed = quantity("speed", "speed at the bottom", Math.sqrt(2 * accel.value * length.value), "ms", speedAsked ? "asked" : "between");
  const time = quantity("time", "time to reach the bottom", Math.sqrt((2 * length.value) / accel.value), "s", "asked");
  const answer = speedAsked ? speed : time;
  const accelShown = forReader(accel.value);
  return finish({
    story: [
      para`${c.friend.run} and a sled, together ${given(mass)}, start from rest at the top of a straight snowy slope ${w.at}. The slope is ${given(length)} long and makes ${aOrAn(angle)} ${given(angle)} angle with the horizontal.`,
      para`The coefficient of friction between the sled and the snow is ${given(mu)}, and gravity is ${given(g)}. ${key("Ignore air resistance")}.`,
    ],
    question: speedAsked ? para`How fast is the sled going when it ${asked("reaches the bottom")}?` : para`How many seconds does the sled take to ${asked("reach the bottom")}?`,
    quantities: speedAsked ? [angle, mu, length, g, mass, accel, speed] : [angle, mu, length, g, mass, accel, speed, time],
    asked: answer,
    equations: [
      equation("a = g sin θ − μ g cos θ", ["accel", "g", "angle", "mu"], (v) => v.accel - v.g * (sinOf(v.angle) - v.mu * cosOf(v.angle))),
      equation("speed² = 2 × a × length", ["speed", "accel", "length"], (v) => v.speed * v.speed - 2 * v.accel * v.length),
      ...(speedAsked ? [] : [equation("length = ½ × a × time²", ["length", "accel", "time"], (v: Record<string, number>) => v.length - 0.5 * v.accel * v.time * v.time)]),
    ],
    relations: speedAsked
      ? relations("a = g(sin θ − μ cos θ), then v = √(2aL)", ["v = √(2 × g × L), with no friction and no slope angle", "Gravity only pulls along the slope with g sin θ, and friction takes some of that away."], ["v = a × L", "Speed from rest over a distance goes with √(2aL), not aL."])
      : relations("a = g(sin θ − μ cos θ), then t = √(2L ÷ a)", ["t = √(2L ÷ g)", "That is a free fall. On a slope, the acceleration is g(sin θ − μ cos θ)."], ["t = L ÷ a", "From rest, L = ½at², so t = √(2L ÷ a)."]),
    steps: [
      { ...step("Along the slope the weight pulls with g sin θ per kilogram, and friction takes away μ g cos θ. The mass cancels.", `${num(G)} × (sin(${degreesText(angleDeg)}) − ${num(muValue)} × cos(${degreesText(angleDeg)}))`, accel.value, "ms2", "accel"), show: "a = g sin θ − μ g cos θ", wrong: [[`${num(G)} × sin(${degreesText(angleDeg)})`, "That ignores friction, which pushes back up the slope."], [`${num(G)} × (cos(${degreesText(angleDeg)}) − ${num(muValue)} × sin(${degreesText(angleDeg)}))`, "The weight's part along the slope goes with the sine."]] },
      speedAsked
        ? { ...step("The sled starts from rest and speeds up steadily over the length of the slope.", `√(2 × ${num(accelShown)} × ${num(lengthM)})`, speed.value, "ms", "speed"), show: "v² = 2aL, so v = √(2aL)", wrong: [[`2 × ${num(accelShown)} × ${num(lengthM)}`, "That is v². Take the square root."], [`${num(accelShown)} × ${num(lengthM)}`, "From rest, v² = 2aL: the 2 and the square root are both needed."]] }
        : { ...step("The sled starts from rest, so the length is ½at².", `√(2 × ${num(lengthM)} ÷ ${num(accelShown)})`, time.value, "s", "time"), show: "L = ½at², so t = √(2L ÷ a)", wrong: [[`2 × ${num(lengthM)} ÷ ${num(accelShown)}`, "That is t². Take the square root."], [`${num(lengthM)} ÷ ${num(accelShown)}`, "From rest, L = ½at², so t² = 2L ÷ a."]] },
    ],
    idea: "The sled speeds up at g sin θ − μ g cos θ along the slope, whatever its mass; from rest, the length of the slope then fixes how fast and how soon it gets to the bottom.",
    hints: ["Which parts of the weight and of the friction act along the slope? Does the mass matter?", "Find the acceleration down the slope first.", speedAsked ? "From rest, v² = 2aL." : "From rest, L = ½at²."],
    mistakes: mistakesFor(
      answer.value,
      speedAsked
        ? [
            mistake(Math.sqrt(2 * G * sinOf(angleDeg) * lengthM), "That leaves out friction, which takes away μ g cos θ from the acceleration.", 0),
            mistake(Math.sqrt(accel.value * lengthM), "That leaves out the 2 in v² = 2aL.", 1),
            mistake(2 * accel.value * lengthM, "That is v², the speed squared. Take the square root.", 1),
            mistake(Math.sqrt(2 * G * (cosOf(angleDeg) - muValue * sinOf(angleDeg)) * lengthM), "That uses cosine for the part of the weight along the slope.", 0),
          ]
        : [
            mistake(Math.sqrt((2 * lengthM) / (G * sinOf(angleDeg))), "That leaves out friction, which takes away μ g cos θ from the acceleration.", 0),
            mistake(Math.sqrt(lengthM / accel.value), "That leaves out the 2 in L = ½at², so t² = 2L ÷ a.", 1),
            mistake((2 * lengthM) / accel.value, "That is t², the time squared. Take the square root.", 1),
            mistake(lengthM / accel.value, "That stops at L ÷ a, which is only half of t². Double it and take the square root.", 1),
          ],
    ),
    keyWords: ["from rest", "coefficient of friction", "slope"],
    scene: { groups: [], props: props("sled-slope"), caption: `A sled from rest down ${length.value} m of ${angleDeg}° slope`, people: c.people },
    diagram: slopeDiagram("sled", angleDeg, degreesText(angleDeg), mass.value * G, { size: mass.value * G * muValue * cosOf(angleDeg), label: "friction" }, { direction: 180 + angleDeg, label: speedAsked ? "from rest; v = ? at the bottom" : "from rest; t = ? to the bottom", ref: speedAsked ? "speed" : "time" }),
  });
}

/* ---------- A lift: the scale's reading and the cable's tension ---------- */

const LIFT_IDEA = "In a lift the scale or the cable must push up with enough force to give the lift its acceleration as well as to hold the weight: the upward force minus the weight equals mass × acceleration.";

function liftScale({ ctx, c, w }: Kit, frame: "lift-up" | "lift-down"): Draft {
  const up = frame === "lift-up";
  const mass = quantity("mass", "mass of the rider", between(ctx.rng, 45, 95), "kg");
  const accelValue = onGrid(ctx.rng, 0.5, 1.5, 0.1);
  const accelQ = quantity("accel", up ? "upward acceleration of the lift" : "downward acceleration of the lift", accelValue, "ms2");
  const g = gravity();
  const travel = quantity("travel", "distance the lift travels", between(ctx.rng, 12, 60), "m", "distractor");
  const weight = quantity("weight", "weight of the rider", mass.value * G, "N", "between");
  const sign = up ? 1 : -1;
  const reading = quantity("reading", "reading on the scale", weight.value + sign * mass.value * accelValue, "N", "asked");
  const side = up ? "+" : "−";
  const weightShown = forReader(weight.value);
  return finish({
    story: [
      para`${c.friend.run} stands on a spring scale marked in newtons inside a ${key("lift")} ${w.at}. ${c.friend.They} ${c.friend.is} a rider of ${given(mass)}, and the lift is about to travel ${given(travel)}.`,
      para`${up ? "The lift starts upwards" : "The lift starts downwards"} and speeds up at a steady ${given(accelQ)}. Gravity is ${given(g)}.`,
    ],
    question: para`What does the scale ${asked("read")} while the lift is speeding up?`,
    quantities: [mass, accelQ, g, travel, weight, reading],
    asked: reading,
    equations: [
      equation("weight = m × g", ["weight", "mass", "g"], (v) => v.weight - v.mass * v.g),
      up ? equation("reading − weight = m × a (accelerating upwards)", ["reading", "weight", "mass", "accel"], (v) => v.reading - v.weight - v.mass * v.accel) : equation("weight − reading = m × a (accelerating downwards)", ["reading", "weight", "mass", "accel"], (v) => v.weight - v.reading - v.mass * v.accel),
    ],
    relations: up
      ? relations("reading = m(g + a), since the scale must also supply the force that speeds the rider up", ["reading = m(g − a)", "That is for a lift speeding up downwards. Going up, the scale pushes harder than the weight."], ["reading = m × a", "The scale also holds the rider's weight up, so mg is part of what it reads."])
      : relations("reading = m(g − a), since the weight is more than the scale must supply", ["reading = m(g + a)", "That is for a lift speeding up upwards. Speeding up downwards, the scale pushes less than the weight."], ["reading = m × g", "That is the reading at a steady speed. The lift is speeding up, so the reading changes."]),
    steps: [
      { ...step("The rider's weight is the mass times g.", `${num(mass.value)} × ${num(G)}`, weight.value, "N", "weight"), wrong: [[`${num(mass.value)} ÷ ${num(G)}`, "Weight is mass times g, not divided."]] },
      { ...step(up ? "Speeding up upwards, the scale must push up with the weight and also the force m × a that gives the acceleration." : "Speeding up downwards, the weight is more than the scale needs to supply: the scale gives the weight less m × a.", `${num(weightShown)} ${side} ${num(mass.value)} × ${num(accelValue)}`, reading.value, "N", "reading"), show: up ? "R − mg = ma, so R = mg + ma" : "mg − R = ma, so R = mg − ma", wrong: [[`${num(weightShown)} ${up ? "−" : "+"} ${num(mass.value)} × ${num(accelValue)}`, up ? "Speeding up upwards, the scale pushes harder than the weight, so ma is added." : "Speeding up downwards, the scale pushes less than the weight, so ma is taken away."], [`${num(weightShown)}`, "That is the reading at a steady speed. The lift is accelerating."]] },
    ],
    idea: `${LIFT_IDEA} ${up ? "Speeding up upwards, the scale reads more than the weight." : "Speeding up downwards, the scale reads less than the weight."}`,
    hints: ["What is the rider's weight? What would the scale read at a steady speed?", "Which way does the lift accelerate? Is the upward push on the rider then more or less than the weight?", up ? "Net force upwards = ma, so the reading is mg + ma." : "Net force downwards = ma, so the reading is mg − ma."],
    mistakes: mistakesFor(reading.value, [
      mistake(weight.value - sign * mass.value * accelValue, up ? "That takes ma away, but speeding up upwards the scale pushes harder than the weight." : "That adds ma, but speeding up downwards the scale pushes less than the weight.", 1),
      mistake(weight.value, "That is the reading at a steady speed. The lift is accelerating.", 1),
      mistake(mass.value * accelValue, "That is only the force that gives the acceleration. The scale also holds the weight up.", 1),
    ]),
    keyWords: ["lift", "spring scale", "speeds up"],
    scene: { groups: [], props: props("lift-car"), caption: `A rider of ${mass.value} kg in a lift speeding up at ${accelValue} m/s²`, people: c.people },
    diagram: {
      kind: "forces",
      body: "rider",
      forces: [
        { direction: 90, size: reading.value, label: "scale reading = ?", ref: "reading" },
        { direction: 270, size: weight.value, label: "weight", ref: "weight" },
      ],
      motion: { direction: up ? 90 : 270, label: `speeding up at ${num(accelValue)} m/s²`, ref: "accel" },
    },
  });
}

function liftCable({ ctx, c, w }: Kit): Draft {
  const mass = quantity("mass", "mass of the lift car and its passengers", onGrid(ctx.rng, 600, 1800, 100), "kg");
  const accelValue = onGrid(ctx.rng, 0.4, 1.4, 0.1);
  const accelQ = quantity("accel", "deceleration of the lift", accelValue, "ms2");
  const g = gravity();
  const shaft = quantity("shaft", "depth of the shaft", between(ctx.rng, 20, 90), "m", "distractor");
  const weight = quantity("weight", "weight of the car and passengers", mass.value * G, "N", "between");
  const tension = quantity("tension", "tension in the cable", (weight.value + mass.value * accelValue) / 1000, "kN", "asked");
  const weightShown = forReader(weight.value);
  return finish({
    story: [
      para`A lift car and its passengers have a mass of ${given(mass)} ${w.at}. The car comes down ${aOrAn(shaft)} ${given(shaft)} deep shaft, hanging from one vertical cable.`,
      para`Near the bottom ${introduce(c, w)} presses the stop button, and the car, still moving downwards, ${key("slows down")} steadily at ${given(accelQ)}. Gravity is ${given(g)}.`,
    ],
    question: para`What is the ${asked("tension in the cable")} while the car is slowing, in kilonewtons?`,
    quantities: [mass, accelQ, g, shaft, weight, tension],
    asked: tension,
    equations: [
      equation("weight = m × g", ["weight", "mass", "g"], (v) => v.weight - v.mass * v.g),
      equation("tension − weight = m × a (the acceleration points upwards), in kN", ["tension", "weight", "mass", "accel"], (v) => v.tension * 1000 - v.weight - v.mass * v.accel),
    ],
    relations: relations("tension = m(g + a): moving down but slowing, the acceleration points up", ["tension = m(g − a)", "That is for a car speeding up downwards. Slowing down while moving downwards, the acceleration points upwards."], ["tension = m × g", "That is the tension at a steady speed. The car is slowing, so the cable must pull harder."]),
    steps: [
      { ...step("The weight of the car and passengers is the mass times g.", `${num(mass.value)} × ${num(G)}`, weight.value, "N", "weight"), wrong: [[`${num(mass.value)} ÷ ${num(G)}`, "Weight is mass times g, not divided."]] },
      { ...step("Moving down but slowing, the acceleration points up, so the cable pulls with the weight and also m × a. Divide by 1000 for kilonewtons.", `(${num(weightShown)} + ${num(mass.value)} × ${num(accelValue)}) ÷ 1,000`, tension.value, "kN", "tension"), show: "T − mg = ma, so T = mg + ma", wrong: [[`(${num(weightShown)} − ${num(mass.value)} × ${num(accelValue)}) ÷ 1,000`, "That would be a car speeding up downwards. Slowing down, the acceleration points up, so ma is added."], [`${num(weightShown)} + ${num(mass.value)} × ${num(accelValue)}`, "That is in newtons. Divide by 1000 for kilonewtons."]] },
    ],
    idea: `${LIFT_IDEA} Slowing down while moving downwards means accelerating upwards, so the cable pulls harder than the weight.`,
    hints: ["Which way is the car moving, and which way is its acceleration while it slows?", "If the acceleration points upwards, is the net force up or down? So is the cable pull larger or smaller than the weight?", "Rearrange T − mg = ma and change newtons to kilonewtons."],
    mistakes: mistakesFor(tension.value, [
      mistake((weight.value - mass.value * accelValue) / 1000, "That would be a car speeding up downwards. Slowing down, the acceleration points up, so ma is added.", 1),
      mistake(weight.value / 1000, "That is the tension at a steady speed. The car is slowing, so the cable pulls harder.", 1),
      mistake(weight.value + mass.value * accelValue, "That is the tension in newtons. Divide by 1000 for kilonewtons.", 1),
    ]),
    keyWords: ["lift car", "slows down", "cable"],
    scene: { groups: [], props: props("lift-car"), caption: `A ${mass.value} kg lift car slowing at ${accelValue} m/s²`, people: c.people },
    diagram: {
      kind: "forces",
      body: "load",
      forces: [
        { direction: 90, size: tension.value * 1000, label: "tension = ?", ref: "tension" },
        { direction: 270, size: weight.value, label: "weight", ref: "weight" },
      ],
      motion: { direction: 270, label: `slowing down at ${num(accelValue)} m/s²`, ref: "accel" },
    },
  });
}

const BUILDERS: Record<SlopeLiftFrame, (kit: Kit) => Draft> = {
  tilt: tiltAngle,
  grip: gripFromAngle,
  "sled-speed": (kit) => sledBottom(kit, "sled-speed"),
  "sled-time": (kit) => sledBottom(kit, "sled-time"),
  "lift-up": (kit) => liftScale(kit, "lift-up"),
  "lift-down": (kit) => liftScale(kit, "lift-down"),
  "lift-cable": liftCable,
};

export const SLOPE_AND_LIFT: Generator = {
  id: "high.forces.slope-and-lift",
  level: "high",
  topic: "forces",
  title: "Slopes and lifts",
  frames: ["tilt", "grip", "sled-speed", "sled-time", "lift-up", "lift-down", "lift-cable"],
  frameWorlds: { tilt: RAMP_WORLDS, grip: RAMP_WORLDS, "sled-speed": SNOW_WORLDS, "sled-time": SNOW_WORLDS, "lift-up": LIFT_WORLDS, "lift-down": LIFT_WORLDS, "lift-cable": LIFT_WORLDS },
  make: (ctx, frame) => BUILDERS[frame as SlopeLiftFrame](kitFor(ctx)),
};
