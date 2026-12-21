export type ListingId = "wmtell" | "magdalen" | "menuet";

/*
 * The three BASIC listings Bop Box plays as they ran, kept here word for word.
 *
 * Any Key never copies an original's text or data (CLAUDE.md, rule 1). These
 * three are an exception the owner approved on 20 December 2026 for prompt 13:
 * they are nothing but PLAY strings of public-domain music and a title line,
 * and hearing them as they ran is the point. Their authors and quirks are in
 * docs/music/ORIGINAL-ARCHITECTURE.md. Nothing else in Bop Box is taken from
 * them: the tunes themselves are transcribed from the scores (songs.ts, full/).
 */

/** What a program printed in text mode, and in which colours. */
export type TextScreen = {
  /** CGA colour numbers, 0–15: the text, the background and the border round the picture. */
  ink: number;
  paper: number;
  border: number;
  /** What the program printed, each at the row and column LOCATE and PRINT left it (from 1). */
  lines: { row: number; col: number; text: string }[];
  /** The row BASIC's "Ok" lands on when the program ends. */
  promptRow: number;
  /** The program hid the function-key line (KEY OFF). */
  keysOff: boolean;
};

/** A stretch of the run that plays one of Bop Box's tunes. */
export type ListingPart = { fromPlay: number; songId: string };

export type Listing = {
  id: ListingId;
  file: string;
  /** Who wrote it and where it came from, in our words. */
  credit: string;
  /** What it plays and how, in our words, for the studio's header. */
  about: string;
  screen: TextScreen;
  /** Every PLAY statement in the order the program runs it. */
  plays: string[];
  /** Where each of those strings comes from in the program: a DATA line, a string variable. */
  labels: string[];
  parts: ListingPart[];
};

const WMTELL_DATA = [
  "o2mnb4p8msbbmnb4p8msbbb8g#8", "e8g#8b8g#8b8o3e8o2b8g#8e8g#8", "b8g#8b8o3e8o2mnb4p8msbbmnb4",
  "p8msbbmnb4p8msbbmnb4p8msbb", "b8bbb8b8b8bbb8b8b8bb", "b8b8b8bbb8b8mlb2",
  "b2b8p8p4p4", "p8mso1bbb8bbb8bbo2e8f#8g#8o1bb", "b8bbo2e8g#g#f#8d#8o1b8bbb8bb",
  "b8bbo2e8f#8g#8eg#mlb4bmsag#f#", "e8g#8e8o3bbb8bbb8bbo4e8f#8", "g#8o3bbb8bbo4e8g#g#f#8d#8o3b8bb",
  "b8bbb8bbo4e8f#8g#8mleg#b4", "bag#f#mse8g#8e8o3g#g#g#8g#g#g#8g#g#", "g#8o4c#8o3g#8o4c#8o3g#8o4c#8o3g#8f#8e8d#8",
  "c#8g#g#g#8g#g#g#8g#g#g#8o4c#8o3g#8o4c#8", "o3g#8o4c#8o3b8a#8b8a#8b8g#g#g#8g#g#", "g#8g#g#g#8o4c#8o3g#8o4c#8o3g#8o4c#8o3g#8f#8",
  "e8d#8c#8g#g#g#8g#g#g#8g#g#g#8o4c#8", "o3g#8o4c#8o3g#8o4c#8o3b8a#8b8o2bbb8f#f#", "f#8f#f#f#8g#8a8f#4mna8msg#8mne4",
  "msg#8f#8f#8f#8o3f#f#f#8f#f#f#8g#8", "a8mnf#4msa8g#8mne4msg#8f#8o2bb", "b8o1bbb8bbb8bbo2mne8f#8g#8o1bb",
  "b8bbo2e8g#g#f#8d#8o1b8bbb8bb", "b8bbo2e8f#8g#8eg#mlb4mnbag#f#", "e8g#8e8o3bbb8bbb8bbo4e8f#8",
  "g#8o3bbb8bbo4e8g#g#f#8d#8o3b8bb", "b8bbb8bbo4e8f#8g#8mleg#mlb4", "mnbag#f#mne8g#8e8o3mle56f56g56a56b56o4c56d56mne8eee8e8g#4.",
  "f#8e8d#8e8c#8mso3bo4c#o3bo4c#o3b", "o4c#d#eo3abababo4c#d#o3g#ag#ag#abo4c#o3f#", "g#f#g#f#g#f#g#f#g#f#d#o2bo3mlbo4c#d#e8d#8e8",
  "c#8o3msbo4c#o3bo4c#o3bo4c#d#eo3abababo4c#d#o3g#", "ag#ag#abo4c#o3f#g#f#g#f#af#emne8p8mlc#4", "mnc#o2cmso3c#o2co3d#c#o2baag#ec#c#c#c#c#e",
  "d#o1cg#g#g#g#g#g#o2c#eg#o3c#c#c#c#c#o2co3c#o2co3d#", "c#o2baag#ec#c#c#c#c#ed#o1cg#g#g#g#g#mng#", "o2c#eg#o3msc#ed#c#d#o2cg#g#g#o3g#ec#d#o2cg#g#g#",
  "o3g#ec#d#o2bg#g#a#gd#d#g#gg#gg#ag#f#e", "o1ba#bo2eo1bo2f#o1bo2g#ed#eg#eaf#bo3g#f#ed#", "f#ec#o2bo3c#o2bo3c#d#ef#g#o2ababo3c#d#ef#o2g#",
  "ag#aco3c#d#eo2f#g#f#g#f#g#f#g#f#g#f#d#o1b", "co2c#d#eo1ba#bo2eo1bo2f#o1bo2g#ed#eg#eaf#b", "o3g#f#ed#f#ec#o2bo3c#o2bo3c#d#ef#g#o2ababo3c#",
  "d#ef#o2g#ag#abo3c#d#eo2f#o3c#o2co3c#d#c#o2af#mne", "o3mlef#g#abo4c#d#mne8mseee8e8g#4.", "msf8mse8d#8e8c#8o3bo4c#o3bo4c#o3bo4c#d#eo3a",
  "bababo4c#d#o3g#ag#ag#abo4c#o3f#g#f#g#f#", "g#f#g#f#g#f#d#o2bo3mlbo4c#d#mne8eee8e8g#4.", "msf#8e8d#8e8c#8o3bo4c#o3bo4c#o3b",
  "o4c#d#eo3abababo4c#d#o3g#ag#ag#abo4c#o3f#", "g#f#g#f#ag#f#e8o2b8o3e8g#g#g#8mng#g#g#8", "g#g#g#8o4c#8o3g#8o4c#8o3g#8o4c#8o3g#8f#8e8",
  "d#8c#8g#g#g#8g#g#g#8g#g#g#8o4c#8o3g#8", "o4c#8o3g#8o4c#8o3b8a#8b8a#8b8g#g#g#8", "g#g#g#8g#g#g#8o4c#8o3g#8o4c#8o3g#8o4c#8o3g#8",
  "f#8e8d#8c#8g#g#g#8g#g#g#8g#g#g#8", "o4c#8o3g#8o4c#8o3g#8o4c#8o3b8a#8b8a#8b8", "o2f#f#f#8f#f#f#8g#8a8f#4a8g#8",
  "e4g#8f#8o0b8o1b8o2f#f#f#8f#f#f#8", "g#8a8f#4a8g#8e4g#8f#8", "bbb8o1bbb8bbb8bbo2e8f#8g#8",
  "o1bbb8bbo2e8g#g#f#8d#8o1b8bbb8", "bbb8bbo2e8f#8g#8eg#mlb4mnb", "ag#f#e8o1b8o2e8o3bbb8bbb8bbo4e8",
  "f#8g#8o3bbb8bbo4e8g#g#f#8d#8o3b8", "bbb8bbb8bbo4e8f#8g#8o3eg#mlb4", "mnbag#f#mlef#g#mnamlg#abo4mnc#mlo3bo4c#d#mnemld#",
  "ef#mng#ao3bo4ao3bo4ao3bo4ao3bo4ao3bo4ao3bo4ao3bo4ao3bmle", "f#g#mnamlg#abmno4c#mlo3bo4c#d#mnemld#ef#mng#ao3bo4ao3bo4a", "o3bo4ao3bo4ao3bo4ao3bo4ao3bo4ao3bp16mlg#o4g#o3mng#p16mld#o4d#o3mnd#p16",
  "mleo4eo3mnep16mlao4ao3mnap16mlg#o4g#o3mng#p16mld#o4d#o3mnd#p16mleo4eo3mnep16", "mlao4ao3mnao4go3go4go3go4go3go4go3go4msg8e8c8e8o4mng#", "o3g#o4g#o3g#o4g#o3g#o4g#o3g#o4msg#8e8o3b8o4e8mng#o3g#o4g#o3g#o4g#",
  "o3g#o4g#o3g#o4msg#8f8c#8f8mna#o3a#o4a#o3a#o4a#o3a#o4a#o3a#o4msa#8", "g8e8g8b8p16mna#p16ap16g#p16f#p16ep16", "d#p16c#p16o3bp16a#p16ap16g#p16f#p16ep16d#p16f#mle",
  "f#g#mnamlg#abmno4c#o3mlbo4c#d#mnemld#ef#mng#ao3bo4ao3bo4a", "o3bo4ao3bo4ao3bo4ao3bo4ao3bo4ao3bmlef#g#mnamlg#abmno4c#o3mlb", "o4c#d#mnemld#ef#mng#ao3bo4ao3bo4ao3bo4ao3bo4ao3bo4ao3bo4a",
  "o3bo4ao3bp16mlg#o4g#o3mng#p16mld#o4d#o3mnd#p16mleo4eo3mnep16mlao4ao3mnap16", "mlg#o4g#o3mng#p16mld#o4d#o3mnd#p16mleo4eo3mnep16mlao4ao3mnao4go3go4go3go4g", "o3go4go3go4g8e8c8e8g#o3g#o4g#o3g#o4g#o3g#o4g#o3g#o4g#8",
  "e8o3b8o4e8g#o3g#o4g#o3g#o4g#o3g#o4g#o3g#o4msg#8mnf8c#8", "f8a#o3a#o4a#o3a#o4a#o3a#o4a#o3a#o4a#8g8e8g8b8", "p16a#p16ap16g#p16f#p16ep16d#p16c#p16o3bp16a#p16",
  "ap16g#p16f#p16ep16d#p16fmled#ed#mne8bbb8", "bbb8bbo4e8f#8g#8o3bbb8bbb8", "bbo4g#8a8b8p8e8f#8g#8p8o3g#8",
  "a8b8p8p2o2bco3c#dd#", "eff#gg#aa#bco4c#d#ed#f#d#ed#f#d#e", "d#f#d#ed#f#d#ed#f#d#ed#f#d#ed#f#d#e",
  "d#f#d#e8eo3eo4eo3eo4eo3eo4e8o3bo2bo3bo2bo3bo2bo3b8", "g#o2g#o3g#o2g#o3g#o2g#o3g8eo2eo3eo2eo3eo2eo3e8eee8", "e8e8o2bbb8b8b8g#g#g#8g#8g#8",
  "eee8e8e8o1b8o2e8o1b8o2g#8e8b8", "g#8o3e8o2b8o3e8o2b8o3g#8e8b8g#8o4e4", "p8eee8e8e8e8e4p8.",
  "ee4p8.o2ee2",
];

/** WMTELL.BAS: a hundred DATA strings, read and played one by one after "MBL16T155". */
const wmtell: Listing = {
  id: "wmtell",
  file: "WMTELL.BAS",
  credit: "Author unknown; a user-group disk program for GW-BASIC",
  about: "Rossini's finale as a GW-BASIC program played it: a hundred PLAY strings in a row through the PC speaker, with its own spelling, its own shortcuts and a few wrong notes.",
  screen: {
    // SCREEN 0,1: WIDTH 80: COLOR 6,1,1, then CLS: brown text on blue, a blue border.
    ink: 6,
    paper: 1,
    border: 1,
    lines: [
      { row: 11, col: 28, text: `╔${"═".repeat(26)}╗` },
      { row: 12, col: 28, text: "║ The William Tell Ovature ║" },
      // PRINT TAB(28) with nothing after it ends the line, so the bottom edge lands a row lower, at column 1.
      { row: 14, col: 1, text: `╚${"═".repeat(26)}╝` },
    ],
    promptRow: 15,
    keysOff: true,
  },
  plays: ["MBL16T155", ...WMTELL_DATA],
  labels: ["line 80", ...WMTELL_DATA.map((_, i) => `DATA, line ${140 + i * 10}`)],
  parts: [{ fromPlay: 0, songId: "tell" }],
};

/** MAGDALEN.BAS: thirteen named strings, the Musette and then the Minuet. */
const MAGDALEN = {
  A: "o3D..o2GABo3CD..o2Gp8Gp8",
  B: "o3E..CDEF#G..o2Gp8Gp8",
  C: "o3C..DCo2BAB..o3Co2BAGF#..GABGBA...p4",
  C1: "o3C..DCo2BAB..o3Co2BAGF#..GABGA....p4",
  D: "o3C..DCo2BAB..o3Co2BAGA..BAGF#G....p4",
  E: "mlo3B..GABGA..DEF#DG..EF#GDC#..o2Bo3C#o2Ap8ABo3C#DEF#G..F#..E..F#..o2A..o3C#..D....p4mn",
  F: "D..o2GF#Gp8o3E..o2GF#Gp8o3D..C..o2B..AGF#GAp8DEF#GABo3C..o2B..A..Bo3Do2G..F#..G....p4",
  G: "o3A...p8GF#EDp64A...p8GF#EDp64",
  H: "o2F#GA..G..F#..E..A..F#..D..",
  I: "o2F#GA..G..F#..E..A..D..p4",
  J: "o3C#DEp8C#DEp8A..Ep8Ep8E..A..Ep8A..Ep8DC#o2BAB..Ep8",
  K: "o3E..D#p9o2E..l10o3D....l8C#..o3A..G#..E..D#p9o2E..l10o3D....l8C#..A..G#..ED#C#D#ED#C#D#E.p16mno2G#..A..o3D..C#DE..o2A..D..C#DE..o1A..p4",
  L: "o2F#GA..G..F#..p2E..A..o3D..",
};

/** Line 290 overwrites D$'s last two characters, "p4", with ". " before the final PLAY: five dots on the last G, no closing rest. */
const lastD = `${MAGDALEN.D.slice(0, -2)}. `;

const { A, B, C, C1, D, E, F, G, H, I, J, K, L } = MAGDALEN;

const magdalen: Listing = {
  id: "magdalen",
  file: "MAGDALEN.BAS",
  credit: "Author unknown; a GW-BASIC program from a public-domain disk",
  about: "Two Notebook pieces back to back, the Musette and then the Minuet, both credited to Bach on the title screen, with three whole bars of silence between them.",
  screen: {
    // No COLOR or WIDTH: GW-BASIC's own grey on black, 80 columns. Each line is centred on column 40.
    ink: 7,
    paper: 0,
    border: 0,
    lines: [
      { row: 10, col: 26, text: "From 'The Little Notebook for" },
      { row: 11, col: 30, text: "Anna Magdalena Bach'" },
      { row: 12, col: 34, text: "by J. S. Bach" },
    ],
    promptRow: 13,
    keysOff: false,
  },
  plays: [
    "mbmnt195l8",
    ...[G, H, G, I, G, H, G, I, J, K, G, H, G, L],
    "p1p1p1",
    "mbmnt150l8",
    ...[A, B, C1, A, B, D, A, B, C, A, B, D, E, F, A, B, C1, A, B, lastD],
  ],
  labels: [
    "line 130",
    ..."G H G I G H G I J K G H G L".split(" ").map((name) => `${name}$`),
    "line 205",
    "line 210",
    ..."A B C1 A B D A B C A B D E F A B C1 A B".split(" ").map((name) => `${name}$`),
    "D$, after MID$",
  ],
  parts: [
    { fromPlay: 0, songId: "musette" },
    { fromPlay: 16, songId: "minuetG" },
  ],
};

/** MENUET.BAS: eight MEASURE$ strings, one per bar, after "T180 L8 O3 MN". */
const MENUET_BARS = [
  "O4 D4 O3 ML G A B O4 C",
  "O4 D4 O3 MN G4 ML G4",
  "O4 MN E4 ML C D E F#",
  "O4 G4 O3 MN G4 ML G4",
  "O4 MN C4 ML D C O3 B A",
  "O3 MN B4 ML O4 C O3 B A G",
  "O3 MN A4 ML B A G F#",
  "G2. MN",
];

const menuet: Listing = {
  id: "menuet",
  file: "MENUET.BAS",
  credit: "From a Q-Basic program book by Susan K. Baumann and Steven Mandell, converted to GW-BASIC by KindlyRat in 2005",
  about: "Eight bars of the Minuet in G, one PLAY statement per bar, an octave higher than written because it trusted the manual's octave numbers.",
  screen: {
    ink: 7,
    paper: 0,
    border: 0,
    lines: [{ row: 2, col: 1, text: " ***  An excerpt from 'Menuet', by Johann Sebastian Bach  ***" }],
    promptRow: 3,
    keysOff: false,
  },
  plays: ["T180 L8 O3 MN", ...MENUET_BARS],
  labels: ["line 200", ...MENUET_BARS.map((_, i) => `MEASURE$(${i + 1})`)],
  parts: [{ fromPlay: 0, songId: "minuetG" }],
};

export const LISTINGS: Listing[] = [wmtell, magdalen, menuet];

export const listingById = (id: ListingId) => LISTINGS.find((l) => l.id === id)!;

