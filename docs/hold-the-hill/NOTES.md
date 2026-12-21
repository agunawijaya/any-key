# Hold the Hill: notes

Working notes for the build: what was decided and why, what was measured, and what it cost. Prompt 14, staged:
Stage 1 (engine, a rough Classic against the computer, hero frames) stops for the owner before Stage 2.

## Stage 1

### What is in it

- **Engine** (`lib/hold-the-hill/`): `basic.ts` (single precision, INT, subscript rounding, the Microsoft BASIC
  random generator and the `RANDOMIZE` reseed), `rules.ts` (`RULES_1982`), `field.ts`, `flight.ts`, `battle.ts`,
  `commander.ts` (the methodical commander), `session.ts` (seats and the Classic rules).
- **Checks**: `tests/unit/hold-the-hill-engine.test.ts` (38), `tests/unit/hold-the-hill-1982.test.ts` (17, the
  PC-BASIC fixture replayed), `scripts/check-hold-the-hill.ts` (hand-worked figures, fields, near-miss table,
  faithfulness, commander). The `check:hold-the-hill` npm script is added at the end of Stage 2.
- **Screens**: the diorama (`components/hold-the-hill/scene/`), the play screen with typed, arrow and slingshot
  aiming against a computer commander or a second player (`play/BattleScreen.tsx`), and the 1982 screen
  (`play/Screen1982.tsx`). A staging route, `/hold-the-hill/hero`, holds the real screens at scripted moments for
  the hero frames; it goes once the owner approves them.

### Faithfulness to the 1982 program

A copy of the listing was run in PC-BASIC 2.0.8 for every start-up seed the program can reach (96 to 110),
12 scripted scenarios each, and the numbers were written to `tests/fixtures/hold-the-hill-1982.json`. The engine
replays all of it:

| Measure | Result |
|---|---|
| Shots compared | 1,579 in 296 battles, no disagreements |
| Same number of steps and same ending | 1,579 of 1,579 |
| Same ground subscripts along the flight | 461 of 461 |
| Position difference over 20,168 steps | x at most 1.3e-5, median 6.3e-8; y at most 1.2e-5, median 0 |
| Who opens the next battle | 116 of 116 |
| First 40 random numbers per seed | bit-exact |

PC-BASIC does its arithmetic in Microsoft Binary Format, not IEEE; `Math.fround` differs in the last bit on about
9 flights in 10 but never changes a step count, a subscript or an ending, so the engine stays with `fround`.

What the run confirmed about the original: the line that picks the first side always picks the same one, so the
right gun opens every war; the promised running total is zeroed at every new battle; the degree constant has two
digits swapped, and since the program measures from the vertical every shell leaves a little flatter than typed
(1.7% of its angle from the vertical: 45° flies at about 44.2°); with steady wind a wind under 1 mph would hang the program forever
(none of the 15 reachable seeds does it); `RANDOMIZE` with a single-precision variable mixes the number's bytes
into the old seed's low byte, so only 15 different wars exist; a company of five or fewer fires at 90° with no charge, and the shell drops back onto
its own gun on the second step.

### The computer commander

The methodical commander reads only what a gunner sees (the ground as drawn, the wind figure and arrow, where its
own shells fell) and works from a practice table it builds with the same flight arithmetic. On 200 seeded fields:

| Wind | Mean shots to hit | Median | Within 5 | Within 10 |
|---|---|---|---|---|
| Steady | 3.73 | 2 | 79% | 90% |
| Varying (level 10) | 6.08 | 5 | 52% | 86% |

That is too sharp for a first opponent; Stage 2 adds the cautious and aggressive commanders, limits memory and
measures win rates against each other and against a scripted player.

### Picture decisions

- **A diorama block, not a side view.** The hill is cut away at the front so its layers show (turf, topsoil with
  roots, banded clay, broken rock, bedrock), and its grassy top runs back from the cut. The battle is fought along
  the front edge: every collision is the program's, at the cut. The guns, the men, the tents and the trees stand on
  the top behind it. This came out of critique round 3: in a pure side view the back ranks and the tents floated in
  the sky.
- **The guns stand just behind a crater's reach.** Near misses dig the 1982 crater profile again and again in the
  same few columns and can sink a shaft twenty units deep in front of a gun. With the gun on the top, behind the
  bowl, a near miss tears the ground in front of it instead of swallowing it.
- **A crater is a bowl.** Behind the notch in the cut the top shows the scorched bowl reaching back, so the hole
  reads as a hole and not as a bite out of a wall. Craters keep smoking for the whole battle, and at night they
  burn.
- **Men a little larger than the hill's scale** (1.4 times), in ranks two columns apart on the shelf, so a hundred
  can be counted and a handful is plainly a handful. The camp empties from the back rank; a deserter walks out of
  the ranks with his bundle and away over the back of the hill; men killed by a near miss lie round the gun.
- **Over / Short's particles** do the bursts, each burst projected onto the hill where it happened. Its earth and
  fire smoke is drawn lighter at night than Over / Short draws it, and gun smoke darker, or the moonlit hill fills
  with black blots and white ghosts.
- **The 1982 screen** keeps the program's layout (where each figure sat on the 40-column screen) with our own
  labels and a dot-matrix face drawn for the game, on a 4:3 tube so the CGA pixels are as tall as they were.

### Critique rounds

1. First frame: no shell (the staged plan fired from the wrong side), far ranges taller than the battlefield and
   burying the sun, smeared clouds, a flat green hill whose layers showed only in V-shaped holes, the companies a
   blur. Rebuilt the hill as a cut-away face; lowered and hazed the ranges; firmer clouds.
2. All five frames: the shell and its trail too faint, cloud tops cut off, the sunburst too graphic, blocky rock
   texture, bursts invisible at 0.4 scale, black smoke blots at night, men too small and lost at night, the thinned
   frame ended by a first-shot hit, no prompt hiding in the 1982 screen while a shell flies. Fixed each; men got a
   moonlit edge.
3. Thinned and night frames: floating back ranks and tents, a shaft under the gun, the aim panel over the camp,
   ghostly gun smoke at night, a weak muzzle flash. Added the hill's top, stood the guns behind the crater's reach,
   moved the aim panel into the sky on the firing side, darkened night powder smoke, drew a proper flash.

### Token cost

| Stage | Worker | Model | Tokens |
|---|---|---|---|
| 1 | PC-BASIC ground truth and fixture | Sonnet | 147,523 |
| 1 | Engine, tests, check script, then the reseed and fixture replay | Sonnet | 172,336 |
| 1 | Main session (renderer, screens, hero frames, critique) | Opus | not visible from inside the session |

## Stage 2

### The owner's review of Stage 1

The hill was approved as it stood: the strata, the craters, the light, the night. Five things were to change.

1. **The batteries were too small.** Guns and men are now drawn about three times larger, at a diorama scale of
   their own (`FIGURE` in `scene/camp.ts`): a man is two and a half figure units tall with cap, coat in his side's
   colour, cross-belt and boots, in one of a dozen poses (laying the gun at the sight, a shell at the breech, the
   rammer, the officer's field glasses, watching with a hand up, sitting at the cook fire, the cook, carrying a box
   of shells, walking off with a pack). The gun has spoked wheels, a box trail with its spade, cradle, recoil
   cylinder, sight and a riveted shield; it recoils and flashes. Bell tents, the flag, the fire and a stack of
   ammunition boxes stand on the hill's top behind. The gun keeps its own clear ground so the camp never buries it.
2. **A camera** (`play/camera.ts`) frames the aiming battery large with the hill it must clear, rides with the shell,
   holds on the burst, and comes back. It is one canvas transform, so the drawing stays sharp; the hill is painted
   at up to twice the screen's resolution for the close framings, the sky and clouds move less than the hill. The
   whole-field view is a setting; "by the mode" watches the whole field for Classic (the 1982 rules) and follows
   elsewhere. Reduced motion cuts instead of panning.
3. **The deserter.** After every shot the man nearest the gun picks up his pack (a brown knapsack, a red blanket
   rolled on top), steps forward out of the ranks and walks the length of the camp's front, head down, off his side
   of the field. Walking back through the camp or along its back kept him hidden among the others. Men killed by a
   near miss are the ones standing nearest the burst; each goes over where he stood, lies a while, and is carried
   off, so a long battle does not end in a carpet of fallen men.
4. **The clouds** are now painted pixel by pixel from a soft density, lit by how much cloud lies towards the sun,
   with a bright rim on the lit side and a shaded flat base: heaped clouds low, long streaks in a slower layer.
5. **The 1982 frame** no longer shows the shell's leave dialog: a staged still now says it has nothing to lose.

A reading of the listing found one more: the 1982 program rubbed out each dot of the flight before plotting the
next, so its shell is a single moving dot. The 1982 mode now draws it that way.

### What Stage 2 added

- Modes: Classic against the cautious, aggressive or methodical commander or a friend, one battle or the best of
  three or five, steady or varying wind (level 1 to 20); the Long War, three seasons of three battles with every
  loss carried, saved between visits; the Daily Hill; the 1982 screen, which now asks its questions on the screen
  first (background, varying wind, level) and plays its sounds through a PC-speaker model.
- Three commanders that see only what a gunner sees, open from a flat-ground range table learned in training, and
  bracket from where their shells fell; each remembers only its last few shots.
- Sound: Over / Short's guns, whistle and bursts; bugle calls written for this game as GW-BASIC `PLAY` strings and
  read by Bop Box's interpreter, through a brass voice or the PC speaker.
- Gamepad, a slingshot band while dragging, the arc guide setting, Records, Settings.
- Twelve keycaps, two secret; the Hall's card and the menu's backdrop, both a live duel at a capped frame rate.
- Docs: all six, Mermaid only. ABOUT's history is cited; what could not be verified about Lipska and the club is
  said to be unverified.

### The commanders

400 seeded fields per line, first shooter alternating (`npm run check:hold-the-hill`):

| Commander | Median shots to hit, steady | Within 15, steady | Median, varying |
|---|---|---|---|
| Cautious | 6 | 91% | 8 |
| Aggressive | 7 | 85% | 9 |
| Methodical | 5 | 89% | 7 |
| Scripted careful player | 9 | 68% | 35 |

Win rate of the row against the column, 400 full battles each:

| | Cautious | Aggressive | Methodical | Scripted |
|---|---|---|---|---|
| Cautious | | 55% | 43% | 82% |
| Aggressive | 42% | | 37% | 79% |
| Methodical | 55% | 66% | | 90% |
| Scripted | 13% | 18% | 9% | |

### Token cost

| Stage | Worker | Model | Tokens |
|---|---|---|---|
| 2 | Game logic: commanders, series, Long War, Daily Hill, awards, 86 tests | Sonnet | 221,293 |
| 2 | The six docs (history research, then the three on the built game) | Sonnet | 254,571 |
| 2 | Main session (the owner's five fixes, camera, modes, screens, sound, preview, e2e, hero frames) | Opus | not visible from inside the session |
