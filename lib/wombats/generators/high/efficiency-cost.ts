import { asked, between, equation, given, key, mistake, para, quantity, relations } from "../../author";
import { SCHOOL_SPECIFIC_HEAT } from "../../data/materials";
import { forReader } from "../../tidy";
import type { Draft, Generator, MakeContext, Mistake, PropKind, Quantity } from "../../types";
import type { WorldId } from "../../worlds";
import { finish, kitFor, majorUnit, props, worked, type Kit } from "./energy-kit";
import { sensibleMistakes } from "../middle/sensible-mistakes";
import { mistakesFor, num, onGrid } from "./mechanics-kit";

/*
 * Efficiency and the cost of energy: a kettle, a wind turbine and a solar
 * panel, each turning one kind of energy into another with something lost on
 * the way, and electricity priced by the kilowatt-hour. A kilowatt-hour is
 * 3.6 megajoules, which is where the conversions between joules and bills
 * come in.
 */

const TOPIC = "energy-power";

type Frame = "kettle" | "bill" | "turbine" | "income" | "solar" | "area" | "megajoules";

const KETTLE_WORLDS: WorldId[] = ["kitchen", "bakery", "school", "hospital", "laboratory", "garage", "farm", "music-hall"];

const WIND_WORLDS: WorldId[] = ["farm", "harbour", "school", "construction", "laboratory"];

const SOLAR_WORLDS: WorldId[] = ["farm", "school", "hospital", "construction", "garage", "market", "laboratory"];

const WATER_HEAT = SCHOOL_SPECIFIC_HEAT.water;

/** A price per kilowatt-hour on a ten-cent-ish grid, in the money the story counts in. */
const priceFor = (ctx: MakeContext) => quantity("price", "price of one kilowatt-hour", onGrid(ctx.rng, 0.1, 0.4, 0.02), majorUnit(ctx));

/** The coin a story's money is counted in: answers are written in cents or pence, as the other money problems do. */
const coinUnit = (ctx: MakeContext): "cent" | "penny" => (ctx.currency === "pound" ? "penny" : "cent");

/** A money answer, in whole cents or pence as the player types it, marked within a hundredth. */
const moneyAnswer = (cost: Quantity): Draft["answer"] => ({ kind: "number", value: cost.value, unit: cost.unit, form: "money", tolerance: { kind: "relative", share: 0.01 }, units: [cost.unit] });

const finishMoney = (parts: Omit<Draft, "answer">, cost: Quantity): Draft => ({ ...parts, answer: moneyAnswer(cost) });

/** Slips worth showing for a money answer: not within a few percent of it, and still a sensible number of cents. */
const moneySlips = (answer: number, dollars: Mistake[]): Mistake[] =>
  sensibleMistakes(
    answer,
    dollars.map((m) => ({ ...m, value: m.value * 100 })).filter((m) => Math.abs(m.value - answer) > 0.03 * Math.abs(answer)),
    0,
  );

function drawUntil<T>(make: () => T, fits: (t: T) => boolean, fallback: T): T {
  for (let tries = 0; tries < 200; tries++) {
    const candidate = make();
    if (fits(candidate)) return candidate;
  }
  return fallback;
}

/* ---------- A kettle's efficiency from the time it takes ---------- */

function kettleEfficiency({ ctx, c, w }: Kit): Draft {
  const spec = quantity("spec", "specific heat capacity of water", WATER_HEAT, "JkgK");
  const [waterValue, startValue, powerValue, timeValue] = drawUntil(
    () => {
      const water = onGrid(ctx.rng, 0.5, 1.7, 0.1);
      const start = between(ctx.rng, 10, 25);
      const power = onGrid(ctx.rng, 1.8, 3, 0.2);
      const target = between(ctx.rng, 78, 94);
      const seconds = Math.round((water * WATER_HEAT * (100 - start)) / (power * 1000 * (target / 100)));
      return [water, start, power, seconds] as const;
    },
    ([water, start, power, seconds]) => {
      const share = (water * WATER_HEAT * (100 - start)) / (power * 1000 * seconds);
      return seconds >= 60 && seconds <= 300 && share >= 0.7 && share <= 0.96;
    },
    [1, 18, 2.2, 200],
  );
  const water = quantity("water", "mass of the water", waterValue, "kg");
  const start = quantity("start", "starting temperature", startValue, "degC");
  const boil = quantity("boil", "boiling point", 100, "degC");
  const power = quantity("power", "power rating of the element", powerValue, "kW");
  const time = quantity("time", "time to boil", timeValue, "s");
  const cord = quantity("cord", "length of the cord", onGrid(ctx.rng, 0.8, 1.6, 0.1), "m", "distractor");
  const useful = quantity("useful", "heat the water gains", (water.value * spec.value * (boil.value - start.value)) / 1000, "kJ", "between");
  const input = quantity("input", "electrical energy used", power.value * time.value, "kJ", "between");
  const efficiency = quantity("efficiency", "efficiency", (useful.value / input.value) * 100, "percent", "asked");
  const usefulShown = forReader(useful.value);
  const inputShown = forReader(input.value);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, fills an electric ${key("kettle")} ${w.at} with ${given(water)} of water at ${given(start)}. The kettle's cord is ${given(cord)} long.`,
      para`The element is rated at ${given(power)}, and it takes ${given(time)} to bring the water to its ${key("boiling point")} of ${given(boil)}. The specific heat capacity of water is ${given(spec)}.`,
    ],
    question: para`What is the ${asked("efficiency")} of the kettle, as a percentage?`,
    quantities: [water, start, boil, power, time, cord, spec, useful, input, efficiency],
    asked: efficiency,
    equations: [
      equation("heat gained = m × c × temperature rise, in kJ", ["useful", "water", "spec", "boil", "start"], (v) => v.useful * 1000 - v.water * v.spec * (v.boil - v.start)),
      equation("energy used = power × time", ["input", "power", "time"], (v) => v.input - v.power * v.time),
      equation("efficiency = heat gained ÷ energy used × 100", ["efficiency", "useful", "input"], (v) => v.efficiency * v.input - 100 * v.useful),
    ],
    relations: relations("efficiency = (m × c × temperature rise) ÷ (power × time) × 100", ["efficiency = (power × time) ÷ (m × c × temperature rise) × 100", "Efficiency is the useful energy out over the energy put in, so it cannot be more than 100%."], ["efficiency = (m × c × boiling point) ÷ (power × time) × 100", "The water only has to be warmed from where it started, so use the temperature rise."]),
    steps: [
      worked("The water gains heat mcΔT, where the temperature rise is from the start to the boiling point. Divide by 1000 for kilojoules.", "Q = m c ΔT", `${num(water.value)} × ${num(spec.value)} × (${num(boil.value)} − ${num(start.value)}) ÷ 1000`, useful.value, "kJ", "useful", [
        [`${num(water.value)} × ${num(spec.value)} × ${num(boil.value)} ÷ 1000`, "That uses the boiling point as the temperature rise, but the water started warm."],
        [`${num(water.value)} × ${num(spec.value)} × (${num(boil.value)} − ${num(start.value)})`, "That is in joules. Divide by 1000 for kilojoules."],
      ]),
      worked("The element uses its power every second it is on. Kilowatts times seconds gives kilojoules.", "E = P × t", `${num(power.value)} × ${num(time.value)}`, input.value, "kJ", "input", [[`${num(power.value)} ÷ ${num(time.value)}`, "Energy is power times time, not divided."]]),
      worked("Efficiency is the useful energy out as a share of the energy put in.", "efficiency = useful ÷ input × 100", `${num(usefulShown)} ÷ ${num(inputShown)} × 100`, efficiency.value, "percent", "efficiency", [
        [`${num(inputShown)} ÷ ${num(usefulShown)} × 100`, "That is upside down; efficiency can never be more than 100%."],
        [`${num(usefulShown)} ÷ ${num(inputShown)}`, "That is the efficiency as a fraction. Multiply by 100 for a percentage."],
      ]),
    ],
    idea: "Efficiency compares the energy that does the job, here the heat in the water, with all the energy put in, here what the element uses.",
    hints: ["How much heat does the water actually gain?", "How much electrical energy does the element use in that time?", "Efficiency is useful energy out over energy in, as a percentage."],
    mistakes: mistakesFor(efficiency.value, [
      mistake(useful.value / input.value, "That is the efficiency as a fraction. Multiply by 100 for a percentage.", 2),
      mistake((input.value / useful.value) * 100, "That divides the wrong way round; efficiency can never be more than 100%.", 2),
      mistake(((water.value * spec.value * boil.value) / 1000 / input.value) * 100, "That uses the boiling point as the temperature rise, but the water started warm.", 0),
    ]),
    keyWords: ["kettle", "boiling point", "element"],
    scene: { groups: [], props: props("kettle"), caption: `A ${power.value} kW kettle boiling ${water.value} kg of water`, people: c.people },
  });
}

/* ---------- A kettle's electricity bill ---------- */

function kettleBill({ ctx, c, w }: Kit): Draft {
  const spec = quantity("spec", "specific heat capacity of water", WATER_HEAT, "JkgK");
  const water = quantity("water", "mass of the water", onGrid(ctx.rng, 0.5, 1.5, 0.1), "kg");
  const start = quantity("start", "starting temperature", between(ctx.rng, 10, 25), "degC");
  const boil = quantity("boil", "boiling point", 100, "degC");
  const rated = quantity("rated", "power rating of the element", onGrid(ctx.rng, 2, 3, 0.2), "kW", "distractor");
  const efficiency = quantity("efficiency", "efficiency of the kettle", onGrid(ctx.rng, 80, 95, 5), "percent");
  const boils = quantity("boils", "times it is boiled each day", between(ctx.rng, 3, 10), "none");
  const days = quantity("days", "days", ctx.rng.pick([7, 14, 28, 30]), "day");
  const price = priceFor(ctx);
  const useful = quantity("useful", "heat the water gains each time", (water.value * spec.value * (boil.value - start.value)) / 1000, "kJ", "between");
  const energy = quantity("energy", "electrical energy used", ((useful.value / (efficiency.value / 100)) * boils.value * days.value) / 3600, "kWh", "between");
  const cost = quantity("cost", "cost of the electricity", energy.value * price.value * 100, coinUnit(ctx), "asked");
  const usefulShown = forReader(useful.value);
  const energyShown = forReader((usefulShown / (efficiency.value / 100)) * boils.value * days.value / 3600);
  return finishMoney(
    {
      story: [
        para`${c.local.name}, ${c.local.role}, keeps an electric ${key("kettle")} ${w.at}, rated at ${given(rated)}. Each time it is used it heats ${given(water)} of water from ${given(start)} to its boiling point of ${given(boil)}. The specific heat capacity of water is ${given(spec)}.`,
        para`The kettle is ${given(efficiency)} efficient, which means that share of the electricity it uses ends up in the water. It is boiled ${given(boils)} times a day, for ${given(days)}, and electricity costs ${given(price)} for each ${key("kilowatt-hour")}.`,
      ],
      question: para`What is the ${asked("cost")} of the electricity the kettle uses over that time?`,
      quantities: [water, start, boil, rated, efficiency, boils, days, price, spec, useful, energy, cost],
      asked: cost,
      equations: [
        equation("heat gained each time = m × c × temperature rise, in kJ", ["useful", "water", "spec", "boil", "start"], (v) => v.useful * 1000 - v.water * v.spec * (v.boil - v.start)),
        equation("electrical energy × 3,600 × efficiency = heat gained × boils × days", ["energy", "efficiency", "useful", "boils", "days"], (v) => v.energy * 3600 * (v.efficiency / 100) - v.useful * v.boils * v.days),
        equation("cost = energy × price", ["cost", "energy", "price"], (v) => v.cost - v.energy * v.price * 100),
      ],
      relations: relations("cost = (heat gained ÷ efficiency × boils × days, in kWh) × price", ["cost = (heat gained × boils × days, in kWh) × price", "The kettle uses more electricity than the water gains, because some is wasted. Divide by the efficiency."], ["cost = (heat gained × efficiency × boils × days, in kWh) × price", "A kettle that is 90% efficient uses more electricity than the water gains, so divide by the efficiency, not multiply."]),
      steps: [
        worked("Each boiling heats the water by the rise from its start to the boiling point. Divide by 1000 for kilojoules.", "Q = m c ΔT", `${num(water.value)} × ${num(spec.value)} × (${num(boil.value)} − ${num(start.value)}) ÷ 1000`, useful.value, "kJ", "useful", [[`${num(water.value)} × ${num(spec.value)} × ${num(boil.value)} ÷ 1000`, "That uses the boiling point as the temperature rise, but the water started warm."]]),
        worked("Some of the electricity is wasted, so the kettle uses more than the water gains: divide by the efficiency. Count every boiling. One kilowatt-hour is 3600 kilojoules.", "energy = Q ÷ efficiency × boils × days ÷ 3600", `${num(usefulShown)} ÷ (${num(efficiency.value)} ÷ 100) × ${num(boils.value)} × ${num(days.value)} ÷ 3600`, energy.value, "kWh", "energy", [
          [`${num(usefulShown)} × (${num(efficiency.value)} ÷ 100) × ${num(boils.value)} × ${num(days.value)} ÷ 3600`, "The kettle uses more electricity than the water gains, so divide by the efficiency."],
          [`${num(usefulShown)} ÷ (${num(efficiency.value)} ÷ 100) × ${num(boils.value)} × ${num(days.value)} ÷ 3.6`, "A kilowatt-hour is 3600 kilojoules, not 3.6."],
        ]),
        worked("Each kilowatt-hour costs the stated price, so multiply.", "cost = energy × price", `${num(energyShown)} × ${num(price.value)}`, energyShown * price.value, price.unit, "cost", [[`${num(energyShown)} ÷ ${num(price.value)}`, "More energy costs more, so multiply by the price."]]),
      ],
      idea: "The water gains a fixed amount of heat each time, the kettle draws more than that because of its efficiency, and a kilowatt-hour is 3600 kilojoules, priced per unit.",
      hints: ["How much heat does the water gain each time?", "How much electricity does the kettle really use for that, once the waste is counted, over all the boilings, in kilowatt-hours?", "Each kilowatt-hour costs the stated price."],
      mistakes: moneySlips(cost.value, [
        mistake((usefulShown * boils.value * days.value * price.value) / 3600, "That counts only the heat in the water. The kettle also wastes some, so it uses more electricity.", 1),
        mistake(((usefulShown / (efficiency.value / 100)) * boils.value * days.value / 3.6) * price.value, "That divides by 3.6 where 3600 is needed: a kilowatt-hour is 3600 kilojoules.", 1),
        mistake(((usefulShown * (efficiency.value / 100) * boils.value * days.value) / 3600) * price.value, "That multiplies by the efficiency. The kettle uses more electricity than the water gains, so divide.", 1),
        mistake(((usefulShown / (efficiency.value / 100)) * boils.value) / 3600 * price.value, "That is the cost for one day only. The question covers every day.", 1),
      ]),
      keyWords: ["kettle", "efficient", "kilowatt-hour"],
      scene: { groups: [], props: props("kettle"), caption: `A kettle boiled ${boils.value} times a day for ${days.value} days`, people: c.people },
    },
    cost,
  );
}

/* ---------- A wind turbine's energy and income ---------- */

function windTurbine({ ctx, c, w }: Kit, income: boolean): Draft {
  const rotor = quantity("rotor", "width of the rotor", onGrid(ctx.rng, 50, 110, 5), "m", "distractor");
  // The wind's power through a rotor is ½ × air density (1.2 kg/m³) × swept area × speed³, here for a breeze of 6 to 11 m/s: a 110 m rotor in a fresh wind carries several megawatts.
  const sweptArea = Math.PI * (rotor.value / 2) ** 2;
  const breeze = between(ctx.rng, 6, 11);
  const wind = quantity("wind", "power the wind carries through the rotor", Math.max(100, Math.round((0.6 * sweptArea * breeze ** 3) / 100000) * 100), "kW");
  const efficiency = quantity("efficiency", "share turned into electricity", between(ctx.rng, 30, 45), "percent");
  const hours = quantity("hours", "length of the breeze", between(ctx.rng, 4, 20), "h");
  const price = priceFor(ctx);
  const output = quantity("output", "electrical power", (wind.value * efficiency.value) / 100, "kW", "between");
  const energy = quantity("energy", "electrical energy produced", output.value * hours.value, "kWh", income ? "between" : "asked");
  const earned = quantity("earned", "money earned", energy.value * price.value * 100, coinUnit(ctx), "asked");
  const outputShown = forReader(output.value);
  const energyShown = forReader(outputShown * hours.value);
  const answer = income ? earned : energy;
  const steps = [
    worked("Only the efficiency's share of the wind's power becomes electricity.", "output = wind power × efficiency", `${num(wind.value)} × ${num(efficiency.value)} ÷ 100`, output.value, "kW", "output", [
      [`${num(wind.value)} × ${num(efficiency.value)}`, "The efficiency is a percentage; divide by 100."],
      [`${num(wind.value)} ÷ (${num(efficiency.value)} ÷ 100)`, "The turbine cannot make more than the wind brings, so multiply by the share."],
    ]),
    worked("Energy is power times time. Kilowatts times hours gives kilowatt-hours.", "E = P × t", `${num(outputShown)} × ${num(hours.value)}`, energy.value, "kWh", "energy", [[`${num(outputShown)} ÷ ${num(hours.value)}`, "Energy is power times time, not divided."]]),
    ...(income ? [worked("Each kilowatt-hour sells for the stated price, so multiply.", "money = energy × price", `${num(energyShown)} × ${num(price.value)}`, energyShown * price.value, price.unit, "earned", [[`${num(energyShown)} ÷ ${num(price.value)}`, "More energy earns more, so multiply by the price."]])] : []),
  ];
  const slips = income
    ? moneySlips(earned.value, [
        mistake(energyShown * price.value * 100, "That leaves out the division by 100 when the efficiency is turned into a share.", 0),
        mistake((wind.value / (efficiency.value / 100)) * hours.value * price.value, "That divides by the efficiency. The output is a share of the wind's power, so multiply.", 0),
        mistake(wind.value * hours.value * price.value, "That ignores the efficiency: the turbine turns only a share of the wind's power into electricity.", 0),
      ])
    : mistakesFor(energy.value, [
        mistake(energyShown * 100, "That leaves out the division by 100 when the efficiency is turned into a share.", 0),
        mistake((wind.value / (efficiency.value / 100)) * hours.value, "That divides by the efficiency. The output is a share of the wind's power, so multiply.", 0),
        mistake(outputShown, "That is the power in kilowatts. Energy also needs the time.", 1),
        mistake(wind.value * hours.value, "That ignores the efficiency: the turbine turns only a share of the wind's power into electricity.", 0),
      ]);
  const parts: Omit<Draft, "answer"> = {
    story: [
      para`${c.local.name}, ${c.local.role}, looks after a ${key("wind turbine")} ${w.at} with a rotor ${given(rotor)} across. In a steady breeze the wind carries ${given(wind)} of power through the rotor, and the turbine turns ${given(efficiency)} of it into electricity.`,
      income ? para`The breeze blows for ${given(hours)}, and the electricity is sold at ${given(price)} for each ${key("kilowatt-hour")}.` : para`The breeze blows for ${given(hours)}.`,
    ],
    question: income ? para`How much ${asked("money")} does the turbine earn in that time?` : para`How much electrical ${asked("energy")} does the turbine produce in that time, in kilowatt-hours?`,
    quantities: income ? [rotor, wind, efficiency, hours, price, output, energy, earned] : [rotor, wind, efficiency, hours, output, energy],
    asked: answer,
    equations: [
      equation("output = wind power × efficiency", ["output", "wind", "efficiency"], (v) => v.output - (v.wind * v.efficiency) / 100),
      equation("energy = output × time", ["energy", "output", "hours"], (v) => v.energy - v.output * v.hours),
      ...(income ? [equation("money earned = energy × price", ["earned", "energy", "price"], (v: Record<string, number>) => v.earned - v.energy * v.price * 100)] : []),
    ],
    relations: relations(income ? "money = wind power × efficiency × time × price" : "energy = wind power × efficiency × time", [income ? "money = wind power × time × price" : "energy = wind power × time", "The turbine only turns the efficiency's share of the wind's power into electricity."], [income ? "money = wind power ÷ efficiency × time × price" : "energy = wind power ÷ efficiency × time", "The electricity is a share of what the wind brings, so multiply by the share rather than divide."]),
    steps,
    idea: "The turbine turns a share of the wind's power into electricity; power over time is energy in kilowatt-hours, which sells at its price.",
    hints: ["How much of the wind's power becomes electricity?", "Power times time gives the energy, in kilowatt-hours here.", income ? "Each kilowatt-hour sells at the stated price." : "Is the width of the rotor needed to find the energy?"],
    mistakes: slips,
    keyWords: ["wind turbine", "steady breeze", "kilowatt-hour"].filter((word) => income || word !== "kilowatt-hour"),
    scene: { groups: [], props: props("wind-turbine"), caption: `A wind turbine turning ${efficiency.value}% of ${wind.value} kW`, people: c.people },
  };
  return income ? finishMoney(parts, earned) : finish(parts);
}

/* ---------- Solar panels: energy, and the area needed ---------- */

function solarEnergy({ ctx, c, w }: Kit): Draft {
  const area = quantity("area", "area of the panels", onGrid(ctx.rng, 8, 40, 2), "m2");
  const sun = quantity("sun", "sunlight on each square metre", onGrid(ctx.rng, 500, 900, 50), "Wm2");
  const efficiency = quantity("efficiency", "share turned into electricity", between(ctx.rng, 15, 22), "percent");
  const hours = quantity("hours", "hours of sunshine", between(ctx.rng, 4, 9), "h");
  const tilt = quantity("tilt", "tilt of the roof", between(ctx.rng, 25, 40), "deg", "distractor");
  const output = quantity("output", "electrical power", (area.value * sun.value * (efficiency.value / 100)) / 1000, "kW", "between");
  const energy = quantity("energy", "electrical energy produced", output.value * hours.value, "kWh", "asked");
  const outputShown = forReader(output.value);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, has fitted ${given(area)} of ${key("solar panels")} ${w.at}, on a roof tilted at ${given(tilt)}.`,
      para`In full sunshine each square metre receives ${given(sun)}, and the panels turn ${given(efficiency)} of it into electricity. The sun shines at that strength for ${given(hours)}.`,
    ],
    question: para`How much electrical ${asked("energy")} do the panels produce in that time, in kilowatt-hours?`,
    quantities: [area, sun, efficiency, hours, tilt, output, energy],
    asked: energy,
    equations: [
      equation("output = area × sunlight × efficiency, in kW", ["output", "area", "sun", "efficiency"], (v) => v.output * 1000 - v.area * v.sun * (v.efficiency / 100)),
      equation("energy = output × time", ["energy", "output", "hours"], (v) => v.energy - v.output * v.hours),
    ],
    relations: relations("energy = area × sunlight × efficiency × time", ["energy = area × sunlight × time", "The panels only turn the efficiency's share of the sunlight into electricity."], ["energy = area × sunlight × efficiency ÷ time", "Energy grows with time, so the time multiplies."]),
    steps: [
      worked("The sunlight falling on all the panels, times the efficiency, is the electrical power. Divide by 1000 for kilowatts.", "P = area × sunlight × efficiency", `${num(area.value)} × ${num(sun.value)} × ${num(efficiency.value)} ÷ 100 ÷ 1000`, output.value, "kW", "output", [
        [`${num(area.value)} × ${num(sun.value)} × ${num(efficiency.value)} ÷ 100`, "That is in watts. Divide by 1000 for kilowatts."],
        [`${num(area.value)} × ${num(sun.value)} ÷ 1000`, "That ignores the efficiency: only a share of the sunlight becomes electricity."],
      ]),
      worked("Energy is power times time. Kilowatts times hours gives kilowatt-hours.", "E = P × t", `${num(outputShown)} × ${num(hours.value)}`, energy.value, "kWh", "energy", [[`${num(outputShown)} ÷ ${num(hours.value)}`, "Energy is power times time, not divided."]]),
    ],
    idea: "Sunlight on the panels times the efficiency is the electrical power, and power times time is the energy.",
    hints: ["How much sunlight power falls on all the panels?", "How much of it becomes electricity?", "Power times time gives the energy, in kilowatt-hours here."],
    mistakes: mistakesFor(energy.value, [
      mistake(energy.value * 1000, "That leaves the power in watts, so the energy is in watt-hours. Divide by 1000 for kilowatt-hours.", 0),
      mistake((area.value * sun.value * hours.value) / 1000, "That ignores the efficiency: only a share of the sunlight becomes electricity.", 0),
      mistake(energy.value * 100, "That leaves out the division by 100 when the efficiency is turned into a share.", 0),
    ]),
    keyWords: ["solar panels", "full sunshine"],
    scene: { groups: [], props: props("solar-panel"), caption: `${area.value} m² of solar panels`, people: c.people },
  });
}

function solarArea({ ctx, c, w }: Kit): Draft {
  const [loadValue, sunValue, efficiencyValue] = drawUntil(
    () => [onGrid(ctx.rng, 0.5, 4, 0.25), onGrid(ctx.rng, 500, 900, 50), between(ctx.rng, 15, 22)] as const,
    ([load, sun, eff]) => {
      const area = (load * 1000) / (sun * (eff / 100));
      return area >= 4 && area <= 45;
    },
    [2, 700, 18],
  );
  const load = quantity("load", "power the pump needs", loadValue, "kW");
  const sun = quantity("sun", "sunlight on each square metre", sunValue, "Wm2");
  const efficiency = quantity("efficiency", "share turned into electricity", efficiencyValue, "percent");
  const hours = quantity("hours", "hours of sunshine", between(ctx.rng, 4, 9), "h", "distractor");
  const each = quantity("each", "electrical power from each square metre", sun.value * (efficiency.value / 100), "Wm2", "between");
  const area = quantity("area", "area of panels needed", (load.value * 1000) / each.value, "m2", "asked");
  const eachShown = forReader(each.value);
  return finish({
    story: [
      para`The water pump ${w.at} needs ${given(load)} of electrical power, and ${c.local.name}, ${c.local.role}, wants it to run straight from ${key("solar panels")}.`,
      para`In full sunshine each square metre receives ${given(sun)}, and the panels turn ${given(efficiency)} of it into electricity. The sun is at that strength for ${given(hours)} a day.`,
    ],
    question: para`What ${asked("area")} of panels is needed to run the pump in full sunshine, in square metres?`,
    quantities: [load, sun, efficiency, hours, each, area],
    asked: area,
    equations: [
      equation("power from each m² = sunlight × efficiency", ["each", "sun", "efficiency"], (v) => v.each - v.sun * (v.efficiency / 100)),
      equation("area × power from each m² = power needed, in W", ["area", "each", "load"], (v) => v.area * v.each - v.load * 1000),
    ],
    relations: relations("area = power needed ÷ (sunlight × efficiency)", ["area = power needed ÷ sunlight", "Only the efficiency's share of the sunlight becomes electricity, so each square metre gives less than the sunlight on it."], ["area = power needed × sunlight × efficiency", "A bigger area gives more power, so the area is the power needed divided by what each square metre gives."]),
    steps: [
      worked("Each square metre turns only the efficiency's share of its sunlight into electricity.", "power per m² = sunlight × efficiency", `${num(sun.value)} × ${num(efficiency.value)} ÷ 100`, each.value, "Wm2", "each", [[`${num(sun.value)} × ${num(efficiency.value)}`, "The efficiency is a percentage; divide by 100."]]),
      worked("The area is the power needed divided by the power from each square metre. Change kilowatts to watts first.", "area = power needed ÷ power per m²", `${num(load.value)} × 1000 ÷ ${num(eachShown)}`, area.value, "m2", "area", [
        [`${num(load.value)} ÷ ${num(eachShown)}`, "The power needed is in kilowatts; multiply by 1000 to get watts."],
        [`${num(load.value)} × 1000 × ${num(eachShown)}`, "The area is the power needed divided by the power per square metre, not multiplied."],
      ]),
    ],
    idea: "Each square metre gives sunlight times efficiency in watts; the area needed is the power the pump needs divided by that.",
    hints: ["How much electrical power does one square metre give?", "The pump's power is in kilowatts. Change it so the units match.", "Area = power needed ÷ power from each square metre."],
    mistakes: mistakesFor(area.value, [
      mistake((load.value * 1000) / sun.value, "That ignores the efficiency: each square metre gives less than the sunlight on it.", 1),
      mistake(load.value / eachShown, "The pump's power is in kilowatts; multiply by 1000 to get watts.", 1),
      mistake((load.value * 1000) / (sun.value * efficiency.value), "That leaves out the division by 100 when the efficiency is turned into a share.", 1),
    ]),
    keyWords: ["solar panels", "pump", "full sunshine"],
    scene: { groups: [], props: props("solar-panel"), caption: `Panels to run a ${load.value} kW pump`, people: c.people },
  });
}

/* ---------- Megajoules to kilowatt-hours to a bill ---------- */

const APPLIANCES: { name: string; prop: PropKind }[] = [
  { name: "kettle", prop: "kettle" },
  { name: "heater", prop: "radiator" },
];

function megajoulesBill({ ctx, c, w }: Kit): Draft {
  const device = ctx.rng.pick(APPLIANCES);
  const energy = quantity("energy", "electrical energy used", onGrid(ctx.rng, 4, 60, 2), "MJ");
  const time = quantity("time", "time switched on", between(ctx.rng, 2, 14), "h", "distractor");
  const price = priceFor(ctx);
  const kilowattHours = quantity("kwh", "energy in kilowatt-hours", energy.value / 3.6, "kWh", "between");
  const cost = quantity("cost", "cost of the electricity", kilowattHours.value * price.value * 100, coinUnit(ctx), "asked");
  const kwhShown = forReader(kilowattHours.value);
  return finishMoney(
    {
      story: [
        para`The ${key(device.name)} ${w.at} uses ${given(energy)} of electrical energy in a day, switched on and off for ${given(time)} in all. ${c.local.name}, ${c.local.role}, wants to know what that costs.`,
        para`Electricity is priced at ${given(price)} for each ${key("kilowatt-hour")}.`,
      ],
      question: para`What is the ${asked("cost")} of the electricity the ${device.name} uses in a day?`,
      quantities: [energy, time, price, kilowattHours, cost],
      asked: cost,
      equations: [
        equation("energy in kWh × 3.6 = energy in MJ", ["kwh", "energy"], (v) => v.kwh * 3.6 - v.energy),
        equation("cost = energy in kWh × price", ["cost", "kwh", "price"], (v) => v.cost - v.kwh * v.price * 100),
      ],
      relations: relations("cost = (energy in MJ ÷ 3.6) × price", ["cost = energy in MJ × price", "The price is for each kilowatt-hour, so the energy must be in kilowatt-hours first."], ["cost = (energy in MJ × 3.6) × price", "One kilowatt-hour is 3.6 megajoules, so megajoules are divided by 3.6 to give kilowatt-hours."]),
      steps: [
        worked("One kilowatt-hour is 1000 watts for 3600 seconds, which is 3.6 megajoules. Divide to change megajoules to kilowatt-hours.", "1 kWh = 3.6 MJ", `${num(energy.value)} ÷ 3.6`, kilowattHours.value, "kWh", "kwh", [
          [`${num(energy.value)} × 3.6`, "A kilowatt-hour is the bigger unit, so there are fewer of them: divide by 3.6."],
          [`${num(energy.value)} ÷ 3600`, "3600 is for kilojoules. A kilowatt-hour is 3.6 megajoules."],
        ]),
        worked("Each kilowatt-hour costs the stated price, so multiply.", "cost = energy × price", `${num(kwhShown)} × ${num(price.value)}`, kwhShown * price.value, price.unit, "cost", [
          [`${num(energy.value)} × ${num(price.value)}`, "The price is for a kilowatt-hour, not a megajoule."],
          [`${num(kwhShown)} ÷ ${num(price.value)}`, "More energy costs more, so multiply by the price."],
        ]),
      ],
      idea: "Bills count energy in kilowatt-hours; one kilowatt-hour is 3.6 megajoules, so convert first and then multiply by the price.",
      hints: ["What unit is the price given per?", "How many megajoules are in one kilowatt-hour?", "Is the time switched on needed to find the cost?"],
      mistakes: moneySlips(cost.value, [
        mistake(energy.value * price.value, "The price is for a kilowatt-hour, so change megajoules to kilowatt-hours first.", 0),
        mistake(energy.value * 3.6 * price.value, "To change megajoules to kilowatt-hours, divide by 3.6, not multiply.", 0),
        mistake((energy.value / 3600) * price.value, "That divides by 3600, which is for kilojoules. A kilowatt-hour is 3.6 megajoules.", 0),
      ]),
      keyWords: [device.name, "kilowatt-hour", "electrical energy"],
      scene: { groups: [], props: props(device.prop), caption: `A ${device.name} using ${energy.value} MJ a day`, people: c.people },
    },
    cost,
  );
}

const BUILDERS: Record<Frame, (kit: Kit) => Draft> = {
  kettle: kettleEfficiency,
  bill: kettleBill,
  turbine: (kit) => windTurbine(kit, false),
  income: (kit) => windTurbine(kit, true),
  solar: solarEnergy,
  area: solarArea,
  megajoules: megajoulesBill,
};

export const EFFICIENCY_COST: Generator = {
  id: "high.energy-power.efficiency-cost",
  level: "high",
  topic: TOPIC,
  title: "Efficiency and cost",
  frames: ["kettle", "bill", "turbine", "income", "solar", "area", "megajoules"],
  frameWorlds: { kettle: KETTLE_WORLDS, bill: KETTLE_WORLDS, turbine: WIND_WORLDS, income: WIND_WORLDS, solar: SOLAR_WORLDS, area: SOLAR_WORLDS, megajoules: KETTLE_WORLDS },
  make: (ctx, frame) => BUILDERS[frame as Frame](kitFor(ctx)),
};
