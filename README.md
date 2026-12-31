# Any Key

**Old code. New tricks.** Any Key is a hall of classic BASIC programs from the early '80s, rebuilt
for the web and for people who were born decades after them.

Every program gets a new look, new controls and new ideas, while keeping what made the original
fun. Each one also ships with six docs, readable in its Story tab: about the game, how to play, how
the original worked, what we changed, how we rebuilt it, and the lab notes.

## The Hall

The home page is the Hall, where you pick a program. It comes in three styles, and visitors can
switch between them at any time (the choice is remembered):

| Style | Idea |
| --- | --- |
| **Wall** | A bento wall of bold tiles with a live preview on each program card |
| **Keyboard** | A mechanical keyboard on an oak desk, with a small living world on top of every key that has a game. Press the letter to fly in, Enter to play |
| **Device** | A chunky handheld player: program cartridges, a rotary knob, a tiny screen |

Every page supports light and dark themes, works with keyboard and touch, and calms its motion
when the system asks for reduced motion. Press any letter key on the Hall and see what happens.

The Today strip under the Hall's top bar is one line of emblems, one for each game with a daily,
ticked once you have played it today.

## The Keyring

Every achievement in every game is a keycap. Earn one and it drops onto a little key ring in the
corner of the screen, wherever you are. The Keyring page (`/keyring`: the Keyring button in every
top bar, or K in a game) hangs all of them
on one ring you can spin, with your level (twelve of them, from Home Row to Escape Artist), XP
(common keycaps 10, rare 30, legendary 80, a finished daily 5), this week's daily streak and every
keycap still to earn. It also holds Settings and "Forget my data", per game or for everything.
Nothing leaves your browser: there are no accounts and no servers.

## Finding your way

Every game works the same way (`docs/NAVIGATION.md`):

- **← Back to the Hall** sits on every game menu; Esc there goes back to the Hall, and the browser's
  Back button works everywhere.
- During play there is a pause button with an Esc hint. The pause menu always reads Resume, the
  game's own items, How to play, Settings, Game menu, Back to the Hall.
- Results always end with Play again (R), Game menu and Back to the Hall (H).
- Leaving a round in progress asks first.
- In a game, `?` opens the shortcuts, K opens the Keyring, and the Story tab (`#story`) holds the
  game's docs.

## Programs

| Program | Based on | Status |
| --- | --- | --- |
| **Bop Box** (`/music`) | `MUSIC.BAS`, IBM, 1981–82 | Playable |
| **Stickler** (`/stickler`) | `23MTCH.BAS`, Bob Albrecht / People's Computer Company, DEC 1973 | Playable |
| **Outta Here** (`/outta-here`) | `ESCAPE.BAS`, author unknown (TRS-80), c. 1980 | Playable |
| **Don't Crater** (`/dont-crater`) | `LANDER.BAS`, Simutek (TRS-80), 1979 | Playable |
| **Two Humps** (`/two-humps`) | `DESERT.BAS`, IPCO Personal Computer Owners Group (IBM PC), 1982 | Playable |
| **Same Trick Twice** (`/long-memory`) | `AWARI.BAS`, Geoff Wyvill / Creative Computing, 1978 | Playable |
| **Over / Short** (`/over-short`) | `GUNNER.BAS`, Tom Kloos / Creative Computing, 1973, and its IBM PC remake `CANNON.BAS` | Playable |
| **Ten Turns in the Pit** (`/ten-turns`) | `RABBIT.BAS` (Man-Eating Rabbit), Philip Stanway / Creative Computing, 1979 | Playable |
| **Sol y Sombra** (`/sol-y-sombra`) | `BULLFGHT.BAS` (Bull), Creative Computing, 1978 | Playable |
| **Dart Dare** (`/dart-dare`) | `BULLSEYE.BAS` (Bullseye), David H. Ahl / Creative Computing, 1978 | Playable |
| **Flipwire** (`/flipwire`) | `FLIPFLOP.BAS` (Flipflop), Michael Cass / Creative Computing, 1978 | Playable |
| **The Great Remainder** (`/great-remainder`) | `NICOMA.BAS` (Nicoma) and `CHIEF.BAS` (Act 3's arithmetic), Creative Computing, 1978 | Playable |
| **Mugwump & Co.** (`/mugwump-co`) | `MUGWUMP.BAS` (Mugwump), Bob Albrecht / People's Computer Company, 1973, with Hurkle and Snark | Playable |
| **Hold the Hill** (`/hold-the-hill`) | `ARTILL.BAS` (Artillery), Joe Lipska / Portland IBM PC Club, 1982 | Playable |
| **Five Tanks** (`/five-tanks`) | `2077-A.BAS` (Tank), Danny Y. and Julian M. / International PC Owners, c. 1983 | Playable |
| **Pane & Simple** (`/pane-and-simple`) | `PONGPONG.BAS` (Pong-Pong), Ed Davis, 1982 | Playable |

### Bop Box

Eleven tunes from the 1981 PC, as the 1981 program played them or complete, each playable in twelve
styles: Orchestra, Pop, Jazz, House, Dangdut, Koplo, Lo-fi, Hip-hop, Solo (18 instruments), PC Speaker
’81 (the 1981 beeps, recreated), an AI Remix composed by Claude in a different genre for
every tune, and the Original Score: Gounod, Sousa and Mozart played part by part from their own full
scores. Watch it as sheet music, falling notes, Indonesian numbered notation (*not angka*), a stage
full of musicians, or Live: performers drawn for every style (an orchestra, a dangdut orkes, a DJ, a
breaker, a robot producer, the 1981 computer, a lo-fi rooftop) playing every note you hear. Download
any arrangement as MIDI or WAV. The docs in `docs/music/` explain the
original and the rebuild.

### Stickler

Take 1, 2 or 3 sticks; never the last one. The 1973 mind game *23 Matches*, rebuilt with Sparky (an
opponent who is a stickler for rules), a coach that teaches the secret, a ten-table ladder ending in
the Marienbad 1-3-5-7 puzzle, a shareable daily puzzle, Handfuls (take 2–3, 3–5 and more, ending in a
sweep), two-player mode, fourteen achievements, three
stick styles (matches, glow sticks, candy) and a 1981 mode that plays exactly like the original on a
PC. The docs are in `docs/23mtch/`.

### Outta Here

The walls grow while you hesitate. A tiny TRS-80 game from around 1980, in which an asterisk has to
reach the exit while blocks fall whenever you stop pressing keys, rebuilt with wood to push, glass
to bomb, a Mega bomb to find that breaks stone, chain bonuses and four chasers (a Bouncer, an
Eraser that follows your trail, a Glitch that hunts you and, on Hard, a Copycat that comes after
you with your own tools). The original's bugs became tricks: the edge tunnels and the hiding place
under the keyboard. Play a Run on Chill, Normal or Hard, thirty Screens on five old computers, a
shareable Daily Escape, two-player Versus on one keyboard, or the 1980 mode, which runs the original
address by address, crash included. The docs are in `docs/escape/`.

### Don't Crater

Fall from orbit at 5,000 km/h and land like a feather. The 1979 TRS-80 descent simulator, rebuilt with
four worlds drawn like travel postcards (Earth, the Moon, Mars and the metal asteroid Psyche), where the
light theme is the day side and the dark theme the night side. Fly it live with a throttle lever and
time warp, or in the original's ten-second turns with a predicted path; learn the "hoverslam" from the
burn guide and the flight recorder, or fly by eye with the landing assist's green (5 km/h) and amber
(20 km/h) lines; take on ten missions and a shareable Daily Drop; tilt the lander in Free Flight and
steer across generated terrain to a marked flat (or a drifting barge off Earth's coast) without tipping
over; design the flag your astronaut plants; or play the 1979 mode, which runs the original's
arithmetic turn for turn, quirks included. A fuel setting (Generous, Standard, Tight) applies to every
mode but 1979. The docs are in `docs/lander/`.

### Two Humps

Forty miles across the real Gobi on a Bactrian camel with a mind of its own. The 1982 IBM PC trek,
rebuilt as a painted side-on diorama whose sun follows every turn: the light theme sets off at dawn, the
dark one at dusk under the Milky Way. Choose who is behind you: the Haboob, a wall of sand that never
sleeps; Captain Bluster's rival caravan, which drinks your oases dry; or the Ladle Gang, five pygmy
jerboas who sleep all day, hunt all night and stop for seeds. Every command shows its odds before you
pick it, and when the camel runs on by itself (the original's hidden bug, made fair) you decide whether
to let it run or pull the reins. Play a Crossing on Chill, Normal or Hard, a five-leg Expedition through
Khermen Tsav, Khongoryn Els, Bayanzag, Yolyn Am and a ger camp, a shareable Daily Crossing, or the 1982
mode, which runs the original program turn for turn, bugs included. Nobody gets hurt: lose and you
shelter from the storm or stay for porridge; win and your pursuer comes to the party. The docs are in
`docs/two-humps/`.

### Same Trick Twice

Sow seeds round a carved wooden board against an opponent that learns. The 1978 Awari program noted every
game it failed to win and steered away from those openings the next time; here that mind is the Learner,
and its notes fill a Memory Book that lies open on the table, where you can watch it read before it moves.
Beat it once, then try the same trick twice. Play the 1978 rules, traditional Oware (Abapa) or Kalah against
the Scholar, which searches ahead on Easy, Normal or Hard, or against a friend on one screen; click a pit,
press its number or carry the seeds round by hand; solve a shareable Daily Endgame; or switch to 1970s
mode, which runs the original program turn for turn, its never-cleared score and its crash after the
51st lesson included. The board is drawn in WebGL2: a sunlit courtyard in the light theme, a lamplit table
in the dark. The docs are in `docs/long-memory/`.

### Over / Short

Call an elevation, fire, and wait for the forward observer on the field telephone: over, short, or on target.
One of the first artillery games, from 1973, rebuilt as a painted Great War: the camera rides the shell along its
arc over the fields, the view cuts to the observer's field glasses for the fall of shot, and the report comes in on
a message slip. Play Classic, the 1973 drill of five targets in 18 rounds, or a twenty-mission Campaign that breaks
the textbook formula one chapter at a time: an observer who gives only over or short, an unknown gun, hills and
gales, real air, a moving convoy, a clock, and an enemy battery walking its rounds onto your gun until you move it.
Field Artillery is the full-physics battery: four charges, a line in mils, wind across the line of fire, real
crests, an observer who says "Add 200. Left 50.", ten shoots from a convoy to a bridge by night, and an enemy gun
firing back on its own clock. Two guns face each other across a ridge in the Counter-Battery Duel, against a friend
on the same screen or one of three computer commanders; the Daily Barrage is one shoot a day for everyone; and the
1970s terminals play Gunner and Cannoneer themselves, quirks and all. The docs are in `docs/over-short/`.

### Ten Turns in the Pit

You, a round pit and one very hungry rabbit. Take a step; it pounces, and maybe pounces again, one chance in two,
then one in three, then one in four; last ten turns and a rope ladder comes down. Play Classic, the 1970s game with
its bugs fixed and its luck made fair, or twenty Tactics pits in five chapters, where an arc shows where the rabbit's
next pounce will land and you have rocks, burrows, tunnels, carrots, stones and a bobble hat that saves you once. Or
play Lifeline, fifteen pits where a nervous friend walks the rim with a rope: every cell a rabbit could land on is
painted on the floor, a Knight lands in an L and a Long-ear three in a line, and you have ten turns to reach the rope
before the light goes. Or play the Arena, in real time: run round the pit while the rabbit crouches and its shadow
blooms where it will land, dash under its pounces, and last ten rounds, or as many as you can in Endless. There is a
shareable Daily Pit, proved fair before it is offered, a Daily Arena, and a 1970s mode that runs the original turn for
turn on a green terminal, the bug that drags you to the middle row included. It is all drawn as a picture book in
Canvas 2D: a sunny meadow in the light theme, a moonlit pit with fireflies in the dark. The docs are in
`docs/ten-turns/`.

### Sol y Sombra

A red cape, half a tonne of bull, and a crowd to win over. Each pass you choose a veronica, an outside pass or a
swirl from cards that show their real odds; the bull paws, charges and goes by, and at the closest moment the picture
slows and the stands breathe out an olé. Gored, you get up or retire; when you're ready, the moment of truth, over the
horns or waiting for the charge; then the crowd rolls once, from a meter you watched fill, for applause, a lap of
honour or the shoulders through the great gate. No blood, no death: the bull rests on the sand and walks home. The
matador, his crew, the bull and the cloth cape are a rig moving in 3D, drawn as a 1900s poster come alive: an
afternoon in the light theme, an evening festival under lamps in the dark. The 1970s mode plays the 1978 program
question for question, its inverted assistants and ignored kill choice included. The docs are in `docs/sol-y-sombra/`.

### Dart Dare

Three throws, one average, a lot of nerve. Fast, Controlled and Underarm all average exactly 18 points a dart, as
they did in 1978; what differs is how wild they are. Pick one, stop a needle that swings on an arc with your arm, and
the camera rides beside the dart in slow motion to the board. First to 200, with up to eight friends passing the
dart around one screen, against four rivals who each have their own idea of risk (Clutch plays by the numbers), up a
Sprint ladder of par targets, or in the Daily Dare. The meter is tuned so average timing meets the 1978 chances
exactly and no throw becomes the right answer. The Lantern Festival is a bright fair by day and hundreds of paper
lanterns by night. 1978 mode plays the original on a terminal for up to twenty, with the underarm throw it never
threw and the crash on the eleventh winner. The docs are in `docs/dart-dare/`.

### Flipwire

Every switch is wired to a secret. Press a lever and its lamp changes, and so does another one somewhere; as each
press proves a pair, the frost behind the glass melts along that path and a copper wire lights from end to end.
One switch isn't on the panel at all, and pressing the same lever twice in a row uses a second, different wiring:
both quirks of the 1978 program, made into things to find. Play Classic Wiring against the twelve-press standard,
thirty hand-wired Hidden Circuits in six chapters (pairs, ghosts, echoes, rings, webs and everything mixed), twelve
Light Boards with their wiring in plain sight, or the Daily Wiring; every board is proven solvable and its par
worked out by GF(2) elimination. Four looks: the Brass Switchboard, Neon Tubes, Paper Lanterns and Glow Sea, each by
day and by night. 1970s mode plays the original formula for formula. The docs are in `docs/flipwire/`.

### The Great Remainder

Think of a number. Any number. A stage magician on a lithograph-poster stage asks for its remainders by 3, 5 and 7,
and after a drum roll the number flies out of the brass dials in a gold-dusted arc and lands on a card in the
magician's hand. Then the curtain opens on a cabinet of meshing gears that do the trick, and the magician teaches you
to do it yourself. Five acts of the book of tricks are on stage: Boomerang; Mind Cards, where six cards flare gold
and a brass lock springs open on your number in binary; The Undo Machine, whose liquid runs uphill through valves
that turn into their own opposites; 21 Cards, a deck of curiosities dealt onto velvet banners; and the Liar's Gear,
where two spare gears catch any single lie. Two more are in rehearsal. Pick Madame Vesper, The Old Professor or Kit
Marigold, race the clock in Speed Apprentice, perform for a real audience with a crib only you can see, duel the
magician for a hidden number up to 1,000, solve a remainder riddle every day, or meet the 1978 programs on a
teletype and a printer, fake thinking, missing line and all. The docs are in `docs/great-remainder/`.

### Mugwump & Co.

Something's hiding. Several somethings. Toss a pebble into a marsh drawn in ink and watercolour and coloured rings
spread across the page, each stopping exactly as far away as one hidden mugwump; where a mugwump's rings cross,
fireflies gather. Plant a weathervane and it spins, settles towards the hurkle, and the ground it rules out fades
away as if erased. Every find peeks out and is sketched into a naturalist's Field Journal, whose pages fill in as you
find more. The 1970s rules, distances rounded honestly, on 10×10, 15×15 or 20×20, with a shy variant; by morning
and by night. Snark's lantern and two new creatures are next. The docs are in `docs/mugwump-co/`.

### Hold the Hill

Two field guns face each other across a hill, and before every shot a man picks up his pack and walks out of each
camp. The hill is a painted diorama, cut away at the front to show its turf, topsoil, clay and rock; craters bite
into the layers and go on smoking, by golden hour or under the moon. Lay the gun by angle and speed (typed, on the
arrows, with a slingshot drag or a gamepad) and the camera follows the shell over the hill to where it lands. Play
the 1982 duel against a cautious, an aggressive or a methodical commander or a friend, one battle or a series; fight
the Long War through three seasons with every loss carried; take the Daily Hill; or sit at the 1982 screen itself,
whose arithmetic matches a PC-BASIC run of the program on all 1,579 recorded shots. The docs are in
`docs/hold-the-hill/`.

### Five Tanks

Two tank commanders share a keyboard and a model battlefield on a wooden table: sand, grass, brick walls that crack
and fall, bushes to lurk in, ponds the shells fly over, the board's far and near edges soft like a photograph of a
model, and by night only the headlamps and the burning wrecks to see by. Five tanks a side; drive in eight
directions, fire down the line, and bank a shell off the brick when the straight shot is covered. Classic on the open
Flats, Arena on any of thirteen fields, a Campaign of twelve against the Cautious, Aggressive and Cunning
Commanders (who see only what they could see and forget what they lose sight of), a Daily Battle, and the original
80-column screen with its shared last direction and the freeze while a shot flies. The docs are in
`docs/five-tanks/`.

### Pane & Simple

A marble rolls for ever over a stone table, and you have two keys: `/` and `\` stand a pane of stained glass in its way
and glance it into a glass flower before the petals close. The panes throw coloured light, in the sun by day and from
the marble itself by night, and each rings its own note, so the table plays back what you built on it. Classic,
Endless, forty puzzles in four chapters (the last two about mixing the colours of the glass), a Duel for one marble
and two players, and a Daily Window. The docs are in `docs/pane-and-simple/`.

## Project layout

```
app/                 Next.js App Router pages (the Hall, /keyring, one route per game)
lib/kit/             The kit's logic: storage and migrations, Keyring, stats, RNG, dailies, appearance, sound
components/kit/      The kit's UI: GameShell, pause menu, results, Story tab, keycaps, toasts, icons
components/keyring/  The Keyring page
components/hall/     The Hall and its three styles
components/previews/ Live mini previews shown on program cards
lib/catalog.ts       The list of game manifests, in Hall order
lib/<game>/manifest.ts  Each game's contract: title, colours, emblem, achievements, daily
lib/music/           Bop Box: tunes, arranger, styles, MIDI writer, audio engine
components/bopbox/   Bop Box studio screen and its views
lib/stickler/        Stickler: rules, solver, Sparky, modes, progress, sounds
components/stickler/ Stickler lobby, board, 1981 terminal
lib/outta/           Outta Here: engine, levels, campaign, daily, bot, 1980 simulation, progress
components/outta/    Outta Here lobby, canvas renderer, screens map, Versus, 1980 terminal
lib/lander/          Don't Crater: worlds, flight model, hoverslam solver, missions, 1979 maths, Free Flight terrain
components/dontcrater/ Don't Crater lobby, canvas scenes, flight screens, 1979 terminal
lib/two-humps/       Two Humps: trek engine, pursuers, 1982 program, bots, Expedition, daily, progress
components/two-humps/ Two Humps menu, pursuer pick, trek screen, Canvas 2D diorama, map, 1982 terminal
lib/long-memory/     Same Trick Twice: three rule sets, the 1978 program, the Learner, the Scholar, solver, Daily Endgame
components/long-memory/ Same Trick Twice menu, WebGL2 board and seed physics, Memory Book, match screen, 1970s terminal
lib/over-short/      Over / Short: ballistic models, engagements, Classic, Campaign missions, Field Artillery, duel, Daily Barrage, the 1970s terminals, bots, progress
components/over-short/ Over / Short menus, firing screens, Canvas 2D battlefield and observer's view, duel, terminals, eras, sound
lib/ten-turns/       Ten Turns in the Pit: the 1970s program, Classic, the Tactics engine, 20 pits, Lifeline and its 15 pits, the Arena's real-time rules, solvers, Daily Pit, progress
components/ten-turns/ Ten Turns in the Pit menu, pit, Lifeline and Arena screens, choreography, the style layer and the Storybook, 1970s terminal
lib/sol-y-sombra/    Sol y Sombra: the 1978 program, the Classic corrida, the crowd's verdict, bots, the plaza, the crowd, progress
lib/sol-y-sombra/rig/ Sol y Sombra's rig: IK skeletons, booked footsteps, the bull, the cloth cape, passes and beats
components/sol-y-sombra/ Sol y Sombra menu, the afternoon and its HUD, the stage and director, the Vintage Poster style, sound, 1970s terminal
lib/dart-dare/       Dart Dare: the 1978 odds, the meter's timing model, rules, rivals and Clutch's table, Sprint, Daily Dare, the 1978 program, progress
components/dart-dare/ Dart Dare menu, setup, the throw screen and its director, the 3D booth scene, the venues, sound, 1978 terminal
lib/hold-the-hill/   Hold the Hill: the 1982 arithmetic, field, flight and battle, the commanders, series, Long War, Daily Hill, awards, progress
components/hold-the-hill/ Hold the Hill menu and modes, the battle screen, camera and director, the cut-away diorama and its companies, sound, the 1982 screen
lib/five-tanks/      Five Tanks: the fields, the battle engine, sight and roads, the commanders, the original's rules, modes, awards, progress
components/five-tanks/ Five Tanks menu and modes, the battle screen and controls, the model battlefield painter, sound, the original's text screen
lib/pane-and-simple/ Pane & Simple: the table, the timed modes, the puzzle maker, the duel and its rivals, the daily, awards, progress
components/pane-and-simple/ Pane & Simple menu and play screens, the stage, the 3D table with its coloured light, sound
docs/ARCHITECTURE.md How the app is built, and the folder map of every game
docs/NAVIGATION.md   The navigation standard
docs/adr/            Architecture decisions
docs/templates/      The six docs every game ships with
docs/PROGRESS.md     One row per game: status, docs, achievements, daily, polish candidates
docs/<id>/           ABOUT, HOW-TO-PLAY, ORIGINAL-ARCHITECTURE, CHANGES-FROM-ORIGINAL, ARCHITECTURE, NOTES
scripts/             Checks, the guardrails and the sound bank builder
tests/               Vitest (tests/unit), Playwright (tests/e2e, tests/shots), saved-data fixtures
prompts/             Work orders for Claude Code sessions
public/soundfont/    The trimmed sound bank and its licence
```

The original BASIC sources are **not** part of this repository. They belong to their publishers.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

Checks:

```bash
npm run check            # type-check, lint, unit tests, guardrails and every check below
npm run test             # Vitest: the kit's storage, migrations, Keyring, RNG and dailies
npm run check:guardrails # no raster art, no emoji on the page, no network URLs in shipped code
npm run e2e              # production build, then Playwright on port 3211 (navigation, Keyring, appearance, Story)
npm run shots            # production build, then screenshots of every key screen into docs/media/shots/
npm run check:music      # every tune parses; every arrangement builds; the 1981 versions are unchanged
npm run check:audio      # renders every style offline and flags silence or clipping
npm run check:stickler   # plays thousands of Stickler games to prove the maths
npm run check:outta      # Outta Here's rules, the 1980 simulation, and human-like bots on every level and screen
npm run check:lander     # 1979 maths; every world, mission, Daily Drop and Free Flight site can be landed by human-like pilots
npm run check:two-humps  # Two Humps' balance against its targets, every Expedition leg, the Daily, and the 1982 program's numbers
npm run check:long-memory # Same Trick Twice's rule sets, the 1978 program against PC-BASIC recordings, the Learner, the Scholar, every Daily Endgame
npm run check:over-short # Over / Short's models against the 1973 formula and the lag rule, every Campaign mission and Field Artillery shoot winnable, the duel's balance, every Daily Barrage, the 1970s terminals against PC-BASIC runs
npm run check:ten-turns  # Ten Turns' 1970s module against the program, the survival tables, every pit and Daily Pit survivable, Lifeline's proofs and targets, the Arena's difficulty
npm run check:sol-y-sombra # Sol y Sombra's 1970s formulas and quirks, the cards' odds against the engine, every bull and crew winnable
npm run check:dart-dare  # Dart Dare's meter against the 1978 chances at every skill, Clutch against pure strategies, the 1978 program's quirks
npm run check:hold-the-hill # Hold the Hill's flights worked by hand, every 1982 field, the PC-BASIC replay, the commanders' shots and win rates
npm run build:soundfont -- path/to/MuseScore_General.sf3   # rebuild public/soundfont/bopbox.sf3
```

## Credits and legal

Any Key is an independent tribute. It is not affiliated with or endorsed by the
publishers of the original programs, and all trademarks belong to their owners. Melodies used in
the music program are public-domain compositions, transcribed for this project; no code or data
from the original programs is included.

Third-party work, with thanks:

- [MuseScore General](https://ftp.osuosl.org/pub/musescore/soundfont/MuseScore_General/) sound bank (MIT),
  trimmed for Bop Box. See `public/soundfont/LICENSE-MuseScore_General.md`.
- [SpessaSynth](https://github.com/spessasus/spessasynth_lib) SoundFont synthesizer (Apache-2.0).
- [VexFlow](https://github.com/vexflow/vexflow) music engraving (MIT).
- [Mermaid](https://github.com/mermaid-js/mermaid) diagrams and [marked](https://github.com/markedjs/marked) Markdown (MIT).
- [VT323](https://fonts.google.com/specimen/VT323) font for Stickler's 1981 mode, Don't Crater's 1979 mode and Two Humps' 1982 mode (SIL Open Font License).
- Psyche's size and gravity are public figures; Don't Crater is not affiliated with NASA or the Psyche mission.
