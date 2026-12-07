# Bullseye (BULLSEYE.BAS): how the original works

*Bullseye* is 37 numbered lines of Microsoft-style BASIC for a text terminal. It keeps four arrays and a handful of
variables, reads everything with `INPUT`, prints everything with `PRINT`, and decides every dart with one call to
`RND`. There is no graphics, no timing and no skill: the player's only choice is which of three throws to make.

## At a glance

| | |
|---|---|
| Lines | 37 (numbered 5 to 360) |
| Dialect | Microsoft BASIC as printed in *BASIC Computer Games* (1978) |
| Machine | Any microcomputer of the day with a terminal |
| Input | The number of players, their names, a throw number per turn |
| Output | A title, a table of the three throws, one line per dart with the running total, the winners |
| Data | `A$(20)` names, `S(20)` scores, `W(10)` winners' seat numbers, `M` the winner count, `R` the round |

## Line map

| Lines | What they do |
|---|---|
| 5–90 | The title, the publisher's line and a short explanation, with a table of the three throws and what to expect from each |
| 100 | Sizes the arrays and clears the scores |
| 110–140 | Asks for the number of players, then each player's name |
| 150 | Starts a round: counts it and prints its number |
| 160–180 | For each player: asks for a throw, refusing anything below 0 or above 3 |
| 190 | `ON T GOTO 200, 210, 200`: the branch to the throw's thresholds |
| 200, 210, 220 | Four thresholds per throw: fast, controlled, underarm |
| 230–280 | One random number, compared from the bullseye outwards; prints the ring |
| 290 | Adds the points, prints the total, next player |
| 300–330 | After the round: every player at 200 or more goes into the winners' list; no winners, next round |
| 340–360 | Names every winner with their score and ends |

## Control flow

```mermaid
flowchart TD
  Start["Title and throw table (5-90)"] --> Players["Ask how many players, then each name (110-140)"]
  Players --> Round["New round: R = R + 1 (150)"]
  Round --> Ask["Ask this player's throw T (170)"]
  Ask --> Check{"T below 0 or above 3? (180)"}
  Check -- yes --> Ask
  Check -- no --> Branch{"ON T GOTO 200, 210, 200 (190)"}
  Branch -- "T = 1" --> Fast["Fast thresholds (200)"]
  Branch -- "T = 3" --> Fast
  Branch -- "T = 0: no target, falls through" --> Fast
  Branch -- "T = 2" --> Controlled["Controlled thresholds (210)"]
  Under["Underarm thresholds (220): never reached"] -.-> Roll
  Fast --> Roll["U = RND(1); compare from the bullseye out (230-280)"]
  Controlled --> Roll
  Roll --> Add["Add points, print the total (290)"]
  Add --> More{"More players this round?"}
  More -- yes --> Ask
  More -- no --> Winners["Everyone at 200 or more joins W() (300-320)"]
  Winners --> Any{"Any winners? (330)"}
  Any -- no --> Round
  Any -- yes --> Announce["Name each winner and score, end (340-360)"]
```

In words:

```
show the title and the three throws
ask N, then N names
repeat
  next round
  for each player
    ask a throw T until 0 <= T <= 3
    pick the thresholds: throw 2 gets the controlled ones, everything else the fast ones
    roll one number U; the first threshold U reaches, from the bullseye out, is the ring; none is a miss
    add the ring's points to the player's score
  put every player at 200 or more into the winners' list
until the list is not empty
name every winner with their score
```

## The interesting parts

### One roll, four thresholds

Each throw is four numbers between 0 and 1. The program rolls `U` once and tests it against the highest threshold
first: `U` at or above it is a bullseye, otherwise at or above the next is 30, and so on; below the last is a miss.
So each ring's chance is the gap between two thresholds. For the fast throw the gaps are 35, 10, 5 and 0 hundredths
with 50 left for a miss; for the controlled throw 1, 22, 34 and 42 with 1 left over.

### Three averages of 18

Multiply each ring by its chance and add: every throw comes to exactly 18 points a dart, the underarm odds included.
The menu promises a gamble, a safe bet and a surprise, and that is precisely the difference: the same mean
with very different spreads. Fast has a standard deviation of about 18.6 points, Controlled about 8.2.

### Rounds, then winners

Nobody wins in the middle of a round. Scores are checked only after the last player has thrown, and every player at
200 or more is added to the list, in seat order, with no ranking. A player on 230 and one on 200 are announced the
same way.

## Quirks and bugs

- **The lost throw.** The branch on line 190 lists line 200 for both 1 and 3, so the underarm throw uses the fast
  odds. Line 220, with the underarm thresholds, follows line 210's jump and is never executed.
- **Never ten.** The fast throw's thresholds for 20 and for 10 are the same, so the 10 band is empty.
- **0 is a throw.** Line 180 only refuses values below 0 or above 3. `ON` with 0 has no target, so BASIC carries on
  with the next line, which is the fast throw. A blank answer reads as 0. Fractions are rounded by the branch in
  BASIC-80 (so 1.5 to 2.4 throw carefully); 6502 Microsoft BASICs cut them instead.
- **Eleven winners.** `W` has room for ten (plus an unused zero). An eleventh player at 200 in the same round stops
  the program with a subscript error before anyone is congratulated.
- **Twenty-one names.** `A$` and `S` have room for twenty, and the player count is never checked: the twenty-first
  name stops the program while it is being typed.
- **No players.** With 0 (or a negative number) of players, in BASICs that test a `FOR` loop before its first pass
  no one ever throws, nobody reaches 200, and the program prints empty rounds for ever.
- **The same game every time.** There is no `RANDOMIZE`, so `RND` starts from the same place on every run: the same
  answers give the same game.

Details and how each was checked are in [NOTES.md](NOTES.md).

## Playing the original

Any Microsoft-compatible BASIC runs it as listed: a BASIC-80 or GW-BASIC emulator, or one of the modern
interpreters that run the *BASIC Computer Games* programs. Type the number of players and the names, then 1, 2 or 3
for each dart. The game ends by itself when someone reaches 200; with no players, only Ctrl+C (Break) ends it.
Dart Dare's 1978 mode plays the same rules in the browser, with new words on the screen.

## Sources

- The program's own source, `bullseye.bas`.
- Microsoft BASIC-80 reference manual, for `ON ... GOTO` with 0 and with fractions, `INPUT`, and `FOR` loops.
