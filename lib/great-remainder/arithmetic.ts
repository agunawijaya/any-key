/*
 * The arithmetic under every trick: remainders, and rebuilding a number
 * from its remainders (the Chinese remainder theorem). Whole numbers only;
 * `mod` is the mathematician's remainder, never negative.
 */

/** The remainder of `n` divided by `m`, from 0 to m − 1 even when n is negative. */
export const mod = (n: number, m: number) => ((n % m) + m) % m;

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

export const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

export const lcmOf = (values: readonly number[]) => values.reduce(lcm, 1);

/** True when no two moduli share a factor, so their remainders are independent. */
export function pairwiseCoprime(moduli: readonly number[]): boolean {
  for (let i = 0; i < moduli.length; i++) for (let j = i + 1; j < moduli.length; j++) if (gcd(moduli[i], moduli[j]) !== 1) return false;
  return true;
}

export const remaindersOf = (n: number, moduli: readonly number[]) => moduli.map((m) => mod(n, m));

/** The x with a·x ≡ 1 (mod m), for a coprime to m. */
export function inverse(a: number, m: number): number {
  let [oldR, r] = [mod(a, m), m];
  let [oldS, s] = [1, 0];
  while (r) {
    const q = Math.floor(oldR / r);
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1) throw new Error(`${a} has no inverse modulo ${m}`);
  return mod(oldS, m);
}

/**
 * The magic weights: for each modulus, the number that leaves remainder 1
 * by it and 0 by all the others. For 3, 5 and 7 they are 70, 21 and 15, the
 * numbers the 1978 program multiplies by.
 */
export function weightsFor(moduli: readonly number[]): number[] {
  const product = moduli.reduce((p, m) => p * m, 1);
  return moduli.map((m) => {
    const others = product / m;
    return others * inverse(others, m);
  });
}

/**
 * The one number from 0 to (product − 1) with the given remainders, built the
 * way the trick does it: add up remainder × weight, then take away the product
 * as often as it fits. The moduli must be pairwise coprime.
 */
export function rebuild(remainders: readonly number[], moduli: readonly number[]): number {
  const product = moduli.reduce((p, m) => p * m, 1);
  const weights = weightsFor(moduli);
  return mod(
    remainders.reduce((sum, r, i) => sum + r * weights[i], 0),
    product,
  );
}

/** Is `r` a remainder `m` can leave? */
export const possibleRemainder = (r: number, m: number) => Number.isInteger(r) && r >= 0 && r < m;
