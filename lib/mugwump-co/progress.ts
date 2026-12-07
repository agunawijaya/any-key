"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import { mugwumpCoManifest } from "./manifest";
import type { Medal, SafariLevelId } from "./safari";
import type { GridSize } from "./sizes";
import type { TerminalProgram } from "./terminal";

/**
 * What Mugwump & Co. remembers, in this browser only (`anykey.mugwump-co.save`):
 * the settings, a record per hunt (creature, grid and variant), a record per
 * Mixed Safari level, the Daily Hunts played, the 1970s terminals a creature
 * was found in, and how many of each creature have been found, which fills
 * in the journal's sketches.
 */

export type WorldChoice = "field-guide" | "dusk-pond" | "glow-forest";

export type Settings = {
  world: WorldChoice;
  /** The fireflies over candidate cells: always, while a key is held, or never. */
  assist: "on" | "request" | "off";
  size: GridSize;
  /** Creatures may slip a cell after every third try. */
  shy: boolean;
  coordinates: boolean;
  speed: "relaxed" | "normal" | "brisk";
};

export type HuntRecord = {
  played: number;
  won: number;
  /** Fewest tries in a won hunt. */
  bestTries: number | null;
  /** Quickest won hunt, in seconds. */
  bestSeconds: number | null;
};

export type SafariRecord = {
  played: number;
  won: number;
  /** Fewest actions in a won safari. */
  bestActions: number | null;
  medals: { gold: number; silver: number; bronze: number };
};

export type DailyResult = { won: boolean; used: number; found: number; total: number; medal: Medal; share: string };

export type CreatureRecord = {
  found: number;
  /** Local date of the first find. */
  firstFound: string | null;
};

export type Progress = {
  settings: Settings;
  /** Keyed by `huntKey`. */
  hunts: Record<string, HuntRecord>;
  creatures: Record<string, CreatureRecord>;
  /** Tools used, all hunts together. */
  uses: number;
  /** Times two or more were found with one use. */
  sharedHoles: number;
  safari: Partial<Record<SafariLevelId, SafariRecord>>;
  /** The first result of each day's Daily Hunt, by local date. */
  daily: Record<string, DailyResult>;
  /** The 1970s terminals a creature has been found in. */
  seventies: TerminalProgram[];
  achievements: string[];
};

export const DEFAULT_SETTINGS: Settings = { world: "field-guide", assist: "on", size: 10, shy: false, coordinates: true, speed: "normal" };

export const EMPTY_HUNT: HuntRecord = { played: 0, won: 0, bestTries: null, bestSeconds: null };

export const EMPTY_CREATURE: CreatureRecord = { found: 0, firstFound: null };

export const EMPTY_SAFARI: SafariRecord = { played: 0, won: 0, bestActions: null, medals: { gold: 0, silver: 0, bronze: 0 } };

const EMPTY: Progress = { settings: DEFAULT_SETTINGS, hunts: {}, creatures: {}, uses: 0, sharedHoles: 0, safari: {}, daily: {}, seventies: [], achievements: [] };

export const huntKey = (creature: string, size: number, shy: boolean) => `${creature}/${size}${shy ? "/shy" : ""}`;

type Saved = Omit<Progress, "achievements">;

export const mugwumpStore = createStore<Saved>(mugwumpCoManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => ({
    ...withoutAchievements(EMPTY),
    ...saved,
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    hunts: saved.hunts ?? {},
    creatures: saved.creatures ?? {},
    safari: saved.safari ?? {},
    daily: saved.daily ?? {},
    seventies: saved.seventies ?? [],
  }),
});

/** Hunts, safaris and dailies together, for the collection's stats. */
const total = (p: Progress, field: "played" | "won") => {
  const hunts = Object.values(p.hunts).reduce((n, h) => n + h[field], 0);
  const safaris = Object.values(p.safari).reduce((n, s) => n + (s?.[field] ?? 0), 0);
  const dailies = Object.values(p.daily).filter((d) => field === "played" || d.won).length;
  return hunts + safaris + dailies;
};

const progress = createProgress<Progress>(mugwumpCoManifest.id, mugwumpStore, {
  dailies: (p) => p.daily,
  play: (before, after) => (total(after, "played") > total(before, "played") ? { won: total(after, "won") > total(before, "won") } : null),
});

export const getProgress = progress.get;

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

/** Forgets everything the game remembers, keycaps included. */
export const resetProgress = () => forgetGame(mugwumpCoManifest.id);

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const recordOf = (p: Progress, key: string): HuntRecord => p.hunts[key] ?? EMPTY_HUNT;

export const creatureRecord = (p: Progress, id: string): CreatureRecord => p.creatures[id] ?? EMPTY_CREATURE;

export const safariRecord = (p: Progress, level: SafariLevelId): SafariRecord => p.safari[level] ?? EMPTY_SAFARI;
