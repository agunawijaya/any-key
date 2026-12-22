# Bop Box: notes

The lab book: facts about MUSIC.BAS checked against its source, the quirks we found, the numbers we measured, and the checks that hold Bop Box to them. The longer explanations live in [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md) and [ARCHITECTURE.md](ARCHITECTURE.md).

How each fact was checked:

- **Read**: read in the version 1.10 listing, which lives outside the repo and is never copied into it. Numbers in brackets are its BASIC line numbers.
- **Counted**: counted by a throwaway script that parses the listing's `DATA` lines and prints only totals. It is not in the repo, because it reads IBM's data.
- **Calculated**: worked out from the listing's formula and the timer's divisor rule.
- **Inspected**: taken from the inspection of the ROM BASIC image and `BASICA.COM` 1.10 described in [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md); not repeated for this page.

## Verified facts about the original

1. The listing is version 1.10, copyright 1981 and 1982 (940–960). The tune data keeps its own header from version 1.00, 1981 (3000–3020). *Read.*
2. There are two entry points. Run from the top, the program sets its SAMPLES flag to "NO" (980) and jumps over line 1000 (990); IBM's SAMPLES menu chains in at line 1000, which sets it to "YES". *Read.*
3. On exit (1850–1860) the flag sends the program back to SAMPLES at that program's line 1000, or resets the colours, clears the screen and ends. Nothing restores 80 columns or the function-key line. *Read.*
4. The title screen first throws away any waiting keys (1100), then accepts only Space to go on or Esc to leave; every other key is ignored (1110–1140). *Read.*
5. `PLAY "mf"` is wrapped in an error trap and the trap is switched off straight after (1141–1149), so the program runs under Disk BASIC, where `PLAY` does not exist. *Read*; the error number comes from the IBM BASIC 1.10 manual.
6. `DEFINT A-Z` (1150) runs before `DIM M(88),O(70)` (1360), so the pitch table and the column map are integer arrays. *Read.*
7. The pitch table holds 36.8 × 2^((k − 6)/12) for keys 7 to 88 (1370) and 32767 for keys 0 to 6 (1380). *Read.*
8. With the timer's truncating divisor, A4 sounds at 441.10 Hz, 4.3 cents sharp. Over the keys the tunes use (30–66) the error runs from +0.21 cents (G3) to +7.86 cents (A3), with a mean of +4.58 cents; the A3–A4 octave is 1196.5 cents wide. *Calculated*; the truncation itself is *inspected*.
9. A rest is played as 32767 Hz, which gives a divisor of 36 and a tone of about 33.1 kHz. *Calculated.*
10. The keyboard is drawn from B3 to C6: 16 white keys over columns 5–36 (1210–1230) and 10 black keys, the loop skipping gaps 2, 6 and 9 and testing a gap 13 it never reaches (1240–1270). *Read.*
11. The column map covers keys 39 to 70 (1390–1470), but markers are only drawn for keys 39 to 64 (1560, 1600). Key 69's column breaks the octave pattern and key 70's column (42) is off the 40-column screen. *Read.*
12. Whether a key is white or black is decided by reading the character on screen at row 5 of its column (1570, 1610). *Read.*
13. The keyboard is polled once per note (1500). Esc ends the tune (1510); any other key only clears BASIC's half-typed function-key text (1520). *Read.*
14. A silent tick follows every event except a rest of exactly one tick (1590–1595). *Read.*
15. There are 22 one-tick rests, all in La Cucaracha. *Counted.*
16. The menu accepts each letter in upper or lower case, moves the `DATA` pointer to the tune with `RESTORE` (1680–1761) and asks again for any other key (1769). *Read.*
17. The −2 marker before each title is read and thrown away (1780). The title is centred on row 23 from its length (1800–1805) and erased afterwards with 39 spaces (1820). *Read.*
18. The tunes are stored in the order BUG, BLUE, HUMOR, POP, FORTY, DANDY, MARCH, STARS, HAT, SCALES, SAKURA (3200–4550), not in menu order. *Read.*
19. The eleven tunes hold 868 key-and-duration pairs: 683 notes and 185 rests, on keys 30 to 66, with durations from 1 to 24 ticks. *Counted.*
20. The one-tick gap stretches each tune by a factor from 1.12 (SAKURA) to 1.70 (SCALES). The per-tune figures are in the table in [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md). *Counted.*
21. The longest event is a 24-tick note in HUMOR, so Esc can wait 25 ticks, about 1.37 s, before it is noticed. *Counted.*
22. Six tunes play notes outside the drawn keyboard: MARCH (D3, A3), BUG (D3, G3, A3), FORTY (C♯6), HAT (D6), BLUE (D6) and SCALES (A♯3, C♯6). *Counted.*
23. Line 1840's `END` can never run: line 1830 always jumps back to the prompt and nothing jumps to 1840. *Read.*

## Quirks and bugs

| Quirk | Why | In Bop Box |
|---|---|---|
| Every note is slightly sharp; A4 is 441.10 Hz | A rounded anchor (36.8 Hz) and rounding to whole hertz (1370), then a truncated timer divisor | Kept in PC Speaker ’81 only |
| Every note is detached, and tunes stretch by 12–70 % | A silent tick after each event (1595) | Kept in PC Speaker ’81 only |
| A one-tick rest gets no gap ("staccato") | The test on line 1590 | Not modelled. No 1981 excerpt in Bop Box has a one-tick rest, so nothing changes |
| Notes off the drawn keyboard sound with no marker | Markers only for keys 39–64 (1560, 1600) | PC Speaker ’81 shows an "off the edge" sign instead. Our transcriptions reach off the edge in three tunes, not six |
| SCALES begins and ends one semitone beyond each edge of the keyboard | Its data runs from A♯3 to C♯6 | Not kept: our Scales runs from B3 to C6 |
| The marker shows during the gap before its note | Drawn before the `SOUND` (1570–1580) | Not kept: a key lights while its note sounds |
| Esc waits for the current note, up to about 1.4 s | One poll per note (1500) | Not kept: Space pauses at once |
| Dead code: a gap-13 test the loop never reaches, map entries for keys 65–70, an `END` that never runs | Lines 1250, 1470, 1840 | Invisible; nothing to keep |
| The SCALES title is padded to 32 characters, so its red bar is wide | Its title string | Not kept |
| Run on its own, it leaves 40 columns and no function-key line | Line 1860 resets only the colours | Not applicable in a browser |
| "STACCATTO", "Weasle", "J.S.Strauss", "Dvorak" | A comment (1590) and three titles | Correct spellings on screen; the history is told in [ABOUT.md](ABOUT.md) |

## Simulations

### PC Speaker ’81 against the 1981 program

The 1981 figures are *counted* from the listing (time as played: written ticks plus the gaps, at 18.2 ticks a second). The Bop Box figures are for the PC Speaker ’81 arrangement of each 1981 excerpt; `npm run check:music` prints them on its `pc81:` lines as tracks, notes, seconds and a tempo (ticks per beat = 1092 ÷ that tempo).

| Tune | 1981: notes | 1981: range | 1981: time | Bop Box: notes | Bop Box: range | Bop Box: ticks per beat | Bop Box: time | Difference |
|---|---|---|---|---|---|---|---|---|
| Funeral March (A) | 72 | D3–E5 | 20.7 s | 76 | D3–E5 | 6 | 22.4 s | +8 % |
| Stars and Stripes (B) | 73 | D4–G5 | 25.5 s | 72 | D4–G5 | 6 | 26.8 s | +5 % |
| Symphony No. 40 (C) | 80 | F♯4–C♯6 | 21.1 s | 71 | F♯4–C6 | 4 | 18.6 s | −12 % |
| Mexican Hat Dance (D) | 65 | A4–D6 | 14.3 s | 65 | A4–D6 | 4 | 14.8 s | +3 % |
| Humoresque (E) | 48 | G4–A5 | 14.1 s | 50 | G4–A5 | 4 | 9.9 s | −30 % |
| La Cucaracha (F) | 40 | D3–E5 | 9.7 s | 36 | D4–E5 | 4 | 9.6 s | −1 % |
| Pop! Goes the Weasel (G) | 56 | D4–A5 | 14.7 s | 56 | D4–A5 | 4 | 13.6 s | −7 % |
| Yankee Doodle (H) | 55 | D4–D♯5 | 13.8 s | 55 | B3–C5 | 6 | 13.7 s | −1 % |
| Sakura (I) | 36 | B3–C5 | 19.8 s | 50 | B3–C5 | 8 | 27.4 s | +38 % |
| The Blue Danube (J) | 102 | C♯4–D6 | 40.5 s | 71 | C♯4–D6 | 4 | 25.9 s | −36 % |
| Scales (K) | 56 | A♯3–C♯6 | 7.6 s | 57 | B3–C6 | 2 | 6.9 s | −9 % |

Seven tunes are within 10 %. The four outliers come from the transcription, not the model: Humoresque's swung beat takes six ticks in 1981 and four in ours, and our Blue Danube, Sakura and Mozart excerpts hold a different number of notes. Pitch matches exactly: the model's `pc81Frequency(69)` gives 441.102 Hz for A4 and 262.007 Hz for C4, the values in the table in [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md).

### `npm run check:music`, 7 October 2026

**`check-songs.ts`** parsed all 22 versions. The full versions at their scores' own tempos:

| Tune | Bars | Sections | Keys | Length |
|---|---|---|---|---|
| Funeral March | 212 | 13 | 2 | 316 s |
| Stars and Stripes | 212 | 10 | 2 | 219 s |
| Symphony No. 40 | 299 | 3 | 1 | 332 s |
| Mexican Hat Dance | 57 | 8 | 2 | 59 s |
| Humoresque | 64 | 7 | 2 | 109 s |
| La Cucaracha | 42 | 6 | 1 | 78 s |
| Pop! Goes the Weasel | 53 | 7 | 1 | 66 s |
| Yankee Doodle | 52 | 7 | 1 | 55 s |
| Sakura | 31 | 3 | 1 | 107 s |
| The Blue Danube | 692 | 38 | 5 | 821 s |
| Scales | 40 | 13 | 12 | 86 s |

**`check-arrangements.mts`** built every style on all 22 versions (264 arrangements) and ended "all arrangements OK". For the three composers' scores:

| Score | Parts | Tune notes heard in the parts | 1981 excerpt notes heard | Excerpt found at | Notes matched |
|---|---|---|---|---|---|
| Mozart (forty) | 11 | 99.3 % | 98.6 % | full beat 3, same key | 12 of 12 |
| Gounod (march) | 16 | 99.6 % | 93.4 % | full beat 65.5, same key | 8 of 12 |
| Sousa (stars) | 26 | 98.5 % | 95.8 % | full beat 270; the 1981 excerpt is a semitone below Sousa's key and one of its beats is two of his | 12 of 12 |

**`check-1981.mts` failed at first**, with exit code 1, reporting all 297 stored 1981 arrangements as changed. The cause was the retrofit, not the music. Each fingerprint hashed the arrangement's JSON, patches included, and the retrofit replaced every patch's emoji `icon` with an `InstrumentFamily` for the SVG icons. Recomputing the fingerprints with each patch's old icon put back in place of its family (a throwaway script outside the repo, reading the patch table as committed) matched all 297 stored fingerprints, so the 1981 arrangements are note-for-note unchanged.

The check now leaves the patch's picture (`family`) out of the hash, and the fingerprints were stored again. Since every style is fingerprinted, Hip-hop and the Original Score joined the list: 319 fingerprints, and the check ends:

```text
all 319 1981 arrangements unchanged
```

### `npm run check:audio`, 7 October 2026

`render-check.mts 8` rendered the first 8 seconds of 242 arrangements (11 tunes, 11 styles, both lengths; PC Speaker ’81 is not rendered) with the real sound bank, and ended "all renders OK" with no missing presets. It took about 50 seconds.

| | Lowest | Highest |
|---|---|---|
| Peak | 0.08 (Funeral March, 1981, Original Score) | 0.70 (Stars and Stripes, full, Original Score) |
| RMS | −39.2 dB (Funeral March, 1981, Original Score) | −18.3 dB (Stars and Stripes, full, Original Score) |

Every render sits between the silence threshold (peak 0.02) and the clipping threshold (peak 0.99).

## The Live view

### Facts the performers rely on

1. **The 1981 screen** that PC Speaker ’81's computer shows is drawn from the layout read in the listing (see [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md)): the red frame on rows 4 and 13 from column 4 to 37, sixteen white keys two columns wide from column 5, black keys a cell and a half wide on the seams, the marker on row 11 (black on grey) for a white key and on row 7 (white on black) for a black key, the title white on red on row 23. The marker stays on its key through the one-tick gap after each note, as the program's did. *Read.* The title shown is our own tune title, not the 1981 one.
2. **The 1981 PC's keyboard had no indicator lights**: the 83-key keyboard of the first PC showed no Caps Lock or Num Lock lamps (they came with the 1984 PC AT keyboard). So the brief's "keyboard lights" became the screen's marker and a cut-away of the speaker cone instead. *Hardware reference.*
3. **Trumpet valves** follow the standard chart for a B-flat trumpet (open, 2, 1, 1-2, 2-3, 1-3, 1-2-3 down each harmonic); the trombone's seven slide positions count down a semitone at a time from the nearest harmonic of B-flat (34, 46, 53, 58, 62, 65, 68, 70…). Low E2 is in seventh position, F3 in first, E3 in second. *Calculated*, checked in the unit test.
4. **Orchestra seating**: first violins on the audience's left, violas and cellos towards the right, basses behind the cellos, winds in the middle behind the strings, horns, brass and timpani at the back, harp on the left. The timpani's largest kettle is on the player's left. *Common practice.*
5. **The harp's strings**: every C red and every F dark, as concert harps are marked; bass strings by the column, treble by the player's shoulder. *Common practice.*
6. **The kendang's "dhut"**: struck on the big head with the palm, the heel of the hand pressing into the skin to bend the pitch down; the arrangement bends every dhut the same way (`sagDrum` in `styles.ts`), so the hand stays on the head for as long as the bend lasts. The ketipung's open "tung" bounces off; the damped "tak" stays on the skin. *Common practice.*
7. **A koto** has thirteen strings over movable bridges, plucked near the right end by the right hand; **a kalimba**'s lowest tine is in the middle, each step up alternating sides; **a steel pan**'s notes go round in a circle of fifths, octaves inside. *Common practice.*

### Frame rates

Measured on the lab page at the size the view has in the studio at 1920×1080 (912×452), 3 s per scene, with the clock running.

| Scene | RTX 4060 (GPU) | Without a GPU (SwiftShader), full detail | Without a GPU, as shipped (`data-detail="light"`) |
|---|---|---|---|
| Original Score, Sousa (14 tracks, about 25 players) | 60 | 26–29 | 59–60 |
| Original Score, Mozart | 60 | 21–24 | 57–59 |
| Pop | 60 | 58 | 58+ |
| Dangdut | 60 | 46–56 | 60 |
| Solo piano, Lo-fi, House | 60 | 60 | 60 |

The shading and rim passes (a clip per painted part) are what a software renderer pays for; dropping them on software only brings every scene to about 60 frames a second. On a GPU nothing is lowered.

### How the scenes were judged

Every scene was drawn in the lab at the studio's size in both themes and critiqued round by round before it reached the studio. Stage one (the hero frames, approved by the owner on 10 October 2026) settled the look: the solo piano seen from above with the lid off (the only angle where both hands and the right keys show), seated players turned in towards a conductor, the violin's bow below the chin, a freeze with the head near the floor rather than floating, a DJ framed by the LED wall, a robot close enough to read, the rooftop's awning above the sitter's head. Stage two filled every band and found the rest: back rows hidden behind front rows (higher risers, staggered and wider back lines), a front row too wide in the big orchestras (sections give up players), flutists' and trumpeters' arms across their faces (they turn towards their instrument), a ukulele-sized guitar, a saxophone hidden by the forearms (instruments are now drawn over the arms and under the hands), three identical "Mute" buttons for one section (one per part now), and an E2 that had crept into the trombone's harmonic series.

## Three tunes from GW-BASIC programs (prompt 13, 20 December 2026)

### Where the three tunes were read from

| Tune | Lead sheet | Original Score | Licence |
|---|---|---|---|
| William Tell (M) | Rossini's finale, bars 226–478 of the overture, read bar by bar from Max Wilkinson's typeset full score (IMSLP #22579) and Gustav Blasser's piano reduction (Universal Edition, about 1903, IMSLP #21254), checked against `WMTELL.BAS` where it follows the score | Every part of bars 226–259 (the call and the galop's first statement, 18 printed parts at concert pitch) from Wilkinson's score; our setting for bars 260–478 | Wilkinson CC BY 3.0, credited; Blasser public domain |
| Minuet in G (N) | The Bach-Gesellschaft text as typeset by the Mutopia Project (LilyPond and MIDI, read for pitches) | Both hands, with the mordents as three quick notes and the grace note before bar 8 as a short appoggiatura | Public domain |
| Musette in D (P) | The same, Mutopia's Bach-Gesellschaft edition | Both hands as printed | Public domain |

The programs were used only to choose the stretches and to check notes: `MENUET.BAS`'s eight bars (1–6, 15–16) are the Minuet's 1981 length, and `WMTELL.BAS` confirmed the finale's tune wherever it follows the score. Orchestral transpositions: trumpets in E up a major third, horns in E down a minor sixth, horns in G down a fourth, clarinets in A down a minor third, cor anglais down a fifth, piccolo up an octave, basses down an octave.

### `npm run check:music` for the three tunes, 20 December 2026

`check-songs.ts` parsed all 30 versions:

| Tune | Version | Bars | Beats | Range | Length |
|---|---|---|---|---|---|
| William Tell | 1981 | 34 | 68 | B3–E5 | 26.8 s |
| William Tell | full | 252 (14 sections, the coda twice) | 504 | E3–B6 | 198.9 s |
| Minuet in G | 1981 | 8 | 24 | F♯4–G5 | 12.0 s |
| Minuet in G | full | 64 | 192 | D4–B5 | 96.3 s |
| Musette in D | 1981 | 8 | 16 | D4–A5 | 9.6 s |
| Musette in D | full | 48 | 96 | A3–A5 | 57.8 s |

`check-arrangements.mts` built all fourteen styles on all 30 versions and ended "all arrangements OK". The Original Score:

| Score | Parts | Tune notes heard in the parts | 1981 notes heard | Excerpt found at |
|---|---|---|---|---|
| William Tell | 18 printed parts on 14 tracks, then our setting | 100.0 % | 100.0 % | full beat 0, 12 of 12 |
| Minuet in G | 2 (the hands) | 99.2 % | 100.0 % | bars 1–6 and 15–16, stated in `scores.ts` |
| Musette in D | 2 | 98.2 % | 100.0 % | full beat 0, 12 of 12 |

`check-1981.mts` reported "all 372 1981 arrangements unchanged" before the new tunes were added to the store; with them it holds 465 fingerprints (31 per tune).

### The sound bank and `npm run check:audio`

The sound bank was rebuilt from MuseScore General with `scripts/build-soundfont.mts`: 80 presets of 309, 17.4 MB (16.8 MB before). Six presets were added: the harpsichord, the voices and tin whistle of the new remixes, a General MIDI bagpipe for the Celtic Reel's drone, and Reggae's organ and room kit, which prompt 12 started using without rebuilding the bank (until now those two fell back to other sounds). `render-check.mts 8` rendered 377 arrangements (every style but PC Speaker ’81, on both lengths of the fifteen tunes, Sirih Kuning having one) and ended "all renders OK". The harpsichord scores were the quietest (peak 0.08–0.09, about −36 dB RMS) before their gain was raised by 3.5 dB; William Tell's Original Score peaks at 0.47 (1981) and 0.33 (full).

### Screenshots

`tests/e2e/bopbox-tunes.spec.ts` shoots each new tune in the Original Score, PC Speaker ’81 and one band style (Reggae, Keroncong, Jazz), the harpsichordist in the Live view, at 1280 × 720 in both themes; the shots of 20 December 2026 are in `docs/music/media/tunes/`. Two rounds of review fixed a harpsichordist whose head was cut off in the short laptop view (the music room now leaves headroom and seats the player smaller) and an 80-column screen too small to read in that view (it now shows the printed band of rows at full width when a column would be under 7 px).

### 3/4 and the styles

The Minuet is the collection's second 3/4 tune after the Blue Danube. Every style already maps 3/4 bar by bar (see [ARCHITECTURE.md](ARCHITECTURE.md#meter-mapping)), so no style needed fixing: the four-beat styles stretch the first beat of each bar, which turns the Minuet's quarter-and-four-eighths opening into a half note and four eighths (the rhythm a 1960s pop song gave this very tune, and the idea behind the Sixties Soul remix); Jazz plays it as a jazz waltz, Hip-hop in triplets, and Orchestra, Solo and the Original Score keep 3/4. A throwaway check (outside the repo) found notes sounding in every bar of every style on both lengths of the three tunes, and no empty track; the only silent bars are the two Rossini leaves silent near the end of the finale, which PC Speaker ’81's single voice has nothing to fill. Listening by ear is still owed (see the open questions).

## The Live view review (prompt 13a, 21 December 2026)

The owner found drawing errors in Live: an upper body painted over the lower one, a bassist's hand floating over the bass, joints bending the wrong way. Every performer in every show was reviewed, and the rules were written into the shared figure code with a checker that proves them on every frame (see *Rules every performer keeps* in [ARCHITECTURE.md](ARCHITECTURE.md)).

### The checker, before and after

`tests/unit/bopbox-live-rig.test.ts` draws each show through a whole tune at a frame every sixth of a beat. "Before" is the drawing as prompt 13 left it, measured once the players reported their holds and contacts and before any pose changed. Counts are violations summed over frames and bodies.

| Show | Tune / style | Frames | Bad frames before | Joint | Gap | Order | Contact | Floor | Total before | Total after |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Concert | tell / orchestra | 3049 | 3049 | 9166 | 0 | 36588 | 27419 | 0 | 73173 | 0 |
| Concert | forty / original | 3601 | 3601 | 40220 | 0 | 144040 | 94870 | 14404 | 293534 | 0 |
| MusicRoom | minuetG / original | 1171 | 1171 | 0 | 0 | 3513 | 398 | 0 | 3911 | 0 |
| PopStage | pop / pop | 721 | 721 | 7 | 0 | 7931 | 839 | 7210 | 15987 | 0 |
| JazzClub | blue / jazz | 12493 | 12493 | 21 | 0 | 87451 | 42332 | 49972 | 179776 | 0 |
| DangdutStage | sirihKuning / dangdut | 553 | 553 | 1676 | 0 | 3871 | 3411 | 6636 | 15594 | 0 |
| ReggaeStage | pop / reggae | 721 | 721 | 1991 | 0 | 4326 | 5858 | 8652 | 20827 | 0 |
| KeroncongStage | sirihKuning / keroncong | 553 | 553 | 1034 | 0 | 4424 | 4069 | 3318 | 12845 | 0 |
| DjBooth | pop / koplo | 1345 | 1345 | 261 | 0 | 0 | 2179 | 0 | 2440 | 0 |
| DjBooth | pop / house | 769 | 769 | 208 | 0 | 0 | 1269 | 0 | 1477 | 0 |
| Cypher | pop / hiphop | 721 | 674 | 425 | 0 | 631 | 0 | 857 | 1913 | 0 |
| Recital | minuetG / solo (violin) | 1153 | 1153 | 1836 | 0 | 1153 | 1153 | 2306 | 6448 | 0 |
| Rooftop | dandy / lofi | 697 | 697 | 0 | 0 | 1394 | 0 | 0 | 1394 | 0 |
| PianoCam, Pc5150, RobotLab | minuetG / solo (piano), tell / pc81, march / remix | | | | | | | | no `Figure` | no `Figure` |

The first sweep of every tune in every style and solo instrument (`LIVE_ALL=1`, a frame every third of a beat), run once the shared fixes were in, found the players the sixteen cases above never seat. Their counts at that point, on the shortest tune: the harp 1665 (order 1542, contact 123), the music box 1542, the koto 1665 (with its feet 4 units under the floor), the accordion 637, the kalimba 123, the jarocho harp in the *Mexican Hat Dance*'s Original Score 1770, the triangle in *Pop! Goes the Weasel*'s 1046, the koto pair in *Sakura*'s 2634, and the timpani in the march 108. They are now cases of the default test too, with every solo instrument on the shortest tune: 37 cases, all at zero, in about a minute. The final sweep (465 tune × style × instrument combinations, about nine minutes) reports zero everywhere.

### What was wrong, and the shared fixes that solved most of it

1. **The lap under the torso** (the "upper body in front of the lower body" the owner saw): every seated player painted the thighs, then the torso over them, so the jacket hid the lap and the body didn't join. 47 654 order violations in the winds alone. Fixed once in `figure.ts`: a seated thigh is held back and painted over the torso's hem. Every seated performer in every show changed with it.
2. **Soles under the floor**: standing players' ankles sat at y 37 on a floor of 37.5, so the shoes sank about 7 units into the stage. One constant, `STANDING_FLOOR`, now puts every standing player's soles on the floor; the bass's endpin and the wood block's stand reach it too.
3. **Hands placed by the wrist**: poses aimed the wrist near a key, a fret or a string and added a hand-tuned offset, so fingertips missed by 4 to 10 units. `reachWith: "tips" | "palm"` lets a pose place the part that touches; the solver pulls the wrist back along the hand, and when the asked hand angle can't reach, tries the other elbow bend and a hand turned inside the wrist's range.
4. **Fretting hands in front of the neck**: a fist painted over the neck of every violin, viola, cello, bass and guitar. The `fret` grip paints the palm behind the neck and `fingers()` the fingertips over it, after the instrument. Winds use the same split: palm behind the body, fingertips on the keys.
5. **Joint limits** in the solver: `reach()` never folds an elbow or knee past 150 degrees; the hand's direction stays within 80 degrees of the forearm; knees always bend the way the body faces, measured along the body (an upside-down breaker's too); thighs and upper arms out of range swing back in.
6. **Instruments out of reach**: the guitar's frets ran the wrong way (the nut was at the body), so high notes sent the hand past the headstock; the double bass's hand worked above the player's head; the tuba sat in front of the face with its leadpipe in mid-air; the DJ's decks were 60 cm away at hip height; the koto lay out of reach of a kneeling player; the harp's treble strings sat on the shoulder. Each was moved or reshaped, and players who still can't reach the far end of an instrument now move towards it (`Figure.setReaching`: the keyboardist steps along the keyboard, the harpist leans in, a wind player's hand slides a key along).

### The contact sheets

Six frames across a tune per show, light and dark, from the real Live screen at 1920×1080: before the review, and after it. The script that takes them lives outside the repo; it plays each tune and clicks the position bar at 6, 22, 38, 55, 72 and 88 %. The sixteenth sheet is the Original Score of Symphony No. 40, the biggest orchestra. Note the "after" sheets were taken with the wider styles panel from §2, so the view is a little narrower.

| Show | Problems found | What changed | Before | After |
|---|---|---|---|---|
| Concert (William Tell, Orchestra) | Seated laps hidden under the jackets; piccolo hands over the face; the tuba over the player's face, its mouthpiece pipe ending in the air; the trumpeter's arm across the chest; timpani mallets landing beside the head | Laps over the hem; piccolo hands moved along the tube past the cheek; the tuba beside the head, its leadpipe bent to the lips; trumpets side on and held further out; mallets on their playing spot | [light](media/live/review/before/concert-light.jpg) · [dark](media/live/review/before/concert-dark.jpg) | [light](media/live/review/after/concert-light.jpg) · [dark](media/live/review/after/concert-dark.jpg) |
| Concert (Symphony No. 40, Original Score) | Fists over every fiddle neck; bow-hand wrists bent 140 degrees; horn hands off the valves; the bassoon's bocal not reaching the lips; basses fretting above their heads | Palms under the necks, fingertips on the stopped string; wrists inside their range; horn hand on the valves, the other in the bell; bocal to the lips; bass hand on the lower half of the neck | [light](media/live/review/before/concert-forty-original-light.jpg) · [dark](media/live/review/before/concert-forty-original-dark.jpg) | [light](media/live/review/after/concert-forty-original-light.jpg) · [dark](media/live/review/after/concert-forty-original-dark.jpg) |
| MusicRoom (Minuet, harpsichord) | The far hand painted under the case; fingertips a little off the keys | Far arm behind the body, far hand on the keys after the case; fingertips placed on the keys | [light](media/live/review/before/musicRoom-light.jpg) · [dark](media/live/review/before/musicRoom-dark.jpg) | [light](media/live/review/after/musicRoom-light.jpg) · [dark](media/live/review/after/musicRoom-dark.jpg) |
| Pop | Shoes in the floor; the bass guitar's fretting fist over the neck, its frets reversed; the drummer's lap under the torso | Soles on the floor; frets counted from the nut, fret hand split palm and fingers; laps fixed | [light](media/live/review/before/pop-light.jpg) · [dark](media/live/review/before/pop-dark.jpg) | [light](media/live/review/after/pop-light.jpg) · [dark](media/live/review/after/pop-dark.jpg) |
| Jazz | The pianist's thighs hidden by the jacket; the bassist's hand over the neck and the bass floating (endpin short of the floor); sax fingers off the keys | Lap over the hem; palm behind the neck, fingers over, endpin to the floor; sax fingertips on the keys | [light](media/live/review/before/jazz-light.jpg) · [dark](media/live/review/before/jazz-dark.jpg) | [light](media/live/review/after/jazz-light.jpg) · [dark](media/live/review/after/jazz-dark.jpg) |
| Dangdut | The gendang player's palm short of the big head; the drums painted before the lap; the tambourine arm across the chest; the mandolin's hand out of reach | Gendang player leans over the drum, palm on the upper head, body before both drums; tambourine held nearer the middle; fretting elbow out | [light](media/live/review/before/dangdut-light.jpg) · [dark](media/live/review/before/dangdut-dark.jpg) | [light](media/live/review/after/dangdut-light.jpg) · [dark](media/live/review/after/dangdut-dark.jpg) |
| Reggae | The organ's case behind the hands; the trumpeter's and trombonist's arms over their faces; guitar fists over the necks | Keyboard hold corrected (its back faces us: palms behind the case, fingertips on the keys over its edge); brass side on with the far arm behind the body and the hands further along the instrument; fret hands split | [light](media/live/review/before/reggae-light.jpg) · [dark](media/live/review/before/reggae-dark.jpg) | [light](media/live/review/after/reggae-light.jpg) · [dark](media/live/review/after/reggae-dark.jpg) |
| Keroncong | The cellist's elbow folded past 170 degrees; the violinist's bow wrist; the mandolin's fret hand | Cello neck tilted away from the shoulder; wrists clamped; fret hands split | [light](media/live/review/before/keroncong-light.jpg) · [dark](media/live/review/before/keroncong-dark.jpg) | [light](media/live/review/after/keroncong-light.jpg) · [dark](media/live/review/after/keroncong-dark.jpg) |
| DJ booth (Koplo) | Hands 20 to 25 units above the decks; the head nodding past the neck's range | Gear moved towards the DJ, the decks closer to the mixer, the DJ bent over them and leaning towards the deck being worked; hands on the near side of the platters; nod within range | [light](media/live/review/before/djBooth-light.jpg) · [dark](media/live/review/before/djBooth-dark.jpg) | [light](media/live/review/after/djBooth-light.jpg) · [dark](media/live/review/after/djBooth-dark.jpg) |
| Cypher | Knees bending backwards in spins (the knee hint was in screen space); legs sweeping through the mat; elbows past 165 degrees; the spine squashed to 0.58 in the air flare; near leg over the jacket when facing us | Knee direction along the body; feet and knees stopped on the mat; limits in the solver; spine kept at 0.8 or more; legs behind the jacket facing us, near leg in front side on | [light](media/live/review/before/cypher-light.jpg) · [dark](media/live/review/before/cypher-dark.jpg) | [light](media/live/review/after/cypher-light.jpg) · [dark](media/live/review/after/cypher-dark.jpg) |
| PianoCam (solo piano) | None found: the arms and hands are drawn by the scene, not a `Figure`, and land on their keys | Nothing | [light](media/live/review/before/pianoCam-light.jpg) · [dark](media/live/review/before/pianoCam-dark.jpg) | [light](media/live/review/after/pianoCam-light.jpg) · [dark](media/live/review/after/pianoCam-dark.jpg) |
| Recital (violin, and every other solo instrument) | Violin: fist over the neck, bow wrist at 150 degrees, shoes in the floor. Harp: near and far arms swapped against the strings. Koto: hands 13 to 20 units short of the strings, feet under the floor. Music box, accordion, kalimba: hands off the crank, keys and tines | Violin as the orchestra's; harp drawn far arm, harp, near arm, and the player leans towards the bass strings; koto player sits back on the heels and bends over a koto set nearer; the others place their fingertips | [light](media/live/review/before/recital-light.jpg) · [dark](media/live/review/before/recital-dark.jpg) | [light](media/live/review/after/recital-light.jpg) · [dark](media/live/review/after/recital-dark.jpg) |
| PC Speaker ’81 | None found: no `Figure` in the scene | Nothing | [light](media/live/review/before/pc5150-light.jpg) · [dark](media/live/review/before/pc5150-dark.jpg) | [light](media/live/review/after/pc5150-light.jpg) · [dark](media/live/review/after/pc5150-dark.jpg) |
| Robot lab (AI Remix) | None found: the performer is a robot, not a `Figure` | Nothing | [light](media/live/review/before/robotLab-light.jpg) · [dark](media/live/review/before/robotLab-dark.jpg) | [light](media/live/review/after/robotLab-light.jpg) · [dark](media/live/review/after/robotLab-dark.jpg) |
| Rooftop (Lo-fi) | The seated listener's thighs under the jacket | Lap over the hem | [light](media/live/review/before/rooftop-light.jpg) · [dark](media/live/review/before/rooftop-dark.jpg) | [light](media/live/review/after/rooftop-light.jpg) · [dark](media/live/review/after/rooftop-dark.jpg) |

What the checker can't see and the sheets still show: a gown's skirt over a seated lap reads as one large dark shape at small sizes; the guitarists' picking elbows sit high; the tuba's leadpipe is a long straight line from the valves to the lips. None breaks a rule; they are matters of taste for a later pass.

### Cost of the prompt

| Part | Who | Tokens |
|---|---|---|
| §1 Remove the listings | One Sonnet subagent | about 137 000 |
| §2 Styles panel width | One Sonnet subagent | about 87 000 |
| §3 Checker harness | One Sonnet subagent | about 143 000 |
| §3 Instrumenting every player (holds, contacts) | One Sonnet subagent | about 193 000 |
| §3 Rules in the rig, the pose fixes, the drawing review | The Opus session | not measurable from inside the session; its context ran to several hundred thousand tokens, over many turns |

### §2: what overflowed

The horizontal scrollbar in the styles panel came from a hovered style card, not from the instrument list: `.styleCard:hover` tilts the card (`rotate(-1deg)`), its corner sticks out about 1 px, and `.controls` has `overflow-y: auto`, which makes `overflow-x` auto too. Measured 243/242 (scrollWidth/clientWidth) at 1280, 1440 and 291/290 at 1920 on William Tell's Original Score. The instrument chips already wrapped and truncated (`.mixerName`, full name in the button's title). The fix widens the right column to `clamp(272px, 20vw, 340px)` (264–288 px in the laptop range), taking the width from the centre column, and gives `.controls` a little inline padding and `overflow-x: hidden`. A Playwright test checks that the page and all three panels have scrollWidth equal to clientWidth at 1280×720 with the busiest band and a card hovered.

## The AI Remix robot's wall screen (prompt 13b, 22 December 2026)

The robot's laptop screen faced the robot and was too small to read, so the robot lab now has a large screen on the wall to the right of the desk, turned square to the camera. It shows how this tune's remix was made, in six chapters timed to the music, then stays on the finished remix (see *The robot lab's wall screen* in [ARCHITECTURE.md](ARCHITECTURE.md)). The laptop and the floating piano-roll hologram are unchanged: the hologram shows the result, the screen the process.

### Facts the screen relies on

- **The Live view is a wide letterbox.** At 1280×720 the canvas is 695×239 px; at 1920×1080 it is 874×453. The right third of the robot lab was empty wall, so the screen goes there. The world was widened to include it, which leaves the scene's size unchanged at 1280. At 1920 the view is now bound by width, and the scene is about 10 % smaller. At 1280 the screen is about 245 px wide, and its smallest type (12 units in a 240-unit screen) is about 11 px.
- **The caption bar sits over the top of the view,** so the screen's top edge is kept below it.
- **No remix moves its lead to another octave.** Every lead sits in the original's register, so the reshaping step always reads "same register". What changes is the rhythm and metre: every remix but the Space Waltz is in 4/4, so a 2/4, 3/4 or 6/8 tune is regrouped.
- **The Space Waltz has no drum kit** (its timpani are a pitched part), so its beat step says so instead of drawing an empty grid.
- **Remixes run from 23.6 s (the Musette) to 97.6 s (Sakura).** The chapters are whole bars: the fewest bars lasting 5.5 s, so six chapters take about 33 s. A remix too short for that gets fewer bars per chapter, the most that still fit six into its first 75 %, so Pop Goes the Weasel gets two bars (3.2 s) per chapter. The Musette has only one bar (2.1 s) per chapter, the one tune where the steps go by quickly.
- **The beat's log line describes the groove's most common bar.** The busiest bar was a snare roll in three remixes ("snare 48").
- **`transposeChord` in the Studio doesn't rename the chord** (its `symbol` stays the original's), so the screen names chords from root and quality. The Studio now exports its chord spans as `Arrangement.chords`; nothing else in `lib/music` changed.

### What is real and what is acted

Everything shown comes from the arrangement and the tune:

- the key, tempo, metre and range;
- the genre and its reason, from `REMIX_GENRES`;
- the opening phrase as written and as the remix's lead plays it;
- the drum pattern of the bar that is playing;
- the chord symbols and the bass line;
- each track's name, colour and meter, driven by its own notes;
- the waveform, made from the notes' loudness.

The one acted part is the four candidate genres in step 2. The losers are three other tunes' remix genres, and their bar lengths are drawn, not scored, so no number is shown for them. The remixes were arranged ahead of time by Claude as rules in code. The screen acts out those rules with the real data and never claims to be generating anything live. HOW-TO-PLAY says so on the AI Remix row of the styles table and in the Live table.

### Contact sheets

William Tell's Surf Rock remix at 1920×1080. The after sheets show listening, choosing a genre, building the beat, harmony and bass, mixing, and the live view that stays. The before sheets show six moments of the same tune.

| | Light | Dark |
|---|---|---|
| Before | [before-light](media/live/remix-screen/before-light.jpg) | [before-dark](media/live/remix-screen/before-dark.jpg) |
| After | [after-light](media/live/remix-screen/after-light.jpg) | [after-dark](media/live/remix-screen/after-dark.jpg) |

The 13a checker (`tests/unit/bopbox-live-rig.test.ts`) still reports zero everywhere; the robot is not a `Figure`. The only other show touched is the PC Speaker ’81, whose font lookup moved into `paint.ts` as `cssFont` for both screens to share. `tests/unit/bopbox-remix-screen.test.ts` checks, for every tune at both lengths, that the screen reads the right genre, tempo, metre, key, tracks, chords and drum rows from the arrangement.

### Cost of the prompt

| Part | Who | Tokens |
|---|---|---|
| Data wiring (`remixStory.ts`, `Arrangement.chords`) and its test | One Sonnet subagent | about 102 000 |
| Placing the screen, drawing it, the robot's gaze, the review rounds, the docs | The Opus session | not measurable from inside the session; roughly 250 000 of context over the run |

## The dancer on the robot's laptop (prompt 13c, 22 December 2026)

The laptop on the robot's desk had a blank screen. Now a little quaver with eyes and two stubby feet dances on it. It is our own character, coloured by the remix's genre (`laptopDancer.ts`, one colour per genre).

- **Moves follow the music.**
  - It hops from kick to kick, landing on each one with a squash. Hops last at most 0.45 s, so slow kicks don't turn into slow-motion leaps.
  - The snare flicks its flag.
  - The bass line slides it left and right, low notes to the left.
- **How much it does follows the band's energy (`Performance.energy`).** Below 0.35 it steps side to side without jumping. From 0.35 it bounces, and from 0.72 it also spins on every other snare.
- **It rests when the music stops:** paused, or every part muted. It sits squashed, eyes closed, breathing slowly.
- **The Space Waltz has no drum kit,** so the dancer hops on its bass notes instead.
- **Reduced motion:** a slow lean from side to side, with no hops, squashes or spins.
- **Light and dark:**
  - The day screen is clean white with a soft spotlight in the genre's colour.
  - The night screen is deep blue, and at night the laptop throws a little of the genre's colour onto the robot's hands and face.
- **Where it stands:** right of the screen's centre. The robot's forearms cross the screen's left third, so the dancer stays clear of them.

### Screen behind the hands, checked on every frame

The robot isn't a `Figure`, so until now the 13a checker saw nothing in the robot lab. Two changes:

- The robot now reports what it paints to the checker. The laptop, its screen with the dancer, and the hologram are reported as `instrument`; the arms and hands as `arm.*` and `hand.*`.
- It declares a hold, `laptop`, that puts `instrument` behind both arms and both hands.

The checker (`tests/unit/bopbox-live-check.ts`) now judges draw order for bodies without a `Figure`, skipping the joint, gap, contact and floor rules, which need a skeleton. The rig test also fails if it sees no robot at all.

The hologram used to be painted after the arms. It is now painted before them, with the laptop, so nothing that comes from a screen ever covers a hand. Only the light from the screens (the night glows) is laid over the arms.

To prove the rule catches a fault, the hologram was moved back over the arms once: the checker reported 20 836 order violations on the robot lab (every frame, both arms and both hands). With the order restored it reports zero. Every other show is unchanged and still at zero.

### Stills

William Tell's Surf Rock remix at 1920×1080, playing: [light](media/live/laptop-dancer/robotLab-light.jpg) · [dark](media/live/laptop-dancer/robotLab-dark.jpg).

### Cost of the prompt

| Part | Who | Tokens |
|---|---|---|
| The dancer, the draw order, the checker rule, the stills, the notes | The Opus session, no subagents | not measurable from inside the session; roughly 60 000 of new context |

## Regression checks

| Check | What it locks | Tolerance | Fails the run? |
|---|---|---|---|
| `scripts/check-songs.ts` | Every bar, section, pickup, chord chart and form of all 22 versions | Exact (pickups within 1e-6 beats) | Yes: the parser throws |
| `scripts/check-arrangements.mts` | Valid notes in every style and version; bars tile each arrangement; the tempo map starts at 0 | Round trip `toSongBeat(fromSongBeat(x))` within 1e-6 beats; bar grid within 1e-6 | Yes: prints `PROBLEM` lines and exits 1 |
| `scripts/check-arrangements.mts` | The composers' scores: printed bars fill every section of the form; the lead sheet's notes sound in the parts; the 1981 excerpt is found in the piece | Share of notes at least 90 % (now 98.5–99.6 %); a note counts within 0.02 beats; excerpt at least 8 of 12 notes (Gounod is at 8, on the line) | Yes, as above |
| `scripts/check-1981.mts` | The 1981 arrangements of every style plus Solo on each of its 18 instruments, for all fifteen tunes: 465 fingerprints in `scripts/bopbox-1981.fingerprints.json`. How an instrument is pictured is left out | Exact SHA-256 (first 16 hex digits), beat maps rounded to 1e-9 | Yes: exit 1 |
| `scripts/render-check.mts` | Every SoundFont style makes sound and doesn't clip, with every preset present | Peak between 0.02 and 0.99 over the first 8 s | Yes: exit 1 |
| `tests/unit/migration.test.ts` | A version-1 save under `anykey.bopbox.v1` becomes `{ version: "full" }` with empty lists | Exact | Yes |
| `tests/unit/manifest.test.ts` | Six to nine achievements, unique ids, known tiers, an emblem path | Exact | Yes |
| `tests/unit/bopbox-play.test.ts` | GW-BASIC's `PLAY`: pitch table and rounding, sharps and flats and the illegal ones, lengths, dots, MN/ML/MS, pauses, ranges, state carried between strings | Exact (units), 1e-6 s | Yes |
| `tests/unit/bopbox-tunes.test.ts` | The letters (A–L unchanged, M N P new), the three tunes' bars, meters, tempos and keys, the Minuet's stitched 1981 bars, the Original Score entries, Whole Jukebox on A–L and Not Actually Bach on M, N, P | Exact | Yes |
| `tests/e2e/bopbox-tunes.spec.ts` | M, N, P pick the tunes and O still switches length; the Minuet's Original Score seats one harpsichordist; screenshots of each tune in three styles, light and dark | | Yes |
| `tests/e2e/keyring.spec.ts` | Pressing 9 and Play unlocks First Note and Beep Beep, with toasts | | Yes |
| `tests/e2e/navigation.spec.ts` | K picks a tune and stays on `/music`; `?` opens and Esc closes the shortcuts | | Yes |
| `tests/e2e/first-visit.spec.ts` | The first-visit hint says Esc goes back to the Hall | | Yes |
| `tests/e2e/story.spec.ts` | At least six Story chapters, every Mermaid diagram drawn | 15 s per chapter | Yes |
| `tests/unit/bopbox-perform.test.ts` | The Live view's motion: a stick touches down on each note, the kit's limbs, a fast roll shared between hands, bowing directions and the bow kept on its length, a hand's steps and fingers, trumpet valves, trombone positions, tone holes, casting, the drop, the breaker's drop and freeze, the DJ's cue and raise | Exact, strikes within 1e-5 | Yes |
| `tests/e2e/bopbox-live.spec.ts` | The Live view draws; one button per part mutes it, and the Band list agrees; V reaches it; the show follows the style; Esc goes back to the Hall; no panel scrolls sideways (William Tell's Original Score at 1280×720, a style card hovered) | scrollWidth − clientWidth exactly 0 | Yes |
| `tests/unit/bopbox-live-rig.test.ts` | Every Live show and every solo instrument, a frame every sixth of a beat through a whole tune: joints inside their limits, one body, every hold's draw order, every hand on its contact, soles on the floor | Contacts within 3 model units (4 on a wind's keys); joints as in `limits.ts`; gaps 1.5 units | Yes: any violation fails its case |

Not locked by anything: the 1981 Hip-hop and Original Score arrangements, every full-version arrangement, and the PC Speaker ’81 timing figures above.

## Open questions

1. **Who wrote MUSIC?** No author line survives in versions 1.00 or 1.10 (see [ABOUT.md](ABOUT.md)). An IBM or Microsoft document naming the programmer would settle it.
2. **Why does the column map run to key 70?** Entries 65–70 can never be used, and two are wrong or off the screen. An earlier layout is a guess. A listing from before version 1.00 would settle it.
3. **Does the work between notes fit inside the 55 ms gap on a real 4.77 MHz PC?** Reasoned from the code, not measured. A recording on real hardware, or in a cycle-accurate emulator, would settle it.
4. **What does `POKE 106,0` do under GW-BASIC?** Unverified; reading the GW-BASIC data-segment layout would settle it.
5. **Version 1.00's leftover tune tails.** That a longer tune's tail stayed in memory after `CHAIN MERGE` is inferred from the manual, not observed. Running 1.00 in PCjs would settle it.
6. **Should PC Speaker ’81 follow the 1981 timing more closely?** Humoresque at six ticks a beat, and Blue Danube, Sakura and Mozart excerpts closer to the 1981 note counts, would bring the four outliers nearer. It means re-transcribing four excerpts in our own notation, and new fingerprints. A decision for the owner.
7. **Rossini's orchestration after bar 259.** The Original Score has every part only for the trumpet call and the galop's first statement; the rest of the finale is our setting for his orchestra. Reading the other 219 bars of Wilkinson's score part by part would complete it.
8. **The Musette's da capo.** The Bach-Gesellschaft text has a fermata at the end of the first half and none at the end of the second, which ends in A major; we take the fermata as the *Fine* of a da capo, as performers do. The manuscript would settle whether the copyist wrote it out.
9. **Listening.** Every style was built and checked for notes on the three new tunes, and the screenshots were reviewed; nobody has yet listened to all fifteen styles on each by ear.
10. **Sirih Kuning's rhythm.** The twelfth tune (key **L**) is not from the 1981 program; it is a traditional Betawi wedding song, added in prompt 12. Its scale-degree sequence (key, meter and tempo too) was checked against a published *not angka* score the owner supplied; the bar-by-bar note durations in `songs.ts` are our own singable realisation of that sequence, not a bar-for-bar copy of the source engraving's rhythm. A closer rhythmic transcription against the same source would settle any remaining difference.
