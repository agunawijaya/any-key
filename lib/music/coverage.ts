/*
 * What a listener has actually sat through. The Long Version and Concert Hall
 * keycaps ask for a full-length piece heard to its end, and a piece that was
 * only jumped to the last bar has not been heard. So every beat the playhead
 * walks over while the music runs is marked, and a seek marks nothing.
 *
 * Beats are song beats (the tune's own, not a style's), so switching style
 * mid-piece keeps the listener's progress, and speed does not matter: playing
 * at half speed covers the same beats as playing at full speed, just slower.
 */

export type Coverage = ReadonlySet<number>;

/** How much of a piece must have been played through, beat by beat, to count as heard. */
export const HEARD_SHARE = 0.9;

/** One entry per piece and length: the short and full versions are heard separately. */
export const coverageKey = (songId: string, version: string) => `${songId}/${version}`;

export const nothingHeard: Coverage = new Set();

/**
 * How far the playhead may move between two polls and still be ordinary
 * playback. It scales with tempo, speed and the time between the polls, with
 * room for clock jitter, and stays under a one-bar arrow-key jump at a normal
 * poll rate.
 */
export function playbackStep(elapsedSeconds: number, songBpm: number, rate: number) {
  return elapsedSeconds * rate * (songBpm / 60) * 2 + 0.5;
}

/**
 * The playhead went from one song beat to another between two polls. If that
 * is a walk forward within `maxStep`, the beats on the way count as heard;
 * a jump (a seek, a loop wrapping round, a style change) counts for nothing.
 */
export function walked(covered: Coverage, from: number, to: number, maxStep: number): Coverage {
  if (to <= from || to - from > maxStep) return covered;
  const next = new Set(covered);
  for (let beat = Math.floor(from); beat < Math.ceil(to); beat++) next.add(beat);
  return next.size === covered.size ? covered : next;
}

/** True when nearly every beat of a piece of `length` beats has been played through. */
export function heardThrough(covered: Coverage, length: number) {
  const beats = Math.ceil(length);
  if (beats <= 0) return false;
  let heard = 0;
  for (let beat = 0; beat < beats; beat++) if (covered.has(beat)) heard++;
  return heard / beats >= HEARD_SHARE;
}
