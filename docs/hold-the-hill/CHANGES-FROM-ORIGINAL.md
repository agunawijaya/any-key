# Hold the Hill: changes from the original

The soul we kept: two guns on two shelves with a hill between them, an angle and a speed typed by guesswork, a wind
you have to read, and a company that wastes away while you do. The craters you dig change the hill for the rest of
the battle, a near miss costs men, and a hit ends it. Everything else, the painted diorama, the camera, the
commanders, the war, is there to make those shots matter more. The program itself is kept too, quirks and all, in
1982 mode.

## Kept

| In the original | In Hold the Hill |
|---|---|
| Single-precision arithmetic, `INT` towards minus infinity, fractional ground subscripts rounded | The same, in every mode |
| The flight: steps of 0.3, the speed divided by ten, gravity, the wind nudging the horizontal speed each step, the wind's drift | The same arithmetic, step for step |
| The degree constant with two digits swapped, so every angle is read about 1.7% too large | Kept in every mode. It is the same for both guns, and the shells fly with it |
| Typed speed and angle: a zero is refused | A zero is refused, and **Fire** stays disabled |
| The field: two shelves with the lower always at 15, guns on the shelves, a peak, cosine curves or a single slope, and a random draw that is never used | The same generator, drawing in the same order, in every mode |
| A seven-column crater profile, none near the edges or on very low ground | The same profile and limits |
| A near miss within 8 columns kills men by a formula of strength and distance; under 10 men left counts as destroyed | The same formula and the same limits |
| One man deserts from each company before every shot; the first gun is laid with 100 | The same |
| A company of five or fewer misfires and destroys its own gun | The same |
| A shell that comes down on its own gun after half a second destroys the company; the enemy's gun counts at once | The same |
| A shell lost off either edge does nothing | The same |
| The loser opens the next battle, except after a near miss that broke a company, when the winner does | The same, in every mode |
| The wind drawn once per battle, a spread around it drawn for every shot with varying wind, a level from 1 to 20 | The same |
| The seed from the clock's seconds, so only fifteen wars | 1982 mode |
| The right gun always opens the first battle | 1982 mode |
| Casualty totals zeroed at the start of every battle | 1982 mode (and Classic, where each battle stands alone) |
| A wind that rounds to zero with steady wind hangs the program | 1982 mode |

## Changed

| In the original | In Hold the Hill | Why |
|---|---|---|
| A steady wind that rounds to zero loops for ever | Outside 1982 mode, a varying wind is drawn again; a steady one becomes 1 mph to the right | A game must not freeze. It would have happened about one battle in a hundred |
| A promise of a running total of strength between battles, which the program zeroes at every new battle | The Long War really carries strength from battle to battle, and keeps running totals; a Classic series counts battles won | The promise is a good idea. We kept it |
| Two people at one keyboard, nobody else | Three computer commanders: cautious, aggressive and methodical, who see only what a player sees; or a friend at one keyboard | There was nobody to play against at midnight |
| The first side picked by a formula that is always the same | A coin toss in Classic (a seeded one), the player in the Long War and the Daily Hill; 1982 mode keeps the right gun | The formula was meant to be a coin. The original's habit stays in 1982 mode |
| A different field per war, from 15 possible seeds | A fresh seeded stream per game, so fields do not repeat | The fifteen wars were a bug, not a design |
| One screen: a four-colour 320 by 200 picture with a few lines of 40-column text | A painted diorama of a hill with its layers cut away: turf, topsoil, clay, rock; guns, tents, a cook fire and every man | We draw, we do not emulate |
| Camera fixed on the whole field | A camera that frames the gun that is aiming, rides the shell and holds on the burst; whole field is a setting, and the default in Classic | Close enough to see the men, far enough to see the hill |
| A crater erased with a stamped block and repainted with fills | The ground is data; a crater repaints its own strip of the picture | The picture follows the data |
| Colour or monochrome, asked at the start | Light and dark follow the Hall; 1982 mode's first question picks the screen's background | Monochrome was a hardware choice |
| The monitor check, which refused to run without the colour adapter | Gone | Nothing to check |
| Caps Lock and Num Lock forced on | Gone | The browser has no use for it |
| An instruction screen of text, then a prompt | This game's briefing and the docs; the controls on the pause screen | The text was ours to write fresh |
| Angle and speed typed together on one line, any non-zero number, even a negative one, with fractions | Two number fields, arrow keys, a slingshot drag, or a gamepad; angle 1–179, speed 1–999, whole numbers | Every way to lay a gun, all equivalent. In 1982 mode the typed line, decimals included, stays |
| Sounds: a bugle call at start-up, a thud for a shell in the ground, another for a near miss, a short low call for a hit | Our own bugle calls (to arms, victory, retreat), Over / Short's guns and shell whistles, and 1982 mode's speaker | The bugle is ours; the thud and the hit's sound are kept in 1982 mode |
| A burst drawn with a pen line and a flood fill | A burst of fire, smoke and earth, projected onto the hill where it happened, with its light at night | The picture is painted, not emulated |
| A line that says to wait five seconds before the next battle, and nothing that waits | The next battle starts when you ask for it | There was nothing to wait for |
| The title "Artillary" | Our own title, Hold the Hill | Our titles are ours |
| "Left" and "right" | The Blue and Red companies, left and right | Something to call them |
| A lone play-again prompt that quits only on a capital N | The results screen: a new battle, the next battle of a series, or the menu | Standard results and navigation |

## Added

- **Classic**: one battle, or the best of three or five, against a commander or a friend. The original had only one
  battle after another with nothing to count them.
- **Three commanders**: cautious (steep, careful, creeping in), aggressive (flat, fast, wild) and methodical (brackets
  and halves). The original had no computer opponent; a second player needed a second person.
- **The Long War**: nine battles in three seasons (spring, summer, autumn), each against a different commander in
  its own weather. Strength is carried over, a direct hit costs a gun's crew and a quarter of the rest, 25 recruits
  come each season and five volunteers join the winner. A company under twelve men cannot fight, and the war ends.
  It is where "a running total of strength between battles" is finally true.
- **The Daily Hill**: one battle a day, the same for everyone, with a share line of the marks of your shots.
- **The slingshot, the arrow keys and the gamepad**: the original wanted a typed line. Pulling back from the gun
  is the way a shell leaves a catapult.
- **A camera**: it frames the gun that is aiming and follows the shell, so you see the thing you are shooting
  over. Whole-field view is a setting.
- **The arc guide**: your last shot's arc, faintly, to correct against. Switch it off to remember it as in 1982.
- **A painted battlefield**: a golden hour by day, a moon and burning craters at night; every man is there and
  you can see deserters leave and the dead fall where they stood. A bugler plays calls for the start and the end.
- **Keycaps**: twelve for the Keyring, two secret. (One Shell, Close Enough, Full Camp, Into the Wind, Over the Top,
  Three Commanders, The Long War Won, Unbroken, King of the Hill, Monochrome Not Required, and the two secret
  ones.)
- **Records**: battles, series, each commander's record, wars won, Daily Hills held.
- **1982 mode**: the program's own screen, typed numbers, two players at one keyboard, every quirk. So you can see
  what the original was like.

## Faithful modes

**1982 mode** is the program on a screen of its own, and the engine is run against a recording of the real thing.
The unmodified program was run in PC-BASIC for every start-up seed it can reach, 12 scripted scenarios each, and the
engine replays all 1,579 shots in 296 battles without disagreement (NOTES.md). The seeding, the right gun's opening,
the swapped constant, the zeroed totals and the dead calm are all there.

Where 1982 mode is not the original, on purpose:

| In the original | In 1982 mode | Why |
|---|---|---|
| Each shell leaves no mark; the program rubs out each dot as the next is drawn | The shell leaves a dotted track until the next shot | You can see where it went |
| Only a capital Y asks for varying wind and only a capital N stops after a battle | Either case | Nobody should be caught out by Caps Lock, though the original forced it on |
| The colour prompt takes any number | Only 0 or 1 is accepted | They are the only two the screen offers |
| An instruction screen first | The questions only | The instructions are in the docs |
| A hit sound after a hit, and nothing after a shell on your own gun; a thud then a longer thud after a near miss | One hit sound at the end of every battle, including a shell on your own gun; a near miss sounds only the longer thud | Simplified. (The original behaviour is described in ORIGINAL-ARCHITECTURE.md) |
| The wording of every message | Ours | We never copy the original's text |

## Left out

- **The wait.** The five seconds the program announces between battles do not exist in 1982 mode either.
- **Mouse aiming on the 1982 screen.** The typed line is the point.
- **A computer commander in 1982 mode.** The program had none, and the 1982 mode is for what the program did.
