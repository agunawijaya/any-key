"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import type { startWar } from "./longWar";
import { holdTheHillManifest } from "./manifest";
import type { CommanderId } from "./session";

/*
 * Everything Hold the Hill remembers, in this browser only (the kit store
 * `anykey.hold-the-hill.save`): the settings, the record of every mode, a
 * Long War in progress so it can be taken up again, and the Daily Hills
 * played. Keycaps live in the Keyring; the kit merges them in here.
 */

export type CameraSetting = "auto" | "follow" | "field";

export type HillSettings = {
  /** "auto" watches the whole field for the 1982 rules (Classic) and follows the shell in the Long War and the Daily Hill. */
  camera: CameraSetting;
  /** The last shot's arc, faintly, while the next one is laid. */
  guide: boolean;
  opponent: CommanderId | "friend";
  series: 1 | 3 | 5;
  wind: "steady" | "varying";
  /** How much a varying wind wanders from shot to shot, 1 to 20 as the 1982 program asked. */
  level: number;
  /** The 1982 screen's background: black, or blue for the program's "colour" answer. */
  background: "black" | "blue";
};

export type WarState = ReturnType<typeof startWar>;

export type Progress = {
  plays: number;
  wins: number;
  classic: { battles: number; won: number; series: number; seriesWon: number };
  commanders: Partial<Record<CommanderId, { fought: number; beaten: number }>>;
  war: { current: WarState | null; fought: number; won: number; unbroken: number };
  daily: Record<string, { won: boolean; shots: number; men: number; share: string }>;
  original: { battles: number };
  achievements: string[];
  settings: HillSettings;
};

export const DEFAULT_SETTINGS: HillSettings = { camera: "auto", guide: true, opponent: "cautious", series: 1, wind: "steady", level: 5, background: "black" };

const EMPTY: Progress = {
  plays: 0,
  wins: 0,
  classic: { battles: 0, won: 0, series: 0, seriesWon: 0 },
  commanders: {},
  war: { current: null, fought: 0, won: 0, unbroken: 0 },
  daily: {},
  original: { battles: 0 },
  achievements: [],
  settings: DEFAULT_SETTINGS,
};

type Saved = Omit<Progress, "achievements">;

export const holdTheHillStore = createStore<Saved>(holdTheHillManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => ({
    ...withoutAchievements(EMPTY),
    ...saved,
    classic: { ...EMPTY.classic, ...saved.classic },
    war: { ...EMPTY.war, ...saved.war },
    original: { ...EMPTY.original, ...saved.original },
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
  }),
});

const progress = createProgress<Progress>(holdTheHillManifest.id, holdTheHillStore, {
  dailies: (p) => p.daily,
  play: (before, after) => (after.plays > before.plays ? { won: after.wins > before.wins } : null),
  seed: (p) => ({ plays: p.plays, wins: p.wins }),
});

export const getProgress = progress.get;

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

export function useProgress(): Progress {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const updateSettings = (patch: Partial<HillSettings>) => updateProgress((p) => ({ ...p, settings: { ...p.settings, ...patch } }));

const COMMANDERS: CommanderId[] = ["cautious", "aggressive", "methodical"];

/** A battle against a computer commander, counted; beating all three earns its keycap. */
export function commanderRecord(p: Progress, id: CommanderId, beaten: boolean): Progress {
  const was = p.commanders[id] ?? { fought: 0, beaten: 0 };
  const commanders = { ...p.commanders, [id]: { fought: was.fought + 1, beaten: was.beaten + (beaten ? 1 : 0) } };
  const all = COMMANDERS.every((c) => (commanders[c]?.beaten ?? 0) > 0);
  return withAwards({ ...p, commanders }, all ? ["three-commanders"] : []);
}

/** Adds keycaps to the progress, once each. */
export const withAwards = (p: Progress, ids: readonly string[]): Progress => ({ ...p, achievements: [...new Set([...p.achievements, ...ids])] });

/** Forgets everything Hold the Hill remembers, its keycaps included. */
export const resetProgress = () => forgetGame(holdTheHillManifest.id);
