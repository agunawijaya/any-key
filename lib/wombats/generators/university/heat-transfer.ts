import { asked, between, castFor, equation, given, key, mistake, para, quantity, quantityText, relations, type Cast } from "../../author";
import { metalById, CONVECTION, type Metal } from "../../data/materials";
import { erf, evaluate, prettyWork } from "../../numbers";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Generator, MakeContext, Mark, Mistake, Paragraph, Prop, Quantity, Step } from "../../types";
import { UNITS, type UnitId } from "../../units";
import { article, capitalise } from "../../words";
import { worldOf, type World, type WorldId } from "../../worlds";
import { sensibleMistakes } from "../middle/sensible-mistakes";

/*
 * Heat transfer at University: layered walls (resistances in series), the welded plate (a strip held hot at one end
 * and losing heat to the air along its length), heat soaking into a thick
 * block from one face, and small hot things cooling all through at once.
 * Each problem is a steady fin, a semi-infinite solid or a lumped body, and
 * the first step of each says why that model holds: mL for the fin, the
 * block's thickness against the depth heat has reached, the Biot number for
 * the lumped body.
 */

const TOPIC = "heat-transfer";

/* ---------- Shared pieces ---------- */

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

/** Standard form with three significant figures, in the notation `evaluate` reads: "2.6 × 10^-3". */
function standard(x: number): string {
  const power = Math.floor(Math.log10(Math.abs(x)));
  const mantissa = Number((x / 10 ** power).toPrecision(3));
  return `${mantissa} × 10^${power}`;
}

/**
 * A number as a worked step writes it: two decimals, three significant
 * figures below one, and standard form when that would need four decimals
 * or more (the book never prints that many). A negative goes in brackets so
 * "20 − (−78)" reads as it should.
 */
function num(x: number): string {
  if (x === 0) return "0";
  const rounded = forReader(x);
  const text = String(Math.abs(rounded));
  const plain = /\.\d{4,}|e/.test(text) ? standard(Math.abs(x)) : text;
  return rounded < 0 ? `(−${plain})` : plain;
}

/** A small constant as the story states it, in standard form whatever its size: "1.17 × 10⁻⁴ m²/s". */
const small = (q: Quantity) => given(q, `${prettyWork(standard(q.value))} ${UNITS[q.unit].symbol}`);

/** What a step prints as its result: its working evaluated, rounded the way the reader sees it. Later steps carry this forward. */
const printed = (work: string) => forReader(evaluate(work));

/**
 * Whether a step's working shows a number a hair away from an earlier step's
 * printed result. It is then a different quantity that merely looks alike
 * (erf(z) is close to z near 0.6; an excess temperature can land beside m),
 * and a student copying the working would take one for the other.
 */
function looksCarried(steps: Step[]): boolean {
  const results: number[] = [];
  for (const step of steps) {
    const numbers = (step.work.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (numbers.some((n) => results.some((r) => n !== r && Math.abs(n - r) <= 0.005 * Math.max(n, r)))) return true;
    results.push(printed(step.work));
  }
  return false;
}

/** Whether the printed working, carried forward as written, lands clearly inside the answer's 1%. */
function endsInside(draft: Draft): boolean {
  const last = draft.steps[draft.steps.length - 1];
  return Math.abs(evaluate(last.work) / last.value - 1) <= 0.008;
}

/** A draft from `write`, drawn again (a few times at most) while its steps show a near twin of an earlier result or end too far out. */
function withoutLookalikes(write: () => Draft): Draft {
  let draft = write();
  for (let tries = 0; tries < 20 && (looksCarried(draft.steps) || !endsInside(draft)); tries++) draft = write();
  return draft;
}

const ONE_PERCENT = { kind: "relative", share: 0.01 } as const;

/**
 * Mistakes worth diagnosing: a player could type them, and they sit clearly
 * apart from the answer (a slip that lands within a few percent of the right
 * number would be marked right anyway).
 */
const apart = (answer: number, list: Mistake[]): Mistake[] => sensibleMistakes(answer, list.filter((m) => Math.abs(m.value - answer) > 0.03 * Math.abs(answer)));

const stepOf = (say: string, work: string, value: number, unit: UnitId, finds: string, extra: { show?: string; wrong?: [string, string][] } = {}): Step => ({ say, work, value, unit, finds, ...extra });

function answerFor(q: Quantity, form: "decimal" | "signed" = "decimal"): Draft["answer"] {
  return { kind: "number", value: q.value, unit: q.unit, form, tolerance: ONE_PERCENT, units: [] };
}

const the = (metal: Metal) => capitalise(metal.name);

/* ---------- The welded plate: a fin ---------- */

type FinFrame = "railing" | "bracket" | "trailer" | "sculpture" | "spreader";
type FinModel = "insulated" | "long";
type FinAsk = "point" | "tip" | "flow" | "safe";

type FinSetting = {
  metals: string[];
  /** Convection coefficient range, W/(m²·K). */
  air: readonly [number, number];
  airTemperature: [number, number];
  thicknessMm: [number, number];
  widthCm: [number, number];
  shape: "plate" | "fin";
  /** What the strip is called in this story. */
  part: string;
  opening: (kit: Kit, metal: Metal, T0: Quantity) => Paragraph;
  /** How the air is described: "A sea breeze off the harbour keeps the air at". */
  airWords: (kit: Kit) => string;
  props: Prop["kind"][];
  /** Said of a long strip in this story, when its length needs owning up to. */
  longAside?: string;
};

const FIN_SETTINGS: Record<FinFrame, FinSetting> = {
  railing: {
    metals: ["carbon-steel", "stainless-steel"],
    air: [25, 45],
    airTemperature: [8, 22],
    thicknessMm: [4, 8],
    widthCm: [3, 6],
    shape: "plate",
    part: "strip",
    opening: ({ c }, metal, T0) =>
      para`${c.local.name}, ${c.local.role}, is ${key("welding")} a flat ${metal.name} strip onto a railing post at the boatyard, where a new gangway is going in. The weld holds that end of the strip at ${given(T0)}, and after a few minutes of steady work the temperatures along the strip stop changing.`,
    airWords: () => "A sea breeze off the harbour keeps the air at",
    props: ["welded-plate", "quay-wall"],
  },
  bracket: {
    metals: ["carbon-steel", "iron"],
    air: [10, 25],
    airTemperature: [10, 28],
    thicknessMm: [4, 10],
    widthCm: [4, 8],
    shape: "plate",
    part: "bracket",
    opening: ({ c }, metal, T0) =>
      para`High on the scaffolding, ${c.local.name}, ${c.local.role}, is ${key("welding")} a bracket, a flat ${metal.name} bar, to a column, ready for a walkway. The weld keeps the bracket's root at ${given(T0)}, long enough for the temperatures along it to settle.`,
    airWords: () => "There is hardly a breeze; the air is at",
    props: ["welded-plate", "metal-bar"],
  },
  trailer: {
    metals: ["carbon-steel", "iron"],
    air: [8, 20],
    airTemperature: [12, 26],
    thicknessMm: [3, 8],
    widthCm: [3, 7],
    shape: "plate",
    part: "strip",
    opening: ({ c, w }, metal, T0) =>
      para`${c.local.name}, ${c.local.role}, is mending a cracked trailer ${w.at}. A flat ${metal.name} strip is ${key("welded")} by one end to the frame, sticking straight out, to be bent over the crack later. The weld holds that end at ${given(T0)}, and the temperatures along the strip soon stop changing.`,
    airWords: () => "The doors are shut, so the air is still, at",
    props: ["welded-plate"],
  },
  sculpture: {
    metals: ["carbon-steel", "stainless-steel"],
    air: [8, 20],
    airTemperature: [12, 26],
    thicknessMm: [3, 8],
    widthCm: [2, 6],
    shape: "plate",
    part: "tail",
    opening: ({ c, w }, metal, T0) =>
      para`${c.friend.run} is ${key("welding")} a life-size wombat out of ${metal.name} plate for the parade ${w.at}, with ${article(c.thing.name)} in its paws. The tail is a flat strip welded to the body at one end, and the weld holds that end at ${given(T0)} long enough for the temperatures along the tail to settle.`,
    airWords: () => "The air around the sculpture is still, at",
    props: ["welded-plate"],
    longAside: " (far longer than any real wombat's)",
  },
  spreader: {
    metals: ["copper", "aluminium", "brass"],
    air: [40, 120],
    airTemperature: [18, 26],
    thicknessMm: [1, 3],
    widthCm: [2, 5],
    shape: "plate",
    part: "strip",
    opening: ({ c }, metal, T0) =>
      para`${c.local.name}, ${c.local.role}, has ${key("welded")} a flat ${metal.name} strip to a heater block to carry its heat away, a single cooling fin. The block holds the welded end at ${given(T0)}, and the temperatures along the strip have long since settled.`,
    airWords: () => "A small fan blows air past it at",
    props: ["heat-sink", "welded-plate"],
  },
};

const FIN_WORLDS: Record<FinFrame, WorldId[]> = {
  railing: ["harbour"],
  bracket: ["construction"],
  trailer: ["garage", "farm"],
  sculpture: ["circus", "school"],
  spreader: ["laboratory", "space-station"],
};

/** The strip's numbers: its size, the air, and m, the fin parameter. */
type Strip = { metal: Metal; tMm: number; wCm: number; h: number; Tinf: number; T0: number; m: number; area: number; perimeter: number };

function drawStrip(ctx: MakeContext, s: FinSetting): Strip {
  const metal = metalById(ctx.rng.pick(s.metals));
  const tMm = between(ctx.rng, s.thicknessMm[0], s.thicknessMm[1]);
  const wCm = between(ctx.rng, s.widthCm[0], s.widthCm[1]);
  const h = between(ctx.rng, s.air[0], s.air[1]);
  const Tinf = between(ctx.rng, s.airTemperature[0], s.airTemperature[1]);
  // A weld or a heater block a few hundred degrees above the air.
  const T0 = between(ctx.rng, metal.conductivity > 200 ? 12 : 25, metal.conductivity > 200 ? 25 : 45) * 10;
  const perimeter = 2 * (wCm / 100 + tMm / 1000);
  const area = (wCm / 100) * (tMm / 1000);
  const m = Math.sqrt((h * perimeter) / (metal.conductivity * area));
  return { metal, tMm, wCm, h, Tinf, T0, m, area, perimeter };
}

const finModels: Record<FinModel, FinAsk[]> = { insulated: ["point", "tip", "flow"], long: ["point", "flow", "safe"] };

const weldedFin: Generator = {
  id: "university.heat.welded-fin",
  level: "university",
  topic: TOPIC,
  title: "The welded plate",
  frames: ["railing", "bracket", "trailer", "sculpture", "spreader"],
  worlds: [...new Set(Object.values(FIN_WORLDS).flat())],
  frameWorlds: FIN_WORLDS,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const setting = FIN_SETTINGS[frame as FinFrame];
    const model: FinModel = ctx.rng.float() < 0.5 ? "insulated" : "long";
    const ask = ctx.rng.pick(finModels[model]);
    return withoutLookalikes(() => finProblem(kit, setting, drawStrip(ctx, setting), model, ask));
  },
};

/** The strip's length: short enough to matter (mL between 1.2 and 3.2) with an insulated tip, or many times 1/m when long. */
function finLength(ctx: MakeContext, strip: Strip, model: FinModel): Quantity {
  if (model === "long") {
    // Half-metre steps, at least eight times 1/m, so the far end is at air temperature.
    const shortest = Math.ceil((8 / strip.m) * 2) / 2;
    return quantity("L", "length of the strip", shortest + between(ctx.rng, 0, 3) * 0.5, "m");
  }
  const target = 1.2 + ctx.rng.float() * 2;
  return quantity("L", "length of the strip", Math.max(4, Math.round((target / strip.m) * 100)), "cm");
}

function finProblem(kit: Kit, s: FinSetting, strip: Strip, model: FinModel, ask: FinAsk): Draft {
  const { ctx, c } = kit;
  const { metal, m } = strip;
  const k = metal.conductivity;
  const part = s.part;

  const T0 = quantity("T0", "temperature at the weld", strip.T0, "degC");
  const Tinf = quantity("Tinf", "air temperature", strip.Tinf, "degC");
  const width = quantity("w", `width of the ${part}`, strip.wCm, "cm");
  const thick = quantity("t", `thickness of the ${part}`, strip.tMm, "mm");
  const kQ = quantity("k", `conductivity of ${metal.name}`, k, "WmK");
  const hQ = quantity("h", "convection coefficient", strip.h, "Wm2K");
  const L = finLength(ctx, strip, model);
  const Lm = L.unit === "m" ? L.value : L.value / 100;
  const mQ = quantity("m", "fin parameter m", m, "perm", "between");
  const mL = quantity("mL", "m times the length", m * Lm, "none", "between");
  const useDensity = ctx.rng.float() < 0.5;
  const aside = useDensity ? quantity("rho", `density of ${metal.name}`, metal.density, "kgm3", "distractor") : quantity("cp", `specific heat of ${metal.name}`, metal.specificHeat, "JkgK", "distractor");

  const theta0 = strip.T0 - strip.Tinf;
  const tM = strip.tMm / 1000;
  const wM = strip.wCm / 100;
  const mWork = `√(${strip.h} × 2 × (${num(wM)} + ${num(tM)}) ÷ (${k} × ${num(wM)} × ${num(tM)}))`;
  const mText = num(printed(mWork));

  /* The story. */
  const materialLine = useDensity
    ? para`${the(metal)} conducts heat at ${given(kQ)} and has a density of ${given(aside)}.`
    : para`${the(metal)} conducts heat at ${given(kQ)}; its specific heat is ${given(aside)}.`;
  const sizeLine =
    model === "long"
      ? para`The ${part} is ${given(width)} wide and ${given(thick)} thick, and it runs ${given(L)} from the weld${s.longAside ?? ""}, ${key("so long")} that its far end never warms above the air.`
      : para`The ${part} is ${given(width)} wide and ${given(thick)} thick, and it sticks out ${given(L)} from the weld. Its end face is tiny, so ${key("treat the tip as insulated")}: no heat leaves it.`;
  const airLine = para`${s.airWords(kit)} ${given(Tinf)}, and the ${key("convection coefficient")} between the ${part} and the air is ${given(hQ)}. Ignore radiation.`;
  const story = [s.opening(kit, metal, T0), [...sizeLine, " ", ...materialLine], airLine];

  /* The first steps: m, then (for a long strip) the check that it is long. */
  const mStep = stepOf(
    `Find m from the ${part}'s perimeter P = 2(w + t) and cross-section A = wt, all in metres.`,
    mWork,
    m,
    "perm",
    "m",
    {
      show: "m = √(hP ÷ (kA))",
      wrong: [
        [`√(${strip.h} × 2 × (${wM} + ${strip.tMm}) ÷ (${k} × ${wM} × ${strip.tMm}))`, "That leaves the thickness in millimetres; put every length in metres."],
        [`√(${k} × ${wM} × ${tM} ÷ (${strip.h} × 2 × (${wM} + ${tM})))`, "That's upside down: m grows with h and shrinks as the metal conducts better."],
        [`${strip.h} × 2 × (${wM} + ${tM}) ÷ (${k} × ${wM} × ${tM})`, "That's m²; take the square root."],
      ],
    },
  );
  const mLStep = stepOf(
    `Check the length: mL is far above 5, so cosh(m(L − x)) ÷ cosh(mL) is e^(−mx) to better than a part in a thousand, and the ${part} counts as endless.`,
    `${mText} × ${num(Lm)}`,
    m * Lm,
    "none",
    "mL",
    { show: "mL = m × L", wrong: [[`${mText} × ${num(Lm * 100)}`, "That's the length in centimetres; m is per metre."]] },
  );
  const firstSteps = model === "long" ? [mStep, mLStep] : [mStep];
  const quantities = [T0, Tinf, width, thick, L, kQ, aside, hQ, mQ, ...(model === "long" ? [mL] : [])];
  const mEquation = equation("m = √(hP ÷ (kA)), P = 2(w + t), A = wt", ["m", "h", "w", "t", "k"], (v) => v.m - Math.sqrt((v.h * 2 * (v.w / 100 + v.t / 1000)) / (v.k * (v.w / 100) * (v.t / 1000))));
  const lengthInM = (v: Record<string, number>) => (L.unit === "m" ? v.L : v.L / 100);
  const mLEquation = equation("mL = m × L", ["mL", "m", "L"], (v) => v.mL - v.m * lengthInM(v));
  const firstEquations = model === "long" ? [mEquation, mLEquation] : [mEquation];

  const common = { firstSteps, quantities, firstEquations, mText, theta0, Lm, tM, wM, k, hotLabel: quantityText(T0) };
  const finish = (parts: FinParts): Draft => ({
    ...parts,
    story,
    idea:
      model === "long"
        ? "Along a long fin the excess over the air dies away as e^(−mx), where m = √(hP/(kA)) weighs the heat lost to the air against the heat conducted along."
        : "Along a fin with an insulated tip the excess over the air falls as cosh(m(L − x)) ÷ cosh(mL), where m = √(hP/(kA)).",
    keyWords: ["welding", "welded", "convection coefficient", model === "long" ? "so long" : "treat the tip as insulated"],
    scene: {
      groups: [],
      people: c.people,
      caption: `${quantityText(T0)} at the weld, ${quantityText(Tinf)} in the air`,
      props: s.props.map((kind, i) => (i === 0 ? { kind, label: quantityText(T0) } : { kind })),
    },
  });

  switch (ask) {
    case "point":
      return finish(model === "long" ? longPoint(kit, s, strip, common, L) : insulatedPoint(kit, s, strip, common, L));
    case "tip":
      return finish(insulatedTip(kit, s, strip, common, L));
    case "flow":
      return finish(finFlow(kit, s, strip, common, L, model));
    case "safe":
      return finish(safeDistance(kit, s, strip, common, L));
  }
}

type FinCommon = {
  firstSteps: Step[];
  quantities: Quantity[];
  firstEquations: Draft["equations"];
  mText: string;
  theta0: number;
  Lm: number;
  tM: number;
  wM: number;
  k: number;
  hotLabel: string;
};

type FinParts = Omit<Draft, "story" | "idea" | "keyWords" | "scene">;

function finDiagram(s: FinSetting, strip: Strip, T0: string, length: Quantity, extra: { point?: { at: number; label: string; ref: string }; flow?: Mark } = {}): Diagram {
  return {
    kind: "heat",
    shape: s.shape,
    hot: { label: T0, ref: "T0" },
    air: { label: airLabel(strip), ref: "h" },
    length: { label: quantityText(length), ref: "L" },
    section: { label: `${strip.wCm} cm × ${strip.tMm} mm`, ref: "w" },
    ...(extra.point ? { point: extra.point } : {}),
    ...(extra.flow ? { flow: extra.flow } : {}),
  };
}

const airLabel = (strip: Strip) => `${strip.Tinf}°C, h = ${strip.h} W/(m²·K)`;

/** How the excess over the air is worked out at one place along the strip: the formula, its arithmetic and the slips. */
type Along = {
  /** The share of θ₀ left there, worked out in full. */
  share: number;
  /** The formula as the step shows it, and the arithmetic that follows θ₀ in the step ("× e^(−8.1 × 0.2)"); the wrong ones likewise. */
  show: string;
  tail: string;
  wrong: [string, string][];
  say: string;
  equation: Draft["equations"][number];
  /** Shares a student might use by mistake, with why. */
  slips: [number, string][];
};

/** The temperature at one place along the strip, in two steps after m: the excess over the air there, then T. */
function temperatureAlong(s: FinSetting, strip: Strip, f: FinCommon, T: Quantity, extra: Quantity[], along: Along): Omit<FinParts, "question" | "relations" | "hints" | "diagram"> {
  const excess = quantity("excess", "excess over the air there", f.theta0 * along.share, "K", "between");
  const thetaText = `(${num(strip.T0)} − ${num(strip.Tinf)})`;
  const excessText = num(printed(`${thetaText} ${along.tail}`));
  const at = f.firstSteps.length;
  return {
    quantities: [...f.quantities, ...extra, excess, T],
    asked: T,
    equations: [...f.firstEquations, along.equation, equation("T = T∞ + θ", [T.id, "Tinf", "excess"], (v) => v[T.id] - v.Tinf - v.excess)],
    steps: [
      ...f.firstSteps,
      stepOf(along.say, `${thetaText} ${along.tail}`, excess.value, "K", "excess", { show: along.show, wrong: along.wrong.map(([tail, why]) => [`${thetaText} ${tail}`, why]) }),
      stepOf("Add that excess to the air temperature.", `${num(strip.Tinf)} + ${excessText}`, T.value, "degC", T.id, {
        show: "T = T∞ + θ",
        wrong: [
          [excessText, "That's only the excess over the air; add the air temperature."],
          [`${num(strip.T0)} − ${excessText}`, "θ is what's left above the air, not how far the strip has cooled from the weld."],
        ],
      }),
    ],
    mistakes: apart(T.value, [
      ...along.slips.map(([share, why]) => mistake(strip.Tinf + f.theta0 * share, why, at)),
      mistake(strip.T0 * along.share, "That shrinks the whole °C reading. Only the excess over the air, T₀ − T∞, dies away.", at),
    ]),
    answer: answerFor(T),
  };
}

/** The temperature a stated distance along a short strip with an insulated tip. */
function insulatedPoint(kit: Kit, s: FinSetting, strip: Strip, f: FinCommon, L: Quantity): FinParts {
  const { m } = strip;
  const xCm = between(kit.ctx.rng, Math.max(1, Math.round(L.value * 0.2)), Math.max(2, Math.round(L.value * 0.8)));
  const x = quantity("x", "distance from the weld", Math.min(xCm, L.value - 1), "cm");
  const xm = x.value / 100;
  const share = Math.cosh(m * (f.Lm - xm)) / Math.cosh(m * f.Lm);
  const T = quantity("Tx", "temperature at that point", strip.Tinf + f.theta0 * share, "degC", "asked");
  const arg = `${f.mText} × (${num(f.Lm)} − ${num(xm)})`;
  return {
    ...temperatureAlong(s, strip, f, T, [x], {
      share,
      say: "With an insulated tip the excess over the air at x is θ₀ cosh(m(L − x)) ÷ cosh(mL), with lengths in metres.",
      show: "θ = (T₀ − T∞) cosh(m(L − x)) ÷ cosh(mL)",
      tail: `× cosh(${arg}) ÷ cosh(${f.mText} × ${num(f.Lm)})`,
      wrong: [
        [`× cosh(${num(f.Lm)} − ${num(xm)}) ÷ cosh(${num(f.Lm)})`, "m is missing: the cosh takes m(L − x), a pure number."],
        [`× cosh(${f.mText} × ${num(xm)}) ÷ cosh(${f.mText} × ${num(f.Lm)})`, "That measures x from the tip instead of from the weld."],
      ],
      equation: equation("θ = (T₀ − T∞) cosh(m(L − x)) ÷ cosh(mL)", ["excess", "T0", "Tinf", "m", "L", "x"], (v) => v.excess - ((v.T0 - v.Tinf) * Math.cosh(v.m * (v.L / 100 - v.x / 100))) / Math.cosh((v.m * v.L) / 100)),
      slips: [
        [Math.cosh(f.Lm - xm) / Math.cosh(f.Lm), "That leaves m out of the cosh. Its argument is m(L − x), a pure number."],
        [Math.cosh(m * xm) / Math.cosh(m * f.Lm), "That measures x from the tip. Measure it from the weld, so the cosh takes L − x."],
        [Math.exp(-m * xm), "That's the endless-strip formula. This strip is short with an insulated tip, so use cosh."],
      ],
    }),
    question: para`Once the temperatures have settled, what is the ${asked("temperature")} of the ${s.part} ${given(x)} from the weld?`,
    relations: relations(
      "T − T∞ = (T₀ − T∞) cosh(m(L − x)) ÷ cosh(mL)",
      ["T = T₀ cosh(m(L − x)) ÷ cosh(mL)", "Only the excess over the air dies away along the strip; the air temperature stays."],
      ["T − T∞ = (T₀ − T∞) e^(−mx)", "That's for an endless strip. This one is short with an insulated tip, so the cosh form holds."],
      ["T − T∞ = (T₀ − T∞) cosh(mx) ÷ cosh(mL)", "That measures x from the tip; x here is measured from the weld."],
    ),
    hints: ["Work out m first; mL tells you how quickly the strip cools along its length.", "With an insulated tip the excess over the air follows cosh(m(L − x)).", "Keep every length in metres."],
    diagram: finDiagram(s, strip, f.hotLabel, L, { point: { at: x.value / L.value, label: `? at ${quantityText(x)}`, ref: "Tx" } }),
  };
}

/** The temperature a stated distance along a strip long enough to count as endless. */
function longPoint(kit: Kit, s: FinSetting, strip: Strip, f: FinCommon, L: Quantity): FinParts {
  const { m } = strip;
  // Between about half and three times 1/m from the weld, where the strip is still well above the air.
  const nearest = Math.ceil(40 / m);
  const x = quantity("x", "distance from the weld", between(kit.ctx.rng, nearest, Math.max(nearest + 1, Math.floor(300 / m))), "cm");
  const xm = x.value / 100;
  const share = Math.exp(-m * xm);
  const T = quantity("Tx", "temperature at that point", strip.Tinf + f.theta0 * share, "degC", "asked");
  return {
    ...temperatureAlong(s, strip, f, T, [x], {
      share,
      say: "Along an endless strip the excess over the air at x is θ₀ e^(−mx), with x in metres.",
      show: "θ = (T₀ − T∞) e^(−mx)",
      tail: `× e^(−${f.mText} × ${num(xm)})`,
      wrong: [
        [`× e^(−${f.mText} × ${x.value})`, "That's x in centimetres; m is per metre."],
        [`× e^(−${num(xm)})`, "m is missing: the exponent is mx, a pure number."],
      ],
      equation: equation("θ = (T₀ − T∞) e^(−mx)", ["excess", "T0", "Tinf", "m", "x"], (v) => v.excess - (v.T0 - v.Tinf) * Math.exp((-v.m * v.x) / 100)),
      slips: [
        [Math.exp(-m * x.value), "That puts x in centimetres while m is per metre."],
        [Math.exp(-xm), "That leaves m out of the exponent. It is mx, a pure number."],
      ],
    }),
    question: para`Once the temperatures have settled, what is the ${asked("temperature")} of the ${s.part} ${given(x)} from the weld?`,
    relations: relations(
      "T − T∞ = (T₀ − T∞) e^(−mx)",
      ["T = T₀ e^(−mx)", "Only the excess over the air dies away along the strip; the air temperature stays."],
      ["T − T∞ = (T₀ − T∞) e^(−x/m)", "m is per metre, so the exponent is m times x, a pure number."],
      ["T − T∞ = (T₀ − T∞)(1 − mx)", "The excess falls off exponentially, not in a straight line."],
    ),
    hints: ["Work out m first, then check mL is large enough for the strip to count as endless.", "Along an endless strip the excess over the air falls as e^(−mx).", "Keep every length in metres."],
    diagram: finDiagram(s, strip, f.hotLabel, L, { point: { at: Math.min(0.5, xm / f.Lm), label: `? at ${quantityText(x)}`, ref: "Tx" } }),
  };
}

/** The temperature at the insulated tip. */
function insulatedTip(_kit: Kit, s: FinSetting, strip: Strip, f: FinCommon, L: Quantity): FinParts {
  const { m } = strip;
  const share = 1 / Math.cosh(m * f.Lm);
  const T = quantity("Ttip", "temperature at the tip", strip.Tinf + f.theta0 * share, "degC", "asked");
  return {
    ...temperatureAlong(s, strip, f, T, [], {
      share,
      say: "At the tip x = L, so the excess over the air there is θ₀ ÷ cosh(mL).",
      show: "θ_tip = (T₀ − T∞) ÷ cosh(mL)",
      tail: `÷ cosh(${f.mText} × ${num(f.Lm)})`,
      wrong: [
        [`÷ cosh(${num(f.Lm)})`, "m is missing: the cosh takes mL, a pure number."],
        [`× e^(−${f.mText} × ${num(f.Lm)})`, "That's the endless-strip answer; with an insulated tip it's 1 ÷ cosh(mL)."],
      ],
      equation: equation("θ_tip = (T₀ − T∞) ÷ cosh(mL)", ["excess", "T0", "Tinf", "m", "L"], (v) => v.excess - (v.T0 - v.Tinf) / Math.cosh((v.m * v.L) / 100)),
      slips: [
        [1 / Math.cosh(f.Lm), "That leaves m out of the cosh. Its argument is mL, a pure number."],
        [Math.exp(-m * f.Lm), "That's the endless-strip formula. With an insulated tip the excess left is θ₀ ÷ cosh(mL)."],
      ],
    }),
    question: para`What ${asked("temperature")} does the free end of the ${s.part} settle at?`,
    relations: relations(
      "T_tip − T∞ = (T₀ − T∞) ÷ cosh(mL)",
      ["T_tip − T∞ = (T₀ − T∞) e^(−mL)", "That's for an endless strip; an insulated tip keeps a little more heat, so the cosh form holds."],
      ["T_tip = T₀ ÷ cosh(mL)", "Only the excess over the air shrinks; the air temperature stays."],
    ),
    hints: ["Work out m first, then mL.", "At an insulated tip, x = L in the cosh formula.", "Keep every length in metres."],
    diagram: finDiagram(s, strip, f.hotLabel, L, { point: { at: 1, label: "?", ref: "Ttip" } }),
  };
}

/** The heat the weld pours into the strip: kAm θ₀ tanh(mL), or kAm θ₀ when the strip is long. */
function finFlow(_kit: Kit, s: FinSetting, strip: Strip, f: FinCommon, L: Quantity, model: FinModel): FinParts {
  const { m } = strip;
  const long = model === "long";
  const factor = long ? 1 : Math.tanh(m * f.Lm);
  const q = quantity("q", "heat flow from the weld", f.k * strip.area * m * f.theta0 * factor, "W", "asked");
  const tanhText = long ? "" : ` × tanh(${f.mText} × ${num(f.Lm)})`;
  const base = `${f.k} × ${f.wM} × ${f.tM}`;
  const areaInMm = (strip.wCm / 100) * strip.tMm;
  const mInMm = Math.sqrt((strip.h * 2 * (strip.wCm / 100 + strip.tMm)) / (f.k * areaInMm));
  const mHalf = m / Math.SQRT2;
  return {
    question: para`How much ${asked("heat")} flows from the weld into the ${s.part}, in watts?`,
    quantities: [...f.quantities, q],
    asked: q,
    equations: [
      ...f.firstEquations,
      long
        ? equation("q = √(hPkA) θ₀ = kAm (T₀ − T∞)", ["q", "k", "w", "t", "m", "T0", "Tinf"], (v) => v.q - v.k * (v.w / 100) * (v.t / 1000) * v.m * (v.T0 - v.Tinf))
        : equation("q = kAm (T₀ − T∞) tanh(mL)", ["q", "k", "w", "t", "m", "T0", "Tinf", "L"], (v) => v.q - v.k * (v.w / 100) * (v.t / 1000) * v.m * (v.T0 - v.Tinf) * Math.tanh((v.m * v.L) / 100)),
    ],
    relations: long
      ? relations(
          "q = √(hPkA) (T₀ − T∞)",
          ["q = hPL (T₀ − T∞)", "That treats the whole strip as if it were at the weld's temperature; most of it is much cooler."],
          ["q = √(hPkA) T₀", "Heat flows because of the excess over the air, T₀ − T∞."],
        )
      : relations(
          "q = √(hPkA) (T₀ − T∞) tanh(mL)",
          ["q = √(hPkA) (T₀ − T∞)", "That's for an endless strip; this one is short, so multiply by tanh(mL)."],
          ["q = hPL (T₀ − T∞)", "That treats the whole strip as if it were at the weld's temperature; it cools along its length."],
        ),
    steps: [
      ...f.firstSteps,
      stepOf(
        long ? `All the heat the ${s.part} gives the air enters at the weld: q = √(hPkA) θ₀, and √(hPkA) is kAm.` : `All the heat the ${s.part} gives the air enters at the weld: q = √(hPkA) θ₀ tanh(mL), and √(hPkA) is kAm.`,
        `${base} × ${f.mText} × (${num(strip.T0)} − ${num(strip.Tinf)})${tanhText}`,
        q.value,
        "W",
        "q",
        {
          show: long ? "q = √(hPkA) (T₀ − T∞) = kAm (T₀ − T∞)" : "q = √(hPkA) (T₀ − T∞) tanh(mL) = kAm (T₀ − T∞) tanh(mL)",
          wrong: [
            [`${base} × ${f.mText} × ${num(strip.T0)}${tanhText}`, "Heat flows because of the excess over the air; use T₀ − T∞."],
            ...(long ? [] : ([[`${base} × ${f.mText} × (${num(strip.T0)} − ${num(strip.Tinf)})`, "That's for an endless strip; a short one gives less, by tanh(mL)."]] as [string, string][])),
          ],
        },
      ),
    ],
    hints: ["Work out m first.", "In steady state, every watt the strip loses to the air came in through the weld.", "√(hPkA) is the same as kAm."],
    mistakes: apart(q.value, [
      mistake(f.k * strip.area * m * strip.T0 * factor, "That uses the weld's temperature in °C. Heat flows because of the excess over the air, T₀ − T∞.", f.firstSteps.length),
      mistake(f.k * strip.area * m * f.theta0, "That's the endless-strip heat flow. This strip is short, so multiply by tanh(mL).", f.firstSteps.length),
      mistake(f.k * areaInMm * mInMm * f.theta0 * (long ? 1 : Math.tanh(mInMm * f.Lm)), "That keeps the thickness in millimetres. Put every length in metres before working out A and m.", 0),
      mistake(f.k * strip.area * mHalf * f.theta0 * (long ? 1 : Math.tanh(mHalf * f.Lm)), "That takes the perimeter as w + t, one face only. Heat leaves both faces: P = 2(w + t).", 0),
      mistake(strip.h * strip.perimeter * f.Lm * f.theta0, "That treats the whole strip as if it were at the weld's temperature. It cools along its length, which is what the fin formula accounts for.", f.firstSteps.length),
    ]),
    answer: answerFor(q),
    diagram: finDiagram(s, strip, f.hotLabel, L, { flow: { label: "Q = ?", ref: "q" } }),
  };
}

/** Where a long strip has cooled to a temperature safe to hold. */
function safeDistance(kit: Kit, s: FinSetting, strip: Strip, f: FinCommon, L: Quantity): FinParts {
  const { m } = strip;
  const safe = quantity("Tsafe", "temperature safe to hold", between(kit.ctx.rng, 9, 12) * 5, "degC");
  const thetaSafe = safe.value - strip.Tinf;
  const xM = Math.log(f.theta0 / thetaSafe) / m;
  const x = quantity("xSafe", "distance to the safe point", xM * 100, "cm", "asked");
  const ratioText = `(${num(strip.T0)} − ${num(strip.Tinf)}) ÷ (${num(safe.value)} − ${num(strip.Tinf)})`;
  return {
    question: para`${kit.c.friend.run} can hold the ${s.part} with a glove where it is no hotter than ${given(safe)}. How ${asked("far")} from the weld is the first point that cool?`,
    quantities: [...f.quantities, safe, x],
    asked: x,
    equations: [...f.firstEquations, equation("T_safe − T∞ = (T₀ − T∞) e^(−mx)", ["Tsafe", "Tinf", "T0", "m", "xSafe"], (v) => v.Tsafe - v.Tinf - (v.T0 - v.Tinf) * Math.exp((-v.m * v.xSafe) / 100))],
    relations: relations(
      "x = ln((T₀ − T∞) ÷ (T − T∞)) ÷ m",
      ["x = ln(T₀ ÷ T) ÷ m", "A ratio of °C readings means nothing here; the excess over the air is what decays."],
      ["x = m ln((T₀ − T∞) ÷ (T − T∞))", "m is per metre, so divide by it to get a length."],
    ),
    steps: [
      ...f.firstSteps,
      stepOf("Set the excess at x to the safe excess and take logs: e^(−mx) = θ ÷ θ₀, so x = ln(θ₀ ÷ θ) ÷ m.", `ln(${ratioText}) ÷ ${f.mText}`, xM, "m", "xSafe", {
        show: "T − T∞ = (T₀ − T∞) e^(−mx), so x = ln((T₀ − T∞) ÷ (T − T∞)) ÷ m",
        wrong: [
          [`ln(${num(strip.T0)} ÷ ${num(safe.value)}) ÷ ${f.mText}`, "A ratio of °C readings means nothing; use the excess over the air."],
          [`log(${ratioText}) ÷ ${f.mText}`, "e^(−mx) is undone by the natural log, ln, not log to base 10."],
        ],
      }),
    ],
    hints: ["Work out m, and check that the strip counts as endless.", "Along an endless strip the excess over the air falls as e^(−mx).", "Undo the exponential with ln."],
    mistakes: apart(x.value, [
      mistake((Math.log(strip.T0 / safe.value) / m) * 100, "That divides the °C readings. The excess over the air is what decays: (T₀ − T∞) ÷ (T − T∞).", f.firstSteps.length),
      mistake((Math.log10(f.theta0 / thetaSafe) / m) * 100, "That uses log to base 10. e^(−mx) is undone by the natural log, ln.", f.firstSteps.length),
      mistake(xM, "That's the distance in metres; the question wants centimetres.", f.firstSteps.length),
    ]),
    answer: answerFor(x),
    diagram: finDiagram(s, strip, f.hotLabel, L, { point: { at: Math.min(0.5, xM / f.Lm), label: `${quantityText(safe)} at ?`, ref: "xSafe" } }),
  };
}

/* ---------- Heat soaking into a thick block ---------- */

type SoakFrame = "weight" | "quench" | "preheat" | "cold";
type SoakAsk = "temperature" | "time" | "depth";

type SoakSetting = {
  metals: string[];
  /** The block's start and the face's held temperature, as ranges. */
  start: [number, number];
  face: [number, number];
  /** Temperatures may fall below zero. */
  signed: boolean;
  opening: (kit: Kit, metal: Metal, Ti: Quantity, Ts: Quantity, thick: Quantity) => Paragraph;
  props: Prop["kind"][];
  /** What the story calls the solid: block, bar, slab, base. */
  body: string;
  /** The moment the clock starts, as a question words it: "the bar goes into the water". */
  moment: string;
};

const SURFACES: Partial<Record<WorldId, string>> = {
  bakery: "the hot stone floor of the bread oven",
  kitchen: "a hot griddle",
  market: "the hot plate of the pancake stall",
};

const COLD_FACES: Partial<Record<WorldId, string>> = {
  laboratory: "a slab of dry ice",
  "space-station": "the station's radiator cold plate",
  circus: "the frozen surface of the ice rink",
};

const SOAK_SETTINGS: Record<SoakFrame, SoakSetting> = {
  weight: {
    metals: ["brass", "iron"],
    start: [16, 24],
    face: [18, 28],
    signed: false,
    opening: ({ c, w }, metal, Ti, Ts, thick) =>
      para`${c.local.name}, ${c.local.role}, needs a heavy weight and borrows the biggest one from the old scales: a solid block of ${metal.name}, ${given(thick)} tall, sitting at ${given(Ti)}. ${capitalise(c.local.they)} ${c.local.does("set")} it down flat on ${SURFACES[w.id] ?? "a hot plate"}, which holds its bottom face at ${given(Ts)} from that moment on.`,
    props: ["kitchen-scale"],
    body: "block",
    moment: "the block is set down",
  },
  quench: {
    metals: ["carbon-steel", "stainless-steel", "iron"],
    start: [30, 60],
    face: [10, 30],
    signed: false,
    opening: ({ c }, metal, Ti, Ts, thick) =>
      para`${c.local.name}, ${c.local.role}, lifts a thick ${metal.name} bar, ${given(thick)} across, out of the furnace at ${given(Ti)} and ${key("quenches")} it end first in a tank of fast-stirred water. The water is so well stirred that the bar's end face drops to the water's ${given(Ts)} at once and stays there.`,
    props: ["metal-bar"],
    body: "bar",
    moment: "the bar goes into the water",
  },
  preheat: {
    metals: ["carbon-steel"],
    start: [5, 25],
    face: [15, 30],
    signed: false,
    opening: ({ c, w }, metal, Ti, Ts, thick) =>
      para`Before a big weld ${w.at}, ${c.local.name}, ${c.local.role}, plays a wide torch over the face of a ${metal.name} slab ${given(thick)} thick, which starts at ${given(Ti)}. The torch holds the face at ${given(Ts)}, and the heat begins to ${key("soak")} into the steel behind it.`,
    props: ["welded-plate"],
    body: "slab",
    moment: "the torch goes on",
  },
  cold: {
    metals: ["copper", "aluminium", "brass"],
    start: [18, 26],
    face: [-8, -2],
    signed: true,
    opening: ({ c, w }, metal, Ti, Ts, thick) =>
      para`${c.friend.run} has cast a solid ${metal.name} wombat, holding ${article(c.thing.name)}, on a block base ${given(thick)} deep, and it has been sitting at ${given(Ti)}. ${c.friend.They} ${c.friend.does("stand")} it on ${COLD_FACES[w.id] ?? "a cold plate"}, which holds the bottom face of the base at ${given(Ts)} from that moment on. A thermometer probe is set into the base to read the temperature inside.`,
    props: ["thermometer"],
    body: "base",
    moment: "the base is stood on its cold surface",
  },
};

const SOAK_WORLDS: Record<SoakFrame, WorldId[]> = {
  weight: ["bakery", "kitchen", "market"],
  quench: ["garage", "laboratory", "farm"],
  preheat: ["harbour", "construction"],
  cold: ["laboratory", "space-station", "circus"],
};

/** The face temperature of the cold frame, by world: dry ice, a radiator plate, a rink. */
const COLD_RANGES: Partial<Record<WorldId, [number, number]>> = { laboratory: [-78, -78], "space-station": [-40, -20], circus: [-8, -3] };

/** z with erf(z) = share, by bisection: erf rises steadily, so one root. */
function inverseErf(share: number): number {
  let [lo, hi] = [0, 4];
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (erf(mid) < share) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

type Soak = { metal: Metal; Ti: number; Ts: number; tS: number; xMm: number; inMinutes: boolean };

/** Times that let heat reach a centimetre or a few into this metal: √(αt) between 1 and 4 cm. */
function drawSoakTime(ctx: MakeContext, metal: Metal): { tS: number; inMinutes: boolean } {
  const reach = 0.01 + ctx.rng.float() * 0.03;
  const seconds = (reach * reach) / metal.diffusivity;
  if (seconds >= 150) return { tS: Math.max(3, Math.round(seconds / 60)) * 60, inMinutes: true };
  return { tS: Math.max(2, Math.round(seconds)), inMinutes: false };
}

function drawSoak(ctx: MakeContext, s: SoakSetting, frame: SoakFrame, zMax: number): Soak {
  const metal = metalById(ctx.rng.pick(s.metals));
  for (let tries = 0; ; tries++) {
    const { tS, inMinutes } = drawSoakTime(ctx, metal);
    const reach = Math.sqrt(metal.diffusivity * tS);
    const z = 0.25 + ctx.rng.float() * (zMax - 0.3);
    const xMm = Math.max(2, Math.round(2 * z * reach * 1000));
    const cold = frame === "cold" ? COLD_RANGES[ctx.world] ?? [-30, -10] : undefined;
    const Ti = frame === "quench" ? between(ctx.rng, s.start[0], s.start[1]) * 10 : between(ctx.rng, s.start[0], s.start[1]);
    const Ts = cold ? between(ctx.rng, cold[0], cold[1]) : frame === "quench" ? between(ctx.rng, s.face[0], s.face[1]) : between(ctx.rng, s.face[0], s.face[1]) * 10;
    const zTrue = xMm / 1000 / (2 * reach);
    // A temperature near 0 °C makes a one-percent tolerance meaningless, so the cold stories keep clear of it.
    const there = Ts + (Ti - Ts) * erf(zTrue);
    const clearOfZero = !cold || Math.abs(there) >= 10;
    if ((zTrue >= 0.22 && zTrue <= zMax && clearOfZero) || tries > 60) return { metal, Ti, Ts, tS, xMm, inMinutes };
  }
}

const transientSoak: Generator = {
  id: "university.heat.transient-soak",
  level: "university",
  topic: TOPIC,
  title: "Heat soaking in",
  frames: ["weight", "quench", "preheat", "cold"],
  worlds: [...new Set(Object.values(SOAK_WORLDS).flat())],
  frameWorlds: SOAK_WORLDS,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const setting = SOAK_SETTINGS[frame as SoakFrame];
    const ask = ctx.rng.pick<SoakAsk>(["temperature", "temperature", "time", "depth"]);
    // Read backwards from a table, z is written to three figures, so the inverse problems keep it below 1.
    const zMax = ask === "temperature" ? 1.3 : 0.95;
    return withoutLookalikes(() => soakProblem(kit, setting, drawSoak(ctx, setting, frame as SoakFrame, zMax), ask));
  },
};

function soakProblem(kit: Kit, s: SoakSetting, soak: Soak, ask: SoakAsk): Draft {
  const { c } = kit;
  const { metal } = soak;
  const alpha = metal.diffusivity;
  const span = soak.Ti - soak.Ts;

  // An inverse problem states a round target temperature and works the time or depth back from it.
  const forwardShare = erf(soak.xMm / 1000 / (2 * Math.sqrt(alpha * soak.tS)));
  const target = Math.round(soak.Ts + span * forwardShare);
  const targetShare = (target - soak.Ts) / span;
  const zBack = inverseErf(targetShare);
  const tS = ask === "time" ? (soak.xMm / 1000) ** 2 / (4 * alpha * zBack ** 2) : soak.tS;
  const xM = ask === "depth" ? 2 * zBack * Math.sqrt(alpha * soak.tS) : soak.xMm / 1000;
  const reach = Math.sqrt(alpha * tS);
  // The block is many times deeper than the heat has reached, so it counts as semi-infinite.
  const thickCm = Math.max(10, Math.ceil((8 * reach * 100) / 5) * 5);

  const Ti = quantity("Ti", "starting temperature", soak.Ti, "degC", "given", s.signed);
  const Ts = quantity("Ts", "temperature held at the face", soak.Ts, "degC", "given", s.signed);
  const thick = quantity("thick", "thickness of the block", thickCm, "cm", "distractor");
  const alphaQ = quantity("alpha", `diffusivity of ${metal.name}`, alpha, "m2s");
  const kQ = quantity("k", `conductivity of ${metal.name}`, metal.conductivity, "WmK", "distractor");
  const timeUnit: UnitId = soak.inMinutes ? "min" : "s";
  const timeValue = (seconds: number) => (soak.inMinutes ? seconds / 60 : seconds);
  const timeQ = quantity("time", "time since the face changed", timeValue(tS), timeUnit, ask === "time" ? "asked" : "given");
  const depthQ = quantity("x", "depth below the face", ask === "depth" ? xM * 1000 : soak.xMm, "mm", ask === "depth" ? "asked" : "given");
  const targetQ = quantity("Tx", "temperature at that depth", ask === "temperature" ? soak.Ts + span * forwardShare : target, "degC", ask === "temperature" ? "asked" : "given", s.signed);
  const z = quantity("z", "the erf argument z", xM / (2 * reach), "none", "between");
  const share = quantity("share", "share of the starting difference left", ask === "temperature" ? forwardShare : targetShare, "ratio", "between");

  const opening = s.opening(kit, metal, Ti, Ts, thick);
  const materialLine = para`${the(metal)} has a thermal ${key("diffusivity")} of ${small(alphaQ)} and a conductivity of ${given(kQ)}.`;
  const modelLine = para`The ${s.body} is far thicker than the depth the heat reaches in the time that matters, so ${key("treat it as semi-infinite")}.`;
  const story = [opening, [...materialLine, " ", ...modelLine]];

  const tWork = num(tS);
  const tMinutes = timeValue(tS);
  const tGiven = soak.inMinutes ? `Put the time in seconds (${num(tMinutes)} min = ${tWork} s) and the depth in metres` : "Put the depth in metres";
  // The depth is written as millimetres over 1000: 0.017 m would print as "0.017", a figure short of the three the book shows.
  const xText = `(${num(xM * 1000)} ÷ 1000)`;
  const zFromT = (seconds: string) => `${xText} ÷ (2 × √(${num(alpha)} × ${seconds}))`;
  const tsText = num(soak.Ts);
  const tiText = num(soak.Ti);
  // Each step works from the one before as printed: z, then erf(z) or the share, then the table's z.
  const forwardZText = num(printed(zFromT(tWork)));
  const shareText = num(ask === "temperature" ? printed(`erf(${forwardZText})`) : printed(`(${num(target)} − ${tsText}) ÷ (${tiText} − ${tsText})`));
  const zText = ask === "temperature" ? forwardZText : num(inverseErf(Number(shareText)));

  const shareEquation = equation("(T − Ts) ÷ (Ti − Ts) = erf(z)", ["share", "z"], (v) => v.share - erf(v.z));
  const zEquation = equation("z = x ÷ (2√(αt))", ["z", "x", "alpha", "time"], (v) => v.z - v.x / 1000 / (2 * Math.sqrt(v.alpha * v.time * (soak.inMinutes ? 60 : 1))));
  const tempEquation = equation("T = Ts + (Ti − Ts) × share", ["Tx", "Ts", "Ti", "share"], (v) => v.Tx - v.Ts - (v.Ti - v.Ts) * v.share);
  const tempFromShare = equation("share = (T − Ts) ÷ (Ti − Ts)", ["share", "Tx", "Ts", "Ti"], (v) => v.share * (v.Ti - v.Ts) - (v.Tx - v.Ts));

  const quantities = [Ti, Ts, thick, alphaQ, kQ, timeQ, depthQ, targetQ, ...(ask === "temperature" ? [z] : []), share];
  const signedForm = s.signed ? "signed" : "decimal";
  const common = {
    story,
    idea: "A face suddenly held at a new temperature sends the change into a thick solid as erf(x ÷ (2√(αt))): the depth reached grows with the square root of time.",
    keyWords: ["diffusivity", "treat it as semi-infinite"],
    scene: { groups: [], people: c.people, caption: `${quantityText(Ts)} at the face, ${quantityText(Ti)} inside`, props: s.props.map((kind) => ({ kind })) },
    diagram: {
      kind: "heat",
      shape: "wall",
      hot: { label: quantityText(Ts), ref: "Ts" },
      cold: { label: quantityText(Ti), ref: "Ti" },
      length: { label: ask === "depth" ? "?" : quantityText(depthQ), ref: "x" },
      point: { at: Math.min(0.8, Math.max(0.15, z.value / 1.6)), label: ask === "temperature" ? "?" : quantityText(targetQ), ref: "Tx" },
    } satisfies Diagram,
    relations: relations(
      "(T − Ts) ÷ (Ti − Ts) = erf(x ÷ (2√(αt)))",
      ["(T − Ts) ÷ (Ti − Ts) = erf(x ÷ (2√(kt)))", "k is the conductivity; the heat equation spreads temperature with the diffusivity α."],
      ["(T − Ts) ÷ (Ti − Ts) = erf(x ÷ (2αt))", "The depth reached grows with √(αt), not with αt."],
      ["(T − Ti) ÷ (Ts − Ti) = erf(x ÷ (2√(αt)))", "erf(z) is the share of the starting difference still left, so measure from the face temperature."],
    ),
  };

  if (ask === "temperature") {
    const T = targetQ;
    const zMinutes = soak.inMinutes ? xM / (2 * Math.sqrt(alpha * tMinutes)) : NaN;
    const zWithK = xM / (2 * Math.sqrt(metal.conductivity * tS));
    return {
      ...common,
      question: para`How ${asked("hot")} is the metal ${given(depthQ)} in from that face, ${given(timeQ)} after ${s.moment}?`,
      quantities,
      asked: T,
      equations: [zEquation, shareEquation, tempEquation],
      steps: [
        stepOf(`${tGiven}, then find z, the depth measured against how far heat has spread.`, zFromT(tWork), z.value, "none", "z", {
          show: "z = x ÷ (2√(αt))",
          wrong: [
            ...(soak.inMinutes ? ([[zFromT(num(tMinutes)), "That leaves the time in minutes; α is per second."]] as [string, string][]) : []),
            [`${xText} ÷ (2 × √(${metal.conductivity} × ${tWork}))`, "That uses the conductivity k; the heat spreads with the diffusivity α."],
            [`${xText} ÷ √(${num(alpha)} × ${tWork})`, "The 2 is missing from 2√(αt)."],
          ],
        }),
        stepOf("erf(z) is the share of the starting difference still left at that depth.", `erf(${zText})`, share.value, "ratio", "share", {
          show: "(T − Ts) ÷ (Ti − Ts) = erf(z)",
          wrong: [
            [`erfc(${zText})`, "erfc gives the share of the change already made; what is left is erf(z)."],
            [zText, "That's z itself; the share left is erf(z)."],
          ],
        }),
        // erf(z) stays in the sum: near the face temperature, the share rounded to three figures would cost more than 1%.
        stepOf("Start from the face temperature and add that share of the starting difference.", `${tsText} + (${tiText} − ${tsText}) × erf(${zText})`, T.value, "degC", "Tx", {
          show: "T = Ts + (Ti − Ts) × erf(z)",
          wrong: [
            [`${tiText} + (${tsText} − ${tiText}) × ${shareText}`, "That swaps the two temperatures: erf(z) is what's left of the starting difference, measured from the face."],
            [`${tiText} × ${shareText}`, "Start from the face temperature, and scale only the difference."],
          ],
        }),
      ],
      hints: ["The depth heat has reached grows like √(αt). Work out z = x ÷ (2√(αt)) in metres and seconds.", "erf(z) tells you how much of the starting difference is still left at that depth.", "The diffusivity α, not the conductivity k, sets how fast the temperature spreads."],
      mistakes: apart(T.value, [
        ...(soak.inMinutes ? [mistake(soak.Ts + span * erf(zMinutes), "That leaves the time in minutes. α is in square metres per second, so put t in seconds.", 0)] : []),
        mistake(soak.Ts + span * erf(zWithK), "That uses the conductivity k where the diffusivity α belongs.", 0),
        mistake(soak.Ts + span * erf(2 * z.value), "The 2 is missing from 2√(αt), so z came out twice as big.", 0),
        mistake(soak.Ti + (soak.Ts - soak.Ti) * share.value, "That swaps the temperatures. erf(z) is what's left of the starting difference, measured from the face.", 2),
      ]),
      answer: answerFor(T, signedForm),
    };
  }

  const shareStep = stepOf("First, the share of the starting difference still left when it reaches the stated temperature.", `(${num(target)} − ${tsText}) ÷ (${tiText} − ${tsText})`, share.value, "ratio", "share", {
    show: "(T − Ts) ÷ (Ti − Ts) = erf(z)",
    wrong: [
      [`(${tiText} − ${num(target)}) ÷ (${tiText} − ${tsText})`, "That's the share of the change already made; erf(z) is the share still left."],
      [`${num(target)} ÷ ${tiText}`, "A ratio of °C readings means nothing here; measure everything from the face temperature."],
    ],
  });
  const readBack = `Read the erf table backwards: erf(z) = ${shareText} when z = ${zText}.`;
  const shareFromDepth = equation("(T − Ts) ÷ (Ti − Ts) = erf(x ÷ (2√(αt)))", ["share", "x", "alpha", "time"], (v) => v.share - erf(v.x / 1000 / (2 * Math.sqrt(v.alpha * v.time * (soak.inMinutes ? 60 : 1)))));

  if (ask === "time") {
    const t = timeQ;
    const toUnit = soak.inMinutes ? " ÷ 60" : "";
    const tFrom = (alphaText: string, zt: string, two = "4") => `${xText}^2 ÷ (${two} × ${alphaText} × ${zt}^2)${toUnit}`;
    const zShareAsZ = share.value;
    const timeFor = (zz: number, a = alpha, four = 4) => timeValue(xM ** 2 / (four * a * zz * zz));
    return {
      ...common,
      question: para`How ${asked("long")} after ${s.moment} is it before the metal ${given(depthQ)} in from the face reaches ${given(targetQ)}?`,
      quantities,
      asked: t,
      equations: [tempFromShare, shareFromDepth],
      steps: [
        shareStep,
        stepOf(`${readBack} Then z = x ÷ (2√(αt)), so t = x² ÷ (4αz²), with x in metres${soak.inMinutes ? ", then divide by 60 for minutes" : ""}.`, tFrom(num(alpha), zText), t.value, timeUnit, "time", {
          show: `z = erf⁻¹(${shareText}) = ${zText}, t = x² ÷ (4αz²)`,
          wrong: [
            [tFrom(num(alpha), zText, "2"), "Squaring 2√(αt) gives 4αt, so the 4 belongs in the bottom."],
            [tFrom(num(alpha), shareText), "That puts the erf value where z belongs."],
            [tFrom(String(metal.conductivity), zText), "That uses the conductivity k where the diffusivity α belongs."],
          ],
        }),
      ],
      hints: ["Find what share of the starting difference is left at that moment: that's erf(z).", "Undo the erf with a table, then undo z = x ÷ (2√(αt)) for t.", "Squaring 2√(αt) gives 4αt."],
      mistakes: apart(t.value, [
        mistake(timeFor(z.value, alpha, 2), "Squaring 2√(αt) gives 4αt: the 4 belongs in the bottom, not a 2.", 1),
        mistake(timeFor(zShareAsZ), "That puts the erf value in place of z. Undo the erf first.", 1),
        ...(soak.inMinutes ? [mistake(xM ** 2 / (4 * alpha * z.value ** 2), "That's the time in seconds; the question wants minutes.", 1)] : []),
        mistake(timeFor(inverseErf(1 - targetShare)), "That uses the share of the change already made; erf(z) is the share still left.", 0),
      ]),
      answer: answerFor(t),
    };
  }

  const xAsked = depthQ;
  const xFrom = (zt: string, alphaText = num(alpha)) => `2 × ${zt} × √(${alphaText} × ${tWork}) × 1000`;
  return {
    ...common,
    question: para`${given(timeQ)} after ${s.moment}, how ${asked("deep")} has the temperature ${given(targetQ)} reached, measured from the face?`,
    quantities,
    asked: xAsked,
    equations: [tempFromShare, shareFromDepth],
    steps: [
      shareStep,
      stepOf(`${readBack} Then z = x ÷ (2√(αt)), so x = 2z√(αt), with t in seconds. The × 1000 turns metres into millimetres.`, xFrom(zText), xM * 1000, "mm", "x", {
        show: `z = erf⁻¹(${shareText}) = ${zText}, x = 2z√(αt)`,
        wrong: [
          ...(soak.inMinutes ? ([[`2 × ${zText} × √(${num(alpha)} × ${num(tMinutes)}) × 1000`, "That leaves the time in minutes; α is per second."]] as [string, string][]) : []),
          [`${zText} × √(${num(alpha)} × ${tWork}) × 1000`, "The 2 from 2√(αt) is missing."],
          [xFrom(shareText), "That puts the erf value where z belongs."],
        ],
      }),
    ],
    hints: ["Find what share of the starting difference is left at that temperature: that's erf(z).", "Undo the erf with a table, then x = 2z√(αt).", "Put t in seconds and give x in millimetres."],
    mistakes: apart(xAsked.value, [
      mistake(z.value * reach * 1000, "The 2 from 2√(αt) is missing.", 1),
      mistake(2 * targetShare * reach * 1000, "That puts the erf value in place of z. Undo the erf first.", 1),
      ...(soak.inMinutes ? [mistake(2 * z.value * Math.sqrt(alpha * tMinutes) * 1000, "That leaves the time in minutes; α is in square metres per second.", 1)] : []),
      mistake(2 * inverseErf(1 - targetShare) * reach * 1000, "That uses the share of the change already made; erf(z) is the share still left.", 0),
    ]),
    answer: answerFor(xAsked),
  };
}

/* ---------- Small things cooling all through: the lumped model ---------- */

type LumpFrame = "bearings" | "rivet" | "coin" | "bolt";
type LumpShape = "ball" | "rod";

type LumpSetting = {
  metals: string[];
  shape: LumpShape;
  /** Diameter in mm, and for a rod its length in mm. */
  diameterMm: [number, number];
  lengthMm?: [number, number];
  start: [number, number];
  surroundings: [number, number];
  h: readonly [number, number];
  /** Water around it, or air. */
  water: boolean;
  inMinutes: boolean;
  opening: (kit: Kit, metal: Metal, size: Quantity[], Ti: Quantity) => Paragraph;
  surroundingsLine: (kit: Kit, Tinf: Quantity, h: Quantity, aside: Quantity) => Paragraph;
  props: Prop["kind"][];
  noun: string;
};

const LUMP_SETTINGS: Record<LumpFrame, LumpSetting> = {
  bearings: {
    metals: ["carbon-steel", "stainless-steel"],
    shape: "ball",
    diameterMm: [6, 25],
    start: [20, 45],
    surroundings: [15, 40],
    h: [200, 1000],
    water: true,
    inMinutes: false,
    noun: "ball",
    opening: ({ c, w }, metal, [D], Ti) =>
      para`${c.local.name}, ${c.local.role}, is tempering ${metal.name} ball bearings ${w.at}. Each ball is ${given(D)} across, and they come out of the tempering oven at ${given(Ti)}.`,
    surroundingsLine: (_kit, Tinf, h, aside) =>
      para`They drop into a stirred ${key("water bath")} at ${given(Tinf)}. It holds ${given(aside, `${aside.value} litres`)}, enough that its own temperature barely moves, and the convection coefficient between ball and water is ${given(h)}.`,
    props: ["thermometer"],
  },
  rivet: {
    metals: ["carbon-steel", "iron"],
    shape: "rod",
    diameterMm: [10, 20],
    lengthMm: [30, 60],
    start: [15, 30],
    surroundings: [8, 22],
    h: [300, 1200],
    water: true,
    inMinutes: false,
    noun: "rivet",
    opening: ({ c, w }, metal, [d, len], Ti) =>
      para`${capitalise(article(metal.name))} rivet, a short solid rod ${given(d)} across and ${given(len)} long, misses its hole ${w.at} and drops into a bucket. ${c.local.name}, ${c.local.role}, reckons it was at ${given(Ti)} as it went in.`,
    surroundingsLine: (_kit, Tinf, h, aside) =>
      para`The bucket holds ${given(aside, `${aside.value} litres`)} of ${key("water")} at ${given(Tinf)}, plenty to stay at that temperature, and the convection coefficient between the rivet and the water is ${given(h)}.`,
    props: ["metal-bar", "thermometer"],
  },
  coin: {
    metals: ["copper"],
    shape: "rod",
    diameterMm: [20, 30],
    lengthMm: [2, 3],
    start: [8, 15],
    surroundings: [15, 25],
    h: CONVECTION.stillAir,
    water: false,
    inMinutes: true,
    noun: "coin",
    opening: ({ c, w }, metal, [d, thick], Ti) =>
      para`For a trick ${w.at}, ${c.friend.run} warms a ${metal.name} coin stamped with ${article(c.thing.name)} over a candle until it reaches ${given(Ti)}. The coin is ${given(d)} across and ${given(thick)} thick.`,
    surroundingsLine: (kit, Tinf, h, aside) =>
      para`${kit.c.friend.They} ${kit.c.friend.does("lay")} it on a wire rack in ${key("still air")} at ${given(Tinf)}, where the convection coefficient over its whole surface is ${given(h)}; ignore radiation. Copper's thermal diffusivity is ${small(aside)}.`,
    props: ["coins", "thermometer"],
  },
  bolt: {
    metals: ["carbon-steel", "stainless-steel"],
    shape: "rod",
    diameterMm: [10, 24],
    lengthMm: [50, 150],
    start: [15, 25],
    surroundings: [15, 28],
    h: [30, 90],
    water: false,
    inMinutes: true,
    noun: "bolt",
    opening: ({ c, w }, metal, [d, len], Ti) =>
      para`${c.local.name}, ${c.local.role}, takes a heat-treated ${metal.name} bolt out of the little oven ${w.at} at ${given(Ti)}. Treat the bolt as a plain round rod ${given(d)} across and ${given(len)} long.`,
    surroundingsLine: (_kit, Tinf, h, aside) =>
      para`It hangs on a hook in front of a ${key("fan")} blowing air at ${given(Tinf)}; the convection coefficient over the whole bolt is ${given(h)}; ignore radiation. The steel's thermal diffusivity is ${small(aside)}.`,
    props: ["metal-bar", "thermometer"],
  },
};

const LUMP_WORLDS: Record<LumpFrame, WorldId[]> = {
  bearings: ["garage", "laboratory"],
  rivet: ["construction", "harbour"],
  coin: ["market", "circus", "school"],
  bolt: ["garage", "farm"],
};

/** V/A for a ball (D/6) or a round rod with its two ends (rL ÷ (2(r + L))), in metres. */
function lengthScale(shape: LumpShape, dM: number, lenM: number): number {
  if (shape === "ball") return dM / 6;
  const r = dM / 2;
  return (r * lenM) / (2 * (r + lenM));
}

const lumpedCooling: Generator = {
  id: "university.heat.lumped-cooling",
  level: "university",
  topic: TOPIC,
  title: "Cooling all through",
  frames: ["bearings", "rivet", "coin", "bolt"],
  worlds: [...new Set(Object.values(LUMP_WORLDS).flat())],
  frameWorlds: LUMP_WORLDS,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const ask = ctx.rng.float() < 0.5 ? "temperature" : "time";
    return withoutLookalikes(() => lumpProblem(kit, LUMP_SETTINGS[frame as LumpFrame], ask));
  },
};

function lumpProblem(kit: Kit, s: LumpSetting, ask: "temperature" | "time"): Draft {
  const { ctx, c } = kit;
  const metal = metalById(ctx.rng.pick(s.metals));
  // Draw until the Biot number is comfortably small: the lumped model must hold.
  let dMm = 0;
  let lenMm = 0;
  let h = 0;
  let Lc = 0;
  for (let tries = 0; tries < 50; tries++) {
    dMm = between(ctx.rng, s.diameterMm[0], s.diameterMm[1]);
    lenMm = s.lengthMm ? between(ctx.rng, s.lengthMm[0], s.lengthMm[1]) : 0;
    h = between(ctx.rng, s.h[0] / 5, s.h[1] / 5) * 5;
    Lc = lengthScale(s.shape, dMm / 1000, lenMm / 1000);
    if ((h * Lc) / metal.conductivity <= 0.08) break;
  }
  const k = metal.conductivity;
  const biot = (h * Lc) / k;
  const tau = (metal.density * metal.specificHeat * Lc) / h;
  const TiValue = between(ctx.rng, s.start[0], s.start[1]) * 10;
  const TinfValue = between(ctx.rng, s.surroundings[0], s.surroundings[1]);
  const excess = TiValue - TinfValue;
  const unitOfTime: UnitId = s.inMinutes ? "min" : "s";
  const perUnit = s.inMinutes ? 60 : 1;

  // A time of one to two and a half time constants, in whole seconds or whole minutes.
  const rawTime = tau * (0.6 + ctx.rng.float() * 1.9);
  const tStated = Math.max(1, Math.round(rawTime / perUnit));
  const Tafter = TinfValue + excess * Math.exp((-tStated * perUnit) / tau);
  // Asked the other way, the story states a whole-degree temperature and the time follows from it.
  const target = Math.max(TinfValue + 3, Math.round(Tafter));
  const tBack = tau * Math.log(excess / (target - TinfValue));

  const D = quantity("d", s.shape === "ball" ? "diameter of the ball" : `diameter of the ${s.noun}`, dMm, "mm");
  const len = quantity("len", s.noun === "coin" ? "thickness of the coin" : `length of the ${s.noun}`, lenMm, "mm");
  const size = s.shape === "ball" ? [D] : [D, len];
  const Ti = quantity("Ti", "starting temperature", TiValue, "degC");
  const Tinf = quantity("Tinf", s.water ? "water temperature" : "air temperature", TinfValue, "degC");
  const hQ = quantity("h", "convection coefficient", h, "Wm2K");
  const kQ = quantity("k", `conductivity of ${metal.name}`, k, "WmK");
  const rhoQ = quantity("rho", `density of ${metal.name}`, metal.density, "kgm3");
  const cQ = quantity("c", `specific heat of ${metal.name}`, metal.specificHeat, "JkgK");
  const aside = s.water ? quantity("bath", s.noun === "ball" ? "water in the bath" : "water in the bucket", between(ctx.rng, 8, 40), "l", "distractor") : quantity("alpha", `diffusivity of ${metal.name}`, metal.diffusivity, "m2s", "distractor");
  const BiQ = quantity("Bi", "Biot number", biot, "none", "between");
  const tauQ = quantity("tau", "time constant ρcLc ÷ h", tau, "s", "between");
  const timeQ = quantity("time", "cooling time", ask === "time" ? tBack / perUnit : tStated, unitOfTime, ask === "time" ? "asked" : "given");
  const TQ = quantity("T", "temperature then", ask === "time" ? target : Tafter, "degC", ask === "time" ? "given" : "asked");

  const story = [
    s.opening(kit, metal, size, Ti),
    s.surroundingsLine(kit, Tinf, hQ, aside),
    para`For ${metal.name}, take conductivity ${given(kQ)}, density ${given(rhoQ)} and specific heat ${given(cQ)}. ${key("Check the Biot number")} before you trust a single temperature for the whole ${s.noun}.`,
  ];

  const dM = dMm / 1000;
  const r = dM / 2;
  const lenM = lenMm / 1000;
  const LcText = num(Lc);
  const lcEquationResidual = (v: Record<string, number>) => (s.shape === "ball" ? v.d / 6000 : ((v.d / 2000) * (v.len / 1000)) / (2 * (v.d / 2000 + v.len / 1000)));
  const lcVars = s.shape === "ball" ? ["d"] : ["d", "len"];
  // The slip of the topic: the diameter used where V/A wants the radius.
  const LcWithDiameter = s.shape === "ball" ? dM / 3 : (dM * lenM) / (2 * (dM + lenM));
  const tauWithDiameter = (metal.density * metal.specificHeat * LcWithDiameter) / h;
  // A ball's V ÷ A is exactly twice as big with D for r; a rod's grows by less, as its ends weigh in.
  const growth = LcWithDiameter / Lc;
  const diameterSlip = `That uses the diameter where V ÷ A needs the radius, which ${s.shape === "ball" ? "doubles the time constant" : `multiplies the time constant by ${growth.toFixed(2)}`}.`;

  const lcShow = s.shape === "ball" ? `Lc = V ÷ A = (πD³/6) ÷ (πD²) = D ÷ 6 = ${LcText} m` : `Lc = V ÷ A = πr²L ÷ (2πrL + 2πr²) = rL ÷ (2(r + L)) = ${num(r)} × ${num(lenM)} ÷ (2 × (${num(r)} + ${num(lenM)})) = ${LcText} m`;
  const biotStep = stepOf(
    `Check the lumped model: Lc = V ÷ A, then Bi = hLc ÷ k. Bi comes out below 0.1, so the ${s.noun} stays at one temperature all through as it cools.`,
    s.shape === "ball" ? `${h} × ${num(dM)} ÷ 6 ÷ ${k}` : `${h} × ${num(r)} × ${num(lenM)} ÷ (2 × (${num(r)} + ${num(lenM)})) ÷ ${k}`,
    biot,
    "none",
    "Bi",
    {
      show: lcShow,
      wrong: [
        [s.shape === "ball" ? `${h} × ${num(dM)} ÷ 3 ÷ ${k}` : `${h} × ${num(LcWithDiameter)} ÷ ${k}`, "That uses the diameter where V ÷ A needs the radius."],
        [`${h} × ${LcText} ÷ ${num(metal.diffusivity)}`, "That divides by the diffusivity α; the Biot number uses the conductivity k."],
      ],
    },
  );
  const tauStep = stepOf("The time constant ρVc ÷ (hA) is ρcLc ÷ h.", `${metal.density} × ${metal.specificHeat} × ${LcText} ÷ ${h}`, tau, "s", "tau", {
    show: "τ = ρVc ÷ (hA) = ρcLc ÷ h",
    wrong: [
      [`${metal.density} × ${metal.specificHeat} × ${num(LcWithDiameter)} ÷ ${h}`, "That uses the diameter where V ÷ A needs the radius."],
      [`${h} ÷ (${metal.density} × ${metal.specificHeat} × ${LcText})`, "That's 1 ÷ τ, a rate; the time constant is ρcLc ÷ h."],
    ],
  });
  const tauText = num(printed(`${metal.density} × ${metal.specificHeat} × ${LcText} ÷ ${h}`));
  const tiText = num(TiValue);
  const tinfText = num(TinfValue);
  const curveTau = num(tau / perUnit);

  const tAxis = Math.max(timeQ.value * 1.4, (3 * tau) / perUnit);
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: Number(tAxis.toPrecision(2)), label: s.inMinutes ? "t (min)" : "t (s)" },
    y: { from: 0, to: Math.ceil(TiValue / 50) * 50, label: "T (°C)" },
    curves: [
      { expr: `${TinfValue} + ${excess}e^(-x/${curveTau})`, label: "T(t)", ref: "T" },
      { expr: String(TinfValue), label: s.water ? `water ${TinfValue}°C` : `air ${TinfValue}°C`, dashed: true },
    ],
    points: [{ x: timeQ.value, y: TQ.value, label: ask === "time" ? `${quantityText(TQ)} at ?` : "?", ref: ask === "time" ? "time" : "T" }],
  };

  const common = {
    story,
    quantities: [...size, Ti, Tinf, hQ, aside, kQ, rhoQ, cQ, BiQ, tauQ, timeQ, TQ],
    idea: "When the Biot number is small, a body cools as one: its excess over the surroundings dies away as e^(−t/τ), with τ = ρVc ÷ (hA).",
    keyWords: ["Check the Biot number", s.water ? "water" : s.noun === "coin" ? "still air" : "fan", ...(s.noun === "ball" ? ["water bath"] : [])],
    scene: { groups: [], people: c.people, caption: `${quantityText(Ti)} into ${quantityText(Tinf)}`, props: s.props.map((kind) => ({ kind })) },
    diagram,
    relations: relations(
      "T − T∞ = (Ti − T∞) e^(−hAt ÷ (ρVc))",
      ["T = Ti e^(−hAt ÷ (ρVc))", "Only the excess over the surroundings dies away; the water or air temperature stays."],
      ["T − T∞ = (Ti − T∞) e^(−ρVct ÷ (hA))", "The exponent is −t ÷ τ with τ = ρVc ÷ (hA); that one has τ upside down."],
      ["T − T∞ = (Ti − T∞)(1 − hAt ÷ (ρVc))", "That's only the first moment of cooling; the excess falls exponentially."],
    ),
    equations: [
      equation("Bi = hLc ÷ k, Lc = V ÷ A", ["Bi", "h", "k", ...lcVars], (v) => v.Bi - (v.h * lcEquationResidual(v)) / v.k),
      equation("τ = ρcLc ÷ h", ["tau", "rho", "c", "h", ...lcVars], (v) => v.tau - (v.rho * v.c * lcEquationResidual(v)) / v.h),
      equation("T − T∞ = (Ti − T∞) e^(−t/τ)", ["T", "Tinf", "Ti", "time", "tau"], (v) => v.T - v.Tinf - (v.Ti - v.Tinf) * Math.exp((-v.time * perUnit) / v.tau)),
    ],
  };

  if (ask === "temperature") {
    const tSeconds = tStated * perUnit;
    const expWork = (seconds: string, tauW = tauText) => `${tinfText} + (${tiText} − ${tinfText}) × exp(−${seconds} ÷ ${tauW})`;
    return {
      ...common,
      question: para`What is the ${s.noun}'s ${asked("temperature")} ${given(timeQ)} later?`,
      asked: TQ,
      steps: [
        biotStep,
        tauStep,
        stepOf(`${s.inMinutes ? `Put the time in seconds (${tStated} min = ${tSeconds} s), then the` : "The"} excess over the surroundings dies away as e^(−t/τ).`, expWork(String(tSeconds)), Tafter, "degC", "T", {
          show: "T = T∞ + (Ti − T∞) e^(−t/τ)",
          wrong: [
            [`${tiText} × exp(−${tSeconds} ÷ ${tauText})`, "Only the excess over the surroundings dies away; add it to T∞."],
            ...(s.inMinutes ? ([[expWork(String(tStated)), "That leaves the time in minutes; τ is in seconds."]] as [string, string][]) : []),
          ],
        }),
      ],
      hints: ["Check the Biot number first: below 0.1 the whole body is at one temperature.", "Work out the time constant τ = ρcLc ÷ h, with Lc = V ÷ A.", "The excess over the surroundings falls as e^(−t/τ); keep t and τ in the same unit."],
      mistakes: apart(Tafter, [
        mistake(TinfValue + excess * Math.exp(-tSeconds / tauWithDiameter), diameterSlip, 1),
        ...(s.inMinutes ? [mistake(TinfValue + excess * Math.exp(-tStated / tau), "That leaves the time in minutes while τ is in seconds.", 2)] : []),
        mistake(TiValue * Math.exp(-tSeconds / tau), "That shrinks the whole °C reading. Only the excess over the surroundings dies away.", 2),
        mistake(TinfValue + excess * Math.exp(tSeconds / tau), "The exponent's sign is wrong: the excess shrinks, so it's e^(−t/τ).", 2),
      ]),
      answer: answerFor(TQ),
    };
  }

  const ratioText = `(${tiText} − ${tinfText}) ÷ (${num(target)} − ${tinfText})`;
  const toUnit = s.inMinutes ? " ÷ 60" : "";
  return {
    ...common,
    question: para`How ${asked("long")} does the ${s.noun} take to cool to ${given(TQ)}?`,
    asked: timeQ,
    steps: [
      biotStep,
      tauStep,
      stepOf(`Undo the exponential with ln${s.inMinutes ? ", then divide by 60 for minutes" : ""}.`, `${tauText} × ln(${ratioText})${toUnit}`, tBack / perUnit, unitOfTime, "time", {
        show: "T − T∞ = (Ti − T∞) e^(−t/τ), so t = τ ln((Ti − T∞) ÷ (T − T∞))",
        wrong: [
          [`${tauText} × ln(${tiText} ÷ ${num(target)})${toUnit}`, "A ratio of °C readings means nothing here; use the excess over the surroundings."],
          [`${tauText} × log(${ratioText})${toUnit}`, "e^(−t/τ) is undone by the natural log, ln."],
        ],
      }),
    ],
    hints: ["Check the Biot number first: below 0.1 the whole body is at one temperature.", "Work out the time constant τ = ρcLc ÷ h, with Lc = V ÷ A.", "Take logs of the excess ratio: t = τ ln((Ti − T∞) ÷ (T − T∞))."],
    mistakes: apart(tBack / perUnit, [
      mistake((tau * Math.log(TiValue / target)) / perUnit, "That divides the °C readings. The excess over the surroundings is what decays: (Ti − T∞) ÷ (T − T∞).", 2),
      mistake((tauWithDiameter * Math.log(excess / (target - TinfValue))) / perUnit, diameterSlip, 1),
      mistake((tau * Math.log10(excess / (target - TinfValue))) / perUnit, "That uses log to base 10; e^(−t/τ) is undone by ln.", 2),
    ]),
    answer: answerFor(timeQ),
  };
}

/* ---------- Walls in layers: resistances in series ---------- */

type WallFrame = "oven" | "cold-room" | "hull" | "cottage";
type WallAsk = "loss" | "joint" | "thickness";

/** A range and the step it is drawn in. */
type Stepped = [number, number, number];

/** One layer of a wall: what it is made of, its conductivity and the thicknesses it may be built in (millimetres). */
type WallLayer = { name: string; k: number; thickness: Stepped; texture: "masonry" | "insulation" | "board" };

type WallSetting = {
  worlds: WorldId[];
  /** The layers from the hot face to the cold one. */
  layers: [WallLayer, WallLayer, WallLayer];
  /** Which layer is the insulation, the one a "how thick?" question asks about. */
  insulation: 1 | 2;
  hot: Stepped;
  cold: Stepped;
  length: Stepped;
  height: Stepped;
  props: Prop["kind"][];
  opening: (kit: Kit) => Paragraph;
  /** How the layers are listed: "from the oven's inside outwards". */
  order: string;
  hotFace: string;
  coldFace: string;
  /** What the heat does to the wall, for the question: "escape through". */
  flows: string;
};

const WALL_SETTINGS: Record<WallFrame, WallSetting> = {
  oven: {
    worlds: ["bakery", "kitchen"],
    layers: [
      { name: "firebrick lining", k: 1, thickness: [90, 140, 10] , texture: "masonry" },
      { name: "mineral wool", k: 0.04, thickness: [40, 100, 10] , texture: "insulation" },
      { name: "outer brick", k: 0.72, thickness: [90, 120, 10] , texture: "masonry" },
    ],
    insulation: 1,
    hot: [250, 400, 10],
    cold: [40, 70, 5],
    length: [1.2, 2.4, 0.2],
    height: [1, 1.6, 0.2],
    props: ["thermometer"],
    opening: ({ c, w }) =>
      para`${c.local.name}, ${c.local.role}, is working out how much heat leaks through one wall of a big brick ${w.id === "kitchen" ? "pizza" : "bread"} oven ${w.at}. The wall is built in three layers, listed ${key("from the oven's inside outwards")}.`,
    order: "from the oven's inside outwards",
    hotFace: "the oven side of the firebrick",
    coldFace: "the outside of the brick",
    flows: "escape through",
  },
  "cold-room": {
    worlds: ["hospital", "kitchen", "market", "harbour"],
    layers: [
      { name: "outer brick", k: 0.72, thickness: [90, 120, 10] , texture: "masonry" },
      { name: "polyurethane foam", k: 0.03, thickness: [60, 120, 10] , texture: "insulation" },
      { name: "concrete block", k: 1, thickness: [90, 120, 10] , texture: "masonry" },
    ],
    insulation: 1,
    hot: [22, 32, 1],
    cold: [-20, -10, 1],
    length: [3, 6, 0.5],
    height: [2.2, 2.8, 0.2],
    props: ["freezer", "thermometer"],
    opening: ({ c, w }) =>
      para`${c.local.name}, ${c.local.role}, is checking the walk-in ${w.id === "harbour" ? "fish freezer" : "freezer room"} ${w.at}, and how much warmth creeps into it through one wall. The wall has three layers, listed ${key("from the outside in")}.`,
    order: "from the outside in",
    hotFace: "the outside of the brick",
    coldFace: "the inside of the concrete block",
    flows: "creep in through",
  },
  hull: {
    worlds: ["space-station"],
    layers: [
      { name: "gypsum wallboard", k: 0.17, thickness: [10, 16, 2] , texture: "board" },
      { name: "foam insulation", k: 0.03, thickness: [30, 60, 5] , texture: "insulation" },
      { name: "glass-fibre panel", k: 0.35, thickness: [6, 12, 2] , texture: "board" },
    ],
    insulation: 1,
    hot: [18, 22, 1],
    cold: [-30, -10, 5],
    length: [2, 4, 0.5],
    height: [2, 2.6, 0.2],
    props: ["thermometer"],
    opening: ({ c, w }) =>
      para`${c.local.name}, ${c.local.role}, is working out how much heat a sleeping cabin ${w.at} loses through its outer wall. The wall has three layers, listed ${key("from the cabin outwards")}.`,
    order: "from the cabin outwards",
    hotFace: "the cabin side of the wallboard",
    coldFace: "the outer face of the glass-fibre panel",
    flows: "escape through",
  },
  cottage: {
    worlds: ["construction", "farm"],
    layers: [
      { name: "inner plaster", k: 0.5, thickness: [12, 20, 2] , texture: "board" },
      { name: "brick", k: 0.72, thickness: [200, 230, 10] , texture: "masonry" },
      { name: "mineral wool", k: 0.04, thickness: [60, 140, 10] , texture: "insulation" },
    ],
    insulation: 2,
    hot: [18, 21, 1],
    cold: [-8, 2, 1],
    length: [3, 8, 0.5],
    height: [2.2, 2.8, 0.2],
    props: ["thermometer"],
    opening: ({ c, w }) =>
      para`${c.local.name}, ${c.local.role}, is fitting insulation to an old brick cottage ${w.at}, and wants to know how much heat one wall lets out. The wall has three layers, listed ${key("from the inside out")}.`,
    order: "from the inside out",
    hotFace: "the room face of the plaster",
    coldFace: "the outer face of the wool",
    flows: "escape through",
  },
};

const WALL_FRAMES: WallFrame[] = ["oven", "cold-room", "hull", "cottage"];

const WALL_FRAME_WORLDS = Object.fromEntries(WALL_FRAMES.map((f) => [f, WALL_SETTINGS[f].worlds])) as Record<string, WorldId[]>;

type Wall = { thickness: [number, number, number]; hot: number; cold: number; length: number; height: number; joint: 1 | 2; target: number };

/** A value from a range in whole steps, free of floating-point dust. */
const stepped = (ctx: MakeContext, [low, high, step]: Stepped) => Number((between(ctx.rng, Math.round(low / step), Math.round(high / step)) * step).toFixed(3));

/** Layer thicknesses, face temperatures and the wall's size, and for the "how thick?" question a target flux from the drawn wall, to two figures. */
function drawWall(ctx: MakeContext, s: WallSetting): Wall {
  const thickness = s.layers.map((layer) => stepped(ctx, layer.thickness)) as [number, number, number];
  const hot = stepped(ctx, s.hot);
  const cold = stepped(ctx, s.cold);
  const resistance = thickness.reduce((sum, t, i) => sum + t / 1000 / s.layers[i].k, 0);
  const target = Number(((hot - cold) / resistance).toPrecision(2));
  return { thickness, hot, cold, length: stepped(ctx, s.length), height: stepped(ctx, s.height), joint: ctx.rng.pick<1 | 2>([1, 2]), target };
}

const layeredWall: Generator = {
  id: "university.heat.composite-wall",
  level: "university",
  topic: TOPIC,
  title: "Walls in layers",
  frames: WALL_FRAMES,
  worlds: [...new Set(WALL_FRAMES.flatMap((f) => WALL_SETTINGS[f].worlds))],
  frameWorlds: WALL_FRAME_WORLDS,
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const setting = WALL_SETTINGS[frame as WallFrame];
    const ask = ctx.rng.pick<WallAsk>(["loss", "loss", "joint", "joint", "thickness"]);
    return withoutLookalikes(() => wallDraft(kit, setting, drawWall(ctx, setting), ask));
  },
};

/** What the wall's layers come to, worked from the drawn wall: resistances, the flux and the quantities each question needs. */
function wallFigures(s: WallSetting, wall: Wall) {
  const resistanceOf = (i: number) => wall.thickness[i] / 1000 / s.layers[i].k;
  const total = [0, 1, 2].reduce((sum, i) => sum + resistanceOf(i), 0);
  const drop = wall.hot - wall.cold;
  const others = [0, 1, 2].filter((i) => i !== s.insulation).reduce((sum, i) => sum + resistanceOf(i), 0);
  const needed = drop / wall.target;
  const flux = drop / total;
  const upTo = [0, 1, 2].filter((i) => i < wall.joint).reduce((sum, i) => sum + resistanceOf(i), 0);
  return { resistanceOf, total, drop, others, needed, flux, upTo, area: wall.length * wall.height, thickness: s.layers[s.insulation].k * (needed - others) * 1000 };
}

type WallFigures = ReturnType<typeof wallFigures>;

function wallDraft(kit: Kit, s: WallSetting, wall: Wall, ask: WallAsk): Draft {
  const { c } = kit;
  const names = s.layers.map((l) => l.name);
  const f = wallFigures(s, wall);
  const ins = s.insulation;

  const thick = [0, 1, 2].map((i) => quantity(`L${i + 1}`, `thickness of the ${names[i]}`, wall.thickness[i], "mm"));
  const conductivity = [0, 1, 2].map((i) => quantity(`k${i + 1}`, `conductivity of the ${names[i]}`, s.layers[i].k, "WmK"));
  const hot = quantity("Th", "temperature of the hot face", wall.hot, "degC");
  const cold = quantity("Tc", "temperature of the cold face", wall.cold, "degC", "given", true);
  const length = quantity("length", "length of the wall", wall.length, "m", ask === "loss" ? "given" : "distractor");
  const height = quantity("height", "height of the wall", wall.height, "m", ask === "loss" ? "given" : "distractor");
  const target = quantity("target", "most heat allowed through each square metre", wall.target, "Wm2");
  const totalQ = quantity("Rtot", "total thermal resistance", f.total, "m2KW", "between");
  const fluxQ = quantity("q", "heat through each square metre", f.flux, "Wm2", "between");
  const areaQ = quantity("area", "area of the wall", f.area, "m2", "between");
  const loss = quantity("Q", "heat flow through the wall", f.flux * f.area, "W", "asked");
  const joint = quantity("Tj", "temperature at the joint", wall.hot - f.flux * f.upTo, "degC", "asked", true);
  const othersQ = quantity("Rothers", "resistance of the other two layers", f.others, "m2KW", "between");
  const neededQ = quantity("Rneed", "total resistance needed", f.needed, "m2KW", "between");
  const thickQ = quantity("thick", `thickness of the ${names[ins]}`, f.thickness, "mm", "asked");

  const askingThickness = ask === "thickness";
  const layerText = (i: number): Paragraph =>
    askingThickness && i === ins
      ? para`${capitalise(names[i])}: conductivity ${given(conductivity[i])}, thickness ${key("to be found")}`
      : para`${capitalise(names[i])}: ${given(thick[i])} thick, conductivity ${given(conductivity[i])}`;
  const layers: Paragraph = [...layerText(0), ". ", ...layerText(1), ". ", ...layerText(2), "."];
  const faces = para`Two thermometers settle at ${given(hot)} on ${s.hotFace} and ${given(cold)} on ${s.coldFace}, and the heat flows steadily through all three layers from one face to the other.`;
  const size = para`The wall is ${given(length)} long and ${given(height)} high.`;
  const limit = para`The owner wants no more than ${given(target)} to pass through each square metre of the wall.`;
  const question: Paragraph = {
    loss: para`At what ${asked("rate")} does heat ${s.flows} the wall, in watts?`,
    joint: para`What is the ${asked("temperature")} where the ${names[wall.joint - 1]} meets the ${names[wall.joint]}?`,
    thickness: para`How ${asked("thick")} must the ${names[ins]} be, in millimetres?`,
  }[ask];

  const stated = [...thick.filter((_, i) => !(askingThickness && i === ins)), ...conductivity, hot, cold, length, height, ...(askingThickness ? [target] : [])];
  const worked = { loss: [totalQ, fluxQ, areaQ, loss], joint: [totalQ, fluxQ, joint], thickness: [othersQ, neededQ, thickQ] }[ask];
  const askedQuantity = { loss, joint, thickness: thickQ }[ask];

  return {
    story: [s.opening(kit), layers, faces, size, ...(askingThickness ? [limit] : [])],
    question,
    quantities: [...stated, ...worked],
    asked: askedQuantity,
    equations: wallEquations(s, wall, ask),
    relations: wallRelations(ask),
    steps: wallSteps(s, wall, ask, f),
    idea: "Heat crossing layers one behind another meets their thermal resistances L ÷ k in series, so the resistances add. The same heat flux goes through every layer, and the temperature falls across each in proportion to its resistance.",
    hints: wallHints(ask),
    mistakes: apart(askedQuantity.value, wallMistakes(s, wall, ask, f)),
    keyWords: [s.order],
    answer: answerFor(askedQuantity, ask === "joint" ? "signed" : "decimal"),
    scene: { groups: [], people: c.people, caption: `${quantityText(hot)} on one face, ${quantityText(cold)} on the other`, props: s.props.map((kind) => ({ kind })) },
    diagram: wallDiagram(s, wall, ask, hot, cold),
  };
}

function wallDiagram(s: WallSetting, wall: Wall, ask: WallAsk, hot: Quantity, cold: Quantity): Diagram {
  const totalMm = wall.thickness.reduce((a, b) => a + b, 0);
  const jointShare = wall.thickness.slice(0, wall.joint).reduce((a, b) => a + b, 0) / totalMm;
  return {
    kind: "heat",
    shape: "wall",
    hot: { label: quantityText(hot), ref: "Th" },
    cold: { label: quantityText(cold), ref: "Tc" },
    layers: s.layers.map((layer, i) => ({ label: layer.name, texture: layer.texture, ...(ask === "thickness" && i === s.insulation ? { thickness: { label: "? mm", ref: "thick" } } : { thickness: { label: `${wall.thickness[i]} mm`, ref: `L${i + 1}` } }) })),
    ...(ask === "joint" ? { point: { at: jointShare, label: "?", ref: "Tj" } } : {}),
    ...(ask === "loss" ? { flow: { label: "Q = ?", ref: "Q" } } : {}),
  };
}

function wallEquations(s: WallSetting, wall: Wall, ask: WallAsk) {
  const resistance = (v: Record<string, number>, i: number) => v[`L${i + 1}`] / 1000 / v[`k${i + 1}`];
  const layerVars = (indexes: number[]) => indexes.flatMap((i) => [`L${i + 1}`, `k${i + 1}`]);
  const everyLayer = [0, 1, 2];
  const total = equation("R = L₁/k₁ + L₂/k₂ + L₃/k₃", ["Rtot", ...layerVars(everyLayer)], (v) => v.Rtot - everyLayer.reduce((sum, i) => sum + resistance(v, i), 0));
  const flux = equation("q = (T_hot − T_cold) ÷ R", ["q", "Rtot", "Th", "Tc"], (v) => v.q * v.Rtot - (v.Th - v.Tc));
  switch (ask) {
    case "loss":
      return [
        total,
        flux,
        equation("A = length × height", ["area", "length", "height"], (v) => v.area - v.length * v.height),
        equation("Q = q × A", ["Q", "q", "area"], (v) => v.Q - v.q * v.area),
      ];
    case "joint": {
      const before = everyLayer.filter((i) => i < wall.joint);
      return [total, flux, equation("T_joint = T_hot − q × (L ÷ k of the layers before the joint)", ["Tj", "Th", "q", ...layerVars(before)], (v) => v.Tj - (v.Th - v.q * before.reduce((sum, i) => sum + resistance(v, i), 0)))];
    }
    case "thickness": {
      const others = everyLayer.filter((i) => i !== s.insulation);
      const k = `k${s.insulation + 1}`;
      return [
        equation("R_others = Σ L ÷ k over the other two layers", ["Rothers", ...layerVars(others)], (v) => v.Rothers - others.reduce((sum, i) => sum + resistance(v, i), 0)),
        equation("R_needed = (T_hot − T_cold) ÷ q", ["Rneed", "Th", "Tc", "target"], (v) => v.Rneed * v.target - (v.Th - v.Tc)),
        equation("L = k × (R_needed − R_others)", ["thick", k, "Rneed", "Rothers"], (v) => v.thick / 1000 - v[k] * (v.Rneed - v.Rothers)),
      ];
    }
  }
}

function wallSteps(s: WallSetting, wall: Wall, ask: WallAsk, f: WallFigures): Step[] {
  const metres = (i: number) => num(wall.thickness[i] / 1000);
  const millimetres = (i: number) => num(wall.thickness[i]);
  const k = (i: number) => num(s.layers[i].k);
  const term = (i: number) => `${metres(i)} ÷ ${k(i)}`;
  const sumOf = (indexes: number[]) => indexes.map(term).join(" + ");
  const hot = num(wall.hot);
  const cold = num(wall.cold);
  const dropWork = `(${hot} − ${cold})`;
  const every = [0, 1, 2];

  const resistanceStep = stepOf(
    "Each layer resists the heat by its thickness over its conductivity, with the thickness in metres. Layers one behind another add their resistances.",
    sumOf(every),
    f.total,
    "m2KW",
    "Rtot",
    {
      show: "R = L₁/k₁ + L₂/k₂ + L₃/k₃",
      wrong: [
        [every.map((i) => `${millimetres(i)} ÷ ${k(i)}`).join(" + "), "That leaves the thicknesses in millimetres; put them in metres."],
        [every.map((i) => `${k(i)} ÷ ${metres(i)}`).join(" + "), "That is k ÷ L, how easily heat gets through; the resistance is L ÷ k."],
        [`(${every.map(metres).join(" + ")}) ÷ (${every.map(k).join(" + ")})`, "That adds the thicknesses and the conductivities separately; each layer needs its own L ÷ k."],
      ],
    },
  );
  const R = num(printed(sumOf(every)));
  const fluxStep = stepOf("The same heat crosses every square metre of every layer, pushed by the whole temperature difference between the faces.", `${dropWork} ÷ ${R}`, f.flux, "Wm2", "q", {
    show: "q = (T_hot − T_cold) ÷ R",
    wrong: [
      [`${dropWork} × ${R}`, "A bigger resistance lets less heat through, so R divides."],
      [`${hot} ÷ ${R}`, "The push is the difference between the faces, T_hot − T_cold, not the hot face alone."],
    ],
  });
  const q = num(printed(`${dropWork} ÷ ${R}`));

  if (ask === "loss") {
    const length = num(wall.length);
    const height = num(wall.height);
    const A = num(wall.length * wall.height);
    return [
      resistanceStep,
      fluxStep,
      stepOf("The wall's area is its length times its height.", `${length} × ${height}`, f.area, "m2", "area", { show: "A = length × height", wrong: [[`${length} + ${height}`, "Area is length times height, not their sum."]] }),
      stepOf("The flux is the heat through each square metre, so multiply by the area.", `${q} × ${A}`, f.flux * f.area, "W", "Q", { show: "Q = q × A", wrong: [[`${q} ÷ ${A}`, "More wall passes more heat, so the area multiplies."], [q, "That is the heat through one square metre; the wall has many."]] }),
    ];
  }

  if (ask === "joint") {
    const before = every.filter((i) => i < wall.joint);
    const only = wall.joint - 1;
    const upToWork = sumOf(before);
    const share = `(${before.map((i) => num(wall.thickness[i])).join(" + ")}) ÷ (${every.map((i) => num(wall.thickness[i])).join(" + ")})`;
    return [
      resistanceStep,
      fluxStep,
      stepOf("The temperature falls by the flux times the resistance of each layer crossed. Subtract that for the layers before the joint.", `${hot} − ${q} × (${upToWork})`, f.flux === 0 ? 0 : wall.hot - f.flux * f.upTo, "degC", "Tj", {
        show: "T_joint = T_hot − q × (L ÷ k of the layers before the joint)",
        wrong: [
          [`${hot} − ${q} × (${term(only)})`, "That takes only the layer next to the joint; every layer before it has dropped the temperature too."],
          [`${cold} + ${q} × (${upToWork})`, "The temperature falls from the hot face, so it is subtracted from T_hot, not added to T_cold."],
          [`${hot} − ${dropWork} × ${share}`, "The temperature falls in proportion to each layer's resistance L ÷ k, not its thickness."],
        ],
      }),
    ];
  }

  const others = every.filter((i) => i !== s.insulation);
  const ins = s.insulation;
  const target = num(wall.target);
  const othersWork = sumOf(others);
  const othersStep = stepOf("The two layers that stay as they are resist the heat by L ÷ k each, in metres.", othersWork, f.others, "m2KW", "Rothers", {
    show: "R_others = Σ L ÷ k",
    wrong: [[term(others[0]), "That counts only one of the two layers that stay; both resist the heat."], [others.map((i) => `${millimetres(i)} ÷ ${k(i)}`).join(" + "), "That leaves the thicknesses in millimetres; put them in metres."]],
  });
  const Rothers = num(printed(othersWork));
  const neededStep = stepOf("To pass no more than that flux, the whole wall must resist by the temperature difference divided by the flux.", `${dropWork} ÷ ${target}`, f.needed, "m2KW", "Rneed", {
    show: "R_needed = (T_hot − T_cold) ÷ q",
    wrong: [[`${target} ÷ ${dropWork}`, "That is upside down: a lower flux needs a higher resistance."], [`${hot} ÷ ${target}`, "The push is the difference between the faces, T_hot − T_cold."]],
  });
  const Rneed = num(printed(`${dropWork} ÷ ${target}`));
  return [
    othersStep,
    neededStep,
    stepOf(`The ${s.layers[ins].name} must supply the resistance that is left. Resistance is L ÷ k, so L is k times it; × 1000 turns metres into millimetres.`, `${k(ins)} × (${Rneed} − ${Rothers}) × 1000`, f.thickness, "mm", "thick", {
      show: "L = k × (R_needed − R_others)",
      wrong: [
        [`${k(ins)} × ${Rneed} × 1000`, "That gives the whole resistance to the one layer; the other two layers already supply some."],
        [`(${Rneed} − ${Rothers}) × 1000`, "That is the resistance, not the thickness; L is k times the resistance."],
        [`${k(ins)} × (${Rneed} + ${Rothers}) × 1000`, "The other layers' resistance is already part of the total; take it off, don't add it."],
      ],
    }),
  ];
}

function wallRelations(ask: WallAsk) {
  switch (ask) {
    case "loss":
      return relations("Q = A × (T_hot − T_cold) ÷ (L₁/k₁ + L₂/k₂ + L₃/k₃)", ["Q = A × (T_hot − T_cold) × (k₁/L₁ + k₂/L₂ + k₃/L₃)", "That treats the layers as side by side. They are one behind another, so their resistances L ÷ k add."], ["Q = A × (T_hot − T_cold) × k_insulation ÷ L_insulation", "That counts only the insulation; the other layers resist the heat too."], ["Q = (T_hot − T_cold) ÷ (L₁/k₁ + L₂/k₂ + L₃/k₃)", "That is the heat through one square metre; multiply by the area for the whole wall."]);
    case "joint":
      return relations("T_joint = T_hot − q × (resistance of the layers before the joint)", ["T_joint = (T_hot + T_cold) ÷ 2", "The temperature does not fall evenly with the thickness: each layer drops it in proportion to its own resistance L ÷ k."], ["T_joint = T_hot − (T_hot − T_cold) × (thickness before the joint ÷ total thickness)", "The fall goes with each layer's resistance L ÷ k, not with its thickness."], ["T_joint = T_cold + q × (resistance of the layers before the joint)", "The layers before the joint are on the hot side; the temperature falls from the hot face."]);
    case "thickness":
      return relations("L = k × ((T_hot − T_cold) ÷ q − resistance of the other layers)", ["L = k × (T_hot − T_cold) ÷ q", "That leaves out the other layers, which already resist some of the heat."], ["L = (T_hot − T_cold) ÷ q − resistance of the other layers", "That is a resistance; multiply it by k to get a thickness."], ["L = k × ((T_hot − T_cold) ÷ q + resistance of the other layers)", "The other layers already supply some of the resistance, so take it off."]);
  }
}

function wallHints(ask: WallAsk): string[] {
  const resistance = "Each layer resists the heat by its thickness divided by its conductivity (thickness in metres). One behind another, the resistances add.";
  switch (ask) {
    case "loss":
      return [resistance, "The heat through each square metre is the temperature difference between the faces divided by the total resistance.", "Multiply by the area of the wall."];
    case "joint":
      return [resistance, "Find the heat through each square metre first: the temperature difference divided by the total resistance.", "The temperature falls by that flux times each layer's resistance, starting from the hot face."];
    case "thickness":
      return ["Work out what total resistance lets through only that flux: the temperature difference divided by the flux.", "The two layers that stay already supply L ÷ k each.", "The insulation must supply the rest, and a layer's resistance is its thickness over its conductivity."];
  }
}

function wallMistakes(s: WallSetting, wall: Wall, ask: WallAsk, f: WallFigures): Mistake[] {
  const ins = s.insulation;
  const Rins = f.resistanceOf(ins);
  switch (ask) {
    case "loss": {
      const meanConductivity = s.layers.reduce((sum, layer) => sum + layer.k, 0) / 3;
      const totalThickness = wall.thickness.reduce((a, b) => a + b, 0);
      return [
        mistake((f.drop * f.area) / Rins, "That counts only the insulation; the other layers resist the heat too.", 0),
        mistake(f.flux, "That is the heat through one square metre. The wall has more area than that.", 3),
        mistake(f.drop * f.area * [0, 1, 2].reduce((sum, i) => sum + s.layers[i].k / (wall.thickness[i] / 1000), 0), "That treats the layers as side by side, adding k ÷ L. They are one behind another, so L ÷ k adds.", 0),
        mistake((meanConductivity * f.area * f.drop) / (totalThickness / 1000), "That treats the wall as one slab with the average conductivity. The heat meets each layer's own resistance, and the best insulator holds most of it back.", 0),
      ];
    }
    case "joint": {
      const only = wall.joint - 1;
      const share = [0, 1, 2].filter((i) => i < wall.joint).reduce((sum, i) => sum + wall.thickness[i], 0) / wall.thickness.reduce((a, b) => a + b, 0);
      return [
        mistake(wall.hot - f.flux * f.resistanceOf(only), "That takes only the layer next to the joint; every layer before it has dropped the temperature too.", 2),
        mistake(wall.cold + f.flux * f.upTo, "The temperature falls from the hot face, so it is subtracted from the hot face, not added to the cold one.", 2),
        mistake(wall.hot - f.drop * share, "The temperature falls in proportion to each layer's resistance L ÷ k, not its thickness.", 2),
        mistake((wall.hot + wall.cold) / 2, "That puts the joint halfway between the two faces. The temperature does not fall evenly with the thickness: each layer drops it in proportion to its own resistance L ÷ k.", 2),
        mistake(wall.hot - (f.drop * wall.joint) / 3, "That shares the fall equally between the three layers. They resist unequally, and each drops the temperature in proportion to its own resistance L ÷ k.", 2),
      ];
    }
    case "thickness": {
      const k = s.layers[ins].k;
      return [
        mistake(k * f.needed * 1000, "That gives the whole resistance to the one layer; the other two layers already supply some.", 2),
        mistake((f.needed - f.others) * 1000, "That is the resistance, not the thickness; L is k times the resistance.", 2),
        mistake(k * (f.needed + f.others) * 1000, "The other layers' resistance is already part of the total; take it off, don't add it.", 2),
        mistake(k * (f.needed - f.resistanceOf(s.insulation === 1 ? 0 : 1)) * 1000, "That counts only one of the two layers that stay; both resist the heat.", 0),
      ];
    }
  }
}

export const HEAT_TRANSFER: Generator[] = [weldedFin, transientSoak, lumpedCooling, layeredWall];
