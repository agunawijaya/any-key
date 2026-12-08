# The Great Remainder: changes from the original

We kept the trick, the three remainders and the "think of a number" moment, and turned a 28-line program that
pretended to think into a magic show that admits how it is done and teaches you to do it. A second 1978 listing,
`CHIEF.BAS`, gave Act 3 its chain of six sums; Acts 2, 4, 5 and 6 are classic tricks with no listing behind them.

## The 1978 Undo Machine's host, removed

The 1978 program behind Act 3 presented its trick through a host character built on an ethnic stereotype, with an
invented name and remarks to match. We removed it entirely. Its arithmetic, its chain of six sums and its quirks are
kept; the character, the name and every one of its lines are gone, in the Show and in the 1978 version alike. Where
the 1978 program was rude, the game says something harmless instead, and the trick goes on exactly as it did.

## Kept

| In the original | In The Great Remainder |
|---|---|
| Think of a number; give its remainders by 3, 5 and 7 | The Boomerang Show, exactly so |
| The answer is 70a + 21b + 15c, less 105s | The magician's method, explained step by step in the Reveal with your own remainders |
| Nicomachus is credited | Mentioned as the 1978 program's own credit; the Reveal says we could not find it in his book |
| Every quirk (fake thinking, 105, negatives, YES/NO, no exit) | 1978 mode, unchanged |
| `CHIEF.BAS`: the chain add 3, ÷ 5, × 8, ÷ 5, + 5, − 1, and the guess (B + 1 − 5) × 5 ÷ 8 × 5 − 3 | The Undo Machine's Show uses the same chain; the Reveal shows the 1978 one-line formula |
| `CHIEF.BAS`: its quirks (any opening reply, the vague "add the same", the missing line 500, never checking, the lightning) | The Undo Machine's 1978 version, run from the Show |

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
| `CHIEF.BAS` asks for the result as a plain number | The Show reads decimals exactly (7.2, 7,2 or 36/5) and works in fractions, so 7.2 gives exactly 7 | The chain makes decimals of most numbers; rounding would make the magician wrong |
| `CHIEF.BAS` says "add the same" | The Show says "add 5" | The program adds 5; the 1978 version keeps the vagueness in new words |
| `CHIEF.BAS` starts from any number with no help | A gentle line in the Show: 22, 47, 72 or 97 keep every step whole | Owner's decision at the 05b checkpoint: a hint, not a rule |
| `CHIEF.BAS`, told it was wrong, works the chain forward and accuses | The Show asks the player to check their sums, or tells them the start it found isn't whole | The magician never blames the player |
| `CHIEF.BAS`'s lightning threatens the player | The 1978 version's bolt of typed X's (our own shape) strikes a teacup on a stool, harmlessly | A playful finale, kept for its charm, without the threat |
| `CHIEF.BAS` jumps to the missing line 500 on YES | Kept in the 1978 version: the printout stops with an error worded fresh | An honest surprise from the listing (owner's decision) |

## Added

- The book of tricks and the act layer: a Show, a Reveal and an Apprentice track for every trick, all seven built:
  Boomerang, Mind Cards, The Undo Machine, 21 Cards, Always 1089, Doomsday and The Liar's Gear.
- Mind Cards: six cards of our own design that read a number in binary, a brass combination lock whose tumblers take
  the digits, and a seventh card for the Apprentice (1 to 127).
- The Undo Machine: a board of brass pipes, valves and glass bulbs where the number flows downhill through the sums
  and, with the lever thrown, uphill through their opposites; apprentice chains that grow from one sum to six.
- 21 Cards: a deck of 27 curiosities of our own (Owl, Teacup, Kite and the rest; 21 in the Show), dealt onto three
  velvet banners; the card's place in balanced base three in the Reveal, and Gergonne's 27-card version, sending a
  card to any place, for the Apprentice.
- Always 1089: a sealed envelope hung over the stage from the start, the player's four sums typed step by step on a
  chalk slate (with "check that again" and "let the chalk do it"), the envelope tearing itself open, a blackboard
  Reveal in columns, and an Apprentice track that goes on to two and four digits. Two edge cases are handled in the
  open: matching end digits (difference 0) and a difference of 99 (always written 099).
- Doomsday: John Conway's method for the weekday of any date from 1600 to 2399, a perpetual calendar machine with
  three rings of weekdays and a month clock of easy dates, a Reveal one ring at a time with the history of the
  Gregorian calendar, an Apprentice track from a known year to eight centuries, and "A date of your own", whose
  date is never stored.
- Speed Apprentice: ninety-second rounds across every mastered act, three bands, personal bests.
- Perform: the apparatus full screen for a real audience, with a crib under Shift; nothing leaves the device.
- The Liar's Gear: two spare gears (11 and 13) that notice any single lie and name the liar.
- Mind Duel, an endless duel at three levels, with a solver behind its hints.
- The Daily Riddle, numbered from 7 December 2026, with a share text.
- Nineteen keycaps on the Keyring, three secret.
- Settings: magician, hints, number entry, show pacing.

## Left out

- The program's banner and its exact lines: every word on screen is new, in 1978 mode too.
- From `CHIEF.BAS`: the host character, its invented name, its insults and its threat; the exact shape of its
  lightning (ours is our own); the row of `#` under the bolt.
- The credit "from the *Arithmetica* of Nicomachus, AD 90" as a fact: we tell it as the program's claim.

## Faithful modes

1978 mode plays the listing's logic turn for turn (`lib/great-remainder/original.ts`): the same prompts in our
words, the same arithmetic (70a + 21b + 15c, reduced only while above 105), impossible, decimal and negative
remainders taken as typed, exact YES and NO, and no end. Where it has to guess:

- **The pause.** We play the 1500-turn loop as 1.5 seconds; its real length depended on the machine.
- **Non-numbers.** A reply that is not a number is asked again, as Microsoft-style interpreters did; an empty
  reply is treated the same way.
- **Precision.** Decimal answers are computed in JavaScript doubles, not the interpreter's single precision.

The Undo Machine's 1978 version plays `CHIEF.BAS`'s logic reply for reply (`lib/great-remainder/undo-1978.ts`):

- **Arithmetic** in single precision (`Math.fround` after every step) and printed to six significant figures, as
  Microsoft-style BASIC kept and printed numbers. The emulation is ours; we did not run the listing on period
  hardware.
- **The missing line 500.** The listing jumps to it on YES; we stop with an error message of our own wording, as an
  interpreter that checks its jumps would stop.
- **The end.** The listing ends after one round; we add "Run it again" and the way back to the Show.
