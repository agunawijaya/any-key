import { localDateKey } from "@/lib/kit/daily";
import { JOURNAL } from "./journal";
import { EMPTY_CREATURE, EMPTY_HUNT, EMPTY_SAFARI, huntKey, type DailyResult, type Progress } from "./progress";
import { safariLevel, type Medal, type SafariLevelId } from "./safari";
import type { TerminalProgram } from "./terminal";

/*
 * What a hunt leaves behind: the records, the journal's counts and the
 * keycaps. `recordUse` runs after every use of a tool, in a hunt or a
 * safari, so finds reach the journal even if the hunt is left unfinished;
 * `recordHunt` and `recordSafari` run once, when it ends; `recordSeventies`
 * after a find on one of the 1970s terminals.
 */

export type UseSummary = {
  /** The creature the tool speaks for. */
  creature: string;
  /** Creatures found by this use, by kind (a safari can find another kind's creature). */
  found: string[];
  first: boolean;
  /** What the tool said to its own creature, if it said anything. */
  clue?: unknown;
};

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
  if (use.creature === "snark" && use.clue === "on") next = give(next, "on-the-ring");
  for (const kind of use.found) {
    const before = next.creatures[kind] ?? EMPTY_CREATURE;
    next = { ...next, creatures: { ...next.creatures, [kind]: { found: before.found + 1, firstFound: before.firstFound ?? localDateKey(date) } } };
    const entry = JOURNAL.find((e) => e.creature === kind);
    if (entry && next.creatures[kind].found >= entry.sketchAfter) next = give(next, "field-notes");
    if (kind === "hurkle") next = give(next, "weather-eye");
    if (kind === "muffle") next = give(next, "warmer");
    if (use.first && kind === "mugwump" && use.creature === "mugwump") next = give(next, "first-plop");
  }
  if (use.found.filter((k) => k === "mugwump").length >= 2) next = give({ ...next, sharedHoles: next.sharedHoles + 1 }, "two-in-one-hole");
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
  if (hunt.creature === "snark" && hunt.size === 10 && hunt.used <= 3) next = give(next, "lantern-in-three");
  if (hunt.creature === "rootle" && hunt.size === 10 && hunt.used <= 3) next = give(next, "diamond-mind");
  if (hunt.size === 20) next = give(next, "big-marsh");
  if (hunt.shy) next = give(next, "shy-but-found");
  return next;
}

export type SafariSummary = { level: SafariLevelId; won: boolean; used: number; medal: Medal };

/** A finished Mixed Safari. */
export function recordSafari(p: Progress, safari: SafariSummary): Progress {
  const before = p.safari[safari.level] ?? EMPTY_SAFARI;
  const medals = { ...before.medals };
  if (safari.medal) medals[safari.medal]++;
  const record = {
    played: before.played + 1,
    won: before.won + (safari.won ? 1 : 0),
    bestActions: safari.won ? Math.min(before.bestActions ?? Infinity, safari.used) : before.bestActions,
    medals,
  };
  return safariAwards({ ...p, safari: { ...p.safari, [safari.level]: record } }, safari);
}

/** A finished Daily Hunt: only the day's first result is kept. */
export function recordDaily(p: Progress, key: string, result: DailyResult): Progress {
  if (p.daily[key]) return p;
  return safariAwards({ ...p, daily: { ...p.daily, [key]: result } }, { level: "wetlands", won: result.won, used: result.used, medal: result.medal });
}

function safariAwards(p: Progress, safari: SafariSummary): Progress {
  let next = p;
  if (safari.won) next = give(next, "mixed-bag");
  if (safari.medal === "gold" && safariLevel(safari.level).creatures >= 4) next = give(next, "efficient-naturalist");
  return next;
}

/** A creature found on one of the 1970s terminals; `fresh` when it was the first hunt after the program was loaded. */
export function recordSeventies(p: Progress, program: TerminalProgram, find: { turn: number; fresh: boolean }): Progress {
  let next: Progress = p.seventies.includes(program) ? p : { ...p, seventies: [...p.seventies, program] };
  if (next.seventies.length >= 3) next = give(next, "seventies-seeker");
  if (program === "mugwump" && find.fresh && find.turn === 1) next = give(next, "same-old-marsh");
  return next;
}
