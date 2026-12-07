import type { Rng } from "@/lib/kit/rng";
import type { Flight, Scored } from "./meter";

/*
 * Where on the board a scored throw sticks. The ring is decided by the meter;
 * this only places the dart inside it, so the picture always agrees with the
 * points. Board units: the outer edge of the 10 ring is radius 1.
 */

/** Outer radius of each ring, from the gold outwards. */
export const BOARD_RINGS: readonly [number, number, number, number] = [0.16, 0.42, 0.7, 1];

/** How far past the board's edge a miss can land: onto the backboard, the frame or out of the booth. */
export const MISS_REACH = 0.9;

export type Spot = {
  /** Board units, x to the right and y up from the centre. */
  x: number;
  y: number;
  /** True when the dart is off the board and will bounce away. */
  missed: boolean;
};

const RING_INDEX: Record<number, number> = { 40: 0, 30: 1, 20: 2, 10: 3 };

export function landingSpot(scored: Scored, flight: Flight, rng: Rng): Spot {
  // Pro throws carry their own direction (low when underpowered); a one-click throw goes left or right of its line with a tilt.
  const direction =
    flight.release.type === "pro" && Math.hypot(flight.across, flight.up) > 1e-6
      ? Math.atan2(flight.up, flight.across)
      : (flight.across < 0 ? Math.PI : 0) + (rng.float() - 0.5) * 2.2;
  const inset = 0.08;
  let radius: number;
  if (scored.points === 0) {
    radius = 1.06 + scored.depth * MISS_REACH;
  } else {
    const ring = RING_INDEX[scored.points];
    const inner = ring === 0 ? 0 : BOARD_RINGS[ring - 1];
    const outer = BOARD_RINGS[ring];
    const band = outer - inner;
    radius = ring === 0 ? scored.depth * outer * 0.85 : inner + band * (inset + (1 - 2 * inset) * scored.depth);
  }
  return { x: Math.cos(direction) * radius, y: Math.sin(direction) * radius, missed: scored.points === 0 };
}
