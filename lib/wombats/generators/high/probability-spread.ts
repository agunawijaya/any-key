import { asked, castFor, equation, given, key, mistake, nounFor, para, quantity, relations, step, type Cast } from "../../author";
import { shown } from "../../numbers";
import type { Diagram, Draft, Generator, MakeContext, Quantity, Run, Step } from "../../types";
import { worldOf, type World } from "../../worlds";
import { forReader } from "../../tidy";
import { mistakesFor, num, numberAnswer, onGrid } from "./mechanics-kit";
import { expandTable, listRuns, medianOfSorted, ordinal, populationVariance, props, quartilesOf, sum, drawUntil } from "./probability-kit";

/*
 * How spread out a set of numbers is, and where its middle lies: goals per
 * match and marks in a quiz as frequency tables, eggs per nest and the
 * masses of pumpkins as plain lists. The standard deviation here is always
 * that of the whole set (divided by the number of values), and the stories
 * say so; quartiles are the medians of the lower and upper halves, as the
 * stories say too.
 */

const TOPIC = "probability-statistics";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

const finish = (parts: Parts): Draft => ({ ...parts, answer: numberAnswer(parts.asked) });

/** Two printed numbers so close that a worked step could be read as reusing one for the other (a variance of 2.08 beside a mean of 2.09). */
const nearlyTheSame = (a: number, b: number) => forReader(a) !== forReader(b) && Math.abs(forReader(a) - forReader(b)) <= 0.006 * Math.abs(forReader(a));

const WHOLE_SET = "Treat these as the whole set, so divide by how many there are, not by one fewer.";

const QUARTILES_BY_HALVES = "Split the values, in order, into a lower half and an upper half; the quartiles are the medians of the two halves.";

/** The names a value's quantities get, so the oracle and the equations can find them again. */
const valueIds = (n: number) => Array.from({ length: n }, (_, i) => `v${i}`);
const countIds = (n: number) => Array.from({ length: n }, (_, i) => `f${i}`);

/** The numbers in a quantity list, read back from a solver's values. */
const readAll = (v: Record<string, number>, ids: string[]) => ids.map((id) => v[id]);

/* ---------- Frequency tables ---------- */

type Row = { value: number; count: number };

const tableQuantities = (rows: Row[], valueLabel: (value: number) => string, countLabel: (value: number) => string): Quantity[] => [
  ...rows.map((r, i) => quantity(`v${i}`, valueLabel(r.value), r.value, "none")),
  ...rows.map((r, i) => quantity(`f${i}`, countLabel(r.value), r.count, "item")),
];

/** One run per table row, each number marked so the walk can light it: "0 goals in 3 matches", "3 people scored 0 marks". */
const tableRuns = (rows: Row[], quantities: Quantity[], valueText: (value: number) => string, countText: (count: number) => string, item: (value: Run, count: Run) => Run[]): Run[] =>
  listRuns(rows.map((r, i) => item(given(quantities[i], valueText(r.value)), given(quantities[rows.length + i], countText(r.count)))));

type ChartLine = Extract<Diagram, { kind: "chart" }>["line"];

const tableChart = (rows: Row[], x: string, y: string, line?: ChartLine): Diagram => ({ kind: "chart", x, y, bars: rows.map((r) => ({ label: String(r.value), value: r.count })), ...(line ? { line } : {}) });

type MeanAsk = "mean" | "sd";

/** Goals in a match: the mean, or the standard deviation, from a table of how many matches had each number of goals. */
function goalsPerMatch({ ctx, c, w }: Kit): Draft {
  const ask: MeanAsk = ctx.rng.pick(["mean", "sd"] as const);
  const counts = drawUntil(
    () => Array.from({ length: 5 }, () => ctx.rng.int(1, 8)),
    (candidate) => {
      const matchCount = sum(candidate);
      const spreadOf = expandTable([0, 1, 2, 3, 4], candidate);
      const average = sum(spreadOf) / matchCount;
      return matchCount >= 14 && matchCount <= 32 && !nearlyTheSame(average, populationVariance(spreadOf));
    },
  );
  const rows = counts.map((count, value) => ({ value, count }));
  const table = tableQuantities(rows, (v) => `matches with ${v} goals: goals`, (v) => `matches with ${v} goals`);
  const season = quantity("season", "length of the season", ctx.rng.int(36, 52), "week", "distractor");
  const matches = sum(counts);
  const goals = sum(rows.map((r) => r.value * r.count));
  const mean = goals / matches;
  const variance = populationVariance(expandTable(rows.map((r) => r.value), counts));
  const ids = [...valueIds(5), ...countIds(5)];
  const totalWork = rows.map((r) => `${r.value} × ${r.count}`).join(" + ");
  const meanShown = num(mean);
  const varianceFromShown = sum(rows.map((r) => r.count * (r.value - forReader(mean)) ** 2)) / matches;

  const n = quantity("n", "matches in the season", matches, "item", "between");
  const total = quantity("total", "goals in the season", goals, "none", "between");
  const meanQ = quantity("mean", "mean goals per match", mean, "none", ask === "mean" ? "asked" : "between");
  const varQ = quantity("variance", "variance of the goals", variance, "none", "between");
  const sdQ = quantity("sd", "standard deviation of the goals", Math.sqrt(variance), "none", "asked");

  const sumOf = (v: Record<string, number>, f: (value: number, count: number) => number) => sum(Array.from({ length: 5 }, (_, i) => f(v[`v${i}`], v[`f${i}`])));
  const matchesOf = (v: Record<string, number>) => sumOf(v, (_, count) => count);

  const nStep: Step = { ...step(`Add up the matches in the table: ${counts.join(" + ")}.`, counts.join(" + "), matches, "item", "n"), wrong: [[`${rows.length}`, "That counts the rows of the table. Each row stands for several matches."]] };
  const totalStep: Step = {
    ...step("Each number of goals counts as many times as there were matches with it, so multiply each by its matches and add.", totalWork, goals, "none", "total"),
    wrong: [[rows.map((r) => `${r.value} + ${r.count}`).join(" + "), "A row of the table says how many matches had that many goals: multiply them, don't add."]],
  };
  const meanOfTotals: Step = { ...step("The mean is the total goals shared out over the matches.", `${goals} ÷ ${matches}`, mean, "none", "mean"), wrong: [[`${goals} ÷ ${rows.length}`, "Divide by the number of matches, not the number of rows in the table."]] };
  const meanInline: Step = {
    ...step(`The mean is the total goals (${goals}) shared out over the ${matches} matches.`, `(${totalWork}) ÷ ${matches}`, mean, "none", "mean"),
    wrong: [[`(${rows.map((r) => r.value).join(" + ")}) ÷ ${rows.length}`, "That treats every number of goals as equally common. Weigh each by its number of matches."]],
  };
  const varStep: Step = {
    ...step(`The variance is the average squared distance from the mean ${meanShown}, with each distance counted once per match.`, `(${rows.map((r) => `${r.count} × (${r.value} − ${meanShown})^2`).join(" + ")}) ÷ ${matches}`, varianceFromShown, "none", "variance"),
    show: "variance = Σ (matches × (goals − mean)²) ÷ number of matches",
    wrong: [[`(${rows.map((r) => `${r.count} × (${r.value} − ${meanShown})`).join(" + ")}) ÷ ${matches}`, "The distances must be squared, otherwise the gaps below the mean cancel the gaps above it."]],
  };
  const sdStep: Step = { ...step("The standard deviation is the square root of the variance, which puts it back in goals.", `√${num(varianceFromShown)}`, Math.sqrt(varianceFromShown), "none", "sd"), wrong: [[`${num(varianceFromShown)}`, "That is the variance, in goals squared. Take the square root."]] };

  const mean_case: Pick<Parts, "quantities" | "equations" | "relations" | "steps" | "mistakes" | "hints" | "idea" | "question"> = {
    quantities: [...table, season, n, total, meanQ],
    equations: [
      equation("matches = the matches in each row added", ["n", ...countIds(5)], (v) => v.n - matchesOf(v)),
      equation("goals = Σ goals × matches", ["total", ...ids], (v) => v.total - sumOf(v, (value, count) => value * count)),
      equation("mean = goals ÷ matches", ["mean", "total", "n"], (v) => v.mean * v.n - v.total),
    ],
    relations: relations("mean = (Σ goals × matches) ÷ (Σ matches)", ["mean = (the goal values added) ÷ (the number of rows)", "That treats every number of goals as equally common."], ["mean = (Σ goals × matches) ÷ (number of rows)", "Divide by the number of matches, which is the sum of the matches column."]),
    steps: [nStep, totalStep, meanOfTotals],
    mistakes: mistakesFor(mean, [
      mistake(sum(rows.map((r) => r.value)) / rows.length, "That treats every number of goals as equally common. Each is weighed by the matches that had it.", 1),
      mistake(goals / rows.length, "That divides by the number of rows in the table instead of the number of matches.", 2),
      mistake(goals, "That is the total number of goals. The mean shares it out over the matches.", 1),
    ]),
    hints: ["Each row of the table stands for several matches. How many goals did each row score altogether?", "Add up the goals, then add up the matches.", "The mean is the total goals divided by the number of matches."],
    idea: "A mean from a frequency table adds each value as many times as it occurs, then divides by how many values there are.",
    question: para`What is the ${asked("mean number of goals")} per match?`,
  };

  const sd_case: typeof mean_case = {
    quantities: [...table, season, meanQ, varQ, sdQ],
    equations: [
      equation("mean = (Σ goals × matches) ÷ (Σ matches)", ["mean", ...ids], (v) => v.mean * matchesOf(v) - sumOf(v, (value, count) => value * count)),
      equation("variance = Σ matches × (goals − mean)² ÷ matches", ["variance", "mean", ...ids], (v) => v.variance * matchesOf(v) - sumOf(v, (value, count) => count * (value - v.mean) ** 2)),
      equation("standard deviation² = variance", ["sd", "variance"], (v) => v.sd * v.sd - v.variance),
    ],
    relations: relations("standard deviation = √(average of (value − mean)²)", ["standard deviation = average of (value − mean)", "Gaps below the mean cancel gaps above it, so square them first."], ["standard deviation = average of (value − mean)²", "That is the variance. The standard deviation is its square root."]),
    steps: [meanInline, varStep, sdStep],
    mistakes: mistakesFor(Math.sqrt(variance), [
      mistake(variance, "That is the variance, in goals squared. Take its square root for the standard deviation.", 2),
      mistake(Math.sqrt((variance * matches) / (matches - 1)), "That divides by one fewer than the number of matches. The set is the whole season, so divide by the number of matches.", 1),
      mistake(Math.sqrt(populationVariance(rows.map((r) => r.value))), "That ignores how many matches had each number of goals and treats the five values as equally common.", 1),
    ]),
    hints: ["Start with the mean, weighing each number of goals by its matches.", "How far is each number of goals from the mean? Square those distances and weigh them by the matches.", "Divide by the number of matches, then take the square root."],
    idea: "The standard deviation is the typical distance from the mean: square each distance, average them, then take the root.",
    question: para`What is the ${asked("standard deviation")} of the goals per match?`,
  };

  const picked = ask === "mean" ? mean_case : sd_case;
  return finish({
    story: [
      para`${c.friend.run} kept a ${key("tally")} of the goals scored by the home team ${w.at} over a season of ${given(season)}.`,
      para`The team scored ${tableRuns(rows, table, (v) => `${v} ${nounFor(v, "goal")}`, (count) => `${count} ${nounFor(count, "match", "matches")}`, (value, count) => [value, " in ", count])}.${ask === "sd" ? ` ${WHOLE_SET}` : ""}`,
    ],
    asked: ask === "mean" ? meanQ : sdQ,
    ...picked,
    keyWords: ["tally", "goals"],
    scene: { groups: [], props: props("scoreboard"), caption: `${matches} matches, goals counted`, people: c.people },
    diagram: tableChart(rows, "goals in a match", "matches"),
  });
}

type QuizAsk = "iqr" | "median";

/** Marks in a short quiz: the interquartile range or the median from a table, by counting up the table to the right place. */
function quizMarks({ ctx, c, w }: Kit): Draft {
  const ask: QuizAsk = ctx.rng.pick(["iqr", "median"] as const);
  const lowest = ctx.rng.pick([0, 1]);
  const rowCount = 6 - lowest;
  const counts = drawUntil(
    () => {
      const drawn = Array.from({ length: rowCount }, () => ctx.rng.int(1, 8));
      // The halves must hold an even number of marks each, so pad one row until the people number a multiple of four.
      drawn[ctx.rng.int(0, rowCount - 1)] += (4 - (sum(drawn) % 4)) % 4;
      return drawn;
    },
    (candidate) => sum(candidate) >= 16 && sum(candidate) <= 36 && quartilesOf(expandTable(candidate.map((_, i) => lowest + i), candidate)).q3 > quartilesOf(expandTable(candidate.map((_, i) => lowest + i), candidate)).q1,
  );
  const rows = counts.map((count, i) => ({ value: lowest + i, count }));
  const table = tableQuantities(rows, (v) => `people scoring ${v} marks: marks`, (v) => `people scoring ${v} marks`);
  const duration = quantity("duration", "length of the quiz", onGrid(ctx.rng, 10, 30, 5), "min", "distractor");
  const people = sum(counts);
  const ordered = expandTable(rows.map((r) => r.value), counts);
  const { q1, q3 } = quartilesOf(ordered);
  const median = medianOfSorted(ordered);
  const ids = [...valueIds(rowCount), ...countIds(rowCount)];
  const at = (position: number) => ordered[position - 1];

  const listOf = (v: Record<string, number>) => {
    const values = readAll(v, valueIds(rowCount));
    return expandTable(values, readAll(v, countIds(rowCount)));
  };
  const quartileOf = (v: Record<string, number>, which: "q1" | "q3") => quartilesOf(listOf(v))[which];

  // A quarter of the people may have scored nothing, so the quartiles and the median may be zero.
  const q1Q = quantity("q1", "lower quartile", q1, "none", "between", true);
  const q3Q = quantity("q3", "upper quartile", q3, "none", "between", true);
  const iqrQ = quantity("iqr", "interquartile range", q3 - q1, "none", "asked");
  const medianQ = quantity("median", "median mark", median, "none", "asked", true);

  const quarter = people / 4;
  const quartileStep = (finds: "q1" | "q3", position: number): Step => {
    const lower = finds === "q1";
    const [a, b] = [at(position), at(position + 1)];
    const half = lower ? "lower" : "upper";
    return {
      ...step(
        `There are ${people} people, so the ${half} half is ${people / 2} marks. Counting up the table, the ${ordinal(position)} and ${ordinal(position + 1)} marks are ${a} and ${b}, and they are the middle pair of the ${half} half: the ${lower ? "lower" : "upper"} quartile is their mean.`,
        `(${a} + ${b}) ÷ 2`,
        (a + b) / 2,
        "none",
        finds,
      ),
      wrong: [[`${a} + ${b}`, "The median of a pair is the mean of the two, so divide by 2."]],
    };
  };
  const iqrCase: Pick<Parts, "quantities" | "equations" | "relations" | "steps" | "mistakes" | "hints" | "idea" | "question"> = {
    quantities: [...table, duration, q1Q, q3Q, iqrQ],
    equations: [
      equation("lower quartile = median of the lower half", ["q1", ...ids], (v) => v.q1 - quartileOf(v, "q1")),
      equation("upper quartile = median of the upper half", ["q3", ...ids], (v) => v.q3 - quartileOf(v, "q3")),
      equation("interquartile range = upper quartile − lower quartile", ["iqr", "q3", "q1"], (v) => v.iqr - (v.q3 - v.q1)),
    ],
    relations: relations("interquartile range = upper quartile − lower quartile", ["interquartile range = largest mark − smallest mark", "That is the range. The interquartile range uses the quartiles, which leave out the extremes."], ["interquartile range = upper quartile + lower quartile", "Take the lower quartile away: it is the width of the middle half."]),
    steps: [quartileStep("q1", quarter), quartileStep("q3", 3 * quarter), { ...step("The interquartile range is the width of the middle half: upper quartile less lower quartile.", `${num(q3)} − ${num(q1)}`, q3 - q1, "none", "iqr"), wrong: [[`${num(q3)} + ${num(q1)}`, "Take the lower quartile away; the range is a difference."]] }],
    mistakes: mistakesFor(q3 - q1, [
      mistake(ordered[ordered.length - 1] - ordered[0], "That is the range, largest less smallest. The interquartile range uses the quartiles.", 2),
      mistake(q3 + q1, "The range is a difference: take the lower quartile away from the upper one.", 2),
      mistake(q3 - median, "That is only the top half of the middle half, from the median to the upper quartile.", 2),
    ]),
    hints: ["Put the marks in order in your head: the table already does it, lowest mark first.", `Half the people are in the lower half. Which two marks are in the middle of that half?`, "Do the same for the upper half, then take the lower quartile from the upper."],
    idea: "The interquartile range is the spread of the middle half of the values: the upper quartile less the lower quartile.",
    question: para`What is the ${asked("interquartile range")} of the marks?`,
  };
  const middle = people / 2;
  const medianCase: typeof iqrCase = {
    quantities: [...table, duration, medianQ],
    equations: [equation("median = middle of the ordered marks", ["median", ...ids], (v) => v.median - medianOfSorted(listOf(v)))],
    relations: relations("median = the middle mark when they are in order", ["median = the middle row of the table", "A row is not a mark. Count the people, not the rows."], ["median = the mean of all the marks", "That is the mean. The median is the middle value."]),
    steps: [
      {
        ...step(`There are ${people} people, an even number, so the median is halfway between the ${ordinal(middle)} and ${ordinal(middle + 1)} marks. Counting up the table, those are ${at(middle)} and ${at(middle + 1)}.`, `(${at(middle)} + ${at(middle + 1)}) ÷ 2`, median, "none", "median"),
        wrong: [[`${at(middle)} + ${at(middle + 1)}`, "Halfway between two marks is their mean, so divide by 2."]],
      },
    ],
    mistakes: mistakesFor(median, [
      mistake(sum(rows.map((r) => r.value * r.count)) / people, "That is the mean. The median is the middle mark when they are in order.", 0),
      mistake(medianOfSorted(rows.map((r) => r.value)), "That takes the middle row of the table. The median is the middle person, so count the people.", 0),
    ]),
    hints: ["Counting up the table from the lowest mark finds the ordered marks.", "With an even number of people, the median is halfway between the two in the middle.", "Which marks are the middle two?"],
    idea: "The median is the middle value of an ordered list: count up the table until you reach the middle person.",
    question: para`What is the ${asked("median")} mark?`,
  };
  const picked = ask === "iqr" ? iqrCase : medianCase;
  return finish({
    story: [
      para`Everyone ${w.at} took a short quiz that lasted ${given(duration)} and was marked out of 5. ${c.friend.run} worked out how many people got each mark.`,
      para`The results: ${tableRuns(rows, table, (v) => `${v} ${nounFor(v, "mark")}`, (count) => `${count} ${nounFor(count, "person", "people")}`, (value, count) => [count, " scored ", value])}.`,
    ],
    asked: ask === "iqr" ? iqrQ : medianQ,
    ...picked,
    keyWords: ["quiz", "marks"],
    scene: { groups: [], props: props("bar-chart"), caption: `${people} quiz marks in a table`, people: c.people },
    diagram: tableChart(rows, "marks", "people"),
  });
}

/* ---------- Plain lists ---------- */

const listQuantities = (values: number[], label: (i: number) => string, unit: Quantity["unit"]): Quantity[] => values.map((v, i) => quantity(`x${i}`, label(i), v, unit));

const listIds = (n: number) => Array.from({ length: n }, (_, i) => `x${i}`);

const listChart = (values: number[], x: string, y: string, shownText: (v: number) => string, line?: ChartLine): Diagram => ({
  kind: "chart",
  x,
  y,
  bars: values.map((v, i) => ({ label: String(i + 1), value: v, shown: shownText(v) })),
  ...(line ? { line } : {}),
});

type NestAsk = "iqr" | "range";

/** Eggs in each nest of a survey: the interquartile range or the range of the counts. */
function eggsPerNest({ ctx, c, w }: Kit): Draft {
  const ask: NestAsk = ctx.rng.pick(["iqr", "range"] as const);
  // Eight or twelve nests keep each half an even size, so every quartile is the mean of a middle pair.
  const nests = ctx.rng.pick([8, 12]);
  const counts = drawUntil(
    () => {
      const base = ctx.rng.int(2, 5);
      return Array.from({ length: nests }, () => Math.max(1, base + ctx.rng.int(-2, 3)));
    },
    (candidate) => {
      const { q1, q3 } = quartilesOf(candidate);
      return q3 > q1 && Math.max(...candidate) - Math.min(...candidate) >= 3;
    },
  );
  const eggs = listQuantities(counts, (i) => `eggs in nest ${i + 1}`, "none");
  const eggMass = quantity("eggMass", "mass of one egg", onGrid(ctx.rng, 40, 70, 5), "g", "distractor");
  const ids = listIds(nests);
  const ordered = [...counts].sort((a, b) => a - b);
  const half = nests / 2;
  const lower = ordered.slice(0, half);
  const upper = ordered.slice(half);
  const { q1, q3 } = quartilesOf(counts);
  const largest = ordered[nests - 1];
  const smallest = ordered[0];

  const q1Q = quantity("q1", "lower quartile", q1, "none", "between");
  const q3Q = quantity("q3", "upper quartile", q3, "none", "between");
  const iqrQ = quantity("iqr", "interquartile range", q3 - q1, "none", "asked");
  const rangeQ = quantity("range", "range of the counts", largest - smallest, "none", "asked");

  const quartileStep = (finds: "q1" | "q3"): Step => {
    const lowerHalf = finds === "q1";
    const part = lowerHalf ? lower : upper;
    const [a, b] = [part[half / 2 - 1], part[half / 2]];
    return {
      ...step(`In order the counts are ${ordered.join(", ")}. The ${lowerHalf ? "lower" : "upper"} half is ${part.join(", ")}, and its middle pair are ${a} and ${b}, so the ${lowerHalf ? "lower" : "upper"} quartile is their mean.`, `(${a} + ${b}) ÷ 2`, (a + b) / 2, "none", finds),
      wrong: [[`${a} + ${b}`, "The median of a pair is the mean of the two, so divide by 2."]],
    };
  };
  const readOrdered = (v: Record<string, number>) => readAll(v, ids);

  const iqrCase: Pick<Parts, "quantities" | "equations" | "relations" | "steps" | "mistakes" | "hints" | "idea" | "question"> = {
    quantities: [...eggs, eggMass, q1Q, q3Q, iqrQ],
    equations: [
      equation("lower quartile = median of the lower half", ["q1", ...ids], (v) => v.q1 - quartilesOf(readOrdered(v)).q1),
      equation("upper quartile = median of the upper half", ["q3", ...ids], (v) => v.q3 - quartilesOf(readOrdered(v)).q3),
      equation("interquartile range = upper quartile − lower quartile", ["iqr", "q3", "q1"], (v) => v.iqr - (v.q3 - v.q1)),
    ],
    relations: relations("interquartile range = upper quartile − lower quartile", ["interquartile range = largest count − smallest count", "That is the range. The interquartile range uses the quartiles, which leave out the extremes."], ["interquartile range = upper quartile + lower quartile", "Take the lower quartile away: it is the width of the middle half."]),
    steps: [quartileStep("q1"), quartileStep("q3"), { ...step("The interquartile range is the width of the middle half: upper quartile less lower quartile.", `${num(q3)} − ${num(q1)}`, q3 - q1, "none", "iqr"), wrong: [[`${num(q3)} + ${num(q1)}`, "Take the lower quartile away; the range is a difference."]] }],
    mistakes: mistakesFor(q3 - q1, [
      mistake(largest - smallest, "That is the range, largest less smallest. The interquartile range uses the quartiles.", 2),
      mistake(q3 + q1, "The range is a difference: take the lower quartile away from the upper one.", 2),
      mistake(q3 - medianOfSorted(ordered), "That is only the top half of the middle half, from the median to the upper quartile.", 2),
    ]),
    hints: ["Put the counts in order, smallest first, and split them into two halves.", "Find the median of the lower half, then the median of the upper half.", "Take the lower quartile away from the upper quartile."],
    idea: "The interquartile range is the spread of the middle half of the values, so a single odd nest cannot stretch it.",
    question: para`What is the ${asked("interquartile range")} of the egg counts?`,
  };
  const rangeCase: typeof iqrCase = {
    quantities: [...eggs, eggMass, rangeQ],
    equations: [equation("range = largest − smallest", ["range", ...ids], (v) => v.range - (Math.max(...readOrdered(v)) - Math.min(...readOrdered(v))))],
    relations: relations("range = largest count − smallest count", ["range = largest count", "That is the biggest nest. The range is the gap from the smallest to the biggest."], ["range = upper quartile − lower quartile", "That is the interquartile range, which leaves out the extremes."]),
    steps: [{ ...step(`In order the counts are ${ordered.join(", ")}. The range is the gap from the smallest count to the largest.`, `${largest} − ${smallest}`, largest - smallest, "none", "range"), wrong: [[`${largest} + ${smallest}`, "The range is a gap, so take the smallest away from the largest."]] }],
    mistakes: mistakesFor(largest - smallest, [
      mistake(largest, "That is the largest count. The range is the gap from the smallest to the largest.", 0),
      mistake(q3 - q1, "That is the interquartile range, the spread of the middle half. The range uses the extremes.", 0),
      mistake(largest + smallest, "The range is a gap, so take the smallest away from the largest.", 0),
    ]),
    hints: ["Which nest had the most eggs, and which the fewest?", "The range is how far apart those two counts are.", "Take the smallest away from the largest."],
    idea: "The range is the distance from the smallest value to the largest: the simplest measure of spread.",
    question: para`What is the ${asked("range")} of the egg counts?`,
  };
  const picked = ask === "iqr" ? iqrCase : rangeCase;
  return finish({
    story: [
      para`A ${key("survey")} of ${nests} nests ${w.at} counted the eggs in each one, in the order the nests were visited. An egg weighs about ${given(eggMass)}.`,
      para`The counts were ${listRuns(eggs.map((q) => [given(q)]))}.${ask === "iqr" ? ` ${QUARTILES_BY_HALVES}` : ""}`,
    ],
    asked: ask === "iqr" ? iqrQ : rangeQ,
    ...picked,
    keyWords: ["survey", "counts"],
    scene: { groups: [], props: props("bar-chart"), caption: `${nests} nests, eggs counted`, people: c.people },
    diagram: listChart(counts, "nest", "eggs", (v) => String(v)),
  });
}

type CropAsk = "mean" | "sd";

const CROPS = [
  { one: "pumpkin", many: "pumpkins", low: 3.5, high: 11 },
  { one: "marrow", many: "marrows", low: 0.8, high: 3 },
  { one: "cabbage", many: "cabbages", low: 1, high: 2.8 },
  { one: "melon", many: "melons", low: 1.2, high: 4 },
];

/** The masses of vegetables weighed at a show: the mean, or the standard deviation worked from the gaps to it. */
function showWeights({ ctx, c, w }: Kit): Draft {
  const ask: CropAsk = ctx.rng.pick(["mean", "sd"] as const);
  const crop = ctx.rng.pick(CROPS);
  const count = ctx.rng.int(6, 9);
  const masses = drawUntil(
    () => Array.from({ length: count }, () => onGrid(ctx.rng, crop.low, crop.high, 0.1)),
    (candidate) => !nearlyTheSame(sum(candidate) / count, populationVariance(candidate)),
  );
  const weights = listQuantities(masses, (i) => `mass of ${crop.one} ${i + 1}`, "kg");
  const growing = quantity("growing", "time spent growing", ctx.rng.int(12, 24), "week", "distractor");
  const ids = listIds(count);
  const total = sum(masses);
  const mean = total / count;
  const variance = populationVariance(masses);
  const meanShown = forReader(mean);
  const varianceFromShown = sum(masses.map((x) => (x - meanShown) ** 2)) / count;
  const sumWork = masses.join(" + ");

  const totalQ = quantity("total", "total mass", total, "kg", "between");
  const meanQ = quantity("mean", "mean mass", mean, "kg", ask === "mean" ? "asked" : "between");
  const varQ = quantity("variance", "variance of the masses", variance, "none", "between");
  const sdQ = quantity("sd", "standard deviation of the masses", Math.sqrt(variance), "kg", "asked");

  const meanCase: Pick<Parts, "quantities" | "equations" | "relations" | "steps" | "mistakes" | "hints" | "idea" | "question"> = {
    quantities: [...weights, growing, totalQ, meanQ],
    equations: [equation("total = all the masses added", ["total", ...ids], (v) => v.total - sum(readAll(v, ids))), equation("mean = total ÷ how many", ["mean", "total"], (v) => v.mean * count - v.total)],
    relations: relations("mean = (total of the masses) ÷ (how many)", ["mean = (largest + smallest) ÷ 2", "That is the midpoint of the range, which ignores every mass in between."], ["mean = (total of the masses) ÷ (how many − 1)", "Share the total over every one weighed, not one fewer."]),
    steps: [
      { ...step(`Add the ${count} masses.`, sumWork, total, "kg", "total"), wrong: [[masses.slice(0, -1).join(" + "), "Every mass counts: add all of them."]] },
      { ...step(`Share the total (${num(total)} kg) equally between the ${count} ${crop.many}.`, `${num(total)} ÷ ${count}`, mean, "kg", "mean"), wrong: [[`${num(total)} ÷ ${count - 1}`, "Divide by how many were weighed, not one fewer."]] },
    ],
    mistakes: mistakesFor(mean, [
      mistake(total, "That is the total mass. The mean shares it out between the " + crop.many + ".", 1),
      mistake(total / (count - 1), "That divides by one fewer than the number weighed. The mean divides by how many there are.", 1),
      mistake(medianOfSorted([...masses].sort((a, b) => a - b)), "That is the median, the middle mass. The mean is the total shared equally.", 1),
    ]),
    hints: ["Add up every mass first.", "Then share that total equally between the number of " + crop.many + " weighed.", "The mean is the total divided by how many there are."],
    idea: "The mean is what each value would be if the total were shared out equally.",
    question: para`What is the ${asked("mean mass")} of a ${crop.one}?`,
  };
  const sdCase: typeof meanCase = {
    quantities: [...weights, growing, meanQ, varQ, sdQ],
    equations: [
      equation("mean = total ÷ how many", ["mean", ...ids], (v) => v.mean * count - sum(readAll(v, ids))),
      equation("variance = average of (mass − mean)²", ["variance", "mean", ...ids], (v) => v.variance * count - sum(readAll(v, ids).map((x) => (x - v.mean) ** 2))),
      equation("standard deviation² = variance", ["sd", "variance"], (v) => v.sd * v.sd - v.variance),
    ],
    relations: relations("standard deviation = √(average of (mass − mean)²)", ["standard deviation = average of (mass − mean)", "Gaps below the mean cancel the gaps above it, so square them first."], ["standard deviation = average of (mass − mean)²", "That is the variance. The standard deviation is its square root."]),
    steps: [
      { ...step(`Find the mean first: the ${count} masses added, shared out equally.`, `(${sumWork}) ÷ ${count}`, mean, "kg", "mean"), wrong: [[`(${sumWork}) ÷ ${count - 1}`, "The mean divides by how many were weighed, not one fewer."]] },
      {
        ...step(`Take each mass's gap to the mean ${shown(meanShown)}, square it, add the squares and share them over the ${count} ${crop.many}.`, `(${masses.map((x) => `(${x} − ${shown(meanShown)})^2`).join(" + ")}) ÷ ${count}`, varianceFromShown, "none", "variance"),
        show: "variance = Σ (mass − mean)² ÷ n",
        wrong: [[`(${masses.map((x) => `(${x} − ${shown(meanShown)})`).join(" + ")}) ÷ ${count}`, "The gaps must be squared, otherwise those below the mean cancel those above it."]],
      },
      { ...step("The standard deviation is the square root of the variance, which puts it back in kilograms.", `√${num(varianceFromShown)}`, Math.sqrt(varianceFromShown), "kg", "sd"), wrong: [[`${num(varianceFromShown)}`, "That is the variance, in kilograms squared. Take the square root."]] },
    ],
    mistakes: mistakesFor(Math.sqrt(variance), [
      mistake(variance, "That is the variance, in kilograms squared. Take its square root.", 2),
      mistake(Math.sqrt((variance * count) / (count - 1)), "That divides by one fewer than the number weighed. These are the whole set, so divide by how many there are.", 1),
      mistake(sum(masses.map((x) => Math.abs(x - mean))) / count, "That averages the gaps without squaring them. The standard deviation squares them, averages, then takes the root.", 1),
    ]),
    hints: ["Start with the mean mass.", "How far is each mass from the mean? Square each gap and average the squares.", "Take the square root of that average."],
    idea: "The standard deviation is the typical distance from the mean: square each gap, average the squares, then take the root.",
    question: para`What is the ${asked("standard deviation")} of the masses?`,
  };
  const picked = ask === "mean" ? meanCase : sdCase;
  return finish({
    story: [
      para`At the autumn show ${w.at}, ${c.local.Name}, ${c.local.role}, ${key("weighed")} ${count} ${crop.many}. Each had been growing for ${given(growing)}.`,
      para`Their masses were ${listRuns(weights.map((q) => [given(q)]))}.${ask === "sd" ? ` ${WHOLE_SET}` : ""}`,
    ],
    asked: ask === "mean" ? meanQ : sdQ,
    ...picked,
    keyWords: ["weighed", "masses"],
    scene: { groups: [], props: props("kitchen-scale"), caption: `${count} ${crop.many} weighed`, people: c.people },
    diagram: listChart(masses, crop.one, "mass (kg)", (v) => `${shown(v)} kg`, ask === "sd" ? { at: mean, label: "mean", ref: "mean" } : undefined),
  });
}

/* ---------- The generator ---------- */

type SpreadFrame = "goals" | "quiz" | "nests" | "show";

const SPREAD_BUILDERS: Record<SpreadFrame, (kit: Kit) => Draft> = { goals: goalsPerMatch, quiz: quizMarks, nests: eggsPerNest, show: showWeights };

const spread: Generator = {
  id: "high.probability-statistics.spread",
  level: "high",
  topic: TOPIC,
  title: "Spread of the data",
  frames: ["goals", "quiz", "nests", "show"],
  frameWorlds: { goals: ["football", "school"], nests: ["farm", "rainforest"], show: ["farm", "market"] },
  make: (ctx, frame) => SPREAD_BUILDERS[frame as SpreadFrame](kitFor(ctx)),
};

export const SPREAD: Generator[] = [spread];
