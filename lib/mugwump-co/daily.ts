import { dailyDate, shareString, type DailyDate } from "@/lib/kit/daily";
import type { ToolId } from "./creature";
import { mugwumpCoManifest } from "./manifest";
import { createSafari, type Safari } from "./safari";

/*
 * The Daily Hunt: one Wetlands safari a day, four creatures, the same layout
 * for everyone on the same date. Numbered by the kit from the game's epoch,
 * and shared as a line of tool marks, one per action.
 */

export const DAILY_LEVEL = "wetlands" as const;

export type DailyHunt = DailyDate & { safari: Safari };

/** Today's hunt (or another day's), seeded by the date alone. */
export function dailyHunt(date = new Date()): DailyHunt {
  const day = dailyDate(date, mugwumpCoManifest.daily?.epoch);
  return { ...day, safari: createSafari(DAILY_LEVEL, `daily/${day.key}`) };
}

/** One mark per tool, as pasted into chats. Only the share text uses these; the page draws its own. */
const MARKS: Record<ToolId, string> = { pebble: "\u{1FAA8}", vane: "\u{1F9ED}", lantern: "\u{1F3EE}", thermometer: "\u{1F321}\u{FE0F}", steps: "\u{1F463}" };
const DONE = "\u{2705}";

/** The share text: the actions in order, the last one ticked when it finished the hunt, and the score. */
export function dailyShare(number: number, safari: Safari): string {
  const marks = safari.readings.map((r, i) => (safari.status === "won" && i === safari.readings.length - 1 ? DONE : (MARKS[r.action.tool] ?? "")));
  const found = safari.foundBy.filter((n) => n !== null).length;
  const total = safari.hidden.length;
  const used = safari.readings.length;
  const score = safari.status === "won" ? `all ${total} found in ${used} actions` : `${found} of ${total} found in ${used} actions`;
  return shareString({ title: mugwumpCoManifest.title, label: "Daily Hunt", number, grid: `${marks.join("")}  ${score}` });
}
