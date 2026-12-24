import { the, type Oracle } from "..";

/*
 * Two ways to the answers of the linear problems, neither of them
 * elimination: counting every possible split, and stepping the count one at
 * a time until the totals meet.
 */

const CLOSE = 1e-6;

/** Every whole-number split of the total between two kinds, tried until the money (or weight) fits. */
const howManyOfEach: Oracle = (p) => {
  const n = the(p, "total");
  const [priceA, priceB, sum] = [the(p, "priceA"), the(p, "priceB"), the(p, "sum")];
  for (let a = 0; a <= n; a++) {
    const b = n - a;
    if (Math.abs(priceA * a + priceB * b - sum) < CLOSE) return p.asked.id === "countA" ? a : b;
  }
  throw new Error("no split of the total fits the money");
};

/**
 * Tries prices for the first kind in half-unit steps; the first order then
 * fixes the second kind's price, and the answer is the pair the second order
 * also agrees with.
 */
const priceOfOne: Oracle = (p) => {
  const [a1, b1, a2, b2] = [the(p, "a1"), the(p, "b1"), the(p, "a2"), the(p, "b2")];
  const [sum1, sum2] = [the(p, "sum1"), the(p, "sum2")];
  for (let priceA = 0; priceA <= sum1 / a1; priceA += 0.5) {
    const priceB = (sum1 - a1 * priceA) / b1;
    if (priceB > 0 && Math.abs(a2 * priceA + b2 * priceB - sum2) < CLOSE) return p.asked.id === "priceA" ? priceA : priceB;
  }
  throw new Error("no pair of prices fits both orders");
};

const twoPrices: Oracle = (p) => (p.quantities.some((q) => q.id === "total") ? howManyOfEach(p) : priceOfOne(p));

/** Sells or hires one more at a time until the takings cover the costs; or adds up the profit item by item. */
const marginOracle: Oracle = (p) => {
  const [fixed, cost, price] = [the(p, "fixed"), the(p, "cost"), the(p, "price")];
  if (p.asked.id === "profit") {
    const sold = the(p, "sold");
    let profit = -fixed;
    for (let i = 0; i < sold; i++) profit += price - cost;
    return profit;
  }
  for (let n = 1; n < 100000; n++) if (price * n - cost * n - fixed >= -CLOSE) return n;
  throw new Error("never breaks even");
};

/** Steps the count up from nothing until the plan that started cheaper has caught up with the other. */
const plansOracle: Oracle = (p) => {
  const [feeA, rateA, feeB, rateB] = [the(p, "feeA"), the(p, "rateA"), the(p, "feeB"), the(p, "rateB")];
  const cheaperAtStart = feeA < feeB;
  for (let count = 0; count < 100000; count++) {
    const a = feeA + rateA * count;
    const b = feeB + rateB * count;
    if (cheaperAtStart ? a >= b - CLOSE : a <= b + CLOSE) return p.asked.id === "charge" ? a : count;
  }
  throw new Error("the plans never meet");
};

export const LINEAR_SIMULTANEOUS_ORACLES: Record<string, Oracle> = {
  "high.simultaneous.two-prices": twoPrices,
  "high.linear.break-even": (p) => (p.quantities.some((q) => q.id === "feeA") ? plansOracle(p) : marginOracle(p)),
};
