"use client";

import { useSyncExternalStore } from "react";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import type { Preferences, Recent } from "./generate";
import { wombatsManifest } from "./manifest";
import type { Level } from "./types";
import { DEFAULT_WORDS, type PlayerWords } from "./words";

/*
 * What the book remembers, in this browser only (`anykey.wombats.save`):
 * the player's words, the settings, the recent problems (so the next story
 * doesn't repeat them), the stickers collected, and a tally per topic.
 * Keycaps live in the Keyring; the kit merges them in.
 */

export type HelpSetting = "offered" | "on-request" | "off";

export type Settings = Preferences & {
  level: Level | "adaptive";
  topics: string[];
  hints: HelpSetting;
  walk: HelpSetting;
  showTolerance: boolean;
};

export type TopicTally = { seen: number; right: number; hints: number; walks: number };

export type DailyResult = { right: number; pages: number; hints: number; share: string };

export type Progress = {
  words: PlayerWords;
  settings: Settings;
  recent: Recent;
  stickers: { objects: string[]; worlds: string[] };
  topics: Record<string, TopicTally>;
  stories: { played: number; best: number; last: number };
  original: { played: number; best: number };
  /** Where adaptive play stands on the ladder, and whether the placement has been taken. */
  rung: number;
  placed: boolean;
  /** Finished Daily Stories: date key → level → result. */
  daily: Record<string, Partial<Record<Level, DailyResult>>>;
  practice: { pages: number; right: number };
  achievements: string[];
};

export const DEFAULT_SETTINGS: Settings = {
  level: "primary",
  topics: [],
  hints: "offered",
  walk: "offered",
  showTolerance: true,
  numberSize: 99,
  currency: "dollar",
  units: "metric",
};

type Saved = Omit<Progress, "achievements">;

const EMPTY: Progress = {
  words: DEFAULT_WORDS,
  settings: DEFAULT_SETTINGS,
  recent: [],
  stickers: { objects: [], worlds: [] },
  topics: {},
  stories: { played: 0, best: 0, last: 0 },
  original: { played: 0, best: 0 },
  rung: 1,
  placed: false,
  daily: {},
  practice: { pages: 0, right: 0 },
  achievements: [],
};

const SAVED_DEFAULTS: Saved = withoutAchievements(EMPTY);

const store = createStore<Saved>(wombatsManifest.id, {
  version: 1,
  defaults: SAVED_DEFAULTS,
  normalise: (data) => ({
    ...SAVED_DEFAULTS,
    ...data,
    settings: { ...DEFAULT_SETTINGS, ...data.settings },
    stickers: { ...SAVED_DEFAULTS.stickers, ...data.stickers },
    stories: { ...SAVED_DEFAULTS.stories, ...data.stories },
    practice: { ...SAVED_DEFAULTS.practice, ...data.practice },
  }),
});

const progress = createProgress<Progress>(wombatsManifest.id, store, {
  dailies: (p) => p.daily,
  // A finished story or Daily counts as a play; a score of 90% or more as a win, the 1981 program's "WELL DONE".
  play: (before, after) => (after.stories.played > before.stories.played ? { won: after.stories.last >= 90, scores: { score: { value: after.stories.last, better: "higher" } } } : null),
});

export const readProgress = () => progress.get();

/** Applies a change; returns the keycaps it unlocked. */
export const updateProgress = (change: (p: Progress) => Progress) => progress.update(change);

export function useProgress(): Progress {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}
