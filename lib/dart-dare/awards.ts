import { deepestDeficit, longestBullseyeRun, throwsBy, type MatchState } from "./match";
import type { MeterType } from "./meter";

/*
 * Which keycaps a finished game earns. Achievements belong to the device,
 * not to one name, so in a party game any human seat can earn them; the
 * win-shaped ones need a human among the winners.
 */

export type GameKind = "party" | "vs-cpu" | "sprint" | "daily";

export type GameSettingsUsed = { meter: MeterType; steady: boolean };

export function earnedBy(state: MatchState, kind: GameKind, used: GameSettingsUsed): string[] {
  const ids = new Set<string>();
  const seats = state.config.seats;
  const humans = seats.map((s, i) => (s.kind === "human" ? i : -1)).filter((i) => i >= 0);
  const winners = state.winners ?? [];
  const contest = seats.length > 1;

  for (const seat of humans) {
    if (longestBullseyeRun(state, seat) >= 3) ids.add("three-in-gold");
    if (!contest || !winners.includes(seat)) continue;
    const darts = throwsBy(state, seat);
    ids.add("first-200");
    if (darts.filter((d) => d.style === "underarm").length >= 3) ids.add("lost-throw");
    if (darts.every((d) => d.style === "fast")) ids.add("nerve-of-steel");
    if (darts.every((d) => d.style === "controlled")) ids.add("slow-and-steady");
    if (deepestDeficit(state, seat) >= 60) ids.add("comeback");
    if (seats.some((s) => s.kind === "cpu" && s.rival === "clutch") && winners.length === 1) ids.add("clutch-beater");
    if (used.meter === "pro" && !used.steady) ids.add("two-clicks");
  }
  if (kind === "party" && seats.length >= 8 && state.winners) ids.add("full-house");
  return [...ids];
}
