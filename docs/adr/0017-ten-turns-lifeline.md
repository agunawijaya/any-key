# ADR 0017: Ten Turns in the Pit's Lifeline: rules changed by simulation, and what the scene contract gained

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decided in:** prompt 10d (Ten Turns in the Pit: Lifeline), approved by the owner at the stage-one checkpoint

## Context

Lifeline is the fourth play style: a friend walks round the rim with a rope, and you win by reaching the cell it
hangs into and lasting one more rabbit hop. Rabbits land only on a fixed pattern of cells (the Hopper two away, the
Knight in an L, the Long-ear three in a line), and every cell they could land on next is shown.

The prompt's first rules had a plain rabbit land "as close to you as it can" and the friend yank the rope when a
rabbit landed "within two king steps" of it. The solver showed that together they make every pit unwinnable once
the friend is jumpy (3 to 15 % of random starts, all of them starts right by the rope): a rabbit that always lands
next to you is always within reach of wherever you stand, the rope included. A stalker that dived next to the rope
whenever you came near could keep it up for ever, and a crouch next to you, which covers every cell within two,
left no safe step at all. With the rules fixed, careful players were never caught, so the owner added the bobble
hat.

The play screen and the Storybook also needed things the Tactics contract did not have: a friend on the rim, a
rope, footprints, danger tiles, and figures small enough to keep to their cells.

## Decision

**Rules** (`lib/ten-turns/lifeline.ts`):

1. A plain rabbit that can't land on you **lines up its next hop**: it lands where its next hop could reach you.
2. A rabbit landing **next to the rope cell, or on it**, scares the friend into a yank (`YANK_REACH = 1`). A yank
   drops you if you were holding on, raises the rope for your next move and moves the friend two cells on.
3. A **stalker waits** between you and the spot the rope will reach two walks from now, so a stumble can wrong-foot
   it.
4. **A crouch is never a trap**: a rabbit only crouches if you are left at least one safe step.
5. The **clever** rabbit looks two turns ahead and goes where you are left the fewest safe steps; it appears only in
   the last pit.
6. The **bobble hat** takes the first landing on you: the rabbit bonks off it and springs back to where it hopped
   from, and the hat is gone.
7. A pit is **deterministic**: its seed breaks the rabbits' ties and draws the stumbles and crouches, so a pit
   replays the same way for the same steps and the solver can prove it.

**Scene contract** (`components/ten-turns/scene/view.ts`), all optional so Tactics frames are unchanged:

- `SceneFrame.lifeline`: the friend (`RescuerView`), the rope (`RopeView`, with `held` for the kid's mittens), the
  footprints with the rope cells they lead to, and each rabbit's danger tiles and nip ring.
- `BoardView.layout: "lifeline"`: figures about a cell and a third tall, a shallower bowl, the cells inked as a grid,
  a ring under each figure, and room above the far rim for the friend (`SIZES` in `StorybookStyle.ts`, `pitShape`).
- `KidView.pose: "hauled"`, `RabbitView.kind`, `EffectsView.shout.size`, `EffectsView.flying[].kind: "hat"`,
  `EffectsView.dusk`.

**Screens**: `ChapterMap` became a campaign-agnostic map (Tactics and Lifeline build their pits for it in
`campaigns.tsx`); Lifeline has its own `LifelineScreen.tsx` beside `PitScreen.tsx`.

## Why

- Every rule change is the smallest that makes the prompt's idea work: the danger tiles, the moving rope, the
  friend's nerves and the late-game pairs all stay. NOTES.md has the numbers for each.
- Deterministic pits make "every pit winnable" a proof, not a statistic, and let a player learn a pit by retrying
  it, the way Tactics pits are learned.
- The hat gives a careful player a real choice (cut across one danger tile to meet the rope sooner) without making
  a careless one safe: it works once.
- Optional fields keep the style interface one contract for every play style; a new style draws Lifeline by
  drawing these fields.

## Consequences

- A style must draw the friend, the rope, footprints, danger tiles (pattern, not hue alone) and the Lifeline layout
  in both appearances.
- The stand-in players never step onto danger tiles, so the chapter targets measure planning, not luck. Being caught
  is what happens to a person who misreads the tiles or is boxed in by two rabbits.
- Changing a pit's seed or starting places changes the pit: `scripts/check-ten-turns.ts` re-proves every pit and
  re-measures every chapter.
