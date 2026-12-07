# Mugwump & Co.: notes

The lab book: what we checked in the three 1970s hide-and-seek programs, what their quirks do, and the
simulations behind our rules. The numbers are reproduced and locked by `scripts/check-mugwump-co.ts`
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
    mugwumps in the same places (later hunts differ, because the sequence moves on). Other dialects seed
    differently; see Open questions.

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
8. **No `RANDOMIZE`**, with the same consequence as in Mugwump.

### Snark

1. **Source.** The opening remarks (lines 10 to 130) name the file `SNARK.ECB`, last changed on 1 August 1977 by
   "R.E.H.", from People's Computer Company, Menlo Park, California, adapted to RTB BASIC by Lee A. Richards.
2. **Dialect.** Line 100 clears the screen with a control string and positions the cursor with a `CURSOR`
   statement, and the `INPUT (1,100)` form on lines 200, 940 and 1010 is not Microsoft BASIC. This is a
   machine-specific dialect.
3. **`RANDOMIZE` is commented out** (line 140).
4. **Rules** are optional (lines 190 to 240) and come with an empty 10 by 10 grid of dots, numbered 0 to 9 on both
   axes (lines 300 to 340).
5. **Hiding** (lines 530 and 540): x is `INT(10*RND(-3))` and y is `INT(10*RND(-2))`: random calls with
   **negative arguments**.
6. **The guess** is a grid point and a radius. Coordinates must be whole numbers (lines 620 to 670), but their range
   is not checked. The radius must be a whole number, zero or more (lines 700 to 760); a bad one is asked for again.
7. **The clue** (lines 680 and 790 to 860) compares the squared distance with the squared radius: the snark is
   inside, outside or on the circle. Comparing squares keeps "on" exact.
8. **Radius 0 is a guess** (lines 770 and 780): on the snark's cell it wins; anywhere else it falls through to the
   comparison and says "outside".
9. **No limit on guesses.** A counter starts at 1 and goes up after every miss, so the winning message counts the
   winning guess too (lines 580, 870 and 910).
10. **Playing again** jumps back to line 530 and hides the snark with the same two calls.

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
| **Negative random arguments** | Snark hides with `RND(-3)` and `RND(-2)`. In Microsoft BASIC a negative argument reseeds the generator from that number, so the result is the same every time: the snark would hide in the same place in every game, replays included. | Snark 530, 540 | Not kept; 06b decides what the 1970s mode shows |
| **Endless hunts** | Mugwump and Hurkle start a new hunt as soon as one ends; neither has a way out. | Mugwump 630, Hurkle 470 | Our results screen offers Play again, Game menu and Back to the Hall |
| **Radius 0 says "outside"** | A zero-radius guess on the wrong cell is reported as outside the circle, which is true but a little odd. | Snark 770 to 840 | For 06b |
| **"On the circle"** | The snark can only be on a whole-number circle when its distance is a whole number, so "on" is rare and very informative. | Snark 790 to 860 | For 06b |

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
- the 1973 Mugwump's careful mean leaves 4.8 to 6 tries, or the careful Snark hunter ever needs more than 8.

## Open questions

- **RTB BASIC's `RND` with a negative argument.** In Microsoft BASIC it reseeds and returns the same number every
  time, which would hide the snark in one fixed place. We found no manual for the RTB BASIC that Snark was adapted
  to, so we don't know whether it behaved that way. A scanned RTB BASIC manual would settle it.
- **What the `.ECB` file name stands for**, and which machine the cursor statement belonged to.
- **Hurkle's and Snark's first appearances** in the PCC newsletter. Our sources credit Hurkle to Bob Albrecht
  without giving an issue; Snark's original author is not named in the file, only its adapter.
