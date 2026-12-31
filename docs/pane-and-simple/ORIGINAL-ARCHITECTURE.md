# Pong-Pong (PONGPONG.BAS): how the original works

## At a glance

A one-player text-mode game in IBM PC BASIC, lines 1000 to 2730. The ball is `@` on an 80 by 25 screen, inside a
border; it may be in columns 3 to 78 and rows 2 to 23. The target is a shaded block that blinks. Paddles are the
characters `/` and `\`. It was one of a set of programs: leaving it chains to a program called MENU.

## Line map

| Lines | What they do |
|---|---|
| 1000 | Jump to the opening |
| 1010–1180 | The main loop: move the ball, look at the character there, redraw, read the clock, turn at the edge, read one key |
| 1200–1330 | Set up: clear, reset the clock, put the ball in the upper middle, draw the border |
| 1340–1430 | One step in each of four directions, held inside the field |
| 1440–1530 | The ball meets a paddle: turn, with a click |
| 1540–1690 | A paddle key: draw the paddle where the ball is and turn at once |
| 1700–1710 | Turn straight back at the edge |
| 1720–1810 | Move the target, reset the clock, count the target |
| 1820–1940 | A hit: score, a run of notes, then the next target or the closing page |
| 1960–2350 | The opening page with a bouncing dot, and the instructions |
| 2360–2550 | Choose the seconds per target, then start |
| 2560–2660 | The end when nothing was hit |
| 2670–2730 | The author's closing note |

## Control flow

```mermaid
flowchart TD
  O[Opening and instructions] --> T[Choose 1 to 60 seconds]
  T --> S[Clear the field, place a target]
  S --> L{Main loop}
  L -->|paddle ahead| P[Turn] --> L
  L -->|slash key| D[Draw a paddle here and turn] --> L
  L -->|edge| B[Turn back] --> L
  L -->|time is up| M[Move the target, count it]
  M -->|more to come| L
  M -->|counter reaches six| E[Closing page]
  L -->|target ahead| H[Score]
  H -->|counter under five| S
  H -->|otherwise| E
  E -->|again| T
  E -->|enough| X[Chain to MENU]
```

## The interesting parts

**The screen is the map.** There is no array. The program asks BASIC's `SCREEN` function which character is in the
cell the ball is moving into, and a slash, a backslash or a shaded block is all it needs to know.

**Directions as numbers.** Up, right, down and left are 1 to 4. A paddle adds or takes away one, depending on its
shape and on whether the ball was moving up and down or across; the edge adds two.

**Paddles remain.** Nothing removes a paddle until the field is cleared, which happens after every hit. A target that
runs out of time moves without clearing anything, so a poor player gets a more crowded board.

## Quirks and bugs

- The target counter goes up as each target is placed, before it is played, so the game ends after the fourth target,
  not the fifth.
- If time runs out on the last target and there was at least one hit, the program goes to the closing page through the
  line that adds a point: the score shown is one too many.
- Time is read from the seconds of the clock alone, 0 to 59, so a choice of 60 never runs out.
- The program sets the computer's time of day to midnight, again and again.
- One line of the closing page refers to a line 20 that doesn't exist; it can't be reached with that condition true.

## Playing the original

It needs BASICA or GW-BASIC (or PC-BASIC today). The ball moves as fast as the interpreter runs, so on anything but an
early PC it is far too quick. Leaving it looks for a program called MENU.

## Sources

- The listing itself (`PONGPONG.BAS`), read from the source kept outside this repository.
