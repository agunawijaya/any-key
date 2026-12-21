import type { FullSource } from "../score";

/*
 * The Musette in D from the 1725 Notebook for Anna Magdalena Bach (BWV Anh.
 * 126), composer unknown. The left hand is the drone, leaping between low D
 * and the D above like a bagpipe's; the right hand dances over it. The
 * Bach-Gesellschaft text (read from the Mutopia Project's public-domain
 * LilyPond edition) has two repeated halves and a fermata at the end of the
 * first, so the piece is played the usual way: first half twice, second half
 * twice, and the first half once more to the fermata.
 */

const OPENING = `A5q G5s F#5s E5s D5s | A5q G5s F#5s E5s D5s | F#4s G4s A4e G4e F#4e`;

export const MUSETTE_A = `${OPENING} | E4e A4e F#4e D4e | ${OPENING} | E4e A4e D4q`;
export const MUSETTE_A_CHORDS = `D | D | D | A7 D | D | D | D | A7 D`;

const MUSETTE_B = `C#5s D5s E5e C#5s D5s E5e | A5e E5e E5q | A5e E5e A5e E5e | D5s C#5s B4s A4s B4e E4e |
  E5e D#5e E4e D5e~ | D5e C#5e A5e G#5e | E5e D#5e E4e D5e~ | D5e C#5e A5e G#5e |
  E5s D#5s C#5s D#5s E5s D#5s C#5s D#5s | E5e G#4e A4e D5e | C#5s D5s E5e A4e D4e | C#4s D4s E4e A3q`;
const MUSETTE_B_CHORDS = `A | A | A | A E | E E7 | E7 | E E7 | E7 | E | E A | A D | A`;

export const musette: FullSource = {
  id: "musette",
  bpm: 100,
  meter: [2, 4],
  key: "D",
  about: "The whole piece: the dancing first half over its drone, twice; the second half, which climbs into A major over a new drone on A and then on E, twice; and the first half once more, ending on its pause.",
  source:
    "Anonymous, Musette in D, BWV Anh. 126, Notebook for Anna Magdalena Bach (1725), Bach-Gesellschaft text via the Mutopia Project (public domain), transcribed for Bop Box.",
  excerpt: "first",
  sections: {
    first: { name: "First half", melody: MUSETTE_A, chords: MUSETTE_A_CHORDS },
    second: { name: "Second half", melody: MUSETTE_B, chords: MUSETTE_B_CHORDS },
    // Da capo: the first half once more, slowing into the fermata.
    fine: {
      name: "First half again",
      melody: `${OPENING} | E4e A4e F#4e D4e | ${OPENING} | @84 E4e A4e D4q`,
      chords: MUSETTE_A_CHORDS,
    },
  },
  form: ["first", "first", "second", "second", "fine"],
};
