import { inAskedUnit, si, the, type Oracle } from "..";
import { bisectRoot, rk4, rk4Until } from "../numeric";

/*
 * Differential equations, checked by stepping the equation itself with
 * Runge-Kutta. The generators use the closed forms (an exponential, a
 * logistic curve); here nothing but dT/dt and dP/dt is used, and a rate
 * constant is found by searching for the one whose stepped solution passes
 * through the stated reading.
 */

const hasQuantity = (p: Parameters<Oracle>[0], id: string) => p.quantities.some((q) => q.id === id);

/** The cooling rate k for which stepping dT/dt = −k(T − ambient) from `from` for `span` seconds lands on `to`. */
function fitCoolingRate(ambient: number, from: number, to: number, span: number): number {
  const landing = (k: number) => rk4((_, y) => [-k * (y[0] - ambient)], [from], 0, span, 200)[0] - to;
  return bisectRoot(landing, 1e-9 / span, 60 / span);
}

const newtonCooling: Oracle = (p) => {
  const ambient = si(p, "ambient");
  const start = si(p, "start");
  const reading = si(p, "reading");
  const spacing = si(p, "spacing");
  const cooling = (k: number) => (_: number, y: number[]) => [-k * (y[0] - ambient)];

  if (hasQuantity(p, "later")) {
    const k = fitCoolingRate(ambient, start, reading, spacing);
    return rk4(cooling(k), [start], 0, si(p, "later"), 2000)[0];
  }
  if (hasQuantity(p, "target")) {
    const k = fitCoolingRate(ambient, start, reading, spacing);
    const target = si(p, "target");
    return inAskedUnit(p, rk4Until(cooling(k), [start], (y) => y[0] - target, 80 / k));
  }
  // The two readings fix k; then the cooling is stepped from the starting temperature until it passes the first reading.
  const k = fitCoolingRate(ambient, reading, si(p, "reading2"), spacing);
  return inAskedUnit(p, rk4Until(cooling(k), [start], (y) => y[0] - reading, 80 / k));
};

const logistic: Oracle = (p) => {
  const start = si(p, "start");
  const limit = si(p, "limit");
  const growth = si(p, "growth");
  const slowing = (_: number, y: number[]) => [growth * y[0] * (1 - y[0] / limit)];

  if (hasQuantity(p, "time")) return inAskedUnit(p, rk4(slowing, [start], 0, si(p, "time"), 4000)[0]);
  const target = si(p, "target");
  return inAskedUnit(p, rk4Until(slowing, [start], (y) => target - y[0], 40 / growth));
};

/** Torricelli's law stepped as it stands, dh/dt = −(a ÷ A)√(2gh), with the hole's and the tank's areas from their widths. */
function drainOracle(p: Parameters<Oracle>[0]) {
  const ratio = (si(p, "hole") / si(p, "width")) ** 2;
  const g = si(p, "g");
  const h0 = si(p, "h0");
  const falling = (_: number, y: number[]) => [-ratio * Math.sqrt(2 * g * Math.max(y[0], 0))];
  if (p.asked.id === "depth") return rk4(falling, [h0], 0, si(p, "time"), 4000)[0];
  const stop = p.asked.id === "minutes" && hasQuantity(p, "h1") ? si(p, "h1") : 1e-9;
  const scale = Math.sqrt(h0) / (ratio * Math.sqrt(2 * g));
  return { value: inAskedUnit(p, rk4Until(falling, [h0], (y) => y[0] - stop, 3 * scale, 40000)), share: 0.004 };
}

/** A well-stirred tank: the salt in it, stepped as inflow less outflow, with the concentration read from the salt. */
function mixOracle(p: Parameters<Oracle>[0]) {
  const volume = the(p, "volume");
  const flow = the(p, "flow");
  const inflow = the(p, "cin");
  const salt = (_: number, y: number[]) => [flow * inflow - (flow * y[0]) / volume];
  const start = [the(p, "c0") * volume];
  if (p.asked.id === "wait") return rk4Until(salt, start, (y) => the(p, "goal") * volume - y[0], 40 * (volume / flow));
  const now = rk4(salt, start, 0, the(p, "time"), 4000)[0];
  return p.asked.id === "salt" ? now / 1000 : now / volume;
}

/** A parent decaying into a daughter that decays too, both stepped together. */
function chainOracle(p: Parameters<Oracle>[0]) {
  const [first, second] = [si(p, "l1"), si(p, "l2")];
  const pair = (_: number, y: number[]) => [-first * y[0], first * y[0] - second * y[1]];
  const start = [si(p, "N0"), 0];
  if (p.asked.id === "amount" && hasQuantity(p, "time")) return inAskedUnit(p, rk4(pair, start, 0, si(p, "time"), 4000)[1]);
  // The peak: where the daughter stops growing, found as the root of its own slope along the stepped path.
  const slope = (t: number) => {
    const [a, b] = rk4(pair, start, 0, t, 2000);
    return first * a - second * b;
  };
  const top = 12 / first;
  const peakTime = bisectRoot(slope, 1e-6 / second, top);
  return p.asked.id === "peak" ? inAskedUnit(p, peakTime) : inAskedUnit(p, rk4(pair, start, 0, peakTime, 4000)[1]);
}

const FLOWS: Oracle = (p) => (p.frame === "mix" ? mixOracle(p) : p.frame === "chain" ? chainOracle(p) : drainOracle(p));

export const DIFFERENTIAL_EQUATIONS_ORACLES: Record<string, Oracle> = {
  "university.ode.newton-cooling": newtonCooling,
  "university.ode.logistic": logistic,
  "university.ode.draining-and-mixing": FLOWS,
};
