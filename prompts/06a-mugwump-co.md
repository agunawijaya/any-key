# Prompt 06a — Mugwump & Co.: engine, world layer, the Naturalist's Field Guide world, Mugwump, Hurkle, Field Journal (inspired by "Mugwump", "Hurkle" and "Snark", People's Computer Company)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Runs alone, or in parallel with prompts that
> stay in their own game folders (§15). Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (§10, stage 1). Stop there and wait.
> 06b adds Snark, Mixed Safari, two original creatures, the Daily Hunt and the 1970s mode; 06c adds two more
> worlds. Build the creature and world layers so they plug in without engine changes.

## 0. Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`, `docs/ARCHITECTURE.md` (kit,
   manifest, shell, Keyring, folder map, "Adding a game"), `docs/NAVIGATION.md`, `docs/adr/`, `docs/templates/`.
2. Two Humps as the latest example on the kit. Never import from another game's folder.
3. The originals, READ-ONLY, outside the repo: `E:\Projects\BASIC Programs\Porting\src\mugwump.bas`,
   `hurkle.bas` and `snark.bas` (the last is for 06b, but read it now so the creature interface fits all three).
   Describe behaviour in your own words; never copy their messages.
4. This whole prompt. §14 (Hall integration) overrides earlier sections.

One id everywhere: `mugwump-co` → `app/mugwump-co/`, `lib/mugwump-co/`, `components/mugwump-co/`,
`docs/mugwump-co/`.

## 1. The pitch

In the early 1970s, People's Computer Company published a family of hide-and-seek programs. Each hid creatures
on a 10×10 grid and gave a different kind of clue: Mugwump told you how far away each one was, Hurkle told you
which way to go, and Snark let you draw a circle and said whether it was inside. Three programs, three senses.
We bring the whole family into one field guide: hunt each creature with its own tool, then hunt them all at
once.

- **Title:** Mugwump & Co. **Tagline:** "Something's hiding. Several somethings."
- **Teaser:** Toss a pebble and read the ripples, follow the weathervane, draw a ring of lantern light. Track down
  shy creatures from the earliest days of computer games, then fill a naturalist's journal with every one you find.
- **Category:** Deduction / exploration. **Players:** 1. **Session:** 2–10 minutes.

## 2. What the originals do (verify every point; record in NOTES.md)

| Program | Behaviour to verify |
|---|---|
| Mugwump | 4 mugwumps on a 10×10 grid (0–9); 10 guesses; after each guess, the distance to every unfound mugwump. Distances are **truncated** to one decimal (`INT(D*10)/10`), not rounded. Two mugwumps can share a cell and are then found together. No bounds check: guesses outside the grid, negative or fractional, are accepted. No `RANDOMIZE`: on Microsoft BASIC the hiding places may repeat every run (verify for the dialect). Loops forever |
| Hurkle | 1 hurkle on a 10×10 grid; 5 guesses; after each, a direction (N/S/E/W and diagonals). Verify whether perfect play (bisecting both axes) always finds it within 5 guesses. No `RANDOMIZE`; no bounds check; loops forever |
| Snark | The file is a 1977 adaptation to RTB BASIC (Lee A. Richards, "R.E.H."), from People's Computer Company, Menlo Park. The player picks a grid point and an integer radius and is told inside / outside / on the circle; radius 0 is a guess. Unlimited guesses. `RANDOMIZE` is commented out and `RND(-3)`, `RND(-2)` take negative arguments: check what that does in RTB and similar BASICs (it may hide the snark in the same place every time). Coordinates must be integers but are not range-checked |
| Lineage | Mugwump: Bud Valenti with his students and Bob Albrecht (Wikipedia), later in *BASIC Computer Games*. Verify, and verify the link to Hurkle and Snark |

Simulate: for each program, the guesses a perfect reasoner needs (average and worst case), and how often a
naive player wins.

## 3. Game design

### 3.1 The creature layer

Every creature is a module behind one `Creature` interface: how it hides (count, rules), its **tool** and the
clue the tool returns, how it is drawn and animated, and its journal entry. The engine knows nothing about a
particular creature. 06a builds the layer plus Mugwump and Hurkle; 06b adds Snark and two original creatures.

| Creature | Tool | Clue | Prompt |
|---|---|---|---|
| Mugwump (×4) | Pebble | Distance to each unfound mugwump, shown as ripples | 06a |
| Hurkle (×1) | Weathervane | Compass direction to the hurkle | 06a |
| Snark (×1) | Lantern | Inside / outside / on a circle the player draws | 06b |
| Two originals | Their own tools | Warmer/colder; step-count distance | 06b |

### 3.2 Hunt: Mugwump

- Toss a pebble at any cell. Ripples spread out, one coloured ring per unfound mugwump, stopping at the exact
  distance; the number is written beside each ring in field-note handwriting. Where rings from earlier tosses
  cross, small lights glow: the candidate cells. A toss on a mugwump's cell makes it peek out and get drawn into
  the journal.
- Rules: 4 mugwumps, 10 pebbles, 10×10. We show distances **rounded honestly** to one decimal and say in the
  1970s mode and the docs that the original truncated them. Mugwumps may share a hole, as in 1973: finding two at
  once is a happy accident, with its own journal note.
- Assist setting: candidate highlighting on (default), on request, or off for purists.

### 3.3 Hunt: Hurkle

- Plant the weathervane on a cell; it spins and points toward the hurkle (8 directions), and the grass on the cells
  ruled out by that clue slowly fades, so the remaining area shrinks visibly.
- Rules: 1 hurkle, 5 tries, 10×10, as in the original. If the simulation confirms perfect play always wins in 5,
  say so in the Reveal-style tip after a loss ("there is always a way in five").

### 3.4 Difficulty and variety (for both)

Grid sizes 10×10 (classic), 15×15 and 20×20 with proportionally more tries; a "shy" variant where an unfound
creature may move one cell after every third guess (clearly labelled, never in classic or daily).

### 3.5 Field Journal

A naturalist's journal: one illustrated page per creature (habits written as playful field notes in our own
words, sketches that complete as you find more of them, best times and fewest guesses), plus a page per hunt
mode. The journal is the game's collection screen; it is the same book in every world.

### 3.6 Achievements for 06a (~8, through the Keyring)

Examples, rename freely: First Ripple; Full Pond (all 4 mugwumps); Two in One Hole; Mugwump in Six; Weather Eye
(find the hurkle); Hurkle in Four; Big Marsh (win on 20×20); Field Notes (complete a journal page).

## 4. Interaction

- Mouse: hover a cell to see its coordinates; click to use the current tool. Keyboard: arrows move a cursor,
  `Enter` uses the tool, digits type coordinates directly (`3`,`7` then `Enter`).
- `Tab` cycles tools when more than one is available (06b's Mixed Safari).
- Every clue appears within one frame; animations (ripples, the vane) can be skipped with a second press.

## 5. Screens

Game menu (inside GameShell) over the live world · creature pick (Hunt) · the hunt map · find moment · results
(standard actions) · Field Journal · records · settings.

## 6. Art direction — the world layer and the Naturalist's Field Guide

**World layer.** `components/mugwump-co/worlds/<world>/` each export the map surface, the terrain props, lighting,
ambient sound and how each tool's effect is rendered, behind one `World` interface. The engine, the clues and the
rules never depend on the world (fairness and dailies). The world is a **player preference in settings**, not an
unlock. 06a builds the interface and the **Naturalist's Field Guide**; 06c adds the Dusk Pond and the Glow Forest.

**Naturalist's Field Guide.** The map is a page of a 19th-century explorer's sketchbook come alive: a marsh and
meadow with a pond, reeds, an old tree, stepping stones, all in living ink lines with transparent watercolour
washes, drawn in code (procedural line wobble, wash bleeding at edges, paper grain from noise, not images).
Marginal notes in a handwriting font (self-hosted, OFL), a compass rose, coordinates along the page edges.
- **Light:** a dewy morning page, bright paper, soft greens and blues.
- **Dark:** the same marsh at night, the paper deep indigo, the ink glowing faintly; bioluminescent reeds and
  fireflies; the creatures glow softly when found.
- **Creatures:** our own designs, cute and shy, in the same ink-and-wash style: the mugwump (round, mossy, big
  ears, peeks out of the water), the hurkle (a quick, long-tailed burrower with a striped tail).

**Signature moments (spend the effort here):**
1. *The ripple* — the pebble arcs in, splashes, and coloured ink rings spread across the page, stopping exactly at
   each distance; where rings cross, fireflies gather.
2. *The weathervane* — it spins, settles, and the ruled-out half of the page fades to pale wash as if erased.
3. *The find* — the creature peeks out, then an ink line sketches it into the journal page with a final
   watercolour wash blooming over it.

Zero raster. Rendering: SVG for line work, Canvas/WebGL for washes, water and particles where needed (your ADR).
60 fps at 1920×1080; reduced motion swaps ripples and sketching for fades.

**Sound** (WebAudio): pond and meadow ambience, pebble plop, vane creak, pencil scratch, creature chirps; master
mute from the kit.

`demo(seed)` for the Hall: a silent loop of ripples finding a mugwump on the field-guide page.

## 7. Settings

World (Naturalist's Field Guide now; more in 06c) · assist level · grid size · show coordinates · animation
speed · reduced motion (follows system) · sound · reset Mugwump & Co. data.

## 8. Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Use tool on a cell | Click | Arrows + `Enter`, or digits + `Enter` |
| Switch tool (06b) | Tool tray | `Tab` |
| Skip animation | Click | `Space` |
| Field Journal | Journal button | `J` |
| Pause | Pause button | `Esc` |
| Results | Buttons | `R` play again, `H` Hall |

## 9. Engineering and tests

- Pure engine in `lib/mugwump-co/` (no DOM): grid, hiding, the creature interface and registry, clue functions,
  candidate-set solver (for the assist and for tuning), shy-movement rule. Kit RNG; deterministic.
- `scripts/check-mugwump-co.ts` as `check:mugwump-co` in `npm run check`: clue correctness for every cell pair;
  solver finds the true positions; simulation numbers from §2 within tolerance; the Hurkle five-guess claim.
- Playwright (game-scoped config, port **3216**): both hunts by mouse and keyboard-only, journal, settings, every
  exit path. Add the game's screens to `npm run shots`.

## 10. Staged workflow

1. **Hero frames first**, live, at 1920×1080 in light and dark: (a) the ripple moment mid-spread with fireflies
   at the crossings; (b) the weathervane settling and the page fading; (c) a creature being sketched into the
   journal. At least five critique rounds against "would this be the README hero image?"; save to
   `docs/mugwump-co/media/hero/`; **stop and wait for the owner.**
2. Engine, solver, checks; NOTES.md.  3. Wireframes with full input.  4. World layer and Field Guide art.
5. Hunts, journal, difficulty.  6. Sound and feel.  7. Critique loop (≥3 rounds, both appearances, both sizes).
8. Hall integration, docs, final checks.

## 11. Documentation (`docs/mugwump-co/`, Mermaid only)

ABOUT (the brochure: the PCC family, its authors, the three senses, why play), HOW-TO-PLAY, ARCHITECTURE (engine,
creature interface and **how to add a creature**, world interface and **how to add a world**, where every visual
and sound lives), ORIGINAL-ARCHITECTURE (one section and Mermaid diagram per original program), CHANGES-FROM-
ORIGINAL, NOTES. ADRs for rendering, the creature interface and the world interface. PROGRESS row.

## 12. Content rules

All ages; creatures are shy and friendly, never hunted to harm: "found", never "caught" or "killed". Every line of
copy is ours. Historical claims only as verified, with sources in NOTES.md.

## 13. When you finish, report

What you built; the verified facts about all three originals; simulation results; performance; deviations and
why; kit candidates; what 06b and 06c need from the interfaces; commands; tokens and time if your tool shows them.

## 14. Hall integration

Manifest `mugwump-co` (inspiredBy: originalTitle "Mugwump", file `MUGWUMP.BAS`, publisher "People's Computer
Company / Creative Computing", year as verified (c. 1973); mention Hurkle and Snark in the docs and trivia),
emblem as SVG path data (a creature peeking over a ripple), palette, stats (3 senses · 10×10 · 4 mugwumps), modes,
moons (the creatures; mark 06b ones as coming), trivia in our words from verified facts. Achievements through the
kit; `demo(seed)`. Add the manifest to `lib/catalog.ts` at the very end, re-reading the file first.

## 15. Parallel rules

Kit owner this wave: **none**; write helpers in `lib/mugwump-co/` and list them as kit candidates. May run
alongside prompts in other game folders. Shared files (`lib/catalog.ts`, `package.json` scripts) only at the very
end, re-reading them first. Shared dev server http://localhost:3210; your Playwright uses 3216. Never stop
processes you did not start. No commits, no pushes.
