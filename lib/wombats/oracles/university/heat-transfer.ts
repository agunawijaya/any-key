import { inAskedUnit, si, the, type Oracle } from "..";
import type { Problem } from "../../types";
import { bisectRoot, derivative, rk4, rk4Until, slabTemperature } from "../numeric";

/*
 * Heat transfer, the long way round. The fin is a boundary-value problem,
 * T″ = m²(T − T∞), shot from the weld with RK4; the soaking block is the heat
 * equation marched on a grid; the small cooling body is its ODE stepped in
 * time. None of them uses cosh, erf or the exponential the generator wrote.
 */

/** Whether a worked-out quantity appears in the problem: tells a long strip (it checks mL) from one with an insulated tip. */
const mentions = (p: Problem, id: string) => p.quantities.some((q) => q.id === id);

/* ---------- The welded strip ---------- */

/**
 * The excess temperature θ(x) = T − T∞ along the strip, by shooting: leave
 * the weld at θ₀ with whatever slope makes the far end come out right. With
 * an insulated tip that is zero slope at the end; a long strip is shot
 * across a domain fifteen times 1/m long (plus the distance of interest)
 * and must arrive at θ = 0. The equation is linear, so two RK4 shots (one
 * leaving level, one leaving with unit slope) span every solution and fix
 * the slope at once; `shoot` would find the same slope by 200 rounds of
 * bisection, too slow for thousands of checked problems.
 */
function stripProfile(p: Problem, reachM = 0) {
  const h = si(p, "h");
  const k = si(p, "k");
  const width = si(p, "w");
  const thickness = si(p, "t");
  const perimeter = 2 * (width + thickness);
  const area = width * thickness;
  const mSquared = (h * perimeter) / (k * area);
  const excess = the(p, "T0") - the(p, "Tinf");
  const long = mentions(p, "mL");
  const length = long ? reachM + 15 / Math.sqrt(mSquared) : si(p, "L");
  const fin = (_x: number, y: number[]) => [y[1], mSquared * y[0]];
  const level = rk4(fin, [excess, 0], 0, length);
  const sloped = rk4(fin, [0, 1], 0, length);
  // The far condition on θ (long) or on θ′ (insulated tip), made zero by the right mix of the two shots.
  const at = long ? 0 : 1;
  const slope = -level[at] / sloped[at];
  const theta = (x: number) => rk4(fin, [excess, slope], 0, x)[0];
  return { theta, k, area, mSquared, excess, length };
}

const weldedFin: Oracle = (p) => {
  switch (p.asked.id) {
    case "Tx": {
      const x = si(p, "x");
      return the(p, "Tinf") + stripProfile(p, x).theta(x);
    }
    case "Ttip": {
      const { theta, length } = stripProfile(p);
      return the(p, "Tinf") + theta(length);
    }
    case "q": {
      // In steady state all the heat the strip sheds came in at the weld: Fourier's law there.
      const { theta, k, area } = stripProfile(p);
      return -k * area * derivative(theta, 0);
    }
    case "xSafe": {
      // Step the strip's ODE out from the weld with the shot slope until it has cooled to the safe temperature.
      const { theta, mSquared, excess, length } = stripProfile(p);
      const slope = derivative(theta, 0);
      const safeExcess = the(p, "Tsafe") - the(p, "Tinf");
      const x = rk4Until((_x, y) => [y[1], mSquared * y[0]], [excess, slope], (y) => y[0] - safeExcess, length);
      return inAskedUnit(p, x);
    }
    default:
      throw new Error(`welded-fin: no road to ${p.asked.id}`);
  }
};

/* ---------- Heat soaking into a thick block ---------- */

/** The temperature at depth x after time t, on a slab at least ten times √(αt) deep: deep enough to count as endless. */
function soakedTemperature(p: Problem, depth: number, seconds: number): number {
  const diffusivity = si(p, "alpha");
  const domain = Math.max(10 * Math.sqrt(diffusivity * seconds), 3 * depth);
  return slabTemperature({ diffusivity, L: domain, initial: the(p, "Ti"), face: the(p, "Ts"), time: seconds, at: depth, cells: 160 });
}

/** A root of a steadily changing f between lo and hi, closed in a fixed number of halvings (each try marches a whole grid). */
function halve(f: (x: number) => number, lo: number, hi: number, times: number): number {
  let [a, b] = [lo, hi];
  const rising = f(b) > f(a);
  for (let i = 0; i < times; i++) {
    const mid = (a + b) / 2;
    if (f(mid) > 0 === rising) b = mid;
    else a = mid;
  }
  return (a + b) / 2;
}

const transientSoak: Oracle = (p) => {
  const share = 0.005;
  switch (p.asked.id) {
    case "Tx":
      return { value: soakedTemperature(p, si(p, "x"), si(p, "time")), share };
    case "time": {
      // Search the time on a log scale, from a tenth of a second to a day.
      const depth = si(p, "x");
      const target = the(p, "Tx");
      const logTime = halve((u) => soakedTemperature(p, depth, Math.exp(u)) - target, Math.log(0.1), Math.log(86400), 26);
      return { value: inAskedUnit(p, Math.exp(logTime)), share };
    }
    case "x": {
      const seconds = si(p, "time");
      const target = the(p, "Tx");
      const reach = Math.sqrt(si(p, "alpha") * seconds);
      const depth = halve((x) => soakedTemperature(p, x, seconds) - target, 0, 6 * reach, 22);
      return { value: inAskedUnit(p, depth), share };
    }
    default:
      throw new Error(`transient-soak: no road to ${p.asked.id}`);
  }
};

/* ---------- A small body cooling as one ---------- */

/** hA ÷ (ρVc) from the body's own volume and surface: a ball, or a round rod (or coin) with both ends. */
function coolingRate(p: Problem): number {
  const d = si(p, "d");
  const ball = !mentions(p, "len");
  const volume = ball ? (Math.PI * d ** 3) / 6 : (Math.PI * d * d * si(p, "len")) / 4;
  const surface = ball ? Math.PI * d * d : Math.PI * d * si(p, "len") + (Math.PI * d * d) / 2;
  return (si(p, "h") * surface) / (the(p, "rho") * volume * the(p, "c"));
}

const lumpedCooling: Oracle = (p) => {
  const rate = coolingRate(p);
  const surroundings = the(p, "Tinf");
  const cooling = (_t: number, y: number[]) => [-rate * (y[0] - surroundings)];
  const start = [the(p, "Ti")];
  if (p.asked.id === "T") return rk4(cooling, start, 0, si(p, "time"))[0];
  if (p.asked.id === "time") {
    const target = the(p, "T");
    const seconds = rk4Until(cooling, start, (y) => y[0] - target, 20 / rate);
    return inAskedUnit(p, seconds);
  }
  throw new Error(`lumped-cooling: no road to ${p.asked.id}`);
};

/* ---------- A wall in layers ---------- */

type WallLayerSpec = { thickness: number; conductivity: number };

/** Cells in each layer: fine enough that the solve is exact for a steady straight-line drop, and cheap. */
const CELLS_PER_LAYER = 60;

/**
 * Steady conduction through layers, by finite volumes instead of summing
 * L ÷ k. Each layer is cut into cells, neighbouring cells are joined through
 * half a cell of each material, the two end cells are joined to the held face
 * temperatures through half a cell, and the cell temperatures come from a
 * tridiagonal solve. The heat flux is read off the first cell's link to the
 * hot face, and the temperature at the joint after `joint` layers off the
 * last cell before it.
 */
function layeredConduction(layers: WallLayerSpec[], hot: number, cold: number, joint: number): { flux: number; jointTemperature: number } {
  const cells = layers.flatMap((layer) => Array.from({ length: CELLS_PER_LAYER }, () => ({ size: layer.thickness / CELLS_PER_LAYER, k: layer.conductivity })));
  const n = cells.length;
  const faceLink = (i: number) => cells[i].k / (cells[i].size / 2);
  const link = (i: number) => 1 / (cells[i].size / (2 * cells[i].k) + cells[i + 1].size / (2 * cells[i + 1].k));
  const lower = new Array<number>(n).fill(0);
  const diagonal = new Array<number>(n).fill(0);
  const upper = new Array<number>(n).fill(0);
  const rhs = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const before = i === 0 ? faceLink(0) : link(i - 1);
    const after = i === n - 1 ? faceLink(n - 1) : link(i);
    diagonal[i] = before + after;
    if (i > 0) lower[i] = -before;
    if (i < n - 1) upper[i] = -after;
    if (i === 0) rhs[i] = faceLink(0) * hot;
    if (i === n - 1) rhs[i] = faceLink(n - 1) * cold;
  }
  // Thomas algorithm: forward sweep, then back substitution.
  for (let i = 1; i < n; i++) {
    const factor = lower[i] / diagonal[i - 1];
    diagonal[i] -= factor * upper[i - 1];
    rhs[i] -= factor * rhs[i - 1];
  }
  const temperature = new Array<number>(n).fill(0);
  temperature[n - 1] = rhs[n - 1] / diagonal[n - 1];
  for (let i = n - 2; i >= 0; i--) temperature[i] = (rhs[i] - upper[i] * temperature[i + 1]) / diagonal[i];
  const flux = faceLink(0) * (hot - temperature[0]);
  const lastBeforeJoint = joint * CELLS_PER_LAYER - 1;
  const jointTemperature = temperature[lastBeforeJoint] - flux / faceLink(lastBeforeJoint);
  return { flux, jointTemperature };
}

/** The wall as the problem states it; the layer whose thickness is missing (the one asked about) is left out as `undefined`. */
function statedLayers(p: Problem): { thickness: number | undefined; conductivity: number }[] {
  return [1, 2, 3].map((n) => ({ thickness: mentions(p, `L${n}`) ? si(p, `L${n}`) : undefined, conductivity: si(p, `k${n}`) }));
}

/** How many layers lie before the joint the question names: the one whose name follows "where the" in the question. */
function jointAfter(p: Problem): number {
  const question = p.question.map((run) => (typeof run === "string" ? run : run.text)).join("");
  const names = [1, 2, 3].map((n) => (p.quantities.find((q) => q.id === `L${n}`)?.label ?? "").replace(/^thickness of the /, ""));
  const first = names.findIndex((name) => question.includes(`where the ${name} meets`));
  if (first < 0) throw new Error(`${p.generator}: cannot tell which joint the question means`);
  return first + 1;
}

const compositeWall: Oracle = (p) => {
  const hot = the(p, "Th");
  const cold = the(p, "Tc");
  const layers = statedLayers(p);
  const solve = (thickness: number[], joint = 1) => layeredConduction(thickness.map((t, i) => ({ thickness: t, conductivity: layers[i].conductivity })), hot, cold, joint);
  switch (p.asked.id) {
    case "Q": {
      const thickness = layers.map((l) => l.thickness as number);
      return solve(thickness).flux * si(p, "length") * si(p, "height");
    }
    case "Tj": {
      const thickness = layers.map((l) => l.thickness as number);
      return solve(thickness, jointAfter(p)).jointTemperature;
    }
    case "thick": {
      const missing = layers.findIndex((l) => l.thickness === undefined);
      const wanted = the(p, "target");
      const fluxFor = (guess: number) => solve(layers.map((l, i) => (i === missing ? guess : (l.thickness as number)))).flux - wanted;
      return inAskedUnit(p, bisectRoot(fluxFor, 1e-4, 2));
    }
    default:
      throw new Error(`composite-wall: no road to ${p.asked.id}`);
  }
};

export const HEAT_TRANSFER_ORACLES: Record<string, Oracle> = {
  "university.heat.welded-fin": weldedFin,
  "university.heat.transient-soak": transientSoak,
  "university.heat.lumped-cooling": lumpedCooling,
  "university.heat.composite-wall": compositeWall,
};
