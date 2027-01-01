import type { Game } from "./engine";

/** What the player's own bombs did during a game; the engine can't tell who set a bomb off. */
export type Events = { chainBest: number; popped: boolean };

/**
 * The keycaps whose condition is met the moment it happens, so they are awarded
 * then and survive a restart or leaving the screen.
 */
export function earnedMidRun(g: Game, events: Events): string[] {
  const ids: string[] = [];
  if (g.dives > 0) ids.push("under-keys");
  if (g.tunnels > 0) ids.push("wraparound");
  if (events.chainBest >= 15) ids.push("chain-reaction");
  if (g.rushes > 0) ids.push("rush-hour");
  if (g.collected.length === 6) ids.push("spelled-it");
  if (events.popped) ids.push("pop");
  if (g.stoneBroken > 0) ids.push("not-set-in-stone");
  if (g.copycatPops > 0) ids.push("copy-that");
  return ids;
}

/** Keycaps that need a finished run: getting out, and getting out cleanly. */
export function earnedOnEscape(g: Game): string[] {
  if (g.state !== "won") return [];
  const ids: string[] = [];
  const level = g.s.id;
  if ((level === "normal" || level === "hard" || level === "daily") && g.maxHesitation <= 0.5) ids.push("no-hesitation");
  if (level === "hard" && g.hits === 0) ids.push("untouched");
  return ids;
}

/** Everything a finished game has earned, whatever the mode. */
export const earnedBy = (g: Game, events: Events) => [...earnedMidRun(g, events), ...earnedOnEscape(g)];
