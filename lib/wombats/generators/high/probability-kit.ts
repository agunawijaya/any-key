import type { Rng } from "../../../kit/rng";
import { asFraction, shown } from "../../numbers";
import type { Answer, Diagram, Prop, Quantity, Run } from "../../types";
import type { WorldId } from "../../worlds";

/*
 * What the three High School probability and statistics generators share:
 * the answer a chance is marked by, lists written into a story, the things
 * each world packs on a conveyor belt, and the chart of two dice.
 */

export const props = (...kinds: Prop["kind"][]): Prop[] => kinds.map((kind) => ({ kind }));

/**
 * A chance is marked within one percent of itself, so "0.15" and "3/20" are
 * both right and so is "0.33" for a third. The answer is shown as a fraction
 * in lowest terms when one with a small denominator exists.
 */
export const chanceAnswer = (asked: Quantity): Answer => ({ kind: "number", value: asked.value, unit: "ratio", form: "fraction", tolerance: { kind: "relative", share: 0.01 }, units: [] });

/** The answer is shown as a fraction only when its denominator is small enough to read. */
export const readsAsFraction = (value: number) => asFraction(value) !== null;

/** Tries a draw until `ok` accepts it, so a problem's numbers can be chosen to come out neatly. The last draw stands if none does. */
export function drawUntil<T>(draw: () => T, ok: (candidate: T) => boolean, tries = 60): T {
  let candidate = draw();
  for (let i = 0; i < tries && !ok(candidate); i++) candidate = draw();
  return candidate;
}

/** "a, b and c" from runs, so each stated number keeps its mark. */
export function listRuns(items: Run[][]): Run[] {
  const out: Run[] = [];
  items.forEach((item, i) => {
    if (i > 0) out.push(i === items.length - 1 ? " and " : ", ");
    out.push(...item);
  });
  return out;
}

export const sum = (values: number[]) => values.reduce((total, v) => total + v, 0);

/** A whole number of things as a story says it: "1 match", "3 matches". */
export const countOf = (n: number, one: string, many: string) => `${shown(n)} ${n === 1 ? one : many}`;

/** What each world's packing line sends along its conveyor belt. */
export const BELT_ITEMS: Record<WorldId, { one: string; many: string }> = {
  bakery: { one: "loaf", many: "loaves" },
  construction: { one: "brick", many: "bricks" },
  farm: { one: "honey jar", many: "honey jars" },
  "space-station": { one: "air filter", many: "air filters" },
  school: { one: "exercise book", many: "exercise books" },
  hospital: { one: "bandage pack", many: "bandage packs" },
  harbour: { one: "tin of fish", many: "tins of fish" },
  "music-hall": { one: "violin string", many: "violin strings" },
  kitchen: { one: "jam jar", many: "jam jars" },
  garage: { one: "spark plug", many: "spark plugs" },
  rainforest: { one: "cocoa pod", many: "cocoa pods" },
  football: { one: "match ball", many: "match balls" },
  market: { one: "juice bottle", many: "juice bottles" },
  laboratory: { one: "test tube", many: "test tubes" },
  circus: { one: "clown shoe", many: "clown shoes" },
};

export const BELT_WORLDS = Object.keys(BELT_ITEMS) as WorldId[];

/** The number of ways two fair dice add up to a total: one way for 2, six for 7, one for 12. */
export const waysToTotal = (total: number) => Math.max(0, 6 - Math.abs(total - 7));

/**
 * The totals of two dice as a chart, each bar the number of the 36 outcomes that make it. `wins` marks the totals
 * that win (every total from one up); `pays` writes the tokens a range of totals pays above its bars.
 */
export function twoDiceChart(marks: { wins?: { from: number; ref: string; unknown: boolean }; pays?: { low: number; high: number; tokens: number; ref: string }[] } = {}): Diagram {
  const { wins, pays } = marks;
  const bars = Array.from({ length: 11 }, (_, i) => {
    const total = i + 2;
    const base = { label: String(total), value: waysToTotal(total) };
    if (wins && total >= wins.from) return { ...base, shown: "win", ref: wins.ref };
    const tier = pays?.find((p) => total >= p.low && total <= p.high);
    return tier ? { ...base, shown: String(tier.tokens), ref: tier.ref } : base;
  });
  const x = wins
    ? `total of the two dice (win on ${wins.from} or more${wins.unknown ? ": ways = ?" : ""})`
    : pays
      ? "total of the two dice (tokens paid above the bars)"
      : "total of the two dice";
  return { kind: "chart", x, y: "outcomes out of 36", bars };
}

/** A random pick from a list, taken without repeats. */
export const pickSome = <T>(rng: Rng, list: readonly T[], count: number): T[] => rng.shuffle(list).slice(0, count);

/** "5 + 4 + 3" style sum of the numbers a step adds. */
export const plusJoin = (values: number[]) => values.join(" + ");

/* ---------- Summaries of a list of numbers ---------- */

/** The middle of an ordered list; the mean of the middle pair when the list has an even length. */
export function medianOfSorted(sorted: number[]): number {
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * The quartiles by the method the stories state: split the ordered list into
 * a lower and an upper half (leaving out the middle value of an odd list)
 * and take the median of each.
 */
export function quartilesOf(values: number[]): { q1: number; q3: number } {
  const sorted = [...values].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return { q1: medianOfSorted(sorted.slice(0, half)), q3: medianOfSorted(sorted.slice(sorted.length - half)) };
}

/** A frequency table written out as the list it stands for: values 0, 1 with counts 2, 3 give 0, 0, 1, 1, 1. */
export const expandTable = (values: number[], counts: number[]) => values.flatMap((value, i) => Array<number>(counts[i]).fill(value));

/** The variance of a whole population, from the mean of the squares less the square of the mean. */
export function populationVariance(values: number[]): number {
  const n = values.length;
  const mean = sum(values) / n;
  return sum(values.map((x) => x * x)) / n - mean * mean;
}

/** "1st", "2nd", "3rd", "12th", "21st". */
export function ordinal(n: number): string {
  const lastTwo = n % 100;
  if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
}
