# Tank (2077-A.BAS): how the original works

## At a glance

A two-player duel in IBM PC BASIC, about 140 numbered lines, plain ASCII rather than tokenized. It runs in text mode:
a 40-column title page from the distributing user group, then an 80-column screen. The field is the area inside a
border of solid blocks: rows 2 to 21 and columns 2 to 79. The left tank is character 233 (Θ), starting at row 3,
column 3; the right tank is character 232 (Φ), starting at row 20, column 77. Each side has five tanks, counted on
row 23 under a pair of "tanks" labels in the bottom border.

## Line map

| Lines | What they do |
|---|---|
| 10–280 | Title page in 40 columns with the user group's name and address; wait for a key; switch to 80 columns |
| 1000–1100 | Clear, set the shot characters, draw the border and the opening page, set both tanks and their counts |
| 1100–1270 | The main loop: read one key with `INKEY$`, act on it, redraw both tanks |
| 1280–1430 | One routine per direction per tank: refuse at the border, otherwise erase the tank and step it |
| 1470–1590 | The right tank's shot: one loop per direction, drawing the shot a character at a time until it leaves the field |
| 1600–1720 | The same for the left tank |
| 1730–1980 | The hit test for each side, the flashing, the sound, and taking a tank from the side hit |
| 1990 | Print both counts |
| 2000–2020 | Draw the border |
| 2030–2140 | The end: the winner, "play again", and a farewell |
| 2150–2230 | The opening page of keys |
| 2240–2270 | The miss noise |
| 2280–2400 | The rules page shown on `I` during play |

## Control flow

```mermaid
flowchart TD
  T[Title page, 40 columns] --> K[Any key]
  K --> O[Opening page of keys]
  O --> L{Main loop: one key}
  L -->|move key| M[Step that tank, remember the direction]
  L -->|fire key| F{Was the last move this tank's?}
  F -->|no| N[Miss noise]
  F -->|yes| S[Draw the shot step by step]
  S -->|reaches the other tank| H[Flash 25 times, take a tank]
  S -->|reaches the border| N
  H -->|five lost| E[Winner and play again?]
  H --> L
  N --> L
  M --> L
  L -->|I| R[Rules page] --> L
  L -->|Esc| E
  E -->|Y| O
  E -->|N| B[Farewell, end]
```

## The interesting parts

**One shared direction.** Every move key sets a single variable to a letter that names both the direction and the
tank that moved. When a tank fires, the program looks at that letter. If it is one of the other tank's letters, or
nothing has moved yet, no shot is fired: the program erases the tank's own cell (it is redrawn at once) and plays the
miss noise. So only the player who moved last can fire.

**The shot is a loop that owns the program.** Firing jumps into a loop that steps the shot one character, draws it
in bright white, tests it against the other tank, and repeats until the shot is past the last row or column. No keys
are read meanwhile. The PC's keyboard buffer keeps up to fifteen keys pressed during the flight, and the main loop
works through them as soon as it is back.

**A hit.** The hit tank's cell flashes between an inverse bullet and a plain one twenty-five times, with three short
notes each time when the sound is on. The hit side loses one tank. Nothing moves: the shooter and the hit tank stay
where they are.

**Keys.** The arrow keys reach BASIC as two characters, a zero and a letter, and the program tests only the last
character. A plain capital `H` therefore moves the right tank up, and a capital `R` (the letter Insert sends) fires
it. Capital `M`, `K` and `L` are explicitly ignored, so they do not act as arrows; `H`, `P` and `R` were missed.

## Quirks and bugs

- Only the player who moved last can fire.
- The whole game freezes while a shot is in the air.
- A hit tank is not moved, so the same shot line is often still open.
- A capital `H` moves the right tank up and a capital `R` fires it.
- The hit routines leave the shot loop with a `GOTO` back to the main loop rather than returning, leaving two
  `GOSUB` frames on BASIC's stack each time. Nine hits at most in a game keep it well inside the limit.
- Tanks can drive onto the same character; nothing stops it.
- The credit line spells Toronto with its last two letters swapped.

## Playing the original

Run it in GW-BASIC or BASICA (or PC-BASIC on a modern machine). Speed depends on the machine: on a 4.77 MHz PC a
shot crosses the screen in under two seconds; on anything faster it is near instant.

## Sources

- The listing itself (`2077-A.BAS`), read from the source kept outside this repository.
