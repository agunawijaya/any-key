"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import { paneAndSimpleManifest } from "./manifest";
import type { Skill } from "./rival";
import type { Level } from "./timed";

/*
 * Everything Pane & Simple remembers, in this browser only (the kit store
 * `anykey.pane-and-simple.save`). Keycaps live in the Keyring; the kit merges
 * them in here.
 */

export type Opponent = Skill | "friend";

export type PaneSettings = {
  level: Level;
  opponent: Opponent;
  /** The short beams that show where each key would send the marble. */
  guides: boolean;
};

export type Solved = { stars: number; rolls: number };

export type Progress = {
  plays: number;
  wins: number;
  /** Best Classic score and flowers at each pace. */
  classic: Partial<{ [level in Level]: { score: number; lit: number } }>;
  endless: { score: number; lit: number };
  /** Puzzles solved, by number from 1. */
  puzzles: Partial<{ [number: number]: Solved }>;
  duels: Partial<{ [skill in Skill]: { played: number; won: number } }>;
  daily: { [key: string]: { rolls: number; hints: number; share: string } };
  achievements: string[];
  settings: PaneSettings;
};

export const DEFAULT_SETTINGS: PaneSettings = { level: "steady", opponent: "gentle", guides: true };

const EMPTY: Progress = { plays: 0, wins: 0, classic: {}, endless: { score: 0, lit: 0 }, puzzles: {}, duels: {}, daily: {}, achievements: [], settings: DEFAULT_SETTINGS };

type Saved = Omit<Progress, "achievements">;

export const paneAndSimpleStore = createStore<Saved>(paneAndSimpleManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => ({
    ...withoutAchievements(EMPTY),
    ...saved,
    endless: { ...EMPTY.endless, ...saved.endless },
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
  }),
});

const progress = createProgress<Progress>(paneAndSimpleManifest.id, paneAndSimpleStore, {
  dailies: (p) => p.daily,
  play: (before, after) => (after.plays > before.plays ? { won: after.wins > before.wins } : null),
});

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

export function useProgress(): Progress {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const updateSettings = (patch: Partial<PaneSettings>) => updateProgress((p) => ({ ...p, settings: { ...p.settings, ...patch } }));

/** Forgets everything Pane & Simple remembers, its keycaps included. */
export const resetProgress = () => forgetGame(paneAndSimpleManifest.id);
