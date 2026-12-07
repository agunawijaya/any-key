# Prompt 07b — Over / Short: Field Artillery play style, counter-battery duel, Daily, 1970s mode

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 07a is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/over-short/` (engine, models, play-style and era interfaces, NOTES), the
Classic and Campaign modules, 07a's report if the owner pasted it, and the originals
`E:\Projects\BASIC Programs\Porting\src\gunner.bas` and `cannon.bas` (read-only). This whole prompt.

## 1. Scope

One play style and three modes behind the existing interfaces, in the Great War era. Do not change Classic or
Campaign. If an interface needs more, extend it minimally and record an ADR.

## 2. Field Artillery play style

The full-physics game: the point-mass model with drag and wind, terrain with real elevation, and the player sets
**elevation and charge** (a few propellant charges, as real guns used). The observer still reports, but now as a
correction in the observer's own words ("add 200, left 50") because wind pushes rounds sideways too: the battlefield
is a side view plus a top-down observer's map with left/right.

- **Missions:** static targets, convoys on roads, a bridge to drop before a column crosses, smoke screens that
  blind the observer for a turn, night missions lit only by star shells and muzzle flashes.
- **The enemy battery** fires back on a timer: its rounds walk towards your gun; you may spend a turn to relocate
  the gun along a road (the enemy must find you again). Win by silencing it first.
- Difficulty: wind strength and gusts, observer accuracy, enemy speed. Medals by rounds and time.
- Balance by simulation: a skilled bot wins most missions on Normal; prove every mission winnable.

## 3. Modes

| Mode | What |
|---|---|
| **Counter-Battery Duel** | Two guns on opposite sides of a ridge, each with an observer. Hot-seat for two players on one screen (screens hidden between turns) or versus CPU commanders with their own styles (cautious, aggressive, methodical). Uses the Field Artillery physics |
| **Daily Barrage** | One Campaign-style mission per day, the same for everyone (seeded wind, target and enemy); kit daily numbering and share |
| **1970s mode** | Two terminals: **Gunner** (1973, yards, upper-case) and **Cannoneer** (IBM PC, metres, with PC-speaker-style beeps synthesised in WebAudio), each playing its program turn for turn with every quirk (the vacuum formula, fractional elevations, the exactly-100 "over", the sixth-round defeat, the 18-round verdict). Every line written fresh |

Daily share example (emoji only in the share string):

```
Over / Short · Daily Barrage #6
⬆️⬇️⬆️💥  target down in 4 rounds · wind 12 km/h from the west
```

## 4. Art, sound, achievements

Great War era, light and dark. Signature moments: rounds walking towards your own gun with earth showering the
crew; the gun limbering up and rolling to a new position; the duel's ridge with both guns firing at once. Reduced-
motion versions; 60 fps at 1920×1080. Sound: incoming whistle (distinct from outgoing), horses and limber,
telephone. About eight new achievements (e.g. Charge Two, Left Fifty, Bridge Down, Smoke and Mirrors, Moving Day,
Duelist, Daily Gunner, 1973 Gunner and Cannoneer — finish both 1970s terminals).

## 5. Tests, docs, workflow

Hero frames first (the duel ridge, enemy rounds walking in, a night mission under star shells; light and dark;
five critique rounds; stop for the owner). Checks in `check:over-short`: drag-and-wind model validation; every
Field Artillery and Daily mission winnable by the bot; 1970s golden tests for both programs. Playwright on port
**3217**: Field Artillery, the duel hot-seat handover, Daily, both terminals, every exit path; screens in
`npm run shots`. Update the six docs, the manifest's stats and modes at the very end, and the PROGRESS row.

## 6. Parallel rules and report

Kit owner: none. Touch only the game's folders, docs, manifest and `check:` script (shared files at the very end,
re-reading first). Shared dev server http://localhost:3210; Playwright on 3217. No commits, no pushes. Report as
in 07a §13.
