import type { Level, NumberSize } from "./types";

/*
 * The difficulty ladder for adaptive play and the placement. Each rung is a
 * level and, in Primary, the largest number (the 1981 program's own knob):
 * Primary up to 9, up to 99, up to 443, then Middle School, High School and
 * University, where the numbers come from the story rather than a size knob.
 * Adaptive play climbs after a run of right answers and steps down after
 * struggles, and says so honestly on a meter.
 */

export type Rung = { level: Level; numberSize: NumberSize; name: string };

export const RUNGS: readonly Rung[] = [
  { level: "primary", numberSize: 9, name: "Primary · small numbers" },
  { level: "primary", numberSize: 99, name: "Primary" },
  { level: "primary", numberSize: 443, name: "Primary · big numbers" },
  { level: "middle", numberSize: 99, name: "Middle School" },
  { level: "high", numberSize: 99, name: "High School" },
  { level: "university", numberSize: 99, name: "University" },
];

/** Right first time this many in a row, and the book moves up a rung. */
export const CLIMB_AFTER = 3;

/** Struggle this many times in a row (walked through it, or shown the answer), and it moves down. */
export const DROP_AFTER = 2;

export type Climb = { rung: number; streak: number; struggles: number; highest: number };

export const startClimb = (rung: number): Climb => ({ rung, streak: 0, struggles: 0, highest: rung });

export type PageOutcome = "first-try" | "after-tries" | "with-walk" | "shown";

/** The ladder after one page: up after a streak, down after struggles, still otherwise. */
export function climbAfter(climb: Climb, outcome: PageOutcome): Climb {
  if (outcome === "first-try") {
    const streak = climb.streak + 1;
    if (streak >= CLIMB_AFTER && climb.rung < RUNGS.length - 1) {
      const rung = climb.rung + 1;
      return { rung, streak: 0, struggles: 0, highest: Math.max(climb.highest, rung) };
    }
    return { ...climb, streak, struggles: 0 };
  }
  if (outcome === "after-tries") return { ...climb, streak: 0, struggles: 0 };
  const struggles = climb.struggles + 1;
  if (struggles >= DROP_AFTER && climb.rung > 0) return { ...climb, rung: climb.rung - 1, streak: 0, struggles: 0 };
  return { ...climb, streak: 0, struggles };
}

/**
 * The placement: eight problems that start at the bottom and move a rung up
 * after each right answer and a rung down after each wrong one, so a few
 * pages find where the player is comfortable. It ends where it stands.
 */
export const PLACEMENT_LENGTH = 8;

export function placementAfter(rung: number, outcome: PageOutcome): number {
  if (outcome === "first-try" || outcome === "after-tries") return Math.min(RUNGS.length - 1, rung + 1);
  return Math.max(0, rung - 1);
}

/** The rung a chosen level starts at. */
export const rungOfLevel = (level: Level) => Math.max(0, RUNGS.findIndex((r) => r.level === level && (r.level !== "primary" || r.numberSize === 99)));
