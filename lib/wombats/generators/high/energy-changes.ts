import { asked, between, equation, given, key, mistake, para, quantity, relations } from "../../author";
import { forReader } from "../../tidy";
import type { Draft, Generator } from "../../types";
import type { UnitId } from "../../units";
import type { WorldId } from "../../worlds";
import { finish, gravity, kitFor, props, slopeProfile, worked, type Kit } from "./energy-kit";
import { aOrAn, mistakesFor, num, onGrid, toRadians } from "./mechanics-kit";

/*
 * Energy changes: a height turning into speed, or speed into height, with
 * some of the energy lost to friction or the air along the way. The loss is
 * stated as a share of the energy or as the work the friction does, and the
 * steps follow the energy through: released, left over, and what it makes.
 */

const TOPIC = "energy-power";

type Frame = "coaster" | "skier" | "kick" | "climb" | "lost" | "bounce";

const COASTER_WORLDS: WorldId[] = ["circus", "school", "football", "market", "harbour", "rainforest"];

const SLOPE_WORLDS: WorldId[] = ["farm", "school", "football", "market", "harbour", "construction"];

/* ---------- A roller coaster train dropping, with a share of its energy lost ---------- */

function coasterSpeed({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const mass = quantity("mass", "mass of the train and riders", onGrid(ctx.rng, 3000, 9000, 500), "kg");
  const drop = quantity("drop", "height of the drop", between(ctx.rng, 18, 55), "m");
  const loss = quantity("loss", "share of the energy lost", onGrid(ctx.rng, 5, 25, 5), "percent");
  const track = quantity("track", "length of the track", onGrid(ctx.rng, 400, 1400, 100), "m", "distractor");
  const inKmh = ctx.rng.float() < 0.5;
  const speedUnit: UnitId = inKmh ? "kmh" : "ms";
  const toMetres = inKmh ? 1 / 3.6 : 1;
  const released = quantity("released", "energy released by the drop", (mass.value * g.value * drop.value) / 1000, "kJ", "between");
  const left = quantity("left", "energy left as movement", released.value * (1 - loss.value / 100), "kJ", "between");
  const speedInMetres = Math.sqrt((2 * left.value * 1000) / mass.value);
  const speed = quantity("speed", "speed at the bottom", speedInMetres / toMetres, speedUnit, "asked");
  const releasedShown = forReader(released.value);
  const leftShown = forReader(releasedShown * (1 - loss.value / 100));
  const convert = inKmh ? " × 3.6" : "";
  const noLoss = Math.sqrt(2 * g.value * drop.value) / toMetres;
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, is testing a new ${key("roller coaster")} ${w.at}. The train and its riders have a mass of ${given(mass)}, and the track is ${given(track)} long.`,
      para`The train is ${key("let go from rest")} at the top of the first drop, ${given(drop)} above the lowest point of the track. On the way down, friction and the air take ${given(loss)} of the energy that gravity gives the train. Gravity is ${given(g)}.`,
    ],
    question: para`What is the ${asked("speed")} of the train at the bottom, in ${inKmh ? "kilometres an hour" : "metres a second"}?`,
    quantities: [mass, drop, loss, g, track, released, left, speed],
    asked: speed,
    equations: [
      equation("energy released = m × g × h, in kJ", ["released", "mass", "g", "drop"], (v) => v.released * 1000 - v.mass * v.g * v.drop),
      equation("energy left = energy released × (1 − share lost)", ["left", "released", "loss"], (v) => v.left - v.released * (1 - v.loss / 100)),
      equation("½ × m × v² = energy left, in kJ", ["speed", "mass", "left"], (v) => 0.5 * v.mass * (v.speed * toMetres) ** 2 - v.left * 1000),
    ],
    relations: relations("½mv² = mgh × (1 − share lost)", ["½mv² = mgh", "Some of the energy is lost on the way down, so less than all of mgh becomes movement."], ["mv = mgh × (1 − share lost)", "Speed comes from the energy of movement, ½mv². The mass and the speed are not simply multiplied."]),
    steps: [
      worked("Falling through the drop releases height energy, mgh. Divide by 1000 for kilojoules.", "E = mgh", `${num(mass.value)} × ${num(g.value)} × ${num(drop.value)} ÷ 1000`, released.value, "kJ", "released", [
        [`${num(mass.value)} × ${num(drop.value)} ÷ 1000`, "That leaves out g, so it is not yet an energy."],
        [`${num(mass.value)} × ${num(g.value)} × ${num(drop.value)}`, "That is in joules. Divide by 1000 for kilojoules."],
      ]),
      worked("Friction and the air take their share, so only the rest is left as movement.", "E left = E × (1 − share lost)", `${num(releasedShown)} × (1 − ${num(loss.value)} ÷ 100)`, left.value, "kJ", "left", [
        [`${num(releasedShown)} × ${num(loss.value)} ÷ 100`, "That is the energy lost, not the energy left."],
        [`${num(releasedShown)} × (1 + ${num(loss.value)} ÷ 100)`, "Losing energy leaves less, so take the share away."],
      ]),
      worked(`The energy left is all movement energy, ½mv². Solve for v${inKmh ? " and change metres a second to kilometres an hour by multiplying by 3.6" : ""}.`, "½mv² = E, so v = √(2E ÷ m)", `√(2 × ${num(leftShown)} × 1000 ÷ ${num(mass.value)})${convert}`, speed.value, speedUnit, "speed", [
        [`√(${num(leftShown)} × 1000 ÷ ${num(mass.value)})${convert}`, "That leaves out the 2 when solving ½mv² = E for v."],
        [`√(2 × ${num(leftShown)} ÷ ${num(mass.value)})${convert}`, "The energy is in kilojoules; multiply by 1000 to get joules first."],
        [`2 × ${num(leftShown)} × 1000 ÷ ${num(mass.value)}`, "That is the speed squared. Take the square root."],
      ]),
    ],
    idea: "Height energy released in the drop, less the share lost, is what becomes the energy of movement, ½mv²; the speed follows from that.",
    hints: ["How much height energy does the drop release? It is mgh.", "Not all of it becomes movement. How much is left after friction and the air take their share?", "Set that equal to ½mv² and solve for v."],
    mistakes: mistakesFor(speed.value, [
      mistake(noLoss, "That forgets the energy lost, so the speed comes out too big.", 1),
      mistake(Math.sqrt((2 * releasedShown * (loss.value / 100) * 1000) / mass.value) / toMetres, "That uses the share lost where the share left is wanted.", 1),
      mistake(Math.sqrt((leftShown * 1000) / mass.value) / toMetres, "That leaves out the 2 when solving ½mv² = E for v.", 2),
      mistake(((2 * leftShown * 1000) / mass.value) / toMetres, "That stops at the speed squared; take the square root.", 2),
      ...(inKmh ? [mistake(speedInMetres, "That is in metres a second. Multiply by 3.6 for kilometres an hour.", 2)] : []),
    ]),
    keyWords: ["roller coaster", "let go from rest", "friction"],
    scene: { groups: [], props: props("roller-coaster"), caption: `A ${mass.value} kg train dropping ${drop.value} m`, people: c.people },
    diagram: {
      kind: "track",
      points: slopeProfile(drop.value, 0, drop.value * 2.2, { start: `${drop.value} m`, startRef: "drop", end: "bottom" }, drop.value * 0.8),
      body: "cart",
      at: 0,
      asked: { at: 5, label: "speed = ?", ref: "speed" },
    },
  });
}

/* ---------- A skier, with the work friction does stated ---------- */

function skierRun({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const mass = quantity("mass", "mass of the skier with skis and kit", between(ctx.rng, 55, 95), "kg");
  const drop = quantity("drop", "height dropped", onGrid(ctx.rng, 25, 80, 5), "m");
  // A recreational run falls at 8 to 20 degrees, so it is 3.6 to 7.2 times as long as it is high.
  const run = quantity("run", "length of the run", Math.round((drop.value / Math.sin(toRadians(onGrid(ctx.rng, 8, 20, 1)))) / 10) * 10, "m", "distractor");
  const released = (mass.value * g.value * drop.value) / 1000;
  // Snow friction, turns and the air take 65 to 85% of the height energy, which keeps a good skier under 24 m/s (86 km/h).
  const work = quantity("work", "work done against the skier", Math.round(released * onGrid(ctx.rng, 0.65, 0.85, 0.05) * 2) / 2, "kJ");
  const energy = quantity("energy", "height energy released", released, "kJ", "between");
  const left = quantity("left", "energy left as movement", energy.value - work.value, "kJ", "between");
  const speed = quantity("speed", "speed at the bottom", Math.sqrt((2 * left.value * 1000) / mass.value), "ms", "asked");
  const energyShown = forReader(energy.value);
  const leftShown = forReader(energyShown - work.value);
  return finish({
    story: [
      para`${c.friend.run} sets off from rest at the top of a snowy ${key("slope")} ${w.at}. The run is ${given(run)} long and drops ${given(drop)} from top to bottom. The skier's total mass, with skis and kit, is ${given(mass)}.`,
      para`Over the whole run, friction and the air do ${given(work)} of ${key("work")} against the skier. Gravity is ${given(g)}.`,
    ],
    question: para`What is the skier's ${asked("speed")} at the bottom, in metres a second?`,
    quantities: [mass, drop, run, work, g, energy, left, speed],
    asked: speed,
    equations: [
      equation("height energy = m × g × h, in kJ", ["energy", "mass", "g", "drop"], (v) => v.energy * 1000 - v.mass * v.g * v.drop),
      equation("energy left = height energy − work done against the skier", ["left", "energy", "work"], (v) => v.left - (v.energy - v.work)),
      equation("½ × m × v² = energy left, in kJ", ["speed", "mass", "left"], (v) => 0.5 * v.mass * v.speed ** 2 - v.left * 1000),
    ],
    relations: relations("½mv² = mgh − work done against the skier", ["½mv² = mgh", "Friction and the air do work against the skier, so less than all of mgh becomes movement."], ["½mv² = mgh + work done against the skier", "Work done against the skier takes energy away, so it is subtracted."]),
    steps: [
      worked("Dropping through the height releases mgh of energy. Divide by 1000 for kilojoules.", "E = mgh", `${num(mass.value)} × ${num(g.value)} × ${num(drop.value)} ÷ 1000`, energy.value, "kJ", "energy", [
        [`${num(mass.value)} × ${num(drop.value)} ÷ 1000`, "That leaves out g."],
        [`0.5 × ${num(mass.value)} × ${num(g.value)} × ${num(drop.value)} ÷ 1000`, "The ½ belongs to the energy of movement, not to mgh."],
      ]),
      worked("The work done against the skier is energy taken away, so what is left is the difference.", "E left = E − work", `${num(energyShown)} − ${num(work.value)}`, left.value, "kJ", "left", [[`${num(energyShown)} + ${num(work.value)}`, "Work done against the skier takes energy away, so subtract it."]]),
      worked("What is left is the skier's energy of movement, ½mv². Solve for v.", "½mv² = E, so v = √(2E ÷ m)", `√(2 × ${num(leftShown)} × 1000 ÷ ${num(mass.value)})`, speed.value, "ms", "speed", [
        [`√(${num(leftShown)} × 1000 ÷ ${num(mass.value)})`, "That leaves out the 2 when solving ½mv² = E for v."],
        [`√(2 × ${num(leftShown)} ÷ ${num(mass.value)})`, "The energy is in kilojoules; multiply by 1000 to get joules first."],
      ]),
    ],
    idea: "The height energy mgh, less the work done against the skier, is the energy of movement ½mv².",
    hints: ["How much height energy does the drop release?", "Some of it is used up as work against the skier. How much is left?", "Set what is left equal to ½mv² and solve for v."],
    mistakes: mistakesFor(speed.value, [
      mistake(Math.sqrt(2 * g.value * drop.value), "That forgets the work done against the skier, so the speed is too big.", 1),
      mistake(Math.sqrt((2 * (energyShown + work.value) * 1000) / mass.value), "That adds the work done against the skier. It takes energy away.", 1),
      mistake(Math.sqrt((2 * work.value * 1000) / mass.value), "That uses the energy lost as if it were the energy of movement.", 2),
      mistake(Math.sqrt((leftShown * 1000) / mass.value), "That leaves out the 2 when solving ½mv² = E for v.", 2),
    ]),
    keyWords: ["slope", "work", "from rest"],
    scene: { groups: [], props: [{ kind: "skier-slope", label: `${run.value} m` }], caption: `A ${mass.value} kg skier dropping ${drop.value} m`, people: c.people },
    diagram: {
      kind: "track",
      points: slopeProfile(drop.value, 0, Math.sqrt(run.value ** 2 - drop.value ** 2), { start: `${drop.value} m`, startRef: "drop", end: "bottom" }, drop.value * 0.8),
      body: "skier",
      at: 0,
      asked: { at: 5, label: "speed = ?", ref: "speed" },
    },
  });
}

/* ---------- A ball kicked or thrown straight up, with the air's work stated ---------- */

const BALLS = [
  // `top` is about the fastest a person sends that ball straight up; a basketball or netball is thrown, not struck.
  { name: "cricket ball", mass: 0.16, across: 7.2, verb: "throws", top: 28 },
  { name: "tennis ball", mass: 0.058, across: 6.7, verb: "hits", top: 30 },
  { name: "football", mass: 0.43, across: 22, verb: "kicks", top: 26 },
  { name: "basketball", mass: 0.6, across: 24, verb: "throws", top: 14 },
  { name: "netball", mass: 0.4, across: 21, verb: "throws", top: 14 },
];

function kickedBall({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const ball = ctx.rng.pick(BALLS);
  const mass = quantity("mass", "mass of the ball", ball.mass, "kg");
  const speed = quantity("speed", "launch speed", between(ctx.rng, 10, ball.top), "ms");
  const across = quantity("across", "width of the ball", ball.across, "cm", "distractor");
  const startEnergy = 0.5 * mass.value * speed.value ** 2;
  const air = quantity("air", "work done by the air", Math.max(0.5, Math.round(startEnergy * onGrid(ctx.rng, 0.08, 0.2, 0.02) * 2) / 2), "J");
  const motion = quantity("motion", "energy of movement at launch", startEnergy, "J", "between");
  const usable = quantity("usable", "energy that goes into height", motion.value - air.value, "J", "between");
  const height = quantity("height", "greatest height", usable.value / (mass.value * g.value), "m", "asked");
  const motionShown = forReader(motion.value);
  const usableShown = forReader(motionShown - air.value);
  const hitting = ball.verb === "hits";
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, ${ball.verb} ${aOrAn(mass)} ${given(mass)} ${ball.name} ${key("straight up")} from the ground ${w.at}, and it leaves at ${given(speed)}. The ball is ${given(across)} across.`,
      para`As it ${hitting ? "climbs" : "rises"}, the air does ${given(air)} of ${key("work")} against it. Gravity is ${given(g)}.`,
    ],
    question: para`How ${asked("high")} above the ground does the ball get?`,
    quantities: [mass, speed, across, air, g, motion, usable, height],
    asked: height,
    equations: [
      equation("energy of movement = ½ × m × v²", ["motion", "mass", "speed"], (v) => v.motion - 0.5 * v.mass * v.speed ** 2),
      equation("energy for height = energy of movement − work done by the air", ["usable", "motion", "air"], (v) => v.usable - (v.motion - v.air)),
      equation("m × g × h = energy for height", ["height", "mass", "g", "usable"], (v) => v.mass * v.g * v.height - v.usable),
    ],
    relations: relations("mgh = ½mv² − work done by the air", ["mgh = ½mv²", "The air does work against the ball, so some of the energy of movement never becomes height."], ["mgh = ½mv² + work done by the air", "The air takes energy away from the ball, so its work is subtracted."]),
    steps: [
      worked("At launch all the energy is movement, ½mv².", "E = ½mv²", `0.5 × ${num(mass.value)} × ${num(speed.value)}^2`, motion.value, "J", "motion", [
        [`${num(mass.value)} × ${num(speed.value)}^2`, "That leaves out the ½."],
        [`0.5 × ${num(mass.value)} × ${num(speed.value)} × 2`, "The speed is squared, not doubled."],
      ]),
      worked("The air takes some of it away. The rest can be turned into height.", "E for height = ½mv² − work by the air", `${num(motionShown)} − ${num(air.value)}`, usable.value, "J", "usable", [[`${num(motionShown)} + ${num(air.value)}`, "The air takes energy away, so subtract its work."]]),
      worked("At the top that energy is height energy, mgh. Solve for h.", "mgh = E, so h = E ÷ (mg)", `${num(usableShown)} ÷ (${num(mass.value)} × ${num(g.value)})`, height.value, "m", "height", [[`${num(usableShown)} ÷ ${num(g.value)}`, "The mass is needed too: height energy is mgh, so divide by m × g."]]),
    ],
    idea: "The energy of movement at launch, less the work the air does, is what turns into height energy, mgh.",
    hints: ["How much energy of movement does the ball start with?", "The air takes some of it. How much can still become height?", "At the top that energy is mgh. Solve for h."],
    mistakes: mistakesFor(height.value, [
      mistake((speed.value * speed.value) / (2 * g.value), "That forgets the work done by the air, so the height is too big.", 1),
      mistake((motionShown + air.value) / (mass.value * g.value), "That adds the work done by the air. The air takes energy away.", 1),
      mistake(usableShown / g.value, "That divides by g only. Height energy is mgh, so divide by m × g.", 2),
      mistake((0.5 * speed.value ** 2 * mass.value) / (mass.value * g.value) - air.value, "That takes joules away from metres. Subtract the air's work from the energy first.", 2),
    ]),
    keyWords: ["straight up", "work", ball.name],
    scene: { groups: [], props: props("launched-ball"), caption: `A ${ball.name} sent up at ${speed.value} m/s`, people: c.people },
  });
}

/* ---------- A coaster train coasting up the next hill ---------- */

function climbHill({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const inKmh = ctx.rng.float() < 0.5;
  const speedUnit: UnitId = inKmh ? "kmh" : "ms";
  // Divides, as the printed working does, so the carried figures round the same way.
  const toMetres = (v: number) => (inKmh ? v / 3.6 : v);
  const mass = quantity("mass", "mass of the train and riders", onGrid(ctx.rng, 3000, 9000, 500), "kg");
  const speed = quantity("speed", "speed at the bottom of the dip", inKmh ? onGrid(ctx.rng, 60, 100, 5) : between(ctx.rng, 15, 28), speedUnit);
  const loss = quantity("loss", "share of the movement energy lost", onGrid(ctx.rng, 5, 20, 5), "percent");
  const riders = quantity("riders", "riders on the train", between(ctx.rng, 16, 36), "item", "distractor");
  const motion = quantity("motion", "energy of movement at the bottom", (0.5 * mass.value * toMetres(speed.value) ** 2) / 1000, "kJ", "between");
  const left = quantity("left", "energy left for the climb", motion.value * (1 - loss.value / 100), "kJ", "between");
  const height = quantity("height", "height reached", (left.value * 1000) / (mass.value * g.value), "m", "asked");
  const motionShown = forReader(motion.value);
  const leftShown = forReader(motionShown * (1 - loss.value / 100));
  const squared = inKmh ? `(${num(speed.value)} ÷ 3.6)^2` : `${num(speed.value)}^2`;
  const unconverted = inKmh ? (0.5 * mass.value * speed.value ** 2) / 1000 : motion.value;
  return finish({
    story: [
      para`The train of a ${key("roller coaster")} ${w.at} has a mass of ${given(mass)} with its ${given(riders)} riders aboard. It rolls along the bottom of a dip at ${given(speed)}.`,
      para`With the power off, the train ${key("coasts up")} the next hill. On the way up, friction and the air take ${given(loss)} of its energy of movement. Gravity is ${given(g)}.`,
    ],
    question: para`How ${asked("high")} above the dip does the train get before it stops for a moment?`,
    quantities: [mass, riders, speed, loss, g, motion, left, height],
    asked: height,
    equations: [
      equation("energy of movement = ½ × m × v², in kJ", ["motion", "mass", "speed"], (v) => v.motion * 1000 - 0.5 * v.mass * toMetres(v.speed) ** 2),
      equation("energy left = energy of movement × (1 − share lost)", ["left", "motion", "loss"], (v) => v.left - v.motion * (1 - v.loss / 100)),
      equation("m × g × h = energy left, in kJ", ["height", "mass", "g", "left"], (v) => v.mass * v.g * v.height - v.left * 1000),
    ],
    relations: relations("mgh = ½mv² × (1 − share lost)", ["mgh = ½mv²", "Friction and the air take a share on the way up, so less than all the movement energy becomes height."], ["mgh = ½mv² × share lost", "The energy that becomes height is the share that is left, not the share that is lost."]),
    steps: [
      worked(`At the bottom the train's energy is all movement, ½mv²${inKmh ? ", with the speed changed from kilometres an hour to metres a second by dividing by 3.6" : ""}. Divide by 1000 for kilojoules.`, "E = ½mv²", `0.5 × ${num(mass.value)} × ${squared} ÷ 1000`, motion.value, "kJ", "motion", [
        [`${num(mass.value)} × ${squared} ÷ 1000`, "That leaves out the ½."],
        ...(inKmh ? ([[`0.5 × ${num(mass.value)} × ${num(speed.value)}^2 ÷ 1000`, "The speed must be in metres a second. Divide by 3.6 first."]] as [string, string][]) : []),
      ]),
      worked("Friction and the air take their share on the way up, so only the rest can become height.", "E left = E × (1 − share lost)", `${num(motionShown)} × (1 − ${num(loss.value)} ÷ 100)`, left.value, "kJ", "left", [[`${num(motionShown)} × ${num(loss.value)} ÷ 100`, "That is the energy lost, not the energy left."]]),
      worked("At the highest point the energy left is all height energy, mgh. Solve for h.", "mgh = E, so h = E ÷ (mg)", `${num(leftShown)} × 1000 ÷ (${num(mass.value)} × ${num(g.value)})`, height.value, "m", "height", [
        [`${num(leftShown)} ÷ (${num(mass.value)} × ${num(g.value)})`, "The energy is in kilojoules; multiply by 1000 to get joules first."],
        [`${num(leftShown)} × 1000 ÷ ${num(g.value)}`, "The mass is needed too: divide by m × g."],
      ]),
    ],
    idea: "The energy of movement at the bottom, less the share lost to friction, ends up as height energy, mgh, at the highest point.",
    hints: ["How much movement energy does the train have at the bottom?", "Some of it is lost on the way up. How much is left to lift the train?", "At the highest point that energy is mgh. Solve for h."],
    mistakes: mistakesFor(height.value, [
      mistake((motionShown * 1000) / (mass.value * g.value), "That forgets the energy lost, so the height is too big.", 1),
      mistake((motionShown * (loss.value / 100) * 1000) / (mass.value * g.value), "That uses the share lost where the share left is wanted.", 1),
      mistake((leftShown * 1000) / g.value, "That divides by g only. Height energy is mgh, so divide by m × g.", 2),
      ...(inKmh ? [mistake(((unconverted * (1 - loss.value / 100)) * 1000) / (mass.value * g.value), "That uses the speed in kilometres an hour. Divide by 3.6 to get metres a second.", 0)] : []),
    ]),
    keyWords: ["roller coaster", "coasts up", "friction"],
    scene: { groups: [], props: props("roller-coaster"), caption: `A ${mass.value} kg train coasting up a hill`, people: c.people },
    diagram: {
      kind: "track",
      points: slopeProfile(0, height.value, height.value * 2.6, { start: `${speed.value} ${inKmh ? "km/h" : "m/s"}`, startRef: "speed", end: "top" }),
      body: "cart",
      at: 0,
      asked: { at: 5, label: "height = ?", ref: "height" },
    },
  });
}

/* ---------- Energy lost, found from a measured speed ---------- */

function lostEnergy({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const inKmh = ctx.rng.float() < 0.5;
  const speedUnit: UnitId = inKmh ? "kmh" : "ms";
  // Divides, as the printed working does, so the carried figures round the same way.
  const toMetres = (v: number) => (inKmh ? v / 3.6 : v);
  const mass = quantity("mass", "mass of the train and riders", onGrid(ctx.rng, 3000, 9000, 500), "kg");
  const drop = quantity("drop", "height of the drop", between(ctx.rng, 20, 50), "m");
  const speedValue = measuredSpeed(ctx.rng.float(), g.value * drop.value, inKmh);
  const speed = quantity("speed", "speed measured at the bottom", speedValue, speedUnit);
  const ride = quantity("ride", "length of the ride", between(ctx.rng, 60, 110), "s", "distractor");
  const released = quantity("released", "energy released by the drop", (mass.value * g.value * drop.value) / 1000, "kJ", "between");
  const motion = quantity("motion", "energy of movement at the bottom", (0.5 * mass.value * toMetres(speed.value) ** 2) / 1000, "kJ", "between");
  const lost = quantity("lost", "energy lost", released.value - motion.value, "kJ", "asked");
  const releasedShown = forReader(released.value);
  const motionShown = forReader(motion.value);
  const squared = inKmh ? `(${num(speed.value)} ÷ 3.6)^2` : `${num(speed.value)}^2`;
  return finish({
    story: [
      para`At the ${key("roller coaster")} ${w.at}, ${c.local.name}, ${c.local.role}, releases a train of mass ${given(mass)} from rest at the top of a drop ${given(drop)} high.`,
      para`A speed gun clocks the train at ${given(speed)} at the bottom. The whole ride lasts ${given(ride)}. Gravity is ${given(g)}.`,
    ],
    question: para`How much energy is ${asked("lost")} to friction and the air on the way down, in kilojoules?`,
    quantities: [mass, drop, speed, ride, g, released, motion, lost],
    asked: lost,
    equations: [
      equation("energy released = m × g × h, in kJ", ["released", "mass", "g", "drop"], (v) => v.released * 1000 - v.mass * v.g * v.drop),
      equation("energy of movement = ½ × m × v², in kJ", ["motion", "mass", "speed"], (v) => v.motion * 1000 - 0.5 * v.mass * toMetres(v.speed) ** 2),
      equation("energy lost = energy released − energy of movement", ["lost", "released", "motion"], (v) => v.lost - (v.released - v.motion)),
    ],
    relations: relations("energy lost = mgh − ½mv²", ["energy lost = ½mv²", "That is the energy the train kept as movement. The energy lost is what is missing from mgh."], ["energy lost = ½mv² − mgh", "The train cannot have more movement energy than the height energy it released, so this would come out negative."]),
    steps: [
      worked("The drop releases mgh of height energy. Divide by 1000 for kilojoules.", "E = mgh", `${num(mass.value)} × ${num(g.value)} × ${num(drop.value)} ÷ 1000`, released.value, "kJ", "released", [[`${num(mass.value)} × ${num(drop.value)} ÷ 1000`, "That leaves out g."]]),
      worked(`At the bottom the train has movement energy ½mv²${inKmh ? ", with the speed changed to metres a second by dividing by 3.6" : ""}. Divide by 1000 for kilojoules.`, "E = ½mv²", `0.5 × ${num(mass.value)} × ${squared} ÷ 1000`, motion.value, "kJ", "motion", [
        [`${num(mass.value)} × ${squared} ÷ 1000`, "That leaves out the ½."],
        ...(inKmh ? ([[`0.5 × ${num(mass.value)} × ${num(speed.value)}^2 ÷ 1000`, "The speed must be in metres a second. Divide by 3.6 first."]] as [string, string][]) : []),
      ]),
      worked("Whatever height energy did not become movement was lost to friction and the air.", "lost = mgh − ½mv²", `${num(releasedShown)} − ${num(motionShown)}`, lost.value, "kJ", "lost", [[`${num(releasedShown)} + ${num(motionShown)}`, "The energy lost is the part of the released energy that is missing from the movement, so subtract."]]),
    ],
    idea: "Energy is not destroyed: what the drop released and the train did not keep as movement was lost to friction and the air.",
    hints: ["How much height energy does the drop release?", "How much energy of movement does the train have at the bottom?", "The difference went to friction and the air."],
    mistakes: mistakesFor(lost.value, [
      mistake(motionShown, "That is the energy the train kept as movement, not the energy lost.", 2),
      mistake(releasedShown, "That is all the energy released. Some of it became movement.", 2),
      mistake(releasedShown + motionShown, "That adds the two. The energy lost is the difference.", 2),
      ...(inKmh ? [mistake(releasedShown - (0.5 * mass.value * speed.value ** 2) / 1000, "That uses the speed in kilometres an hour. Divide by 3.6 to get metres a second.", 1)] : []),
    ]),
    keyWords: ["roller coaster", "rest", "speed gun"],
    scene: { groups: [], props: props("roller-coaster"), caption: `A ${mass.value} kg train after a ${drop.value} m drop`, people: c.people },
    diagram: {
      kind: "track",
      points: slopeProfile(drop.value, 0, drop.value * 2.2, { start: `${drop.value} m`, startRef: "drop", end: "bottom" }, drop.value * 0.8),
      body: "cart",
      at: 0,
      asked: { at: 5, label: "energy lost = ?", ref: "lost" },
    },
  });
}

/** A measured speed at the bottom, whole metres a second or the nearest 5 km/h, that loses a sensible share of the energy. */
function measuredSpeed(draw: number, gh: number, inKmh: boolean): number {
  const keptShare = 0.65 + 0.25 * draw;
  const speed = Math.sqrt(2 * gh * keptShare);
  return inKmh ? Math.round((speed * 3.6) / 5) * 5 : Math.round(speed);
}

/* ---------- A ball bouncing back lower ---------- */

function bounce({ ctx, c, w }: Kit): Draft {
  const ball = ctx.rng.pick(BALLS.map((b) => ({ ...b, grams: Math.round(b.mass * 1000) })));
  const mass = quantity("mass", "mass of the ball", ball.grams, "g", "distractor");
  const start = quantity("start", "height it is dropped from", onGrid(ctx.rng, 1, 3, 0.1), "m");
  const back = quantity("back", "height it bounces back to", Math.max(0.1, Math.round((start.value * onGrid(ctx.rng, 0.4, 0.8, 0.05)) / 0.05) * 0.05), "m");
  const kept = quantity("kept", "share of the energy kept", back.value / start.value, "ratio", "between");
  const lostShare = quantity("share", "share of the energy lost", (1 - kept.value) * 100, "percent", "asked");
  const keptShown = forReader(back.value / start.value);
  return finish({
    story: [
      para`${c.friend.run} drops ${aOrAn(mass)} ${given(mass)} ${ball.name} from ${given(start)} above a hard floor ${w.at}.`,
      para`The ball ${key("bounces")} back up and comes to rest for a moment at ${given(back)} above the floor.`,
    ],
    question: para`What ${asked("percentage")} of its energy does the ball lose in the bounce?`,
    quantities: [mass, start, back, kept, lostShare],
    asked: lostShare,
    equations: [
      equation("share kept = height after ÷ height before", ["kept", "back", "start"], (v) => v.kept * v.start - v.back),
      equation("share lost = (1 − share kept) × 100", ["share", "kept"], (v) => v.share - (1 - v.kept) * 100),
    ],
    relations: relations("share lost = (1 − h₂ ÷ h₁) × 100", ["share lost = h₂ ÷ h₁ × 100", "That is the share of the energy the ball keeps, not the share it loses."], ["share lost = (h₁ − h₂) ÷ h₂ × 100", "A share lost is measured against what the ball started with, the height before."]),
    steps: [
      worked("At the top of the drop and at the top of the bounce the ball is at rest, so its energy is height energy, mgh. The mass and g are the same both times, so the share of energy kept is the share of the height kept.", "E₂ ÷ E₁ = mgh₂ ÷ mgh₁ = h₂ ÷ h₁", `${num(back.value)} ÷ ${num(start.value)}`, kept.value, "ratio", "kept", [[`${num(start.value)} ÷ ${num(back.value)}`, "The energy cannot grow in a bounce; put the height after over the height before."]]),
      worked("The rest of the energy was lost. Show it as a percentage.", "share lost = (1 − share kept) × 100", `(1 − ${num(keptShown)}) × 100`, lostShare.value, "percent", "share", [
        [`${num(keptShown)} × 100`, "That is the share kept, not the share lost."],
        [`(1 − ${num(keptShown)})`, "That is the share lost as a fraction. Multiply by 100 for a percentage."],
      ]),
    ],
    idea: "At the top of the drop and the top of the bounce the ball is at rest, so its energy is mgh each time, and with the same ball the energies are in the ratio of the heights.",
    hints: ["When the ball is at rest at the top, what kind of energy does it have? How does it depend on the height?", "With the same ball and the same gravity, how does the energy after the bounce compare with the energy before?", "Show the energy lost as a percentage of the energy the ball started with."],
    mistakes: mistakesFor(lostShare.value, [
      mistake(keptShown * 100, "That is the share of the energy the ball keeps. The question asks for the share lost.", 1),
      mistake(((start.value - back.value) / back.value) * 100, "That takes the loss as a share of the energy after the bounce. Use the energy before.", 1),
      mistake(1 - keptShown, "That is the share lost as a fraction. Multiply by 100 for a percentage.", 1),
    ]),
    keyWords: ["drops", "bounces", ball.name],
    scene: { groups: [], props: props("launched-ball"), caption: `A ${ball.name} dropped from ${start.value} m`, people: c.people },
  });
}

const BUILDERS: Record<Frame, (kit: Kit) => Draft> = {
  coaster: coasterSpeed,
  skier: skierRun,
  kick: kickedBall,
  climb: climbHill,
  lost: lostEnergy,
  bounce,
};

export const ENERGY_CHANGES: Generator = {
  id: "high.energy-power.energy-changes",
  level: "high",
  topic: TOPIC,
  title: "Energy on the move",
  frames: ["coaster", "skier", "kick", "climb", "lost", "bounce"],
  frameWorlds: { coaster: COASTER_WORLDS, skier: SLOPE_WORLDS, climb: COASTER_WORLDS, lost: COASTER_WORLDS },
  make: (ctx, frame) => BUILDERS[frame as Frame](kitFor(ctx)),
};
