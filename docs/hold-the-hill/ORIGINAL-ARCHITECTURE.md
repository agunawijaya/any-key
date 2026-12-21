# ARTILL.BAS: how the original works

`ARTILL.BAS` is a 290-line program in IBM PC BASIC (BASICA or GW-BASIC) for the colour/graphics adapter. It is
mostly one long run of `GOTO`s with no subroutines. All line numbers below are the program's own numbers, not
positions in the file. The file we hold also ends with a stray, repeated fragment of the last few lines after the
final `END` (line 2880); it can never be reached.

## At a glance

| | |
|---|---|
| Lines | 290 numbered, including a four-line header of comments |
| Dialect | IBM PC BASIC with `SCREEN 1`, `GET`/`PUT`, `DRAW`, `PAINT`, `PLAY` and `SOUND` |
| Screen | 320 by 200 pixels, four colours, 40-column text laid over the picture |
| Field | 320 columns, one height `H(1)` to `H(320)` per pixel column |
| Players | Two, taking turns at one keyboard; no computer opponent |
| Input | Angle and speed typed together; `Y` for varying wind; `N` to stop |
| Output | Graphics, text, a start-up bugle, thuds, a hit sound |

## Line map

| Lines | What they do |
|---|---|
| 1–4 | Header comments: club, file name, author, date |
| 30–100 | The monitor check, and the refusal |
| 110–140 | The seed |
| 150–170 | Caps and Num Lock, the degree constant, `WIDTH 40` |
| 180–410 | Colour question and the instruction screen |
| 430–490 | Steady or varying wind; the difficulty level |
| 500–520 | Arrays, and the opening-side formula |
| 530–600 | The white block for craters, and the three bugle calls |
| 610–830 | Start of every battle: strengths, HUD positions, the data |
| 840–1020 | Gun columns and the two shelf heights |
| 1050–1430 | The peak and the curves |
| 1440–1510 | Drawing the ground |
| 1520–1600 | Wind, who aims, desertion |
| 1610–1870 | Drawing the guns and the HUD |
| 1890–1970 | Input, the zero check, the misfire |
| 1980–2220 | The shell's flight and what it hit |
| 2230–2560 | A miss: thud, crater |
| 2570–2670 | Near miss and the way back to the next shot |
| 2690–2880 | A hit: burst, casualties, play again |

## Control flow

```mermaid
flowchart TD
  Check["Monitor check (30–100)"] -->|"colour/graphics"| Seed["Seed from the clock (110–140)"]
  Check -->|"monochrome adapter"| Refuse["Print refusal, END"]
  Seed --> Menus["Colour question, instructions, wind and level (180–490)"]
  Menus --> Setup["Block and bugle (540–600)"]
  Setup --> Battle["New battle: strengths, totals, field, ground (610–1510)"]
  Battle --> Wind["Draw the wind (1530–1570)"]
  Wind --> Turn["Swap sides, both camps lose a man (1580–1600)"]
  Turn --> Aim["Draw guns and HUD, ask angle and speed (1620–1910)"]
  Aim -->|"5 men or fewer"| Misfire["Speed 0, straight up"]
  Aim --> Fly["Flight loop (2030–2220)"]
  Misfire --> Fly
  Fly -->|"off the field"| Next
  Fly -->|"own gun, t above 0.5"| Burst
  Fly -->|"enemy gun"| Burst
  Fly -->|"ground"| Crater["Thud, crater (2260–2560)"]
  Crater --> Near{"Within 8 columns of the enemy gun?"}
  Near -->|"no"| Next
  Near -->|"yes"| Kill["Men lost (2590–2620)"]
  Kill -->|"under 10 left"| Burst
  Kill -->|"10 or more"| Next["Next shot (2670)"]
  Next -->|"steady wind"| Turn
  Next -->|"varying wind"| Wind
  Burst["Burst, totals, play again? (2690–2870)"] -->|"not N"| Battle
  Burst -->|"N"| End["END"]
```

Two things in that picture are easy to miss. Steady wind is drawn once per battle, because only varying wind sends
the program back to the wind lines after a shot. And the play-again prompt returns to line 610, after the arrays are declared
and after the bugle, so a second battle never repeats either.

## Start-up

**The monitor check (30–100).** The program reads the BIOS equipment byte at address `&H410`. If both of its
video-mode bits are set, the machine has the monochrome adapter, and the program prints a refusal and ends. Any
other value goes on.

**Caps Lock and Num Lock (150).** It pokes `96` into the keyboard flag byte at `&H417`, which sets the Caps Lock
and Num Lock bits, so both locks are on whatever state the player left them in. The program never says why.

**The colour question (180, 450).** `0=MONOCROME 1=COLOR`, the first misspelling (see Quirks). The answer becomes
the background colour of `SCREEN 1`, black for 0 and blue for 1, with palette 1: cyan, magenta and white. The
ground is drawn in colour 1, the burst in colour 2, the crater block in colour 3.

**The instruction screen (200–410)** is plain text on the 40-column screen, then a prompt to press Return.

**Wind (430–490).** The answer is cut to its first character and compared with a capital `Y`. Anything else,
lower-case `y` included, means steady wind. Varying wind sets `Q1` and asks for a level from 1 to 20, repeating
the question for anything outside it. A steady-wind run never assigns `LEVEL`, which therefore stays 0.

**The block and the bugle (530–600).** The program draws a 15-pixel box in colour 3 in the corner, fills it, and
copies a 13 by 13 piece into the array `WINDOW`. That is the stamp used for craters (see Craters). It then plays
three phrases with `PLAY`, interleaved with one screen clear. See Sounds.

## Seeding

Lines 110 to 140 take the last two characters of `TIME$`, the seconds, and add the character codes of its two
digits. Digits run from code 48 to 57 and the tens digit of a second runs from 0 to 5, so the sum is somewhere
from 96 to 110. That sum goes into `RANDOMIZE` as a single-precision number, which reseeds the generator by
mixing its bytes into the low byte of the old seed. Only fifteen values can arrive, so only fifteen different
wars exist. A run of the listing in PC-BASIC for every one of them agrees with our engine (NOTES.md).
The seed is set once; later battles in the same run carry on down the same random sequence.

## The field generator

Each battle builds a fresh field in lines 840–1430.

1. **Shelf edges (850–860).** `X1` is a column from 53 to 112 and `X2` is a column from 198 to 257. Everything
   from column 1 to `X1` is the left shelf; everything from `X2` to 320 is the right.
2. **Gun columns (870–880).** The left gun stands in a column from 20 up to just under `X1`; the right gun from
   `X2` up to just under 300. Both guns are on the flat shelves.
3. **Shelf heights (900–1010).** Two random heights are drawn between 2 and 100. If they are exactly equal both
   become 15. Otherwise the lower becomes 15 and the higher becomes 15 plus the difference between the two. The
   lower shelf is therefore always at 15, and the higher at up to about 113.
4. **An unused draw (1050).** One more random number is drawn into `H9`, and `H9` is given a new value before it
   is ever read. The draw is wasted, but it keeps its place in the random sequence.
5. **The peak (1100–1110).** `X3` is a column from 10 columns after `X1` to 11 before `X2`, and the ground there
   is set to a height from 50 to 140.
6. **The slopes (1140–1430).** Half the height difference from each shelf to the peak is worked out. If the two
   have opposite signs, the peak is below the higher shelf, and a single cosine curve joins the two shelves
   across the whole gap, ignoring the peak. Otherwise one half-cosine curve rises from the left shelf to the peak
   and another falls to the right shelf. Since the lower shelf is 15 and the peak at least 50, the peak is never
   below both, so the field is never a valley.
7. **Drawing (1450–1510).** The shelf tops and the profile between them are drawn as lines in colour 1, and
   `PAINT` fills everything below the line.

The two cosine curves use the degree constant from line 160, which is slightly wrong, so a curve overshoots by a
fraction of a degree and its ends are off the shelves by a hair. Nothing in play shows it.

Guns are drawn at 1620–1670 as five-pixel boxes centred on the ground height of their columns.

## Wind

Line 1530 draws a base wind from –50 to +50 mph, once per battle. Line 1540 adds a spread, `LEVEL × 2 × RND – LEVEL`,
and line 1550 cuts the result down with `INT`, which rounds towards minus infinity.

- **Steady wind** never goes back to 1530 or 1540 after a shot. With `LEVEL` at 0 the spread is nothing and the
  wind is the base wind, cut down to a whole number.
- **Varying wind** goes back to 1540 after every shot, so each shot gets the same base wind with a fresh spread of
  up to `LEVEL` either way. The base stays the same for the whole battle.

A negative wind blows to the left. Line 1560 picks the arrow character: 27 (left) below 1, 26 (right) otherwise.

**The reroll-on-zero loop.** Line 1570 sends the program back to 1540 when the wind comes out as 0. With varying
wind that draws a new spread and cures it. With steady wind, nothing changes between the two passes, since the
random number is drawn at 1540 but is multiplied by `LEVEL`, which is 0, and the base wind is not redrawn; so
the program loops for ever. A base wind from 0 up to just under 1 leads to it, about one battle in a hundred.
None of the fifteen reachable wars hits it.

## The turn

**Who aims.** The variable `N` is the side to move, 1 for the left and 2 for the right. Line 1580 swaps it before
every shot. The first value comes from line 520 (see Quirks).

**Desertion (1590–1600).** One man leaves each company before each shot. Companies are set at 101 at the start
of a battle (650–660), so the first shot is fired with 100 on each side, as the instructions say.

**The HUD (1690–1870).** The text screen is 40 columns wide.

| Row | Column | What |
|---|---|---|
| 1 | 2 and 25 | Headings, one for each company |
| 1 | 19 | The word for wind |
| 2 | 14 and 37 | Men remaining in the left and right company, three digits |
| 2 | 18 and 21 | The wind speed, and its unit |
| 3 | 20 | The wind arrow |
| 2 | 4 and 27 | The last angle and speed that side typed |
| 3 | 3 and 26 | Where the player types |

The unit "mph" in the wind display is the program's wording, and the `ABS` of the wind is what is shown, so the
direction is read from the arrow alone.

**Input (1890–1920).** `INPUT E$,V$` reads two items as text, and `VAL` turns them into numbers. If either one
is 0, line 1910 sends the program back to clear the prompt and ask again. That refuses a typed zero, and also
any text that is not a number, with no message. The typed pair is kept for next time. Speed is divided by ten in
line 1930.

## The misfire

Line 1940 lets a company fire only if it has more than five men. With five or fewer the program replaces what
was typed: the angle is 90 degrees, the speed is 0 and the wind is 1 mph. The shell has no speed. It drops from
the gun's own height and, in the second step, is again within one column of its own gun after t passes 0.5, so
the gun destroys itself (lines 2200 and 2710). The company's remaining men are then counted as casualties. The
help text promises a misfire for "less than 5"; the code needs five or fewer, so it is one man earlier.

## The flight loop

Lines 1980–2220 fly one shell. The side's angle is turned into an angle from the vertical (`90 – E`), which is
mirrored for the right-hand gun, so the same typed angle is a mirror image on the other side. Speed is the typed
value over ten. Horizontal speed `V1` and vertical speed `V2` are split with sine and cosine and the degree
constant (see Quirks).

Each step does the following.

1. Time `T` goes up by 0.3 (2090). From the second step the dot drawn on the last step is erased (2110).
2. The horizontal speed is nudged by the wind: `V1` gains `(V1 + W) ÷ 1500` (2120). It includes the shell's own
   speed, so the shell gains a little speed every step instead of losing it.
3. The column is the launch column plus `(V1 + W ÷ 50) × T` (2130), worked out from the launch point each time,
   not added up. A column below 1 or above 320 means the shell is lost: the program goes to the end-of-shot
   lines (2140).
4. The height is the launch height plus `(V2 – T ÷ 2.5) × T` (2160). That is gravity, a constant pull of 0.8
   units per step squared.
5. The shell is plotted as one pixel (2170). If it is a whole unit or more above the ground at its column (a
   fractional column is rounded to the nearest, the way BASIC rounds subscripts), the loop goes round again (2180).
6. Otherwise the shell is at the ground, and the program asks what is there (2200–2220).

What it asks:

- **Own gun** (2200): within one column of the firing gun's column **and** `T` above 0.5. The delay stops the
  first step from "hitting" the gun it just left. The result is a hit on the firer.
- **Enemy gun** (2210): within one column of the other gun's column, with no guard on `T` at all. A shell whose
  first step lands on the enemy gun counts.
- **Too early** (2220): any other landing before `T` has reached 0.5 is ignored and the shell keeps flying, so a
  very flat shot can start inside the ground and still get out.
- **Anything else** is a miss.

Note that the program checks for a gun only when the shell is at the ground. A shell that passes above a gun
does nothing.

## Craters

A miss goes to line 2240, which sorts it into three cases.

- **Near the edges.** Columns below 6 or above 314 get no crater (2240–2250). A near miss may still follow.
- **Anywhere else.** A thud: `SOUND 179,3` (2260). The program then draws the ground line over columns `X–3`
  to `X+3` in the background colour (2270–2300), which wipes the old surface line.
- **Very low.** If the shell hit at a height below 9 (`TMY`, which is 195 minus its height, above 186), the
  crater is skipped (2310–2320). The wiped stretch of line stays wiped.

The crater itself (2340–2560):

1. **GET/PUT.** `PUT (X-6,TMY),WINDOW,PRESET` stamps the earlier solid colour-3 block with `PRESET`, which inverts
   its colours. Solid 3 inverted is 0, so this is a rectangle of background, 13 columns wide, on the point of
   impact. It is how the program erases a piece of the hill.
2. **The profile.** Seven columns lose height: 1, 2, 3.5, 4, 3.5, 2 and 1 units from `X–3` to `X+3`, a bowl 17
   units in total depth and always the same shape.
3. **Repaint.** The surface line is drawn again from 12 columns left to 12 right, clamped to the field (2430–2500).
   For columns `X–2` to `X+2`, two `PAINT` calls fill under the new line in colour 1, bounded by colour 1
   (2510–2560).

Nothing remembers where a crater is: the field is the array `H`, and the picture is a drawing of it. Nothing
limits the digging either, so repeated shots can lower a hill, as the instruction screen says, and the height can
fall below zero.

## Near misses

Whether or not a crater was dug, line 2570 checks the distance from the shell's column to the other company's gun.
**More than 8 columns away does nothing.** Within 8 the other company loses men.

The number lost (2590–2600) is the company's men divided by twice the distance in columns, rounded down. That
means a shot one column away costs about half the company, four columns away about an eighth, and eight columns
away about a sixteenth. A company of 100 loses 12 men at four columns. Remember that anything under one column is
a hit and never reaches this formula, so the divisor is never zero.

The loss is taken from the company and added to its casualty total (2610–2620). Then:

- **Under 10 men left** counts as a destroyed company: the program takes the hit path (2640 goes to 2690).
- **Otherwise** the second thud sounds, `SOUND 179,5` (2660), and the battle goes on.

## The hit

Both the direct hit and the "under 10" case end up at 2710, and so does the self-hit.

1. **The burst (2710–2730).** The program plots a point at the shell's position in colour 2, then `DRAW` traces a
   closed outline from there: up and to the left, along a zigzag running to the right, and back down. By our
   reading it is a wedge with its point at the impact, about 32 pixels wide and 15 tall, with a serrated top edge.
   `PAINT` fills it in colour 2, which on palette 1 is magenta. The `DRAW` string ends with a colour switch, so
   which colour the outline itself takes may depend on the interpreter; we did not check it on the original
   machine. For a near-miss kill the burst is drawn where the shell fell, not on the gun.
2. **Casualties (2740–2800).** Rows 1 to 3 are cleared and a line gives both casualty totals. The whole remaining
   company of the side that lost its gun is added to its total, on top of anything lost to earlier near misses.
3. **The play-again prompt (2830–2870).** One character is read. Only a capital `N` ends the program (2880). Anything else,
   lower-case `n` included, prints a "please wait 5 seconds" message and starts another battle at line 610. No
   code waits.

## Who opens the next battle

The variable `N` carries over between battles, and line 1580 swaps it at the start of the next one. What it holds
at the end depends on how the battle ended, and the three endings do not agree.

| Ending | Who opens the next battle |
|---|---|
| A direct hit on the enemy gun | The side that lost its gun |
| A shot on the shooter's own gun, or a misfire | The side that fired it, which lost its gun |
| A near miss that leaves the other company under 10 | The side that fired the shot, which won |

The first two give the opening to the loser. The third gives it to the winner, because it skips the swap at line
2820. The listing says nothing about intending that. The very first battle always opens with the right gun.

## Quirks

- **The first side always the same (520).** The line looks as if it flips a coin: it uses `–1` raised to a random
  whole number. BASIC raises to a power before it applies the minus sign, so the result is always `–1`, and the
  `N` that comes out is always 1. The swap at 1580 turns that into 2, and the right gun opens every war. The
  random number is still drawn, so it still moves the random sequence on by one.
- **The transposed degree constant (160).** Degrees to radians is 0.017453293. The listing has 0.017745329, two
  digits swapped. The constant is about 1.7% too large. Because the program measures from the vertical, every
  angle from the vertical is stretched by that much, by at most about 1.5 degrees, and a shell leaves a little
  flatter than the number typed. The effect is small enough that nobody would notice it and large enough to
  matter when closing on a gun, and the same error bends the terrain curves.
- **The running total that is zeroed (630–640).** The instructions promise a running total of strength kept
  between battles. But the play-again prompt returns to line 610, which resets both totals to zero and both companies to 101.
  Nothing is kept.
- **The zero-wind hang (1530–1570).** See Wind.
- **The dead `DATA` (620, 710–760).** Eight values are read into `B1` and `B2`, which nothing reads again. Also
  never used: `E3`, `V3` (set to 0 and one is negated), `TOP`, `TMPX` and `TMPY`, the drawn-and-replaced `H9`, and
  a test for column 321 inside a loop that stops at 320 (1310).
- **Misspellings.** The title says "ARTILLARY"; the colour question says "MONOCROME"; the comments spell terrain,
  explosion and acceleration as "TERAIN", "explotion" and "accelerarion"; and the instructions say a miss
  "leaves" craters.
- **The help text and the code disagree** about the misfire, by one man (see The misfire).
- **A scalar and an array share a name.** `V1` is both the array of last speeds and the shell's horizontal speed.
  BASIC keeps them apart, so nothing breaks.

## Sounds

- **The start-up call (570–600).** Three `PLAY` calls, in background mode so the program carries on drawing: a
  short rising bugle figure at a quick tempo, then two phrases of repeated notes, one after another, ending in a
  long falling note. They sound once, because the play-again prompt skips them.
- **A miss (2260).** `SOUND 179,3`: a low tone of 179 Hz for three clock ticks, about 0.16 seconds.
- **A near miss that was not fatal (2660).** The same tone for five ticks, about 0.27 seconds.
- **A hit (2700).** One `PLAY`: three short low-octave notes, all the same pitch, separated by rests. It is
  played on direct hits and on kills by near miss, and not on a self-hit.

Everything is a thud or a bugle; there is no shell whistle and no sound for a shell lost off the edge.

## Playing the original

The program runs on an IBM PC with the colour/graphics adapter and BASICA or GW-BASIC. In PC-BASIC, a free
GW-BASIC interpreter, it runs as it stands and was run for every one of its fifteen seeds to settle how our
engine should behave: 1,579 shots in 296 battles, with no disagreements (NOTES.md). Inside Hold the Hill the
**1982** mode plays it turn for turn, in our own words.

## Sources

- The listing, read line by line.
- The IBM PC BASIC reference for `RANDOMIZE`, `PLAY`, `SOUND`, `GET`, `PUT` and `DRAW`.
- PC-BASIC 2.0.8 running the listing for every start-up seed ([NOTES.md](NOTES.md)).
