# Nicoma (NICOMA.BAS): how the original works

A 28-line program in Microsoft-style BASIC from Creative Computing. It needs nothing but `PRINT`, `INPUT`, a `FOR`
loop and `GOTO`, so it ran on almost any machine of its day, from a teletype on a timesharing system to an early
microcomputer.

## At a glance

| | |
|---|---|
| Lines | 28 |
| Dialect | Microsoft-style BASIC (numeric and string `INPUT`, `TAB`) |
| Input | Three numbers, then a word |
| Output | Plain upper-case text |
| Ends | Never: it loops until the interpreter is stopped |

## Line map

| Lines | What they do |
|---|---|
| 2–10 | The title, the publisher, and a credit to Nicomachus |
| 20–30 | Asks the player to think of a number from 1 to 100 |
| 40–65 | Asks for the remainders by 3, 5 and 7, one `INPUT` each |
| 70–90 | Says it is thinking, then runs an empty loop of 1500 turns |
| 100–130 | Works out 70a + 21b + 15c and takes away 105 while the total is more than 105 |
| 140–200 | Names the number and asks whether it was right; YES or NO only |
| 220–240 | Cheers on YES; blames the player's arithmetic on NO |
| 250–270 | Says it will try again and goes back to line 20 |
| 999 | `END`, never reached |

## Control flow

```mermaid
flowchart TD
  A["Title and credit (2–10)"] --> B["Think of a number, 1 to 100 (30)"]
  B --> C["INPUT remainder by 3, by 5, by 7 (40–65)"]
  C --> D["'Thinking': empty loop of 1500 (80–90)"]
  D --> E["D = 70a + 21b + 15c (100)"]
  E --> F{"D more than 105? (110)"}
  F -- yes --> G["D = D − 105 (120)"] --> F
  F -- no --> H["Print D, ask 'right?' (140–160)"]
  H --> I{"Reply (170–180)"}
  I -- "YES" --> J["Cheer (220)"]
  I -- "NO" --> K["Blame the player's arithmetic (240)"]
  I -- "anything else" --> L["Say it doesn't understand (190)"] --> H2["Ask again (160)"] --> I
  J --> M["'Let's try another' (260)"]
  K --> M
  M --> B
```

In pseudo-code:

```
print title
loop forever:
    ask for the number to be thought of
    a, b, c = input remainders by 3, 5, 7
    count from 1 to 1500 doing nothing
    d = 70a + 21b + 15c
    while d > 105: d = d - 105
    repeat:
        reply = input "your number was d, right?"
    until reply is exactly "YES" or "NO", complaining otherwise
    cheer if YES, blame the player if NO
```

## The interesting parts

**The weights.** 70 is a multiple of 5 and 7 that leaves 1 when divided by 3; 21 is a multiple of 3 and 7 that
leaves 1 by 5; 15 is a multiple of 3 and 5 that leaves 1 by 7. So 70a + 21b + 15c leaves a by 3, b by 5 and c by 7,
and taking away 105s keeps all three. This is the Chinese remainder theorem for 3, 5 and 7.

**The reduction.** Lines 110–130 take away one 105 at a time. A reasonable sum needs at most about ten passes, but a
huge remainder typed by a player would keep the loop busy for a long time.

**The pause.** Line 90 is pure theatre: an empty loop between "let me think" and the sum.

## Quirks and bugs

- Exactly 105 is never reduced (the test is "more than 105").
- Negative totals are never touched, so negative remainders give negative "numbers".
- Remainders are never checked. Off-by-a-divisor ones still work; others give a wrong number, and the player is
  told their arithmetic is wrong.
- Only upper-case YES and NO are understood.
- There is no way to stop except the interpreter's break key.

Each is checked and explained in [NOTES.md](NOTES.md).

## Playing the original

Any Microsoft-style BASIC runs it as listed: a period machine in an emulator, or a modern interpreter that accepts
line numbers. Type the three remainders, answer YES or NO in capitals, and press the interpreter's break key to stop.
In this game, 1978 mode plays the same rules on a teletype, with Esc as the way out.

## The second listing: the Undo Machine's chain (`CHIEF.BAS`)

Act 3 takes its arithmetic from a second Creative Computing listing of 51 lines. Its host character, built on an
ethnic stereotype, is not described here or anywhere in the game (see CHANGES-FROM-ORIGINAL.md); this section is
about the logic only.

| Lines | What they do |
|---|---|
| 2–6 | Title and publisher |
| 10–50 | The host's introduction; asks whether the player is ready, and makes a remark unless the reply is exactly YES |
| 60–90 | The six sums (add 3, ÷ 5, × 8, ÷ 5, add 5, − 1), and asks for the result |
| 100–110 | The guess: (result + 1 − 5) × 5 ÷ 8 × 5 − 3, the chain undone; asks whether it is right |
| 120–130 | YES jumps to line 500, which does not exist |
| 140–250 | Anything else: asks for the starting number and prints the chain worked forward from it |
| 260–290 | Asks whether the player believes it now; YES jumps to the missing line 500 |
| 295–470 | Anything else: a lightning bolt typed out of X's, a row of #, a parting remark |
| 480–520 | Ends (510, a goodbye, is never reached) |

```mermaid
flowchart TD
  A["Title (2–6)"] --> B["Ready? (20–30)"]
  B -- "exactly YES" --> D
  B -- "anything else" --> C["A remark (50)"] --> D["The six sums; INPUT result B (60–90)"]
  D --> E["C = (B + 1 − 5) × 5 / 8 × 5 − 3 (100)"]
  E --> F{"Right? (110–130)"}
  F -- "YES" --> X["GOTO 500: no such line, the program stops with an error"]
  F -- "anything else" --> G["INPUT start K; print K+3, /5, ×8, /5 +5, −1 (140–250)"]
  G --> H{"Believe me now? (260–290)"}
  H -- "YES" --> X
  H -- "anything else" --> I["Lightning of X's (295–450), a remark (470)"] --> J["END (520)"]
```

**The inverse.** Line 100 is the chain run backwards with each step replaced by its opposite: + 1 undoes − 1, − 5
undoes + 5, × 5 undoes ÷ 5, ÷ 8 undoes × 8, × 5 undoes ÷ 5, − 3 undoes + 3. Because the steps are applied last first,
the formula is the whole inverse function in one line.

**The quirks.** Any opening reply runs the trick; the fifth instruction is vague about what to add (the code adds 5);
most starting numbers turn into decimals on the way (only those 3 short of a multiple of 25 stay whole); YES leads to
a missing line; small-letter "yes" counts as no; the forward working is never compared with the player's result.
Each is checked in [NOTES.md](NOTES.md).

## Sources

- The listing itself (`NICOMA.BAS`), read-only, outside the repository.
- The second listing (`CHIEF.BAS`), read-only, outside the repository, for Act 3's arithmetic only.
- Acts 2, 4, 5 and 6 (Mind Cards, 21 Cards, Always 1089 and Doomsday) have no listing behind them; there is no
  original architecture to describe for them. Their mathematics and its checks are in NOTES.md.
- For the interpreter's behaviour on `INPUT` (re-asking when a reply is not a number), the general behaviour of
  Microsoft BASIC interpreters of the period; we did not run the listing on period hardware.
