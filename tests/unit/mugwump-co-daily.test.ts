import { describe, expect, it } from "vitest";
import { dailyHunt, dailyShare } from "@/lib/mugwump-co/daily";
import { applyAction } from "@/lib/mugwump-co/safari";

/*
 * Mugwump & Co.'s Daily Hunt, pinned: a change that would move a past day's
 * creatures fails here, so everyone who played a day keeps the same hunt.
 */

describe("Mugwump & Co.'s Daily Hunt", () => {
  it("deals the same creatures in the same places on the first day and on New Year's Day", () => {
    const first = dailyHunt(new Date(2026, 11, 7));
    expect(first.number).toBe(1);
    expect(first.safari.config.members).toEqual(["mugwump", "hurkle", "muffle", "rootle"]);
    expect(first.safari.hidden).toEqual([
      { x: 4, y: 4 },
      { x: 9, y: 2 },
      { x: 7, y: 8 },
      { x: 1, y: 9 },
    ]);
    const later = dailyHunt(new Date(2027, 0, 1));
    expect(later.number).toBe(26);
    expect(later.safari.hidden).toEqual([
      { x: 9, y: 2 },
      { x: 1, y: 8 },
      { x: 0, y: 1 },
      { x: 3, y: 6 },
    ]);
  });

  it("shares a line of tool marks, the last one ticked, and the score", () => {
    let { safari } = dailyHunt(new Date(2026, 11, 7));
    for (const at of safari.hidden) safari = applyAction(safari, { tool: "pebble", probe: { at } });
    expect(dailyShare(1, safari)).toBe("Mugwump & Co. · Daily Hunt #1\n\u{1FAA8}\u{1FAA8}\u{1FAA8}\u{2705}  all 4 found in 4 actions");
  });
});
