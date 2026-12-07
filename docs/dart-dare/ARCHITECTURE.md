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
| `components/dart-dare/venues/` | The `Venue` interface, the registry, shared drawing helpers (`paint.ts`), the Lantern Festival, the 1978 Rec Room, the Space Station, the plain lab wall |
| `components/dart-dare/VenuePicker.tsx` | Choosing a venue from the pause menu: the games' venue, or 1978 mode's own |
| `components/dart-dare/sound.ts` | The synthesiser, the recipes every venue shares, and playing the venue's sounds from a game's events |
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

To add a venue: make a folder in `components/dart-dare/venues/<id>/` that exports a `Venue` (its id, name and a
one-line `blurb`, its skin, its board light, `paintBehind`, `paintBooth`, `paintFront` and `react`, and if it needs
them `motion` and `sounds`), and add it to `VENUES` in `venues/index.ts`. It appears in Settings and in the pause
menu's venue picker. ADR 0019 and its amendment describe the interface; a venue only draws and sounds, it never
decides anything.

What a venue gets each frame (`VenueFrame`): the camera, the venue clock (`time`, which slows during the follow
shot), the appearance, reduced motion, an excitement level, the winner's colour and the seconds since the win, and
`since`: the seconds since the last release, thunk, bullseye and miss. A venue keeps no state of its own (one venue
object serves every scene on the page), so everything it animates is a function of these clocks: the rec room's
screen cheers while `since.bullseye` is under four and a half seconds, the station's status ring runs its wave
while it is under 2.4.

`motion` changes how loose darts move, never where they land: `drop` (the festival: a miss bounces off the frame
and clatters onto the counter), `stick` (the rec room: a miss stays in the panelling) and `drift` (the station: a
miss pings off and floats away, turning slowly, for seven seconds). `float` adds rise and a sideways S to the
flight; both ends of the path are fixed, so the scene lands the dart on the spot the engine chose.

The games' venue is `DartSettings.venue`; 1978 mode has its own, `venue1978`, the rec room unless changed. Both
change live: the director swaps the scene's venue, and the 1978 terminal follows the saved setting.

`venues/paint.ts` holds the helpers the newer venues share: tracing world polygons through the camera (exact in
perspective), `inPlane` for drawing in a small plane's own units, glows, colour mixing, a seeded `hash`, a convex
hull, and off-screen canvases for sprites drawn once.

**The 1978 Rec Room** (`venues/rec-room/`): `layout.ts` places the room around the board (the camera never sees the
floor, so everything worth seeing is on a wall, the console or the desk, or hangs from the ceiling); `palette.ts`
the day and night colours and the board's 1978 paint; `room.ts` the beamed ceiling, the walnut panelling traced
plank by plank, and the high window with its lawn, valance and casing; `corkBoard.ts` the cork (a pattern drawn
once) and the family's score sheets, every word on them ours; `console.ts` the hi-fi console with its record player,
whose stylus jumps on `since.miss`, and the magazines; `lavaLamp.ts` the lamp, whose wax runs on its own clock and
hurries after a win; `computer.ts` the desk, the keyboard console, the cassette deck and the green screen, lettered
in our own 5 × 7 dot font (`blockLetters.ts`); `banner.ts` the dot-matrix "WINNER!" that unrolls after a win;
`decor.ts` the shag rug on the wall, the beanbag, the hanging spider plant and the stained-glass swag lamp;
`lamp.ts` the swing-arm desk lamp that lights the board at night; `light.ts` the sun shaft with its dust by day and
the night's dark corners; `recRoom.ts` puts them together; `sound.ts` its sounds.

**The Space Station** (`venues/space-station/`): `layout.ts` the dome's geometry, an octagonal bulkhead with eight
window faces sloping back towards the thrower; `palette.ts` its colours and the board's mission paint;
`earth.ts` the Earth 420 km below, a real sphere seen through the camera's turn only (it is too far for the
camera's travel to move it), with continents, coasts, clouds, a cyclone, city lights and lightning laid on a map
that slides under the station at 6 km a second, the limb and the air, and the stars; `cupola.ts` the window faces,
their glass and the module walls in the corners; `bulkhead.ts` the quilted padding (drawn once per appearance), its
fittings, the sun band that sweeps it by day, the LED strip, the target's mount and the status ring with its
bullseye ping; `cables.ts` the handrails, the drifting cables and the thrower's tether; `mascot.ts` Pip, the crew's
plush, who tumbles past the windows after a win, and the paper scraps that float off the board and never fall;
`station.ts` puts them together; `sound.ts` its sounds.

The Lantern Festival: `palette.ts` holds the day and night colours; `sky.ts` the sky, sun, moon and Ferris wheel;
`lanterns.ts` the lantern strands (sprites cached per colour and blur); `street.ts` the ground, stalls and crowd;
`booth.ts` the booth and its sign; `festival.ts` puts them together with the bunting and the reactions.

The screens use CSS Modules with the tokens in `DartDare.module.css` (day paper and festival red; night indigo and
lantern gold). The rivals' faces are SVG in `RivalFace.tsx`; the throw charts in `RingChart.tsx`.

## Sound

`components/dart-dare/sound.ts` holds the synthesiser (`Synth`: filtered noise bursts, gliding tones, looping noise
and tones for beds, a worn record's crackle) and the recipes every venue shares: the whoosh, a thunk that deepens
towards the gold, a cheer, a falling "ooh". Each venue composes its own `sounds` from them in its folder, and
`useGameSound` plays the sounds of whichever venue is on screen from the director's events. The bed starts with the
first throw, changes with the next throw if the venue changed, and stops on pause or behind the Story.

| Venue | Bed | Miss | Bullseye | Win |
|---|---|---|---|---|
| Lantern Festival | The fair's murmur | A clatter off the frame and the crowd's "ooh" | A bell and a cheer | Fireworks by night, a party horn by day, a cheer |
| 1978 Rec Room | Room tone, a record crackling, the tube's faint whine | A knock on the panelling, the stylus skidding, an "aww" | The computer's two-note beep and the family's cheer | The printer chattering out the banner, two party poppers, a cheer |
| Space Station | The air handlers' hum, fan hiss, a soft double beep every few seconds | A ping off the bulkhead's edge, then only the hum | A soft chime rising through a chord | A longer chime and the crew cheering |

Darts go into the festival's lacquer with a bright click, into cork with less of one, and on the station with a
muffled thud.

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
| Vitest | `tests/unit/dart-dare-venues.test.ts` | The Daily, a four-rival table and a party of three, played by the real director on the real scene at 60 frames a second, come out identical in all three venues, and when the venue changes halfway: every dart, score, winner, landing spot and landing frame |
| Playwright | `tests/e2e/dart-dare.spec.ts`, `playwright.dart-dare.config.ts` (port 3214) | Every mode by mouse and keyboard, both meters, Steady hands, an eight-player handover, every exit; the venue changed mid-game from the pause menu with the standings untouched, and 1978 mode keeping its own venue |

## Known limits

- The kit's `players` field knows only "1" and "1–2"; the manifest says "1–2" though a party seats eight.
- The board is drawn planar-affine, not truly projective; at the follow camera's angles the error does not show.
- The hero frames' bullseye stills are taken later in the rec room and on the station than at the festival
  (`/dart-dare/lab?shot=bullseye&venue=rec-room&t=2.6`, `&venue=space-station&t=2.1`), so the screen's cheer and
  the status ring's wave are in the picture.
