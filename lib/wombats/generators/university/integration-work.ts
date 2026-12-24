import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Run, Step } from "../../types";
import { worldOf, type World } from "../../worlds";
import { carried, distinctSlips, numberAnswer, plain, withWrong, written } from "./worked";

/*
 * Integrals of a force or of a rate that varies: the work of winding up a
 * rope or pumping a tank empty, the energy stored in a stiffening spring,
 * and the mean value of a flow or a temperature over a stretch of time. The
 * worked solution writes the integral first and evaluates it afterwards.
 */

const TOPIC = "integration";

type Frame = "rope" | "pump" | "spring" | "tap" | "greenhouse";

const range = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => Number((from + i * by).toFixed(4)));

type Kit = { ctx: MakeContext; c: Cast; w: World };

const GRAVITY = 9.81;

/* ---------- A bucket on a rope, wound up a well ---------- */

function ropeDraft({ ctx, c, w }: Kit): Draft {
  let length = 0;
  let mu = 0;
  let bucket = 0;
  // The rope's and the bucket's work are added in the last step: two printed results a hair apart would read as one number carried forward wrongly.
  do {
    length = ctx.rng.pick(range(10, 60, 5));
    mu = ctx.rng.pick([0.3, 0.4, 0.5, 0.8, 1, 1.2]);
    bucket = ctx.rng.pick(range(5, 30, 5));
  } while (Math.abs((mu * length) / 2 / bucket - 1) < 0.02);
  const wellWidth = ctx.rng.pick([1, 1.2, 1.5, 2]);
  const weightPerMetre = mu * GRAVITY;
  const ropeWork = (weightPerMetre * length ** 2) / 2;
  const bucketWork = bucket * GRAVITY * length;
  const total = (ropeWork + bucketWork) / 1000;

  const lengthQ = quantity("length", "depth of the water", length, "m");
  const muQ = quantity("mu", "mass of each metre of rope", mu, "none");
  const bucketQ = quantity("bucket", "mass of the bucket and water", bucket, "kg");
  const gQ = quantity("g", "gravity", GRAVITY, "ms2");
  const wideQ = quantity("wide", "width of the well", wellWidth, "m", "distractor");
  const weightQ = quantity("weight", "weight of each metre of rope", weightPerMetre, "Nm", "between");
  const ropeQ = quantity("rope", "work of lifting the rope", ropeWork, "J", "between");
  const bucketWorkQ = quantity("bucketWork", "work of lifting the bucket", bucketWork, "J", "between");
  const totalQ = quantity("total", "total work", total, "kJ", "asked");

  const story: Paragraph[] = [
    para`${c.local.name}, ${c.local.role}, winds a full bucket up from the bottom of a well ${w.at}, using a hand ${key("winch")}. The well is ${given(wideQ)} wide and the water is ${given(lengthQ)} down.`,
    para`The bucket and its water have a mass of ${given(bucketQ)}, and the rope has a mass of ${given(muQ, `${plain(mu)} kg`)} for every metre. Take g as ${given(gQ, "9.81")} m/s². The rope is as long as the well is deep, and it is wound in as the bucket rises.`,
  ];
  const question = para`How much ${asked("work")} does the winch do in bringing the bucket to the top, in kilojoules?`;

  const g = "9.81";
  const L = `${length}`;
  const wText = `${plain(mu)} × ${g}`;
  const weightP = written(carried(wText));
  const ropeWorkText = `${weightP} × ${L}^2 ÷ 2`;
  const ropeP = written(carried(ropeWorkText));
  const bucketText = `${bucket} × ${g} × ${L}`;
  const bucketP = written(carried(bucketText));
  const steps: Step[] = [
    withWrong({ say: "Each metre of rope has a weight of mass times g.", show: "w = μg", work: wText, value: weightPerMetre, unit: "Nm", finds: "weight" }, [
      [plain(mu), "That is a mass. Multiply by g to get a weight."],
      [`${plain(mu)} ÷ ${g}`, "A weight is mass times g, not mass divided by g."],
    ]),
    withWrong({ say: "When the bucket has risen x metres, the rope still hanging is L − x long, and that is what the winch has still to lift. Add up the work over every small rise dx.", show: "W_rope = ∫₀ᴸ w(L − x) dx = wL²/2", work: ropeWorkText, value: ropeWork, unit: "J", finds: "rope" }, [
      [`${weightP} × ${L}^2`, "The integral of (L − x) from 0 to L is L²/2: keep the half."],
      [`${weightP} × ${L}`, "That lifts the whole rope the full depth. The rope gets shorter as it is wound in, so the load falls: integrate."],
    ]),
    withWrong({ say: "The bucket is lifted the full depth by a steady force, its weight.", show: "W_bucket = mgL", work: bucketText, value: bucketWork, unit: "J", finds: "bucketWork" }, [
      [`${bucket} × ${L}`, "A force is a weight, mass times g, not the mass alone."],
      [`${bucket} × ${g}`, "Work is force times distance, so the depth comes in too."],
    ]),
    withWrong({ say: "Add the two and change joules to kilojoules.", show: "1 kJ = 1000 J", work: `(${ropeP} + ${bucketP}) ÷ 1000`, value: total, unit: "kJ", finds: "total" }, [
      [`${ropeP} + ${bucketP}`, "That is in joules. Divide by 1000 for kilojoules."],
      [`${bucketP} ÷ 1000`, "The rope has to be lifted too."],
    ]),
  ];
  const mistakes: Mistake[] = [
    mistake((weightPerMetre * length * length + bucketWork) / 1000, "That lifts the whole rope the full depth, as if it did not get shorter while being wound in. The load falls steadily, so the rope's work is half of that.", 1),
    mistake(bucketWork / 1000, "That leaves out the rope. Its weight has to be lifted too, and it is not small.", 3),
    mistake((ropeWork + bucket * length) / 1000, "That uses the bucket's mass where its weight belongs: a force is mass times g.", 2),
    mistake(ropeWork + bucketWork, "That is in joules. Divide by 1000 for kilojoules.", 3),
  ];

  const top = GRAVITY * (bucket + mu * length);
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: length, label: "height lifted x (m)" },
    y: { from: 0, to: Math.ceil((top * 1.1) / 10) * 10, label: "force on the winch (N)" },
    curves: [{ expr: `${plain(top)} - ${plain(weightPerMetre)}x`, label: "F(x)" }],
    shade: { from: 0, to: length, curve: 0, label: "work = ?", ref: "total" },
  };

  return {
    story,
    question,
    quantities: [lengthQ, muQ, bucketQ, gQ, wideQ, weightQ, ropeQ, bucketWorkQ, totalQ],
    asked: totalQ,
    equations: [
      equation("weight of each metre = μ × g", ["weight", "mu", "g"], (v) => v.weight - v.mu * v.g),
      equation("work on the rope = w × L² ÷ 2", ["rope", "weight", "length"], (v) => v.rope - (v.weight * v.length ** 2) / 2),
      equation("work on the bucket = m × g × L", ["bucketWork", "bucket", "g", "length"], (v) => v.bucketWork - v.bucket * v.g * v.length),
      equation("total in kJ = (rope + bucket) ÷ 1000", ["total", "rope", "bucketWork"], (v) => v.total - (v.rope + v.bucketWork) / 1000),
    ],
    relations: relations(
      "work = the integral of the force over the distance lifted, and the force falls as rope is wound in",
      ["work = the weight of everything at the start × the depth", "The rope shortens as it is wound in, so the force is not steady. A varying force needs an integral."],
      ["work = the bucket's weight alone × the depth", "The rope has weight, and the winch lifts that as well."],
      ["work = force ÷ distance", "Work is force times distance. A varying force is added up piece by piece."],
    ),
    steps,
    idea: "When a force changes as something moves, the work is the area under the force–distance graph: the integral of F dx. A hanging rope gets lighter as it is wound in.",
    hints: [
      "Split the load into the bucket, which stays the same, and the rope, whose hanging part shortens as the bucket rises.",
      "When the bucket has risen x metres, how much rope still hangs below it? Multiply its weight by a small rise dx, and add up.",
      "Work is in joules; the question wants kilojoules.",
    ],
    mistakes: distinctSlips(totalQ.value, mistakes),
    keyWords: ["winch"],
    answer: numberAnswer(totalQ),
    scene: { groups: [], props: [{ kind: "crane-load", label: `${length} m of rope` }], caption: "A bucket wound up a well", people: c.people },
    diagram,
  };
}

/* ---------- Pumping a tank dry ---------- */

function pumpDraft({ ctx, c, w }: Kit): Draft {
  const diameter = ctx.rng.pick(range(1, 4, 0.5));
  const depth = ctx.rng.pick(range(1, 4, 0.5));
  const spout = ctx.rng.pick([0.5, 1, 1.5]);
  const density = 1000;
  const radius = diameter / 2;
  const weightPerMetre = density * GRAVITY * Math.PI * radius ** 2;
  const joules = weightPerMetre * (depth ** 2 / 2 + spout * depth);
  const temperature = between(ctx.rng, 8, 20);

  const diameterQ = quantity("diameter", "width of the tank", diameter, "m");
  const depthQ = quantity("depth", "depth of the water", depth, "m");
  const spoutQ = quantity("spout", "height of the spout above the rim", spout, "m");
  const densityQ = quantity("density", "density of water", density, "kgm3");
  const gQ = quantity("g", "gravity", GRAVITY, "ms2");
  const tempQ = quantity("temp", "temperature of the water", temperature, "degC", "distractor");
  const radiusQ = quantity("radius", "radius of the tank", radius, "m", "between");
  const weightQ = quantity("weight", "weight of each metre depth of water", weightPerMetre, "Nm", "between");
  const workQ = quantity("work", "work in joules", joules, "J", "between");
  const kjQ = quantity("kj", "work of pumping", joules / 1000, "kJ", "asked");

  const story: Paragraph[] = [
    para`A round ${key("tank")} ${w.at} stands upright, ${given(diameterQ)} across, and is full to the brim with water at ${given(tempQ)}. The water is ${given(depthQ)} deep.`,
    para`${c.local.name}, ${c.local.role}, pumps it all out through a spout ${given(spoutQ)} above the rim. Take the density of water as ${given(densityQ, "1000 kg/m³")} and g as ${given(gQ, "9.81")} m/s².`,
  ];
  const question = para`How much ${asked("work")} does the pump do to empty the tank, in kilojoules?`;

  const D = plain(diameter);
  const H = plain(depth);
  const h = plain(spout);
  const g = "9.81";
  const radiusText = `${D} ÷ 2`;
  const radiusP = written(carried(radiusText));
  const weightText = `${density} × ${g} × π × ${radiusP}^2`;
  const weightP = written(carried(weightText));
  const workText = `${weightP} × (${H}^2 ÷ 2 + ${h} × ${H})`;
  const workP = written(carried(workText));
  const steps: Step[] = [
    withWrong({ say: "The radius is half the width.", work: radiusText, value: radius, unit: "m", finds: "radius" }, [[D, "That is the diameter, the whole way across."]]),
    withWrong({ say: "A slice of water one metre deep has a volume of πr² and a weight of ρg times that.", show: "w = ρgπr²", work: weightText, value: weightPerMetre, unit: "Nm", finds: "weight" }, [
      [`${density} × π × ${radiusP}^2`, "That is a mass. Multiply by g to get a weight."],
      [`${density} × ${g} × π × ${radiusP}`, "The area of a circle uses the radius squared."],
    ]),
    withWrong({ say: "A thin slice s metres below the rim must be lifted s + h. Add the work of every slice from the rim down to the bottom.", show: "W = ∫₀ᴴ w(s + h) ds = w(H²/2 + hH)", work: workText, value: joules, unit: "J", finds: "work" }, [
      [`${weightP} × (${H}^2 + ${h} × ${H})`, "The integral of s from 0 to H is H²/2: keep the half."],
      [`${weightP} × ${H}^2 ÷ 2`, "That stops at the rim. The spout is higher still, so every slice is lifted h more."],
    ]),
    withWrong({ say: "Change joules to kilojoules.", show: "1 kJ = 1000 J", work: `${workP} ÷ 1000`, value: joules / 1000, unit: "kJ", finds: "kj" }, [[workP, "That is in joules. Divide by 1000 for kilojoules."]]),
  ];
  const mistakes: Mistake[] = [
    mistake((density * GRAVITY * Math.PI * diameter ** 2 * (depth ** 2 / 2 + spout * depth)) / 1000, "That uses the diameter where the radius belongs in πr². The area is four times too big.", 1),
    mistake((weightPerMetre * depth ** 2) / 2000, "That stops at the rim and forgets the spout is higher: every slice is lifted h more.", 2),
    mistake((weightPerMetre * (depth ** 2 + spout * depth)) / 1000, "That leaves out the half from integrating s: the top slice is hardly lifted at all, the bottom one the full depth.", 2),
    mistake(joules, "That is in joules. Divide by 1000 for kilojoules.", 3),
  ];

  const top = weightPerMetre * (depth + spout);
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: depth, label: "depth below the rim s (m)" },
    y: { from: 0, to: Math.ceil((top / 1000) * 1.1), label: "force to lift a slice (kN per m)" },
    curves: [{ expr: `${plain(weightPerMetre / 1000)}(x + ${h})`, label: "w(s + h)" }],
    shade: { from: 0, to: depth, curve: 0, label: "work = ?", ref: "kj" },
  };

  return {
    story,
    question,
    quantities: [diameterQ, depthQ, spoutQ, densityQ, gQ, tempQ, radiusQ, weightQ, workQ, kjQ],
    asked: kjQ,
    equations: [
      equation("radius = diameter ÷ 2", ["radius", "diameter"], (v) => v.radius - v.diameter / 2),
      equation("weight of a metre of water = ρ g π r²", ["weight", "density", "g", "radius"], (v) => v.weight - v.density * v.g * Math.PI * v.radius ** 2),
      equation("work = w (H² ÷ 2 + h H)", ["work", "weight", "depth", "spout"], (v) => v.work - v.weight * (v.depth ** 2 / 2 + v.spout * v.depth)),
      equation("kJ = joules ÷ 1000", ["kj", "work"], (v) => v.kj - v.work / 1000),
    ],
    relations: relations(
      "work = the integral over the slices of (weight of a slice × the distance it is lifted)",
      ["work = the weight of all the water × the depth", "Only the bottom slice is lifted the full depth. The top slice hardly moves."],
      ["work = the weight of the water × the height of the spout", "That ignores the lift inside the tank itself, from each slice up to the rim."],
      ["work = the weight of the water ÷ the depth", "Work is a force times a distance, not divided by it."],
    ),
    steps,
    idea: "Cut the water into thin slices. Each slice is lifted a different distance, so the work is an integral of (weight of the slice × distance lifted).",
    hints: [
      "Think of one thin slice of water at depth s below the rim. How much does it weigh, and how far must it be lifted?",
      "The weight of a slice of thickness ds is the same for every slice. The distance it is lifted changes with s: add them up with an integral.",
      "The tank is described by its width, not its radius. The answer is wanted in kilojoules.",
    ],
    mistakes: distinctSlips(kjQ.value, mistakes),
    keyWords: ["tank"],
    answer: numberAnswer(kjQ),
    scene: { groups: [], props: [{ kind: "draining-tank", label: `${H} m of water` }], caption: "A tank pumped dry", people: c.people },
    diagram,
  };
}

/* ---------- A stiffening spring ---------- */

function springDraft({ ctx, c, w }: Kit): Draft {
  const k = ctx.rng.pick(range(200, 800, 50));
  const cubic = ctx.rng.pick([2000, 4000, 6000, 8000]);
  const x1 = ctx.rng.pick([0.05, 0.1, 0.15]);
  const x2 = ctx.rng.pick([0.25, 0.3, 0.35, 0.4]);
  const store = (x: number) => (k * x ** 2) / 2 + (cubic * x ** 4) / 4;
  const done = store(x2) - store(x1);
  const plate = ctx.rng.pick([2, 3, 4, 5, 8]);

  const kQ = quantity("k", "spring stiffness", k, "Nm");
  const cQ = quantity("c", "stiffening term", cubic, "none");
  const x1Q = quantity("x1", "stretch at the start", x1, "m");
  const x2Q = quantity("x2", "stretch at the end", x2, "m");
  const plateQ = quantity("plate", "mass of the plate", plate, "kg", "distractor");
  const atEndQ = quantity("atEnd", "antiderivative at the end", store(x2), "J", "between");
  const atStartQ = quantity("atStart", "antiderivative at the start", store(x1), "J", "between");
  const workQ = quantity("work", "work done", done, "J", "asked");

  const force: Run[] = ["F = ", given(kQ, plain(k)), "x + ", given(cQ, plain(cubic)), "x³"];
  const story: Paragraph[] = [
    para`${c.local.name}, ${c.local.role}, tests a steel ${key("spring")} ${w.at} that gets stiffer the further it is stretched. A pull of x metres needs a force of ${force} newtons, and a plate of ${given(plateQ)} hangs from its end.`,
    para`The spring is already stretched ${given(x1Q)} when ${c.local.they} ${c.local.does("start")} to pull it further.`,
  ];
  const question = para`How much ${asked("work")} is done in stretching the spring from ${given(x1Q, `${x1} m`)} to ${given(x2Q, `${x2} m`)}, in joules?`;

  const K = plain(k);
  const C = plain(cubic);
  const at = (x: number) => `${K} × ${x}^2 ÷ 2 + ${C} × ${x}^4 ÷ 4`;
  const endP = written(carried(at(x2)));
  const startP = written(carried(at(x1)));
  const steps: Step[] = [
    withWrong({ say: "The work is the integral of the force over the stretch. An antiderivative of kx + cx³ is kx²/2 + cx⁴/4; put in the final stretch.", show: "W = ∫F dx = kx²/2 + cx⁴/4, between x₁ and x₂", work: at(x2), value: store(x2), unit: "J", finds: "atEnd" }, [
      [`${K} × ${x2} + ${C} × ${x2}^3`, "That is the force at that stretch, not the work. Integrate the force."],
      [`${K} × ${x2}^2 + ${C} × ${x2}^4`, "Integrating raises each power by one and divides by the new power: x becomes x²/2, x³ becomes x⁴/4."],
    ]),
    withWrong({ say: "Put in the stretch at the start.", work: at(x1), value: store(x1), unit: "J", finds: "atStart" }, [[`${K} × ${x1}^2 + ${C} × ${x1}^4`, "Integrating raises each power by one and divides by the new power."]]),
    withWrong({ say: "The work is the antiderivative at the end less its value at the start.", show: "W = F(x₂) − F(x₁)", work: `${endP} − ${startP}`, value: done, unit: "J", finds: "work" }, [
      [endP, "That is the work from the relaxed length. The first part was done already: take it away."],
      [`${endP} + ${startP}`, "The start is taken away, not added."],
    ]),
  ];
  const forceAtEnd = k * x2 + cubic * x2 ** 3;
  const mistakes: Mistake[] = [
    mistake(forceAtEnd * (x2 - x1), "That multiplies the final force by the distance as if the force never changed. It grows all the way along, so integrate.", 0),
    mistake(store(x2), "That is the work from the relaxed length, x = 0. The first part of the stretch was done already: take it away.", 2),
    mistake((k * (x2 ** 2 - x1 ** 2)) / 2, "That leaves out the cx³ part of the force. It adds to the work.", 0),
    mistake(k * (x2 ** 2 - x1 ** 2) + cubic * (x2 ** 4 - x1 ** 4), "That raises the powers but forgets to divide by the new power.", 0),
  ];

  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: Number((x2 * 1.15).toFixed(2)), label: "stretch x (m)" },
    y: { from: 0, to: Math.ceil((forceAtEnd * 1.15) / 10) * 10, label: "force F (N)" },
    curves: [{ expr: `${K}x + ${C}x^3`, label: "F(x)" }],
    shade: { from: x1, to: x2, curve: 0, label: "work = ?", ref: "work" },
  };

  return {
    story,
    question,
    quantities: [kQ, cQ, x1Q, x2Q, plateQ, atEndQ, atStartQ, workQ],
    asked: workQ,
    equations: [
      equation("antiderivative at the end = kx²/2 + cx⁴/4", ["atEnd", "k", "c", "x2"], (v) => v.atEnd - ((v.k * v.x2 ** 2) / 2 + (v.c * v.x2 ** 4) / 4)),
      equation("antiderivative at the start", ["atStart", "k", "c", "x1"], (v) => v.atStart - ((v.k * v.x1 ** 2) / 2 + (v.c * v.x1 ** 4) / 4)),
      equation("work = end − start", ["work", "atEnd", "atStart"], (v) => v.work - (v.atEnd - v.atStart)),
    ],
    relations: relations(
      "work = the integral of the force from the first stretch to the last",
      ["work = the final force × the distance stretched", "The force grows as the spring stretches, so the final force overstates it. Integrate."],
      ["work = the force at the start × the distance stretched", "That understates it for the same reason: the force grows along the way."],
      ["work = the derivative of the force", "Differentiating gives how fast the force changes, not the work done."],
    ),
    steps,
    idea: "The work done by a force that changes with position is the area under the force–position graph between the two positions: a definite integral of F dx.",
    hints: [
      "The force is not steady, so force times distance does not work. What does the area under the force graph mean here?",
      "Integrate each term of the force: raise the power by one and divide by the new power.",
      "Put the final stretch in, put the starting stretch in, and subtract. The plate's mass is not needed.",
    ],
    mistakes: distinctSlips(workQ.value, mistakes),
    keyWords: ["spring"],
    answer: numberAnswer(workQ),
    scene: { groups: [], props: [{ kind: "spring-mass", label: `F = ${K}x + ${C}x³` }], caption: "A spring that stiffens as it stretches", people: c.people },
    diagram,
  };
}

/* ---------- A hose whose flow changes: the mean value ---------- */

function tapDraft({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick<"lmin" | "ls">(["lmin", "ls"]);
  let a = 0;
  let b = 0;
  let curve = 0;
  let span = 0;
  do {
    a = ctx.rng.pick(range(10, 40, 2));
    b = ctx.rng.pick(range(1, 4, 0.5));
    curve = ctx.rng.pick(range(0.05, 0.2, 0.05));
    span = between(ctx.rng, 6, 15);
  } while (a + b * span - curve * span ** 2 < 5);
  const flow = (t: number) => a + b * t - curve * t * t;
  const total = a * span + (b * span ** 2) / 2 - (curve * span ** 3) / 3;
  const mean = total / span;
  const hoseLength = ctx.rng.pick([10, 15, 20, 25, 30]);

  const aQ = quantity("a", "flow at the start", a, "none");
  const bQ = quantity("b", "coefficient of t", b, "none");
  const cQ = quantity("c", "coefficient of t²", curve, "none");
  const spanQ = quantity("span", "time of the stretch", span, "min");
  const hoseQ = quantity("hose", "length of the hose", hoseLength, "m", "distractor");
  const totalQ = quantity("total", "water delivered", total, "l", "between");
  const meanQ = quantity("mean", "mean flow", mean, "lmin", ask === "lmin" ? "asked" : "between");
  const meanSecondsQ = quantity("meanSeconds", "mean flow in litres a second", mean / 60, "ls", "asked");
  const target = ask === "lmin" ? meanQ : meanSecondsQ;

  const formula: Run[] = ["r(t) = ", given(aQ, plain(a)), " + ", given(bQ, plain(b)), "t − ", given(cQ, plain(curve)), "t²"];
  const story: Paragraph[] = [
    para`${c.friend.run} fills a barrel ${w.at} from a garden ${key("hose")} that is ${given(hoseQ)} long. The water pressure drifts, and the flow is ${formula} litres a minute, where t is the number of minutes since the hose was switched on.`,
    para`${c.friend.They} ${c.friend.does("want")} to know the average flow over the first ${given(spanQ)}.`,
  ];
  const question = ask === "lmin" ? para`What is the ${asked("mean flow")} over that time, in litres a minute?` : para`What is the ${asked("mean flow")} over that time, in litres a second?`;

  const A = plain(a);
  const B = plain(b);
  const C = plain(curve);
  const T = `${span}`;
  const totalText = `${A} × ${T} + ${B} × ${T}^2 ÷ 2 − ${C} × ${T}^3 ÷ 3`;
  const totalP = written(carried(totalText));
  const meanP = written(carried(`${totalP} ÷ ${T}`));
  const steps: Step[] = [
    withWrong({ say: "The water delivered is the integral of the flow over the stretch.", show: "∫₀ᵀ r dt = aT + bT²/2 − cT³/3", work: totalText, value: total, unit: "l", finds: "total" }, [
      [`${A} × ${T} + ${B} × ${T}^2 − ${C} × ${T}^3`, "Integrating raises each power by one and divides by the new power: t becomes t²/2, t² becomes t³/3."],
      [`${A} + ${B} × ${T} − ${C} × ${T}^2`, "That is the flow at the end, not the water delivered."],
    ]),
    withWrong({ say: "The mean value is the total divided by the time it took.", show: "mean = (1 ÷ T) ∫₀ᵀ r dt", work: `${totalP} ÷ ${T}`, value: mean, unit: "lmin", finds: "mean" }, [
      [totalP, "That is the total in litres. Divide by the time to get a flow."],
      [`${totalP} × ${T}`, "The mean is the total divided by the time, not multiplied."],
    ]),
  ];
  if (ask === "ls") steps.push(withWrong({ say: "A minute is 60 seconds.", show: "1 l/min = 1/60 l/s", work: `${meanP} ÷ 60`, value: mean / 60, unit: "ls", finds: "meanSeconds" }, [[meanP, "That is in litres a minute. Divide by 60 for litres a second."], [`${meanP} × 60`, "That goes the wrong way: there are 60 seconds in a minute, so divide."]]));
  const scale = ask === "ls" ? 1 / 60 : 1;
  const mistakes: Mistake[] = [
    mistake(((flow(0) + flow(span)) / 2) * scale, "That averages the first and last flows. It is only right when the flow is a straight line; this one curves.", ask === "ls" ? 2 : 1),
    mistake(flow(span / 2) * scale, "That is the flow at the middle moment. For a curve, that is not the mean flow.", ask === "ls" ? 2 : 1),
    mistake(total * scale, "That is the total water delivered. Divide by the time to get the mean flow.", ask === "ls" ? 2 : 1),
    mistake((a + (b * span) / 2 - (curve * span ** 2) / 2) * scale, "That divides the t² term by 2 where integrating gives t³/3.", 0),
  ];
  if (ask === "ls") mistakes.push(mistake(mean, "That is in litres a minute. Divide by 60 for litres a second.", 2));

  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: span, label: "time t (min)" },
    y: { from: 0, to: Math.ceil(Math.max(...range(0, span, span / 20).map(flow)) * 1.15), label: "flow r (l/min)" },
    curves: [{ expr: `${A} + ${B}x - ${C}x^2`, label: "r(t)" }],
    shade: { from: 0, to: span, curve: 0, label: "area ÷ time = mean flow = ?", ref: target.id },
  };

  return {
    story,
    question,
    quantities: [aQ, bQ, cQ, spanQ, hoseQ, totalQ, meanQ, ...(ask === "ls" ? [meanSecondsQ] : [])],
    asked: target,
    equations: [
      equation("total = aT + bT²/2 − cT³/3", ["total", "a", "b", "c", "span"], (v) => v.total - (v.a * v.span + (v.b * v.span ** 2) / 2 - (v.c * v.span ** 3) / 3)),
      equation("mean = total ÷ time", ["mean", "total", "span"], (v) => v.mean * v.span - v.total),
      equation("litres a second = litres a minute ÷ 60", ["meanSeconds", "mean"], (v) => v.meanSeconds * 60 - v.mean),
    ].filter((e) => e.vars.every((id) => [aQ, bQ, cQ, spanQ, totalQ, meanQ, ...(ask === "ls" ? [meanSecondsQ] : [])].some((q) => q.id === id))),
    relations: relations(
      "mean value = (1 ÷ time) × the integral of the flow over the time",
      ["mean value = (first flow + last flow) ÷ 2", "That is right only for a straight line. A curve bulges away from the line between its ends."],
      ["mean value = the flow at the middle moment", "For a curve, the value in the middle is not the average of all the values."],
      ["mean value = the integral of the flow, with no division", "That is the total delivered. A mean is a total shared over the time."],
    ),
    steps,
    idea: "The mean value of a changing quantity over a stretch is the total it adds up to, the integral, divided by the length of the stretch.",
    hints: [
      "How much water comes out in all? That is the area under the flow graph.",
      "Integrate each term of the flow: raise the power by one and divide by the new power.",
      ask === "ls" ? "The mean comes out in litres a minute. The question asks for litres a second." : "A mean is a total divided by the time it took.",
    ],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: ["hose"],
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: "garden-hose", label: `${span} min` }], caption: "A hose whose flow drifts", people: c.people },
    diagram,
  };
}

/* ---------- A greenhouse through the day: the mean of a sine ---------- */

function greenhouseDraft({ ctx, c, w }: Kit): Draft {
  const base = ctx.rng.pick(range(12, 20, 1));
  const swing = ctx.rng.pick(range(4, 12, 1));
  const from = ctx.rng.pick([0, 1, 2, 3]);
  const to = ctx.rng.pick([8, 9, 10, 12]);
  const floor = ctx.rng.pick([20, 30, 40, 60]);
  const temperature = (t: number) => base + swing * Math.sin((Math.PI * t) / 12);
  const swingArea = ((swing * 12) / Math.PI) * (Math.cos((Math.PI * from) / 12) - Math.cos((Math.PI * to) / 12));
  const mean = base + swingArea / (to - from);

  const baseQ = quantity("M", "base temperature", base, "degC");
  const swingQ = quantity("A", "daily swing", swing, "K");
  const fromQ = quantity("t1", "start of the stretch", from, "h");
  const toQ = quantity("t2", "end of the stretch", to, "h");
  const floorQ = quantity("floor", "floor area", floor, "m2", "distractor");
  const areaQ = quantity("swingArea", "degree-hours above the base", swingArea, "none", "between");
  const meanQ = quantity("mean", "mean temperature", mean, "degC", "asked");

  const formula: Run[] = ["T(t) = ", given(baseQ, plain(base)), " + ", given(swingQ, plain(swing)), " sin(πt ÷ 12)"];
  const story: Paragraph[] = [
    para`A greenhouse ${w.at} has a floor area of ${given(floorQ)}. ${c.local.name}, ${c.local.role}, logs its air temperature through the daylight hours and finds that, t hours after sunrise, it is ${formula} degrees Celsius.`,
    para`Daylight lasts 12 hours. ${c.local.They} ${c.local.does("want")} the average temperature from ${given(fromQ)} to ${given(toQ)} after sunrise.`,
  ];
  const question = para`What is the ${asked("mean temperature")} over that stretch?`;

  const A = plain(swing);
  const M = plain(base);
  const t1 = `${from}`;
  const t2 = `${to}`;
  const areaText = `${A} × 12 ÷ π × (cos(π × ${t1} ÷ 12) − cos(π × ${t2} ÷ 12))`;
  const areaP = written(carried(areaText));
  const steps: Step[] = [
    withWrong({ say: "The temperature above the base is A sin(πt/12). Its integral over the stretch is the swing's share of the degree-hours. The antiderivative of sin(ωt) is −cos(ωt) ÷ ω, with ω = π/12.", show: "∫ A sin(πt/12) dt = −(12A/π) cos(πt/12)", work: areaText, value: swingArea, unit: "none", finds: "swingArea" }, [
      [`${A} × (cos(π × ${t1} ÷ 12) − cos(π × ${t2} ÷ 12))`, "Integrating sin(ωt) divides by ω = π/12, which is the same as multiplying by 12/π."],
      [`${A} × 12 ÷ π × (sin(π × ${t2} ÷ 12) − sin(π × ${t1} ÷ 12))`, "The integral of sine is minus cosine, not sine."],
    ]),
    withWrong({ say: "The mean is the base plus the swing's degree-hours shared over the length of the stretch.", show: "mean = M + (1 ÷ (t₂ − t₁)) ∫ A sin(πt/12) dt", work: `${M} + ${areaP} ÷ (${t2} − ${t1})`, value: mean, unit: "degC", finds: "mean" }, [
      [`${areaP} ÷ (${t2} − ${t1})`, "That is only the swing's part of the mean. The base temperature belongs in it too."],
      [`${M} + ${areaP}`, "A mean divides the total by the length of the stretch."],
    ]),
  ];
  const endsAverage = (temperature(from) + temperature(to)) / 2;
  const mistakes: Mistake[] = [
    mistake(endsAverage, "That averages the temperatures at the two ends. For a curve, that is not the mean over the stretch.", 1),
    mistake(swingArea / (to - from), "That leaves the base temperature out of the mean.", 1),
    mistake(base + (swing * (Math.cos((Math.PI * from) / 12) - Math.cos((Math.PI * to) / 12))) / (to - from), "That forgets the 12/π that comes from integrating sin(πt/12): the antiderivative divides by π/12.", 0),
    mistake(base + (swing * (Math.sin((Math.PI * to) / 12) - Math.sin((Math.PI * from) / 12)) * 12) / Math.PI / (to - from), "That integrates sine as sine. The antiderivative of sin is −cos.", 0),
  ];

  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: 12, label: "hours after sunrise t" },
    y: { from: 0, to: Math.ceil((base + swing) * 1.15), label: "temperature (°C)" },
    curves: [{ expr: `${M} + ${A}*sin(3.14159x/12)`, label: "T(t)" }],
    shade: { from, to, curve: 0, label: "area ÷ time = mean = ?", ref: "mean" },
  };

  return {
    story,
    question,
    quantities: [baseQ, swingQ, fromQ, toQ, floorQ, areaQ, meanQ],
    asked: meanQ,
    equations: [
      equation("degree-hours = (12A ÷ π)(cos(πt₁/12) − cos(πt₂/12))", ["swingArea", "A", "t1", "t2"], (v) => v.swingArea - ((v.A * 12) / Math.PI) * (Math.cos((Math.PI * v.t1) / 12) - Math.cos((Math.PI * v.t2) / 12))),
      equation("mean = M + degree-hours ÷ (t₂ − t₁)", ["mean", "M", "swingArea", "t1", "t2"], (v) => v.mean - v.M - v.swingArea / (v.t2 - v.t1)),
    ],
    relations: relations(
      "mean value = (1 ÷ length of the stretch) × the integral of the temperature over it",
      ["mean value = (temperature at the start + temperature at the end) ÷ 2", "A curve is not a straight line between its ends, so the ends' average is not the mean."],
      ["mean value = the temperature at the middle of the stretch", "The value at the middle is not the average of all the values for a curve."],
      ["mean value = the integral of the temperature, with no division", "That is a total in degree-hours. A mean shares it over the length of the stretch."],
    ),
    steps,
    idea: "The mean value of a function over a stretch is its integral over the stretch divided by the stretch's length. The integral of sin(ωt) is −cos(ωt) ÷ ω.",
    hints: [
      "A mean is a total divided by a length. Find the total first: the integral of the temperature over the stretch.",
      "The base temperature is constant. Only the sine part needs an antiderivative: −cos(ωt) ÷ ω with ω = π/12.",
      "The calculator must be in radian mode, since πt/12 is an angle in radians.",
    ],
    mistakes: distinctSlips(meanQ.value, mistakes),
    keyWords: ["greenhouse"],
    answer: numberAnswer(meanQ),
    scene: { groups: [], props: [{ kind: "thermometer", label: `${from} to ${to} h` }], caption: "A greenhouse warming and cooling through the day", people: c.people },
    diagram,
  };
}

const WORK_FRAMES: Frame[] = ["rope", "pump", "spring", "tap", "greenhouse"];

const workAndMeans: Generator = {
  id: "university.integration.work-and-means",
  level: "university",
  topic: TOPIC,
  title: "Work and averages",
  frames: WORK_FRAMES,
  make(ctx, frame) {
    const kit: Kit = { ctx, c: castFor(ctx), w: worldOf(ctx.world) };
    switch (frame as Frame) {
      case "rope":
        return ropeDraft(kit);
      case "pump":
        return pumpDraft(kit);
      case "spring":
        return springDraft(kit);
      case "tap":
        return tapDraft(kit);
      case "greenhouse":
        return greenhouseDraft(kit);
    }
  },
};

export const WORK_AND_MEANS: Generator[] = [workAndMeans];
