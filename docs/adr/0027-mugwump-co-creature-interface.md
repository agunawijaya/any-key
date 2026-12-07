# ADR 0027: Mugwump & Co.'s creatures sit behind one interface in the engine

- **Status:** Proposed (prompt 06a)
- **Date:** 2026-12-07

## Context

Mugwump & Co. hunts a family of creatures, each found with its own tool and its own kind of clue: distances
(Mugwump), directions (Hurkle), inside / outside / on a circle (Snark, 06b), warmer / colder and step counts (two new
creatures, 06b). 06b must add them without changing the engine.

## Decision

`lib/mugwump-co/creature.ts` defines `Creature<Clue>`:

| Member | What it does |
|---|---|
| `count(size)`, `tries(size)` | How many hide, how many tries, on a grid |
| `hide(rng, size)` | Where they hide; sharing a cell is the creature's choice |
| `clue(probe, hidden, previous)` | What the tool says about one individual; `previous` is the try before, for clues that compare |
| `finds(probe, hidden)` | Whether this try finds it (the lantern finds only with radius 0) |
| `describe(clue)` | The clue in words, for the margin and screen readers |
| `sameClue(a, b)` | Clue equality, for the solver |
| `probes(size)` | The tries worth considering, for the solver and the bots |

A `Probe` is a cell plus an optional `reach`. The hunt (`hunt.ts`), the solver, the bots and the checks use only
this interface; creatures are listed in `creatures/index.ts`.

## Why

- One solver serves every creature: a candidate cell is one whose clue would read the same.
- The 1970s rules are written as creatures too (`original.ts`), so the same bots measure the originals.

## Consequences

- A creature's drawing lives in each world, not in the creature.
- A clue that depends on more than the previous try would need `clue` to see the whole history; none planned does.
