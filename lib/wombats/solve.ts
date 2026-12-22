import type { Equation, Problem } from "./types";

/*
 * The independent solver. It knows nothing of how a generator worked out its
 * answer: it takes the problem's given quantities and its equations, and
 * finds each unknown numerically, one equation at a time, by scanning for a
 * change of sign and closing in on it. If an equation has more than one root
 * in the range a quantity may take, the problem is not well posed and the
 * solver says so.
 */

export type Solution = { values: Record<string, number>; ambiguous: string[]; unsolved: string[] };

/** The range the scan covers for an unknown, from the size of the numbers in play. */
function searchRange(known: Record<string, number>): [number, number] {
  const biggest = Math.max(1, ...Object.values(known).map((v) => Math.abs(v)));
  const reach = Math.min(1e12, biggest * 1e4);
  return [-reach, reach];
}

const SAMPLES = 4000;

/**
 * Every root of `f` in [lo, hi]. Samples on a scale that is fine near zero and
 * coarse far out (an asinh grid), so small and huge answers are both caught.
 */
export function roots(f: (x: number) => number, lo: number, hi: number): number[] {
  const toGrid = (x: number) => Math.asinh(x);
  const fromGrid = (u: number) => Math.sinh(u);
  const [ulo, uhi] = [toGrid(lo), toGrid(hi)];
  const found: number[] = [];
  let prevX = fromGrid(ulo);
  let prevY = f(prevX);
  for (let i = 1; i <= SAMPLES; i++) {
    const x = fromGrid(ulo + ((uhi - ulo) * i) / SAMPLES);
    const y = f(x);
    if (Number.isFinite(prevY) && Number.isFinite(y)) {
      if (prevY === 0) found.push(prevX);
      else if (prevY * y < 0) found.push(bisect(f, prevX, x));
    }
    prevX = x;
    prevY = y;
  }
  if (prevY === 0) found.push(prevX);
  return dedupe(found);
}

function bisect(f: (x: number) => number, a: number, b: number): number {
  let [lo, hi] = [a, b];
  let flo = f(lo);
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fm = f(mid);
    if (fm === 0) return mid;
    if (flo * fm < 0) hi = mid;
    else {
      lo = mid;
      flo = fm;
    }
  }
  return (lo + hi) / 2;
}

function dedupe(values: number[]): number[] {
  const out: number[] = [];
  for (const v of values) if (!out.some((u) => Math.abs(u - v) <= 1e-7 * Math.max(1, Math.abs(v)))) out.push(v);
  return out;
}

/**
 * Solves a chain of equations from known values. `positive` lists unknowns
 * that must be above zero (a length, a count), which rules out the second
 * root of a square.
 */
export function solveChain(equations: Equation[], known: Record<string, number>, positive: Set<string> = new Set()): Solution {
  const values = { ...known };
  const ambiguous: string[] = [];
  let progress = true;
  const pending = [...equations];
  while (progress && pending.length) {
    progress = false;
    for (let i = 0; i < pending.length; i++) {
      const eq = pending[i];
      const unknown = eq.vars.filter((v) => !(v in values));
      if (unknown.length !== 1) continue;
      const name = unknown[0];
      const [lo, hi] = searchRange(values);
      const f = (x: number) => eq.residual({ ...values, [name]: x });
      let found = roots(f, positive.has(name) ? 0 : lo, hi);
      if (positive.has(name)) found = found.filter((x) => x > 0);
      if (found.length === 0) continue;
      if (found.length > 1) ambiguous.push(name);
      values[name] = found[0];
      pending.splice(i, 1);
      progress = true;
      break;
    }
  }
  const unsolved = Array.from(new Set(equations.flatMap((e) => e.vars))).filter((v) => !(v in values));
  return { values, ambiguous, unsolved };
}

/** The problem's own givens, solved for what it asks, without its arithmetic. */
export function solveProblem(problem: Problem): Solution {
  const known: Record<string, number> = {};
  for (const q of problem.quantities) if (q.role === "given" || q.role === "distractor") known[q.id] = q.value;
  const positive = new Set(problem.quantities.filter((q) => !q.signed).map((q) => q.id));
  return solveChain(problem.equations, known, positive);
}
