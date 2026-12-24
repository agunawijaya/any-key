import { si, the, type Oracle } from "..";
import { bisectRoot, integrate } from "../numeric";

/*
 * Linear algebra and probability oracles. The generators solve systems with
 * Cramer's rule and find probabilities from closed forms; these reach the same
 * numbers another way: Gaussian elimination, the circuit's own laws, the
 * telescoping of a ring road, term-by-term sums of a distribution, and the
 * numerical integral of a density.
 */

type Problem = Parameters<Oracle>[0];

const hasQuantity = (p: Problem, id: string) => p.quantities.some((q) => q.id === id);

/* ---------- Systems ---------- */

/** Gaussian elimination with partial pivoting on an augmented matrix. */
function gaussian(coefficients: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const rows = coefficients.map((row, i) => [...row, rhs[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(rows[r][col]) > Math.abs(rows[pivot][col])) pivot = r;
    [rows[col], rows[pivot]] = [rows[pivot], rows[col]];
    for (let r = col + 1; r < n; r++) {
      const factor = rows[r][col] / rows[col][col];
      for (let c = col; c <= n; c++) rows[r][c] -= factor * rows[col][c];
    }
  }
  const solution = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let rest = rows[r][n];
    for (let c = r + 1; c < n; c++) rest -= rows[r][c] * solution[c];
    solution[r] = rest / rows[r][r];
  }
  return solution;
}

const askedIndex = (p: Problem) => Number(p.asked.id.slice(1)) - 1;

/** The stated grid and totals of a mixture, production line or set of orders, solved by elimination. */
const mixture: Oracle = (p) => {
  const grid = [1, 2, 3].map((i) => [1, 2, 3].map((j) => the(p, `a${i}${j}`)));
  const totals = [1, 2, 3].map((i) => the(p, `b${i}`));
  return gaussian(grid, totals)[askedIndex(p)];
};

/**
 * Two batteries and three resistors sharing a middle one: find the voltage at
 * the top junction (the nodal method), then each branch current follows from
 * Ohm's law across its own resistor.
 */
const network: Oracle = (p) => {
  const [r1, r2, r3, e1, e2] = ["r1", "r2", "r3", "e1", "e2"].map((id) => the(p, id));
  const top = (e1 / r1 + e2 / r3) / (1 / r1 + 1 / r2 + 1 / r3);
  const currents = [(e1 - top) / r1, top / r2, (e2 - top) / r3];
  return currents[askedIndex(p)];
};

/**
 * Cars joining and leaving at B and C move each stretch's flow by a known
 * amount from the one before; with the first flow as the only unknown the
 * three readings add up to a single equation.
 */
const ring: Oracle = (p) => {
  const [j1, l1, j2, l2, total] = ["j1", "l1", "j2", "l2", "total"].map((id) => the(p, id));
  const gainAtB = j1 - l1;
  const gainAtC = j2 - l2;
  const first = (total - 2 * gainAtB - gainAtC) / 3;
  const flows = [first, first + gainAtB, first + gainAtB + gainAtC];
  return flows[askedIndex(p)];
};

const threeUnknowns: Oracle = (p) => {
  if (p.frame === "circuit") return network(p);
  if (p.frame === "ring") return ring(p);
  return mixture(p);
};

/* ---------- The normal distribution ---------- */

/**
 * The area under the bell curve itself, integrated from ten standard
 * deviations below the mean (where nothing is left) up to a limit.
 */
const normal: Oracle = (p) => {
  const mean = the(p, "mean");
  const sd = the(p, "sd");
  const density = (x: number) => Math.exp(-0.5 * ((x - mean) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
  const bottom = mean - 10 * sd;
  const below = (x: number) => integrate(density, bottom, x, 1000);

  switch (p.asked.id) {
    case "below":
      return 100 * below(the(p, "limit"));
    case "above":
      return 100 * integrate(density, the(p, "limit"), mean + 10 * sd, 1000);
    case "between":
      return 100 * integrate(density, the(p, "lower"), the(p, "upper"), 1000);
    default: {
      const target = hasQuantity(p, "lowest") ? the(p, "lowest") / 100 : 1 - the(p, "highest") / 100;
      return bisectRoot((x) => below(x) - target, mean - 8 * sd, mean + 8 * sd);
    }
  }
};

/* ---------- Counts ---------- */

/** The chance of each count from 0 upward, built one term from the one before it. */
function binomialTerms(n: number, chance: number): number[] {
  const terms = [(1 - chance) ** n];
  for (let j = 0; j < n; j++) terms.push((terms[j] * (n - j) * chance) / ((j + 1) * (1 - chance)));
  return terms;
}

function poissonTerms(lambda: number): number[] {
  const last = Math.ceil(lambda + 12 * Math.sqrt(lambda) + 30);
  const terms = [Math.exp(-lambda)];
  for (let j = 0; j < last; j++) terms.push((terms[j] * lambda) / (j + 1));
  return terms;
}

/** The average count of a Poisson problem: stated for the stretch, or a rate times the length of the spell. */
const poissonAverage = (p: Problem) => (hasQuantity(p, "average") ? the(p, "average") : si(p, "rate") * si(p, "span"));

/** Terms of the distribution added up directly, and moments taken over them, instead of the closed forms. */
const counting: Oracle = (p) => {
  const terms = hasQuantity(p, "n") ? binomialTerms(the(p, "n"), the(p, "p")) : poissonTerms(poissonAverage(p));
  const mean = terms.reduce((sum, t, j) => sum + j * t, 0);
  const variance = terms.reduce((sum, t, j) => sum + (j - mean) ** 2 * t, 0);
  const share = (include: (j: number) => boolean) => 100 * terms.reduce((sum, t, j) => (include(j) ? sum + t : sum), 0);

  if (p.asked.id === "sd") return Math.sqrt(variance);
  if (p.asked.id === "variance") return variance;
  if (hasQuantity(p, "k")) return 100 * terms[the(p, "k")];
  if (hasQuantity(p, "atMost")) return share((j) => j <= the(p, "atMost"));
  return share((j) => j >= the(p, "atLeast"));
};

export const LINEAR_ALGEBRA_PROBABILITY_ORACLES: Record<string, Oracle> = {
  "university.linear-algebra.three-unknowns": threeUnknowns,
  "university.probability.normal": normal,
  "university.probability.counting": counting,
};
