import type { SweepJudgement } from "./arena";
import type { RecorteMove } from "./rig/recortes";

/*
 * The Arena in the Course Camarguaise and the Recortes: each run of the
 * bull has a moment to press on, and the press is judged against it on the
 * ring's own clock, as the corrida's sweep is. In a raset there are two:
 * let go of the hook as the head crosses (the sweep), and press at the
 * boards to go over (the vault). In the Recortes one: the break of the
 * quiebro, the start of the spin, the takeoff of a leap or a vault.
 *
 * Each judgement scales the engine's odds: a good sweep snatches more
 * often, a good vault is caught less, a well-timed move is safer and the
 * jury adds a little for it.
 */

/** Half-widths of the good window, in seconds of ring time. */
export const WINDOWS = {
  sweep: 0.12,
  vault: 0.15,
  recorte: { quiebro: 0.14, spin: 0.15, leap: 0.12, vault: 0.1 } satisfies Record<RecorteMove, number>,
};

/** The slower pace setting: the ring runs at this speed and the windows are this much wider. */
export const SLOW = { timeScale: 0.78, widen: 1.3 };

export function judge(error: number | null, window: number): SweepJudgement {
  if (error === null) return "none";
  return error < -window ? "early" : error > window ? "late" : "good";
}

/** How far outside the window, in windows (0 inside it). */
const overBy = (error: number, window: number) => Math.min(3, Math.max(0, (Math.abs(error) - window) / window));

/** The sweep of the hook: scales the chance of the snatch. */
export function sweepFactor(error: number | null, window: number) {
  const j = judge(error, window);
  if (j === "none" || error === null) return 0;
  if (j === "good") return 1.15 - 0.3 * (error / window) ** 2;
  return Math.max(0.2, 0.6 - 0.15 * overBy(error, window));
}

/** The press at the boards: scales the chance of being caught going over. Late is worse than early. */
export function escapeFactor(error: number | null, window: number) {
  const j = judge(error, window);
  if (j === "none" || error === null) return 2.5;
  if (j === "good") return 0.7 + 0.2 * (error / window) ** 2;
  return j === "early" ? 1.3 + 0.2 * overBy(error, window) : 1.6 + 0.5 * overBy(error, window);
}

/** A recorte's timing: scales the risk, and a well-timed move earns the jury's flair. */
export function recorteTiming(error: number | null, window: number) {
  const j = judge(error, window);
  if (j === "none" || error === null) return { risk: 3, flair: 0, judgement: j };
  if (j === "good") return { risk: 0.6 + 0.35 * (error / window) ** 2, flair: 0.6 * (1 - Math.abs(error) / window), judgement: j };
  return { risk: 1.5 + 0.6 * overBy(error, window), flair: 0, judgement: j };
}
