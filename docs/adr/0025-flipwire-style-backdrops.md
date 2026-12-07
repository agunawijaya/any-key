# ADR 0025: Flipwire styles bring their own backdrop and mark every switch's state

- **Status:** Accepted
- **Date:** 2026-12-07
- **Decided in:** prompt 08c (Flipwire: Neon Tubes, Paper Lanterns, Glow Sea)

## Context

The style interface (ADR 0023) drew only the board. The Brass Switchboard's workshop wall was a fixed component
behind every screen, but a brick wall, a garden and the sea each need their own full-bleed world behind the board,
the notebook and the menu. The prompt also asks for proof that the same seeded board shows the same state in every
style.

## Decision

- A `StyleEntry` gains `Backdrop`, a component for the full stage behind the board, given how much of the board is
  lit (`warmth`). The play screen and the menu render the chosen style's backdrop.
- Every style marks each switch's group with `data-switch` (its label) and `data-lit` ("1" or "0"). A unit test
  renders the same scene in every style and compares those markers with the machine's lamps; the end-to-end tests
  read them too.
- Neon Tubes, Paper Lanterns and Glow Sea share `styles/common/` (stage layout, pointer input, timing) rather than
  the Brass Switchboard's switchboard layout.

## Consequences

- A new style that forgets the markers fails the cross-style test at once.
- The Brass Switchboard keeps its own layout (the switchboard row with frosted glass), which the others don't need.
