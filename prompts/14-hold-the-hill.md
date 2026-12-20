# Prompt 14 — Hold the Hill (from `artill.bas`, Portland IBM PC Club, 1982)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. A new game in its own folders. Can run in
> parallel with prompts in other game folders (see §12). Recommended: Claude Opus 5.5, effort xhigh.
> Estimated cost: $60–90 (far less than a game from nothing, because most of the machinery comes from Over / Short).
> **Owner checkpoint** after the hero frames (stage 1, §10). Stop there and wait.

## 0. The rule of this prompt: take, don't rebuild

The owner's words: don't reinvent the wheel, don't waste tokens, take what can be taken. Over / Short (`over-short`)
already has an artillery game's machinery, and the collection kit has the rest. **Before writing any module, look for
it in Over / Short, the kit, or another game, and reuse it.** Import read-only where the code is general; copy into
this game's folder and adapt where it is not. Never edit Over / Short's files (another session, 07c, may be working in
`components/over-short/` at the same time). Record in NOTES.md, as a table, what was taken from where and what was
written new.

Known candidates (check each, there may be more):

| Need | Look at |
|---|---|
| A side-view battlefield: ground, sky, shell arcs, bursts, smoke, debris, painted texture, noise | `components/over-short/scene/` (`side.ts`, `arcs.ts`, `effects.ts`, `particles.ts`, `paint.ts`, `noise.ts`, `color.ts`, `detail.ts`) |
| Wind and gusts | `lib/over-short/fieldModel.ts` (`Wind`), `field.ts` |
| A CPU commander with limited, human memory and personalities | `lib/over-short/bots.ts`, `fieldBots.ts`, `duel.ts` (the three duel commanders, hot seat with the hiding screen between turns) |
| The 1970s/1980s terminal: Microsoft BASIC's `RND`, `INPUT`, a teletype screen | `lib/over-short/terminal.ts`, `lib/mugwump-co/msbasic.ts`, `components/over-short/terminal/` |
| Firing sounds, whistle, thud, explosions | Over / Short's sound cues and the kit's `lib/kit/sound.ts` |
| Keyring, achievements, daily seed, saves, stats, appearance, share | `lib/kit/*` (as every game uses them) |
| Docs and manifest layout | `docs/templates/`, any recent game's `manifest.ts` |

## 1. Read first

`CLAUDE.md`, `AGENTS.md`, the builder skill; Over / Short's `docs/over-short/ARCHITECTURE.md` and NOTES; the files in
§0's table; `../src/artill.bas` in full. This whole prompt.

## 2. What the original does (verify every point against the listing; record it in ORIGINAL-ARCHITECTURE.md)

`ARTILL.BAS`, submitted by Joe Lipska to the Portland IBM Personal Computer Club, July 1982. CGA `SCREEN 1`
(320×200, four colours), refuses to run without the colour adapter, asks "0=MONOCROME 1=COLOR".

- **The field.** Two flat shelves at random heights with a cosine-shaped mountain between them (peak at a random
  place, 50–140 high), or one long slope when the heights cross; the two bases are small squares placed at random on
  the shelves. Lines 840–1510.
- **A turn.** Players alternate (who starts is random). Each types `ANGLE,VELOCITY` (e.g. `70,100`); the HUD shows each
  side's last angle and speed, its men, and the wind in mph with an arrow.
- **The flight** (lines 2060–2180), to be reproduced exactly, quirks included: velocity scaled by 1/10, the angle
  measured from vertical, the horizontal speed nudged every step by `(V1+W)/1500`, the wind added again as `W/50`, the
  height `Y1+(V2-T/2.5)*T`, time in steps of 0.3; a shell off either edge is lost.
- **Wind.** Either one wind per battle, or, if chosen, a new wind before every shot, its spread set by a difficulty
  from 1 (easy) to 20 (difficult).
- **Craters.** A miss digs a crater (the ground drops by up to 4 over seven columns) and the program redraws the
  ground: "shots can be used to lower a large mountain!"
- **A hundred men.** Each gun company starts with 100. **After every shot one man deserts on each side.** A shell
  within 8 of a base is a near miss: it kills `INT(men / (2 × distance))`; if that would leave fewer than 10, it counts
  as a direct hit. **Under 5 men the gun misfires** (the program fires it straight up, which in practice brings the
  shell down on its own crew: confirm and keep it). A shell landing on your own base destroys you.
- **Between battles.** "AGAIN?" starts a new field and wind; casualties (`T1`) are kept as a running total for each
  side across battles.
- **Sound.** Bugle calls with `PLAY` at the start (lines 570–600), a `SOUND` thud on a miss, a short burst on a hit.

## 3. The game

**Title: Hold the Hill.** Two gun companies on either side of a hill, each in full view of the other, trading shells
over the top. The hill is the third player: every miss reshapes it.

### 3.1 Modes

| Mode | What it is |
|---|---|
| **Classic** | The 1982 duel, rules exactly as above. Against a friend on this screen (hot seat, using Over / Short's hiding screen only if the owner of the turn wants it: in the original both players watched everything) or against a CPU commander. One battle or a best-of series |
| **The Long War** | A campaign of battles with the running casualty totals of the original as the score: each battle's survivors and deserters carry into the next (reinforcements between battles, fewer each time). Fields change with the seasons (spring mud, summer dust, autumn, snow), each changing how the ground digs and how the wind behaves. The war ends when one side can no longer man a gun. Records per difficulty |
| **Daily Hill** | One battle a day against the methodical commander: the same field, the same winds, the same first player for everyone. Score by shots taken and men kept. Shareable result |
| **1982** | The original program on a CGA screen: the title text, the colour question, the instructions, the 320×200 four-colour field, typed `ANGLE,VELOCITY`, Microsoft BASIC's `RND` sequence, the bugle calls through a PC speaker model. Reuse Over / Short's terminal machinery |

**CPU commanders** (take Over / Short's duel commanders and adapt them to angle and speed): the cautious, the
aggressive, the methodical. Each sees only what a gunner sees (where its own shells fell, the wind arrow), remembers a
limited number of shots, forgets, misjudges, and each has its own temper. No perfect recall.

### 3.2 Interaction

Angle and speed by keyboard (typed numbers or arrow keys), mouse or touch (drag back from the gun as with a
slingshot to set both at once, with the two numbers shown), and gamepad. Show the last shot's arc faintly as a guide
(a setting: on, last shot only, off; Classic in "1982 rules" turns it off). Wind arrow and strength always visible.

### 3.3 Achievements (about 12, through the Keyring)

Examples, in the collection's voice; design the final list: *First Light* (a hit with your first shot of a battle),
*Mountain Mover* (lower the peak by half in one battle), *Skeleton Crew* (win with fewer than 10 men),
*Hold the Hill* (win the Long War), *Into the Wind* (a hit at difficulty 20 against a wind over 40 mph), *Own Goal*
(a secret one, for the original's self-destroying shell), *Deserter's Luck*, *A Hundred Men* (win a battle without
losing a man to shellfire). One per mode at least; two or three secret.

## 4. Art direction

**Decided, one style, the best it can be:** a painted side-view diorama of the hill, warm and dramatic, with real
detail everywhere (the owner rejects lazy shapes: no plain triangles for mountains, no squares for guns).
- **The hill** in layers you can see when a crater opens it: turf, topsoil, clay, rock; grass, scrub and a few
  trees on the slopes that are blown away; craters that smoke and stay.
- **The two batteries**: a field gun each, wheels, trail and shield, recoil and smoke on firing; **the men you can
  count** around each gun (a hundred small figures, shown as a crew at the gun plus the company in camp behind it:
  tents, a flag, a cook fire). **A deserter is seen leaving** after each shot, slipping off the back of the camp; men
  killed by a near miss fall. The company visibly thins as the battle goes on.
- **The sky and the wind**: clouds that drift with the wind, a flag and smoke that lean with it, a windsock by each
  gun.
- **Light and dark**, both designed: a golden late afternoon; a night battle under stars and a moon, with muzzle
  flashes and burning craters lighting the hill.
- The 1982 mode looks exactly like CGA `SCREEN 1` (palette 1, the four colours the colour question gives).

Zero raster art (CLAUDE.md): everything drawn in code. Reuse Over / Short's painting helpers for texture, smoke,
particles and arcs before writing new ones.

## 5. Engineering

- Folders: `lib/hold-the-hill/`, `components/hold-the-hill/`, `app/hold-the-hill/`, `docs/hold-the-hill/`, game id
  `hold-the-hill`.
- **A pure, seeded engine**: the field generator, the flight, craters, men, desertion, near misses, misfires, the
  turn order, the Long War: deterministic from a seed, no rendering in it. The 1982 rules are one rules object; the
  modern modes may add to them (seasons, reinforcements) without changing Classic.
- **Check script** `check:hold-the-hill`: the flight against hand-worked values from the listing's formula; a
  field generated the way the listing does it; crater digging; a near-miss casualty table; the misfire; the 1982 mode
  against the listing step by step for a few seeds; CPU commanders' win rates against each other within a justified
  band.
- Unit tests for the engine; Playwright (game-scoped config, port **3222**): Classic hot seat and against the CPU by
  mouse and by keyboard, the Long War's first battle, the Daily, the 1982 mode, every exit path.

## 6. Efficiency (the owner's standing rules)

- Opus does the art direction, the painting and the review; give engine code, tests and docs to cheaper Claude
  subagents (Sonnet, Haiku) or to Agy (Gemini Flash) and OpenCode (DeepSeek) where those are installed, and say who
  did what in the report.
- At most 8 worker threads and one heavy job (build, Playwright) at a time; the laptop hangs otherwise.
- Don't re-run full suites after every change: run the game's own tests while working and the full `npm run check`
  once at the end. Take only the screenshots needed (the hero frames and the Playwright shots); no series, no video.
- Record the token cost of each stage in NOTES.md.

## 7. Settings

Appearance (light, dark, follow the device), sound and volume, motion; the arc guide; the wind (fixed per battle or
varying, with the 1–20 difficulty); the CPU commander's temper; hot-seat hiding screen on or off. Player preferences,
never unlocks.

## 8. Docs (`docs/hold-the-hill/`, Mermaid only for diagrams)

ABOUT (the game and its history: one of the first gun-duel-over-a-hill games, before *Artillery Duel* on consoles,
*Gorillas* and *Scorched Earth*; credit Joe Lipska and the Portland club), HOW-TO-PLAY, ARCHITECTURE (with the reuse
table from §0), ORIGINAL-ARCHITECTURE, CHANGES-FROM-ORIGINAL, NOTES. Verify history claims from sources; don't guess.

## 9. Hall and manifest

Register the game in the Hall with a code-drawn preview (the hill with the two guns and an arc in flight) that is
light on the GPU (see Same Trick Twice's card for the pattern: draw only when something changes), at the very end,
re-reading the shared files first. Add the PROGRESS row.

## 10. Staged workflow

1. **Stage 1:** the engine with its checks, a playable Classic against the CPU in rough form, and **hero frames**:
   a shell in flight over the hill at golden hour, a crater opening the hill's layers with smoke, a company thinned to
   a handful with a deserter slipping away, the night battle, and the 1982 mode screen; each in its real game screen,
   light and dark where it applies. Critique them yourself (three rounds) against §4, then **stop for the owner**.
2. **Stage 2** (after approval): every mode, the commanders, sound, achievements, settings, docs, the Hall card,
   tests, and the full check once.

## 11. Report

What was taken from Over / Short and the kit and what was written new; the flight's faithfulness numbers; the
commanders' win rates; the token cost per stage; the hero frame paths.

## 12. Parallel rules

Own folders only, plus the shared files at the very end. **Read Over / Short, never write to it.** Shared dev server
http://localhost:3210; Playwright on 3222. No commits, no pushes.
