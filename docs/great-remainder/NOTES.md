# The Great Remainder: notes

The lab book: what we verified about the 1978 program and its history, how, and the exhaustive checks behind every trick. Line numbers are the BASIC listing's. The listing itself stays outside the repository; everything here is in our own words.

## Verified facts about the original

All read from `NICOMA.BAS` (28 lines, Creative Computing's dialect of Microsoft-style BASIC), unless a line says otherwise.

1. **Credits.** The title block names the program and Creative Computing of Morristown, New Jersey (lines 2–4). It names no author. Its first line of text credits the puzzle to the *Arithmetica* of Nicomachus, AD 90 (line 10); see *The attribution* below for what we could and could not confirm.
2. **The question.** The player is asked to think of a number from 1 to 100 (line 30), then asked for the remainders after dividing it by 3, 5 and 7, one at a time (lines 40–65).
3. **The trick.** Line 100 computes D = 70a + 21b + 15c. Lines 110–130 take 105 away from D for as long as D is *more than* 105, then print D (line 140).
4. **Fake thinking.** Line 80 announces that the program is thinking. Line 90 is an empty `FOR` loop that counts from 1 to 1500 and does nothing else. The answer is computed only afterwards (line 100), and needs no time at all.
5. **The range.** Any number from 0 to 104 comes back right: the trick tells numbers apart only up to 3 × 5 × 7 = 105, so the program's "1 to 100" undersells it by four. 105 has remainders 0, 0, 0, just like 0, and the program answers 0 for both. Checked for every number by `check:great-remainder`.
6. **Exactly 105 is never reduced.** Because the test is "more than 105", a sum of exactly 105 is printed as 105. Honest remainders can never add up to exactly 105 (only 0, 0, 0 lands on a multiple of 105), but remainders of 0, 5 and 0 do: the program then says your number was 105.
7. **Impossible remainders are taken.** `INPUT` (lines 45–65) accepts any number. Nothing checks that a remainder is smaller than its divisor, whole or positive. A too-big remainder that is off by a whole number of divisors still gives the right answer, because 70 × 3, 21 × 5 and 15 × 7 are all multiples of 105: saying 4 instead of 1 for "divided by 3" changes nothing. Any other wrong remainder gives a wrong number.
8. **The program blames you.** After the answer it asks whether it was right (line 160). YES gets a cheer (line 220); NO gets a line saying your arithmetic must be wrong (line 240). It says so whatever went wrong, including its own range.
9. **Negatives.** A negative sum is never touched by lines 110–130, so negative remainders give a negative "number": −1, −1, −1 gives −106.
10. **Decimals.** Decimal remainders are multiplied and reduced like any other, so the answer can have a fractional part. (Our 1978 mode uses JavaScript doubles; the 1978 interpreter used single precision, so the last digit of such answers could differ.)
11. **YES and NO only.** Lines 170–200 compare the reply with "YES" and "NO" exactly. Anything else, including lower case, gets a line that the program does not understand, and the question again.
12. **No exit.** Line 270 jumps back to line 20 after every round. Line 999 (`END`) is never reached; only the interpreter's break key stops it.
13. **Number entry.** A reply that is not a number gets the interpreter's own "redo from start" and the question again. That is the interpreter's behaviour, not the program's; we reproduce it in 1978 mode. An empty reply is treated the same way in our mode (a choice: interpreters of the time differed).
14. **How long "a moment" was.** We did not time the loop on period hardware. An empty 1500-turn loop in a 1970s microcomputer BASIC is commonly said to take one to a few seconds; our 1978 mode waits 1.5 seconds and says that it is a guess.

## The attribution (§2 of the brief)

- **Sunzi, verified from secondary sources.** The *Sunzi Suanjing* (Master Sun's Mathematical Manual, usually dated to the 3rd to 5th century AD) has, in its third volume (problem 26), a problem about "things whose number is unknown": counted by threes 2 are left, by fives 3, by sevens 2. Its answer is 23, and its method multiplies the three remainders by 70, 21 and 15, adds them (233) and takes away 210. Sources: ProofWiki's page on the Sun Tzu Suan Ching example; Britannica's entry on the Chinese remainder theorem (origin with Sun Zi, the full theorem given by Qin Jiushao in 1247); Kangsheng's history of the theorem (University of Kentucky course notes). We did not read the Chinese text ourselves.
- **Nicomachus, not verified.** Nicomachus of Gerasa (c. AD 60–120) wrote the *Introduction to Arithmetic* (Greek *Arithmētikē eisagōgē*); he wrote no work called *Arithmetica* (that title belongs to Diophantus). Some 20th-century texts say the 3-5-7 problem appears in Nicomachus, but we found no passage, and Oliver Knill's survey of the theorem's history (*A Multivariable Chinese Remainder Theorem*, arXiv 1206.5114) reports that its authors could not find it either and that the current consensus makes Sunzi the first known source. So the program's credit is at best second-hand, and its "Arithmetica" is the wrong book title. The game says "older than the Roman Empire" for the idea of remainders, credits the puzzle to Sunzi, and mentions the Nicomachus claim only as the 1978 program's own.
- **"Older than the Roman Empire".** The brief's teaser says the magician reads minds "with arithmetic older than the Roman Empire". The oldest known source of the trick, Sunzi, is later than the start of the Roman Empire (27 BC), so our copy says the trick is "more than fifteen hundred years old" instead. This is listed in CHANGES-FROM-ORIGINAL.md.

## Quirks and bugs

| Quirk | Lines | Kept? |
|---|---|---|
| Fake thinking: empty 1500-turn loop | 80–90 | In 1978 mode, with a note under the monitor. The Show's magician pauses only for a short, honest flourish, and the Reveal admits the 1978 program faked it. |
| "1 to 100", when 0–104 works | 30 | 1978 mode keeps it; the Show asks for 1 to 104 and the Reveal says why. |
| 105 left unreduced | 110 | In 1978 mode. |
| Impossible remainders accepted, the player blamed | 45–65, 240 | In 1978 mode. In the Show, the dials refuse impossible remainders with a wink, and a consistent but wrong set gets "count again", never blame. |
| Negative answers | 110 | In 1978 mode; finding one earns the secret keycap *1978 Seance*. |
| Upper-case YES/NO only | 170–200 | In 1978 mode. |
| No way out | 270 | In 1978 mode, with Esc added (pause menu). |

## Exhaustive checks

`npm run check:great-remainder` (`scripts/check-great-remainder.ts`) tries every case instead of sampling:

| Claim | How it is checked | Result |
|---|---|---|
| Boomerang names every number from 0 to 104 | All 105 numbers through remainders and back, by the general rebuild and by the 70·21·15 steps | 105 of 105 |
| The weights are 70, 21 and 15 | Computed from 3, 5, 7 (each is 1 by its own divisor and 0 by the others) | Yes |
| Four gears (3, 5, 7, 11) notice any single lie | Every number 0–104, every gear, every wrong remainder that gear could give | 2,310 of 2,310 lies noticed; no honest audience accused |
| Five gears (3, 5, 7, 11, 13) say which answer lied and the true number | The same, for all five gears | 3,570 of 3,570 lies named correctly |
| Four gears cannot say which | The same search finds lies where two gears could be blamed | Confirmed (scratch run: 2,130 ambiguous) |
| Mind Duel: the solver wins every duel within its cards | Every secret at every level, the solver choosing the question with the smallest worst case | Apprentice 1–100 (÷2–9): worst 4 cards of 6; Journeyman 1–500 (÷2–12): worst 4 of 5; Grand Master 1–1000 (÷2–9): worst 5 of 5 |
| Grand Master cannot be done in fewer than 5 | Any three divisors from 2–9 have a least common multiple of at most 504, so after three questions some answers still fit two numbers below 1000, and naming takes a card | 5 is the minimum: the level allows no slip |
| Every Daily Riddle has exactly one answer in its range | Ten years of days from #1 (2026-12-07) | 3,653 of 3,653 |

Why 11 and 13: a spare gear must be larger than every gear it guards for a single change to push the rebuilt number out of range; 11 is the smallest prime above 7. One spare gear notices a lie but two suspects can explain it; a second spare gear (13) leaves exactly one. The check script holds both claims for exactly these moduli and the range 0–104.

## Performance

Measured with `requestAnimationFrame` in headless Chromium at 1920 × 1080, against the development server (slower
than a production build) on WSL with software rendering:

| Scene | Frames per second | Longest frame |
|---|---|---|
| Game menu, magician breathing and the sunburst turning | 60 | 17 ms |
| Boomerang's flight (the number, its trail and about 420 dust motes) | 57 | 33 ms |

## Regression checks

- `scripts/check-great-remainder.ts`: the table above, exact (no tolerances), plus the 1978 golden behaviours (1500-turn loop, 105 → 0, 0·5·0 → 105, impossible remainders accepted and blamed, negatives, upper-case only, round after round).
- `tests/unit/great-remainder.test.ts`: the 1978 golden tests, 73 from 1·3·3, the Liar's Gear naming a liar, and the first Daily Riddle pinned (3, 4, 5 leaving 2, 2, 1, between 120 and 179: 146).

## Open questions

- The wall-clock length of the 1500-turn loop on the machines Creative Computing's readers used. Running the listing on an emulated period machine with a stopwatch would settle it.
- Where the Nicomachus credit came from. A copy of the source the program's author used (perhaps a 1970s puzzle book) would settle it.
