import type { Duel } from "./duel";
import type { Progress } from "./progress";
import type { Puzzle } from "./puzzle";
import { CHAPTERS, isMixed, PUZZLES } from "./puzzles";
import type { Skill } from "./rival";
import type { Round } from "./round";
import { BOUQUET, MOST_MULTIPLIER, type Timed } from "./timed";

/* Keycaps as pure checks: what a finished round earns by itself, and what the record earns as it grows. */

const GLASSHOUSE = 25;
const BREAKAGES = 10;
const OLD_FRIENDS = 6;
const DAILIES = 7;
const FIRST_ROLLS = 10;

const passed = (checks: [string, boolean][]) => checks.filter(([, earned]) => earned).map(([id]) => id);

const breakages = (round: Round): [string, boolean] => ["breakages", round.broken >= BREAKAGES];

export function timedAwards(round: Timed): string[] {
  const all = round.mode === "classic" && round.lit === BOUQUET;
  return passed([
    ["first-bloom", round.lit > 0],
    ["bouquet", all],
    ["wild-bouquet", all && round.level === "wild"],
    ["scenic-route", round.finest >= MOST_MULTIPLIER],
    ["glasshouse", round.mode === "endless" && round.lit >= GLASSHOUSE],
    ["old-friends", round.mode === "classic" && [...round.panes.values()].some((p) => p.knocks >= OLD_FRIENDS)],
    breakages(round),
  ]);
}

export function puzzleAwards(puzzle: Puzzle): string[] {
  const mixed = puzzle.flowers.some((f) => isMixed(f.hue));
  return passed([
    ["first-bloom", true],
    ["blue-and-yellow", mixed],
  ]);
}

/** `person` is false when the winner was the computer. */
export function duelAwards(duel: Duel, { against, person }: { against?: Skill; person: boolean }): string[] {
  return passed([
    ["first-bloom", duel.score[0] > 0],
    ["sharp-glazier", person && against === "sharp"],
    breakages(duel),
  ]);
}

export function recordAwards({ puzzles, daily }: Pick<Progress, "puzzles" | "daily">): string[] {
  const solved = Object.values(puzzles).filter((s) => !!s);
  return passed([
    ["clear-glass", Array.from({ length: CHAPTERS[0].size }, (_, i) => i + 1).every((n) => puzzles[n])],
    ["first-roll", solved.filter((s) => s.stars === 3).length >= FIRST_ROLLS],
    ["cathedral", solved.length >= PUZZLES],
    ["daily-seven", Object.keys(daily).length >= DAILIES],
  ]);
}

/** Adds keycaps to the progress, once each. */
export const withAwards = (p: Progress, ids: readonly string[]): Progress => ({ ...p, achievements: [...new Set([...p.achievements, ...ids])] });
