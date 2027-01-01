/*
 * What the R and N keys mean on the flight screens. Kept apart from the
 * components so the rules can be tested without rendering a flight.
 */

/** A flight that has started and not ended would be thrown away by a restart. */
export function restartKeyAction(flight: { flown: boolean; ended: boolean; menuOpen: boolean }): "restart" | "ask" {
  // The pause menu's own Restart item is a deliberate choice; no second question.
  if (flight.menuOpen || flight.ended || !flight.flown) return "restart";
  return "ask";
}

/**
 * N on the results card follows the button the card shows: "Next mission"
 * only after a clear, and a failed mission offers the same mission again.
 * A result with no mission behind it has no N at all.
 */
export function nextKeyAction(result: { isMission: boolean; cleared: boolean; hasNext: boolean }): "next" | "retry" | "none" {
  if (!result.isMission) return "none";
  if (!result.cleared) return "retry";
  return result.hasNext ? "next" : "none";
}
