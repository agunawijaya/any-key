# Dart Dare: how the rebuild works

Dart Dare is a pure engine in `lib/dart-dare/` (odds, the meter's timing model, rules, rivals, the daily, the
1978 program) and a Canvas 2D scene in `components/dart-dare/` that shows what the engine decided. A game director
runs the turns on the scene's clock; React draws the cards, rail and results on top. Venues are cosmetic and sit
behind one interface, so a daily is the same game in every venue.

## Module map

| File | Owns |
|---|---|
| `lib/dart-dare/odds.ts` | The three throws, the 1978 chances, the average |
| `lib/dart-dare/meter.ts` | The needles, the average-timing model, zone calibration, flights and scoring |
| `lib/dart-dare/needle.ts` | Where a needle points at a moment (one-click sweep, Pro climb and fall), exactly |
| `lib/dart-dare/landing.ts` | Where on the board a scored dart sticks |
| `lib/dart-dare/throw.ts` | One dart from release to points, from a seeded stream with named forks |
| `lib/dart-dare/match.ts` | Seats, rounds, winners, standings |
| `lib/dart-dare/clutch.ts` | Clutch's table: win chances for every duel position, by value iteration |
| `lib/dart-dare/rivals.ts` | The four rivals, their choices and their lines |
| `lib/dart-dare/sprint.ts`, `daily.ts`, `share.ts` | The ladder and medals; the Daily Dare; its share text |
| `lib/dart-dare/awards.ts`, `progress.ts`, `manifest.ts` | Keycaps, the saved progress, the Hall's manifest |
| `lib/dart-dare/original.ts` | The 1978 program as a state machine of happenings |
| `lib/dart-dare/sim.ts` | Strategy simulations for the check script |
| `components/dart-dare/DartDare.tsx` | Screens and sessions inside `GameShell` |
| `components/dart-dare/Menu.tsx`, `Setup.tsx`, `Records.tsx`, `Terminal1978.tsx` | The game menu, player setup, records and settings, 1978 mode |
| `components/dart-dare/play/director.ts` | `GameDirector`: turns, handovers, rival darts, landings, rounds, the win |
| `components/dart-dare/play/Game.tsx` and its parts | The throw screen, the rail, the throw cards, the results |
| `components/dart-dare/scene/` | `ThrowScene` (the camera, board, darts, hand, meter, effects), the demo loop |
| `components/dart-dare/venues/` | The `Venue` interface, the registry, the Lantern Festival, the plain lab wall |
| `components/dart-dare/sound.ts` | Synthesised sound |
| `components/dart-dare/lab/`, `hero/` | The meter lab and the hero frames (`/dart-dare/lab`) |

## State machines

```mermaid
stateDiagram-v2
  [*] --> Menu
  Menu --> Setup: "Party, Vs CPU, Solo Sprint"
  Setup --> Game: "start"
  Menu --> Game: "Daily Dare"
  Menu --> Terminal: "1978 mode"
  Menu --> Records: "Records and settings"
  Game --> Menu: "Game menu"
  Terminal --> Menu: "Game menu"
  Records --> Menu: "back"
```

A game, as `GameDirector` runs it:

```mermaid
stateDiagram-v2
  [*] --> Turn
  Turn --> Handover: "a human's turn, with another human before"
  Turn --> Choose: "a human's turn"
  Turn --> Rival: "a rival's turn: it picks, then the needle stops itself"
  Handover --> Choose: "any key or click"
  Choose --> Aim: "1, 2, 3 or a card"
  Aim --> Flight: "the needle is stopped (or Steady hands stops it)"
  Rival --> Flight
  Flight --> Landed: "the scene lands the dart the engine scored"
  Landed --> Turn: "next seat; the board clears after each round"
  Landed --> Won: "winners after the last seat's dart"
  Won --> Results: "after the celebration"
```

Everything the director waits for runs on the scene's clock, so a paused scene pauses the game.

## The engine

**Odds.** `ORIGINAL_ODDS` holds the 1978 chances in hundredths. They are the fairness contract.

**The meter.** A needle sweeps an arc from -1 to 1 with the mark at 0. The model of an average player: the error in
where they stop a needle grows with the square root of its speed (0.15 arc units at one unit a second).
`calibrate(style, type, reducedMotion)` turns that into zone edges: each edge is the distance within which an
average player stops with the 1978 probability for that ring and the rings inside it. Part of each throw's spread is
the flight (45% of the variance for Fast, 30% for Underarm, none for Controlled), which timing cannot remove;
without it a sharp player would always throw Fast. Pro mode combines two stops (power, aim) into a distance and
calibrates the edges for two dimensions. Reduced motion slows needles to 55%; every spread scales with it, so the
same release lands in the same ring whether motion is reduced or not.

**A dart.** `resolveThrow(calibration, release, rng)` adds the flight's drift, scores the distance against the
edges and places the dart in its ring. Each dart's stream is `seed/r<round>/s<seat>`, split into forks (`needle`,
`timing`, `flight`, `spot`, `choice`, `line`), so nothing one part draws shifts another, and a daily hands everyone
the same needles and the same rival darts.

**Rules.** `recordThrow` adds a dart; after the last seat, `winnersOf` takes everyone at or over 200, keeps the
highest score, and lets equal scores share.

## AI

Every rival stops the needle with the average model (`modelledRelease`), so none is better at darts than the
player. They differ only in the throw they choose: Daredevil Fast, Steady Controlled, Wildcard Underarm three times
in five. Clutch reads a table: for a two-seat race in tens of points, the chance of winning with each throw from
every pair of scores, for the first and the second thrower in a round, both sides playing their best. Value
iteration fills it in a few hundred sweeps the first time it is asked. With more seats Clutch treats the leader
among the others as its one rival. Near-equal chances go to the steadier throw; when every chance is tiny it takes
the one that gives most.

## Drawing

All Canvas 2D, through a small pinhole camera (`scene/camera.ts`, ADR 0018). The board (`scene/board.ts`), darts
(`dart.ts`), the arm (`hand.ts`), the meter arc (`meterArc.ts`) and the confetti, fireworks, streamers and balloons
(`effects.ts`) belong to the scene; everything around the board belongs to the venue (ADR 0019).

To add a venue: make a folder in `components/dart-dare/venues/<id>/` that exports a `Venue` (its skin, its board
light, `paintBehind`, `paintBooth`, `paintFront` and `react`), and add it to `VENUES` in `venues/index.ts`. It
appears in Settings. `VENUE_1978()` picks the venue for 1978 mode by the id `rec-room`, falling back to the festival.

The Lantern Festival: `palette.ts` holds the day and night colours; `sky.ts` the sky, sun, moon and Ferris wheel;
`lanterns.ts` the lantern strands (sprites cached per colour and blur); `street.ts` the ground, stalls and crowd;
`booth.ts` the booth and its sign; `festival.ts` puts them together with the bunting and the reactions.

The screens use CSS Modules with the tokens in `DartDare.module.css` (day paper and festival red; night indigo and
lantern gold). The rivals' faces are SVG in `RivalFace.tsx`; the throw charts in `RingChart.tsx`.

## Sound

`components/dart-dare/sound.ts` synthesises everything through the collection's effects bus: the whoosh, a thunk
that deepens towards the gold, a clatter and a crowd "ooh" for a miss, a bell and cheer for a bullseye, fireworks
(night) or a party horn (day) for a win, and a soft murmur of the fair while a game is on. `useGameSound` plays
them from the director's events and goes quiet on pause.

## Kit integration

The manifest is `lib/dart-dare/manifest.ts`. The throw screen reports itself with `usePlayScreen` (pause item:
"Start this game over"; leaving asks first once a dart has been thrown) and ends on the kit's `Results`, with
Rematch (R), Game menu and Back to the Hall (H). Progress is the kit store `anykey.dart-dare.save`, version 1;
achievements go through `createProgress` to the Keyring, held back until the results card shows. The Daily uses
the kit's numbering with its own epoch (7 December 2026). The Hall's preview is `components/previews/DartDarePreview.tsx`,
which runs the `demo(seed)` loop from `scene/demo.ts`.

## Tests

| What | Where | Proves |
|---|---|---|
| `npm run check:dart-dare` | `scripts/check-dart-dare.ts` | The 1978 chances meet at average timing (±2 points a ring, 18 ± 0.5) in both meters, with and without reduced motion; Fast is the widest throw and no throw dominates another at skills 0.4 to 2.5; dailies are deterministic; the rules; Clutch beats every pure strategy; the 1978 program's quirks |
| Vitest | `tests/unit/dart-dare-engine.test.ts`, `dart-dare-original.test.ts` | Rules, streams, Clutch's direction, medals, keycaps, share text; golden 1978 behaviours |
| Playwright | `tests/e2e/dart-dare.spec.ts`, `playwright.dart-dare.config.ts` (port 3214) | Every mode by mouse and keyboard, both meters, Steady hands, an eight-player handover, every exit |

## Known limits

- The kit's `players` field knows only "1" and "1–2"; the manifest says "1–2" though a party seats eight.
- The board is drawn planar-affine, not truly projective; at the follow camera's angles the error does not show.
- Two venues (the 1978 rec room and the space station) arrive with prompt 04b.
