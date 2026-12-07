# ADR 0019: Dart Dare's venues are cosmetic, behind one interface

- **Status:** Proposed (with the stage 1 hero frames, prompt 04a)
- **Date:** 2026-12-06

## Context

Dart Dare is thrown at a Lantern Festival now and at a 1978 rec room and a space station later (prompt 04b). The
venue is a player preference, never an unlock. A daily has to give every player the same game whatever venue they
picked.

## Decision

`components/dart-dare/venues/venue.ts` defines `Venue`:

| Member | What it does |
|---|---|
| `skin(dark)` | The board's paint: ring colours, numbers, wire, rim |
| `boardLight(frame)` | How the board is lit: spot, sun, ambient, tint |
| `paintBehind(frame)` | Sky and surroundings, the back wall; calls `frame.paintSkyEffects()` once its sky is down |
| `paintBooth(frame)` | Whatever frames the board in front of it |
| `paintFront(frame)` | Things near the lens, light in the air |
| `react(event, effects, rng, dark)` | Starts the venue's own reaction to a release, a thunk, a bullseye, a miss or a win |

The scene (`ThrowScene`) owns the board, the darts, the hand, the meter and the camera, and tells the venue what
happened. A venue gets the time, the appearance, an excitement level and the winner's colour; it never sees a score
before the engine has decided it and cannot change one.

## Why

- Fairness and dailies: outcomes are decided in `lib/dart-dare/` from the release and a seeded stream. A venue only
  reacts, so swapping venues mid-game changes nothing but the picture.
- Adding a venue is one folder under `venues/` that implements six members.

## Consequences

- Sound (ambient beds, thunks) will join the interface in stage 6.
- A venue that needs something the interface lacks extends it minimally and records it here (04b's rule).
