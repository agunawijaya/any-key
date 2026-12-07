# The Great Remainder: changes from the original

We kept the trick, the three remainders and the "think of a number" moment, and turned a 28-line program that
pretended to think into a magic show that admits how it is done and teaches you to do it.

## Kept

| In the original | In The Great Remainder |
|---|---|
| Think of a number; give its remainders by 3, 5 and 7 | The Boomerang Show, exactly so |
| The answer is 70a + 21b + 15c, less 105s | The magician's method, explained step by step in the Reveal with your own remainders |
| Nicomachus is credited | Mentioned as the 1978 program's own credit; the Reveal says we could not find it in his book |
| Every quirk (fake thinking, 105, negatives, YES/NO, no exit) | 1978 mode, unchanged |

## Changed

| In the original | In The Great Remainder | Why |
|---|---|---|
| Think of a number from 1 to 100 | 1 to 104 | The trick really covers 0 to 104; the Reveal shows why it stops there |
| "Let me think a moment": an empty 1500-turn loop | A short, honest flourish (a drum roll), skippable; the Reveal admits the original faked it | Waiting for nothing is a lie the show doesn't need |
| Any remainder accepted, even impossible ones | The dials only hold remainders their divisor can leave, and wink when asked for more | Typos caught kindly at the moment they happen |
| A NO is blamed on the player's arithmetic | "Count again?", and an explanation if the number was above 104 | The magician never mocks the player |
| YES and NO in capitals | Buttons | |
| No way out | Esc, the pause menu, the game menu | The navigation standard |
| Plain upper-case text | A poster theatre, three magicians, a gear machine, sound | A show, not a printout |
| The brief's tagline said "arithmetic older than the Roman Empire" | "A trick more than fifteen hundred years old" | Its oldest known source (Sunzi) is later than 27 BC; see NOTES.md |
| The brief asked for gears with 3, 5 and 7 teeth | Gears with 18, 30 and 42 teeth, six per numeral, still coming round every 3, 5 and 7 turns | Gears that small cannot mesh convincingly; these do |
| The brief fixed one magician | Three magicians, chosen at the stage door and in Settings | The owner chose to keep all three |

## Added

- The book of tricks and the act layer: a Show, a Reveal and an Apprentice track for every trick. Boomerang and The
  Liar's Gear now; five more acts are planned.
- The Liar's Gear: two spare gears (11 and 13) that notice any single lie and name the liar.
- Mind Duel, an endless duel at three levels, with a solver behind its hints.
- The Daily Riddle, numbered from 7 December 2026, with a share text.
- Eight keycaps on the Keyring, one secret.
- Settings: magician, hints, number entry, show pacing.

## Left out

- The program's banner and its exact lines: every word on screen is new, in 1978 mode too.
- The credit "from the *Arithmetica* of Nicomachus, AD 90" as a fact: we tell it as the program's claim.

## Faithful modes

1978 mode plays the listing's logic turn for turn (`lib/great-remainder/original.ts`): the same prompts in our
words, the same arithmetic (70a + 21b + 15c, reduced only while above 105), impossible, decimal and negative
remainders taken as typed, exact YES and NO, and no end. Where it has to guess:

- **The pause.** We play the 1500-turn loop as 1.5 seconds; its real length depended on the machine.
- **Non-numbers.** A reply that is not a number is asked again, as Microsoft-style interpreters did; an empty
  reply is treated the same way.
- **Precision.** Decimal answers are computed in JavaScript doubles, not the interpreter's single precision.
