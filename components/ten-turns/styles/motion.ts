/*
 * Whether the collection asks for reduced motion, read by styles every frame
 * (cheaply: the answer is kept and refreshed only when the setting changes).
 * Styles use it for their own small motions: the plotter's boiling lines,
 * the lab's emergency pulse, the drifting motes and fireflies.
 */

import { prefersReducedMotion, subscribeMotion } from "@/lib/kit/appearance";

let reduced: boolean | null = null;

export function motionReduced(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (reduced === null) {
    reduced = prefersReducedMotion();
    subscribeMotion(() => {
      reduced = prefersReducedMotion();
    });
  }
  return reduced;
}
