# The Great Remainder: notes

The lab book: what we verified about the 1978 programs and their history, how, and the exhaustive checks behind every trick. Line numbers are the BASIC listings'. The listings themselves stay outside the repository; everything here is in our own words.

Two listings feed the game: `NICOMA.BAS` (the Boomerang, Act 1, and 1978 mode) and `CHIEF.BAS` (the Undo Machine's arithmetic, Act 3, and its 1978 version). Mind Cards (Act 2), 21 Cards (Act 4), Always 1089 (Act 5) and Doomsday (Act 6) have no listing behind them; their mathematics is checked below.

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

## Verified facts about the 1978 Undo Machine program (`CHIEF.BAS`)

Read from `CHIEF.BAS` (51 lines, the same Microsoft-style dialect), for Act 3 and its 1978 version.

1. **Credits.** The title block names the program and Creative Computing of Morristown, New Jersey (lines 2–4). No author, no date.
2. **The host.** Lines 10–20 introduce the program as a character built on an ethnic stereotype, and line 50 insults the player in the same voice. None of it is reproduced anywhere in the game, not even in its 1978 version; see CHANGES-FROM-ORIGINAL.md.
3. **Any answer runs the trick.** Line 30 asks whether the player is ready (`INPUT A$`). Line 40 skips line 50 only for exactly `YES`; any other reply prints line 50's remark and then falls through to line 60. Either way the trick runs.
4. **The chain.** Lines 60–70 give six steps: add 3, divide by 5, multiply by 8, divide by 5 and "add the same", take away 1. The fifth step is ambiguous in English (add 5? add the same amount again?). The arithmetic on line 180 adds 5, so that is what the game's chain does.
5. **The guess is the chain undone.** Line 100 computes C = (B + 1 − 5) × 5 / 8 × 5 − 3 from the player's result B: every step's opposite, last step first. Tidied up, C = (B − 4) × 25 ÷ 8 − 3. `check:great-remainder` and `tests/unit/great-remainder-acts.test.ts` run every start from −50 to 200 through the chain and back, exactly (with fractions, not decimals), and through this formula.
6. **Most starts go through fractions.** Two divisions by 5 come out even only when the start plus 3 is a multiple of 25. From 1 to 100 that is 22, 47, 72 and 97 only (checked for every start from −50 to 200). Start with 7 and the chain runs 7, 10, 2, 16, 3.2, 8.2, 7.2.
7. **Agreeing stops the program with an error.** On YES to "am I right?" line 130 jumps to line 500; on YES to "do you believe me?" line 290 does the same. The listing has no line 500: the next line is 510, the goodbye. A Microsoft-style BASIC stops a jump to a missing line with an "undefined line" error, so the program ends in an error message, and line 510 is never reached by any path. (From the listing and the documented behaviour of such interpreters; we did not run it on period hardware.)
8. **Small-letter yes is a no.** Lines 130 and 290 compare with `YES` exactly. Anything else, `yes` and `Yes` included, is taken as a no.
9. **It never checks.** Told it was wrong, it asks for the starting number (lines 140–150), works the chain forward from it (lines 155–190) and prints each step (lines 200–250), but never compares the end of that chain with the result the player gave on line 90.
10. **The finale.** Told it was wrong twice, it prints a lightning bolt made of the letter X placed with `TAB` (lines 330–440), a row of `#` under it (line 450), a parting threat (line 470), and ends (lines 480 and 520). It runs only once; nothing loops back.
11. **Precision.** BASIC of the period kept single-precision numbers. Emulated with JavaScript's `Math.fround` after every operation, the guess for a result of 7.2 is 6.999999046… inside the machine, and prints as 7 at six significant figures. Our 1978 version does exactly this; the emulation, not a period machine, is our source.

## Mind Cards: the mathematics

Card k (k = 0 to 5) carries every number from 1 to 63 whose binary form has a 1 in place k; its first number, the head, is 2^k. A number is on exactly the cards of its 1s, so adding their heads rebuilds it. With a seventh card (64) the range is 1 to 127. Each card of six carries 32 numbers; each card of seven, 64. Gottfried Leibniz published an account of binary arithmetic in 1703 (*Explication de l'arithmétique binaire*, Mémoires de l'Académie royale des sciences); we say only that in the Reveal.

## 21 Cards: the mathematics

A pile is listed top first. Dealing sends place p to column p mod 3, row ⌊p / 3⌋. Gathering with the chosen column in slot s (0 on top, 1 in the middle, 2 underneath) puts the card at place s × (cards per column) + ⌊p / 3⌋.

- **Balanced base three (21 cards).** Write the card's distance from the middle place, d (−10 to 10), with three digits that are each −1, 0 or +1 (above, level, below) and worth 9, 3 and 1. A deal with the chosen column in the middle turns d into ⌊(d + 1) / 3⌋, which is d with its last digit dropped and a 0 in front. So every deal levels one digit, and after three deals the card is in the middle: place 11 of 21. The places the card can be in shrink from 21 to 7 to 3 to 1.
- **Plain base three (27 cards, Gergonne).** With 27 cards the place after a deal is 9s + ⌊p / 3⌋: the old place's base-three digits shift down one and s becomes the first digit. After three deals the place is s₃s₂s₁ in base three, whatever the start. To send a card to place t (counted from 0), use t's base-three digits as the slots, last digit first.
- **History.** Joseph Diaz Gergonne analysed the general version, any number of piles and deals, in "Recherches sur un tour de cartes", *Annales de mathématiques pures et appliquées* 4 (1813–1814), pp. 276–283 (secondary sources: A. Bolker, "Gergonne's card trick, positional notation, and radix sort", and the survey at arXiv:1809.04072). We did not read Gergonne's paper ourselves.

## Always 1089: the mathematics

Take a three-digit number abc (a, b, c its digits, a not 0), reverse it, subtract the smaller from the larger,
reverse the difference and add.

- **The difference.** abc − cba = 100a + 10b + c − (100c + 10b + a) = 99 × (a − c). The middle digits cancel; only
  the gap between the end digits matters. So there are only nine possible differences: 099, 198, 297, 396, 495, 594,
  693, 792 and 891 (gap 1 to 9).
- **Nine in the middle.** 99 × g = 100 × (g − 1) + 90 + (10 − g) for g from 1 to 9: hundreds g − 1, tens 9, ones
  10 − g. The middle digit is always 9 and the outer digits always add up to 9.
- **The sum.** Adding a difference to its reverse puts 9 in the ones column (the outer digits), 18 in the tens
  (9 + 9: write 8, carry 1) and 10 in the hundreds (the outer digits again, plus the carry): 1089, every time.
- **Equal ends.** If a = c the number is the same backwards and the difference is 0: nothing to reverse or add. 90
  of the 900 three-digit numbers (a = c, any middle digit) end at 0. The Show lets the player choose such a number
  and owns up at the subtraction (owner's decision at the 05c checkpoint).
- **The 099 trap.** If the end digits differ by 1 the difference is 99. Written with three digits it is 099, whose
  reverse is 990, and 099 + 990 = 1089. Read as plain 99 its reverse is 99, and 99 + 99 = 198. 170 of the 900
  numbers go through 099. The game keeps every number at three digits, writing leading zeros in fainter chalk
  (owner's decision), and reversing 120 gives 021.
- **Two digits.** ab − ba = 9 × (a − b), and with the zero kept each difference plus its reverse is 99: 81 starts
  end at 99, the 9 with equal digits (11, 22 … 99) at 0.
- **Four digits.** The same four sums end at one of five totals, decided by the outer pair (first and last digits)
  and the inner pair (second and third): both pairs leaning the same way (first > last and second > third, or both
  <) gives 10890 (3,645 starts); the pairs leaning opposite ways, 9999 (3,645); the inner pair equal and the outer
  not, 10989 (810); the outer pair equal and the inner not, 990 (810); both equal, 0 (90).
- **Five digits** (in these notes only, by the owner's decision): 109890 and 99099 (36,450 starts each), 109989 and
  10890 (8,100 each), and 0 (900). Counted by `check:great-remainder`.
- **A name for it.** David Acheson's *1089 and All That: A Journey into Mathematics* (Oxford University Press, 2002)
  takes its title from the trick, which is its first chapter (Oxford Academic's catalogue entry; we read only the
  catalogue). We could not find where the trick first appeared, and the game makes no claim about its age.

## Doomsday: the mathematics

John Conway's rule for the day of the week, as the game teaches it, with Sunday 0 to Saturday 6:

1. **Easy dates.** In any year these dates fall on the same weekday, the year's doomsday: 4/4, 6/6, 8/8, 10/10,
   12/12; 5/9 and 9/5; 7/11 and 11/7; 3/14; the last day of February; and 3 January (4 January in a leap year).
   Checked for every year 1600–2399 by `check:great-remainder`.
2. **The anchor.** The century's anchor is the doomsday of its 00 year: Tuesday for the 1600s and 2000s, Sunday for
   the 1700s and 2100s, Friday for the 1800s and 2200s, Wednesday for the 1900s and 2300s. They repeat because 400
   Gregorian years are 146,097 days, which is exactly 20,871 weeks (checked).
3. **The year.** From the year's last two digits y: ⌊y / 12⌋ dozens, y mod 12 left over, and ⌊(y mod 12) / 4⌋ fours
   in what's left. Each ordinary year moves the doomsday on a day and each leap year two, and twelve years move it on
   exactly a week and a day (12 + 3 = 15 days), which is why dozens count as one each. The doomsday is the anchor
   plus the three counts, modulo 7. 1969: 5 + 9 + 2 = 16, which is 2 weeks and 2; Wednesday + 2 = Friday.
4. **The date.** Count from the month's easy date: 20 July is 9 days after 7/11, a week and 2; Friday + 2 = Sunday.
5. **Leap years** in the Gregorian calendar: every year divisible by 4, except years divisible by 100, except years
   divisible by 400. 1600 and 2000 were leap years; 1700, 1800, 1900 and 2100 are not.

The game says "anchor", "dozens", "left over" and "fours" in its own words; the method itself is Conway's. Conway's
mnemonic "I work 9 to 5 at the 7-Eleven" for the four odd-month dates is widely quoted and the Reveal uses it.

**Weekdays as numbers.** The Apprentice's keys 0 to 6 run from Sunday to Saturday, the numbering the method counts
in.

### History, from secondary sources

- John Horton Conway (born 26 December 1937, died 11 April 2020), at Cambridge and from 1986 at Princeton, devised
  the method in 1973, after a perpetual-calendar method of Lewis Carroll's (1887). Sources: Wikipedia, "Doomsday rule" and "John Horton Conway"; the Scientific American article on the
  algorithm ("calendar-algorithm"); the MacTutor biography. We did not read Conway's own writing on it.
- The same sources say Conway had his computer quiz him on random dates when he logged in. The game does not
  repeat the claim on screen.

### The Julian and Gregorian calendars

- The Gregorian calendar was introduced by Pope Gregory XIII in 1582. Where it took effect that year (Spain,
  Portugal, the Polish–Lithuanian Commonwealth, the Papal States and most of Italy), Thursday 4 October 1582 (Julian)
  was followed by Friday 15 October 1582 (Gregorian). France and some other territories followed later that year.
- Great Britain and its colonies switched under the Calendar (New Style) Act 1750: Wednesday 2 September 1752 was
  followed by Thursday 14 September 1752. Russia changed for civil use in 1918 (31 January followed by 14 February),
  Greece in 1923 (15 February followed by 1 March).
- In every switch the days of the week ran on unbroken; only the dates jumped. Our rule gives Thursday for 14
  September 1752 (checked).
- Sources: Wikipedia, "Gregorian calendar", "Adoption of the Gregorian calendar", "List of adoption dates of the
  Gregorian calendar by country" and "Calendar (New Style) Act 1750"; Encyclopedia Virginia, "The Gregorian
  Calendar".

**What the game does.** Doomsday uses the Gregorian calendar for every date from 1600 to 2399 (the proleptic
Gregorian calendar before a country switched). A date written down in Britain before 14 September 1752, or in Russia
before 1918, named a different day from the Gregorian date with the same numbers, so its weekday as people knew it
may differ from the machine's. The Reveal's last step says so; the Show does not (owner's decision). The range
1600–2399 covers two whole 400-year cycles and keeps every anchor in play.

**"Born on a …" stores nothing.** The date typed into "A date of your own" lives in the component's state only. It
is not written to the save, the Keyring, the share text or anywhere else; only the keycap is recorded. The e2e test
checks the browser's storage after earning it.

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
| Undo Machine: any opening reply runs the trick | `CHIEF.BAS` 40–60 | In its 1978 version, with a harmless remark of our own in place of the insult. |
| Undo Machine: "add the same" | `CHIEF.BAS` 70, 180 | Its 1978 version words the step just as vaguely, in new words, and a note says the program adds 5. The Show spells it out: add 5. |
| Undo Machine: YES jumps to a missing line 500 | `CHIEF.BAS` 130, 290 | In its 1978 version: the printout stops with an error of our own wording. |
| Undo Machine: small-letter yes is a no | `CHIEF.BAS` 130, 290 | In its 1978 version. |
| Undo Machine: never checks the claimed start | `CHIEF.BAS` 140–250 | In its 1978 version, with a note beside the printout. |
| Undo Machine: the lightning | `CHIEF.BAS` 295–470 | In its 1978 version: a bolt of typed X's of our own shape strikes a teacup on stage; no threat. The secret keycap *Storm in a Teacup*. |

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
| Mind Cards: each card carries exactly the numbers with its binary digit | Every card of six (1–63) and of seven (1–127), number by number | 13 cards, every number placed right |
| Mind Cards: the heads of a number's cards add up to it | Every number 1–63 on six cards, 1–127 on seven | 190 of 190 |
| The Undo Machine: the chain undone brings every start home | Every start from −50 to 200 through the 1978 chain and back, exactly, and through the 1978 one-line formula | 251 of 251 |
| The Undo Machine: whole all the way only when the start + 3 is a multiple of 25 | Every start from −50 to 200 | 22, 47, 72 and 97 in 1–100 |
| The Undo Machine: the apprentice's random chains stay whole | 2,000 seeded chains of 1–7 sums | All whole, all undone |
| The 1978 Undo program's golden behaviours | Its state machine, reply by reply | All hold (see the list above) |
| 21 Cards: every card ends in the middle after three deals | Every start of 21 and of 27 cards, the rule checked against real deals and gathers | 48 of 48, a balanced digit levelled at every deal |
| Gergonne: the slots send any card to any place | Every start × every target of 27 | 729 of 729 |
| Always 1089: three digits end at 1089, or 0 when the ends match | All 900 starts, the sums done with leading zeros kept, and by rule | 810 at 1089, 90 at 0 |
| Always 1089: the difference is 99 × the end gap, with 9 in the middle and outer digits adding to 9 | All 900 starts | 900 of 900 |
| Always 1089: the 099 case | Every start whose ends differ by 1 | 170 starts, all through 099 and 990 to 1089; 99 read without its zero gives 198 |
| Always 1089: two digits | All 90 starts | 81 at 99, 9 at 0 |
| Always 1089: the four-digit rule | All 9,000 starts, the sums against the outer-and-inner-pair rule | 9,000 of 9,000; 10890 ×3,645, 9999 ×3,645, 10989 ×810, 990 ×810, 0 ×90 |
| Always 1089: five digits (told, not taught) | All 90,000 starts | 109890 ×36,450, 99099 ×36,450, 109989 ×8,100, 10890 ×8,100, 0 ×900 |
| Doomsday: the weekday of every date | Every day 1 January 1600 to 31 December 2399, against a count of days from Sunday 2 January 2000 and against Zeller's congruence | 292,194 of 292,194 |
| Doomsday: the easy dates share the year's doomsday | Every month of every year 1600–2399 | 9,600 of 9,600 |
| Doomsday: anchors, leap years, the 400-year cycle | The eight centuries; 1600, 1700, 1800, 1900, 2000, 2024, 2100, 2400; 146,097 days | All hold |

Why 11 and 13: a spare gear must be larger than every gear it guards for a single change to push the rebuilt number out of range; 11 is the smallest prime above 7. One spare gear notices a lie but two suspects can explain it; a second spare gear (13) leaves exactly one. The check script holds both claims for exactly these moduli and the range 0–104.

## Performance

Measured with `requestAnimationFrame` in headless Chromium at 1920 × 1080, against the development server (slower
than a production build) on WSL with software rendering:

| Scene | Frames per second | Longest frame |
|---|---|---|
| Game menu, magician breathing and the sunburst turning | 60 | 17 ms |
| Boomerang's flight (the number, its trail and about 420 dust motes) | 57 | 33 ms |

Prompt 05b measured its signature moments the same way (`requestAnimationFrame` over three seconds, headless Chromium,
1920 × 1080), on a production build served by `next start`:

| Scene | Frames per second | Longest frame |
|---|---|---|
| Mind Cards: the cards flare, the gold pours, the lock opens | 60 | 17 ms |
| The Undo Machine running backwards | 60 | 17 ms |
| 21 Cards: the deal, cards in the air | 60 | 17 ms |
| 21 Cards: the finale, the card rising | 60 | 17 ms |

On the development server the same scenes ran at 50–58 fps before the static parts (card grids, picture cards, the
machine's board and pipes) were memoised. With Chromium's ANGLE D3D11 flags in headless mode every scene runs slower,
05a's idle menu included (34–50 fps), which points at that mode rather than the scenes; a check in a real browser is
the honest test.

Prompt 05c measured its signature moments the same way, on a production build, in both appearances, with 05b's
Undo Machine run alongside as a baseline:

| Scene | Matinee (light) | Evening (dark) |
|---|---|---|
| Always 1089: the envelope tears, the card rises, the title flares | 59 fps, longest frame 33 ms | 47 fps, 33 ms |
| Doomsday: the rings spin and click into the answer | 60 fps, 33 ms | 43 fps, 33 ms |
| 05b's Undo Machine running backwards, for comparison | 60 fps, 17 ms | 49 fps, 33 ms |

The evening's cost is mostly the spotlight's full-screen mask under headless software rendering; the 05c scenes
change more of the picture per frame (whole rings turning, the lit title), so they pay it a little more. Two
savings went in after the first measurement (dark 45 and 43 fps): a ring only blurs with a ghost copy while it
spins freely, not while it ratchets, and the title's glow is one stroke instead of two. A check in a real browser
in the dark theme is the honest test.

## Checking the acts' engines

Each act's exercises are drawn 300 times per lesson and per performance from a fixed seed in `check:great-remainder`, and the right answer must be judged right: Boomerang, Mind Cards, the Undo Machine, 21 Cards, Always 1089, Doomsday and The Liar's Gear. For Always 1089 and Doomsday the answer is also recomputed independently (the sums done; the day counted).

## Regression checks

- `scripts/check-great-remainder.ts`: the table above, exact (no tolerances), plus the 1978 golden behaviours (1500-turn loop, 105 → 0, 0·5·0 → 105, impossible remainders accepted and blamed, negatives, upper-case only, round after round).
- `tests/unit/great-remainder.test.ts`: the 1978 golden tests, 73 from 1·3·3, the Liar's Gear naming a liar, and the first Daily Riddle pinned (3, 4, 5 leaving 2, 2, 1, between 120 and 179: 146).
- `tests/unit/great-remainder-acts.test.ts`: the reverse-chain proof for every start from −50 to 200, the whole starts, exact reading of typed decimals, the 1978 Undo program's golden behaviours (any opening reply, the guess for 7.2, the missing line 500, never checking, the lightning), the Mind Cards' contents, 21 Cards' middle and Gergonne's slots.

## Open questions

- Whether `CHIEF.BAS` was ever printed with a line 500 (a typesetting slip in our copy would explain it). Another printing of the listing would settle it; until then the game keeps the jump to nowhere as the listing has it.

- The wall-clock length of the 1500-turn loop on the machines Creative Computing's readers used. Running the listing on an emulated period machine with a stopwatch would settle it.
- Where the Nicomachus credit came from. A copy of the source the program's author used (perhaps a 1970s puzzle book) would settle it.
