import { useSyncExternalStore } from "react";
import { forgetGame } from "@/lib/kit/forget";
import { createProgress, withoutAchievements } from "@/lib/kit/progress";
import { createStore } from "@/lib/kit/save";
import { ACTS, FRESH_ACT, SPEED_BANDS, type ActId, type ActProgress, type SpeedBand } from "./acts";
import type { DuelLevel } from "./duel";
import { greatRemainderManifest } from "./manifest";

/** Everything The Great Remainder remembers lives in this browser only, in the kit store `anykey.great-remainder.save`. */

export const MAGICIANS = ["vesper", "orlando", "marigold"] as const;
export type MagicianId = (typeof MAGICIANS)[number];

export type HintLevel = "gears" | "on-request" | "off";
export type EntryStyle = "dials" | "keypad";
export type Pacing = "full" | "brisk";

export type Settings = { magician: MagicianId; hints: HintLevel; entry: EntryStyle; pacing: Pacing };

export type DailyRecord = { solved: boolean; tries: number; share: string };

export type Progress = {
  /** False until the player has picked a magician at the stage door. */
  magicianChosen: boolean;
  settings: Settings;
  acts: Record<ActId, ActProgress>;
  duel: { level: DuelLevel; played: number; won: number; streak: number; bestStreak: number; grandWins: number };
  daily: Record<string, DailyRecord>;
  original: { rounds: number; negatives: number };
  /** Speed Apprentice: rounds run, the best score per band, the longest run of right answers. */
  speed: { rounds: number; bests: Record<SpeedBand, number>; bestStreak: number };
  /** Perform: tricks revealed to a live audience. */
  perform: { reveals: number };
  /** Times the 1978 Undo Machine's lightning has struck. */
  storms: number;
  achievements: string[];
};

const NO_BESTS = Object.fromEntries(SPEED_BANDS.map((band) => [band, 0])) as Record<SpeedBand, number>;

const freshActs = () => Object.fromEntries(ACTS.map((act) => [act.id, FRESH_ACT])) as Record<ActId, ActProgress>;

const EMPTY: Progress = {
  magicianChosen: false,
  settings: { magician: "vesper", hints: "gears", entry: "dials", pacing: "full" },
  acts: freshActs(),
  duel: { level: "apprentice", played: 0, won: 0, streak: 0, bestStreak: 0, grandWins: 0 },
  daily: {},
  original: { rounds: 0, negatives: 0 },
  speed: { rounds: 0, bests: NO_BESTS, bestStreak: 0 },
  perform: { reveals: 0 },
  storms: 0,
  achievements: [],
};

type Saved = Omit<Progress, "achievements">;

export const greatRemainderStore = createStore<Saved>(greatRemainderManifest.id, {
  version: 1,
  defaults: withoutAchievements(EMPTY),
  normalise: (saved) => {
    const acts = freshActs();
    for (const act of ACTS) acts[act.id] = { ...FRESH_ACT, ...saved.acts?.[act.id] };
    const settings = { ...EMPTY.settings, ...saved.settings };
    if (!MAGICIANS.includes(settings.magician)) settings.magician = EMPTY.settings.magician;
    return {
      ...withoutAchievements(EMPTY),
      ...saved,
      settings,
      acts,
      duel: { ...EMPTY.duel, ...saved.duel },
      original: { ...EMPTY.original, ...saved.original },
      speed: { ...EMPTY.speed, ...saved.speed, bests: { ...NO_BESTS, ...saved.speed?.bests } },
      perform: { ...EMPTY.perform, ...saved.perform },
    };
  },
});

const progress = createProgress<Progress>(greatRemainderManifest.id, greatRemainderStore, {
  // Every entry is a finished Daily; a lost one keeps the streak going as well as a won one.
  dailies: (p) => p.daily,
  play: (before, after) => (after.duel.played > before.duel.played ? { won: after.duel.won > before.duel.won } : null),
});

export const getProgress = progress.get;

/** Updates progress; returns the keycaps this update unlocked. */
export const updateProgress = progress.update;

/** Forgets everything The Great Remainder remembers, its keycaps included. */
export const resetProgress = () => forgetGame(greatRemainderManifest.id);

export function useProgress() {
  return useSyncExternalStore(progress.subscribe, progress.get, () => progress.empty);
}

export const withAchievement = (p: Progress, id: string): Progress => (p.achievements.includes(id) ? p : { ...p, achievements: [...p.achievements, id] });

export const updateAct = (p: Progress, id: ActId, change: (act: ActProgress) => ActProgress): Progress => ({ ...p, acts: { ...p.acts, [id]: change(p.acts[id]) } });

export const RIDDLES_FOR_RIDDLER = 7;

/** A Daily Riddle finished for the first time today. Practice replays record nothing. */
export function afterRiddle(p: Progress, key: string, record: DailyRecord): Progress {
  if (p.daily[key]) return p;
  const next = { ...p, daily: { ...p.daily, [key]: record } };
  return Object.values(next.daily).filter((d) => d.solved).length >= RIDDLES_FOR_RIDDLER ? withAchievement(next, "riddler") : next;
}

/** A finished Mind Duel. */
export function afterDuel(p: Progress, level: DuelLevel, won: boolean): Progress {
  const streak = won ? p.duel.streak + 1 : 0;
  const next: Progress = {
    ...p,
    duel: {
      ...p.duel,
      level,
      played: p.duel.played + 1,
      won: p.duel.won + (won ? 1 : 0),
      streak,
      bestStreak: Math.max(p.duel.bestStreak, streak),
      grandWins: p.duel.grandWins + (won && level === "grand" ? 1 : 0),
    },
  };
  return won && level === "grand" ? withAchievement(next, "duelist") : next;
}

/** One round of the 1978 program answered. */
export function afterOriginalRound(p: Progress, answer: number): Progress {
  const next = { ...p, original: { rounds: p.original.rounds + 1, negatives: p.original.negatives + (answer < 0 ? 1 : 0) } };
  return answer < 0 ? withAchievement(next, "seance-1978") : next;
}

/** A run of right answers this long, above the warm-up band, earns Speed Demon. */
export const SPEED_DEMON_STREAK = 10;

/** A Speed Apprentice round finished: its score, and the longest run of right answers in it. */
export function afterSpeedRound(p: Progress, band: SpeedBand, score: number, streak: number): Progress {
  const next: Progress = {
    ...p,
    speed: {
      rounds: p.speed.rounds + 1,
      bests: { ...p.speed.bests, [band]: Math.max(p.speed.bests[band], score) },
      bestStreak: Math.max(p.speed.bestStreak, streak),
    },
  };
  return band !== "warm-up" && streak >= SPEED_DEMON_STREAK ? withAchievement(next, "speed-demon") : next;
}

/** A trick revealed in Perform mode, in front of whoever is watching. */
export const afterPerformReveal = (p: Progress): Progress => withAchievement({ ...p, perform: { reveals: p.perform.reveals + 1 } }, "opening-night");

/** The 1978 Undo Machine was told it was wrong twice, and the lightning struck. */
export const afterStorm = (p: Progress): Progress => withAchievement({ ...p, storms: p.storms + 1 }, "storm-in-a-teacup");
