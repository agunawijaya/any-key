# Prompt 13b — Bop Box: the AI Remix robot's screen shows the AI at work

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Own folder: `components/bopbox/**`,
> `lib/music/**` (read only unless a small export is needed), their tests, `docs/music/**`. Can run in parallel with
> prompts in other game folders. Recommended: Claude Opus 5.5, effort high. Estimated cost: $15–25.
> No owner checkpoint: finish, verify, report.

## 0. What the owner asked

In **Live** with the **AI Remix** style, a robot producer sits at a laptop (`components/bopbox/live/shows/robotLab.ts`),
and its screen shows nothing worth reading. The owner wants the screen to **show how the AI makes the song**, as it
plays.

## 1. Read first

`robotLab.ts` in full (the laptop, the studio monitor, the floating piano-roll hologram), `lib/music/arrange/remixes.ts`
(`REMIX_GENRES`: each tune's genre and the one-line reason), `remixInfo` in `lib/music/arrange`, the arrangement data the
scene already receives (`Performance`, its tracks and cues), `docs/music/NOTES.md` (13a's figure rules: keep them; the
checker must still pass at zero). This whole prompt.

## 2. A screen the viewer can read

The laptop screen faces the robot and is small. Give the viewer a screen they can read: the laptop turned so its
screen faces the camera at a readable size, or a large display on the desk or the wall behind the robot, whichever
reads better in the existing composition at 1280×720 and 1920×1080. Keep the floating hologram (it shows the
result); the screen shows the **process**.

## 3. What the screen shows: the remix being made, from the real data

The screen walks through the making of **this tune's** remix, in steps, timed to the music (each step takes a few
bars at the start; then the last view stays while the remix plays, and the cycle starts again at a loop or a new
tune). Everything on it comes from the real arrangement, not invented numbers:

1. **Listening.** The original melody appears as notes on a small staff or piano roll, then the analysis:
   key, tempo, metre, range (from the song's own data).
2. **Choosing a genre.** A short list of candidate genres with bars filling in; the chosen one (from `REMIX_GENRES`)
   wins and its reason appears in one line ("The galop already is a surf beat...").
3. **Reshaping the melody.** The melody's notes slide into their new rhythm and register (before and after, the
   real notes of the remix's lead track).
4. **Building the beat.** A step-sequencer grid fills in, the real kick, snare and hat pattern of the remix, each
   step lighting as it plays.
5. **Harmony and bass.** The chord symbols of the remix appear over a bar line, the bass line drawn under them.
6. **Mixing.** One channel strip per real track (its name and colour, as the hologram uses), meters moving with
   that track's notes, then "Rendering..." and a waveform that becomes the live playhead view, which stays.

Make it feel alive: a blinking cursor, a terminal-like log line per step in small type (e.g. `> tempo 152 · key E
major · metre 2/4`), the robot's head and hands turning to the screen as it works (within 13a's joint limits). Keep
text short and large enough to read; no wall of text.

**Honesty:** these arrangements were written ahead of time as rules in code by Claude; the screen dramatises those
rules with the real data. Add one line to the AI Remix's description in the style panel or HOW-TO-PLAY saying so
(e.g. "Remixes arranged by Claude; the screen shows how each one was put together"). Don't claim the remix is being
generated live by a model.

## 4. Craft

Code-drawn only (zero raster). Light and dark both designed (a bright day screen; a glowing night screen that lights
the robot's face and the desk). Cheap to draw: cache static parts, redraw only what moves. Reduced motion: the steps
change without animation.

## 5. Proof and efficiency

Unit test: for every tune, the screen's steps read the right genre, tempo, key and track list from the arrangement.
One contact sheet (six frames across a tune) light and one dark, before and after, in `docs/music/NOTES.md`. The 13a
figure checker still at zero. Bop Box's own tests while working, the full `npm run check` once at the end; no other
screenshots. Sonnet subagent for the data wiring and test; Opus for the screen's design and drawing. Record the token
cost in NOTES.md. No commits, no pushes.
