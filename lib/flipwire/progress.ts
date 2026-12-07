"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import { flipwireManifest } from "./manifest";

/**
 * What Flipwire remembers, in this browser only (`anykey.flipwire.save`):
 * the settings, Classic Wiring's record, each Light Board's best, each
 * Hidden Circuits board's best and notebook, the Daily
 * Wirings and the 1970s terminal's games.
 */

export type AutoMark = "off" | "proven" | "suggest";

export type Settings = {
  /** The look. Only the Brass Switchboard so far; three more styles arrive later. */
  style: "brass" | "neon" | "lanterns" | "glow-sea";
  /** The notebook: draw nothing for you, draw wires you've proven, or also point at switches you haven't tried. */
  autoMark: AutoMark;
  /** Undo in Classic Wiring and Light Boards (never in the Daily or the 1970s). */
  undo: boolean;
};

/** Gold at par, silver within two, bronze for any solve. */
export type Medal = "gold" | "silver" | "bronze";

export type BoardRecord = { solved: number; best: number | null; medal: Medal | null };

/** A Hidden Circuits board: its best, and the notebook kept between visits. */
export type CircuitRecord = BoardRecord & {
  /** Wires proven so far ("main:3>7" by switch index); they stay revealed. */
  proven: string[];
  /** Pencilled guesses still standing. */
  pencil: { from: number; to: number }[];
};

export type DailyRecord = { number: number; presses: number; par: number; ghost: boolean; share: string };

export type Progress = {
  settings: Settings;
  classic: { played: number; solved: number; underStandard: number; atPar: number; best: number | null; ghostsCaught: number };
  light: Record<string, BoardRecord>;
  campaign: Record<string, CircuitRecord>;
  daily: Record<string, DailyRecord>;
  terminal: { games: number; solved: number; praised: number };
  achievements: string[];
};

export const DEFAULT_SETTINGS: Settings = { style: "brass", autoMark: "proven", undo: true };

const EMPTY: Progress = {
  settings: DEFAULT_SETTINGS,
  classic: { played: 0, solved: 0, underStandard: 0, atPar: 0, best: null, ghostsCaught: 0 },
  light: {},
  campaign: {},
  daily: {},
  terminal: { games: 0, solved: 0, praised: 0 },
  achievements: [],
};

type Saved = Omit<Progress, "achievements">;

export const flipwireStore = createStore<Saved>(flipwireManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => ({
    ...withoutAchievements(EMPTY),
    ...saved,
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    classic: { ...EMPTY.classic, ...saved.classic },
    terminal: { ...EMPTY.terminal, ...saved.terminal },
    light: saved.light ?? {},
    campaign: saved.campaign ?? {},
    daily: saved.daily ?? {},
  }),
});

const sum = <T>(records: Record<string, T>, count: (r: T) => number) => Object.values(records).reduce((a, r) => a + count(r), 0);
const plays = (p: Progress) => p.classic.played + sum(p.light, (r) => r.solved) + sum(p.campaign, (r) => r.solved) + Object.keys(p.daily).length + p.terminal.games;
const wins = (p: Progress) => p.classic.solved + sum(p.light, (r) => r.solved) + sum(p.campaign, (r) => r.solved) + Object.keys(p.daily).length + p.terminal.solved;

const progress = createProgress<Progress>(flipwireManifest.id, flipwireStore, {
  dailies: (p) => p.daily,
  play: (before, after) => (plays(after) > plays(before) ? { won: wins(after) > wins(before) } : null),
});

export const getProgress = progress.get;

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

/** Forgets everything the game remembers, keycaps included. */
export const resetProgress = () => forgetGame(flipwireManifest.id);

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const withAchievement = (p: Progress, id: string): Progress => (p.achievements.includes(id) ? p : { ...p, achievements: [...p.achievements, id] });

export function medalFor(presses: number, par: number): Medal {
  if (presses <= par) return "gold";
  if (presses <= par + 2) return "silver";
  return "bronze";
}

const RANK: Record<Medal, number> = { gold: 3, silver: 2, bronze: 1 };

export const betterMedal = (a: Medal | null, b: Medal | null): Medal | null => (!a ? b : !b ? a : RANK[a] >= RANK[b] ? a : b);
