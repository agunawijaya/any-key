import { createRng } from "../kit/rng";
import { dailyDate, shareString } from "../kit/daily";
import { frameWorldsOf } from "./generate";
import { wombatsManifest } from "./manifest";
import { GENERATORS } from "./registry";
import type { Outcome, PageRecord } from "./session";
import type { Level } from "./types";
import { DEFAULT_WORDS, type PlayerWords } from "./words";
import type { WorldId } from "./worlds";

/*
 * The Daily Story: five pages a day at each level, the same for everyone.
 * The pages (generator, frame, world and seed) come from the date alone, and
 * the story's things are the book's own, so every player counts the same
 * wombats; only the names on the page are the player's.
 */

export const DAILY_LENGTH = 5;

export type DailyStory = { key: string; number: number; seed: string; plan: { generator: string; frame: string; world: WorldId }[] };

/** Five pages on five different topics, chosen from the date. */
export function dailyStory(level: Level, date = new Date()): DailyStory {
  const { key, day, number } = dailyDate(date, wombatsManifest.daily?.epoch);
  const rng = createRng(`wombats/daily/${day}/${level}`);
  const pool = rng.shuffle(GENERATORS.filter((g) => g.level === level));
  const seenTopics = new Set<string>();
  const picked = pool.filter((g) => (seenTopics.has(g.topic) ? false : (seenTopics.add(g.topic), true))).slice(0, DAILY_LENGTH);
  const plan = picked.map((g) => {
    const frame = rng.pick(g.frames);
    return { generator: g.id, frame, world: rng.pick(frameWorldsOf(g, frame)) };
  });
  return { key, number, seed: `wombats/daily/${day}/${level}`, plan };
}

/** The player's names with the book's own things, so the numbers match everyone else's. */
export const dailyWords = (words: PlayerWords): PlayerWords => ({ ...words, things: DEFAULT_WORDS.things });

const MARK: Record<Outcome, string> = { "first-try": "🟩", "after-tries": "🟨", "with-walk": "🟦", shown: "⬜" };

const LEVEL_NAME: Record<Level, string> = { primary: "Primary", middle: "Middle School", high: "High School", university: "University" };

/** "Wombats · Daily #12 / Middle School · 5/5 · no hints / 🟩🟩🟨🟩🟩". */
export function dailyShare(number: number, level: Level, records: PageRecord[]): string {
  const right = records.filter((r) => r.outcome === "first-try" || r.outcome === "after-tries").length;
  const hints = records.reduce((n, r) => n + r.hints, 0) + records.filter((r) => r.walked).length;
  const help = hints === 0 ? "no hints" : `${hints} ${hints === 1 ? "hint" : "hints"}`;
  return shareString({ title: "Wombats", number, score: `${LEVEL_NAME[level]} · ${right}/${records.length} · ${help}`, grid: records.map((r) => MARK[r.outcome]).join("") });
}
