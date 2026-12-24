import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import { evaluate } from "../../numbers";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Quantity, Step } from "../../types";
import { worldOf, type World } from "../../worlds";
import { carried, distinctSlips, lit, numberAnswer, plain, withWrong, written } from "./worked";

/*
 * Differential equations about things that flow: a tank draining through a
 * hole by Torricelli's law, a well-stirred tank of salt solution, and a
 * parent isotope decaying into a daughter that also decays. Each worked
 * solution separates the variables or uses the known closed form; the
 * oracle steps the equations themselves.
 */

const TOPIC = "differential-equations";

type Frame = "tank" | "vat" | "butt" | "mix" | "chain";

const range = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => Number((from + i * by).toFixed(4)));

type Kit = { ctx: MakeContext; c: Cast; w: World };

const GRAVITY = 9.81;

/** Draws until the printed working lands within the answer's tolerance, as a student who copies it would. */
function drawUntilSound(build: () => Draft): Draft {
  const lands = (draft: Draft) => {
    const last = draft.steps[draft.steps.length - 1];
    const printed = evaluate(last.work);
    // The printed chain must also read the same as the answer does, so a step never shows 0.837 where the answer says 0.838.
    return Math.abs(printed - draft.asked.value) <= 0.005 * Math.abs(draft.asked.value) && forReader(printed) === forReader(draft.asked.value);
  };
  let draft = build();
  for (let attempt = 0; attempt < 60 && !lands(draft); attempt++) draft = build();
  return draft;
}

/* ---------- A tank draining through a hole ---------- */

type DrainAsk = "depth" | "empty" | "toLevel";

type DrainSetting = {
  noun: string;
  opening: (c: Cast, w: World) => string;
  widths: number[];
  holes: number[];
  depths: number[];
  aside: { label: string; unit: "degC" | "mm"; values: number[]; text: (n: number) => string };
  seconds: [number, number];
};

const DRAIN: Record<"tank" | "vat" | "butt", DrainSetting> = {
  tank: { noun: "tank", opening: () => "an upright round water tank", widths: range(1, 3, 0.5), holes: [3, 4, 5, 6, 8], depths: range(1.5, 4, 0.5), aside: { label: "temperature of the water", unit: "degC", values: range(8, 20, 2), text: (n) => `${n}°C` }, seconds: [300, 5400] },
  vat: { noun: "vat", opening: () => "an upright round vat of milk", widths: range(0.8, 1.6, 0.2), holes: [2, 3, 4], depths: range(0.8, 1.6, 0.2), aside: { label: "thickness of the steel", unit: "mm", values: [2, 3, 4], text: (n) => `${n} mm` }, seconds: [300, 5400] },
  butt: { noun: "butt", opening: () => "an upright round water butt", widths: range(0.5, 0.9, 0.1), holes: [1, 2, 3], depths: range(0.6, 1.2, 0.2), aside: { label: "temperature of the water", unit: "degC", values: range(8, 20, 2), text: (n) => `${n}°C` }, seconds: [180, 3600] },
};

function drawDrain(ctx: MakeContext, s: DrainSetting) {
  for (;;) {
    const width = ctx.rng.pick(s.widths);
    const hole = ctx.rng.pick(s.holes);
    const depth = ctx.rng.pick(s.depths);
    const k = (hole / 100 / width) ** 2 * Math.sqrt(2 * GRAVITY);
    const emptySeconds = (2 * Math.sqrt(depth)) / k;
    if (emptySeconds >= s.seconds[0] && emptySeconds <= s.seconds[1]) return { width, hole, depth, k, emptySeconds };
  }
}

function drainDraft({ ctx, c, w }: Kit, frame: "tank" | "vat" | "butt"): Draft {
  const s = DRAIN[frame];
  const ask = ctx.rng.pick<DrainAsk>(["depth", "empty", "toLevel"]);
  const { width, hole, depth, k, emptySeconds } = drawDrain(ctx, s);
  const root0 = Math.sqrt(depth);
  const minutes = ask === "depth" ? Math.max(1, Math.round((emptySeconds / 60) * ctx.rng.pick([0.25, 0.35, 0.5, 0.65]))) : 0;
  const level = ask === "toLevel" ? Math.max(0.05, Number((depth * ctx.rng.pick([0.2, 0.3, 0.4, 0.5, 0.6])).toFixed(2))) : 0;
  const rootNow = root0 - (k * minutes * 60) / 2;
  const depthNow = rootNow ** 2;
  const toLevelSeconds = (2 * (root0 - Math.sqrt(level))) / k;

  const widthQ = quantity("width", "width of the tank", width, "m");
  const holeQ = quantity("hole", "width of the hole", hole, "cm");
  const depthQ = quantity("h0", "depth at the start", depth, "m");
  const gQ = quantity("g", "gravity", GRAVITY, "ms2");
  const asideQ = quantity("aside", s.aside.label, ctx.rng.pick(s.aside.values), s.aside.unit, "distractor");
  const kQ = quantity("k", "the constant k in dh/dt = −k√h", k, "none", "between");
  const timeQ = quantity("time", "time that passes", minutes, "min");
  const levelQ = quantity("h1", "depth to fall to", level, "m");
  const rootQ = quantity("root", "square root of the depth now", rootNow, "none", "between");
  const depthNowQ = quantity("depth", "depth now", depthNow, "m", "asked");
  const secondsQ = quantity("seconds", "time in seconds", ask === "empty" ? emptySeconds : toLevelSeconds, "s", "between");
  const minutesQ = quantity("minutes", "time in minutes", (ask === "empty" ? emptySeconds : toLevelSeconds) / 60, "min", "asked");
  const target = ask === "depth" ? depthNowQ : minutesQ;

  const story: Paragraph[] = [
    para`${c.local.name}, ${c.local.role}, has ${s.opening(c, w)} ${w.at}, ${given(widthQ)} across and full to a depth of ${given(depthQ)}. The ${key(s.noun)} has a ${key("hole")} ${given(holeQ)} across in its base, and the contents drain out through it. The ${s.aside.label} is ${given(asideQ, s.aside.text(asideQ.value))}.`,
    para`By Torricelli's law the liquid leaves at √(2gh), with g = ${given(gQ, "9.81")} m/s², so the depth h falls at (hole area ÷ tank area) × √(2gh).`,
  ];
  const question: Record<DrainAsk, Paragraph> = {
    depth: para`How ${asked("deep")} is the liquid ${given(timeQ)} after the hole is opened, in metres?`,
    empty: para`How many ${asked("minutes")} does the ${s.noun} take to empty completely?`,
    toLevel: para`How many ${asked("minutes")} does it take for the depth to fall to ${given(levelQ)}?`,
  };

  const D = plain(width);
  const d = plain(hole);
  const H = plain(depth);
  const kText = `(${d} ÷ 100 ÷ ${D})^2 × √(2 × 9.81)`;
  const kP = lit(carried(kText));
  const root = `√${H}`;
  const timeSeconds = `${minutes} × 60`;
  const kShow = "a ÷ A = (d ÷ D)², so dh/dt = −k√h with k = (d ÷ D)²√(2g)";
  const steps: Step[] = [
    withWrong({ say: "The areas of the hole and the tank go as the squares of their widths, with the hole's width changed to metres. That fixes the constant k.", show: kShow, work: kText, value: k, unit: "none", finds: "k" }, [
      [`(${d} ÷ 100 ÷ ${D}) × √(2 × 9.81)`, "Areas go as the squares of the widths, so the ratio is (d ÷ D)²."],
      [`(${d} ÷ ${D})^2 × √(2 × 9.81)`, "The hole's width is in centimetres: change it to metres before comparing it with the tank."],
      [`(${d} ÷ 100 ÷ ${D})^2 × (2 × 9.81)`, "Torricelli's speed is √(2gh): the square root is part of k."],
    ]),
  ];
  let mistakes: Mistake[];
  let equations: Draft["equations"];
  let quantities: Quantity[];
  const constantRate = (depth - (ask === "toLevel" ? level : 0)) / (k * root0);
  if (ask === "depth") {
    const rootWork = `${root} − ${kP} × ${timeSeconds} ÷ 2`;
    const rootP = written(carried(rootWork));
    steps.push(
      withWrong({ say: "Separate the variables: dh ÷ √h = −k dt. Integrating gives 2√h = 2√h₀ − kt, and the time is in seconds.", show: "√h = √h₀ − kt ÷ 2", work: rootWork, value: rootNow, unit: "none", finds: "root" }, [
        [`${H} − ${kP} × ${timeSeconds} ÷ 2`, "It is √h that falls in a straight line, not h itself."],
        [`${root} − ${kP} × ${timeSeconds}`, "Integrating dh ÷ √h gives 2√h, so the half stays: √h = √h₀ − kt ÷ 2."],
        [`${root} − ${kP} × ${minutes} ÷ 2`, "The constant k is per second: change the minutes to seconds."],
      ]),
      withWrong({ say: "Square it to get the depth.", work: `${rootP}^2`, value: depthNow, unit: "m", finds: "depth" }, [[rootP, "That is √h. Square it for the depth."]]),
    );
    mistakes = [
      mistake(depth - (k * minutes * 60) / 2, "That takes the depth itself as falling in a straight line. It is the square root of the depth that does.", 1),
      mistake((root0 - k * minutes * 60) ** 2, "That leaves out the half from 2√h = 2√h₀ − kt.", 1),
      mistake((root0 - (k * minutes) / 2) ** 2, "That puts the time in minutes where seconds belong: k is per second.", 1),
      mistake(rootNow, "That is √h. Square it to get the depth.", 2),
    ];
    quantities = [widthQ, holeQ, depthQ, gQ, asideQ, kQ, timeQ, rootQ, depthNowQ];
    equations = [
      equation("k = (d ÷ D)² √(2g), the hole's width in metres", ["k", "hole", "width", "g"], (v) => v.k - (v.hole / 100 / v.width) ** 2 * Math.sqrt(2 * v.g)),
      equation("√h = √h₀ − k t ÷ 2, the time in seconds", ["root", "h0", "k", "time"], (v) => v.root - (Math.sqrt(v.h0) - (v.k * v.time * 60) / 2)),
      equation("h = (√h)²", ["depth", "root"], (v) => v.depth - v.root ** 2),
    ];
  } else {
    const finishText = ask === "empty" ? `2 × ${root} ÷ ${kP}` : `2 × (${root} − √${plain(level)}) ÷ ${kP}`;
    const secondsP = written(carried(finishText));
    steps.push(
      withWrong({ say: ask === "empty" ? "Separate the variables: dh ÷ √h = −k dt. The depth runs from h₀ to 0, so 2√h₀ = kT." : "Separate the variables: dh ÷ √h = −k dt. The depth runs from h₀ down to the level wanted, so 2(√h₀ − √h₁) = kT.", show: ask === "empty" ? "T = 2√h₀ ÷ k" : "T = 2(√h₀ − √h₁) ÷ k", work: finishText, value: secondsQ.value, unit: "s", finds: "seconds" }, [
        [ask === "empty" ? `${root} ÷ ${kP}` : `(${root} − √${plain(level)}) ÷ ${kP}`, "Integrating dh ÷ √h gives 2√h, so the 2 stays."],
        [ask === "empty" ? `${H} ÷ ${kP}` : `(${H} − ${plain(level)}) ÷ ${kP}`, "It is √h that comes out of the integral, not h."],
      ]),
      withWrong({ say: "A minute is 60 seconds.", work: `${secondsP} ÷ 60`, value: secondsQ.value / 60, unit: "min", finds: "minutes" }, [[secondsP, "That is in seconds. Divide by 60 for minutes."], [`${secondsP} × 60`, "Seconds to minutes divides by 60."]]),
    );
    mistakes = [
      mistake(constantRate / 60, ask === "empty" ? "That drains at the starting rate all the way, which would take √h₀ ÷ k. The rate falls with the level, so it takes twice as long." : "That keeps the starting rate all the way down. The rate falls as the level falls, so it takes longer.", 1),
      mistake((ask === "empty" ? emptySeconds : toLevelSeconds) / 4 / 60, "That takes the hole's width as its radius against the tank's width: the hole's area, and so k, comes out four times too big.", 0),
      mistake(secondsQ.value, "That is in seconds. Divide by 60 for minutes.", 2),
      mistake(((ask === "empty" ? depth : depth - level) / k) / 60, "That integrates dh ÷ √h as h, leaving out the square root.", 1),
    ];
    quantities = ask === "empty" ? [widthQ, holeQ, depthQ, gQ, asideQ, kQ, secondsQ, minutesQ] : [widthQ, holeQ, depthQ, levelQ, gQ, asideQ, kQ, secondsQ, minutesQ];
    equations = [
      equation("k = (d ÷ D)² √(2g), the hole's width in metres", ["k", "hole", "width", "g"], (v) => v.k - (v.hole / 100 / v.width) ** 2 * Math.sqrt(2 * v.g)),
      ask === "empty" ? equation("T = 2√h₀ ÷ k", ["seconds", "h0", "k"], (v) => v.seconds * v.k - 2 * Math.sqrt(v.h0)) : equation("T = 2(√h₀ − √h₁) ÷ k", ["seconds", "h0", "h1", "k"], (v) => v.seconds * v.k - 2 * (Math.sqrt(v.h0) - Math.sqrt(v.h1))),
      equation("minutes = seconds ÷ 60", ["minutes", "seconds"], (v) => v.minutes * 60 - v.seconds),
    ];
  }

  // The formula (√h₀ − kt/2)² climbs again after the tank is empty, so the axis stops at the moment the depth reaches zero.
  const reach = Number((emptySeconds / 60).toFixed(2));
  const shownRoot = Number(root0.toPrecision(4));
  const shownHalfK = Number((k / 2).toPrecision(4));
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: reach, label: "time since the hole opened (min)" },
    y: { from: 0, to: Math.ceil(depth * 1.1 * 10) / 10, label: "depth h (m)" },
    curves: [{ expr: `(${shownRoot} - ${plain(shownHalfK * 60)}x)^2`, label: "h(t)" }],
    points: [ask === "depth" ? { x: minutes, y: depthNow, label: "depth = ?", ref: "depth" } : ask === "empty" ? { x: emptySeconds / 60, y: 0, label: "empty at t = ?", ref: "minutes" } : { x: toLevelSeconds / 60, y: level, label: `${plain(level)} m at t = ?`, ref: "minutes" }],
  };

  return {
    story,
    question: question[ask],
    quantities,
    asked: target,
    equations,
    relations: relations(
      "dh ÷ √h = −k dt, so √h falls in a straight line with time",
      ["the depth falls by the same amount every minute", "The flow slows as the depth falls, so the drop each minute gets smaller."],
      ["dh/dt = −k h, so the depth dies away like e^(−kt)", "Torricelli's law has √h, not h: the depth reaches zero in a finite time."],
      ["the time to empty = depth ÷ the starting rate", "The rate falls as the level falls, so the starting rate empties it too fast in the sum."],
    ),
    steps,
    idea: "A tank draining through a hole has dh/dt = −k√h. Separating the variables gives √h falling in a straight line, so the tank empties in a finite time.",
    hints: [
      "How does the speed of the outflow depend on the depth? That makes dh/dt depend on √h.",
      "Put every h on one side and every t on the other, then integrate: the integral of 1 ÷ √h is 2√h.",
      "Check the units: the hole is in centimetres, the tank in metres, and k works in seconds.",
    ],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: [s.noun, "hole"],
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: "draining-tank", label: `${H} m deep` }], caption: `A ${s.noun} draining through a hole`, people: c.people },
    diagram,
  };
}

/* ---------- A well-stirred tank of salt solution ---------- */

type MixAsk = "salt" | "concentration" | "time";

function mixDraft({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick<MixAsk>(["salt", "concentration", "time"]);
  let volume = 0;
  let flow = 0;
  do {
    volume = ctx.rng.pick([200, 300, 400, 500, 800, 1000]);
    flow = ctx.rng.pick([10, 15, 20, 25, 30]);
  } while (volume / flow < 8 || volume / flow > 60);
  const inflow = ctx.rng.pick([30, 40, 60, 80, 100, 120]);
  const start = ctx.rng.pick([5, 10, 15, 20]);
  const k = flow / volume;
  const minutes = Math.max(2, Math.round((1 / k) * ctx.rng.pick([0.4, 0.6, 0.9, 1.3])));
  const target = Math.round(start + (inflow - start) * ctx.rng.pick([0.3, 0.45, 0.6, 0.75]));
  const concentration = (t: number) => inflow + (start - inflow) * Math.exp(-k * t);
  const nowConcentration = concentration(minutes);
  const wait = Math.log((inflow - start) / (inflow - target)) / k;
  const stirrer = between(ctx.rng, 2, 6);

  const volumeQ = quantity("volume", "volume of solution in the tank", volume, "l");
  const flowQ = quantity("flow", "flow in and out", flow, "lmin");
  const inQ = quantity("cin", "concentration of the solution coming in", inflow, "none");
  const startQ = quantity("c0", "concentration at the start", start, "none");
  const timeQ = quantity("time", "time that passes", minutes, "min");
  const goalQ = quantity("goal", "concentration to reach", target, "none");
  const stirQ = quantity("stirrers", "paddles on the stirrer", stirrer, "item", "distractor");
  const kQ = quantity("k", "the rate q ÷ V", k, "permin", "between");
  const nowQ = quantity("cnow", "concentration after that time", nowConcentration, "none", ask === "concentration" ? "asked" : "between");
  const saltQ = quantity("salt", "mass of salt in the tank", (nowConcentration * volume) / 1000, "kg", "asked");
  const waitQ = quantity("wait", "time to reach it", wait, "min", "asked");
  const ratioQ = quantity("ratio", "gap at the start over the gap at the goal", (inflow - start) / (inflow - target), "ratio", "between");
  const answerQ = ask === "salt" ? saltQ : ask === "concentration" ? nowQ : waitQ;

  const story: Paragraph[] = [
    para`A tank ${w.at} holds ${given(volumeQ)} of a salt ${key("solution")}, stirred well by a stirrer with ${given(stirQ, `${stirrer} paddles`)}. Its concentration at the start is ${given(startQ, `${start} g`)} of salt in every litre.`,
    para`${c.local.name}, ${c.local.role}, pumps in a stronger solution of ${given(inQ, `${inflow} g`)} per litre at ${given(flowQ)}, while the same ${flow} litres a minute leave through an outlet, so the volume stays put.`,
  ];
  const question: Record<MixAsk, Paragraph> = {
    salt: para`How many ${asked("kilograms of salt")} are in the tank ${given(timeQ)} after the pump starts?`,
    concentration: para`What is the ${asked("concentration")} in the tank ${given(timeQ)} after the pump starts, in grams of salt per litre?`,
    time: para`How many ${asked("minutes")} after the pump starts will the concentration have risen to ${given(goalQ, `${target} g`)} per litre?`,
  };

  const V = `${volume}`;
  const q = `${flow}`;
  const kWork = `${q} ÷ ${V}`;
  const kP = lit(carried(kWork));
  const cin = `${inflow}`;
  const c0 = `${start}`;
  const concWork = `${cin} + (${c0} − ${cin}) × exp(−${kP} × ${minutes})`;
  const concP = written(carried(concWork));
  const steps: Step[] = [
    withWrong({ say: "Salt comes in at q × c_in and leaves at q × S ÷ V, so the concentration c = S ÷ V follows dc/dt = (q ÷ V)(c_in − c). The rate q ÷ V is the constant here.", show: "dc/dt = k(c_in − c), with k = q ÷ V", work: kWork, value: k, unit: "permin", finds: "k" }, [
      [`${V} ÷ ${q}`, "That is the time for the tank to turn over, the reciprocal of k."],
      [q, "That is the flow alone. k is the flow as a share of the volume."],
    ]),
  ];
  let mistakes: Mistake[];
  let quantities: Quantity[];
  let equations: Draft["equations"];
  const kEquation = equation("k = flow ÷ volume", ["k", "flow", "volume"], (v) => v.k - v.flow / v.volume);
  if (ask === "salt" || ask === "concentration") {
    steps.push(
      withWrong({ say: "The gap between the incoming concentration and the tank's dies away like e^(−kt), so the concentration climbs towards c_in.", show: "c = c_in + (c₀ − c_in)e^(−kt)", work: concWork, value: nowConcentration, unit: "none", finds: "cnow" }, [
        [`${cin} × (1 − exp(−${kP} × ${minutes}))`, "That forgets the tank started with some salt: the starting concentration c₀ belongs in the formula."],
        [`${cin} + (${c0} − ${cin}) × exp(${kP} × ${minutes})`, "The gap shrinks, so the exponent is negative."],
        [`${c0} × exp(−${kP} × ${minutes})`, "The concentration heads for c_in, not for zero."],
      ]),
    );
    if (ask === "salt") steps.push(withWrong({ say: "The salt is the concentration times the volume, and a kilogram is 1000 grams.", show: "S = c × V ÷ 1000", work: `${concP} × ${V} ÷ 1000`, value: saltQ.value, unit: "kg", finds: "salt" }, [[`${concP} × ${V}`, "That is in grams. Divide by 1000 for kilograms."], [`${concP} ÷ ${V}`, "The salt is the concentration times the volume."]]));
    const scale = ask === "salt" ? volume / 1000 : 1;
    mistakes = [
      mistake(inflow * (1 - Math.exp(-k * minutes)) * scale, "That forgets the tank started with some salt: the starting concentration belongs in the formula.", 1),
      mistake(start * Math.exp(-k * minutes) * scale, "That lets the concentration die away to zero. It heads for the incoming concentration.", 1),
      mistake((inflow + (start - inflow) * Math.exp(-(volume / flow) * minutes)) * scale, "That uses V ÷ q for k. It is the other way up: k = q ÷ V.", 0),
      ...(ask === "salt" ? [mistake(nowConcentration * volume, "That is in grams. Divide by 1000 for kilograms.", 2)] : []),
      mistake(((start + inflow) / 2) * scale, "That takes the average of the two concentrations. The tank only gets there after a long time.", 1),
    ].filter((m) => m.value > 0);
    quantities = ask === "salt" ? [volumeQ, flowQ, inQ, startQ, timeQ, stirQ, kQ, nowQ, saltQ] : [volumeQ, flowQ, inQ, startQ, timeQ, stirQ, kQ, nowQ];
    equations = [
      kEquation,
      equation("c = c_in + (c₀ − c_in)e^(−kt)", ["cnow", "cin", "c0", "k", "time"], (v) => v.cnow - (v.cin + (v.c0 - v.cin) * Math.exp(-v.k * v.time))),
      equation("salt in kg = c × V ÷ 1000", ["salt", "cnow", "volume"], (v) => v.salt - (v.cnow * v.volume) / 1000),
    ].filter((e) => e.vars.every((id) => quantities.some((x) => x.id === id)));
  } else {
    const ratioWork = `(${cin} − ${c0}) ÷ (${cin} − ${target})`;
    const ratioP = written(carried(ratioWork));
    steps.push(
      withWrong({ say: "The gap c_in − c shrinks like e^(−kt): compare the gap at the start with the gap at the concentration wanted.", show: "(c_in − c₀) ÷ (c_in − c) = e^(kt)", work: ratioWork, value: ratioQ.value, unit: "ratio", finds: "ratio" }, [
        [`(${cin} − ${target}) ÷ (${cin} − ${c0})`, "That is upside down: the gap at the start is the bigger one."],
        [`${target} ÷ ${c0}`, "It is the gaps to c_in that compare, not the concentrations."],
      ]),
      withWrong({ say: "Take the natural logarithm and divide by k.", show: "t = ln(ratio) ÷ k", work: `ln(${ratioP}) ÷ ${kP}`, value: wait, unit: "min", finds: "wait" }, [
        [`log(${ratioP}) ÷ ${kP}`, "log is base 10. The exponential is undone by ln."],
        [`ln(${ratioP})`, "That is kt. Divide by k to get the time."],
        [`ln(${ratioP}) × ${kP}`, "k is a rate: divide by it to get a time."],
      ]),
    );
    mistakes = [
      mistake(Math.log10((inflow - start) / (inflow - target)) / k, "log is base 10. The exponential is undone by ln.", 2),
      mistake(Math.log((inflow - start) / (inflow - target)), "That is kt. Divide by k to get the time.", 2),
      mistake((Math.log((inflow - start) / (inflow - target)) * flow) / volume, "That uses V ÷ q for k, which is the other way up.", 2),
      mistake(Math.log(target / start) / k, "That compares the concentrations themselves. It is the gaps to the incoming concentration that shrink.", 1),
    ];
    quantities = [volumeQ, flowQ, inQ, startQ, goalQ, stirQ, kQ, ratioQ, waitQ];
    equations = [
      kEquation,
      equation("ratio = (c_in − c₀) ÷ (c_in − c)", ["ratio", "cin", "c0", "goal"], (v) => v.ratio * (v.cin - v.goal) - (v.cin - v.c0)),
      equation("ratio = e^(kt)", ["ratio", "k", "wait"], (v) => v.ratio - Math.exp(v.k * v.wait)),
    ];
  }

  const reach = Math.ceil((ask === "time" ? wait : Math.max(minutes, 1 / k)) * 1.6);
  const gap = start - inflow;
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: reach, label: "minutes since the pump started" },
    y: { from: 0, to: Math.ceil(inflow * 1.15), label: "concentration (g per litre)" },
    curves: [{ expr: `${inflow} - ${Math.abs(gap)}e^(-${Number(k.toPrecision(3))}x)`, label: "c(t)" }, { expr: String(inflow), label: `incoming ${inflow}`, dashed: true }],
    points: [{ x: 0, y: start, label: String(start), ref: "c0" }, ask === "time" ? { x: wait, y: target, label: `${target} at t = ?`, ref: "wait" } : { x: minutes, y: nowConcentration, label: ask === "salt" ? "salt = c × V = ?" : "c = ?", ref: answerQ.id }],
  };

  return {
    story,
    question: question[ask],
    quantities,
    asked: answerQ,
    equations,
    relations: relations(
      "dc/dt = k(c_in − c): the concentration climbs towards c_in, closing the gap like e^(−kt)",
      ["the concentration rises by the same amount every minute", "The nearer it gets to c_in, the slower it rises: the rate depends on the gap."],
      ["the concentration dies away like e^(−kt) towards zero", "Fresh solution keeps coming in, so the concentration heads for c_in, not for zero."],
      ["the concentration jumps to c_in as soon as the pump starts", "The tank is well stirred but holds a lot: the old solution has to be pushed out first."],
    ),
    steps,
    idea: "In a well-stirred tank with equal flow in and out, the concentration obeys dc/dt = k(c_in − c), with k = q ÷ V: the gap to the incoming concentration shrinks like e^(−kt).",
    hints: [
      "Write down how fast salt comes in and how fast it leaves. What does the leaving rate depend on?",
      "The concentration c = S ÷ V obeys dc/dt = k(c_in − c). The gap c_in − c shrinks like e^(−kt).",
      ask === "salt" ? "The tank's concentration is in grams per litre, and the answer is in kilograms of salt." : ask === "time" ? "Take the ratio of the two gaps, then ln, then divide by k." : "Put the starting concentration into the formula: it fixes where the curve begins.",
    ],
    mistakes: distinctSlips(answerQ.value, mistakes),
    keyWords: ["solution"],
    answer: numberAnswer(answerQ),
    scene: { groups: [], props: [{ kind: "flasks", label: `${volume} l, ${flow} l/min` }], caption: "A well-stirred tank of salt solution", people: c.people },
    diagram,
  };
}

/* ---------- A decay chain ---------- */

type ChainAsk = "amount" | "peakTime" | "peakAmount";

function chainDraft({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick<ChainAsk>(["amount", "peakTime", "peakAmount"]);
  const first = ctx.rng.pick([0.02, 0.03, 0.05, 0.08]);
  const second = ctx.rng.pick([0.15, 0.2, 0.25, 0.3, 0.4, 0.5]);
  const parent = ctx.rng.pick(range(40, 400, 20));
  const hours = ctx.rng.pick([4, 6, 8, 10, 12, 16, 20, 24, 36, 48]);
  const vial = ctx.rng.pick([5, 10, 20, 25]);
  const factor = (first * parent) / (second - first);
  const daughter = (t: number) => factor * (Math.exp(-first * t) - Math.exp(-second * t));
  const peak = Math.log(second / first) / (second - first);

  const parentQ = quantity("N0", "parent isotope at the start", parent, "g");
  const firstQ = quantity("l1", "decay constant of the parent", first, "perh");
  const secondQ = quantity("l2", "decay constant of the daughter", second, "perh");
  const timeQ = quantity("time", "time that passes", hours, "h");
  const vialQ = quantity("vial", "volume of the vial", vial, "ml", "distractor");
  const factorQ = quantity("factor", "the factor λ₁N₀ ÷ (λ₂ − λ₁)", factor, "g", "between");
  const diffQ = quantity("diff", "the difference of the two exponentials", Math.exp(-first * hours) - Math.exp(-second * hours), "ratio", "between");
  const ratioQ = quantity("ratio", "λ₂ ÷ λ₁", second / first, "ratio", "between");
  const peakQ = quantity("peak", "time of the most daughter", peak, "h", ask === "peakTime" ? "asked" : "between");
  const peakDiffQ = quantity("peakDiff", "the difference of the exponentials at the peak", Math.exp(-first * peak) - Math.exp(-second * peak), "ratio", "between");
  const amountQ = quantity("amount", "daughter isotope present", ask === "amount" ? daughter(hours) : daughter(peak), "g", "asked");
  const answerQ = ask === "peakTime" ? peakQ : amountQ;

  const story: Paragraph[] = [
    para`${c.local.name}, ${c.local.role}, keeps a sealed ${given(vialQ)} vial ${w.at} with ${given(parentQ)} of a parent isotope in it and none of its daughter. The parent decays into the daughter at a ${key("rate")} of ${given(firstQ, `${plain(first)}`)} per hour times what is left, and the daughter decays away at ${given(secondQ, `${plain(second)}`)} per hour times what there is.`,
    para`Nothing leaves the vial except through decay, and whatever the daughter decays into is ignored.`,
  ];
  const question: Record<ChainAsk, Paragraph> = {
    amount: para`How many ${asked("grams of the daughter")} are in the vial ${given(timeQ)} after it was sealed?`,
    peakTime: para`After how many ${asked("hours")} is there most daughter in the vial?`,
    peakAmount: para`What is the ${asked("most daughter")}, in grams, that the vial ever holds?`,
  };

  const l1 = plain(first);
  const l2 = plain(second);
  const N0 = `${parent}`;
  const factorWork = `${l1} × ${N0} ÷ (${l2} − ${l1})`;
  const factorP = written(carried(factorWork));
  const ratioWork = `${l2} ÷ ${l1}`;
  const ratioP = written(carried(ratioWork));
  const peakWork = `ln(${ratioP}) ÷ (${l2} − ${l1})`;
  const peakP = written(carried(peakWork));
  const factorStep = withWrong({ say: "The parent decays as N₀e^(−λ₁t), and the daughter gains from it and loses to its own decay: dB/dt = λ₁N₀e^(−λ₁t) − λ₂B. Solving, B = [λ₁N₀ ÷ (λ₂ − λ₁)](e^(−λ₁t) − e^(−λ₂t)); first the factor in front.", show: "B = λ₁N₀ ÷ (λ₂ − λ₁) × (e^(−λ₁t) − e^(−λ₂t))", work: factorWork, value: factor, unit: "g", finds: "factor" }, [
    [`${l1} × ${N0} ÷ (${l1} − ${l2})`, "The denominator is λ₂ − λ₁, which is positive here: the daughter decays faster."],
    [`${l1} × ${N0} ÷ ${l2}`, "The factor divides by the difference of the two constants, not by λ₂ alone."],
  ]);
  const ratioStep = withWrong({ say: "The daughter is at its most where its slope is zero, so e^(−λ₁t)λ₁ = λ₂e^(−λ₂t). Taking logarithms starts with the ratio of the constants.", show: "dB/dt = 0 when λ₁e^(−λ₁t) = λ₂e^(−λ₂t), so t = ln(λ₂ ÷ λ₁) ÷ (λ₂ − λ₁)", work: ratioWork, value: second / first, unit: "ratio", finds: "ratio" }, [[`${l1} ÷ ${l2}`, "That is upside down: the daughter's constant is the bigger one."]]);
  const peakStep = withWrong({ say: "Take the natural logarithm of the ratio and divide by the difference of the constants.", work: peakWork, value: peak, unit: "h", finds: "peak" }, [
    [`log(${ratioP}) ÷ (${l2} − ${l1})`, "log is base 10. The exponential is undone by ln."],
    [`ln(${ratioP}) ÷ (${l2} × ${l1})`, "The denominator is the difference λ₂ − λ₁, not the product."],
    [`ln(${ratioP})`, "That leaves out the division by λ₂ − λ₁."],
  ]);
  const steps: Step[] = [];
  let mistakes: Mistake[];
  let quantities: Quantity[];
  let equations: Draft["equations"];
  const factorEq = equation("factor = λ₁N₀ ÷ (λ₂ − λ₁)", ["factor", "l1", "l2", "N0"], (v) => v.factor * (v.l2 - v.l1) - v.l1 * v.N0);
  const ratioEq = equation("ratio = λ₂ ÷ λ₁", ["ratio", "l1", "l2"], (v) => v.ratio * v.l1 - v.l2);
  const peakEq = equation("t = ln(ratio) ÷ (λ₂ − λ₁)", ["peak", "ratio", "l1", "l2"], (v) => v.peak * (v.l2 - v.l1) - Math.log(v.ratio));
  if (ask === "amount") {
    const diffWork = `exp(−${l1} × ${hours}) − exp(−${l2} × ${hours})`;
    const diffP = written(carried(diffWork));
    steps.push(
      factorStep,
      withWrong({ say: "Now the difference of the two exponentials at that time.", work: diffWork, value: diffQ.value, unit: "ratio", finds: "diff" }, [
        [`exp(${l1} × ${hours}) − exp(${l2} × ${hours})`, "Decay shrinks things, so the exponents are negative."],
        [`exp(−${l2} × ${hours}) − exp(−${l1} × ${hours})`, "The slower parent decay is the bigger exponential, so it comes first."],
      ]),
      withWrong({ say: "Multiply the factor by the difference.", work: `${factorP} × ${diffP}`, value: daughter(hours), unit: "g", finds: "amount" }, [[factorP, "That is only the factor in front. Multiply by the difference of the exponentials."]]),
    );
    mistakes = [
      mistake(parent * Math.exp(-first * hours), "That is how much parent is left. The daughter is what it has made, less what has decayed.", 2),
      mistake(parent * (1 - Math.exp(-first * hours)), "That is all the parent that has decayed. Some of the daughter has decayed too.", 2),
      mistake(factor * Math.exp(-first * hours), "That leaves out the daughter's own decay, the e^(−λ₂t) term.", 2),
      mistake(factor, "That is only the factor in front. Multiply by the difference of the exponentials.", 2),
    ];
    quantities = [parentQ, firstQ, secondQ, timeQ, vialQ, factorQ, diffQ, amountQ];
    equations = [factorEq, equation("diff = e^(−λ₁t) − e^(−λ₂t)", ["diff", "l1", "l2", "time"], (v) => v.diff - (Math.exp(-v.l1 * v.time) - Math.exp(-v.l2 * v.time))), equation("amount = factor × diff", ["amount", "factor", "diff"], (v) => v.amount - v.factor * v.diff)];
  } else if (ask === "peakTime") {
    steps.push(ratioStep, peakStep);
    mistakes = [
      mistake(Math.log10(second / first) / (second - first), "log is base 10. The exponential is undone by ln.", 1),
      mistake(Math.log(second / first), "That leaves out the division by λ₂ − λ₁.", 1),
      mistake(Math.log(second / first) / (second * first), "That divides by the product of the constants. It is their difference that appears.", 1),
      mistake(1 / first, "That is the parent's mean life, 1 ÷ λ₁. The daughter peaks sooner, while it is still being made quickly.", 1),
    ];
    quantities = [parentQ, firstQ, secondQ, vialQ, ratioQ, peakQ];
    equations = [ratioEq, peakEq];
  } else {
    const diffWork = `exp(−${l1} × ${peakP}) − exp(−${l2} × ${peakP})`;
    const diffP = written(carried(diffWork));
    steps.push(
      ratioStep,
      peakStep,
      factorStep,
      withWrong({ say: "Put the peak time into the difference of exponentials.", work: diffWork, value: peakDiffQ.value, unit: "ratio", finds: "peakDiff" }, [[`exp(${l1} × ${peakP}) − exp(${l2} × ${peakP})`, "Decay shrinks things, so the exponents are negative."]]),
      withWrong({ say: "Multiply the factor by the difference.", work: `${factorP} × ${diffP}`, value: daughter(peak), unit: "g", finds: "amount" }, [[factorP, "That is only the factor in front. Multiply by the difference of the exponentials."]]),
    );
    mistakes = [
      mistake(factor, "That is only the factor in front. Multiply by the difference of the exponentials.", 4),
      mistake(parent * Math.exp(-first * peak), "That is how much parent is left at that moment, not how much daughter there is.", 4),
      mistake(factor * Math.exp(-first * peak), "That leaves out the daughter's own decay, the e^(−λ₂t) term.", 4),
      mistake(daughter(1 / second), "That puts in the daughter's mean life instead of the time of the peak.", 4),
    ];
    quantities = [parentQ, firstQ, secondQ, vialQ, factorQ, ratioQ, peakQ, peakDiffQ, amountQ];
    equations = [factorEq, ratioEq, peakEq, equation("diff = e^(−λ₁t) − e^(−λ₂t) at the peak", ["peakDiff", "l1", "l2", "peak"], (v) => v.peakDiff - (Math.exp(-v.l1 * v.peak) - Math.exp(-v.l2 * v.peak))), equation("amount = factor × diff", ["amount", "factor", "peakDiff"], (v) => v.amount - v.factor * v.peakDiff)];
  }

  const reach = Math.ceil(Math.max(ask === "amount" ? hours : peak * 2.2, 8));
  const peakValue = daughter(peak);
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: reach, label: "hours since the vial was sealed" },
    y: { from: 0, to: Math.ceil(Math.max(parent, peakValue) * 1.1), label: "grams" },
    curves: [{ expr: `${parent}e^(-${l1}x)`, label: "parent", dashed: true }, { expr: `${Number(factor.toPrecision(4))}*(e^(-${l1}x) - e^(-${l2}x))`, label: "daughter" }],
    points: [ask === "amount" ? { x: hours, y: daughter(hours), label: "daughter = ?", ref: "amount" } : ask === "peakTime" ? { x: peak, y: peakValue, label: "most daughter at t = ?", ref: "peak" } : { x: peak, y: peakValue, label: "most daughter = ?", ref: "amount" }],
  };

  return {
    story,
    question: question[ask],
    quantities,
    asked: answerQ,
    equations,
    relations: relations(
      "dB/dt = λ₁A − λ₂B: the daughter gains from the parent and loses to its own decay",
      ["dB/dt = −λ₂B, the daughter simply decays", "The daughter is being made as well, from the parent's decay."],
      ["the daughter present = the parent lost = N₀(1 − e^(−λ₁t))", "That ignores the daughter's own decay: it is gone as soon as it is made if it decays quickly."],
      ["the daughter is at its most when the parent has gone", "The daughter peaks when what it gains equals what it loses, long before the parent is gone."],
    ),
    steps,
    idea: "In a decay chain the daughter gains from the parent and loses to its own decay: dB/dt = λ₁A − λ₂B. It rises, peaks where gain equals loss, then falls.",
    hints: [
      "Write one equation for the parent alone, then one for the daughter: what makes it, and what removes it?",
      ask === "peakTime" || ask === "peakAmount" ? "The daughter is at its most where dB/dt = 0: gain equals loss. Take logarithms of that equality." : "The daughter's amount is a factor times the difference of two exponentials, e^(−λ₁t) − e^(−λ₂t).",
      "Both constants are per hour and the time is in hours, so no conversion is needed.",
    ],
    mistakes: distinctSlips(answerQ.value, mistakes),
    keyWords: ["rate"],
    answer: numberAnswer(answerQ),
    scene: { groups: [], props: [{ kind: "chalkboard-graph", label: "parent and daughter" }], caption: "A parent isotope decaying into a daughter", people: c.people },
    diagram,
  };
}

const FLOW_FRAMES: Frame[] = ["tank", "vat", "butt", "mix", "chain"];

const draining: Generator = {
  id: "university.ode.draining-and-mixing",
  level: "university",
  topic: TOPIC,
  title: "Draining, mixing and decaying",
  frames: FLOW_FRAMES,
  make(ctx, frame) {
    const kit: Kit = { ctx, c: castFor(ctx), w: worldOf(ctx.world) };
    return drawUntilSound(() => {
      switch (frame as Frame) {
        case "tank":
        case "vat":
        case "butt":
          return drainDraft(kit, frame as "tank" | "vat" | "butt");
        case "mix":
          return mixDraft(kit);
        case "chain":
          return chainDraft(kit);
      }
    });
  },
};

export const DRAINING_AND_MIXING: Generator[] = [draining];
