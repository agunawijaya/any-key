# Five Tanks: notes

## Verified facts about the original

All read from the listing (`2077-A.BAS`, kept outside the repository):

- Plain ASCII BASIC, not tokenized; numbered lines from 10 to 2400.
- `WIDTH 40` for the user group's title page, then `WIDTH 80` for the game.
- The border is character 219 along rows 1 and 22 (columns 1 to 79) and down columns 1 and 80 (rows 1 to 22).
- Tanks: character 233 (Θ) for the left player at row 3, column 3; character 232 (Φ) for the right at row 20,
  column 77. Shots: character 42 (`*`) for the left, 248 (`°`) for the right, drawn in bright white.
- Movement limits: rows 2 to 21 and columns 2 to 79. A shot is drawn and tested on the last row or column before it
  ends.
- Left keys `W` `A` `X` `D`, fire `S`; right keys `8` `4` `2` `6` or the arrows, fire `0`, `5` or Insert. `I` rules,
  `O` sound off, `P` sound on, `Esc` end. Five tanks each; the counts print on row 23 at columns 11 and 69.
- A hit flashes the hit tank 25 times; with sound on each flash plays three notes of 0.4 clock ticks. The miss
  noise is three notes of 0.7, 0.9 and 0.9 ticks.
- The end screen's winner line is in blinking cyan; the farewell in blinking blue.
- The listing has no date. The title page carries International PC Owners' Pittsburgh address; MobyGames gives the
  group's address as Poland, Ohio as of 1984. So the distribution predates 1984, and we show it as c. 1983.
- Credits: "Danny Y." of a Toronto user group and "Julian M.".

## Quirks and bugs

- One shared last-direction variable: only the player who moved last can fire. Kept in the original mode only.
- No keys are read while a shot flies; the PC buffer keeps up to fifteen. Kept in the original mode (with a beep for
  a sixteenth key).
- A hit tank is not moved. Kept in the original mode.
- Only the last character of a key is tested, so capital `H` moves the right tank up and capital `R` fires it. Kept.
- Hits leave the shot loop by `GOTO`, leaving `GOSUB` frames behind; harmless within one game.
- The shot speed depended on the PC; we use 45 characters a second, about a 4.77 MHz machine running BASIC.

## Simulations

`npx tsx scripts/check-five-tanks.ts` (2026-12-25), commanders at regular skill, two battles on each of five fields
(Flats, Brickyard, Orchard, Canal, Maze Works), left of each pair winning:

| Pair | Won | Average battle |
|---|---|---|
| cautious v aggressive | 3/10 | 66 s |
| cautious v cunning | 0/10 | 124 s |
| aggressive v cautious | 8/10 | 66 s |
| aggressive v cunning | 8/10 | 55 s |
| cunning v cautious | 5/10 | 105 s |
| cunning v aggressive | 3/10 | 54 s |

A stand-in player (a regular cautious commander) against each commander and skill, battles won of ten:

| Commander | Rookie | Regular | Veteran |
|---|---|---|---|
| Cautious | 10 | 6 | 3 |
| Aggressive | 4 | 2 | 1 |
| Cunning | 4 | 4 | 1 |

The Aggressive Commander is the strongest against a passive opponent, which is why the Campaign meets it as a rookie
second and as a veteran only at field 11. Longest battle 202 s; every battle finished. Before the patience rule a
cautious stand-off ran past seven minutes.

An earlier sweep of all thirteen fields (four battles per pairing) had every battle finish, between 34 s and 163 s on
average per pairing.

## Regression checks

- Unit tests (31) in `tests/unit/five-tanks-*.test.ts`.
- `check:five-tanks` fails on any unfinished battle, or if any commander's rookie is harder for the stand-in than its
  veteran.

## Open questions

- The real speed of a shot on the original hardware; 45 characters a second is an estimate.
- The year: c. 1983 rests on the address on the title page.
