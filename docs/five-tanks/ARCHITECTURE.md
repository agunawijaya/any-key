# Five Tanks: how the rebuild works

## Module map

| File | What it holds |
|---|---|
| `lib/five-tanks/arenas.ts` | The thirteen fields as text (top half only; the bottom is the top turned round), cell size, tiles |
| `lib/five-tanks/world.ts` | The battle: tanks, shells, bounces, brick, wrecks, rolling in, the outcome. Pure, fixed ticks |
| `lib/five-tanks/sight.ts` | Line of sight, shot tracing with bounces, road distances across the field |
| `lib/five-tanks/commander.ts` | The three computer commanders, their tempers and the three skills |
| `lib/five-tanks/original.ts` | The original mode's rules on its 80 by 25 text grid |
| `lib/five-tanks/modes.ts` | Seats, matches for Classic, Arena, Campaign and the Daily Battle; stars; the share line |
| `lib/five-tanks/awards.ts` | Keycaps as pure checks |
| `lib/five-tanks/progress.ts` | Settings and records in the kit store |
| `lib/five-tanks/manifest.ts` | The game's contract with the Hall |
| `components/five-tanks/FiveTanks.tsx` | The game menu and the screens it leads to |
| `components/five-tanks/Screens.tsx` | Menu, setup, Campaign map, Daily briefing, Records, Settings, field thumbnails |
| `components/five-tanks/Games.tsx` | The modes around the battle screen: their matches and their results |
| `components/five-tanks/play/BattleScreen.tsx` | The battle: the clock, input, HUD, pause and results |
| `components/five-tanks/play/controls.ts` | Keys, gamepads and touch turned into each side's controls |
| `components/five-tanks/play/demoLoop.ts` | Commander against commander, for the menu's backdrop and the Hall card |
| `components/five-tanks/scene/*` | The drawing: palette, ground, walls and bushes, tanks, effects, the painter |
| `components/five-tanks/original/*` | The original mode's screen: a CGA text renderer and the page around it |
| `components/five-tanks/sound.ts` | Synthesised battle sound and the PC speaker |

## State machines

The battle screen:

```mermaid
stateDiagram-v2
  [*] --> RollingOut
  RollingOut --> Battle: 1.5 s
  Battle --> Ending: a side has lost its fifth tank
  Ending --> Over: 1.8 s to watch it burn
  Over --> [*]: Play again, Game menu, Hall
  Battle --> Paused: Esc or the pause button
  Paused --> Battle: Resume
```

The original mode (`lib/five-tanks/original.ts`):

```mermaid
stateDiagram-v2
  [*] --> Title
  Title --> Intro: any key
  Intro --> Play: any key
  Play --> Help: I
  Help --> Play: any key
  Play --> Over: fifth tank lost, or Esc
  Over --> Play: Y
  Over --> Goodbye: N
  Goodbye --> [*]: back to the game menu
```

Inside Play the program is either reading keys, flying a shot, or flashing a hit; only the first reads the buffer.

## The engine

`stepWorld` advances the battle by one tick of 1/120 s from two `Controls` (a direction and a fire flag per side).

- **Driving.** A held direction sets the heading the hull swings to at 11 radians a second; the tank drives only once
  it faces within about 35 degrees of it, so it never crabs. Collisions push the tank's circle (radius 24) out of
  walls, water, burning wrecks, the edge and the other tank.
- **Firing.** One shell per tank in the air, a reload of 0.42 s, and the shell leaves along the nearest of the eight
  headings. It is carried out to the muzzle at once, so a wall touching the barrel still counts.
- **Shells** move in 10-unit steps so they cannot skip a corner. Brick takes a point of damage; if it still stands
  and the rules allow another bounce, the shell is reflected off the face it crossed. The edge either stops it
  (`RULES_CLASSIC`) or bounces it (`RULES_ARENA`). After a bounce a shell can hit its own tank.
- **Losses.** A destroyed tank leaves a wreck that burns for 11 s, solid while it burns. The side's next tank rolls in
  after 1.6 s at its spawn point farthest from the enemy, protected for 1.6 s or until it fires.
- **Events** for each tick (`fire`, `bounce`, `brick-crack`, `destroyed`, …) are what the painter and the sound play.

## AI

Each commander (`createCommander`) is a closure with its own seeded random stream. Every tick it is asked for
controls; it acts on what it last decided, and looks again only after its reaction time.

- **Sight.** It sees the enemy only along a clear line (brick and burning wrecks block, water and bushes don't), and
  not inside a bush from more than 190 units away. It hears a shot and learns roughly where it came from.
- **Memory.** It keeps the last sighting, carries it on briefly at the speed it saw, blurs it with age, and forgets
  it after its memory span (2.5 s to 8 s by temper, scaled by skill).
- **Judgement.** Each look adds an eyesight error to where it thinks you are (large for rookies). It picks a place to
  fight from by scoring candidate cells: preferred range, a shot from there (a bank shot scores more for the cunning),
  exposure to a straight shot back (the cautious hate it), bushes (the cunning love them). It drives there by road
  distances on the cell grid, and fires when a traced shot along one of its eight headings passes close enough.
  After each shot it hesitates (long for rookies). It may swerve from an incoming shell if it notices in time.
- **Patience.** After 20 s without either side losing a tank, commanders grow bolder, closing to short range; after
  40 s caution is gone. This ends stand-offs between two computer commanders.

The tempers and skills are tables at the top of `commander.ts`.

## Drawing

All art is drawn in code on Canvas 2D (`components/five-tanks/scene`):

- `ground.ts` paints the sand, grain, grass patches with tufts, pebbles, old craters and water with its bank, once
  per field and size, from the field's own seed. Water ripples are drawn live.
- `walls.ts` paints the brick (courses, mortar, bevels on outer faces, cracks by damage) whenever a brick changes,
  and the bushes once; bushes are drawn over the tanks.
- `tank.ts` draws a tank about its centre: tracks with moving treads, hull with glacis, deck grille, stowage,
  headlamps and the side's stripe, a turret with hatch and periscope, a recoiling gun, and an antenna with the side's
  pennant. Shading follows a light from the top-left, so it turns with the tank. Wrecks are the same tank burnt out.
- `effects.ts` holds particles (muzzle flash, sparks, brick chips and dust, fire, smoke, debris, shock rings) and the
  pop-up banners ("Bank shot!").
- `painter.ts` composes the frame: the table, the board's rim and its shadow, the ground, scorch and rubble marks, the
  fading track marks, walls, wrecks, tanks (set down from above when they roll in), shells with trails, bushes, the
  effects. In dark the room is a blue darkness with lights cut out of it: headlamp cones (softened), fires, flashes,
  shells. Then the tilt-shift: the board is drawn small and blurred and laid back over its top and bottom fifths,
  and a vignette. The HUD sits on the table strips above and below the board, so it never hides a corner.

Colours are in `palette.ts`. To change a livery, edit `LIVERY`; to change how dark night is, `NIGHT.dark`.

The original mode's screen is `original/textMode.ts`: a CGA text grid (80 or 40 columns of 8×8 characters on a 640
by 200 canvas, stretched to 4:3) using Hold the Hill's dot-matrix face plus the few characters this program needs.

## Sound

`sound.ts` reuses Over / Short's battlefield in its modern voice for the gun, landings and the blast of a tank, and
adds synthesised engines (one per side, rising while the tank drives), the ping of a ricochet, cracking and falling
brick, and the clank of a tank set down. The original mode uses a square-wave PC speaker with the divider rounding of
the real hardware, for the miss noise, the three notes of each flash and the beep. All of it runs through the
collection's effects bus.

## Kit integration

- `GameShell` with the manifest, docs and shortcuts; `usePlayScreen` reports play, pause and results.
- `Results` with the mode's own body, the keycaps unlocked, and Share for the Daily Battle.
- `createStore`/`createProgress` keep settings and records; dailies are numbered from 2026-12-25 with `dailyDate`.
- The Hall card is `components/previews/FiveTanksPreview.tsx`, the same demo loop at 20 fps without the blur.

## Tests

- `tests/unit/five-tanks-world.test.ts`: fields, driving, shells, bounces, bank shots and own goals, brick, battles.
- `tests/unit/five-tanks-original.test.ts`: the original's opening, keys, shared direction, freeze and buffer, hits.
- `tests/unit/five-tanks-commanders.test.ts`: commanders finish and repeat from a seed, forget, skills; modes, stars,
  the daily, keycaps.
- `npm run check:five-tanks`: commander matches and the skill ladder (see NOTES).

## Known limits

- Headlamp beams light the tops of walls they pass rather than stopping at them.
- The computer commanders do not foresee a brick breaking under their own shot.
