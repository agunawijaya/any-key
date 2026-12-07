/*
 * The little of Microsoft BASIC that the 1970s Mugwump and Hurkle lean on:
 * single-precision numbers, the random number generator (neither program
 * calls RANDOMIZE, so every fresh load starts the same sequence), and how
 * INPUT reads a line of numbers. Checked against the unmodified programs run
 * in PC-BASIC, a GW-BASIC interpreter (tests/fixtures/mugwump-co-1970s.json).
 */

/** Every number in these programs is single precision. */
export const single = Math.fround;

/** The generator's state when a program has just been loaded. */
export const FRESH_SEED = 5228370;

/** RND with a positive argument: the next number in the sequence, and the state after it. */
export function nextRandom(seed: number): { value: number; seed: number } {
  const next = (seed * 214013 + 2531011) % 2 ** 24;
  return { value: single(next / 2 ** 24), seed: next };
}

/** INT(n * RND(1)): a whole number from 0 to n - 1, and the state after it. */
export function randomBelow(n: number, seed: number): { value: number; seed: number } {
  const r = nextRandom(seed);
  return { value: Math.floor(single(n * r.value)), seed: r.seed };
}

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)([eEdD][+-]?\d+)?$/;

/**
 * A line typed at `INPUT A, B`: exactly that many fields, split at commas,
 * each trimmed, an empty field counting as 0. Anything else (too few, too
 * many, not a number) is refused and the question asked again.
 */
export function readNumbers(typed: string, count: number): number[] | null {
  const fields = typed.split(",").map((f) => f.trim());
  if (fields.length !== count) return null;
  const values: number[] = [];
  for (const field of fields) {
    if (field === "") values.push(0);
    else if (NUMBER.test(field)) values.push(single(Number(field.replace(/[dD]/, "e"))));
    else return null;
  }
  return values;
}

/** A number as the program would print it: up to seven significant digits, no trailing zeros. */
export const shown = (n: number) => String(Number(n.toPrecision(7)));
