# Bop Box: how the rebuild works

**Bop Box** is the Any Key rebuild of IBM's 1981–82 *MUSIC* sample program. In code it is a pipeline with one end in text and the other in sound. Fifteen tunes are written as lead sheets in our own notation (`lib/music/songs.ts` and `lib/music/full/`); a parser turns each into a score; a rule-based arranger (`lib/music/arrange/`) turns a score and a style into an arrangement, a list of tracks of notes; and the engine (`lib/music/engine.ts`) plays that arrangement through a SoundFont synthesiser, or through a model of the 1981 PC speaker. Every visual reads the same arrangement and the same clock. The studio screen (`components/bopbox/`) sits inside the collection's shared `GameShell`, and everything it remembers goes through the kit's stores and the Keyring.

This page is for programmers who will change the game. For what a player sees, see [HOW-TO-PLAY.md](HOW-TO-PLAY.md); for the original program, see [ABOUT.md](ABOUT.md) and [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md). What we kept from the original and what we changed is now in [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md).

## Provenance and licences

- **No IBM code or data is used.** The melodies are public-domain compositions, transcribed for this project in our own notation (see *The score format* below). We chose excerpts that match what the 1981 program played, so the tunes are recognisably "the same eleven", but the notes, rhythms, chord charts and arrangements are ours.
- **The full versions** come from public-domain editions of each piece, listed in *Where the full versions come from* below. Every composer here died long ago (Sousa, the most recent, in 1932), and the folk tunes are traditional. One source asks for credit: Gaylon Babcock's engraving of Mozart's score is shared under Creative Commons Attribution 4.0, and is credited wherever the tune is shown. The Original Score also plays every part of three scores: Mozart's (Babcock, CC BY 4.0), Gounod's (Lopez, dedicated to the public domain) and Sousa's (the United States Marine Band's edition, a work of the US government and in the public domain). The parts in `lib/music/original/data/` are our reading of those editions, not copies of their files.
- **Instruments** come from *MuseScore General* (MIT licence; FluidR3 by Frank Wen and later work by Michael Cowgill, S. Christian Collins and others). The full licence ships next to the sound bank in `public/soundfont/`. This sound bank is the collection's one approved audio exception to the drawn-in-code rule.
- **Libraries:** SpessaSynth (`spessasynth_lib`, `spessasynth_core`, Apache-2.0) plays the sound bank. VexFlow (MIT) engraves the sheet music. Mermaid (MIT) draws these diagrams, and marked (MIT) renders these docs.
- **Pictures:** every icon (instruments, styles, the transport) is SVG drawn in code; no image files and no emoji.
- **AI Remix:** the owner asked Claude to do the remixing. Every remix is composed as notes by Claude inside `lib/music/arrange/remixes.ts`, not generated audio. That is also why the sheet music and keyboard stay in sync with it.

## Module map

```mermaid
flowchart LR
    SRC["songs.ts: 15 tunes at their 1981 lengths"] --> COMPILE["compileSong in score.ts"]
    FULL["full folder: sections and a form per tune"] --> COMPILEF["compileFull in score.ts"]
    COMPILE --> SCORE[("Score: notes, chords, bars, keys, meters, tempos")]
    COMPILEF --> SCORE
    SCORE --> STUDIO["Studio in arrange/studio.ts"]
    STYLE["Style or remix recipe: styles.ts, hiphop.ts, remixes.ts"] --> STUDIO
    PARTS[("original/data: every printed part")] --> ORIG["Original Score: arrange/original.ts"]
    SCORE --> ORIG
    ORIG --> STUDIO
    STUDIO --> ARR[("Arrangement: tracks of notes")]
    ARR --> MIDI["toMidi in midi.ts"]
    MIDI --> SEQ["SpessaSynth sequencer and synthesiser"]
    SF[("bopbox.sf3: MuseScore General, trimmed")] --> SEQ
    ARR --> PC81["PC speaker model: square waves and ticks"]
    SEQ --> OUT(("Speakers"))
    PC81 --> OUT
    SEQ -. clock .-> VIEWS
    PC81 -. clock .-> VIEWS
    subgraph VIEWS["Visuals, one clock"]
        SHEET["Sheet music: VexFlow SVG"]
        FALL["Falling notes: Canvas"]
        ANGKA["Not angka: DOM"]
        STAGE["Stage: DOM buttons"]
        LIVE["Live: Canvas performers"]
        KEYS["Keyboard: SVG"]
    end
```

Everything musical happens *before* audio. A style never touches sound directly: it asks the Studio for tracks and fills them with notes. The result is an **Arrangement**, a list of tracks, each with an instrument, a colour and its notes in beats. That one object feeds the synthesiser, the MIDI and WAV downloads and every visual.

| Path | Job |
|---|---|
| `app/music/page.tsx` | The route. Loads the six doc chapters at build time (`loadProgramDocs("music")` in `lib/docs.ts`) and renders `BopBox` |
| `lib/music/manifest.ts` | The game's manifest: title, route, palette, emblem, stats, modes, moons, trivia and the nine achievements |
| `lib/music/badges.ts` | Which achievements a listen earns (`listened`, `heardToTheEnd`) |
| `lib/music/prefs.ts` | The save: the length switch and the listening lists, in the kit store `anykey.music.save` |
| `lib/music/theory.ts` | Pitches, chord parsing, voicings with smooth voice-leading, a seeded random generator |
| `lib/music/score.ts` | The text notation, its parser and bar checks |
| `lib/music/songs.ts` | The eleven tunes as the 1981 program played them, Sirih Kuning (L), and the three tunes from GW-BASIC music programs (M William Tell, N Minuet in G, P Musette in D): melody, chords, meter, tempo, key, colour, 1981 tick speed. Also the map between a 1981 beat and a full-version beat |
| `lib/music/full/` | The full-length versions, one file per tune, written as sections and a form |
| `lib/music/tempo.ts` | Beats to seconds and back through an arrangement's tempo changes; bar lookups |
| `lib/music/arrange/index.ts` | The fourteen styles (`STYLES`: name, blurb, key) and `arrange()`, with a cache |
| `lib/music/arrange/studio.ts` | Meter mapping, intros and outros, repeats, drum/bass/chord/arpeggio/melody generators, swing |
| `lib/music/arrange/styles.ts` | The eleven regular styles (including Reggae and Keroncong) and PC Speaker ’81 |
| `lib/music/arrange/hiphop.ts` | The Hip-hop (trap) style |
| `lib/music/arrange/remixes.ts` | Fourteen remix recipes, one genre per tune (Sirih Kuning shares Trance) |
| `lib/music/arrange/original.ts` | The Original Score style for a composer's score: parts placed along the form, dynamics, pizzicato, the 1981 excerpt found inside the piece |
| `lib/music/arrange/patches.ts` | Instrument table (General MIDI numbers, each with an `InstrumentFamily`), drum map, solo instruments, role colours |
| `lib/music/arrange/types.ts` | `Patch`, `Track`, `Arrangement` and the `InstrumentFamily` list |
| `lib/music/original/scores.ts` | Which score each tune has, how its printed parts become instrument tracks, and the printed bars behind each part of the form (or `null` where our setting takes over) |
| `lib/music/original/index.ts` | Loads a composer's parts on demand and tells subscribers when they arrive |
| `lib/music/original/data/` | Every part of the Mozart, Gounod and Sousa scores, Rossini's call and first galop, and both hands of the two Notebook pieces (generated from the reading, loaded on demand) |
| `lib/music/play.ts` | GW-BASIC's `PLAY` statement as its 1983 source does it: a string and a state in, speaker commands (hertz and 1/400 s units) out. A small module Bop Box no longer uses itself; Hold the Hill's sound effects share it |
| `lib/music/original/ours.ts` | Our own settings for the other eight tunes, for the instruments each belongs to |
| `lib/music/midi.ts` | Arrangement to Standard MIDI File |
| `lib/music/engine.ts` | Audio engine: SoundFont synth, sequencer, PC speaker model, mutes, speed, loop, WAV rendering |
| `lib/music/timeline.ts` | "What is sounding now?" lookups and keyboard geometry |
| `components/bopbox/BopBox.tsx` | The shell wrapper and the Studio: state, keys, the three panels |
| `components/bopbox/Transport.tsx` | Play, position, bar counter, back to start, loop, speed, MIDI and WAV |
| `components/bopbox/Keyboard.tsx` | The lit, playable keyboard, with the 1981 look and its "off the edge" signs |
| `components/bopbox/views/` | Sheet music, falling notes, numbers (*not angka*), and the stage |
| `lib/music/perform/` | The Live view's motion, worked out from the arrangement with no drawing: lanes of hits in seconds, strikes, who plays what (`cast.ts`), drum limbs and bowing (`hands.ts`), hand positions on a keyboard (`fingering.ts`), wind fingerings (`winds.ts`), bar plans for the DJ and the breaker (`plans.ts`) |
| `components/bopbox/live/` | The Live view: the canvas and its click targets (`LiveView.tsx`), painting and figures (`paint.ts`, `figure.ts`, `lens.ts`), the shared scene parts (`stage.ts`, `players.ts`, `looks.ts`), the instruments (`instruments/`), who plays each track (`roster.ts`), the shows (`shows/`) and which show belongs to which style (`lineup.ts`) |
| `components/bopbox/icons.tsx` | The SVG pictures for instrument families and styles |
| `components/previews/MusicPreview.tsx` | The animated card in the Hall |
| `scripts/` | Checks and the sound bank builder (see *Tests* below) |

## State machines

Bop Box has no rounds to win or lose. It is "all game menu": the studio is the game's start screen and its play screen at once. The shell therefore never sees a round, and the page has only these places:

```mermaid
stateDiagram-v2
    [*] --> Studio
    Studio --> Hall : Back to the Hall, Esc or browser Back
    Studio --> Story : Story tab
    Story --> Studio : Play tab, Esc or browser Back
    Studio --> Shortcuts : question mark key
    Shortcuts --> Studio : Esc or close
    Studio --> Keyring : Keyring button
```

The music itself has its own small machine, kept in the `Studio` component and the engine:

```mermaid
stateDiagram-v2
    [*] --> Tuning
    Tuning --> Stopped : sound bank loaded
    Tuning --> Failed : download failed
    Tuning --> Playing : Play in the PC Speaker 81 style
    Stopped --> Playing : Play or Space
    Playing --> Stopped : Pause or Space
    Playing --> Stopped : last note with loop off
    Playing --> Playing : another tune, style or length
```

- **Tuning.** The engine starts downloading the sound bank as soon as the page mounts (`BopEngine.init`), with a progress bar on the play button. The PC Speaker ’81 style needs no sound bank, so its play button works while the rest of the band is still tuning.
- **Switching.** Every change of tune, style, Solo instrument or length builds a new arrangement (cached per tune, version, style and instrument) and loads it into the engine, playing if it was playing. A new style or length starts at the same place in the tune (see *Two maps back and forth*); a new tune starts at its top.
- **The Original Score loading.** A composer's parts load the first time the style is picked for that tune. Until they arrive, the Orchestra style stands in and the style chip says so; `useSyncExternalStore` on `subscribeOriginal` swaps the real score in when it lands.
- **The end.** When an arrangement reaches its last note with loop off, the engine calls `onEnded`: the play button resets, the kit's stats count a play, and a full-length piece counts as heard only if it was played through (see *Kit integration*).

## The engine

All of this is pure TypeScript with no browser APIs, so the check scripts run it in Node. Anything that sounds random (small differences in velocity and timing) comes from a generator seeded by tune and style (`seeded(hashString("<tune>/<style>"))` in `theory.ts`), so every play of a given arrangement is identical.

### The score format

Each tune is written like a lead sheet, one bar at a time:

```text
melody: "D4e D4e D4e | G4q. B4q D4e D4e D4e | G4q. B4q. rq | ..."
chords: "D7 | G | G | D7 | ..."
```

A token is a pitch (`G4`, `F#5`, `Bb3`, `Bbb5` for B double flat) or `r` for a rest, followed by a duration: `w` whole, `h` half, `q` quarter, `e` eighth, `s` sixteenth, `t` thirty-second. A trailing `.` dots the note and `~` ties it to the next one. `@96` sets the tempo from that point. The parser checks that every bar adds up to the meter (the first bar may be a pickup), so a typo fails loudly instead of sounding wrong. Spellings are kept (`C#4` stays C sharp), so the sheet music uses the right accidentals.

#### Full versions: sections and a form

A whole piece changes key, meter and tempo along the way, and repeats strains. So a full version is written as named **sections**, each with its own optional meter, key and tempo, and a **form** that lists them in playing order:

```text
sections: { first: {…}, second: {…}, trio: { key: "Ab", … }, … }
form:     ["intro", "first:1", "first:2", "second:1", "second:2", "trio", …]
```

A strain that repeats is written once. `first:1` and `first:2` play the same strain with its first and second endings, the way a printed score does it. A section may start with a **pickup**. The pickup completes the bar the previous section left open, so repeats that wrap around a bar line compile into whole bars. Every section has as many bars of chords as of melody, and a mismatch fails the build. Each full version also names the stretch of its form that the 1981 program played (`excerpt`), so the length switch can carry a position from one version to the other (`mapVersionBeat` in `songs.ts`).

The compiled score keeps a list of **measures** (each with its start, length, meter, key and tempo) and a **tempo map**. The Studio, the sheet music and the numbers view all read these, so key signatures, time signatures and tempo marks appear where they change.

#### Where the full versions come from

| Tune | The full version | Notes taken from | Licence |
|---|---|---|---|
| Funeral March of a Marionette | Gounod's orchestral version (1879): the puppet breaks, a long pause, the Adagio, the march (its big tutti played twice), the trio in D major (twice), the return and the coda. 212 bars, about 5 minutes | Oscar Lopez's engraving of the orchestral score (IMSLP), checked against Lemoine's 1873 printing of Gounod's piano original | Public domain (dedicated) |
| The Stars and Stripes Forever | The whole march: fanfare, both strains twice, the trio, the break strain and the grandioso trio, twice. 212 bars | Sousa's piano edition (John Church, 1897) as engraved by the Mutopia Project (LilyPond and MIDI) | Public domain |
| Symphony No. 40 | The whole first movement: exposition, development, recapitulation. 299 bars; the exposition repeat is left out, as in many recordings | Gaylon Babcock's engraving of the full score (IMSLP) | CC BY 4.0 |
| Mexican Hat Dance | The hat theme, the chromatic strain, a trio in C, and back | Traditional; the theme and strain are the 1981 program's, the trio our transcription | Public domain |
| Humoresque | The whole piece in Dvořák's key of G♭, at his marking (crotchet = 72) | Simrock's first edition (Berlin, 1894), a scan on IMSLP | Public domain |
| La Cucaracha | The chorus the 1981 program played and the verse it left out, three choruses in all | Traditional; our transcription | Public domain |
| Pop! Goes the Weasel, Yankee Doodle, Sakura | These tunes are already whole in 1981. The full version plays them the way they are performed: three times through (Sakura's two verses) with a closing phrase | The 1981 lead sheets | Public domain |
| The Blue Danube | The whole concert waltz as Strauss scored it: the Andantino introduction, the Tempo di valse, all five waltzes with their second strains and da-segno returns, and the coda (a new theme, then waltzes 2, 4 and 1 again, a quiet farewell and the final rush). About 690 bars, 13¾ minutes at our steady waltz pace. The short "Coda I" written for choir performances is left out, as the score directs for orchestra | Breitkopf & Härtel's full score (about 1920), a scan on IMSLP | Public domain |
| Scales | All twelve major keys round the circle of fifths, then the chromatic run home | Written for Bop Box | none |
| William Tell Overture (Finale) | Rossini's finale from the trumpet call to the last chord: the galop, its C-sharp minor turn, the clarinets' little march, two tuttis, the coda twice as its repeat marks say, and the last gallop. 252 bars, 3 min 19 s | Max Wilkinson's typeset full score (IMSLP, 2008) and Gustav Blasser's piano reduction (Universal Edition, about 1903), read bar by bar; the 1981 length is the call and the galop with its answer, the stretch `WMTELL.BAS` opens with | Wilkinson CC BY 3.0; Blasser public domain |
| Minuet in G | Both halves with their repeats. 64 bars, 1 min 36 s; the 1981 length is the eight bars `MENUET.BAS` plays (1–6, then 15–16) | The Bach-Gesellschaft text, typeset by the Mutopia Project | Public domain |
| Musette in D | First half twice, second half twice, first half again to the fermata. 48 bars, 58 s; the 1981 length is the first half | The Bach-Gesellschaft text, typeset by the Mutopia Project | Public domain |

**How the notes were read.** Three kinds of source needed three methods:

- **Engraved PDFs** (Lopez's Gounod, Babcock's Mozart) store every notehead, rest and accidental as a character of a music font, with its exact position. We read those positions directly: staves and barlines from the drawn lines, pitch from each notehead's height and the clef, key and accidentals, durations from flags, beams, dots and tuplet numbers. Simultaneous notes line up vertically across the whole system, which separates two voices on one staff. Every bar of every part is checked to add up to its time signature.
- **Mutopia's LilyPond edition** of the Sousa already is text; its MIDI gave the notes, bar by bar.
- **Scans** (Dvořák, Strauss) were read by eye from high-resolution crops with each staff line and space labelled. A small notehead finder helped with the crowded 20-staff pages of the Strauss: it measures each head against the staff lines right around it, so a slightly tilted scan doesn't shift the pitch. For the Dvořák an optical music recognition draft (Audiveris) served as a first pass. Every bar was checked against the page.

**Which line is the tune.** A lead sheet has one melody line. In an orchestral piece the tune moves around, so we chose the instrument that carries it phrase by phrase: the clarinet's solo in Gounod's cortège, the oboes, the violins, the cellos' bass line an octave up; in Mozart the first violins, handing over to the clarinet and bassoon when they pass the opening motif between them, and to the basses in the development's fugato. In the Blue Danube the horn opens the introduction, the cellos and flute share the second waltz and the coda's farewell, and the first violins carry the rest. The **chords** are our reading of the whole orchestra, half a bar at a time, with the harmony checked by ear and by eye where it is chromatic (Gounod's Adagio uses a German augmented sixth, written here as B♭7).

### From one tune to fourteen styles

#### Meter mapping

Grooves like House or Dangdut live in 4/4, but the Blue Danube is a waltz and Pop! Goes the Weasel is in 6/8. The Studio has two policies:

- **keep:** Orchestra, Jazz waltzes, Solo and the Space Waltz remix play the tune in its own meter.
- **four:** everything else maps the tune onto a 4/4 groove.
  - A **3/4** bar stretches its downbeat, so beat 1 lasts two beats and beats 2–3 follow. The waltz lilt survives as a long–short–short feel. Hip-hop instead folds a waltz bar into two beats of triplets.
  - A **6/8** bar becomes two plain beats, so the dotted quarter becomes the beat and the eighths become triplets. The tune keeps its speed and gains a shuffle.
  - **2/4** bars simply pair up.
  - **Cut time (2/2)** counts in half notes, so each half note is one beat of the groove.

The mapping is worked out **bar by bar**, so a piece that changes meter (the Blue Danube's 6/8 introduction before the waltzes) keeps every bar right. Groove bars follow the written ones; where an odd bar would break the groove's four-beat bar, that bar is simply shorter.

**Tempo changes.** Orchestra and Solo follow the score's tempo: Gounod's Allegro, the long pause and the Adagio before the march, Sakura's slower close. The arrangement carries a tempo map, the MIDI file gets tempo events, and the clock converts beats to seconds through it. Groove styles keep their own steady tempo.

**Long pieces and "second passes".** Some styles play a short tune twice (House, most remixes) and change something the second time: a key change, a drop. A full piece is never repeated; it is split into that many parts at section boundaries instead, so the drop still arrives about halfway through.

Fixed-tempo styles (House at 124 BPM, Dangdut at 128, Koplo at 152, Lo-fi at 80) also get a **time scale**. A slow tune such as Sakura is played at half speed over the groove, and a fast tune plays as written, so the melody always feels natural.

#### Two maps back and forth

Every arrangement carries `toSongBeat()` and `fromSongBeat()`. The sheet music and *not angka* views use the first to follow the tune (they always show the tune as written, even when the groove has stretched it). Style switching uses both:

```mermaid
sequenceDiagram
    participant U as You
    participant B as BopBox
    participant E as Engine
    U->>B: press 5 for Dangdut during bar 9
    B->>E: current beat?
    E-->>B: 33.2 in Orchestra time
    B->>B: toSongBeat of 33.2 gives score beat 24.5
    B->>B: arrange the tune in the Dangdut style
    B->>B: fromSongBeat of 24.5 gives 37.0 in Dangdut time
    B->>E: load Dangdut at beat 37.0 and keep playing
    E-->>U: same place in the tune, new band
```

The length switch adds one step in the middle: `mapVersionBeat` moves the score beat between the 1981 excerpt and the stretch of the full piece it came from. A place outside that stretch has no 1981 equivalent, so switching to 1981 there starts the excerpt from its top.

#### Generators

A style is a short recipe. It calls a handful of generators on the Studio:

| Generator | What it writes |
|---|---|
| `lead()` | The tune, with articulation, octave, accents and ornaments: suling grace notes and vibrato, mandolin tremolo, jazz grace notes |
| `harmony()` | A second voice a third or sixth below the tune, using chord tones |
| `comp()` | Chords in a rhythm pattern, voiced close together and moving as little as possible |
| `pad()` | Sustained chords, one per chord change |
| `arp()` | Arpeggios from a pattern of chord-tone indexes |
| `bass()` | Bass from a pattern (`R` root, `5` fifth, `8` octave, `A` approach note…) |
| `walkingBass()` | Jazz walking lines that lead into the next chord |
| `drums()` | Kit patterns per meter, fills every four or eight bars, crashes on new sections |
| `roll()` | A snare roll that speeds up and swells: the build before a drop |
| `sidechain()` | Volume ducks on every beat, the "pumping" sound of House and EDM |

Patterns are sixteenth-note strings, easy to read and tweak. This is a four-on-the-floor House groove:

```text
kick   X...X...X...X...
clap   ....x.......x...
hat    ..x...x...x...x.
```

#### The styles

| Style | Key | Band | Groove |
|---|---|---|---|
| Orchestra | 1 | Depends on the tune: trumpet and tuba for marches; strings, pizzicato and harp for waltzes; bassoon for the spooky Gounod; driving eighth-note strings for Mozart | Tune's own meter and tempo, timpani on phrase starts |
| Pop | 2 | Soft synth lead, piano, pad, bass guitar, drum kit | 3-3-2 piano pushes, tempo folded towards 108 BPM |
| Jazz | 3 | Tenor sax (or muted trumpet), piano, upright bass, brushes | Swing (0.64), walking bass, sevenths on every chord, jazz waltz for 3/4 |
| House | 4 | Super-saw lead, house piano, polysynth pad, synth bass, drum machine | 124 BPM, four on the floor, offbeat hats, sidechain, a snare roll into the tune |
| Dangdut | 5 | Suling, mandolin tremolo, kendang, ketipung and tambourine, bass, guitar chops, keyboard strings | 128 BPM. The kendang "dhut" is a low drum whose pitch sags right after the hit (pitch-bend automation) |
| Koplo | 6 | Suling, keyboard, busier kendang, splash, bass, muted guitar | 152 BPM, dense kendang koplo pattern |
| Reggae | [ | Trumpet and tenor sax in unison on the tune, trombone in harmony under it, organ bubble, skank guitar, bass, one-drop kit | 76 BPM. The skank stabs on 2 and 4, the one drop lands the kick and snare together on beat 3, the organ never hits the downbeat |
| Keroncong | ] | Flute on the tune, violin doubling an octave up, cuk (mandolin) arpeggio, plucked cello bass, ukulele comp | 96 BPM |
| Lo-fi | 7 | Vibraphone, electric piano with jazz chords, upright bass, soft kit | 80 BPM, lazy swing, vinyl crackle |
| Hip-hop | = | Trap flute on the tune, music-box bells a third above, dark choir, piano chops, an 808 | 140 BPM with the clap on beat 3 (half-time feel). The 808 slides into its next note (pitch-bend glides), hi-hats stutter into 32nd-note and triplet rolls, everything drops in together after a two-bar intro. Waltzes and 6/8 tunes ride in triplets |
| Solo | 8 | The tune alone on one of 18 instruments | Tune's own meter and tempo |
| PC Speaker ’81 | 9 | One square wave | Timed in 1981 timer ticks (see below) |
| AI Remix | 0 | Different for every tune (see below) | Different for every tune |
| Original Score | - | The orchestration written for the tune (see below) | Every part as printed, at the score's tempos, with its dynamics |

General MIDI has no kendang or suling. The kendang is built from a melodic tom with pitch bends plus congas and bongos. The suling is a shakuhachi with grace notes and vibrato. This is an approximation, and it is the style that most needs a listening check from people who know the genre.

#### The AI Remix

| Tune | Genre | Idea |
|---|---|---|
| Funeral March of a Marionette | Phonk | Cowbell melody, 808 bass slides, hi-hat rolls |
| Stars and Stripes Forever | Stadium EDM | Piano breakdown, snare build, super-saw drop |
| Symphony No. 40 | Liquid Drum & Bass | Strings at 174 BPM over breakbeats, then a synth lead |
| Mexican Hat Dance | Reggaeton | Dembow rhythm, kalimba pluck, 808 |
| Humoresque | Bossa Nova | Nylon guitar, brushes, flute, vibraphone harmony |
| La Cucaracha | Cumbia | Accordion in thirds, güiro, congas |
| Pop! Goes the Weasel | Chiptune | Square waves, fake echo, fast arpeggios, a key change |
| Yankee Doodle | Country Hoedown | Fiddle, banjo rolls, train beat |
| Sakura Sakura | Future Bass | Koto, then wobbling super-saw chords |
| The Blue Danube | Space Waltz | Choir, glockenspiel, pads and the famous timpani boom-boom |
| Scales | Trance | 138 BPM, trance gate, rolling bass, a key change at the peak |
| William Tell | Surf Rock | 160 BPM: a twangy guitar, tremolo-picked the second time round, a muted rhythm guitar on the gallop, tom-heavy drums |
| Minuet in G | Sixties Soul | 104 BPM: the 3/4 tune folded into four beats, vibes then voices, strings, piano, a tambourine on the backbeat |
| Musette in D | Celtic Reel | 112 BPM: tin whistle and fiddle on the tune, a General MIDI bagpipe holding the drone at last, bouzouki strums and a bodhrán |

#### The Original Score

The other styles build a band around the tune. This one plays what the composer wrote for every instrument, where a full score survives in a free edition:

| Tune | What plays | From |
|---|---|---|
| Funeral March of a Marionette | Gounod's orchestra of 1879: piccolo, flute, oboes, clarinets, bassoons, horns, trumpets, three trombones, ophicleide (a tuba plays it), timpani and strings; 16 printed parts on 14 tracks | Oscar Lopez's engraving, dedicated to the public domain |
| The Stars and Stripes Forever | Sousa's band: piccolo, flutes, oboes, five clarinet parts, bassoons, three saxophones, four cornet parts, four horns, trombones, euphonium, tubas, harp, bells and drums; 26 printed parts on 14 tracks | The United States Marine Band's edition (2016), public domain |
| Symphony No. 40 | Mozart's orchestra: flute, oboes, clarinets, bassoons, two horns and strings | Gaylon Babcock's engraving, CC BY 4.0 |
| William Tell (the call and the first galop) | Rossini's orchestra for bars 226–259: piccolo, flute, oboes, cor anglais, clarinets, bassoons, four horns, two trumpets, three trombones, timpani, triangle and strings; 18 printed parts on 14 tracks. From bar 260 our setting for the same orchestra takes over (see below) | Max Wilkinson's typeset full score, CC BY 3.0 |
| Minuet in G, Musette in D | Both hands exactly as the Notebook has them, on a harpsichord; the Minuet's mordents become three quick notes and its grace note a short appoggiatura | The Bach-Gesellschaft text via the Mutopia Project, public domain |

- **Reading the parts.** The same vector reader that took the tunes out of these PDFs (see *How the notes were read*) keeps every part: each staff's notes, chords and ties, plus the words printed under it (*p*, *ff*, *cresc.*, *dim.*, *sfz*, *pizz.*, *arco*). A bar in which two players share a staff and the reader's rhythm doesn't add up is re-timed from where its notes sit on the page, using the other parts' notes at the same place. The result is written to `lib/music/original/data/`, 40–120 KB per piece, which the Studio loads only when you pick the style.
- **Following the form.** `scores.ts` lists, for each section of the full version's form, the printed bars that make it: `"5-19,21"` is the first strain with its second ending. Repeats are played as the form says. The check script confirms that every section's printed bars fill exactly the beats the lead sheet gives it, and that 98.5–99.6 % of the lead sheet's notes start at the same moment in some part of the score.
- **Playing the parts.** Players of the same instrument share one track (General MIDI gives 15 melodic channels): Sousa's five clarinet parts are one "Clarinets" track, the two horn parts one "Horns" track. Transposing instruments are written at concert pitch. Dynamics become note velocities: a step at each marking, a ramp for *cresc.* and *dim.* towards the next marking, and a push for *sfz*. Strings marked *pizz.* switch to the plucked sound until *arco*. The Marine Band edition's directions for the repeats are followed too: the grandioso trio is played softly the first time, and the trombones' countermelody, the oboes and the first cornets join only on the repeat.
- **Scores that stop part-way.** A form entry may be `null`: no printed parts there. The score's `fallback`, our own setting written with the same track names as the printed parts, plays those stretches, and `mergeFallback` in `original.ts` copies its notes into the same tracks, so the same players carry on where the printed parts end. William Tell is the one score built this way: Rossini's parts for its first two entries (the call and the first galop, which is the whole 1981 length), `rossiniFinale` in `ours.ts` for the rest, the style card saying "Rossini’s orchestration, then ours".
- **A stated 1981 excerpt.** When a 1981 tune was stitched together from separate places, the score names its printed bars (`excerpt: "1-6,15-16"` for the Minuet, after `MENUET.BAS`) instead of the excerpt being found by matching notes.
- **The 1981 excerpt.** With the 1981 length chosen, the style plays the same stretch of the score the 1981 program played. The excerpt is found by matching its first twelve notes against the full version (allowing a different key and, for Sousa, the 1981 program's doubled note values), then refined bar by bar where the 1981 program shortened a bar. 93–99 % of the excerpt's notes then sound in the orchestra; the rest are where the 1981 program simplified the tune.

For the other eight tunes there is no full score to play: folk songs never had one, Humoresque and Scales are piano music, and the Blue Danube's only public-domain full score is a worn scan that can't be read part by part reliably. For those the style plays **our own setting for the instruments the tune belongs to**, and says so on screen:

| Tune | Setting |
|---|---|
| The Blue Danube | Strauss's instruments for each strain, as read from his score: the horn's call in the introduction, the cellos and horns for the first waltz, the flute over the cellos in the second and in the farewell, the first violins elsewhere; violas and horns on the after-beats, harp and timpani. The parts around the tune are ours |
| Yankee Doodle | A fife and drum corps of the 1770s: fifes in two parts, snare and bass drum, a drum call before the tune |
| Mexican Hat Dance | A mariachi with the harp of the old jarabe bands: violins, trumpets in harmony, vihuela, guitarrón |
| La Cucaracha | A mariachi with the trumpets on the tune |
| Sakura Sakura | Two kotos (one tremolos the tune) and a shakuhachi |
| Pop! Goes the Weasel | A small London dance band of the 1850s: violin, cornet, clarinet, piano, bass, triangle and woodblock |
| Humoresque | Violin and piano, the way the world came to know the piece; the left hand skips like Dvořák's |
| Scales | A piano, both hands an octave apart, and a ticking metronome |

### The PC Speaker ’81 model

This style reproduces how MUSIC.BAS sounded instead of just sounding "retro". The arrangement is built by `pc81()` in `styles.ts`; the sound is made by `Pc81Speaker` and `pc81Frequency()` in `engine.ts`.

1. **Timing.** Each note lasts a whole number of timer ticks (1/18.2 s): its written length times the tune's `ticksPerBeat`, rounded, at least one. A one-tick gap follows every event, rests included. The arrangement's clock runs in ticks, so the visuals stay in step with the stretched rhythm. A full version that changes tempo changes its ticks per beat with it, still in whole ticks.
2. **Pitch.** The frequency is computed the way the program did it. The piano key number is *n* = MIDI − 20. The program's table gives round(36.8 × 2^((n − 6)/12)) Hz. The PC's timer then divides 1,193,180 Hz by the whole-number divisor ⌊1,193,180 / table⌋. For A4 that gives 441 → divisor 2705 → **441.1 Hz**.
3. **Sound.** A square wave from the browser's oscillator, with 2 ms ramps at each end to avoid clicks, at a fixed low level, and nothing else. Clicking the on-screen keyboard in this style plays the same square wave. The tune's voices pass through their own gain gate (`Pc81Speaker.muted`), because this style bypasses the synth's per-channel mutes: muting the track closes the gate, which silences notes already scheduled ahead, and the keyboard's notes go around the gate so they stay audible.
4. **Look.** The stage turns CGA blue in a red frame, the keyboard shrinks to the original 26 keys (B3–C6, MIDI 59–84), and notes outside it light an "off the edge" sign.

Where this differs from the 1981 program, and why, is in [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md#faithful-modes); the measurements are in [NOTES.md](NOTES.md).

## Drawing

Everything on the page is drawn in code: SVG, Canvas 2D and CSS. There are no image files.

- **Views** (`components/bopbox/views/`). Each runs its own `requestAnimationFrame` loop that asks the clock for the current beat; React re-renders only when you change a tune, a style or a setting.
  - *Sheet music* (`SheetView.tsx`): VexFlow engraves the notes, but every note is then placed at exactly *beat × 110 px*, and bar widths are chosen so each downbeat keeps that spacing. The score scrolls at one constant speed with no lurch at bar lines, and whatever note is under the playhead is the one you hear. During an intro the score waits three beats ahead of the playhead, then glides in so the first note lands on time. A long piece is drawn a stretch at a time, just ahead of the music.
  - *Falling notes* (`FallingView.tsx`): a Canvas where every track's notes rain down onto the keyboard in the track's colour.
  - *Numbers* (`AngkaView.tsx`): *not angka*, the numbered notation taught in Indonesian schools, as plain DOM text; a long piece is split into runs of bars that share a key and meter.
  - *Stage* (`StageView.tsx`): one button per musician, with its instrument icon and the note it is playing; pressing one mutes or unmutes that track.
  - *Live* (`live/LiveView.tsx`): performers drawn on a Canvas for every style, moving with the notes; see *The Live view* below.
- **Keyboard** (`Keyboard.tsx`): an SVG sized to each arrangement's range (`keyboardRange` in `timeline.ts`: whole octaves, at least three), lit per frame in each sounding track's colour. It plays a grand piano (or the square wave in PC Speaker ’81) when pressed.
- **Icons** (`icons.tsx`): `InstrumentIcon` draws one 24×24 stroke picture per `InstrumentFamily` (keys, bowed, brass, woodwind, drums, speaker and so on). Every `Patch` in `patches.ts` names its family, so the mixer, the stage and the Solo list pick the right picture without a table of their own. `StyleIcon` uses a family picture for styles best told by their lead instrument (Orchestra is a bowed string, Jazz a sax) and a picture of its own for the rest (House, Koplo, Lo-fi, Hip-hop, AI Remix, Original Score).
- **Colours.** Each style sets `--accent` and `--accent-2` on the root (`.app[data-style="…"]` in `BopBox.module.css`). The two are registered CSS properties (`@property` in `app/globals.css`), so the whole page, the shell's top bar included, glides from one style's colours to the next. The tunes keep their own colour from `songs.ts`; tracks get role colours from `patches.ts`.
- **Light and dark.** The centre stage follows the theme through a small set of stage colour tokens (`--stage-ink`, `--stage-well`, `--stage-accent`…). Bright role colours are darkened a little on the light stage so they read on white keys. PC Speaker ’81 stays CGA blue in both themes, as the 1981 screen did.
- **Motion.** The colour glides and other CSS transitions follow the collection's motion setting through `app/globals.css`. The scrolling score, the falling notes and the lit keys are the music's own timing and keep moving.

## The Live view

The fifth view puts performers on stage for every style, and every move they make comes from a note in the arrangement the engine is playing. Nothing loops on its own: if a track is silent, its player is still.

```mermaid
flowchart LR
    ARR[("Arrangement")] --> PERF["Performance in perform/cues.ts: lanes of hits in seconds, bars, sections"]
    PERF --> CUES["perform/: strike, splitKit, bowStrokes, planHand, fingerings, dancePlan, djPlan"]
    PERF --> CAST["perform/cast.ts: track to role"]
    CAST --> ROSTER["live/roster.ts: role to player"]
    LINEUP["live/lineup.ts: style to show"] --> SHOW["A show in live/shows/"]
    ROSTER --> SHOW
    CUES --> PLAYERS["Players in live/instruments/"]
    SHOW --> PLAYERS
    PLAYERS --> FIG["figure.ts: skeleton, IK, body parts"]
    FIG --> PAINT["paint.ts: fill, shade, rim light, ink"]
    CLOCK(("Engine clock")) --> VIEW["LiveView.tsx: one canvas, one frame loop"]
    VIEW --> SHOW
```

### From notes to motion

`Performance` (`lib/music/perform/cues.ts`) turns each track into a `Lane` of hits with their start and end in **seconds**, so a stick's bounce or a bow's turn takes the same time at any tempo while staying locked to the beat the engine reports. The primitives:

- **`strike(lane, t)`**: where a stick, mallet, hammer or hand is between two hits. It is on its target exactly at each onset, bounces up, travels towards the next target and drops onto it; the lift grows with the gap and the next note's loudness. Drums, timpani, mallets, piano fingers, kendang, guitar strums, the robot's taps and the DJ's pads all use it.
- **`splitKit`** shares a drum track between four limbs: kick to the right foot, hi-hat pedal to the left, time-keeping (hats, ride, cymbals) to the right hand, backbeat to the left, toms to whichever hand is free, and any stream faster than a tenth of a second alternated hand to hand.
- **`splitMallets`** and **`splitKeys`** share notes between two hands by register; **`planHand`** (`fingering.ts`) keeps a hand still while the notes fall under its five fingers and shifts it only when one doesn't, giving each note of a chord its own finger.
- **`bowStrokes`** bows a string part: a down-bow at each phrase, a change of direction at every note, a longer stroke for a longer note, the bow lifted between phrases. A section bows together.
- **`winds.ts`**: real trumpet valve combinations, trombone slide positions from the B-flat harmonic series, and how many tone holes a woodwind closes.
- **`plans.ts`**: `barMap` finds the intro, the drop (the first bar of the tune), the build before it, fills (bars with more drum hits than usual) and phrases of four bars. `djPlan` gives the DJ one move per bar (cue, filter, raise, faders, jog, knobs, pump, fade out); `dancePlan` builds the breaker's set the way a real round runs: toprock through the intro, a drop and a flare into the build, an air flare (at most once a tune) into a headspin on the drop itself, six-step or kick footwork through each phrase, a power move (windmill or flare, in turn) on its last two bars, and a chair freeze or a baby freeze (alternating) on the clap that ends it — a suicide drop instead, with its own kip-up recovery, when a fill ends the phrase. Later phrases open on the feet with a strut or a hype pump in turn.

### Players and shows

A **player** (`players.ts`) is a figure with an instrument, drawn in its own model space (pelvis at the origin, a standing adult about 113 units tall, `floor` where its feet are) and placed on a `Seat` (position, scale, which way it turns, a phase so a section doesn't move like one puppet, and `mirror` for a grand piano on the left of a stage).

- **The figure** (`figure.ts`) is a 2D skeleton with two-bone IK for arms and legs. `face` turns it from the audience towards one side: the shoulder and hip joints close up while the torso keeps its depth, features slide round the head, knees bend the way the body faces and foreshorten when they point at us. A player calls its parts in the order its instrument needs (a violin goes over the left forearm and under the chin; the bow goes under the right hand's fingers).
- **Painting** (`paint.ts`): every part is a filled path with a crescent of shade away from the key light, a thin rim of back light on the lit edge and an ink line tinted from the fill. `lens.ts` is a small pinhole camera for the scenes that need real perspective (the piano seen from above, the DJ's decks, the robot's desk).
- **Instruments** (`instruments/`): bowed strings, cello, harp, winds and brass (one `WindPlayer` for flute to tuba, suling and shakuhachi), percussion (drum kit, timpani, mallets, triangle and wood block), keyboards (a grand seen from the audience's left, the same player at a harpsichord with a painted lid, two manuals of black naturals and bone sharps and turned legs, a stage keyboard facing the audience, an organ), guitars and their cousins, singers, kendang and tambourine, and the solo oddities (accordion, koto, kalimba, music box, metronome).
- **Who plays a track** (`roster.ts`): `cast()` reads the program number and name (a plural name or a section sound seats two or three players; "pizzicato" means plucked), and `playerFor()` picks the player for the venue: seated in a concert hall, standing in a band, a grand in a jazz club.
- **Shows** (`shows/`): `Concert` (orchestra rows by role on three risers; a row too wide gives up players per section rather than shrinking everyone), `MusicRoom` (the Original Score of the two Notebook pieces: one harpsichordist in a panelled room of the 1720s by day, by candlelight at night), `BandStage` with `PopStage`, `JazzClub`, `DangdutStage`, `ReggaeStage` and `KeroncongStage`, `Recital` for Solo, `PianoCam` for solo piano, `DjBooth` (House and Koplo), `Cypher` (Hip-hop), `Pc5150` (PC Speaker ’81), `RobotLab` (AI Remix, with its wall screen: `remixStory.ts` reads the making-of from the arrangement, `remixScreen.ts` draws it; and the laptop's dancer, `laptopDancer.ts`) and `Rooftop` (Lo-fi). `lineup.ts` maps every style to its show; the Original Score goes to the music room when every track is a harpsichord.
- **Scenes** (`stage.ts`): a `Camera` fits the important part of a scene into whatever shape the view has (a wide laptop letterbox or a near-square phone) and shows more around it; a `BackdropCache` paints the room once per size and theme; `paintSky` covers what changes under it (the lo-fi sky darkening over the tune).

### The robot lab's wall screen

The AI Remix scene has a big screen on the wall that shows how the remix was made, while it plays. It is split in two:

- **`shows/remixStory.ts`** (no drawing): `buildRemixStory(perf)` reads everything the screen shows from the arrangement and the tune. That covers the tune's key, tempo, metre and range, the genre and its reason (`REMIX_GENRES`), the opening phrase as written and as the remix's lead plays it, the drum rows, the chord symbols (`Arrangement.chords`, which the Studio now exports), the tracks and a loudness envelope. It also times six chapters in whole bars: each is the fewest bars lasting 5.5 s; a short remix gets fewer bars a chapter so all six fit in its first three quarters, and one bar is the floor. `chapterAt(story, t)` gives the chapter at a moment, `drumBar` the pattern of the bar that is playing. The four candidate genres in step 2 are the real one plus three other remixes' genres; their bars are drawn lengths, not scores, and no number is shown for them.
- **`shows/remixScreen.ts`** draws a chapter in a 240 × 135 space, which `RobotLab` scales onto the wall. The smallest type is 12 units: 12 px at 1280 × 720, where the screen is about 245 px wide. After the six chapters the live view stays: the genre, a meter per track, the whole remix's waveform lit up to the playhead. With *Less motion* the reveals, the melody's glide and the typing are skipped and each step appears whole; anything that follows the music (the step light, meters, playhead) still moves.

The robot looks down at the keys for the first second of each chapter (typing its command) and up at the screen for the rest. At night the screen lights the room in its step's colour.

On the laptop's own screen `laptopDancer.ts` draws a quaver with eyes, in a 100 × 62 space mapped onto the lid. It hops from kick to kick, flicks on the snare and slides with the bass, doing more as `Performance.energy` rises. It rests when the music stops and only sways with *Less motion*. The laptop, the dancer and the hologram are painted before the robot's arms, and the robot reports both to the checker under a `laptop` hold, so a hand covered by a screen fails the rig.

### Rules every performer keeps

Prompt 13a made the drawing rules code, so they hold on every frame and not only on the frames someone looked at. Three shared pieces carry them, and a checker proves them.

```mermaid
flowchart LR
    LIMITS["limits.ts: joint ranges, fold and swing measures"] --> FIG["figure.ts: IK solved inside the limits, lap after torso, fret hands"]
    HOLDS["inspect.ts: HOLDS, how each instrument is held"] --> PLAYER["A player: held(), drew(), touch(), lips()"]
    FIG --> PLAYER
    PLAYER --> REC{{"inspect.ts recorder, installed only by the checker"}}
    LIMITS --> CHECK["tests/unit/bopbox-live-check.ts"]
    REC --> CHECK
    CHECK --> TEST["bopbox-live-rig.test.ts: zero violations per show"]
```

- **Joint limits** (`limits.ts`): elbows and knees fold one way, 0 to 150 degrees; a wrist turns the hand at most 80 degrees off the forearm; the head tilts 0.7 and nods between -0.6 and 1.1 radians; the spine squashes and stretches between 0.8 and 1.15. Shoulders and hips are judged only where a flat drawing can show them: an upper arm crossing the chest (at most 75 degrees from hanging) on a body facing us, a thigh swinging in or out facing us, forward (150) or back (45) side on. `figure.ts` solves every pose inside these numbers: `reach()` never folds a limb past its limit, the hand's direction is clamped to the wrist's range (`Skeleton.handDir`), a placed knee that ends up behind its leg is folded the right way, and a thigh or an upper arm out of range is swung back in.
- **Hands land where they play.** An `ArmPose` can place the palm (`reachWith: "palm"`) or the fingertips (`reachWith: "tips"`) on its target instead of the wrist. The solver pulls the wrist back along the hand, and when the hand can't point the asked way and still reach, it tries the other elbow bend and a hand turned a little either way inside the wrist's range, and keeps whichever lands the fingers closest.
- **One body.** Legs that hang are painted before the torso, whose hem covers the tops of the thighs. A seated thigh (`Figure.isLap`) runs towards the audience, so `legs()` holds it back and `torso()` paints it over the hem: the lap sits in front of the body and under whatever lies on it. Standing players' soles rest on `STANDING_FLOOR`; seated ones on their chair's floor.
- **Fretting hands** (`grip: "fret"` and `Figure.fingers()`): the palm and thumb are painted with the arm, behind a neck or a woodwind's body; the fingertips are painted after the instrument, curled over the front. Bowed strings, guitars and their cousins, and every wind use it.
- **Holds as data** (`HOLDS` in `inspect.ts`): each instrument lists which pieces go behind which, for example a bass or guitar in front of the torso with the fretting palm behind it and its fingertips and the plucking hand in front; a violin under the head with the bow and the bow arm in front; a wind's fingertips over its keys and its body under the head; a stage keyboard's case in front of the palms (its back faces the audience); a harp between the far arm and the near one; the seated thighs under a cello, a tuba or a kendang. Each player calls `held(fig, HOLDS.x)` every frame, marks its instrument and props with `drew(fig, "instrument" | "bow" | "sticks" | "mallets")`, and reports where each hand (or the lips) should be with `fig.touch()` and `fig.lips()`.
- **The checker** (`tests/unit/bopbox-live-check.ts`, run by `tests/unit/bopbox-live-rig.test.ts`) draws every show through a whole tune in Node on a stub canvas, a frame every sixth of a beat, and reports any frame with a joint outside its limit, a torso, pelvis, head or arm that moved between the parts of one body, a hand more than its tolerance (3 model units, 4 on a wind's keys) off its contact, a broken order rule, or a sole below the floor. Far limb, body, near limb is the body rule: facing us both hanging legs go behind the torso; side on the near one may come in front of the hip. `LIVE_REPORT=1` prints the table; `LIVE_ALL=1` also sweeps every tune in every style and every solo instrument (about fifteen minutes).

The scenes without a `Figure` are outside these rules: the solo piano seen from above draws its own arms and hands on the keys, the PC Speaker ’81 scene has hands on the keyboard only, and the robot is a robot.

### Light, dark and motion

Each show has a light (matinee) and a dark (evening) design, chosen from `data-theme` every frame, so switching appearance is live. `frame.reduced` (the collection's motion setting) stops lasers and beams sweeping, keeps lamps from flashing on the kick and slows rain and dust; the performers still play.

### Clicks and keys

`LiveView.tsx` asks the show for each performer's box after a resize and lays an invisible button over each part (a section's players share one), with "Mute …" or "Unmute …" as its label. The buttons call the same `toggleMute` as the Band list and the Stage, so all three agree, and a keyboard user can Tab to any performer.

### Without a graphics card

Some browsers paint canvases on the processor (SwiftShader, llvmpipe, a remote desktop). There, the shading and rim passes would halve a big orchestra's frame rate, so `LiveView` detects a software renderer once from the WebGL renderer name and draws flat fills and ink only (`frame.software`). On a real GPU nothing is ever lowered. The canvas carries the level it chose in `data-detail` (`full` or `light`). Measurements are in [NOTES.md](NOTES.md).

### Adding a performer

1. If the instrument needs its own motion, add it to `lib/music/perform/` and test it in `tests/unit/bopbox-perform.test.ts`.
2. Write a `Player` in `components/bopbox/live/instruments/`: build a `Pose` from the cues each frame, set it on a `Figure`, and draw the parts and the instrument in the order its hold says (add one to `HOLDS` if no existing one fits). Place hands with `reachWith: "tips"` or `"palm"` on the spot they play, call `held()`, `drew(fig, "instrument")` and `fig.touch()` for every hand on the instrument, and give the player a `box` for its click target and the right `floor` (`STANDING_FLOOR` for a standing player).
3. Add a case to `SHOW_CASES` in `tests/unit/bopbox-live-rig.test.ts` that seats the new player, and run it until it reports zero.
4. Teach `cast()` the track's role if it is new, and `playerFor()` which player draws it; give the role a place in the show that seats it (`PLACES` in `concert.ts`, `slot()` in a band venue) and a width in `widthOf()`.

## Sound

- **Engine.** `BopEngine` creates one `AudioContext`, loads the SpessaSynth worklet from `public/spessasynth/`, downloads the sound bank with a progress bar and starts a `Sequencer`. Each arrangement is written to MIDI and handed to the sequencer. Mutes use the synth's per-channel mute, the speed control sets the sequencer's playback rate, and a limiter sits before the output. The Lo-fi style adds a few seconds of generated vinyl crackle on a loop.
- **The collection's volume.** Bop Box's synthesiser needs its own audio context, so instead of the kit's shared effects bus it hangs `followMasterVolume()` (`lib/kit/sound.ts`) at the very end of its chain, after the limiter. The top bar's sound switch and the volume slider in the shared Settings therefore act on Bop Box live.
- **One clock.** The visuals never keep their own time. The audio clock (`AudioContext.currentTime`) only moves once per audio block, which makes scrolling stutter. The engine asks `getOutputTimestamp()` which sample is leaving the speakers right now and extrapolates from it with `performance.now()`. The visuals are then smooth (measured within 2 ms of a perfect line) and in step with what you actually hear, output latency included. Browsers without an output timestamp get a `performance.now()` clock that is nudged gently toward the audio clock.
- **PC speaker.** `Pc81Speaker` schedules one oscillator per note on the same context, after the same limiter and volume, and follows the speed and loop controls. It does not follow the Band's mute (see *Known limits*).
- **Downloads.** *MIDI* writes the arrangement directly. *WAV* renders it offline with a second SpessaSynth instance on an `OfflineAudioContext`, faster than real time (PC Speaker ’81 renders its square waves the same way).

### The sound bank

MuseScore General is 38 MB. `scripts/build-soundfont.mts` builds `public/soundfont/bopbox.sf3` (about 17.4 MB since prompt 13 added the harpsichord, the new remixes' sounds and Reggae's organ and kit):

- It lists every instrument any arrangement uses (1981 and full versions, including the section sounds of the Original Score: first and second violins, violas, cellos, basses and their pizzicato) and keeps only those presets (80 of 309). Run it again whenever an arrangement starts using a new instrument; `render-check.mts` names any preset that is missing.
- It drops the piano's loud (FF) sample layer, so the mezzo-forte samples cover all velocities.
- It keeps only the left channel of the stereo piano samples and centres it.

```text
npm run build:soundfont -- path/to/MuseScore_General.sf3
```

## Kit integration

### The manifest and the Hall

`lib/music/manifest.ts` exports `musicManifest`, the only thing the Hall, the shell and the Keyring read about the game: id `music`, title, route `/music`, the "inspired by" line (Music, MUSIC.BAS, IBM, 1981), palette and accent, a two-note emblem as SVG path data, three stats, the fourteen styles as mode chips, the fifteen tunes as the Orbit hall's moons, five trivia lines and nine achievements. `lib/catalog.ts` lists it first in the Hall. The Hall's card animation is `components/previews/MusicPreview.tsx` (chosen by `components/previews/ProgramPreview.tsx`): a short motif of our own, not from MUSIC.BAS, scrolls across a staff and lights its key on a small keyboard below.

### The shell

`BopBox` wraps the studio in `GameShell` (`components/kit/GameShell.tsx`), which draws the top bar (Back to the Hall, the title and inspired-by line, Play / Story, Keyring, sound, appearance), the Story tab at `/music#story` with the six chapters, and the How to play, Settings and Shortcuts sheets. Bop Box passes:

- `dataset={{ style }}`, so its style colours the shell's root and top bar too;
- `shortcuts`, the studio's rows for the `?` sheet;
- `escHint="back to the Hall"`, for the first-visit hint.

Bop Box never reports a round with `usePlayScreen`, so the shell treats it as a game menu for the whole visit: there is no Pause button and no pause menu, and Esc goes back to the Hall (`docs/NAVIGATION.md`). One consequence: the How to play and Settings sheets open only from a pause menu, so in Bop Box the manual is read in the Story tab and the volume and motion settings live on the Keyring page.

**Keys.** The studio's `keydown` listener ignores presses with Ctrl, Alt or Meta and presses in text fields (`hasModifier`, `isTypingTarget` in `lib/kit/keys.ts`), and calls `preventDefault()` on every key it uses. The shell acts on its own keys only when nobody has claimed them (`whenUnclaimed`), so K picks Scales here instead of opening the Keyring, while `?` and Esc still reach the shell.

**Accessibility.** Every key has a visible control: tunes, style cards, the length switch, the view tabs, the Band chips and the transport are real buttons (the speed and the Solo instrument are native selects, the position bar a slider that takes the arrow keys and Home), with focus rings for keyboard users only. The piano plays when clicked or tapped, and the stage's players are buttons too.

### Achievements and stats

- **Declared** in the manifest: nine keycaps (five common, three rare, one legendary, none secret).
- **Decided** in `lib/music/badges.ts`. `listened(record, songId, styleId)` adds the tune and style to the lists and returns First Note, plus Beep Beep for PC Speaker ’81, Whole Jukebox once the twelve tunes it was earned on (`JUKEBOX_TUNES`, A to L, as its hint says) are in the list, Not Actually Bach once the three GW-BASIC tunes (`GW_BASIC_TUNES`: M, N, P) are, and Style Hopper once all fourteen styles are. `heardToTheEnd(record, songId)` adds a full piece and returns The Long Version, plus Concert Hall once every tune with a full version (`FULL_PIECES`, fourteen since prompt 13) has been heard to the end. The end alone is not enough: `lib/music/coverage.ts` keeps, per piece and length, the set of song beats the playhead walked over while playing (`walked`, fed by the studio's 120 ms poll; a seek, an arrow-key bar jump, a loop wrap or a style change moves the playhead farther than `playbackStep` allows and marks nothing), and `onEnded` calls `heardToTheEnd` only when `heardThrough` finds at least 90% of the beats marked. Coverage is in musical time (song beats), so speed does not matter, and it is a set, so replaying a stretch adds nothing. The other keycaps (First Note, Whole Jukebox, Style Hopper, Beep Beep, Band Leader, Take It Home) come from pressing play, picking styles, muting or downloading, not from position, so seeking cannot earn them.
- **Wired** in `BopBox.tsx`. A listen is recorded whenever the music is playing and the tune or the played style changes, so switching style mid-song counts. A full piece counts as heard when the engine's `onEnded` fires with loop off. `earn()` saves the updated lists to `bopStore` and passes the returned ids to `unlock()` in `lib/kit/achievements.ts`. Band Leader is unlocked in `toggleMute` when a muted track is brought back; Take It Home when the MIDI button is used.
- **Stored** by the Keyring (`/keyring`), the single source of truth for unlocks. `unlock()` writes to the Keyring store, does nothing for an id already unlocked, and announces new ones through the `anykey:unlock` window event, which the keycap toasts (`components/kit/KeyringToasts.tsx`, mounted in `app/layout.tsx`) listen for.
- **Stats.** Each time an arrangement plays to its end, `recordPlay(musicManifest.id, {})` (`lib/kit/stats.ts`) counts a play and the date. There is no win and no score. Nothing on screen shows these counts yet.

### The save

`lib/music/prefs.ts` creates `bopStore` with the kit's `createStore` (`lib/kit/save.ts`):

| | |
|---|---|
| Key | `anykey.music.save`, holding `{ version, data }` |
| Version | 2 |
| Data | `version` (the length switch, `"short"` or `"full"`), `tunesPlayed`, `stylesTried`, `fullHeard` |
| Legacy | `anykey.bopbox.v1` (from `LEGACY_SAVES` in `lib/kit/legacy.ts`), counted as version 1 |
| Normalise | Fills missing lists with empty ones and coerces the length to `"short"` unless it is `"full"` |

On the first load with nothing under the new key, the store reads the legacy key once, normalises it (version 1 only knew the length switch, so the lists start empty) and writes the new key. The old key is never written or deleted by the migration, so going back to an older build still finds it; `lib/kit/legacy.ts` marks the table for removal in the first release after the retrofit. "Forget my Bop Box data" on the Keyring removes both keys. `useBopPrefs()` reads the store with `useSyncExternalStore` and renders the defaults on the server. Another tab's save reloads the store through the `storage` event. The tune, style, view, speed, loop and mutes are not saved: every visit opens on the Blue Danube in the Orchestra style.

## Tests

| Command | What it proves |
|---|---|
| `npx tsx scripts/check-songs.ts` | Every tune, 1981 and full, parses: the parser throws on any bar that doesn't add up, a chord chart that doesn't cover the melody, a form naming a missing section, or a pickup that can't complete its bar. Prints each version's meters, bars, beats, range, chord count, keys, sections and length in seconds |
| `npx tsx scripts/check-arrangements.mts` | Every style on both versions builds with valid notes (pitch 0–127, positive length, inside the arrangement), the bars tile the arrangement, the tempo map starts at zero, and `toSongBeat(fromSongBeat(x)) = x` everywhere in the tune. For each composer's score: its printed bars fill every section of the form exactly, at least 90 % of the lead sheet's notes start in some part at the same moment, and the 1981 excerpt is found inside the piece with at least 8 of its first 12 notes matching |
| `npx tsx scripts/check-1981.mts` | The 1981 arrangements have not changed: 465 fingerprints (every style plus Solo on each of its 18 instruments, for each of the fifteen tunes) match `scripts/bopbox-1981.fingerprints.json`. How an instrument is pictured (`family`) is left out of the hash, so a new icon can't fail it. `--write` stores new fingerprints after a deliberate change |
| `npx tsx scripts/render-check.mts 8` | Renders the first 8 seconds of every style but PC Speaker ’81, on both versions, offline with the real sound bank, and flags silence (peak below 0.02), clipping (peak above 0.99) or missing presets |
| `npm run check:music` | The first three, in order |
| `npm run check:audio` | The render check, 8 seconds per arrangement |
| `npm test` | Unit tests. `tests/unit/bopbox-coverage.test.ts` checks the heard-through rule (seek to the end earns nothing, playing through does, replays do not double-count); `tests/unit/migration.test.ts` loads a version-1 save from `anykey.bopbox.v1` and expects the length switch kept and the lists empty; `tests/unit/manifest.test.ts` checks Bop Box has six to nine achievements with unique ids and known tiers; `tests/unit/bopbox-play.test.ts` checks GW-BASIC's `PLAY` against hand-worked strings; `tests/unit/bopbox-tunes.test.ts` checks the three new tunes, their letters, lengths and scores, and the keycaps; `tests/unit/bopbox-perform.test.ts` checks the Live view's motion: strikes land on their notes, the kit's limbs, bowing, hand plans, trumpet valves and trombone positions, casting, the drop, the breaker's freezes and the DJ's moves; `tests/unit/bopbox-remix-screen.test.ts` checks, for every tune and length, that the robot's wall screen reads the right genre, tempo, metre, key, tracks, chords and drum rows from the arrangement and that its six chapters fit the remix; `tests/unit/bopbox-live-rig.test.ts` draws every Live show (and every solo instrument) through a whole tune and expects zero joint, body, order, contact and floor violations (see *Rules every performer keeps*) |
| `npx playwright test --config playwright.bopbox.config.ts` | The Live view in a browser (port 3222, after `npx next build`; or set `BOPBOX_E2E_URL` to test a running server): performers are drawn and mute their part, V reaches the view and the show follows the style, Esc still goes back to the Hall, and no panel scrolls sideways with the busiest band (William Tell's Original Score at 1280×720, a style card hovered). `bopbox-tunes.spec.ts`: M, N, P pick the new tunes, the Minuet's Original Score seats one harpsichordist, and screenshots of each new tune in the Original Score, PC Speaker ’81 and a band style, and the harpsichordist, light and dark, land in `test-results/bopbox/shots` |
| `npm run e2e` | Browser tests after a production build. `keyring.spec.ts`: pressing 9 and Play unlocks First Note and Beep Beep with their toasts. `navigation.spec.ts`: K picks a tune and stays on `/music`, `?` opens the shortcuts. `first-visit.spec.ts`: the hint says Esc goes back to the Hall. `story.spec.ts`: every Story chapter renders and every Mermaid diagram draws |

The latest results and what they measured are in [NOTES.md](NOTES.md).

## Known limits

- The Live view's performers move the way their part is played, but they are not a fingering chart: woodwind fingers close more holes for lower notes rather than following each instrument's real fingering, and guitar chords show the fret of their lowest note.
- On a stage keyboard the player faces the audience, so low notes are on our right, as they would be.
- PC Speaker ’81's performer is the machine; its screen shows the keyboard and the marker, not the 1981 menu text.

- Kendang and suling are General MIDI approximations (see *The styles*).
- The sheet music shows the tune and its chords, not every part of the arrangement, even in the Original Score.
- A full version is a lead sheet: one melody line and its chords, which every style except the Original Score arranges. The Original Score plays every part for Gounod, Sousa and Mozart and both hands of the two Notebook pieces; for William Tell it has Rossini's parts only for the call and the first galop and our setting after that; the Blue Danube is our setting after Strauss's scoring.
- The score reader is not a musician: a handful of bars where two players share a staff may still have a note a little early or late. The checks above keep this to under 2 % of the tune's notes.
- A few transitional bars in the Blue Danube's coda are hard to read in the only public-domain full score we could use (a scan); they follow our best reading of the page.
- The Mexican Hat Dance as danced in Jalisco is a longer medley of *sones*. We play the strains that are well documented, not the whole folk medley.
- The first visit downloads about 17 MB of instruments; later visits use the browser cache.
- Arrangements are rule-based. They can sound mechanical in places, and each style is a starting point to refine by ear.
- PC Speaker ’81 plays our transcription, not IBM's note data, and does not model the original's exception for one-tick rests; see [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md#faithful-modes).
- In PC Speaker ’81, muting the one "PC speaker" track in the Band greys it out and unlights the keys, but the square wave keeps sounding: `BopEngine.setMuted` only reaches the SoundFont synth's channels.
- Hip-hop and the Original Score have no accent colours of their own in `BopBox.module.css`, so the page keeps the default gold when they are picked.
- "Less motion" stops the CSS transitions but not the scrolling score or the falling notes.
- The How to play and Settings sheets can't be opened from the studio, because they live in the pause menu and Bop Box has none.
