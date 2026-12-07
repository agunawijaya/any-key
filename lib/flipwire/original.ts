/*
 * The 1970s program, step for step, for the 1970s terminal and the checks.
 *
 * Its wiring is a formula of the puzzle's random number q: pressing n also
 * flips the slot given by the first decimal digit of a trigonometric
 * expression of q and n, and pressing the same number again right away uses
 * a second expression. The digit can be 0, and slot 0 is real but never
 * printed: the eleventh switch. Slot 0 also starts blank rather than X, and
 * nothing ever resets it.
 *
 * The flow of the original's press routine is kept exactly, including the
 * way a switch wired to itself ends up lit whatever it was before, and the
 * memory of the last press surviving a reset and a new puzzle.
 */

export const SLOTS = 11;
export const TEN = 10;
export const PRAISE_LIMIT = 12;

/** A slot shows "X" or "O"; slot 0 starts as "" because the program never sets it. */
export type Slot = "X" | "O" | "";

export type OriginalGame = {
  /** The puzzle's random number, 0 < q < 1. */
  q: number;
  slots: Slot[];
  /** The last number pressed; 0 before the first press of the run. Survives resets and new puzzles. */
  last: number;
  /** Presses this puzzle; a reset does not clear it. */
  count: number;
};

const frac = (r: number) => r - Math.floor(r);
const digit = (r: number) => Math.floor(10 * frac(r));

/** The slot pressing n also flips on its first press. */
export const firstPartner = (q: number, n: number) => digit(Math.tan(q + n / q - n) - Math.sin(q / n) + 336 * Math.sin(8 * n));

/** The slot pressing n flips when n was also the last number pressed. */
export const secondPartner = (q: number, n: number) => digit((0.592 * (1 / Math.tan(q / n + q))) / Math.sin(n * 2 + q) - Math.cos(n));

export type PartnerMap = { first: number[]; second: number[] };

/** Index n (1..10) of each list is that switch's partner slot; index 0 is unused. */
export function partnerMap(q: number): PartnerMap {
  const first = [0];
  const second = [0];
  for (let n = 1; n <= TEN; n++) {
    first.push(firstPartner(q, n));
    second.push(secondPartner(q, n));
  }
  return { first, second };
}

export function newPuzzle(q: number, last = 0): OriginalGame {
  const slots: Slot[] = ["", ...Array<Slot>(TEN).fill("X")];
  return { q, slots, last, count: 0 };
}

/** Another puzzle after a solve or an 11: new q, count back to 0, but slot 0 and the last press carry over. */
export function nextPuzzle(game: OriginalGame, q: number): OriginalGame {
  return { ...newPuzzle(q, game.last), slots: [game.slots[0], ...Array<Slot>(TEN).fill("X")] };
}

/** The 0 command: X's back in slots 1..10; the count, slot 0 and the last press stay. */
export function resetLine(game: OriginalGame): OriginalGame {
  return { ...game, slots: [game.slots[0], ...Array<Slot>(TEN).fill("X")] };
}

export type Entry =
  | { kind: "illegal" }
  | { kind: "reset" }
  | { kind: "new-puzzle" }
  | { kind: "subscript" }
  | { kind: "press"; n: number };

/** What a typed number means, before anything happens. */
export function readEntry(value: number): Entry {
  if (!Number.isFinite(value) || value !== Math.floor(value)) return { kind: "illegal" };
  if (value === 11) return { kind: "new-puzzle" };
  if (value > 11) return { kind: "illegal" };
  if (value === 0) return { kind: "reset" };
  // Nothing checks for negatives: the array lookup fails and the program stops.
  if (value < 0) return { kind: "subscript" };
  return { kind: "press", n: value };
}

export type PressOutcome = { game: OriginalGame; second: boolean; flipped: number[]; solved: boolean };

const flip = (s: Slot): Slot => (s === "O" ? "X" : "O");

/** One press of n (1..10), routed exactly as the original routes it. */
export function pressOriginal(game: OriginalGame, n: number): PressOutcome {
  const second = game.last === n;
  const partnerOf = second ? secondPartner : firstPartner;
  const slots = [...game.slots];
  const flipped = [n];
  slots[n] = flip(slots[n]);
  // A lit partner goes dark; if it is the pressed switch itself, the routine loops back and lights it again.
  for (;;) {
    const p = partnerOf(game.q, n);
    const wasLit = slots[p] === "O";
    slots[p] = flip(slots[p]);
    flipped.push(p);
    if (!(wasLit && p === n)) break;
  }
  const next = { ...game, slots, last: n, count: game.count + 1 };
  return { game: next, second, flipped, solved: isLineSolved(next) };
}

export const isLineSolved = (game: OriginalGame) => game.slots.slice(1).every((s) => s === "O");

export const praised = (game: OriginalGame) => game.count <= PRAISE_LIMIT;

/**
 * The fewest presses that solve puzzle q from a fresh line, given the last
 * number pressed before it (0 at the start of a run). Resets are free moves
 * in the search, since they cost no press.
 */
export function fewestPresses(q: number, last = 0): number | null {
  const map = partnerMap(q);
  const lastSlots = TEN + 1;
  const all = (1 << TEN) - 1;
  // Bit n - 1 is slot n lit. Slot 0 never matters to the verdict, so it is left out.
  const step = (mask: number, n: number, second: boolean) => {
    const p = (second ? map.second : map.first)[n];
    let next = mask ^ (1 << (n - 1));
    if (p === n) next |= 1 << (n - 1);
    else if (p !== 0) next ^= 1 << (p - 1);
    return next;
  };
  const seen = new Int16Array((all + 1) * lastSlots).fill(-1);
  const id = (mask: number, l: number) => mask * lastSlots + l;
  let frontier = [id(0, last)];
  seen[frontier[0]] = 0;
  for (let depth = 0; frontier.length; depth++) {
    const next: number[] = [];
    const visit = (state: number) => {
      if (seen[state] >= 0) return;
      seen[state] = depth + 1;
      next.push(state);
    };
    for (let k = 0; k < frontier.length; k++) {
      const state = frontier[k];
      const mask = Math.floor(state / lastSlots);
      const l = state % lastSlots;
      if (mask === all) return depth;
      // A reset costs nothing and keeps the last press: explore it at the same depth.
      const afterReset = id(0, l);
      if (seen[afterReset] < 0) {
        seen[afterReset] = depth;
        frontier.push(afterReset);
      }
      for (let n = 1; n <= TEN; n++) visit(id(step(mask, n, n === l), n));
    }
    frontier = next;
  }
  return null;
}
