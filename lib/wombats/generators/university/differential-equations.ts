import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { evaluate, shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, PropKind, Quantity, Step } from "../../types";
import type { UnitId } from "../../units";
import { article } from "../../words";
import { WORLD_IDS, worldOf, type World, type WorldId } from "../../worlds";
import { sensibleMistakes } from "../middle/sensible-mistakes";
import { DRAINING_AND_MIXING } from "./ode-flows";

/*
 * Differential equations: the two models that turn up wherever something
 * settles towards a limit. Newton's law of cooling (a gap that shrinks in
 * proportion to itself) and the logistic law (growth that slows as the room
 * runs out). Each problem gives the data that fixes the rate constant, then
 * asks for a value later on, a time to reach a level, or (for cooling) when
 * the cooling began. The worked solution uses the closed form; the oracle
 * steps the equation itself.
 */

const TOPIC = "differential-equations";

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

/** The book shows at most this many slips for one problem. */
const MOST_MISTAKES = 4;

/** Mistakes a student could type, minus any that land within the answer's tolerance, the first few in order. */
function plausibleSlips(answer: number, list: Mistake[]): Mistake[] {
  const clear = list.filter((m) => Math.abs(m.value - answer) > 0.03 * Math.max(1, Math.abs(answer)));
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
  const sound = (draft: Draft) => printedSumsHold(draft.steps) && landsOnAnswer(draft) && draft.mistakes.length >= LEAST_MISTAKES;
  let draft = build();
  for (let attempt = 0; attempt < 40 && !sound(draft); attempt++) draft = build();
  return draft;
}

const withoutSpaceStation = WORLD_IDS.filter((id) => id !== "space-station");

/* ---------- Newton's law of cooling ---------- */

type CoolingFrame = "tea" | "kettle" | "loaf" | "pie" | "casting";

type CoolingAsk = "later" | "until" | "ago";

/** What differs from one cooling story to the next: the thing, its temperatures, how long it takes. */
type Setting = {
  unit: "min" | "h";
  rate: "permin" | "perh";
  prop: PropKind;
  subject: string;
  /** How the story says time zero began, so "after it was poured" reads naturally. */
  startedAs: string;
  ambient: [number, number];
  start: [number, number];
  /** The time of the first reading, in the story's unit. */
  spacing: [number, number];
  /** The temperature to reach is this share of the gap at the first reading. */
  targetShare: [number, number];
  /** Temperatures are drawn in multiples of this. */
  grain: number;
  room: string;
};

const SETTINGS: Record<CoolingFrame, Setting> = {
  tea: { unit: "min", rate: "permin", prop: "teacup", subject: "the tea", startedAs: "it was poured", ambient: [16, 24], start: [82, 95], spacing: [4, 10], targetShare: [0.35, 0.75], grain: 1, room: "room" },
  kettle: { unit: "min", rate: "permin", prop: "kettle", subject: "the water", startedAs: "the kettle was switched off", ambient: [16, 24], start: [98, 100], spacing: [15, 40], targetShare: [0.35, 0.75], grain: 1, room: "room" },
  loaf: { unit: "min", rate: "permin", prop: "thermometer", subject: "the loaf", startedAs: "it left the oven", ambient: [18, 26], start: [94, 99], spacing: [15, 40], targetShare: [0.35, 0.75], grain: 1, room: "room" },
  pie: { unit: "min", rate: "permin", prop: "thermometer", subject: "the pie", startedAs: "it left the oven", ambient: [3, 12], start: [88, 98], spacing: [10, 30], targetShare: [0.35, 0.75], grain: 1, room: "air" },
  casting: { unit: "h", rate: "perh", prop: "thermometer", subject: "the casting", startedAs: "it left the mould", ambient: [15, 25], start: [650, 950], spacing: [1, 4], targetShare: [0.1, 0.3], grain: 5, room: "workshop" },
};

const CASTING_WORLDS: WorldId[] = ["construction", "garage", "harbour", "music-hall", "laboratory"];

type CoolingDraw = {
  ambient: number;
  start: number;
  first: number;
  second: number;
  spacing: number;
  later: number;
  target: number;
};

const floatBetween = (ctx: MakeContext, lo: number, hi: number) => lo + (hi - lo) * ctx.rng.float();

/** The temperature `share` of the way from the surroundings up to `top`, to the setting's grain and always above the surroundings. */
const warmerBy = (ambient: number, top: number, share: number, grain: number) => ambient + Math.max(grain, Math.round(((top - ambient) * share) / grain) * grain);

function drawCooling(ctx: MakeContext, s: Setting): CoolingDraw {
  for (;;) {
    const ambient = between(ctx.rng, s.ambient[0], s.ambient[1]);
    const start = s.grain === 1 ? between(ctx.rng, s.start[0], s.start[1]) : between(ctx.rng, s.start[0] / s.grain, s.start[1] / s.grain) * s.grain;
    const spacing = between(ctx.rng, s.spacing[0], s.spacing[1]);
    const first = warmerBy(ambient, start, floatBetween(ctx, 0.5, 0.8), s.grain);
    const second = warmerBy(ambient, first, floatBetween(ctx, 0.6, 0.85), s.grain);
    const target = warmerBy(ambient, first, floatBetween(ctx, s.targetShare[0], s.targetShare[1]), s.grain);
    const later = Math.round(spacing * floatBetween(ctx, 1.8, 3.6));
    const sane = first < start - 2 * s.grain && second < first - 2 && target < first - 2 && target - ambient >= 3 && later > spacing;
    if (sane && second - ambient >= 3) return { ambient, start, first, second, spacing, later, target };
  }
}

const rateOf = (d: CoolingDraw, ask: CoolingAsk) => (ask === "ago" ? Math.log((d.first - d.ambient) / (d.second - d.ambient)) : Math.log((d.start - d.ambient) / (d.first - d.ambient))) / d.spacing;

/** The one extra fact each cooling story states without needing it. */
function coolingExtra(ctx: MakeContext, frame: CoolingFrame): Quantity {
  switch (frame) {
    case "tea":
      return quantity("extra", "volume of the cup", between(ctx.rng, 20, 35) * 10, "ml", "distractor");
    case "kettle":
      return quantity("extra", "volume of water", between(ctx.rng, 12, 18) / 10, "l", "distractor");
    case "loaf":
      return quantity("extra", "mass of the loaf", between(ctx.rng, 4, 9) / 10, "kg", "distractor");
    case "pie":
      return quantity("extra", "width of the pie dish", between(ctx.rng, 20, 28), "cm", "distractor");
    case "casting":
      return quantity("extra", "mass of the casting", between(ctx.rng, 4, 40) * 10, "kg", "distractor");
  }
}

type CoolingKit = { ctx: MakeContext; c: Cast; w: World; frame: CoolingFrame; s: Setting; ask: CoolingAsk; d: CoolingDraw };

/** Who is in the story: the player's friend, or a local with a job. */
const whoOf = ({ c, frame }: CoolingKit) => (frame === "tea" || frame === "pie" ? c.friend : c.local);

type CoolingQuantities = {
  quantities: Quantity[];
  answer: Quantity;
  k: number;
  ambient: Quantity;
  start: Quantity;
  first: Quantity;
  spacing: Quantity;
  extra: Quantity;
  later?: Quantity;
  gap?: Quantity;
  target?: Quantity;
  second?: Quantity;
  ratio?: Quantity;
};

function coolingQuantities(kit: CoolingKit, extra: Quantity): CoolingQuantities {
  const { s, ask, d } = kit;
  const temp = (id: string, label: string, value: number) => quantity(id, label, value, "degC");
  const ambient = temp("ambient", `temperature of the ${s.room}`, d.ambient);
  const start = temp("start", "starting temperature", d.start);
  const first = temp("reading", ask === "ago" ? "temperature at the first reading" : "temperature at the reading", d.first);
  const spacing = quantity("spacing", ask === "ago" ? "time between the readings" : "time of the reading", d.spacing, s.unit);
  const k = rateOf(d, ask);
  const rate = quantity("rate", "cooling constant k", k, s.rate, "between");
  const gap0 = d.start - d.ambient;
  const base = { k, ambient, start, first, spacing, extra };
  const stated = [ambient, start, first, spacing, extra];
  if (ask === "later") {
    const later = quantity("later", "time since the start", d.later, s.unit);
    const gap = quantity("gap", "gap above the room at that time", gap0 * Math.exp(-k * d.later), "K", "between");
    const answer = quantity("temperature", "temperature at that time", d.ambient + gap.value, "degC", "asked");
    return { ...base, later, gap, answer, quantities: [...stated, later, rate, gap, answer] };
  }
  if (ask === "until") {
    const target = temp("target", "temperature to reach", d.target);
    const ratio = quantity("ratio", "starting gap over the target gap", gap0 / (d.target - d.ambient), "ratio", "between");
    const answer = quantity("duration", "time to cool", Math.log(ratio.value) / k, s.unit, "asked");
    return { ...base, target, ratio, answer, quantities: [...stated, target, rate, ratio, answer] };
  }
  const second = temp("reading2", "temperature at the second reading", d.second);
  const ratio = quantity("ratio", "starting gap over the first gap", gap0 / (d.first - d.ambient), "ratio", "between");
  const answer = quantity("duration", "time since it began to cool", Math.log(ratio.value) / k, s.unit, "asked");
  return { ...base, second, ratio, answer, quantities: [...stated, second, rate, ratio, answer] };
}

/** The gap above the surroundings, as the equations and the steps write it. */
const gapText = (hot: number | string, ambient: number) => `(${hot} − ${ambient})`;

function coolingEquations(ask: CoolingAsk) {
  // The two readings that fix k: the later reading's gap is the earlier gap times e^(-kt).
  const fixesK =
    ask === "ago"
      ? equation("gap at the second reading = gap at the first × e^(−k × time)", ["reading2", "reading", "ambient", "rate", "spacing"], (v) => v.reading2 - v.ambient - (v.reading - v.ambient) * Math.exp(-v.rate * v.spacing))
      : equation("gap at the reading = starting gap × e^(−k × time)", ["reading", "start", "ambient", "rate", "spacing"], (v) => v.reading - v.ambient - (v.start - v.ambient) * Math.exp(-v.rate * v.spacing));
  if (ask === "later")
    return [
      fixesK,
      equation("gap now = starting gap × e^(−k × time)", ["gap", "start", "ambient", "rate", "later"], (v) => v.gap - (v.start - v.ambient) * Math.exp(-v.rate * v.later)),
      equation("temperature = room + gap", ["temperature", "ambient", "gap"], (v) => v.temperature - v.ambient - v.gap),
    ];
  const finish = ask === "until" ? "target" : "reading";
  return [
    fixesK,
    equation("ratio = starting gap ÷ later gap", ["ratio", "start", "ambient", finish], (v) => v.ratio * (v[finish] - v.ambient) - (v.start - v.ambient)),
    equation("ratio = e^(k × time)", ["ratio", "rate", "duration"], (v) => v.ratio - Math.exp(v.rate * v.duration)),
  ];
}

const kShow = "T − Tₐ = (T₀ − Tₐ)e^(−kt), so k = ln[(T₀ − Tₐ) ÷ (T₁ − Tₐ)] ÷ t";

function coolingSteps(kit: CoolingKit, qs: CoolingQuantities): Step[] {
  const { ask, d, s } = kit;
  const words = s.unit === "min" ? "minutes" : "hours";
  const k = qs.k;
  const kText = reads(k);
  const hotGap = gapText(d.start, d.ambient);
  const readingGap = gapText(d.first, d.ambient);
  const spacing = d.spacing;
  const findK: Step =
    ask === "ago"
      ? {
          say: `The two readings, ${spacing} ${words} apart, fix the cooling constant k.`,
          show: "T₂ − Tₐ = (T₁ − Tₐ)e^(−kt), so k = ln[(T₁ − Tₐ) ÷ (T₂ − Tₐ)] ÷ t",
          work: `ln(${readingGap} ÷ ${gapText(d.second, d.ambient)}) ÷ ${spacing}`,
          value: k,
          unit: s.rate,
          finds: "rate",
          wrong: [
            [`ln(${gapText(d.second, d.ambient)} ÷ ${readingGap}) ÷ ${spacing}`, "That has the ratio upside down, which makes k negative. The gap shrinks, so the bigger gap goes on top."],
            [`ln(${d.first} ÷ ${d.second}) ÷ ${spacing}`, "That uses the whole temperatures. It is the gap above the surroundings that dies away."],
            [`ln(${readingGap} ÷ ${gapText(d.second, d.ambient)})`, "That is k times the time. Divide by the time to get k itself."],
          ],
        }
      : {
          say: `The reading after ${spacing} ${words} fixes the cooling constant k: the gap above the ${s.room} has shrunk from ${d.start - d.ambient} K to ${d.first - d.ambient} K.`,
          show: kShow,
          work: `ln(${hotGap} ÷ ${readingGap}) ÷ ${spacing}`,
          value: k,
          unit: s.rate,
          finds: "rate",
          wrong: [
            [`ln(${readingGap} ÷ ${hotGap}) ÷ ${spacing}`, "That has the ratio upside down, which makes k negative. The gap shrinks, so the bigger gap goes on top."],
            [`ln(${d.start} ÷ ${d.first}) ÷ ${spacing}`, "That uses the whole temperatures. It is the gap above the surroundings that dies away."],
            [`ln(${hotGap} ÷ ${readingGap})`, "That is k times the time. Divide by the time to get k itself."],
          ],
        };
  if (ask === "later") {
    const gap = qs.gap!;
    const answer = qs.answer;
    const gapWork = `${hotGap} × exp(−${kText} × ${d.later})`;
    // The later step carries this gap as printed, rounded, not the exact value.
    const printedGap = evaluate(gapWork);
    return [
      findK,
      {
        say: `After ${d.later} ${words} the gap above the ${s.room} has shrunk by the factor e^(−kt).`,
        show: "T − Tₐ = (T₀ − Tₐ)e^(−kt)",
        work: gapWork,
        value: gap.value,
        unit: "K",
        finds: "gap",
        wrong: [
          [`${hotGap} × exp(${kText} × ${d.later})`, "A cooling gap shrinks, so the exponent is negative."],
          [`${hotGap} × exp(−${d.later} ÷ ${kText})`, "k multiplies the time. It does not divide it."],
          [`${d.start} × exp(−${kText} × ${d.later})`, "It is the gap above the surroundings that shrinks, not the whole temperature."],
        ],
      },
      {
        say: "Add the surroundings' temperature back to turn the gap into a temperature.",
        show: "T = Tₐ + gap",
        work: `${d.ambient} + ${reads(printedGap)}`,
        value: answer.value,
        unit: "degC",
        finds: "temperature",
        wrong: [
          [`${reads(printedGap)} − ${d.ambient}`, "The surroundings' temperature is added to the gap, not taken away."],
          [`${reads(printedGap)}`, "That is only the gap. Add the surroundings' temperature to get the temperature itself."],
        ],
      },
    ];
  }
  const finish = ask === "until" ? d.target : d.first;
  const ratio = qs.ratio!;
  const finishGap = gapText(finish, d.ambient);
  return [
    findK,
    {
      say: ask === "until" ? "Compare the gap at the start with the gap at the temperature to reach." : "Compare the gap when it began with the gap at the first reading.",
      show: "ratio = (T₀ − Tₐ) ÷ (T − Tₐ)",
      work: `${hotGap} ÷ ${finishGap}`,
      value: ratio.value,
      unit: "ratio",
      finds: "ratio",
      wrong: [
        [`${finishGap} ÷ ${hotGap}`, "That is upside down: the gap only shrinks, so the bigger gap goes on top."],
        [`${d.start} ÷ ${finish}`, "That forgets to take the surroundings' temperature off first."],
      ],
    },
    {
      say: "The gap shrinks by e^(−kt), so the logarithm of the ratio, divided by k, is the time.",
      show: "t = ln(ratio) ÷ k",
      work: `ln(${reads(ratio.value)}) ÷ ${kText}`,
      value: qs.answer.value,
      unit: s.unit,
      finds: "duration",
      wrong: [
        [`log(${reads(ratio.value)}) ÷ ${kText}`, "log is the base 10 logarithm. The exponential e^x is undone by ln."],
        [`${reads(ratio.value)} ÷ ${kText}`, "That skips the logarithm. The ratio is e^(kt), so take ln of it first."],
        [`ln(${reads(ratio.value)}) × ${kText}`, "k is a rate per time, so divide by it to get a time."],
      ],
    },
  ];
}

function coolingMistakes(kit: CoolingKit, qs: CoolingQuantities): Mistake[] {
  const { ask, d } = kit;
  const k = qs.k;
  const gap0 = d.start - d.ambient;
  // The same slip in k: taking the logarithm of whole temperatures, from the two readings that fix k.
  const wholeK = (ask === "ago" ? Math.log(d.first / d.second) : Math.log(d.start / d.first)) / d.spacing;
  if (ask === "later") {
    return [
      mistake(d.ambient + gap0 * Math.exp(k * d.later), "That has k with the wrong sign, so the gap grows. Cooling shrinks the gap, so the exponent must be negative.", 1),
      mistake(d.start * Math.exp(-wholeK * d.later), "That used the whole temperature, not the gap above the surroundings, so it cools towards 0 instead of towards the room.", 0),
      mistake(qs.gap!.value, "That is only the gap above the surroundings. Add the surroundings' temperature back.", 2),
      mistake(d.start - ((d.start - d.first) / d.spacing) * d.later, "That has the temperature falling by the same amount every time. It falls faster when it is hotter.", 1),
      mistake(d.ambient + gap0 * 2 ** (-k * d.later), "That treats k as a rate of halving. The gap falls by a factor e per 1 ÷ k, not by half.", 1),
    ];
  }
  const rawGap = ask === "until" ? d.target : d.first;
  const ratio = qs.ratio!.value;
  const wholeRatio = d.start / rawGap;
  return [
    mistake(Math.log(wholeRatio) / wholeK, "That used the whole temperatures instead of the gaps above the surroundings, in k and in the ratio.", 0),
    mistake(Math.log(wholeRatio) / k, "k is right, but the ratio must use the gaps above the surroundings, not the whole temperatures.", 1),
    mistake(Math.log2(ratio) / k, "That treats 1 ÷ k as a half-life. It is the time for the gap to shrink by a factor e; halving takes ln 2 ÷ k.", 2),
    mistake(Math.log10(ratio) / k, "log is base 10. The exponential is undone by the natural logarithm, ln.", 2),
    mistake(ratio / k, "That skips the logarithm. The ratio equals e^(kt), so take ln of it before dividing by k.", 2),
  ];
}

function coolingGraph(kit: CoolingKit, qs: CoolingQuantities): Diagram {
  const { ask, d, s } = kit;
  const gap0 = d.start - d.ambient;
  const k = Number(qs.k.toPrecision(4));
  const pad = 0.1 * gap0;
  const answerTime = ask === "later" ? d.later : qs.answer.value;
  const unitLabel = s.unit === "min" ? "min" : "h";
  const degrees = (t: number) => `${t}°C`;
  const surroundings = { expr: String(d.ambient), label: `surroundings ${degrees(d.ambient)}`, ref: "ambient", dashed: true };
  const y = { from: Math.max(0, Math.floor(d.ambient - pad)), to: Math.ceil(d.start + pad), label: "temperature (°C)" };
  if (ask === "ago") {
    const since = Number(answerTime.toPrecision(3));
    return {
      kind: "graph",
      x: { from: -Math.ceil(since * 1.15), to: Math.ceil(d.spacing * 1.4), label: `time since the first reading (${unitLabel})` },
      y,
      curves: [{ expr: `${d.ambient} + ${d.first - d.ambient}e^(-${k}x)`, label: "T" }, surroundings],
      points: [
        { x: -since, y: d.start, label: `${degrees(d.start)}, ? ago`, ref: "start" },
        { x: 0, y: d.first, label: degrees(d.first), ref: "reading" },
        { x: d.spacing, y: d.second, label: degrees(d.second), ref: "reading2" },
      ],
    };
  }
  const reach = ask === "later" ? d.later : answerTime;
  const points =
    ask === "later"
      ? [
          { x: 0, y: d.start, label: degrees(d.start), ref: "start" },
          { x: d.spacing, y: d.first, label: degrees(d.first), ref: "reading" },
          { x: d.later, y: qs.answer.value, label: "?", ref: "temperature" },
        ]
      : [
          { x: 0, y: d.start, label: degrees(d.start), ref: "start" },
          { x: d.spacing, y: d.first, label: degrees(d.first), ref: "reading" },
          { x: answerTime, y: d.target, label: `${degrees(d.target)} at ?`, ref: "target" },
        ];
  return {
    kind: "graph",
    x: { from: 0, to: Math.ceil(Math.max(reach, d.spacing) * 1.15), label: `time (${unitLabel})` },
    y,
    curves: [{ expr: `${d.ambient} + ${gap0}e^(-${k}x)`, label: "T" }, surroundings],
    points,
  };
}

/* The stories: two openings per frame, one for watching from the start, one for finding it already cooling. */

function opening(kit: CoolingKit, qs: CoolingQuantities): Paragraph {
  const { c, w, frame, ask } = kit;
  const th = c.thing.name;
  const { ambient, start, extra } = qs;
  const watching = ask !== "ago";
  const F = c.friend.run;
  const L = c.local;
  switch (frame) {
    case "tea":
      return watching
        ? para`${F} pours a cup of tea ${w.at}. Freshly poured, it is ${given(start)}, and the room is a steady ${given(ambient)}. The cup holds ${given(extra)}.`
        : para`${F} finds a cup of tea left on a saucer ${w.at}. The tea was ${given(start)} when it was poured, and the room is a steady ${given(ambient)}. The cup holds ${given(extra)}.`;
    case "kettle":
      return watching
        ? para`${L.name}, ${L.role}, switches off a kettle ${w.at} just as the water boils, at ${given(start)}. The room is a steady ${given(ambient)}, and the kettle holds ${given(extra, `${shown(extra.value)} litres`)} of water.`
        : para`${L.name}, ${L.role}, boiled a kettle ${w.at}, at ${given(start)}, and wandered off. The room is a steady ${given(ambient)}, and the kettle holds ${given(extra, `${shown(extra.value)} litres`)} of water.`;
    case "loaf":
      return watching
        ? para`${L.name}, ${L.role}, takes a loaf shaped like ${article(th)} out of the oven ${w.at}. A probe in the middle reads ${given(start)}, and the room is a steady ${given(ambient)}. The loaf weighs ${given(extra)}.`
        : para`${L.name}, ${L.role}, finds a loaf shaped like ${article(th)} cooling on a rack ${w.at}. When it left the oven the middle was ${given(start)}, and the room is a steady ${given(ambient)}. The loaf weighs ${given(extra)}.`;
    case "pie":
      return watching
        ? para`${F} sets a pie on a windowsill ${w.at}, with the middle of the filling at ${given(start)}. The air outside the open window is a steady ${given(ambient)}, and the pie dish is ${given(extra)} across.`
        : para`${F} finds a pie cooling on a windowsill ${w.at}. When it left the oven the middle of the filling was ${given(start)}. The air outside the open window is a steady ${given(ambient)}, and the pie dish is ${given(extra)} across.`;
    case "casting":
      return watching
        ? para`${L.name}, ${L.role}, has a bronze casting in the shape of ${article(th)} left to cool ${w.at}. It is ${given(start)} as it leaves the mould, in a workshop held at ${given(ambient)}. The casting weighs ${given(extra)}.`
        : para`${L.name}, ${L.role}, finds an iron casting in the shape of ${article(th)} cooling ${w.at}. It left the mould at ${given(start)}, and the workshop is held at ${given(ambient)}. The casting weighs ${given(extra)}.`;
  }
}

function readings(kit: CoolingKit, qs: CoolingQuantities): Paragraph {
  const { ask, s } = kit;
  const who = whoOf(kit);
  const law = key("Newton's law of cooling");
  const subject = s.subject;
  const { first, spacing } = qs;
  const verb = who.does("read", true);
  if (ask === "ago") {
    return para`Assume ${subject} cools by ${law}: the gap between it and the ${s.room} shrinks at a rate proportional to the gap. ${who.run} ${verb} ${given(first)} on the first reading, and ${given(spacing)} later it reads ${given(qs.second!)}.`;
  }
  return para`Assume ${subject} cools by ${law}: the gap between it and the ${s.room} shrinks at a rate proportional to the gap. ${who.run} ${verb} the temperature after ${given(spacing)}: ${subject} has cooled to ${given(first)}.`;
}

function question(kit: CoolingKit, qs: CoolingQuantities): Paragraph {
  const { ask, s } = kit;
  if (ask === "later") return para`What will the ${asked("temperature")} of ${s.subject} be ${given(qs.later!)} after ${s.startedAs}?`;
  if (ask === "until") return para`How ${asked("long")} after ${s.startedAs} will it be before ${s.subject} has cooled to ${given(qs.target!)}?`;
  return para`For ${asked("how long")} had ${s.subject} been cooling when the first reading was taken?`;
}

function coolingDraft(kit: CoolingKit): Draft {
  const { ctx, c, frame, ask, s } = kit;
  const qs = coolingQuantities(kit, coolingExtra(ctx, frame));
  const askedQuantity = qs.answer;
  const rightRelation = ask === "later" ? "gap now = starting gap × e^(−k × time)" : "starting gap ÷ later gap = e^(k × time)";
  const caption = ask === "ago" ? `A cooling curve: ${kit.d.start}°C at the start, ${kit.d.first}°C at the first reading` : `A cooling curve: ${kit.d.start}°C falling towards ${kit.d.ambient}°C`;
  return {
    story: [opening(kit, qs), readings(kit, qs)],
    question: question(kit, qs),
    quantities: qs.quantities,
    asked: askedQuantity,
    equations: coolingEquations(ask),
    relations: relations(
      rightRelation,
      ["temperature = starting temperature × e^(−k × time)", "It is the gap above the surroundings that dies away, not the temperature itself."],
      ["temperature falls by the same amount each time", "A hotter thing cools faster, so equal times do not give equal drops."],
      ["gap = starting gap × (1 − e^(−k × time))", "That is how a gap fills up. A cooling gap starts full and shrinks."],
    ),
    steps: coolingSteps(kit, qs),
    idea: "Newton's law of cooling: the gap above the surroundings shrinks like e^(−kt), so two readings fix k and then the curve answers anything else.",
    hints: [
      "Which temperature is the one that shrinks like e^(−kt)? Think about what the thing is cooling towards.",
      "Use the reading to find k first: put the gap at the start and the gap at the reading into gap = start gap × e^(−kt), then take a logarithm.",
      ask === "later" ? "Once you have k, find the gap at the later time, then add the surroundings' temperature back." : "Once you have k, divide the starting gap by the gap you want and take ln of the ratio, then divide by k.",
    ],
    mistakes: plausibleSlips(askedQuantity.value, coolingMistakes(kit, qs)),
    keyWords: ["Newton's law of cooling", "gap"],
    answer: { kind: "number", value: askedQuantity.value, unit: askedQuantity.unit, form: "decimal", tolerance: { kind: "relative", share: 0.01 }, units: [] },
    scene: { groups: [], people: c.people, caption, props: [{ kind: s.prop }] },
    diagram: coolingGraph(kit, qs),
  };
}

const COOLING_ASKS: CoolingAsk[] = ["later", "until", "ago"];

const COOLING_FRAMES: CoolingFrame[] = ["tea", "kettle", "loaf", "pie", "casting"];

const newtonCooling: Generator = {
  id: "university.ode.newton-cooling",
  level: "university",
  topic: TOPIC,
  title: "Cooling down",
  frames: COOLING_FRAMES,
  frameWorlds: { casting: CASTING_WORLDS, pie: withoutSpaceStation },
  make(ctx, frame) {
    const coolingFrame = frame as CoolingFrame;
    const ask = ctx.rng.pick(COOLING_ASKS);
    const s = SETTINGS[coolingFrame];
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    return drawUntilSound(() => coolingDraft({ ctx, c, w, frame: coolingFrame, s, ask, d: drawCooling(ctx, s) }));
  },
};

/* ---------- The logistic law ---------- */

type LogisticFrame = "rabbits" | "fish" | "yeast" | "rumour" | "mould";

type LogisticAsk = "after" | "until";

type Colony = {
  prop: PropKind;
  /** The count's unit, and the unit the time and rate are measured in. */
  count: UnitId;
  time: "h" | "year";
  rate: "perh" | "peryear";
  start: [number, number];
  /** The limit as a multiple of this, drawn from `limit`. */
  limit: [number, number];
  limitGrain: number;
  growth: [number, number];
  /** Rates are drawn in multiples of this. */
  rateStep: number;
  /** The time asked after, as a multiple of 1 ÷ r. */
  span: [number, number];
  noun: string;
  /** What the limit caps, as a hint names it: "the limit the mould can never pass". */
  limited: string;
};

const COLONIES: Record<LogisticFrame, Colony> = {
  rabbits: { prop: "population-sign", count: "item", time: "year", rate: "peryear", start: [20, 60], limit: [400, 1200], limitGrain: 50, growth: [0.8, 1.6], rateStep: 0.05, span: [2.5, 5], noun: "rabbits", limited: "rabbits" },
  fish: { prop: "lake-shore", count: "item", time: "year", rate: "peryear", start: [15, 50], limit: [300, 900], limitGrain: 50, growth: [0.6, 1.4], rateStep: 0.05, span: [3, 6], noun: "fish", limited: "fish" },
  yeast: { prop: "petri-dish", count: "g", time: "h", rate: "perh", start: [2, 10], limit: [100, 400], limitGrain: 10, growth: [0.4, 0.9], rateStep: 0.05, span: [3.5, 6], noun: "yeast", limited: "yeast" },
  rumour: { prop: "population-sign", count: "item", time: "h", rate: "perh", start: [3, 12], limit: [300, 900], limitGrain: 50, growth: [0.4, 0.9], rateStep: 0.05, span: [3.5, 6], noun: "villagers", limited: "villagers who hear it" },
  mould: { prop: "petri-dish", count: "cm2", time: "h", rate: "perh", start: [1, 4], limit: [40, 90], limitGrain: 5, growth: [0.04, 0.09], rateStep: 0.01, span: [3.5, 6], noun: "mould", limited: "mould" },
};

type LogisticDraw = { start: number; limit: number; growth: number; time: number; target: number };

/** Whole counts of the given grain, so the story's numbers read cleanly. */
const roundTo = (n: number, grain: number) => Math.round(n / grain) * grain;

function drawLogistic(ctx: MakeContext, colony: Colony): LogisticDraw {
  for (;;) {
    const start = between(ctx.rng, colony.start[0], colony.start[1]);
    const limit = roundTo(between(ctx.rng, colony.limit[0], colony.limit[1]), colony.limitGrain);
    const growth = Number((Math.round(floatBetween(ctx, colony.growth[0], colony.growth[1]) / colony.rateStep) * colony.rateStep).toFixed(2));
    const time = Math.max(1, Math.round(floatBetween(ctx, colony.span[0], colony.span[1]) / growth));
    const target = Math.round(limit * floatBetween(ctx, 0.35, 0.9));
    if (limit > 8 * start && target > 1.5 * start && target < 0.95 * limit && growth * time >= 2.2) return { start, limit, growth, time, target };
  }
}

/** The one true fact each colony's story states without needing it. */
function colonyExtra(ctx: MakeContext, frame: LogisticFrame): Quantity {
  switch (frame) {
    case "rabbits":
      return quantity("extra", "length of the island", between(ctx.rng, 3, 9) * 100, "m", "distractor");
    case "fish":
      return quantity("extra", "width of the pond", between(ctx.rng, 3, 9) * 10, "m", "distractor");
    case "yeast":
      return quantity("extra", "volume of the vat", between(ctx.rng, 4, 20) * 50, "l", "distractor");
    case "rumour":
      return quantity("extra", "distance to the next town", between(ctx.rng, 5, 25), "km", "distractor");
    case "mould":
      return quantity("extra", "thickness of the jam", between(ctx.rng, 4, 9), "mm", "distractor");
  }
}

type LogisticKit = { ctx: MakeContext; c: Cast; w: World; frame: LogisticFrame; colony: Colony; ask: LogisticAsk; d: LogisticDraw };

type LogisticQuantities = {
  quantities: Quantity[];
  answer: Quantity;
  start: Quantity;
  limit: Quantity;
  growth: Quantity;
  extra: Quantity;
  A: Quantity;
  time?: Quantity;
  E?: Quantity;
  target?: Quantity;
  B?: Quantity;
};

function logisticQuantities(kit: LogisticKit): LogisticQuantities {
  const { colony, d, ask, frame, ctx } = kit;
  const count = colony.count;
  const label = frame === "mould" ? "area of mould" : frame === "yeast" ? "mass of yeast" : "population";
  const start = quantity("start", `starting ${label}`, d.start, count);
  const limit = quantity("limit", `limit the ${frame === "mould" ? "dish" : frame === "yeast" ? "vat" : frame === "fish" ? "pond" : "place"} can hold`, d.limit, count);
  const growth = quantity("growth", "growth rate r", d.growth, colony.rate);
  const extra = colonyExtra(ctx, frame);
  const A = quantity("A", "room left at the start, in starts", (d.limit - d.start) / d.start, "ratio", "between");
  const base = { start, limit, growth, extra, A };
  const stated = [start, limit, growth, extra];
  if (ask === "after") {
    const time = quantity("time", "time that passes", d.time, colony.time);
    const E = quantity("E", "the factor e^(−rt)", Math.exp(-d.growth * d.time), "ratio", "between");
    const answer = quantity("population", `${label} after that time`, d.limit / (1 + A.value * E.value), count, "asked");
    return { ...base, time, E, answer, quantities: [...stated, time, A, E, answer] };
  }
  const target = quantity("target", `${label} to reach`, d.target, count);
  const B = quantity("B", "room left at the target, in targets", (d.limit - d.target) / d.target, "ratio", "between");
  const answer = quantity("duration", "time to reach it", Math.log(A.value / B.value) / d.growth, colony.time, "asked");
  return { ...base, target, B, answer, quantities: [...stated, target, A, B, answer] };
}

function logisticEquations(ask: LogisticAsk) {
  const fixA = equation("A = (limit − start) ÷ start", ["A", "limit", "start"], (v) => v.A * v.start - (v.limit - v.start));
  if (ask === "after")
    return [
      fixA,
      equation("E = e^(−r × time)", ["E", "growth", "time"], (v) => v.E - Math.exp(-v.growth * v.time)),
      equation("population = limit ÷ (1 + A × E)", ["population", "limit", "A", "E"], (v) => v.population * (1 + v.A * v.E) - v.limit),
    ];
  return [
    fixA,
    equation("B = (limit − target) ÷ target", ["B", "limit", "target"], (v) => v.B * v.target - (v.limit - v.target)),
    equation("B = A × e^(−r × time)", ["B", "A", "growth", "duration"], (v) => v.B - v.A * Math.exp(-v.growth * v.duration)),
  ];
}

function logisticSteps(kit: LogisticKit, qs: LogisticQuantities): Step[] {
  const { d, ask, colony } = kit;
  const words = colony.time === "h" ? "hours" : "years";
  const r = reads(d.growth);
  const A = reads(qs.A.value);
  const findA: Step = {
    say: "Measure how far the start sits below the limit, in units of the start.",
    show: "A = (K − P₀) ÷ P₀",
    work: `(${d.limit} − ${d.start}) ÷ ${d.start}`,
    value: qs.A.value,
    unit: "ratio",
    finds: "A",
    wrong: [
      [`${d.limit} ÷ ${d.start}`, "That leaves out the 1: the room left is K − P₀, which is one start less than K ÷ P₀ starts."],
      [`(${d.limit} − ${d.start}) ÷ ${d.limit}`, "Divide by the starting amount P₀, not by the limit."],
      [`${d.start} ÷ (${d.limit} − ${d.start})`, "That is upside down: A is the room left measured in starts."],
    ],
  };
  if (ask === "after") {
    const E = qs.E!;
    return [
      findA,
      {
        say: `The room left to grow into fades like e^(−rt); here is that factor after ${d.time} ${words}.`,
        show: "E = e^(−rt)",
        work: `exp(−${r} × ${d.time})`,
        value: E.value,
        unit: "ratio",
        finds: "E",
        wrong: [
          [`exp(${r} × ${d.time})`, "The pull towards the limit fades with time, so the exponent is negative."],
          [`exp(−${r} ÷ ${d.time})`, "The rate multiplies the time. It does not divide it."],
        ],
      },
      {
        say: "Put A and E into the logistic solution.",
        show: "P = K ÷ (1 + A·E)",
        work: `${d.limit} ÷ (1 + ${A} × ${reads(E.value)})`,
        value: qs.answer.value,
        unit: colony.count,
        finds: "population",
        wrong: [
          [`${d.limit} ÷ (${A} × ${reads(E.value)})`, "The 1 in the denominator matters: at time zero A·E = A, and P must come back to the start."],
          [`${d.limit} × (1 − ${reads(E.value)})`, "That forgets where the population started."],
        ],
      },
    ];
  }
  const B = qs.B!;
  return [
    findA,
    {
      say: "Measure how far the target sits below the limit in the same way, in units of the target.",
      show: "B = (K − P) ÷ P",
      work: `(${d.limit} − ${d.target}) ÷ ${d.target}`,
      value: B.value,
      unit: "ratio",
      finds: "B",
      wrong: [
        [`${d.limit} ÷ ${d.target}`, "That leaves out the 1, as with A: the room left is K − P."],
        [`(${d.limit} − ${d.target}) ÷ ${d.limit}`, "Divide by the target amount, not by the limit."],
      ],
    },
    {
      say: "The room left, measured in units of the population, shrinks like e^(−rt), so the logarithm of A ÷ B, divided by r, is the time.",
      show: "t = ln(A ÷ B) ÷ r",
      work: `ln(${A} ÷ ${reads(B.value)}) ÷ ${r}`,
      value: qs.answer.value,
      unit: colony.time,
      finds: "duration",
      wrong: [
        [`ln(${reads(B.value)} ÷ ${A}) ÷ ${r}`, "That is upside down, which gives a negative time. A is the bigger one."],
        [`log(${A} ÷ ${reads(B.value)}) ÷ ${r}`, "log is base 10. The exponential is undone by ln."],
        [`ln(${A} ÷ ${reads(B.value)})`, "That is r times the time. Divide by r."],
      ],
    },
  ];
}

function logisticMistakes(kit: LogisticKit, qs: LogisticQuantities): Mistake[] {
  const { d, ask } = kit;
  const wholeRoom = d.limit / d.start;
  if (ask === "after") {
    const fade = qs.E!.value;
    return [
      mistake(d.start * Math.exp(d.growth * d.time), "That is unchecked growth, e^(rt) with no limit. The population can't pass K, so the growth must slow.", 2),
      mistake(d.limit / (1 + wholeRoom * fade), "That took A as K ÷ P₀ and forgot to take one start off. A is (K − P₀) ÷ P₀.", 0),
      mistake(d.limit / (qs.A.value * fade), "That drops the 1 from 1 + A·E, so it can overshoot the limit. The 1 keeps the start right at time zero.", 2),
      mistake(d.limit / (1 + fade), "That leaves A out of K ÷ (1 + A·E), so it ignores how far below the limit the start was.", 2),
    ];
  }
  const B = qs.B!.value;
  return [
    mistake(Math.log(d.target / d.start) / d.growth, "That is unchecked growth with no limit. The growth slows as the room runs out, so it takes longer.", 2),
    mistake(Math.log(wholeRoom / B) / d.growth, "That took A as K ÷ P₀ and forgot to take one start off.", 0),
    mistake(Math.log10(qs.A.value / B) / d.growth, "log is base 10. The exponential is undone by ln.", 2),
    mistake(Math.log(qs.A.value / B), "That is r times the time. Divide by r to get the time.", 2),
    mistake(Math.log(d.limit / d.target) / d.growth, "That compares K with the target, not the room left at the start with the room left at the target.", 2),
  ];
}

function logisticGraph(kit: LogisticKit, qs: LogisticQuantities): Diagram {
  const { d, ask, colony } = kit;
  const A = Number(qs.A.value.toPrecision(4));
  const r = Number(d.growth.toPrecision(3));
  const reach = ask === "after" ? d.time : qs.answer.value;
  const unit = colony.time === "h" ? "h" : "years";
  const counted = colony.count === "g" ? "mass (g)" : colony.count === "cm2" ? "area (cm²)" : "number";
  const points =
    ask === "after"
      ? [
          { x: 0, y: d.start, label: String(d.start), ref: "start" },
          { x: d.time, y: qs.answer.value, label: "?", ref: "population" },
        ]
      : [
          { x: 0, y: d.start, label: String(d.start), ref: "start" },
          { x: qs.answer.value, y: d.target, label: `${d.target} at ?`, ref: "target" },
        ];
  return {
    kind: "graph",
    x: { from: 0, to: Math.ceil(reach * 1.2), label: `time (${unit})` },
    y: { from: 0, to: Math.ceil(d.limit * 1.1), label: counted },
    curves: [{ expr: `${d.limit}/(1+${A}e^(-${r}x))`, label: "P" }, { expr: String(d.limit), label: "limit", ref: "limit", dashed: true }],
    points,
  };
}

function colonyStory({ c, w, frame }: LogisticKit, qs: LogisticQuantities): Paragraph[] {
  const th = c.thing.name;
  const { start, limit, growth, extra } = qs;
  const law = key("logistic law");
  const atMost = key("at most");
  const F = c.friend.run;
  const L = c.local;
  const subject = { rabbits: "The number of rabbits", fish: "The number of fish", yeast: "The mass of yeast", rumour: "The number of villagers", mould: "The mould's area" }[frame];
  const grows = frame === "mould" ? "the area already covered" : frame === "yeast" ? "the yeast already there" : "how many there are";
  const rule = para`${subject} follows the ${law}: it grows in proportion to ${grows} and to how much room is left, as dP/dt = rP(1 − P/K), with ${given(growth)} as the growth rate r.`;
  switch (frame) {
    case "rabbits":
      return [
        para`${F} reads about an island ${w.at} where ${given(start, `${start.value} rabbits`)} were released. The grass can feed ${atMost} ${given(limit, `${limit.value} rabbits`)}, and the island is ${given(extra)} long.`,
        rule,
      ];
    case "fish":
      return [
        para`${L.name}, ${L.role}, stocks a pond ${w.at} with ${given(start, `${start.value} fish`)}. The pond can feed ${atMost} ${given(limit, `${limit.value} fish`)}, and it is ${given(extra)} across.`,
        rule,
      ];
    case "yeast":
      return [
        para`${L.name}, ${L.role}, starts a vat of sugary water ${w.at} with ${given(start)} of yeast. The vat can support ${atMost} ${given(limit)} of yeast, and it holds ${given(extra)} of liquid.`,
        rule,
      ];
    case "rumour":
      return [
        para`A rumour that ${article(th)} was seen on the green starts with ${given(start, `${start.value} villagers`)} in a village of ${given(limit, `${limit.value} people`)}, ${given(extra)} from the next town. The number who have heard it can be ${atMost} the whole village.`,
        para`The spread follows the ${law}: it grows in proportion to how many know and how many are left to tell, as dP/dt = rP(1 − P/K), with ${given(growth)} as the rate r.`,
      ];
    case "mould":
      return [
        para`${F} watches mould start to grow on a dish of jam ${w.at}: the first patch is ${given(start)} in area. The dish can hold ${atMost} ${given(limit)} of mould, and the jam is ${given(extra)} thick.`,
        rule,
      ];
  }
}

function colonyQuestion({ frame, ask }: LogisticKit, qs: LogisticQuantities): Paragraph {
  if (ask === "after") {
    const time = given(qs.time!);
    switch (frame) {
      case "rabbits":
        return para`How ${asked("many rabbits")} will be on the island ${time} after they are released?`;
      case "fish":
        return para`How ${asked("many fish")} will be in the pond ${time} after it is stocked?`;
      case "yeast":
        return para`How ${asked("much yeast")} will be in the vat ${time} after it is started?`;
      case "rumour":
        return para`How ${asked("many villagers")} will have heard the rumour ${time} after it starts?`;
      case "mould":
        return para`How much ${asked("area")} will the mould cover ${time} after it starts?`;
    }
  }
  const target = qs.target!;
  switch (frame) {
    case "rabbits":
      return para`How ${asked("long")} after they are released will it be before ${given(target, `${target.value} rabbits`)} are on the island?`;
    case "fish":
      return para`How ${asked("long")} after the pond is stocked will it be before ${given(target, `${target.value} fish`)} swim in it?`;
    case "yeast":
      return para`How ${asked("long")} after the vat is started will it hold ${given(target)} of yeast?`;
    case "rumour":
      return para`How ${asked("long")} after the rumour starts will ${given(target, `${target.value} villagers`)} have heard it?`;
    case "mould":
      return para`How ${asked("long")} after it starts will the mould cover ${given(target)}?`;
  }
}

function logisticDraft(kit: LogisticKit): Draft {
  const { c, ask, colony } = kit;
  const qs = logisticQuantities(kit);
  const answer = qs.answer;
  return {
    story: colonyStory(kit, qs),
    question: colonyQuestion(kit, qs),
    quantities: qs.quantities,
    asked: answer,
    equations: logisticEquations(ask),
    relations: relations(
      "population = K ÷ (1 + A × e^(−r × time))",
      ["population = start × e^(r × time)", "That has no limit. A real population slows down as it nears K."],
      ["population = K × (1 − e^(−r × time))", "That forgets the starting population. At time zero it would give none at all."],
      ["population grows by the same amount each time", "Growth speeds up, then slows towards the limit. It isn't a straight line."],
    ),
    steps: logisticSteps(kit, qs),
    idea: "The logistic law grows like unchecked growth while the room is plentiful, then flattens at the limit K; its solution is K ÷ (1 + A·e^(−rt)).",
    hints: [
      `Which number is the limit the ${colony.limited} can never pass? It stays in the answer as K.`,
      "The starting values fix A = (K − P₀) ÷ P₀. Check that your formula gives P₀ at time zero.",
      ask === "after" ? "Work out e^(−rt) for the time given, then put A and that factor into K ÷ (1 + A·E)." : "Do the same sum for the target to get B, then take ln of A ÷ B and divide by r.",
    ],
    mistakes: plausibleSlips(answer.value, logisticMistakes(kit, qs)),
    keyWords: ["logistic law", "at most"],
    answer: { kind: "number", value: answer.value, unit: answer.unit, form: "decimal", tolerance: { kind: "relative", share: 0.01 }, units: [] },
    scene: { groups: [], people: c.people, caption: `A population growing towards a limit of ${kit.d.limit}`, props: [{ kind: colony.prop }] },
    diagram: logisticGraph(kit, qs),
  };
}

const LOGISTIC_FRAMES: LogisticFrame[] = ["rabbits", "fish", "yeast", "rumour", "mould"];

const LOGISTIC_ASKS: LogisticAsk[] = ["after", "until"];

const logistic: Generator = {
  id: "university.ode.logistic",
  level: "university",
  topic: TOPIC,
  title: "Room to grow",
  frames: LOGISTIC_FRAMES,
  make(ctx, frame) {
    const colony = COLONIES[frame as LogisticFrame];
    const ask = ctx.rng.pick(LOGISTIC_ASKS);
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    return drawUntilSound(() => logisticDraft({ ctx, c, w, frame: frame as LogisticFrame, colony, ask, d: drawLogistic(ctx, colony) }));
  },
};

export const DIFFERENTIAL_EQUATIONS: Generator[] = [newtonCooling, logistic, ...DRAINING_AND_MIXING];
