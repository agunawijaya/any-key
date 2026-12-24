import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import type { Diagram, Draft, Generator, MakeContext, Prop } from "../../types";
import { worldOf, type World, type WorldId } from "../../worlds";
import { article } from "../../words";
import { forReader } from "../../tidy";
import { SLOPE_AND_LIFT } from "./forces-slope-lift";
import { aOrAn, degreesText, G, mistakesFor, num, numberAnswer, onGrid, toRadians, introduce } from "./mechanics-kit";

/*
 * Newton's second law with friction: a crate shoved on the flat, pulled by a
 * rope at an angle, a sled sliding down a slope, a load hauled up a ramp, a
 * car pushed along a road, a crane lifting with an upward acceleration.
 * Every problem states g and the coefficient of friction it uses, and the
 * steps resolve each force along the motion before applying F = ma.
 */

const TOPIC = "forces";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx, { smallThing: true }), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

const finish = (parts: Parts): Draft => ({ ...parts, answer: numberAnswer(parts.asked) });

const props = (...kinds: Prop["kind"][]): Prop[] => kinds.map((kind) => ({ kind }));

const sinOf = (degrees: number) => Math.sin(toRadians(degrees));
const cosOf = (degrees: number) => Math.cos(toRadians(degrees));

type PushFrame = "crate" | "pull" | "slope" | "haul" | "car" | "hoist" | "measured";

const SLOPE_WORLDS: WorldId[] = ["farm", "school", "football", "market", "harbour", "construction"];

const RAMP_WORLDS: WorldId[] = ["construction", "harbour", "garage", "farm"];

const LIFT_WORLDS: WorldId[] = ["construction", "harbour"];

const CAR_WORLDS: WorldId[] = ["bakery", "construction", "farm", "school", "harbour", "music-hall", "garage", "rainforest", "football", "market", "circus", "hospital"];

const gravity = () => quantity("g", "acceleration of gravity", G, "ms2");

const newtons = (n: number) => `${num(n)} N`;

type ForcesDiagram = Extract<Diagram, { kind: "forces" }>;

/** The four forces of a body on the flat: the pull or push, friction against it, weight and the floor's push back. */
function flatForces(body: ForcesDiagram["body"], drive: { direction: number; size: number; label: string; ref: string }, friction: { size: number; label: string; ref?: string }, weight: number, motion: ForcesDiagram["motion"]): ForcesDiagram {
  return {
    kind: "forces",
    body,
    forces: [
      drive,
      { direction: 180, size: friction.size, label: friction.label, ...(friction.ref ? { ref: friction.ref } : {}) },
      { direction: 270, size: weight, label: "weight" },
      { direction: 90, size: weight, label: "normal force" },
    ],
    motion,
  };
}

/* ---------- A crate pushed along the flat ---------- */

/** A push, to the nearest ten newtons, that gives a body of this mass a lively but sensible acceleration over its friction. */
function pushFor(ctx: MakeContext, mass: number, friction: number): number {
  const wanted = onGrid(ctx.rng, 0.5, 2.5, 0.1);
  return Math.max(Math.round((friction + mass * wanted) / 10) * 10, Math.ceil((friction + mass * 0.3) / 10) * 10);
}

function cratePush({ ctx, c, w }: Kit): Draft {
  const mass = quantity("mass", "mass of the crate", between(ctx.rng, 30, 120), "kg");
  const mu = quantity("mu", "coefficient of friction", onGrid(ctx.rng, 0.2, 0.5, 0.05), "ratio");
  const g = gravity();
  const push = quantity("push", "horizontal push", pushFor(ctx, mass.value, mu.value * mass.value * g.value), "N");
  const corridor = quantity("corridor", "length of the corridor", between(ctx.rng, 8, 30), "m", "distractor");
  const friction = quantity("friction", "friction on the crate", mu.value * mass.value * g.value, "N", "between");
  const accel = quantity("accel", "acceleration of the crate", (push.value - friction.value) / mass.value, "ms2", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} shoves ${aOrAn(mass)} ${given(mass)} crate along a level floor ${w.at}, down a corridor ${given(corridor)} long. The crate holds ${article(c.thing.name)}.`,
      para`${c.local.They} ${c.local.does("push")} with a steady horizontal force of ${given(push)}. The ${key("coefficient of friction")} between the crate and the floor is ${given(mu)}, and gravity is ${given(g)}.`,
    ],
    question: para`What is the ${asked("acceleration")} of the crate?`,
    quantities: [mass, mu, g, push, corridor, friction, accel],
    asked: accel,
    equations: [
      equation("friction = μ × m × g", ["friction", "mu", "mass", "g"], (v) => v.friction - v.mu * v.mass * v.g),
      equation("m × a = push − friction", ["accel", "mass", "push", "friction"], (v) => v.mass * v.accel - (v.push - v.friction)),
    ],
    relations: relations("m × a = push − μmg", ["m × a = push", "That ignores friction, which pushes back against the crate."], ["m × a = push − μ", "The coefficient is only a ratio. It must multiply the normal force, mg, to give a force."]),
    steps: [
      { ...step("On the flat the floor pushes up with the crate's weight, so friction is μ times mg.", `${num(mu.value)} × ${num(mass.value)} × ${num(g.value)}`, friction.value, "N", "friction"), show: "F = μN, with N = mg", wrong: [[`${num(mu.value)} × ${num(mass.value)}`, "That leaves out g, so it is not yet a force."], [`${num(mass.value)} × ${num(g.value)}`, "That is the whole weight. Friction is only the share μ of it."]] },
      { ...step("Friction pushes against the push, so the net force is the difference. Newton's second law gives the acceleration.", `(${num(push.value)} − ${num(friction.value)}) ÷ ${num(mass.value)}`, accel.value, "ms2", "accel"), show: "F net = ma, so a = (push − friction) ÷ m", wrong: [[`${num(push.value)} ÷ ${num(mass.value)}`, "That forgets friction."], [`(${num(push.value)} + ${num(friction.value)}) ÷ ${num(mass.value)}`, "Friction works against the push, so take it away."]] },
    ],
    idea: "The net force along the motion is the push minus friction, and the acceleration is that net force divided by the mass.",
    hints: ["Which forces act along the floor? Which way does each one point?", "On a level floor, how big is the normal force, and so how big is friction?", "Net force = mass × acceleration, so divide the net force by the mass."],
    mistakes: mistakesFor(accel.value, [
      mistake(push.value / mass.value, "That divides the push alone by the mass. Friction takes some of the push away first.", 1),
      mistake((push.value + friction.value) / mass.value, "That adds friction. It acts against the push, so it is subtracted.", 1),
      mistake((push.value - mu.value * mass.value) / mass.value, "That leaves out g in the friction force: μmg, not μm.", 0),
    ]),
    keyWords: ["coefficient of friction", "level floor", "steady horizontal force"],
    scene: { groups: [], props: props("shipping-crate"), caption: `A ${mass.value} kg crate pushed with ${push.value} N`, people: c.people },
    diagram: flatForces("crate", { direction: 0, size: push.value, label: newtons(push.value), ref: "push" }, { size: friction.value, label: "friction", ref: "friction" }, mass.value * g.value, { direction: 0, label: "a = ?", ref: "accel" }),
  });
}

/* ---------- A rope pulling at an angle ---------- */

function ropePull({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const [mass, mu, angle, pull] = drawPull(ctx, g.value);
  const rope = quantity("rope", "length of the rope", onGrid(ctx.rng, 2, 6, 0.5), "m", "distractor");
  const normal = quantity("normal", "normal force from the floor", mass * g.value - pull * sinOf(angle), "N", "between");
  const friction = quantity("friction", "friction on the crate", mu * normal.value, "N", "between");
  const accel = quantity("accel", "acceleration of the crate", (pull * cosOf(angle) - friction.value) / mass, "ms2", "asked");
  // Later steps are written from the earlier results as printed, so copying the working reaches the same figure.
  const normalShown = forReader(normal.value);
  const frictionShown = forReader(mu * normalShown);
  const massQ = quantity("mass", "mass of the crate", mass, "kg");
  const muQ = quantity("mu", "coefficient of friction", mu, "ratio");
  const angleQ = quantity("angle", "angle of the rope above the floor", angle, "deg");
  const pullQ = quantity("pull", "pull on the rope", pull, "N");
  return finish({
    story: [
      para`${introduce(c, w)} drags ${aOrAn(massQ)} ${given(massQ)} crate across a level floor ${w.at} with ${aOrAn(rope)} ${given(rope)} rope, held at an ${key("angle")} of ${given(angleQ)} above the floor.`,
      para`The pull on the rope is ${given(pullQ)}. The coefficient of friction between the crate and the floor is ${given(muQ)}, and gravity is ${given(g)}.`,
    ],
    question: para`What is the ${asked("acceleration")} of the crate?`,
    quantities: [massQ, muQ, g, angleQ, pullQ, rope, normal, friction, accel],
    asked: accel,
    equations: [
      equation("normal = mg − pull × sin(angle)", ["normal", "mass", "g", "pull", "angle"], (v) => v.normal - (v.mass * v.g - v.pull * sinOf(v.angle))),
      equation("friction = μ × normal", ["friction", "mu", "normal"], (v) => v.friction - v.mu * v.normal),
      equation("m × a = pull × cos(angle) − friction", ["accel", "mass", "pull", "angle", "friction"], (v) => v.mass * v.accel - (v.pull * cosOf(v.angle) - v.friction)),
    ],
    relations: relations("m × a = pull × cos(angle) − μ × (mg − pull × sin(angle))", ["m × a = pull − μmg", "Only the part of the pull along the floor moves the crate, and the upward part also eases the load on the floor."], ["m × a = pull × sin(angle) − μmg", "The part along the floor goes with the cosine of the angle above the floor."]),
    steps: [
      { ...step("The upward part of the pull takes some of the crate's weight off the floor, so the normal force is smaller than mg.", `${num(massQ.value)} × ${num(g.value)} − ${num(pullQ.value)} × sin(${degreesText(angleQ.value)})`, normal.value, "N", "normal"), show: "N + pull × sin θ = mg", wrong: [[`${num(massQ.value)} × ${num(g.value)}`, "That is the weight alone. The upward part of the pull eases the floor's push."], [`${num(massQ.value)} × ${num(g.value)} + ${num(pullQ.value)} × sin(${degreesText(angleQ.value)})`, "The upward part of the pull takes weight off the floor, so subtract it."]] },
      { ...step("Friction is μ times that normal force.", `${num(muQ.value)} × ${num(normalShown)}`, friction.value, "N", "friction"), wrong: [[`${num(muQ.value)} × ${num(massQ.value)} × ${num(g.value)}`, "That uses the full weight. The normal force is less than the weight here."]] },
      { ...step("Only the part of the pull along the floor, pull × cos θ, drives the crate. Take away friction and divide by the mass.", `(${num(pullQ.value)} × cos(${degreesText(angleQ.value)}) − ${num(frictionShown)}) ÷ ${num(massQ.value)}`, accel.value, "ms2", "accel"), show: "F net = ma, so a = (pull × cos θ − friction) ÷ m", wrong: [[`(${num(pullQ.value)} − ${num(friction.value)}) ÷ ${num(massQ.value)}`, "That counts the whole pull, but only the part along the floor moves the crate."], [`(${num(pullQ.value)} × sin(${degreesText(angleQ.value)}) − ${num(friction.value)}) ÷ ${num(massQ.value)}`, "The part along the floor goes with cosine."]] },
    ],
    idea: "Resolve the pull into a part along the floor and a part up; the upward part lessens the normal force, so friction shrinks too.",
    hints: ["Split the pull into two parts: along the floor and straight up.", "The upward part changes how hard the floor pushes back, so friction changes too. Find the normal force first.", "Then the net force along the floor is pull × cos θ minus friction."],
    mistakes: mistakesFor(accel.value, [
      mistake((pullQ.value * cosOf(angleQ.value) - muQ.value * massQ.value * g.value) / massQ.value, "That takes friction from the full weight. The upward part of the pull lessens the normal force.", 1),
      mistake((pullQ.value - friction.value) / massQ.value, "That uses the whole pull along the floor, but only pull × cos θ does.", 2),
      mistake((pullQ.value * sinOf(angleQ.value) - friction.value) / massQ.value, "That uses sine for the part along the floor. The angle is measured from the floor, so cosine is right.", 2),
    ]),
    keyWords: ["angle", "coefficient of friction", "rope"],
    scene: { groups: [], props: props("shipping-crate"), caption: `A ${massQ.value} kg crate pulled at ${angleQ.value}°`, people: c.people },
    diagram: {
      kind: "forces",
      body: "crate",
      forces: [
        { direction: angleQ.value, size: pullQ.value, label: newtons(pullQ.value), ref: "pull" },
        { direction: 180, size: friction.value, label: "friction", ref: "friction" },
        { direction: 270, size: massQ.value * g.value, label: "weight" },
        { direction: 90, size: normal.value, label: "normal force", ref: "normal" },
      ],
      motion: { direction: 0, label: "a = ?", ref: "accel" },
      angle: { force: 0, label: degreesText(angleQ.value), ref: "angle" },
    },
  });
}

/** A crate, a coefficient of friction, an angle and a pull that together give an acceleration worth asking about. */
function drawPull(ctx: MakeContext, g: number): [mass: number, mu: number, angle: number, pull: number] {
  for (let tries = 0; tries < 200; tries++) {
    const mass = between(ctx.rng, 20, 70);
    const mu = onGrid(ctx.rng, 0.1, 0.4, 0.05);
    const angle = between(ctx.rng, 20, 40);
    const pull = onGrid(ctx.rng, 80, 360, 10);
    const accel = (pull * cosOf(angle) - mu * (mass * g - pull * sinOf(angle))) / mass;
    // A pull that lifts the crate off the floor, or barely moves it, makes a poor problem.
    if (mass * g > pull * sinOf(angle) + 20 && accel >= 0.4 && accel <= 3) return [mass, mu, angle, pull];
  }
  return [40, 0.2, 30, 200];
}

/* ---------- A sled sliding down a slope ---------- */

function sledSlides({ ctx, c, w }: Kit): Draft {
  const mass = quantity("mass", "mass of the sled and rider", between(ctx.rng, 20, 70), "kg");
  const angle = quantity("angle", "angle of the slope", between(ctx.rng, 14, 30), "deg");
  const mu = quantity("mu", "coefficient of friction", onGrid(ctx.rng, 0.04, Math.min(0.15, Math.tan(toRadians(angle.value)) * 0.6), 0.01), "ratio");
  const g = gravity();
  const length = quantity("length", "length of the slope", onGrid(ctx.rng, 30, 120, 10), "m", "distractor");
  const down = quantity("down", "weight along the slope", mass.value * g.value * sinOf(angle.value), "N", "between");
  const friction = quantity("friction", "friction up the slope", mu.value * mass.value * g.value * cosOf(angle.value), "N", "between");
  const accel = quantity("accel", "acceleration down the slope", (down.value - friction.value) / mass.value, "ms2", "asked");
  return finish({
    story: [
      para`${c.friend.run} sits on a sled and slides down a straight snowy ${key("slope")} ${w.at}. The slope is ${given(length)} long and rises at ${given(angle)} to the horizontal. Together the sled, its rider and ${article(c.thing.name)} have a mass of ${given(mass)}.`,
      para`The coefficient of friction between the sled and the snow is ${given(mu)}, and gravity is ${given(g)}. Ignore air resistance.`,
    ],
    question: para`What is the ${asked("acceleration")} of the sled down the slope?`,
    quantities: [mass, angle, mu, g, length, down, friction, accel],
    asked: accel,
    equations: [
      equation("down-slope part of the weight = mg sin θ", ["down", "mass", "g", "angle"], (v) => v.down - v.mass * v.g * sinOf(v.angle)),
      equation("friction = μ × mg cos θ", ["friction", "mu", "mass", "g", "angle"], (v) => v.friction - v.mu * v.mass * v.g * cosOf(v.angle)),
      equation("m × a = down-slope weight − friction", ["accel", "mass", "down", "friction"], (v) => v.mass * v.accel - (v.down - v.friction)),
    ],
    relations: relations("m × a = mg sin θ − μ × mg cos θ", ["m × a = mg − μmg", "On a slope only the part of the weight along the slope pulls the sled, and the normal force is smaller than mg."], ["m × a = mg cos θ − μ × mg sin θ", "The part of the weight along the slope goes with the sine of the slope's angle."]),
    steps: [
      { ...step("Split the weight. The part pulling the sled down the slope is mg sin θ.", `${num(mass.value)} × ${num(g.value)} × sin(${degreesText(angle.value)})`, down.value, "N", "down"), show: "weight along the slope = mg sin θ", wrong: [[`${num(mass.value)} × ${num(g.value)} × cos(${degreesText(angle.value)})`, "Cosine gives the part pressing into the slope, not the part along it."], [`${num(mass.value)} × ${num(g.value)}`, "That is the whole weight, but only a part of it acts along the slope."]] },
      { ...step("The part pressing into the slope is mg cos θ. That is the normal force, and friction is μ times it.", `${num(mu.value)} × ${num(mass.value)} × ${num(g.value)} × cos(${degreesText(angle.value)})`, friction.value, "N", "friction"), show: "N = mg cos θ, friction = μN", wrong: [[`${num(mu.value)} × ${num(mass.value)} × ${num(g.value)}`, "On a slope the normal force is smaller than mg: it is mg cos θ."]] },
      { ...step("The net force down the slope is the difference. Divide by the mass.", `(${num(down.value)} − ${num(friction.value)}) ÷ ${num(mass.value)}`, accel.value, "ms2", "accel"), show: "a = (mg sin θ − μmg cos θ) ÷ m", wrong: [[`${num(down.value)} ÷ ${num(mass.value)}`, "That leaves out friction."], [`(${num(down.value)} + ${num(friction.value)}) ÷ ${num(mass.value)}`, "Friction acts up the slope, against the motion."]] },
    ],
    idea: "On a slope, split the weight into a part along the slope (mg sin θ) and a part into it (mg cos θ); friction depends on the second and fights the first.",
    hints: ["Tilt your head so the slope is flat. Which parts of the weight point along it, and into it?", "The normal force balances the part into the slope. Use it for friction.", "Net force down the slope = mg sin θ − friction; divide by the mass."],
    mistakes: mistakesFor(accel.value, [
      mistake(down.value / mass.value, "That ignores friction, which pushes back up the slope.", 2),
      mistake((down.value - mu.value * mass.value * g.value) / mass.value, "That uses the full weight for the normal force. On a slope it is mg cos θ.", 1),
      mistake((mass.value * g.value * cosOf(angle.value) - friction.value) / mass.value, "That uses cosine for the part along the slope. It is the part into the slope.", 0),
    ]),
    keyWords: ["slope", "coefficient of friction", "sled"],
    scene: { groups: [], props: props("sled-slope"), caption: `A ${mass.value} kg sled on a ${angle.value}° slope`, people: c.people },
    diagram: {
      kind: "forces",
      body: "sled",
      slope: angle.value,
      slopeLabel: degreesText(angle.value),
      forces: [
        { direction: 270, size: mass.value * g.value, label: "weight" },
        { direction: 90 + angle.value, size: mass.value * g.value * cosOf(angle.value), label: "normal force" },
        { direction: angle.value, size: friction.value, label: "friction", ref: "friction" },
      ],
      motion: { direction: 180 + angle.value, label: "a = ?", ref: "accel" },
    },
  });
}

/* ---------- A load hauled up a ramp ---------- */

function rampHaul({ ctx, c, w }: Kit): Draft {
  const mass = quantity("mass", "mass of the load", onGrid(ctx.rng, 200, 800, 50), "kg");
  const angle = quantity("angle", "angle of the ramp", between(ctx.rng, 10, 25), "deg");
  // Friction and the weight's part along the ramp are two figures the working prints side by side; keep them clearly apart.
  const tooClose = (mu: number) => Math.abs(mu - Math.tan(toRadians(angle.value))) < 0.02 * Math.tan(toRadians(angle.value));
  let muValue = onGrid(ctx.rng, 0.1, 0.3, 0.05);
  for (let tries = 0; tries < 20 && tooClose(muValue); tries++) muValue = onGrid(ctx.rng, 0.1, 0.3, 0.05);
  const mu = quantity("mu", "coefficient of friction", muValue, "ratio");
  const g = gravity();
  const rampLength = quantity("ramp", "length of the ramp", between(ctx.rng, 6, 20), "m", "distractor");
  const down = quantity("down", "weight along the ramp", mass.value * g.value * sinOf(angle.value), "N", "between");
  const friction = quantity("friction", "friction on the load", mu.value * mass.value * g.value * cosOf(angle.value), "N", "between");
  const tension = quantity("tension", "tension in the winch cable", (down.value + friction.value) / 1000, "kN", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} uses a winch to haul ${aOrAn(mass)} ${given(mass)} load up ${aOrAn(rampLength)} ${given(rampLength)} ramp ${w.at}. The ramp slopes at ${given(angle)} to the horizontal, and the cable runs parallel to it.`,
      para`The load slides up the ramp at a ${key("steady speed")}. The coefficient of friction between the load and the ramp is ${given(mu)}, and gravity is ${given(g)}.`,
    ],
    question: para`What is the ${asked("tension in the cable")}, in kilonewtons?`,
    quantities: [mass, angle, mu, g, rampLength, down, friction, tension],
    asked: tension,
    equations: [
      equation("down-ramp part of the weight = mg sin θ", ["down", "mass", "g", "angle"], (v) => v.down - v.mass * v.g * sinOf(v.angle)),
      equation("friction = μ × mg cos θ", ["friction", "mu", "mass", "g", "angle"], (v) => v.friction - v.mu * v.mass * v.g * cosOf(v.angle)),
      equation("tension = down-ramp weight + friction, in kN", ["tension", "down", "friction"], (v) => v.tension * 1000 - (v.down + v.friction)),
    ],
    relations: relations("tension = mg sin θ + μ × mg cos θ, because the net force is zero at a steady speed", ["tension = mg sin θ − μ × mg cos θ", "Sliding up, friction acts down the ramp, the same way as the weight's part, so they add."], ["tension = mg + μmg", "On a ramp only the part of the weight along it, mg sin θ, and the normal force, mg cos θ, matter."]),
    steps: [
      { ...step("At a steady speed the net force is zero. The cable must balance the part of the weight along the ramp, mg sin θ.", `${num(mass.value)} × ${num(g.value)} × sin(${degreesText(angle.value)})`, down.value, "N", "down"), show: "weight along the ramp = mg sin θ", wrong: [[`${num(mass.value)} × ${num(g.value)} × cos(${degreesText(angle.value)})`, "Cosine gives the part into the ramp, not along it."]] },
      { ...step("Friction acts down the ramp, against the motion. It is μ times the normal force, mg cos θ.", `${num(mu.value)} × ${num(mass.value)} × ${num(g.value)} × cos(${degreesText(angle.value)})`, friction.value, "N", "friction"), wrong: [[`${num(mu.value)} × ${num(mass.value)} × ${num(g.value)}`, "On a ramp the normal force is mg cos θ, less than the weight."]] },
      { ...step("The cable pulls up the ramp against both. Add them, and divide by 1000 for kilonewtons.", `(${num(down.value)} + ${num(friction.value)}) ÷ 1000`, tension.value, "kN", "tension"), show: "tension = mg sin θ + μ mg cos θ", wrong: [[`${num(down.value)} + ${num(friction.value)}`, "That is in newtons. Divide by 1000 for kilonewtons."], [`(${num(down.value)} − ${num(friction.value)}) ÷ 1000`, "Friction opposes the motion up the ramp, so it adds to what the cable has to pull against."]] },
    ],
    idea: "At a steady speed the forces balance: the cable has to cancel the weight's pull down the ramp and friction together.",
    hints: ["Steady speed means no acceleration. What does that say about the total force along the ramp?", "Which way does friction point when the load slides up?", "Add the forces the cable has to overcome, then change newtons to kilonewtons."],
    mistakes: mistakesFor(tension.value, [
      mistake(down.value / 1000, "That leaves out friction, which also has to be overcome.", 2),
      mistake(down.value + friction.value, "That is the tension in newtons. Divide by 1000 for kilonewtons.", 2),
      mistake((down.value - friction.value) / 1000, "That takes friction away. Sliding up, it acts down the ramp with the weight's part, so it adds.", 2),
      mistake((mass.value * g.value * (sinOf(angle.value) + mu.value)) / 1000, "That uses the full weight for friction. The normal force on a ramp is mg cos θ.", 1),
    ]),
    keyWords: ["steady speed", "winch", "ramp"],
    scene: { groups: [], props: props("ramp"), caption: `A ${mass.value} kg load on a ${angle.value}° ramp`, people: c.people },
    diagram: {
      kind: "forces",
      body: "crate",
      slope: angle.value,
      slopeLabel: degreesText(angle.value),
      forces: [
        { direction: angle.value, size: tension.value * 1000, label: "tension = ?", ref: "tension" },
        { direction: 180 + angle.value, size: friction.value, label: "friction", ref: "friction" },
        { direction: 270, size: mass.value * g.value, label: "weight" },
        { direction: 90 + angle.value, size: mass.value * g.value * cosOf(angle.value), label: "normal force" },
      ],
      motion: { direction: angle.value, label: "steady speed" },
    },
  });
}

/* ---------- A stuck car pushed along the road ---------- */

function carPush({ ctx, c, w }: Kit): Draft {
  const mass = quantity("mass", "mass of the car", onGrid(ctx.rng, 900, 1500, 50), "kg");
  const mu = quantity("mu", "coefficient of rolling resistance", onGrid(ctx.rng, 0.015, 0.04, 0.005), "ratio");
  const wanted = quantity("wanted", "acceleration wanted", onGrid(ctx.rng, 0.1, 0.5, 0.1), "ms2");
  const g = gravity();
  const distance = quantity("distance", "distance to the garage", onGrid(ctx.rng, 30, 150, 10), "m", "distractor");
  const friction = quantity("friction", "rolling resistance on the car", mu.value * mass.value * g.value, "N", "between");
  const force = quantity("force", "total push needed", mass.value * wanted.value + friction.value, "N", "asked");
  return finish({
    story: [
      para`${aOrAn(mass, true)} ${given(mass)} car has run out of fuel on a flat road ${w.at}, ${given(distance)} from the garage. ${introduce(c, w)} and some helpers will push it there.`,
      para`The coefficient of rolling resistance between its tyres and the road is ${given(mu)}, and gravity is ${given(g)}. To get it moving, the helpers want it to speed up at ${given(wanted)}.`,
    ],
    question: para`What total horizontal ${asked("force")} must the helpers push with?`,
    quantities: [mass, mu, wanted, g, distance, friction, force],
    asked: force,
    equations: [
      equation("rolling resistance = μ × mg", ["friction", "mu", "mass", "g"], (v) => v.friction - v.mu * v.mass * v.g),
      equation("push − resistance = m × a", ["force", "friction", "mass", "wanted"], (v) => v.force - v.friction - v.mass * v.wanted),
    ],
    relations: relations("push = m × a + μmg", ["push = m × a", "That would be enough with no resistance. The helpers also have to overcome the rolling resistance."], ["push = m × a − μmg", "The resistance is something extra to push against, so it is added."]),
    steps: [
      { ...step("The road pushes up with the car's weight, so the rolling resistance is μ times mg.", `${num(mu.value)} × ${num(mass.value)} × ${num(g.value)}`, friction.value, "N", "friction"), wrong: [[`${num(mu.value)} × ${num(mass.value)}`, "That leaves out g, so it is not a force."]] },
      { ...step("The push must cover the resistance and also give the car its acceleration, F = ma.", `${num(mass.value)} × ${num(wanted.value)} + ${num(friction.value)}`, force.value, "N", "force"), show: "push − resistance = ma, so push = ma + resistance", wrong: [[`${num(mass.value)} × ${num(wanted.value)} − ${num(friction.value)}`, "The resistance works against the helpers, so it is added to what they push."], [`${num(mass.value)} × ${num(wanted.value)}`, "That is the force for the acceleration alone. Add the force to beat resistance."]] },
    ],
    idea: "To speed something up against friction, the push must beat friction and also supply the force ma for the acceleration.",
    hints: ["List the forces along the road. Which way does the resistance point?", "The net force along the road must equal mass × acceleration.", "So the push is the net force plus the resistance."],
    mistakes: mistakesFor(force.value, [
      mistake(mass.value * wanted.value, "That is only the force for the acceleration. The helpers also have to beat the rolling resistance.", 1),
      mistake(mass.value * wanted.value - friction.value, "That takes the resistance away. It pushes back against the helpers, so it is added.", 1),
      mistake(friction.value, "That is only the rolling resistance, enough to keep the car steady but not to speed it up.", 1),
    ]),
    keyWords: ["rolling resistance", "push", "flat road"],
    scene: { groups: [], props: props("car"), caption: `A ${mass.value} kg car pushed to ${wanted.value} m/s²`, people: c.people },
    diagram: flatForces("car", { direction: 0, size: force.value, label: "push = ?", ref: "force" }, { size: friction.value, label: "resistance", ref: "friction" }, mass.value * g.value, { direction: 0, label: `a = ${num(wanted.value)} m/s²`, ref: "wanted" }),
  });
}

/* ---------- A crane lifting with an upward acceleration ---------- */

function craneLift({ ctx, c, w }: Kit): Draft {
  const mass = quantity("mass", "mass of the load", onGrid(ctx.rng, 300, 2500, 100), "kg");
  const wanted = quantity("wanted", "upward acceleration", onGrid(ctx.rng, 0.2, 1.2, 0.1), "ms2");
  const g = gravity();
  const lift = quantity("lift", "height of the lift", between(ctx.rng, 8, 40), "m", "distractor");
  const weight = quantity("weight", "weight of the load", mass.value * g.value, "N", "between");
  const tension = quantity("tension", "tension in the cable", (weight.value + mass.value * wanted.value) / 1000, "kN", "asked");
  return finish({
    story: [
      para`A crane ${w.at} lifts ${aOrAn(mass)} ${given(mass)} load by ${given(lift)}. ${introduce(c, w)} starts the load upward and it speeds up at a steady ${given(wanted)}.`,
      para`The cable is vertical, gravity is ${given(g)}, and the ${key("cable's tension")} is the only force on the load besides its weight.`,
    ],
    question: para`What is the ${asked("tension")} in the cable while the load is speeding up, in kilonewtons?`,
    quantities: [mass, wanted, g, lift, weight, tension],
    asked: tension,
    equations: [
      equation("weight = m × g", ["weight", "mass", "g"], (v) => v.weight - v.mass * v.g),
      equation("tension − weight = m × a, in kN", ["tension", "weight", "mass", "wanted"], (v) => v.tension * 1000 - v.weight - v.mass * v.wanted),
    ],
    relations: relations("tension − weight = m × a, so tension = m(g + a)", ["tension = weight", "That is only true at a steady speed. To speed up, the cable must pull harder than the weight."], ["tension = m(g − a)", "That is for a load speeding up downward. Going up, the cable pulls harder, so a is added."]),
    steps: [
      { ...step("The weight of the load is its mass times g.", `${num(mass.value)} × ${num(g.value)}`, weight.value, "N", "weight"), wrong: [[`${num(mass.value)} ÷ ${num(g.value)}`, "Weight is mass times g, not divided."]] },
      { ...step("The cable must hold up the weight and supply the extra force ma to speed the load up. Divide by 1000 for kilonewtons.", `(${num(weight.value)} + ${num(mass.value)} × ${num(wanted.value)}) ÷ 1000`, tension.value, "kN", "tension"), show: "T − mg = ma, so T = m(g + a)", wrong: [[`(${num(weight.value)} − ${num(mass.value)} × ${num(wanted.value)}) ÷ 1000`, "Speeding up upward needs more tension than the weight, so ma is added."], [`${num(weight.value)} + ${num(mass.value)} × ${num(wanted.value)}`, "That is in newtons. Divide by 1000 for kilonewtons."]] },
    ],
    idea: "Speeding a load upward takes a cable force larger than its weight: the extra, ma, is what produces the acceleration.",
    hints: ["Which forces act on the load, and which way does each point?", "The net force upward equals mass × acceleration.", "Rearrange for the tension and change newtons to kilonewtons."],
    mistakes: mistakesFor(tension.value, [
      mistake(weight.value / 1000, "That is the weight alone, the tension at a steady speed. To speed up it must be bigger.", 1),
      mistake((weight.value - mass.value * wanted.value) / 1000, "That takes the ma away. Speeding up, the cable pulls harder than the weight.", 1),
      mistake(weight.value + mass.value * wanted.value, "That is the tension in newtons. Divide by 1000 for kilonewtons.", 1),
    ]),
    keyWords: ["crane", "speeds up", "cable's tension"],
    scene: { groups: [], props: props("crane-load"), caption: `A ${mass.value} kg load speeding up at ${wanted.value} m/s²`, people: c.people },
    diagram: {
      kind: "forces",
      body: "load",
      forces: [
        { direction: 90, size: tension.value * 1000, label: "tension = ?", ref: "tension" },
        { direction: 270, size: weight.value, label: "weight", ref: "weight" },
      ],
      motion: { direction: 90, label: `a = ${num(wanted.value)} m/s²`, ref: "wanted" },
    },
  });
}

/* ---------- Friction worked backwards from a measured acceleration ---------- */

function frictionMeasured({ ctx, c, w }: Kit): Draft {
  const mass = quantity("mass", "mass of the crate", between(ctx.rng, 30, 100), "kg");
  const measured = quantity("measured", "measured acceleration", onGrid(ctx.rng, 0.8, 3, 0.1), "ms2");
  const push = quantity("push", "horizontal push", Math.round((mass.value * measured.value + between(ctx.rng, 25, 220)) / 5) * 5, "N");
  const stretch = quantity("stretch", "distance pushed", between(ctx.rng, 4, 20), "m", "distractor");
  const net = quantity("net", "net force on the crate", mass.value * measured.value, "N", "between");
  const friction = quantity("friction", "friction on the crate", push.value - net.value, "N", "asked");
  return finish({
    story: [
      para`${introduce(c, w)} pushes ${aOrAn(mass)} ${given(mass)} crate across a level floor ${w.at} with a steady horizontal force of ${given(push)}, over a stretch of ${given(stretch)}.`,
      para`A sensor on the crate shows that it speeds up at ${given(measured)}. Nothing else touches the crate except the floor.`,
    ],
    question: para`How large is the ${asked("friction")} from the floor on the crate?`,
    quantities: [mass, measured, push, stretch, net, friction],
    asked: friction,
    equations: [
      equation("net force = m × a", ["net", "mass", "measured"], (v) => v.net - v.mass * v.measured),
      equation("net force = push − friction", ["friction", "push", "net"], (v) => v.push - v.friction - v.net),
    ],
    relations: relations("push − friction = m × a, so friction = push − m × a", ["friction = push + m × a", "Friction takes some of the push away, so the net force is smaller than the push."], ["friction = m × a", "That is the net force, which is what is left after friction has taken its share."]),
    steps: [
      { ...step("The acceleration tells us the net force, by Newton's second law.", `${num(mass.value)} × ${num(measured.value)}`, net.value, "N", "net"), show: "F net = ma", wrong: [[`${num(mass.value)} ÷ ${num(measured.value)}`, "Force is mass times acceleration, not divided."]] },
      { ...step("The push minus friction leaves that net force, so friction is what is missing.", `${num(push.value)} − ${num(net.value)}`, friction.value, "N", "friction"), show: "friction = push − ma", wrong: [[`${num(push.value)} + ${num(net.value)}`, "Friction works against the push, so it takes away from it."]] },
    ],
    idea: "The net force is mass × acceleration; friction is the part of the push that was used up before that.",
    hints: ["What does the measured acceleration tell you about the net force?", "The push is bigger than the net force. Where did the difference go?", "Net force = push − friction."],
    mistakes: mistakesFor(friction.value, [
      mistake(net.value, "That is the net force, what is left after friction. Friction is the push minus that.", 1),
      mistake(push.value + net.value, "That adds the net force to the push. Friction takes force away.", 1),
      mistake(push.value / measured.value - mass.value, "That mixes mass and acceleration the wrong way round.", 0),
    ]),
    keyWords: ["speeds up", "friction", "horizontal force"],
    scene: { groups: [], props: props("shipping-crate"), caption: `A ${mass.value} kg crate speeding up at ${measured.value} m/s²`, people: c.people },
    diagram: flatForces("crate", { direction: 0, size: push.value, label: newtons(push.value), ref: "push" }, { size: friction.value, label: "friction = ?", ref: "friction" }, mass.value * G, { direction: 0, label: `a = ${num(measured.value)} m/s²`, ref: "measured" }),
  });
}

const BUILDERS: Record<PushFrame, (kit: Kit) => Draft> = {
  crate: cratePush,
  pull: ropePull,
  slope: sledSlides,
  haul: rampHaul,
  car: carPush,
  hoist: craneLift,
  measured: frictionMeasured,
};

const push: Generator = {
  id: "high.forces.push",
  level: "high",
  topic: TOPIC,
  title: "Force and friction",
  frames: ["crate", "pull", "slope", "haul", "car", "hoist", "measured"],
  frameWorlds: { slope: SLOPE_WORLDS, haul: RAMP_WORLDS, car: CAR_WORLDS, hoist: LIFT_WORLDS },
  make: (ctx, frame) => BUILDERS[frame as PushFrame](kitFor(ctx)),
};

export const FORCES: Generator[] = [push, SLOPE_AND_LIFT];
