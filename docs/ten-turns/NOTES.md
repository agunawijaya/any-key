# Ten Turns in the Pit: notes

The lab book: what we checked about the 1970s program, what its bugs do to the game, and the simulations behind
Classic, Tactics, the Daily Pit and Lifeline. Every number here is locked by `scripts/check-ten-turns.ts`.

## Verified facts about the original

Our copy is `RABBIT.BAS`, a tokenized GW-BASIC file of 82 numbered lines and 2,304 bytes: a PC version that clears
the screen and seeds the random numbers from the clock. We turned it back into text with
`scripts/detokenize-gwbasic.ts`, kept the listing outside the repo, and read it line by line.

1. **The pit** is a circle of radius 10 around (0, 0). The rabbit starts on whole-number coordinates from -10 to 10
   each way, drawn again until it is inside the circle (lines 41 to 46), so every one of the 317 whole-number points
   in the pit is equally likely.
2. **The drop.** The player types any two numbers, whole or not, for where to be dropped, and is asked again if the
   point is outside the pit (lines 50 to 60). Landing exactly on the rabbit squashes it and ends the game at once
   (lines 65 to 69). A blind drop has a 1 in 317 chance.
3. **Ten turns** (line 70). Each turn the program reports the rabbit's position and distance, then asks for an angle.
4. **Running.** Any multiple of 45 degrees is accepted, including 360, 405 and negative ones (line 110). The step is
   1, or the square root of two on the diagonals (lines 112 and 113), worked out with sine and cosine and a pi of
   3.14159 (lines 120 and 121). A run that would end outside the pit is refused and the angle is asked again
   (lines 125 and 126). The new position is rounded to whole numbers (lines 132 and 133).
5. **Running into the rabbit** (stepping onto its cell) is fatal (lines 136 to 138).
6. **The pounce** (lines 150 to 271). The rabbit works out the angle to the player: the angle off the x axis is cut
   to whole degrees, then put in its quarter of the circle, then rounded to the nearest 45 degrees. It moves 1 along
   the axes and 1.5 on the diagonals, rounded to whole numbers, so a diagonal pounce lands one cell across and one
   up, like a chess king.
7. **Chained pounces** (lines 140, 315 to 322). After a pounce that misses, the rabbit pounces again when a random
   whole number from 1 to P1 comes up 1; P1 starts at 2 and grows by one each pounce. So the chances are 1 in 2,
   then 1 in 3, then 1 in 4: a second pounce half the time, a third one time in six, a fourth one time in 24, and
   e - 1 = 1.718 pounces a turn on average. Measured over 200,000 turns: 50.2 %, 16.9 %, 4.2 %, 1.724.
8. **A landing is noticed late.** When a pounce lands on the player the chain stops (line 315), but the crunch is
   only declared at the start of the next turn (line 90).
9. **Source.** The title lines name Creative Computing, Morristown, New Jersey, and no author. The program is in
   David Ahl's *More BASIC Computer Games* (Creative Computing, 1979); the program notes reproduced on the Internet
   Archive say it was conceived and written by Philip Stanway. We could not open the book's page itself to confirm
   the credit (see Open questions).
10. **The random seed.** Line 40 re-seeds from the clock's seconds on every retry of the rabbit's start. In GW-BASIC
    a reseed keeps the lowest byte of the generator's state (as PC-BASIC, a faithful emulation, implements it), so a
    retry within the same second still draws a new point: the program does not hang there.

## Quirks and bugs

| Quirk | What happens | Where | In our game |
|---|---|---|---|
| **The middle-row pull** | Line 131 works out the new y from `INT(Y1+1000)/1000`: the `+` should be `*`. Whatever y was, this is about 1, so after every run the player's y is 0 (ran south), 1 (east or west) or 2 (ran north). The player is dragged back to the middle rows every turn. | 131 | Kept in the 1970s mode; fixed everywhere else |
| **Past the wall** | The wall check (line 125) looks at where the player would be before the pull moves them. So the pull can carry a player outside the pit: from (-9, -1), running north-west lands on (-10, 2). | 125 to 133 | Kept in the 1970s mode |
| **The frozen rabbit** | With the player straight north of it (same x, y above), the program sets the angle to 90 and jumps straight past the move (line 281 goes to 315). The rabbit stays put, though it still rolls for more pounces. | 281 | Kept in the 1970s mode |
| **The last-turn loophole** | Because a landing is only checked when the next turn starts, a landing in turn ten is never checked: the loop ends and the player is released with the rabbit sitting on them. | 315, 323 | Kept in the 1970s mode |
| **The rabbit leaves the pit** | Nothing keeps the rabbit inside the circle. Chasing a player along the wall it can step out: from (0, 10) towards (3, 9) it lands on (1, 10). | 270, 271 | Kept in the 1970s mode; in our pit it bonks off the wall |
| **Angles cut before rounding** | The pounce angle is cut to whole degrees before it is rounded to 45, so the boundary between straight and diagonal sits at 23 degrees, not 22.5: a player at 22.6 degrees still gets a straight pounce. | 160, 250 | Kept in the 1970s mode |
| **B = 1 for east** | Due east, the program writes the angle as 1, not 0; rounding to 45 turns it back into 0. Harmless. | 301 | Kept |
| **A spare array** | Line 103 stores a space in `A$(RP,RP1)` and `A$(HP,HP1)`; all four indexes are always 0 and the array is never read. It quietly creates an 11 by 11 string array. | 103 | Left out |
| **Rough pi** | 3.14159 leaves tiny remainders (the cosine of "90 degrees" is 0.0000013); the rounding hides them. | 120, 260 | Kept in the 1970s mode |
| **Unreachable branch** | The `ON ... GOTO` jumps on lines 170 to 190 have a middle target (back to line 10) that only a zero sign could reach, and zeros are handled earlier. | 170 to 190 | Not needed |

## Simulations

All runs are seeded with the kit's `createRng`; "best play" is exact (the solver in `lib/ten-turns/solver.ts`
works backwards from turn ten over every position), the other players are simulated (12,000 games each).

### The 1970s game, as written and with its quirks fixed

The rabbit starts anywhere in the pit; the best player drops on the best cell, the others on the middle (runner)
or anywhere (random). "Runs away" means: always the angle pointing most directly away from the rabbit.

| Rules | Picks at random | Runs straight away | Best play |
|---|---|---|---|
| As written | 5.1 % | 33.4 % | 86.9 % |
| Line 131 fixed (the rest as written) | 8.5 % | 50.5 % | 96.2 % |
| All quirks fixed | 2.4 % | 24.1 % | 33.7 % |

**What the line 131 bug does.** It makes the game harder for every kind of player: a runner survives a third of the
time instead of half, because every run drags them back towards the middle, where the rabbit usually is, and they
can never put north-south distance between them. **Best play as written is high only because of the frozen rabbit**:
the best player gets straight north of the rabbit and keeps running north (the pull keeps them on row 2, x
unchanged), and the rabbit never moves. With the line fixed that trick is easier still (96 %). With every quirk
fixed the game is brutal: even perfect play survives a blind drop only a third of the time, and from three steps
away it is all but lost (2.9 %).

**What each quirk is worth to best play** (exact, one switch at a time):

| Rules | Best play |
|---|---|
| As written | 86.9 % |
| The last-turn loophole closed | 86.2 % |
| The frozen rabbit fixed | 26.7 % |
| Line 131 fixed | 96.2 % |
| Only the loophole left | 42.2 % |
| All quirks fixed | 33.7 % |

The loophole is worth little in the program as written, where the frozen rabbit already does the work, but on its
own it lifts perfect play from 33.7 % to 42.2 %: a landing in turn ten is always forgiven.

### Classic: a fair start

Classic plays the fixed rules. Because the blind drop could put the rabbit next to the player, where even perfect
play has no chance, Classic decides where the rabbit was only after the drop: on the player one time in 317 (the
squish, as in the original), otherwise anywhere the best possible play still survives at least 40 % of the time.
Measured: every drop leaves at least 75 fair cells; the worst fair start is 40.2 %; best play averages 57.6 % over
all drops (55.7 % from the middle, matched by playing the real rules with the solver's moves: 54.6 % in 8,000 games).

### Tactics

The Tactics solver (`lib/ten-turns/tacticsSolver.ts`) is exact for plain steps against one rabbit, with the hat and
the dazed state; it is checked against the engine (`lib/ten-turns/tactics.ts`) at 500 random positions in five pits
(largest gap 9 in a million, from 32-bit storage). The policy (`lib/ten-turns/tacticsPolicy.ts`) adds tools,
burrows and carrots by looking one turn ahead over every way the rabbits' pounces can go, with their exact chances.

Two rules came out of these simulations:

- **Dazed after a bonk.** At first a rock stopped a pounce dead every time, and the solver found a way to hide
  behind one rock for the whole game (100 % survival). Now a rabbit that bonks steps round obstacles on its next
  turn, so one rock buys one turn.
- **Burrows cave in.** At first burrows could be reused, and the solver found a tunnel ping-pong that was never
  caught. Now a burrow (and a tunnel's far end) caves in behind you.

Rabbit starts were then tuned pit by pit (the solver rates every start in a pit at once), so each chapter's pits fall
in a band of policy survival. Results, 200 games per pit (`npx tsx scripts/check-ten-turns.ts`):

| Chapter | Pit | Survived | Untouched (hat kept) | Tools to spare |
|---|---|---|---|---|
| 1 | First Drop | 90.5 % | 68 % | 90 % |
| 1 | Read the Arrow | 99 % | 90 % | 86 % |
| 1 | Hat Trick | 96 % | 86 % | 84 % |
| 1 | Ring of Stones | 99.5 % | 93 % | 99.5 % |
| 2 | Rabbit Holes | 91 % | 50 % | 50 % |
| 2 | Down and Across | 94 % | 76 % | 42 % |
| 2 | Warren | 96 % | 94 % | 95.5 % |
| 2 | Last Hole | 89 % | 64 % | 66 % |
| 3 | Carrot Toss | 96 % | 80 % | 22 % |
| 3 | Kitchen Garden | 89 % | 65 % | 27 % |
| 3 | Two for One | 90 % | 77 % | 0 % |
| 3 | Snack Run | 97 % | 90 % | 25 % |
| 4 | Double Trouble | 90.5 % | 68 % | 76 % |
| 4 | Pincer | 91 % | 65 % | 74 % |
| 4 | Hide and Seek | 92 % | 68 % | 69 % |
| 4 | Stampede | 88 % | 71 % | 88 % |
| 5 | The Big Pit | 88.5 % | 77 % | 68 % |
| 5 | Clever Clogs | 86 % | 51 % | 86 % |
| 5 | Outfoxed | 93.5 % | 82 % | 83 % |
| 5 | The Big One | 89 % | 57 % | 89 % |

The policy is a lower bound on good play: it only looks one turn ahead with its tools.

### The Daily Pit

A day's ground (rocks, burrows, patches, tools, kind of rabbit) comes from the day's number; the ground is solved
once (about 1.3 s) and hiding places are tried in a seeded order until one is fair: from the best drop, with no
tools, good play survives between 70 % and 92 % of the time. Generating a day takes 1.3 to 3.1 s. Over the 24 days
the check covers, the policy survived 87.5 % to 100 % of 80 games each; two days needed a second hiding place.

### Lifeline

Lifeline (prompt 10d) gives the player a way out: a friend walks round the rim with a rope, and you win by
standing on the cell it hangs into and lasting one more rabbit hop. The engine is `lib/ten-turns/lifeline.ts`,
the solver `lifelineSolver.ts`, the three stand-in players `lifelinePolicy.ts`. A pit is deterministic once you
choose your steps (its seed breaks the rabbits' ties and sets the stumbles and crouches), so the solver walks
forward over every position you could be in and finds the quickest escape exactly. ADR 0017 records the rules.

**Two rules had to change.** As first written, a plain rabbit landed as close to you as it could, and a rabbit
landing within two cells of the rope made your friend yank it up. Together they make every pit unwinnable once
your friend is jumpy: a rabbit that always lands next to you is always within reach of wherever you stand, the
rope included. We compared four versions on random starts (40 starts each, ten turns; the few wins under the
first three are starts that begin right by the rope):

| Setup (random starts) | As written: closest, yank within 2 | Closest, yank next to the rope | Lines up, yank within 2 | **Lines up, yank next to the rope** |
|---|---|---|---|---|
| Radius 4, one Hopper, calm friend | 100 % | 100 % | 100 % | **100 %** |
| Radius 4, one Hopper, jumpy friend | 3 % | 3 % | 3 % | **100 %** |
| Radius 5, one Hopper, jumpy friend | 10 % | 13 % | 10 % | **100 %** |
| Radius 5, Hopper with nips | 10 % | 13 % | 10 % | **100 %** |
| Radius 5, Knight with nips | 10 % | 60 % | 10 % | **100 %** |
| Radius 5, Hopper and Long-ear | 3 % | 15 % | 3 % | **100 %** |

The numbers are the share of starts the solver can win; this comparison was run once, while the rules were being
settled, and the checks don't repeat it. The game plays the last column: a plain rabbit that
can't land on you lands where it could pounce on you next time (it lines up its next hop), and only a landing
next to the rope cell, or on it, scares your friend.

Three smaller rules came out of the same runs:

- **The stalker waits ahead of your friend.** A stalker that dived next to the rope whenever you came near could
  keep it yanked up for ever (10 % of starts winnable). Now it waits between you and the spot the rope will reach
  two walks from now, so a stumble that turns your friend round can leave it on the wrong side: every start
  winnable, the sensible player 77 %, the careless one 58 %.
- **A crouch is never a trap.** A crouched rabbit covers every cell within two of it, so from right beside it no
  step is safe. A rabbit only crouches if you are left at least one safe step.
- **The clever rabbit stays beatable.** It looks two turns ahead (its hop, your safest reply, its next hop) and goes
  where you are left the fewest safe steps. Against it the solver still wins 93 % of random starts, but the
  sensible player only 31 %: it appears only in the last pit, placed with care.

**Nobody careful gets caught, so the hat came in.** Both the sensible and the careless player read the danger tiles
and never step on one, and neither was caught in any game: the pits are lost at dusk, when the rope was never
reached in time. To make the rabbit more than a moving wall the owner gave Lifeline the bobble hat from Tactics:
it takes the first landing on you (the rabbit bonks off and springs back) and is gone. The **risk-taker** plays
like the sensible player but spends the hat on a tile only one rabbit threatens when that meets the rope two turns
or more sooner. The hat changed none of the targets, because the sensible player doesn't spend it, and it made
pits with a fast friend or a crouching rabbit a real choice: in In a Hurry the risk-taker gets out 92 % of the time
against the sensible player's 66 %.

**The stand-in players pick at random between equally good steps.** Since a pit replays the same way, a player
that always made the same choice would win a pit every time or never. The sensible player takes any safe step
that still reaches the rope's earliest spot in time, so a pit's rate shows how many reasonable paths lead out.

**How the pits were made.** For each pit we fixed the chapter's rabbits, rocks and friend, then tried a few hundred
random starts (player, rabbits, rope cell, which way the friend walks, each with its own seed). A start was kept if
the solver could escape it with the hat on and with all three medals at once, by turn four or later, and if the
sensible and careless players' rates (150 games) fell in the band we wanted; we then chose among those by eye and
measured the choice again over 1,000 games. Each pit's seed in `lifelinePits.ts` is the one it was found with.

The fifteen pits, 1,000 games for each player (`npx tsx scripts/check-ten-turns.ts`):

| Chapter | Pit | Radius | Quickest escape | With the hat on | Sensible | Risk-taker (hat spent) | Careless |
|---|---|---|---|---|---|---|---|
| 1 | Hello Up There | 4 | turn 6 | turn 6 | 98.1 % | 99.1 % (1 %) | 47.6 % |
| 1 | Meet Me There | 4 | turn 6 | turn 6 | 86.7 % | 90.0 % (10 %) | 21.8 % |
| 1 | The Long Way Round | 4 | turn 6 | turn 6 | 78.7 % | 80.3 % (13 %) | 41.1 % |
| 2 | Wobbly Knees | 5 | turn 6 | turn 6 | 81.5 % | 81.7 % (1 %) | 31.0 % |
| 2 | Cold Feet | 5 | turn 7 | turn 7 | 76.0 % | 79.7 % (10 %) | 11.4 % |
| 2 | Butterflies | 5 | turn 7 | turn 7 | 67.1 % | 69.8 % (3 %) | 19.2 % |
| 2 | In a Hurry | 5 | turn 5 | turn 5 | 66.3 % | 91.9 % (41 %) | 14.4 % |
| 3 | Knight Watch | 5 | turn 4 | turn 5 | 68.3 % | 74.3 % (24 %) | 33.2 % |
| 3 | Crouching Knight | 5 | turn 5 | turn 6 | 55.3 % | 87.5 % (100 %) | 36.3 % |
| 3 | Stony Ground | 5 | turn 7 | turn 7 | 63.0 % | 63.0 % (1 %) | 34.2 % |
| 3 | On Guard | 5 | turn 5 | turn 6 | 53.5 % | 62.8 % (57 %) | 11.7 % |
| 4 | Long Ears | 5 | turn 7 | turn 7 | 47.9 % | 51.4 % (11 %) | 6.2 % |
| 4 | Odd Couple | 5 | turn 6 | turn 6 | 46.2 % | 46.2 % (32 %) | 24.2 % |
| 4 | Two Minds | 5 | turn 3 | turn 5 | 56.3 % | 56.3 % (0 %) | 25.5 % |
| 4 | Last Light | 5 | turn 3 | turn 4 | 52.3 % | 68.7 % (33 %) | 16.8 % |

By chapter, against the prompt's targets for the sensible player:

| Chapter | Sensible | Target | Careless | Gap |
|---|---|---|---|---|
| 1. The Rope | 87.8 % | about 85 % | 36.8 % | 51 points |
| 2. Nerves | 72.7 % | about 70 % | 19.0 % | 54 points |
| 3. The Knight | 60.0 % | about 60 % | 28.9 % | 31 points |
| 4. Two of Them | 50.7 % | about 50 % | 18.2 % | 33 points |

Every pit can be escaped with all three medals at once (Out, Quick and Hat On), and no stand-in player was caught
in any of these games. In Odd Couple and Two Minds the risk-taker does no better than the sensible player.

### The Arena

The Arena (prompt 10b) is the game in real time. Its rules are `lib/ten-turns/arena.ts`, one fixed tick of 1/120 s
at a time; ADR 0034 records them. Nothing can be solved here, so the difficulty is set with a stand-in player
(`arenaBot.ts`) that has a person's slowness:

- **Reaction:** it sees the pit as it was a reaction time ago, drawn afresh for every pounce between 0.2 and 0.32 s.
- **Steering:** it steers up to 0.25 radians off where it means to.
- **Between pounces:** it circles the rabbit at about five lengths, keeping off the wall.
- **Escaping:** when the shadow target is under it, it runs straight out of it, or along the wall if the wall is in
  the way.
- **Dashing:** only when it believes walking won't get it out in time.

It never panics and never misjudges, so people will do worse than it: its rates are upper bounds.

**How the numbers were found.** The first prototype gave the rabbit 0.75 s of crouch before the leap, plus a leap of
about half a second. The stand-in survived every game, because running on the spot round the rabbit outpaced its aim
and a reaction at 0.25 s left plenty of time.

Three changes made it a game:

- The aim was fixed at the start of the crouch, with no tracking during it.
- The rabbit was made to lead the kid's running.
- The crouch was shortened round by round.

Stage one then showed a 97 % survival on Normal against the plain rabbit alone. The roster (the jumper, the stalker
and the clever one) made it easier still, since the stalker never chains. Shortening the windows again to 0.45 s
(round 1) and 0.2 s (round 10) on Normal, and widening the catch to 1.35 lengths, gave the numbers below. The ring
drawn on the floor is 15 % wider than the catch.

The full check plays 400 Survival games per line, 80 Endless games per difficulty, and 120 games on each of the first
12 Daily Arenas:

| Survival | Stand-in survives ten rounds |
|---|---|
| Gentle | 99.5 % |
| Normal | 90.3 % |
| Normal, slower reactions (0.3 to 0.42 s) | 77.5 % |
| Normal, never dashing | 65.5 % |
| Fierce | 61.3 % |

- **A game:** a Survival game lasts 64 s on average, within the 60 to 90 s the prompt asked for.
- **Endless:** the stand-in reaches round 116 on Gentle (Endless is near endless there, by design), round 22 on Normal
  and round 14 on Fierce. Twenty-Five and Counting is out of reach of most Normal runs, as a legendary keycap should be.
- **Daily Arenas:** the hardest of the first 12 was survived 80 % of the time.

**Why about 90 % on Normal.** The stand-in plays the way a calm, practised player does. A first-time player loses
some games to panic and to running into the wall, so for them Normal is a game they can expect to win within a few
tries. Fierce is for people who have learned to turn sharply when the clever rabbit's shadow appears. Gentle
(crouches from 0.65 s down to 0.38 s, chains less often) and the slower game speed are for everyone else.

**Feel:**

- **Input:** it is read once per animation frame and acts on that frame's first tick, so a press shows within the
  same frame.
- **No inertia.**
- **The dash:** it goes 2.55 lengths in 0.15 s.
- **The dash buffer:** a press up to 0.12 s before the cooldown ends still dashes.
- **The coyote window:** 0.08 s after a landing that would catch, which is ten ticks.
- **Under the paws:** a landing while dashing counts as the closest near miss, not a catch.

**Frame rate.** The dev build at 1920 × 1080 on the development laptop runs 43 to 56 frames a second. Classic's pit
with the kid in it, measured the same way, runs 49 to 60. Both draw about a hundred fills and strokes a frame, and
the main thread is idle 86 % of the time, so the limit is the dev build and the GPU, not the Arena's code.

### The four looks

Prompt 10c added the Gladiator Arena, the 1970s Graph Paper and the Sci-Fi Lab (ADR 0035). A look is drawing only:
`tests/unit/ten-turns-styles.test.ts` plays the same seeded Tactics demo (360 frames) and the same seeded Arena game
on Fierce through all four styles, using a canvas that draws nothing, and gets identical games from each. It also draws
the release, the squish's page, the crunch and the burp in every style by day and by night.

Frame rates on the development laptop, dev build, 1920 × 1080, 240 frames after the game has settled:

| Look | Classic, light | Arena, light | Classic, dark | Arena, dark |
|---|---|---|---|---|
| Spooky Storybook | 60.2 | 60.0 | 60.1 | 58.9 |
| Gladiator Arena | 59.2 | 59.9 | 60.1 | 60.0 |
| 1970s Graph Paper | 60.1 | 60.1 | 60.3 | 60.1 |
| Sci-Fi Lab | 60.1 | 60.1 | 58.8 | 60.3 |

Each style paints its backdrop once per size, appearance and pit. Every frame it draws only the figures, props, marks
and effects. The plotter's glow uses `shadowBlur` on its own strokes only; the Lab's light strips are painted once.

## Regression checks

`npm run check:ten-turns` (`scripts/check-ten-turns.ts`, about 50 to 100 s on eight cores; `--quick` for a faster pass):

- The 1970s module against the program: angles in all four quarters, the 23-degree boundary, B = 1, the frozen
  rabbit (on and off), the pull to rows 0 to 2 from every cell and angle, the step past the wall, the rabbit leaving
  the pit, the last-turn loophole (on and off), chain odds within 0.5 % (200,000 turns).
- The survival table above: best play exact to 0.2 %, simulated players within 2.5 % (runner) and 1.5 % (random).
- Classic: a fair cell for every drop, none below 40 %, and the real rules played with the solver's moves within
  2 % of the solved value.
- Tactics: solver and engine agree to 2 in 10,000 at sampled positions in five pits (plain, clever, jumper and stalker).
- Every campaign pit survivable by the policy: at least 88 % (chapter 1), 83 % (2 and 3), 78 % (4), 72 % (5);
  24 Daily Pits at least 70 %.
- Lifeline: every pit escapable with the hat on and with all three medals; neither the sensible nor the careless
  player ever caught; each chapter's sensible rate within 8 points of its target (85, 70, 60, 50 %) and the careless
  rate at least 20 points lower (1,000 games a pit; 200 with `--quick`).
- The Arena: the stand-in survives Normal within 6 points of 91 %, slower reactions less often but at least 65 %, never
  dashing at least 15 points lower, Gentle at least 97 %, Fierce between 40 % and 75 %; Survival lasts 55 to 90 s;
  Endless ends sooner on harder settings and lasts 15 to 45 rounds on Normal; each of the first 12 Daily Arenas at
  least 70 % (400 games a line; 120 with `--quick`).
- `tests/unit/ten-turns-lifeline.test.ts`: every Lifeline rule.
- `tests/unit/ten-turns-arena.test.ts`: every Arena rule.
- `tests/unit/ten-turns-styles.test.ts`: the same seeded games in all four looks, and every moment drawn in each.
- `tests/unit/ten-turns-detokenize.test.ts`: the detokenizer on a hand-made program.

## Open questions

- **The author.** The Internet Archive's copy of the program notes credits Philip Stanway; we could not open the
  printed page of *More BASIC Computer Games* to read the credit ourselves. A scan of page 92 would settle it.
- **The book's version.** Ours is a PC adaptation (clock-seeded, clears the screen). Whether the book's listing had
  the same line 131 slip, or the slip came in when it was typed into the PC, needs the printed listing.
