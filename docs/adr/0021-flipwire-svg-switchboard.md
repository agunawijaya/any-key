# ADR 0021: Flipwire draws its boards in SVG, driven by a scene clock

- **Status:** Accepted
- **Date:** 2026-12-07
- **Decided in:** prompt 08a (Flipwire)

## Context

Flipwire's board is a few dozen objects (lamps, levers, plates, wires) that change only when the player presses
something, plus three short, rich animations: a wire melting through frosted glass, a ghost bulb flickering into
view, and a solve. Boards come in several shapes (a switchboard row, grids, rings, honeycombs) and must be crisp at
1280×720 and at 2560×1440, in light and dark. The hero frames must be reproducible frame for frame.

## Decision

Draw every board as one SVG, rendered by React from a `BoardScene` and a time value (the scene clock). Paints are
SVG gradients and filters; the frosted glass is a mask whose melting channels are blurred strokes along the proven
wires, revealed with `pathLength="1"` dash arrays. Every animation is a pure function of the clock. `useClock`
advances only while the style's `animating` says something moves, so an idle board costs nothing.

## Why

- Vectors stay sharp at every size, and the shapes are easy to hit-test and label.
- The frost-melt effect is a natural SVG mask; a canvas would have to re-composite the whole pane each frame.
- A pure function of the clock gives exact, repeatable frames for the lab and the tests.
- The board count is small enough that React re-rendering it at 60 fps during an animation is cheap.

## Consequences

- Heavy filters (the walnut grain, the frost speckle) sit on static layers; the moving parts avoid filters except
  the wire bloom.
- Other styles may use canvas or WebGL inside their own component: the style interface (ADR 0023) only fixes the
  props.
