import { dailyDate, shareString } from "../kit/daily";
import { paneAndSimpleManifest } from "./manifest";
import { dailyPlan, type PuzzlePlan } from "./puzzles";

/* The Daily Window: one puzzle, the same for everyone today. */

export type DailyWindow = { key: string; number: number; plan: PuzzlePlan };

export function dailyWindow(date = new Date()): DailyWindow {
  const { key, day, number } = dailyDate(date, paneAndSimpleManifest.daily!.epoch);
  return { key, number, plan: dailyPlan(day, date.getDay()) };
}

/**
 * What players paste into chats, a square for each roll:
 *
 *   Pane & Simple · Daily Window #3
 *   Solved on the 3rd roll
 *   🟥🟥🟩
 */
export function dailyShare(number: number, { rolls, hints }: { rolls: number; hints: number }): string {
  const helped = hints ? ` with ${hints} ${hints === 1 ? "hint" : "hints"}` : "";
  const shown = Math.min(rolls, 12);
  return shareString({ title: paneAndSimpleManifest.title, label: "Daily Window", number, score: `Solved on ${ordinal(rolls)} roll${helped}`, grid: "🟥".repeat(shown - 1) + "🟩" });
}

export function ordinal(n: number) {
  if (n === 1) return "the first";
  const tail = n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `the ${n}${tail}`;
}
