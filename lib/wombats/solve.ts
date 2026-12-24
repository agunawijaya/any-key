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
 * root of a square. When no equation is left with a single unknown, a small
 * block of two or three equations in as many unknowns (simultaneous
 * equations) is solved together.
 */
export function solveChain(equations: Equation[], known: Record<string, number>, positive: Set<string> = new Set()): Solution {
  const values = { ...known };
  const ambiguous: string[] = [];
  let progress = true;
  const pending = [...equations];
  while (progress && pending.length) {
    progress = solveOne(pending, values, positive, ambiguous) || solveBlock(pending, values, positive, ambiguous);
  }
  const unsolved = Array.from(new Set(equations.flatMap((e) => e.vars))).filter((v) => !(v in values));
  return { values, ambiguous, unsolved };
}

/** Solves the first equation with exactly one unknown; false if there is none. */
function solveOne(pending: Equation[], values: Record<string, number>, positive: Set<string>, ambiguous: string[]): boolean {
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
    return true;
  }
  return false;
}

/** Every way of choosing `k` items from a list, in order. */
function choose<T>(items: T[], k: number): T[][] {
  if (k === 0) return [[]];
  return items.flatMap((item, i) => choose(items.slice(i + 1), k - 1).map((rest) => [item, ...rest]));
}

/**
 * Finds two or three pending equations that share exactly as many unknowns
 * and solves them together by Newton's method from many starting points.
 * Every distinct solution found is kept; more than one in range makes the
 * problem ambiguous.
 */
function solveBlock(pending: Equation[], values: Record<string, number>, positive: Set<string>, ambiguous: string[]): boolean {
  for (const k of [2, 3]) {
    for (const block of choose(pending, k)) {
      const names = Array.from(new Set(block.flatMap((e) => e.vars.filter((v) => !(v in values)))));
      if (names.length !== k) continue;
      const found = newtonSolutions(block, names, values).filter((x) => names.every((n, i) => !positive.has(n) || x[i] > 0));
      if (!found.length) continue;
      if (found.length > 1) ambiguous.push(...names);
      names.forEach((n, i) => (values[n] = found[0][i]));
      for (const eq of block) pending.splice(pending.indexOf(eq), 1);
      return true;
    }
  }
  return false;
}

/** The distinct solutions Newton's method reaches from a spread of starting points. */
function newtonSolutions(block: Equation[], names: string[], values: Record<string, number>): number[][] {
  const scale = Math.max(1, ...Object.values(values).map((v) => Math.abs(v)));
  const residuals = (x: number[]) => {
    const at = { ...values };
    names.forEach((n, i) => (at[n] = x[i]));
    return block.map((e) => e.residual(at));
  };
  const out: number[][] = [];
  // Starting points on an asinh scale from far negative to far positive, deterministic.
  const STARTS = 48;
  for (let s = 0; s < STARTS; s++) {
    const start = names.map((_, i) => Math.sinh(Math.asinh(scale * 100) * (((s * (i + 3) * 7919) % STARTS) / (STARTS - 1) * 2 - 1)));
    const x = newton(residuals, start, scale);
    if (x && !out.some((y) => y.every((v, i) => Math.abs(v - x[i]) <= 1e-6 * Math.max(1, Math.abs(v))))) out.push(x);
  }
  return out;
}

function newton(f: (x: number[]) => number[], start: number[], scale: number): number[] | null {
  let x = [...start];
  for (let iter = 0; iter < 200; iter++) {
    const r = f(x);
    if (r.some((v) => !Number.isFinite(v))) return null;
    const jac = x.map((xi, j) => {
      const h = 1e-7 * Math.max(1, Math.abs(xi));
      const moved = [...x];
      moved[j] += h;
      return f(moved).map((v, i) => (v - r[i]) / h);
    });
    // jac[j][i] = ∂r_i/∂x_j; solve J·d = −r.
    const delta = solveLinear(x.map((_, i) => x.map((__, j) => jac[j][i])), r.map((v) => -v));
    if (!delta) return null;
    x = x.map((v, i) => v + delta[i]);
    if (delta.every((d, i) => Math.abs(d) <= 1e-12 * Math.max(1, Math.abs(x[i])))) {
      const size = Math.max(...f(x).map(Math.abs));
      return size <= 1e-6 * scale ? x : null;
    }
  }
  return null;
}

/** Gaussian elimination with partial pivoting; null for a singular matrix. */
function solveLinear(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    if (Math.abs(m[pivot][col]) < 1e-300) return null;
    [m[col], m[pivot]] = [m[pivot], m[col]];
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = m[row][col] / m[col][col];
      for (let k = col; k <= n; k++) m[row][k] -= factor * m[col][k];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

/** The problem's own givens, solved for what it asks, without its arithmetic. */
export function solveProblem(problem: Problem): Solution {
  const known: Record<string, number> = {};
  for (const q of problem.quantities) if (q.role === "given" || q.role === "distractor") known[q.id] = q.value;
  const positive = new Set(problem.quantities.filter((q) => !q.signed).map((q) => q.id));
  return solveChain(problem.equations, known, positive);
}
