# Sol y Sombra: how the rebuild works

Three layers, each ignorant of the one above it. **The engine** (`lib/sol-y-sombra/`, pure TypeScript, seeded) decides everything that can be won or lost: the bull, the crews, every pass, the finish, the crowd's roll. **The rig** (`lib/sol-y-sombra/rig/`, pure TypeScript, no DOM) acts each decision out in 3D at 240 ticks a second: skeletons with inverse kinematics, a quadruped bull, a cloth cape, dust. **The style** (`components/sol-y-sombra/styles/`) draws what the rig holds: as a 1900s poster on Canvas 2D, or as a lit 3D scene in WebGL. The screens in `components/sol-y-sombra/` ask the player, tell the engine, and hand the result to the stage to play.

## Module map

| Where | What it owns |
|---|---|
| `lib/sol-y-sombra/rules.ts` | Every number of the Classic corrida: bull qualities and tells, the crews' work, the cape moves, the finishes, and the odds functions the cards and the engine share |
| `lib/sol-y-sombra/corrida.ts` | One afternoon: draws, passes, gorings, the finish, the meter; rolls only against the odds the cards show |
| `lib/sol-y-sombra/verdict.ts` | The crowd's meter, award thresholds, the band and the one roll |
| `lib/sol-y-sombra/bots.ts` | Five strategies that play the Classic corrida for the balance checks |
| `lib/sol-y-sombra/original.ts`, `originalSim.ts` | The 1978 program as a state machine, every random draw in its order, and its simulations |
| `lib/sol-y-sombra/traditions.ts`, `playStyles.ts` | The tradition and play-style registries (see below) |
| `lib/sol-y-sombra/course.ts` | One Course Camarguaise: five attributes and their prizes, three raset lines, the bull's run (coup, leap), the snatch, the catch, the meter; a raset in one call or in its three moments for the Arena |
| `lib/sol-y-sombra/contest.ts` | One turn in the Recortes: four moves, the jury's score out of ten, variety, the vault's rising risk, the meter |
| `lib/sol-y-sombra/bulls.ts` | The bulls' bills: quality, two tells, an extra habit for the races and the dodges, what each habit does per tradition, the free draw |
| `lib/sol-y-sombra/season.ts`, `career.ts` | The season's fifteen events, tiers, goals, crews and rivals; the Career's state and what an event's outcome does to it (pure) |
| `lib/sol-y-sombra/daily.ts` | The Daily: the day's tradition, bull and seed; its line and share text |
| `lib/sol-y-sombra/arenaTimings.ts` | The Arena's windows and judgements for the sweep, the vault and each recorte |
| `lib/sol-y-sombra/seasonBots.ts` | Bots for the Course and the Recortes, and a runner that plays any afternoon of the season, Classic or Arena, for the checks |
| `lib/sol-y-sombra/progress.ts`, `awards.ts` | Settings, records per play style (each tradition's within them), the Career, the Dailies, the terminal's tally; keycaps and the Career's and the Daily's bookkeeping from a finished afternoon |
| `lib/sol-y-sombra/plaza.ts` | The bullring as a place: sand, barrier, burladeros, gates, rows, gallery, roof, and the sun's patch on the sand |
| `lib/sol-y-sombra/crowd.ts` | About 3,700 spectators as numbers (rise, arms, wave), and thrown flowers and hats |
| `lib/sol-y-sombra/arena.ts`, `arenaBot.ts` | The Arena's pass in its own frame (pace by pass number, the sweep's judgement, `timingFor`), the two-press finish, and a bot with a person's reaction time for the balance check |
| `lib/sol-y-sombra/rig/` | The rig (next section) |
| `components/sol-y-sombra/SolYSombra.tsx` | The game in its `GameShell`: one canvas, the menu, an afternoon, the terminal, records, settings |
| `components/sol-y-sombra/play/afternoon.ts` | A corrida's sequence: asks the engine, plays the beats, says what the HUD shows |
| `components/sol-y-sombra/play/sequence.ts`, `courseAfternoon.ts`, `recortesAfternoon.ts` | The Course Camarguaise's and the Recortes' sequences on a shared base (beats as promises, the Arena's presses judged on the ring's clock) |
| `components/sol-y-sombra/play/TraditionScreen.tsx`, `TraditionHud.tsx`, `traditionIcons.tsx`, `ContextResults.tsx`, `useRingSound.ts` | Their HUD: the bill, what's on the horns, the jury, the crowd, the cards, the press pad, the results with a Career event's report or the Daily's line |
| `components/sol-y-sombra/career/` | The season board and an event's card, your crew, the poster wall and its printing (`posterArt.ts`) |
| `components/sol-y-sombra/play/CorridaScreen.tsx` and `Hud`, `Choices`, `Verdict`, `icons` | The HUD: the bull's bill, the crowd's meter, the cards, the dial, keys, results |
| `components/sol-y-sombra/scene/stage.ts` | `CorridaStage`: a ring, the crowd, the director and a style; beats as promises; sound events |
| `components/sol-y-sombra/scene/director.ts` | Where the camera stands for each beat (the poster) |
| `components/sol-y-sombra/scene/cinematic.ts` | The 3D style's film crew: establishing, tracking, orbit and crowd shots round each pass |
| `components/sol-y-sombra/scene/arenaCamera.ts` | The Arena's still camera behind the matador's shoulder |
| `components/sol-y-sombra/scene/useCorridaStage.ts` | The stage, its clock and freezing; the painter for the chosen style on its own canvas element, swapped in place |
| `components/sol-y-sombra/play/ArenaControls.tsx` | The Arena's press-and-hold pad, its line, and the two-press finish |
| `components/sol-y-sombra/styles/style.ts` | The style interface and the frame every style draws |
| `components/sol-y-sombra/styles/poster/` | The Vintage Poster: palette, plaza and crowd painters, the frame and lettering, the painter |
| `components/sol-y-sombra/styles/stylized3d/` | The Stylized 3D style (next sections): `Stylized3DStyle`, `sculpt/`, `people/`, `bull/`, `plaza3d`, `sand3d`, `crowd3d`, `props3d`, `environment`, `post`, `textures`, the sculpting workers |
| `components/sol-y-sombra/render/` | Style-neutral drawing helpers: the camera, the matador's and the bull's figures, shapes |
| `components/sol-y-sombra/sound.ts` | Every sound, synthesised |
| `components/sol-y-sombra/Terminal1970s.tsx` | 1970s mode |
| `components/sol-y-sombra/lab/`, `hero/`, `app/sol-y-sombra/lab/` | The motion lab, the hero frames and the lab's scenes (`/sol-y-sombra/lab`) |

## State machines

The game's screens:

```mermaid
stateDiagram-v2
    [*] --> Menu
    Menu --> Afternoon: Enter the ring
    Menu --> Career
    Career --> EventCard: an event
    EventCard --> Afternoon: Enter the ring
    EventCard --> Career: Esc
    Career --> Posters: the poster wall
    Posters --> Career: Esc
    Career --> Menu: Esc
    Menu --> Afternoon: Daily
    Afternoon --> Career: Back to the season (a Career event)
    Menu --> Terminal: 1970s mode
    Menu --> Records
    Menu --> Settings
    Afternoon --> Menu: Game menu / Esc from results
    Afternoon --> Afternoon: R, another afternoon
    Terminal --> Menu
    Records --> Menu
    Settings --> Menu
```

An afternoon (`play/afternoon.ts`):

```mermaid
stateDiagram-v2
    [*] --> Intro: paseo, the bull enters, the crews work
    Intro --> Choose
    Choose --> Passing: 1, 2 or 3 (Classic)
    Choose --> Charge: 1, 2 or 3 (Arena)
    Charge --> Passing: the cape swept, or the last moment passed; the corrida rolls
    Choose --> Confirm: K before the third pass
    Confirm --> Choose: Esc
    Confirm --> Truth: K / Enter
    Choose --> Truth: K
    Passing --> Choose: clean or close
    Passing --> Down: gored
    Passing --> Verdict: seriously gored (helped to the infirmary)
    Down --> Passing: get up (rise, then back to passes or the finish)
    Down --> Verdict: retire (helped off)
    Truth --> Finishing: 1 or 2 (Classic)
    Truth --> Presses: 1 or 2 (Arena)
    Presses --> Finishing: the aim, then the go
    Finishing --> Verdict: the bull rests (the crowd rises, a salute)
    Finishing --> Truth: a miss
    Finishing --> Down: gored
    Finishing --> Verdict: third miss (the bull goes back to the pens)
    Verdict --> After: the needle lands
    After --> Results: the bull goes home; silence, a bow, a lap or the shoulders
```

A Course Camarguaise (`play/courseAfternoon.ts`); the Recortes (`play/recortesAfternoon.ts`) is the same shape with a site walk before each move and one press in the Arena:

```mermaid
stateDiagram-v2
    [*] --> Intro: the salute, the trumpet, the bull
    Intro --> Choose
    Choose --> Running: 1, 2 or 3 (Classic): the engine rolls the whole raset
    Choose --> Jog: 1, 2 or 3 (Arena): the bull's run rolled first
    Jog --> Sweep: the run begins
    Sweep --> Vault: Space (or the last moment): the snatch rolled
    Vault --> Running: Space (or the last moment): the boards rolled
    Running --> BackIn: rasets left
    BackIn --> Choose
    Running --> Verdict: the quarter hour up, the horns bare, or a second catch
    Verdict --> After: the needle lands
    After --> Results: the bull trots home (to the band, if honoured); a bow
```

## The engine

`Corrida` (`corrida.ts`) is seeded with the kit's RNG; the same seed and the same choices give the same afternoon. Each method checks the phase it may be called in and throws otherwise.

- **Odds are shared.** `moveOdds`, `finishChance` and `verdictOdds` return exactly what `makePass`, `tryFinish` and `decide` roll against. The cards call the same functions. The check script measures the engine against the cards over 20,000 passes.
- **The meter** (`verdict.ts`) adds bravery, artistry, the bull's credit, the risk taken, the finish and courage. The crowd's one roll lands within 3.5 of the meter's total; thresholds 8, 15, 22 separate silence, applause, a lap and the shoulders. Without a finish that worked the award is capped at applause.
- **Balance** is tuned in `rules.ts` and held by `scripts/check-sol-y-sombra.ts` against the bots in `bots.ts`: careful play is seldom hurt and earns applause; bravery fills the meter; every draw of bull and crews can reach the shoulders (the best bot does so at least 45% of the time in every draw). The numbers are in [NOTES.md](NOTES.md).
- **The 1970s program** (`original.ts`) is a separate module: `OriginalBull.start()` and `answer(typed)` return events the terminal words. `Mends` (comparison only) switches off each quirk to measure what it changed.
- **The Course Camarguaise** (`course.ts`) follows the same rules: `rasetOdds` is what `raset` rolls. A raset rolls in the order things happen: the bull's run first (does it follow him to the boards, and if so does it go over them after him: its own nature, so the ring can lay the run out), then the snatch, then the catch, which can only happen at the boards (the card's chance is the whole of it, so the roll is made against the chase). `beginRaset`, `sweepHook` and `finishRaset` are those moments one by one, for the Arena; `raset` calls all three.
- **The Recortes** (`contest.ts`): `moveOdds` and `moveScore` are what `makeMove` rolls and pays. Both new engines feed the same crowd's roll (`verdict.ts`) with their own meters and award names (`TRADITIONS[id].tiers`).
- **The Career** (`season.ts`, `career.ts`) is bookkeeping round the engines: an `Outcome` from any tradition, `goalMet` against the event's goal (and the rivals' results drawn from the attempt's seed), `afterEvent` for the reputation (each event's best, once), the tiers it opens, the crews it brings and the poster it keeps. The Corrida plays a Career event through `Corrida`'s existing setup (the event's bull, your crews); nothing in its rules changed.

## The rig

Everything in `lib/sol-y-sombra/rig/` is plain TypeScript, unit tested, and draws nothing. Distances are metres, y up, a body's frame is x forward, y up, z right; a heading turns left as it grows.

- **People** (`human.ts`, `feet.ts`, `performer.ts`, `torero.ts`). A body is solved each tick from an `Intent` (heading, weight, crouch, hips, chest, arch, where the eyes look, where each hand goes) over its two feet. Feet move only inside booked steps (`Footwork`), so planted feet can't slide; a step peels off the toe, swings and lands heel first, with matched speeds at the joins. Two-bone IK with a soft reach places legs and arms. A `Performer` adds weight that travels from foot to foot with mass and a gaze that turns only so far. A `Torero` is a performer with a cape, knee tassels and shoulder fringes.
- **Acts** (`acts.ts`) are what a person is doing: watching (turning the feet when the bull goes round), walking or jogging to a spot, walking a route, sitting where the horn put him, getting up and picking up the cape, helping a hurt man off or being helped, saluting, bowing. Each books its steps when made and answers with an intent and a grip every tick. A new act blends in over half a second from wherever the last left the body.
- **The pass** (`choreography.ts`, `Pass`) is planned whole the moment it begins: the bull's run (`planTrack`: a path that aims at the cape, passes at the move's distance, curls away, brakes, turns on the hindquarters), then the cape's sweep a set angle ahead of the horns, the body's turn with it, and the footwork. Outcomes from the engine shape it: a close call brings the line in; a goring brings it in further and throws the matador; a finish that works ends with the bull lying down.
- **The barrier** (`barrier.ts`) is the one place that says where the sand ends (next section).
- **The bull** (`bull.ts`) is steered like a carriage and trailer: the withers go where the cue says, the hips follow at the body's length. A gait clock (walk, trot, gallop, blended by speed) times the legs; hooves land where the shoulder or hip will be and stay put. Moods (head carriage, braking, arousal, rest) ease through springs. `bullActs.ts` holds what it does between passes: watch, run a route, lie down, get up.
- **The cape** (`cloth.ts`) is a 17 × 12 Verlet cloth: stretch, shear and bend links, air drag on each face, wind, pinned to the fists with weights (a hand taking hold gathers the cloth rather than yanking it), colliding with the bodies and the horns.
- **A late goring** (`Pass.amendToGoring`, `Ring.amendPass`): the Arena decides a pass's outcome only when the cape is swept. A pass planned clean can become a goring while the horns are still coming: the bull keeps its line and hooks, the footwork still to come is dropped and the matador is thrown as in a planned goring. The decision is in [ADR 0036](../adr/0036-sol-y-sombra-stylized-3d-and-arena.md).
- **The athletes** (`athletics.ts`): a run books running strides (off the sand at once, a flight phase, a foot down for no more than a leg's reach of travel) and carries the body by momentum (`Intent.carried`); a leap books both feet at once and carries the body on a parabola.
- **The Course Camarguaise** (`camargue.ts`): the `Raset` act (person and bull together: the bull's lunge and chase planned first, the run timed to cross its head as it lunges, the hook's sweep, the sprint, the vault over the barrier; the rosette and the strings from the bull's pose), `BackIn` (walking along the passage clear of the bull first if it stands near, then over), and `rasetLine` (the run laid from the raseteur's own side, and well away from the bulls' door when the bull will go over after him).
- **The Recortes** (`recortes.ts`): the `Recorte` act (quiebro, spin, leap, full vault), its bull's line passing at the move's distance and its jumps timed from the bull's head.
- **Caught** (`acts.ts`, `Tumble`): down on the sand, a moment shaken, up again; behind the barrier for a raseteur caught going over.
- **The bull's leap** (`bullLeap.ts`, `BullLeap`): scripted whole, the one declared exception to the bull's barrier rule (`BullAct.overTheBarrier`): a gather at the boards, the jump at a slant with each end lifted and its legs tucked as it crosses (`BullDrive.leap`), a canter along the passage, and back in through the opened door on one straight slant.
- **People over the barrier** are an act's say-so too (`Act.overTheBarrier`): the raseteur's vault, the way back in, a catch in the passage.
- **The ring** (`ring.ts`) holds the matador, two crew, the bull and the dust, and plays **beats**: a pass (by anyone), a fall, getting up, being helped off, siting the bull, the paseo, the bull's entrance and exit, the crews' work, a salute, a bow, a lap. A beat hands acts to people and the bull, and says when it is over. The ring also chooses where the crew wait (away from the action) and sends them to the matador when he's down. It swings the bulls' door (`toril`, 0 shut to 1 open, while the bull coming in or going out is within 6 m of it), tells the bull which barrier holds it (none in the pens, the boards with the door's gap during the entrance and the exit, the boards otherwise), and notes each meeting with the boards (`boardsHit`, `knocks`), throwing sand up off them. `cloth: false` leaves the capes, tassels and fringes out, for checks that play many whole afternoons.

### The barrier

`lib/sol-y-sombra/rig/barrier.ts` holds the rule and the behaviour, so every play style, tradition and style shares them and a seeded afternoon replays exactly.

- **Where the sand ends.** `barrierAt(azimuth)` is the boards (`PLAZA.ring`) or a burladero's face (`BURLADEROS` in `plaza.ts`). `clearance(point, torilOpen)` measures from there; with the door open, its gap and the way to the pens count as open ground, measured from its posts. The bull is the box `BULL_BODY` round its withers and hips (`bullOutline`, `bullClearance`); a person a circle of `PERSON_RADIUS`.
- **The bull meets the boards.** `keepOffTheBoards`, called by `planTrack` for every run (passes, crew passes, the entrance and the exit, any `BullRun`), leaves a run alone unless it closes on the boards nearer than 32 cm; then it steers the bull from a braking distance before: along the boards on the side it leans to (head-on, its `lean`, from the bull's hooking tell), braking as it turns, round them, and back onto its plan once the plan leads into open sand. One run in four it reads them late and slides along them (the knock). It returns a `BoardsMoment` (when, where, how hard, which side, a hook or not, a burladero or the planks) that the cues turn into the hook at the boards (`boardsHook`) and the ring into sand and the stage's events. `turnClearOfBoards` sends a turn on the hindquarters the long way round when the short way would swing the head into the boards.
- **The last resort.** `slideAlongBoards`, in `Bull.step`, keeps the same rule for whatever the bull is cued, taking away the outward part of its motion (`Bull.slid` counts the ticks it acts: none, in every check). The softer parts are `bull.ts`'s: the boards stop a head turned towards them, the tail brushes along them, a hoof lands short of them.
- **People.** `personSpot` stops anyone walking to the boards short of them, or of a burladero.
- To change how the bull takes the boards: the constants at the top of the steering section (`RUN_GAP`, `TURN_GRIP`, `BRAKE_GRIP`, `ALONG_SPEED`, `LATE_ONE_IN`, `LATE_READ`); to change the bull's size against the boards, `BULL_BODY` (measured, see NOTES).

## Play styles, traditions and styles: how to add one

- **A play style** (`lib/sol-y-sombra/playStyles.ts`) decides how the player acts: Classic picks cards; the Arena hands the engine a timing quality, a multiplier on the odds Classic rolls (`makePass(move, timing, nerve)`, `sweepHook(sweep)`, `finishRaset(escape)`, `makeMove(move, timing, flair)`), judged on the ring's own clock (`arenaTimings.ts` for the new traditions: the sweep at the crossing, the vault at the takeoff, each recorte's own moment). A free afternoon, a Career event and the Daily are all played in the style the settings name. To add one: an entry in `PLAY_STYLES`, its branch in each sequence and its controls on the screens. Records are kept per play style.
- **A tradition** (`lib/sol-y-sombra/traditions.ts`) decides what the afternoon is for. Each has its engine (`corrida.ts`, `course.ts`, `contest.ts`), its sequence and screen, its award names, and the ring beats its moves need (`raset`, `back-in`, `recorte`, planned like a pass); the crowd's roll, the ring and both styles are shared. To add one: its engine with odds the cards can show, its entry in `TRADITIONS`, its beats in the rig, its sequence on `play/sequence.ts`, and a goal kind in `season.ts` if the Career should use it.
- **A style** (`components/sol-y-sombra/styles/style.ts`) draws a `RingFrame`: the people's skeletons and costumes, the bull's pose, the capes' cloth, dust, the crowd, the light and the lettering. It implements `RingStyle` (`resize`, `paint`, `dispose`); `createStyle(id, canvas, quality)` makes it, asynchronously (the 3D style loads three.js and sculpts first), and `CorridaStage.setStyle` swaps it without touching the ring. Each style draws on its own canvas element, since a canvas that has drawn 2D can't draw WebGL. The Vintage Poster is a `PosterPainter` on Canvas 2D; the Stylized 3D style is a WebGL `Stylized3DStyle` drawing the same frame. Nothing in the engine or the rig changes, and `check:sol-y-sombra` proves the results identical in both.

## Drawing

- **The camera** (`render/camera.ts`) is a pinhole projecting the rig onto the canvas; the director (`scene/director.ts`) aims it once per beat and holds it: a pass three-quarters on from the side the bull doesn't take, a fall from a little way off, the crowd from behind the matador, the lap from the middle of the ring. A spot beyond the barrier is pulled onto the sand.
- **The poster** (`styles/poster/`): `palette.ts` has the light (afternoon) and dark (evening festival) inks, one colour per surface for sun and for shade; `plazaPainter.ts` paints the bowl layer by layer from the outside in (the order that overlaps correctly from anywhere on the sand), one path per colour; `crowdPainter.ts` stamps the spectators; `frame.ts` draws the paper, the rules, the title, the ribbon and the stamped name; `PosterPainter.ts` composes the picture, sorting figures, the bull, capes, thrown flowers and dust by depth, inks across the shadow line in the shade's colours, and draws the nearest figures over the frame at big moments. The sky, stands, crowd and sand are cached in their own canvas, repainted when the camera moves or twelve times a second for the crowd. The bulls' door swings open as the bull comes and goes, by the ring's `toril`, repainted in tenths of its swing; a knock on the boards springs a fan of ink strokes off the planks for half a second (`knockItems`).
- **Figures** (`render/matadorFigure.ts`, `bullFigure.ts`) turn skeletons and poses into outlined shapes; styles give them colours (`styles/poster/dress.ts` for the crew's suits).
- **The HUD** is HTML over the canvas: `play/play.module.css` places the cards inside the poster's window using `--u`, the poster's own unit, which the stage sets as it sizes the canvas.
- **Motion**: reduced motion keeps the crowd still, turns off slow motion and cuts the long walks short (`CorridaStage.cut`).

## The Stylized 3D style

`styles/stylized3d/Stylized3DStyle.ts` draws the `RingFrame` with three.js, loaded only when chosen.

- **Sculpted bodies.** `sculpt/field.ts` builds shapes as distance fields: lofts of cross-sections whose radii follow monotone curves along a smoothed path (the calf, the waist, the bull's morrillo and tucked flank), ellipsoids, round cones, and smooth unions and carves. `sculpt/surfaceNets.ts` meshes a field on a narrow-band grid (watertight by construction), slides each vertex onto the surface and takes the gradient as its normal, eases back any fold, and averages the normals. `sculpt/skin.ts` weights each vertex to the bones of the surfaces it lies near, so joints bend like flesh. The people (`people/humanSculpt.ts`: body, the chaquetilla as its own shell, head, hair, montera, hands) and the bull (`bull/bullSculpt.ts`: hide, legs, head in planes, horns, tail, cloven hooves) are sculpted in their rig's rest pose by a pool of Web Workers (`sculptPool.ts`, about a second), once per visit.
- **Bones.** `sculpt/bones.ts` aims a skeleton from the rig's joints every frame: each bone starts from a rig orientation or its parent's (carried from the rest pose, so forearms never wrap), swings the shortest way onto its joint and stretches to reach it; limb bones turn to face their bend. The same recipe gives the bind pose. 19 bones for a person (`people/humanRig.ts`), 37 for the bull (`bull/bullRig.ts`). Nothing is rebuilt per frame: the GPU skins.
- **Painted per pixel.** Each mesh's `position` is a point of the rest body, so the shaders (`people/suitMaterial.ts`, `bull/hideMaterial.ts`) know the garment or the part of the hide from there: stockings, breeches with braided alamares, sash, shirt and tie, the jacket's silk with gold braid along every edge and seam, sequins tilted one by one; skin with lips and brows; the bull's coat lying back along the body, the curly forehead, the wet muzzle, horns pale to dark, sweat and dust as the fight goes on, the breath swelling the barrel. Every relief is a code-made height map turned into normals by screen-space derivatives (`textures.ts`).
- **The ring.** `plaza3d.ts` (planked barrier, burladeros, the gate's tunnel by interior mapping, a plain stand-in drum that throws the stands' shade; the bulls' door, `swingToril`: one leaf hinged in a gap in the boards, the way to the pens painted into the wall behind it, and in the evening the pens' lamp, `pensLamp`, and its pool of light; the boards that shake where the bull knocks them, `shakeBoards`, in the vertex shader of the planks, the burladeros and the door), `sand3d.ts` (raked relief, damp edge, prints that stay), `crowd3d.ts` (instanced people in builds and dresses with straw and flat hats, two-coloured fans, mantillas and flowers, polka dots near the sand, turned and resting each their own way, standing and cheering in the vertex shader), `props3d.ts` (the cape, dust, roses and hats).
- **Light.** The sun throws real shadows; `environment.ts` renders the ring from its middle into a prefiltered environment map once per appearance; the evening has a moon and four floodlights. `post.ts`: GTAO on the ring's own surfaces (medium, high), applied in the grade; half-size bloom; the filmic curve; a grade and vignette; SMAA (FXAA on low). No multisampling: every later pass would have to resolve it.
- **Quality** (`low`, `medium`, `high`): pixel ratio, shadow-map size, occlusion and its samples, antialiasing.

## Sound

`components/sol-y-sombra/sound.ts` synthesises everything on the kit's effects bus (and for the Course Camarguaise three trumpet calls, the band's tune, the crowd's whistles and clapping in time, a wooden knock for hands and feet on the boards; before a full vault, a held breath of strings rising to the jump), so the top bar's mute and volume apply: the crowd's bed (noise that brightens as it swells), cheers, the wordless "olé" (noise and a low buzz through vowel formants gliding from o to e), the stands' gasp at a hard knock, hoofbeats (low thumps, louder at speed), the bull's snort before a charge, the cape's swish, a soft thud for a fall, the boards (hooves scraping, the planks' hollow knock and rattle), the bulls' door (the hinge's groan, the bang as it shuts), and a short brass figure of our own for the paseo and the honours. The stage reports the moments (`StageEvent`: a hoof down, the closest moment of a pass, the cape whipping past a speed, the bull meeting the boards, a gasp, the door); the screen turns them into sound. The game's own switch is in the settings.

## Kit integration

- **Manifest**: `lib/sol-y-sombra/manifest.ts` (id `sol-y-sombra`, nineteen keycaps, two secret; `daily` with its epoch, so the Hall's Today strip lists it).
- **Shell**: the afternoon reports itself with `usePlayScreen` (pause item "Start a new afternoon"; leaving asks first once a pass has been made); results through the kit's `Results` (R another afternoon, H the Hall).
- **Progress**: `progress.ts` keeps `anykey.sol-y-sombra.save` (version 1, older saves filled in by `normalise`): settings, records per play style (the Course's and the Recortes' inside them), the Career, the Dailies by date (the kit's progress bridge counts them towards the streak), the terminal's tally. Keycaps are added by `awards.ts` inside `updateProgress` and reach the Keyring through the kit's progress bridge; a finished afternoon counts as played, and a lap or the shoulders as won.

## Tests

| What | Proves | Run |
|---|---|---|
| `tests/unit/sol-y-sombra-engine.test.ts` | The 1978 formulas and quirks; the Classic rules case by case | `npx vitest run tests/unit/sol-y-sombra-engine.test.ts` |
| `tests/unit/sol-y-sombra-rig.test.ts` | No foot or hoof slides; no joint jolts; horns clear of the body; cloth stable; IK exact | `npx vitest run tests/unit/sol-y-sombra-rig.test.ts` |
| `tests/unit/sol-y-sombra-barrier.test.ts` (with `sol-y-sombra-afternoons.ts`, whole afternoons on the rig) | A bull run at the boards at a walk, a trot and a gallop, at a burladero, at the toril open and shut never crosses and runs along them; seeded afternoons in both play styles never put the bull off the sand but through the open door; nobody stands in the boards | `npx vitest run tests/unit/sol-y-sombra-barrier.test.ts` |
| `tests/unit/sol-y-sombra-sculpt.test.ts` | Every sculpted mesh closed, facing outward, fully skinned; every bone's tip on its joint within 1 mm through a programme; the Arena's late goring throws him in time and refuses after | `npx vitest run tests/unit/sol-y-sombra-sculpt.test.ts` |
| `scripts/check-sol-y-sombra.ts` | The 1978 numbers, the cards against the engine, the bots' bands, every draw winnable, the Arena bot's band at both paces, one afternoon's passes identical in both styles; every Career event met by the bots in Classic and the Arena, each of the next ninety Dailies winnable, and a course and a turn identical in both styles | `npm run check:sol-y-sombra` |
| `tests/e2e/sol-y-sombra.spec.ts` | Afternoons by mouse and keyboard, a goring and getting up, retiring, the infirmary, the early truth, pausing and leaving, the terminal, settings; an Arena afternoon by keyboard and its ways out; the Arena's cape luring the bull into the boards by mouse in both styles (the canvas's `data-knocks`); the bulls' door opening in 3D for the entrance (`data-toril`); switching to the 3D style mid-afternoon and back; changing the 3D quality | `npx next build`, then `npx playwright test --config playwright.sol-y-sombra.config.ts` (port 3221) |
| `tests/unit/sol-y-sombra-traditions.test.ts` | The Course's attributes in order and their prizes, the sponsors, the odds as rolled, catches only at the boards and one leap a course; the jury's scores, the vault's rising risk, a turn's end; goals of every kind, reputation counted once, tiers and crews and posters; the Daily's rotation and share text; a raset after a jog run upright; the bull's leap over the cap and home through the door with no slide | `npx vitest run tests/unit/sol-y-sombra-traditions.test.ts` |
| `tests/e2e/sol-y-sombra-traditions.spec.ts` | A course by mouse and a turn by keyboard to their results; a course in the Arena by Space; a Career event saved and found after a reload, its poster on the wall; the Daily played, shared and marked done; the ways out of a course | as above (the config runs both specs) |
| `tests/shots/shots.spec.ts` (Sol y Sombra block) | Screenshots of every screen in both appearances at 1280 × 720 and 1920 × 1080 | `npm run shots` |

`?seed=` in the address replays an afternoon (the e2e tests use it); `/sol-y-sombra/lab?scene=gored|help|retire|finish|miss|paseo` plays the beats between passes on their own; `/sol-y-sombra/lab?shot=veronica|crowd|arena-close|portrait|barrier|toril&style=3d&quality=…` shows a hero frame in 3D; `/sol-y-sombra/lab?characters=1` is the character lab (the matador and the bull on a turntable of sand); `/sol-y-sombra/lab?arena=1` is the Arena's 2D feel prototype.

## Known limits

- The bull's legs fold and unfold when it lies down, but it doesn't roll its weight onto one hip as a resting bull would.
- The crew carry their capes in front or gathered over an arm; they never fold them.
- The hurt matador walks between his helpers; nobody is carried on a stretcher.
- Figures are drawn over the cached stands, so on the poster a bull in the bulls' doorway is drawn over the barrier rather than behind it; the stage leaves it out while all of it is behind the wall.
- The bull keeps off the boards but not off the people: a run turned along the boards before it has passed the matador is rare (see NOTES), and nothing steers it round a man standing between it and the boards.
- The crew never slip behind the burladeros; they wait at their posts.
- One matador, one bull per afternoon; a real corrida has six bulls and three matadors.
- A Career poster prints the moment's one woodcut (the hero shot) under each event's lettering, as old printers did; two posters of the same moment show the same picture.
- The bull's leap always ends through the bulls' door; a leap near the door goes the long way round the passage (the run is laid away from the door, so this is rare).
- A recortador's turn is one man; the contests' other recortadores appear only as names and scores on the table.
- 3D: an Arena goring follows the bull's clean line, so the horn's last centimetres are implied by the hook; the 3D crowd cannot be thinned by the camera, only by the stands setting; on an integrated GPU medium runs at about 35–40 fps at 1080p (see NOTES).
