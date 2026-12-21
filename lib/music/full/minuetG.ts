import type { FullSource } from "../score";

/*
 * The Minuet in G from the 1725 Notebook for Anna Magdalena Bach (BWV Anh.
 * 114), now known to be by Christian Petzold. Both halves with their repeats,
 * the right hand's tune as the Bach-Gesellschaft printed it (read from the
 * Mutopia Project's public-domain LilyPond edition); the chords are our reading
 * of the left hand. The mordents and the grace note before bar 8 are left to
 * the Original Score, which plays both hands as written.
 */

/** Bars 1–16 and 17–32, one string per bar so the 1981 tune can borrow them. */
export const MINUET_A = [
  "D5q G4e A4e B4e C5e",
  "D5q G4q G4q",
  "E5q C5e D5e E5e F#5e",
  "G5q G4q G4q",
  "C5q D5e C5e B4e A4e",
  "B4q C5e B4e A4e G4e",
  "F#4q G4e A4e B4e G4e",
  "A4h.",
  "D5q G4e A4e B4e C5e",
  "D5q G4q G4q",
  "E5q C5e D5e E5e F#5e",
  "G5q G4q G4q",
  "C5q D5e C5e B4e A4e",
  "B4q C5e B4e A4e G4e",
  "A4q B4e A4e G4e F#4e",
  "G4h.",
];
export const MINUET_A_CHORDS = ["G", "G", "C", "G", "Am", "G", "D7:1 G:2", "D7", "G", "G", "C", "G", "Am:2 D7", "G", "Am:1 D7:2", "G"];

const MINUET_B = [
  "B5q G5e A5e B5e G5e",
  "A5q D5e E5e F#5e D5e",
  "G5q E5e F#5e G5e D5e",
  "C#5q B4e C#5e A4q",
  "A4e B4e C#5e D5e E5e F#5e",
  "G5q F#5q E5q",
  "F#5q A4q C#5q",
  "D5h.",
  "D5q G4e F#4e G4q",
  "E5q G4e F#4e G4q",
  "D5q C5q B4q",
  "A4e G4e F#4e G4e A4q",
  "D4e E4e F#4e G4e A4e B4e",
  "C5q B4q A4q",
  "B4e D5e G4q F#4q",
];
const MINUET_B_CHORDS = ["G", "D", "Em", "A", "A7", "Em D A7", "D", "D7", "G", "C", "G", "D", "D7", "C G D7", "G:2 D7"];

const bars = (list: string[]) => list.join(" | ");

export const minuetG: FullSource = {
  id: "minuetG",
  bpm: 120,
  meter: [3, 4],
  key: "G",
  about: "Both halves, each played twice, as the Notebook has it: the tune that climbs from D, and the second half that wanders to D major before finding its way home.",
  source:
    "Christian Petzold (formerly attributed to J. S. Bach), Minuet in G, BWV Anh. 114, Notebook for Anna Magdalena Bach (1725), Bach-Gesellschaft text via the Mutopia Project (public domain), transcribed for Bop Box.",
  excerpt: "first",
  sections: {
    first: { name: "First half", melody: bars(MINUET_A), chords: bars(MINUET_A_CHORDS) },
    second: { name: "Second half", melody: `${bars(MINUET_B)} | G4h.`, chords: `${bars(MINUET_B_CHORDS)} | G` },
    // The last time through, the final bar broadens a little.
    last: { name: "Second half", melody: `${bars(MINUET_B)} | @100 G4h.`, chords: `${bars(MINUET_B_CHORDS)} | G` },
  },
  form: ["first", "first", "second", "last"],
};
