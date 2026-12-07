# Flipwire: notes

## Verified facts about the original

The original is `FLIPFLOP.BAS`, read in `E:\Projects\BASIC Programs\Porting\src\flipflop.bas`. Line numbers below are
the program's own.

1. **Credit and publication.** A `REM` at line 10 credits Michael Cass; the title lines name Creative Computing,
   Morristown, New Jersey. The game is printed in *BASIC Computer Games, Microcomputer Edition* (ed. David H. Ahl
   with Steve North, Workman Publishing, 1978), page 63, as "Flip Flop". We found no earlier magazine printing, so
   the manifest says 1978. (Source: the program text; the book's table of contents as listed on VideoGameGeek's
   type-in entry for the game.)
2. **Goal.** Turn positions 1 to 10 from X to O. A solve in 12 presses or fewer gets praise, 13 or more a nudge to
   do better (lines 650–710; the test is `C>12`).
3. **The hidden partner.** Pressing N flips N, then flips one more slot: the first decimal digit of
   `TAN(Q+N/Q-N) - SIN(Q/N) + 336*SIN(8*N)`, where Q is the puzzle's `RND(1)` (lines 400–470). The digit is
   `INT(10*(R-INT(R)))`, so it is 0 to 9.
4. **The eleventh switch.** The digit can be 0. `DIM A$(20)` makes slot 0 real, but the program only ever prints
   slots 1 to 10, and the win check reads only those. A press wired to 0 seems to change one letter. Slot 0 is never
   set by line 280's loop, so it starts as an empty string; the first flip makes it "O".
5. **Position 10 is nobody's partner.** Partners are 0 to 9, so the tenth position changes only when 10 itself is
   pressed.
6. **The second wiring.** Line 380 jumps to line 510 when the number typed equals the last one (`M`), and lines
   510–600 use a different formula, `.592*(1/TAN(Q/N+Q))/SIN(N*2+Q) - COS(N)`. Because `M` is unchanged on that
   path, pressing the same number three or more times in a row keeps using the second wiring.
7. **A switch wired to itself always ends lit.** If the partner digit equals N, the routine's "go back if `M=N`"
   test (lines 490 and 600) loops once more. Traced: from X the switch goes O, X, O; from O it goes X, O. Either way
   it ends as O, so a self-wired switch can light but never go dark.
8. **Reset keeps the count and the memory.** Typing 0 (line 370) jumps to line 230, after `C=0` at line 220, so the
   press count survives. `M` survives too, so the same number pressed right after a reset uses the second wiring.
9. **New puzzle.** 11 (line 350) goes to line 180: a new Q, the count back to 0, but `M` and slot 0 carry over.
10. **Input checks.** Non-whole numbers and anything above 11 are refused (lines 340, 360). Negative numbers are not
    checked: `A$(N)` with N below 0 stops the program with a subscript error at line 400.
11. **The formulas, checked in GW-BASIC.** The two formulas were run in PC-BASIC 2.0.8 (a GW-BASIC reimplementation)
    for ten fixed values of Q; `lib/flipwire/original.ts` gives the same twenty partner maps when Q is rounded to
    single precision as the BASIC stored it. The maps are pinned in `scripts/check-flipwire.ts`.

## Quirks and bugs

| Quirk | Why | In Flipwire |
|---|---|---|
| The invisible slot 0 | A digit of 0 indexes a real array slot that is never printed | Kept in 1970s mode. In the modern modes it became the ghost switch, which shows itself once caught |
| Repeat press uses a second formula | `IF M=N THEN 510` | Kept in 1970s mode; in the modern modes it is the echo wiring, shown in a second colour |
| Self-wired switch always ends lit | The `M=N` loop flips it back | Kept in 1970s mode; the modern generator never wires a switch to itself |
| Reset keeps count and last press | `GOTO 230` skips `C=0`; `M` untouched | Kept in 1970s mode and in Classic and Daily (the count); the modern reset clears the echo memory |
| Negative numbers crash | No lower bound check | 1970s mode prints a subscript error and carries on |
| Slot 0 starts empty, not X | The X loop starts at 1 | Kept in 1970s mode (it never matters to the verdict) |
| Some puzzles can't be solved | Nothing checks the wiring | 1970s mode keeps them; every modern board is proven solvable |

## Simulations

All numbers come from `npm run check:flipwire` (`scripts/check-flipwire.ts`), seeded, so they repeat exactly.

**The 1970s puzzles (5,000 random Q, rounded to single precision):**

| Measure | Result |
|---|---|
| Puzzles where some switch is wired to the invisible slot | 62.8% |
| Puzzles where some switch is wired to itself | 63.5% |
| Unsolvable puzzles | 1 in 5,000 (an earlier 5,000 found 3) |
| Fewest presses to solve | 5: 541, 6: 2,238, 7: 1,816, 8: 392, 9: 12 |
| A sensible player within 12 presses | 51.5% |

The fewest presses come from a breadth-first search over (which letters are O, the last number pressed), with
resets as free moves. The sensible player presses each untried switch once (preferring ones still X), learns what it
changes, and as soon as it knows enough solves the rest by elimination; it never uses the second wiring on purpose.

**Classic Wiring (1,500 generated boards):** par is 5 (386), 6 (641) or 7 (473); every board is also solvable
without the echo wiring; the same sensible player lights 72.9% of boards within the 12-press standard.

**Generator tuning.** Each switch gets one main partner and one echo partner; one or two switches are wired to the
ghost; no switch is wired to itself; boards are redrawn (on the same seeded stream) until par is 4 to 7 and the main
wiring alone can solve them. An earlier draft allowed boards that needed the echo: the sensible player then failed
36% of them, which is why the "solvable without echo" rule exists.

**Light Boards:** pars are 2, 3, 3, 4, 4, 5, 5, 3, 5, 6, 7 and 9 in shipping order. The Clock Face (twelve in a ring)
is a board where some patterns cannot be undone; its start is made from presses, so it always can.

**Hidden Circuits (prompt 08b).** The thirty boards' wiring was chosen with a throwaway search that drew
candidate wirings for each board's shape and kept the first that met that chapter's rules; the chosen wiring is
written out by hand in `lib/flipwire/campaign.ts`, and the first boards of chapter one were set by hand as gentle
pairs. The rules: chapter one, one hidden partner per switch, no ghost or echo; chapter two, rows with an odd
number of lamps and one or two ghosts, so a ghost's lever is always needed (every other press changes an even
number of panel lamps); chapter three, the echo wiring either necessary or saving presses; chapter four, rings where
most wires cross the ring rather than joining neighbours; chapter five, grids where every switch has two or three
hidden partners; chapter six, visible neighbour wiring plus hidden wires, with a ghost and the echo in the finale.

| Chapter | Pars |
|---|---|
| 1. Pairs | 3, 3, 5, 5, 6 |
| 2. The Ghost | 4, 5, 5, 6, 7 |
| 3. Echo | 4, 5, 5, 7, 7 |
| 4. Rings | 3, 4, 5, 5, 6 |
| 5. Webs | 3, 4, 6, 5, 8 |
| 6. Mixed | 5, 5, 4, 4, 6 |

The last chapter's pars are lower than the webs': its boards are harder to read rather than longer to solve.
Echo boards 3.1, 3.2, 3.3, 3.5, 6.4 and 6.5 cannot be solved without the echo at all; 3.4 can, in 8 presses
against 7 with it.

**Styles (prompt 08c).** Styles only draw. `tests/unit/flipwire-styles.test.ts` plays the same seeded boards (a
Classic row with its ghost, a Hidden Circuits web, a mixed board with visible wiring and an echo) and renders the
scene in all four styles, light and dark: every style reports exactly the machine's lamps (`data-switch` and
`data-lit` on each switch), and drawing never changes the machine. The end-to-end suite switches the style four
times in the middle of a Classic board and checks that the lamps, the press count and the notebook stay put.

## Regression checks

`scripts/check-flipwire.ts` (in `npm run check`) fails when:

- the solver disagrees with brute force on 400 random small boards (with and without echo), or its plan doesn't
  light the board; the 5 × 5 all-on case must take 15 presses with 2 quiet patterns;
- any Light Board is unsolvable, starts solved, or its par isn't confirmed by replaying the solver's plan;
- any of 1,500 Classic boards breaks its tuning, needs the echo, or defeats the sensible player; the player's rate
  within 12 must be 73% ± 6;
- the Daily for each of the next 365 days is misnumbered or its par is wrong;
- the twenty GW-BASIC partner maps, the self-wired, ghost, reset and repeat-press behaviours, or the input rules
  change;
- a Hidden Circuits board is unsolvable, disagrees with brute force (rows and rings up to ten lamps), loses its
  chapter's idea (echo needed or useful, odd ghost rows, two or more partners in a web), or its par changes from the
  pinned list;
- the 1970s simulation leaves its tolerances: invisible slot 63.5% ± 3, self-wired 62.7% ± 3, unsolvable under
  0.3%, fewest presses 4 to 10, sensible player 55% ± 8.

## Open questions

- Single-precision BASICs differ slightly in their trigonometry. A Q near a digit boundary could give a different
  partner on another machine; the ten Q values we checked all agree with GW-BASIC.
