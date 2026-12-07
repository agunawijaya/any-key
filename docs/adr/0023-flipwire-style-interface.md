# ADR 0023: Flipwire separates rules from looks with a React style interface

- **Status:** Accepted
- **Date:** 2026-12-07
- **Decided in:** prompt 08a (Flipwire)

## Context

Flipwire ships the Brass Switchboard now and three more looks later (Neon Tubes, Paper Lanterns, Glow Sea, prompt
08c). A look is a player preference, never an unlock, and must not change any rule, board, par or Daily. The
Hidden Circuits campaign (prompt 08b) adds board shapes and wiring kinds the looks must draw.

## Decision

A style is a React component taking `StyleProps` (`components/flipwire/styles/style.ts`): a `BoardScene` (the
circuit, lamps, when each changed, proven wires with their reveal times, pencil marks, the line being drawn, caught
ghosts with their times, the last press, the solve time, the cursor, suggestions and the panel readouts), the scene
clock, light or dark, reduced motion, and `onPress` / `onMark` for input. `styles/index.ts` lists the styles; an
entry with no component shows as "coming". Each style also exports `animating`, so the clock can stop when nothing
moves.

The screen builds the scene from the engine's `Machine` (`play/scene.ts`); the style never sees the engine's state
directly and can't change it.

## Why

- A scene with times in it lets a style animate however it likes while staying a pure drawing.
- React components let one style use SVG and another a canvas, without an imperative drawing API to maintain.
- The same seeded board, played the same way, yields the same scene in every style, which the tests can compare.

## Consequences

- Every style must handle every shape and wire kind the engine can produce; `ARCHITECTURE.md` lists them under
  "Adding a style".
