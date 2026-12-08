import type { Rng } from "@/lib/kit/rng";

/*
 * The book of tricks. Every trick is an act with three parts: the Show (the
 * magician performs it on the player), the Reveal (the curtain opens on the
 * mathematics) and the Apprentice track (the player learns it, then performs
 * it). This file is the contract between the book and the acts: an act's
 * engine implements `ActEngine`, its screens are registered by id in
 * `components/great-remainder/acts/`, and the book lists `ACTS` in order.
 *
 * Acts not built yet stay in the book as "coming" pages so the contents
 * keep their final shape.
 */

export type ActId = "boomerang" | "mind-cards" | "undo-machine" | "twenty-one" | "always-1089" | "doomsday" | "liars-gear";

export type ActSpec = {
  id: ActId;
  /** Its place in the book, 1 to 7. */
  number: number;
  title: string;
  /** The mathematics, in a few plain words. */
  secret: string;
  /** What the act's Show promises, for the contents page. */
  teaser: string;
  /** False for an act a later prompt adds: the book shows it as coming. */
  ready: boolean;
  /** The keycap a mastered Apprentice track earns. */
  masteryKeycap?: string;
};

export const ACTS: readonly ActSpec[] = [
  {
    id: "boomerang",
    number: 1,
    title: "Boomerang",
    secret: "Remainders by 3, 5 and 7",
    teaser: "Think of a number. Tell me three remainders. I'll throw it back to you.",
    ready: true,
    masteryKeycap: "gearhead",
  },
  { id: "mind-cards", number: 2, title: "Mind Cards", secret: "Binary", teaser: "Tell me which cards your number is on.", ready: true, masteryKeycap: "binary-mind" },
  { id: "undo-machine", number: 3, title: "The Undo Machine", secret: "Inverse operations", teaser: "Do six sums to a number; I'll run them backwards.", ready: true, masteryKeycap: "run-it-backwards" },
  { id: "twenty-one", number: 4, title: "21 Cards", secret: "Base three", teaser: "Remember one card. Point at its column, three times.", ready: true, masteryKeycap: "middle-card" },
  { id: "always-1089", number: 5, title: "Always 1089", secret: "Digit algebra", teaser: "Reverse, subtract, reverse, add. The answer's been in the envelope all along.", ready: true, masteryKeycap: "nine-in-the-middle" },
  { id: "doomsday", number: 6, title: "Doomsday", secret: "Day-of-the-week arithmetic", teaser: "Name a date; I'll name the weekday.", ready: true, masteryKeycap: "calendar-mind" },
  {
    id: "liars-gear",
    number: 7,
    title: "The Liar's Gear",
    secret: "Spare remainders catch a lie",
    teaser: "One of you may lie to me. I'll know.",
    ready: true,
    masteryKeycap: "honest-liar",
  },
];

export const actById = (id: ActId) => ACTS.find((act) => act.id === id) as ActSpec;

/* ---------- The Apprentice track ---------- */

export type LessonSpec = {
  id: string;
  title: string;
  /** One line on what the lesson teaches. */
  teaches: string;
  /** Exercises to get right in a row to pass it. */
  needed: number;
};

/** Where an exercise comes from: a lesson, or a performance for the crowd. */
export type Stage = { kind: "lesson"; lesson: string } | { kind: "performance" };

export type Verdict = {
  correct: boolean;
  /** Close but not quite, for a kinder line ("count again"). */
  near?: boolean;
};

/** Speed Apprentice's three bands, from gentle to fierce. */
export const SPEED_BANDS = ["warm-up", "nimble", "lightning"] as const;
export type SpeedBand = (typeof SPEED_BANDS)[number];

/**
 * What an act's engine provides. `Given` is what the player is shown (the
 * audience's remainders), `Answer` what they reply (a number, or a gear and
 * a number). Exercises are seeded, so a performance can be replayed.
 *
 * An act that can be asked as a quick question gives `speedExercise` too;
 * Speed Apprentice then draws on it once the act is mastered (ADR 0031).
 */
export type ActEngine<Given, Answer> = {
  id: ActId;
  lessons: readonly LessonSpec[];
  /** Performances without hints that master the act. */
  masteryPerformances: number;
  exercise(stage: Stage, rng: Rng): { given: Given; answer: Answer };
  judge(given: Given, answer: Answer, reply: Answer): Verdict;
  /** One quick question for Speed Apprentice at the given band. */
  speedExercise?(band: SpeedBand, rng: Rng): { given: Given; answer: Answer };
};

/* ---------- The player's place in the book ---------- */

export type ActProgress = {
  showSeen: boolean;
  revealSeen: boolean;
  lessonsPassed: string[];
  performances: number;
  /** Performances done with no hint shown. */
  cleanPerformances: number;
  mastered: boolean;
};

export const FRESH_ACT: ActProgress = { showSeen: false, revealSeen: false, lessonsPassed: [], performances: 0, cleanPerformances: 0, mastered: false };

/** The Apprentice track opens once the act's Show has been seen: story pacing, not levelling. */
export const apprenticeOpen = (progress: ActProgress) => progress.showSeen;

/** The next act's page in story order, after the one just finished. */
export function nextReadyAct(after: ActId): ActSpec | undefined {
  const from = ACTS.findIndex((act) => act.id === after);
  return ACTS.slice(from + 1).find((act) => act.ready);
}

/** Records one performance; mastery comes with enough clean ones. */
export function afterPerformance(progress: ActProgress, engine: Pick<ActEngine<unknown, unknown>, "masteryPerformances">, outcome: { correct: boolean; hinted: boolean }): ActProgress {
  if (!outcome.correct) return { ...progress, performances: progress.performances + 1 };
  const clean = progress.cleanPerformances + (outcome.hinted ? 0 : 1);
  return { ...progress, performances: progress.performances + 1, cleanPerformances: clean, mastered: progress.mastered || clean >= engine.masteryPerformances };
}
