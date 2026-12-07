import { dailyDate } from "@/lib/kit/daily";
import type { RivalId, Seat } from "./match";
import { RIVALS } from "./rivals";

/*
 * The Daily Dare: one game a day, the same for everyone. You throw first,
 * then two rivals: Clutch always, and one of the other three in turn by
 * date. The seed fixes every needle's start and every rival dart, so the
 * only thing that differs between two players is their own timing.
 */

/** Daily #1 is the day Dart Dare was built. */
export const DAILY_EPOCH = "2026-12-07";

const GUESTS: RivalId[] = ["daredevil", "steady", "wildcard"];

export type DailyDare = { number: number; key: string; seed: string; rivals: RivalId[] };

export function dailyFor(date = new Date()): DailyDare {
  const { day, key, number } = dailyDate(date, DAILY_EPOCH);
  const guest = GUESTS[((day % GUESTS.length) + GUESTS.length) % GUESTS.length];
  return { number, key, seed: `dart-dare/daily/${key}`, rivals: [guest, "clutch"] };
}

export function rivalSeat(id: RivalId): Seat {
  return { kind: "cpu", rival: id, name: RIVALS[id].name, colour: RIVALS[id].colour };
}
