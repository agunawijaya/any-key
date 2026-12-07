"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import { earnedBy, type GameKind, type GameSettingsUsed } from "./awards";
import { dartDareManifest } from "./manifest";
import type { MatchState, RivalId } from "./match";
import type { MeterType } from "./meter";
import { betterMedal, medalFor, SPRINT_PARS, type Medal } from "./sprint";

/** Everything Dart Dare remembers lives in this browser only, in the kit store `anykey.dart-dare.save`. */

export type DartSettings = {
  /** A venue id; the venues themselves live with the screens. */
  venue: string;
  /** Where 1978 mode's booth stands: the rec room unless the player picks another. */
  venue1978: string;
  meter: MeterType;
  steady: boolean;
  /** Rival darts fly fast and skip the follow camera. */
  turbo: boolean;
  /** Follow the dart with the camera, or watch from the oche. */
  follow: boolean;
};

export type PartyPlayer = { name: string; colour: string };

export type Progress = {
  /** Games finished in Party, Vs CPU and the Daily. */
  plays: number;
  /** Of those, games a human seat won. */
  wins: number;
  rivals: Partial<Record<RivalId, { played: number; beaten: number }>>;
  sprint: { step: number; medals: (Medal | null)[]; best: (number | null)[]; runs: number };
  daily: Record<string, { won: boolean; score: number; darts: number; share: string }>;
  original: { games: number; largest: number };
  /** Lifetime darts by points, for the records page. */
  darts: Record<"40" | "30" | "20" | "10" | "0", number>;
  achievements: string[];
  settings: DartSettings;
  party: PartyPlayer[];
  /** The rivals last picked for Vs CPU. */
  lineup: RivalId[];
};

export const DEFAULT_SETTINGS: DartSettings = { venue: "lantern-festival", venue1978: "rec-room", meter: "one-click", steady: false, turbo: false, follow: true };

const EMPTY: Progress = {
  plays: 0,
  wins: 0,
  rivals: {},
  sprint: { step: 0, medals: SPRINT_PARS.map(() => null), best: SPRINT_PARS.map(() => null), runs: 0 },
  daily: {},
  original: { games: 0, largest: 0 },
  darts: { "40": 0, "30": 0, "20": 0, "10": 0, "0": 0 },
  achievements: [],
  settings: DEFAULT_SETTINGS,
  party: [],
  lineup: ["clutch"],
};

type Saved = Omit<Progress, "achievements">;

export const dartDareStore = createStore<Saved>(dartDareManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => ({
    ...withoutAchievements(EMPTY),
    ...saved,
    sprint: { ...EMPTY.sprint, ...saved.sprint },
    original: { ...EMPTY.original, ...saved.original },
    darts: { ...EMPTY.darts, ...saved.darts },
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
  }),
});

const progress = createProgress<Progress>(dartDareManifest.id, dartDareStore, {
  dailies: (p) => p.daily,
  play: (before, after) => (after.plays > before.plays ? { won: after.wins > before.wins } : null),
});

export const getProgress = progress.get;

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

/** Forgets everything Dart Dare remembers, its keycaps included. */
export const resetProgress = () => forgetGame(dartDareManifest.id);

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const withAchievement = (p: Progress, id: string): Progress => (p.achievements.includes(id) ? p : { ...p, achievements: [...p.achievements, id] });

export const changeSettings = (change: Partial<DartSettings>) => updateProgress((p) => ({ ...p, settings: { ...p.settings, ...change } }));

export type Finished = {
  state: MatchState;
  kind: GameKind;
  used: GameSettingsUsed;
  /** The Sprint step this run was for. */
  step?: number;
  daily?: { key: string; share: string };
};

/** What a finished game records, keycaps included. */
export function afterGame(p: Progress, { state, kind, used, step, daily }: Finished): Progress {
  const humans = state.config.seats.map((s, i) => (s.kind === "human" ? i : -1)).filter((i) => i >= 0);
  const humanWon = humans.some((i) => state.winners?.includes(i));
  const darts = { ...p.darts };
  for (const entry of state.log) if (humans.includes(entry.seat)) darts[String(entry.points) as keyof Progress["darts"]] += 1;

  let next: Progress = { ...p, darts };
  if (kind === "sprint") next = afterSprint(next, state, step ?? next.sprint.step);
  else next = { ...next, plays: next.plays + 1, wins: next.wins + (humanWon ? 1 : 0) };

  const rivals = { ...next.rivals };
  for (const [i, seat] of state.config.seats.entries()) {
    if (seat.kind !== "cpu") continue;
    const old = rivals[seat.rival] ?? { played: 0, beaten: 0 };
    const beaten = humanWon && !state.winners?.includes(i);
    rivals[seat.rival] = { played: old.played + 1, beaten: old.beaten + (beaten ? 1 : 0) };
  }
  next = { ...next, rivals };

  if (kind === "daily" && daily && !next.daily[daily.key]) {
    const me = humans[0];
    next = { ...next, daily: { ...next.daily, [daily.key]: { won: humanWon, score: state.scores[me], darts: state.log.filter((e) => e.seat === me).length, share: daily.share } } };
    if (Object.keys(next.daily).length >= 3) next = withAchievement(next, "daily-three");
  }
  for (const id of earnedBy(state, kind, used)) next = withAchievement(next, id);
  return next;
}

function afterSprint(p: Progress, state: MatchState, step: number): Progress {
  const darts = state.log.length;
  const medal = medalFor(SPRINT_PARS[step], darts);
  const medals = p.sprint.medals.map((m, i) => (i === step ? betterMedal(m, medal) : m));
  const best = p.sprint.best.map((b, i) => (i === step ? Math.min(b ?? Infinity, darts) : b));
  // Making par on the step you are on opens the next one.
  const climbed = medal && step === p.sprint.step ? Math.min(step + 1, SPRINT_PARS.length - 1) : p.sprint.step;
  let next: Progress = { ...p, sprint: { step: climbed, medals, best, runs: p.sprint.runs + 1 } };
  if (medals.every((m) => m)) next = withAchievement(next, "ladder");
  return next;
}

/** A 1978 game reached its winners. */
export function after1978(p: Progress, players: number): Progress {
  const next = { ...p, original: { games: p.original.games + 1, largest: Math.max(p.original.largest, players) } };
  return players >= 20 ? withAchievement(next, "survivor-1978") : next;
}
