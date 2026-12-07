# Prompt 09 — Long Memory (working title): the learning Awari opponent, Oware, Kalah, Daily, 1970s mode (inspired by "Awari", Creative Computing)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Runs alone, or in parallel with prompts that
> stay in their own game folders (§15). Recommended: Claude Opus 5.5, effort xhigh throughout.
> **Owner checkpoint** after the hero frames and the title check (§10, stage 1). Stop there and wait.
> This game must show off what Opus 5.5 can draw and build: full quality bar, no shortcuts.

## 0. Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`, `docs/ARCHITECTURE.md` (kit,
   manifest, shell, Keyring, folder map, "Adding a game"), `docs/NAVIGATION.md`, `docs/templates/`.
2. Stickler (`lib/stickler`, `components/stickler`) as the closest existing game: a turn-based duel against a CPU
   with a personality. Never import from another game's folder.
3. The original, READ-ONLY, outside the repo: `E:\Projects\BASIC Programs\Porting\src\awari.bas`. Describe its
   behaviour in your own words; never copy its messages.

One id everywhere: `long-memory` → `app/long-memory/`, `lib/long-memory/`, `components/long-memory/`,
`docs/long-memory/`. If the owner picks another title at the checkpoint, keep the id and change only the title.

## 1. The pitch

Awari (1978) is a mancala game against a computer that **learns from losing**: it records the opening moves of
every game it fails to win and steers away from them next time. Beat it with a trick and it will not fall for the
same trick twice. It also forgets everything when the program stops, and crashes after its fiftieth defeat. We
keep the learning opponent at the centre, give it a memory that persists and that the player can see, and add the
real mancala games its rules were loosely based on.

- **Title (working):** Long Memory. **Tagline:** "Beat it once. It remembers."
- **Teaser:** A seed-sowing game as old as history, against an opponent that studies every loss. Win with a clever
  line and watch it learn; then play traditional Oware and Kalah, or crack today's endgame puzzle.
- **Category:** Strategy board game. **Players:** 1–2. **Session:** 5–10 minutes.

## 2. What the original does (verify every point; record in NOTES.md)

| Topic | Behaviour to verify |
|---|---|
| Board | 6 pits per side, **3 seeds each** (36 total), a store at each end |
| Sowing | Seeds go into every hole in turn **including the opponent's store**: your sowing can score for the opponent |
| Extra move | Ending in your own store gives one extra move, but only one: a second store landing does not chain |
| Capture | Ending in an empty hole other than a store (on **either** side) captures the stones opposite plus the last stone into the mover's store, if the opposite hole is not empty |
| End | When either side's pits are empty; remaining seeds are **not** swept to their owners; the score is store against store |
| The learner | Encodes the first 8 moves of each game in base 6 (`F(N)`); when the computer does not win, it keeps that record (`N=N+1`) and later subtracts 2 from any move that follows a recorded losing line |
| Evaluation | One move deep: its own gain minus the human's best capture reply. Check whether `Q` is reset between candidate moves (it appears not to be, so a stale value leaks between candidates) and measure the effect |
| Limits | `F` is dimensioned 50: after about 50 non-wins the program crashes with a subscript error; the learning is lost when the program ends |
| Small things | The computer prints its move with `CHR$(42+M)`, turning 7–12 into the digits 1–6; line 900 is a debug dump that prints the board instead of the memory |
| Name and lineage | The rules (stores, extra moves, opposite capture) are closer to the Kalah family than to Oware, the West African game whose Ghanaian name is close to "Awari". Verify the author and publication (*BASIC Computer Games*), and the traditional names and rules you cite, with sources |

Simulate: the 1978 learner against a random player and against a fixed-strategy player over many games, showing its
win rate rising as it learns; and with the `Q` bug fixed versus as written.

## 3. Game design

### 3.1 Rule sets (one engine, three rule modules)

| Rule set | Seeds | Notes |
|---|---|---|
| **1978 Awari** | 3 per pit | Exactly as in §2, including sowing into the opponent's store, the single extra move and no end sweep |
| **Oware (Abapa)** | 4 per pit | No stores in the sowing loop; captures of 2 or 3 on the opponent's side, chaining backwards; skip the origin pit on laps of 12+; the "don't starve the opponent" rule; verify every rule against a reliable source |
| **Kalah** | 4 per pit (option 3–6) | Sowing into your own store only, extra turns chain, opposite capture, remaining seeds swept at the end |

Each rule set has a short animated rules card shown the first time it is played.

### 3.2 Opponents

| Opponent | How it plays |
|---|---|
| **The Learner** (default, 1978 Awari) | The 1978 algorithm, faithfully, with one change: its memory persists across sessions (kit save) and has no 50-game limit. A setting offers "learn as in 1978" (memory wiped each session) |
| **The Scholar** | A strong search opponent (minimax with alpha-beta, depth by difficulty) for all three rule sets: Easy, Normal, Hard |
| **A friend** | Two players on one screen |

**The memory, made visible.** A "Memory Book" panel shows every line the Learner has stored (as small move
sequences on miniature boards, with the date it learned them), and during play a soft highlight shows when the
Learner is avoiding a move because of a past loss ("It remembers this"). The player can wipe the memory from
settings (with confirmation).

### 3.3 Modes

| Mode | What |
|---|---|
| Play | Pick a rule set and an opponent |
| Daily Endgame | One endgame position per day ("win from here in N moves" or "win by at least K"), the same for everyone, verified solvable by the solver; kit daily numbering and share |
| 1970s mode | A terminal that plays the 1978 program turn for turn with every quirk (the stale `Q`, the digit trick, no end sweep); after 50 non-wins in one session it shows a playful "SUBSCRIPT OUT OF RANGE" screen instead of crashing. Every line written fresh |

Daily share example (emoji only in the share string): `Long Memory · Daily Endgame #3 · solved in 4 moves 🌰🌰🌰`

### 3.4 Achievements (~10, through the Keyring)

Examples, rename freely: First Harvest; Taught It Something (beat the Learner); Same Trick Twice (beat it again with
the same opening — very hard); Fifty Lessons (the Learner has 50 memories); Grand Slam (Oware capture of 3+
holes in one move); Chain Reaction (Kalah: three extra turns in a row); Scholar's Bane (beat Hard); Daily Sower (7
dailies); Board Wipe (wipe the memory); Subscript (the 1970s crash joke — secret).

## 4. Interaction

Click a pit or press `1`–`6` (your pits left to right). Hovering a pit previews the sowing path and where the last
seed lands (capture and extra-move hints, toggleable). `Z` undo (only against the Scholar and a friend, not the
Learner, not the Daily). Sowing animation can be skipped or sped up.

## 5. Screens

Game menu (inside GameShell) over a live board · rule-set and opponent pick · board · Memory Book · rules cards ·
Daily Endgame · 1970s terminal · results (standard actions) · records · settings.

## 6. Art direction — one style: the carved board

A hand-carved hardwood mancala board, seen at a slight angle from above, with real depth in the pits, wood grain,
tool marks and a worn polish where hands rest. Seeds are glossy natural seeds (each slightly different in shape and
colour), physically settling into the pits with small bounces and clicks. Our own design, respectful and not a
copy of any specific museum piece; if the board carries ornament, keep it abstract and say in NOTES.md what it
draws on.
- **Light:** a sunlit courtyard table, crisp shadows, warm wood.
- **Dark:** an evening table under a single warm lamp, the polish glinting.
- **The Learner** is not a character with a face: it is a small brass-bound book beside the board (the Memory Book)
  whose pages turn when it consults its memory and that glows faintly when it avoids a remembered move.

**Signature moments (spend the effort here):**
1. *Sowing* — a hand-less, graceful arc of seeds dropping one by one into each pit, the count rising with a click.
2. *Capture* — the opposite pit's seeds lift together and pour into the store in a cascade.
3. *It remembers* — when the Learner avoids a remembered line, the book opens, a page glows, and a faint ghost of
   the old losing move fades over the board.

Zero raster: wood grain, seed shapes and lighting from noise and shaders, not images. Canvas/WebGL or SVG (your
ADR). 60 fps at 1920×1080; reduced motion: seeds appear in place without arcs, simple fades.

**Sound** (WebAudio): seed clicks pitched by pit depth, wood knocks, a soft page turn; master mute from the kit.

`demo(seed)` for the Hall: a silent loop of sowing on the carved board.

## 7. Settings

Rule set default · seeds per pit (Kalah) · move preview on/off · animation speed · Learner memory: persistent / as in
1978 · wipe the Learner's memory · reduced motion · sound · reset game data.

## 8. Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Sow from a pit | Click | `1`–`6` |
| Undo (Scholar, friend) | Button | `Z` |
| Memory Book | Book | `B` |
| Skip animation | Click | `Space` |
| Pause | Pause button | `Esc` |
| Results | Buttons | `R` play again, `H` Hall |

## 9. Engineering and tests

- Pure engine in `lib/long-memory/` (no DOM): the three rule modules, the 1978 Learner (faithful, with the memory
  persisted through the kit save), the Scholar (alpha-beta), the endgame solver and the daily generator. Kit RNG;
  deterministic.
- `scripts/check-long-memory.ts` as `check:long-memory` in `npm run check`: rule tests for each rule set against
  hand-worked positions; the 1978 module reproduces the original's moves for given positions and memories; every
  daily endgame solvable as stated; simulation numbers from §2 within tolerance.
- Playwright (game-scoped config, port **3219**): every rule set against every opponent type, by mouse and
  keyboard-only; the Memory Book (including persistence across reloads and the wipe); the Daily; the terminal;
  settings; every exit path. Add all screens to `npm run shots` (1280×720 and 1920×1080, both appearances).

## 10. Staged workflow

1. **Hero frames and title check first.** Live at 1920×1080 in light and dark: (a) the carved board mid-sow; (b) a
   capture cascade; (c) the Memory Book glowing as the Learner avoids a remembered move. At least **five** critique rounds
   against "would this be the README hero image?"; save to `docs/long-memory/media/hero/`. Also search for games
   already called "Long Memory" and propose two alternatives if it is taken. **Stop and wait for the owner.**
2. Engine, rule modules, Learner, Scholar, solver, checks; NOTES.md.  3. Wireframes with full input.  4. Art pass.
5. Modes, Memory Book, Daily, terminal.  6. Sound and feel.  7. Critique loop (≥3 rounds, both appearances, both sizes).
8. Hall integration, docs, final checks.

## 11. Documentation (`docs/long-memory/`, Mermaid only)

ABOUT (the 1978 learner, the mancala family, Oware and Kalah, why play), HOW-TO-PLAY (each rule set), ARCHITECTURE
(engine, rule modules and how to add one, the Learner's memory format, where every visual and sound lives),
ORIGINAL-ARCHITECTURE (Mermaid diagram of the program and of the learning loop), CHANGES-FROM-ORIGINAL, NOTES. One
ADR for rendering. PROGRESS row.

## 12. Content rules

All ages. Every line of copy is ours. Mancala games come from living traditions: name them correctly, describe their
origins only as verified and sourced, and avoid exoticising language. The Learner is described as a pattern-memory,
not as a person.

## 13. When you finish, report

What you built; the verified facts (including the `Q` question and the learning curve); performance; deviations and
why; kit candidates; commands; tokens and time if your tool shows them.

## 14. Hall integration

Manifest `long-memory` (inspiredBy: originalTitle "Awari", file `AWARI.BAS`, publisher "Creative Computing", author
and year as verified), emblem as SVG path data (two rows of pits with a seed arc), palette, stats (36 seeds · 3 rule
sets · 1 long memory), modes, moons (the rule sets), trivia in our words from verified facts. Achievements through
the kit; kit daily with its own epoch; `demo(seed)`. Add the manifest to `lib/catalog.ts` at the very end,
re-reading the file first.

## 15. Parallel rules

Kit owner: **none**; write helpers in `lib/long-memory/` and list them as kit candidates. May run alongside prompts
in other game folders. Shared files (`lib/catalog.ts`, `package.json` scripts) only at the very end, re-reading
them first. Shared dev server http://localhost:3210; your Playwright uses 3219. Never stop processes you did not
start. No commits, no pushes.
