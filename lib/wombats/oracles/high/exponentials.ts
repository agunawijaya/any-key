import { inAskedUnit, si, the, type Oracle } from "..";
import { bisectRoot, rk4, rk4Until } from "../numeric";

/*
 * Growth and decay without the closed forms: interest applied one period at
 * a time, doubling and half-life by stepping y′ = ky with Runge–Kutta, and
 * the half-life from two readings by searching for the rate that links them.
 */

/** The amount after each period of growth, until `done` says stop; the number of periods taken. */
function periodsUntil(start: number, factor: number, done: (amount: number) => boolean): number {
  let amount = start;
  let periods = 0;
  while (!done(amount) && periods < 100000) {
    amount *= factor;
    periods++;
  }
  return periods;
}

/** The yearly or monthly growth factor, from the problem's yearly rate. */
const factorOf = (rate: number, perYear: number) => 1 + rate / 100 / perYear;

const wholePeriods: Oracle = (p) => {
  const perYear = p.frame === "bank-monthly" ? 12 : 1;
  const factor = factorOf(the(p, "rate"), perYear);
  const start = the(p, "start");
  if (p.asked.id === "whole") return periodsUntil(start, factor, (amount) => amount > the(p, "goal"));
  let amount = start;
  for (let period = 0; period < the(p, "time") * perYear; period++) amount *= factor;
  return amount;
};

/** y′ = (ln 2 ÷ T) y, stepped, for a number that doubles every T seconds. */
const doublingRate = (p: Parameters<Oracle>[0]) => Math.LN2 / si(p, "double");

const doubling: Oracle = (p) => {
  const rate = doublingRate(p);
  const growth = (_t: number, y: number[]) => [rate * y[0]];
  if (p.asked.id === "final") return rk4(growth, [the(p, "start")], 0, si(p, "time"))[0];
  const seconds = rk4Until(growth, [the(p, "start")], (y) => y[0] - the(p, "goal"), 200 * si(p, "double"));
  return inAskedUnit(p, seconds);
};

/** A half-life problem's amounts, as a quantity of its own: temperatures fall towards the room's, so only the excess decays. */
const floorOf = (p: Parameters<Oracle>[0]) => (p.quantities.some((q) => q.id === "room") ? the(p, "room") : 0);

const decaying = (halfSeconds: number) => (_t: number, y: number[]) => [(-Math.LN2 / halfSeconds) * y[0]];

const halfLife: Oracle = (p) => {
  const floor = floorOf(p);
  if (p.asked.id === "left" || p.asked.id === "temp") {
    const start = p.asked.id === "temp" ? the(p, "tea") - floor : the(p, "start");
    return floor + rk4(decaying(si(p, "half")), [start], 0, si(p, "time"))[0];
  }
  if (p.asked.id === "wait") {
    const start = p.quantities.some((q) => q.id === "tea") ? the(p, "tea") - floor : the(p, "start");
    const level = (p.quantities.some((q) => q.id === "goal") ? the(p, "goal") : the(p, "target")) - floor;
    return inAskedUnit(p, rk4Until(decaying(si(p, "half")), [start], (y) => y[0] - level, 200 * si(p, "half")));
  }
  const [first, second] = [the(p, "first") - floor, the(p, "second") - floor];
  const span = si(p, "span");
  // The half-life is the one for which stepping the first reading forward lands on the second.
  const gap = (halfSeconds: number) => rk4(decaying(halfSeconds), [first], 0, span, 2000)[0] - second;
  return inAskedUnit(p, bisectRoot(gap, span * 0.01, span * 1000));
};

export const EXPONENTIALS_ORACLES: Record<string, Oracle> = {
  "high.exponential.growth": (p) => (p.frame === "dish" || p.frame === "dough" ? doubling(p) : wholePeriods(p)),
  "high.exponential.half-life": halfLife,
};
