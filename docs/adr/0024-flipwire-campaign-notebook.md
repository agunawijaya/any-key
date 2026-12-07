# ADR 0024: Flipwire's scene carries wiring known from earlier visits and wiring in plain sight

- **Status:** Accepted
- **Date:** 2026-12-07
- **Decided in:** prompt 08b (Flipwire: Hidden Circuits)

## Context

Hidden Circuits keeps each board's notebook between visits: proven wires stay revealed. Its last chapter mixes
visible neighbour wiring with hidden wires on one board, and the player needs to tell them apart. The style
interface (ADR 0023) only knew wires proven by presses in the current visit.

## Decision

Two minimal additions, no change to the engine:

- `sceneOf` takes `known` wires (from the save). They join `scene.proven` with a reveal time far in the past, so
  every style draws them as already revealed; a ghost they lead to counts as caught.
- `ProvenWire` gains an optional `shown` flag for wiring in plain sight. Styles draw it quieter than a discovery
  (the Brass Switchboard uses plain brass strapping, no glow and no sparks).

## Consequences

- A style that ignores `shown` still works, but can't distinguish visible from discovered wiring; every style in
  `styles/index.ts` must honour it.
