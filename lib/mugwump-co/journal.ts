import type { CreatureId } from "./creature";

/*
 * The Field Journal's pages: one per creature, written as a naturalist's
 * field notes. A creature's sketch fills in as more of them are found and is
 * complete after `sketchAfter` finds. The words are ours.
 *
 * `ready` stays on every entry so a world or a creature still being drawn
 * can keep a blank page in the book.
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
    latin: "Lucifuga sinuosa, the lamp-shy",
    habitat: "Under roots and stones, wherever the shadows are deepest.",
    notes: [
      "Long, low and slinky, with a dark mask across its eyes. It lies so flat in the shadows that you could step over it twice.",
      "It cannot abide a lantern. Light one nearby and it screws its eyes shut and keeps very still, which is how you can tell where it is not.",
    ],
    method: "Set the lantern down and draw out its ring: the light shows whether the snark is inside, outside or right on the edge.",
    sketchAfter: 5,
    ready: true,
  },
  {
    creature: "muffle",
    plate: "Plate IV",
    name: "The Muffle",
    latin: "Somnifera tepida, the warm sleeper",
    habitat: "A nest of dry grass, wherever it happened to feel sleepy.",
    notes: [
      "A round ginger bundle of fur, curled up inside its own striped tail. It sleeps nearly all day and keeps the grass round it warm.",
      "Dew never settles near a muffle. Carry a thermometer: the nearer you come, the warmer it reads.",
    ],
    method: "Read the thermometer: it says whether this spot is warmer or colder than the last place you stood.",
    sketchAfter: 5,
    ready: true,
  },
  {
    creature: "rootle",
    plate: "Plate V",
    name: "The Rootle",
    latin: "Fossor rectilineus, the straight digger",
    habitat: "Tunnels under the meadow that run north and south, east and west, and never on the slant.",
    notes: [
      "Velvet-coated and spade-handed, with a pink star of a nose that never stops twitching.",
      "Stamp on the ground and it thumps back once for every step of tunnel between you. Steps never cut a corner, so everywhere that far away makes a diamond, not a ring.",
    ],
    method: "Stamp and count the thumps: steps along the tunnels, never across the corners.",
    sketchAfter: 5,
    ready: true,
  },
];

export const journalEntry = (creature: CreatureId) => JOURNAL.find((e) => e.creature === creature);

/** How much of a creature's sketch is drawn, from 0 to 1, after `found` finds. The first find already draws a good part. */
export function sketchShare(entry: JournalEntry, found: number): number {
  if (found <= 0) return 0;
  return Math.min(1, 0.35 + (0.65 * (found - 1)) / Math.max(1, entry.sketchAfter - 1));
}
