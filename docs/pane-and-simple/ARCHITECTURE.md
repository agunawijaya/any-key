# Pane & Simple: how it is built

## Module map

| File | What it does |
|---|---|
| `lib/pane-and-simple/table.ts` | The grid, the marble's next cell, how a pane turns it, how colours mix. Pure |
| `lib/pane-and-simple/round.ts` | What every mode shares: the marble's clock, standing and striking panes, and the news of it |
| `lib/pane-and-simple/timed.ts` | Classic and Endless: paces, flowers with a clock, the multiplier, the slowing of time; `advise`, the menu's player |
| `lib/pane-and-simple/puzzles.ts` | Makes the forty puzzles and the dailies, and checks them |
| `lib/pane-and-simple/puzzle.ts` | A puzzle being played: glass in hand, hints, rolls, colours, stars |
| `lib/pane-and-simple/duel.ts` | The Duel: a flower each, glass in hand, the winner |
| `lib/pane-and-simple/rival.ts` | The three computer rivals and their human limits |
| `lib/pane-and-simple/daily.ts` | Today's window and the share line |
| `lib/pane-and-simple/awards.ts` | Keycaps as pure checks |
| `lib/pane-and-simple/progress.ts` | Settings and records in the kit store |
| `lib/pane-and-simple/manifest.ts` | The game's contract with the Hall |
| `components/pane-and-simple/PaneAndSimple.tsx` | The shell, the one canvas, and which screen lies over it |
| `components/pane-and-simple/Screens.tsx` | Menu, setups, puzzle map, records, settings |
| `components/pane-and-simple/stage.ts` | Owns the loop, the picture and the sound; plays by itself behind menus; the closing tune |
| `components/pane-and-simple/play/*` | The play screens (`TimedGame`, `PuzzleGame`, `DuelGame`), `useRound`, keys, the two big keys |
| `components/pane-and-simple/scene/scene.ts` | The picture: follows a round, moves everything, camera, day and night |
| `components/pane-and-simple/scene/table.ts` | The tabletop's shader and the coloured light on it |
| `components/pane-and-simple/scene/glass.ts` | The panes and their designs, the marble, the flowers |
| `components/pane-and-simple/sound.ts` | Every sound, synthesised |

## How a round runs

```mermaid
flowchart LR
  K[Keys, mouse, touch] --> P[Play screen]
  P -->|lean, press, release| R[Round]
  V[Rival] -->|lean| R
  S[Stage loop] -->|update| R
  R -->|news| C[Scene]
  R -->|news| A[Sound]
  R -->|news| P
  S -->|frame| C
  P -->|over| G[Progress and keycaps]
```

A round knows nothing of what shows it. It tells its listeners what happened (`News` in `round.ts`), and the scene,
the sound and the screen each take what they need.

```mermaid
stateDiagram-v2
  [*] --> Rolling
  [*] --> Waiting: puzzle
  Waiting --> Rolling: roll
  Rolling --> Waiting: puzzle, not every flower lit
  Rolling --> Over
  Over --> Tune: the table plays back its panes
  Tune --> Results
```

## The puzzle maker

`draft` rolls a marble through random turns, refusing any path that would cross its own panes, and sets flowers on the
way, the last of them after the last turn. It then takes some panes away for the player and adds strays that the path
never touches. `solves` rolls the finished table to make sure it works, and `tooEasy` throws it out if nothing, or a
single pane, would do as well. The seed is the puzzle's number, so every player has the same forty.

## The rivals

A rival reads the table for a moment whenever it changes (`reads`), follows the marble only so many cells (`sight`),
sometimes takes the first idea instead of the best (`careless`), sometimes misses the marble heading for your flower
(`guards`), and now and then presses the wrong key (`slips`). All five are in the table at the top of `rival.ts`.

## The coloured light

The panes cast no ordinary shadows. `table.ts` draws each pane, as seen from the lamp, into a light map of the table
with multiplying blending: white where light arrives untouched, tinted where it came through glass, dark where the
leading stopped it. There are two maps:

- the **sun's**, redrawn only when a pane moves;
- the **marble's**, redrawn every frame as it rolls.

The tabletop's shader mixes the two by the time of day and adds the marble's trail, the rings of time, the ripples, the
guide beams and the puzzle cursor. Everything on the table is drawn a second time upside down beneath it, which is the
polish.

To change a design, edit `DESIGNS` in `glass.ts`; to change colours, `WARM`, `COOL` and `STAINED`.

## Sound

One cell is one eighth-note. The panes are tuned to a five-note scale from left to right, so whatever is built sounds
right, over a slow bass. Everything goes through the kit's effects bus.

## Performance

three.js and the scene load when the game's page opens, not with the collection. If frames stay slow for a second or
two the picture is drawn with fewer pixels. The Hall card (`PaneAndSimplePreview.tsx`) is a flat canvas drawing on the
same engine; the P key's diorama borrows the game's own glass.

## Tests

- `tests/unit/pane-and-simple.test.ts`: the table, the modes, every puzzle, a year of dailies, the rivals, keycaps.
- `npm run check:pane-and-simple`: bots at every pace, all puzzles and dailies, and the rivals' ladder (see NOTES).
