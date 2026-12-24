"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import type { ArenaId } from "./arenas";
import type { CommanderId, Skill } from "./commander";
import { fiveTanksManifest } from "./manifest";
import type { Opponent } from "./modes";

/*
 * Everything Five Tanks remembers, in this browser only (the kit store
 * `anykey.five-tanks.save`): the settings, the record of each mode, the
 * stars won on the Campaign fields, and the Daily Battles fought. Keycaps
 * live in the Keyring; the kit merges them in here.
 */

/** "1982": W A X D drive and S fires, as the original had it. "modern": W A S D and Space. */
export type KeyLayout = "1982" | "modern";

export type TanksSettings = {
  opponent: Opponent;
  layout: KeyLayout;
  skill: Skill;
  /** The field Arena mode last used. */
  arena: ArenaId;
  /** The tilt-shift blur at the top and bottom of the field that makes it look like a model. */
  miniature: boolean;
  /** The field shudders when a tank goes up. Off by itself when the system asks for reduced motion. */
  shake: boolean;
};

export type ModeRecord = { played: number; won: number };

export type Progress = {
  plays: number;
  wins: number;
  classic: ModeRecord;
  arena: ModeRecord;
  /** Battles won against each commander. */
  beaten: Partial<{ [id in CommanderId]: number }>;
  /** Stars won on each Campaign field, by its index. */
  campaign: Partial<{ [index: number]: number }>;
  daily: { [key: string]: { won: boolean; left: number; seconds: number; share: string } };
  original: { battles: number };
  achievements: string[];
  settings: TanksSettings;
};

export const DEFAULT_SETTINGS: TanksSettings = { opponent: "cautious", layout: "1982", skill: "regular", arena: "brickyard", miniature: true, shake: true };

const EMPTY: Progress = {
  plays: 0,
  wins: 0,
  classic: { played: 0, won: 0 },
  arena: { played: 0, won: 0 },
  beaten: {},
  campaign: {},
  daily: {},
  original: { battles: 0 },
  achievements: [],
  settings: DEFAULT_SETTINGS,
};

type Saved = Omit<Progress, "achievements">;

export const fiveTanksStore = createStore<Saved>(fiveTanksManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => ({
    ...withoutAchievements(EMPTY),
    ...saved,
    classic: { ...EMPTY.classic, ...saved.classic },
    arena: { ...EMPTY.arena, ...saved.arena },
    original: { ...EMPTY.original, ...saved.original },
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
  }),
});

const progress = createProgress<Progress>(fiveTanksManifest.id, fiveTanksStore, {
  dailies: (p) => p.daily,
  play: (before, after) => (after.plays > before.plays ? { won: after.wins > before.wins } : null),
});

export const getProgress = progress.get;

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

export function useProgress(): Progress {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const updateSettings = (patch: Partial<TanksSettings>) => updateProgress((p) => ({ ...p, settings: { ...p.settings, ...patch } }));

/** Adds keycaps to the progress, once each. */
export const withAwards = (p: Progress, ids: readonly string[]): Progress => ({ ...p, achievements: [...new Set([...p.achievements, ...ids])] });

/** Forgets everything Five Tanks remembers, its keycaps included. */
export const resetProgress = () => forgetGame(fiveTanksManifest.id);
