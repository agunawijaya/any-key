"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import type { ArenaDifficulty } from "./arena";
import type { LifelineMedals } from "./lifeline";
import { tenTurnsManifest } from "./manifest";
import type { Medals } from "./tactics";

/**
 * What Ten Turns in the Pit remembers, in this browser only (`anykey.ten-turns.save`):
 * the settings, Classic's record, the medals of every Tactics and Lifeline
 * pit, the Arena's best runs and Daily Arenas, the Daily Pits, the 1970s
 * terminal's games and a few counters behind the keycaps.
 */

export type PlayStyle = "classic" | "tactics" | "lifeline" | "arena";

export type Settings = {
  playStyle: PlayStyle;
  /** The look: "storybook" now; more styles arrive later. */
  style: "storybook" | "arena" | "graph-paper" | "lab";
  /** Tactics' intent arrows: always, only while you hold I, or never. */
  intent: "on" | "request" | "off";
  /** Which letters move you: the shape is the same, the keyboard isn't. */
  keys: "qwerty" | "azerty" | "qwertz";
  speed: "relaxed" | "normal" | "brisk";
  /** Lifeline: a step waits for Enter (or the same step chosen again) before it is taken. */
  confirmMoves: "off" | "on";
  /** Arena: how quick the rabbit is to pounce and to chain. */
  arenaDifficulty: ArenaDifficulty;
  /** Arena: the whole game at full speed, or slowed to three quarters. */
  arenaSpeed: "full" | "slow";
};

export type ClassicRecord = { played: number; released: number; squished: number; crunched: number; streak: number; bestStreak: number };

export type PitRecord = { played: number; survived: number; best: Medals };

/** A Lifeline pit: tries, escapes and the best of each medal. */
export type RopeRecord = { played: number; escaped: number; best: LifelineMedals };

/** The Arena's records: Survival's tries and wins, the furthest round reached, Endless's best. */
export type ArenaRecord = { played: number; survived: number; bestRound: number; endlessBest: number };

/** One day's Daily Arena: the first try counts for the share; later ones are practice. */
export type ArenaDailyRecord = { number: number; survived: boolean; round: number; tries: number; share: string };

export type DailyRecord = { number: number; survived: boolean; tries: number; untouched: boolean; toolsUsed: number; turns: number; share: string };

export type Progress = {
  settings: Settings;
  classic: ClassicRecord;
  pits: Record<string, PitRecord>;
  ropes: Record<string, RopeRecord>;
  daily: Record<string, DailyRecord>;
  arena: ArenaRecord;
  arenaDaily: Record<string, ArenaDailyRecord>;
  terminal: { games: number; released: number; squished: number; crunched: number };
  counters: { carrotsEaten: number; tunnels: number; longestChain: number; stoneBonks: number; dailySurvived: number };
  achievements: string[];
};

export const DEFAULT_SETTINGS: Settings = { playStyle: "classic", style: "storybook", intent: "on", keys: "qwerty", speed: "normal", confirmMoves: "off", arenaDifficulty: "normal", arenaSpeed: "full" };

const EMPTY: Progress = {
  settings: DEFAULT_SETTINGS,
  classic: { played: 0, released: 0, squished: 0, crunched: 0, streak: 0, bestStreak: 0 },
  pits: {},
  ropes: {},
  daily: {},
  arena: { played: 0, survived: 0, bestRound: 0, endlessBest: 0 },
  arenaDaily: {},
  terminal: { games: 0, released: 0, squished: 0, crunched: 0 },
  counters: { carrotsEaten: 0, tunnels: 0, longestChain: 0, stoneBonks: 0, dailySurvived: 0 },
  achievements: [],
};

type Saved = Omit<Progress, "achievements">;

export const tenTurnsStore = createStore<Saved>(tenTurnsManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => ({
    ...withoutAchievements(EMPTY),
    ...saved,
    settings: { ...DEFAULT_SETTINGS, ...saved.settings },
    classic: { ...EMPTY.classic, ...saved.classic },
    terminal: { ...EMPTY.terminal, ...saved.terminal },
    counters: { ...EMPTY.counters, ...saved.counters },
    pits: saved.pits ?? {},
    ropes: saved.ropes ?? {},
    daily: saved.daily ?? {},
    arena: { ...EMPTY.arena, ...saved.arena },
    arenaDaily: saved.arenaDaily ?? {},
  }),
});

const sum = <T>(records: Record<string, T>, count: (r: T) => number) => Object.values(records).reduce((a, r) => a + count(r), 0);
const total = (p: Progress) => p.classic.played + sum(p.pits, (r) => r.played) + sum(p.ropes, (r) => r.played) + sum(p.daily, (r) => r.tries) + p.arena.played + sum(p.arenaDaily, (r) => r.tries);
const wins = (p: Progress) =>
  p.classic.released + p.classic.squished + sum(p.pits, (r) => r.survived) + sum(p.ropes, (r) => r.escaped) + Object.values(p.daily).filter((d) => d.survived).length + p.arena.survived + Object.values(p.arenaDaily).filter((d) => d.survived).length;

const progress = createProgress<Progress>(tenTurnsManifest.id, tenTurnsStore, {
  // Every entry is a finished Daily; a lost one keeps the streak going as well as a won one.
  dailies: (p) => p.daily,
  play: (before, after) => (total(after) > total(before) ? { won: wins(after) > wins(before) } : null),
});

export const getProgress = progress.get;

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

/** Forgets everything the game remembers, keycaps included. */
export const resetProgress = () => forgetGame(tenTurnsManifest.id);

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const withAchievement = (p: Progress, id: string): Progress => (p.achievements.includes(id) ? p : { ...p, achievements: [...p.achievements, id] });

/** The better of two sets of medals, medal by medal. */
export const bestOf = (a: Medals, b: Medals): Medals => ({
  survived: a.survived || b.survived,
  toolsToSpare: a.toolsToSpare || b.toolsToSpare,
  untouched: a.untouched || b.untouched,
});
