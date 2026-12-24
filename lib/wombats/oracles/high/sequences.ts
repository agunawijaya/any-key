import { the, type Oracle } from "..";
import { bisectRoot } from "../numeric";

/*
 * Sequences without the closed formulas: every oracle writes the terms out
 * one after another and adds, compares or counts them, as a pupil with a
 * table would.
 */

const has = (p: Parameters<Oracle>[0], id: string) => p.quantities.some((q) => q.id === id);

/* ---------- Adding the same each time ---------- */

/** The terms of an arithmetic sequence, one at a time: the first, then each one a step after the one before. */
function* arithmeticTerms(first: number, step: number): Generator<number> {
  let term = first;
  for (;;) {
    yield term;
    term += step;
  }
}

/** The nth term, found by walking to it. */
function walkTo(first: number, step: number, count: number): number {
  let term = first;
  for (let i = 1; i < count; i++) term += step;
  return term;
}

const arithmetic: Oracle = (p) => {
  const falling = p.frame === "stairs";
  const direction = falling ? -1 : 1;
  const asked = p.asked.id;
  if (asked === "term") return walkTo(the(p, "a"), direction * the(p, "d"), the(p, "n"));
  if (asked === "total") {
    let total = 0;
    let taken = 0;
    for (const term of arithmeticTerms(the(p, "a"), direction * the(p, "d"))) {
      if (taken++ === the(p, "n")) break;
      total += term;
    }
    return total;
  }
  if (asked === "place" && has(p, "limit")) {
    let place = 1;
    for (const term of arithmeticTerms(the(p, "a"), the(p, "d"))) {
      if (term > the(p, "limit")) return place;
      place++;
    }
  }
  if (asked === "place" && has(p, "goal")) {
    let total = 0;
    let week = 0;
    for (const term of arithmeticTerms(the(p, "a"), the(p, "d"))) {
      total += term;
      week++;
      if (total > the(p, "goal")) return week;
    }
  }
  if (asked === "later") {
    // Find the step that carries term j to term k by trial, then keep walking to m.
    const [j, k, m] = [the(p, "j"), the(p, "k"), the(p, "m")];
    const reachK = (step: number) => walkTo(the(p, "vj"), step, k - j + 1) - the(p, "vk");
    const step = bisectRoot(reachK, 0, 2 * the(p, "vk"));
    return walkTo(the(p, "vk"), step, m - k + 1);
  }
  throw new Error(`sequences.arithmetic: cannot tell what ${asked} asks`);
};

/* ---------- Multiplying by the same each time ---------- */

/** What each term is multiplied by, from the rate the story states: a share kept, a share added, or a head count. */
function multiplier(p: Parameters<Oracle>[0]): number {
  if (p.frame === "bounce") return the(p, "rate") / 100;
  if (p.frame === "rumour") return the(p, "rate");
  return 1 + the(p, "rate") / 100;
}

/** The first term is the drop (bounce, flock) or week or day one (deposits, rumour), so the exponent starts later in the first two. */
const firstIsCountedFromOne = (p: Parameters<Oracle>[0]) => p.frame === "deposits" || p.frame === "rumour";

/** Multiplies `times` times: a term found by doing what the story says, one step at a time. */
function multiplyOut(start: number, ratio: number, times: number): number {
  let value = start;
  for (let i = 0; i < times; i++) value *= ratio;
  return value;
}

const geometric: Oracle = (p) => {
  const asked = p.asked.id;
  // Counts and cents are rounded where the book rounds them, so the oracle may be a hair off the stored answer.
  const share = 0.002;
  if (asked === "term") {
    const times = the(p, "n") - (firstIsCountedFromOne(p) ? 1 : 0);
    return { value: multiplyOut(the(p, "a"), multiplier(p), times), share };
  }
  if (asked === "total" && has(p, "n")) {
    let total = 0;
    let term = the(p, "a");
    for (let day = 0; day < the(p, "n"); day++) {
      total += term;
      term *= multiplier(p);
    }
    return { value: total, share };
  }
  if (asked === "place") {
    let height = the(p, "a");
    let bounces = 0;
    while (height >= the(p, "limit")) {
      height *= multiplier(p);
      bounces++;
    }
    return bounces;
  }
  if (asked === "total") {
    // Down once from the drop, then up and down for every bounce, until the heights are too small to matter.
    let distance = the(p, "a");
    let height = the(p, "a");
    for (let bounce = 0; bounce < 5000; bounce++) {
      height *= multiplier(p);
      distance += 2 * height;
    }
    return distance;
  }
  if (asked === "later") {
    // Find the multiplier that carries term j to term k by trial, then keep multiplying to m.
    const [j, k, m] = [the(p, "j"), the(p, "k"), the(p, "m")];
    const reachK = (ratio: number) => multiplyOut(the(p, "vj"), ratio, k - j) - the(p, "vk");
    const ratio = bisectRoot(reachK, 1, 20);
    return multiplyOut(the(p, "vk"), ratio, m - k);
  }
  throw new Error(`sequences.geometric: cannot tell what ${asked} asks`);
};

/* ---------- Adding against multiplying ---------- */

const compare: Oracle = (p) => {
  const asked = p.asked.id;
  if (asked === "place") {
    // Both accounts or groups, updated one period at a time, until the one growing by a share is ahead.
    let adding = the(p, "sa");
    let growing = the(p, "sb");
    let periods = 0;
    while (growing <= adding) {
      adding += the(p, "d");
      growing *= 1 + the(p, "rate") / 100;
      periods++;
    }
    return periods;
  }
  if (p.frame === "offers") {
    let payA = the(p, "pay");
    let payB = the(p, "pay");
    let totalA = 0;
    let totalB = 0;
    for (let year = 0; year < the(p, "n"); year++) {
      totalA += payA;
      totalB += payB;
      payA += the(p, "raise");
      payB *= 1 + the(p, "rate") / 100;
    }
    return { value: totalB - totalA, share: 0.002 };
  }
  let soldA = the(p, "a0");
  let soldB = the(p, "b0");
  let totalA = 0;
  let totalB = 0;
  for (let day = 0; day < the(p, "n"); day++) {
    totalA += soldA;
    totalB += soldB;
    soldA += the(p, "d");
    soldB *= the(p, "times");
  }
  return Math.abs(totalA - totalB);
};

export const SEQUENCES_ORACLES: Record<string, Oracle> = {
  "high.sequences.arithmetic": arithmetic,
  "high.sequences.geometric": geometric,
  "high.sequences.compare": compare,
};
