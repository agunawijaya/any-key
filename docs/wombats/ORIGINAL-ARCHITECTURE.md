# WOMBAT.BAS: how the original works

`WOMBAT.BAS` is a 325-line program in IBM PC BASIC (GW-BASIC or BASICA) that writes word problems. It was printed in
Creative Computing in October 1981 (written by Michail Potts, adapted to the IBM PC by Patrick Leabo). It declares every
variable that does not end in `$` to be a 16-bit whole number (`DEFINT A-Z`), asks the player for names of people and
things, and weaves them into short arithmetic stories of four kinds: adding, subtracting, multiplying and dividing. A
wrong answer offers a guided walk through the problem, and every ten problems the program prints an inventory with a
score. All line numbers below are the program's own numbers, not positions in the file. The program is one long run of
`GOTO`s with a handful of subroutines, and it ends by chaining to a menu program that is not part of the listing.

## At a glance

| | |
|---|---|
| Lines | 325 numbered, including a four-line header of remarks |
| Dialect | IBM PC BASIC, `DEFINT A-Z`, 80-column text, `COLOR 7,0` (light grey on black) |
| Screen | Text only; every problem starts with a clear screen and a banner |
| State | About thirty variables; one array of ten inventory rows, one of six set objects |
| Players | One |
| Input | One key at a time through `INKEY$` (menu, help offer, operation, answer digits, continue); lines through `INPUT` (the limit, numeric answers, the hint walk); and a hand-made word reader that is its own subroutine |
| Output | Text, and a framed inventory every ten problems |
| Random numbers | `RND(1)` from the Microsoft BASIC generator, seeded from the clock's seconds, twice |
| Length of a game | Ten problems, then "more or quit"; quitting early is allowed after every right answer |

## Line map

| Lines | What they do |
|---|---|
| 1000–1040 | Remarks: title, author, magazine, the two ports |
| 1050–1100 | Screen set-up, `DEFINT`, the arrays, the first `RANDOMIZE`, two strings of spaces |
| 1110 | The banner subroutine: clear the screen, print the title |
| 1120–1160 | Title screen, second `RANDOMIZE`, the menu, one key read with `INKEY$` |
| 1170–1280 | The limit (1190–1210), the five objects (1220–1250), the default game (1260–1270), the stand-in person (1280) |
| 1290–1340 | The introduction and the wait for Enter |
| 1350–1400 | The player's name |
| 1410–1480 | The head of the main loop: operation, maybe a new person, numbers, object and story |
| 1490–1510 | Picks the operation |
| 1520–1600 | Picks the two numbers |
| 1610–1670 | Asks the player for an object |
| 1680–1730 | A wrong answer, the offer of help, the count of unaided tries |
| 1740–1770 | The hint walk, first and second number |
| 1780–1940 | The hint walk, the operation question |
| 1950–2020 | The explanation of the right operation and the yes-or-no question |
| 2030–2130 | The sum again, and the digit-by-digit answer reader |
| 2140–2220 | The verdict after a hint walk and the pause |
| 2230–2280 | A right answer: the tally and the continue-or-quit key |
| 2290–2380 | The inventory row for the problem, and the next problem |
| 2390–2550 | The inventory, the score, "more or quit", the farewell, the early quit |
| 2560–2870 | The keyboard routine: reads a word, swaps its case, judges it |
| 2880–2920 | The capital check |
| 2930–2980 | The digit reader |
| 2990 | Prints `T$` |
| 3000–3120 | Asks for a person's name and a he or a she |
| 3130–3270 | Rolls for an object |
| 3280–3290 | The problem header and the jump to the right story |
| 3300–3480 | The five addition stories |
| 3490–3680 | The five subtraction stories; 3530 is a small plural subroutine and 3680 asks the question |
| 3690–3970 | The five multiplication stories |
| 3980–4220 | The five division stories |
| 4230 | A subroutine that moves the cursor and is never called |

## Control flow

```mermaid
flowchart TD
  Boot["Set-up and seed (1050-1140)"] --> Menu["Menu: one key, 0 is the default game (1150-1160)"]
  Menu -->|"1 to 9"| Limit["Largest number, 1 to 443 (1190-1210)"]
  Limit --> Five["Five objects (1220-1250)"]
  Menu -->|"anything else"| Default["Four operations, largest 9, five fixed objects (1260-1270)"]
  Five --> Intro["Introduction, Enter (1290-1340)"]
  Default --> Intro
  Intro --> Name["Player's name (1350-1400)"]
  Name -->|"rejected"| Rules["Rules again, then Enter (1370)"]
  Rules --> Name
  Name --> Head["New problem: operation (1490), one time in three a new person (1410-1430)"]
  Head --> Numbers["Numbers (1520-1600)"]
  Numbers --> Pick["Object roll (3130-3270)"]
  Pick --> Story["Header and story (3280-4220)"]
  Story --> Ask["Question and answer (3680)"]
  Ask -->|"right"| Right["Tally, Enter or quit (2230-2280)"]
  Ask -->|"wrong"| Offer["Wrong answer: help? (1680-1700)"]
  Offer -->|"capital N, tries 1 and 2"| Ask
  Offer -->|"any other key, or the third N"| Walk["Hint walk (1740-2130)"]
  Walk --> Verdict["Verdict, pause (2140-2220)"]
  Right -->|"Enter"| Row["Inventory row (2290-2380)"]
  Right -->|"other key"| Quit["Early quit (2550)"]
  Verdict --> Row
  Row -->|"fewer than ten"| Head
  Row -->|"tenth"| Inv["Inventory and score (2390-2490)"]
  Quit --> Inv
  Inv -->|"Q"| Bye["Farewell, chain to the menu program (2520-2530)"]
  Inv -->|"any other key"| Head
```

Three things in that picture are easy to miss. The hint walk never returns to the question: its last act is to print the
correct answer and hurry on to the next problem. The "more" branch goes back to line 1410, so a second round carries on
with the same player, the same person and the same running tally; only the inventory rows and the row counter are
cleared. And a right answer that ends the session (any key but Enter at line 2280) skips line 2340, the line that
writes the problem into the inventory, so that last problem is counted in the score but missing from the list.

## Variables

Everything without a `$` is a 16-bit integer: whole numbers from -32768 to 32767, with assignments rounding (halves
away from zero) and overflow stopping the program.

| Variable | Meaning |
|---|---|
| `NL` | How many operations are in play: 1 add only, 2 add and subtract, 3 up to multiply, 4 all |
| `NMX` | The largest number a problem may use |
| `RO$(1..5)` | The five set objects; slot 0 is only ever written to |
| `A$` | The player's name |
| `P1$`, `SX$`, `PS$` | The person in the story, "he" or "she", and "his " or "her " with a trailing space |
| `NO` | The operation of this problem, 1 to 4 |
| `N1`, `N2`, `CA` | The two numbers and the answer |
| `OB$` | The object this problem counts |
| `S1$`, `S2$`, `V$`, `QU$` | The story's two parts, a clue for the hint walk, and the question |
| `AR`, `WA` | Right and wrong tallies, kept across rounds |
| `NR` | Row of the inventory, 0 to 9 |
| `K9` | Unaided tries used (see Quirks) |
| `FP` | The error code for this problem |
| `R$(0..9)` | The inventory rows; `NT` is the last one printed |
| `T$`, `NF`, `CF`, `MF` | The word the keyboard routine returns, its verdict, the capital check's verdict, the digit reader's end flag |

## The interesting parts

### Seeding

Lines 1070 and 1140 each execute `RANDOMIZE VAL(RIGHT$(TIME$,2))`: the clock's seconds, 0 to 59, read twice with
nothing drawn in between. In this BASIC `VAL` of a string of digits is a whole number rather than a single, and
`RANDOMIZE` treats whole numbers its own way: it keeps the old generator state's low byte, takes one step of the
generator, then adds the number times 4,455,680 (modulo 2^24). Run twice, that gives sixty different starting states,
and so sixty different games. A freshly loaded program starts from state 5,228,370.

### The keyboard routine

Lines 2560–2870 read one word. Every keystroke arrives through `INKEY$` and is echoed with `PRINT`, so the player sees
what the program sees. The code swaps the case of every letter: lower case becomes capitals and capitals become lower
case. Digits, space and the signs between them are left alone. Five other things follow from how it is written.

- **Typing what you mean fails.** A capital letter typed arrives as a small one, so an honest `Sienna` becomes `sIENNA`.
  To get a name that starts with a capital, the first letter has to be typed small and the rest in capitals.
- **"he" and "she" must be typed in capitals.** The comparison at line 3070 is against the swapped string.
- **The delete key prints a character.** Line 2720 prints character 8 and shortens the word. On the PC `PRINT` does not
  treat 8 as a backspace; it draws the glyph (an inverse bullet) and moves on, so each press of delete leaves a mark
  and takes a letter out of the word without removing it from the screen. This was seen in PC-BASIC, whose author
  tested it against the real thing; I have not seen it on hardware.
- **Words are cut at 16.** At 17 characters or more the program says the word is too long and asks again.
- **Enter is not echoed.** The routine ends with one `PRINT`, which supplies the line break.

The vowel count follows. It looks at the word one character at a time against five small letters and counts matches.
Because it runs after the swap, it counts the vowels the player did not capitalise.

```mermaid
flowchart TD
  Word["Word read, case swapped"] --> Long{"17 characters or more?"}
  Long -->|"yes"| TooLong["Too long: ask again (NF = 2)"]
  Long -->|"no"| Count["Count the small a, e, i, o, u"]
  Count --> Short{"Fewer than 5 characters?"}
  Short -->|"yes"| One{"At least one vowel?"}
  One -->|"yes"| Fine["Accepted (NF = 0)"]
  One -->|"no"| Nonsense["Nonsense (NF = 1)"]
  Short -->|"no"| Quarter{"Vowels at least INT(length / 4)?"}
  Quarter -->|"yes"| Fine
  Quarter -->|"no"| Nonsense
```

An empty word has no vowels and is nonsense. For a name or a person, nonsense and too long both send the player back.
For the five set objects at the start, only "too long" is refused, so nonsense there is accepted silently, even an
empty word.

### The capital check

Lines 2880–2920 keep the word's first character and compare its code with 90. Below 90 counts as a capital. So the
capital letters A to Y pass, and so do digits, spaces and punctuation, but a capital Z (code 90) does not. A name
starting with Z has to be typed in a way that makes it arrive as a lower-case letter, which also fails: no name
starting with Z gets through at all. The check destroys the word it is looking at; the callers copy it first.

### Numbers

Line 1500 draws the operation, `INT(NL*RND+1)`. Line 1530 draws a first number from 1 to `NMX`. Then:

| Operation | Second number | Notes |
|---|---|---|
| Add | `INT(NMX*RND)`, 0 to `NMX-1` | Can be 0 |
| Subtract | `INT(N1*RND)`, 0 to `N1-1` | Lines 1580–1590 try to nudge small results and change nothing; the answer is at least 1 |
| Multiply | Both numbers are drawn again: `N1` from `INT(NMX/2*RND)` and `N2` from `INT(NMX/3*RND)`, a `N2` of 0 made 1 | The first draw is wasted but still consumes a random number; `N1` can be 0 |
| Divide | As multiply, then `N1` is replaced by `N1*N2` | So the quotient is always a whole number |

**Why 443.** Line 1200 refuses anything above 443. The product of the two multiplication draws is the largest number
the program must hold in a 16-bit integer. `INT(443/2*RND)` is at most 221 and `INT(443/3*RND)` is at most 147, and 221
times 147 is 32,487. The division stories' first two stories add `N1/N2` to `N1` and then divide by `N2+1`; the new
`N1` is at most 221 times 148, or 32,708, which still fits. The limit is conservative by one. At 444 the half is 222, and
`INT(222*RND)` never reaches 222 because `RND` is below 1, so 444 is also safe. The first limit that can overflow is
445: `INT(445/2*RND)` can be 222 and `INT(445/3*RND)` can be 148, and 222 times 148 is 32,856. Checked in PC-BASIC with the
largest value `RND` can return, 0.99999994: 444 gives 221 and 147, 445 gives 222 and 148.

**Divisions are always whole.** The quotient `N1/N2` is only ever taken of a product built by line 1560, so it is
exact. Line 3980 sets the answer, and the first two stories then add the answer to `N1` (the person who shares counts
as one more sharer) and divide by `N2+1`, which is exact again because `N1` is now a multiple of `N2+1`. No division in the program ever has a remainder, and the
player is never asked for a fraction. A division can have 0 as its first number.

### The object roll

Line 3130 rolls `N` from 1 to 20. Line 3140 sends it through an `ON N GOTO` with sixteen targets; line 3150 has a second,
four-target `ON N GOTO` that was meant to take 17 to 20. But the first `ON` falls through for a number beyond its list,
and the second does too, because it is given the same 17 to 20 and not 1 to 4. Both fall to the line after them, which
is the first fixed object. The table works out like this.

| Rolls | What happens | Chance |
|---|---|---|
| 1, 5, 9, 13 | Asks the player for an object | 20% |
| 3, 7, 11, 15 | Takes a random one of `RO$(1)` to `RO$(5)` | 20% |
| 2 and 17 to 20 | The first fixed object | 25% |
| 4, 6, 8, 10, 12, 14, 16 | One fixed object each, seven in all | 5% each |

Two more fixed objects are written at the end of the table (lines 3240 and 3250) and can never be reached. Verified
in PC-BASIC by 8,761 recorded events: every roll from 17 to 20 gave the same object as a roll of 2.

When an object is asked for, line 1650 draws one random number into `XN` and then does `ON NX GOTO`, a variable that
was never set. `ON 0 GOTO` falls through, so the line meant to skip using the object a third of the time never does.
Line 1670 then stores the object in `RO$(INT(5*RND))`, a slot from 0 to 4, while the list is read from 1 to 5. A fifth of
the time the player's object goes into slot 0, which nothing reads, and slot 5 is never replaced. A request that fails
the nonsense check is turned away with its own message, so "I never heard of it" is reachable (by a word with too few
vowels), though the program cannot know what it has not heard of.

### The stories

The story is picked by a second roll. Addition cuts it, `INT(1+5*RND)`. The other three round it: `N=5*RND+1` into an
integer variable gives 1 to 6, and a 6 has no target, so the `ON N GOTO` falls through to the next line, which is the
first story. The rounding makes every story equally likely (the first gets a tenth from a 1 and a tenth from a 6).

| Operation | Five story shapes | How the numbers are used |
|---|---|---|
| Add | Takes N1 along and finds N2 more; owns N1 and is given N2; a machine makes N1, then N2; buys N1, then N2; finds N1 and wins N2 | `CA = N1 + N2` |
| Subtract | Gets N1, loses N2; makes N1, gives N2 away; carries N1, N2 roll away; finds N1, a sibling takes N2; given N1, gives N2 back | `CA = N1 - N2` |
| Multiply | N1 boxes of N2; N1 tickets of N2; N1 spheres each giving N2; N1 cans with N2 each; N1 holes with N2 each | `CA = N1 * N2` |
| Divide | N1 shared among N2 plus one; likewise at a tea party; N1 seeds at N2 a hole (holes needed); N1 days, N2 made (days each); N1 caught in N2 traps (per trap) | `CA = N1 / N2`; the first two add the share and use `N2+1` |

The division stories 3, 4 and 5 ask for a different thing than "how many each have now" and do not go through the common
question builder. The third replaces the object with a word for seeds, so the object changes for the rest of the problem
and the inventory. Two lines (4040–4050) that would end a story with a greedy child are never reached, because the first
division story ends with a jump that skips them; and the question variable they set, `QU`, is spelled without the `$`.

Singular and plural are handled by comparing a number with 1, story by story, so some stories get "1 apples" right and
others get it wrong. In two multiplication stories the clue variable for the plural is misnamed (`V1$` for `V$`), so
"sphere" and "can" are never made plural in the hint. A few stories glue a comma to the next word with no space.

### The hint walk

A wrong answer adds to `WA` and asks whether the player wants help. Only a capital N says no; every other key
(including a small n, Enter, and Space) says yes. A no gives another try at the same question and takes the wrong answer
back: `WA` goes down again. The count `K9` goes up each time; at 3 the program stops asking and starts the walk. `K9`
returns to zero only when a problem is answered right (line 1470), not at the end of a walk. After the first forced
walk `K9` is 3 or more for good, and the test is "equals 3", so a later run of N presses never forces help again until
a right answer resets it.

The walk is three questions with a running error code `FP` (reset to 0 at the start of each problem):

1. The first number: wrong adds 1, and the program says to read the first part again, then prints a string variable
   (`SQ$`) that nothing ever sets, so a blank line follows. Repeats until right.
2. The second number: wrong adds 10, and the program reprints the second part of the story. Repeats until right.
3. The operation, one key, capital letters only (the list of operations shown stops where the player's own limit does).
   A wrong letter adds 100 times the letter chosen, and the program explains the right operation with the clue and asks
   a yes-or-no question whose answer only matters for what it prints: anything not starting with a capital Y gets a
   gentle contradiction. On an addition, a Y stands in for A. Any other key is echoed and then a character 8 is printed
   after it, so the keys pile up on the line.

Then it shows the sum again, recomputing the answer from `N1` and `N2` as the story left them, and reads the answer
digit by digit. A wrong answer adds 1000 times the operation. Either way the program pauses for a counting loop of 2,001
passes and moves on to the next problem without waiting for a key, so the correct answer is on screen only for as long
as that loop takes. A hint walk never adds to `AR`.

The digit reader accepts digits and Enter. A first key of Enter is printed and read as the answer, 0, but the routine
still waits for one more digit or Enter and throws it away. An answer over 32,767 stops the program with an overflow at
line 2130, as does a number typed at any `INPUT` that cannot be held in an integer. A line with a comma in a numeric
`INPUT` makes the program ask again; so does a letter; a decimal is rounded.

### The inventory

Every problem finished writes one row (line 2340): the object's name made plural, spaces to column 20, the first
number, the sign, the second number, an equals sign and the answer, plus a `<` and the error code when it is not 0.
After the tenth, or an early quit, the screen is cleared and the rows are printed between two lines of percent signs,
then the counts, then the score, `INT(100*(AR/(AR+WA)))`. From 90 up the program adds a compliment with the player's
name, and from 95 up an extra word in front of it; below 90 there is neither. The tallies are never reset, so the score
is for the whole session.

The score is single-precision arithmetic cut to a whole number; checked against PC-BASIC for every right and wrong count
up to 60 and 60: no differences. `Q` or `q` ends the program with a farewell and a counting loop, then a `CHAIN` to
a program named MENU, which was part of a disk this listing came from and is not here. Anything else begins the next
round.

## Quirks and bugs

What the program does that its author probably didn't intend. All of these were reproduced by running the listing in
PC-BASIC 2.0.8, with `RANDOMIZE` fed a fixed clock and a trace line added at each decision (fifty typed sessions,
8,761 events; 19 of the sessions, 2,787 events, are in `tests/fixtures/wombats-1981.json`).

| # | What happens |
|---|---|
| 1 | The keyboard routine swaps the case of every letter, so names must be typed with a small first letter and the rest in capitals |
| 2 | The vowel count only counts small vowels, so it rejects the capitalised words the swap makes out of honest typing |
| 3 | A capital Z fails the capital test, a digit passes it |
| 4 | "he" and "she" must be typed in capitals |
| 5 | Only a capital N declines help; after the first forced walk help is never forced again until a right answer |
| 6 | The first hint prints a variable nobody set, so the line is blank |
| 7 | The line meant to use an object only sometimes (`ON NX`) always uses it, and a random number is wasted |
| 8 | The player's object is stored in slot 0 to 4 and read from 1 to 5 |
| 9 | Rolls 17 to 20 land on the first fixed object, and two fixed objects can never be chosen |
| 10 | The third division story overwrites the object with a word for seeds |
| 11 | Multiplication and division draw `N1` twice, wasting a draw; zero is a legal first number |
| 12 | 443 is one under the real limit, which is 444 |
| 13 | Leaving after a right answer drops that problem from the inventory |
| 14 | A hint walk ends without waiting; the correct answer is on screen for the length of a loop |
| 15 | The delete key prints a glyph; a wrong operation key leaves one behind |
| 16 | Some stories forget a space after a comma, one hint omits half its facts, and two hints never get a plural |
| 17 | An answer or number past 32,767 stops the program with an overflow |
| 18 | Each call of the keyboard routine first rebuilds the inventory row of the problem in progress from stale values. Harmless: the row is rebuilt properly at line 2340 |
| 19 | The menu accepts any key; a letter or a space is a zero, which is the default game |
| 20 | The message strings contain a few misspellings (a "tie" for "the" in a hint, a "menory" in the length warning, "comming" in the inventory heading, "trys", and "soucer" in a story); the player's capital-letter rebuke ends in a stray letter and a stray digit |
| 21 | Dead code: 1430 (the person routine always returns a clean verdict), 1480, 3150's targets 3240 and 3250, 4040–4050, 4230 |
| 22 | `POKE 106,0` at lines 1050 and 2260 comes from another machine; PC-BASIC ignores it, and I do not know what it does on real hardware |

Evidence for 1 to 15 and 17 is in the recorded sessions; 12 comes from the arithmetic check in
`scripts/check-wombats-1981.ts`.

## Playing the original

The listing runs unmodified in PC-BASIC (<https://github.com/robhagemans/pcbasic>): load it and `RUN`. The program expects an
80-column colour or text screen and does nothing with sound. Press 0 for the standard game, or a digit from 1 to 4
for the largest operation to include, give a largest number and five objects, press Enter at the introduction and type
a name starting with a small letter and the rest in capitals. Answers to the story questions are typed as whole numbers
with Enter; the hint walk asks for the first number, the second number, and one capital letter. After ten problems
the inventory appears; Q leaves, any other key goes on. The program stops with an error if it chains to a menu program
it does not find, which is how every session in the fixtures ended.

## Sources

- The listing, read line by line.
- PC-BASIC 2.0.8 running a copy of the listing, with the clock replaced and trace lines added, for every statement above
  that says "checked" or "reproduced" (scratch work outside the repository; the results are in
  [tests/fixtures/wombats-1981.json](../../tests/fixtures/wombats-1981.json)).
- `lib/hold-the-hill/basic.ts`, for the way this interpreter seeds and steps the generator.
