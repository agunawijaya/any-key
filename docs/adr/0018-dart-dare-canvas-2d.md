# ADR 0018: Dart Dare draws its venues in Canvas 2D with a projected 3D scene

- **Status:** Proposed (with the stage 1 hero frames, prompt 04a)
- **Date:** 2026-12-06

## Context

The throw screen is first person: a hand and dart at the bottom, a target four metres away with real depth, a camera
that flies with the dart in slow motion and snaps back, and a venue around it (the Lantern Festival now, a 1978 rec
room and a space station in 04b). The prompt allowed three.js, lazy-loaded, or Canvas 2D with layered lighting.
three.js is not a dependency of the app, and adding one needs the owner.

## Decision

One Canvas 2D per scene, with a small pinhole camera (`components/dart-dare/scene/camera.ts`). Everything is placed
in metres in one world and projected: the board, the darts, the booth, the stalls, the crowd, several hundred
lanterns, confetti, fireworks. Flat things (the board, the sign, the counter, the back wall) are drawn in their own
plane through an affine transform taken at the plane's centre. Lanterns are sprites drawn once per colour, lit or
unlit, and blur level (a depth of field focused on the board), so the sky of them costs a few hundred image draws.

## Why

- The follow shot needs the whole scene to move with real perspective. A projected scene gives that without a second
  renderer.
- The look is flat-shaded and painted, like the rest of the collection; Canvas 2D draws it directly.
- No new dependency and nothing heavy to load.

## Consequences

- Painter's order is by hand: venue behind → board → booth → dart, effects, hand → venue front → meter. Venues hook
  far effects (fireworks) through `paintSkyEffects` so they sit behind the lanterns.
- The board is planar-affine, not truly projective; at the angles the follow camera reaches the error is invisible.
- Frame rate at 1920 × 1080 is measured in the art pass (stage 4), when the full scene is final.
