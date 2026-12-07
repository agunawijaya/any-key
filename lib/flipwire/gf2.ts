/*
 * Arithmetic with lamps. A lamp is either on or off, and pressing a switch
 * flips some of them: flipping twice is the same as not flipping at all. So a
 * board is a sum where 1 + 1 = 0 (the field mathematicians call GF(2)), and
 * "which presses light every lamp?" is a set of equations we can solve
 * exactly by elimination, then shrink to the fewest presses.
 *
 * Sets of lamps are bit sets packed into 32-bit words, so boards of any size
 * work the same way.
 */

export type Bits = Uint32Array;

export const bitsFor = (size: number): Bits => new Uint32Array(Math.ceil(size / 32) || 1);

export const getBit = (bits: Bits, i: number) => (bits[i >>> 5] >>> (i & 31)) & 1;

export function setBit(bits: Bits, i: number, on = true) {
  if (on) bits[i >>> 5] |= 1 << (i & 31);
  else bits[i >>> 5] &= ~(1 << (i & 31));
}

export const flipBit = (bits: Bits, i: number) => {
  bits[i >>> 5] ^= 1 << (i & 31);
};

export function xorInto(target: Bits, source: Bits) {
  for (let w = 0; w < target.length; w++) target[w] ^= source[w];
}

export function bitsOf(size: number, indices: Iterable<number>): Bits {
  const bits = bitsFor(size);
  for (const i of indices) flipBit(bits, i);
  return bits;
}

export function indicesOf(bits: Bits, size: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < size; i++) if (getBit(bits, i)) out.push(i);
  return out;
}

export function popcount(bits: Bits): number {
  let count = 0;
  for (let w = 0; w < bits.length; w++) {
    let v = bits[w];
    v = v - ((v >>> 1) & 0x55555555);
    v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
    count += (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
  }
  return count;
}

export const isZero = (bits: Bits) => bits.every((w) => w === 0);

/**
 * Presses that flip exactly `target`, as few as can be found.
 *
 * `effects[s]` is the set of lamps press `s` flips (over `lamps` lamps). The
 * answer is any particular solution plus a combination of the "quiet"
 * patterns, press sets that flip nothing at all. With few quiet patterns we
 * try every combination and keep the smallest; with many we improve greedily.
 */
export type Solution = { presses: number[]; quietPatterns: number; exact: boolean } | null;

/** Quiet patterns up to this many are searched exhaustively (2^n combinations). */
const EXHAUSTIVE_QUIET = 16;

export function solveFlips(effects: Bits[], lamps: number, target: Bits): Solution {
  const switches = effects.length;
  // One row per lamp: which presses touch it, and whether it must flip.
  const rows: { presses: Bits; flip: number }[] = [];
  for (let lamp = 0; lamp < lamps; lamp++) {
    const presses = bitsFor(switches);
    effects.forEach((effect, s) => getBit(effect, lamp) && setBit(presses, s));
    rows.push({ presses, flip: getBit(target, lamp) });
  }

  const pivotOf: number[] = [];
  let rank = 0;
  for (let s = 0; s < switches && rank < rows.length; s++) {
    const found = rows.findIndex((row, r) => r >= rank && getBit(row.presses, s));
    if (found < 0) continue;
    [rows[rank], rows[found]] = [rows[found], rows[rank]];
    rows.forEach((row, r) => {
      if (r !== rank && getBit(row.presses, s)) {
        xorInto(row.presses, rows[rank].presses);
        row.flip ^= rows[rank].flip;
      }
    });
    pivotOf[rank++] = s;
  }
  if (rows.slice(rank).some((row) => row.flip)) return null;

  const isPivot = new Set(pivotOf);
  const free = [...Array(switches).keys()].filter((s) => !isPivot.has(s));

  const particular = bitsFor(switches);
  for (let r = 0; r < rank; r++) if (rows[r].flip) setBit(particular, pivotOf[r]);

  // Each free press, set alone, with the pivots that cancel it: a quiet pattern.
  const quiet = free.map((f) => {
    const pattern = bitsFor(switches);
    setBit(pattern, f);
    for (let r = 0; r < rank; r++) if (getBit(rows[r].presses, f)) setBit(pattern, pivotOf[r]);
    return pattern;
  });

  let best = particular;
  let exact = true;
  if (quiet.length <= EXHAUSTIVE_QUIET) {
    let bestCount = popcount(best);
    const candidate = particular.slice();
    // Gray code: each step adds or removes one quiet pattern.
    for (let k = 1; k < 1 << quiet.length; k++) {
      xorInto(candidate, quiet[31 - Math.clz32(k & -k)]);
      const count = popcount(candidate);
      if (count < bestCount) {
        bestCount = count;
        best = candidate.slice();
      }
    }
  } else {
    exact = false;
    best = particular.slice();
    for (let improved = true; improved; ) {
      improved = false;
      for (const pattern of quiet) {
        const trial = best.slice();
        xorInto(trial, pattern);
        if (popcount(trial) < popcount(best)) {
          best = trial;
          improved = true;
        }
      }
    }
  }
  return { presses: indicesOf(best, switches), quietPatterns: quiet.length, exact };
}
