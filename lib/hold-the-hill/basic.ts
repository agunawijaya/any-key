import { createRng } from "../kit/rng";
import { FRESH_SEED, nextRandom, single } from "../mugwump-co/msbasic";

/*
 * The little of GW-BASIC the 1982 artillery program leans on: single-precision
 * arithmetic, INT, the rounding of fractional array subscripts, and the random
 * number generator. Every figure the engine computes goes through `single` so
 * the flights match the program's step for step.
 */

export { single };

/** INT in BASIC rounds toward minus infinity. */
export const bint = Math.floor;

/**
 * The program's degree constant. It was meant to be pi / 180 (0.0174533) but two
 * digits are swapped, so every angle is read about 1.7% too large. The shells
 * of the original fly with that error, and so do ours.
 */
export const DEGREE_1982 = single(0.017745329);

/**
 * A fractional number used as an array subscript is rounded to the nearest
 * whole number. Halves go away from zero until a run of the real interpreter
 * says otherwise; this is the only place that choice is made.
 */
export function subscript(x: number): number {
  return x < 0 ? -Math.floor(-x + 0.5) : Math.floor(x + 0.5);
}

const STATE_SIZE = 2 ** 24;

/**
 * RANDOMIZE with a single-precision number. The interpreter keeps singles in the
 * old Microsoft binary layout, so the number's bytes are taken in that layout:
 * three mantissa bytes (the third also holds the sign) and an exponent that is
 * two above the IEEE one. The low bytes and the high bytes are each folded
 * together into a signed 16-bit value, which moves the generator by that many
 * steps of 4455680 from where one ordinary draw would have left it.
 * Verified against the unmodified program in PC-BASIC (tests/fixtures/hold-the-hill-1982.json).
 */
export function randomizeSeed(value: number, state = FRESH_SEED): number {
  const bits = new DataView(new ArrayBuffer(4));
  bits.setFloat32(0, value);
  const ieee = bits.getUint32(0);
  const exponent = (ieee >>> 23) & 0xff;
  const sign = ieee >>> 31;
  const mantissa = ieee & 0x7fffff;
  const isZero = exponent === 0;
  const b0 = mantissa & 0xff;
  const b1 = (mantissa >>> 8) & 0xff;
  const b2 = isZero ? 0 : (sign << 7) | (mantissa >>> 16);
  const b3 = isZero ? 0 : exponent + 2;
  const folded = (((b3 ^ b1) << 8) | (b2 ^ b0)) & 0xffff;
  const n = folded >= 0x8000 ? folded - 0x10000 : folded;
  const advanced = ((state & 255) * 214013 + 2531011) % STATE_SIZE;
  return (((advanced + n * 4455680) % STATE_SIZE) + STATE_SIZE) % STATE_SIZE;
}

/** RND(1): the next number in [0, 1), and where the generator stands. */
export type Random = { next(): number; state(): number };

/** The 24-bit generator of Microsoft BASIC, started from a state number. */
export function msBasicRandom(seed: number): Random {
  let current = seed;
  return {
    next() {
      const drawn = nextRandom(current);
      current = drawn.seed;
      return drawn.value;
    },
    state: () => current,
  };
}

/** The kit's seeded stream for the modern modes; `state` counts the draws made. */
export function kitRandom(seed: string): Random {
  const rng = createRng(seed);
  let draws = 0;
  return {
    next() {
      draws += 1;
      return rng.float();
    },
    state: () => draws,
  };
}
