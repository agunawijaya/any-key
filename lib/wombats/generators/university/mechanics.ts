import { writtenPlaces } from "../../answer";
import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { GRAVITY } from "../../data/materials";
import { evaluate, shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, PropKind, Quantity, Step } from "../../types";
import type { UnitId } from "../../units";
import { WORLD_IDS, worldOf, type World, type WorldId } from "../../worlds";
import { sensibleMistakes } from "../middle/sensible-mistakes";
import { looksCarried } from "./printed-working";

/*
 * Mechanics beyond the school syllabus: a mass that oscillates (a spring, a
 * cord, a car on its springs, a small pendulum) and a body that falls
 * through air that pushes back in proportion to its speed. Both start from a
 * differential equation and are solved in closed form in the worked steps;
 * the oracles step the equation instead. A third problem lets the
 * oscillation die away through damping.
 */

const TOPIC = "mechanics";

/** How much of a step's printed arithmetic may disagree with its value before a problem is redrawn. */
const PRINTED_SLACK = 0.004;


/**
 * A number as a worked step prints it: two decimals, or three figures below
 * one. Only a value too small for plain digits goes in standard form, in
 * brackets so that it multiplies and divides as one number.
 */
function reads(n: number): string {
  if (n === 0 || Math.abs(n) >= 1e-4) return shown(forReader(n));
  const exponent = Math.floor(Math.log10(Math.abs(n)));
  const mantissa = Number((n / 10 ** exponent).toPrecision(3));
  return `(${mantissa} × 10^${exponent})`;
}

const ANSWER_WITHIN_ONE_PERCENT = { kind: "relative", share: 0.01 } as const;

/** The book shows at most this many slips for one problem. */
const MOST_MISTAKES = 4;

/**
 * Whether a slip's value can be typed in the answer's decimals and still be
 * the number it is: 0.000196 written to two places is "0.00", which says
 * nothing about the slip.
 */
function readsAsItself(answer: number, value: number): boolean {
  const places = writtenPlaces({ kind: "number", value: answer, unit: "none", form: "decimal", tolerance: ANSWER_WITHIN_ONE_PERCENT, units: [] }) ?? 3;
  const typed = Number(value.toFixed(places));
  return typed !== 0 && Math.abs(typed - value) <= 0.01 * Math.abs(value);
}

/** Mistakes a student could type, minus any that land within the answer's tolerance, the first few in order. */
function plausibleSlips(answer: number, list: Mistake[]): Mistake[] {
  const clear = list.filter((m) => Number.isFinite(m.value) && readsAsItself(answer, m.value) && Math.abs(m.value - answer) > 0.03 * Math.max(1, Math.abs(answer)));
  // Two slips that would both count as right for the same typed number cannot be told apart, so the later one goes.
  const apart = clear.filter((m, i) => clear.findIndex((o) => Math.abs(o.value - m.value) <= 0.015 * Math.max(Math.abs(o.value), Math.abs(m.value))) === i);
  return sensibleMistakes(answer, apart).slice(0, MOST_MISTAKES);
}

/** True when every step's printed arithmetic comes to its value, to the slack the checker allows. */
const printedSumsHold = (steps: Step[]) => steps.every((s) => Math.abs(evaluate(s.work) - s.value) <= PRINTED_SLACK * Math.max(1, Math.abs(s.value)));

/** The fewest slips a problem may show once the implausible ones are dropped, so the diagnosis has something to say. */
const LEAST_MISTAKES = 3;

/** Draws until the worked arithmetic, as printed with rounded numbers, still agrees with the true values and enough slips survive. */
function drawUntilSound(build: () => Draft): Draft {
  // The working as printed must also land well inside the answer's 1%, so a student who copies it is marked right.
  const landsOnAnswer = (draft: Draft) => {
    const last = draft.steps[draft.steps.length - 1];
    return Math.abs(evaluate(last.work) - draft.asked.value) <= 0.006 * Math.abs(draft.asked.value);
  };
  const sound = (draft: Draft) => printedSumsHold(draft.steps) && landsOnAnswer(draft) && draft.mistakes.length >= LEAST_MISTAKES && !looksCarried(draft.steps);
  let draft = build();
  for (let attempt = 0; attempt < 40 && !sound(draft); attempt++) draft = build();
  return draft;
}

const withoutSpaceStation = WORLD_IDS.filter((id) => id !== "space-station");

const floatBetween = (ctx: MakeContext, lo: number, hi: number) => lo + (hi - lo) * ctx.rng.float();

/* ---------- Oscillation ---------- */

type OscillationFrame = "spring" | "bungee" | "car" | "pendulum";

type OscillationAsk = "period" | "frequency" | "greatest-speed" | "position" | "speed";

type Rig = {
  prop: PropKind;
  /** What moves, as the question names it. */
  subject: string;
  /** The motion, as a noun: "the bobbing". */
  motion: string;
  /** Centimetres pulled aside; a pendulum's range follows from its length instead. */
  amplitude?: [number, number];
};

const RIGS: Record<OscillationFrame, Rig> = {
  spring: { prop: "spring-mass", subject: "the block", motion: "bobbing", amplitude: [4, 20] },
  bungee: { prop: "spring-mass", subject: "the toy", motion: "bouncing", amplitude: [3, 12] },
  car: { prop: "car", subject: "the car's body", motion: "bouncing", amplitude: [3, 9] },
  pendulum: { prop: "pendulum", subject: "the bob", motion: "swing" },
};

/** The worlds a car on a test rig suits: places where a car would be. */
const CAR_WORLDS: WorldId[] = ["garage", "farm", "construction", "market", "harbour", "football", "hospital"];

type Oscillation = {
  model: "spring" | "pendulum";
  stiffness: number;
  mass: number;
  length: number;
  g: number;
  /** Centimetres. */
  amplitude: number;
  time: number;
  omega: number;
};

type SpringRange = { masses: number[]; stiffness: [number, number, number]; omega: [number, number]; tidy: number[] };

const SPRING_RANGES: Record<"spring" | "bungee" | "car", SpringRange> = {
  spring: { masses: [0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.5, 2], stiffness: [10, 200, 5], omega: [3, 16], tidy: [4, 5, 6, 8, 10, 12] },
  bungee: { masses: [0.05, 0.08, 0.1, 0.15, 0.2, 0.25, 0.3], stiffness: [4, 40, 1], omega: [4, 16], tidy: [5, 6, 8, 10, 12] },
  car: { masses: [800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1800], stiffness: [30000, 110000, 2500], omega: [5.5, 9.5], tidy: [6, 7, 8, 9] },
};

/** A mass and a stiffness: half the time chosen so that ω comes out whole, so the arithmetic is kind. */
function drawSpring(ctx: MakeContext, frame: "spring" | "bungee" | "car"): Pick<Oscillation, "mass" | "stiffness" | "omega"> {
  const range = SPRING_RANGES[frame];
  const [low, high, grain] = range.stiffness;
  for (;;) {
    const mass = ctx.rng.pick(range.masses);
    const stiffness = ctx.rng.float() < 0.4 ? mass * ctx.rng.pick(range.tidy) ** 2 : between(ctx.rng, low / grain, high / grain) * grain;
    const omega = Math.sqrt(stiffness / mass);
    const whole = Math.abs(stiffness - Math.round(stiffness * 100) / 100) < 1e-9;
    if (whole && stiffness >= low && stiffness <= high && omega >= range.omega[0] && omega <= range.omega[1]) return { mass, stiffness, omega };
  }
}

const PENDULUM_LENGTHS = [0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5];

function drawPendulum(ctx: MakeContext): Pick<Oscillation, "length" | "g" | "omega"> {
  const length = ctx.rng.pick(PENDULUM_LENGTHS);
  const g = GRAVITY;
  return { length, g, omega: Math.sqrt(g / length) };
}

/** A time at which the cosine (or sine) is neither near zero nor near one, so printed rounding cannot spoil the answer. */
function drawTime(ctx: MakeContext, omega: number, use: "cos" | "sin"): number {
  for (let tries = 0; tries < 200; tries++) {
    const time = between(ctx.rng, 2, 30) / 10;
    const share = Math.abs(use === "cos" ? Math.cos(omega * time) : Math.sin(omega * time));
    if (share >= 0.5 && share <= 0.95) return time;
  }
  return 1;
}

function drawOscillation(ctx: MakeContext, frame: OscillationFrame, ask: OscillationAsk): Oscillation {
  const rig = RIGS[frame];
  const empty = { stiffness: 0, mass: 0, length: 0, g: 0 };
  const physics = frame === "pendulum" ? { ...empty, model: "pendulum" as const, ...drawPendulum(ctx) } : { ...empty, model: "spring" as const, ...drawSpring(ctx, frame) };
  const [low, high] = rig.amplitude ?? [Math.max(3, Math.round(4 * physics.length)), Math.round(12 * physics.length)];
  const amplitude = between(ctx.rng, low, high);
  const time = ask === "position" ? drawTime(ctx, physics.omega, "cos") : ask === "speed" ? drawTime(ctx, physics.omega, "sin") : 0;
  return { ...physics, amplitude, time };
}

/** The one true fact each rig's story states without needing it. */
function rigExtra(ctx: MakeContext, frame: OscillationFrame): Quantity {
  switch (frame) {
    case "spring":
      return quantity("extra", "length of the relaxed spring", between(ctx.rng, 20, 50), "cm", "distractor");
    case "bungee":
      return quantity("extra", "height of the toy", between(ctx.rng, 8, 20), "cm", "distractor");
    case "car":
      return quantity("extra", "length of the car", between(ctx.rng, 38, 48) / 10, "m", "distractor");
    case "pendulum":
      return quantity("extra", "mass of the bob", between(ctx.rng, 2, 10) / 10, "kg", "distractor");
  }
}

type OscillationKit = { ctx: MakeContext; c: Cast; w: World; frame: OscillationFrame; rig: Rig; ask: OscillationAsk; o: Oscillation };

type OscillationQuantities = {
  quantities: Quantity[];
  answer: Quantity;
  omega: Quantity;
  amplitude: Quantity;
  extra: Quantity;
  stiffness?: Quantity;
  mass?: Quantity;
  length?: Quantity;
  g?: Quantity;
  time?: Quantity;
  inMetres?: Quantity;
  phase?: Quantity;
};

function oscillationQuantities(kit: OscillationKit): OscillationQuantities {
  const { o, ask, ctx, frame } = kit;
  const amplitude = quantity("amplitude", "distance it is pulled", o.amplitude, "cm");
  const extra = rigExtra(ctx, frame);
  const omega = quantity("omega", "angular frequency ω", o.omega, "pers", "between");
  const physics =
    o.model === "pendulum"
      ? { length: quantity("length", "length of the string", o.length, "m"), g: quantity("g", "pull of gravity g", o.g, "ms2") }
      : { stiffness: quantity("stiffness", "stiffness of the spring", o.stiffness, "Nm"), mass: quantity("mass", "mass", o.mass, "kg") };
  const stated = [...(o.model === "pendulum" ? [physics.length!, physics.g!] : [physics.stiffness!, physics.mass!]), amplitude, extra];
  const base = { ...physics, omega, amplitude, extra };
  const inMetres = quantity("inMetres", "distance pulled, in metres", o.amplitude / 100, "m", "between");
  const phase = quantity("phase", "the angle ωt, in radians", o.omega * o.time, "none", "between");
  const time = quantity("time", "time after letting go", o.time, "s");
  switch (ask) {
    case "period": {
      const answer = quantity("period", "period", (2 * Math.PI) / o.omega, "s", "asked");
      return { ...base, answer, quantities: [...stated, omega, answer] };
    }
    case "frequency": {
      const answer = quantity("frequency", "frequency", o.omega / (2 * Math.PI), "Hz", "asked");
      return { ...base, answer, quantities: [...stated, omega, answer] };
    }
    case "greatest-speed": {
      const answer = quantity("topspeed", "greatest speed", (o.amplitude / 100) * o.omega, "ms", "asked");
      return { ...base, inMetres, answer, quantities: [...stated, omega, inMetres, answer] };
    }
    case "position": {
      const answer = quantity("position", "position at that time", o.amplitude * Math.cos(o.omega * o.time), "cm", "asked", true);
      return { ...base, time, phase, answer, quantities: [...stated, time, omega, phase, answer] };
    }
    case "speed": {
      const answer = quantity("speed", "speed at that time", (o.amplitude / 100) * o.omega * Math.abs(Math.sin(o.omega * o.time)), "ms", "asked");
      return { ...base, time, phase, inMetres, answer, quantities: [...stated, time, omega, phase, inMetres, answer] };
    }
  }
}

function oscillationEquations(kit: OscillationKit) {
  const { ask, o } = kit;
  const frequencyOfSwing =
    o.model === "pendulum"
      ? equation("ω² × length = g", ["omega", "length", "g"], (v) => v.omega ** 2 * v.length - v.g)
      : equation("ω² × mass = stiffness", ["omega", "mass", "stiffness"], (v) => v.omega ** 2 * v.mass - v.stiffness);
  const toMetres = equation("metres = centimetres ÷ 100", ["inMetres", "amplitude"], (v) => v.inMetres * 100 - v.amplitude);
  const phase = equation("angle = ω × time", ["phase", "omega", "time"], (v) => v.phase - v.omega * v.time);
  switch (ask) {
    case "period":
      return [frequencyOfSwing, equation("period × ω = 2π", ["period", "omega"], (v) => v.period * v.omega - 2 * Math.PI)];
    case "frequency":
      return [frequencyOfSwing, equation("frequency × 2π = ω", ["frequency", "omega"], (v) => v.frequency * 2 * Math.PI - v.omega)];
    case "greatest-speed":
      return [frequencyOfSwing, toMetres, equation("greatest speed = amplitude × ω", ["topspeed", "inMetres", "omega"], (v) => v.topspeed - v.inMetres * v.omega)];
    case "position":
      return [frequencyOfSwing, phase, equation("position = amplitude × cos(ωt)", ["position", "amplitude", "phase"], (v) => v.position - v.amplitude * Math.cos(v.phase))];
    case "speed":
      return [frequencyOfSwing, phase, toMetres, equation("speed = amplitude × ω × |sin(ωt)|", ["speed", "inMetres", "omega", "phase"], (v) => v.speed - v.inMetres * v.omega * Math.abs(Math.sin(v.phase)))];
  }
}

/** The step that finds ω: from stiffness and mass, or from gravity and length. */
function omegaStep(o: Oscillation): Step {
  if (o.model === "pendulum")
    return {
      say: "A small swing is simple harmonic motion, and its angular frequency comes from gravity and the length.",
      show: "ω = √(g ÷ L)",
      work: `√(${shown(o.g)} ÷ ${shown(o.length)})`,
      value: o.omega,
      unit: "pers",
      finds: "omega",
      wrong: [
        [`√(${shown(o.length)} ÷ ${shown(o.g)})`, "That is upside down: a longer string swings more slowly, so L goes underneath."],
        [`√${shown(o.length)}`, "That leaves g out. The pull of gravity is what drives the swing."],
      ],
    };
  return {
    say: "A mass on a spring is simple harmonic motion, and its angular frequency comes from the stiffness and the mass.",
    show: "ω = √(k ÷ m)",
    work: `√(${shown(o.stiffness)} ÷ ${shown(o.mass)})`,
    value: o.omega,
    unit: "pers",
    finds: "omega",
    wrong: [
      [`√(${shown(o.mass)} ÷ ${shown(o.stiffness)})`, "That is upside down: a stiffer spring oscillates faster, so k goes on top."],
      [`${shown(o.stiffness)} ÷ ${shown(o.mass)}`, "That forgets the square root: k ÷ m is ω², not ω."],
    ],
  };
}

function oscillationSteps(kit: OscillationKit, qs: OscillationQuantities): Step[] {
  const { o, ask } = kit;
  const omega = reads(o.omega);
  const A = o.amplitude;
  const toMetres: Step = {
    say: `Change the ${A} cm pulled into metres, so the speed comes out in metres a second.`,
    work: `${A} ÷ 100`,
    value: A / 100,
    unit: "m",
    finds: "inMetres",
    wrong: [
      [`${A} × 100`, "To go from centimetres to metres divide by 100; the number gets smaller."],
      [`${A} ÷ 10`, "There are 100 centimetres in a metre, not 10."],
    ],
  };
  const phase: Step = {
    say: "Multiply ω by the time to get the angle the motion has turned through, in radians.",
    show: "angle = ωt",
    work: `${omega} × ${shown(o.time)}`,
    value: o.omega * o.time,
    unit: "none",
    finds: "phase",
    wrong: [
      [`${omega} ÷ ${shown(o.time)}`, "The angle grows with time, so ω multiplies the time."],
      [`${shown(o.time)} ÷ ${omega}`, "That is the other way up; ω is how fast the angle grows each second."],
    ],
  };
  const angle = reads(evaluate(`${omega} × ${shown(o.time)}`));
  const inMetres = reads(A / 100);
  switch (ask) {
    case "period":
      return [
        omegaStep(o),
        {
          say: "One full cycle turns through 2π radians, so the period is 2π divided by ω.",
          show: "T = 2π ÷ ω",
          work: `2 × π ÷ ${omega}`,
          value: qs.answer.value,
          unit: "s",
          finds: "period",
          wrong: [
            [`2 × π × ${omega}`, "That multiplies. A faster oscillation has a shorter period, so ω divides."],
            [`1 ÷ ${omega}`, "That leaves out the 2π: ω counts radians a second, and a full cycle is 2π radians."],
            [`${omega} ÷ (2 × π)`, "That is the frequency, the cycles each second. The period is its reciprocal."],
          ],
        },
      ];
    case "frequency":
      return [
        omegaStep(o),
        {
          say: "Frequency counts whole cycles a second, and each cycle is 2π radians, so divide ω by 2π.",
          show: "f = ω ÷ 2π",
          work: `${omega} ÷ (2 × π)`,
          value: qs.answer.value,
          unit: "Hz",
          finds: "frequency",
          wrong: [
            [`2 × π ÷ ${omega}`, "That is the period, in seconds, not the frequency."],
            [`${omega}`, "ω is in radians a second. Divide by 2π to count whole cycles."],
          ],
        },
      ];
    case "greatest-speed":
      return [
        omegaStep(o),
        toMetres,
        {
          say: "The speed is greatest as the mass passes the middle, where it equals the amplitude times ω.",
          show: "v_max = Aω",
          work: `${inMetres} × ${omega}`,
          value: qs.answer.value,
          unit: "ms",
          finds: "topspeed",
          wrong: [
            [`${A} × ${omega}`, "The amplitude is still in centimetres. Use metres to get metres a second."],
            [`${inMetres} × ${omega} × ${omega}`, "That has an extra ω. It is the greatest acceleration, not the speed."],
            [`${inMetres} ÷ ${omega}`, "ω multiplies the amplitude: a faster oscillation moves faster."],
          ],
        },
      ];
    case "position":
      return [
        omegaStep(o),
        phase,
        {
          say: "It starts at the far end, so the position follows a cosine. Radians, not degrees.",
          show: "x = A cos(ωt)",
          work: `${A} × cos(${angle})`,
          value: qs.answer.value,
          unit: "cm",
          finds: "position",
          wrong: [
            [`${A} × cos(${angle}°)`, "That reads the angle as degrees. ωt is in radians, so the calculator must be in radian mode."],
            [`${A} × sin(${angle})`, "It is let go at the far end, where the position is greatest, so it follows a cosine, not a sine."],
            [`${A} × cos(${shown(o.time)})`, "That leaves out ω. The angle is ω × t."],
          ],
        },
      ];
    case "speed":
      return [
        omegaStep(o),
        phase,
        toMetres,
        {
          say: "The velocity follows a sine, and the speed is its size. It is greatest at the middle, so Aω is its ceiling.",
          show: "v = −Aω sin(ωt)",
          work: `${inMetres} × ${omega} × abs(sin(${angle}))`,
          value: qs.answer.value,
          unit: "ms",
          finds: "speed",
          wrong: [
            [`${inMetres} × ${omega} × abs(cos(${angle}))`, "The speed follows a sine here: it is zero at the start, when it is let go."],
            [`${inMetres} × ${omega} × abs(sin(${angle}°))`, "That reads the angle as degrees. ωt is in radians."],
            [`${inMetres} × ${omega}`, "That is the greatest speed, which it only reaches at the middle. Multiply by |sin(ωt)|."],
          ],
        },
      ];
  }
}

function oscillationMistakes({ o, ask }: OscillationKit): Mistake[] {
  const { omega, amplitude: A, time } = o;
  const metres = A / 100;
  const phase = omega * time;
  const squareRootForgotten = o.model === "pendulum" ? o.g / o.length : o.stiffness / o.mass;
  const gravityLeftOut = o.model === "pendulum" ? Math.sqrt(1 / o.length) : undefined;
  switch (ask) {
    case "period":
      return [
        mistake(2 * Math.PI * omega, o.model === "pendulum" ? "That is 2π√(g ÷ L), the period upside down. A longer string gives a longer period, so L goes on top." : "That is 2π√(k ÷ m), the period upside down. A stiffer spring gives a shorter period, so k goes underneath.", 1),
        mistake(omega / (2 * Math.PI), "That is the frequency, the cycles each second. The period is its reciprocal.", 1),
        mistake(1 / omega, "That leaves out the 2π: ω counts radians a second, and a full cycle is 2π radians.", 1),
        mistake((2 * Math.PI) / squareRootForgotten, "That forgets the square root in ω = √(k ÷ m).", 0),
        ...(gravityLeftOut === undefined ? [] : [mistake((2 * Math.PI) / gravityLeftOut, "That leaves g out of the swing's ω. Gravity is what drives it.", 0)]),
      ];
    case "frequency":
      return [
        mistake(omega, "ω is in radians a second. Divide by 2π to count whole cycles.", 1),
        mistake((2 * Math.PI) / omega, "That is the period, in seconds, not the frequency.", 1),
        mistake(omega * 2 * Math.PI, "That multiplies by 2π. A cycle is 2π radians, so divide.", 1),
        ...(gravityLeftOut === undefined ? [] : [mistake(gravityLeftOut / (2 * Math.PI), "That leaves g out of the swing's ω.", 0)]),
      ];
    case "greatest-speed":
      return [
        mistake(A * omega, "The amplitude is still in centimetres, so that is centimetres a second. Change it to metres first.", 2),
        mistake(metres * omega * omega, "That has an extra ω. It is the greatest acceleration, not the speed.", 2),
        mistake(metres / omega, "ω multiplies the amplitude: a faster oscillation moves faster.", 2),
        ...(gravityLeftOut === undefined ? [] : [mistake(metres * gravityLeftOut, "That leaves g out of ω.", 0)]),
      ];
    case "position":
      return [
        mistake(A * Math.cos((phase * Math.PI) / 180), "That reads the angle in degrees. ωt is in radians, so the calculator must be in radian mode.", 2),
        mistake(A * Math.sin(phase), "It is let go at the far end, so the position follows a cosine, not a sine.", 2),
        mistake(A * Math.cos(time), "That leaves out ω. The angle is ω × t.", 2),
        mistake(A * Math.cos(phase / (2 * Math.PI)), "That puts the frequency where ω belongs. The cosine's angle is ωt, in radians.", 2),
        mistake(-A * Math.cos(phase), "That has the wrong side. It starts on the positive side, and the cosine's sign says which side it is on now.", 2),
        mistake(A * Math.cos(time / omega), "That divides the time by ω. The angle is ω × t.", 2),
      ];
    case "speed":
      return [
        mistake(metres * omega * Math.abs(Math.cos(phase)), "The speed follows a sine here: it is zero at the start, when it is let go.", 3),
        mistake(metres * omega * Math.abs(Math.sin((phase * Math.PI) / 180)), "That reads the angle in degrees. ωt is in radians.", 3),
        mistake(A * omega * Math.abs(Math.sin(phase)), "The amplitude is still in centimetres, so that is centimetres a second.", 3),
        mistake(metres * omega, "That is the greatest speed, only reached at the middle. Multiply by |sin(ωt)|.", 3),
      ];
  }
}

function oscillationGraph(kit: OscillationKit, qs: OscillationQuantities): Diagram {
  const { o, ask } = kit;
  const period = (2 * Math.PI) / o.omega;
  const omegaText = Number(o.omega.toPrecision(6));
  const reach = Math.max(2.2 * period, ask === "position" || ask === "speed" ? o.time * 1.15 : 0);
  const points =
    ask === "position"
      ? [
          { x: 0, y: o.amplitude, label: `${o.amplitude} cm`, ref: "amplitude" },
          { x: o.time, y: qs.answer.value, label: "?", ref: "position" },
        ]
      : ask === "speed"
        ? [
            { x: 0, y: o.amplitude, label: `${o.amplitude} cm`, ref: "amplitude" },
            { x: o.time, y: o.amplitude * Math.cos(o.omega * o.time), label: "speed here?", ref: "speed" },
          ]
        : ask === "greatest-speed"
          ? [
              { x: 0, y: o.amplitude, label: `${o.amplitude} cm`, ref: "amplitude" },
              { x: period / 4, y: 0, label: "fastest here", ref: "topspeed" },
            ]
          : [
              { x: 0, y: o.amplitude, label: `${o.amplitude} cm`, ref: "amplitude" },
              { x: period, y: o.amplitude, label: ask === "period" ? "one cycle: T = ?" : "one cycle: f = 1/T = ?", ref: ask === "period" ? "period" : "frequency" },
            ];
  return {
    kind: "graph",
    x: { from: 0, to: Number(reach.toPrecision(3)), label: "time (s)" },
    y: { from: -Math.ceil(o.amplitude * 1.25), to: Math.ceil(o.amplitude * 1.25), label: kit.frame === "pendulum" ? "sideways (cm)" : "displacement below rest (cm)" },
    curves: [{ expr: `${o.amplitude}cos(${omegaText}x)`, label: "x" }],
    points,
  };
}

function rigStory(kit: OscillationKit, qs: OscillationQuantities): Paragraph[] {
  const { c, w, frame } = kit;
  const th = c.thing.name;
  const { amplitude, extra } = qs;
  const F = c.friend.run;
  const L = c.local;
  const motion = key("simple harmonic motion");
  switch (frame) {
    case "spring":
      return [
        para`${L.name}, ${L.role}, fastens a spring of stiffness ${given(qs.stiffness!)} to a clamp ${w.at} and hangs a block of mass ${given(qs.mass!)} from it. The spring is ${given(extra)} long when relaxed.`,
        para`${F} pulls the block down ${given(amplitude)} from where it hangs at rest and lets go. Ignore friction and the air, so the bobbing is ${motion} that never dies away.`,
      ];
    case "bungee":
      return [
        para`${F} hangs a toy ${th} from a stretchy cord that acts like a spring of stiffness ${given(qs.stiffness!)}. The toy has a mass of ${given(qs.mass!)} and is ${given(extra)} tall.`,
        para`${F} tugs the toy down ${given(amplitude)} from its resting place and lets go. Treat the cord as a perfect spring that never goes slack, and ignore the air, so the bouncing is ${motion}.`,
      ];
    case "car":
      return [
        para`${L.name}, ${L.role}, tests the suspension of a car ${w.at}. The car's body has a mass of ${given(qs.mass!)} and rides on springs with a combined stiffness of ${given(qs.stiffness!)}. The car is ${given(extra)} long.`,
        para`${L.name} pushes the body down ${given(amplitude)} and lets go. The shock absorbers are so light that their effect can be ignored, so the body bounces up and down in ${motion}.`,
      ];
    case "pendulum":
      return [
        para`${L.name}, ${L.role}, hangs a bob of mass ${given(extra)} on a light string ${given(qs.length!)} long from a beam ${w.at}. Take the pull of gravity to be ${given(qs.g!)}.`,
        para`${F} pulls the bob ${given(amplitude)} to one side and lets go. The swing is small, so its sideways motion is ${motion}, and the air can be ignored.`,
      ];
  }
}

function oscillationQuestion({ rig, ask }: OscillationKit, qs: OscillationQuantities): Paragraph {
  const { subject, motion } = rig;
  switch (ask) {
    case "period":
      return para`What is the ${asked("period")} of the ${motion}, the time for one full cycle?`;
    case "frequency":
      return para`What is the ${asked("frequency")} of the ${motion}, in cycles every second?`;
    case "greatest-speed":
      return para`What is the ${asked("greatest speed")} of ${subject} during the ${motion}?`;
    case "position":
      return para`Measuring from the resting point, and counting the side it started on as positive, what is the ${asked("position")} of ${subject} ${given(qs.time!)} after it is let go?`;
    case "speed":
      return para`What is the ${asked("speed")} of ${subject} ${given(qs.time!)} after it is let go?`;
  }
}

/** The right relation and the wrong ones the walk offers, by what is asked. */
function oscillationRelations(kit: OscillationKit) {
  const { o, ask } = kit;
  const root = o.model === "pendulum" ? "ω = √(g ÷ L)" : "ω = √(k ÷ m)";
  switch (ask) {
    case "period":
      return relations(`${root}, then period = 2π ÷ ω`, ["period = 2π × ω", "A faster oscillation has a shorter period, so ω divides 2π."], ["period = ω ÷ 2π", "That is the frequency, in cycles each second."], ["period = 1 ÷ ω", "ω counts radians, and a cycle is 2π of them."]);
    case "frequency":
      return relations(`${root}, then frequency = ω ÷ 2π`, ["frequency = 2π ÷ ω", "That is the period, in seconds."], ["frequency = ω", "ω is in radians a second, not cycles."], ["frequency = 2π × ω", "A cycle is 2π radians, so divide, not multiply."]);
    case "greatest-speed":
      return relations(`${root}, then greatest speed = amplitude × ω`, ["greatest speed = amplitude ÷ ω", "A faster oscillation moves faster, so ω multiplies."], ["greatest speed = amplitude × ω²", "That is the greatest acceleration."], ["greatest speed = amplitude × period", "A period is a time, not a rate."]);
    case "position":
      return relations(`${root}, then position = amplitude × cos(ω × time)`, ["position = amplitude × sin(ω × time)", "It is let go at the far end, so it starts at the amplitude: a cosine."], ["position = amplitude × cos(time)", "The angle is ω × time, not time alone."], ["position = amplitude × e^(−ω × time)", "It never dies away: it oscillates."]);
    case "speed":
      return relations(`${root}, then speed = amplitude × ω × |sin(ω × time)|`, ["speed = amplitude × ω × |cos(ω × time)|", "It is let go from rest, so the speed starts at zero: a sine."], ["speed = amplitude × ω", "That is the greatest speed, only reached at the middle."], ["speed = amplitude × sin(ω × time)", "That is a distance. Speed is the rate it changes."]);
  }
}

function oscillationHints(kit: OscillationKit): string[] {
  const first = kit.o.model === "pendulum" ? "Start with ω. For a small swing it is √(g ÷ L), in radians a second." : "Start with ω. For a mass on a spring it is √(k ÷ m), in radians a second.";
  const second = {
    period: "A full cycle is 2π radians. How long does it take ω radians a second to cover that?",
    frequency: "Frequency counts whole cycles in a second. One cycle is 2π radians.",
    "greatest-speed": "The speed is greatest at the middle, where it is the amplitude times ω. Check that the amplitude is in metres.",
    position: "It is let go at the far end, so x = A cos(ωt). Is your calculator in radian mode?",
    speed: "The velocity is −Aω sin(ωt). The speed is its size. Is your calculator in radian mode?",
  }[kit.ask];
  const units = kit.o.model === "pendulum" ? "g in m/s², the length in metres" : "the stiffness in N/m, the mass in kg";
  const third = {
    period: `Keep the units in step: ${units}. The period comes out in seconds.`,
    frequency: `Keep the units in step: ${units}. The frequency comes out in cycles a second, hertz.`,
    "greatest-speed": `Keep the units in step: ${units}, and the distance in metres so the speed comes out in m/s.`,
    position: "The answer comes out in the units of the amplitude, centimetres.",
    speed: `Keep the units in step: ${units}, and the distance in metres so the speed comes out in m/s.`,
  }[kit.ask];
  return [first, second, third];
}

function oscillationIdea(ask: OscillationAsk): string {
  const swing = "Anything that obeys x″ = −ω²x swings as x = A cos ωt";
  if (ask === "period" || ask === "frequency") return `${swing}: ω fixes the period 2π ÷ ω, and the frequency is its reciprocal.`;
  if (ask === "position") return `${swing}: ω sets how fast the angle ωt grows, and the position is A times the cosine of that angle.`;
  return `${swing}: ω fixes the period 2π ÷ ω, and the speed is greatest at the middle, Aω.`;
}

function oscillationDraft(kit: OscillationKit): Draft {
  const { c, rig, o } = kit;
  const qs = oscillationQuantities(kit);
  const answer = qs.answer;
  return {
    story: rigStory(kit, qs),
    question: oscillationQuestion(kit, qs),
    quantities: qs.quantities,
    asked: answer,
    equations: oscillationEquations(kit),
    relations: oscillationRelations(kit),
    steps: oscillationSteps(kit, qs),
    idea: oscillationIdea(kit.ask),
    hints: oscillationHints(kit),
    mistakes: plausibleSlips(answer.value, oscillationMistakes(kit)),
    keyWords: ["simple harmonic motion", "lets go"],
    answer: { kind: "number", value: answer.value, unit: answer.unit, form: answer.signed ? "signed" : "decimal", tolerance: ANSWER_WITHIN_ONE_PERCENT, units: [] },
    scene: { groups: [], people: c.people, caption: `A ${rig.motion} that starts ${o.amplitude} cm from the middle`, props: [{ kind: rig.prop }] },
    diagram: oscillationGraph(kit, qs),
  };
}

const OSCILLATION_FRAMES: OscillationFrame[] = ["spring", "bungee", "car", "pendulum"];

const OSCILLATION_ASKS: OscillationAsk[] = ["period", "frequency", "greatest-speed", "position", "speed"];

const oscillation: Generator = {
  id: "university.mechanics.oscillation",
  level: "university",
  topic: TOPIC,
  title: "Back and forth",
  frames: OSCILLATION_FRAMES,
  frameWorlds: { car: CAR_WORLDS, pendulum: withoutSpaceStation },
  make(ctx, frame) {
    const oscillationFrame = frame as OscillationFrame;
    const ask = ctx.rng.pick(OSCILLATION_ASKS);
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const rig = RIGS[oscillationFrame];
    return drawUntilSound(() => oscillationDraft({ ctx, c, w, frame: oscillationFrame, rig, ask, o: drawOscillation(ctx, oscillationFrame, ask) }));
  },
};

/* ---------- Falling through air ---------- */

type FallFrame = "rocket" | "ball" | "parcel" | "paper";

type FallAsk = "terminal" | "speed" | "time" | "share";

type Faller = {
  prop: PropKind;
  subject: string;
  /** When the clock starts, as the question words it: "after the parachute opens". */
  clock: string;
  masses: number[];
  /** Drag constants, newtons for each metre a second. */
  drags: number[];
  terminal: [number, number];
  tau: [number, number];
  /** The height shown is a multiple of this and no more than `tallest`. */
  heightGrain: number;
  tallest: number;
  /** The least drop a story may state, so a balcony is a balcony. */
  lowest?: number;
};

const FALLERS: Record<FallFrame, Faller> = {
  rocket: { prop: "rocket", subject: "the rocket", clock: "the parachute opens", masses: [0.3, 0.4, 0.5, 0.6, 0.8, 1], drags: [0.4, 0.5, 0.6, 0.8, 1, 1.2], terminal: [3, 10], tau: [0.4, 2.5], heightGrain: 10, tallest: 200 },
  ball: { prop: "launched-ball", subject: "the ball", clock: "it is dropped", masses: [0.02, 0.03, 0.04, 0.05, 0.06, 0.08], drags: [0.03, 0.04, 0.05, 0.06, 0.08, 0.1, 0.12], terminal: [3, 15], tau: [0.3, 1.8], heightGrain: 1, tallest: 40 },
  parcel: { prop: "crane-load", subject: "the parcel", clock: "it is released", masses: [0.5, 1, 1.5, 2, 2.5], drags: [1, 1.5, 2, 2.5, 3, 4], terminal: [4, 12], tau: [0.4, 2], heightGrain: 10, tallest: 150 },
  paper: { prop: "rocket", subject: "the paper rocket", clock: "it is dropped", masses: [0.002, 0.003, 0.004, 0.005, 0.008], drags: [0.005, 0.008, 0.01, 0.012, 0.015, 0.02, 0.025, 0.03], terminal: [1, 4.5], tau: [0.1, 0.8], heightGrain: 1, tallest: 20, lowest: 4 },
};

const SHARES = [75, 80, 90, 95, 99];

type Fall = { mass: number; drag: number; vt: number; tau: number; time: number; speed: number; share: number; height: number };

/** Metres fallen by time t from rest, from integrating v(t) = vt(1 − e^(−t/τ)). */
const fallenBy = (vt: number, tau: number, t: number) => vt * (t - tau * (1 - Math.exp(-t / tau)));

function drawFall(ctx: MakeContext, frame: FallFrame, ask: FallAsk): Fall {
  const f = FALLERS[frame];
  for (;;) {
    const mass = ctx.rng.pick(f.masses);
    const drag = ctx.rng.pick(f.drags);
    const vt = (mass * GRAVITY) / drag;
    const tau = mass / drag;
    if (vt < f.terminal[0] || vt > f.terminal[1] || tau < f.tau[0] || tau > f.tau[1]) continue;
    const time = Math.round(tau * floatBetween(ctx, 0.6, 3) * 10) / 10;
    const speed = Math.round(vt * floatBetween(ctx, 0.45, 0.9) * 10) / 10;
    const share = ctx.rng.pick(SHARES);
    const end = { terminal: 5 * tau, speed: time, time: -tau * Math.log(1 - speed / vt), share: -tau * Math.log(1 - share / 100) }[ask];
    const height = Math.max(f.lowest ?? f.heightGrain, Math.ceil((1.25 * fallenBy(vt, tau, end)) / f.heightGrain) * f.heightGrain);
    if (time >= 0.2 && speed >= 0.5 && speed < vt - 0.2 && height <= f.tallest) return { mass, drag, vt, tau, time, speed, share, height };
  }
}

type FallKit = { ctx: MakeContext; c: Cast; w: World; frame: FallFrame; faller: Faller; ask: FallAsk; f: Fall };

type FallQuantities = {
  quantities: Quantity[];
  answer: Quantity;
  mass: Quantity;
  drag: Quantity;
  g: Quantity;
  height?: Quantity;
  time?: Quantity;
  speed?: Quantity;
  share?: Quantity;
  weight?: Quantity;
  terminal?: Quantity;
  tau?: Quantity;
  ratio?: Quantity;
};

function fallQuantities(kit: FallKit): FallQuantities {
  const { f, ask } = kit;
  const mass = quantity("mass", "mass", f.mass, "kg");
  const drag = quantity("drag", "drag constant b, in newtons for each metre a second", f.drag, "none");
  const g = quantity("g", "pull of gravity g", GRAVITY, "ms2", ask === "share" ? "distractor" : "given");
  const height = quantity("height", "height it falls from", f.height, "m", "distractor");
  const terminal = quantity("terminal", "terminal speed", f.vt, "ms", ask === "terminal" ? "asked" : "between");
  const tau = quantity("tau", "time constant τ", f.tau, "s", "between");
  const base = { mass, drag, g };
  switch (ask) {
    case "terminal": {
      const weight = quantity("weight", "weight", f.mass * GRAVITY, "N", "between");
      return { ...base, height, weight, answer: terminal, quantities: [mass, drag, g, height, weight, terminal] };
    }
    case "speed": {
      const time = quantity("time", "time after the start", f.time, "s");
      const answer = quantity("speed", "speed at that time", f.vt * (1 - Math.exp(-f.time / f.tau)), "ms", "asked");
      return { ...base, height, time, terminal, tau, answer, quantities: [mass, drag, g, height, time, terminal, tau, answer] };
    }
    case "time": {
      const speed = quantity("speed", "speed to reach", f.speed, "ms");
      const ratio = quantity("ratio", "terminal speed over the speed still to gain", f.vt / (f.vt - f.speed), "ratio", "between");
      const answer = quantity("duration", "time to reach that speed", f.tau * Math.log(ratio.value), "s", "asked");
      return { ...base, height, speed, terminal, tau, ratio, answer, quantities: [mass, drag, g, height, speed, terminal, tau, ratio, answer] };
    }
    case "share": {
      const share = quantity("share", "share of terminal speed", f.share, "percent");
      const answer = quantity("duration", "time to reach that share", f.tau * Math.log(100 / (100 - f.share)), "s", "asked");
      return { ...base, share, tau, answer, quantities: [mass, drag, g, share, tau, answer] };
    }
  }
}

function fallEquations(ask: FallAsk) {
  const settle = equation("drag balances weight: terminal speed × b = m × g", ["terminal", "mass", "g", "drag"], (v) => v.terminal * v.drag - v.mass * v.g);
  const timeConstant = equation("τ × b = m", ["tau", "mass", "drag"], (v) => v.tau * v.drag - v.mass);
  switch (ask) {
    case "terminal":
      return [equation("weight = m × g", ["weight", "mass", "g"], (v) => v.weight - v.mass * v.g), equation("terminal speed × b = weight", ["terminal", "weight", "drag"], (v) => v.terminal * v.drag - v.weight)];
    case "speed":
      return [settle, timeConstant, equation("v = terminal × (1 − e^(−t ÷ τ))", ["speed", "terminal", "time", "tau"], (v) => v.speed - v.terminal * (1 - Math.exp(-v.time / v.tau)))];
    case "time":
      return [
        settle,
        timeConstant,
        equation("ratio × (terminal − speed) = terminal", ["ratio", "terminal", "speed"], (v) => v.ratio * (v.terminal - v.speed) - v.terminal),
        equation("ratio = e^(t ÷ τ)", ["ratio", "duration", "tau"], (v) => v.ratio - Math.exp(v.duration / v.tau)),
      ];
    case "share":
      return [timeConstant, equation("share ÷ 100 = 1 − e^(−t ÷ τ)", ["share", "duration", "tau"], (v) => v.share / 100 - (1 - Math.exp(-v.duration / v.tau)))];
  }
}

function fallSteps(kit: FallKit, qs: FallQuantities): Step[] {
  const { f, ask } = kit;
  const m = shown(f.mass);
  const b = shown(f.drag);
  const g = shown(GRAVITY);
  const terminalStep = (): Step => ({
    say: "When the push-back equals the weight the speed stops growing. That steady speed is the terminal speed.",
    show: "m g = b v_t, so v_t = m g ÷ b",
    work: `${m} × ${g} ÷ ${b}`,
    value: f.vt,
    unit: "ms",
    finds: "terminal",
    wrong: [
      [`${m} ÷ ${b}`, "That leaves g out. It is the time constant, a time in seconds, not a speed."],
      [`${m} × ${g} × ${b}`, "The drag constant divides: a stronger push-back means a lower terminal speed."],
    ],
  });
  const tauStep = (): Step => ({
    say: "The time constant says how quickly the speed settles.",
    show: "τ = m ÷ b",
    work: `${m} ÷ ${b}`,
    value: f.tau,
    unit: "s",
    finds: "tau",
    wrong: [
      [`${b} ÷ ${m}`, "That is upside down: a heavier body takes longer to settle, so the mass goes on top."],
      [`${m} × ${g} ÷ ${b}`, "That is the terminal speed. The time constant is m ÷ b, with no g."],
    ],
  });
  const vt = reads(f.vt);
  const tau = reads(f.tau);
  switch (ask) {
    case "terminal":
      return [
        {
          say: "The weight is the pull of gravity on the mass.",
          show: "W = mg",
          work: `${m} × ${g}`,
          value: f.mass * GRAVITY,
          unit: "N",
          finds: "weight",
          wrong: [
            [`${m} ÷ ${g}`, "Weight is mass times g, not mass divided by g."],
            [`${m}`, "The mass is not the weight: multiply by g to get the force in newtons."],
          ],
        },
        {
          say: "At the terminal speed the drag b·v balances the weight, so divide the weight by b.",
          show: "b v_t = W, so v_t = W ÷ b",
          work: `${reads(f.mass * GRAVITY)} ÷ ${b}`,
          value: f.vt,
          unit: "ms",
          finds: "terminal",
          wrong: [
            [`${reads(f.mass * GRAVITY)} × ${b}`, "A stronger push-back lowers the terminal speed, so b divides."],
            [`${m} ÷ ${b}`, "That uses the mass where the weight belongs: g has been left out."],
          ],
        },
      ];
    case "speed":
      return [
        terminalStep(),
        tauStep(),
        {
          say: `After ${shown(f.time)} s the speed has closed this share of the gap to the terminal speed.`,
          show: "v = v_t(1 − e^(−t ÷ τ))",
          work: `${vt} × (1 − exp(−${shown(f.time)} ÷ ${tau}))`,
          value: qs.answer.value,
          unit: "ms",
          finds: "speed",
          wrong: [
            [`${vt} × exp(−${shown(f.time)} ÷ ${tau})`, "That leaves out the 1 −. It is how far the speed is still below the terminal speed."],
            [`${vt} × (1 − exp(−${shown(f.time)}))`, "The exponent is t ÷ τ, not t alone."],
            [`${vt} × (1 − exp(−${shown(f.time)} × ${tau}))`, "The time divides by τ. It does not multiply."],
          ],
        },
      ];
    case "time": {
      const ratioWork = `${vt} ÷ (${vt} − ${shown(f.speed)})`;
      // The last step carries the ratio as printed, rounded, not the exact value.
      const printedRatio = reads(evaluate(ratioWork));
      return [
        terminalStep(),
        tauStep(),
        {
          say: "Compare the terminal speed with the speed still to be gained at the target.",
          show: "ratio = v_t ÷ (v_t − v)",
          work: ratioWork,
          value: qs.ratio!.value,
          unit: "ratio",
          finds: "ratio",
          wrong: [
            [`${vt} ÷ ${shown(f.speed)}`, "That leaves out the speed still to gain, v_t − v. The speed closes the gap e^(−t ÷ τ) at a time."],
            [`(${vt} − ${shown(f.speed)}) ÷ ${vt}`, "That is upside down, which would give a negative time."],
          ],
        },
        {
          say: "The gap shrinks like e^(−t ÷ τ), so the logarithm of the ratio, times τ, is the time.",
          show: "t = τ ln(ratio)",
          work: `${tau} × ln(${printedRatio})`,
          value: qs.answer.value,
          unit: "s",
          finds: "duration",
          wrong: [
            [`${tau} × log(${printedRatio})`, "log is base 10. The exponential is undone by ln."],
            [`${tau} × ln(2)`, "That is the time to reach half the terminal speed, not the speed asked for."],
            [`${tau} ÷ ln(${printedRatio})`, "τ multiplies the logarithm. It does not divide it."],
          ],
        },
      ];
    }
    case "share":
      return [
        tauStep(),
        {
          say: `Reaching ${f.share}% of the terminal speed leaves ${100 - f.share}% of the gap, so the time is τ times the logarithm of 100 over ${100 - f.share}.`,
          show: "t = τ ln[100 ÷ (100 − p)]",
          work: `${tau} × ln(100 ÷ (100 − ${f.share}))`,
          value: qs.answer.value,
          unit: "s",
          finds: "duration",
          wrong: [
            [`${tau} × ln(2)`, "That is the time to reach half the terminal speed. The share asked for is larger."],
            [`${tau}`, "One time constant only gets the speed 63% of the way there."],
            [`${tau} × ln(100 ÷ ${f.share})`, "The gap left is 100 − p, not p."],
          ],
        },
      ];
  }
}

function fallMistakes(kit: FallKit): Mistake[] {
  const { f, ask } = kit;
  const { vt, tau } = f;
  switch (ask) {
    case "terminal":
      return [
        mistake(f.mass / f.drag, "That leaves g out. It is the time constant m ÷ b, in seconds, not a speed.", 0),
        mistake(f.mass * GRAVITY, "That is the weight, a force. Divide by b to get the speed at which the drag matches it.", 1),
        mistake(f.mass * GRAVITY * f.drag, "That multiplies the weight by b. A stronger push-back lowers the terminal speed, so divide by b.", 1),
        mistake(Math.sqrt(vt), "That is the terminal speed when the drag grows with the square of the speed. Here it grows with the speed itself, so b v = m g.", 1),
        mistake(GRAVITY / f.drag, "That leaves the mass out. The weight is m g, not g.", 0),
      ];
    case "speed":
      return [
        mistake(vt * Math.exp(-f.time / tau), "That leaves out the 1 −. It is how far the speed is still below the terminal speed.", 2),
        mistake(vt * (1 - Math.exp(-f.time)), "The exponent is t ÷ τ, not t on its own.", 2),
        mistake(vt, "That is where the speed ends up. After this time it has not got there yet.", 2),
        mistake(GRAVITY * f.time, "That is free fall, with no push-back. The drag slows the speed's growth.", 2),
      ];
    case "time":
      return [
        mistake(tau * Math.log2(vt / (vt - f.speed)), "That treats τ as a half-life, counting halvings. It is the time for the gap to shrink by a factor e.", 3),
        mistake(tau * Math.log(vt / f.speed), "That compares the terminal speed with the target speed, not with the speed still to gain.", 2),
        mistake(tau * Math.log10(vt / (vt - f.speed)), "log is base 10. The exponential is undone by ln.", 3),
        mistake(f.speed / GRAVITY, "That is free fall, v = g t, with no push-back.", 3),
      ];
    case "share":
      return [
        mistake(tau, "One time constant only gets the speed 63% of the way to the terminal speed.", 1),
        mistake(tau * Math.log(2), "That is the time to reach half the terminal speed. The share asked for is larger.", 1),
        mistake(tau * Math.log(100 / f.share), "The gap left is 100 − p, not p.", 1),
        mistake(tau * Math.log10(100 / (100 - f.share)), "log is base 10. The exponential is undone by ln.", 1),
      ];
  }
}

function fallGraph(kit: FallKit, qs: FallQuantities): Diagram {
  const { f, ask } = kit;
  const { vt, tau } = f;
  const reach = { terminal: 5 * tau, speed: f.time * 1.3, time: qs.answer.value * 1.3, share: qs.answer.value * 1.3 }[ask];
  const points =
    ask === "speed"
      ? [{ x: f.time, y: qs.answer.value, label: "?", ref: "speed" }]
      : ask === "time"
        ? [{ x: qs.answer.value, y: f.speed, label: `${f.speed} m/s at ?`, ref: "speed" }]
        : ask === "share"
          ? [{ x: qs.answer.value, y: (vt * f.share) / 100, label: `${f.share}% at ?`, ref: "share" }]
          : [];
  return {
    kind: "graph",
    x: { from: 0, to: Number(Math.max(reach, 1.5 * tau).toPrecision(3)), label: "time (s)" },
    y: { from: 0, to: Number((vt * 1.2).toPrecision(3)), label: "speed (m/s)" },
    curves: [
      { expr: `${Number(vt.toPrecision(4))}(1-e^(-x/${Number(tau.toPrecision(4))}))`, label: "v" },
      { expr: String(Number(vt.toPrecision(4))), label: ask === "terminal" ? "terminal speed: ?" : "terminal speed", ref: ask === "share" ? undefined : "terminal", dashed: true },
    ],
    points,
  };
}

function fallStory(kit: FallKit, qs: FallQuantities): Paragraph[] {
  const { c, w, frame } = kit;
  const { mass, drag, g } = qs;
  const F = c.friend.run;
  const L = c.local;
  const pushBack = `${shown(drag.value)} N`;
  const model = key("linear drag");
  const law = para`Model the air's push-back as ${given(drag, pushBack)} for every metre a second of speed, so the motion follows m dv/dt = mg − bv, with ${model} that grows with the speed. Take g to be ${given(g)}.`;
  const height = qs.height;
  const heightText = height ? given(height) : "";
  switch (frame) {
    case "rocket":
      return [
        para`${L.name}, ${L.role}, launches a model rocket ${w.at}. At the top of its climb${heightText ? [", ", heightText, " above the ground,"] : ""} it stops for an instant and a parachute opens, carrying the ${given(mass)} rocket down.`,
        law,
      ];
    case "ball":
      return [
        para`${F} drops a light foam ball of mass ${given(mass)} from a window ${heightText ? [heightText, " above the ground"] : "high above the ground"}, and it starts from rest.`,
        law,
      ];
    case "parcel":
      return [
        para`${L.name}, ${L.role}, hoists a parcel of mass ${given(mass)} on a crane ${w.at} ${heightText ? ["to ", heightText, " above the ground"] : "high into the air"} and lets it go from rest, with a small parachute to slow it.`,
        law,
      ];
    case "paper":
      return [
        para`${L.name}, ${L.role}, folds a paper rocket of mass ${given(mass)}, with a wide paper collar to catch the air, and drops it from a balcony ${heightText ? [heightText, " above the ground"] : "high up"}.`,
        law,
      ];
  }
}

function fallQuestion({ faller, ask }: FallKit, qs: FallQuantities): Paragraph {
  const subject = faller.subject;
  switch (ask) {
    case "terminal":
      return para`What is the ${asked("terminal speed")} of ${subject}, the steady speed it settles to?`;
    case "speed":
      return para`What is the ${asked("speed")} of ${subject} ${given(qs.time!)} after ${faller.clock}?`;
    case "time":
      return para`How ${asked("long")} after ${faller.clock} does it take ${subject} to reach ${given(qs.speed!)}?`;
    case "share":
      return para`How ${asked("long")} after ${faller.clock} does it take ${subject} to reach ${given(qs.share!)} of its terminal speed?`;
  }
}

function fallRelations(ask: FallAsk) {
  const speedWrongs: [string, string][] = [
    ["v = g × t", "That is free fall. The air's push-back slows the speed's growth."],
    ["v = terminal speed × e^(−t ÷ τ)", "That is how far below the terminal speed it still is, not the speed."],
  ];
  switch (ask) {
    case "terminal":
      return relations("at terminal speed the drag balances the weight: b × v = m × g", ["terminal speed = m ÷ b", "That has no g. It is the time constant, in seconds."], ["terminal speed = m × g × b", "A stronger push-back lowers the terminal speed."]);
    case "speed":
      return relations("v = terminal speed × (1 − e^(−t ÷ τ)), with τ = m ÷ b", ...speedWrongs, ["v = terminal speed", "That is where it ends up, not where it is at this time."]);
    case "time":
      return relations("t = τ × ln[terminal speed ÷ (terminal speed − v)]", ["t = v ÷ g", "That is free fall, with no push-back."], ["t = τ × ln 2", "That is the time to reach half the terminal speed, not the speed asked for."], ["t = τ × ln(v ÷ terminal speed)", "The ratio compares the speed still to gain, not the speed reached."]);
    case "share":
      return relations("t = τ × ln[100 ÷ (100 − p)]", ["t = τ", "One time constant reaches only 63% of the terminal speed."], ["t = τ × ln 2", "That is the time to reach half the terminal speed, not the speed asked for."], ["t = τ × p ÷ 100", "The speed closes the gap exponentially, not in a straight line."]);
  }
}

function fallHints(ask: FallAsk): string[] {
  const third = {
    terminal: "Weight is mass times g. Drag matches it when b × v = m g.",
    speed: "Find the terminal speed and the time constant τ = m ÷ b first, then use v = terminal × (1 − e^(−t ÷ τ)).",
    time: "Rearrange v = terminal × (1 − e^(−t ÷ τ)) for t: the logarithm undoes the exponential.",
    share: "Only τ matters here: the time to reach a share of the terminal speed does not depend on g or the mass separately.",
  }[ask];
  return ["As the body speeds up the air pushes back harder. What happens to its acceleration when the push-back equals the weight?", "The terminal speed is where m g = b v. The time constant τ = m ÷ b says how quickly it gets there.", third];
}

function fallDraft(kit: FallKit): Draft {
  const { c, faller, ask } = kit;
  const qs = fallQuantities(kit);
  const answer = qs.answer;
  return {
    story: fallStory(kit, qs),
    question: fallQuestion(kit, qs),
    quantities: qs.quantities,
    asked: answer,
    equations: fallEquations(ask),
    relations: fallRelations(ask),
    steps: fallSteps(kit, qs),
    idea: "With drag proportional to speed the speed climbs to a terminal speed m g ÷ b along 1 − e^(−t ÷ τ), where τ = m ÷ b is the time constant.",
    hints: fallHints(ask),
    mistakes: plausibleSlips(answer.value, fallMistakes(kit)),
    keyWords: ["linear drag", "push-back"],
    answer: { kind: "number", value: answer.value, unit: answer.unit, form: "decimal", tolerance: ANSWER_WITHIN_ONE_PERCENT, units: [] },
    scene: { groups: [], people: c.people, caption: `${faller.subject[0].toUpperCase()}${faller.subject.slice(1)} falling, with the air pushing back`, props: [{ kind: faller.prop }] },
    diagram: fallGraph(kit, qs),
  };
}

const FALL_FRAMES: FallFrame[] = ["rocket", "ball", "parcel", "paper"];

const FALL_ASKS: FallAsk[] = ["terminal", "speed", "time", "share"];

const dragFall: Generator = {
  id: "university.mechanics.drag-fall",
  level: "university",
  topic: TOPIC,
  title: "Falling through air",
  frames: FALL_FRAMES,
  worlds: withoutSpaceStation,
  make(ctx, frame) {
    const fallFrame = frame as FallFrame;
    const ask = ctx.rng.pick(FALL_ASKS);
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const faller = FALLERS[fallFrame];
    return drawUntilSound(() => fallDraft({ ctx, c, w, frame: fallFrame, faller, ask, f: drawFall(ctx, fallFrame, ask) }));
  },
};

/* ---------- A swing that dies away: damped oscillation ---------- */

type DampedFrame = "car" | "scale" | "buoy" | "toy";

type DampedAsk = "size" | "time" | "swings";

type Damper = {
  masses: number[];
  /** Stiffness range and grain, newtons a metre. */
  stiffness: [number, number, number];
  /** How the damping constant is rounded, newton-seconds a metre. */
  dampingGrain: number;
  /** Centimetres pulled aside. */
  pulled: [number, number];
  /** The swing's period must fall in this band, seconds, so a story's swings are neither a blur nor a crawl. */
  period: [number, number];
  worlds?: WorldId[];
  prop: PropKind;
};

const DAMPERS: Record<DampedFrame, Damper> = {
  car: { masses: [900, 1000, 1100, 1200, 1300, 1400, 1500, 1600], stiffness: [30000, 90000, 2500], dampingGrain: 50, pulled: [4, 9], period: [0.6, 1.2], worlds: CAR_WORLDS, prop: "car" },
  scale: { masses: [0.4, 0.5, 0.8, 1, 1.5, 2], stiffness: [40, 200, 5], dampingGrain: 0.05, pulled: [2, 6], period: [0.4, 1.5], worlds: ["kitchen", "market", "hospital", "laboratory", "school", "bakery"], prop: "spring-mass" },
  buoy: { masses: [150, 200, 250, 300, 400, 500, 600], stiffness: [3000, 12000, 500], dampingGrain: 10, pulled: [10, 30], period: [1, 2.5], worlds: ["harbour"], prop: "wave-buoy" },
  toy: { masses: [0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5], stiffness: [10, 60, 1], dampingGrain: 0.05, pulled: [3, 8], period: [0.4, 1.4], prop: "spring-mass" },
};

type Damped = { mass: number; stiffness: number; damping: number; pulled: number; swings: number; share: number; extra: number };

const DAMPED_SHARES = [50, 40, 25, 10];

/** The damping a story states, as a share (the damping ratio) of the amount that would stop the motion from oscillating at all. */
const DAMPING_RATIOS = [0.05, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3];

function drawDamped(ctx: MakeContext, frame: DampedFrame): Damped {
  const d = DAMPERS[frame];
  for (let tries = 0; tries < 400; tries++) {
    const mass = ctx.rng.pick(d.masses);
    const stiffness = between(ctx.rng, d.stiffness[0] / d.stiffness[2], d.stiffness[1] / d.stiffness[2]) * d.stiffness[2];
    const periodUndamped = (2 * Math.PI) / Math.sqrt(stiffness / mass);
    if (periodUndamped < d.period[0] || periodUndamped > d.period[1]) continue;
    const ratio = ctx.rng.pick(DAMPING_RATIOS);
    const damping = Math.max(d.dampingGrain, Math.round((ratio * 2 * Math.sqrt(stiffness * mass)) / d.dampingGrain) * d.dampingGrain);
    const extras: Record<DampedFrame, [number, number]> = { car: [38, 48], scale: [12, 20], buoy: [12, 24], toy: [10, 18] };
    return {
      mass,
      stiffness,
      damping: Number(damping.toFixed(2)),
      pulled: between(ctx.rng, d.pulled[0], d.pulled[1]),
      swings: between(ctx.rng, 2, 8),
      share: ctx.rng.pick(DAMPED_SHARES),
      extra: between(ctx.rng, extras[frame][0], extras[frame][1]),
    };
  }
  throw new Error("no damped swing fits its band");
}

/** What a damped swing does: its decay rate γ = b ÷ 2m, its angular frequency and its period. */
function dampedMotion(s: Damped) {
  const gamma = s.damping / (2 * s.mass);
  const omega = Math.sqrt(s.stiffness / s.mass - gamma ** 2);
  return { gamma, omega, period: (2 * Math.PI) / omega };
}

const dampedPlace: Record<DampedFrame, string> = { car: "dips", scale: "bobs", buoy: "bobs", toy: "bobs" };

function dampedStory(kit: { c: Cast; w: World; frame: DampedFrame }, q: Record<string, Quantity>): Paragraph[] {
  const { c, w, frame } = kit;
  const F = c.friend.run;
  const L = c.local;
  const damping = (b: Quantity) => given(b, `${b.value} N·s/m`);
  switch (frame) {
    case "car":
      return [
        para`${L.name}, ${L.role}, tests the suspension of a car ${w.at}. The car's body has a mass of ${given(q.mass)} and rides on springs with a combined stiffness of ${given(q.stiffness)}. It is ${given(q.extra)} long.`,
        para`The shock absorbers push back against the motion with ${damping(q.damping)}: a force of that many newtons for every metre a second of speed. ${L.name} pushes the body down ${given(q.pulled)} and lets go, so it ${key("bounces")} up and down with each swing smaller than the last.`,
      ];
    case "scale":
      return [
        para`${L.name}, ${L.role}, hangs a pan from the spring of an old hanging scale ${w.at}. The pan and its load have a mass of ${given(q.mass)}, the spring has a stiffness of ${given(q.stiffness)}, and the pan is ${given(q.extra)} across.`,
        para`A little oil piston slows the pan with ${damping(q.damping)}: a force of that many newtons for every metre a second of speed. ${F} tugs the pan down ${given(q.pulled)} and lets go, so it ${key("bobs")} with each swing smaller than the last.`,
      ];
    case "buoy":
      return [
        para`${L.name}, ${L.role}, watches a marker buoy ${w.at}. The buoy has a mass of ${given(q.mass)} and is ${given(q.extra)} tall, and the water pushes it back up like a spring of stiffness ${given(q.stiffness)}.`,
        para`The water also drags against its bobbing with ${damping(q.damping)}: a force of that many newtons for every metre a second of speed. A passing boat pushes the buoy ${given(q.pulled)} below its floating level, and then it ${key("bobs")} free, each swing smaller than the last.`,
      ];
    case "toy":
      return [
        para`${F} hangs a toy ${c.thing.name} on a spring of stiffness ${given(q.stiffness)} and dips it in a jar of syrup ${w.at}. The toy has a mass of ${given(q.mass)}, and the jar is ${given(q.extra)} deep.`,
        para`The syrup slows the toy with ${damping(q.damping)}: a force of that many newtons for every metre a second of speed. ${F} pulls the toy down ${given(q.pulled)} and lets go, so it ${key("bobs")} with each swing smaller than the last.`,
      ];
  }
}

const dampedExtra: Record<DampedFrame, [string, UnitId]> = {
  car: ["length of the car", "m"],
  scale: ["width of the pan", "cm"],
  buoy: ["height of the buoy", "m"],
  toy: ["depth of the jar", "cm"],
};

type DampedKit = { ctx: MakeContext; c: Cast; w: World; frame: DampedFrame; ask: DampedAsk; s: Damped };

function dampedDraft(kit: DampedKit): Draft {
  const { c, w, frame, ask, s } = kit;
  const motion = dampedMotion(s);
  const unitOfExtra = dampedExtra[frame][1];
  const extraValue = frame === "car" || frame === "buoy" ? s.extra / 10 : s.extra;
  const q = {
    mass: quantity("mass", "mass", s.mass, "kg"),
    stiffness: quantity("stiffness", "stiffness of the spring", s.stiffness, "Nm"),
    damping: quantity("damping", "damping constant b, in newton-seconds a metre", s.damping, "none"),
    pulled: quantity("amplitude", "distance it is pulled down", s.pulled, "cm"),
    extra: quantity("extra", dampedExtra[frame][0], extraValue, unitOfExtra, "distractor"),
    swings: quantity("swings", "number of full swings", s.swings, "none"),
    share: quantity("share", "share of the starting swing", s.share, "percent"),
    gamma: quantity("gamma", "decay rate γ = b ÷ 2m", motion.gamma, "pers", "between"),
    omega: quantity("omegaD", "angular frequency of the damped swing", motion.omega, "pers", "between"),
    period: quantity("period", "period of the damped swing", motion.period, "s", "between"),
  };
  const size = quantity("size", "size of the swing after those swings", s.pulled * Math.exp(-motion.gamma * s.swings * motion.period), "cm", "asked");
  const time = quantity("time", "time for the swing to shrink", Math.log(100 / s.share) / motion.gamma, "s", "asked");
  const count = quantity("count", "number of full swings made", Math.log(100 / s.share) / (motion.gamma * motion.period), "none", "asked");
  const answer = { size, time, swings: count }[ask];
  const stated = [q.mass, q.stiffness, q.damping, q.pulled, q.extra];
  const quantities = {
    size: [...stated, q.swings, q.gamma, q.omega, q.period, size],
    time: [...stated, q.share, q.gamma, time],
    swings: [...stated, q.share, q.gamma, q.omega, q.period, count],
  }[ask];
  const story = dampedStory({ c, w, frame }, q);
  const question = {
    size: para`The swing is back at the lowest point of a swing after ${given(q.swings)} full swings. How ${asked("far")} below its resting place is it then?`,
    time: para`The size of the swing, measured at the bottom of each swing, shrinks steadily. How ${asked("long")} after the release does it fall to ${given(q.share)} of the ${s.pulled} cm it began with?`,
    swings: para`The size of the swing, measured at the bottom of each swing, shrinks steadily. How ${asked("many full swings")} does it make while its size falls to ${given(q.share)} of the ${s.pulled} cm it began with?`,
  }[ask];
  const steps = dampedSteps(s, motion, ask);
  return {
    story,
    question,
    quantities,
    asked: answer,
    equations: dampedEquations(ask),
    relations: dampedRelations(ask),
    steps,
    idea: "A damped swing keeps its rhythm but shrinks: its size falls as e^(−γt) with γ = b ÷ 2m, and the swings are a little slower than undamped, at ω = √(k ÷ m − γ²).",
    hints: dampedHints(ask),
    mistakes: plausibleSlips(answer.value, dampedMistakes(s, motion, ask)),
    keyWords: [frame === "car" ? "bounces" : "bobs"],
    answer: { kind: "number", value: answer.value, unit: answer.unit, form: "decimal", tolerance: ANSWER_WITHIN_ONE_PERCENT, units: [] },
    scene: { groups: [], people: c.people, caption: `A swing that ${dampedPlace[frame]} and slowly dies away`, props: [{ kind: DAMPERS[frame].prop }] },
    diagram: dampedGraph(s, motion, ask, answer.value),
  };
}

function dampedEquations(ask: DampedAsk) {
  const gamma = equation("γ = b ÷ 2m", ["gamma", "damping", "mass"], (v) => v.gamma * 2 * v.mass - v.damping);
  const omega = equation("ω² = k ÷ m − γ²", ["omegaD", "stiffness", "mass", "gamma"], (v) => v.omegaD ** 2 - (v.stiffness / v.mass - v.gamma ** 2));
  const period = equation("T = 2π ÷ ω", ["period", "omegaD"], (v) => v.period * v.omegaD - 2 * Math.PI);
  switch (ask) {
    case "size":
      return [gamma, omega, period, equation("size = start × e^(−γ × swings × T)", ["size", "amplitude", "gamma", "swings", "period"], (v) => v.size - v.amplitude * Math.exp(-v.gamma * v.swings * v.period))];
    case "time":
      return [gamma, equation("e^(−γt) = share ÷ 100", ["time", "gamma", "share"], (v) => v.time * v.gamma - Math.log(100 / v.share))];
    case "swings":
      return [gamma, omega, period, equation("e^(−γ × swings × T) = share ÷ 100", ["count", "gamma", "period", "share"], (v) => v.count * v.gamma * v.period - Math.log(100 / v.share))];
  }
}

function dampedSteps(s: Damped, m: ReturnType<typeof dampedMotion>, ask: DampedAsk): Step[] {
  const b = reads(s.damping);
  const mass = reads(s.mass);
  const k = reads(s.stiffness);
  const gammaStep: Step = {
    say: "A damping force bv eats into the swing: its size shrinks as e^(−γt), where γ is the damping constant divided by twice the mass.",
    show: "γ = b ÷ 2m",
    work: `${b} ÷ (2 × ${mass})`,
    value: m.gamma,
    unit: "pers",
    finds: "gamma",
    wrong: [
      [`${b} ÷ ${mass}`, "That leaves out the 2: the decay rate is b ÷ 2m, because the damping acts on the swing's size at half strength."],
      [`${b} × 2 × ${mass}`, "γ falls as the mass grows: heavier things are harder to slow, so m divides."],
    ],
  };
  const gamma = reads(m.gamma);
  const omegaStep: Step = {
    say: "Damping slows the swing a little: its angular frequency is the undamped √(k ÷ m), reduced by the decay rate.",
    show: "ω = √(k ÷ m − γ²)",
    work: `√(${k} ÷ ${mass} − ${gamma}^2)`,
    value: m.omega,
    unit: "pers",
    finds: "omegaD",
    wrong: [
      [`√(${k} ÷ ${mass})`, "That is the undamped frequency. The damping slows the swing a little, so take γ² off k ÷ m."],
      [`√(${k} ÷ ${mass} − ${gamma})`, "It is γ squared that comes off, not γ."],
    ],
  };
  const omega = reads(m.omega);
  const periodStep: Step = {
    say: "One full swing turns through 2π radians, so the period is 2π divided by ω.",
    show: "T = 2π ÷ ω",
    work: `2 × π ÷ ${omega}`,
    value: m.period,
    unit: "s",
    finds: "period",
    wrong: [
      [`2 × π × ${omega}`, "That multiplies. A faster swing has a shorter period, so ω divides."],
      [`1 ÷ ${omega}`, "That leaves out the 2π: a full swing is 2π radians."],
    ],
  };
  const period = reads(m.period);
  const ratio = `100 ÷ ${s.share}`;
  switch (ask) {
    case "size": {
      const value = s.pulled * Math.exp(-m.gamma * s.swings * m.period);
      return [
        gammaStep,
        omegaStep,
        periodStep,
        {
          say: `Each swing multiplies the size by e^(−γT), so after ${s.swings} swings it has shrunk by e^(−γ × ${s.swings} × T).`,
          show: "size = start × e^(−γ n T)",
          work: `${s.pulled} × exp(−${gamma} × ${s.swings} × ${period})`,
          value,
          unit: "cm",
          finds: "size",
          wrong: [
            [`${s.pulled} × exp(−${gamma} × ${s.swings})`, "That puts the number of swings where the time belongs. The swings take n × T seconds."],
            [`${s.pulled} × exp(−${gamma} × ${period})`, "That is the size after just one swing; there are more swings than one."],
            [`${s.pulled} × (1 − ${gamma} × ${s.swings} × ${period})`, "The size shrinks by the same share each swing, which is an exponential, not a straight-line fall."],
          ],
        },
      ];
    }
    case "time":
      return [
        gammaStep,
        {
          say: `The size has fallen to ${s.share}% of the start when e^(−γt) = ${s.share} ÷ 100, so t = ln(100 ÷ ${s.share}) ÷ γ.`,
          show: "e^(−γt) = p ÷ 100, so t = ln(100 ÷ p) ÷ γ",
          work: `ln(${ratio}) ÷ ${gamma}`,
          value: Math.log(100 / s.share) / m.gamma,
          unit: "s",
          finds: "time",
          wrong: [
            [`log(${ratio}) ÷ ${gamma}`, "e^(−γt) is undone by the natural log, ln, not log to base 10."],
            [`ln(${s.share} ÷ 100) ÷ ${gamma}`, "That is the log of the share itself, which is negative; it is the ratio of start to now, 100 ÷ p."],
            [`ln(${ratio})`, "The time is the log divided by γ; γ was left out."],
          ],
        },
      ];
    case "swings":
      return [
        gammaStep,
        omegaStep,
        periodStep,
        {
          say: `The size falls to ${s.share}% when γ × (number of swings) × T = ln(100 ÷ ${s.share}), so the number of swings is ln(100 ÷ ${s.share}) ÷ (γT).`,
          show: "n = ln(100 ÷ p) ÷ (γ T)",
          work: `ln(${ratio}) ÷ (${gamma} × ${period})`,
          value: Math.log(100 / s.share) / (m.gamma * m.period),
          unit: "none",
          finds: "count",
          wrong: [
            [`ln(${ratio}) ÷ ${gamma}`, "That is the time in seconds, not the number of swings. Divide by the period to count swings."],
            [`ln(${ratio}) × ${period} ÷ ${gamma}`, "Swings are time divided by the period, so T divides, not multiplies."],
            [`log(${ratio}) ÷ (${gamma} × ${period})`, "e^(−γt) is undone by the natural log, ln, not log to base 10."],
          ],
        },
      ];
  }
}

function dampedMistakes(s: Damped, m: ReturnType<typeof dampedMotion>, ask: DampedAsk): Mistake[] {
  const ln = Math.log(100 / s.share);
  const gammaFull = s.damping / s.mass;
  const omegaFree = Math.sqrt(s.stiffness / s.mass);
  const periodFree = (2 * Math.PI) / omegaFree;
  const omegaWithGamma = Math.sqrt(s.stiffness / s.mass - gammaFull ** 2);
  switch (ask) {
    case "size":
      return [
        mistake(s.pulled * Math.exp(-m.gamma * s.swings), "That puts the number of swings where the time belongs. The swings take n × T seconds.", 3),
        mistake(s.pulled * Math.exp(-m.gamma * m.period), "That is the size after just one swing.", 3),
        mistake(s.pulled * (1 - m.gamma * s.swings * m.period), "The size shrinks by the same share each swing: an exponential, not a straight-line fall.", 3),
        mistake(s.pulled * Math.exp(-m.gamma * s.swings * (2 * Math.PI / Math.sqrt(s.stiffness / s.mass))), "That uses the undamped period; the damping makes each swing a little longer.", 2),
        mistake(s.pulled * Math.exp(-m.gamma * s.swings * (1 / m.omega)), "That leaves the 2π out of the period.", 2),
        mistake(s.pulled * Math.exp(-gammaFull * s.swings * ((2 * Math.PI) / omegaWithGamma)), "That leaves the 2 out of γ = b ÷ 2m, and carries the too-big γ through ω and T as well, so the swing dies away too fast.", 0),
      ];
    case "time":
      return [
        mistake(ln / gammaFull, "That leaves the 2 out of γ = b ÷ 2m, so it decays too fast.", 0),
        mistake(Math.log10(100 / s.share) / m.gamma, "e^(−γt) is undone by the natural log, ln, not log to base 10.", 1),
        mistake(Math.log(100 / (100 - s.share)) / m.gamma, "That uses the share lost, not the share left: the size is p percent of the start, so the ratio is 100 ÷ p.", 1),
        mistake(ln, "The time is that log divided by γ; γ was left out.", 1),
        mistake(ln * m.gamma, "γ divides the log; it does not multiply it.", 1),
      ];
    case "swings":
      return [
        mistake(ln / m.gamma, "That is the time in seconds, not the number of swings. Divide by the period to count swings.", 3),
        mistake((ln * m.period) / m.gamma, "Swings are time divided by the period, so T divides, not multiplies.", 3),
        mistake(ln / (gammaFull * ((2 * Math.PI) / omegaWithGamma)), "That leaves the 2 out of γ = b ÷ 2m, and carries the too-big γ through ω and T as well.", 0),
        mistake(Math.log10(100 / s.share) / (m.gamma * m.period), "e^(−γt) is undone by the natural log, ln, not log to base 10.", 3),
        mistake(ln / (m.gamma * periodFree), "That uses the undamped period; the damping makes each swing a little longer.", 2),
        mistake(ln / (m.gamma * (1 / m.omega)), "That leaves the 2π out of the period.", 2),
      ];
  }
}

function dampedRelations(ask: DampedAsk) {
  const decay = "size = start × e^(−γt), with γ = b ÷ 2m";
  switch (ask) {
    case "size":
      return relations(`${decay}, after n swings of period T = 2π ÷ √(k ÷ m − γ²)`, ["size = start × e^(−γ n)", "The exponent has the time in it, and n swings take n × T seconds."], ["size = start × (1 − γ n T)", "The size shrinks by the same share each swing, which is exponential."], ["size = start × e^(−(b ÷ m) n T)", "The decay rate is b ÷ 2m, not b ÷ m."]);
    case "time":
      return relations(`${decay}, so t = ln(100 ÷ p) ÷ γ`, ["t = ln(100 ÷ p)", "γ divides: a stronger damping shortens the time."], ["t = log(100 ÷ p) ÷ γ", "e^(−γt) is undone by the natural log, not log to base 10."], ["t = ln(100 ÷ (100 − p)) ÷ γ", "p is the share left, not the share lost."]);
    case "swings":
      return relations(`${decay}, so swings = t ÷ T = ln(100 ÷ p) ÷ (γ T)`, ["swings = t × T", "A count of swings is a time divided by the time one swing takes."], ["swings = ln(100 ÷ p) ÷ γ", "That is the time in seconds, not the number of swings."], ["swings = ln(100 ÷ p) ÷ (γ ω)", "A swing lasts T = 2π ÷ ω seconds, not 1 ÷ ω."]);
  }
}

function dampedHints(ask: DampedAsk): string[] {
  const first = "The swing's size shrinks as e^(−γt), where γ is the damping constant over twice the mass.";
  switch (ask) {
    case "size":
      return [first, "Damping slows the swing a little: ω = √(k ÷ m − γ²), then T = 2π ÷ ω.", "n swings take n × T seconds. Put that time into e^(−γt)."];
    case "time":
      return [first, "Set e^(−γt) equal to the share left, as a fraction, and undo the exponential with ln."];
    case "swings":
      return [first, "First find how long the shrinking takes. Then how long does one damped swing take: ω = √(k ÷ m − γ²), T = 2π ÷ ω?", "Swings are the time divided by the period."];
  }
}

function dampedGraph(s: Damped, m: ReturnType<typeof dampedMotion>, ask: DampedAsk, answer: number): Diagram {
  const gamma = Number(m.gamma.toPrecision(4));
  const omega = Number(m.omega.toPrecision(5));
  const lean = Number((m.gamma / m.omega).toPrecision(4));
  const lastX = ask === "size" ? s.swings * m.period : ask === "time" ? answer : answer * m.period;
  const reach = Math.max(lastX * 1.25, 2.2 * m.period);
  const targetSize = (s.pulled * s.share) / 100;
  const points =
    ask === "size"
      ? [{ x: s.swings * m.period, y: answer, label: `? after ${s.swings} swings`, ref: "size" }]
      : ask === "time"
        ? [{ x: answer, y: targetSize, label: `${s.share}% at ?`, ref: "time" }]
        : [{ x: answer * m.period, y: targetSize, label: `${s.share}% after ? swings`, ref: "count" }];
  return {
    kind: "graph",
    x: { from: 0, to: Number(reach.toPrecision(3)), label: "time (s)" },
    y: { from: -Math.ceil(s.pulled * 1.25), to: Math.ceil(s.pulled * 1.25), label: "displacement below rest (cm)" },
    curves: [
      { expr: `${s.pulled}e^(-${gamma}x)(cos(${omega}x)+${lean}sin(${omega}x))`, label: "x" },
      { expr: `${s.pulled}e^(-${gamma}x)`, label: "size of the swing", dashed: true },
    ],
    points: [{ x: 0, y: s.pulled, label: `${s.pulled} cm`, ref: "amplitude" }, ...points],
  };
}

const damped: Generator = {
  id: "university.mechanics.damped-swing",
  level: "university",
  topic: TOPIC,
  title: "A swing that dies away",
  frames: ["car", "scale", "buoy", "toy"],
  frameWorlds: { car: CAR_WORLDS, scale: DAMPERS.scale.worlds ?? [], buoy: ["harbour"], toy: withoutSpaceStation },
  make(ctx, frame) {
    const dampedFrame = frame as DampedFrame;
    const ask = ctx.rng.pick<DampedAsk>(["size", "size", "time", "swings"]);
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    return drawUntilSound(() => dampedDraft({ ctx, c, w, frame: dampedFrame, ask, s: drawDamped(ctx, dampedFrame) }));
  },
};

export const MECHANICS: Generator[] = [oscillation, dragFall, damped];
