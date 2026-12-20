# Prompt 13 — Bop Box: three more tunes (William Tell, Minuet in G, Musette in D)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Own folder: touch only `lib/music/**`,
> `components/bopbox/**`, their tests and `docs/music/**`. Can run in parallel with prompts in other game folders
> (11c included). Recommended: Claude Opus 5.5, effort high. Estimated cost: $25–45.
> No owner checkpoint: finish, verify, report.

## 0. Why

Three more listings in `src/` are music programs, not games, and the owner wants them in Bop Box rather than as
ports of their own:

| Listing | What it plays | The piece, honestly credited |
|---|---|---|
| `wmtell.bas` | "The William Tell Ovature" [sic]: about a hundred `PLAY` strings of the overture's finale, the galop, with its fanfare, the famous "da-da-dum" theme, the middle section and the coda | Gioachino Rossini, *Guillaume Tell* overture, 1829: the finale (*Allegro vivace*) |
| `magdalen.bas` | "From 'The Little Notebook for Anna Magdalena Bach' by J. S. Bach": two pieces in a row. First (strings `G$`–`L$`, at T195) the **Musette in D major**; then (strings `A$`–`F$`, at T150) the **Minuet in G major** | Musette in D, BWV Anh. 126, anonymous; Minuet in G, BWV Anh. 114, now credited to **Christian Petzold** (long thought to be Bach's). Both from the 1725 Notebook for Anna Magdalena Bach |
| `menuet.bas` | "An excerpt from 'Menuet', by Johann Sebastian Bach": the first eight bars of the same Minuet in G (Q-Basic book program, GW-BASIC conversion by KindlyRat, 2005) | The same Minuet in G, BWV Anh. 114, Petzold |

So: **three new tunes**, not four. `menuet.bas` and the second half of `magdalen.bas` are the same minuet; they
become one tune, and both listings are credited on it.

## 1. Read first

`CLAUDE.md`, `AGENTS.md`, the builder skill; `docs/music/` (ARCHITECTURE, ABOUT, HOW-TO-PLAY,
CHANGES-FROM-ORIGINAL, ORIGINAL-ARCHITECTURE, NOTES); `lib/music/songs.ts` (the `SongSource` shape, the letters,
the house rule on transcription), `lib/music/full/*` (the Full lengths), `lib/music/original/*` (the Original Score
style and its data files), `lib/music/arrange/index.ts` and `styles.ts` (every style must work on every tune),
`components/bopbox/Keyboard.tsx` and wherever tunes are listed or keyed; prompt 12's report in NOTES.md (how
Sirih Kuning was added: copy that path). The three listings in `../src/`. This whole prompt.

## 2. The three tunes

Add them after Sirih Kuning, as **M**, **N** and **O** (check first that those keys are free in Bop Box's keyboard
map; if one is taken, say which and pick the next free letters, keeping the 1981 tunes A–K untouched):

| Letter | id | Title | Composer line | Short (the "1981" length) | Full |
|---|---|---|---|---|---|
| M | `tell` | William Tell Overture (Finale) | Gioachino Rossini, 1829 | the stretch the listing plays: the fanfare call and the galop theme with its answer | the whole finale (about three minutes), fanfare to coda |
| N | `minuetG` | Minuet in G | Christian Petzold, c. 1725 (long credited to J. S. Bach) | the first eight bars, as `menuet.bas` plays them | both halves with their repeats, as `magdalen.bas` plays them |
| O | `musette` | Musette in D | Anonymous, Notebook for Anna Magdalena Bach, 1725 | the opening phrase over its drone | the whole piece with its repeats, as `magdalen.bas` plays it |

- **Transcribe fresh**, in the project's own notation, as `songs.ts` requires. All three pieces are public domain;
  the listings tell you which stretch and which key the 1981-era programs chose, and may be read for that and to
  check notes, but the melody, the chords and the Full versions are written from the pieces themselves. The
  Minuet and the Musette are two-voice keyboard pieces: the left hand is the bass, and the chords follow it.
- `about` lines, one or two sentences each, in the house voice: the overture as everyone's "galloping horses" music
  (cartoons, westerns, the Lone Ranger); the minuet as the first "Bach" every piano pupil plays, which turned out
  not to be Bach; the musette's drone imitating the French bagpipe it is named after.
- Pick `meter`, `bpm`, `tonic`, `mode`, `pickup`, `character` and an unused `color` the way the existing tunes do.
  The galop is fast 2/4 (or 4/4 alla breve) in E major as the listing has it; the minuet 3/4 in G; the musette 2/4
  in D.
- **Every style plays every new tune**, both lengths, including the PC Speaker '81 style, the AI Remix (pick a genre
  for each, as the other tunes have), Solo mode and the Live view. Listen to all fifteen styles on each tune and fix
  any arrangement that falls apart (a style that assumes 4/4 meeting the 3/4 minuet is the likeliest).

## 3. The Original Score style

The Original Score plays what the composer wrote. Give it to all three:
- **Minuet in G and Musette in D**: the two voices exactly as written in the Notebook, on a harpsichord, with the
  ornaments simplified; the Live view shows one harpsichordist (a new performer in the existing code-drawn style,
  two hands visibly playing the two voices).
- **William Tell**: Rossini's own orchestration of the finale (strings, woodwinds, brass, timpani, the trumpet
  fanfare), transcribed fresh into the same data format as the three existing Original Score tunes. If the full
  orchestration is more than this session can do well, do the trumpet fanfare and the galop's first statement in
  full parts, say so in the report, and let the Original Score fall back to our setting for the rest, as the style
  already does for tunes without a surviving score.

## 4. The 1981 programs themselves

Bop Box has no in-game way yet to hear a BASIC listing as it ran (the 1981 program's ORIGINAL-ARCHITECTURE only
explains how to run it on a PC or an emulator; the PC Speaker '81 style plays our arrangements through a model of
the speaker). These three listings are short and are nothing but `PLAY` strings, so give them a small, faithful
home:
- A **GW-BASIC `PLAY` interpreter** in `lib/music/` (notes A–G with `#`/`+`/`-`, `N`, `O`, `<`, `>`, `L`, `T`, `P`,
  dots, `MN`/`ML`/`MS`, `MF`/`MB`, and the quirks these listings rely on, such as a length suffix like `e56`),
  with unit tests against hand-worked strings, feeding the existing PC speaker model.
- A **"The listings"** entry (a small card or tab in Bop Box, your call on where it fits best) that shows each
  listing's title screen as it printed (the double-line box round "The William Tell Ovature", misspelling kept,
  colours as in `wmtell.bas`; the centred Notebook title; the one-line Menuet heading) and plays its own `PLAY`
  strings, in order, exactly as the program would have.

Document each listing in ORIGINAL-ARCHITECTURE.md: who wrote it, what it plays, and its quirks (`wmtell.bas` spells
"Ovature"; `menuet.bas` credits Bach; `magdalen.bas` plays the Musette before the Minuet and patches its last
string with `MID$` to end on a dotted note).

## 5. Gamification

- The **Whole Jukebox** keycap ("each of the eleven tunes") must count the new tunes too, or say plainly in its
  text which tunes it counts; don't silently change what an earned keycap meant. Prefer: keep it as earned, and add
  one new keycap for playing the three new tunes (a name in the collection's voice, e.g. *Not Actually Bach* for
  the Minuet's story).
- If Bop Box has a daily or a "tune of the day", include the new tunes in its rotation without changing the past
  days' picks.

## 6. Tests, docs, workflow

`check:music` covers the new tunes (both lengths compile, every style arranges them, the Original Score data
parses); unit tests for the three `SongSource` entries (bar counts, the pickup, meters); the Bop Box Playwright
config shoots each new tune in three styles (Original Score, PC Speaker '81 and one band style) in light and dark,
and the harpsichordist in the Live view. Update ABOUT (the tune list and the honest credits), HOW-TO-PLAY (the
letters), CHANGES-FROM-ORIGINAL, ORIGINAL-ARCHITECTURE, NOTES, and the PROGRESS row. Run `npm run check` at the end.

## 7. Parallel rules and report

Own folder only. Shared dev server http://localhost:3210; Playwright on the Bop Box config's port. No commits, no
pushes. Report: the three tunes (letter, id, both lengths in bars and seconds), how much of Rossini's orchestration
the Original Score has, any style you had to fix for 3/4, the new keycap, and the screenshot paths.
