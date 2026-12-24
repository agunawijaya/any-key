/*
 * The numerical tools the oracles work with: integration, differentiation,
 * root finding, an ODE stepper and a heat-equation grid. They are slow and
 * plain on purpose. An oracle reaches an answer by a different road from
 * the generator's closed form, and these are the roads.
 */

/** ∫ f from a to b by composite Simpson's rule on `n` (even) panels. */
export function integrate(f: (x: number) => number, a: number, b: number, n = 2000): number {
  const panels = n % 2 ? n + 1 : n;
  const h = (b - a) / panels;
  let total = f(a) + f(b);
  for (let i = 1; i < panels; i++) total += f(a + i * h) * (i % 2 ? 4 : 2);
  return (total * h) / 3;
}

/** f′(x) by a central difference. */
export function derivative(f: (x: number) => number, x: number): number {
  const h = 1e-5 * Math.max(1, Math.abs(x));
  return (f(x + h) - f(x - h)) / (2 * h);
}

/** f″(x) by a central difference. */
export function secondDerivative(f: (x: number) => number, x: number): number {
  const h = 1e-4 * Math.max(1, Math.abs(x));
  return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
}

/** A root of f between a and b, where f changes sign, by bisection. */
export function bisectRoot(f: (x: number) => number, a: number, b: number): number {
  let [lo, hi] = [a, b];
  let flo = f(lo);
  if (flo * f(hi) > 0) throw new Error("bisectRoot: no change of sign");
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

/** Where f is largest (or smallest) on [a, b]: a fine scan, then a golden-section polish. */
export function extremum(f: (x: number) => number, a: number, b: number, kind: "max" | "min" = "max"): number {
  const g = kind === "max" ? f : (x: number) => -f(x);
  const N = 4000;
  let best = a;
  for (let i = 0; i <= N; i++) {
    const x = a + ((b - a) * i) / N;
    if (g(x) > g(best)) best = x;
  }
  let lo = Math.max(a, best - (b - a) / N);
  let hi = Math.min(b, best + (b - a) / N);
  const r = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 200; i++) {
    const x1 = hi - r * (hi - lo);
    const x2 = lo + r * (hi - lo);
    if (g(x1) > g(x2)) hi = x2;
    else lo = x1;
  }
  return (lo + hi) / 2;
}

/**
 * Steps y′ = f(t, y) from t0 to t1 with the classical Runge–Kutta method.
 * `y` is a vector, so a second-order equation goes in as two first-order ones.
 */
export function rk4(f: (t: number, y: number[]) => number[], y0: number[], t0: number, t1: number, steps = 4000): number[] {
  const h = (t1 - t0) / steps;
  let y = [...y0];
  let t = t0;
  const add = (a: number[], b: number[], k: number) => a.map((v, i) => v + b[i] * k);
  for (let i = 0; i < steps; i++) {
    const k1 = f(t, y);
    const k2 = f(t + h / 2, add(y, k1, h / 2));
    const k3 = f(t + h / 2, add(y, k2, h / 2));
    const k4 = f(t + h, add(y, k3, h));
    y = y.map((v, j) => v + (h / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    t += h;
  }
  return y;
}

/** The time at which a solution of y′ = f(t, y) first makes `when(y)` cross zero, stepping with RK4 and closing in by bisection. */
export function rk4Until(f: (t: number, y: number[]) => number[], y0: number[], when: (y: number[]) => number, tMax: number, steps = 20000): number {
  const h = tMax / steps;
  let y = [...y0];
  let t = 0;
  for (let i = 0; i < steps; i++) {
    const next = rk4(f, y, t, t + h, 1);
    if (when(y) * when(next) <= 0) return bisectRoot((s) => when(rk4(f, y, t, t + s, 8)), 0, h) + t;
    y = next;
    t += h;
  }
  throw new Error("rk4Until: never crossed");
}

/**
 * Solves the boundary-value problem y″ = g(x, y) on [0, L] with y(0) = y0 and
 * a condition at L, by shooting: guess y′(0), step to L, and close the gap at
 * the far end by bisection on the guess.
 */
export function shoot(g: (x: number, y: number) => number, L: number, y0: number, farGap: (y: number, slope: number) => number, slopeRange: [number, number]): (x: number) => number {
  const run = (slope: number, x: number) => rk4((t, s) => [s[1], g(t, s[0])], [y0, slope], 0, x, 2000);
  const gapFor = (slope: number) => {
    const [y, dy] = run(slope, L);
    return farGap(y, dy);
  };
  const slope = bisectRoot(gapFor, slopeRange[0], slopeRange[1]);
  return (x: number) => run(slope, x)[0];
}

/**
 * Transient conduction in a slab heated on one face, by an explicit finite
 * difference grid: the slab starts at `initial`, the face x = 0 is held at
 * `face` from t = 0, the far face at x = L is insulated (or held at `initial`
 * when `farHeld`). Returns the temperature at depth `at` after `time`.
 */
export function slabTemperature(opts: { diffusivity: number; L: number; initial: number; face: number; time: number; at: number; farHeld?: boolean; cells?: number }): number {
  const cells = opts.cells ?? 200;
  const dx = opts.L / cells;
  // Stable explicit step: Fourier number at most 0.4.
  const dtMax = (0.4 * dx * dx) / opts.diffusivity;
  const steps = Math.max(1, Math.ceil(opts.time / dtMax));
  const dt = opts.time / steps;
  const r = (opts.diffusivity * dt) / (dx * dx);
  let u = Array.from({ length: cells + 1 }, () => opts.initial);
  u[0] = opts.face;
  for (let s = 0; s < steps; s++) {
    const next = u.slice();
    for (let i = 1; i < cells; i++) next[i] = u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]);
    next[0] = opts.face;
    // An insulated far face mirrors its neighbour, so no heat crosses it.
    next[cells] = opts.farHeld ? opts.initial : u[cells] + 2 * r * (u[cells - 1] - u[cells]);
    u = next;
  }
  const pos = opts.at / dx;
  const i = Math.min(cells - 1, Math.floor(pos));
  const share = pos - i;
  return u[i] * (1 - share) + u[i + 1] * share;
}

/** Steps a seeded random process many times and returns the share of runs where `hit` is true: a Monte Carlo estimate. */
export function monteCarlo(trials: number, run: (random: () => number) => boolean, seed = 12345): number {
  let state = seed >>> 0;
  const random = () => {
    // Mulberry32: a small, decent generator, enough for an estimate.
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let hits = 0;
  for (let i = 0; i < trials; i++) if (run(random)) hits++;
  return hits / trials;
}
