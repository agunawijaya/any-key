/*
 * Daily Wiring: one hidden-wiring board a day, the same for everyone, made
 * from the day's number by the Classic generator.
 */

import { dailyDate } from "@/lib/kit/daily";
import type { Circuit } from "./circuit";
import { flipwireManifest } from "./manifest";
import { classicCircuit } from "./wiring";

export type DailyWiring = { number: number; key: string; day: number; circuit: Circuit & { par: number } };

export function dailyWiringFor(date = new Date()): DailyWiring {
  const { key, day, number } = dailyDate(date, flipwireManifest.daily!.epoch);
  return { key, day, number, circuit: { ...classicCircuit(`daily-${day}`), id: `daily-${day}`, name: "Daily Wiring" } };
}
