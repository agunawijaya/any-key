import { asked, between, equation, given, key, mistake, para, quantity, relations } from "../../author";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Generator, MakeContext } from "../../types";
import { article } from "../../words";
import type { WorldId } from "../../worlds";
import { finish, gravity, kitFor, props, worked, type Kit } from "./energy-kit";
import { aOrAn, G, mistakesFor, num, onGrid } from "./mechanics-kit";

/*
 * Work and power: a lift or crane raising a load, and a cyclist or a car
 * working against a resistive force at steady speed. Work is force times the
 * distance moved along it, power is work over time, and at steady speed
 * power is force times speed. Speeds in kilometres an hour are changed to
 * metres a second on the way.
 */

const TOPIC = "energy-power";

type Frame = "lift" | "crane" | "payload" | "cyclist" | "ride" | "car" | "hill";

const LIFT_WORLDS: WorldId[] = ["hospital", "construction", "school", "market", "harbour"];

const CRANE_WORLDS: WorldId[] = ["construction", "harbour", "farm"];

const ROAD_WORLDS: WorldId[] = ["bakery", "construction", "farm", "school", "harbour", "garage", "rainforest", "football", "market", "circus", "hospital", "music-hall"];

type ForcesDiagram = Extract<Diagram, { kind: "forces" }>;

/** A load held at steady speed by a cable: the tension and the weight are equal. */
function hoistForces(weight: number, marks: { motion: string; motionRef?: string; weight?: string; weightRef?: string }): ForcesDiagram {
  return {
    kind: "forces",
    body: "load",
    forces: [
      { direction: 90, size: weight, label: "tension" },
      { direction: 270, size: weight, label: marks.weight ?? "weight", ...(marks.weightRef ? { ref: marks.weightRef } : {}) },
    ],
    motion: { direction: 90, label: marks.motion, ...(marks.motionRef ? { ref: marks.motionRef } : {}) },
  };
}

/** Rolling resistance of a road car's tyres on tarmac (about 0.012) plus air drag of 0.4 N per (m/s)², from a drag area of about 0.66 m² (Cd 0.3, 2.2 m² frontal). */
const carResistance = (kg: number, metresPerSecond: number, dragScale: number) => 0.012 * kg * G + 0.4 * dragScale * metresPerSecond ** 2;

/** Draws until `fits` accepts, then returns the draw; a fallback keeps a story from hanging on a bad range. */
function drawUntil<T>(make: () => T, fits: (t: T) => boolean, fallback: T): T {
  for (let tries = 0; tries < 200; tries++) {
    const candidate = make();
    if (fits(candidate)) return candidate;
  }
  return fallback;
}

/* ---------- A lift car rising at steady speed: the power ---------- */

function liftPower({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const [massValue, heightValue, timeValue] = drawUntil(
    () => [onGrid(ctx.rng, 800, 2500, 100), between(ctx.rng, 12, 60), between(ctx.rng, 8, 30)] as const,
    ([m, h, t]) => {
      const kilowatts = (m * g.value * h) / t / 1000;
      // Passenger lifts travel at 1 to 4 m/s.
      return kilowatts >= 5 && kilowatts <= 60 && h / t >= 1 && h / t <= 4;
    },
    [1200, 24, 12],
  );
  const mass = quantity("mass", "mass of the car and passengers", massValue, "kg");
  const height = quantity("height", "height it rises", heightValue, "m");
  const time = quantity("time", "time taken", timeValue, "s");
  const cable = quantity("cable", "thickness of the cable", between(ctx.rng, 10, 16), "mm", "distractor");
  const work = quantity("work", "work done lifting the car", (mass.value * g.value * height.value) / 1000, "kJ", "between");
  const power = quantity("power", "power delivered to the car", work.value / time.value, "kW", "asked");
  const workShown = forReader(work.value);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, is checking the ${key("lift")} ${w.at}. The car, with its passengers, has a mass of ${given(mass)}.`,
      para`It rises ${given(height)} in ${given(time)} at a ${key("steady speed")}, hauled by a cable ${given(cable)} thick. Gravity is ${given(g)}.`,
    ],
    question: para`What ${asked("power")} must the motor deliver to the car, in kilowatts?`,
    quantities: [mass, height, time, cable, g, work, power],
    asked: power,
    equations: [
      equation("work done = m × g × h, in kJ", ["work", "mass", "g", "height"], (v) => v.work * 1000 - v.mass * v.g * v.height),
      equation("power × time = work done", ["power", "time", "work"], (v) => v.power * v.time - v.work),
    ],
    relations: relations("power = (m × g × h) ÷ time", ["power = (m × g × h) × time", "Power is the rate of doing work, so the work is divided by the time."], ["power = (m × h) ÷ time", "The weight of the car is m × g. The work is the weight times the height, so g is needed."]),
    steps: [
      worked("At a steady speed the cable pulls with a force equal to the car's weight, mg, through the whole height. That is the work done. Divide by 1000 for kilojoules.", "work = force × distance = mgh", `${num(mass.value)} × ${num(g.value)} × ${num(height.value)} ÷ 1000`, work.value, "kJ", "work", [
        [`${num(mass.value)} × ${num(height.value)} ÷ 1000`, "That leaves out g, so it is not yet a force times a distance."],
        [`${num(mass.value)} × ${num(g.value)} × ${num(height.value)}`, "That is in joules. Divide by 1000 for kilojoules."],
      ]),
      worked("Power is the work done each second. With the work in kilojoules and the time in seconds, the power comes out in kilowatts.", "P = W ÷ t", `${num(workShown)} ÷ ${num(time.value)}`, power.value, "kW", "power", [
        [`${num(workShown)} × ${num(time.value)}`, "Power is work divided by time, not multiplied."],
        [`${num(time.value)} ÷ ${num(workShown)}`, "That is upside down: it is the time for each kilojoule."],
      ]),
    ],
    idea: "At a steady speed the pull on the car equals its weight, so the work is mgh, and power is that work divided by the time it takes.",
    hints: ["What force does the cable pull with at a steady speed?", "How much work is done raising the car through the height?", "Power is work divided by time."],
    mistakes: mistakesFor(power.value, [
      mistake((mass.value * g.value * height.value) / time.value, "That is in watts. Divide by 1000 for kilowatts.", 1),
      mistake((mass.value * g.value) / time.value / 1000, "That leaves out the height the car is raised.", 0),
      mistake((mass.value * height.value) / time.value / 1000, "That leaves out g, so mass × height is not a work.", 0),
    ]),
    keyWords: ["lift", "steady speed", "cable"],
    scene: { groups: [], props: props("lift-car"), caption: `A ${mass.value} kg lift car raised ${height.value} m in ${time.value} s`, people: c.people },
    diagram: hoistForces(mass.value * g.value, { motion: `${num(height.value)} m in ${num(time.value)} s: P = ?`, motionRef: "power" }),
  });
}

/* ---------- A crane with a motor of stated power and efficiency: the time ---------- */

function craneTime({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const [massValue, heightValue, inputValue, efficiencyValue] = drawUntil(
    () => [onGrid(ctx.rng, 500, 3000, 100), between(ctx.rng, 10, 40), onGrid(ctx.rng, 15, 60, 5), onGrid(ctx.rng, 60, 85, 5)] as const,
    ([m, h, p, e]) => {
      const seconds = (m * g.value * h) / ((p * 1000 * e) / 100);
      return seconds >= 6 && seconds <= 90;
    },
    [1000, 20, 30, 70],
  );
  const mass = quantity("mass", "mass of the load", massValue, "kg");
  const height = quantity("height", "height it is lifted", heightValue, "m");
  const input = quantity("input", "electrical power the motor takes in", inputValue, "kW");
  const efficiency = quantity("efficiency", "share of that power that lifts the load", efficiencyValue, "percent");
  const jib = quantity("jib", "length of the jib", between(ctx.rng, 20, 45), "m", "distractor");
  const work = quantity("work", "work done lifting the load", (mass.value * g.value * height.value) / 1000, "kJ", "between");
  const useful = quantity("useful", "lifting power", (input.value * efficiency.value) / 100, "kW", "between");
  const time = quantity("time", "time to lift the load", work.value / useful.value, "s", "asked");
  const workShown = forReader(work.value);
  const usefulShown = forReader((input.value * efficiency.value) / 100);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, uses a ${key("crane")} ${w.at} to raise ${aOrAn(mass)} ${given(mass)} crate holding ${article(c.thing.name)} through ${given(height)} at a steady speed. The jib is ${given(jib)} long.`,
      para`Its motor takes in ${given(input)} of electrical power, and ${given(efficiency)} of that becomes lifting power. Gravity is ${given(g)}.`,
    ],
    question: para`How long does the lift ${asked("take")}, in seconds?`,
    quantities: [mass, height, input, efficiency, jib, g, work, useful, time],
    asked: time,
    equations: [
      equation("work done = m × g × h, in kJ", ["work", "mass", "g", "height"], (v) => v.work * 1000 - v.mass * v.g * v.height),
      equation("lifting power = input power × efficiency", ["useful", "input", "efficiency"], (v) => v.useful - (v.input * v.efficiency) / 100),
      equation("work = lifting power × time", ["work", "useful", "time"], (v) => v.work - v.useful * v.time),
    ],
    relations: relations("time = (m × g × h) ÷ (input power × efficiency)", ["time = (m × g × h) ÷ input power", "Only the share given by the efficiency of the input becomes lifting power."], ["time = (m × g × h) × input power", "The more power there is, the less time the work takes, so power divides the work."]),
    steps: [
      worked("The load is raised at a steady speed, so the work is its weight times the height. Divide by 1000 for kilojoules.", "work = mgh", `${num(mass.value)} × ${num(g.value)} × ${num(height.value)} ÷ 1000`, work.value, "kJ", "work", [[`${num(mass.value)} × ${num(height.value)} ÷ 1000`, "That leaves out g."]]),
      worked("Only the efficiency's share of the electrical power does the lifting.", "lifting power = input × efficiency", `${num(input.value)} × ${num(efficiency.value)} ÷ 100`, useful.value, "kW", "useful", [
        [`${num(input.value)} × ${num(efficiency.value)}`, "The efficiency is a percentage; divide by 100."],
        [`${num(input.value)} ÷ (${num(efficiency.value)} ÷ 100)`, "The lifting power is less than the input, so multiply by the share, not divide."],
      ]),
      worked("Time is the work divided by the lifting power. Kilojoules over kilowatts gives seconds.", "t = W ÷ P", `${num(workShown)} ÷ ${num(usefulShown)}`, time.value, "s", "time", [[`${num(usefulShown)} ÷ ${num(workShown)}`, "That is upside down: it would be the power for each kilojoule."]]),
    ],
    idea: "Work needed is mgh; the motor does it at its lifting power, which is only the efficient share of what it takes in.",
    hints: ["How much work must be done to raise the load?", "How much of the motor's power really goes into lifting?", "Time is work divided by power."],
    mistakes: mistakesFor(time.value, [
      mistake(workShown / input.value, "That uses the whole input power. Only the efficient share of it lifts the load.", 2),
      mistake(workShown / ((input.value * efficiency.value) / 1), "That multiplies by the efficiency without dividing by 100.", 1),
      mistake(workShown / (input.value / (efficiency.value / 100)), "That divides by the efficiency share, which makes the lifting power bigger than the input.", 1),
    ]),
    keyWords: ["crane", "efficiency", "electrical power"],
    scene: { groups: [], props: props("crane-load"), caption: `A ${mass.value} kg load lifted ${height.value} m`, people: c.people },
    diagram: hoistForces(mass.value * g.value, { motion: `${num(height.value)} m up: t = ?`, motionRef: "time" }),
  });
}

/* ---------- A goods lift of stated power: the load it can raise ---------- */

function liftPayload({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const [powerValue, timeValue, heightValue] = drawUntil(
    () => [onGrid(ctx.rng, 6, 30, 2), between(ctx.rng, 10, 40), between(ctx.rng, 10, 45)] as const,
    ([p, t, h]) => {
      const kilograms = (p * 1000 * t) / (g.value * h);
      return kilograms >= 400 && kilograms <= 3500;
    },
    [12, 20, 20],
  );
  const power = quantity("power", "power delivered to the car", powerValue, "kW");
  const time = quantity("time", "time taken", timeValue, "s");
  const height = quantity("height", "height it rises", heightValue, "m");
  const floors = quantity("floors", "floors the lift serves", between(ctx.rng, 4, 12), "item", "distractor");
  const energy = quantity("energy", "work done in the lift", power.value * time.value, "kJ", "between");
  const mass = quantity("mass", "mass of the loaded car", (energy.value * 1000) / (g.value * height.value), "kg", "asked");
  const energyShown = forReader(energy.value);
  return finish({
    story: [
      para`The motor of the goods ${key("lift")} ${w.at} delivers a steady ${given(power)} to the car. The lift serves ${given(floors)} floors.`,
      para`${c.local.name}, ${c.local.role}, loads the car to its limit, and the motor raises it ${given(height)} in ${given(time)} at a steady speed. Gravity is ${given(g)}.`,
    ],
    question: para`What is the ${asked("mass")} of the loaded car, in kilograms?`,
    quantities: [power, time, height, floors, g, energy, mass],
    asked: mass,
    equations: [
      equation("work done = power × time", ["energy", "power", "time"], (v) => v.energy - v.power * v.time),
      equation("work done = m × g × h, in kJ", ["energy", "mass", "g", "height"], (v) => v.energy * 1000 - v.mass * v.g * v.height),
    ],
    relations: relations("m × g × h = power × time", ["m × g × h = power ÷ time", "Power is the work divided by the time, so the work is power times time."], ["m × g = power × time", "The work is the weight times the height raised, so the height is in it too."]),
    steps: [
      worked("The motor does its power's worth of work every second. In kilowatts and seconds, the work comes out in kilojoules.", "work = P × t", `${num(power.value)} × ${num(time.value)}`, energy.value, "kJ", "energy", [[`${num(power.value)} ÷ ${num(time.value)}`, "Work is power times time, not divided."]]),
      worked("The work lifts the car, so it equals mgh. Change kilojoules to joules and solve for m.", "mgh = W, so m = W ÷ (gh)", `${num(energyShown)} × 1000 ÷ (${num(g.value)} × ${num(height.value)})`, mass.value, "kg", "mass", [
        [`${num(energyShown)} ÷ (${num(g.value)} × ${num(height.value)})`, "The work is in kilojoules; multiply by 1000 to get joules first."],
        [`${num(energyShown)} × 1000 ÷ ${num(g.value)}`, "The height is needed too: the work is mgh."],
      ]),
    ],
    idea: "The work the motor does in the time is power × time; it all goes into lifting the car through the height, so it equals mgh.",
    hints: ["How much work does the motor do in that time?", "That work is what lifts the car: it is mgh.", "Solve for m, taking care with kilojoules."],
    mistakes: mistakesFor(mass.value, [
      mistake((energyShown) / (g.value * height.value), "The work is in kilojoules; multiply by 1000 to get joules first.", 1),
      mistake((energyShown * 1000) / g.value, "That leaves out the height the car is raised.", 1),
      mistake(((power.value / time.value) * 1000) / (g.value * height.value), "That divides power by time, but work is power times time.", 0),
    ]),
    keyWords: ["lift", "steady", "delivers"],
    scene: { groups: [], props: props("lift-car"), caption: `A lift car raised ${height.value} m in ${time.value} s by ${power.value} kW`, people: c.people },
    diagram: hoistForces(mass.value * g.value, { motion: `${num(height.value)} m in ${num(time.value)} s`, motionRef: "time", weight: "weight = mg, m = ?", weightRef: "mass" }),
  });
}

/* ---------- A cyclist against a steady resistance: power ---------- */

/**
 * What a road cyclist pushes against on the flat: rolling resistance of about 0.005 of the weight, plus air drag of
 * 0.3 N per (m/s)² for an upright rider (drag area about 0.5 m²). At 30 km/h that is about 25 N, or 210 W.
 */
const resistanceFor = (kmh: number, kg: number) => Math.round(0.005 * kg * G + 0.3 * (kmh / 3.6) ** 2);

function cyclistPower({ ctx, c, w }: Kit): Draft {
  const speed = quantity("speed", "speed", between(ctx.rng, 15, 32), "kmh");
  const mass = quantity("mass", "mass of the rider and bicycle", between(ctx.rng, 70, 100), "kg", "distractor");
  const force = quantity("force", "total resistance", resistanceFor(speed.value, mass.value) + between(ctx.rng, 0, 3), "N");
  const inMetres = quantity("inMetres", "speed in metres a second", speed.value / 3.6, "ms", "between");
  const power = quantity("power", "power delivered to the wheels", force.value * inMetres.value, "W", "asked");
  const inMetresShown = forReader(inMetres.value);
  return finish({
    story: [
      para`${c.friend.run} rides a bicycle along a flat road ${w.at} at a ${key("steady speed")} of ${given(speed)}. The rider and bicycle together have a mass of ${given(mass)}.`,
      para`The air and the tyres together push back with a total ${key("resistance")} of ${given(force)}.`,
    ],
    question: para`What ${asked("power")} does the rider deliver to the wheels, in watts?`,
    quantities: [speed, mass, force, inMetres, power],
    asked: power,
    equations: [
      equation("speed in m/s = speed in km/h ÷ 3.6", ["inMetres", "speed"], (v) => v.inMetres * 3.6 - v.speed),
      equation("power = force × speed", ["power", "force", "inMetres"], (v) => v.power - v.force * v.inMetres),
    ],
    relations: relations("power = resistive force × speed (in m/s)", ["power = resistive force × speed (in km/h)", "For power in watts, the speed must be in metres a second."], ["power = resistive force × mass × speed", "At a steady speed the driving force only has to match the resistance. The mass does not come into it."]),
    steps: [
      worked("Power in watts needs the speed in metres a second. Divide kilometres an hour by 3.6.", "1 km/h = 1 ÷ 3.6 m/s", `${num(speed.value)} ÷ 3.6`, inMetres.value, "ms", "inMetres", [[`${num(speed.value)} × 3.6`, "To go from kilometres an hour to metres a second, divide by 3.6."]]),
      worked("At a steady speed the rider's driving force just matches the resistance, so power is that force times the speed.", "P = F × v", `${num(force.value)} × ${num(inMetresShown)}`, power.value, "W", "power", [[`${num(force.value)} ÷ ${num(inMetresShown)}`, "Power is force times speed, not divided."]]),
    ],
    idea: "At a steady speed the driving force equals the resistance, and the power it delivers is that force times the speed in metres a second.",
    hints: ["Change the speed to metres a second.", "At a steady speed, how big is the driving force?", "Power is force × speed."],
    mistakes: mistakesFor(power.value, [
      mistake(force.value * speed.value, "That uses the speed in kilometres an hour. Divide by 3.6 for metres a second.", 0),
      mistake(force.value * inMetresShown * mass.value, "The mass does not come into it: at a steady speed the driving force equals the resistance.", 1),
      mistake(force.value / inMetresShown, "Power is force times speed, not force divided by it.", 1),
    ]),
    keyWords: ["steady speed", "resistance", "bicycle"],
    scene: { groups: [], props: props("bicycle"), caption: `A cyclist at ${speed.value} km/h against ${force.value} N`, people: c.people },
  });
}

/* ---------- A cyclist's work over a ride ---------- */

function cyclistRide({ ctx, c, w }: Kit): Draft {
  const distance = quantity("distance", "length of the ride", between(ctx.rng, 5, 25), "km");
  const speed = quantity("speed", "speed", between(ctx.rng, 18, 30), "kmh", "distractor");
  const force = quantity("force", "total resistance", resistanceFor(speed.value, between(ctx.rng, 70, 95)) + between(ctx.rng, 0, 3), "N");
  const metres = quantity("metres", "length of the ride in metres", distance.value * 1000, "m", "between");
  const work = quantity("work", "work done against the resistance", (force.value * metres.value) / 1000, "kJ", "asked");
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, cycles ${given(distance)} along a flat road ${w.at}, at a ${key("steady speed")} of ${given(speed)}.`,
      para`The air and the tyres together push back with a total ${key("resistance")} of ${given(force)}, all the way.`,
    ],
    question: para`How much ${asked("work")} does the cyclist do against the resistance, in kilojoules?`,
    quantities: [distance, speed, force, metres, work],
    asked: work,
    equations: [
      equation("distance in m = distance in km × 1,000", ["metres", "distance"], (v) => v.metres - v.distance * 1000),
      equation("work = force × distance, in kJ", ["work", "force", "metres"], (v) => v.work * 1000 - v.force * v.metres),
    ],
    relations: relations("work = resistive force × distance (in m)", ["work = resistive force × distance (in km)", "Work in joules needs the distance in metres."], ["work = resistive force × speed", "Work is force times the distance moved, not the speed."]),
    steps: [
      worked("Work in joules needs the distance in metres. Multiply kilometres by 1000.", "1 km = 1000 m", `${num(distance.value)} × 1000`, metres.value, "m", "metres", [[`${num(distance.value)} ÷ 1000`, "A kilometre is a thousand metres, so multiply."]]),
      worked("At a steady speed the driving force equals the resistance, so the work is that force times the distance. Divide by 1000 for kilojoules.", "work = F × d", `${num(force.value)} × ${num(metres.value)} ÷ 1000`, work.value, "kJ", "work", [
        [`${num(force.value)} × ${num(metres.value)}`, "That is in joules. Divide by 1000 for kilojoules."],
        [`${num(force.value)} ÷ ${num(metres.value)} × 1000`, "Work is force times distance, not divided."],
      ]),
    ],
    idea: "Work is the force times the distance moved along it, so the resistance times the length of the ride in metres gives joules.",
    hints: ["Which distance does the work use, in metres or kilometres?", "At a steady speed, how big is the force the rider pushes with?", "Work = force × distance, then change joules to kilojoules."],
    mistakes: mistakesFor(work.value, [
      mistake(force.value * metres.value, "That is in joules. Divide by 1000 for kilojoules.", 1),
      mistake((force.value * distance.value) / 1000, "That uses the distance in kilometres. Change it to metres first.", 0),
      mistake((force.value * speed.value) / 1000, "That uses the speed. Work needs the distance moved.", 1),
    ]),
    keyWords: ["steady speed", "resistance", "cycles"],
    scene: { groups: [], props: props("bicycle"), caption: `A ${distance.value} km ride against ${force.value} N`, people: c.people },
  });
}

/* ---------- A car at steady speed: the resistive force ---------- */

function carForce({ ctx, c, w }: Kit): Draft {
  const massValue = onGrid(ctx.rng, 900, 1600, 50);
  const speedValue = onGrid(ctx.rng, 50, 120, 5);
  // The power is what a real car needs at that speed (to a tenth of a kilowatt), within a tenth either way for the car's shape.
  const powerValue = Math.round(((carResistance(massValue, speedValue / 3.6, onGrid(ctx.rng, 0.9, 1.1, 0.05)) * speedValue) / 3.6) / 100) / 10;
  const power = quantity("power", "power delivered to the wheels", powerValue, "kW");
  const speed = quantity("speed", "speed", speedValue, "kmh");
  const mass = quantity("mass", "mass of the car", massValue, "kg", "distractor");
  const inMetres = quantity("inMetres", "speed in metres a second", speed.value / 3.6, "ms", "between");
  const force = quantity("force", "resistive force", (power.value * 1000) / inMetres.value, "N", "asked");
  const inMetresShown = forReader(inMetres.value);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, test-drives a car ${w.at} along a straight, level road at a ${key("steady speed")} of ${given(speed)}. The car has a mass of ${given(mass)}.`,
      para`The engine delivers ${given(power)} to the wheels, and all of it goes into pushing against the air and the road.`,
    ],
    question: para`How large is the ${asked("resistive force")} on the car, in newtons?`,
    quantities: [power, speed, mass, inMetres, force],
    asked: force,
    equations: [
      equation("speed in m/s = speed in km/h ÷ 3.6", ["inMetres", "speed"], (v) => v.inMetres * 3.6 - v.speed),
      equation("power in W = force × speed in m/s", ["force", "power", "inMetres"], (v) => v.power * 1000 - v.force * v.inMetres),
    ],
    relations: relations("power = resistive force × speed, so force = power ÷ speed (in m/s)", ["force = power × speed", "Power is force times speed, so the force is the power divided by the speed."], ["force = power ÷ mass", "At a steady speed the resistance is found from power and speed. The mass does not come into it."]),
    steps: [
      worked("Change the speed to metres a second by dividing kilometres an hour by 3.6.", "1 km/h = 1 ÷ 3.6 m/s", `${num(speed.value)} ÷ 3.6`, inMetres.value, "ms", "inMetres", [[`${num(speed.value)} × 3.6`, "To go from kilometres an hour to metres a second, divide by 3.6."]]),
      worked("At a steady speed the engine's force just matches the resistance. Power = force × speed, so force = power ÷ speed, with the power in watts.", "F = P ÷ v", `${num(power.value)} × 1000 ÷ ${num(inMetresShown)}`, force.value, "N", "force", [
        [`${num(power.value)} ÷ ${num(inMetresShown)}`, "The power is in kilowatts; multiply by 1000 to get watts first."],
        [`${num(power.value)} × 1000 × ${num(inMetresShown)}`, "The force is power divided by speed, not multiplied."],
      ]),
    ],
    idea: "At a steady speed the force pushing the car forward equals the resistance, and power is that force times the speed, so the force is power over speed.",
    hints: ["Change the speed to metres a second and the power to watts.", "At a steady speed, how does the engine's force compare with the resistance?", "Power = force × speed."],
    mistakes: mistakesFor(force.value, [
      mistake(power.value / inMetresShown, "The power is in kilowatts; multiply by 1000 to get watts.", 1),
      mistake((power.value * 1000) / speed.value, "That uses the speed in kilometres an hour. Divide by 3.6 for metres a second.", 1),
      mistake(power.value * 1000 * inMetresShown, "That multiplies power by speed. The force is power divided by speed.", 1),
    ]),
    keyWords: ["steady speed", "engine", "level road"],
    scene: { groups: [], props: props("car"), caption: `A car at ${speed.value} km/h on ${power.value} kW`, people: c.people },
    diagram: {
      kind: "forces",
      body: "car",
      forces: [
        { direction: 0, size: force.value, label: "driving force" },
        { direction: 180, size: force.value, label: "resistance = ?", ref: "force" },
        { direction: 270, size: mass.value * G, label: "weight" },
        { direction: 90, size: mass.value * G, label: "normal force" },
      ],
      motion: { direction: 0, label: `${speed.value} km/h`, ref: "speed" },
    },
  });
}

/* ---------- A cyclist climbing a hill: the power that lifts ---------- */

function hillClimb({ ctx, c, w }: Kit): Draft {
  const g = gravity();
  const [massValue, heightValue, minutesValue, gradeValue] = drawUntil(
    () => [between(ctx.rng, 70, 110), between(ctx.rng, 40, 300), between(ctx.rng, 4, 30), onGrid(ctx.rng, 5, 12, 1)] as const,
    ([m, h, t, grade]) => {
      const watts = (m * g.value * h) / (t * 60);
      // A road that climbs 5 to 12 in every 100 metres along it, ridden at 6 to 25 km/h, is a hill a rider really takes on.
      const kilometres = Math.round(h / (grade / 100) / 100) / 10;
      const speed = kilometres / (t / 60);
      return watts >= 60 && watts <= 300 && speed >= 6 && speed <= 25;
    },
    [90, 120, 12, 8],
  );
  const mass = quantity("mass", "mass of the rider and bicycle", massValue, "kg");
  const height = quantity("height", "height climbed", heightValue, "m");
  const time = quantity("time", "time taken", minutesValue, "min");
  const road = quantity("road", "length of the road", Math.round(heightValue / (gradeValue / 100) / 100) / 10, "km", "distractor");
  const gain = quantity("gain", "height energy gained", (mass.value * g.value * height.value) / 1000, "kJ", "between");
  const power = quantity("power", "average power that lifts", (gain.value * 1000) / (time.value * 60), "W", "asked");
  const gainShown = forReader(gain.value);
  return finish({
    story: [
      para`${c.friend.run} cycles up a ${key("hill")} ${w.at}, climbing ${given(height)} in ${given(time)}. The road to the top is ${given(road)} long.`,
      para`The rider and bicycle together have a mass of ${given(mass)}. Gravity is ${given(g)}.`,
    ],
    question: para`Ignoring friction and the air, what ${asked("average power")} goes into raising the rider and bicycle, in watts?`,
    quantities: [mass, height, time, road, g, gain, power],
    asked: power,
    equations: [
      equation("height energy gained = m × g × h, in kJ", ["gain", "mass", "g", "height"], (v) => v.gain * 1000 - v.mass * v.g * v.height),
      equation("power × time = energy gained", ["power", "time", "gain"], (v) => v.power * v.time * 60 - v.gain * 1000),
    ],
    relations: relations("power = (m × g × h) ÷ time, with the time in seconds", ["power = (m × g × h) ÷ time, with the time in minutes", "Power in watts needs the time in seconds, not minutes."], ["power = (m × g × road length) ÷ time", "The energy gained depends on the height climbed, not on the length of the road."]),
    steps: [
      worked("Climbing raises the rider and bicycle through the height, which gains mgh of height energy. Divide by 1000 for kilojoules.", "E = mgh", `${num(mass.value)} × ${num(g.value)} × ${num(height.value)} ÷ 1000`, gain.value, "kJ", "gain", [[`${num(mass.value)} × ${num(height.value)} ÷ 1000`, "That leaves out g."]]),
      worked("Power is the energy gained each second. Change kilojoules to joules and minutes to seconds.", "P = E ÷ t", `${num(gainShown)} × 1000 ÷ (${num(time.value)} × 60)`, power.value, "W", "power", [
        [`${num(gainShown)} × 1000 ÷ ${num(time.value)}`, "The time is in minutes; multiply by 60 to get seconds."],
        [`${num(gainShown)} ÷ (${num(time.value)} × 60)`, "That is in kilowatts; to get watts, change the energy to joules first."],
      ]),
    ],
    idea: "The energy gained climbing is mgh, whatever the length of the road, and the average power is that energy divided by the time in seconds.",
    hints: ["What does the rider gain by climbing? Which height matters?", "How much height energy is that, in joules?", "Power is energy divided by time, with the time in seconds."],
    mistakes: mistakesFor(power.value, [
      mistake((gainShown * 1000) / time.value, "That divides by the time in minutes. Power in watts needs the time in seconds.", 1),
      mistake(gainShown / (time.value * 60), "That is in kilowatts. Multiply the energy by 1000 first to get watts.", 1),
      mistake((mass.value * g.value * road.value * 1000) / (time.value * 60), "That uses the length of the road. The energy gained depends on the height climbed.", 0),
    ]),
    keyWords: ["hill", "climbing", "cycles"],
    scene: { groups: [], props: props("bicycle"), caption: `A ${height.value} m climb in ${time.value} minutes`, people: c.people },
  });
}

const BUILDERS: Record<Frame, (kit: Kit) => Draft> = {
  lift: liftPower,
  crane: craneTime,
  payload: liftPayload,
  cyclist: cyclistPower,
  ride: cyclistRide,
  car: carForce,
  hill: hillClimb,
};

export const WORK_POWER: Generator = {
  id: "high.energy-power.work-power",
  level: "high",
  topic: TOPIC,
  title: "Work and power",
  frames: ["lift", "crane", "payload", "cyclist", "ride", "car", "hill"],
  frameWorlds: { lift: LIFT_WORLDS, crane: CRANE_WORLDS, payload: LIFT_WORLDS, cyclist: ROAD_WORLDS, ride: ROAD_WORLDS, car: ROAD_WORLDS, hill: ROAD_WORLDS },
  make: (ctx: MakeContext, frame: string) => BUILDERS[frame as Frame](kitFor(ctx)),
};
