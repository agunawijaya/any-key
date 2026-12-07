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
| `components/mugwump-co/worlds/index.ts` | The worlds, in Settings order: the Field Guide, the Dusk Pond, the Glow Forest |
| `components/mugwump-co/worlds/fieldGuide/` | The Naturalist's Field Guide (below) |
| `components/mugwump-co/worlds/duskPond/` | The Dusk Pond (below) |
| `components/mugwump-co/worlds/glowForest/` | The Glow Forest (below) |
| `components/mugwump-co/worlds/panel/` | The notes card the newer worlds hang beside the map, and its found entry |
| `components/mugwump-co/worlds/shared/` | What the worlds share: the tools' timings (`motion.ts`), number tags and AA lettering (`tag.ts`), cached creature pictures (`sprite.ts`), softening without filters (`soft.ts`) |
| `components/mugwump-co/lab/`, `app/mugwump-co/lab/` | The hero frames, painted live (not indexed); `?world=dusk-pond\|glow-forest&shot=` plays staged hunts through a newer world's view (`worldShots.ts`) |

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

`worlds/world.ts` defines `World` (`id`, `name`, `blurb`, `place`, `ambience`, `create`) and `WorldView`. `place` is
the world's word for where a hunt happens (marsh, pond, forest); `scene.ts` puts it into the titles that name a
place ("Four in the pond") and nowhere else.

| Member | What it does |
|---|---|
| `resize(width, height, dpr, size, coordinates)` | Lays out the page for a grid |
| `setNight(night)` | Switches between the light and the dark appearance |
| `cellAt(x, y)` | The square under a point, for the mouse |
| `centreOf(cell)` | A square's centre and side, for dragging the lantern's ring |
| `reachFrom?(cell, x, y)` | Optional: how many squares from a square's centre a point lies, measured on the ground. A world seen at a slant gives it so a dragged ring reaches as far in every direction; flat worlds leave it out |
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

1. Make `components/mugwump-co/worlds/<name>/` with a `World` export (with its `place`) whose `create(ctx)`
   returns a `WorldView`. Give it `reachFrom` if its squares aren't squares on the screen.
2. Draw an effect for each tool (`pebble`, `vane`, `lantern`, `thermometer`, `steps`), each creature, the finds,
   the cursor, a lantern being placed, the notes (hunts and safaris) and the find moment. Take the tools' timings
   from `shared/motion.ts`, so each tool takes as long as in the other worlds. Both appearances, and a
   reduced-motion form of every movement. The notes can be the shared card: describe it with a `PanelTheme` and
   call `drawNotes` (`worlds/panel/notes.ts`).
3. Add it to `WORLDS` (`worlds/index.ts`), give it a bed in `sound.ts` (`BEDS`), a few staged frames in
   `lab/worldShots.ts` and screens in `tests/shots/shots.spec.ts`.
4. Keep the scenery cheap to paint without a graphics card: no canvas blur filters, soft parts on a `softSheet`
   laid with `laySoft`, glows as double strokes or cached pictures. Run `npm run test`: the worlds test plays the
   same hunt and safari for every place.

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

### The notes card (Dusk Pond and Glow Forest)

The newer worlds hang their notes on a frosted card instead of writing in a margin. `worlds/panel/notes.ts` sets the
same information as the Field Guide's margin (the pouch, the distance table, readings, the warmth chart, the ground
left, the aside, the quarry, a safari's knapsack and log) at the same heights, so the three worlds read alike. A
world describes its card with a `PanelTheme` (`panel/theme.ts`): its fonts, ink, the card's colour, its tool icons,
creature portraits and pouch tokens, and the tools' settle times. Any coloured word is passed through `readable`, so
it reads at AA on the card. While a find is admired (`scene.sketch`), the card fades its notes out and shows the
creature's journal entry instead: name, made-up Latin, a large portrait, the caption, the note, one habit and a
row of small portraits for "2 of 4 found".

### The Dusk Pond

A wide pond at golden hour (or by moonlight), seen from a little above its south bank. The hunting ground lies on
the water as a trapezoid: rows crowd together as they go away, like a photograph, but gently.

| File | What it draws |
|---|---|
| `camera.ts` | The slant: ground points (scenery units, 0 to 10 each way) to the screen and back, square outlines, circles on the water, `cellUnder`. The 10 by 10 grid is seen at a real slant; the 15 and 20 grids flatter (`TILTS`), so the far squares stay at least 70% of the near ones and 28 px across at 1280 by 720 |
| `palette.ts` | Golden hour and moonlight |
| `sky.ts` | The sky, long clouds lit from below, the sun's rays or the stars, the sun or moon, two hazy hills and a treeline with lit tops |
| `water.ts` | The water: the sky mirrored, the treeline's reflection broken by waves, brush strokes, the orb's path as glints, and a mask of the path (its own small sheet) so ripples can take their gold from it; `twinkle` makes some glints flare every frame |
| `props.ts` | Lily pads (`footingAt` says where a foot finds a pad or the shallows), reeds and bulrushes, the jetty off the left of the ground, the near bank, the grid and its numbers (outlined), haze and vignette. Every shadow and reflection is drawn on one soft sheet first |
| `pebble.ts` | The pebble: flight from the card's pouch, a crown of lit droplets, a train of ripples whose crests turn to gold where they cross the orb's path, one coloured ring per mugwump with its number on a tag (tags keep clear of each other), cork floats for old throws |
| `vane.ts` | The weathervane: a jetty-style post driven into the square, a copper arrow over a fixed compass, a dashed wake with a head; in a hunt the ruled-out water in shade and the ground left outlined |
| `lantern.ts` | The lantern on its own lily pad, a ring of warm light on the water (shade on the ruled-out side, a faint glow on the other; on "on", the squares the ring passes through glitter), and the plan with its knob and "ring 3" tag |
| `thermometer.ts` | The wading stick with its scale and red, the wake from the last stop, the line of equal warmth, warm glow on the muffle's side and cool shade on the other, the word tag, camp on a raft |
| `steps.ts` | The stamp's splash, the diamond's dashed sides, wet prints where there is footing and small step ripples on open water, the count tag |
| `creatures.ts` | The Field Guide's creature drawings painted as soft colour with gold (or silver) rim light, cached as pictures with their reflections; `drawAtWaterline` sets a creature in the water, wading if it isn't a peeker |
| `wildlife.ts` | Dragonflies (fireflies by night) wandering, and hovering over the squares the assist points at |
| `marks.ts` | Tags, shade over the water, the ground-left outline, dashed lines along the water |
| `icons.ts` | The tools for the card |
| `DuskPondView.ts` | The `WorldView`: the painted scene (repainted only when the size, grid, appearance or fonts change), a cached layer of settled readings and a layer of their numbers, the live effect, the finds (a burst of gold rings, droplets and a pool of light while the entry shows), the cursor and the card |

### The Glow Forest

A forest floor seen from above: misty dawn, or a night where everything glows.

| File | What it draws |
|---|---|
| `palette.ts` | Dawn and night |
| `floor.ts` | The floor, painted once: earth, moss (and its glow by night), leaf litter (thinned on the hunting ground), roots with glowing veins, stumps, fallen logs with shelf fungi, ferns, stones, mushroom clusters, shafts of dawn light and dappled pools, mist, a soft out-of-focus edge round the ground, the grid and its numbers. Shadows go on one soft sheet first |
| `lights.ts` | What moves every frame: fireflies and motes (cached pictures), mushrooms breathing light, the moss glowing on every square searched, slow mist; `dot` is a cached soft light used for the hundreds of small lights |
| `pulse.ts` | The pebble as a seed of light: its flight, a pulse running out through the moss with specks catching it, one glowing ring per mugwump with its tag |
| `pod.ts` | The weathervane as a glowing seed pod with one wing, whirling and settling; a trail of light with a chevron; shade over the ruled-out ground in a hunt |
| `swarm.ts` | The lantern as a swarm of fireflies gathering in a knot and streaming out into a ring; shade over the ruled-out side and a lift of light over the other; resting swarms; the plan |
| `fungus.ts` | The thermometer as a toadstool that glows warmer and brighter, or cooler and dimmer; a trail of lights from the last stop; the line of equal warmth; camp as a small tent |
| `roots.ts` | The footsteps: a flash and rings, roots of light along the diamond's sides, a lit knot on every square of the count |
| `wave.ts` | The find: the creature kindles, and a wave of light runs out through the forest; when everything is found it lifts all the shade behind it |
| `shade.ts` | Shade and lift over parts of the floor, glowing dashed lines and chevrons, the ground-left frame, tags |
| `creatures.ts` | The creatures in soft colour by day, outlined in their own light by night, lit from within when found |
| `icons.ts` | The tools for the card |
| `GlowForestView.ts` | The `WorldView`: the painted floor, drifting mist, searched moss and mushrooms, two cached settled layers (shade, which the find's wave can lift, and marks) and a layer of numbers, the live effect, the wave, the finds, the cursor and the card |

Fonts are Caveat (the hand), IM Fell English and IM Fell English SC (the printed plate) for the Field Guide,
Fraunces (the pond's titles), Tilt Neon (the forest's titles) and Quicksand (both newer worlds' lettering), all
self-hosted through `next/font` (`components/mugwump-co/fonts.ts`); the 1970s terminals use Courier Prime (the teletype) and VT323 (the
screens). The screens' colours are CSS tokens in `MugwumpCo.module.css`, set for both appearances.

## Sound

`components/mugwump-co/sound.ts` synthesises everything with WebAudio through the kit's effects bus, so the master
mute and volume apply: a bed for each world (`BEDS`, chosen by the world's `ambience`: the marsh's air and water
with frogs and birds by day and crickets by night; the pond's lapping water with a far bird and a dragonfly's whirr,
frogs and an owl by night; the forest's wind in the leaves with birdsong and dripping dew, a low hum and soft glassy
chimes by night), the pebble's whoosh
and plop, the vane's creak, the lantern's hiss as it catches, the thermometer's glass tap and ticks, the boot's thud
and the thumps coming back, the pencil scratch of a journal page, each creature's call (`chirpOf`), a rustle, a page
turn and a terminal's key click. `toolSound(tool)` picks a tool's sound.

## Kit integration

- **Manifest:** `lib/mugwump-co/manifest.ts`, with eighteen achievements and a daily epoch of 7 December 2026.
- **Shell:** `usePlayScreen` reports the hunt, the safari or the terminal; pause items are "Start a new hunt" (or
  safari), "Field Journal" and "Game settings" (the game's settings over the map, so the world can change mid-hunt;
  Back or Esc returns to the hunt), or "Load the program again" on a terminal; results use the kit's `Results`
  card. `<main data-world>` says which world is drawing, for the tests.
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
| The worlds | `tests/unit/mugwump-co-worlds.test.ts` (`npm run test`) | On the Dusk Pond every square is at least 28 px across at 1280 by 720, the far squares of the 15 and 20 grids at least 70% of the near ones, and a point anywhere inside a square (pond and forest, four screen sizes) lands on that square; a seeded hunt and a seeded Mixed Safari give every place the same clues, candidates, finds and medal, only the title differing |
| End to end | `tests/e2e/mugwump-co.spec.ts` (`playwright.mugwump-co.config.ts`, port 3216) | Every hunt by mouse or keyboard alone, won by reading the screen-reader status; a safari's tools and budget; the Daily Hunt won by any-tool finds, kept and shared; the 1970s Snark and Mugwump terminals; the journal; settings after a reload; records; every way out; the world changed twice mid-hunt from the pause menu's Game settings with the hunt going on; the same Daily Hunt played in all three worlds with identical words and result; clicks on the slanted pond landing on the square under the pointer |
| Screens | `tests/shots/shots.spec.ts` (`npm run shots`) | The menu, the pick, every tool's effect, results, safari, daily, the 1970s terminals and the journal; the pond's ripples, lantern and safari and the forest's pulse, lantern and safari; light and dark, 1280 and 1920 |

## Known limits

- The Hall's card always shows the Field Guide; the newer worlds appear once chosen in the game.
- On the 20 by 20 grid the Dusk Pond is seen nearly from above, so little of its sky shows.
- The safari's tool tray (in the page, not the canvas) keeps the Field Guide's tool icons in every world.
- The careful bots are greedy, not proven optimal; the Hurkle and Rootle claims are proven separately.
- The demo hunt is always a Mugwump hunt.
- On a safari, `Tab` on the map picks tools, so keyboard users leave the map with `Esc` and the pause menu.
- Where the 1977 snark hid is unverified; the 1970s Snark hides somewhere new each game.
