"use client";

import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import { normaliseCareer, type CareerState } from "./career";
import type { Ending } from "./corrida";
import type { DailyRecord } from "./daily";
import { solYSombraManifest } from "./manifest";
import type { PlayStyleId } from "./playStyles";
import type { TraditionId } from "./traditions";

/**
 * Everything the game remembers lives in this browser only, in the kit store
 * `anykey.sol-y-sombra.save`: the settings, the records of each play style
 * (each tradition's within them), the Career, the Dailies played, and the
 * 1970s terminal's tally.
 */

/** The looks: the Vintage Poster (2D canvas) and the Stylized 3D style (WebGL). */
export type StyleId = "poster" | "stylized-3d";

/** How much the Stylized 3D style draws: occlusion, glow, shadow detail, crowd detail, resolution. */
export type QualityId = "low" | "medium" | "high";

export type Settings = {
  playStyle: PlayStyleId;
  tradition: TraditionId;
  style: StyleId;
  /** Slow the closest moment of each pass. */
  slowMotion: boolean;
  /** How full the stands are: fewer people draw faster on a slow machine. */
  crowd: "full" | "half";
  /** The game's own sounds (crowd, hooves, cape); the collection's switch in the top bar silences everything. */
  sound: boolean;
  /** The Stylized 3D style's detail. */
  quality: QualityId;
  /** Arena: the bull a little slower and the sweep a little more forgiving. */
  arenaSlow: boolean;
  /** Arena: a ring on the sand drawing in on the moment to sweep. */
  arenaAssist: boolean;
};

/** One play style's records: every play style keeps its own. */
export type Records = {
  corridas: number;
  endings: Record<Ending, number>;
  /** How many afternoons ended at each of the crowd's four tiers, silence to shoulders. */
  tiers: [number, number, number, number];
  passes: number;
  closeCalls: number;
  gorings: number;
  /** The warmest the crowd has been at the end of an afternoon. */
  bestTotal: number;
  /** The most passes made before going to the moment of truth. */
  mostPasses: number;
  /** The Course Camarguaise. */
  course: CourseRecords;
  /** The Recortes. */
  recortes: RecortesRecords;
};

export type CourseRecords = {
  courses: number;
  tiers: [number, number, number, number];
  attributes: number;
  bestPoints: number;
  coups: number;
  /** Bulls that went over the barrier after a raseteur. */
  leaps: number;
  /** Bulls that kept their rosette and went home to the band. */
  honoured: number;
};

export type RecortesRecords = {
  turns: number;
  tiers: [number, number, number, number];
  moves: number;
  close: number;
  vaults: number;
  bestScore: number;
};

export type Progress = {
  settings: Settings;
  records: Partial<Record<PlayStyleId, Records>>;
  career: CareerState;
  /** The Dailies finished, by date: the first afternoon of each day counts. */
  dailies: Record<string, DailyRecord>;
  /** 1970s mode: afternoons in the terminal, bulls killed there, awards given. */
  terminal: { games: number; kills: number; awards: number };
  achievements: string[];
};

export const DEFAULT_SETTINGS: Settings = {
  playStyle: "classic",
  tradition: "corrida",
  style: "poster",
  slowMotion: true,
  crowd: "full",
  sound: true,
  quality: "medium",
  arenaSlow: false,
  arenaAssist: true,
};

export const emptyRecords = (): Records => ({
  corridas: 0,
  endings: { rested: 0, retired: 0, infirmary: 0, returned: 0 },
  tiers: [0, 0, 0, 0],
  passes: 0,
  closeCalls: 0,
  gorings: 0,
  bestTotal: 0,
  mostPasses: 0,
  course: emptyCourseRecords(),
  recortes: emptyRecortesRecords(),
});

export const emptyCourseRecords = (): CourseRecords => ({ courses: 0, tiers: [0, 0, 0, 0], attributes: 0, bestPoints: 0, coups: 0, leaps: 0, honoured: 0 });
export const emptyRecortesRecords = (): RecortesRecords => ({ turns: 0, tiers: [0, 0, 0, 0], moves: 0, close: 0, vaults: 0, bestScore: 0 });

/** A play style's records as saved, with anything a newer version added filled in. */
function normaliseRecords(saved: Partial<Records> | undefined): Records | undefined {
  if (!saved) return undefined;
  const empty = emptyRecords();
  return { ...empty, ...saved, course: { ...empty.course, ...saved.course }, recortes: { ...empty.recortes, ...saved.recortes } };
}

const EMPTY: Progress = {
  settings: DEFAULT_SETTINGS,
  records: {},
  career: normaliseCareer(undefined),
  dailies: {},
  terminal: { games: 0, kills: 0, awards: 0 },
  achievements: [],
};

type Saved = Omit<Progress, "achievements">;

export const solYSombraStore = createStore<Saved>(solYSombraManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => ({
    ...withoutAchievements(EMPTY),
    ...saved,
    settings: { ...DEFAULT_SETTINGS, ...saved.settings, playStyle: saved.settings?.playStyle === "arena" ? "arena" : "classic" },
    records: { classic: normaliseRecords(saved.records?.classic), arena: normaliseRecords(saved.records?.arena) },
    career: normaliseCareer(saved.career),
    dailies: saved.dailies ?? {},
    terminal: { ...EMPTY.terminal, ...saved.terminal },
  }),
});

/** Afternoons of every tradition in every play style, and those the crowd honoured (a lap of honour or more, or its like). */
const totalAfternoons = (p: Progress) => Object.values(p.records).reduce((sum, r) => sum + (r ? r.corridas + r.course.courses + r.recortes.turns : 0), 0);
const totalHonours = (p: Progress) =>
  Object.values(p.records).reduce((sum, r) => sum + (r ? r.tiers[2] + r.tiers[3] + r.course.tiers[2] + r.course.tiers[3] + r.recortes.tiers[2] + r.recortes.tiers[3] : 0), 0);

const progress = createProgress<Progress>(solYSombraManifest.id, solYSombraStore, {
  // An afternoon counts as won when the crowd gives a lap of honour or more (the band, a standing ovation).
  play: (before, after) => (totalAfternoons(after) > totalAfternoons(before) ? { won: totalHonours(after) > totalHonours(before) } : null),
  dailies: (p) => p.dailies,
});

export const getProgress = progress.get;

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

/** Forgets everything the game remembers, the keycaps included. */
export const resetProgress = () => forgetGame(solYSombraManifest.id);

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const withAchievement = (p: Progress, id: string): Progress => (p.achievements.includes(id) ? p : { ...p, achievements: [...p.achievements, id] });
