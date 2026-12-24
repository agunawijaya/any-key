import { the, type Oracle } from "..";

/*
 * Chance and statistics without the formulas: every outcome is listed and
 * counted, every list of data is written out and summed in two passes, and
 * an expected number of faults is the weighted sum over every possible count
 * rather than a batch times a rate.
 */

/** The stated quantities whose ids look like `prefix0`, `prefix1`, …, in order. */
function numbered(p: Parameters<Oracle>[0], prefix: string): number[] {
  const out: number[] = [];
  for (let i = 0; p.quantities.some((q) => q.id === `${prefix}${i}`); i++) out.push(the(p, `${prefix}${i}`));
  return out;
}

const sumOf = (values: number[]) => values.reduce((total, v) => total + v, 0);

/* ---------- Combined events ---------- */

/** Two counters from a bag, one after the other, the first not put back: every ordered pair of different counters. */
const bag: Oracle = (p) => {
  const counts = numbered(p, "c");
  const counters = counts.flatMap((n, colour) => Array<number>(n).fill(colour));
  let pairs = 0;
  let bothFirst = 0;
  let anyFirst = 0;
  let different = 0;
  let matching = 0;
  for (let i = 0; i < counters.length; i++) {
    for (let j = 0; j < counters.length; j++) {
      if (i === j) continue;
      pairs++;
      const [a, b] = [counters[i], counters[j]];
      if (a === 0 && b === 0) bothFirst++;
      if (a === 0 || b === 0) anyFirst++;
      if (a === b) matching++;
      else different++;
    }
  }
  switch (p.asked.id) {
    case "both":
      return bothFirst / pairs;
    case "atleast":
      return anyFirst / pairs;
    case "differ":
      return different / pairs;
    default:
      return bothFirst / matching;
  }
};

/** Rain or dry, then late or on time: the four joint chances, added up for the event asked. */
const bus: Oracle = (p) => {
  const rain = the(p, "rain") / 100;
  const lateRain = the(p, "lateRain") / 100;
  const lateDry = the(p, "lateDry") / 100;
  const weather = [
    { rainy: true, late: true, chance: rain * lateRain },
    { rainy: true, late: false, chance: rain * (1 - lateRain) },
    { rainy: false, late: true, chance: (1 - rain) * lateDry },
    { rainy: false, late: false, chance: (1 - rain) * (1 - lateDry) },
  ];
  const chanceOf = (test: (o: (typeof weather)[number]) => boolean) => sumOf(weather.filter(test).map((o) => o.chance));
  switch (p.asked.id) {
    case "late":
      return chanceOf((o) => o.late);
    case "cond":
      return chanceOf((o) => o.rainy && o.late) / chanceOf((o) => o.late);
    default:
      return chanceOf((o) => !o.rainy && !o.late);
  }
};

/** Two independent checks: every pass or reject combination with its chance. */
const belt: Oracle = (p) => {
  const x = the(p, "weight") / 100;
  const y = the(p, "shape") / 100;
  const outcomes = [
    { weight: true, shape: true, chance: x * y },
    { weight: true, shape: false, chance: x * (1 - y) },
    { weight: false, shape: true, chance: (1 - x) * y },
    { weight: false, shape: false, chance: (1 - x) * (1 - y) },
  ];
  const chanceOf = (test: (o: (typeof outcomes)[number]) => boolean) => sumOf(outcomes.filter(test).map((o) => o.chance));
  switch (p.asked.id) {
    case "clean":
      return chanceOf((o) => !o.weight && !o.shape);
    case "atleast":
      return chanceOf((o) => o.weight || o.shape);
    default:
      return chanceOf((o) => o.weight !== o.shape);
  }
};

/** All 36 throws of two dice, counted. */
const dice: Oracle = (p) => {
  let throws = 0;
  let wins = 0;
  let sixes = 0;
  let winningSixes = 0;
  const target = p.quantities.some((q) => q.id === "target") ? the(p, "target") : 0;
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      throws++;
      const hasSix = a === 6 || b === 6;
      const wins7 = a + b >= target;
      if (hasSix) sixes++;
      if (wins7) wins++;
      if (hasSix && wins7) winningSixes++;
    }
  }
  switch (p.asked.id) {
    case "win":
      return wins / throws;
    case "six":
      return sixes / throws;
    default:
      return winningSixes / wins;
  }
};

const combined: Oracle = (p) => {
  switch (p.frame) {
    case "bag":
      return bag(p);
    case "bus":
      return bus(p);
    case "belt":
      return belt(p);
    default:
      return dice(p);
  }
};

/* ---------- Spread ---------- */

/** The mean and the whole-set standard deviation of a written-out list, in two passes. */
function meanAndSpread(list: number[]): { mean: number; sd: number } {
  const mean = sumOf(list) / list.length;
  let squares = 0;
  for (const x of list) squares += (x - mean) * (x - mean);
  return { mean, sd: Math.sqrt(squares / list.length) };
}

/** The median of a list sorted here, by looking at the middle one or two. */
function middleOf(list: number[]): number {
  const sorted = [...list].sort((a, b) => a - b);
  const high = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[high] : (sorted[high - 1] + sorted[high]) / 2;
}

/** The lower and upper quartiles: the medians of the first and last half, the middle value left out of an odd list. */
function quartiles(list: number[]): [number, number] {
  const sorted = [...list].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return [middleOf(sorted.slice(0, half)), middleOf(sorted.slice(sorted.length - half))];
}

/** The data a spread problem states, written out as the list it describes. */
function dataOf(p: Parameters<Oracle>[0]): number[] {
  if (p.quantities.some((q) => q.id === "v0")) {
    const values = numbered(p, "v");
    const counts = numbered(p, "f");
    return values.flatMap((value, i) => Array<number>(counts[i]).fill(value));
  }
  return numbered(p, "x");
}

const spread: Oracle = (p) => {
  const list = dataOf(p);
  const [q1, q3] = quartiles(list);
  switch (p.asked.id) {
    case "mean":
      return meanAndSpread(list).mean;
    case "sd":
      return meanAndSpread(list).sd;
    case "iqr":
      return q3 - q1;
    case "median":
      return middleOf(list);
    default:
      return Math.max(...list) - Math.min(...list);
  }
};

/* ---------- Expectation ---------- */

/** The average of what each equally likely outcome pays. */
const averageOf = (payouts: number[]) => sumOf(payouts) / payouts.length;

/** Every ordered way of drawing `count` different tickets, with the points they add up to. */
function drawnTotals(tickets: number[], count: number, used: boolean[] = tickets.map(() => false), running = 0, out: number[] = []): number[] {
  if (count === 0) {
    out.push(running);
    return out;
  }
  tickets.forEach((points, i) => {
    if (used[i]) return;
    used[i] = true;
    drawnTotals(tickets, count - 1, used, running + points, out);
    used[i] = false;
  });
  return out;
}

/** Spinner sectors, dice throws or raffle tickets: list each outcome's payout, then average. */
function payoutsOf(p: Parameters<Oracle>[0]): number[] {
  const prizes = numbered(p, "pays");
  if (p.frame === "spinner") {
    const sectors = Array<number>(the(p, "sectors")).fill(0);
    let next = 0;
    numbered(p, "ways").forEach((count, tier) => {
      for (let k = 0; k < count; k++) sectors[next++] = prizes[tier];
    });
    return sectors;
  }
  if (p.frame === "dice") {
    const lows = numbered(p, "low");
    const highs = numbered(p, "high");
    const throws: number[] = [];
    for (let a = 1; a <= 6; a++) {
      for (let b = 1; b <= 6; b++) {
        const total = a + b;
        throws.push(sumOf(prizes.filter((_, tier) => total >= lows[tier] && total <= highs[tier])));
      }
    }
    return throws;
  }
  return numbered(p, "ways").flatMap((count, tier) => Array<number>(count).fill(prizes[tier]));
}

/** The expected number of faulty parts: the chance of each count of faults times that count, over every count. */
function expectedFaults(batch: number, rate: number): { faulty: number; sound: number } {
  let chance = (1 - rate) ** batch;
  let faulty = 0;
  let sound = 0;
  for (let k = 0; k <= batch; k++) {
    faulty += k * chance;
    sound += (batch - k) * chance;
    chance *= ((batch - k) / (k + 1)) * (rate / (1 - rate));
  }
  return { faulty, sound };
}

const expectation: Oracle = (p) => {
  if (p.frame === "batch") {
    const { faulty, sound } = expectedFaults(the(p, "batch"), the(p, "rate") / 100);
    if (p.asked.id === "faulty") return faulty;
    return p.asked.id === "sound" ? sound : faulty * the(p, "fix");
  }
  const payouts = payoutsOf(p);
  const average = averageOf(payouts);
  switch (p.asked.id) {
    case "net":
      return average - the(p, "entry");
    case "many":
      return p.frame === "raffle" ? averageOf(drawnTotals(payouts, the(p, "plays"))) : average * the(p, "plays");
    default:
      return average;
  }
};

export const PROBABILITY_STATISTICS_ORACLES: Record<string, Oracle> = {
  "high.probability-statistics.combined-events": combined,
  "high.probability-statistics.spread": spread,
  "high.probability-statistics.expectation": expectation,
};
