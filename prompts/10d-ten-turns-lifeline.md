# Prompt 10d — Ten Turns in the Pit: the Lifeline play style

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 10a is committed. Independent of 10b
> (Arena) and 10c (styles), but it works in the same folders, so never run it at the same time as either of them.
> Recommended: Claude Opus 5.5, effort xhigh (rules design, rabbit AI, balance by simulation, and a new animated
> character). **Owner checkpoint** after stage 1 (rules prototype + sim numbers + hero frames): stop and wait.
> Dev server 3210, Playwright 3211, game-scoped config `playwright.ten-turns.config.ts` only.

## 0. Read first

1. `CLAUDE.md` (all 11 hard rules), `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`.
2. `docs/ten-turns/` in full, especially ARCHITECTURE (engine, play-style and style layers) and NOTES (the
   existing sims and their locked targets).
3. In full: `lib/ten-turns/geometry.ts` (cells inside a circle, `kingDistance`), `tactics.ts`, `tacticsPolicy.ts`,
   `tacticsSolver.ts`, `pits.ts`, `awards.ts`, `progress.ts`, `manifest.ts`; `components/ten-turns/PitScreen.tsx`,
   `play/director.ts`, `play/choreography.ts` and `styles/storybook/` (especially `kid.ts`, `rabbit.ts`, `pit.ts`).
4. This whole prompt.

## 1. Why this mode exists

The owner played Classic and Tactics once and didn't want to replay them. The diagnosis: the player has no verb.
You only run away and wait for turn ten. Lifeline gives the player a clear goal (**get out**), a readable enemy
(you can see every cell the rabbit can land on), and a moving target that makes every turn a small decision.

The pitch, for the menu: *"A friend on the rim, a rope, and a rabbit in between. Get to the rope before your
friend loses their nerve."*

Lifeline is the fourth play style next to Classic, Tactics and (later) Arena. Do not change Classic or Tactics.
If an interface needs more, extend it minimally and record an ADR.

## 2. The rules

The pit is the existing grid: whole-number cells inside a circle. Lifeline pits are small, radius 4 or 5 to start
(tune by sims; see §5). Turn order: **you move, then each rabbit moves, then the rescuer moves.**

**You.** One step per turn to any of the 8 neighbouring cells, or stay put. You can't step onto a rabbit.

**The rabbit (the Hopper, the basic kind).** It must land on a cell **exactly two king-steps away** (the 16-cell
ring around it, clipped to the pit). It can never move one cell, and it can never stay. If it lands on you, you're
caught. Every cell it could land on next is shown on the board before you move: the **danger tiles**.

The consequence the owner should discover, not be told: the 8 cells right next to the rabbit are always safe from a
Hopper. That's the "aha". The other rules in this section exist so that hugging the rabbit is a breather, not a
strategy.

**The nip.** Some rabbits crouch at the end of their move (ears flat, body low, a small dust puff). On its next move
a crouched rabbit may also land **one** cell away, so the danger tiles grow to the 8 neighbours as well. The crouch
is always visible a full turn before it matters. How often a rabbit crouches is set per pit or by its temperament.

**The rescuer.** A friend walks around the outside of the rim, holding a rope. The rope hangs into the **rim cell**
right below them (a rim cell is a pit cell with a neighbour outside the circle).
- They walk at a set pace along the rim (default 1 cell per turn, clockwise or anticlockwise per pit). Their next
  three positions are shown as faint footprints on the rim, so you can plan where to meet the rope.
- They're scared of the drop. Now and then they stumble, windmill their arms and turn back the other way. A stumble
  is always shown one turn ahead: the footprints flip direction with a wobble, and the rescuer shows a short
  "whoa" pose. Never reverse without that warning.
- They're also scared of the rabbit. If a rabbit lands within two king-steps of the rope cell, the rescuer yanks the
  rope up and backs away two cells along the rim (in the direction they were walking). The rope is out of reach that
  turn and drops again on the next. This gives the player a reason to lure the rabbit away before heading for the rope.

**Climbing out.** Step onto the rope cell to grab the rope. You still stand on that cell through the rabbits' next
move (one last lunge: a rabbit landing on the rope cell catches you). If you survive it, you're hauled out and the pit
is won. If the rescuer yanks the rope while you hold it (a rabbit landed close), you drop back onto the cell and the
turn goes on as normal.

**The clock.** Ten turns, as the title promises. If turn ten ends with you still in the pit, dusk falls and the
rescuer has to go home: the pit is lost, but softly (a different result card from being caught, no squish).

## 3. Rabbit kinds and temperaments

The kinds are what they can land on; the temperaments are how they choose. Introduce one kind per chapter.

| Kind | Lands on | Safe spots it leaves | First chapter |
|---|---|---|---|
| Hopper | Any cell exactly 2 king-steps away (16-cell ring) | The 8 neighbours | 1 |
| Knight | An L-shape, like a chess knight (8 cells) | Neighbours and the straight 2-hops | 3 |
| Long-ear | A straight jump of exactly 3 in one of 8 directions (8 cells) | Most of the board; dangerous in lines | 4 |

Two rabbits of different kinds in one pit cover each other's blind spots: that's the late game.

Temperaments, reusing the Tactics names where they fit:
- **plain**: lands on you if it can, otherwise as close to you as it can.
- **stalker**: plays the rope. It moves to stay between you and where the rope will be, and tries to land near the
  rope cell to scare the rescuer.
- **clever**: looks two turns ahead (its move, your best reply, its next move). Never give a rabbit perfect play
  outright: the sims (below) show a perfect rabbit wins almost every pit.

Ties are broken by the pit's seed, so every pit replays the same way.

## 4. Pits, chapters, medals

A Lifeline campaign of 15 pits in 4 chapters (adjust by a pit or two if the sims say so):
1. **The Rope** (3 pits): one Hopper, a slow rescuer, no nips, no stumbles. The first pit is the tutorial.
2. **Nerves** (4 pits): stumbles and the rope yank appear; the rescuer gets faster.
3. **The Knight** (4 pits): Knight rabbits, nips, rocks from Tactics that block landings.
4. **Two of Them** (4 pits): two rabbits of different kinds.

Medals per pit (three, like Tactics, written fresh): **Out** (escaped), **Quick** (escaped with at least three turns
left), **Steady Nerves** (escaped without the rescuer ever yanking the rope). Add achievements to the manifest in
the same style as the existing ones (four or five, e.g. first escape, escape on the last turn, lure a stalker to the
far side, clear the campaign). Records and progress go through the existing `progress.ts` and `awards.ts` patterns.

Also add a Daily Lifeline (one seeded pit a day) only if the daily plumbing takes it with no new kit work; otherwise
note it for later.

## 5. Balance by simulation (the architect's own sims, to start from)

The architect ran quick solvers on square grids. Your sims on the real round pits replace these numbers.

- Survive-only (no rope, just last ten turns): with the Hopper, perfect play is **never** caught, from any start.
  Hugging the rabbit is the whole answer. That's why Lifeline has a goal, nips and the rescuer's fear.
- Fixed exit (a ladder that doesn't move): a perfect rabbit just guards it; players almost never win.
- **Moving rope** (rescuer 1 cell per turn): perfect rabbit ~50–68% player wins, greedy rabbit ~80–95%. A moving
  exit breaks the guard. A rescuer at 2 cells per turn is harder again, because you can't catch up.

Build three bots and record their results per pit in NOTES.md:
1. **Solver**: the best player line against the pit's actual (deterministic, seeded) rabbit policy. Every pit must be
   winnable from its start: lock this as a test.
2. **Sensible player**: steps toward where the rope will be when it can get there, never onto a danger tile, and
   hugs a rabbit when stuck. This stands in for a thoughtful human.
3. **Careless player**: steps straight toward the current rope cell, avoiding only the tiles that capture right now.

Targets, locked as tests: the sensible player wins about 85% of chapter 1 pits, 70% of chapter 2, 60% of chapter 3
and 50% of chapter 4; the careless player clearly below each (at least 20 points lower). If a target can't be met,
change the pit (size, pace, start, rabbit), not the target; report any you couldn't reach.

## 6. Interaction

- Mouse: click a neighbouring cell to step there; hovering a cell shows whether it's a danger tile next turn.
- Keyboard: the eight directions (numpad and QWE/ASD/ZXC, matching Tactics), Space to stay, Enter to confirm when
  the "confirm moves" setting is on.
- An illegal step (onto a rabbit, off the pit) gets the usual gentle shake and a one-line reason.
- An "undo last move" option only in the tutorial pit.

## 7. Art: the rescuer, the rope and the tiles (Spooky Storybook)

All drawn in code (zero raster). Light and dark designed separately.

- **The rescuer.** A new character, the player's friend, in the storybook's ink-and-wash look (build on `kid.ts`,
  don't copy it: a different silhouette, scarf, and a coil of rope over one shoulder). They walk the rim with short,
  careful steps. Idle: peeks over the edge, flinches back. Stumble: windmilling arms, one foot lifted, rope swinging.
  Yank: a startled jump back with the rope whipped up. Haul: leaning back, heels dug in, pulling hand over hand.
- **The rope.** A real rope line from the rescuer's hands to the rim cell, swaying with their steps (verlet or a
  simple curve is fine), with a knotted end on the cell. Raised: the end lifts out of the pit.
- **Footprints.** Three faint prints on the rim, fading with distance; they flip with a wobble before a stumble.
- **Danger tiles.** Every cell a rabbit can land on next, as a hatched ink wash in that rabbit's colour (two rabbits,
  two colours; overlapping tiles darker). A crouched rabbit's extra ring is drawn with a dashed edge. Readable for
  colour-blind players: pattern, not hue alone.
- **Signature moment:** the haul. The rope goes taut, the player figure is lifted out in three or four frames of
  squash and stretch, the rabbit's last lunge snaps shut on the empty cell below, and the rescuer falls on their
  back with relief. In dark mode the pit edge is lit by the rescuer's lantern.
- Reduced motion: no sway, no wobble; stumbles and yanks become instant pose changes with the same one-turn warning.

## 8. Sound

Synthesised, like the rest of the game: soft footsteps on the rim, a creak when the rope tightens, a "whoa" squeak
on a stumble (a pitch glide, no voice samples), a thump for the haul.

## 9. Staged workflow

1. **Rules prototype and checkpoint.** Engine rules (§2), the three bots and a first sim table on 3–4 draft pits;
   hero frames (rescuer walking, stumble with danger tiles visible, the haul) in light and dark at 1920×1080, at
   least five critique rounds. Save to `docs/ten-turns/media/hero/`. **Stop and wait for the owner.**
2. Rabbit kinds and temperaments, nips, the rescuer's fear rules; tests for every rule.
3. The 15 pits, tuned to the §5 targets; NOTES.md table.
4. Screens: Lifeline in the play-style picker, chapter map (reuse `ChapterMap`), tutorial pit, result cards
   (escaped / caught / dusk), records.
5. Art and sound pass; critique loop (three rounds, both themes).
6. Docs, manifest (`modes` gets "Lifeline"; new achievements), final checks.

## 10. Engineering and tests

- Pure engine in `lib/ten-turns/lifeline.ts` (plus `lifelinePolicy.ts`, `lifelineSolver.ts`, `lifelinePits.ts` if it
  helps), no DOM, seeded and deterministic.
- Unit tests: each rabbit kind's landing set; the Hopper never lands one cell away unless crouched; the crouch is
  visible one turn before; a stumble is always announced a turn ahead; the rope yank radius; climbing survives
  exactly one rabbit reply; dusk on turn ten; every pit solvable; the §5 targets.
- Playwright (game-scoped): finish the tutorial pit with the mouse, then with the keyboard only; screenshots of a
  Lifeline pit at 1280×720 and 1920×1080, light and dark.
- `npm run check` green before you report.

## 11. Documentation

Update `docs/ten-turns/` ABOUT, HOW-TO-PLAY (a Lifeline section: the rules, the danger tiles, the rescuer's habits),
ARCHITECTURE (the new engine files, the bots), CHANGES-FROM-ORIGINAL (Lifeline is new: the 1979 program had no exit
but the end of turn ten), NOTES (sim tables and targets). Mermaid only for diagrams. Update the README via the docs
script and the PROGRESS row at the very end, re-reading those files first and changing only this game's lines.

## 12. Content rules

All copy written fresh. All ages: being caught is a cartoon squish, as in Tactics. No text, logos or real brands on
the rescuer's clothes.

## 13. When you finish (stage 6)

Report: the final rules, as built, in ten lines; the pit list with each pit's sim numbers (solver, sensible,
careless); any target you couldn't hit and why; the screenshot paths; the new achievements; and anything you
deferred (e.g. Daily Lifeline). No commits; the owner commits.
