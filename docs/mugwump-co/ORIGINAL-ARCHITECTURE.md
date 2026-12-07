# Mugwump, Hurkle and Snark: how the originals work

Three short BASIC programs from the People's Computer Company family, each hiding something on a 10 by 10 grid and
answering guesses with a different kind of clue. Mugwump and Hurkle are the versions printed in *BASIC Computer
Games* (1978), in Microsoft-style BASIC; Snark is a 1977 adaptation for RTB BASIC. Everything below comes from
reading the listings; details and line-by-line evidence are in [NOTES.md](NOTES.md).

## At a glance

| | Mugwump | Hurkle | Snark |
|---|---|---|---|
| Numbered lines | 56 | 51 | 97 |
| Dialect | Microsoft-style BASIC | Microsoft-style BASIC | RTB BASIC (screen control, `INPUT (1,100)`) |
| Hidden | 4 mugwumps | 1 hurkle | 1 snark |
| Guesses | 10 | 5 (a variable) | Unlimited |
| A guess is | x, y | x, y | x, y, then a radius |
| The clue | Distance to each unfound mugwump, cut to one decimal | Which way to go: N/S and E/W | Inside, outside or on the circle |
| Ends | Never: a new hunt starts at once | Never | When the player says no to another game |

## Mugwump

### Line map

| Lines | What they do |
|---|---|
| 1 to 4 | Title, credits |
| 10 to 110 | The array for four positions, the instructions |
| 240 | Hide the four (subroutine 1000) |
| 250 to 300 | Count the turn, ask for a guess |
| 310 to 400 | For each mugwump: skip if found; found if the guess matches; otherwise print the cut-short distance |
| 410 to 450 | All found? Say how many turns it took |
| 470 to 570 | Ten turns used: list where the rest were |
| 580 to 630 | Back to the start: four more hide |
| 1000 to 1050 | Pick four x values, then four y values, 0 to 9 |

### Control flow

```mermaid
flowchart TD
  Start["Instructions"] --> Hide["Hide four mugwumps (each x, each y: 0 to 9)"]
  Hide --> Ask["Turn T: ask for x, y"]
  Ask --> Loop{"For each mugwump"}
  Loop -->|"already found"| Next["next mugwump"]
  Loop -->|"guess matches"| Found["Mark found, say so"]
  Loop -->|"otherwise"| Distance["Print INT(D*10)/10"]
  Found --> Next
  Distance --> Next
  Next --> Loop
  Next -->|"after the fourth"| All{"All four found?"}
  All -->|"yes"| Win["Say the turn count"]
  All -->|"no, T < 10"| Ask
  All -->|"no, T = 10"| Reveal["List where the rest were"]
  Win --> Hide
  Reveal --> Hide
```

### The interesting parts

- **Distance, cut short.** The straight-line distance is multiplied by ten, cut to a whole number and divided by ten,
  so it always reads a little low. Of the 51 distances possible on the grid, 8 readings stand for two of them.
- **Independent hiding.** Positions are drawn one coordinate at a time with no check for collisions, so two mugwumps
  can share a cell. The loop over all four then finds both with one guess.
- **Found means x = -1.** A found mugwump's x coordinate is overwritten with -1 and skipped from then on.

## Hurkle

### Line map

| Lines | What they do |
|---|---|
| 10 to 30 | Title |
| 110, 120 | Five guesses, a grid of 10 (both variables, printed into the instructions) |
| 210 to 280 | Instructions |
| 285, 286 | Hide the hurkle |
| 310 to 380 | Up to five guesses: found if both coordinates match, otherwise give the direction |
| 410 to 470 | Out of guesses: say where it was; hide another |
| 500 to 540 | Found: say in how many guesses; hide another |
| 610 to 730 | The direction: north or south, then east or west, each only if needed |

### Control flow

```mermaid
flowchart TD
  Start["N = 5 tries, G = 10"] --> Hide["Hide at A, B"]
  Hide --> Ask["Guess K: ask for x, y"]
  Ask --> Hit{"|x-A| + |y-B| = 0?"}
  Hit -->|"yes"| Win["Found in K guesses"]
  Hit -->|"no"| Dir["Print GO, then SOUTH or NORTH if y differs, then WEST or EAST if x differs"]
  Dir --> More{"K < 5?"}
  More -->|"yes"| Ask
  More -->|"no"| Lose["Say where it was"]
  Win --> Hide
  Lose --> Hide
```

### The interesting parts

- **Two answers in one.** Each axis is compared on its own, so a reading halves the ground left and right and up and
  down at the same time. Guessing the middle of what's left needs at most 4 guesses on a 10 by 10 grid; the program
  allows 5.

## Snark

### Line map

| Lines | What they do |
|---|---|
| 10 to 180 | Remarks (the source and the adaptation), screen clearing, a banner |
| 190 to 510 | Rules on request: an empty grid of dots and how to guess |
| 530, 540 | Hide the snark with `RND(-3)` and `RND(-2)` |
| 580 to 670 | Ask for a point; whole numbers only |
| 680 to 760 | Ask for a radius; a whole number, zero or more |
| 770 to 860 | Radius 0 on the snark wins; otherwise inside, outside or on, by comparing squares |
| 870, 880 | Count the guess and ask again |
| 900 to 980 | Won: the count, then play again? |
| 990 to 1030 | A "ready to see more" pause used by the rules |

### Control flow

```mermaid
flowchart TD
  Start["Rules?"] -->|"yes"| Rules["Grid and rules"]
  Start -->|"no"| Hide
  Rules --> Hide["Hide at X, Y (negative RND arguments)"]
  Hide --> Point["Ask for a point A, B (whole numbers)"]
  Point --> Radius["Ask for a radius R (whole, 0 or more)"]
  Radius --> Guess{"R = 0 and on the snark?"}
  Guess -->|"yes"| Win["Caught in K guesses"]
  Guess -->|"no"| Compare{"D² against R²"}
  Compare -->|"less"| Inside["Inside"]
  Compare -->|"more"| Outside["Outside"]
  Compare -->|"equal"| On["On"]
  Inside --> Count["K = K + 1"]
  Outside --> Count
  On --> Count
  Count --> Point
  Win --> Again{"Again?"}
  Again -->|"yes"| Hide
  Again -->|"no"| End["End"]
```

### The interesting parts

- **Exact circles.** Comparing the squared distance with the squared radius keeps "on the circle" exact, with no
  square root.
- **A fixed hiding place?** In Microsoft BASIC a negative argument to `RND` reseeds it, so `RND(-3)` gives the same
  number every time and the snark would always hide in one place. Whether RTB BASIC did the same is an open question
  in [NOTES.md](NOTES.md).

## Quirks and bugs

- Mugwump cuts distances short instead of rounding.
- None of the three checks that guesses are on the grid; Mugwump and Hurkle also take fractions.
- Mugwump and Hurkle never call `RANDOMIZE`, so in Microsoft BASIC the first hunt after loading is always the same.
- Mugwump and Hurkle never stop.

## Playing the original

Mugwump and Hurkle run in any Microsoft-compatible BASIC (GW-BASIC, PC-BASIC, or a modern interpreter); type `RUN`,
then two numbers separated by a comma at each prompt, and break out with Ctrl+C. Snark needs its screen-control lines
(100 and 210) removed and its `INPUT (1,100)` statements turned into plain `INPUT` before it runs elsewhere.

## Sources

- The three listings (kept outside the repo).
- David H. Ahl (ed.), *BASIC Computer Games*, Workman Publishing, 1978.
- "Mugwump (video game)", Wikipedia: <https://en.wikipedia.org/wiki/Mugwump_(video_game)>
