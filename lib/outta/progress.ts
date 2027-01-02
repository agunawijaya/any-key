"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { LEGACY_SAVES, LEGACY_VERSION } from "@/lib/kit/legacy";
import { createProgress, finishedOnly, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import type { DailyEntry } from "./daily";
import type { LevelId } from "./levels";
import { outtaManifest } from "./manifest";

/** Everything Outta Here remembers lives in this browser only, in the kit store `anykey.escape.save`. */

export type Progress = {
  runs: number;
  escapes: number;
  /** Best escape time and score per difficulty. */
  best: Partial<Record<LevelId, { time: number; score: number }>>;
  /** Stars (1–3) and best time per campaign screen. */
  screens: Record<string, { stars: number; time: number }>;
  /** One entry per day; a missing `left` means the run was played to its end. */
  daily: Record<string, DailyEntry>;
  achievements: string[];
  /** The difficulty last picked for a Run. */
  level: LevelId;
};

const EMPTY: Progress = { runs: 0, escapes: 0, best: {}, screens: {}, daily: {}, achievements: [], level: "normal" };

type Saved = Omit<Progress, "achievements">;

export const outtaStore = createStore<Saved>(outtaManifest.id, {
  version: 2,
  defaults: withoutAchievements(EMPTY),
  legacy: { key: LEGACY_SAVES[outtaManifest.id], version: LEGACY_VERSION },
  // Version 2 moved the achievements into the Keyring, which imports them from the old save itself.
  migrations: { 2: (old) => withoutAchievements(old as Progress) },
});

const progress = createProgress<Progress>(outtaManifest.id, outtaStore, {
  // A run walked away from still uses up the day's try, but only a finished one keeps the streak.
  dailies: (p) => finishedOnly(p.daily, (entry) => !entry.left),
  play: (before, after) => (after.runs > before.runs ? { won: after.escapes > before.escapes } : null),
  seed: (p) => ({ plays: p.runs, wins: p.escapes }),
});

export const getProgress = progress.get;

/** Updates progress; returns the achievements this update unlocked. */
export const updateProgress = progress.update;

/** Forgets everything Outta Here remembers, its keycaps included. */
export const resetProgress = () => forgetGame(outtaManifest.id);

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const withAchievement = (p: Progress, id: string): Progress =>
  p.achievements.includes(id) ? p : { ...p, achievements: [...p.achievements, id] };
