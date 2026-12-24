import { asked, between, castFor, equation, given, key, mistake, nounFor, para, quantity, relations, type Cast } from "../../author";
import { money, shown } from "../../numbers";
import type { Rng } from "../../../kit/rng";
import type { Diagram, Draft, Equation, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { worldOf, type World, type WorldId } from "../../worlds";
import { carriesStale, differentWrongs, distinctSlips, firstGood, joinRuns, lit, numberAnswer, written, withWrong } from "./la-prob-kit";

/*
 * Three equations in three unknowns, set in a story and solved by Cramer's
 * rule: the determinant of the coefficients, the determinant with the
 * unknown's column replaced by the right-hand sides, and their ratio. Four
 * stories are plain mixtures (feeds, stock solutions, a production line,
 * prices from three orders); two have a structure of their own (currents in
 * a two-battery network, flows round a ring road).
 */

const TOPIC = "linear-algebra-probability";

type Matrix = number[][];

const det3 = (m: Matrix) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

const withColumn = (m: Matrix, column: number, values: number[]): Matrix => m.map((row, i) => row.map((v, j) => (j === column ? values[i] : v)));

/** The first-row expansion of a determinant as arithmetic a student can type; `flipMiddle` is the classic slip of not alternating the signs. */
function expansion(m: Matrix, flipMiddle = false): string {
  const minor = (c: number) => {
    const [p, q] = [0, 1, 2].filter((j) => j !== c);
    return `(${lit(m[1][p])} × ${lit(m[2][q])} − ${lit(m[1][q])} × ${lit(m[2][p])})`;
  };
  const terms = [0, 1, 2]
    .filter((c) => m[0][c] !== 0)
    .map((c) => ({ negative: (c === 1) !== (flipMiddle && c === 1), text: `${lit(m[0][c])} × ${minor(c)}` }));
  return terms.map((t, i) => (i === 0 ? (t.negative ? "−" : "") : t.negative ? " − " : " + ") + t.text).join("");
}

function slippedDeterminant(m: Matrix): number {
  const minor = (c: number) => {
    const [p, q] = [0, 1, 2].filter((j) => j !== c);
    return m[1][p] * m[2][q] - m[1][q] * m[2][p];
  };
  return m[0][0] * minor(0) + m[0][1] * minor(1) + m[0][2] * minor(2);
}

/* ---------- What a frame hands the shared builder ---------- */

type Setup = {
  matrix: Matrix;
  /** The right-hand sides as the working writes them (dollars, not cents). */
  rhs: number[];
  /** The solution as the working writes it. */
  solution: number[];
  /** Multiply a written value by this to get the quantity's own unit (cents for dollars). */
  valueScale: number;
  /** Short names for the unknowns over the columns of the grid. */
  columns: string[];
  /** How the story refers to each unknown in running text. */
  describe: string[];
  unknownLabels: string[];
  unknownUnit: UnitId;
  /** The unit the last step is written in. */
  stepUnit: UnitId;
  form: "decimal" | "money";
  /** What the unknown is, for a slip's explanation: "amount", "price", "current". */
  noun: string;
  stated: Quantity[];
  equations: Equation[];
  story: Paragraph[];
  question: (k: number) => Paragraph;
  prop: Prop;
  caption: string;
  keyWords: string[];
  /** Header text shown over the right-hand sides in the grid. */
  rhsText: string[];
  /** The grid's entries as text. */
  gridText: string[][];
  /** For stories whose facts have to be read off a circuit or a road: how each row of the grid comes about. */
  derive?: string;
};

/** Integer systems with a determinant a student can handle by hand: not too small (nearly singular) and not too large. */
function drawSystem(rng: Rng, opts: { coef: [number, number]; sol: [number, number]; scale: number; minDet: number; maxDet: number }) {
  for (let tries = 0; tries < 400; tries++) {
    const matrix = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => between(rng, opts.coef[0], opts.coef[1])));
    const d = Math.abs(det3(matrix));
    if (d < opts.minDet || d > opts.maxDet) continue;
    const solution = Array.from({ length: 3 }, () => opts.scale * between(rng, opts.sol[0], opts.sol[1]));
    const rhs = matrix.map((row) => row.reduce((sum, a, j) => sum + a * solution[j], 0));
    return { matrix, solution, rhs };
  }
  throw new Error("no well-conditioned system");
}

const letters = ["A", "B", "C"];
const ordinal = ["first", "second", "third"];

const hoursText = (n: number) => `${n} ${nounFor(n, "hour")}`;

/** Equation i of a mixture: the coefficients times the amounts add up to the target. */
function mixtureEquations(rows: string[]): Equation[] {
  return rows.map((row, i) => {
    const ids = [1, 2, 3].map((j) => `a${i + 1}${j}`);
    return equation(`${row}: each coefficient × its unknown, added up, equals the total`, [...ids, "x1", "x2", "x3", `b${i + 1}`], (v) => v[ids[0]] * v.x1 + v[ids[1]] * v.x2 + v[ids[2]] * v.x3 - v[`b${i + 1}`]);
  });
}

const coefficientQuantities = (matrix: Matrix, rows: string[], names: string[], unit: UnitId): Quantity[] =>
  matrix.flatMap((row, i) => row.map((a, j) => quantity(`a${i + 1}${j + 1}`, `${rows[i]} in ${names[j]}`, a, unit)));

/* ---------- Four mixtures ---------- */

type ItemNames = { one: string; many: string };

const PRODUCTION: Partial<Record<WorldId, { items: ItemNames[]; machines: string[] }>> = {
  construction: { items: [{ one: "gate", many: "gates" }, { one: "railing", many: "railings" }, { one: "bracket", many: "brackets" }], machines: ["cutting", "welding", "painting"] },
  garage: { items: [{ one: "wheel arch", many: "wheel arches" }, { one: "bonnet", many: "bonnets" }, { one: "door panel", many: "door panels" }], machines: ["pressing", "welding", "spraying"] },
  bakery: { items: [{ one: "batch of loaves", many: "batches of loaves" }, { one: "batch of rolls", many: "batches of rolls" }, { one: "batch of pies", many: "batches of pies" }], machines: ["mixing", "baking", "packing"] },
  "space-station": { items: [{ one: "solar panel", many: "solar panels" }, { one: "oxygen tank", many: "oxygen tanks" }, { one: "filter unit", many: "filter units" }], machines: ["milling", "welding", "testing"] },
};

const PRODUCTION_WORLDS = Object.keys(PRODUCTION) as WorldId[];

type OrderSet = { items: ItemNames[]; word: string; price: [number, number] };

/** Prices run in steps of half a dollar or pound, so every answer is a whole number of cents or pence. */
const ORDERS: Partial<Record<WorldId, OrderSet>> = {
  bakery: { items: [{ one: "bun", many: "buns" }, { one: "loaf", many: "loaves" }, { one: "tart", many: "tarts" }], word: "order", price: [2, 12] },
  market: { items: [{ one: "bag of apples", many: "bags of apples" }, { one: "bag of pears", many: "bags of pears" }, { one: "bag of plums", many: "bags of plums" }], word: "order", price: [3, 16] },
  school: { items: [{ one: "cake", many: "cakes" }, { one: "drink", many: "drinks" }, { one: "flapjack", many: "flapjacks" }], word: "order", price: [2, 8] },
  "music-hall": { items: [{ one: "stalls seat", many: "stalls seats" }, { one: "circle seat", many: "circle seats" }, { one: "balcony seat", many: "balcony seats" }], word: "booking", price: [16, 60] },
  circus: { items: [{ one: "ringside seat", many: "ringside seats" }, { one: "standard seat", many: "standard seats" }, { one: "standing place", many: "standing places" }], word: "booking", price: [12, 40] },
  football: { items: [{ one: "terrace place", many: "terrace places" }, { one: "stand seat", many: "stand seats" }, { one: "box seat", many: "box seats" }], word: "booking", price: [20, 80] },
};

const ORDER_WORLDS = Object.keys(ORDERS) as WorldId[];

function sentencesFrom(parts: Run[][]): Run[] {
  return parts.flatMap((part, i) => (i === 0 ? part : [" ", ...part]));
}

function feedsSetup(ctx: MakeContext, c: Cast, w: World, extra: boolean): Setup {
  const rows = ["protein", "fibre", "calcium"];
  const names = letters.map((l) => `Feed ${l}`);
  const { matrix, solution, rhs } = drawSystem(ctx.rng, { coef: [3, 25], sol: [2, 12], scale: 1, minDet: 40, maxDet: 3500 });
  const a = coefficientQuantities(matrix, rows, names, "none");
  const b = rows.map((row, i) => quantity(`b${i + 1}`, `${row} the ration must supply`, rhs[i], "g"));
  const sack = quantity("sack", "weight of a sack of feed", ctx.rng.pick([20, 25, 40]), "kg", "distractor");
  const holds = (j: number): Run[] => [`Each kilogram of ${names[j]} holds `, ...joinRuns(rows.map((row, i) => [given(a[i * 3 + j], `${matrix[i][j]} g of ${row}`)])), "."];
  const target = joinRuns(rows.map((row, i) => [given(b[i]), ` of ${row}`]));
  return {
    matrix, rhs, solution, valueScale: 1,
    columns: letters, describe: names.map((n) => `the amount of ${n}`), unknownLabels: names.map((n) => `amount of ${n}`), unknownUnit: "kg", stepUnit: "kg", form: "decimal", noun: "amount",
    stated: [...a, ...b, ...(extra ? [sack] : [])],
    equations: mixtureEquations(rows),
    story: [
      para`${c.local.Name}, ${c.local.role}, mixes the daily ${key("ration")} for the ${c.thing.plural} ${w.at}. Three ${key("feeds")} are stored in big sacks, and they differ in what each kilogram contains.`,
      para`${sentencesFrom([0, 1, 2].map(holds))}`,
      para`The ration has to supply exactly ${target}.${extra ? [" A sack of feed weighs ", given(sack), "."] : ""}`,
    ],
    question: (k) => para`How many kilograms of ${asked(names[k])} go into the ration?`,
    prop: { kind: "soil-sacks", label: "three feeds" },
    caption: "Three sacks of feed and one daily ration",
    keyWords: ["ration", "feeds"],
    rhsText: rhs.map((v) => String(v)),
    gridText: matrix.map((r) => r.map(String)),
  };
}

function solutionsSetup(ctx: MakeContext, c: Cast, w: World, extra: boolean): Setup {
  const rows = ["copper sulphate", "zinc sulphate", "iron sulphate"];
  const names = letters.map((l) => `Solution ${l}`);
  const { matrix, solution, rhs } = drawSystem(ctx.rng, { coef: [2, 18], sol: [1, 8], scale: 1, minDet: 30, maxDet: 2500 });
  const a = coefficientQuantities(matrix, rows, names, "none");
  const b = rows.map((row, i) => quantity(`b${i + 1}`, `${row} in the mixture`, rhs[i], "g"));
  const flask = quantity("flask", "capacity of a flask", ctx.rng.pick([250, 500, 1000]), "ml", "distractor");
  const holds = (j: number): Run[] => [`Each litre of ${names[j]} contains `, ...joinRuns(rows.map((row, i) => [given(a[i * 3 + j], `${matrix[i][j]} g of ${row}`)])), "."];
  const target = joinRuns(rows.map((row, i) => [given(b[i]), ` of ${row}`]));
  return {
    matrix, rhs, solution, valueScale: 1,
    columns: letters, describe: names.map((n) => `the volume of ${n}`), unknownLabels: names.map((n) => `volume of ${n}`), unknownUnit: "l", stepUnit: "l", form: "decimal", noun: "volume",
    stated: [...a, ...b, ...(extra ? [flask] : [])],
    equations: mixtureEquations(rows),
    story: [
      para`${c.friend.Name} is making up a test ${key("mixture")} ${w.at} from three stock solutions, kept in labelled ${key("flasks")}.`,
      para`${sentencesFrom([0, 1, 2].map(holds))}`,
      para`The finished mixture must contain exactly ${target}.${extra ? [" Each flask holds ", given(flask), "."] : ""}`,
    ],
    question: (k) => para`How many litres of ${asked(names[k])} go into the mixture?`,
    prop: { kind: "flasks", label: "three stock solutions" },
    caption: "Three stock solutions and one mixture",
    keyWords: ["mixture", "flasks"],
    rhsText: rhs.map((v) => String(v)),
    gridText: matrix.map((r) => r.map(String)),
  };
}

function productionSetup(ctx: MakeContext, c: Cast, w: World, extra: boolean): Setup {
  const set = PRODUCTION[ctx.world] ?? PRODUCTION.construction!;
  const rows = set.machines.map((m) => `${m} time`);
  const names = set.items.map((i) => i.many);
  const { matrix, solution, rhs } = drawSystem(ctx.rng, { coef: [1, 5], sol: [4, 24], scale: 1, minDet: 8, maxDet: 90 });
  const a = coefficientQuantities(matrix, rows, names, "h");
  const b = set.machines.map((m, i) => quantity(`b${i + 1}`, `hours booked on the ${m} machine`, rhs[i], "h"));
  const crew = quantity("crew", "workers on the line", between(ctx.rng, 3, 9), "item", "distractor");
  const needs = (j: number): Run[] => [`Each ${set.items[j].one} needs `, ...joinRuns(set.machines.map((m, i) => [given(a[i * 3 + j], hoursText(matrix[i][j])), ` on the ${m} machine`])), "."];
  const booked = joinRuns(set.machines.map((m, i) => [given(b[i], hoursText(rhs[i]))]));
  return {
    matrix, rhs, solution, valueScale: 1,
    columns: ["x", "y", "z"], describe: names.map((n) => `the number of ${n}`), unknownLabels: names.map((n) => `number of ${n}`), unknownUnit: "item", stepUnit: "item", form: "decimal", noun: "number",
    stated: [...a, ...b, ...(extra ? [crew] : [])],
    equations: mixtureEquations(rows),
    story: [
      para`${c.local.Name}, ${c.local.role}, runs a ${key("production line")} ${w.at}. It makes ${joinRuns(names.map((n) => [n]))}, and every one of them passes through the same three machines.`,
      para`${sentencesFrom([0, 1, 2].map(needs))}`,
      para`This month the ${set.machines.join(", ").replace(/, ([^,]*)$/, " and $1")} machines are booked for exactly ${booked} respectively, and not a booked hour is wasted.${extra ? [" ", given(crew, `${crew.value} workers`), " share the line."] : ""}`,
    ],
    question: (k) => para`How many ${asked(names[k])} does the line make this month?`,
    prop: { kind: "conveyor-belt", label: "one production line" },
    caption: "Three products on one production line",
    keyWords: ["production line", "machine"],
    rhsText: rhs.map((v) => String(v)),
    gridText: matrix.map((r) => r.map(String)),
  };
}

function ordersSetup(ctx: MakeContext, c: Cast, w: World, extra: boolean): Setup {
  const set = ORDERS[ctx.world] ?? ORDERS.bakery!;
  const cash = ctx.currency === "pound" ? { unit: "penny" as const, major: "pound" as const } : { unit: "cent" as const, major: "dollar" as const };
  const names = set.items.map((i) => i.one);
  const { matrix, solution: halves, rhs: halfTotals } = drawSystem(ctx.rng, { coef: [1, 6], sol: set.price, scale: 1, minDet: 8, maxDet: 100 });
  // The draw works in half units: a price of 7 means 3.50.
  const solution = halves.map((h) => h / 2);
  const rhs = halfTotals.map((t) => t / 2);
  const rows = ordinal.map((o) => `${o} ${set.word}`);
  const a = coefficientQuantities(matrix, rows, names, "none");
  const b = rows.map((row, i) => quantity(`b${i + 1}`, `total of the ${row}`, Math.round(rhs[i] * 100), cash.unit));
  const day = quantity("day", "takings for the whole day", Math.round((rhs.reduce((s, t) => s + t, 0) + 20 * between(ctx.rng, 1, 12)) * 100), cash.unit, "distractor");
  const cashText = (q: Quantity) => money(q.value, ctx.currency === "pound" ? "pound" : "dollar", true);
  const order = (i: number): Run[] => [
    `The ${ordinal[i]} ${set.word} was for `,
    ...joinRuns(set.items.map((item, j) => [given(a[i * 3 + j], `${matrix[i][j]} ${matrix[i][j] === 1 ? item.one : item.many}`)])),
    ", and came to ",
    given(b[i], cashText(b[i])),
    ".",
  ];
  return {
    matrix, rhs, solution, valueScale: 100,
    columns: ["x", "y", "z"], describe: names.map((n) => `the price of one ${n}`), unknownLabels: names.map((n) => `price of one ${n}`), unknownUnit: cash.unit, stepUnit: cash.major, form: "money", noun: "price",
    stated: [...a, ...b, ...(extra ? [day] : [])],
    equations: mixtureEquations(rows),
    story: [
      para`${c.local.Name}, ${c.local.role}, is going through the ${key("takings")} ${w.at}. Three ${set.word}s were paid for, but the price list has gone missing.`,
      para`${sentencesFrom([0, 1, 2].map(order))}`,
      para`${extra ? ["The takings for the whole day came to ", given(day, cashText(day)), ". "] : ""}Every ${set.word} was charged at the same three prices.`,
    ],
    question: (k) => para`What does one ${asked(names[k])} cost?`,
    prop: { kind: "receipt", label: `three ${set.word}s` },
    caption: `Three ${set.word}s and no price list`,
    keyWords: ["takings", "price"],
    rhsText: rhs.map((v) => String(v)),
    gridText: matrix.map((r) => r.map(String)),
  };
}

/* ---------- Currents in a two-battery network ---------- */

const halfSteps = (rng: Rng, lo: number, hi: number) => between(rng, lo * 2, hi * 2) / 2;

function circuitSetup(ctx: MakeContext, c: Cast, w: World, extra: boolean): Setup {
  const r1 = between(ctx.rng, 1, 6);
  const r2 = between(ctx.rng, 1, 6);
  const r3 = between(ctx.rng, 1, 6);
  const i1 = halfSteps(ctx.rng, 0.5, 3);
  const i3 = halfSteps(ctx.rng, 0.5, 3);
  const i2 = i1 + i3;
  const e1 = (r1 + r2) * i1 + r2 * i3;
  const e2 = r2 * i1 + (r2 + r3) * i3;
  const volts1 = quantity("e1", "voltage of the first battery", e1, "V");
  const volts2 = quantity("e2", "voltage of the second battery", e2, "V");
  const res1 = quantity("r1", "resistance in the first branch", r1, "ohm");
  const res2 = quantity("r2", "resistance of the middle branch", r2, "ohm");
  const res3 = quantity("r3", "resistance in the third branch", r3, "ohm");
  const on = quantity("on", "time the circuit has been switched on", ctx.rng.pick([5, 10, 20, 30]), "min", "distractor");
  const matrix = [[1, -1, 1], [r1, r2, 0], [0, r2, r3]];
  const rhs = [0, e1, e2];
  return {
    matrix, rhs, solution: [i1, i2, i3], valueScale: 1,
    columns: ["I₁", "I₂", "I₃"],
    describe: ["the current in the first branch", "the current in the middle branch", "the current in the third branch"],
    unknownLabels: ["current in the first branch", "current in the middle branch", "current in the third branch"],
    unknownUnit: "A", stepUnit: "A", form: "decimal", noun: "current",
    stated: [volts1, res1, res2, volts2, res3, ...(extra ? [on] : [])],
    equations: [
      equation("at the top junction the currents in the outer branches add up to the current in the middle one: I₁ + I₃ = I₂", ["x1", "x2", "x3"], (v) => v.x1 + v.x3 - v.x2),
      equation("round the first loop the battery's voltage is used up: E₁ = R₁I₁ + R₂I₂", ["e1", "r1", "r2", "x1", "x2"], (v) => v.e1 - v.r1 * v.x1 - v.r2 * v.x2),
      equation("round the second loop: E₂ = R₃I₃ + R₂I₂", ["e2", "r3", "r2", "x3", "x2"], (v) => v.e2 - v.r3 * v.x3 - v.r2 * v.x2),
    ],
    story: [
      para`${c.friend.Name} wires up a ${key("circuit")} ${w.at} with two batteries and three resistors. Three branches join the same two junctions. The first has a battery of ${given(volts1)} and a ${given(res1)} resistor in series, the middle one is a single ${given(res2)} resistor, and the third has a battery of ${given(volts2)} and a ${given(res3)} resistor in series.`,
      para`Call the currents in the three branches I₁, I₂ and I₃: I₁ and I₃ are the currents that the batteries push up the outer branches towards the junction at the top, and I₂ is the current the middle resistor carries back down to the bottom.${extra ? [" The circuit has been switched on for ", given(on), "."] : ""}`,
    ],
    question: (k) => para`What is ${asked(["the current in the first branch", "the current through the middle resistor", "the current in the third branch"][k])}?`,
    prop: { kind: "battery-circuit", label: "two batteries, three branches" },
    caption: "Two batteries sharing one resistor",
    keyWords: ["circuit", "resistor"],
    rhsText: rhs.map(written),
    gridText: matrix.map((r) => r.map(written)),
    derive: `The three facts come from the circuit. At the top junction, what flows up the two outer branches flows down the middle one: I₁ − I₂ + I₃ = 0. Round the left loop the first battery's ${written(e1)} V is used up in its ${r1} Ω resistor and the middle one: ${r1}I₁ + ${r2}I₂ = ${written(e1)}. Round the right loop: ${r2}I₂ + ${r3}I₃ = ${written(e2)}.`,
  };
}

/* ---------- Flows round a ring road ---------- */

function ringSetup(ctx: MakeContext, c: Cast, w: World, extra: boolean): Setup {
  const rng = ctx.rng;
  for (let tries = 0; tries < 200; tries++) {
    const x = 10 * between(rng, 25, 70);
    const j1 = 10 * between(rng, 3, 18);
    const l1 = 10 * between(rng, 3, 18);
    const j2 = 10 * between(rng, 3, 18);
    const l2 = 10 * between(rng, 3, 18);
    const y = x + j1 - l1;
    const z = y + j2 - l2;
    if (y < 150 || z < 150 || y > 900 || z > 900) continue;
    const total = x + y + z;
    const q = (id: string, label: string, value: number) => quantity(id, label, value, "perh");
    const join1 = q("j1", "cars joining at Q", j1);
    const leave1 = q("l1", "cars leaving at Q", l1);
    const join2 = q("j2", "cars joining at R", j2);
    const leave2 = q("l2", "cars leaving at R", l2);
    const all = q("total", "total of the three counter readings", total);
    const length = quantity("length", "length of the ring road", ctx.rng.pick([1.8, 2.4, 3.2, 4.5]), "km", "distractor");
    const matrix = [[-1, 1, 0], [0, -1, 1], [1, 1, 1]];
    const rhs = [j1 - l1, j2 - l2, total];
    const stretches = ["P to Q", "Q to R", "R to P"];
    return {
      matrix, rhs, solution: [x, y, z], valueScale: 1,
      columns: ["x", "y", "z"],
      describe: stretches.map((s) => `the flow from ${s}`),
      unknownLabels: stretches.map((s) => `cars an hour from ${s}`),
      unknownUnit: "perh", stepUnit: "perh", form: "decimal", noun: "flow",
      stated: [join1, leave1, join2, leave2, all, ...(extra ? [length] : [])],
      equations: [
        equation("cars arriving at Q plus those joining there, minus those leaving, carry on to R: y = x + joining − leaving", ["x1", "x2", "j1", "l1"], (v) => v.x2 - v.x1 - v.j1 + v.l1),
        equation("the same at R: z = y + joining − leaving", ["x2", "x3", "j2", "l2"], (v) => v.x3 - v.x2 - v.j2 + v.l2),
        equation("the three counters add up to the total: x + y + z", ["x1", "x2", "x3", "total"], (v) => v.x1 + v.x2 + v.x3 - v.total),
      ],
      story: [
        para`Traffic ${w.at} runs one way round a ring road with three ${key("junctions")}, P, Q and R, in that order. The counters on the stretches P to Q, Q to R and R to P are faulty, so only their combined reading was kept: ${given(all, `${shown(total)} cars an hour`)}.`,
        para`At Q, ${given(join1, `${j1} cars an hour`)} join the road and ${given(leave1, `${l1}`)} leave it. At R, ${given(join2, `${j2}`)} join and ${given(leave2, `${l2}`)} leave.${extra ? [" The road is ", given(length), " long all the way round."] : ""}`,
      ],
      question: (k) => para`How many cars an hour use ${asked(`the stretch from ${stretches[k]}`)}?`,
      prop: { kind: "traffic-junction", label: "three junctions on a ring road" },
      caption: "Cars circling a ring road, one way",
      keyWords: ["junctions", "ring road"],
      rhsText: rhs.map(written),
      gridText: matrix.map((r) => r.map(written)),
      derive: `The three facts come from the road. Let x, y and z be the flows from P to Q, Q to R and R to P. At Q the cars arriving, x, plus those joining, less those leaving, carry on as y, so −x + y = ${written(j1 - l1)}. At R in the same way, −y + z = ${written(j2 - l2)}. The three counters together read x + y + z = ${written(total)}.`,
    };
  }
  throw new Error("no ring road draw");
}

/* ---------- Cramer's rule, written out ---------- */

const GRID_SHOW = "D = a(ei − fh) − b(di − fg) + c(dh − eg)";

function stepsFor(setup: Setup, k: number): { steps: Step[]; det: number; detK: number; slipped: number } {
  const { matrix, rhs, columns } = setup;
  const det = det3(matrix);
  const replaced = withColumn(matrix, k, rhs);
  const detK = det3(replaced);
  const value = detK / det;
  const column = columns[k];
  const diagonal = `${lit(matrix[0][0])} × ${lit(matrix[1][1])} × ${lit(matrix[2][2])}`;
  const otherColumn = (k + 1) % 3;
  const wrongColumn = withColumn(matrix, otherColumn, rhs);

  const first = withWrong(
    {
      say: `${setup.derive ? `${setup.derive} ` : ""}Set the coefficients out as a grid, one row for each fact and one column for each unknown, and find the determinant D by expanding along the first row. Name the entries a, b, c along the top row, d, e, f along the middle row and g, h, i along the bottom row.`,
      show: GRID_SHOW,
      work: expansion(matrix),
      value: det,
      unit: "none",
      finds: "det",
    },
    differentWrongs(det, [
      { work: expansion(matrix, true), why: "That adds the middle term. The signs along the first row go plus, minus, plus." },
      { work: diagonal, why: "That multiplies down the main diagonal only, which is not the determinant of a 3 × 3 grid." },
    ]),
  );
  const second = withWrong(
    {
      say: `Replace the column that belongs to ${setup.describe[k]} with the right-hand sides and find that determinant the same way.`,
      show: `D_${column} is D with column ${k + 1} replaced by the right-hand sides`,
      work: expansion(replaced),
      value: detK,
      unit: "none",
      finds: "detk",
    },
    differentWrongs(detK, [
      { work: expansion(matrix), why: "That is D again. The column of the unknown you want has to be replaced by the right-hand sides." },
      { work: expansion(wrongColumn), why: `That replaces column ${otherColumn + 1}, which belongs to a different unknown.` },
    ]),
  );
  const third = withWrong(
    {
      say: `By Cramer's rule, ${setup.describe[k]} is the replaced determinant divided by D.`,
      show: `${column} = D_${column} ÷ D`,
      work: `${lit(detK)} ÷ ${lit(det)}`,
      value,
      unit: setup.stepUnit,
      finds: `x${k + 1}`,
    },
    differentWrongs(value, [
      { work: `${lit(det)} ÷ ${lit(detK)}`, why: "That divides the wrong way round: the replaced determinant goes on top." },
      { work: `${lit(detK)}`, why: "That stops before dividing by D." },
    ]),
  );
  return { steps: [first, second, third], det, detK, slipped: slippedDeterminant(matrix) };
}

function gridDiagram(setup: Setup, k: number): Diagram {
  return { kind: "matrix", rows: setup.gridText, unknowns: setup.columns, rhs: setup.rhsText, asked: { label: `${setup.columns[k]} = ?`, ref: `x${k + 1}` } };
}

function draftFor(setup: Setup, k: number): Draft | null {
  const { steps, det, detK, slipped } = stepsFor(setup, k);
  const scale = setup.valueScale;
  const answerValue = (detK / det) * scale;
  const detQuantity = quantity("det", "determinant of the coefficients", det, "none", "between", true);
  const detKQuantity = quantity("detk", `determinant with the column of ${setup.columns[k]} replaced`, detK, "none", "between", true);
  const unknowns = setup.solution.map((v, j) => quantity(`x${j + 1}`, setup.unknownLabels[j], v * scale, setup.unknownUnit, j === k ? "asked" : "between"));
  const target = unknowns[k];
  if (carriesStale(steps)) return null;

  const others: Mistake[] = [0, 1, 2]
    .filter((j) => j !== k)
    .map((j) => mistake(setup.solution[j] * scale, `That is ${setup.describe[j]}, not ${setup.describe[k]}. Replace the column of the unknown you are asked for.`, 1));
  const slips: Mistake[] = [
    ...others,
    mistake(detK * scale, `That is the replaced determinant on its own. The ${setup.noun} is that divided by D.`, 2),
    mistake((det / detK) * scale, "That divides D by the replaced determinant. The replaced determinant goes on top.", 2),
    mistake((detK / slipped) * scale, "That adds the middle term when finding D. The signs along the first row go plus, minus, plus.", 0),
  ];
  const mistakes = distinctSlips(answerValue, slips, setup.form === "money" ? 0 : undefined);

  return {
    story: setup.story,
    question: setup.question(k),
    quantities: [...setup.stated, detQuantity, detKQuantity, ...unknowns],
    asked: target,
    equations: setup.equations,
    relations: relations(
      "Set out the coefficients, then divide the determinant with the unknown's column replaced by the determinant of the coefficients",
      ["Add the three facts together and divide by three", "Adding the equations mixes all three unknowns together and tells you nothing about one of them."],
      ["Solve one of the three facts on its own for the unknown", "Every fact contains all three unknowns, so none of them can be solved alone."],
      ["Divide each right-hand side by its coefficient", "That treats every fact as if it had a single unknown in it."],
    ),
    steps,
    idea: "Three facts about three unknowns have exactly one answer when the determinant of the coefficients is not zero, and Cramer's rule gives each unknown as one determinant divided by another.",
    hints: [
      "Write the coefficients in a grid: one row for each fact, one column for each unknown.",
      "Find the determinant of the grid by expanding along its first row, with the signs plus, minus, plus.",
      "Replace the column of the unknown you want with the right-hand sides, find that determinant too, and divide it by the first.",
    ],
    mistakes,
    keyWords: setup.keyWords,
    answer: { ...numberAnswer(target.value, setup.unknownUnit), form: setup.form, ...(setup.form === "money" ? { tolerance: { kind: "exact" as const } } : {}) },
    scene: { groups: [], props: [setup.prop], caption: setup.caption, people: [] },
    diagram: gridDiagram(setup, k),
  };
}

const SETUPS: Record<string, (ctx: MakeContext, c: Cast, w: World, extra: boolean) => Setup> = {
  feeds: feedsSetup,
  solutions: solutionsSetup,
  production: productionSetup,
  orders: ordersSetup,
  circuit: circuitSetup,
  ring: ringSetup,
};

function threeUnknowns(ctx: MakeContext, frame: string): Draft {
  return firstGood(60, () => {
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const setup = SETUPS[frame](ctx, c, w, ctx.rng.float() < 0.8);
    const draft = draftFor(setup, ctx.rng.int(0, 2));
    return draft && { ...draft, scene: { ...draft.scene, people: c.people } };
  });
}

export const THREE_UNKNOWNS: Generator = {
  id: "university.linear-algebra.three-unknowns",
  level: "university",
  topic: TOPIC,
  title: "Three unknowns",
  frames: ["feeds", "solutions", "production", "orders", "circuit", "ring"],
  frameWorlds: {
    feeds: ["farm", "rainforest", "circus"],
    solutions: ["laboratory", "school", "hospital"],
    production: PRODUCTION_WORLDS,
    orders: ORDER_WORLDS,
    circuit: ["laboratory", "school", "garage", "space-station", "construction"],
    ring: ["harbour", "football", "market", "school", "construction", "garage"],
  },
  make: threeUnknowns,
};
