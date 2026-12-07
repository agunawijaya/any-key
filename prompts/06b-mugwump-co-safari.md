# Prompt 06b — Mugwump & Co.: Snark, two original creatures, Mixed Safari, Daily Hunt, 1970s mode

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 06a is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/mugwump-co/` (creature and world interfaces, "how to add a creature",
NOTES), the Mugwump and Hurkle modules, 06a's report if the owner pasted it, and the original
`E:\Projects\BASIC Programs\Porting\src\snark.bas` (read-only). This whole prompt.

## 1. Scope

Three creatures and three modes behind the existing interfaces, in the Naturalist's Field Guide world. Do not
change the existing hunts' rules. If an interface needs more, extend it minimally and record an ADR.

## 2. Snark — the lantern

The player places a lantern on a cell and drags its ring to an integer radius (or types it). The ring lights up:
the lit side is where the snark can be. Inside, outside and **on** the ring each have a distinct look (the "on"
case makes the ring's edge sparkle along its whole length). Radius 0 is a direct guess. Rules as in 1977: 10×10,
integer coordinates and radii; we add a guess limit for scoring (par-based medals) but keep unlimited guesses in
Hunt so nobody is cut off. The snark: our own design, a slinky, lantern-shy creature that squints in the light.

## 3. Two original creatures (names, looks and journal notes are yours to design)

| Creature | Tool | Clue | Character |
|---|---|---|---|
| A warm-blooded one | Thermometer (or similar) | "Warmer" or "colder" than your previous guess (equal is "same") | A sleepy creature that radiates warmth; teaches comparison and halving |
| A burrower | Footstep counter | Step-count (taxicab) distance: how many grid steps away | Moves only along tunnels; its rings are diamonds, not circles, which is the lesson |

Design both so a perfect reasoner can always find them within their try budget; prove it by simulation.

## 4. Modes

| Mode | What |
|---|---|
| Hunt | Now with all five creatures |
| **Mixed Safari** | Several creatures on one map at once (2–5, by difficulty). Each turn the player picks one tool; each tool reveals only its own creature's clue. A shared action budget makes every choice count: which tool gives the most information right now? Seeded layouts, medals by actions used |
| Daily Hunt | One Mixed Safari layout per day, the same for everyone; kit daily numbering and share |
| 1970s mode | Three terminals, one per original, each playing its program turn for turn with every quirk (truncated distances, shared holes, no bounds checks, the 5-guess hurkle, the snark's fixed hiding place if verified, unlimited snark guesses, endless loops ended by `Esc`, which we add). Every line written fresh |

Daily share example (emoji only in the share string):

```
Mugwump & Co. · Daily Hunt #5
🪨🪨🧭🏮🪨🧭✅  all 4 found in 7 actions
```

## 5. Art, sound, achievements

Same field-guide world, light and dark. Signature moments: the lantern ring blooming open and the lit side
washing in warm light; the thermometer's mercury rising or falling with a breath of warm or cold colour across
the page; footsteps stamping out a diamond in the soil. Reduced-motion versions; 60 fps at 1920×1080. Sound:
lantern hiss, thermometer tick, footstep thuds. About eight new achievements (e.g. On the Ring, Lantern in Three,
Warmer!, Diamond Mind, Mixed Bag, Efficient Naturalist, 1970s Seeker, Same Spot Again — secret, for finding the
1977 snark where it always hides, if verified).

## 6. Tests, docs, workflow

Hero frames first (the lantern ring, the thermometer moment, a Mixed Safari map with three tools in play; light
and dark; five critique rounds; stop for the owner). Checks in `check:mugwump-co`: clue correctness for the new
creatures; every Mixed Safari and Daily layout solvable within its budget by the solver; 1970s golden tests for
all three programs. Playwright on port **3216**; screens in `npm run shots`. Update the six docs, the manifest's
moons and stats at the very end, and the PROGRESS row.

## 7. Parallel rules and report

Kit owner: none. Touch only the game's folders, its docs, its manifest and its `check:` script (shared files at
the very end, re-reading first). Shared dev server http://localhost:3210; Playwright on 3216. No commits, no
pushes. Report as in 06a §13.
