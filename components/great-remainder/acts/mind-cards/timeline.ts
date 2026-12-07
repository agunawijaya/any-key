import { sfx } from "../../sound";
import { clamp01, ease } from "../../theatre/motion";

/*
 * The Mind Cards' signature moment as a timeline: the cards light up one by
 * one as binary digits, gold pours from the lit ones into the lock's
 * tumblers, the shackle springs and the number climbs out. Every screen
 * that plays it (the Show, the Reveal, the Apprentice, Perform) reads it
 * from here, so it always runs the same way.
 */

const FLARE = { start: 0.1, step: 0.18, length: 0.45 };
const POUR = { start: 0.9, step: 0.12, length: 0.8 };
export const LOCK_OPENS = 2.3;
/** Seconds from the first card lighting to the number standing clear of the lock. */
export const REVEAL_LENGTH = 3.2;

export type RevealFrame = { flare: number[]; pour: number[]; open: number; rise: number; burst: number };

export function revealFrame(t: number, count: number): RevealFrame {
  const cards = Array.from({ length: count }, (_, i) => i);
  return {
    flare: cards.map((i) => ease((t - FLARE.start - i * FLARE.step) / FLARE.length)),
    pour: cards.map((i) => ease((t - POUR.start - i * POUR.step) / POUR.length)),
    open: ease((t - LOCK_OPENS) / 0.45),
    rise: ease((t - LOCK_OPENS - 0.1) / 0.7),
    burst: clamp01((t - LOCK_OPENS) / 0.9) * (1 - clamp01((t - 6) / 1.5)),
  };
}

/** The frame with everything already done, for reduced motion and for screens that arrive after it. */
export const revealDone = (count: number) => revealFrame(100, count);

/** The sounds of the moment, scheduled together when it starts. */
export function revealSounds(marks: readonly boolean[]) {
  marks.forEach((on, i) => {
    if (on) sfx.tumbler(POUR.start + i * POUR.step + POUR.length);
  });
  window.setTimeout(() => {
    sfx.spring();
    sfx.chime();
  }, LOCK_OPENS * 1000);
}
