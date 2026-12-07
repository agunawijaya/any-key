import { ORIGINAL_ODDS, THROW_STYLES, type Odds, type ThrowStyle } from "./odds";

/*
 * Clutch plays by the numbers. For a two-seat race to the target it knows,
 * for every pair of scores and for whichever of the two throws first in the
 * round, the chance of winning with each throw if both sides play their best
 * from then on. That is a small table, filled in by value iteration once.
 *
 * The rules it solves are Dart Dare's own: the round is finished before
 * anyone wins, the higher score over the line takes it, and a tie counts as
 * half a win. Scores are in tens; anything past target + 40 cannot happen.
 */

const UNIT = 10;
const OUTCOMES = [40, 30, 20, 10, 0] as const;

type Table = {
  target: number;
  /** first[a][b]: the first thrower's chance with `a` against `b`, both under the target, before either throws. */
  first: number[][];
  /** second[a][b]: the second thrower's chance with `b`, after the first has reached `a` (possibly over the line). */
  second: number[][];
};

const tables = new Map<string, Table>();

function shares(odds: Odds): [number, number][] {
  return OUTCOMES.map((p) => [p / UNIT, odds[p] / 100] as [number, number]).filter(([, chance]) => chance > 0);
}

/** The second thrower's chance once the round is done, scores `a` (first) and `b` (second). */
function settle(a: number, b: number, target: number, nextRound: (a: number, b: number) => number): number {
  const aOver = a >= target;
  const bOver = b >= target;
  if (!aOver && !bOver) return 1 - nextRound(a, b);
  if (aOver && bOver) return b > a ? 1 : b === a ? 0.5 : 0;
  return bOver ? 1 : 0;
}

function solve(target: number, styles: readonly ThrowStyle[]): Table {
  const t = target / UNIT;
  const top = t + 4;
  const options = styles.map((s) => shares(ORIGINAL_ODDS[s]));
  const first = Array.from({ length: t }, () => new Array<number>(t).fill(0.5));
  const second = Array.from({ length: top + 1 }, () => new Array<number>(t).fill(0.5));
  const nextRound = (a: number, b: number) => first[a][b];

  for (let sweep = 0; sweep < 400; sweep++) {
    let change = 0;
    for (let a = top; a >= 0; a--) {
      for (let b = t - 1; b >= 0; b--) {
        let best = 0;
        for (const outcomes of options) {
          let chance = 0;
          for (const [q, share] of outcomes) chance += share * settle(a, b + q, t, nextRound);
          best = Math.max(best, chance);
        }
        change = Math.max(change, Math.abs(best - second[a][b]));
        second[a][b] = best;
      }
    }
    for (let a = t - 1; a >= 0; a--) {
      for (let b = t - 1; b >= 0; b--) {
        let best = 0;
        for (const outcomes of options) {
          let chance = 0;
          for (const [p, share] of outcomes) chance += share * (1 - second[a + p][b]);
          best = Math.max(best, chance);
        }
        change = Math.max(change, Math.abs(best - first[a][b]));
        first[a][b] = best;
      }
    }
    if (change < 1e-12) break;
  }
  return { target, first, second };
}

function tableFor(target: number, styles: readonly ThrowStyle[]): Table {
  const key = `${target}/${styles.join(",")}`;
  let table = tables.get(key);
  if (!table) {
    table = solve(target, styles);
    tables.set(key, table);
  }
  return table;
}

const toUnits = (score: number) => Math.floor(score / UNIT);

export type ClutchView = {
  /** The chance of winning with each throw, from here, if both sides play their best. */
  chances: Record<ThrowStyle, number>;
  best: ThrowStyle;
};

/**
 * Clutch's reading of a duel: its score, the rival's, and whether the rival
 * has already thrown this round. With `styles` the 1978 program's two
 * working throws can be solved too.
 */
export function clutchView(mine: number, theirs: number, theyHaveThrown: boolean, target: number, styles: readonly ThrowStyle[] = THROW_STYLES): ClutchView {
  const table = tableFor(target, styles);
  const t = target / UNIT;
  const me = Math.min(toUnits(mine), t - 1);
  const them = Math.min(toUnits(theirs), t + 4);
  const chances = {} as Record<ThrowStyle, number>;
  for (const style of styles) {
    let chance = 0;
    for (const [p, share] of shares(ORIGINAL_ODDS[style])) {
      chance += share * (theyHaveThrown ? settle(them, me + p, t, (a, b) => table.first[a][b]) : 1 - table.second[me + p][Math.min(them, t - 1)]);
    }
    chances[style] = chance;
  }
  // Near-equal chances go to the steadier throw: Clutch only gambles when the numbers say so. When every
  // chance is tiny (far behind), it still takes the throw that gives the most of it.
  const order: ThrowStyle[] = ["controlled", "underarm", "fast"];
  const better = (a: ThrowStyle, b: ThrowStyle) => chances[b] > chances[a] + 0.002 || (chances[a] < 0.02 && chances[b] > chances[a] * 1.05);
  const best = order.filter((s) => styles.includes(s)).reduce((a, b) => (better(a, b) ? b : a));
  return { chances, best };
}

/** The chance the first thrower of a duel wins from the very start, both playing their best. */
export const openingChance = (target: number, styles: readonly ThrowStyle[] = THROW_STYLES) => tableFor(target, styles).first[0][0];
