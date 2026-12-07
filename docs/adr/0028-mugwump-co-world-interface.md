# ADR 0028: Mugwump & Co.'s worlds are cosmetic, behind one interface

- **Status:** Proposed (prompt 06a)
- **Date:** 2026-12-07

## Context

The hunting ground can be a naturalist's field guide now and a dusk pond or a glowing forest later (06c). The world
is a player preference, never an unlock, and a daily hunt (06b) has to be the same hunt in every world.

## Decision

`components/mugwump-co/worlds/world.ts` defines `World` and `WorldView`. A view lays itself out for a grid
(`resize`), switches appearance (`setNight`), maps the mouse to a square (`cellAt`), says how long its effects take
(`settleTime`, `sketchTime`) and draws a `Scene` (`paint`). The scene carries only what the player has been told:
the tries and their clues, the solver's candidate cells, the finds, the reveal after a lost hunt, the cursor and the
margin's words. Each world draws every tool's effect itself.

## Why

- Fairness: clues come from the engine; a world can only change how they look, never what they say or where a
  creature is.
- Adding a world is one folder and one line in `worlds/index.ts`; the hunt screen, the engine and the tests don't
  change.

## Consequences

- Each new tool (the lantern in 06b) needs an effect in every ready world.
- The Field Journal screen is the same book in every world (`Journal.tsx`, in the DOM); each world draws its own
  find moment over the map.
