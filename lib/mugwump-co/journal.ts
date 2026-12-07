import type { CreatureId } from "./creature";

/*
 * The Field Journal's pages: one per creature, written as a naturalist's
 * field notes. A creature's sketch fills in as more of them are found and is
 * complete after `sketchAfter` finds. The words are ours.
 */

export type JournalEntry = {
  creature: CreatureId;
  plate: string;
  name: string;
  /** A made-up scientific name, in the spirit of the old guides. */
  latin: string;
  habitat: string;
  notes: string[];
  /** How the tool finds it, in one line. */
  method: string;
  /** Finds needed before the sketch is complete. */
  sketchAfter: number;
  /** False for a creature still to come: its page waits, blank. */
  ready: boolean;
};

export const JOURNAL: JournalEntry[] = [
  {
    creature: "mugwump",
    plate: "Plate I",
    name: "The Mugwump",
    latin: "Auricula palustris, the marsh-ear",
    habitat: "The pond and the old holes in the meadow.",
    notes: [
      "Round, mossy and mostly ears. It comes up whenever something goes plop nearby, to see what it was.",
      "Shy, but never far from the others: they keep in fours. Two will sometimes share one hole and nobody minds.",
    ],
    method: "Toss a pebble: the ripples carry as far as each mugwump and no further.",
    sketchAfter: 12,
    ready: true,
  },
  {
    creature: "hurkle",
    plate: "Plate II",
    name: "The Hurkle",
    latin: "Cauda zebrina, the quick-tail",
    habitat: "Burrows anywhere at all; it digs a new one every night.",
    notes: [
      "A quick, long-tailed burrower with a striped tail it cannot keep still. It is never where you last looked.",
      "Curious about weathervanes. Any vane planted near it swings round to point its way.",
    ],
    method: "Plant the weathervane: it points north or south, east or west, or both, towards the hurkle.",
    sketchAfter: 5,
    ready: true,
  },
  {
    creature: "snark",
    plate: "Plate III",
    name: "The Snark",
    latin: "Not yet described",
    habitat: "Somewhere dark, where a lantern would help.",
    notes: ["This page is waiting. Something has been seen at the edge of the lantern light, but nobody has drawn it yet."],
    method: "Coming soon: a ring of lantern light.",
    sketchAfter: 5,
    ready: false,
  },
];

export const journalEntry = (creature: CreatureId) => JOURNAL.find((e) => e.creature === creature);

/** How much of a creature's sketch is drawn, from 0 to 1, after `found` finds. The first find already draws a good part. */
export function sketchShare(entry: JournalEntry, found: number): number {
  if (found <= 0) return 0;
  return Math.min(1, 0.35 + (0.65 * (found - 1)) / Math.max(1, entry.sketchAfter - 1));
}
