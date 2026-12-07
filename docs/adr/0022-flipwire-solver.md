# ADR 0022: Flipwire proves every board with GF(2) elimination and a small state search

- **Status:** Accepted
- **Date:** 2026-12-07
- **Decided in:** prompt 08a (Flipwire)

## Context

The 1970s program wired its switches with a formula and never checked the result: about one puzzle in two
thousand can't be solved. Flipwire promises that every board it shows can be solved, and needs a par for medals, a
fair twelve-press standard and hints.

## Decision

Model a board as switches and links (`lib/flipwire/circuit.ts`) and solve it two ways:

- **Without echo wiring**, a press is a fixed set of lamp flips, order doesn't matter and pressing twice cancels.
  That is a linear system over GF(2). `gf2.ts` eliminates on packed bit sets, then searches all combinations of
  the system's quiet patterns (up to 2^16) for the fewest presses.
- **With echo wiring**, a press depends on the one before it, so `solver.ts` searches breadth-first over (lamps lit,
  last switch). Echo boards are rows or rings with at most 20 panel lamps.

Generators redraw a board until it solves within its tuning, and the check script compares the solver with brute
force on random small boards.

## Why

- Elimination is exact and instant even for a 6×6 grid; the state search is exact for every echo board we ship.
- One solver serves pars, hints, the bot, the Daily and the checks.

## Consequences

- A future board with echo wiring and more than 20 panel lamps needs another method; `solve` returns `null` there,
  and the checks would fail.
