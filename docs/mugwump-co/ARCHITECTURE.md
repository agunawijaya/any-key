# Mugwump & Co.: how the rebuild works

A pure engine in `lib/mugwump-co/` decides everything a hunt can say: where creatures hide, what each tool tells
you, who is found. Two layers sit on top of it. The **creature layer** (in the engine) is one module per creature
behind a `Creature` interface. The **world layer** (in `components/mugwump-co/worlds/`) is one folder per look
behind a `World` interface: it draws the map, the tools' effects and the finds from a `Scene` made only of what the
player has been told. The hunt and safari screens join the two, and the kit's shell does the rest. Beside them sit
the 1970s terminals, which play the three original programs as pure state machines.

## Module map

| File | What it owns |
|---|---|
| `lib/mugwump-co/grid.ts` | Cells, distances (rounded to one decimal), compass directions, neighbours |
| `lib/mugwump-co/creature.ts` | The `Creature` interface, `Probe` (a cell and, for the lantern, a reach), `Seen` |
| `lib/mugwump-co/creatures/` | `mugwump.ts`, `hurkle.ts`, `snark.ts` (lantern answers, `maxRadius`), `muffle.ts` (warmth, camp), `rootle.ts` (steps), and `index.ts`, the registry |
| `lib/mugwump-co/hunt.ts` | A hunt as pure data: `createHunt`, `applyTool`, `findings` |
| `lib/mugwump-co/safari.ts` | Mixed Safari: levels, `createSafari` (deals only winnable layouts), `applyAction`, `safariCandidates`, the careful safari bot, medals |
| `lib/mugwump-co/daily.ts` | The Daily Hunt's layout for a date, and its share text |
| `lib/mugwump-co/terminal.ts`, `msbasic.ts` | The 1970s terminals (Mugwump, Hurkle, Snark) and the bits of Microsoft BASIC they need |
| `lib/mugwump-co/shy.ts` | The shy variant's move rule |
| `lib/mugwump-co/solver.ts` | Candidate cells per creature, from the clues alone; `bestProbe` |
| `lib/mugwump-co/bots.ts` | The careful and the naive bots, `playOut`, and the hopeful safari player |
| `lib/mugwump-co/original.ts` | The 1970s rules as creatures, for the checks |
| `lib/mugwump-co/sizes.ts` | The three grids |
| `lib/mugwump-co/journal.ts` | The journal's entries and how far a sketch is drawn |
| `lib/mugwump-co/progress.ts`, `awards.ts`, `manifest.ts` | Saved data, records and keycaps, the manifest |
| `components/mugwump-co/MugwumpCo.tsx` | The shell, the screens, the one canvas |
| `components/mugwump-co/HuntScreen.tsx` | One hunt: tries, finds, the journal page, results (with a medal for the snark) |
| `components/mugwump-co/SafariScreen.tsx` | A Mixed Safari or the Daily Hunt: the knapsack, the shared budget, results and sharing |
| `components/mugwump-co/useFieldPlay.ts` | What both share on the map: the scene clock, the painter, the queue of journal pages, the second press, the end |
| `components/mugwump-co/useMapInput.ts` | Clicks, drags, arrows and typed squares into uses of a tool; the lantern's ring |
| `components/mugwump-co/Seventies.tsx` | The 1970s mode: the three terminals and their screens |
| `components/mugwump-co/scene.ts` | From a hunt or a safari to a `Scene`: probe marks, candidates, finds, the margin's words |
| `components/mugwump-co/useWorldCanvas.ts` | The canvas, the world view and the animation loop |
| `components/mugwump-co/demo.ts` | A hunt that plays itself: the menus' backdrop and `demo(seed)` |
| `components/mugwump-co/typing.ts` | Typing a square by its two numbers |
| `components/mugwump-co/Menu.tsx`, `CreaturePick.tsx`, `SafariPick.tsx`, `Journal.tsx`, `Records.tsx`, `GameSettings.tsx` | The other screens |
| `components/mugwump-co/CreatureSketch.tsx`, `ToolIcon.tsx`, `MedalNote.tsx` | A creature or a tool in ink and wash; the medal on a results card |
| `components/mugwump-co/sound.ts` | Every sound |
| `components/mugwump-co/worlds/world.ts` | The `World` interface and the `Scene` |
| `components/mugwump-co/worlds/index.ts` | The worlds, in Settings order |
| `components/mugwump-co/worlds/fieldGuide/` | The Naturalist's Field Guide (below) |
| `components/mugwump-co/lab/`, `app/mugwump-co/lab/` | The hero frames, painted live (not indexed) |

```mermaid
flowchart TD
  Page["app/mugwump-co/page.tsx"] --> Game["MugwumpCo.tsx (GameShell)"]
  Game --> Hunt["HuntScreen.tsx"]
  Game --> Safari["SafariScreen.tsx (Mixed Safari, Daily Hunt)"]
  Game --> Seventies["Seventies.tsx (1970s terminals)"]
  Game --> Screens["Menu, CreaturePick, SafariPick, Journal, Records, GameSettings"]
  Hunt --> Play["useFieldPlay, useMapInput"]
  Safari --> Play
  Hunt --> Engine["lib/mugwump-co/hunt.ts"]
  Safari --> SafariEngine["lib/mugwump-co/safari.ts, daily.ts"]
  Engine --> Creatures["creatures/ (Creature interface)"]
  SafariEngine --> Creatures
  Seventies --> Terminal["lib/mugwump-co/terminal.ts, msbasic.ts"]
  Play --> Scene["scene.ts"]
  Scene --> Solver["solver.ts, safariCandidates"]
  Play --> Canvas["useWorldCanvas.ts"]
  Canvas --> World["worlds/ (World interface)"]
  World --> Field["fieldGuide/"]
  Hunt --> Progress["progress.ts, awards.ts"]
  Safari --> Progress
  Seventies --> Progress
  Progress --> Kit["lib/kit (store, Keyring, stats, dailies)"]
```

## State machines

```mermaid
stateDiagram-v2
  [*] --> Menu
  Menu --> Pick: "Go hunting"
  Menu --> SafariPick: "Mixed Safari"
  Menu --> Safari: "Daily Hunt"
  Menu --> Terminals: "1970s mode"
  Menu --> Journal: "J or Field Journal"
  Menu --> Records
  Menu --> Settings
  Pick --> Hunting: "a creature"
  SafariPick --> Safari: "a level"
  Hunting --> Hunting: "a try (the clue shows at once)"
  Safari --> Safari: "an action, or Tab for the next tool"
  Hunting --> Sketch: "a find"
  Safari --> Sketch: "a find"
  Sketch --> Hunting: "drawn, or Space"
  Hunting --> Results: "all found, or out of tries"
  Safari --> Results: "all found, or out of actions"
  Hunting --> Journal: "J (the clock stops)"
  Journal --> Hunting: "Esc"
  Results --> Hunting: "R hunts again"
  Results --> Menu: "Esc"
  Terminals --> Terminal: "a program"
  Terminal --> Terminal: "a line typed, or a timed question running out"
  Terminal --> Terminals: "Esc, then the pause menu"
```

A try that comes while the last effect is still playing, or while a find waits for its journal page, skips ahead
instead of using the tool: the "second press" of the 06a prompt.

## The engine

- `createHunt({ creature, size, shy, seed })` hides with `createRng("<seed>/hide")`, so a seed always hides the same
  way.
- `applyTool(hunt, probe)` returns a new hunt: for every individual, `found`, a `clue`, or `gone` (found before). The
  hunt is won when all are found and lost when the tries run out (the snark has no limit; `Creature.par` gives its
  medals instead). The muffle's clue compares with the probe before (`previous`), or camp for the first.
- The **shy rule** (`shy.ts`): after every third try, each creature still hiding gets one chance in two to move to
  one of its eight neighbours, seeded by the hunt, the try and the individual. The reading is marked `rustle`.
- The **solver** (`solver.ts`) keeps, for each individual, the cells consistent with every clue it gave (and widens
  them by a cell after each rustle). It never looks at the hiding places, so the assist cannot cheat.

### Mixed Safari

- `createSafari(level, seed)` picks the level's number of kinds (`createRng("<seed>/kinds")`), hides one of each,
  and plays the careful safari bot over the layout. A layout the bot can't win with two actions to spare is set
  aside and `<seed>/1`, `<seed>/2`... are tried in turn, so a seed always deals the same winnable safari.
- `applyAction(safari, { tool, probe })`: for each creature, `found` if the probe is on its square (any tool, any
  ring), its own tool's `clue` if the tool is its, `silent` otherwise, `gone` once found. `previous` for the
  thermometer is the last action's probe, whatever its tool (`lastStop`).
- `safariCandidates` rules out every probed square for every creature, then filters by its own clues.
- `bestAction` weighs every action by the work it would leave: per creature, one try to collect it plus
  `log2(squares left)` halvings at its tool's rate (`HALVINGS_PER_TRY`). Greedy, not optimal.
- Medals: gold at or under par, silver within three more, bronze for all found (`medalFor`).
- The Daily Hunt is `createSafari("wetlands", "daily/<local date>")`, numbered by the kit from the manifest's epoch.

### The 1970s terminals

`bootTerminal(program)` loads a program fresh and returns the lines it prints and what it waits for (a line, or
one key, with an optional timeout); `typeLine(state, typed)` answers; `timeOut(state)` lets a timed question run
out. Mugwump and Hurkle use Microsoft BASIC's generator from its state at load (`FRESH_SEED`), single-precision
arithmetic and its `INPUT` rules (`msbasic.ts`). The Snark terminal hides with `createRng`, since its original's
behaviour could not be verified. Each step also returns events (distances, finds, answers...) for the checks and
the keycaps. Every line printed is ours.

### How to add a creature

1. Write `lib/mugwump-co/creatures/<name>.ts` exporting a `Creature<Clue>`: `count`, `tries` (or `Infinity` with a
   `par`), `hide`, `clue`, `finds`, `describe`, `sameClue` and `probes`. A tool with a reach (the lantern's radius)
   uses `Probe.reach`; a clue that compares with the last try (the thermometer) uses the `previous` argument of
   `clue`.
2. Add it to `CREATURES` in `creatures/index.ts`, and to `SAFARI_KINDS` and `HALVINGS_PER_TRY` in `safari.ts` if it
   may join a safari.
3. Add its journal entry to `JOURNAL` in `lib/mugwump-co/journal.ts` and its hunt words to `COPY` in
   `components/mugwump-co/scene.ts`.
4. Give every ready world its art (for the Field Guide, `worlds/fieldGuide/art.ts`, including its safari ink) and,
   if its tool is new, an effect, a margin and an icon (below).
5. Run `npm run check:mugwump-co`: the solver test runs every creature in the registry.

## Drawing

### The world interface

`worlds/world.ts` defines `World` (`id`, `name`, `blurb`, `ambience`, `create`) and `WorldView`:

| Member | What it does |
|---|---|
| `resize(width, height, dpr, size, coordinates)` | Lays out the page for a grid |
| `setNight(night)` | Switches between the light and the dark appearance |
| `cellAt(x, y)` | The square under a point, for the mouse |
| `centreOf(cell)` | A square's centre and side, for dragging the lantern's ring |
| `paint(scene)` | Draws one frame |
| `settleTime(tool)`, `sketchTime` | How long a tool's effect and a find's journal page last |

A `Scene` holds the creature and its tool (on a safari, `members` gives each individual's kind and `tool` is the
one in hand), the grid size, the clock, every probe with its tool, its clues and the time it was made, the solver's
candidates before and after the latest probe, whether the assist may show them, the finds, the reveal after a lost
hunt, the cursor and the hover, a lantern being placed (`plan`), the margin's words (with `par` and, on a safari,
the knapsack's rows) and the find being sketched. Hidden cells never reach a world except as finds or the reveal.

On a safari a world must not shade or fade ground for one creature, since on a shared map it would seem to speak
for all of them: the Field Guide draws the lantern without its shade, the thermometer without frost and the vane
without its fade there.

### How to add a world

1. Make `components/mugwump-co/worlds/<name>/` with a `World` export whose `create(ctx)` returns a `WorldView`.
2. Draw an effect for each tool (`pebble`, `vane`, `lantern`, `thermometer`, `steps`), each creature, the finds,
   the cursor, a lantern being placed, the margin (hunts and safaris) and the find moment. Both appearances, and a
   reduced-motion form of every movement.
3. Replace its placeholder in `WORLDS` (`worlds/index.ts`) and give it an ambience in `sound.ts`.

### The Naturalist's Field Guide

| File | What it draws |
|---|---|
| `palette.ts` | The morning and night palettes: paper, ink, washes, the four ring colours, fireflies |
| `noise.ts`, `ink.ts` | Seeded noise; `inkLine` (a wobbling, swelling ribbon), `wash` (layered watercolour with pigment at the rim), `glow`, reusable scratch layers |
| `paper.ts`, `marsh.ts` | The page: paper grain, foxing, the pond, stream, stones, tree, reeds, the grid and the compass rose, and `waterOutlines` for effects that treat water differently. Painted once into a backdrop, in scenery units of a 10 by 10 page |
| `FieldPage.ts`, `layout.ts` | The backdrop cache and the page layout (map on the left, margin on the right) |
| `pebble.ts` | The pebble's flight, splash, the rings that slow as they spread, their labels, and the assist's lights for every creature |
| `vane.ts` | The weathervane's drop, spin and wobble, the creak, the fade and the dashed outline |
| `effects.ts` | The drawing primitives behind those two |
| `lantern.ts`, `lanternTool.ts` | The hurricane lantern, the ring blooming open, light and pencilled shade (a hatch that leans its own way per reading), the "on" glitter, moths, the drag knob; the lantern as a try and as a plan |
| `thermometer.ts`, `thermometerTool.ts` | The glass and its red, the line of equal warmth, the warm breath (screened, kept off the water) and the frost feathers, footprints, camp; the thermometer as a try and the warmth chart |
| `footsteps.ts`, `stepsTool.ts` | Boot prints marching out and round a diamond, soil puffs, ripples where a count crosses the pond |
| `tools.ts` | Each tool as a small icon, for the notes and the knapsack |
| `creatures.ts`, `newcomers.ts`, `art.ts` | The mugwump and the hurkle; the snark (and squinting), the muffle and the rootle; how each shows itself when found and its safari ink |
| `margin.ts`, `notes.ts` | The field notes: the pouch, the distance table, readings, the warmth chart, the ground left, a safari's knapsack and action log, the aside, the quarry, the keys |
| `findMoment.ts`, `journal.ts` | The journal spread over the map, the pen, the sketch and the colour blooming in |
| `FieldGuideView.ts` | The `WorldView`: backdrop, a cached layer of settled tries (and camp), the live effect, the lantern plan, finds, cursor, margin |

Fonts are Caveat (the hand), IM Fell English and IM Fell English SC (the printed plate), self-hosted through
`next/font` (`components/mugwump-co/fonts.ts`); the 1970s terminals use Courier Prime (the teletype) and VT323 (the
screens). The screens' colours are CSS tokens in `MugwumpCo.module.css`, set for both appearances.

## Sound

`components/mugwump-co/sound.ts` synthesises everything with WebAudio through the kit's effects bus, so the master
mute and volume apply: the marsh bed (air and water, frogs and birds by day, crickets by night), the pebble's whoosh
and plop, the vane's creak, the lantern's hiss as it catches, the thermometer's glass tap and ticks, the boot's thud
and the thumps coming back, the pencil scratch of a journal page, each creature's call (`chirpOf`), a rustle, a page
turn and a terminal's key click. `toolSound(tool)` picks a tool's sound.

## Kit integration

- **Manifest:** `lib/mugwump-co/manifest.ts`, with eighteen achievements and a daily epoch of 7 December 2026.
- **Shell:** `usePlayScreen` reports the hunt, the safari or the terminal; pause items are "Start a new hunt" (or
  safari) and "Field Journal", or "Load the program again" on a terminal; results use the kit's `Results` card.
- **Progress:** `anykey.mugwump-co.save`, version 1: settings, a record per creature, grid and variant, a record per
  safari level with its medals, the Daily Hunts by date (first result only, with its share text), the 1970s
  terminals with a find, finds per creature, tool uses and shared holes. Fields added after 06a are filled in by
  the store's `normalise`. `createProgress` counts a finished hunt, safari or daily as a play and reports new
  dailies to the Keyring.
- **Achievements:** `awards.ts` adds ids after every use of a tool (`recordUse`), at the end of a hunt
  (`recordHunt`), a safari (`recordSafari`) or a daily (`recordDaily`), and after a find on a terminal
  (`recordSeventies`).
- **Sharing:** `dailyShare` builds the text with the kit's `shareString`; the results card sends it with
  `shareText`.

## Tests

| What | Where | Proves |
|---|---|---|
| Clues, solver, shy rule, balance, safaris, dailies, 1970s | `scripts/check-mugwump-co.ts` (`npm run check:mugwump-co`, about a minute) | Every cell pair's distance, direction, lantern answer and step count; thermometer readings; the solver never loses a creature; shy moves are legal; the Hurkle five-try claim; the careful bot from every hiding cell for the newcomers; every dealt safari and a year of dailies won with two actions to spare; the terminals against PC-BASIC runs (`tests/fixtures/mugwump-co-1970s.json`) |
| End to end | `tests/e2e/mugwump-co.spec.ts` (`playwright.mugwump-co.config.ts`, port 3216) | Every hunt by mouse or keyboard alone, won by reading the screen-reader status; a safari's tools and budget; the Daily Hunt won by any-tool finds, kept and shared; the 1970s Snark and Mugwump terminals; the journal; settings after a reload; records; every way out |
| Screens | `tests/shots/shots.spec.ts` (`npm run shots`) | The menu, the pick, every tool's effect, results, safari, daily, the 1970s terminals and the journal, light and dark, 1280 and 1920 |

## Known limits

- Only the Field Guide world exists; Dusk Pond and Glow Forest are listed as coming.
- The careful bots are greedy, not proven optimal; the Hurkle and Rootle claims are proven separately.
- The demo hunt is always a Mugwump hunt.
- On a safari, `Tab` on the map picks tools, so keyboard users leave the map with `Esc` and the pause menu.
- Where the 1977 snark hid is unverified; the 1970s Snark hides somewhere new each game.
