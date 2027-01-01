import { dailyDate } from "@/lib/kit/daily";
import type { Game } from "./engine";
import { LEVELS, type Settings } from "./levels";
import { outtaManifest } from "./manifest";

/*
 * The Daily Escape: one screen a day, the same for everyone (Normal rules,
 * a seed from the date). The share text is a short timeline of the run in
 * coloured squares, like the word games people post.
 */

export type Daily = { number: number; key: string; seed: number; settings: Settings };

export function dailyFor(date = new Date()): Daily {
  const { day, key, number } = dailyDate(date, outtaManifest.daily?.epoch);
  return { number, key, seed: 70_000 + ((day * 7919) % 99_991), settings: { ...LEVELS.normal, id: "daily", name: "Daily Escape" } };
}

const SQUARE: Record<string, string> = { m: "🟩", h: "🟨", k: "🟦", b: "🟧", x: "🟥" };
const RANK = "mhkbx";

/** Ten squares for the run: each tenth of it shows the most eventful second in it. */
export function timelineSquares(timeline: string[]) {
  if (!timeline.length) return "";
  const out: string[] = [];
  for (let k = 0; k < 10; k++) {
    const from = Math.floor((k * timeline.length) / 10);
    const to = Math.max(from + 1, Math.floor(((k + 1) * timeline.length) / 10));
    const slice = timeline.slice(from, to);
    const top = slice.reduce((a, b) => (RANK.indexOf(b) > RANK.indexOf(a) ? b : a), "m");
    out.push(SQUARE[top]);
  }
  return out.join("");
}

/** What the Daily shows where its number would be: the first run that starts counts, the rest are practice. */
export const dailyTag = (daily: Daily, practice: boolean) => (practice ? "Practice" : `Daily #${daily.number}`);

export const dailyTitle = (daily: Daily, practice: boolean) => (practice ? "Daily Escape · Practice" : `Daily Escape #${daily.number}`);

/** A day's counting run as saved. `left` marks one that was walked away from, restarted or never finished. */
export type DailyEntry = { won: boolean; time: number; share: string; left?: boolean };

export function shareText(daily: Daily, g: Game, practice = false) {
  const hits = `${g.hits} ${g.hits === 1 ? "hit" : "hits"}`;
  const squares = timelineSquares(g.timeline);
  const head = `Outta Here · ${dailyTag(daily, practice)}`;
  if (g.state === "playing") return [head, `left at ${g.t.toFixed(1)} s · ${hits}`, `${squares} ➖`.trim()].join("\n");
  const stars = g.stars().map((s) => (s ? "★" : "☆")).join("");
  const end = g.state === "won" ? "➕" : "✖️";
  return [head, `${g.state === "won" ? `${g.t.toFixed(1)} s` : "caught"} · ${stars} · ${hits}`, `${squares} ${end}`].join("\n");
}

/**
 * The day's counting run as it stands in `g`: finished, or left unfinished if it is still playing.
 * A finished entry is never replaced; an unfinished one is, as the run goes on or ends.
 */
export function withDailyRun(entries: Record<string, DailyEntry>, daily: Daily, g: Game): Record<string, DailyEntry> {
  const old = entries[daily.key];
  if (old && !old.left) return entries;
  const unfinished = g.state === "playing";
  return { ...entries, [daily.key]: { won: g.state === "won", time: g.t, share: shareText(daily, g), ...(unfinished ? { left: true } : {}) } };
}
