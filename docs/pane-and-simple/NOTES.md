# Pane & Simple: notes

## Verified facts about the original

All read from the listing (`PONGPONG.BAS`, kept outside the repository):

- Signed "E.M.DAVIS 1-1-82" in its first line and "ED DAVIS" at the end. 1 January 1982 was a Friday, which fits the
  closing note's "late Friday evening".
- 80-column text; the ball moves in columns 3 to 78 and rows 2 to 23 and starts at row 5, column 40, going right.
- Targets are placed in rows 2 to 21 and columns 4 to 75.
- Seconds per target from 1 to 60, with five named grades: 5, 10, 20, 30 and 50.
- The publisher isn't named. The closing note gives an extension at a workplace, so it was probably shared among
  colleagues; we show "IBM PC", the machine, and nothing more.

## Quirks and bugs

- Four targets instead of five, one point too many after a last miss, 60 seconds that never pass: see
  `ORIGINAL-ARCHITECTURE.md`. None is kept.

## Simulations

`npx tsx scripts/check-pane-and-simple.ts` (2026-12-31), with a player who presses the quickest key at once and never
plans further than that:

| Mode | Flowers | Seconds | Points |
|---|---|---|---|
| Classic calm | 4.4 | 48 | 2105 |
| Classic steady | 4.4 | 32 | 2118 |
| Classic quick | 4.4 | 23 | 2040 |
| Classic wild | 4.3 | 16 | 1974 |
| Endless steady | 28.9 | 130 | 14111 |

The rivals, sixty duels a pair, from both ends of the table:

| Pair | Won by the better | Average duel |
|---|---|---|
| fair against gentle | 56 of 60 | 63 s |
| sharp against fair | 55 of 60 | 69 s |
| sharp against gentle | 60 of 60 | 51 s |

The first version of the rivals could stare at a loop for ever; now they look again after five seconds, and after
three blank looks stand a pane just to see what happens.

## Regression checks

- Unit tests in `tests/unit/pane-and-simple.test.ts`; `tests/unit/hall-keyboard.test.ts` for the P key.
- `check:pane-and-simple` fails on a puzzle or daily without an answer, a round that never ends, a Classic pace that
  defeats a perfect hand, or a rival no better than the one below it.

## Open questions

- Sound and frame rate have not been judged on a real machine yet.
- Whether the Wild pace is fun or only fast needs a person.
