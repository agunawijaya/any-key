import type { Problem } from "../../types";
import { inAskedUnit, si, the, type Oracle } from "..";

/*
 * Heat, the long way round. The welded bar is relaxed on a grid until it
 * stops changing and the answer is read off the grid, never from the
 * straight-line formula. The warming problems are run as a simulation: the
 * heater's energy goes in a slice at a time and the temperature is tracked.
 */

const hasQuantity = (p: Problem, id: string) => p.quantities.some((q) => q.id === id && q.role !== "between" && q.role !== "asked");

/* ---------- The welded bar ---------- */

const BAR_NODES = 60;

/**
 * The steady temperatures along a bar held at `hot` at node 0 and `air` at the
 * last node: every inner node settles to the mean of its two neighbours, which
 * is what the steady heat equation says in one dimension.
 */
function relaxBar(hot: number, air: number): number[] {
  const t = Array.from({ length: BAR_NODES + 1 }, () => air);
  t[0] = hot;
  const tolerance = 1e-11 * Math.max(1, Math.abs(hot - air));
  for (let sweep = 0; sweep < 400_000; sweep++) {
    let change = 0;
    for (let i = 1; i < BAR_NODES; i++) {
      const settled = (t[i - 1] + t[i + 1]) / 2;
      change = Math.max(change, Math.abs(settled - t[i]));
      t[i] = settled;
    }
    if (change < tolerance) break;
  }
  return t;
}

/** The temperature at a share (0 to 1) of the way along, read between the two nearest nodes. */
function temperatureAt(grid: number[], share: number): number {
  const at = share * BAR_NODES;
  const i = Math.min(BAR_NODES - 1, Math.floor(at));
  return grid[i] + (grid[i + 1] - grid[i]) * (at - i);
}

/** The share of the way along where the grid first falls to `wanted`. */
function shareWhereTemperatureIs(grid: number[], wanted: number): number {
  for (let i = 0; i < BAR_NODES; i++) {
    if ((grid[i] - wanted) * (grid[i + 1] - wanted) <= 0) return (i + (grid[i] - wanted) / (grid[i] - grid[i + 1])) / BAR_NODES;
  }
  throw new Error("the grid never reaches that temperature");
}

/** The cross-section in square metres, from whichever way the story gave it. */
function crossSection(p: Problem): number {
  return hasQuantity(p, "section") ? si(p, "section") : si(p, "width") * si(p, "thickness");
}

const weldedBar: Oracle = (p) => {
  const grid = relaxBar(si(p, "hot"), si(p, "air"));
  const length = si(p, "length");
  if (p.asked.id === "temp") return temperatureAt(grid, si(p, "spot") / length);
  if (p.asked.id === "position") return inAskedUnit(p, shareWhereTemperatureIs(grid, si(p, "target")) * length);
  const gradient = (grid[0] - grid[1]) / (length / BAR_NODES);
  return the(p, "k") * crossSection(p) * gradient;
};

/* ---------- Warming ---------- */

/** Slice lengths: fine enough that the last partial slice is a rounding error. */
const SLICE_SECONDS = 0.05;

type Heating = { mass: number; c: number; start: number };

const heatingOf = (p: Problem): Heating => ({ mass: si(p, "mass"), c: the(p, "c"), start: the(p, "start") });

/**
 * Feeds `power` watts into a body in slices until it reaches `target`;
 * returns the seconds and joules spent. The last slice is cut short so the
 * body arrives exactly.
 */
function warmUntil({ mass, c, start }: Heating, power: number, target: number): { seconds: number; joules: number } {
  let temperature = start;
  let seconds = 0;
  let joules = 0;
  const perSlice = power * SLICE_SECONDS;
  while (target - temperature > 1e-9) {
    const needed = (target - temperature) * mass * c;
    const given = Math.min(perSlice, needed);
    joules += given;
    seconds += (given / perSlice) * SLICE_SECONDS;
    temperature += given / (mass * c);
  }
  return { seconds, joules };
}

/** The temperature after `seconds` of a steady `power`, in slices. */
function warmFor({ mass, c, start }: Heating, power: number, seconds: number): number {
  const slices = Math.round(seconds / SLICE_SECONDS);
  let temperature = start;
  for (let i = 0; i < slices; i++) temperature += (power * SLICE_SECONDS) / (mass * c);
  return temperature;
}

/** Ice at its melting point: the heater's slices first melt it, a share at a time, then warm the water. */
function meltAndWarmSeconds(p: Problem): number {
  const mass = si(p, "mass");
  const power = si(p, "power");
  const latent = si(p, "latent");
  let melted = 0;
  let seconds = 0;
  const meltPerSlice = (power * SLICE_SECONDS) / (mass * latent);
  while (1 - melted > 1e-12) {
    const share = Math.min(meltPerSlice, 1 - melted);
    melted += share;
    seconds += (share / meltPerSlice) * SLICE_SECONDS;
  }
  const water = warmUntil({ mass, c: the(p, "c"), start: 0 }, power, the(p, "target"));
  return seconds + water.seconds;
}

/** An energy question has no heater in it: a notional 1 kW does the work and the joules it spends are the answer. */
const NOTIONAL_POWER = 1000;

const warming: Oracle = (p) => {
  if (hasQuantity(p, "latent")) return inAskedUnit(p, meltAndWarmSeconds(p));
  const heating = heatingOf(p);
  if (p.asked.id === "final") return warmFor(heating, si(p, "power"), si(p, "duration"));
  if (p.asked.id === "energy") return inAskedUnit(p, warmUntil(heating, NOTIONAL_POWER, the(p, "target")).joules);
  return inAskedUnit(p, warmUntil(heating, si(p, "power"), the(p, "target")).seconds);
};

export const HEAT_ORACLES: Record<string, Oracle> = {
  "high.heat.welded-bar": weldedBar,
  "high.heat.warming": warming,
};
