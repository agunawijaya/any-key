# Mugwump & Co.: how the rebuild works

A pure engine in `lib/mugwump-co/` decides everything a hunt can say: where creatures hide, what each tool tells
you, who is found. Two layers sit on top of it. The **creature layer** (in the engine) is one module per creature
behind a `Creature` interface. The **world layer** (in `components/mugwump-co/worlds/`) is one folder per look
behind a `World` interface: it draws the map, the tools' effects and the finds from a `Scene` made only of what the
player has been told. The hunt screen joins the two, and the kit's shell does the rest.

## Module map

| File | What it owns |
|---|---|
| `lib/mugwump-co/grid.ts` | Cells, distances (rounded to one decimal), compass directions, neighbours |
| `lib/mugwump-co/creature.ts` | The `Creature` interface, `Probe` (a cell and, for tools that need one, a reach), `Seen` |
| `lib/mugwump-co/creatures/` | `mugwump.ts`, `hurkle.ts`, and `index.ts`, the registry |
| `lib/mugwump-co/hunt.ts` | A hunt as pure data: `createHunt`, `applyTool`, `findings` |
| `lib/mugwump-co/shy.ts` | The shy variant's move rule |
| `lib/mugwump-co/solver.ts` | Candidate cells per creature, from the clues alone; `bestProbe` |
| `lib/mugwump-co/bots.ts` | The careful and the naive bots, `playOut` |
| `lib/mugwump-co/original.ts` | The 1970s rules as creatures, for the checks |
| `lib/mugwump-co/sizes.ts` | The three grids |
| `lib/mugwump-co/journal.ts` | The journal's entries and how far a sketch is drawn |
| `lib/mugwump-co/progress.ts`, `awards.ts`, `manifest.ts` | Saved data, records and keycaps, the manifest |
| `components/mugwump-co/MugwumpCo.tsx` | The shell, the screens, the one canvas |
| `components/mugwump-co/HuntScreen.tsx` | One hunt: the clock, input, finds, the journal page, results |
| `components/mugwump-co/scene.ts` | From a hunt to a `Scene`: probe marks, candidates, finds, the margin's words |
| `components/mugwump-co/useWorldCanvas.ts` | The canvas, the world view and the animation loop |
| `components/mugwump-co/demo.ts` | A hunt that plays itself: the menus' backdrop and `demo(seed)` |
| `components/mugwump-co/typing.ts` | Typing a square by its two numbers |
| `components/mugwump-co/Menu.tsx`, `CreaturePick.tsx`, `Journal.tsx`, `Records.tsx`, `GameSettings.tsx` | The other screens |
| `components/mugwump-co/CreatureSketch.tsx` | A creature in ink and wash, for cards, results and the journal |
| `components/mugwump-co/sound.ts` | Every sound |
| `components/mugwump-co/worlds/world.ts` | The `World` interface and the `Scene` |
| `components/mugwump-co/worlds/index.ts` | The worlds, in Settings order |
| `components/mugwump-co/worlds/fieldGuide/` | The Naturalist's Field Guide (below) |
| `components/mugwump-co/lab/`, `app/mugwump-co/lab/` | The hero frames, painted live (not indexed) |

```mermaid
flowchart TD
  Page["app/mugwump-co/page.tsx"] --> Game["MugwumpCo.tsx (GameShell)"]
  Game --> Hunt["HuntScreen.tsx"]
  Game --> Screens["Menu, CreaturePick, Journal, Records, GameSettings"]
  Hunt --> Engine["lib/mugwump-co/hunt.ts"]
  Engine --> Creatures["creatures/ (Creature interface)"]
  Hunt --> Scene["scene.ts"]
  Scene --> Solver["solver.ts"]
  Hunt --> Canvas["useWorldCanvas.ts"]
  Canvas --> World["worlds/ (World interface)"]
  World --> Field["fieldGuide/"]
  Hunt --> Progress["progress.ts, awards.ts"]
  Progress --> Kit["lib/kit (store, Keyring, stats)"]
```

## State machines

```mermaid
stateDiagram-v2
  [*] --> Menu
  Menu --> Pick: "Go hunting"
  Menu --> Journal: "J or Field Journal"
  Menu --> Records
  Menu --> Settings
  Pick --> Hunting: "a creature"
  Hunting --> Hunting: "a try (the clue shows at once)"
  Hunting --> Sketch: "a find"
  Sketch --> Hunting: "drawn, or Space"
  Hunting --> Results: "all found, or out of tries"
  Sketch --> Results: "the last one found"
  Hunting --> Journal: "J (the clock stops)"
  Journal --> Hunting: "Esc"
  Results --> Hunting: "R hunts again"
  Results --> Menu: "Esc"
```

A try that comes while the last effect is still playing, or while a find waits for its journal page, skips ahead
instead of using the tool: that is the "second press" of the prompt.

## The engine

- `createHunt({ creature, size, shy, seed })` hides with `createRng("<seed>/hide")`, so a seed always hides the same
  way.
- `applyTool(hunt, probe)` returns a new hunt: for every individual, `found`, a `clue`, or `gone` (found before). The
  hunt is won when all are found and lost when the tries run out. Nothing else changes a hunt.
- The **shy rule** (`shy.ts`): after every third try, each creature still hiding gets one chance in two to move to
  one of its eight neighbours, seeded by the hunt, the try and the individual. The reading is marked `rustle`, and
  the player is told it might have happened.
- The **solver** (`solver.ts`) keeps, for each individual, the cells consistent with every clue it gave (and widens
  them by a cell after each rustle). It never looks at the hiding places, so the assist cannot cheat.

### How to add a creature

1. Write `lib/mugwump-co/creatures/<name>.ts` exporting a `Creature<Clue>`: `count`, `tries`, `hide`, `clue`,
   `finds`, `describe`, `sameClue` and `probes`. A tool with a reach (the lantern's radius) uses `Probe.reach`; a clue
   that compares with the last try (warmer or colder) uses the `previous` argument of `clue`.
2. Add it to `CREATURES` in `creatures/index.ts`.
3. Add its journal entry to `JOURNAL` in `lib/mugwump-co/journal.ts` and its hunt words to `COPY` in
   `components/mugwump-co/scene.ts`.
4. Give every ready world its art (for the Field Guide, `worlds/fieldGuide/art.ts`) and, if its tool is new, an
   effect (below).
5. Run `npm run check:mugwump-co`: the solver test runs every creature in the registry.

## Drawing

### The world interface

`worlds/world.ts` defines `World` (`id`, `name`, `blurb`, `ambience`, `create`) and `WorldView`:

| Member | What it does |
|---|---|
| `resize(width, height, dpr, size, coordinates)` | Lays out the page for a grid |
| `setNight(night)` | Switches between the light and the dark appearance |
| `cellAt(x, y)` | The square under a point, for the mouse |
| `paint(scene)` | Draws one frame |
| `settleTime(tool)`, `sketchTime` | How long a tool's effect and a find's journal page last |

A `Scene` holds the creature and its tool, the grid size, the clock, every probe with its clues and the time it was
made, the solver's candidates before and after the latest probe, whether the assist may show them, the finds, the
reveal after a lost hunt, the cursor and the hover, the margin's words and the find being sketched. Hidden cells
never reach a world except as finds or the reveal.

### How to add a world

1. Make `components/mugwump-co/worlds/<name>/` with a `World` export whose `create(ctx)` returns a `WorldView`.
2. Draw an effect for each tool (`pebble`, `vane`, and later `lantern`), each creature, the finds, the cursor, the
   margin and the find moment. Both appearances, and a reduced-motion form of every movement.
3. Replace its placeholder in `WORLDS` (`worlds/index.ts`) and give it an ambience in `sound.ts`.

### The Naturalist's Field Guide

| File | What it draws |
|---|---|
| `palette.ts` | The morning and night palettes: paper, ink, washes, the four ring colours, fireflies |
| `noise.ts`, `ink.ts` | Seeded noise; `inkLine` (a wobbling, swelling ribbon), `wash` (layered watercolour with pigment at the rim), `glow`, reusable scratch layers |
| `paper.ts`, `marsh.ts` | The page: paper grain, foxing, the pond, stream, stones, tree, reeds, the grid and the compass rose. Painted once into a backdrop, in scenery units of a 10 by 10 page, so a bigger grid draws finer squares over the same marsh |
| `FieldPage.ts`, `layout.ts` | The backdrop cache and the page layout (map on the left, margin on the right) |
| `pebble.ts` | The pebble's flight, splash, the rings that slow as they spread, their labels, the fireflies |
| `vane.ts` | The weathervane's drop, spin and wobble, the creak, the fade and the dashed outline |
| `effects.ts` | The drawing primitives behind those two |
| `creatures.ts`, `art.ts` | The mugwump and the hurkle in ink and wash; how each shows itself when found |
| `margin.ts`, `notes.ts` | The field notes: the pouch, the distance table, the readings and thumbnail, the aside, the quarry, the keys |
| `findMoment.ts`, `journal.ts` | The journal spread over the map, the pen, the sketch and the colour blooming in |
| `FieldGuideView.ts` | The `WorldView`: backdrop, a cached layer of settled tries, the live effect, finds, cursor, margin |

Fonts are Caveat (the hand), IM Fell English and IM Fell English SC (the printed plate), self-hosted through
`next/font` (`components/mugwump-co/fonts.ts`). The screens' colours are CSS tokens in `MugwumpCo.module.css`, set
for both appearances.

## Sound

`components/mugwump-co/sound.ts` synthesises everything with WebAudio through the kit's effects bus, so the master
mute and volume apply: the marsh bed (air and water, frogs and birds by day, crickets by night), the pebble's whoosh
and plop, the vane's creak, the pencil scratch of a journal page, each creature's chirp, a rustle and a page turn.

## Kit integration

- **Manifest:** `lib/mugwump-co/manifest.ts`, with ten achievements.
- **Shell:** `usePlayScreen` reports the hunt; pause items are "Start a new hunt" and "Field Journal"; results use
  the kit's `Results` card.
- **Progress:** `anykey.mugwump-co.save`, version 1: settings, a record per creature, grid and variant, finds per
  creature, tool uses and shared holes. `createProgress` counts a finished hunt as a play.
- **Achievements:** `awards.ts` adds ids after every try (`recordUse`) and at the end of a hunt (`recordHunt`).

## Tests

| What | Where | Proves |
|---|---|---|
| Clues, solver, shy rule, balance | `scripts/check-mugwump-co.ts` (`npm run check:mugwump-co`) | Every cell pair's distance and direction; the solver never loses a creature; shy moves are legal; the Hurkle five-try claim; bots against every grid and the 1970s rules |
| End to end | `tests/e2e/mugwump-co.spec.ts` (`playwright.mugwump-co.config.ts`, port 3216) | Both hunts by mouse and keyboard alone, won by reading the screen-reader status; the journal; settings after a reload; records; every way out |

## Known limits

- Only the Field Guide world exists; Dusk Pond and Glow Forest are listed as coming.
- The careful bot is greedy (fewest cells left on average), not a proven optimum; the Hurkle claim is proven
  separately by an exact count.
- The demo hunt is always a Mugwump hunt.
