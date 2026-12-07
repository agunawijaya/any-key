# ADR 0032: Mugwump & Co.'s safaris, newcomers and 1970s terminals extend the creature and world layers

- **Status:** Proposed (prompt 06b)
- **Date:** 2026-12-07

## Context

06b adds the snark's lantern, two creatures of our own (the muffle's thermometer, the rootle's footsteps), Mixed
Safari (several kinds on one map, one budget, each tool hearing only its own creature), the Daily Hunt and a 1970s
mode with the three original programs. ADR 0027 and 0028 set up a creature interface and a world interface for
this; a few things did not fit them as they stood.

## Decision

**Creatures** (`lib/mugwump-co/creature.ts`) gain one optional member, `par(size)`, for a creature hunted with no
limit on tries (`tries` returns `Infinity`): the snark. Medals are measured against it. The thermometer's
comparison uses the existing `previous` argument of `clue`.

**Safaris** live beside hunts, not inside them (`lib/mugwump-co/safari.ts`). A hunt is many individuals of one kind
with one tool; a safari is one individual of several kinds with a tool each, so its rules differ in two places:
any tool on a creature's square finds it (the lantern with any ring), and a tool says nothing about creatures that
are not its own. The safari reuses every creature's `hide`, `clue`, `sameClue`, `describe` and `probes` unchanged.
`createSafari` only deals layouts that its careful bot wins with two actions to spare.

**The world interface** (`components/mugwump-co/worlds/world.ts`) gains:

| Addition | Why |
|---|---|
| `Scene.members` | Each individual's kind on a safari; absent in a hunt |
| `Scene.plan` | A lantern set down but not yet lit, with its ring |
| `ClueMark.kind: "silent"` | A tool that said nothing about a creature not its own |
| `Margin.par`, `Margin.safari` | The snark's par; a safari's knapsack rows and action log |
| `Scene.sketch.creature` | Which kind a find on a safari is |
| `WorldView.centreOf(cell)` | A square's centre and side, for dragging the lantern's ring out |

On a safari a world must not shade, fade or frost ground for one creature, since on a shared map it would seem to
rule out every creature.

**The 1970s mode** is a pure state machine per program (`lib/mugwump-co/terminal.ts`) with the little of Microsoft
BASIC it needs (`msbasic.ts`), checked against the unmodified programs run in PC-BASIC.

**The screens** share their map logic in two hooks: `useFieldPlay` (clock, painter, journal pages, the second
press, the end) and `useMapInput` (clicks, drags, arrows, typing, the lantern's ring).

## Why

- The safari rules are a game of their own; folding them into `applyTool` would have put "is this a safari?"
  branches into every hunt.
- `par` keeps the snark's unlimited tries (the 1977 rule) while still giving the hunt a goal.
- The world additions carry only what the player has been told or is doing; worlds still never see hiding places.

## Consequences

- 06c's worlds must draw the lantern, thermometer and footsteps, a lantern plan, the safari's margin and each
  creature's find, and leave shared ground unshaded on safaris.
- A new creature that may join safaris needs an entry in `SAFARI_KINDS` and `HALVINGS_PER_TRY`.
- Saved progress keeps version 1: the new fields (safaris, dailies, 1970s) are filled in by the store's `normalise`.
