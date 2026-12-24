import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Paragraph, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { worldOf, type World } from "../../worlds";
import { carried, distinctSlips, numberAnswer, plain, withWrong, written } from "./worked";

/*
 * Rates of change as a first-year course sets them: the derivative of a
 * position, a cost, a crowd or a volume, read as how fast something is
 * changing at one moment, and used to estimate a small change. The worked
 * solution shows the derivative as algebra first and puts numbers in after.
 */

const TOPIC = "calculus";

type Frame = "car" | "cost" | "crowd" | "balloon" | "slick";

/** A table of values drawn evenly: from, from + by, ... up to `to`. */
const range = (from: number, to: number, by: number) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => Number((from + i * by).toFixed(4)));

type Kit = { ctx: MakeContext; c: Cast; w: World };

/** The slope of a curve drawn on a graph needs a number to plot: three significant figures is plenty. */
const curveNumber = (n: number) => String(Number(n.toPrecision(4)));

/* ---------- A test car: position, speed, acceleration ---------- */

type CarAsk = "speedKmh" | "force" | "timeAt";

type CarNumbers = { a: number; b: number; c0: number; t0: number; mass: number; speedGoal: number; goalTime: number };

const carPosition = (n: CarNumbers, t: number) => n.a * t ** 3 + n.b * t ** 2 + n.c0 * t;
const carSpeed = (n: CarNumbers, t: number) => 3 * n.a * t ** 2 + 2 * n.b * t + n.c0;

/** The time at which the speed reaches a given value: the positive root of 3at² + 2bt + (c − v) = 0. */
const carTimeAt = (n: CarNumbers, v: number) => (Math.sqrt((2 * n.b) ** 2 + 12 * n.a * (v - n.c0)) - 2 * n.b) / (6 * n.a);

function drawCar(ctx: MakeContext, ask: CarAsk): CarNumbers {
  for (;;) {
    const a = ctx.rng.pick(range(0.01, 0.05, 0.01));
    const b = ctx.rng.pick(range(0.1, 0.9, 0.1));
    const c0 = ctx.rng.pick(range(2, 8, 0.5));
    const t0 = between(ctx.rng, 3, 10);
    const mass = ctx.rng.pick(range(800, 1500, 50));
    const n: CarNumbers = { a, b, c0, t0, mass, speedGoal: 0, goalTime: 0 };
    if (carSpeed(n, t0) > 32) continue;
    if (ask === "timeAt") {
      const goalTime = between(ctx.rng, 3, 9);
      const speedGoal = Math.round(carSpeed(n, goalTime));
      if (speedGoal < c0 + 2 || speedGoal > 32 || carTimeAt(n, speedGoal) < 2) continue;
      return { ...n, goalTime, speedGoal };
    }
    return n;
  }
}

function carDraft({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick<CarAsk>(["speedKmh", "force", "timeAt"]);
  const n = drawCar(ctx, ask);
  const t0 = n.t0;
  const answerTime = ask === "timeAt" ? carTimeAt(n, n.speedGoal) : t0;
  const trackLength = Math.ceil((carPosition(n, answerTime) * 1.5) / 100) * 100;

  const aQ = quantity("a", "coefficient of t³", n.a, "none");
  const bQ = quantity("b", "coefficient of t²", n.b, "none");
  const cQ = quantity("c0", "coefficient of t", n.c0, "none");
  const t0Q = quantity("t0", "time of the reading", t0, "s");
  const massQ = quantity("mass", "mass of the car", n.mass, "kg", ask === "force" ? "given" : "distractor");
  const trackQ = quantity("track", "length of the track", trackLength, "m", "distractor");
  const goalQ = quantity("goal", "speed to reach", n.speedGoal, "ms");
  const speedQ = quantity("speed", "speed at that moment", carSpeed(n, t0), "ms", "between");
  const kmhQ = quantity("kmh", "speed at that moment, in kilometres an hour", carSpeed(n, t0) * 3.6, "kmh", "asked");
  const accelQ = quantity("accel", "acceleration at that moment", 6 * n.a * t0 + 2 * n.b, "ms2", "between");
  const forceQ = quantity("force", "force driving the car", n.mass * (6 * n.a * t0 + 2 * n.b), "N", "asked");
  const discQ = quantity("disc", "the discriminant of the speed equation", (2 * n.b) ** 2 + 12 * n.a * (n.speedGoal - n.c0), "none", "between");
  const timeQ = quantity("duration", "time to reach that speed", answerTime, "s", "asked");

  const position: Run[] = ["s(t) = ", given(aQ, plain(n.a)), "t³ + ", given(bQ, plain(n.b)), "t² + ", given(cQ, plain(n.c0)), "t"];
  const story: Paragraph[] = [
    para`${c.local.name}, ${c.local.role}, is timing a ${key("test car")} on a straight track ${w.at}. The car has a mass of ${given(massQ)} and the track is ${given(trackQ)} long.`,
    para`${c.local.They} ${c.local.does("fit")} a sensor that finds the car's distance from the start, t seconds after it sets off, to be ${position} metres.`,
  ];
  const question: Record<CarAsk, Paragraph> = {
    speedKmh: para`How fast is the car going ${given(t0Q)} after it sets off, in kilometres an hour?`,
    force: para`What ${asked("force")} is pushing the car forward ${given(t0Q)} after it sets off, in newtons?`,
    timeAt: para`How long after it sets off is the car ${asked("travelling")} at ${given(goalQ)}?`,
  };

  const s = `${plain(n.a)}`;
  const b = `${plain(n.b)}`;
  const c0 = `${plain(n.c0)}`;
  const t = `${t0}`;
  const speedWork = `3 × ${s} × ${t}^2 + 2 × ${b} × ${t} + ${c0}`;
  const speedP = written(carried(speedWork));
  const accelWork = `6 × ${s} × ${t} + 2 × ${b}`;
  const accelP = written(carried(accelWork));
  const goal = `${n.speedGoal}`;
  const discWork = `(2 × ${b})^2 + 4 × 3 × ${s} × (${goal} − ${c0})`;
  const discP = written(carried(discWork));

  let steps: Step[];
  let mistakes: Mistake[];
  let target: Quantity;
  let quantities: Quantity[];
  let equations: Draft["equations"];
  const tail = [trackQ];
  const average = (carPosition(n, t0) / t0) * 3.6;
  if (ask === "speedKmh") {
    target = kmhQ;
    quantities = [aQ, bQ, cQ, t0Q, massQ, ...tail, speedQ, kmhQ];
    steps = [
      withWrong({ say: "The speed is how fast the position changes, so differentiate each term of s(t) and put in the time.", show: "s = at³ + bt² + ct, so v = ds/dt = 3at² + 2bt + c", work: speedWork, value: speedQ.value, unit: "ms", finds: "speed" }, [
        [`${s} × ${t}^3 + ${b} × ${t}^2 + ${c0} × ${t}`, "That is the position, not the speed. The speed is the rate the position changes, so differentiate first."],
        [`${s} × ${t}^2 + ${b} × ${t} + ${c0}`, "That lowers each power by one but forgets to multiply by the old power: t³ becomes 3t², t² becomes 2t."],
        [`3 × ${s} × ${t}^2 + 2 × ${b} × ${t}`, "The term c × t differentiates to c; it does not vanish."],
      ]),
      withWrong({ say: "A metre a second is 3.6 kilometres an hour.", show: "1 m/s = 3.6 km/h", work: `${speedP} × 3.6`, value: kmhQ.value, unit: "kmh", finds: "kmh" }, [
        [speedP, "That is in metres a second. Multiply by 3.6 for kilometres an hour."],
        [`${speedP} ÷ 3.6`, "That goes the wrong way: a metre a second is 3.6 kilometres an hour, so multiply."],
      ]),
    ];
    mistakes = [
      mistake(average, "That is the average speed since the start, distance ÷ time. The question asks for the speed at that moment: the slope of the graph there.", 0),
      mistake((n.a * t0 ** 2 + n.b * t0 + n.c0) * 3.6, "That lowers each power by one but forgets to multiply by the old power when differentiating.", 0),
      mistake((3 * n.a * t0 ** 2 + 2 * n.b * t0) * 3.6, "That drops the c from the speed: the term c × t differentiates to c.", 0),
      mistake(carSpeed(n, t0), "That is in metres a second. Multiply by 3.6 for kilometres an hour.", 1),
      mistake(carSpeed(n, t0) / 3.6, "That divides by 3.6; a metre a second is 3.6 kilometres an hour, so multiply.", 1),
    ];
    equations = [
      equation("speed = 3at² + 2bt + c, the derivative of the position", ["speed", "a", "b", "c0", "t0"], (v) => v.speed - (3 * v.a * v.t0 ** 2 + 2 * v.b * v.t0 + v.c0)),
      equation("speed in km/h = speed in m/s × 3.6", ["kmh", "speed"], (v) => v.kmh - 3.6 * v.speed),
    ];
  } else if (ask === "force") {
    target = forceQ;
    quantities = [aQ, bQ, cQ, t0Q, massQ, ...tail, accelQ, forceQ];
    const forceWork = `${n.mass} × ${accelP}`;
    steps = [
      withWrong({ say: "The acceleration is how fast the speed changes, so differentiate twice: the speed first, then the speed again.", show: "v = 3at² + 2bt + c, so a = dv/dt = 6at + 2b", work: accelWork, value: accelQ.value, unit: "ms2", finds: "accel" }, [
        [speedWork, "That is the speed, one derivative only. The acceleration is the rate the speed changes: differentiate again."],
        [`6 × ${s} × ${t}`, "The t² term gives 2b when differentiated twice. It does not vanish."],
        [`6 × ${s} + 2 × ${b}`, "The second derivative of at³ is 6at, with the t still there."],
      ]),
      withWrong({ say: "Newton's second law: force is mass times acceleration.", show: "F = m × a", work: forceWork, value: forceQ.value, unit: "N", finds: "force" }, [
        [`${accelP} ÷ ${n.mass}`, "Force is mass times acceleration, not acceleration divided by mass."],
        [`${n.mass} × ${speedP}`, "That uses the speed. The force depends on the acceleration."],
      ]),
    ];
    mistakes = [
      mistake(n.mass * carSpeed(n, t0), "That multiplies the mass by the speed. A force needs the acceleration: differentiate the speed once more.", 0),
      mistake(n.mass * 6 * n.a * t0, "That drops the 2b from the acceleration: the t² term differentiates twice to 2b.", 0),
      mistake(n.mass * (6 * n.a + 2 * n.b), "That leaves the t out of 6at: the second derivative of at³ is 6at, not 6a.", 0),
      mistake(forceQ.value / 1000, "That divides by 1000, as if the answer were in kilonewtons. Mass in kilograms times acceleration in m/s² is already newtons.", 1),
    ];
    equations = [
      equation("acceleration = 6at + 2b, the second derivative of the position", ["accel", "a", "b", "t0"], (v) => v.accel - (6 * v.a * v.t0 + 2 * v.b)),
      equation("force = mass × acceleration", ["force", "mass", "accel"], (v) => v.force - v.mass * v.accel),
    ];
  } else {
    target = timeQ;
    quantities = [aQ, bQ, cQ, goalQ, massQ, ...tail, discQ, timeQ];
    steps = [
      withWrong({ say: "The speed is the derivative, 3at² + 2bt + c. Setting it equal to the goal gives a quadratic in t, whose discriminant comes first.", show: "3at² + 2bt + (c − v) = 0, so (2b)² − 4(3a)(c − v) = (2b)² + 4(3a)(v − c)", work: discWork, value: discQ.value, unit: "none", finds: "disc" }, [
        [`(2 × ${b})^2 + 4 × 3 × ${s} × (${goal} + ${c0})`, "The constant term is c − v, so the factor is v − c, not v + c."],
        [`${b}^2 + 4 × 3 × ${s} × (${goal} − ${c0})`, "The middle coefficient is 2b, so it is (2b)² that is subtracted from."],
      ]),
      withWrong({ say: "Take the positive root of the quadratic: the negative one is a time before the car set off.", show: "t = (−2b + √disc) ÷ (2 × 3a)", work: `(√${discP} − 2 × ${b}) ÷ (2 × 3 × ${s})`, value: timeQ.value, unit: "s", finds: "duration" }, [
        [`(√${discP} − 2 × ${b}) ÷ (3 × ${s})`, "The quadratic formula divides by 2 times the coefficient of t², here 2 × 3a."],
        [`(√${discP} − ${b}) ÷ (2 × 3 × ${s})`, "The middle coefficient is 2b, so −2b goes in the formula, not −b."],
      ]),
    ];
    const noC = (Math.sqrt((2 * n.b) ** 2 + 12 * n.a * n.speedGoal) - 2 * n.b) / (6 * n.a);
    mistakes = [
      mistake(2 * answerTime, "That divides by 3a instead of 2 × 3a, the denominator of the quadratic formula.", 1),
      mistake((Math.sqrt(discQ.value) - n.b) / (6 * n.a), "That puts −b in the quadratic formula where −2b belongs: the middle coefficient is 2b.", 1),
      mistake(noC, "That leaves the c out of the speed: the term c × t differentiates to c, so the equation is 3at² + 2bt + c = v.", 0),
      mistake((n.speedGoal - n.c0) / (2 * n.b), "That drops the 3at² term of the speed and treats it as growing at a steady rate.", 0),
    ];
    equations = [
      equation("the discriminant of 3at² + 2bt + (c − v) = 0", ["disc", "a", "b", "c0", "goal"], (v) => v.disc - ((2 * v.b) ** 2 + 12 * v.a * (v.goal - v.c0))),
      equation("the speed 3at² + 2bt + c reaches the goal at time t", ["duration", "a", "b", "c0", "goal"], (v) => 3 * v.a * v.duration ** 2 + 2 * v.b * v.duration + v.c0 - v.goal),
    ];
  }

  const curve = `${plain(n.a)}x^3 + ${plain(n.b)}x^2 + ${plain(n.c0)}x`;
  const reach = Math.ceil(Math.max(t0, answerTime) * 1.3);
  const label = { speedKmh: "speed here = ?", force: "slope keeps steepening: a = ?", timeAt: `slope ${n.speedGoal} m/s at t = ?` }[ask];
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: reach, label: "time t (s)" },
    y: { from: 0, to: Math.ceil(carPosition(n, reach) / 10) * 10, label: "distance s (m)" },
    curves: [{ expr: curve, label: "s(t)" }],
    tangent: { curve: 0, at: answerTime, label, ref: target.id },
  };

  return {
    story,
    question: question[ask],
    quantities,
    asked: target,
    equations,
    relations: relations(
      ask === "force" ? "force = mass × (the second derivative of the position)" : "the speed at a moment = the derivative of the position",
      ["speed = distance ÷ time", "That is an average over the whole run. The question asks about one moment, the slope of the graph there."],
      ["speed = the integral of the position", "Integrating a position gives distance times time. The speed comes from differentiating."],
      ask === "force" ? ["force = mass × speed", "A force changes the speed: it goes with the acceleration, not the speed itself."] : ["speed = the position at that time", "That is how far the car has gone, not how fast it is going."],
    ),
    steps,
    idea: "The rate of change of a quantity at one moment is its derivative at that moment: the slope of its graph there. Differentiate once for a speed, twice for an acceleration.",
    hints: [
      "Which of the three terms of s(t) changes when t changes? Differentiate each one: the derivative of tⁿ is n tⁿ⁻¹.",
      ask === "force" ? "The acceleration is the derivative of the speed, so differentiate the speed function once more before putting in the time." : ask === "timeAt" ? "Write the speed as 3at² + 2bt + c and set it equal to the speed you want: that is a quadratic in t." : "Differentiate first, and put the time in afterwards, not before.",
      ask === "force" ? "A force is mass times acceleration, and the mass is in kilograms already." : ask === "timeAt" ? "A quadratic with positive coefficients has one positive root and one negative. Only the positive one is a time after the start." : "The answer is wanted in kilometres an hour; the position is in metres and the time in seconds.",
    ],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: ["test car"],
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: "car", label: `s(t) = ${plain(n.a)}t³ + ${plain(n.b)}t² + ${plain(n.c0)}t` }], caption: "A test car timed along a straight track", people: c.people },
    diagram,
  };
}

/* ---------- A workshop: marginal cost and profit ---------- */

type CostAsk = "extra" | "profit";

const PRODUCTS = ["clay pots", "wooden stools", "scented candles", "paper kites", "woollen scarves", "tin lanterns", "bird tables", "leather belts"];

function costDraft({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick<CostAsk>(["extra", "profit"]);
  const currency: UnitId = ctx.currency === "pound" ? "pound" : "dollar";
  const symbol = ctx.currency === "pound" ? "£" : "$";
  const currencyWord = ctx.currency === "pound" ? "pounds" : "dollars";
  const product = ctx.rng.pick(PRODUCTS);
  const m = ctx.rng.pick(range(2, 12, 0.5));
  const nCoef = ctx.rng.pick([0.02, 0.03, 0.04, 0.05, 0.06, 0.08]);
  const level = ctx.rng.pick(range(20, 80, 5).filter((q) => ask === "extra" || nCoef * q * q >= 40));
  const more = ctx.rng.pick([5, 10, 15, 20, 25]);
  const price = Number((m + 2 * nCoef * level).toFixed(2));
  const quadratic = nCoef * level ** 2;
  const fixed = ask === "extra" ? ctx.rng.pick(range(40, 300, 10)) : Math.max(10, Math.round((quadratic * ctx.rng.pick([0.2, 0.3, 0.4, 0.5, 0.6])) / 10) * 10);
  const cost = (q: number) => fixed + m * q + nCoef * q * q;
  const staff = between(ctx.rng, 3, 12);

  const fixedQ = quantity("fixed", "fixed cost each day", fixed, currency, ask === "extra" ? "distractor" : "given");
  const mQ = quantity("m", "cost of materials for each one", m, currency);
  const nQ = quantity("n", "extra cost that grows with the square of the output", nCoef, "none");
  const levelQ = quantity("level", "number made in a day", level, "item");
  const moreQ = quantity("more", "extra ones to make", more, "item");
  const priceQ = quantity("price", "price each one sells for", price, currency);
  const staffQ = quantity("staff", "people who work there", staff, "item", "distractor");
  const marginalQ = quantity("marginal", "cost of making one more", m + 2 * nCoef * level, currency, "between");
  const extraQ = quantity("extra", "extra cost of the next few", (m + 2 * nCoef * level) * more, currency, "asked");
  const bestQ = quantity("best", "number to make for the most profit", level, "item", "between");
  const costQ = quantity("cost", "cost of making that many", cost(level), currency, "between");
  const profitQ = quantity("profit", "the most profit in a day", price * level - cost(level), currency, "asked");

  const formula: Run[] = ["C(q) = ", given(fixedQ, plain(fixed)), " + ", given(mQ, plain(m)), "q + ", given(nQ, plain(nCoef)), "q²"];
  const story: Paragraph[] = [
    para`${c.local.name}, ${c.local.role}, runs a small workshop ${w.at} that makes ${key(product)}. Making q of them in a day costs ${formula} ${currencyWord}, where q is the number made.`,
    ask === "extra"
      ? para`The workshop is making ${given(levelQ, `${level}`)} a day at the moment, and ${c.local.they} ${c.local.does("wonder")} what a few more would cost.`
      : para`Each one sells for ${given(priceQ, `${symbol}${price.toFixed(2)}`)}, and ${given(staffQ, `${staff} people`)} work there. Every one made is sold, and ${c.local.they} ${c.local.does("want")} the day's profit as large as it can be.`,
  ];
  const question: Record<CostAsk, Paragraph> = {
    extra: para`Using the rate at which the cost is growing, about how much ${asked("extra")}, in ${currencyWord}, will the next ${given(moreQ)} cost to make?`,
    profit: para`What is the ${asked("most profit")}, in ${currencyWord}, the workshop can make in a day?`,
  };

  const mText = plain(m);
  const nText = plain(nCoef);
  const qText = `${level}`;
  const marginalWork = `${mText} + 2 × ${nText} × ${qText}`;
  const marginalP = written(carried(marginalWork));
  const target = ask === "extra" ? extraQ : profitQ;
  const priceText = plain(price);
  const bestWork = `(${priceText} − ${mText}) ÷ (2 × ${nText})`;
  const costWork = `${plain(fixed)} + ${mText} × ${qText} + ${nText} × ${qText}^2`;
  const costP = written(carried(costWork));
  const average = cost(level) / level;

  let steps: Step[];
  let mistakes: Mistake[];
  let quantities: Quantity[];
  let equations: Draft["equations"];
  if (ask === "extra") {
    quantities = [fixedQ, mQ, nQ, levelQ, moreQ, marginalQ, extraQ];
    steps = [
      withWrong({ say: "The cost of one more is the rate the cost grows, the derivative of C(q), at the output now.", show: "C = F + mq + nq², so C′(q) = m + 2nq", work: marginalWork, value: marginalQ.value, unit: currency, finds: "marginal" }, [
        [`${plain(fixed)} + ${mText} × ${qText} + ${nText} × ${qText}^2`, "That is the whole day's cost. The cost of one more is the slope of C(q), its derivative."],
        [`${mText} + ${nText} × ${qText}`, "Differentiating nq² gives 2nq: the 2 comes down."],
        [`(${plain(fixed)} + ${mText} × ${qText} + ${nText} × ${qText}^2) ÷ ${qText}`, "That is the average cost of each one made, not the cost of one more."],
      ]),
      withWrong({ say: "That rate holds for a small change, so the extra cost is the rate times the number more.", show: "extra cost ≈ C′(q) × k", work: `${marginalP} × ${more}`, value: extraQ.value, unit: currency, finds: "extra" }, [
        [marginalP, "That is the cost of one more. The question asks about the next few."],
        [`${marginalP} × ${qText}`, "The number to multiply by is the extra ones, not the number made now."],
      ]),
    ];
    mistakes = [
      mistake(cost(level), "That is the whole day's cost, C(q). The cost of making a few more comes from the derivative.", 0),
      mistake(average * more, "That uses the average cost of each one made so far. A few more cost the marginal rate, C′(q).", 0),
      mistake((m + nCoef * level) * more, "That differentiates nq² as nq, leaving the 2 out of 2nq.", 0),
      mistake(m + 2 * nCoef * level, "That is the cost of one more. Multiply by how many more are made.", 1),
      mistake((m + 2 * nCoef * level) * level, "That multiplies by the output now, not by the number of extra ones.", 1),
    ];
    equations = [
      equation("cost of one more = C′(q) = m + 2nq", ["marginal", "m", "n", "level"], (v) => v.marginal - (v.m + 2 * v.n * v.level)),
      equation("extra cost ≈ C′(q) × the number more", ["extra", "marginal", "more"], (v) => v.extra - v.marginal * v.more),
    ];
  } else {
    quantities = [fixedQ, mQ, nQ, priceQ, staffQ, bestQ, costQ, profitQ];
    steps = [
      withWrong({ say: "Profit is largest where one more costs exactly what it sells for: set the derivative of the cost equal to the price and solve for q.", show: "profit = Pq − C(q) is greatest where P = C′(q) = m + 2nq", work: bestWork, value: bestQ.value, unit: "item", finds: "best" }, [
        [`(${priceText} − ${mText}) ÷ ${nText}`, "C′(q) = m + 2nq, so the 2 stays in the divisor."],
        [`${priceText} ÷ (2 × ${nText})`, "The m in m + 2nq moves across too: it is P − m that is divided by 2n."],
      ]),
      withWrong({ say: "The cost of making that many comes from C(q) itself.", show: "C(q) = F + mq + nq²", work: costWork, value: costQ.value, unit: currency, finds: "cost" }, [
        [`${mText} × ${qText} + ${nText} × ${qText}^2`, "That leaves out the fixed cost F, which is paid however many are made."],
        [`${plain(fixed)} + ${mText} × ${qText}`, "The nq² term is part of the cost too."],
      ]),
      withWrong({ say: "Profit is what the day brings in, price times the number sold, less the cost.", show: "profit = Pq − C(q)", work: `${priceText} × ${qText} − ${costP}`, value: profitQ.value, unit: currency, finds: "profit" }, [
        [`${priceText} × ${qText}`, "That is the income alone. Take the cost away."],
        [`${costP} − ${priceText} × ${qText}`, "Profit is income less cost, not cost less income."],
      ]),
    ];
    mistakes = [
      mistake(price * level, "That is the income alone. Profit is income less the day's cost.", 2),
      mistake(price * level - (m * level + nCoef * level ** 2), "That leaves the fixed cost out of the day's cost, though it is paid whatever is made.", 1),
      mistake(price * level - cost(level) + fixed * 2, "That adds the fixed cost where it should be taken off.", 2),
      mistake(price * 2 * level - cost(2 * level), "That leaves the 2 out of C′(q) = m + 2nq, so it solves for twice the output.", 0),
    ];
    equations = [
      equation("the most profit is where P = C′(q) = m + 2nq", ["best", "price", "m", "n"], (v) => v.price - (v.m + 2 * v.n * v.best)),
      equation("cost = F + mq + nq²", ["cost", "fixed", "m", "n", "best"], (v) => v.cost - (v.fixed + v.m * v.best + v.n * v.best ** 2)),
      equation("profit = P × q − cost", ["profit", "price", "best", "cost"], (v) => v.profit - (v.price * v.best - v.cost)),
    ];
  }

  const reach = Math.ceil((level * 1.8) / 10) * 10;
  const curves: { expr: string; label?: string; ref?: string; dashed?: boolean }[] = [{ expr: `${plain(fixed)} + ${mText}x + ${nText}x^2`, label: "cost C(q)" }];
  if (ask === "profit") curves.push({ expr: `${priceText}x`, label: "income", dashed: true });
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: reach, label: "number made in a day, q" },
    y: { from: 0, to: Math.ceil(Math.max(cost(reach), ask === "profit" ? price * reach : 0) / 50) * 50, label: `${currencyWord} a day` },
    curves,
    ...(ask === "extra" ? { tangent: { curve: 0, at: level, label: `next ${more}: slope × ${more} = ?`, ref: "extra" } } : { points: [{ x: level, y: price * level, label: "widest gap: most profit = ?", ref: "profit" }] }),
  };

  return {
    story,
    question: question[ask],
    quantities,
    asked: target,
    equations,
    relations: relations(
      ask === "extra" ? "the cost of one more ≈ the derivative of the cost, C′(q)" : "profit is greatest where the price equals the derivative of the cost",
      ["the cost of one more = the total cost ÷ the number made", "That is the average cost of each one. One more costs the marginal rate, the slope of C(q)."],
      ["the cost of one more = C(q + 1) with q = 0", "That is the cost of the first one. The question is about one more at today's output."],
      ask === "extra" ? ["the cost of one more = the total cost C(q)", "That is the cost of all of them, not of one more."] : ["profit is greatest where the cost is least", "The cost is least when nothing is made. Profit depends on the income too."],
    ),
    steps,
    idea: "The derivative of a cost is the marginal cost: what one more item costs at the output now. Small changes follow the slope, and profit peaks where the marginal cost meets the price.",
    hints: [
      "Which part of C(q) changes when one more is made? The fixed cost does not.",
      ask === "extra" ? "Differentiate C(q): the derivative of nq² is 2nq. Put the output in afterwards." : "Profit is income minus cost. Where is its slope zero? There the price equals C′(q).",
      ask === "extra" ? "The rate is for one more. How many more does the question ask about?" : "Once you know how many to make, put that number back into the cost and the income, and subtract.",
    ],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: [product],
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: "price-tag", label: `C(q) = ${plain(fixed)} + ${mText}q + ${nText}q²` }], caption: `A workshop that makes ${product}`, people: c.people },
    diagram,
  };
}

/* ---------- A crowd: the product rule ---------- */

type CrowdAsk = "rate" | "peakMinutes" | "peakSize";

function crowdDraft({ ctx, c, w }: Kit): Draft {
  const ask = ctx.rng.pick<CrowdAsk>(["rate", "rate", "peakMinutes", "peakSize"]);
  const arrivals = ctx.rng.pick(range(100, 400, 20));
  const leaving = ctx.rng.pick([0.25, 0.3, 0.4, 0.5, 0.6]);
  const peakTime = 1 / leaving;
  const rising = ctx.rng.float() < 0.5;
  const options = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6].filter((t) => (rising ? t <= peakTime - 0.4 : t >= peakTime + 0.6));
  const t0 = ctx.rng.pick(options.length ? options : [peakTime + 1]);
  const crowdAt = (t: number) => arrivals * t * Math.exp(-leaving * t);
  const peakSize = crowdAt(peakTime);
  const seats = Math.ceil((peakSize * 1.3) / 50) * 50;

  const aQ = quantity("A", "arrival rate", arrivals, "perh");
  const kQ = quantity("k", "leaving rate", leaving, "perh");
  const t0Q = quantity("t0", "time since the gates opened", t0, "h");
  const seatsQ = quantity("seats", "seats in the stand", seats, "item", "distractor");
  const factorQ = quantity("factor", "the factor e^(−kt)", Math.exp(-leaving * t0), "ratio", "between");
  const slope = arrivals * Math.exp(-leaving * t0) * (1 - leaving * t0);
  const rateQ = quantity("rate", rising ? "rate the crowd grows" : "rate the crowd shrinks", Math.abs(slope), "perh", "asked");
  const peakHoursQ = quantity("peakHours", "time of the largest crowd", peakTime, "h", "between");
  const peakMinutesQ = quantity("peakMinutes", "time of the largest crowd, in minutes", peakTime * 60, "min", "asked");
  const peakSizeQ = quantity("peakSize", "the largest crowd", peakSize, "item", "asked");

  const formula: Run[] = ["N(t) = ", given(aQ, plain(arrivals)), "t e^(−", given(kQ, plain(leaving)), "t)"];
  const story: Paragraph[] = [
    para`A craft ${key("fair")} opens its gates ${w.at}. People stream in at first, and as the day goes on more and more of them leave again. ${c.friend.run} finds that the number of people inside, t hours after the gates open, is ${formula}.`,
    para`${c.friend.They} ${c.friend.does("note")} that the stand beside the gate has ${given(seatsQ, `${seats} seats`)}.`,
  ];
  const question: Record<CrowdAsk, Paragraph> = {
    rate: para`How fast is the crowd ${rising ? asked("growing") : asked("shrinking")}, in people an hour, ${given(t0Q)} after the gates open?`,
    peakMinutes: para`How many ${asked("minutes")} after the gates open is the crowd at its largest?`,
    peakSize: para`How many people are inside when the crowd is at its ${asked("largest")}?`,
  };

  const k = plain(leaving);
  const a = plain(arrivals);
  const factorWork = `exp(−${k} × ${t0})`;
  const factorP = written(carried(factorWork));
  const rateWork = rising ? `${a} × ${factorP} × (1 − ${k} × ${t0})` : `${a} × ${factorP} × (${k} × ${t0} − 1)`;
  const peakWork = `1 ÷ ${k}`;
  const peakP = written(carried(peakWork));
  const product = "N = At·e^(−kt), so N′ = Ae^(−kt) + At·(−k)e^(−kt) = Ae^(−kt)(1 − kt)";

  let steps: Step[];
  let mistakes: Mistake[];
  let quantities: Quantity[];
  let equations: Draft["equations"];
  let target: Quantity;
  if (ask === "rate") {
    target = rateQ;
    quantities = [aQ, kQ, t0Q, seatsQ, factorQ, rateQ];
    steps = [
      withWrong({ say: "The crowd is a product of t and an exponential, so differentiate with the product rule. Both of its terms carry the factor e^(−kt), so find that first.", show: product, work: factorWork, value: factorQ.value, unit: "ratio", finds: "factor" }, [
        [`exp(${k} × ${t0})`, "The factor dies away as time passes, so the exponent is negative."],
        [`exp(−${k} ÷ ${t0})`, "k multiplies t in the exponent; it does not divide it."],
      ]),
      withWrong({ say: rising ? "Put the factor into N′ = Ae^(−kt)(1 − kt): the crowd is still growing, so this is positive." : "Put the factor into N′ = Ae^(−kt)(1 − kt). It comes out negative because the crowd is shrinking, so give its size: (kt − 1) in place of (1 − kt).", show: "N′ = Ae^(−kt)(1 − kt)", work: rateWork, value: rateQ.value, unit: "perh", finds: "rate" }, [
        [`${a} × ${factorP}`, "That is only the first term of the product rule. The term with t has a derivative too, −k t e^(−kt)."],
        [`${a} × ${factorP} × (1 + ${k} × ${t0})`, "The second term of the product rule is A t (−k) e^(−kt), so the sign is a minus: 1 − kt."],
      ]),
    ];
    const first = arrivals * Math.exp(-leaving * t0);
    mistakes = [
      mistake(first, "That is only the first term of the product rule, A e^(−kt). The term with t has a derivative too.", 1),
      mistake(first * (1 + leaving * t0), "That adds the second term of the product rule where it should be taken off: the derivative of e^(−kt) is −k e^(−kt).", 1),
      mistake(crowdAt(t0) / t0, "That is the average rate since the gates opened, people ÷ time. The question asks about one moment: the slope of the graph there.", 1),
      mistake(first * leaving * t0, "That is the second term of the product rule alone. The first term, A e^(−kt), counts too.", 1),
    ];
    equations = [
      equation("factor = e^(−k × t)", ["factor", "k", "t0"], (v) => v.factor - Math.exp(-v.k * v.t0)),
      equation("the size of N′ = A × factor × (1 − k t), with t inside the stated range", ["rate", "A", "factor", "k", "t0"], (v) => v.rate - Math.abs(v.A * v.factor * (1 - v.k * v.t0))),
    ];
  } else if (ask === "peakMinutes") {
    target = peakMinutesQ;
    quantities = [aQ, kQ, seatsQ, peakHoursQ, peakMinutesQ];
    steps = [
      withWrong({ say: "The crowd is largest where its slope is zero. The factor e^(−kt) is never zero, so 1 − kt must be.", show: `${product}, which is zero at t = 1 ÷ k`, work: peakWork, value: peakHoursQ.value, unit: "h", finds: "peakHours" }, [
        [k, "k is a rate. The time is its reciprocal, 1 ÷ k."],
        [`1 ÷ (${k} × ${a})`, "A only scales the whole curve; it does not move the peak."],
      ]),
      withWrong({ say: "An hour is 60 minutes.", show: "1 h = 60 min", work: `${peakP} × 60`, value: peakMinutesQ.value, unit: "min", finds: "peakMinutes" }, [
        [peakP, "That is in hours. Multiply by 60 for minutes."],
        [`${peakP} ÷ 60`, "That goes the wrong way: there are 60 minutes in an hour, so multiply."],
      ]),
    ];
    mistakes = [
      mistake(leaving * 60, "That is k, a rate, turned into minutes. The time of the peak is 1 ÷ k.", 0),
      mistake(peakTime, "That is in hours. Multiply by 60 for minutes.", 1),
      mistake(peakTime / 60, "That divides by 60. An hour is 60 minutes, so multiply.", 1),
      mistake((2 / leaving) * 60, "That sets 1 − kt to −1 instead of 0: the slope is zero where 1 − kt = 0.", 0),
    ];
    equations = [
      equation("the slope is zero at t = 1 ÷ k", ["peakHours", "k"], (v) => v.peakHours * v.k - 1),
      equation("minutes = hours × 60", ["peakMinutes", "peakHours"], (v) => v.peakMinutes - v.peakHours * 60),
    ];
  } else {
    target = peakSizeQ;
    quantities = [aQ, kQ, seatsQ, peakHoursQ, peakSizeQ];
    steps = [
      withWrong({ say: "The crowd is largest where its slope is zero, which is where 1 − kt = 0.", show: `${product}, which is zero at t = 1 ÷ k`, work: peakWork, value: peakHoursQ.value, unit: "h", finds: "peakHours" }, [
        [k, "k is a rate. The time is its reciprocal, 1 ÷ k."],
        [`1 ÷ (${k} × ${a})`, "A only scales the whole curve; it does not move the peak."],
      ]),
      withWrong({ say: "Put that time back into N(t) to find how many people are inside.", show: "N(t) = At·e^(−kt)", work: `${a} × ${peakP} × exp(−${k} × ${peakP})`, value: peakSizeQ.value, unit: "item", finds: "peakSize" }, [
        [`${a} × ${peakP}`, "That leaves out the e^(−kt) factor, so it counts everyone who ever came in and nobody leaving."],
        [`${a} × exp(−${k} × ${peakP})`, "That leaves out the t in At e^(−kt)."],
      ]),
    ];
    mistakes = [
      mistake(arrivals * peakTime, "That leaves out the factor e^(−kt): it counts everyone who came in and ignores those who left.", 1),
      mistake(arrivals * Math.exp(-1), "That leaves out the t in At e^(−kt).", 1),
      mistake(arrivals * peakTime * Math.exp(-leaving * peakTime * 2), "That puts in 2kt where the exponent is kt.", 1),
    ];
    equations = [
      equation("the slope is zero at t = 1 ÷ k", ["peakHours", "k"], (v) => v.peakHours * v.k - 1),
      equation("N = A t e^(−kt) at the peak", ["peakSize", "A", "k", "peakHours"], (v) => v.peakSize - v.A * v.peakHours * Math.exp(-v.k * v.peakHours)),
    ];
  }

  const reach = Math.ceil(Math.max(t0, peakTime * 2.2, 3));
  const curve = `${a}x*e^(-${k}x)`;
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: reach, label: "hours since the gates opened, t" },
    y: { from: 0, to: Math.ceil((peakSize * 1.15) / 10) * 10, label: "people inside, N" },
    curves: [{ expr: curve, label: "N(t)" }],
    ...(ask === "rate" ? { tangent: { curve: 0, at: t0, label: rising ? "growing: slope = ?" : "shrinking: slope = ?", ref: "rate" } } : { points: [{ x: peakTime, y: peakSize, label: ask === "peakSize" ? "largest crowd = ?" : "largest crowd: t = ?", ref: target.id }] }),
  };

  return {
    story,
    question: question[ask],
    quantities,
    asked: target,
    equations,
    relations: relations(
      ask === "rate" ? "the rate at a moment = the derivative, using the product rule on t × e^(−kt)" : "the largest value is where the derivative is zero",
      ["rate = people ÷ hours", "That is the average over the whole time since opening. The question asks about one moment."],
      ["the derivative of t e^(−kt) is e^(−kt) alone", "The product rule has two terms: the second comes from differentiating e^(−kt)."],
      ask === "rate" ? ["the derivative of t e^(−kt) is 1 × (−k)e^(−kt)", "That multiplies the two derivatives. The product rule adds (derivative of the first × the second) and (the first × derivative of the second)."] : ["the largest crowd is where N = 0", "N is zero when the gates open, which is the smallest crowd."],
    ),
    steps,
    idea: "A product of two changing things is differentiated term by term: (first′ × second) + (first × second′). A smooth curve is at its peak where its derivative is zero.",
    hints: [
      "N(t) is two things multiplied together, t and e^(−kt). What is the derivative of a product?",
      ask === "rate" ? "Both terms of the product rule contain e^(−kt). Work that out first." : "Set the derivative to zero. The exponential is never zero, so the other factor must be.",
      ask === "rate" ? "Is the crowd still growing at that time, or past its peak? That tells you the sign, and the question asks for the size." : ask === "peakMinutes" ? "The time comes out in hours, and the question is in minutes." : "Now put that time back into N(t), not into the derivative.",
    ],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: ["fair"],
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: "seating-rows", label: `${seats} seats` }], caption: "A craft fair filling and emptying", people: c.people },
    diagram,
  };
}

/* ---------- A small change: the tangent line as an estimate ---------- */

type ApproxFrame = "balloon" | "slick";
type ApproxAsk = "change" | "grow";

type Approx = {
  /** The radius now and the unit it is measured in. */
  unit: "cm" | "m";
  area: "cm3" | "m2";
  radii: number[];
  steps: number[];
  /** The slope of the size against the radius, as a function of the radius. */
  slope: (r: number) => number;
  size: (r: number) => number;
  curve: (k: string) => string;
  derivativeShow: string;
  slopeWork: (r: string) => string;
  slopeSay: string;
  sizeWord: string;
  slopeUnit: "cm2" | "m";
};

const APPROX: Record<ApproxFrame, Approx> = {
  balloon: {
    unit: "cm",
    area: "cm3",
    radii: range(6, 20, 1),
    steps: [0.2, 0.3, 0.4, 0.5, 0.8, 1],
    slope: (r) => 4 * Math.PI * r * r,
    size: (r) => (4 / 3) * Math.PI * r ** 3,
    curve: () => "4.18879x^3",
    derivativeShow: "V = (4/3)πr³, so dV/dr = 4πr²",
    slopeWork: (r) => `4 × π × ${r}^2`,
    slopeSay: "The volume changes with the radius at the rate dV/dr, the derivative of the volume of a sphere, at the radius now.",
    sizeWord: "volume",
    slopeUnit: "cm2",
  },
  slick: {
    unit: "m",
    area: "m2",
    radii: range(8, 30, 1),
    steps: [0.5, 1, 1.5, 2],
    slope: (r) => 2 * Math.PI * r,
    size: (r) => Math.PI * r * r,
    curve: () => "3.14159x^2",
    derivativeShow: "A = πr², so dA/dr = 2πr",
    slopeWork: (r) => `2 × π × ${r}`,
    slopeSay: "The area changes with the radius at the rate dA/dr, the derivative of the area of a circle, at the radius now.",
    sizeWord: "area",
    slopeUnit: "m",
  },
};

function approxDraft({ ctx, c, w }: Kit, frame: ApproxFrame): Draft {
  const setting = APPROX[frame];
  const ask = ctx.rng.pick<ApproxAsk>(["change", "grow"]);
  const radius = ctx.rng.pick(setting.radii);
  const step = ctx.rng.pick(setting.steps);
  const slope = setting.slope(radius);
  const growth = slope * step;
  // The change asked for is a round number a little above what the step gives, so the answer is the radius that goes with it.
  const wantedGrowth = frame === "balloon" ? Math.max(20, Math.round(growth / 10) * 10) : Math.max(2, Math.round(growth));
  const grown = wantedGrowth / slope;
  const sizeUnit = setting.area;
  const flat = frame === "balloon";

  const radiusQ = quantity("r0", "radius now", radius, setting.unit);
  const stepQ = quantity("delta", "the small growth in the radius", step, setting.unit);
  const wantedQ = quantity("wanted", flat ? "extra volume wanted" : "extra area to cover", wantedGrowth, sizeUnit);
  const aside = flat ? quantity("aside", "thickness of the rubber", ctx.rng.pick([0.2, 0.3, 0.4]), "mm", "distractor") : quantity("aside", "width of the pond", Math.ceil((2 * (radius + 3) * 1.6) / 10) * 10, "m", "distractor");
  const slopeQ = quantity("slope", flat ? "volume gained for each centimetre of radius" : "area gained for each metre of radius", slope, setting.slopeUnit, "between");
  const changeQ = quantity("change", flat ? "the extra volume" : "the extra area", growth, sizeUnit, "asked");
  const radiusGrowthQ = quantity("grown", "the growth in the radius", grown, setting.unit, "asked");
  const target = ask === "change" ? changeQ : radiusGrowthQ;

  const story: Paragraph[] = flat
    ? [
        para`${c.friend.run} is blowing up a round ${key("balloon")} ${w.at}. The radius is ${given(radiusQ)} right now, and the rubber is ${given(aside)} thick.`,
        ask === "change" ? para`One more puff will make the radius grow by ${given(stepQ)}.` : para`One more puff will add about ${given(wantedQ)} of air.`,
      ]
    : [
        para`A circular oil ${key("slick")} is spreading over a round ${key("pond")} ${w.at}, which is ${given(aside)} across. The radius of the slick is ${given(radiusQ)} now.`,
        ask === "change" ? para`${c.local.name}, ${c.local.role}, expects the radius to grow by ${given(stepQ)} before the clean-up crew arrives.` : para`${c.local.name}, ${c.local.role}, says the clean-up crew can cover another ${given(wantedQ)} of slick before it must stop.`,
      ];
  const question: Record<ApproxAsk, Paragraph> = {
    change: flat ? para`Using the rate at which the volume changes with the radius, estimate: how much ${asked("more air")} does the balloon hold after the puff?` : para`Using the rate at which the area changes with the radius, estimate: how much ${asked("more area")} will the slick cover?`,
    grow: para`Using the rate at which the ${setting.sizeWord} changes with the radius, estimate: by how much can the ${asked("radius")} grow?`,
  };

  const r = `${radius}`;
  const slopeWork = setting.slopeWork(r);
  const slopeP = written(carried(slopeWork));
  const deltaP = `${plain(step)}`;
  const targetWork = ask === "change" ? `${slopeP} × ${deltaP}` : `${wantedGrowth} ÷ ${slopeP}`;
  const rateWord = flat ? "dV/dr" : "dA/dr";
  const slipSlope = flat ? (4 / 3) * Math.PI * radius * radius : Math.PI * radius;
  const slipSlopeWork = flat ? `(4 ÷ 3) × π × ${r}^2` : `π × ${r}`;
  const sizeNow = setting.size(radius);
  const steps: Step[] = [
    withWrong({ say: setting.slopeSay, show: setting.derivativeShow, work: slopeWork, value: slope, unit: setting.slopeUnit, finds: "slope" }, [
      [flat ? `(4 ÷ 3) × π × ${r}^3` : `π × ${r}^2`, `That is the ${setting.sizeWord} itself. The rate it changes with the radius is the derivative.`],
      [slipSlopeWork, flat ? "That lowers r³ to r² but forgets the 3 that comes down: the 3 cancels the 3 in the 4/3." : "Differentiating r² gives 2r: the 2 comes down."],
      [flat ? `4 × π × ${r}` : `2 × π × ${r}^2`, "That lowers the power twice. Differentiating rⁿ gives n rⁿ⁻¹."],
    ]),
    ask === "change"
      ? withWrong({ say: `For a small growth, the change in the ${setting.sizeWord} is about the rate times the growth.`, show: `Δ${flat ? "V" : "A"} ≈ ${rateWord} × Δr`, work: targetWork, value: growth, unit: sizeUnit, finds: "change" }, [
          [`${written(sizeNow)} × ${deltaP}`, `That multiplies the ${setting.sizeWord} itself by the growth. It is the rate of change that goes with the growth.`],
          [`${slopeP} ÷ ${deltaP}`, "The change is the rate times the growth, not the rate divided by it."],
        ])
      : withWrong({ say: `The growth in the radius is the change in the ${setting.sizeWord} divided by the rate.`, show: `Δr ≈ Δ${flat ? "V" : "A"} ÷ ${rateWord}`, work: targetWork, value: grown, unit: setting.unit, finds: "grown" }, [
          [`${slopeP} × ${wantedGrowth}`, "The rate is the amount gained for each unit of radius, so divide the amount wanted by it."],
          [`${wantedGrowth} ÷ ${written(sizeNow)}`, `That divides by the ${setting.sizeWord} itself, not by its rate of change.`],
        ]),
  ];
  const mistakes: Mistake[] =
    ask === "change"
      ? [mistake(sizeNow * step, `That multiplies the ${setting.sizeWord} itself by the growth. The change comes from the rate of change.`, 1), mistake(slipSlope * step, flat ? "That leaves out the 3 that comes down when r³ is differentiated." : "That leaves out the 2 that comes down when r² is differentiated.", 0), mistake(slope / step, "That divides the rate by the growth. The change is the rate times the growth.", 1)]
      : [mistake(wantedGrowth / sizeNow, `That divides by the ${setting.sizeWord} itself, not by its rate of change.`, 1), mistake(wantedGrowth / slipSlope, flat ? "That leaves out the 3 that comes down when r³ is differentiated." : "That leaves out the 2 that comes down when r² is differentiated.", 0), mistake(slope * wantedGrowth, "That multiplies by the rate. The amount wanted is divided by the amount gained for each unit of radius.", 1)];

  const reach = Math.ceil(radius * 1.4);
  const pointAt = radius + (ask === "change" ? step : grown);
  const diagram: Diagram = {
    kind: "graph",
    x: { from: 0, to: reach, label: `radius r (${setting.unit})` },
    y: { from: 0, to: Number(Math.ceil(Number(setting.size(reach).toPrecision(2)) * 1.05).toPrecision(2)), label: flat ? "volume V (cm³)" : "area A (m²)" },
    curves: [{ expr: setting.curve(curveNumber(1)), label: flat ? "V(r)" : "A(r)" }],
    tangent: { curve: 0, at: radius, label: `slope = ${rateWord}`, ref: "slope" },
    points: [
      { x: radius, y: sizeNow, label: `r = ${plain(radius)} ${setting.unit}`, ref: "r0" },
      { x: pointAt, y: setting.size(pointAt), label: ask === "change" ? `r + ${plain(step)}: gain ≈ ?` : `gain ${wantedGrowth} ${flat ? "cm³" : "m²"}: Δr = ?`, ref: target.id },
    ],
  };

  return {
    story,
    question: question[ask],
    quantities: [radiusQ, ask === "change" ? stepQ : wantedQ, aside, slopeQ, target],
    asked: target,
    equations: [
      equation(flat ? "dV/dr = 4πr²" : "dA/dr = 2πr", ["slope", "r0"], (v) => v.slope - setting.slope(v.r0)),
      ask === "change" ? equation("change ≈ rate × growth", ["change", "slope", "delta"], (v) => v.change - v.slope * v.delta) : equation("growth ≈ change ÷ rate", ["grown", "wanted", "slope"], (v) => v.grown * v.slope - v.wanted),
    ],
    relations: relations(
      ask === "change" ? "a small change ≈ the derivative × the small growth in the radius" : "a small growth in the radius ≈ the change wanted ÷ the derivative",
      [flat ? "the change = the volume now × the growth" : "the change = the area now × the growth", "That uses the size itself where the rate of change belongs."],
      ["the change = the derivative ÷ the growth", "The derivative is the change for each unit of radius, so multiply by the growth."],
      ["the change = the derivative, as it stands", "The derivative is the change for each single unit. The growth here is not one unit."],
    ),
    steps,
    idea: "Close to a point, a curve is almost its tangent line, so a small change in the input changes the output by about the derivative times that change.",
    hints: [
      flat ? "Write the volume of a sphere in terms of the radius, and differentiate with respect to r." : "Write the area of a circle in terms of the radius, and differentiate with respect to r.",
      ask === "change" ? "The derivative says how much the quantity gains for each unit of radius. How many units does the radius grow?" : "The derivative says how much is gained for each unit of radius. How many such units add up to the amount wanted?",
      "Put the radius in after differentiating, and keep to one length unit throughout.",
    ],
    mistakes: distinctSlips(target.value, mistakes),
    keyWords: flat ? ["balloon"] : ["slick", "pond"],
    answer: numberAnswer(target),
    scene: { groups: [], props: [flat ? { kind: "launched-ball", label: `radius ${plain(radius)} cm` } : { kind: "round-pond", label: `slick radius ${plain(radius)} m` }], caption: flat ? "A balloon, one puff from bigger" : "An oil slick spreading over a pond", people: c.people },
    diagram,
  };
}

const RATE_FRAMES: Frame[] = ["car", "cost", "crowd", "balloon", "slick"];

const rateOfChange: Generator = {
  id: "university.calculus.rate-of-change",
  level: "university",
  topic: TOPIC,
  title: "Rates of change",
  frames: RATE_FRAMES,
  make(ctx, frame) {
    const kit: Kit = { ctx, c: castFor(ctx), w: worldOf(ctx.world) };
    switch (frame as Frame) {
      case "car":
        return carDraft(kit);
      case "cost":
        return costDraft(kit);
      case "crowd":
        return crowdDraft(kit);
      case "balloon":
        return approxDraft(kit, "balloon");
      case "slick":
        return approxDraft(kit, "slick");
    }
  },
};

export const RATE_OF_CHANGE: Generator[] = [rateOfChange];
