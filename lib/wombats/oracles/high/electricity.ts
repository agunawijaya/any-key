import type { Problem } from "../../types";
import { bisectRoot } from "../numeric";
import { inAskedUnit, si, the, type Oracle } from "..";

/*
 * Electricity, the long way round. A single loop is solved as a node-voltage
 * problem (each node settles to the conductance-weighted mean of its
 * neighbours) instead of adding resistances; a resistance read from a meter
 * is found by bisection on the meter's reading; parallel currents are summed
 * branch by branch; and energy is the power added up slice by slice.
 */

const has = (p: Problem, id: string) => p.quantities.some((q) => q.id === id && q.role !== "between" && q.role !== "asked");

/** The resistors of a loop that the story states, in order: r1, r2, r3. */
const statedResistances = (p: Problem): number[] => ["r1", "r2", "r3"].filter((id) => has(p, id)).map((id) => si(p, id));

type Loop = { current: number; drops: number[] };

/**
 * A battery of `volts` driving resistors in a line to ground. The node
 * voltages between them are relaxed until every node is the mean of its
 * neighbours weighted by conductance, then the current and each drop are
 * read off the nodes.
 */
function solveLoop(volts: number, ohms: number[]): Loop {
  const nodes = [volts, ...ohms.slice(1).map(() => volts / 2), 0];
  for (let sweep = 0; sweep < 100_000; sweep++) {
    let change = 0;
    for (let i = 1; i < ohms.length; i++) {
      const up = 1 / ohms[i - 1];
      const down = 1 / ohms[i];
      const settled = (up * nodes[i - 1] + down * nodes[i + 1]) / (up + down);
      change = Math.max(change, Math.abs(settled - nodes[i]));
      nodes[i] = settled;
    }
    if (change < 1e-13 * Math.max(1, volts)) break;
  }
  return { current: (nodes[0] - nodes[1]) / ohms[0], drops: ohms.map((_, i) => nodes[i] - nodes[i + 1]) };
}

/** Finds the one resistance that makes a meter reading come out as stated, by bisection. */
function resistanceThatReads(read: (unknown: number) => number, wanted: number): number {
  return bisectRoot((unknown) => read(unknown) - wanted, 1e-6, 1e9);
}

const seriesOracle: Oracle = (p) => {
  const volts = si(p, "volts");
  if (p.asked.id === "r2") {
    const known = si(p, "r1");
    const loopWith = (unknown: number) => solveLoop(volts, [known, unknown]);
    // The meter reads either the loop's current (an ammeter) or the voltage across the known resistor (a voltmeter).
    const readsCurrent = p.quantities.find((q) => q.id === "reading")?.unit === "A";
    const read = (r: number) => (readsCurrent ? loopWith(r).current : loopWith(r).drops[0]);
    return inAskedUnit(p, resistanceThatReads(read, si(p, "reading")));
  }
  const loop = solveLoop(volts, statedResistances(p));
  if (p.asked.id === "current") return inAskedUnit(p, loop.current);
  return inAskedUnit(p, loop.drops[Number(p.asked.id.replace("drop", "")) - 1]);
};

/* ---------- Side by side ---------- */

/** One minute at a time: the energy is the power added up over the slices. */
const SLICE_SECONDS = 60;

const JOULES_PER_KWH = 3.6e6;

const statedPowers = (p: Problem): number[] => ["p1", "p2", "p3"].filter((id) => has(p, id)).map((id) => si(p, id));

/** The energy in kilowatt-hours used by devices of the stated powers over the stated hours, slice by slice. */
function energyOverTime(p: Problem): number {
  const powers = statedPowers(p);
  const slices = Math.round(si(p, "hours") / SLICE_SECONDS);
  let joules = 0;
  for (let slice = 0; slice < slices; slice++) for (const power of powers) joules += power * SLICE_SECONDS;
  return joules / JOULES_PER_KWH;
}

const parallelOracle: Oracle = (p) => {
  if (p.asked.id === "current") {
    const volts = si(p, "volts");
    const branches = has(p, "r1") ? statedResistances(p).map((r) => volts / r) : statedPowers(p).map((power) => power / volts);
    let total = 0;
    for (const branch of branches) total += branch;
    return inAskedUnit(p, total);
  }
  if (p.asked.id === "power") {
    const current = si(p, "volts") / si(p, "r");
    return inAskedUnit(p, current * current * si(p, "r"));
  }
  if (p.asked.id === "energy") return inAskedUnit(p, energyOverTime(p) * JOULES_PER_KWH);
  return energyOverTime(p) * the(p, "price");
};

export const ELECTRICITY_ORACLES: Record<string, Oracle> = {
  "high.electricity.series": seriesOracle,
  "high.electricity.parallel-power": parallelOracle,
};
