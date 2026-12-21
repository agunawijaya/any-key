import type { FullSource, SectionSource } from "../score";

/*
 * The finale of Rossini's overture to Guillaume Tell (1829), Allegro vivace,
 * crotchet = 152, from the trumpet call to the last chord. The tune follows
 * the instrument that carries it: the trumpets in the call, the first violins
 * in the galop, the clarinets and horns in the quiet episode, the violins
 * again in the tuttis and the coda. Read from Max Wilkinson's typeset full
 * score (2008, CC BY 3.0) and Gustav Blasser's piano reduction (Universal
 * Edition, about 1903, public domain), bar by bar; the chords are our reading
 * of the basses and inner parts. Rossini's bar numbers (226–478) are in the
 * comments. The coda (399–422) is played twice, as its repeat marks say.
 */

const GALLOP = "B3e B3s B3s B3e B3s B3s";
const HIGH_GALLOP = "B5e B5s B5s B5e B5s B5s";

/** The theme's first seven bars, after its pickup: the "da-da-dum" phrase every chase scene borrowed. */
const THEME = `${GALLOP} | E4e F#4e G#4e B3s B3s | B3e B3s B3s E4e G#4s G#4s | F#4e D#4e B3e B3s B3s |
  ${GALLOP} | E4e F#4e G#4e E4s G#4s | B4q B4s A4s G#4s F#4s`;
const THEME_CHORDS = `E | E | E | B7:3 E | E | E | B7`;

const HIGH_THEME = `${HIGH_GALLOP} | E6e F#6e G#6e B5s B5s | B5e B5s B5s E6e G#6s G#6s | F#6e D#6e B5e B5s B5s | ${HIGH_GALLOP}`;
const HIGH_THEME_CHORDS = `E | E | E | B7:3 E | E`;

/** 260–274: the galop turns to C-sharp minor, high in the violins. */
const MINOR: SectionSource = {
  name: "C-sharp minor",
  melody: `G#5e G#5s G#5s G#5e G#5s G#5s | G#5e C#6e G#5e C#6e | G#5e C#6e G#5e F#5e | E5e D#5e C#5e G#5s G#5s |
    G#5e G#5s G#5s G#5e G#5s G#5s | G#5e C#6e G#5e C#6e | G#5e C#6e B5e A#5e | B5e A#5e B5e G#5s G#5s |
    G#5e G#5s G#5s G#5e G#5s G#5s | G#5e C#6e G#5e C#6e | G#5e C#6e G#5e F#5e | E5e D#5e C#5e G#5s G#5s |
    G#5e G#5s G#5s G#5e G#5s G#5s | G#5e C#6e G#5e C#6e | G#5e C#6e B5e A#5e`,
  chords: `C#m | C#m | C#m G#7 | C#m | C#m | C#m | C#m F#7 | B | C#m | C#m | C#m G#7 | C#m | C#m | C#m | C#m F#7`,
};

/** 275–283: the violins whirr while the clarinets and horns play a quiet little march. */
const EPISODE: SectionSource = {
  name: "Clarinets and horns",
  melody: `B5e re re F#4s F#4s | F#4e F#4s F#4s F#4e G#4e | A4e F#4q A4e | G#4e E4q G#4e | F#4e F#4e F#4e F#4s F#4s |
    F#4e F#4s F#4s F#4e G#4e | A4e F#4q A4e | G#4e E4q G#4e | F#4e re re B3s B3s`,
  chords: `B | B | B7 | E | B | B | B7 | E | B`,
};

/** 300–307 and 344–351: the whole orchestra, then the violins' falling sequence. */
const TUTTI_A = `E6e E6s E6s E6e E6e | G#6q. F#6e | E6e D#6e E6e C#6e | B5s C#6s B5s C#6s B5s C#6s D#6s E6s |
  A5s B5s A5s B5s A5s B5s C#6s D#6s | G#5s A5s G#5s A5s G#5s A5s B5s C#6s | F#5s G#5s F#5s G#5s F#5s G#5s F#5s G#5s |
  F#5s G#5s F#5s D#5s B4s B5s C#6s D#6s`;
const TUTTI_A_CHORDS = `E | E | E | E | B7 | E | A | B7`;

/** 308–314 and 352–358: the same call, turning to the subdominant. */
const TUTTI_B = `E6e E6s E6s E6e E6e | G#6q. F#6e | E6e D#6e E6e C#6e | B5s C#6s B5s C#6s B5s C#6s D#6s E6s |
  A5s B5s A5s B5s A5s B5s C#6s D#6s | G#5s A5s G#5s A5s G#5s A5s B5s C#6s`;
const TUTTI_B_CHORDS = `E | E | E | E E7 | A | E`;

/** 316–343: a hushed run down through C-sharp minor, then up through the bass to the tonic. */
const DESCENT = `C#5s B#4s C#5s B#4s D#5s C#5s B4s A4s | A4s G#4s E4s C#4s C#4s C#4s C#4s C#4s |
  E4s D#4s B#3s G#3s G#3s G#3s G#3s G#3s | G#3s C#4s E4s G#4s C#5s C#5s C#5s C#5s |
  C#5s B#4s C#5s B#4s D#5s C#5s B4s A4s | A4s G#4s E4s C#4s C#4s C#4s C#4s C#4s |
  E4s D#4s B#3s G#3s G#3s G#3s G#3s G#3s | G#3s C#4s E4s G#4s C#5s E5s D#5s C#5s |
  D#5s B#4s G#4s G#4s G#4s G#5s E5s C#5s | D#5s B#4s G#4s G#4s G#4s G#5s E5s C#5s |
  D#5s B4s G#4s G#4s A#4s F##4s D#4s D#4s | G#4s F##4s G#4s F##4s G#4s A4s G#4s F#4s`;
const DESCENT_CHORDS = `C#m | C#m | G#7 | C#m | C#m | C#m | G#7 | C#m | G#7 C#m | G#7 C#m | G#m D#7 | G#m B7`;

/** 328–335 and 336–343: the bass climbs, the violins answer, twice. */
const CLIMB = `E4s B3s A#3s B3s E4s B3s F#4s B3s | G#4s E4s D#4s E4s G#4s E4s A4s F#4s |
  B4s G#5s F#5s E5s D#5s F#5s E5s C#5s | B4s C#5s B4s C#5s D#5s E5s F#5s G#5s |
  A4s B4s A4s B4s C#5s D#5s E5s F#5s | G#4s A4s G#4s A4s B4s C#5s D#5s E5s`;
const CLIMB_CHORDS = `E B7 | E B7 | E B7 | E | B7 | E`;

const ALTERNATE = (high: string, low: string) => `${high}s ${low}s ${high}s ${low}s ${high}s ${low}s ${high}s ${low}s`;

export const tell: FullSource = {
  id: "tell",
  bpm: 152,
  meter: [2, 4],
  key: "E",
  about:
    "The whole finale, about three and a half minutes: the trumpet call, the galop, its turn to C-sharp minor, the clarinets' quiet march, two great tuttis and the coda, played twice as Rossini wrote it.",
  source:
    "Rossini, Guillaume Tell, overture (1829): the finale, from Max Wilkinson's typeset full score (2008, CC BY 3.0) and Gustav Blasser's piano reduction (Universal Edition, c. 1903, public domain), transcribed for Bop Box.",
  excerpt: ["call", "galop"],
  sections: {
    call: {
      // 226–242: two trumpets in unison on the dominant, then the horns' harmony and a long held B.
      name: "Trumpet call",
      melody: `B4q re B4s B4s | B4q re B4s B4s | B4e G#4e E4e G#4e | B4e G#4e B4e E5e | B4e G#4e E4e G#4e | B4e G#4e B4e E5e |
        B4q re B4s B4s | B4q re B4s B4s | B4q re B4s B4s | B4q re B4s B4s |
        B4e B4s B4s B4e B4e | B4e B4s B4s B4e B4e | B4e B4s B4s B4e B4e | B4e B4s B4s B4e B4e | B4h~ | B4h~ | B4e re rq`,
      chords: `E | E | E | E | E | E | E | E | E B7 | E | B7 | B7 | B7 | B7 | B7 | B7 | B7`,
    },
    galop: {
      // 243–259: the galop, pianissimo in the strings and clarinets, then again with a loud close.
      name: "The galop",
      melody: `rq re B3s B3s | ${THEME} | E4e G#4e E4e B3s B3s | ${THEME} | E4e G#4e E4e G#5s G#5s`,
      chords: `E | ${THEME_CHORDS} | E | ${THEME_CHORDS} | E`,
    },
    minor: MINOR,
    episode: EPISODE,
    galopHigh: {
      // 284–299: the galop once more, then two octaves up, ending on a rushing scale.
      name: "The galop returns",
      melody: `${THEME} | E4e G#4e E4e B5s B5s | ${HIGH_THEME} | E6e F#6e G#6e E6s G#6s | B6q B6s A6s G#6s F#6s |
        E6e G#6e E6s F#5t G#5t A5t B5t C#6t D#6t`,
      chords: `${THEME_CHORDS} | E | ${HIGH_THEME_CHORDS} | E | B7 | E`,
    },
    tutti: {
      // 300–315
      name: "Full orchestra",
      melody: `${TUTTI_A} | ${TUTTI_B} | F#5s G#5s F#5s G#5s F#5s A5s F#5s E5s | E5e re C#5q~`,
      chords: `${TUTTI_A_CHORDS} | ${TUTTI_B_CHORDS} | B7 | E C#m`,
    },
    descent: {
      // 316–343
      name: "Down through C-sharp minor",
      melody: `${DESCENT} | ${CLIMB} | F#4s G#4s F#4s G#4s F#4s G#4s F#4s G#4s | F#4s G#4s F#4s D#4s B3s B#3s C#4s D#4s |
        ${CLIMB} | F#4s C#5s B#4s C#5s D#5s C#5s A4s F#4s | E4s E5s F#5s G#5s A5s B5s C#6s D#6s`,
      chords: `${DESCENT_CHORDS} | ${CLIMB_CHORDS} | F#m | B7 | ${CLIMB_CHORDS} | F#m | B7`,
    },
    tuttiAgain: {
      // 344–359
      name: "Full orchestra again",
      melody: `${TUTTI_A} | ${TUTTI_B} | F#5s G#5s F#5s G#5s F#5s A5s G#5s F#5s | E5e B4e E5e G#5s G#5s`,
      chords: `${TUTTI_A_CHORDS} | ${TUTTI_B_CHORDS} | B7 | E`,
    },
    minorAgain: { ...MINOR, name: "C-sharp minor again" },
    episodeAgain: { ...EPISODE, name: "Clarinets and horns again" },
    galopLast: {
      // 384–398
      name: "The galop, quiet and then high",
      melody: `${THEME} | E4e G#4e E4e B5s B5s | ${HIGH_THEME} | E6e F#6e G#6e E5s G#5s | B5q B5s A5s G#5s F#5s`,
      chords: `${THEME_CHORDS} | E | ${HIGH_THEME_CHORDS} | E | B7`,
    },
    coda: {
      // 399–422, repeated: scales up, the violins rocking on A and B, octave leaps,
      // a swerve through C major and C-sharp major, and a chromatic tumble.
      name: "Coda",
      melody: `E5s F#5s G#5s A5s G#5s A5s B5s C#6s | B5s C#6s D#6s E6s D#6s E6s F#6s G#6s | ${ALTERNATE("A6", "B5")} | ${ALTERNATE("A6", "B5")} |
        E5s F#5s G#5s A5s G#5s A5s B5s C#6s | B5s C#6s D#6s E6s D#6s E6s F#6s G#6s | ${ALTERNATE("A6", "B5")} | ${ALTERNATE("A6", "B5")} |
        rs G#5s G#6s G#5s rs D#5s D#6s D#5s | rs E5s E6s E5s rs A5s A6s A5s | rs G#5s G#6s G#5s rs D#5s D#6s D#5s | rs E5s E6s E5s rs A5s A6s A5s |
        ${ALTERNATE("G6", "G5")} | G6e E6e C6e E6e | ${ALTERNATE("G#6", "G#5")} | G#6e E6e B5e E6e |
        ${ALTERNATE("G#6", "G#5")} | G#6e E#6e C#6e E#6e | ${ALTERNATE("A#6", "A#5")} | A#6e G6e E6e G6e |
        B6e rs A#6s rs A6s rs G#6s | rs F#6s rs E6s rs D#6s rs C#6s | rs B5s rs A#5s rs A5s rs G#5s | rs F#5s rs E5s rs D#5s rs F#5s`,
      chords: `E | E | B7 | B7 | E | E | B7 | B7 | E G#7 | C#m B7 | E G#7 | C#m B7 | C | C | E | E | C# | C# | C7 | C7 | B7 | B7 | B7 | B7`,
    },
    end: {
      // 423–453: the last gallop down the orchestra, a chromatic run, a trill, octaves, and E.
      name: "The last gallop",
      melody: `E5s D#5s E5s D#5s E5e re | rh | rq re B4s B4s | B4e B4s B4s B4e B4s B4s | G#5e A5e B5e re | E4e F#4e G#4e re |
        E3e F#3e G#3e re | rh | B4s C5s C#5s D5s D#5s E5s F5s F#5s | G5s G#5s A5s A#5s B5s C6s C#6s D#6s |
        E6s D#6s F#6s D#6s E6s D#6s F#6s D#6s | E6s D#6s F#6s D#6s E6s D#6s F#6s D#6s | E6s D#6s F#6s D#6s E6s D#6s F#6s D#6s |
        E6s D#6s F#6s D#6s E6s D#6s F#6s D#6s | E6e E5s E6s E5s E6s E5s E6s | B5e B4s B5s B4s B5s B4s B5s |
        G#5e G#4s G#5s G#4s G#5s G#4s G#5s | E5e E4s E5s E4s E5s E4s E5s | E5e E5s E5s E5e E5e | E5e B4s B4s B4e B4e |
        B4e G#4s G#4s G#4e G#4e | G#4e E4s E4s E4e E4e | E4e B3e E4e B3e | G#4e E4e B4e G#4e | E5e B4e E5e B4e |
        G#5e E5e B5e G#5e | E6q re E6s E6s | E6e E6e E6e E6e | E6q re. E6s | E6q re. E4s | E4h`,
      chords: `E | E | B7 | B7 | E | E | E | B7 | B7 | B7 | E | E | E | E | E | E | E | E | E | E | E | E | E | E | E | E | E | E | E | E | E`,
    },
  },
  form: ["call", "galop", "minor", "episode", "galopHigh", "tutti", "descent", "tuttiAgain", "minorAgain", "episodeAgain", "galopLast", "coda", "coda", "end"],
};

/** The 1981-length tune: the trumpet call and the galop with its answer, closing on the tonic. */
export const TELL_SHORT = {
  melody: `${tell.sections.call.melody} | rq re B3s B3s | ${THEME} | E4e G#4e E4e B3s B3s | ${THEME} | E4e G#4e E4e re`,
  chords: `${tell.sections.call.chords} | E | ${THEME_CHORDS} | E | ${THEME_CHORDS} | E`,
};
