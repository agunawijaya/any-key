# Flipwire: how the rebuild works

The engine is pure TypeScript in `lib/flipwire/`: boards, rules, the solver, the generators, the 1970s program and
the bot. The screens in `components/flipwire/` hold a `Machine` (the board in play), turn it into a `BoardScene`,
and hand that to the chosen style, which only draws. Rules never read the style, so a new look can't change a board,
a par or a Daily.

## Module map

| File | Owns |
|---|---|
| `lib/flipwire/circuit.ts` | The board and rule model: switches (with positions and ghosts) and links (main or echo, shown or hidden); what one press flips |
| `lib/flipwire/gf2.ts` | Bit sets and elimination over GF(2) (1 + 1 = 0); the fewest presses via the quiet patterns |
| `lib/flipwire/solver.ts` | `solve` and `par`: elimination without echo, breadth-first search over (lamps, last press) with it |
| `lib/flipwire/machine.ts` | One board in play: press, reset, undo, the log the notebook reads |
| `lib/flipwire/wiring.ts` | The Classic generator, its tuning, the twelve-press standard |
| `lib/flipwire/lightBoards.ts` | The twelve Light Boards, built from shapes and neighbourhood rules |
| `lib/flipwire/campaign.ts` | Hidden Circuits: the six chapters and thirty hand-wired boards, written as `"from>to"` wire lists |
| `lib/flipwire/daily.ts`, `share.ts` | Daily Wiring from the kit's day number; its share text |
| `lib/flipwire/original.ts` | The 1978 program: both formulas, the press routine, input rules, the fewest-press search |
| `lib/flipwire/bot.ts` | The sensible player, for the simulations and the menu's demo board |
| `lib/flipwire/progress.ts`, `awards.ts`, `manifest.ts` | Save, records, medals, keycaps, the Hall's manifest |
| `components/flipwire/Flipwire.tsx` | The screens, inside `GameShell` |
| `components/flipwire/BoardScreen.tsx` | Any board in play: rules per mode, keys, notebook, controls, results |
| `components/flipwire/play/` | `scene.ts` (machine to scene), `useBoardKeys.ts`, `useClock.ts`, `DemoBoard.tsx` |
| `components/flipwire/styles/` | The style layer: `style.ts` (the interface), `index.ts` (the list), `brass/`, `neon/`, `lanterns/`, `sea/`, and `common/` (shared stage layout, pointer input, timing, colour) |
| `components/flipwire/CampaignMap.tsx`, `CircuitDiagram.tsx` | The chapter map and each chapter's engineering diagram |
| `components/flipwire/Terminal1970s.tsx`, `terminal.ts` | The 1970s terminal and its conversation |
| `components/flipwire/sound.ts` | Every sound |
| `components/flipwire/lab/`, `app/flipwire/lab/` | The hero-frame lab (`/flipwire/lab?shot=reveal|ghost|solved&t=ms&night=0|1`) |

## State machines

```mermaid
stateDiagram-v2
  [*] --> Menu
  Menu --> Board: "Classic, Daily, or a Light Board"
  Menu --> LightSelect: "Light Boards"
  Menu --> CampaignMap: "Hidden Circuits"
  CampaignMap --> Board: "pick a board in an open chapter"
  CampaignMap --> Diagram: "Circuit diagram"
  LightSelect --> Board: "pick a board"
  Menu --> Terminal: "1970s mode"
  Menu --> Records
  Menu --> Settings
  Board --> Solved: "last lamp lit"
  Solved --> Results: "after the celebration (2.3 s, 0.7 s reduced)"
  Results --> Board: "Play again (R), Next board, New board"
  Results --> Menu: "Game menu (Esc)"
```

A press, inside `BoardScreen`:

```mermaid
sequenceDiagram
  participant Player
  participant Screen as BoardScreen
  participant Machine as machine.ts
  participant Scene as play/scene.ts
  participant Style
  Player->>Screen: "lever 3 (click, key 3, or Enter)"
  Screen->>Machine: "press(machine, 2)"
  Machine-->>Screen: "new machine: lamps, last, log entry (layer, flipped)"
  Screen->>Screen: "time stamp, sounds, solved?"
  Screen->>Scene: "sceneOf(machine, times, extras)"
  Scene-->>Style: "BoardScene: lamps, changedAt, proven wires, ghosts, pencil"
  Style-->>Player: "lever swings, frost melts, wire lights"
```

## The engine

**The model.** A `Circuit` is switches plus links. A link goes from a switch to a lamp, on the `main` layer (every
press) or the `echo` layer (a press of the switch pressed just before, used instead of main when it exists). Shown
links are drawn from the start (Light Boards); hidden ones appear when a press proves them. Ghost switches have
lamps but no lever, and don't count for the goal: every non-ghost lamp lit.

**The solver.** Without echo the order of presses doesn't matter and two presses of one switch cancel, so the
fewest presses is a GF(2) system: one equation per panel lamp, one unknown per switch. `solveFlips` eliminates,
finds the "quiet patterns" (press sets that change nothing), and searches every combination of up to 16 of them
for the smallest solution (otherwise a greedy improvement, marked `exact: false`; no shipped board needs it). With
echo, `solve` searches breadth-first over (lamps lit, last switch), at most 2^20 × 21 states.

**Generators.** `classicCircuit(seed)` draws main and echo partners from `createRng("flipwire/classic/<seed>")`,
redrawing on the same stream until par is inside `CLASSIC_TUNING` and the main wiring alone can solve it. The Daily
is `classicCircuit("daily-<day>")`. Light Boards are scrambled from all lit by a few seeded presses, so they are
always solvable; the solver then sets the par.

**Hidden Circuits.** `campaign.ts` parses each board's wire lists into a `Circuit` (switches placed for a row, a
ring or a grid; ghosts off the panel; visible neighbours as shown links) and works out its par. Progress keeps, per
board, the best, the medal and the notebook: `proven` wire keys (`"main:3>7"`) and pencil marks.
`BoardScreen` reads them at the start, passes the proven wires to the scene as `known` (drawn from the start,
already revealed; a ghost they lead to is already caught), and saves both back as they change
(`saveCircuitNotes`). Chapters open in order (`chapterOpen` in `awards.ts`); ADR 0024 records the two small scene
additions this needed.

**The 1970s program.** `original.ts` keeps the routine's exact control flow (including the self-wired loop and the
memory that survives resets) and both formulas in double precision on a Q rounded to single precision.

## AI

`bot.ts` is a sensible player, not an optimal one. It learns a switch's main wiring from its first press; it
finishes by elimination over the switches it knows when it can do so in three presses or fewer, or once it knows
them all; otherwise it presses an untried switch, preferring one whose lamp is dark. It never uses the echo. The
checks use it to keep the twelve-press standard fair (about 73% of boards); the menu uses it as a silent demo.

## Drawing

Everything is SVG, drawn by React from the scene and the scene clock (`useClock` runs only while the style says
something moves). ADR 0021 explains the choice; ADR 0022 the solver; ADR 0023 the style interface.

| What | Where |
|---|---|
| Colours for day and night | `styles/brass/palette.ts` (`DAY`, `NIGHT`) |
| Gradients and filters (brass, walnut grain, frost, glow, bloom) | `styles/brass/Defs.tsx` |
| Where things sit: the switchboard row, the field of keys | `styles/brass/layout.ts` (`geometryFor`) |
| Lamps, levers, screws, plates, counters | `styles/brass/Parts.tsx` |
| Glass, frost, melting, wires, sparks, pencil | `styles/brass/Glass.tsx` |
| Cabinet, header, stations, the ghost, the solve | `styles/brass/BrassBoard.tsx` |
| The room behind the panel | `styles/brass/Backdrop.tsx` and `.module.css` |

The signature moments are timed in `BrassBoard.tsx` and `Glass.tsx`: a wire reveal takes `REVEAL_MS` (1.1 s: the
frost melts along the path while the copper lights end to end with a spark at its head); a ghost flickers for 1 s,
then its plate is engraved over 0.9 s; a solve flares each lamp 85 ms apart, then thaws the remaining frost and
glows the whole diagram. With reduced motion, each of these is a simple fade.

### The other three styles

Neon Tubes, Paper Lanterns and Glow Sea share `styles/common/`: `stage.ts` places every switch in the 1600 × 900
drawing (sized by its nearest neighbour), curves wires between switch edges (rows arc over the top for main wires
and under for echo), and turns the clock into lamp levels, reveals, ghost catches and the solve wave (`solveWave`:
each switch flares in left-to-right order, then the whole board); `usePointer.ts` turns clicks and drags into
presses and pencil lines for any style.

| Style | Board | Backdrop | Signature |
|---|---|---|---|
| Neon Tubes | `neon/NeonBoard.tsx`: each label bent from tube; glow as stacked strokes, not filters; the ghost a cracked tube | `neon/Backdrop.tsx`: SVG running-bond brick, a pavement by day, a wet floor by night | Tubes buzz on with a flicker; by night the floor holds a squashed reflection; on a solve every tube flares |
| Paper Lanterns | `lanterns/LanternBoard.tsx`: lanterns on strings from a bamboo pole; red threads (gold for echo) sag from lantern to lantern | `lanterns/Backdrop.tsx`: sky, trees, branches, lawn; stars and pools of lantern light by night | The ghost's leaves part when caught; on a solve the lanterns rise and sway together |
| Glow Sea | `sea/SeaBoard.tsx`: jellyfish with scalloped bells; trails of light waver like tentacles (violet for echo); the ghost an anglerfish shadow | `sea/Backdrop.tsx`: reef, sun shafts and caustics by day; the deep with drifting plankton by night | Bob, pulse and sway are CSS animations; on a solve a wave of light runs through the creatures and a shoal swirls round them |

Every style puts `data-switch` and `data-lit` on each switch's group, which the cross-style test and the
end-to-end tests read. Each style supplies its own `Backdrop` for the full stage behind the board. ADR 0025
records both additions.

## Adding a style

1. Make `components/flipwire/styles/<id>/` and export a React component taking `StyleProps` (`styles/style.ts`):
   the `BoardScene`, the clock, `dark`, `reducedMotion`, `inert`, and the `onPress` and `onMark` callbacks.
2. Draw every board shape (`circuit.shape`: row, ring, grid, hex, free; positions are in `switch.x/y`), hidden,
   pencilled and proven wires (`scene.proven`, `scene.pencil`, `scene.drafting`), wiring in plain sight
   (`wire.shown`, drawn quieter than a discovery), echo wires
   (`layer === "echo"`), ghosts (`scene.ghostsFound`), the cursor and suggestions, and the solve
   (`scene.solvedAt`).
3. Export an `animating(scene, time, dark, reducedMotion)` that says when the clock may stop.
4. Mark each switch's group with `data-switch` (its label) and `data-lit` ("1" or "0"), and give the entry a
   `Backdrop` for the full stage.
5. Add an entry to `STYLES` in `styles/index.ts` and its id to `StyleId` and to `Settings.style`; the cross-style
   test then covers it.

The 1970s terminal is not a style and never changes.

## Sound

`components/flipwire/sound.ts` makes every sound with WebAudio into the kit's effects bus: `lever` (a clack),
`relay` (a tick per extra lamp, higher for echo), `reveal` (a glass shimmer), `ghost` (a cold rising whistle),
`solve` (a rolled major chord) and `hum` (a filament hum that grows with the lit lamps).

## Tests

| Command | What |
|---|---|
| `npm run check:flipwire` | `scripts/check-flipwire.ts`: solver against brute force, every Light Board, 1,500 Classic boards, 365 Dailies, the 1970s formulas against GW-BASIC, the simulations |
| `npx playwright test -c playwright.flipwire.config.ts` | Every mode by mouse and by keys, pencil marks, undo, every way out (port 3218) |
| `npm run shots` | The game's screens, light and dark, into `docs/media/shots/` |
