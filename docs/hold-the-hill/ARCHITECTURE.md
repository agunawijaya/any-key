# Hold the Hill: how the rebuild works

Hold the Hill is three layers. The **engine** (`lib/hold-the-hill/`) is pure TypeScript: the 1982 program's
arithmetic, the field generator, the flight of a shell, a battle as a chain of immutable snapshots, the computer
commanders, and the rules of each mode (a Classic series, the Long War, the Daily Hill), plus the keycaps and the
saved progress. The **stage** (`components/hold-the-hill/scene/`, `play/`) paints a battle on a diorama in Canvas 2D
and plays each shot out on its own clock. The **screens** (`components/hold-the-hill/*.tsx`) are the menu, the
mode wrappers and the 1982 screen. The engine never sees the stage, and the stage never decides a shot: the engine
settles a shot at once, and the stage then takes its time showing it.

## Folder map

| Folder or file | What lives there |
|---|---|
| `app/hold-the-hill/page.tsx` | The route: loads the game's docs and renders `HoldTheHill` |
| `app/hold-the-hill/hero/` | A staging route that holds the real screens at scripted moments, for the hero frames (`HeroStage.tsx`); it goes once the owner approves them |
| `lib/hold-the-hill/` | The engine, the modes' rules, the keycaps, progress and the manifest |
| `components/hold-the-hill/` | The menu, the mode screens, settings and records, the sound |
| `components/hold-the-hill/play/` | A battle in progress: `BattleScreen`, the `Theatre`, the `Director`, the `Camera`, the gamepad, the self-playing duel loop, the 1982 screen |
| `components/hold-the-hill/scene/` | Everything that is drawn: the diorama and its layers |
| `components/previews/HoldTheHillPreview.tsx` | The game's card in the Hall |
| `tests/unit/hold-the-hill-*.test.ts`, `tests/unit/hold-the-hill-replay.ts` | The engine's tests, and the replay of the PC-BASIC run |
| `tests/fixtures/hold-the-hill-1982.json` | The recorded run of the unmodified 1982 program |
| `tests/e2e/hold-the-hill.spec.ts` | The browser tests |
| `scripts/check-hold-the-hill.ts` | The check script |
| `docs/hold-the-hill/` | These docs |

## Module map

| File | Owns |
|---|---|
| `lib/hold-the-hill/basic.ts` | The little of GW-BASIC the program leans on: `single` (single-precision rounding), `bint` (`INT`, towards minus infinity), `subscript` (the rounding of fractional array indices), `DEGREE_1982` (the swapped constant), `randomizeSeed` (what `RANDOMIZE` does with a single-precision number), `msBasicRandom` (the 24-bit generator) and `kitRandom` (the modern modes' seeded stream) |
| `lib/hold-the-hill/rules.ts` | The `Rules` type and `RULES_1982`: every number a battle's arithmetic depends on |
| `lib/hold-the-hill/field.ts` | `generateField`: shelves, guns, peak and the cosine curves, in the program's order of draws |
| `lib/hold-the-hill/flight.ts` | `flyShell`: one shell from muzzle to landing, and `nearMissOf`, `craterAt` |
| `lib/hold-the-hill/battle.ts` | `startBattle`, `fire`, the wind, desertion, the outcome, `nextFirstSide`, `startWar1982` |
| `lib/hold-the-hill/commander.ts` | The three computer commanders, `commanderView` (what a gunner can see), a scripted player for the check script |
| `lib/hold-the-hill/session.ts` | `RULES_CLASSIC`, seats, `commanderFor` |
| `lib/hold-the-hill/series.ts` | A Classic series: one battle, or best of three or five |
| `lib/hold-the-hill/longWar.ts` | The Long War: seasons, carried strength, reinforcements, the end |
| `lib/hold-the-hill/daily.ts` | The Daily Hill: the day's field, wind and commander, the marks, the share text |
| `lib/hold-the-hill/awards.ts` | The twelve keycaps as pure checks |
| `lib/hold-the-hill/progress.ts` | The saved settings, records, a war in progress, the Daily Hills played |
| `lib/hold-the-hill/manifest.ts` | The game's contract with the Hall, the keycaps' titles and hints |
| `components/hold-the-hill/HoldTheHill.tsx` | The game menu and the screen it leads to |
| `components/hold-the-hill/Menu.tsx`, `ClassicSetup.tsx`, `Settings.tsx`, `Records.tsx` | The screens around a game |
| `components/hold-the-hill/ClassicGame.tsx`, `LongWar.tsx`, `DailyGame.tsx` | One wrapper per mode: it opens the battle, builds the results screen, and keeps the records |
| `components/hold-the-hill/Backdrop.tsx` | The live hill behind the menus |
| `components/hold-the-hill/sound.ts` | The bugle calls, Over / Short's guns and shells, and the 1982 screen's speaker |
| `components/hold-the-hill/play/BattleScreen.tsx` | A battle in any mode: the state, the keys, the slingshot, the pad, the computer's turn, the HUD and the results |
| `components/hold-the-hill/play/theatre.ts` | The stage: diorama, director, camera and the scene's clock |
| `components/hold-the-hill/play/director.ts` | Plays an engine-settled shot out: the recoil, the flight, the landing, the casualties, the deserters |
| `components/hold-the-hill/play/camera.ts` | Where the picture looks |
| `components/hold-the-hill/play/gamepad.ts` | The gamepad's aim, read once a frame |
| `components/hold-the-hill/play/duelLoop.ts` | Two computer commanders duelling on their own, for the menu and the Hall card |
| `components/hold-the-hill/play/Screen1982.tsx` | The 1982 mode: its questions, typing, flight and `ANOTHER?` |
| `components/hold-the-hill/scene/view.ts` | Where the 320 columns land on a canvas |
| `components/hold-the-hill/scene/diorama.ts` | The whole picture, back to front, and what is cached |
| `components/hold-the-hill/scene/sky.ts`, `palette.ts` | The sky, sun or moon, far ranges and clouds; the day and night palettes |
| `components/hold-the-hill/scene/ground.ts` | The hill: the cut face, the top, the layers, the grass and trees, and the strip repaint |
| `components/hold-the-hill/scene/camp.ts`, `company.ts` | Where each man of a company is; drawing a company back to front |
| `components/hold-the-hill/scene/figure.ts`, `gun.ts`, `props.ts` | A man in any pose; the field gun; tents, flag, fire, windsock and crates |
| `components/hold-the-hill/scene/bursts.ts` | Smoke, earth and fire for each shot, made with Over / Short's particles |
| `components/hold-the-hill/scene/cga.ts`, `cgaFont.ts` | The 1982 screen painted pixel for pixel, and its dot-matrix lettering |

```mermaid
flowchart TD
  subgraph Engine["lib/hold-the-hill (pure, seeded)"]
    basic["basic: single, bint, subscript, RANDOMIZE, RNG"] --> field
    rules["rules: RULES_1982"] --> flight
    field --> battle
    flight --> battle
    battle --> commander
    battle --> session["session / series"]
    session --> longWar
    session --> daily
    battle --> awards
    longWar --> progress
    daily --> progress
    awards --> progress
  end
  subgraph Stage["components/hold-the-hill/play and scene"]
    theatre --> director
    theatre --> camera
    theatre --> diorama
    diorama --> ground
    diorama --> company
    diorama --> bursts
    diorama --> sky
    director --> camp
  end
  subgraph Screens["components/hold-the-hill"]
    HoldTheHill --> Classic["ClassicGame"]
    HoldTheHill --> War["LongWar"]
    HoldTheHill --> Daily["DailyGame"]
    HoldTheHill --> S1982["Screen1982"]
    Classic --> BattleScreen
    War --> BattleScreen
    Daily --> BattleScreen
  end
  BattleScreen --> theatre
  BattleScreen --> battle
  BattleScreen --> commander
  S1982 --> battle
  S1982 --> cga
  Screens --> progress
```

## The engine

### Pure, seeded functions

A battle is a value. `startBattle(random, rules, windChoice, firstSide, carriedCasualties?, startMen?)` returns a
`Battle`; `fire(battle, random, aim)` returns the next one and never changes the old one. The random stream is passed
in, so the same seed and the same aims always give the same battle. Every number that touches the 1982 arithmetic
goes through `single`, which is `Math.fround`, so a flight is the same step for step.

| In a `Battle` | |
|---|---|
| `field` | The ground heights (columns 1 to 320, slot 0 unused), the ground as first drawn, the two gun columns, the shelf edges, the peak and the shape (`hill` or `slope`) |
| `men`, `casualties`, `deserted` | Strengths now, men lost to the other side's shells (the loser's remaining company is added when the battle closes), and men who walked away |
| `baseWind`, `wind`, `windChoice` | The wind drawn once for the battle, the whole-number wind for the next shot, and how it is redrawn |
| `turn`, `shots`, `lastAim` | Whose gun is next, every shot as a `ShotRecord` (aim, wind, strengths before and after, every step of the flight, how it ended, whether it misfired), each side's last aim |
| `outcome` | `null` while it is on; then the winner, the loser and how: direct hit, near miss, own base or misfire |
| `stalled` | The wind came out as zero where the 1982 program would have hung |

`fire` works in a fixed order, which follows the program: fly the shell; apply the crater to a copy of the ground;
if it was a hit or the shooter's own gun, conclude; if it was a near miss, take the men and conclude if the company
is under ten; record the shot; and, if the battle is still on, redraw the wind (varying wind only), pass the turn and
desert a man from each company.

### Rules: `RULES_1982` and `RULES_CLASSIC`

`Rules` gathers what the physics depends on: the start strength (101), desertion per shot, the misfire limit, the near
miss radius and the under-ten rule, the crater profile and its edge and low-ground limits, the flight constants (step
0.3, speed divisor 10, gravity 2.5, wind nudge 1500, wind drift 50), the degree constant, whether casualty totals
carry, and whether a zero wind hangs. `RULES_1982` is the program as written. `RULES_CLASSIC` is a copy with one
difference: `stallOnZeroWind` is false. Every modern mode fights under it, so they keep the arithmetic, the
swapped degree constant included, and lose only the hang. The wind draw is capped at 1000 tries, and a wind that cannot
leave zero then becomes 1 mph to the right.

The random streams differ by mode. 1982 mode uses `msBasicRandom`, the 24-bit Microsoft generator from Mugwump & Co's
`msbasic`, started by `randomizeSeed(rim)`, which reproduces what `RANDOMIZE` does to a single-precision number. The
modern modes use `kitRandom`, the kit's seeded stream, with a different seed for each battle (`seed/battle`,
`war-seed/battle/3`, `daily/<day>`).

### The field and the flight

`generateField` follows the program's draws one for one, including the draw it throws away, so that a sequence of
battles from one stream stays in step with the original. `flyShell` takes the ground, the guns, the aim, the wind and
the two strengths, and returns every step, how the shell ended (`lost`, `own-base`, `direct-hit`, or `miss` with an
optional crater and an optional near miss) and the wind afterwards. It never changes the ground: a crater comes back
as data, and `battle.ts` applies it. A step limit of 20,000 guards against absurd inputs.

### The computer commanders

None of them knows the physics. Each gunner learns from a practice table (built once per angle with the same flight
arithmetic, on flat ground with no wind), then makes a first round from rules of thumb for the wind, the difference in
gun heights and the ridge, and corrects every round after that from where its own shells fell, by bracketing. The
three differ in temperament: memory (3, 2 or 4 shells), how much of a correction they trust, how flat they dare to
lay the gun, how steady their hands are and how often they fire on a whim. `commanderView` gives a gunner only what a
player sees: the ground as drawn, both guns, the wind figure and arrow, and where its own shells landed. A seeded
random stream (`seed/<commander id>`) sets each one's personal errors for a battle.

### The modes' rules

- **`session.ts`**: `RULES_CLASSIC`, the `Seat` type (player or computer commander) and `commanderFor`.
- **`series.ts`**: counts battle wins towards one, two of three or three of five.
- **`longWar.ts`**: a `War` is plain data (seed, battles fought, men for the next battle, who opens, results, the end).
  `openBattle` builds the next battle from `seed/battle/<n>`; `recordWarBattle` folds a finished one back in: strength
  carried, the direct-hit losses, volunteers, the next season's reinforcements, and the 12-man floor. Because the war is
  data and its randomness comes from its seed and the battle's number, it resumes exactly where it was saved.
- **`daily.ts`**: `dailyHill(date)` turns the local date into a seed, a commander and a wind; `shotMarks`, `dailyResult`
  and `dailyShare` turn a played battle into the shareable text.
- **`awards.ts`**: `battleAwards` returns the keycaps a finished battle earns; `warAwards`, `commanderBeaten` and
  `dailyAwards` do the ones that need progress kept elsewhere.
- **`progress.ts`**: the kit store `anykey.hold-the-hill.save`, with settings, the record of each mode, a war in
  progress and the Daily Hills played.

## A shot's life

```mermaid
sequenceDiagram
  participant P as Player or commander
  participant B as BattleScreen
  participant E as Engine (fire)
  participant T as Theatre
  participant D as Director
  participant C as Camera and diorama
  P->>B: angle and speed (typed, arrows, sling, pad) and Fire
  B->>E: fire(battle, random, aim)
  E-->>B: the next Battle, with the shot's every step
  B->>T: play(shot, after, done)
  T->>D: play: gun recoils, muzzle smoke, fire cue
  loop each frame of the scene clock
    B->>T: step(seconds)
    T->>D: advance(time)
    D->>C: cue: aim, flight or impact
    C-->>B: frame drawn
  end
  D->>D: shell lands: crater, casualties, burst, sound cue
  D->>D: 1.3 s pause, then the deserters set off
  D-->>B: done()
  B->>B: setBattle(after); aiming again, or the results
```

The engine has settled the shot before the first frame of its flight. What the stage does with that:

- **The picture lags the engine.** Until a shot has played out, the camps and the men show the battle as it was.
  The ground is the exception: it changes the instant the shell lands.
- **The clock.** `Theatre.step(seconds)` advances the scene's own time, which stops while the game is paused or another
  tab is open. The director plays a flight at 24 steps a second, the pace of the program on a 4.77 MHz PC, so a
  flight of 100 steps lasts about four seconds. After the landing it waits 1.3 seconds to show where the shell fell.
- **The director** (`Director`) keeps a muster for each side (who is present, who has fallen, who is deserting, by
  slot) and a `Playing` record for the shot under way. When the shell lands it asks the engine's record what
  happened: a crater (ground changes, a smouldering mark is added, the burst is made), a near miss (the men nearest
  the burst fall, chosen by `choose`), a hit (the gun is wrecked, its crew go down). When the pause is over, the
  deserters set off, one every 0.6 seconds, from the back of the camp. It tells the screen of each sound worth
  hearing through `onCue`.
- **The camera** (`Camera`) has two modes, `follow` and `field`. In `follow` it takes the director's cue: *aim* frames
  the battery that is aiming (its camp near the bottom, the hill it must clear beyond), *flight* rides along with
  the shell at a zoom of 1.45, and *impact* holds on the burst at 1.9. The most it ever zooms is 2.1. `field` always
  shows everything. It eases with an exponential approach (quicker while chasing a shell), and with reduced motion
  it cuts, and in `follow` mode shows the whole field while a shell flies.
- **The slingshot** is in `BattleScreen`, which turns the pull into an angle and a speed, and in `Theatre`, which
  draws the band over the picture.

### The turn and the screen's state

`BattleScreen` holds the `Battle` in React state and a `Phase`: `aiming`, `flying` or `over`. On a computer's turn it
asks the commander for an aim, waits 0.7 seconds for it to "think" and 0.65 for its barrel to swing round, then
fires. On a player's turn it waits for the form, the keys, the slingshot or the pad. The gamepad is polled inside
the animation frame loop. When the director calls `done`, the screen moves to the next turn or, if there is an
outcome, calls the mode's `onOver` to build the results and update the records.

## The diorama

`Diorama.draw` paints, back to front, in this order:

1. **The backdrop**, cached on a canvas per size and theme: the sky, the sun low on the left ridge (or the moon and
   stars), and two ranges of far hills fading into haze. It is drawn through the camera's slow parallax transform,
   so it moves a quarter as much as the hill.
2. **The clouds**, each painted once and slid across with the battle's wind, at a parallax of 0.55.
3. **The ground**, cached on a canvas painted at up to twice the screen's resolution, within a budget of fourteen
   million pixels, so that it stays crisp when the camera comes close.
4. **The craters' smoke**, then **each company**, then **the bursts**, **the arc guide**, **the shell** and, at night,
   **the light** the fires and bursts throw (blended additively over everything).

### The ground

The hill is drawn as a museum diorama shows it: a block seen a little from above. Its grassy **top face** runs back
from the cut (`TOP_DEPTH` is 11 units); its **cut face** at the front shows the layers: turf, topsoil threaded with
roots, banded red clay, broken rock and bedrock, starting 1.5, 6.5, 17 and 30 units below the surface the hill had
before the battle. The battle is fought along the cut, so every collision in the engine is on the cut's edge. A crater
takes the turf and cuts down into the layers; the bowl reaches back a little way into the top (`CRATER_REACH`, 2.6
units), which is why the guns stand just behind it. Its floor is scorched, and the grass round its lip is spattered
with soil. Trees (fourteen at most, oak, pine or scrub by slope) stand on the slopes between the shelves, and a tree
standing where the ground has been dug becomes a splintered stump.

**Strip repaints.** Every blade, root and stone is placed from a hash of where it is, never drawn in sequence. So
when a crater changes the heights, `paintGroundFor` compares the new heights with the last painted ones, finds the
first and last column that changed, and repaints only that strip, with eighteen columns of room on each side for the lip
and any tree beside it. The rest of the hill stays exactly as it was. A new size, theme or battle repaints the lot.

### The camps

`campFor(side, base, shelf)` lays out a company from its ground alone, so the same battle always draws the same camp
(it is cached by side, gun column and shelf). A camp is **101 slots**: four crew round the gun (one laying, one
loading, one with the rammer, the officer with his glasses) and 97 others spread over the shelf and the top behind
it, in rows packed closer until a hundred fit: sitting round a cook fire, standing in loose groups, carrying at the
ammunition boxes. The tents stand at the back, the flag and the windsock at fixed places. A slot is *present*,
*fallen* or *deserting*; the director only ever changes those three lists. `choose` picks who: for deserters, the men
furthest back and furthest from the gun (the crew go last); for a near miss, the men nearest the burst.
`drawCompany` sorts everything by depth, farthest first, so the men stand in front of the tents and the gun in front
of the men behind it. A man killed by a near miss falls and lies where he stood for twelve seconds before he fades; a
deserter walks out of his place along the back of the camp and off the edge of the field.

### Particles per burst

Over / Short's particle effects think in metres around a burst on level ground. `Bursts` gives each burst (a muzzle,
a crater, a hit) its own `Particles`, set on the hill's surface where it happened and drawn at 0.85 of life size, so a
fountain of earth suits a hill 140 units high. The wind blows each burst's smoke. At night the powder smoke is drawn
darker and the earth and fire smoke lighter than in Over / Short, because the moonlit hill otherwise fills with
black blots and white ghosts.

### Light and dark

`palette.ts` holds two palettes, both designed: the day is the last golden hour, with long warm light from the left and
violet shadow on slopes that face away; the night is a clear sky with a moon over the right shoulder, the colour
drained from everything but the fires. `Theatre.theme` follows the Hall's appearance and switches live.

## The 1982 screen

`Screen1982` is separate from `BattleScreen`: it has its own typing, its own questions and its own flight, and it
shares only the engine. `cga.ts` paints a 320 by 200 canvas pixel for pixel in the CGA palette: the hill as solid cyan
from its outline down (drawn column by column from the battle's heights, so no erase-and-repaint is needed), the
guns as five-pixel white squares, the shell's track, the burst as a magenta wedge with a saw-toothed top, and the
status rows as 40-column text through `text(row, column)`, with its own 8 by 8 dot-matrix face (`cgaFont.ts`). The
labels are ours; where each figure sits on the 40 columns is the program's. CSS gives the canvas a 4:3 tube, so a
CGA pixel is as tall as it was. The wind's seeding is the program's: `seed1982()` in `HoldTheHill.tsx` adds the digits'
codes of the clock's seconds, so only fifteen wars are possible.

## Sound

`hillSound()` takes Over / Short's `battleSound("great-war")` for guns, shell whistles, impacts and the destroyed
battery, and adds a bugler. The three bugle calls (to arms, victory, retreat) are written for this game as PLAY
strings and read by Bop Box's PLAY interpreter (`lib/music/listings/play.ts`), which works out lengths, dots and the
three note styles the way GW-BASIC does. The tones are voiced as a brass sound: a sawtooth with vibrato and a low-pass
filter that opens with the note. `speaker1982()` plays the same calls as square waves through a model of the PC
speaker's divider (frequencies are 1,193,180 Hz divided by a whole number), and the thud of a shell into the hill: 179
Hz for three clock ticks, five for a near miss, and three low blips for a battery going up. Everything goes through
the collection's effects bus, so the mute and the volume apply.

## What is reused

| From | What | Used for |
|---|---|---|
| Over / Short | `scene/color`, `scene/paint`, `scene/noise`, `scene/detail` | Colour mixing, soft dabs, offscreen canvases and grain, noise, the paint ratio |
| Over / Short | `scene/particles`, `scene/effects` | Muzzle smoke, fountains of earth, smoke palls, explosions and fires, in `Bursts` |
| Over / Short | `sound` (`battleSound`), `hooks` (`useDarkAppearance`) | The guns, the whistle and the impacts; following the Hall's appearance |
| The kit | `lib/kit`: `createRng`, `createStore`, `createProgress`, `forgetGame`, `dailyDate`, `shareString`, `effectsBus`, `prefersReducedMotion` | Seeded randomness, saved progress and keycaps, the daily's date and share text, sound, reduced motion |
| The kit | `components/kit`: `GameShell`, `Results`, `ShareButton`, `ForgetButton`, `usePlayScreen`, `useShell`, `useReducedMotion`, `useHydrated` | The page, pause and results in the standard order, sharing, forgetting, appearance |
| Mugwump & Co | `lib/mugwump-co/msbasic`: `single`, `nextRandom`, `FRESH_SEED` | Single-precision arithmetic and the Microsoft BASIC random generator |
| Bop Box | `lib/music/listings/play.ts`: `play`, `UNITS_PER_SECOND` | Reading the bugle calls' PLAY strings |

Everything else is Hold the Hill's own: the diorama's ground, camps, figures, gun and props, the director and the
camera, and the engine.

## Tests

- **Unit tests** (121 cases in `tests/unit/hold-the-hill-*.test.ts`): the engine (the degree constant, flights worked by
  hand, the misfire, craters, near misses, the field, turn order, the wind, who opens next, determinism); battle options
  (the wind scale, starting strength); the commanders (opening rounds, correcting, runs of fields); the series; the Long
  War (seasons, carried strength, the direct-hit loss, the end, running totals, a whole war); the Daily Hill and its
  share text; and every keycap.
- **The PC-BASIC replay** (`hold-the-hill-1982.test.ts`, `hold-the-hill-replay.ts`): the unmodified 1982 program was
  run in PC-BASIC 2.0.8 for every start-up seed from 96 to 110, twelve scripted scenarios each, and the numbers were
  written to `tests/fixtures/hold-the-hill-1982.json`. The engine replays all of it: 1,579 shots in 296 battles
  with no disagreements, the same number of steps and ending in every shot, and the first forty random numbers of each seed
  bit for bit. The engine uses `Math.fround`, where PC-BASIC uses Microsoft Binary Format; the two differ in the last bit on
  about nine flights in ten and never change a step count, a subscript or an ending (NOTES.md).
- **The check script** (`scripts/check-hold-the-hill.ts`; run it with `npx tsx scripts/check-hold-the-hill.ts`):
  prints a flight worked by hand, the field for each start-up seed, the near-miss table, the misfire, how many shots
  each commander needs over 200 fields and how they do against each other, and the faithfulness report from the
  fixture. It exits with 1 if a hand-worked figure is off. There is no npm script for it yet.
- **Browser tests** (`tests/e2e/hold-the-hill.spec.ts`, seven): the menu offers every mode and the way back to the Hall;
  a Classic battle (lay with the keys, fire, a man deserts from each camp); the pause button and Esc; the 1982 screen's
  questions and a typed shot; the Long War opens on its ledger and is kept; the Daily Hill shows its number and
  commander; settings are kept.

## Known limits

- A Long War is saved only between battles. Leaving a battle half-fought returns the war to before it.
- The Daily Hill's date is the player's own calendar date, so players in different time zones can be on different days.
- The share text for the Daily Hill uses coloured square characters, as the collection's other dailies do.
- `openClassic` (in `session.ts`) and `firstSideOfNextBattle` (in `series.ts`) are exercised by the tests, but
  `ClassicGame` does the same job inline.
