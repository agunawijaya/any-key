import { between, castFor, asked, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import { SPEED_OF_LIGHT, SPEED_OF_SOUND } from "../../data/materials";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Generator, MakeContext, Paragraph, Prop, Quantity } from "../../types";
import { worldOf, type World, type WorldId } from "../../worlds";
import { aOrAn, mistakesFor, num, numberAnswer, onGrid } from "./mechanics-kit";

/*
 * Waves at High School. The first generator is the wave equation itself,
 * v = f × λ, with the period T = 1 ÷ f beside it; the second is sound and
 * water pulses that go out and come back (echoes, thunder, sonar); the third
 * is the standing waves on a guitar or violin string. Every story states the
 * speed it needs: sound in air, light, sound in sea water, or a string's own.
 */

const TOPIC = "waves";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx, { smallThing: true }), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

/** Small answers (a period of 0.00204 s) are written with three figures, which the answer line's own rounding would cut short. */
function answerFor(asked: Quantity) {
  const answer = numberAnswer(asked);
  return asked.value < 0.1 && answer.kind === "number" ? { ...answer, places: 2 - Math.floor(Math.log10(asked.value)) } : answer;
}

const finish = (parts: Parts): Draft => ({ ...parts, answer: answerFor(parts.asked) });

const props = (...kinds: Prop["kind"][]): Prop[] => kinds.map((kind) => ({ kind }));

/** The bowed instruments share the cello drawing; guitar and ukulele share the plucked string. */
const stringProp = (instrument: string): Prop["kind"] => (instrument === "guitar" || instrument === "ukulele" ? "guitar-string" : "cello");

const soundSpeed = () => quantity("c", "speed of sound in the air", SPEED_OF_SOUND, "ms");

/** Two ways of saying the same thing, so the stories don't all open alike. */
const SOUND_SENTENCES = [(c: Quantity) => para`Sound travels through the air at ${given(c)}.`, (c: Quantity) => para`In this air, ${key("sound")} moves at ${given(c)}.`];

const soundLine = (kit: Kit, c: Quantity): Paragraph => kit.ctx.rng.pick(SOUND_SENTENCES)(c);

type WaveDiagram = Extract<Diagram, { kind: "wave" }>;

/** A wave drawn with its numbers on it; what the question asks for is "?". */
const waveDiagram = (medium: WaveDiagram["medium"], cycles: number, marks: Pick<WaveDiagram, "wavelength" | "amplitude" | "speed" | "frequency" | "standing" | "echo" | "source">): Diagram => ({ kind: "wave", medium, cycles, ...marks });

/* ---------- The wave equation ---------- */

type SpeedFrame = "buoy" | "radio" | "fork" | "speaker";

const SEA_PLACES: Partial<Record<WorldId, string>> = {
  harbour: "Beyond the end of the quay",
  laboratory: "In the long wave tank",
  rainforest: "On the wide lake below the canopy walk",
  school: "On the school trip to the coast",
};

const BUOY_WORLDS = Object.keys(SEA_PLACES) as WorldId[];

type BuoyAsk = "speed" | "length" | "period";

const WAVE_EQUATION = "speed = frequency × wavelength";

function buoyOpening({ ctx, c }: Kit): Paragraph {
  const place = SEA_PLACES[ctx.world] ?? "Out at sea";
  return para`${place}, a bright wave buoy bobs on the water as the waves roll past. ${c.local.name}, ${c.local.role}, watches it with a stopwatch.`;
}

/**
 * Open-water swell: a wave of period T has a wavelength of about 1.56 T² metres (g T² ÷ 2π) and moves at
 * about 1.56 T metres a second. The stories keep to periods of 4 to 7.5 s, so wavelengths of 25 to 88 m.
 */
const swellLength = (period: number) => 1.56 * period ** 2;

const swellSpeed = (period: number) => 1.56 * period;

/** A wave height a crest-to-crest distance can carry: waves much steeper than 1 in 12 break. */
const waveHeightFor = (ctx: MakeContext, lambda: number) => onGrid(ctx.rng, 0.5, Math.min(3, Math.floor((lambda / 12) * 10) / 10), 0.1);

/** A buoy counted over a time: the number of bobs and the time they took, with a frequency that is bobs ÷ time. */
function buoyCount(kit: Kit) {
  const time = quantity("time", "time the bobs were counted over", onGrid(kit.ctx.rng, 40, 120, 10), "s");
  const bobs = quantity("bobs", "number of bobs", between(kit.ctx.rng, Math.ceil(time.value / 7.5), Math.floor(time.value / 4)), "item");
  const freq = quantity("f", "frequency of the waves", bobs.value / time.value, "Hz", "between");
  const frequencyStep = {
    ...step("Each bob is one wave going by, so the frequency is the number of bobs divided by the time they took.", `${bobs.value} ÷ ${time.value}`, freq.value, "Hz", "f"),
    show: "f = number of waves ÷ time",
    wrong: [[`${time.value} ÷ ${bobs.value}`, "That is the time for one bob, the period. The frequency is the number of bobs each second."]] as [string, string][],
  };
  return { time, bobs, freq, frequencyStep, countEquation: equation("frequency = bobs ÷ time", ["f", "bobs", "time"], (v) => v.f * v.time - v.bobs) };
}

function buoySpeed(kit: Kit): Draft {
  const { ctx, c } = kit;
  const { time, bobs, freq, frequencyStep, countEquation } = buoyCount(kit);
  const lambdaValue = Math.max(15, Math.round((swellLength(1 / freq.value) * onGrid(ctx.rng, 0.8, 1, 0.05)) / 5) * 5);
  const lambda = quantity("lambda", "distance between crests", lambdaValue, "m");
  const height = quantity("height", "height of a wave", waveHeightFor(ctx, lambdaValue), "m", "distractor");
  const speed = quantity("speed", "speed of the waves", freq.value * lambda.value, "ms", "asked");
  const freqShown = forReader(freq.value);
  return finish({
    story: [
      para`${buoyOpening(kit)} It bobs up and down ${given(bobs, `${bobs.value} times`)} in ${given(time)}.`,
      para`The ${key("crests")} of the waves are ${given(lambda)} apart, and each wave is ${given(height)} from trough to crest.`,
    ],
    question: ctx.rng.pick([para`How fast are the waves ${asked("travelling")}?`, para`What is the ${asked("speed")} of the waves?`]),
    quantities: [time, bobs, lambda, height, freq, speed],
    asked: speed,
    equations: [countEquation, equation(WAVE_EQUATION, ["speed", "f", "lambda"], (v) => v.speed - v.f * v.lambda)],
    relations: relations(WAVE_EQUATION, ["speed = wavelength ÷ frequency", "That divides where the wave equation multiplies: f wavelengths pass each second, each λ long."], ["speed = number of bobs × wavelength", "That is how far the pattern moves in the whole time. The speed needs it per second."]),
    steps: [
      frequencyStep,
      { ...step("Each second, f wavelengths go by, each λ long, so the wave moves f × λ every second.", `${num(freqShown)} × ${num(lambda.value)}`, speed.value, "ms", "speed"), show: "v = f × λ", wrong: [[`${num(freqShown)} ÷ ${num(lambda.value)}`, "The speed is f times λ: multiply, don't divide."], [`${bobs.value} × ${num(lambda.value)}`, "That uses the number of bobs, not the number of bobs each second."]] },
    ],
    idea: "The wave equation v = f × λ says how far the pattern travels in a second: f crests go by, each a wavelength long.",
    hints: ["How many bobs happen in one second? That is the frequency.", "Each bob is one crest passing the buoy. How far apart are the crests?", "Speed = frequency × wavelength."],
    mistakes: mistakesFor(speed.value, [
      mistake(bobs.value * lambda.value, "That leaves out dividing by the time: it is the distance the pattern travels in the whole count, not each second.", 0),
      mistake(lambda.value / freq.value, "That divides the wavelength by the frequency. The speed is the frequency times the wavelength.", 1),
      mistake(freq.value * height.value, "That uses the wave height where the distance between crests belongs. The wavelength is crest to crest.", 1),
    ]),
    keyWords: ["buoy", "crests"],
    scene: { groups: [], props: props("wave-buoy"), caption: `${bobs.value} bobs in ${time.value} s, crests ${lambda.value} m apart`, people: c.people },
    diagram: waveDiagram("water", 3, { wavelength: { label: `λ = ${lambda.value} m`, ref: "lambda" }, speed: { label: "v = ?", ref: "speed" }, frequency: { label: `${bobs.value} bobs in ${time.value} s`, ref: "f" } }),
  });
}

function buoyLength(kit: Kit): Draft {
  const { ctx, c } = kit;
  const { time, bobs, freq, frequencyStep, countEquation } = buoyCount(kit);
  const speed = quantity("speed", "speed of the waves", Math.max(3, Math.round((swellSpeed(1 / freq.value) * onGrid(ctx.rng, 0.8, 1, 0.05)) / 0.5) * 0.5), "ms");
  const lambda = quantity("lambda", "distance between crests", speed.value / freq.value, "m", "asked");
  const height = quantity("height", "height of a wave", waveHeightFor(ctx, lambda.value), "m", "distractor");
  const freqShown = forReader(freq.value);
  return finish({
    story: [
      para`${buoyOpening(kit)} It bobs up and down ${given(bobs, `${bobs.value} times`)} in ${given(time)}.`,
      para`A patrol boat times the waves and finds they travel at ${given(speed)}. Each wave is ${given(height)} high, from trough to crest.`,
    ],
    question: ctx.rng.pick([para`How far apart are the ${asked("crests")} of the waves?`, para`What is the ${asked("wavelength")} of the waves?`]),
    quantities: [time, bobs, speed, height, freq, lambda],
    asked: lambda,
    equations: [countEquation, equation(WAVE_EQUATION, ["speed", "f", "lambda"], (v) => v.speed - v.f * v.lambda)],
    relations: relations("wavelength = speed ÷ frequency", ["wavelength = speed × frequency", "That multiplies. The speed is the frequency times the wavelength, so the wavelength is the speed divided by the frequency."], ["wavelength = frequency ÷ speed", "That is upside down: a faster wave has longer crest-to-crest distance, not shorter."]),
    steps: [
      frequencyStep,
      { ...step("The speed is f × λ, so the wavelength is the speed divided by the frequency.", `${num(speed.value)} ÷ ${num(freqShown)}`, lambda.value, "m", "lambda"), show: "v = f × λ, so λ = v ÷ f", wrong: [[`${num(speed.value)} × ${num(freqShown)}`, "That multiplies. To undo v = f × λ, divide by f."]] },
    ],
    idea: "A wave of known speed and frequency has a wavelength of v ÷ f: the further it travels each second, spread over fewer crests, the longer each one.",
    hints: ["Start with the number of bobs each second.", "The speed is f × λ. What does that make λ?", "Divide the speed by the frequency."],
    mistakes: mistakesFor(lambda.value, [
      mistake(speed.value * freq.value, "That multiplies the speed by the frequency. Divide the speed by the frequency to get the wavelength.", 1),
      mistake(speed.value / bobs.value, "That divides by the number of bobs, not the number of bobs each second.", 1),
      mistake(speed.value * time.value / (bobs.value * 2), "That halves the wavelength: the crest-to-crest distance is the whole wavelength.", 1),
    ]),
    keyWords: ["buoy", "waves"],
    scene: { groups: [], props: props("wave-buoy"), caption: `${bobs.value} bobs in ${time.value} s, waves at ${speed.value} m/s`, people: c.people },
    diagram: waveDiagram("water", 3, { wavelength: { label: "λ = ?", ref: "lambda" }, speed: { label: `v = ${speed.value} m/s`, ref: "speed" }, frequency: { label: `${bobs.value} bobs in ${time.value} s`, ref: "f" } }),
  });
}

function buoyPeriod(kit: Kit): Draft {
  const { ctx, c } = kit;
  const lambda = quantity("lambda", "distance between crests", onGrid(ctx.rng, 20, 90, 5), "m");
  // Deep-water waves of this length travel at about 1.25 × √λ metres a second.
  const speed = quantity("speed", "speed of the waves", Math.round((1.25 * Math.sqrt(lambda.value) * onGrid(ctx.rng, 0.85, 1, 0.05)) / 0.5) * 0.5, "ms");
  const height = quantity("height", "height of a wave", waveHeightFor(ctx, lambda.value), "m", "distractor");
  const freq = quantity("f", "frequency of the waves", speed.value / lambda.value, "Hz", "between");
  const period = quantity("period", "time between crests", lambda.value / speed.value, "s", "asked");
  const freqShown = forReader(freq.value);
  return finish({
    story: [
      para`${buoyOpening(kit)} Its crests are ${given(lambda)} apart and the waves are ${given(height)} high.`,
      para`The waves roll in at ${given(speed)}, so the buoy rises to a new crest at regular intervals.`,
    ],
    question: ctx.rng.pick([para`How many seconds pass between one ${asked("crest")} lifting the buoy and the next?`, para`What is the ${asked("period")} of the waves, the time for one full bob?`]),
    quantities: [lambda, speed, height, freq, period],
    asked: period,
    equations: [equation(WAVE_EQUATION, ["speed", "f", "lambda"], (v) => v.speed - v.f * v.lambda), equation("period = 1 ÷ frequency", ["period", "f"], (v) => v.period * v.f - 1)],
    relations: relations("period = 1 ÷ frequency, with frequency = speed ÷ wavelength", ["period = speed ÷ wavelength", "That is the frequency, the number of waves each second, not the time for one."], ["period = wavelength × speed", "That has the wrong units (metres squared a second) and is not a time."]),
    steps: [
      { ...step("The speed is f × λ, so the number of crests each second is the speed divided by the wavelength.", `${num(speed.value)} ÷ ${num(lambda.value)}`, freq.value, "Hz", "f"), show: "f = v ÷ λ", wrong: [[`${num(speed.value)} × ${num(lambda.value)}`, "That multiplies. Crests per second is the speed divided by the distance between crests."]] },
      { ...step("The time for one crest is the reciprocal of the number of crests each second.", `1 ÷ ${num(freqShown)}`, period.value, "s", "period"), show: "T = 1 ÷ f", wrong: [[`${num(freqShown)} ÷ 1`, "That is the frequency again. The period is one divided by it."]] },
    ],
    idea: "The period is the time for one wave to pass, T = 1 ÷ f, which is also the wavelength divided by the speed.",
    hints: ["How many crests pass the buoy each second?", "If f crests pass every second, how long is there between two of them?", "Find f = v ÷ λ, then T = 1 ÷ f."],
    mistakes: mistakesFor(period.value, [
      mistake(freq.value, "That is the frequency, the number of crests each second, and stops one step short of the period.", 0),
      mistake(speed.value * lambda.value, "That multiplies the speed by the wavelength. The time between crests is the wavelength divided by the speed.", 0),
      mistake(lambda.value / (2 * speed.value), "That halves the time: a full period runs from one crest to the next.", 1),
    ]),
    keyWords: ["crests", "buoy"],
    scene: { groups: [], props: props("wave-buoy"), caption: `Crests ${lambda.value} m apart, waves at ${speed.value} m/s`, people: c.people },
    diagram: waveDiagram("water", 3, { wavelength: { label: `λ = ${lambda.value} m`, ref: "lambda" }, speed: { label: `v = ${speed.value} m/s`, ref: "speed" } }),
  });
}

const BUOY_BUILDERS: Record<BuoyAsk, (kit: Kit) => Draft> = { speed: buoySpeed, length: buoyLength, period: buoyPeriod };

const buoy = (kit: Kit): Draft => BUOY_BUILDERS[kit.ctx.rng.pick(["speed", "length", "period"] as BuoyAsk[])](kit);

/* Radio: light-speed waves, with the kilohertz and megahertz a dial is marked in. */

const PER_KILO = 1000;
const PER_MEGA = 1_000_000;

function radioStation(kit: Kit) {
  const { ctx, c, w } = kit;
  const light = quantity("c", "speed of radio waves", SPEED_OF_LIGHT, "ms");
  const extra = ctx.rng.pick([
    quantity("power", "power of the transmitter", onGrid(ctx.rng, 5, 100, 5), "kW", "distractor"),
    quantity("mast", "height of the mast", onGrid(ctx.rng, 60, 240, 10), "m", "distractor"),
  ]);
  const extraRun = extra.id === "power" ? para`The transmitter is rated at ${given(extra)}.` : para`The mast stands ${given(extra)} tall.`;
  const opening = (what: Paragraph) => [
    para`${c.local.name}, ${c.local.role}, tunes a radio ${w.at} to a station whose signal comes from the ${key("transmitter mast")} on the hill. ${what} ${extraRun}`,
    para`Radio waves travel at ${given(light)}.`,
  ];
  return { light, extra, opening };
}

function radioWavelength(kit: Kit, fm: boolean): Draft {
  const { ctx, c } = kit;
  const { light, extra, opening } = radioStation(kit);
  const dialled = fm
    ? quantity("fmhz", "frequency on the dial", onGrid(ctx.rng, 88, 108, 0.1), "MHz")
    : quantity("fkhz", "frequency on the dial", onGrid(ctx.rng, 540, 1600, 10), "kHz");
  const perUnit = fm ? PER_MEGA : PER_KILO;
  const hertz = quantity("fhz", "frequency in hertz", dialled.value * perUnit, "Hz", "between");
  const lambda = quantity("lambda", "wavelength of the signal", light.value / hertz.value, "m", "asked");
    const prefix = fm ? "mega" : "kilo";
  const unitName = `${prefix}hertz`;
  const unitWords = fm ? "1 million" : "1000";
  const hertzShown = forReader(hertz.value);
  return finish({
    story: opening(para`The dial reads ${given(dialled)}.`),
    question: ctx.rng.pick([para`What is the ${asked("wavelength")} of the signal, in metres?`, para`How long is one ${asked("wave")} of the signal, in metres?`]),
    quantities: [light, dialled, extra, hertz, lambda],
    asked: lambda,
    equations: [equation(`frequency in hertz = ${unitName} × ${unitWords}`, ["fhz", fm ? "fmhz" : "fkhz"], (v) => v.fhz - v[fm ? "fmhz" : "fkhz"] * perUnit), equation(WAVE_EQUATION, ["c", "fhz", "lambda"], (v) => v.c - v.fhz * v.lambda)],
    relations: relations("wavelength = speed of light ÷ frequency in hertz", [`wavelength = speed of light ÷ the number on the dial`, `The dial is in ${unitName}. The speed is in metres a second, so change the frequency to hertz first.`], ["wavelength = speed of light × frequency", "That multiplies. The wavelength is the speed divided by the frequency."]),
    steps: [
      { ...step(`The speed is in metres a second, so change the frequency from ${unitName} to hertz: one ${prefix}hertz is ${unitWords} hertz.`, `${dialled.value} × ${perUnit}`, hertz.value, "Hz", "fhz"), wrong: [[`${dialled.value} ÷ ${perUnit}`, `A ${prefix}hertz is more than a hertz, so multiply.`]] },
      { ...step("The wave equation gives the wavelength as the speed divided by the frequency.", `3 × 10^8 ÷ ${hertzShown}`, lambda.value, "m", "lambda"), show: "v = f × λ, so λ = c ÷ f", wrong: [[`3 × 10^8 ÷ ${dialled.value}`, "The frequency has to be in hertz here, not the number on the dial."], [`3 × 10^8 × ${hertzShown}`, "That multiplies. The wavelength is the speed divided by the frequency."]] },
    ],
    idea: "A wave's length is its speed divided by its frequency; radio waves travel at the speed of light, so a higher frequency means a shorter wave.",
    hints: ["Which units is the speed in? Does the dial use the same?", `Change ${unitName} to hertz before you use the wave equation.`, "Wavelength = speed ÷ frequency."],
    mistakes: mistakesFor(lambda.value, [
      mistake(light.value / dialled.value, `That uses the dial number as if it were in hertz. It is in ${unitName}, so change it first.`, 0),
      mistake(light.value / (dialled.value * (fm ? PER_KILO : PER_MEGA)), `That changes ${unitName} to hertz with the wrong power of ten. One ${prefix}hertz is ${unitWords} hertz.`, 0),
      mistake(1 / hertz.value, "That is the period in seconds, one divided by the frequency, not the wavelength.", 1),
    ]),
    keyWords: ["radio", "transmitter mast"],
    scene: { groups: [], props: props("radio-mast"), caption: `A station at ${dialled.value} ${fm ? "MHz" : "kHz"}`, people: c.people },
    diagram: waveDiagram("radio", 3, { wavelength: { label: "λ = ?", ref: "lambda" }, speed: { label: "c = 3 × 10⁸ m/s", ref: "c" }, frequency: { label: `f = ${dialled.value} ${fm ? "MHz" : "kHz"}`, ref: fm ? "fmhz" : "fkhz" } }),
  });
}

function radioFrequency(kit: Kit): Draft {
  const { ctx, c } = kit;
  const { light, extra, opening } = radioStation(kit);
  const lambda = quantity("lambda", "wavelength of the signal", onGrid(ctx.rng, 200, 600, 5), "m");
  const hertz = quantity("fhz", "frequency in hertz", light.value / lambda.value, "Hz", "between");
  const kilohertz = quantity("fkhz", "frequency", hertz.value / PER_KILO, "kHz", "asked");
  const hertzShown = forReader(hertz.value);
  return finish({
    story: opening(para`The station's engineers say its waves are ${given(lambda)} long.`),
    question: ctx.rng.pick([para`On which ${asked("frequency")}, in kilohertz, should the dial be set?`, para`What is the ${asked("frequency")} of the station, in kilohertz?`]),
    quantities: [light, lambda, extra, hertz, kilohertz],
    asked: kilohertz,
    equations: [equation(WAVE_EQUATION, ["c", "fhz", "lambda"], (v) => v.c - v.fhz * v.lambda), equation("frequency in kilohertz = hertz ÷ 1000", ["fkhz", "fhz"], (v) => v.fkhz * PER_KILO - v.fhz)],
    relations: relations("frequency = speed of light ÷ wavelength, then hertz to kilohertz", ["frequency = wavelength ÷ speed of light", "That is upside down: it is the time for one wave, not the number each second."], ["frequency = speed of light × wavelength", "That multiplies. The frequency is the speed divided by the wavelength."]),
    steps: [
      { ...step("The wave equation gives the frequency as the speed divided by the wavelength.", `3 × 10^8 ÷ ${num(lambda.value)}`, hertz.value, "Hz", "fhz"), show: "v = f × λ, so f = c ÷ λ", wrong: [[`${num(lambda.value)} ÷ 3 × 10^8`, "That is upside down: the speed goes on top."]] },
      { ...step("A kilohertz is 1000 hertz, so divide by 1000.", `${num(hertzShown)} ÷ 1000`, kilohertz.value, "kHz", "fkhz"), wrong: [[`${num(hertzShown)} × 1000`, "A kilohertz is the bigger unit, so there are fewer of them: divide."]] },
    ],
    idea: "Frequency is the speed divided by the wavelength; a dial is marked in kilohertz, a thousand hertz each.",
    hints: ["What is the speed of radio waves, and how long is one wave?", "Frequency = speed ÷ wavelength gives hertz. What unit is the dial in?", "Divide by 1000 to turn hertz into kilohertz."],
    mistakes: mistakesFor(kilohertz.value, [
      mistake(hertz.value, "That is in hertz. The dial is in kilohertz, a thousand times bigger, so divide by 1000.", 1),
      mistake(hertz.value / PER_MEGA, "That divides by a million, which gives megahertz, not kilohertz.", 1),
    ]),
    keyWords: ["radio", "transmitter mast"],
    scene: { groups: [], props: props("radio-mast"), caption: `A station with ${lambda.value} m waves`, people: c.people },
    diagram: waveDiagram("radio", 3, { wavelength: { label: `λ = ${lambda.value} m`, ref: "lambda" }, speed: { label: "c = 3 × 10⁸ m/s", ref: "c" }, frequency: { label: "f = ?", ref: "fkhz" } }),
  });
}

const radio = (kit: Kit): Draft => {
  const ask = kit.ctx.rng.pick(["am", "fm", "frequency"] as const);
  return ask === "frequency" ? radioFrequency(kit) : radioWavelength(kit, ask === "fm");
};

/* A tuning fork in the air: wavelength, frequency, or the speed of sound in a warm room. */

/** Steel forks get lighter as they go up in pitch: about 100 g at 220 Hz, 50 g at 440 Hz and 30 g at 1000 Hz. */
const forkMass = (hertz: number) => Math.max(30, Math.round(22000 / hertz / 5) * 5);

function forkOpening({ c, w }: Kit, what: Paragraph): Paragraph {
  return para`${c.local.name}, ${c.local.role}, strikes a tuning fork ${w.at}. ${what}`;
}

function forkWavelength(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const freq = quantity("f", "frequency of the fork", onGrid(ctx.rng, 220, 1000, 10), "Hz");
  const mass = quantity("mass", "mass of the fork", forkMass(freq.value), "g", "distractor");
  const metres = quantity("lm", "wavelength in metres", sound.value / freq.value, "m", "between");
  const centimetres = quantity("lcm", "wavelength", metres.value * 100, "cm", "asked");
  const metresShown = forReader(metres.value);
  return finish({
    story: [
      forkOpening(kit, para`The fork is stamped ${given(freq)} and weighs ${given(mass)}.`),
      para`The ${key("note")} spreads out through the room. ${soundLine(kit, sound)}`,
    ],
    question: ctx.rng.pick([para`What is the ${asked("wavelength")} of the note, in centimetres?`, para`How far apart, in centimetres, are the neighbouring ${asked("compressions")} of the sound?`]),
    quantities: [sound, freq, mass, metres, centimetres],
    asked: centimetres,
    equations: [equation(WAVE_EQUATION, ["c", "f", "lm"], (v) => v.c - v.f * v.lm), equation("wavelength in centimetres = metres × 100", ["lcm", "lm"], (v) => v.lcm - v.lm * 100)],
    relations: relations("wavelength = speed ÷ frequency, then metres to centimetres", ["wavelength = frequency ÷ speed", "That is upside down, and it is not a length: the speed goes on top."], ["wavelength = speed × frequency", "That multiplies. The wavelength is the speed divided by the frequency."]),
    steps: [
      { ...step("The wave equation gives the wavelength, in metres, as the speed divided by the frequency.", `${num(sound.value)} ÷ ${num(freq.value)}`, metres.value, "m", "lm"), show: "v = f × λ, so λ = v ÷ f", wrong: [[`${num(freq.value)} ÷ ${num(sound.value)}`, "The speed goes on top: wavelength = speed ÷ frequency."]] },
      { ...step("There are 100 centimetres in a metre.", `${num(metresShown)} × 100`, centimetres.value, "cm", "lcm"), wrong: [[`${num(metresShown)} ÷ 100`, "A centimetre is the smaller unit, so there are more of them: multiply."]] },
    ],
    idea: "Sound of frequency f travels a distance v ÷ f in the time for one vibration, and that distance is the wavelength.",
    hints: ["Which numbers in the story are needed, and which is only a detail about the fork?", "Wavelength = speed ÷ frequency gives metres.", "The question asks for centimetres: multiply by 100."],
    mistakes: mistakesFor(centimetres.value, [
      mistake(metres.value, "That is the wavelength in metres. The question asks for centimetres, so multiply by 100.", 1),
      mistake(freq.value / sound.value, "That divides the frequency by the speed. The wavelength is the speed divided by the frequency.", 0),
      mistake((freq.value / sound.value) * 100, "That divides the frequency by the speed, and then changes the result to centimetres. The wavelength is the speed divided by the frequency.", 0),
      mistake(sound.value / freq.value / 2 * 100, "That halves the wavelength: the full wavelength is from one compression to the next.", 0),
    ]),
    keyWords: ["tuning fork", "note"],
    scene: { groups: [], props: props("tuning-fork"), caption: `A fork at ${freq.value} Hz`, people: c.people },
    diagram: waveDiagram("sound", 2, { source: "fork", wavelength: { label: "λ = ?", ref: "lcm" }, speed: { label: `v = ${sound.value} m/s`, ref: "c" }, frequency: { label: `f = ${freq.value} Hz`, ref: "f" } }),
  });
}

function forkFrequency(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const centimetres = quantity("lcm", "wavelength", onGrid(ctx.rng, 34, 170, 1), "cm");
  const mass = quantity("mass", "mass of the fork", forkMass(sound.value / (centimetres.value / 100)), "g", "distractor");
  const metres = quantity("lm", "wavelength in metres", centimetres.value / 100, "m", "between");
  const freq = quantity("f", "frequency of the fork", sound.value / metres.value, "Hz", "asked");
  const metresShown = forReader(metres.value);
  return finish({
    story: [
      forkOpening(kit, para`The stamp on the ${given(mass)} fork has rubbed away, so ${c.friend.run} measures the sound instead: neighbouring ${key("compressions")} are ${given(centimetres)} apart.`),
      soundLine(kit, sound),
    ],
    question: ctx.rng.pick([para`What is the ${asked("frequency")} of the fork?`, para`How many times a second does the fork ${asked("vibrate")}?`]),
    quantities: [sound, centimetres, mass, metres, freq],
    asked: freq,
    equations: [equation("wavelength in metres = centimetres ÷ 100", ["lm", "lcm"], (v) => v.lm * 100 - v.lcm), equation(WAVE_EQUATION, ["c", "f", "lm"], (v) => v.c - v.f * v.lm)],
    relations: relations("frequency = speed ÷ wavelength, with the wavelength in metres", ["frequency = speed ÷ the wavelength in centimetres", "The speed is in metres a second, so the wavelength has to be in metres too."], ["frequency = speed × wavelength", "That multiplies. The frequency is the speed divided by the wavelength."]),
    steps: [
      { ...step("The speed is in metres a second, so change the wavelength to metres first.", `${num(centimetres.value)} ÷ 100`, metres.value, "m", "lm"), wrong: [[`${num(centimetres.value)} × 100`, "A metre is bigger than a centimetre, so there are fewer metres: divide."]] },
      { ...step("The wave equation gives the frequency as the speed divided by the wavelength.", `${num(sound.value)} ÷ ${num(metresShown)}`, freq.value, "Hz", "f"), show: "v = f × λ, so f = v ÷ λ", wrong: [[`${num(metresShown)} ÷ ${num(sound.value)}`, "That is upside down: the speed goes on top."]] },
    ],
    idea: "The shorter the waves at a given speed, the more of them pass each second: f = v ÷ λ.",
    hints: ["Do the speed and the wavelength use the same unit of length?", "Change centimetres to metres first.", "Frequency = speed ÷ wavelength."],
    mistakes: mistakesFor(freq.value, [
      mistake(sound.value / centimetres.value, "That puts the wavelength in centimetres against a speed in metres a second. Change it to metres first.", 0),
      mistake(sound.value * metres.value, "That multiplies. The frequency is the speed divided by the wavelength.", 1),
      mistake(metres.value / sound.value, "That is upside down: it is the time for one vibration, not the number each second.", 1),
    ]),
    keyWords: ["tuning fork", "compressions"],
    scene: { groups: [], props: props("tuning-fork"), caption: `Compressions ${centimetres.value} cm apart`, people: c.people },
    diagram: waveDiagram("sound", 2, { source: "fork", wavelength: { label: `λ = ${centimetres.value} cm`, ref: "lcm" }, speed: { label: `v = ${sound.value} m/s`, ref: "c" }, frequency: { label: "f = ?", ref: "f" } }),
  });
}

/** Sound is a little faster in a warm room: 331.3 m/s plus 0.606 for each degree. */
const warmAirSpeed = (celsius: number) => 331.3 + 0.606 * celsius;

function forkSpeed(kit: Kit): Draft {
  const { ctx, c } = kit;
  const freq = quantity("f", "frequency of the fork", onGrid(ctx.rng, 220, 1000, 10), "Hz");
  const temperature = quantity("temp", "temperature of the room", onGrid(ctx.rng, 8, 34, 1), "degC", "distractor");
  const centimetres = quantity("lcm", "wavelength", Math.round((warmAirSpeed(temperature.value) / freq.value) * 100), "cm");
  const metres = quantity("lm", "wavelength in metres", centimetres.value / 100, "m", "between");
  const speed = quantity("speed", "speed of sound in the room", freq.value * metres.value, "ms", "asked");
  const metresShown = forReader(metres.value);
  return finish({
    story: [
      forkOpening(kit, para`The fork is stamped ${given(freq)}, and the room is at ${given(temperature)}.`),
      para`${c.friend.run} ${c.friend.does("measure")} the distance between neighbouring ${key("compressions")} of the note and finds ${given(centimetres)}.`,
    ],
    question: ctx.rng.pick([para`How fast does ${asked("sound")} travel through the room?`, para`What is the ${asked("speed")} of the note, in metres a second?`]),
    quantities: [freq, temperature, centimetres, metres, speed],
    asked: speed,
    equations: [equation("wavelength in metres = centimetres ÷ 100", ["lm", "lcm"], (v) => v.lm * 100 - v.lcm), equation(WAVE_EQUATION, ["speed", "f", "lm"], (v) => v.speed - v.f * v.lm)],
    relations: relations(WAVE_EQUATION, ["speed = frequency × wavelength in centimetres", "A speed in metres a second needs the wavelength in metres."], ["speed = frequency ÷ wavelength", "That divides. Each second f wavelengths pass, each λ long, so multiply."]),
    steps: [
      { ...step("A speed in metres a second needs the wavelength in metres.", `${num(centimetres.value)} ÷ 100`, metres.value, "m", "lm"), wrong: [[`${num(centimetres.value)} × 100`, "A metre is bigger than a centimetre, so there are fewer metres: divide."]] },
      { ...step("The wave moves f wavelengths each second, so the speed is the frequency times the wavelength.", `${num(freq.value)} × ${num(metresShown)}`, speed.value, "ms", "speed"), show: "v = f × λ", wrong: [[`${num(freq.value)} ÷ ${num(metresShown)}`, "The speed is f times λ: multiply."]] },
    ],
    idea: "Measuring both the frequency and the wavelength of a note gives the speed of the sound: v = f × λ.",
    hints: ["Which of the numbers does the speed not depend on?", "Put the wavelength in metres.", "Speed = frequency × wavelength."],
    mistakes: mistakesFor(speed.value, [
      mistake(freq.value * centimetres.value, "That leaves the wavelength in centimetres, so the answer is a hundred times too big for metres a second.", 0),
      mistake(freq.value / metres.value, "That divides the frequency by the wavelength. The speed is their product.", 1),
      mistake(freq.value * metres.value * 2, "That doubles the speed: the neighbouring-compression distance is already a whole wavelength.", 1),
    ]),
    keyWords: ["tuning fork", "compressions"],
    scene: { groups: [], props: props("tuning-fork"), caption: `A fork at ${freq.value} Hz, compressions ${centimetres.value} cm apart`, people: c.people },
    diagram: waveDiagram("sound", 2, { source: "fork", wavelength: { label: `λ = ${centimetres.value} cm`, ref: "lcm" }, speed: { label: "v = ?", ref: "speed" }, frequency: { label: `f = ${freq.value} Hz`, ref: "f" } }),
  });
}

const fork = (kit: Kit): Draft => kit.ctx.rng.pick([forkWavelength, forkFrequency, forkSpeed])(kit);

/* A loudspeaker playing a pure tone: kilohertz to hertz, wavelength in centimetres, and the period. */

function speakerOpening({ c, w }: Kit, power: Quantity): Paragraph {
  return para`${c.friend.run} ${c.friend.does("play")} a pure test tone through ${aOrAn(power)} ${given(power)} loudspeaker ${w.at}.`;
}

function speakerWavelength(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const power = quantity("power", "power of the loudspeaker", onGrid(ctx.rng, 10, 120, 5), "W", "distractor");
  const kilohertz = quantity("fkhz", "frequency of the tone", onGrid(ctx.rng, 2, 9, 0.5), "kHz");
  const hertz = quantity("fhz", "frequency in hertz", kilohertz.value * PER_KILO, "Hz", "between");
  const metres = quantity("lm", "wavelength in metres", sound.value / hertz.value, "m", "between");
  const centimetres = quantity("lcm", "wavelength", metres.value * 100, "cm", "asked");
  const metresShown = forReader(metres.value);
  return finish({
    story: [speakerOpening(kit, power), para`Its ${key("tone")} is ${given(kilohertz)}. ${soundLine(kit, sound)}`],
    question: ctx.rng.pick([para`What is the ${asked("wavelength")} of the tone, in centimetres?`, para`How long, in centimetres, is one ${asked("wave")} of the tone?`]),
    quantities: [sound, power, kilohertz, hertz, metres, centimetres],
    asked: centimetres,
    equations: [equation("frequency in hertz = kilohertz × 1000", ["fhz", "fkhz"], (v) => v.fhz - v.fkhz * PER_KILO), equation(WAVE_EQUATION, ["c", "fhz", "lm"], (v) => v.c - v.fhz * v.lm), equation("wavelength in centimetres = metres × 100", ["lcm", "lm"], (v) => v.lcm - v.lm * 100)],
    relations: relations("wavelength = speed ÷ frequency in hertz, then metres to centimetres", ["wavelength = speed ÷ the number of kilohertz", "The speed is in metres a second, so the frequency has to be in hertz first."], ["wavelength = speed × frequency", "That multiplies. The wavelength is the speed divided by the frequency."]),
    steps: [
      { ...step("A kilohertz is 1000 hertz, so change the frequency to hertz.", `${num(kilohertz.value)} × 1000`, hertz.value, "Hz", "fhz"), wrong: [[`${num(kilohertz.value)} ÷ 1000`, "A kilohertz is the bigger unit, so there are more hertz: multiply."]] },
      { ...step("The wave equation gives the wavelength, in metres, as the speed divided by the frequency.", `${num(sound.value)} ÷ ${num(hertz.value)}`, metres.value, "m", "lm"), show: "v = f × λ, so λ = v ÷ f", wrong: [[`${num(sound.value)} ÷ ${num(kilohertz.value)}`, "The frequency has to be in hertz here, not kilohertz."]] },
      { ...step("There are 100 centimetres in a metre.", `${num(metresShown)} × 100`, centimetres.value, "cm", "lcm"), wrong: [[`${num(metresShown)} ÷ 100`, "A centimetre is the smaller unit, so there are more of them: multiply."]] },
    ],
    idea: "A higher note has a shorter wave: at a fixed speed of sound the wavelength is v ÷ f.",
    hints: ["The wave equation wants the frequency in hertz.", "Change kilohertz to hertz, then find the wavelength in metres.", "Multiply by 100 for centimetres."],
    mistakes: mistakesFor(centimetres.value, [
      mistake((sound.value / kilohertz.value) * 100, "That uses the frequency in kilohertz without changing it to hertz.", 1),
      mistake(metres.value, "That is the wavelength in metres. The question asks for centimetres.", 2),
      mistake((sound.value / hertz.value) * 1000, "That changes metres to millimetres, not centimetres: a metre is 100 centimetres.", 2),
    ]),
    keyWords: ["loudspeaker", "tone"],
    scene: { groups: [], props: props("loudspeaker"), caption: `A tone at ${kilohertz.value} kHz`, people: c.people },
    diagram: waveDiagram("sound", 3, { wavelength: { label: "λ = ?", ref: "lcm" }, speed: { label: `v = ${sound.value} m/s`, ref: "c" }, frequency: { label: `f = ${kilohertz.value} kHz`, ref: "fkhz" } }),
  });
}

function speakerPeriod(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const power = quantity("power", "power of the loudspeaker", onGrid(ctx.rng, 10, 120, 5), "W", "distractor");
  const freq = quantity("f", "frequency of the tone", onGrid(ctx.rng, 100, 900, 10), "Hz");
  const period = quantity("period", "time for one vibration", 1 / freq.value, "s", "asked");
  return finish({
    story: [speakerOpening(kit, power), para`Its ${key("tone")} is ${given(freq)}. ${soundLine(kit, sound)}`],
    question: ctx.rng.pick([para`How long does one ${asked("vibration")} of the speaker's cone take, in seconds?`, para`What is the ${asked("period")} of the tone, in seconds?`]),
    quantities: [sound, power, freq, period],
    asked: period,
    equations: [equation("period = 1 ÷ frequency", ["period", "f"], (v) => v.period * v.f - 1)],
    relations: relations("period = 1 ÷ frequency", ["period = frequency ÷ speed of sound", "That mixes the frequency with the speed of sound, which the period doesn't depend on."], ["period = frequency", "The frequency is how many vibrations each second; the period is how long one takes."]),
    steps: [{ ...step("The frequency counts vibrations each second, so one vibration takes its reciprocal.", `1 ÷ ${num(freq.value)}`, period.value, "s", "period"), show: "T = 1 ÷ f", wrong: [[`${num(freq.value)} ÷ 1`, "That is the frequency again. The period is one divided by it."], [`${num(sound.value)} ÷ ${num(freq.value)}`, "That is the wavelength in metres. The period is one divided by the frequency."]] }],
    idea: "The period and the frequency are reciprocals: f vibrations each second means each one takes 1 ÷ f seconds.",
    hints: ["Is the speed of sound needed to find how long one vibration takes?", "If there are f vibrations in a second, how long is each?", "T = 1 ÷ f."],
    mistakes: mistakesFor(period.value, [
      mistake(sound.value / freq.value, "That is the wavelength in metres, not a time. The period is 1 ÷ f.", 0),
      mistake(freq.value, "That is the frequency, not the time for one vibration.", 0),
    ]),
    keyWords: ["loudspeaker", "tone"],
    scene: { groups: [], props: props("loudspeaker"), caption: `A tone at ${freq.value} Hz`, people: c.people },
    diagram: waveDiagram("sound", 3, { frequency: { label: `f = ${freq.value} Hz`, ref: "f" } }),
  });
}

function speakerFrequency(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const power = quantity("power", "power of the loudspeaker", onGrid(ctx.rng, 10, 120, 5), "W", "distractor");
  const centimetres = quantity("lcm", "wavelength", onGrid(ctx.rng, 5, 60, 1), "cm");
  const metres = quantity("lm", "wavelength in metres", centimetres.value / 100, "m", "between");
  const freq = quantity("f", "frequency of the tone", sound.value / metres.value, "Hz", "asked");
  const metresShown = forReader(metres.value);
  return finish({
    story: [speakerOpening(kit, power), para`A microphone shows that neighbouring ${key("crests")} of its tone are ${given(centimetres)} apart. ${soundLine(kit, sound)}`],
    question: ctx.rng.pick([para`What is the ${asked("frequency")} of the tone?`, para`How many ${asked("vibrations")} a second does the speaker make?`]),
    quantities: [sound, power, centimetres, metres, freq],
    asked: freq,
    equations: [equation("wavelength in metres = centimetres ÷ 100", ["lm", "lcm"], (v) => v.lm * 100 - v.lcm), equation(WAVE_EQUATION, ["c", "f", "lm"], (v) => v.c - v.f * v.lm)],
    relations: relations("frequency = speed ÷ wavelength, with the wavelength in metres", ["frequency = speed ÷ the wavelength in centimetres", "The speed is in metres a second, so the wavelength has to be in metres."], ["frequency = wavelength ÷ speed", "That is upside down: it is the time for one wave, not the number each second."]),
    steps: [
      { ...step("The speed is in metres a second, so change the wavelength to metres.", `${num(centimetres.value)} ÷ 100`, metres.value, "m", "lm"), wrong: [[`${num(centimetres.value)} × 100`, "A metre is bigger than a centimetre, so there are fewer metres: divide."]] },
      { ...step("The wave equation gives the frequency as the speed divided by the wavelength.", `${num(sound.value)} ÷ ${num(metresShown)}`, freq.value, "Hz", "f"), show: "v = f × λ, so f = v ÷ λ", wrong: [[`${num(metresShown)} ÷ ${num(sound.value)}`, "That is upside down: the speed goes on top."]] },
    ],
    idea: "Shorter waves at the same speed mean more of them go by each second: f = v ÷ λ.",
    hints: ["Do the speed and the wavelength use the same unit of length?", "Change the wavelength to metres.", "Frequency = speed ÷ wavelength."],
    mistakes: mistakesFor(freq.value, [
      mistake(sound.value / centimetres.value, "That divides by the wavelength in centimetres. Change it to metres first.", 0),
      mistake(sound.value * metres.value, "That multiplies. The frequency is the speed divided by the wavelength.", 1),
      mistake(sound.value / (2 * metres.value), "That halves the frequency: the crest-to-crest distance is the whole wavelength.", 1),
    ]),
    keyWords: ["loudspeaker", "crests"],
    scene: { groups: [], props: props("loudspeaker"), caption: `Crests ${centimetres.value} cm apart`, people: c.people },
    diagram: waveDiagram("sound", 3, { wavelength: { label: `λ = ${centimetres.value} cm`, ref: "lcm" }, speed: { label: `v = ${sound.value} m/s`, ref: "c" }, frequency: { label: "f = ?", ref: "f" } }),
  });
}

const speaker = (kit: Kit): Draft => kit.ctx.rng.pick([speakerWavelength, speakerPeriod, speakerFrequency])(kit);

const SPEED_BUILDERS: Record<SpeedFrame, (kit: Kit) => Draft> = { buoy, radio, fork, speaker };

const waveSpeed: Generator = {
  id: "high.waves.wave-speed",
  level: "high",
  topic: TOPIC,
  title: "Speed, frequency, wavelength",
  frames: ["buoy", "radio", "fork", "speaker"],
  frameWorlds: { buoy: BUOY_WORLDS },
  make: (ctx, frame) => SPEED_BUILDERS[frame as SpeedFrame](kitFor(ctx)),
};


/* ---------- Echoes and timing ---------- */

type EchoFrame = "cliff" | "wall" | "thunder" | "sonar";

/** Speed of sound in sea water: a typical textbook value (about 1500 m/s), stated in the story that needs it. */
const SPEED_OF_SOUND_IN_SEA = 1500;

/** A pulse out to a reflector and back (thunder is heard one way), with the distance and the time marked. */
const echoDiagram = (surface: "cliff" | "wall" | "seabed" | "storm", distance: { label: string; ref?: string }, time: { label: string; ref?: string }, speed?: { label: string; ref?: string }): Diagram => waveDiagram("sound", 3, { echo: { surface, distance, time, ...(speed ? { speed } : {}) } });

function cliffDistance(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const echo = quantity("echo", "time for the echo to come back", onGrid(ctx.rng, 0.2, 5.5, 0.1), "s");
  const height = quantity("height", "height of the cliff", onGrid(ctx.rng, 40, 150, 10), "m", "distractor");
  const path = quantity("path", "distance the sound travels", sound.value * echo.value, "m", "between");
  const dist = quantity("dist", "distance to the cliff", path.value / 2, "m", "asked");
  const pathShown = forReader(path.value);
  return finish({
    story: [
      para`${c.friend.run} ${c.friend.does("stand")} facing ${aOrAn(height)} ${given(height)} cliff across the valley and ${c.friend.does("send")} one sharp click out from a loudspeaker.`,
      para`The ${key("echo")} comes back ${given(echo)} later. ${soundLine(kit, sound)}`,
    ],
    question: ctx.rng.pick([para`How far away is the ${asked("cliff")}?`, para`What is the ${asked("distance")} from the loudspeaker to the cliff face?`]),
    quantities: [sound, echo, height, path, dist],
    asked: dist,
    equations: [equation("distance travelled = speed × time", ["path", "c", "echo"], (v) => v.path - v.c * v.echo), equation("the sound goes there and back, so distance = path ÷ 2", ["dist", "path"], (v) => v.dist * 2 - v.path)],
    relations: relations("distance to the cliff = speed × time ÷ 2", ["distance to the cliff = speed × time", "That is how far the sound travelled out and back, twice the distance to the cliff."], ["distance to the cliff = speed ÷ time", "That has the wrong units: distance is speed times time."]),
    steps: [
      { ...step("The sound travels at its speed for the whole time of the echo.", `${num(sound.value)} × ${num(echo.value)}`, path.value, "m", "path"), show: "distance = speed × time", wrong: [[`${num(sound.value)} ÷ ${num(echo.value)}`, "Distance is speed times time, not divided by it."]] },
      { ...step("That is the way out and the way back, so the cliff is half as far.", `${num(pathShown)} ÷ 2`, dist.value, "m", "dist"), wrong: [[`${num(pathShown)} × 2`, "The sound crossed the gap twice, so halve the path."]] },
    ],
    idea: "An echo's journey is out and back, so the distance to the reflector is half of the speed times the echo time.",
    hints: ["How far does the sound travel in the time before the echo returns?", "Did the sound cover that distance in one direction only?", "The path is there and back, so take half of it."],
    mistakes: mistakesFor(dist.value, [
      mistake(path.value, "That is the whole path, out and back. The cliff is half of it away.", 1),
      mistake(path.value / 4, "That halves twice. The path is halved once, for out and back.", 1),
      mistake(sound.value / echo.value, "That divides the speed by the time. The distance is the speed times the time.", 0),
    ]),
    keyWords: ["cliff", "echo"],
    scene: { groups: [], props: props("loudspeaker"), caption: `An echo after ${echo.value} s`, people: c.people },
    diagram: echoDiagram("cliff", { label: "?", ref: "dist" }, { label: `${echo.value} s`, ref: "echo" }),
  });
}

function cliffTime(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const gap = quantity("d", "distance to the cliff", onGrid(ctx.rng, 60, 1200, 10), "m");
  const height = quantity("height", "height of the cliff", onGrid(ctx.rng, 40, 150, 10), "m", "distractor");
  const path = quantity("path", "distance the sound travels", gap.value * 2, "m", "between");
  const echo = quantity("echo", "time for the echo to come back", path.value / sound.value, "s", "asked");
  return finish({
    story: [
      para`${c.friend.run} ${c.friend.does("stand")} ${given(gap)} from the foot of ${aOrAn(height)} ${given(height)} cliff and ${c.friend.does("send")} one sharp click out from a loudspeaker.`,
      para`The sound bounces back off the rock face. ${soundLine(kit, sound)}`,
    ],
    question: ctx.rng.pick([para`How many seconds after the click does the ${asked("echo")} return?`, para`How long is the ${asked("delay")} before the echo reaches ${c.friend.them}?`]),
    quantities: [sound, gap, height, path, echo],
    asked: echo,
    equations: [equation("the sound goes there and back, so path = 2 × distance", ["path", "d"], (v) => v.path - 2 * v.d), equation("time = distance travelled ÷ speed", ["echo", "path", "c"], (v) => v.echo * v.c - v.path)],
    relations: relations("time = 2 × distance ÷ speed", ["time = distance ÷ speed", "That is the time for the sound to reach the cliff, not to come back."], ["time = 2 × speed ÷ distance", "That is upside down: a longer distance takes longer."]),
    steps: [
      { ...step("The sound goes to the cliff and back, so it covers the distance twice.", `2 × ${num(gap.value)}`, path.value, "m", "path"), wrong: [[`${num(gap.value)}`, "That is only the way out; the echo has to come back too."]] },
      { ...step("Time is the distance divided by the speed.", `${num(path.value)} ÷ ${num(sound.value)}`, echo.value, "s", "echo"), show: "time = distance ÷ speed", wrong: [[`${num(path.value)} × ${num(sound.value)}`, "Time is the distance divided by the speed, not multiplied."]] },
    ],
    idea: "The echo's journey is out and back, so its path is twice the distance to the reflector.",
    hints: ["How far does the sound travel altogether before it is heard again?", "It goes to the cliff and returns.", "Time = distance ÷ speed, with the whole path."],
    mistakes: mistakesFor(echo.value, [
      mistake(gap.value / sound.value, "That is the time to reach the cliff only. The echo has to come back as well.", 0),
      mistake((gap.value * 4) / sound.value, "That doubles the path twice. Out and back is twice the distance, once.", 0),
      mistake(path.value * sound.value, "That multiplies. The time is the distance divided by the speed.", 1),
    ]),
    keyWords: ["cliff", "loudspeaker"],
    scene: { groups: [], props: props("loudspeaker"), caption: `A cliff ${gap.value} m away`, people: c.people },
    diagram: echoDiagram("cliff", { label: `${gap.value} m`, ref: "d" }, { label: "?", ref: "echo" }),
  });
}

const cliff = (kit: Kit): Draft => kit.ctx.rng.pick([cliffDistance, cliffTime])(kit);

/** An echo from a long wall, to measure the speed of sound itself. */
function wall(kit: Kit): Draft {
  const { ctx, c } = kit;
  const gap = quantity("d", "distance to the wall", onGrid(ctx.rng, 200, 600, 10), "m");
  const trueSpeed = warmAirSpeed(between(ctx.rng, 5, 30));
  const echo = quantity("echo", "time for the echo to come back", Number(((2 * gap.value) / trueSpeed).toFixed(2)), "s");
  const height = quantity("height", "height of the wall", onGrid(ctx.rng, 4, 12, 1), "m", "distractor");
  const path = quantity("path", "distance the sound travels", gap.value * 2, "m", "between");
  const speed = quantity("speed", "speed of sound", path.value / echo.value, "ms", "asked");
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, stands ${given(gap)} from a long, ${given(height)} wall and sets off a loud clap on a loudspeaker.`,
      para`A stopwatch shows that the ${key("echo")} reaches ${c.local.them} ${given(echo)} after the clap.`,
    ],
    question: ctx.rng.pick([para`What does this give for the ${asked("speed of sound")} in the air?`, para`How fast is ${asked("sound")} travelling today, in metres a second?`]),
    quantities: [gap, echo, height, path, speed],
    asked: speed,
    equations: [equation("the sound goes there and back, so path = 2 × distance", ["path", "d"], (v) => v.path - 2 * v.d), equation("speed = distance travelled ÷ time", ["speed", "path", "echo"], (v) => v.speed * v.echo - v.path)],
    relations: relations("speed = 2 × distance ÷ time", ["speed = distance ÷ time", "That uses only the way out, but the timed echo went out and back."], ["speed = time ÷ distance", "That is upside down, and has the wrong units for a speed."]),
    steps: [
      { ...step("The echo went to the wall and back, so the sound covered the distance twice.", `2 × ${num(gap.value)}`, path.value, "m", "path"), wrong: [[`${num(gap.value)}`, "That is only the way out; the timed echo came back too."]] },
      { ...step("Speed is the distance travelled divided by the time.", `${num(path.value)} ÷ ${num(echo.value)}`, speed.value, "ms", "speed"), show: "speed = distance ÷ time", wrong: [[`${num(path.value)} × ${num(echo.value)}`, "Speed is distance divided by time, not multiplied."]] },
    ],
    idea: "Timing an echo from a known distance measures the speed of sound: twice the distance, divided by the time.",
    hints: ["How far did the sound travel in the time measured?", "The echo went there and came back.", "Speed = distance ÷ time."],
    mistakes: mistakesFor(speed.value, [
      mistake(gap.value / echo.value, "That uses only the distance to the wall. The sound travelled out and back, twice that.", 0),
      mistake((gap.value * 4) / echo.value, "That doubles the path twice. Out and back is twice the distance, once.", 0),
      mistake(echo.value / path.value, "That is upside down: the speed is the distance divided by the time.", 1),
    ]),
    keyWords: ["wall", "echo"],
    scene: { groups: [], props: props("loudspeaker"), caption: `An echo after ${echo.value} s from ${gap.value} m`, people: c.people },
    diagram: echoDiagram("wall", { label: `${gap.value} m`, ref: "d" }, { label: `${echo.value} s`, ref: "echo" }, { label: "v = ?", ref: "speed" }),
  });
}

function thunderDistance(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const delay = quantity("delay", "gap between flash and thunder", between(ctx.rng, 3, 45), "s");
  const mast = quantity("mast", "height of the mast", onGrid(ctx.rng, 40, 240, 10), "m", "distractor");
  const metres = quantity("metres", "distance in metres", sound.value * delay.value, "m", "between");
  const km = quantity("dist", "distance to the mast", metres.value / 1000, "km", "asked");
  const metresShown = forReader(metres.value);
  return finish({
    story: [
      para`Through the window, ${c.friend.run} ${c.friend.does("watch")} a storm roll in over the hill, where ${aOrAn(mast)} ${given(mast)} radio mast stands against the sky.`,
      para`Lightning strikes the mast. The flash arrives at once, and the ${key("thunder")} follows ${given(delay)} later. ${soundLine(kit, sound)}`,
    ],
    question: ctx.rng.pick([para`How far away, in kilometres, is the ${asked("mast")}?`, para`What is the ${asked("distance")} to the lightning strike, in kilometres?`]),
    quantities: [sound, delay, mast, metres, km],
    asked: km,
    equations: [equation("distance = speed × time", ["metres", "c", "delay"], (v) => v.metres - v.c * v.delay), equation("kilometres = metres ÷ 1000", ["dist", "metres"], (v) => v.dist * 1000 - v.metres)],
    relations: relations("distance = speed of sound × the wait, then metres to kilometres", ["distance = speed of light × the wait", "The flash is seen at once, but the wait is for the thunder, which travels at the speed of sound."], ["distance = speed of sound ÷ the wait", "That divides. The thunder covers the distance in the wait, so distance = speed × time."]),
    steps: [
      { ...step("The flash arrives almost instantly, so the wait is the thunder's travel time at the speed of sound.", `${num(sound.value)} × ${num(delay.value)}`, metres.value, "m", "metres"), show: "distance = speed × time", wrong: [[`${num(sound.value)} ÷ ${num(delay.value)}`, "Distance is speed times time, not divided by it."]] },
      { ...step("Change metres to kilometres.", `${num(metresShown)} ÷ 1000`, km.value, "km", "dist"), wrong: [[`${num(metresShown)} × 1000`, "A kilometre is the bigger unit, so there are fewer of them: divide."]] },
    ],
    idea: "Light reaches you almost at once, so the wait for thunder is the time the sound takes: about three seconds for each kilometre.",
    hints: ["Which of the two, the flash or the thunder, takes the time you counted?", "Distance = speed × time, in metres.", "Divide by 1000 for kilometres."],
    mistakes: mistakesFor(km.value, [
      mistake(metres.value, "That is in metres. The question asks for kilometres, so divide by 1000.", 1),
      mistake(metres.value / 2000, "That halves the distance as if for an echo. Thunder makes a one-way trip.", 1),
      mistake(sound.value / delay.value / 1000, "That divides the speed by the wait. The distance is the speed times the wait.", 0),
    ]),
    keyWords: ["thunder", "radio mast"],
    scene: { groups: [], props: props("radio-mast"), caption: `Thunder ${delay.value} s after the flash`, people: c.people },
    diagram: echoDiagram("storm", { label: "?", ref: "dist" }, { label: `${delay.value} s`, ref: "delay" }),
  });
}

function thunderTime(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const km = quantity("d", "distance to the mast", onGrid(ctx.rng, 0.5, 12, 0.1), "km");
  const mast = quantity("mast", "height of the mast", onGrid(ctx.rng, 40, 240, 10), "m", "distractor");
  const metres = quantity("metres", "distance in metres", km.value * 1000, "m", "between");
  const delay = quantity("delay", "gap between flash and thunder", metres.value / sound.value, "s", "asked");
  return finish({
    story: [
      para`Through the window, ${c.friend.run} ${c.friend.does("watch")} a storm roll in over the hill, where ${aOrAn(mast)} ${given(mast)} radio mast stands ${given(km)} away.`,
      para`Lightning strikes the mast and the flash reaches ${c.friend.them} at once. ${soundLine(kit, sound)}`,
    ],
    question: ctx.rng.pick([para`How many seconds after the flash does the ${asked("thunder")} arrive?`, para`How many seconds must ${c.friend.run} ${asked("wait")} to hear it?`]),
    quantities: [sound, km, mast, metres, delay],
    asked: delay,
    equations: [equation("metres = kilometres × 1000", ["metres", "d"], (v) => v.metres - v.d * 1000), equation("time = distance ÷ speed", ["delay", "metres", "c"], (v) => v.delay * v.c - v.metres)],
    relations: relations("time = distance in metres ÷ speed of sound", ["time = distance in kilometres ÷ speed of sound", "The speed is in metres a second, so the distance has to be in metres too."], ["time = speed of sound ÷ distance", "That is upside down: a farther strike means a longer wait."]),
    steps: [
      { ...step("The speed is in metres a second, so change kilometres to metres.", `${num(km.value)} × 1000`, metres.value, "m", "metres"), wrong: [[`${num(km.value)} ÷ 1000`, "A metre is the smaller unit, so there are more of them: multiply."]] },
      { ...step("The thunder travels the distance at the speed of sound.", `${num(metres.value)} ÷ ${num(sound.value)}`, delay.value, "s", "delay"), show: "time = distance ÷ speed", wrong: [[`${num(metres.value)} × ${num(sound.value)}`, "Time is distance divided by speed, not multiplied."]] },
    ],
    idea: "The flash is seen at once; the thunder takes distance ÷ speed seconds to arrive, about three seconds for each kilometre.",
    hints: ["Use the same unit of length for the distance and the speed.", "Change kilometres to metres.", "Time = distance ÷ speed."],
    mistakes: mistakesFor(delay.value, [
      mistake(km.value / sound.value, "That leaves the distance in kilometres against a speed in metres a second.", 0),
      mistake((metres.value * 2) / sound.value, "That doubles the path as if for an echo. Thunder makes a one-way trip.", 1),
      mistake(metres.value * sound.value, "That multiplies. The time is the distance divided by the speed.", 1),
    ]),
    keyWords: ["thunder", "radio mast"],
    scene: { groups: [], props: props("radio-mast"), caption: `A strike ${km.value} km away`, people: c.people },
    diagram: echoDiagram("storm", { label: `${km.value} km`, ref: "d" }, { label: "?", ref: "delay" }),
  });
}

/** Two thunder waits, minutes apart, give how fast a storm is closing in. */
function stormSpeed(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sound = soundSpeed();
  const first = quantity("first", "first wait for thunder", between(ctx.rng, 24, 40), "s");
  const second = quantity("second", "second wait for thunder", first.value - between(ctx.rng, 10, 20), "s");
  const minutes = quantity("minutes", "time between the two flashes", ctx.rng.pick([10, 12, 15, 20, 30]), "min");
  const mast = quantity("mast", "height of the mast", onGrid(ctx.rng, 40, 240, 10), "m", "distractor");
  const farKm = quantity("far", "distance at the first flash", (sound.value * first.value) / 1000, "km", "between");
  const nearKm = quantity("near", "distance at the second flash", (sound.value * second.value) / 1000, "km", "between");
  const speed = quantity("speed", "speed of the storm", (farKm.value - nearKm.value) / (minutes.value / 60), "kmh", "asked");
  const farShown = forReader(farKm.value);
  const nearShown = forReader(nearKm.value);
  return finish({
    story: [
      para`A storm is heading straight for the hill, where ${aOrAn(mast)} ${given(mast)} radio mast stands. ${c.friend.run} ${c.friend.does("count")} the seconds between flash and thunder: ${given(first)} for one flash, and ${given(second)} for another, ${given(minutes)} later.`,
      para`Light arrives at once. ${soundLine(kit, sound)}`,
    ],
    question: ctx.rng.pick([para`How fast, in kilometres an hour, is the storm ${asked("approaching")}?`, para`At what ${asked("speed")} is the storm moving towards ${c.friend.them}, in kilometres an hour?`]),
    quantities: [sound, first, second, minutes, mast, farKm, nearKm, speed],
    asked: speed,
    equations: [
      equation("first distance = speed of sound × first wait ÷ 1000", ["far", "c", "first"], (v) => v.far * 1000 - v.c * v.first),
      equation("second distance = speed of sound × second wait ÷ 1000", ["near", "c", "second"], (v) => v.near * 1000 - v.c * v.second),
      equation("storm speed = distance closed ÷ time in hours", ["speed", "far", "near", "minutes"], (v) => (v.speed * v.minutes) / 60 - (v.far - v.near)),
    ],
    relations: relations("speed = (first distance − second distance) ÷ time between, in hours", ["speed = (first wait − second wait) × speed of sound", "That is a distance in metres, not a speed: it has not been divided by the time between flashes."], ["speed = second distance ÷ time between", "That would be right only for a storm that started at the listener. This one closed the difference between two distances."]),
    steps: [
      { ...step("The thunder from the first flash took the first wait at the speed of sound; change to kilometres.", `${num(sound.value)} × ${num(first.value)} ÷ 1000`, farKm.value, "km", "far"), show: "distance = speed × time", wrong: [[`${num(sound.value)} × ${num(first.value)}`, "That is in metres. Divide by 1000 for kilometres."]] },
      { ...step("The same for the second flash, which was closer.", `${num(sound.value)} × ${num(second.value)} ÷ 1000`, nearKm.value, "km", "near"), wrong: [[`${num(sound.value)} × ${num(second.value)}`, "That is in metres. Divide by 1000 for kilometres."]] },
      { ...step("The storm closed the difference in the time between the flashes, which is a fraction of an hour.", `(${num(farShown)} − ${num(nearShown)}) ÷ (${num(minutes.value)} ÷ 60)`, speed.value, "kmh", "speed"), show: "speed = distance closed ÷ time", wrong: [[`(${num(farShown)} − ${num(nearShown)}) ÷ ${num(minutes.value)}`, "That divides by minutes, which gives kilometres a minute. Use hours for km/h."], [`(${num(farShown)} + ${num(nearShown)}) ÷ (${num(minutes.value)} ÷ 60)`, "The storm moved the difference between the two distances, not their sum."]] },
    ],
    idea: "Each thunder wait gives a distance, 343 m for every second; how much closer the storm came, divided by the time between, is its speed.",
    hints: ["Turn each wait into a distance first.", "The storm moved the difference between the two distances.", "Divide by the time in hours to get kilometres an hour."],
    mistakes: mistakesFor(speed.value, [
      mistake((farKm.value - nearKm.value) / minutes.value, "That divides by minutes. For km/h the time must be in hours.", 2),
      mistake((farKm.value + nearKm.value) / (minutes.value / 60), "That adds the distances. The storm closed the difference between them.", 2),
      mistake(((farKm.value - nearKm.value) * 1000) / (minutes.value / 60), "That leaves the distances in metres, so it is not in kilometres an hour.", 2),
    ]),
    keyWords: ["storm", "radio mast"],
    scene: { groups: [], props: props("radio-mast"), caption: `Thunder after ${first.value} s, then ${second.value} s`, people: c.people },
    diagram: {
      kind: "number-line",
      from: 0,
      to: farKm.value * 1100,
      marks: [{ at: 0, label: "you" }, { at: nearKm.value * 1000, label: "second flash" }, { at: farKm.value * 1000, label: "first flash" }],
      jumps: [{ from: farKm.value * 1000, to: nearKm.value * 1000, label: `closes in ${minutes.value} min` }],
    },
  });
}

const thunder = (kit: Kit): Draft => kit.ctx.rng.pick([thunderDistance, thunderTime, stormSpeed])(kit);

/** A survey boat's sonar: the ping goes down and comes back from the seabed. */
function sonarOpening({ c }: Kit, boat: Quantity): Paragraph {
  return para`${c.local.name}, ${c.local.role}, steers ${aOrAn(boat)} ${given(boat)} survey boat out of the harbour and past the end of the quay.`;
}

const seaSpeed = () => quantity("c", "speed of sound in sea water", SPEED_OF_SOUND_IN_SEA, "ms");

function sonarDepth(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sea = seaSpeed();
  const boat = quantity("boat", "length of the boat", onGrid(ctx.rng, 10, 30, 1), "m", "distractor");
  const echo = quantity("echo", "time for the ping to come back", onGrid(ctx.rng, 0.02, 0.4, 0.01), "s");
  const path = quantity("path", "distance the ping travels", sea.value * echo.value, "m", "between");
  const depth = quantity("depth", "depth of the water", path.value / 2, "m", "asked");
  const pathShown = forReader(path.value);
  return finish({
    story: [sonarOpening(kit, boat), para`Its sonar sends a ping straight down, and the ${key("echo")} from the seabed returns ${given(echo)} later. Sound travels through sea water at about ${given(sea)}.`],
    question: ctx.rng.pick([para`How ${asked("deep")} is the water under the boat?`, para`What is the ${asked("depth")} of the seabed below the sonar?`]),
    quantities: [sea, boat, echo, path, depth],
    asked: depth,
    equations: [equation("distance travelled = speed × time", ["path", "c", "echo"], (v) => v.path - v.c * v.echo), equation("the ping goes down and back, so depth = path ÷ 2", ["depth", "path"], (v) => v.depth * 2 - v.path)],
    relations: relations("depth = speed × time ÷ 2", ["depth = speed × time", "That is how far the ping travelled down and back, twice the depth."], ["depth = speed of sound in air × time ÷ 2", "The ping travels through sea water, where sound is much faster than in air."]),
    steps: [
      { ...step("The ping travels at the speed of sound in sea water for the whole time.", `${num(sea.value)} × ${num(echo.value)}`, path.value, "m", "path"), show: "distance = speed × time", wrong: [[`${num(sea.value)} ÷ ${num(echo.value)}`, "Distance is speed times time, not divided by it."]] },
      { ...step("That is down and back, so the seabed is half as far.", `${num(pathShown)} ÷ 2`, depth.value, "m", "depth"), wrong: [[`${num(pathShown)} × 2`, "The ping covered the depth twice, so halve the path."]] },
    ],
    idea: "A sonar ping goes down and back, so the depth is half of the speed times the echo time.",
    hints: ["How far does the ping travel altogether in the time before it returns?", "Did it go in one direction only?", "The path is down and back; take half."],
    mistakes: mistakesFor(depth.value, [
      mistake(path.value, "That is the whole path, down and back. The seabed is half of it below.", 1),
      mistake((SPEED_OF_SOUND * echo.value) / 2, "That uses the speed of sound in air. In sea water it travels at about 1500 m/s.", 0),
      mistake(path.value / 4, "That halves twice. Halve once, for down and back.", 1),
    ]),
    keyWords: ["sonar", "echo"],
    scene: { groups: [], props: props("quay-wall"), caption: `A ping back after ${echo.value} s`, people: c.people },
    diagram: echoDiagram("seabed", { label: "?", ref: "depth" }, { label: `${echo.value} s`, ref: "echo" }),
  });
}

function sonarTime(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sea = seaSpeed();
  const boat = quantity("boat", "length of the boat", onGrid(ctx.rng, 10, 30, 1), "m", "distractor");
  const depth = quantity("d", "depth of the water", onGrid(ctx.rng, 15, 300, 5), "m");
  const path = quantity("path", "distance the ping travels", depth.value * 2, "m", "between");
  const echo = quantity("echo", "time for the ping to come back", path.value / sea.value, "s", "asked");
  return finish({
    story: [sonarOpening(kit, boat), para`The chart says the water is ${given(depth)} deep, and a ping from the sonar will bounce off the seabed. Sound travels through sea water at about ${given(sea)}.`],
    question: ctx.rng.pick([para`How many seconds will the ${asked("ping")} take to come back?`, para`How long after it is sent does the ${asked("echo")} return?`]),
    quantities: [sea, boat, depth, path, echo],
    asked: echo,
    equations: [equation("the ping goes down and back, so path = 2 × depth", ["path", "d"], (v) => v.path - 2 * v.d), equation("time = distance travelled ÷ speed", ["echo", "path", "c"], (v) => v.echo * v.c - v.path)],
    relations: relations("time = 2 × depth ÷ speed", ["time = depth ÷ speed", "That is the time to reach the seabed, not to come back."], ["time = 2 × depth × speed", "That multiplies. Time is distance divided by speed."]),
    steps: [
      { ...step("The ping goes down and comes back, so it covers the depth twice.", `2 × ${num(depth.value)}`, path.value, "m", "path"), wrong: [[`${num(depth.value)}`, "That is only the way down; the echo has to come back."]] },
      { ...step("Time is the distance divided by the speed of sound in sea water.", `${num(path.value)} ÷ ${num(sea.value)}`, echo.value, "s", "echo"), show: "time = distance ÷ speed", wrong: [[`${num(path.value)} × ${num(sea.value)}`, "Time is distance divided by speed, not multiplied."]] },
    ],
    idea: "Sound is about four times faster in sea water than in air, but the echo's path is still down and back, twice the depth.",
    hints: ["How far does the ping travel in all?", "Down to the seabed and back up.", "Time = distance ÷ speed."],
    mistakes: mistakesFor(echo.value, [
      mistake(depth.value / sea.value, "That is the time to reach the seabed only. The echo has to come back.", 0),
      mistake(path.value / SPEED_OF_SOUND, "That uses the speed of sound in air. In sea water it is about 1500 m/s.", 1),
      mistake((depth.value * 4) / sea.value, "That doubles the path twice. Down and back is twice the depth, once.", 0),
    ]),
    keyWords: ["sonar", "seabed"],
    scene: { groups: [], props: props("quay-wall"), caption: `Water ${depth.value} m deep`, people: c.people },
    diagram: echoDiagram("seabed", { label: `${depth.value} m`, ref: "d" }, { label: "?", ref: "echo" }),
  });
}

/** The sonar sits under the hull, so the water's depth is the ping's depth plus the sensor's. */
function sonarHull(kit: Kit): Draft {
  const { ctx, c } = kit;
  const sea = seaSpeed();
  const boat = quantity("boat", "length of the boat", onGrid(ctx.rng, 10, 30, 1), "m", "distractor");
  const sensor = quantity("sensor", "depth of the sonar below the surface", onGrid(ctx.rng, 1, 4, 0.5), "m");
  const echo = quantity("echo", "time for the ping to come back", onGrid(ctx.rng, 0.02, 0.4, 0.01), "s");
  const path = quantity("path", "distance the ping travels", sea.value * echo.value, "m", "between");
  const below = quantity("below", "distance from the sonar to the seabed", path.value / 2, "m", "between");
  const depth = quantity("depth", "depth of the water", below.value + sensor.value, "m", "asked");
  const pathShown = forReader(path.value);
  const belowShown = forReader(below.value);
  return finish({
    story: [sonarOpening(kit, boat), para`The sonar is fixed ${given(sensor)} below the surface, under the hull. Its ping returns from the seabed after ${given(echo)}. Sound travels through sea water at about ${given(sea)}.`],
    question: ctx.rng.pick([para`How ${asked("deep")} is the water, from the surface to the seabed?`, para`What is the total ${asked("depth")} of the water at this spot?`]),
    quantities: [sea, boat, sensor, echo, path, below, depth],
    asked: depth,
    equations: [
      equation("distance travelled = speed × time", ["path", "c", "echo"], (v) => v.path - v.c * v.echo),
      equation("the ping goes down and back, so below = path ÷ 2", ["below", "path"], (v) => v.below * 2 - v.path),
      equation("depth = below the sonar + sonar depth", ["depth", "below", "sensor"], (v) => v.depth - v.below - v.sensor),
    ],
    relations: relations("depth = speed × time ÷ 2 + the sonar's depth", ["depth = speed × time ÷ 2", "That is the distance from the sonar to the seabed. The sonar itself sits below the surface."], ["depth = speed × time + the sonar's depth", "The ping went down and back, so its path is twice the distance below the sonar."]),
    steps: [
      { ...step("The ping travels at the speed of sound in sea water for the whole time.", `${num(sea.value)} × ${num(echo.value)}`, path.value, "m", "path"), show: "distance = speed × time", wrong: [[`${num(sea.value)} ÷ ${num(echo.value)}`, "Distance is speed times time, not divided by it."]] },
      { ...step("That is down and back, so the seabed is half as far below the sonar.", `${num(pathShown)} ÷ 2`, below.value, "m", "below"), wrong: [[`${num(pathShown)} × 2`, "The ping covered the distance twice, so halve the path."]] },
      { ...step("The sonar is already below the surface, so add its depth to find the water's depth.", `${num(belowShown)} + ${num(sensor.value)}`, depth.value, "m", "depth"), wrong: [[`${num(belowShown)} − ${num(sensor.value)}`, "The surface is above the sonar, so its depth adds to the water below it."]] },
    ],
    idea: "A ping measures only the water below the sonar; the depth from the surface is that plus how far down the sonar sits.",
    hints: ["First find how far the ping travels down and back.", "Half of that is the distance from the sonar to the seabed.", "The sonar is not at the surface: add its depth."],
    mistakes: mistakesFor(depth.value, [
      mistake(below.value, "That is the distance from the sonar to the seabed. Add the depth of the sonar below the surface.", 2),
      mistake(path.value + sensor.value, "That adds the sonar's depth to the whole path. Halve the path first: the ping went down and back.", 2),
      mistake(below.value - sensor.value, "That subtracts. The surface is above the sonar, so its depth adds.", 2),
    ]),
    keyWords: ["sonar", "seabed"],
    scene: { groups: [], props: props("quay-wall"), caption: `A ping back after ${echo.value} s, sonar ${sensor.value} m down`, people: c.people },
    diagram: echoDiagram("seabed", { label: "?", ref: "depth" }, { label: `${echo.value} s`, ref: "echo" }),
  });
}

const sonar = (kit: Kit): Draft => kit.ctx.rng.pick([sonarDepth, sonarTime, sonarHull])(kit);

const ECHO_BUILDERS: Record<EchoFrame, (kit: Kit) => Draft> = { cliff, wall, thunder, sonar };

const echoes: Generator = {
  id: "high.waves.echoes",
  level: "high",
  topic: TOPIC,
  title: "Echoes and timing",
  frames: ["cliff", "wall", "thunder", "sonar"],
  frameWorlds: { sonar: ["harbour"] },
  make: (ctx, frame) => ECHO_BUILDERS[frame as EchoFrame](kitFor(ctx)),
};


/* ---------- Strings and standing waves ---------- */

type StringFrame = "fundamental" | "harmonic" | "speed" | "fret";

/**
 * Real open strings, as makers publish them: the note in hertz, the thickness in millimetres (wound bass strings
 * are the thickest), and the instrument's usual vibrating length in centimetres and string tension in newtons.
 * A cello's open strings are C 65, G 98, D 147 and A 220 Hz over a 69 cm length; a violin's G 196 and E 659 Hz over 32.5 cm.
 */
type Instrument = { name: string; scale: number[]; tension: [low: number, high: number]; strings: { hz: number; mm: number }[] };

const INSTRUMENTS: Instrument[] = [
  { name: "guitar", scale: [62, 63, 64, 65], tension: [60, 110], strings: [{ hz: 82, mm: 1.3 }, { hz: 110, mm: 1 }, { hz: 147, mm: 0.8 }, { hz: 196, mm: 0.7 }, { hz: 247, mm: 0.5 }, { hz: 330, mm: 0.3 }] },
  { name: "violin", scale: [32, 32.5, 33], tension: [40, 70], strings: [{ hz: 196, mm: 0.8 }, { hz: 294, mm: 0.7 }, { hz: 440, mm: 0.6 }, { hz: 659, mm: 0.3 }] },
  { name: "cello", scale: [68, 69, 70], tension: [90, 160], strings: [{ hz: 65, mm: 1.7 }, { hz: 98, mm: 1.4 }, { hz: 147, mm: 1.1 }, { hz: 220, mm: 0.9 }] },
  { name: "ukulele", scale: [34, 35, 38], tension: [30, 60], strings: [{ hz: 262, mm: 1 }, { hz: 330, mm: 0.9 }, { hz: 392, mm: 0.8 }, { hz: 440, mm: 0.7 }] },
];

type RealString = { instrument: string; hz: number; mm: number; lengthCm: number; tension: number };

function pickString(kit: Kit, instrument: Instrument = kit.ctx.rng.pick(INSTRUMENTS)): RealString {
  const { rng } = kit.ctx;
  const string = rng.pick(instrument.strings);
  return { instrument: instrument.name, hz: string.hz, mm: string.mm, lengthCm: rng.pick(instrument.scale), tension: onGrid(rng, instrument.tension[0], instrument.tension[1], 5) };
}

/** The speed of waves on a string of this note and length: v = f × 2L, to a tenth of a metre a second. */
const stringSpeedFor = (string: RealString) => Number((2 * (string.lengthCm / 100) * string.hz).toFixed(1));

const ORDINALS: Record<number, string> = { 2: "second", 3: "third", 4: "fourth", 5: "fifth", 6: "sixth" };

/** The string drawn as a standing wave: `halfWaves` loops between the two fixed ends. */
const stringDiagram = (halfWaves: number, marks: Pick<WaveDiagram, "wavelength" | "speed" | "frequency">): Diagram => waveDiagram("string", halfWaves / 2, { ...marks, standing: true });

const STRING_WAVELENGTH = "wavelength of the fundamental = 2 × length";

function stringFundamental(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const real = pickString(kit);
  const length = quantity("len", "length of the string", real.lengthCm, "cm");
  const speed = quantity("speed", "speed of waves on the string", stringSpeedFor(real), "ms");
  const tension = quantity("tension", "tension in the string", real.tension, "N", "distractor");
  const metres = quantity("lm", "length in metres", length.value / 100, "m", "between");
  const wavelength = quantity("lam", "wavelength of the fundamental", 2 * metres.value, "m", "between");
  const freq = quantity("f", "frequency of the fundamental", speed.value / wavelength.value, "Hz", "asked");
  const wavelengthShown = forReader(wavelength.value);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, plucks a ${given(length)} ${real.instrument} string ${w.at}. It is pulled tight with a tension of ${given(tension)}, and both ends are held fixed.`,
      para`Waves run along the string at ${given(speed)}, and the string settles into its lowest note, the ${key("fundamental")}, with a single loop between the ends.`,
    ],
    question: ctx.rng.pick([para`What is the ${asked("frequency")} of the note?`, para`How many times a second does the string ${asked("vibrate")} in its fundamental?`]),
    quantities: [length, speed, tension, metres, wavelength, freq],
    asked: freq,
    equations: [equation("length in metres = centimetres ÷ 100", ["lm", "len"], (v) => v.lm * 100 - v.len), equation(STRING_WAVELENGTH, ["lam", "lm"], (v) => v.lam - 2 * v.lm), equation(WAVE_EQUATION, ["speed", "f", "lam"], (v) => v.speed - v.f * v.lam)],
    relations: relations("frequency = speed ÷ (2 × length)", ["frequency = speed ÷ length", "The string holds only half a wavelength in the fundamental, so the wavelength is 2L, not L."], ["frequency = speed × 2 × length", "That multiplies. The frequency is the speed divided by the wavelength."]),
    steps: [
      { ...step("The speed is in metres a second, so change the length to metres.", `${num(length.value)} ÷ 100`, metres.value, "m", "lm"), wrong: [[`${num(length.value)} × 100`, "A metre is bigger than a centimetre, so there are fewer metres: divide."]] },
      { ...step("In the fundamental the string holds half a wavelength, one loop, so the wavelength is twice the length.", `2 × ${num(metres.value)}`, wavelength.value, "m", "lam"), show: "λ = 2L", wrong: [[`${num(metres.value)}`, "One loop is only half a wavelength, so the wavelength is 2L."]] },
      { ...step("The wave equation gives the frequency as the speed divided by the wavelength.", `${num(speed.value)} ÷ ${num(wavelengthShown)}`, freq.value, "Hz", "f"), show: "v = f × λ, so f = v ÷ λ", wrong: [[`${num(wavelengthShown)} ÷ ${num(speed.value)}`, "That is upside down: the speed goes on top."]] },
    ],
    idea: "A string fixed at both ends vibrates with a loop between them, half a wavelength long in the fundamental, so f = v ÷ 2L.",
    hints: ["The tension isn't needed here: the speed is already given.", "How much of a wavelength fits along the string in its lowest note?", "Wavelength = 2L, then f = v ÷ λ."],
    mistakes: mistakesFor(freq.value, [
      mistake(speed.value / metres.value, "That uses the length as the wavelength. One loop is half a wavelength, so λ = 2L.", 1),
      mistake(speed.value / (2 * length.value), "That uses the length in centimetres. Change it to metres first.", 0),
      mistake(speed.value / (4 * metres.value), "That makes the wavelength four times the length. A loop between fixed ends is half a wavelength, so λ = 2L.", 1),
    ]),
    keyWords: ["string", "fundamental"],
    scene: { groups: [], props: props(stringProp(real.instrument)), caption: `A ${length.value} cm string, waves at ${speed.value} m/s`, people: c.people },
    diagram: stringDiagram(1, { wavelength: { label: `L = ${num(length.value)} cm, so λ = 2L`, ref: "len" }, speed: { label: `v = ${speed.value} m/s`, ref: "speed" }, frequency: { label: "f = ?", ref: "f" } }),
  });
}

function stringHarmonic(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const wantLength = ctx.rng.float() < 0.4;
  const real = pickString(kit);
  const length = quantity("len", "length of the string", real.lengthCm, "cm");
  const speed = quantity("speed", "speed of waves on the string", stringSpeedFor(real), "ms");
  const harmonic = quantity("n", "which harmonic", between(ctx.rng, 2, 6), "item");
  const thick = quantity("thick", "thickness of the string", real.mm, "mm", "distractor");
  const metres = quantity("lm", "length in metres", length.value / 100, "m", "between");
  const wavelength = quantity("lamm", "wavelength in metres", (2 * metres.value) / harmonic.value, "m", "between");
  const centimetres = quantity("lamcm", "wavelength", wavelength.value * 100, "cm", "asked");
  const freq = quantity("f", "frequency of the harmonic", speed.value / wavelength.value, "Hz", "asked");
  const target = wantLength ? centimetres : freq;
  const wavelengthShown = forReader(wavelength.value);
  const ordinal = ORDINALS[harmonic.value];
  const steps = [
    { ...step("The speed is in metres a second, so change the length to metres.", `${num(length.value)} ÷ 100`, metres.value, "m", "lm"), wrong: [[`${num(length.value)} × 100`, "A metre is bigger than a centimetre, so there are fewer metres: divide."]] as [string, string][] },
    {
      ...step(`In the ${ordinal} harmonic ${harmonic.value} loops fit along the string, each half a wavelength, so the wavelength is 2L divided by ${harmonic.value}.`, `2 × ${num(metres.value)} ÷ ${harmonic.value}`, wavelength.value, "m", "lamm"),
      show: "n × (λ ÷ 2) = L, so λ = 2L ÷ n",
      wrong: [[`2 × ${num(metres.value)}`, `That is the wavelength of the fundamental. In the ${ordinal} harmonic there are ${harmonic.value} loops, so divide by ${harmonic.value}.`]] as [string, string][],
    },
    wantLength
      ? { ...step("There are 100 centimetres in a metre.", `${num(wavelengthShown)} × 100`, centimetres.value, "cm", "lamcm"), wrong: [[`${num(wavelengthShown)} ÷ 100`, "A centimetre is the smaller unit, so there are more of them: multiply."]] as [string, string][] }
      : { ...step("The wave equation gives the frequency as the speed divided by the wavelength.", `${num(speed.value)} ÷ ${num(wavelengthShown)}`, freq.value, "Hz", "f"), show: "v = f × λ, so f = v ÷ λ", wrong: [[`${num(wavelengthShown)} ÷ ${num(speed.value)}`, "That is upside down: the speed goes on top."]] as [string, string][] },
  ];
  const fundamentalHz = speed.value / (2 * metres.value);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, has a ${given(length)} ${real.instrument} string ${w.at}, ${given(thick)} thick and held fixed at both ends. Waves run along it at ${given(speed)}.`,
      para`Touching the string lightly makes it ring in its ${key(`${ordinal} harmonic`)}, so that ${given(harmonic, `${harmonic.value}`)} equal loops fit between the ends.`,
    ],
    question: wantLength ? ctx.rng.pick([para`What is the ${asked("wavelength")} of the harmonic, in centimetres?`, para`How long, in centimetres, is one ${asked("wave")} on the string?`]) : ctx.rng.pick([para`What is the ${asked("frequency")} of this harmonic?`, para`What ${asked("note")}, in hertz, does the string sound?`]),
    quantities: [length, speed, harmonic, thick, metres, wavelength, target],
    asked: target,
    equations: [
      equation("length in metres = centimetres ÷ 100", ["lm", "len"], (v) => v.lm * 100 - v.len),
      equation("n loops of half a wavelength fill the string: n × λ ÷ 2 = L", ["lamm", "lm", "n"], (v) => (v.n * v.lamm) / 2 - v.lm),
      wantLength ? equation("wavelength in centimetres = metres × 100", ["lamcm", "lamm"], (v) => v.lamcm - v.lamm * 100) : equation(WAVE_EQUATION, ["speed", "f", "lamm"], (v) => v.speed - v.f * v.lamm),
    ],
    relations: wantLength
      ? relations("wavelength = 2 × length ÷ n, then metres to centimetres", ["wavelength = 2 × length", "That is the wavelength of the fundamental. Each extra loop shortens the wave."], ["wavelength = length ÷ n", "Each loop is half a wavelength, so the wavelength is 2L ÷ n, not L ÷ n."])
      : relations("frequency = speed ÷ (2 × length ÷ n) = n × speed ÷ (2 × length)", ["frequency = speed ÷ (2 × length)", "That is the fundamental, with one loop. The harmonic has more loops and so a higher frequency."], ["frequency = speed ÷ (n × 2 × length)", "More loops mean shorter waves and a higher frequency, not lower."]),
    steps: wantLength ? steps.slice(0, 3) : steps,
    idea: "The nth harmonic fits n half-wavelengths along the string, so the wavelength is 2L ÷ n and the frequency is n times the fundamental.",
    hints: ["How many half-wavelengths fit along the string in this harmonic?", "n loops, each half a wavelength, fill the length L.", "Find the wavelength first; then use the wave equation if you need the frequency."],
    mistakes: mistakesFor(target.value, wantLength
      ? [
          mistake(2 * length.value, "That is the wavelength of the fundamental. This harmonic has more loops, so shorter waves.", 1),
          mistake(length.value / harmonic.value, "That treats each loop as a whole wavelength. A loop is half a wavelength.", 1),
          mistake(wavelength.value, "That is in metres. The question asks for centimetres.", 2),
        ]
      : [
          mistake(fundamentalHz, "That is the fundamental, with a single loop. The harmonic has more loops and a higher frequency.", 1),
          mistake(((harmonic.value + 1) * speed.value) / (2 * metres.value), `That uses ${harmonic.value + 1} loops. The ${ordinal} harmonic has ${harmonic.value}.`, 1),
          mistake((harmonic.value * speed.value) / metres.value, "That uses the length as the wavelength of the fundamental. One loop is half a wavelength.", 1),
        ]),
    keyWords: ["string", `${ordinal} harmonic`],
    scene: { groups: [], props: props(stringProp(real.instrument)), caption: `The ${ordinal} harmonic on a ${length.value} cm string`, people: c.people },
    diagram: stringDiagram(harmonic.value, { wavelength: { label: wantLength ? "λ = ?" : "λ = 2L ÷ n", ref: wantLength ? "lamcm" : "lamm" }, speed: { label: `v = ${speed.value} m/s`, ref: "speed" }, frequency: wantLength ? { label: `string ${num(length.value)} cm`, ref: "len" } : { label: `f = ? (string ${num(length.value)} cm)`, ref: "f" } }),
  });
}

function stringSpeed(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const real = pickString(kit);
  const length = quantity("len", "length of the string", real.lengthCm, "cm");
  const freq = quantity("f", "frequency of the fundamental", real.hz, "Hz");
  const thick = quantity("thick", "thickness of the string", real.mm, "mm", "distractor");
  const metres = quantity("lm", "length in metres", length.value / 100, "m", "between");
  const wavelength = quantity("lam", "wavelength of the fundamental", 2 * metres.value, "m", "between");
  const speed = quantity("speed", "speed of waves on the string", freq.value * wavelength.value, "ms", "asked");
  const wavelengthShown = forReader(wavelength.value);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, plucks a ${given(length)} ${real.instrument} string ${w.at}, ${given(thick)} thick and held fixed at both ends.`,
      para`A tuner shows that the ${key("fundamental")} note, with a single loop along the string, is ${given(freq)}.`,
    ],
    question: ctx.rng.pick([para`How fast do waves ${asked("travel")} along the string?`, para`What is the ${asked("speed")} of the waves on the string?`]),
    quantities: [length, freq, thick, metres, wavelength, speed],
    asked: speed,
    equations: [equation("length in metres = centimetres ÷ 100", ["lm", "len"], (v) => v.lm * 100 - v.len), equation(STRING_WAVELENGTH, ["lam", "lm"], (v) => v.lam - 2 * v.lm), equation(WAVE_EQUATION, ["speed", "f", "lam"], (v) => v.speed - v.f * v.lam)],
    relations: relations("speed = frequency × 2 × length", ["speed = frequency × length", "One loop is half a wavelength, so the wavelength is 2L, not L."], ["speed = frequency ÷ (2 × length)", "That divides. The speed is the frequency times the wavelength."]),
    steps: [
      { ...step("A speed in metres a second needs the length in metres.", `${num(length.value)} ÷ 100`, metres.value, "m", "lm"), wrong: [[`${num(length.value)} × 100`, "A metre is bigger than a centimetre, so there are fewer metres: divide."]] },
      { ...step("In the fundamental the string holds half a wavelength, so the wavelength is twice the length.", `2 × ${num(metres.value)}`, wavelength.value, "m", "lam"), show: "λ = 2L", wrong: [[`${num(metres.value)}`, "One loop is only half a wavelength, so the wavelength is 2L."]] },
      { ...step("The speed is the frequency times the wavelength.", `${num(freq.value)} × ${num(wavelengthShown)}`, speed.value, "ms", "speed"), show: "v = f × λ", wrong: [[`${num(freq.value)} ÷ ${num(wavelengthShown)}`, "The speed is f times λ: multiply."]] },
    ],
    idea: "A string's lowest note is its wave speed divided by 2L, so a measured note and a measured length give the speed.",
    hints: ["The thickness of the string isn't needed.", "How long is one wavelength, if the string holds a single loop?", "Speed = frequency × wavelength."],
    mistakes: mistakesFor(speed.value, [
      mistake(freq.value * metres.value, "That uses the length as the wavelength. One loop is half a wavelength, so λ = 2L.", 1),
      mistake(freq.value * 2 * length.value, "That leaves the length in centimetres, so it is a hundred times too big for metres a second.", 0),
      mistake(freq.value * 4 * metres.value, "That makes the wavelength four times the length. A loop between fixed ends is half a wavelength, so λ = 2L.", 1),
    ]),
    keyWords: ["string", "fundamental"],
    scene: { groups: [], props: props(stringProp(real.instrument)), caption: `A ${length.value} cm string playing ${freq.value} Hz`, people: c.people },
    diagram: stringDiagram(1, { wavelength: { label: `L = ${num(length.value)} cm, so λ = 2L`, ref: "len" }, speed: { label: "v = ?", ref: "speed" }, frequency: { label: `f = ${freq.value} Hz`, ref: "f" } }),
  });
}

/** Pressing a string against a fret shortens the part that vibrates and leaves the wave speed alone. */
function stringFret(kit: Kit): Draft {
  const { ctx, c, w } = kit;
  const real = pickString(kit, INSTRUMENTS[0]);
  const open = quantity("len", "length of the open string", real.lengthCm, "cm");
  const lower = quantity("f1", "frequency of the open string", real.hz, "Hz");
  const higher = quantity("f2", "frequency wanted", Math.round(lower.value * ctx.rng.pick([6 / 5, 5 / 4, 4 / 3, 3 / 2, 5 / 3, 2])), "Hz");
  const frets = quantity("frets", "frets on the neck", between(ctx.rng, 18, 24), "item", "distractor");
  const metres = quantity("lm", "length of the open string in metres", open.value / 100, "m", "between");
  const speed = quantity("speed", "speed of waves on the string", 2 * metres.value * lower.value, "ms", "between");
  const shorter = quantity("len2", "distance from the bridge to the finger", (speed.value / (2 * higher.value)) * 100, "cm", "asked");
  const speedShown = forReader(speed.value);
  const ratio = higher.value / lower.value;
  return finish({
    story: [
      para`The open ${given(open)} string of ${aOrAn(frets)} ${given(frets, `${frets.value}-fret`)} guitar sounds ${given(lower)} in its fundamental. ${c.local.name}, ${c.local.role}, plays it ${w.at}.`,
      para`Pressing the string against a ${key("fret")} shortens the part that vibrates, and the tension, and so the speed of waves on the string, stays the same. ${c.local.name} wants the fundamental to rise to ${given(higher)}.`,
    ],
    question: ctx.rng.pick([para`How far from the bridge, in centimetres, must the ${asked("finger")} press?`, para`How long, in centimetres, must the ${asked("vibrating part")} of the string be?`]),
    quantities: [open, lower, higher, frets, metres, speed, shorter],
    asked: shorter,
    equations: [
      equation("length in metres = centimetres ÷ 100", ["lm", "len"], (v) => v.lm * 100 - v.len),
      equation("open string: speed = f × 2 × length", ["speed", "f1", "lm"], (v) => v.speed - v.f1 * 2 * v.lm),
      equation("shorter string: speed = f × 2 × length, with the length in centimetres ÷ 100", ["speed", "f2", "len2"], (v) => v.speed - (v.f2 * 2 * v.len2) / 100),
    ],
    relations: relations("find the speed from the open string, then length = speed ÷ (2 × the new frequency)", ["new length = open length × new frequency ÷ old frequency", "That has the ratio upside down: a higher note needs a shorter string, not a longer one."], ["new length = open length − the rise in frequency", "A length and a frequency can't be taken from each other; they are linked through the speed."]),
    steps: [
      { ...step("Put the open length in metres.", `${num(open.value)} ÷ 100`, metres.value, "m", "lm"), wrong: [[`${num(open.value)} × 100`, "A metre is bigger than a centimetre, so there are fewer metres: divide."]] },
      { ...step("The open string holds half a wavelength, so the wave speed is the frequency times twice the length.", `2 × ${num(metres.value)} × ${num(lower.value)}`, speed.value, "ms", "speed"), show: "v = f × 2L", wrong: [[`${num(metres.value)} × ${num(lower.value)}`, "The wavelength of the fundamental is 2L, not L."]] },
      { ...step("The speed stays the same, so the new length is the speed divided by twice the new frequency; then change to centimetres.", `${num(speedShown)} ÷ (2 × ${num(higher.value)}) × 100`, shorter.value, "cm", "len2"), show: "L = v ÷ 2f", wrong: [[`${num(speedShown)} ÷ (2 × ${num(higher.value)})`, "That is in metres. The question asks for centimetres."]] },
    ],
    idea: "Pressing a fret changes the length but not the wave speed, so the note rises in proportion as the vibrating length falls: L × f stays the same.",
    hints: ["What stays the same when the finger presses a fret, and what changes?", "Use the open string to find the wave speed.", "Then L = v ÷ 2f for the new note."],
    mistakes: mistakesFor(shorter.value, [
      mistake(open.value * ratio, "That has the ratio upside down: a higher note needs a shorter string.", 2),
      mistake(speed.value / (2 * higher.value), "That is in metres. The question asks for centimetres.", 2),
      mistake(open.value / 2, "That is the length for a note an octave up. The frequency wanted is not double the open note.", 2),
    ]),
    keyWords: ["fret", "string"],
    scene: { groups: [], props: props("guitar-string"), caption: `From ${lower.value} Hz to ${higher.value} Hz`, people: c.people },
    diagram: stringDiagram(1, { wavelength: { label: "finger to bridge = ?", ref: "len2" }, speed: { label: "same v", ref: "speed" }, frequency: { label: `open ${lower.value} Hz → ${higher.value} Hz`, ref: "f2" } }),
  });
}

const STRING_BUILDERS: Record<StringFrame, (kit: Kit) => Draft> = { fundamental: stringFundamental, harmonic: stringHarmonic, speed: stringSpeed, fret: stringFret };

const strings: Generator = {
  id: "high.waves.strings",
  level: "high",
  topic: TOPIC,
  title: "Strings and standing waves",
  frames: ["fundamental", "harmonic", "speed", "fret"],
  make: (ctx, frame) => STRING_BUILDERS[frame as StringFrame](kitFor(ctx)),
};

export const WAVES: Generator[] = [waveSpeed, echoes, strings];
