# Mugwump & Co.: notes

The lab book: what we checked in the three 1970s hide-and-seek programs, what their quirks do, and the
simulations behind our rules, for the original creatures and for the two we added. The numbers are reproduced and locked by `scripts/check-mugwump-co.ts`
(`npm run check:mugwump-co`).

Our copies are three plain-text listings kept outside the repo: `mugwump.bas` (56 numbered lines), `hurkle.bas`
(51 lines) and `snark.bas` (97 lines). We read them line by line; nothing from them is copied into the game.

## Verified facts about the originals

### Mugwump

1. **Source.** The title lines (1 and 2) name Creative Computing, Morristown, New Jersey; a remark on line 4
   credits People's Computer Company. This is the version printed in David Ahl's *BASIC Computer Games* (1978).
2. **Four mugwumps, picked independently** (subroutine 1000 to 1050): four x values, then four y values, each a
   whole number from 0 to 9. Nothing stops two from landing on the same cell.
3. **Ten tries** (line 470), counted from 1 (lines 250 and 260).
4. **The guess** is two numbers (line 300) with no checks at all. The instructions ask for whole numbers from 0 to
   9, but negative, fractional or out-of-range guesses are accepted and get distances like any other.
5. **The clue** (lines 310 to 400): for every mugwump not yet found, the straight-line distance, multiplied by
   ten, cut to a whole number and divided by ten (line 390). Distances are **cut short, not rounded**: a true
   distance of 4.47 shows as 4.4.
6. **Finding** (lines 330 to 360): a guess on a mugwump's exact cell finds it. The loop goes through all four, so
   two mugwumps sharing a cell are found by the same guess, each announced on its own.
7. **A found mugwump** is marked by setting its x to -1 (line 350) and skipped afterwards (line 320).
8. **Winning and losing.** All four found ends the hunt with the number of turns (lines 410 to 450). After ten
   turns the program lists where the unfound ones were (lines 490 to 570).
9. **It never stops.** Either way, line 630 jumps back to the hiding subroutine and a new hunt begins. The only way
   out is to break the program.
10. **No `RANDOMIZE`.** The program never seeds its random numbers. In Microsoft BASIC, `RND(1)` then gives the
    same sequence every time the program is loaded, so the first hunt after loading always hides the four
    mugwumps in the same places: (1, 7), (6, 0), (8, 4) and (7, 4), run unmodified in PC-BASIC 2.0.8 (a GW-BASIC
    interpreter) on 7 December 2026. Later hunts differ, because the sequence moves on.
11. **What `INPUT M,N` accepts** (GW-BASIC, checked in PC-BASIC): exactly two fields split at a comma, each trimmed,
    an empty field counting as 0 (`,7` is 0, 7). One number alone, three numbers, an empty line, `3 4` or letters
    are refused and the question asked again ("Redo from start"). Exponents work: `1e1,2` is 10, 2.

### Hurkle

1. **Source.** The title lines (10 and 20) name Creative Computing, Morristown, New Jersey. The file names no
   author.
2. **The settings are variables**: five tries (line 110) on a 10 by 10 grid (line 120), printed into the
   instructions, so changing two lines changes the game.
3. **Hiding** (lines 285 and 286): one whole-number x and y from 0 to 9.
4. **The guess** (line 330) is two numbers, unchecked, as in Mugwump.
5. **Finding** (line 340): only the exact cell, tested as the sum of the two absolute differences being zero.
6. **The clue** (subroutine 610 to 730) tells the player which way to go: north or south (comparing the y values),
   then east or west (comparing the x values). When one coordinate is already right, only the other word is
   given. So there are eight answers, and each axis is answered on its own.
7. **It never stops.** After a find or after five misses (the hiding place is shown), line 470 jumps back to
   line 285 and a new hurkle hides at once.
8. **No `RANDOMIZE`**, with the same consequence as in Mugwump: freshly loaded, the hurkle is at (1, 6) (PC-BASIC).
9. **The direction is one word.** "GO", then NORTH or SOUTH, then EAST or WEST, printed run together.

### Snark

1. **Source.** The opening remarks (lines 10 to 130) name the file `SNARK.ECB`, last changed on 1 August 1977 by
   "R.E.H.", from People's Computer Company, Menlo Park, California, adapted to RTB BASIC by Lee A. Richards.
2. **Dialect: Processor Technology Extended Cassette BASIC** for the Sol-20. `.ECB` is that BASIC's file name; the
   sol20.org collection of ECB programs lists this `SNARK.ECB`, and other programs in it mention a translation "to
   and back from UNIVAC RTB". RTB is UNIVAC's Real-Time BASIC, a timesharing BASIC on the 1100 mainframes. So the
   path was PCC's program, Lee A. Richards's RTB version, then this ECB file. "R.E.H." is probably the collection's
   contributor, Ralph Hopkins, but no source says so.
   Sources: <https://sol20.org/ecb_programs.html>; Processor Technology, *Extended Cassette BASIC User's Manual*
   (Part No. 727018, 1977) <https://sol20.org/manuals/extcassbasic.pdf>, read 7 December 2026.
3. **The screen statements are ECB's** (the manual): `&K` in a string is control-K, which clears the screen
   (p. 5-9, 5-32); `CURSOR 5,1` moves the cursor to line 5, character 1 of the 16 by 64 screen (p. 5-32).
4. **`INPUT (1,100)` takes one character and waits ten seconds** (the manual, p. 5-28: `INPUT (#chars, t)`, "the
   user has t tenths of a second to respond"; t = 0 waits for ever). So the rules question (line 200) and the
   "more" pauses (line 1010) take one key within ten seconds, and "play again" (line 940, `INPUT (1,0)`) waits for
   ever. Left unanswered, the rules question gets nothing, which is neither N nor Y: line 210 clears the screen,
   line 230 asks again. Whether a one-character answer needs RETURN is not said; our terminal answers on the key.
5. **`RANDOMIZE` is commented out** (line 140).
4. **Rules** are optional (lines 190 to 240) and come with an empty 10 by 10 grid of dots, numbered 0 to 9 on both
   axes (lines 300 to 340).
6. **Hiding** (lines 530 and 540): x is `INT(10*RND(-3))` and y is `INT(10*RND(-2))`: random calls with
   **negative arguments**. The ECB manual (p. 5-5) says `RND(-1)` "returns the first entry, and resets the table
   pointer to the first entry"; it does not describe other negative arguments. A reconstruction of the interpreter
   (`BASIC8080.txt`, label `RAN00`, in <https://github.com/sheepdoll/PTExtendedBasicArduino>) reloads the first
   seed for any negative argument, which would give x = y and the same square in every game. **Not verified**: it
   would take the real interpreter, and we chose not to run one (see Open questions). For comparison, GW-BASIC
   gives `RND(-3)` = 0.90086 and `RND(-2)` = 0.65086, the square (9, 6), every time (PC-BASIC, 7 December 2026).
7. **The guess** is a grid point and a radius. Coordinates must be whole numbers (lines 620 to 670), but their range
   is not checked. The radius must be a whole number, zero or more (lines 700 to 760); a bad one is asked for again.
8. **The clue** (lines 680 and 790 to 860) compares the squared distance with the squared radius: the snark is
   inside, outside or on the circle. Comparing squares keeps "on" exact.
9. **Radius 0 is a guess** (lines 770 and 780): on the snark's cell it wins; anywhere else it falls through to the
   comparison and says "outside".
10. **No limit on guesses.** A counter starts at 1 and goes up after every miss, so the winning message counts the
   winning guess too (lines 580, 870 and 910).
11. **Playing again** jumps back to line 530 and hides the snark with the same two calls.

### The family

1. **Mugwump.** Wikipedia's article names the developers as Bud Valenti (and students) and Bob Albrecht. Its
   account: Bob Albrecht of People's Computer Company wrote Mugwump, inspired by *Hide and Seek*, a PDP-10 program
   by students of Bud Valenti at Project SOLO in Pittsburgh. A sample run appeared in the *People's Computer
   Company* journal, volume 1 number 3 (February 1973), the source in volume 1 number 4 (April 1973) and again in
   volume 3 number 1 (September 1974); later in *BASIC Computer Games* (1978).
   Source: <https://en.wikipedia.org/wiki/Mugwump_(video_game)>, read 7 December 2026.
2. **Hurkle and Snark** follow from Mugwump in the same article ("led to similar games such as Hurkle and later
   Snark"). The acknowledgements of *Understanding Mathematics and Logic Using BASIC Computer Games* (1973) list
   Hurkle among the games that came from Bob Albrecht. Hurkle and Mugwump are both in *BASIC Computer Games* (1978).
3. **Hunt the Wumpus.** In early 1973 Gregory Yob grew tired of PCC's hide-and-seek games on a 10 by 10 grid, Hurkle
   and Mugwump among them, and wrote Hunt the Wumpus on a dodecahedron instead.
   Source: <https://en.wikipedia.org/wiki/Hunt_the_Wumpus>, read 7 December 2026.

## Quirks and bugs

| Quirk | What happens | Where | In our game |
|---|---|---|---|
| **Cut-short distances** | Mugwump shows distances cut to one decimal, not rounded, so 4.47 reads as 4.4. Of the 51 distances possible on the grid, 8 readings stand for two different distances when cut short, against 1 when rounded. | Mugwump 390 | Rounded honestly; the docs say the original cut them |
| **Two in one hole** | Mugwumps are placed independently, so two share a cell about 6% of the time and one guess finds both. | Mugwump 1000 to 1050, 310 to 400 | Kept, with its own journal note and keycap |
| **No bounds check** | All three accept guesses off the grid; Mugwump and Hurkle also accept fractions. Distances and directions are still given. | Mugwump 300, Hurkle 330, Snark 610 | Not possible: you can only choose a cell on the map |
| **No `RANDOMIZE`** | In Microsoft BASIC, Mugwump and Hurkle hide in the same places in the first hunt after every load. | Mugwump, Hurkle | Every hunt is freshly seeded |
| **Negative random arguments** | Snark hides with `RND(-3)` and `RND(-2)`. In ECB a negative argument probably resets the table, which would hide the snark on one diagonal square in every game; not verified. | Snark 530, 540 | Hunts are freshly seeded; the 1970s Snark hides somewhere new each game and claims nothing |
| **Endless hunts** | Mugwump and Hurkle start a new hunt as soon as one ends; neither has a way out. | Mugwump 630, Hurkle 470 | Our results screen offers Play again, Game menu and Back to the Hall; the 1970s terminals stay endless, with Esc |
| **Ten-second questions** | Snark's one-key questions answer themselves with nothing after ten seconds; the rules question then clears the screen and asks again. | Snark 200 to 240, 1010 | Kept in the 1970s Snark only |
| **Radius 0 says "outside"** | A zero-radius guess on the wrong cell is reported as outside the circle, which is true but a little odd. | Snark 770 to 840 | Kept: the Snark Hunt's margin says "not here", the 1970s terminal says outside |
| **"On the circle"** | The snark can only be on a whole-number circle when its distance is a whole number, so "on" is rare and very informative. | Snark 790 to 860 | Kept, with its own glittering ring, aside and keycap |
| **The count includes the find** | K starts at 1 and goes up after each miss, so the winning message counts the winning guess too. Refused entries don't count. | Snark 580, 870, 910 | Kept |

## Simulations

Two bots play every creature (`lib/mugwump-co/bots.ts`). The **careful** bot keeps, for each creature still
hiding, the set of cells it could be in (`lib/mugwump-co/solver.ts`) and picks the probe that leaves the fewest
cells on average; it is greedy, not proven optimal. The **naive** bot pokes at random cells and never repeats one.
All hunts are seeded. Reproduce with `npx tsx scripts/check-mugwump-co.ts` (120 hunts per row on 10 by 10, 30 on
the bigger grids; `--n=400` for more).

| Hunt | Tries | Careful: mean, worst | Careful wins | Naive wins | Naive finds |
|---|---|---|---|---|---|
| Mugwump 10×10 | 10 | 5.34, 6 | 100% | 0% | 0.39 of 4 |
| Mugwump 10×10, shy | 10 | 6.78, 8 | 100% | | |
| Mugwump 15×15 | 12 | 5.40, 6 | 100% | 0% | 0.19 |
| Mugwump 20×20 | 14 | 5.67, 6 | 100% | 0% | 0.15 |
| Hurkle 10×10 | 5 | 3.38, 4 | 100% | 6.3% | |
| Hurkle 10×10, shy | 5 | 3.75, 5 | 100% | | |
| Hurkle 15×15 | 6 | 3.76, 4 | 100% | 2.3% | |
| Hurkle 20×20 | 7 | 4.33, 5 | 100% | 1.3% | |
| Mugwump 1973 (cut short) | 10 | 5.51, 6 | 100% | 0% | 0.41 |
| Snark 1977 (no limit) | ∞ | 5.73, 7 | | | 46 guesses on average with radius 0 only |

What this says:

- **Mugwump is about reasoning, not luck.** Random poking finds fewer than half a mugwump in ten tries; careful
  reasoning finds all four in five or six, on every grid size. Bigger grids don't make the bot need more tries,
  but they make the rings far harder to read by eye, so we give people more (12 and 14).
- **Rounding helps a little.** Cut-short distances cost the careful bot 0.17 tries on average (5.51 against 5.34).
- **The shy variant** costs about one and a half tries: after each rustle every candidate set grows by a ring of
  cells. Ten tries are still enough for the careful bot.
- **Hurkle always within four.** Run from every one of the 100 hiding cells, the careful bot finds the hurkle within
  4 guesses (mean 3.41). An exact count over all strategies agrees: each axis is answered on its own, a row of n
  cells needs 1 + the need of its bigger half after a guess in the middle, and a row of 10 needs 4. So five tries
  always suffice, with one to spare, and the tip after a lost Hurkle hunt says so. On 15×15 four guesses suffice
  (6 allowed), on 20×20 five (7 allowed).
- **Snark** needs about six guesses from a careful hunter (circles of the right size halve the ground quickly);
  guessing cells blindly takes 46 on average.

## The newcomers

The muffle and the rootle are ours. Each was designed so a careful reasoner always finds it within its tries, and
the check proves it by running the careful bot against every hiding cell on every grid (`fromEveryCell`).

| Hunt | Tries | Careful: mean, worst (every cell) | Spare |
|---|---|---|---|
| Rootle 10×10 | 5 | 2.80, 3 | 2 |
| Rootle 15×15 | 5 | 2.87, 3 | 2 |
| Rootle 20×20 | 6 | 2.90, 3 | 3 |
| Muffle 10×10 | 10 | 5.29, 8 | 2 |
| Muffle 15×15 | 12 | 6.44, 9 | 3 |
| Muffle 20×20 | 13 | 7.17, 10 | 3 |
| Snark 10×10 | par 7 | 5.55, 7 (all 100 cells) | par = worst |
| Snark 15×15 | par 8 | 6.55, 8 (33 cells sampled) | par = worst |
| Snark 20×20 | par 9 | 7.64, 9 (22 cells sampled) | par = worst |

- **Rootle.** Step counts are taxicab distances, so the squares a count allows make a diamond. Two stamps in two
  corners always meet in a single square (their diamonds are straight lines crossing once), so three tries always
  suffice on any grid. It is the gentle one, the lesson being the diamond.
- **Muffle.** Each reading compares two places, so it cuts the ground along the line halfway between them: about one
  halving a try. The first reading compares with camp at (0, 0), so it is never wasted. A careful hunter needs
  eight on the classic grid at worst; ten are allowed.
- **Snark.** The careful bot always makes par from every cell on the classic grid; gold is par, silver par + 3,
  bronze any find. Random poking with radius 0 takes 46 guesses on average (see the table above).

## Mixed Safari

The careful safari bot (`bestAction` in `lib/mugwump-co/safari.ts`) weighs every tool on every square (every ring
for the lantern) by the work it would leave: for each creature, one try to collect it plus the halvings still
needed, at the number of halvings a try of its own tool is worth. A layout is dealt only if this bot wins it with
at least two actions to spare (`createSafari` sets aside a layout that fails and tries the next seed in line), so
every safari can be won by careful play. A **hopeful** player reads every clue but plays by hunch: each action goes
to the creature with the fewest squares left, on one of those squares at random, with that creature's own tool.

| Level | Creatures | Budget | Par | Careful mean (dealt layouts) | Careful worst | Hopeful wins |
|---|---|---|---|---|---|---|
| Stroll | 2 | 12 | 7 | 6.03 | 10 | 86.5% |
| Marsh walk | 3 | 16 | 9 | 8.50 | 13 | 75.0% |
| Wetlands | 4 | 20 | 11 | 10.75 | 15 | 75.0% |
| The whole guide | 5 | 24 | 13 | 13.15 | 18 | 79.2% |

96 safaris per level with the default `--n`. Undealt (before the filter), over 200 layouts per level, the careful
bot needed on average 6.6, 8.9, 11.0 and 13.2 actions. Sharing one map pays: hunted one at a time, the five kinds
together cost a careful hunter about 20 tries; on one map about 13, because every action rules a square out for
every creature and any tool finds whatever it lands on.

**Daily Hunt.** A Wetlands safari seeded by the local date. The check deals a year of them from the epoch
(7 December 2026, Daily Hunt #1): every one is won by the careful bot with two or more actions to spare (worst 15
of 20), all 366 layouts differ, and the share text has the designed shape.

## The 1970s terminals

`lib/mugwump-co/terminal.ts` plays each program as a pure state machine, with Microsoft BASIC's random numbers and
single-precision arithmetic for Mugwump and Hurkle (`msbasic.ts`). The golden test feeds the same lines to the
terminal and to the unmodified programs in PC-BASIC 2.0.8 and compares what happened, as kinds and numbers
(`tests/fixtures/mugwump-co-1970s.json`): 91 events for Mugwump (cut-short distances, finds, the all-found count,
the reveal, refused inputs, fractions, negatives and squares off the grid) and 12 for Hurkle. Both match. The Snark
terminal is checked step by step against its listing: the unanswered rules question clears and asks again,
fractional points and bad radii are refused without counting, a 3-4-5 circle says "on", radius 0 on the wrong
point says "outside", and the count includes the finding guess.

## The worlds (06c)

The Dusk Pond and the Glow Forest joined the Field Guide on 8 December 2026. Worlds only draw; these were checked:

- **Same hunts, same words.** `tests/unit/mugwump-co-worlds.test.ts` plays a seeded Mugwump hunt and a seeded
  Wetlands safari with each world's place and finds every probe's marks, the candidates, the finds, the knapsack and
  the medal identical; only the title differs ("Four in the marsh", "… pond", "… forest"). The e2e suite plays the
  day's Daily Hunt in all three worlds by keyboard (four misses with different tools, then every hiding place) and
  finds every screen-reader line and the result identical.
- **The pond's squares.** On the slanted water (the camera in `duskPond/camera.ts`), at 1280 by 720, the smallest
  squares are:

  | Grid | Nearest row (w × h) | Farthest row (w × h) | Far ÷ near, wide | Far ÷ near, tall |
  |---|---|---|---|---|
  | 10 × 10 | 62.0 × 49.6 px | 46.1 × 27.1 px | 0.74 | 0.55 (the classic slant, kept) |
  | 15 × 15 | 41.7 × 40.9 px | 35.2 × 29.1 px | 0.84 | 0.71 |
  | 20 × 20 | 32.1 × 35.3 px | 28.8 × 28.4 px | 0.90 | 0.81 |

  At 1920 by 1080 they are 1.5 times as big. The forest's squares are the Field Guide's (57.6, 38.4 and 28.8 px at
  1280 by 720). A point anywhere inside a square, on either world, at 1280×720, 1920×1080, 2560×1440 and 390×844,
  lands on that square.
- **Contrast (AA).** Map numbers sit in a solid outline of the opposite tone; tags have their own fill. Against what
  is drawn right behind them: pond numbers 13.1:1 by day and 16.2:1 by night, forest numbers 10.6:1 and 17.4:1; the
  lowest tag is 4.88:1 (the pond's green ring by day), the others 5.5:1 and up. Coloured words on the cards are
  pushed to at least 4.6:1 against the card by `readable`. The forest by night: grid lines drawn twice (a dark
  underline, then a light line at 42%), the ruled-out side under 74% shade and the open side lifted, so the two read
  apart at a glance.
- **Frame rate**, 1920 by 1080, headless Chromium on the development machine (RTX 4060) and without a graphics card
  (SwiftShader):

  | | GPU | No GPU |
  |---|---|---|
  | Menus, a hunt at rest, an effect playing (both worlds, day and night) | 60 fps | 60 fps |
  | A find in the real game (Daily Hunt, both worlds, day and night) | 60 fps | 60 fps pond, 59–60 fps forest |
  | Changing appearance mid-hunt (the scenery repainted): longest frame | 67–100 ms | about 200 ms |

  The first painting of the pond took 8.3 s without a GPU before its blur filters were replaced by soft sheets
  (`shared/soft.ts`); per-frame glows are double strokes and cached pictures, and the pond's gold is worked on a
  sheet the size of the sun's path only.
- **Sound beds** for the pond and the forest are synthesised like the marsh's; they still need listening to.

## Regression checks

`scripts/check-mugwump-co.ts` fails when:

- any of the 220,625 cell pairs on the three grids gives a distance more than 0.05 off, an asymmetric distance or a
  wrong direction;
- the same seed hides creatures in different places, or two mugwumps share a hole outside 4% to 8% of hunts;
- the solver ever drops a creature's true cell from its candidates, shy hunts included;
- shy creatures move when they shouldn't, more than one cell, or outside 35% to 65% of their chances;
- the fewest guesses that always find a hurkle on 10×10 is not 4, or the careful bot needs more than 4 from any
  hiding cell, or a bigger grid allows fewer than its worst case plus one;
- the careful bot fails to find every mugwump on any grid, or needs more than the tries minus two;
- random poking finds all four mugwumps in more than 1% of hunts;
- the 1973 Mugwump's careful mean leaves 4.8 to 6 tries, or the careful Snark hunter ever needs more than 8;
- any lantern answer, step count or thermometer reading disagrees with the distances, or the first reading is not
  compared with camp;
- the careful bot fails to find a rootle or a muffle from any hiding cell with two tries to spare, or misses the
  snark's par from any cell it is run from;
- a dealt safari has the wrong creatures, the careful bot needs more than its budget minus two, the solver loses a
  creature's true square, a level's par is more than 1.2 from the bot's average, or a hopeful player wins fewer than
  55% of safaris;
- a Daily Hunt in the year from the epoch is misnumbered, repeats, can't be won with two actions to spare, or its
  share text changes shape;
- the Mugwump or Hurkle terminal differs from the PC-BASIC runs, a fresh Mugwump hides its first four differently,
  or the Snark terminal strays from its listing.

## Open questions

- **Where the 1977 snark hides.** Extended Cassette BASIC's manual covers `RND(-1)` only; the reconstruction says
  every negative argument resets the table, which would put the snark on one diagonal square in every game. Running
  the real ECB interpreter (in a Sol-20 emulator) would settle it and tell which square. The owner chose not to
  pursue it (7 December 2026), so the game makes no claim.
- **What UNIVAC RTB's `RND` does with a negative argument**, for the RTB version the file came from. No RTB manual
  was found; bitsavers has only the separate UBASIC manual.
- **Whether ECB's one-character `INPUT` needs RETURN.** Our terminal answers on the key.
- **Who "R.E.H." is.** Probably Ralph Hopkins, who contributed the sol20.org ECB collection; not confirmed.
- **Hurkle's and Snark's first appearances** in the PCC newsletter. Our sources credit Hurkle to Bob Albrecht
  without giving an issue; Snark's original author is not named in the file, only its adapter.
