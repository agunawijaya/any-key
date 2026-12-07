# ADR 0019: Dart Dare's venues are cosmetic, behind one interface

- **Status:** Accepted (prompt 04a); amended by prompt 04b (below)
- **Date:** 2026-12-06; amended 2026-12-07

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

## Amendment: prompt 04b (the 1978 Rec Room and the Space Station)

The two new venues needed four things the interface lacked. Each is picture or sound only; none reaches the
engine, and `tests/unit/dart-dare-venues.test.ts` plays the same seeded games in all three venues, and with the
venue changed halfway, and finds them identical dart for dart (scores, winners, where every dart sticks, and the
frame on which each lands).

| Member | Why |
|---|---|
| `VenueFrame.since` | Seconds since the last release, thunk, bullseye and miss. A venue object is shared by every scene on the page (the menu's demo, a game, the Hall's card), so it cannot remember anything itself; the rec room's screen still has to be cheering two seconds after a bullseye, and the station's status ring has to run its wave |
| `Venue.motion` | How loose darts move there: a miss drops and clatters (`drop`, the festival), sticks in the wall (`stick`, the rec room's panelling) or pings off and drifts away weightless (`drift`, the station); `float` bends the flight into a lazy S. The flight's two ends are fixed, so the dart lands exactly where the engine put it |
| `Venue.sounds` | A venue's bed and reactions (release, thunk, miss, bullseye, win), composed from shared recipes in `components/dart-dare/sound.ts`. The festival's sounds moved into its own folder unchanged |
| `Venue.blurb` | One line for the venue picker |

```mermaid
flowchart LR
  Engine["lib/dart-dare (odds, meter, rules)"] -->|"the throw, decided"| Director["GameDirector"]
  Director -->|"release, land, celebrate"| Scene["ThrowScene"]
  Scene -->|"frame: time, since, win"| Venue["Venue: paint, motion"]
  Scene -->|"events"| Sound["useGameSound"]
  Sound -->|"venue.sounds"| Venue
  Venue -.->|"nothing flows back"| Engine
```

Venues are chosen in Records and settings and from the pause menu at any time; 1978 mode keeps a pick of its own
(`DartSettings.venue1978`), the rec room unless the player changes it.
