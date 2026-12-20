# Ten Turns in the Pit: how the rebuild works

Three layers that never reach into each other: **rules** (`lib/ten-turns/`, pure TypeScript, no DOM), **play**
(`components/ten-turns/`: screens, input and the choreography that turns a rules step into a few seconds of
animation) and **styles** (`components/ten-turns/styles/<style>/`: how a moment looks). A rules step produces a new
state and a list of hops; the choreography turns those into beats that move a `Scene`; every animation frame the
scene becomes a `SceneFrame`, and the chosen style draws it.

## Module map

```mermaid
flowchart LR
    subgraph rules["lib/ten-turns (rules, no DOM)"]
        geometry[geometry.ts<br/>cells, directions]
        original[original.ts<br/>the 1970s program]
        classic[classic.ts<br/>fixed rules, fair start]
        tactics[tactics.ts<br/>the engine]
        pits[pits.ts<br/>20 pits as data]
        solver[solver.ts + models.ts<br/>exact, 1970s and Classic]
        tsolver[tacticsSolver.ts<br/>exact, one rabbit]
        policy[tacticsPolicy.ts<br/>tools, one turn ahead]
        daily[daily.ts<br/>+ daily.worker.ts]
        progress[progress.ts<br/>awards.ts, share.ts]
        lifeline[lifeline.ts<br/>Lifeline's engine]
        lpits[lifelinePits.ts<br/>15 pits]
        lsolver[lifelineSolver.ts<br/>lifelinePolicy.ts]
        arena[arena.ts<br/>the Arena's rules]
        aplans[arenaPlans.ts<br/>arenaBot.ts]
    end
    subgraph play["components/ten-turns (play)"]
        root[TenTurns.tsx<br/>screens]
        pitscreen[PitScreen.tsx]
        lscreen[LifelineScreen.tsx<br/>ChapterMap.tsx]
        terminal[Terminal1970s.tsx<br/>desk1970s.ts]
        choreo[play/choreography.ts<br/>play/director.ts]
        lbeats[play/lifelineBeats.ts<br/>play/lifelineScene.ts]
        ascreen[ArenaScreen.tsx]
        ascene[play/arenaScene.ts<br/>arenaLoop.ts, arenaInput.ts]
        canvas[usePitCanvas.ts]
        view[scene/view.ts<br/>scene/camera.ts]
    end
    subgraph styles["components/ten-turns/styles"]
        iface[style.ts<br/>index.ts]
        storybook[storybook/]
    end
    root --> pitscreen & terminal & lscreen & ascreen
    ascreen --> arena & ascene
    aplans --> arena
    ascene --> view
    pitscreen --> tactics & choreo
    lscreen --> lifeline & lbeats
    lbeats --> choreo & view
    lpits --> lifeline
    lsolver --> lifeline
    terminal --> original
    choreo --> view
    root --> canvas --> iface --> storybook
    storybook --> view
    tactics --> classic & geometry
    daily --> tsolver --> tactics
    policy --> tsolver
    pits --> tactics
    solver --> original & classic
```

| Path | What |
|---|---|
| `lib/ten-turns/geometry.ts` | Cells, the eight directions, the pit's cells, king distance |
| `lib/ten-turns/original.ts` | The 1970s program's rules, quirk for quirk, with switches for each quirk |
| `lib/ten-turns/classic.ts` | The fixed rules: the rabbit's step (swinging along the wall), chain odds, the fair start |
| `lib/ten-turns/tactics.ts` | The engine for Classic, Tactics and the Daily: drop, actions, the rabbits' turn, medals |
| `lib/ten-turns/pits.ts` | The five chapters and twenty pits, as data |
| `lib/ten-turns/solver.ts`, `models.ts` | Exact backward induction for the 1970s and Classic rules |
| `lib/ten-turns/classicTable.ts` | Classic's solution, solved once, for the fair start |
| `lib/ten-turns/tacticsSolver.ts` | Exact values for a Tactics pit against one rabbit (positions, hat, dazed) |
| `lib/ten-turns/tacticsPolicy.ts` | The playing policy used by the checks: solver values plus one turn of lookahead with tools |
| `lib/ten-turns/daily.ts`, `daily.worker.ts` | The Daily Pit generator, run in a Web Worker in the browser |
| `lib/ten-turns/progress.ts`, `awards.ts`, `share.ts` | The save, records and keycaps, the share line |
| `lib/ten-turns/lifeline.ts` | Lifeline's engine: the rim, the rabbits' landing patterns and temperaments, the friend, the hat, a whole turn, medals |
| `lib/ten-turns/lifelinePits.ts` | Lifeline's four chapters and fifteen pits, as data |
| `lib/ten-turns/lifelineSolver.ts` | Exact search for the quickest escape, with the hat kept on, without a yank, or by a deadline |
| `lib/ten-turns/lifelinePolicy.ts` | The three stand-in players for the checks: sensible, risk-taker, careless |
| `lib/ten-turns/arena.ts` | The Arena's rules: the kid, the dash, the rabbit's round, floors, the roster, one fixed tick at a time |
| `lib/ten-turns/arenaPlans.ts` | Survival's floor from a seed, Endless's roster, the Daily Arena from the day's number |
| `lib/ten-turns/arenaBot.ts` | The stand-in player for the Arena's checks, with a person's reaction time |
| `lib/ten-turns/manifest.ts` | The Hall card, keycaps, trivia |
| `components/ten-turns/TenTurns.tsx` | The game shell, its screens, the canvas, the menu's attract loop, ambience |
| `components/ten-turns/PitScreen.tsx` | A game in the pit: phases, input, pads, tools, HUD, results |
| `components/ten-turns/LifelineScreen.tsx` | A Lifeline pit: steps by click, key or hidden pad, the tray (hat, rope, the tiles' legend, take back), results |
| `components/ten-turns/ArenaScreen.tsx` | An Arena game: the clock in the painter, the round card, the odds card, the dash and carrot tray, results and share |
| `components/ten-turns/play/arenaScene.ts`, `arenaLoop.ts`, `arenaInput.ts` | The Arena's `SceneFrame` and sounds from the rules' state and events; the fixed-tick clock; keys, pointer and gamepad |
| `components/ten-turns/ChapterMap.tsx`, `campaigns.tsx` | The chapter map for either campaign, and the two campaigns' pits as the map shows them |
| `components/ten-turns/play/lifelineBeats.ts`, `lifelineScene.ts` | Lifeline's beats (step, hops, bonk, crouch, walk, yank, haul, dusk) and its `SceneFrame` from the rules' state |
| `components/ten-turns/lab/`, `app/ten-turns/lab/page.tsx` | The lab: hero frames painted live in any look (`/ten-turns/lab?style=storybook\|arena\|graph-paper\|lab&shot=walk\|stumble\|haul\|two\|long-ear\|arena-target\|arena-near\|pounce\|release\|props\|crunch&t=&night=`) |
| `components/ten-turns/play/` | `choreography.ts` (beats for every moment), `director.ts` (the beat queue), `keys.ts`, `demo.ts` |
| `components/ten-turns/scene/` | `view.ts` (the `SceneFrame` contract), `camera.ts` (the pit's perspective) |
| `components/ten-turns/styles/` | `style.ts` (the interface), `index.ts` (the list), `motion.ts` (reduced motion for the styles), `storybook/` (the Storybook and its themes), `gladiator/` and `lab/` (two themes), `graph/` (the plotter) |
| `components/ten-turns/Terminal1970s.tsx`, `desk1970s.ts` | 1970s mode: the terminal's words, big letters and plotter |
| `components/ten-turns/sound.ts` | Every sound, synthesised |
| `scripts/check-ten-turns.ts` | The regression checks (`npm run check:ten-turns`) |
| `scripts/detokenize-gwbasic.ts` | Our GW-BASIC detokenizer (a kit candidate) |

## State machines

The game's screens (`TenTurns.tsx`):

```mermaid
stateDiagram-v2
    [*] --> Menu
    Menu --> Pit: Play (Classic)
    Menu --> Chapters: Play (Tactics)
    Chapters --> Pit: a pit
    Menu --> Daily: Daily Pit
    Menu --> Arena: Arena Survival, Endless or Daily Arena
    Arena --> Arena: again
    Arena --> Menu: game menu
    Menu --> Terminal: 1970s mode
    Menu --> Records
    Menu --> Settings
    Pit --> Pit: again / next pit
    Pit --> Menu: game menu
    Daily --> Menu
    Terminal --> Menu
    Records --> Menu
    Settings --> Menu
```

A Lifeline pit (`LifelineScreen.tsx`); the tutorial's "take back a step" returns from either state to your move:

```mermaid
stateDiagram-v2
    [*] --> Player
    Player --> Busy: step, or stay put
    Busy --> Player: beats done
    Busy --> Over: hauled out, caught or dusk
    Busy --> Player: take back a step (first pit)
    Over --> [*]
```

A game in the pit (`PitScreen.tsx`):

```mermaid
stateDiagram-v2
    [*] --> Drop
    Drop --> Busy: drop
    Busy --> Player: beats done
    Player --> Busy: step, tool or pull
    Busy --> Over: squish, crunch or released
    Over --> [*]
    note right of Busy: Space or a click finishes the beats at once
```

An Arena game (`ArenaScreen.tsx`); the rabbit's round runs inside Playing:

```mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting --> Playing: the first move, dash or click
    Playing --> Paused: Esc, the pause button, or leaving the window
    Paused --> Playing: Resume
    Playing --> Ending: caught, or ten rounds survived
    Ending --> Over: the crunch or the cheer plays out
    Over --> [*]
```

```mermaid
stateDiagram-v2
    [*] --> Watch
    Watch --> Hop: a little harmless hop
    Hop --> Watch
    Watch --> Tense: stops and stares
    Tense --> Crouch: aim fixed, shadow target shows
    Crouch --> Leap: the window is up
    Leap --> Odds: lands
    Leap --> Eat: lands on a carrot
    Odds --> Tense: goes again
    Odds --> Rest: sits back
    Eat --> Rest
    Rest --> Watch: next round
```

The rules have already decided everything by the time a beat starts: `act` then `rabbitsTurn` then `endTurn` run at
once, and the choreography only shows the result.

## The engine

`tactics.ts` holds a `TacticsState`: the plan, the turn, the player (or null before the drop), the rabbits (cell,
temperament, dazed), stones, carrots on the ground, open burrows, patches, tools, the hat, the locked first pounces
and the outcome. Everything is a pure function of the state and a `roll(chance)` callback, so the browser rolls with
the kit's seeded RNG, the checks with their own seeds and the solver with exact probabilities.

- `drop` places the player; landing on a rabbit is a squish. `dropClassic` does the same for Classic and places the
  rabbit afterwards (`rabbitAfterDrop` in `classic.ts`: on you 1 time in 317, otherwise any cell whose solved
  survival is at least `FAIR_FLOOR`, 0.4).
- `act` applies the player's action: a step (through a tunnel if it is a burrow), a carrot, a stone, digging, pulling
  a carrot, or waiting when there is no step. Climbing out of a burrow caves it in.
- `rabbitsTurn` runs every rabbit's chain. The first pounce goes for its lock (the cell you began the turn on, the
  clever rabbit's guess, or a carrot); later ones for `aimOf` (a carrot, the burrow it saw you enter, or you).
  `pounceTarget` decides where a pounce ends; it reports a bonk on a rock, a stone, the wall or another rabbit. A
  landing on you takes the hat if you still have it, otherwise it is a crunch.
- `endTurn` advances the turn, sets the next locks (`lockOn`) and releases you after the last one.
- `PitPlan.rules = "classic"` turns the same engine into Classic: no locks, no hat, the rabbit swinging along the wall
  (`rabbitStep` from `classic.ts`). The Tactics and Classic engines are one code path.

## Lifeline's engine

`lifeline.ts` holds a `LifelineState`: the board (the pit, its open cells, the rim the friend walks round, the seeded
stumbles and crouches), the turn, the player, whether they hold the rope, the rabbits (kind, temperament, cell,
crouched), the friend (where on the rim, which way, rope up, the wobble warning), the hat, the yanks and the outcome.
`playLifelineTurn(state, to)` plays a whole turn and returns the new state and the events, in order: `step`, `grab`,
one `hop` per rabbit (`landed`, `bonk` off the hat, or `caught`), `crouch`, then `yank`, `haul` or `walk`, then
`stumble` (the warning for next turn) or `dusk`. The rules are those of ADR 0017:

- **The rim** is every pit cell that shares a side with the outside, in order round the circle (`rimOf`); the rope
  hangs into one of them and the friend walks `pace` of them a turn.
- **Landings.** `LANDINGS` gives each kind's offsets; a crouch adds the eight round it (`NIP`). `chooseLanding` lands
  on you if it can; otherwise the temperament scores the cells (plain lines up its next hop, the stalker waits
  between you and the rope's spot two walks on, the clever one leaves you the fewest safe steps), and the pit's seed
  breaks ties (`tieBreak`), so nothing is random at play time.
- **The hat**: a landing on you bonks off it; the rabbit goes back to where it hopped from and the turn goes on.
- **Crouches and stumbles** are drawn from the pit's seed once (`schedule`), never two turns running; a crouch is
  dropped if it would leave you no safe step (`settleCrouches`).
- **The friend**: a rabbit ending its hop within `YANK_REACH` (1) of the rope cell sets off a yank: the rope goes up,
  you drop if you held it, and the friend moves `YANK_BACKOFF` (2) cells on. A stumble flips the heading at the start
  of a turn and shows as the wobble; the walk at the end of that turn goes the new way.

`lifelineSolver.ts` walks forward a turn at a time over every position you could be in (the pit is deterministic, so
positions merge by `positionKey`), and stops at the first escape: the quickest. Options throw away turns that lose
the hat (`keepHat`), that cause a yank (`steady`) or that end too late (`by`), which proves the medals can be won.
`lifelinePolicy.ts` has the stand-in players: the **sensible** player takes any safe step that still reaches the
rope's earliest spot in time; the **risk-taker** does the same but spends the hat on a one-rabbit tile when that
meets the rope two turns sooner; the **careless** player steps straight for the rope's current cell, avoiding only
danger tiles. Each breaks ties at random, so many games of one pit stand for many people.

## The Arena's engine

`arena.ts` holds a mutable `ArenaState`, changed in place by `stepArena(state, input, rand)` one tick (1/120 s) at a
time. The state holds:

- the plan: mode, difficulty, floor and roster;
- the round, the kid and the rabbit;
- burrows, patches and tossed carrots;
- a pending catch, held open for the coyote window;
- the outcome and the stats.

The screen and the checks drive the same function, so a game is a pure function of the plan, the stream of
`rand` draws and the input on each tick. The numbers, and why they are what they are, are in ADR 0034 and NOTES.md.

**The kid** has no inertia: they move at `RUN_SPEED` times the input, clamped to the pit.

- **A dash** goes at `DASH.speed` for `DASH.time`. Nothing lands on a dashing kid. Dashing past the rabbit's body
  counts as *under its legs*, once per pounce.
- **Walking into the rabbit** slides the kid round its body.
- **Burrows:** stopping on an open one hides the kid for `BURROW_HOLD` seconds. Moving, dashing or time running out
  climbs them out, and the burrow caves in.

**The rabbit's round** runs watch, hop and tense, then:

- **crouch:** the aim is taken now, from `aimPoint`, and is the shadow target;
- **leap:** the airtime is `flightTime` of the distance;
- **land.**

At the landing, in order:

1. A burrow under it caves in. A kid hiding in it pops out beside it, unhurt.
2. A carrot under it is eaten, and the round's pouncing ends.
3. A kid within `CATCH_RADIUS` who isn't dashing or hidden opens the coyote window. A dash inside it saves them;
   otherwise they are caught.
4. A miss within `NEAR_RADIUS` is a near miss.
5. Then the odds: one roll against `chainChance`.

**The kinds** (`HUNTERS`) differ in lead, reach, tensing time and chain odds. `rosterAt(plan, round)` gives the kind
for each round. `TUNING` and `windowFor` give the crouch's length by difficulty and round.

**Plans** (`arenaPlans.ts`):

- **Survival** draws one of the four floors from a seed.
- **Endless** uses the open pit and a 400-round roster that keeps turning over.
- **The Daily Arena** draws its floor and the order of the middle eight kinds from the day's number, and plays on
  Normal with `dailyArenaSeed` as its luck.

**The screen.** The canvas's painter is the clock (`play/arenaLoop.ts`):

1. It reads the controls once (`play/arenaInput.ts`).
2. It runs whole ticks for the frame's time, times the slow-motion scale, times the game speed.
3. It hands each tick's events to the presenter (`play/arenaScene.ts`).

The presenter turns events into sounds, dust, shouts and the toss's flight. It turns state into poses: the rabbit
sits, stares with a wiggle, crouches flat, leaps or munches; the kid stands, runs with a bob, dashes, cowers or
hides. `timeScale` slows the clock to 0.28 for 0.55 s after a near miss, unless motion is reduced.

## The rabbit models

There are three sets of rules, each checked against the others where they overlap:

| Model | Where | Used by |
|---|---|---|
| **The 1970s program**, with each quirk a switch (`AS_WRITTEN`, `ALL_FIXED`) | `original.ts` | 1970s mode, the survival table in NOTES |
| **Classic**: the pounce rounded to 45 degrees as in the original, chain odds 1 in (k + 1), no quirks | `classic.ts`, `tactics.ts` with `rules: "classic"` | Classic |
| **Tactics**: locked first pounce, four temperaments, obstacles, the hat, dazed rabbits | `tactics.ts` | Tactics, the Daily Pit |

The temperaments differ only in `chainChance` and `pounceTarget`: plain 1/(k+1); jumper and clever 1/(⌈k/2⌉+1); the
stalker covers two cells in one pounce and never chains; the clever rabbit locks its first pounce on
`predictedEscape`, the free cell next to you that runs furthest from it.

## AI

Nobody plays against the player except the rabbit, whose rules are above. The AI is for proving pits fair:

- `solver.ts` solves the 1970s and Classic games exactly: backward induction from the last turn over every
  (player, rabbit) pair, with the chance of each chain worked out exactly. It gives best play's survival for every
  drop and start, and the best move.
- `tacticsSolver.ts` does the same for a Tactics pit against one rabbit, over (player, rabbit, hat, dazed), stored as
  `Float32Array`s; tools and carrots are left out. `scripts/check-ten-turns.ts` checks it against the engine at sampled
  positions.
- `lifelineSolver.ts` and `lifelinePolicy.ts` do the same job for Lifeline (see Lifeline's engine above): every pit
  escapable with all three medals, and each chapter's sensible escape rate near its target.
- `tacticsPolicy.ts` plays real games: for every legal action (tools included) it runs the engine one turn ahead over
  every way the pounces can go, weighs each outcome by the solver's value, and adds a small credit for keeping a tool
  or the hat. Its survival rate is a lower bound on good play; every pit and Daily must clear a floor.
- `daily.ts` builds a Daily Pit from the day's number: the ground (rocks, burrows, tunnels, patches, tools, the kind of
  rabbit) is seeded, solved once, and then hiding places are tried in a seeded order until the best drop's solved
  survival falls between 0.70 and 0.92. It takes one to three seconds, so the browser runs it in a Web Worker and
  keeps the result for the day.

## Drawing

One canvas sits behind every screen (`usePitCanvas.ts`). The visible screen hands it a **painter**, a function called
every animation frame that returns either a `SceneFrame` (a moment in the pit) or a `ReleaseMoment` (the page after a
survived pit). The menu's painter is the attract loop (`play/demo.ts`), a play screen's is its scene. The Hall's card
(`components/previews/TenTurnsPreview.tsx`) runs the same attract loop on a canvas of its own, a little closer in. The
loop sleeps while the canvas is hidden.

**The style interface** (`styles/style.ts`): a `PitStyle` takes `resize`, `setNight`, `setBoard` (the pit's lasting
features), `render(frame)`, `renderRelease(moment)`, and answers `project(spot)` (where a floor spot is on screen, for
the pads laid over the canvas) and `cellAt(x, y)` (for clicks). A style decides nothing about rules; it is chosen in
Game settings and stored with the save, and records, pits and dailies never depend on it.

### The Spooky Storybook (`styles/storybook/`)

| File | What it draws |
|---|---|
| `StorybookStyle.ts` | The `PitStyle`: render order, the zoom for big moments, the actors' poses, the iris and burp of a crunch, the end page's picture |
| `pit.ts`, `floorStory.ts`, `flora.ts` | The meadow and the pit, painted once per size and appearance: walls with roots and pebbles, the floor with tracks and lost things, grass, flowers, mushrooms |
| `kid.ts` | The kid: bobble hat, coat, scarf, faces, poses, the climbing stride, the night lantern |
| `rabbit.ts` | The rabbit sitting, crouching, leaping, flattened, sulking, wearing the snatched hat |
| `props.ts` | Rocks, cairns, burrows and tunnel ribbons, carrot patches and carrots, rustling grass, cell rings, the intent arc |
| `fx.ts` | Soft shadows, landing shadows, dust, stars, motion lines, butterflies and fireflies, the paper finish |
| `page.ts`, `lettering.ts` | The page turn to "You are free!", the storybook shout letters |
| `release.ts` | The release: the rope ladder, the climb, the sun or moon rising, the sulking rabbit |
| `rescuer.ts` | Lifeline's friend on the rim: hair puffs and headband, plum duffle coat, yellow scarf, coiled rope, lantern; front and back views; faces and poses (idle peek, walk, whoa, yank, haul, relief) |
| `rope.ts` | The rope's path in the world (over the lip, down the wall, across the floor), its sag and sway, pulled up when yanked, hidden where the wall is; the knot |
| `tiles.ts` | Danger tiles (wash, hatching per rabbit, dashed nip ring), the gold rope cell, the numbered rope spots, footprints on the grass, the ring under each figure |
| `arenaMarks.ts` | The Arena's marks: the shadow target (an ink blot that blooms inside a dashed ring that closes up solid in the leap, four sighting ticks), the dotted pounce arc, the dash's speed strokes, the near miss's fur and wind, and the held breath (the colour drained from the page's edges) |
| `figure.ts`, `paint.ts`, `look.ts` | The inking technique (outline, fill, shade crescent, rim light), colour helpers and noise, the day and night palettes |

Lifeline boards set `layout: "lifeline"`: `pitShape` makes a shallower bowl with an inked cell grid and room above
the far rim for the friend, and `SIZES` draws every figure about a cell and a third tall, so each keeps to its cell.
The friend's poses come from `friendPose` in `StorybookStyle.ts`; the Knight and Long-ear wear `look.coats`, the
Long-ear with longer ears (`RabbitPose.ears`). The colours of the tiles, the rope cell and the footprints are
`look.marks`, and the friend's are `look.friend`, each for day and night.

The Arena sets `arena` on its frames (`ArenaView` in `scene/view.ts`) and asks for the kid's `run` and `dash` poses:
the kid leans into the run (a skew in `drawKid`), their knees come up in turn, and a dash throws them forward with one
leg kicked out behind. Its board is the Tactics layout with radius 7 (`ARENA_PIT`), so everyone is drawn bigger.

The camera (`scene/camera.ts`) is a small perspective camera looking down at 54 degrees. The backdrop is painted once
into an offscreen canvas per size, appearance and pit; every frame draws it, then the floor marks, then the upright
things sorted back to front, then effects. A big moment zooms in by stretching the painted backdrop for a moment and
repainting it sharp once the zoom holds still. No `ctx.filter` in the frame loop: soft shadows are radial gradients.

### Themes: the Gladiator Arena and the Sci-Fi Lab

The Storybook's way of drawing takes a **theme** (`styles/storybook/theme.ts`, ADR 0035). The camera, the beats, the
poses and every effect are shared; a theme supplies what the world is made of. The Spooky Storybook is
`STORYBOOK_THEME`, and two more are listed as styles of their own:

| Theme part | Gladiator Arena (`styles/gladiator/`) | Sci-Fi Lab (`styles/lab/`) |
|---|---|---|
| `look` | `look.ts`: a blazing noon, a torchlit night; the arena's own stone, sand, crowd, banners and torch colours (`ArenaStone`) | `look.ts`: a clean white chamber, emergency red; panels, tiles, glass, watchers, markings (`Chamber`) |
| `paintPit` | `arena.ts`: raked sand, a podium wall of dressed stone with banners and a gated arch, the coping, tiers of stone seats with the shadow crowd (eyes catching the torchlight at night), the striped awning, torches and their pools | `chamber.ts`: white tiles with target rings, a drain and a hazard ring, curved wall panels with a light strip, a steel lip, the deck, the far wall with the observation window and its watchers, red beacons at night |
| `props` | `props.ts`: a broken column for a rock, a trapdoor for a burrow, stacked shields for a stone, a basket for a carrot patch | `props.ts`: a crate for a rock, a vent for a burrow, a pylon for a stone, a bait capsule for a carrot, a dispenser for a patch |
| `dress` | `dress.ts`: the challenger's leather cap (the hat the rabbit snatches) and wooden shield; the champion's crested helmet | `dress.ts`: the scientist's cap with goggles and a clipboard; the specimen's glowing chevrons and brow stripe |
| `release` | `release.ts`: the stands seen from the sand; the crowd on its feet, flowers and pennants raining, the champion throwing its helmet | `release.ts`: the chamber door; the light turns green, the door opens in vapour, the watchers clap |
| `critters` | gold dust by day, embers rising by night | specks in the light; a slow red swell on emergency power (never a flash) |
| `headroom` | none | room above the far rim for the observation window |

The figures take **dress** (`KidDress`, `RabbitDress` in `kid.ts` and `rabbit.ts`): a hat that replaces the bobble
hat wherever it appears (worn, snatched, flying), something on the head, something held in front, the lantern on or
off; a rabbit's head, body and the snatched hat.

### The 1970s Graph Paper (`styles/graph/`)

A `PitStyle` of its own: the pit as a pen plotter draws it, from straight above, one cell to a square.

| File | What |
|---|---|
| `GraphPaperStyle.ts` | The plan: grid, the pit's double circle, ticked axes, compass bearings, the title block; the board in plotted symbols; trajectories with protractors and bearings (0 east, 90 north), the in-flight pen head and, straight after another pounce, the frantic false starts; Lifeline's hatched danger tiles, rope box, footprints, rope and the friend; the Arena's bullseye target, speed strokes and near miss; the teletype log in the margin, kept by watching the frames; the stamp for shouts, the tear for a crunch, a fresh sheet for the squish's page; scanlines and the dark edge on the phosphor screen |
| `plotter.ts` | The pen: strokes a hair off true, redrawn four times a second (still under reduced motion), blots, hatching, glow on the phosphor; the kid's and the rabbit's pen sketches; plotted rocks |
| `release.ts` | "Fig. 2, release": a section through the pit with the ladder, the climb, the sun, the sulking rabbit, leader lines and a dimension |
| `look.ts` | The two sheets: cream paper with blue and red pens, a green phosphor screen |

Figures stand upright on their square; a lift is drawn as a short rise with a dotted drop line to the spot.

### How to add a style

1. Make `components/ten-turns/styles/<id>/` with a class that implements `PitStyle`. Draw from the `SceneFrame`
   alone; take its `board`, `kid`, `rabbits`, `marks` and `effects` as they are. `scene/view.ts` documents every field.
2. Give it a camera or layout that can answer `project` and `cellAt` for a pit of any radius.
3. Draw both appearances: `setNight` switches live.
4. Add it to `STYLES` in `styles/index.ts` with its `create` factory (the coming ones are listed there with
   `create: null`). Settings and the menu pick it up from that list.
5. Play the three signature moments (a pounce, a squish, a release) in both appearances at 1280 × 720 and
   1920 × 1080, add it to `npm run shots`, and check it holds 60 frames a second at 1920 × 1080.

### How to add a play style

A play style is a way of playing the same pit. Classic and Tactics share everything below the screens.

1. Add its name to `PlayStyle` in `lib/ten-turns/progress.ts`, with a record for it in `Progress` (keep old saves
   loading: give the new record a default).
2. If it is turn-based, add a value to `PitPlan.rules` and branch where the rules differ (`lockOn`, `pounceTarget`,
   `startPit` in `tactics.ts`), then give `PitGame` in `PitScreen.tsx` a kind for it. If it is real-time (the Arena,
   prompt 10b), give it its own screen beside `PitScreen.tsx` that builds `SceneFrame`s from its own clock: the style
   draws it unchanged.
3. Add it to the menu's list in `Menu.tsx` and the choice in `GameSettings.tsx`, and route it in `TenTurns.tsx`.
4. Record its games in `awards.ts`, add any keycaps to the manifest, and add a section to `check-ten-turns.ts` that
   proves it fair.

## Sound

`components/ten-turns/sound.ts` synthesises everything with WebAudio through the kit's effects bus, so the top bar's
mute and volume apply: a meadow bed (a moving breeze, birds by day, crickets by night) and the effects step, thump,
rustle, sting (before the first pounce of a turn), again (before each chained pounce), squish, crunch, chime, bonk,
toss, dig, pop and munch, and Lifeline's footsteps (two soft scuffs), creak (the rope pulled tight), whoa (a
wordless squeak that slides up and tumbles down), haul (a thump and a rising chord) and dusk (a falling hum and a
far-off hoot). The Arena adds dash (a quick rush of torn air), near (a bright startled stab over the rush of fur) and
`tension(round)`, a heartbeat under the round that quickens from 66 beats a minute to over 110 by round ten. The choreography cues them by name (`SoundName`), so a style never plays sound.

## Kit integration

- `GameShell`, `usePlayScreen`, the pause menu and `Results` from the kit, so the navigation standard holds: Back to
  the Hall, a visible pause button with an Esc hint, the fixed pause and results order.
- The save through `createStore` / `createProgress` (`anykey.ten-turns.save`), keycaps through the Keyring, the kit's
  daily numbering with the game's own epoch (2026-10-10 is Daily #1), `shareText` for the share line.
- Reduced motion through the kit's `useReducedMotion` (the device setting, or the collection's Motion setting): no
  camera moves, slow motion or shaking, quick fades instead.
- Kit candidates, written here first: the GW-BASIC detokenizer, the beat `Director`, the exact backward-induction
  solver shape.

## Tests

- `npm run check:ten-turns`: the 1970s module against the program's behaviour, the survival tables, Classic's fair
  start, the Tactics solver against the engine, every pit and 24 Daily Pits survivable by the policy, and Lifeline:
  every pit escapable with the hat on and with all three medals, nobody careful ever caught, each chapter's sensible
  escape rate within 8 points of its target and the careless one at least 20 points lower. About 100 s on eight
  cores (1,000 games per Lifeline pit and player); `--quick` for less.
- `tests/unit/ten-turns-lifeline.test.ts`: every Lifeline rule (landing patterns, the crouch and the nip, the warning
  before a stumble, the yank reach and backoff, one hop on the rope, dusk, the hat, medals, replay).
- `tests/unit/ten-turns-arena.test.ts`: the Arena's rules (input within a tick, the dash, its buffer, the coyote
  window, slipping under a landing, chain odds, the shrinking window, the roster, carrots, burrows, replay, the Daily
  Arena's plan).
- The Arena's section of `check:ten-turns`: a stand-in with a person's reaction time survives each difficulty about
  as often as aimed, the dash is worth at least 15 points, a game lasts about a minute, Endless ends sooner on
  harder settings, every early Daily Arena is fair.
- `tests/unit/ten-turns-detokenize.test.ts`: the detokenizer.
- `tests/e2e/ten-turns.spec.ts` (config `playwright.ten-turns.config.ts`, port 3220): Classic, Tactics and Lifeline
  by mouse and by keyboard alone, tools, the drop, the Daily, the terminal, settings and every way out; Lifeline's
  refused step, take-back, Enter to confirm, and its screenshots at 1280 × 720 and 1920 × 1080 by day and night.
- The Arena's e2e tests: by keyboard (nothing moves until you do, pause mid-pounce), by mouse (pointer-follow, click
  to dash, caught, R to play again), every way out, and screenshots at both sizes by day and night.
- `npm run shots` covers every screen at 1280 × 720 and 1920 × 1080 in both appearances.

## Known limits

- The Tactics solver ignores tools, carrots and second rabbits; the policy covers those with one turn of lookahead,
  so its survival rates are lower bounds.
- The Daily Pit is generated in the browser, one to three seconds in a Web Worker, then kept for the day in local
  storage. A browser without module workers can't open it.
- The Graph Paper ignores the camera's zoom (its plan never moves) and draws a figure in the air a little up the sheet
  rather than in perspective.
- Lifeline has no daily yet: its pits are tuned by hand from the search in NOTES.md, and a daily would need that
  search (about a second a pit) to run in the browser with the same targets.
- The Arena's difficulty is proved by a stand-in, not a solver: its survival rates are upper bounds for people. Its
  stand-in ignores burrows and carrots, so the floors with them are proved only to be no harder than the open pit.
- A Daily Arena depends on the frame rate only through whole ticks: the same input on the same ticks replays the same
  game, but two people running the same way at different frame rates read the controls on different ticks.
