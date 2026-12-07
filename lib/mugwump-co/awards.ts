import { localDateKey } from "@/lib/kit/daily";
import { JOURNAL } from "./journal";
import { EMPTY_CREATURE, EMPTY_HUNT, huntKey, type Progress } from "./progress";

/*
 * What a hunt leaves behind: the records, the journal's counts and the
 * keycaps. `recordUse` runs after every use of the tool, so finds reach the
 * journal even if the hunt is left unfinished; `recordHunt` runs once, when a
 * hunt ends.
 */

export type UseSummary = { creature: string; foundNow: number; first: boolean };

export type HuntSummary = {
  creature: string;
  size: number;
  shy: boolean;
  won: boolean;
  used: number;
  seconds: number;
};

const give = (p: Progress, id: string): Progress => (p.achievements.includes(id) ? p : { ...p, achievements: [...p.achievements, id] });

export function recordUse(p: Progress, use: UseSummary, date = new Date()): Progress {
  let next: Progress = { ...p, uses: p.uses + 1 };
  if (use.creature === "mugwump") next = give(next, "first-ripple");
  if (use.foundNow > 0) {
    const before = next.creatures[use.creature] ?? EMPTY_CREATURE;
    next = {
      ...next,
      creatures: { ...next.creatures, [use.creature]: { found: before.found + use.foundNow, firstFound: before.firstFound ?? localDateKey(date) } },
    };
    const entry = JOURNAL.find((e) => e.creature === use.creature);
    if (entry && next.creatures[use.creature].found >= entry.sketchAfter) next = give(next, "field-notes");
    if (use.creature === "hurkle") next = give(next, "weather-eye");
    if (use.first && use.creature === "mugwump") next = give(next, "first-plop");
  }
  if (use.foundNow >= 2) next = give({ ...next, sharedHoles: next.sharedHoles + 1 }, "two-in-one-hole");
  return next;
}

export function recordHunt(p: Progress, hunt: HuntSummary): Progress {
  const key = huntKey(hunt.creature, hunt.size, hunt.shy);
  const before = p.hunts[key] ?? EMPTY_HUNT;
  const record = {
    played: before.played + 1,
    won: before.won + (hunt.won ? 1 : 0),
    bestTries: hunt.won ? Math.min(before.bestTries ?? Infinity, hunt.used) : before.bestTries,
    bestSeconds: hunt.won ? Math.min(before.bestSeconds ?? Infinity, Math.round(hunt.seconds)) : before.bestSeconds,
  };
  let next: Progress = { ...p, hunts: { ...p.hunts, [key]: record } };
  if (!hunt.won) return next;
  if (hunt.creature === "mugwump") {
    next = give(next, "full-pond");
    if (hunt.size === 10 && hunt.used <= 6) next = give(next, "six-pebbles");
  }
  if (hunt.creature === "hurkle" && hunt.size === 10 && hunt.used <= 4) next = give(next, "hurkle-in-four");
  if (hunt.size === 20) next = give(next, "big-marsh");
  if (hunt.shy) next = give(next, "shy-but-found");
  return next;
}
