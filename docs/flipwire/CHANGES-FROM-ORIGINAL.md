# Flipwire: changes from the original

We kept the toy's soul (press a number, see what else changes, work out the hidden rule) and turned its strangest
code into the game: the wiring is drawn, the invisible slot becomes a ghost you can catch, and the second formula
becomes an echo you can learn.

## Kept

| In the original | In Flipwire |
|---|---|
| Ten positions to turn from X to O | Ten lamps to light |
| Each position secretly flips one partner | Each lever has a hidden main wire |
| A repeat press uses a second formula | The echo wiring, in a second colour |
| Slot 0, wired but never shown | The ghost switch at the end of the panel |
| Twelve presses or fewer earns praise | The twelve-press standard on Classic boards |
| 0 resets the line but keeps the count | `R` resets the lamps; Classic and the Daily keep the count |
| 11 starts a new puzzle | `N`, a new board |

## Changed

| In the original | In Flipwire | Why |
|---|---|---|
| The wiring is a trigonometric formula of `RND` | A seeded generator (`lib/flipwire/wiring.ts`) | So every board can be checked solvable, its par known, and the Daily the same for everyone |
| Some puzzles can't be solved | Every board is proven solvable before it is shown, without needing the echo | A puzzle you can't win isn't fair |
| A position can be wired to itself and then never go dark | Nobody is wired to itself | The quirk is a trap with no way to deduce it |
| Position 10 is never a partner | Any lamp can be a partner | No reason to keep a blind spot |
| You see only X's and O's | Proven wires appear behind the glass; a notebook logs every press | The game is about deduction; the board should show what you've learned |
| Slot 0 stays invisible | The ghost shows itself once caught, and gets a number | The best secret in the program deserved a reveal |
| Reset keeps the "last pressed" memory | A reset clears it (the count still stays in Classic) | A fresh start should behave like one |
| A negative number crashes the program | Refused; in 1970s mode the crash is shown as a joke | A typo should never end a game |

## Added

- **Hidden Circuits:** thirty hand-wired boards in six chapters. Ghosts become something to map, the second
  formula becomes a deliberate echo wiring, and the wiring grows into rings, webs with several partners per switch,
  and boards mixing visible neighbours with hidden wires. The notebook keeps each board's proven wires and hunches
  between visits; Circuit Diagram pages collect them.
- **Light Boards:** twelve visible-rule boards in the Lights Out family (rows, rings, grids, a honeycomb, corner and
  knight's-move wiring), each with a par and medals, and hints.
- **Daily Wiring** with kit numbering and a share card.
- **The notebook**, pencilled guesses (drag between levers or press `M`), undo, and keyboard play.
- **Achievements** through the Keyring, records, sound, and four styles (Brass Switchboard, Neon Tubes, Paper
  Lanterns, Glow Sea), each with a designed light and dark look.

## Left out

- The program's long introduction: the game teaches by doing.
- The "another puzzle?" question in the modern modes: the results card offers it.

## Faithful modes

**1970s mode** plays the original on a terminal. It reproduces exactly: both formulas (checked against GW-BASIC),
the invisible slot 0 (starting empty), the second wiring on a repeat press and after a reset or new puzzle, the
self-wired loop, the count surviving a reset, the refusal of fractions and numbers above 11, and the verdict at
twelve. The random numbers are new each time, rounded to single precision as the BASIC would store them. Every
printed word is new. Where the original crashed on a negative number, the terminal prints a subscript error and lets
you carry on.
