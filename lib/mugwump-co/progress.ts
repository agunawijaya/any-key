"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import { mugwumpCoManifest } from "./manifest";
import type { GridSize } from "./sizes";

/**
 * What Mugwump & Co. remembers, in this browser only (`anykey.mugwump-co.save`):
 * the settings, a record per hunt (creature, grid and variant), and how many
 * of each creature have been found, which fills in the journal's sketches.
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
  achievements: string[];
};

export const DEFAULT_SETTINGS: Settings = { world: "field-guide", assist: "on", size: 10, shy: false, coordinates: true, speed: "normal" };

export const EMPTY_HUNT: HuntRecord = { played: 0, won: 0, bestTries: null, bestSeconds: null };

export const EMPTY_CREATURE: CreatureRecord = { found: 0, firstFound: null };

const EMPTY: Progress = { settings: DEFAULT_SETTINGS, hunts: {}, creatures: {}, uses: 0, sharedHoles: 0, achievements: [] };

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
  }),
});

const plays = (p: Progress) => Object.values(p.hunts).reduce((n, h) => n + h.played, 0);
const wins = (p: Progress) => Object.values(p.hunts).reduce((n, h) => n + h.won, 0);

const progress = createProgress<Progress>(mugwumpCoManifest.id, mugwumpStore, {
  play: (before, after) => (plays(after) > plays(before) ? { won: wins(after) > wins(before) } : null),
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
