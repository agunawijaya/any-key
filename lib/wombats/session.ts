import { answerText, stepValueText } from "./answer";
import { chooseNext, makeProblem, recentAsidesOf, remember, type Preferences, type Recent } from "./generate";
import type { Level, Problem } from "./types";
import type { PlayerWords } from "./words";
import type { WorldId } from "./worlds";
import { climbAfter, PLACEMENT_LENGTH, placementAfter, RUNGS, startClimb, type Climb } from "./ladder";

/*
 * A run of pages in the book, in any of its modes: a Story Time (ten pages,
 * then the inventory), the Daily Story (five planned pages, the same for
 * everyone), the placement (eight pages that climb or drop a rung each), or
 * Practice (endless, on chosen topics). Adaptive play carries a ladder that
 * moves the level as the player goes. The 1981
 * program kept a line per problem (the objects, the sum, the answer and a
 * code for where the player went wrong) and scored right answers against
 * every wrong try. The inventory here keeps the same bones, says them in
 * words, and adds where the help was used.
 */

export const STORY_LENGTH = 10;

export type Outcome = "first-try" | "after-tries" | "with-walk" | "shown";

export type PageRecord = {
  problemId: string;
  title: string;
  topic: string;
  thing: string;
  /** The bare sum, as the 1981 inventory printed it: "7 × 7 = 49". */
  sum: string;
  answer: string;
  outcome: Outcome;
  wrongTries: number;
  hints: number;
  walked: boolean;
  /** The steps of the walk where the player slipped first. */
  slips: string[];
  /** A mistake the book recognised, in its own words. */
  diagnosis?: string;
};

export type StoryMode = "story" | "daily" | "placement" | "practice";

export type StoryTime = {
  mode: StoryMode;
  /** Pages in the run; Practice never ends on its own. */
  length: number;
  level: Level;
  /** Practice can narrow to chosen topics, as the 1981 program narrowed to chosen operations. */
  topics?: string[];
  /** Adaptive play: where on the ladder the run stands. */
  climb?: Climb;
  /** The placement's current rung. */
  placement?: number;
  /** The Daily Story's date and number. */
  daily?: { key: string; number: number };
  seed: string;
  words: PlayerWords;
  preferences: Preferences;
  index: number;
  recent: Recent;
  records: PageRecord[];
  /** Pages decided in advance (the Daily Story, staged frames); the rest are chosen as the story goes. */
  plan?: { generator: string; frame: string; world: WorldId }[];
};

export function startStoryTime(level: Level, seed: string, words: PlayerWords, preferences: Preferences, recent: Recent = [], plan?: StoryTime["plan"]): StoryTime {
  return { mode: "story", length: STORY_LENGTH, level, seed, words, preferences, index: 0, recent, records: [], ...(plan ? { plan } : {}) };
}

/** Story Time on the ladder: the level moves as the player goes. */
export function startAdaptive(rung: number, seed: string, words: PlayerWords, preferences: Preferences, recent: Recent = []): StoryTime {
  return { ...startStoryTime(RUNGS[rung].level, seed, words, preferences, recent), climb: startClimb(rung) };
}

export function startPlacement(seed: string, words: PlayerWords, preferences: Preferences): StoryTime {
  return { ...startStoryTime("primary", seed, words, preferences), mode: "placement", length: PLACEMENT_LENGTH, placement: 0 };
}

export function startPractice(level: Level, topics: string[], seed: string, words: PlayerWords, preferences: Preferences, recent: Recent = []): StoryTime {
  return { ...startStoryTime(level, seed, words, preferences, recent), mode: "practice", length: Number.POSITIVE_INFINITY, topics };
}

/** Where the run stands now: its level and largest number. */
export function standing(story: StoryTime): { level: Level; numberSize: Preferences["numberSize"] } {
  const rung = story.placement ?? story.climb?.rung;
  if (rung !== undefined) return { level: RUNGS[rung].level, numberSize: RUNGS[rung].numberSize };
  return { level: story.level, numberSize: story.preferences.numberSize };
}

/** The problem on the current page. Same seed and index, same problem. */
export function currentProblem(story: StoryTime): Problem {
  const seed = `${story.seed}/${story.index}`;
  const { level, numberSize } = standing(story);
  const next = story.plan?.[story.index] ?? chooseNext({ level, topics: story.topics, recent: story.recent, seed });
  return makeProblem({ seed, generator: next.generator, frame: next.frame, world: next.world, words: story.words, preferences: { ...story.preferences, numberSize }, recentAsides: recentAsidesOf(story.recent) });
}

/** Writes the page's line in the inventory and turns to the next. */
export function finishProblem(story: StoryTime, problem: Problem, result: Omit<PageRecord, "problemId" | "title" | "topic" | "thing" | "sum" | "answer">): StoryTime {
  const record: PageRecord = {
    problemId: problem.id,
    title: problem.title,
    topic: problem.topic,
    thing: problem.scene.groups[0]?.label ?? problem.asked.label,
    sum: bareSum(problem),
    answer: answerText(problem.answer, story.preferences.currency),
    ...result,
  };
  return {
    ...story,
    index: story.index + 1,
    records: [...story.records, record],
    recent: remember(story.recent, problem),
    ...(story.climb ? { climb: climbAfter(story.climb, result.outcome) } : {}),
    ...(story.placement !== undefined ? { placement: placementAfter(story.placement, result.outcome) } : {}),
  };
}

export const isFinished = (story: StoryTime) => story.records.length >= story.length;

/** The worked steps, joined: "7 × 7 = 49", or "120 ÷ 4 = 30; 30 × 3 = 90". */
export function bareSum(problem: Problem): string {
  return problem.steps.map((s) => `${s.work} = ${stepValueText(s)}`).join("; ");
}

export type Tally = { right: number; wrong: number; score: number; firstTry: number; hints: number; walks: number; praise: "" | "well-done" | "very-well-done" };

/**
 * The score as 1981 kept it: right answers against right answers plus every
 * wrong try. Over 90% earns a "well done", over 95% a "very well done".
 */
export function tally(records: PageRecord[]): Tally {
  const right = records.filter((r) => r.outcome !== "shown").length;
  const wrong = records.reduce((n, r) => n + r.wrongTries, 0) + records.filter((r) => r.outcome === "shown").length;
  const score = right + wrong === 0 ? 0 : Math.floor((100 * right) / (right + wrong));
  return {
    right,
    wrong,
    score,
    firstTry: records.filter((r) => r.outcome === "first-try").length,
    hints: records.reduce((n, r) => n + r.hints, 0),
    walks: records.filter((r) => r.walked).length,
    praise: score >= 95 ? "very-well-done" : score >= 90 ? "well-done" : "",
  };
}
