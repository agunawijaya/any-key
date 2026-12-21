import { STYLES, type StyleId } from "./arrange";
import { hasFull, songs } from "./songs";

/*
 * Bop Box's achievements. Listening is recorded per tune and per style; a
 * full-length piece counts as heard when it plays through to its last note.
 */

export type Listening = { tunesPlayed: string[]; stylesTried: string[]; fullHeard: string[] };

/** The tunes that have a full-length version as well as the 1981 excerpt. */
export const FULL_PIECES = songs.filter((s) => hasFull(s.id)).map((s) => s.id);

/**
 * Whole Jukebox was earned on the twelve tunes A to L, and its hint says so;
 * the tunes added later have a keycap of their own instead of moving its goal.
 */
export const JUKEBOX_TUNES = ["march", "stars", "forty", "hat", "humor", "bug", "pop", "dandy", "sakura", "blue", "scales", "sirihKuning"];

/** The three tunes the GW-BASIC programs brought in, none of them by Bach whatever two programs say. */
export const GW_BASIC_TUNES = ["tell", "minuetG", "musette"];

const add = (list: string[], item: string) => (list.includes(item) ? list : [...list, item]);

/** A tune starts playing in a style. */
export function listened<T extends Listening>(record: T, songId: string, styleId: StyleId): { record: T; badges: string[] } {
  const next = { ...record, tunesPlayed: add(record.tunesPlayed, songId), stylesTried: add(record.stylesTried, styleId) };
  const badges = ["first-note"];
  if (styleId === "pc81") badges.push("beep-beep");
  if (JUKEBOX_TUNES.every((id) => next.tunesPlayed.includes(id))) badges.push("whole-jukebox");
  if (GW_BASIC_TUNES.every((id) => next.tunesPlayed.includes(id))) badges.push("not-actually-bach");
  if (STYLES.every((s) => next.stylesTried.includes(s.id))) badges.push("style-hopper");
  return { record: next, badges };
}

/** A full-length piece reached its last note. */
export function heardToTheEnd<T extends Listening>(record: T, songId: string): { record: T; badges: string[] } {
  const next = { ...record, fullHeard: add(record.fullHeard, songId) };
  const badges = ["long-version"];
  if (FULL_PIECES.every((id) => next.fullHeard.includes(id))) badges.push("concert-hall");
  return { record: next, badges };
}
