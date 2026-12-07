# Mugwump & Co.: changes from the original

The soul we kept: a few honest clues, a grid of squares and the pleasure of working out the one place left. The
rules of Mugwump, Hurkle and Snark are the 1970s rules; what changed is how the clues are shown and what happens
around them. The muffle, the rootle, the safaris and the Daily Hunt are new.

## Kept

| In the original | In Mugwump & Co. |
|---|---|
| A 10 by 10 grid, (0, 0) in the south-west, x east and y north | The same, on the classic grid |
| Four mugwumps, ten guesses, a distance to each one still hiding | The same in the Mugwump Hunt |
| Mugwumps hidden independently, two may share a cell and be found together | Kept, with its own journal note and keycap |
| One hurkle, five guesses, a direction north/south and east/west | The same in the Hurkle Hunt |
| One snark; a point and a whole-number radius; inside, outside or on, compared in squares | The same in the Snark Hunt |
| A snark radius of 0 is the only way to find it; anywhere else it says "outside" | The same in the Snark Hunt |
| No limit on snark guesses, and the count includes the finding one | The same; we add a par and medals, but never stop you |
| A guess on the exact cell finds it | The same |
| All of the above, word for word in behaviour | The 1970s mode plays the three programs turn for turn |

## Changed

| In the original | In Mugwump & Co. | Why |
|---|---|---|
| Distances cut short to one decimal (4.47 shows as 4.4) | Rounded to one decimal (4.47 shows as 4.5) | Honest numbers. Cut short, 8 of the 51 possible readings stand for two distances; rounded, 1 does. The 1970s mode keeps the cut |
| Typed coordinates, anything accepted | Click a square, move with arrows, or type its two numbers; only squares on the grid. The lantern's ring is dragged out or sized with `[` and `]` | Nothing to mistype, and every way of playing gets the same clues |
| Clues printed as text | Clues drawn on the map: rings that stop at the distance, a vane and a fading ground, pools of lantern light and pencilled shade. Also written in the margin and read to screen readers | The point of the game is to see the clues meet |
| Hiding places repeat after loading (no `RANDOMIZE` in Mugwump and Hurkle) | Every hunt freshly seeded; the 1970s mode keeps the repeat | Surprise |
| Endless: a new hunt starts at once | A results card: hunt again, game menu or the Hall; the 1970s terminals stay endless, with Esc added | The navigation standard |
| Snark's ten-second questions | No timers anywhere except the 1970s terminal | Nobody should be hurried in a hunt |
| "Caught" | "Found" | The creatures are shy and friendly; nobody is caught |

## Added

- **The muffle**: a warm sleeper found with a thermometer that says warmer, colder or just as warm than the last place
  you stood (camp, at first). Ten tries on the classic grid; a careful hunter never needs more than eight.
- **The rootle**: a burrower found by counting footsteps along its tunnels, so the squares that far away make a
  diamond. Five tries; two stamps in corners always pin it down.
- **Mixed Safari**: two to five kinds on one map, one knapsack, one budget; each tool hears only its own creature,
  any tool set right on a creature finds it. Medals against a par.
- **Daily Hunt**: one four-creature safari a day, the same for everyone, shared as a line of tool marks.
- **The 1970s mode**: the three programs on terminals of their own.
- **Fireflies**: an optional assist that shows the squares a creature could still be in, always, on request or
  never.
- **Bigger grids** (15×15, 20×20) with more tries, and a **shy** variant where creatures may move a square after
  every third try.
- **The Field Journal**: a page per creature with field notes in our words, a sketch that completes as you find more,
  and your records; a page for the hunts and safaris.
- **The find**: the creature shows itself and is drawn into the journal.
- **Worlds**: three looks for the same hunts, each with a day and a night: the Naturalist's Field Guide, the Dusk
  Pond and the Glow Forest. Each draws every tool its own way (ripples on water or pulses of light through moss, a
  vane on a post or a spinning seed pod, a lantern on a lily pad or a swarm of fireflies, a wading stick or a glowing
  toadstool, wet prints or lit roots). The clues never change.
- **Eighteen keycaps**, records per creature, grid, variant and safari, and sound.

## Left out

- **Guesses off the grid and fractional guesses** in the hunts: the originals answered them; here the map has only
  real squares. The 1970s mode answers them as the programs did.
- **The original's messages**: every line of text is new, on the terminals too.
- **A fixed hiding place for the 1977 snark.** Its listing hides the snark with `RND(-3)` and `RND(-2)`. What that
  returned in the BASIC it ran on could not be verified (NOTES.md), so the 1970s Snark hides somewhere new each game
  and we make no claim either way.

## Faithful modes

The **1970s mode** plays each program turn for turn: Mugwump's cut-short distances, shared holes, unchecked guesses
and its fixed first hunt after loading; Hurkle's five guesses and run-together directions; Snark's one-key questions
that wait ten seconds, whole-number checks, radius 0 and unlimited guesses. Mugwump and Hurkle are checked against
the unmodified programs run in a GW-BASIC interpreter.
