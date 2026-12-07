# Prompt 10a — Ten Turns in the Pit: engine, style layer, the Storybook style, Classic and Tactics play styles, Daily Pit, 1970s mode (inspired by "Man-Eating Rabbit", Creative Computing)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Runs alone, or in parallel with prompts that
> stay in their own game folders (§15). Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames and the title check (§10, stage 1). Stop there and wait.
> 10b adds the real-time Arena play style; 10c adds three more visual styles. Build the play-style and style
> layers so they plug in without engine changes. Full quality bar: this game must show what Opus 5.5 can draw.

## 0. Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`, `docs/ARCHITECTURE.md` (kit,
   manifest, shell, Keyring, folder map, "Adding a game"), `docs/NAVIGATION.md`, `docs/adr/`, `docs/templates/`.
2. Two Humps and Outta Here (a chase on a grid) as examples on the kit. Never import from another game's folder.
3. The original, READ-ONLY, outside the repo: `E:\Projects\BASIC Programs\Porting\src\rabbit.bas`. It is a
   **tokenized GW-BASIC file**: write a small detokenizer script (kept outside `app/` and `components/`, e.g.
   `scripts/detokenize-gwbasic.ts`, reusable for other tokenized sources), read the listing it produces, and never
   copy the program's messages into the repo. Describe behaviour in your own words.
4. This whole prompt. §14 (Hall integration) overrides earlier sections.

One id everywhere: `ten-turns` → `app/ten-turns/`, `lib/ten-turns/`, `components/ten-turns/`, `docs/ten-turns/`.

## 1. The pitch

In Creative Computing's *Man-Eating Rabbit* you are dropped into a round pit with a rabbit that wants to eat you.
Survive ten turns and you are free. You move one step in one of eight directions; the rabbit pounces at you, and
sometimes keeps pouncing. Land on it when you are dropped in and you squash it. Its source hides a bug that pulls
you back to the middle row every time you move, and a loophole that frees you even if the rabbit lands on you in
the last turn. We keep the dread and the comedy, and give it three ways to play.

- **Title:** Ten Turns in the Pit. **Tagline:** "It's fluffy. It's hungry. It's faster than you."
- **Teaser:** You, a round pit and one very hungry rabbit. Read its pounces, use burrows and carrots, and last ten
  turns. Play it as a board game, a tactical campaign or a heart-pounding real-time escape.
- **Category:** Tactics / chase. **Players:** 1. **Session:** 2–8 minutes.

## 2. What the original does (verify every point; record in NOTES.md)

| Topic | Behaviour to verify |
|---|---|
| Pit | A circle of radius 10 centred on (0,0); the rabbit starts at a random integer point inside it (seeded from the clock) |
| Drop | The player chooses where to be dropped (inside the circle) without seeing the rabbit; landing on it squashes it and wins at once |
| Moves | 10 turns; the player moves 1 step in one of 8 directions (multiples of 45°, 360 allowed; diagonals √2), may not leave the circle |
| Pounce | The rabbit moves towards the player at the nearest 45° angle, step 1 (1.5 on diagonals), positions rounded |
| Chained pounces | After each pounce the chance of pouncing again is 1/2, then 1/3, then 1/4… (`P1` grows each pounce) |
| Line 131 bug | `INT(Y1+1000)/1000` instead of `*`: after every move the player's y collapses to about 1 plus the step. Measure the effect on the game |
| Frozen rabbit | When the player is directly north (same x, y above), the code jumps past the rabbit's move: it does not move |
| Last-turn loophole | A rabbit landing on the player is only detected at the start of the next turn; on turn 10 the loop ends first and the player is released |
| Walls | The rabbit is never bound by the circle; the player is |
| Leftovers | `A$(RP,RP1)` is unused; π is 3.14159; `B=1` is used for "angle 0" |
| Source | Creative Computing, Morristown NJ; verify author and publication if you can, and say what you could not |

Simulate: survival rate for a random player, a simple "run away" player and the best policy you can find, with the
original rules as written and with the line 131 bug fixed; the distribution of chained pounces.

## 3. Game design

### 3.1 Play styles (a game setting; each keeps its own records)

| Play style | What | Prompt |
|---|---|---|
| **Classic** | The 1970s rules with the bug fixed: pick a drop point blind, 10 turns, 8 directions, chained pounces. The rabbit is visible after the drop | 10a |
| **Tactics** | Turn-based with information and a campaign (§3.3) | 10a |
| **Arena** | Real-time escape with telegraphed pounces | 10b |

### 3.2 Tactics: reading the rabbit

- **Intent shown.** Before you move, the rabbit's next pounce direction is shown as a faint arrow and a shadow on
  the ground; its chance to chain another pounce is shown as a small dice-like pip row (1/2, 1/3…). The player
  plans around visible risk, never hidden rolls.
- **Tools** (limited per pit): a **carrot** you can toss to lure the rabbit one pounce towards it; a **burrow** you
  can hide in for one turn (the rabbit circles it); a **stone** that blocks a cell.
- **Drop phase.** Before the first turn the player sees a "rustle" hint (a ring of grass moving) rather than the
  exact rabbit position; landing on the rabbit still squashes it (the jackpot from 1970s, kept as the best win).

### 3.3 Tactics campaign (about 20 pits in 5 chapters; design the exact list)

| Chapter | New idea |
|---|---|
| 1. The Pit | Plain pit; learn intent arrows and chain pips |
| 2. Burrows | Pits with tunnels between burrows (enter one, exit another) |
| 3. Carrots | Carrot patches to plant and lure; the rabbit eats and pauses |
| 4. Two Rabbits | Two rabbits with different temperaments (a jumper that chains more, a stalker that never chains but moves 2) |
| 5. The Big One | Larger pits, a clever rabbit that predicts your next move; finale survives 15 turns |

Medals per pit (survived / with tools to spare / without being touched). Every pit survivable by the best policy
found in simulation; prove it.

### 3.4 Modes

| Mode | What |
|---|---|
| Play | Pick a play style |
| Daily Pit | One Tactics pit per day, the same for everyone; kit daily numbering and share |
| 1970s mode | A terminal playing the original turn for turn with every quirk: the line 131 pull to the middle row, the frozen rabbit to the north, the last-turn loophole, the rabbit leaving the pit. Every line written fresh, with a squash and a crunch done as big ASCII onomatopoeia |

Daily share example (emoji only in the share string): `Ten Turns in the Pit · Daily #4 · survived 10/10 🐇💨 · 1 carrot · untouched`

### 3.5 Achievements (~12, through the Keyring)

Examples, rename freely: Squish (land on the rabbit at the drop); Ten Turns; Untouched; Carrot Diplomat; Burrow
Hopper; Double Trouble (survive two rabbits); The Big One; Pounce Counter (see a chain of 4); Daily Survivor (7);
Middle Row (survive in the 1970s mode using its pull bug knowingly — secret); Turn Ten Miracle (be "released" while
the rabbit sits on you in the 1970s mode — secret); Arena stub achievements are added in 10b.

## 4. Interaction

- Move: click one of 8 direction pads around the player, `Q W E A D Z X C` or the numpad, or arrow keys (diagonals
  with two arrows). Illegal moves (into the wall) shake with a one-line reason.
- Drop phase: click inside the circle or move a cursor and press `Enter`.
- Tools: tool tray, keys `1`–`3`, then a target cell.
- The rabbit's pounce animation can be skipped with `Space`.

## 5. Screens

Game menu (inside GameShell) over a live pit · play-style pick (also in settings) · drop phase · the pit · chapter
map (Tactics) · results (standard actions) · 1970s terminal · records · settings.

## 6. Art direction — the style layer and the Spooky Storybook

**Style layer.** `components/ten-turns/styles/<style>/` each export the pit, terrain props, the player character,
the rabbit(s), tools (carrot, burrow, stone), intent arrows and pips, the pounce and landing effects, the squash and
crunch moments, and ambience, behind one `Style` interface. Styles are cosmetic: rules, pits, records and dailies
never depend on them. The style is a **player preference in settings**, not an unlock. 10a builds the interface and
the **Spooky Storybook** (default); 10c adds the Gladiator Arena, 1970s Graph Paper and Sci-Fi Lab.

**Spooky Storybook.** A fairy-tale picture book come alive: an earth pit in the middle of a meadow, roots and
pebbles in its walls, wild flowers at the rim, seen from above at a gentle angle. The rabbit is a soft white rabbit,
adorable at rest (twitching nose, flopping ears), whose eyes turn red and whose fur bristles as it crouches to
pounce. The player is a small, brave, round-headed character (our own design) with an expressive face.
- **Light:** a sunny meadow, soft shadows, butterflies.
- **Dark:** a full moon, fireflies, the rabbit's eyes glowing in the dark, long moon shadows.
- The menace is comic, never gory: a loss is a big "CRUNCH" in storybook lettering, a blackout and a burp.

**Signature moments (spend the effort here):**
1. *The pounce* — the rabbit crouches, its shadow grows on the ground as it leaps high (squash-and-stretch, motion
   arc), lands in a puff of dust; on a chain, it bounces again with the pip row ticking.
2. *Squish* — dropped right onto the rabbit: a slow-motion fall, a cartoon flattening, stars circling, a page-turn
   to "You are free!".
3. *Released* — on turn ten a rope ladder unrolls down the pit wall and the player climbs out as the sun (or moon)
   rises behind them; the rabbit sulks.

Zero raster. SVG/Canvas/WebGL as your ADR decides; procedural fur and grass. 60 fps at 1920×1080; reduced motion:
no shake or slow motion, simple fades.

**Sound** (WebAudio): meadow and night ambience, thump of landings, rustle, a tense sting before a chained pounce,
squish, crunch, a triumphant chime on release; master mute from the kit.

`demo(seed)` for the Hall: a silent loop of the rabbit pouncing around the player in the pit.

## 7. Settings

Play style · style (Storybook now; more in 10c) · show intent arrows (Tactics assist: on / on request / off) ·
movement keys layout · animation speed · reduced motion · sound · reset Ten Turns in the Pit data.

## 8. Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Move | Direction pads | `QWEADZXC`, numpad, arrows |
| Drop | Click in the pit | Cursor + `Enter` |
| Tools | Tray, then a cell | `1`–`3`, then a cell |
| Skip animation | Click | `Space` |
| Pause | Pause button | `Esc` |
| Results | Buttons | `R` play again, `H` Hall |

## 9. Engineering and tests

- Pure engine in `lib/ten-turns/` (no DOM): pit geometry, moves, the rabbit models (1970s faithful, Tactics rabbits),
  tools, pit definitions as data, the best-policy search, the daily generator; the 1970s rules as a separate module.
  Kit RNG; deterministic.
- `scripts/check-ten-turns.ts` as `check:ten-turns` in `npm run check`: the 1970s module reproduces the original
  (pounce angles, chain odds, line 131, frozen rabbit, last-turn loophole); every campaign and daily pit survivable
  by the search; simulation numbers from §2 within tolerance. The detokenizer has a unit test.
- Playwright (game-scoped config, port **3220**): Classic and Tactics by mouse and keyboard-only, tools, the drop
  phase, the Daily, the terminal, settings, every exit path. Add all screens to `npm run shots` (1280×720 and
  1920×1080, both appearances).

## 10. Staged workflow

1. **Hero frames and title check first.** Live at 1920×1080 in light and dark: (a) the rabbit mid-pounce, shadow
   swelling, in the moonlit pit; (b) the squish at the drop; (c) the release up the rope ladder. At least **five**
   critique rounds against "would this be the README hero image?"; save to `docs/ten-turns/media/hero/`. Search
   for existing games called "Ten Turns in the Pit" and propose two alternatives if it is taken. **Stop and wait
   for the owner.**
2. Detokenizer, engine, rabbit models, search, checks; NOTES.md.  3. Wireframes with full input.  4. Style layer and
   Storybook art.  5. Classic, Tactics campaign, tools, Daily, terminal.  6. Sound and feel.  7. Critique loop (≥3
   rounds, both appearances, both sizes).  8. Hall integration, docs, final checks.

## 11. Documentation (`docs/ten-turns/`, Mermaid only)

ABOUT (the 1970s program, the bug that pulls you to the middle, the loophole, the three play styles, why play),
HOW-TO-PLAY, ARCHITECTURE (engine, rabbit models, play-style and style interfaces and **how to add one**, where every
visual and sound lives), ORIGINAL-ARCHITECTURE (Mermaid diagram of the turn loop and the pounce angle logic),
CHANGES-FROM-ORIGINAL, NOTES. ADRs for rendering, the rabbit models and the style interface. PROGRESS row.

## 12. Content rules

All ages: the threat is cartoon menace, no blood or gore; losses are comic. Every line of copy is ours. No
references to film or TV killer rabbits by name.

## 13. When you finish, report

What you built; the verified facts (with the line 131 and loophole numbers); simulation results; performance;
deviations and why; kit candidates (the detokenizer is one); what 10b and 10c need; commands; tokens and time if
your tool shows them.

## 14. Hall integration

Manifest `ten-turns` (inspiredBy: originalTitle "Man-Eating Rabbit", file `RABBIT.BAS`, publisher "Creative
Computing", author and year as verified), emblem as SVG path data (rabbit ears over a circle), palette, stats (10
turns · 8 directions · radius 10), modes, moons (the styles; mark 10c ones as coming), trivia in our words from
verified facts. Achievements through the kit; kit daily with its own epoch; `demo(seed)`. Add the manifest to
`lib/catalog.ts` at the very end, re-reading the file first.

## 15. Parallel rules

Kit owner: **none**; write helpers in `lib/ten-turns/` and list them as kit candidates. May run alongside prompts in
other game folders. Shared files (`lib/catalog.ts`, `package.json` scripts) only at the very end, re-reading them
first. Shared dev server http://localhost:3210; your Playwright uses 3220. Never stop processes you did not start.
No commits, no pushes.
