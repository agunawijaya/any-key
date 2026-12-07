# Prompt 05a — The Great Remainder: the stage, the gear machine, Boomerang, The Liar's Gear, Mind Duel, Daily Riddle, 1978 mode (inspired by "Nicoma", Creative Computing)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Runs alone, or in parallel with prompts that
> stay in their own game folders (§15). Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames, including 2–3 magician variants for the owner to choose from
> (§10, stage 1). Stop there and wait. Prompts 05b and 05c add more acts; build the act layer so they plug in.

## 0. Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`, `docs/ARCHITECTURE.md` (kit,
   manifest, shell, Keyring, folder map, "Adding a game"), `docs/NAVIGATION.md`, `docs/adr/`, `docs/templates/`.
2. Two Humps (`lib/two-humps`, `components/two-humps`) as the latest example on the kit. Never import from
   another game's folder.
3. The originals, READ-ONLY, outside the repo: `E:\Projects\BASIC Programs\Porting\src\nicoma.bas` (this game's
   source) and `chief.bas` (only its arithmetic is used, in 05b). Describe behaviour in your own words; never
   copy their messages. `chief.bas` uses an ethnic stereotype as its persona: none of it enters the repo.
4. This whole prompt. §14 (Hall integration) overrides earlier sections.

One id everywhere: `great-remainder` → `app/great-remainder/`, `lib/great-remainder/`,
`components/great-remainder/`, `docs/great-remainder/`.

## 1. The pitch

The 1978 program asks you to think of a number from 1 to 100 and tell it the remainders after dividing by 3, 5
and 7. It "thinks for a moment" and names your number. The thinking is an empty delay loop; the answer is the
Chinese remainder theorem, which the program credits to Nicomachus (c. AD 90). We turn the trick into a magic
show with a book of seven tricks: first the magician reads your mind, then the curtain opens on how it works,
and you learn to do it yourself.

- **Title and stage name:** The Great Remainder. **Tagline:** "Think of a number. Any number."
- **Teaser:** A stage magician reads your mind with arithmetic older than the Roman Empire, then teaches you the
  secret. Seven tricks, a mind duel against the magician, and a riddle every day.
- **Category:** Puzzle / magic. **Players:** 1 (Perform mode is for a live audience). **Session:** 2–15 minutes.

## 2. What the original does (verify every point; record in NOTES.md)

| Topic | Behaviour to verify |
|---|---|
| The trick | Answer = 70a + 21b + 15c, reduced by subtracting 105 while above 105 |
| Fake thinking | "Let me think a moment" is an empty `FOR` loop of 1500 iterations; the answer is ready instantly |
| Range | Works for 1–104 (the prompt says 1–100); 105 gives 0; 0,0,0 gives 0 |
| Lies and typos | Impossible remainders (e.g. 5 for ÷3) are accepted, give a wrong number, and the program then blames the player's arithmetic |
| Negatives | Negative remainders give a negative answer: the loop only subtracts when above 105 |
| Yes/no | Only upper-case YES/NO are understood; anything else gets a "don't understand" line and a retry |
| No exit | It loops forever; only Ctrl+Break stops it |
| Attribution | Verify the Nicomachus credit (which work, what it actually contains) and the same problem in Sunzi's *Suanjing* (remainders 2, 3, 2 → 23). Say plainly what you could verify and what you could not |

## 3. Game design

### 3.1 The book of tricks (the act layer)

Every trick is an **act** behind one `Act` interface: a Show (the magician performs it on the player), a Reveal
(the curtain opens on the mathematics, visually), and an Apprentice track (the player learns to do it, then
performs it against the clock or for a live audience). Acts are listed in a **book of tricks**; each act
mastered becomes a keycap on the Keyring. 05a builds the layer and two acts; 05b and 05c add five more.

| Act | Prompt | Mathematics |
|---|---|---|
| 1. Boomerang (3-5-7) | 05a | Chinese remainder theorem |
| 7. The Liar's Gear | 05a | Redundant residues: detecting and correcting a lie |
| 2. Mind Cards | 05b | Binary |
| 3. The Undo Machine | 05b | Inverse operations (from `chief.bas`) |
| 4. 21 Cards | 05b | Base 3 |
| 5. Always 1089 | 05c | Digit algebra |
| 6. Doomsday | 05c | Conway's day-of-the-week algorithm |

Acts unlock in the book by story order (finish an act's Show to open its Apprentice track). This is narrative
pacing, not levelling: every Show is available from the start in the book's contents page.

### 3.2 Act 1 — Boomerang

- **Show.** Think of a number from 1 to 104 (we use the true range and say why in the Reveal). The magician asks
  for three remainders. The player enters them on three dials. The magician "concentrates" (a short, honest
  flourish, not a fake delay: the Reveal later admits the 1978 program faked its thinking), then the number
  flies out in a boomerang arc and lands in the magician's hand on a card.
- **Reveal: the gear machine.** Three brass gears with 3, 5 and 7 teeth mesh behind the magician. Turning the
  crank *n* steps leaves each gear showing *n*'s remainder. The machine shows why the three readings pin down one
  number, and that all three gears only line up again after 105 steps. Then the formula 70a + 21b + 15c,
  explained by showing what 70, 21 and 15 each do to the gears.
- **Apprentice.** Lessons (find a number from two gears, then three), then performances: the audience gives
  remainders, the player names the number. Hints show the gears; mastery means performing without them.
- **Lies are caught, gently.** An impossible remainder makes the dial refuse it with a wink; a consistent but
  wrong set gets "Are you sure? Count again" instead of blaming the player (the 1978 behaviour is kept for the
  1978 mode).

### 3.3 Act 7 — The Liar's Gear (the finale)

The audience may lie once. A fourth gear (choose a modulus coprime to 3, 5, 7, e.g. 11; verify the maths)
gives redundancy: with four gears and one lie, the magician can tell **that** someone lied; with a fifth gear,
**which** answer was the lie and the true number. Show: the magician catches the lie with a flourish. Reveal:
the redundant gear visibly disagrees with the others. Apprentice: catch lies yourself. Verify the detection and
correction claims for the exact moduli and ranges you choose, and lock them in tests.

### 3.4 Modes

| Mode | What |
|---|---|
| The Show | The book of tricks: each act's Show → Reveal → Apprentice |
| Mind Duel | Roles reversed: the magician hides a number; the player asks "what's the remainder after dividing by k?" with a limited budget of questions and wins by naming it. Difficulty sets the range (up to 1,000) and which divisors are allowed. Endless and procedural |
| Daily Riddle | One Sunzi-style remainder riddle per day, the same for everyone; kit daily numbering; share |
| 1978 mode | A terminal that plays the original turn for turn with every quirk (delay loop, 1–100 prompt, accepts impossible remainders and blames you, negative answers, upper-case YES only, no exit until the player presses Esc, which we add), every line written fresh |

05b adds Speed Apprentice and Perform. Daily share example (emoji only in the share string):

```
The Great Remainder · Daily Riddle #4
🎩 ⚙️3 ⚙️5 ⚙️7 → solved in 2 tries
```

### 3.5 Achievements for 05a (~8, routed to the Keyring)

Examples, rename freely: Mind Read (see the first Show); Behind the Curtain (watch a Reveal); Gearhead (perform
Boomerang without hints); Caught You (catch a lie); The Honest Liar (find which answer lied); Duelist (win a Mind
Duel at 1,000); Riddler (solve 7 Daily Riddles); 1978 Seance (get the 1978 program to guess a negative number —
secret).

## 4. Interaction

- Number entry on brass dials: scroll, drag, arrow keys or type digits; `Enter` confirms.
- Show pacing: the player advances with `Space`/click; flourishes can be skipped with a second press.
- The gear machine in Reveals is hands-on: drag the crank (or hold `→`/`←`) and watch the gears turn.
- Mind Duel: pick a divisor from a row of gear tokens (keys `2`–`9`, more by typing), then guess the number.

## 5. Screens

Game menu (inside GameShell) over the live stage · the book of tricks (contents page with each act's progress) ·
Show stage · Reveal (the gear machine and its cutaway) · Apprentice lessons and performances · Mind Duel table ·
Daily Riddle · 1978 terminal · records · settings · results via the standard actions.

## 6. Art direction — "The Great Remainder" poster style

- **Style:** vector illustration in the manner of early-1900s stage-magic lithograph posters: bold flat colour
  fields with limited gradients, strong ink outlines, ornamental lettering, stars and sunburst rays behind
  the magician, with our own motifs (gears, numerals, boomerangs). Our own designs throughout;
  no copied posters.
- **The magician:** a human character in this poster style. In the hero stage draw **2–3 variants** (different
  gender, age, costume and colour scheme) and let the owner choose; then build the chosen one. Rigged for a
  small set of strong poses (welcome, concentrate, reveal, catch-the-lie, bow) with smooth pose-to-pose
  transitions, eyes and eyebrows that act, and **detailed hands**: card fans, finger snaps, a cape flick.
- **The stage:** velvet curtains, footlights, an ornate proscenium with numerals in the plasterwork. Light
  appearance: a matinee poster on cream paper, warm daylight through a high window. Dark appearance: the evening
  show, a single spotlight, the gear machine glinting.
- **The gear machine:** brass gears with real tooth profiles, engraved numerals, a crank, glass housing,
  highlights that move as the gears turn. It is the collection's showpiece for "drawn in code".
- **Signature moments (spend the effort here):**
  1. *The boomerang reveal* — the number flies out across the stage in an arc trailing gold dust and lands on a
     card the magician holds up; the poster lettering behind animates into the number.
  2. *The curtain opens* — the curtain parts to reveal the gear machine; the cutaway fades in and the gears
     start turning in step with the player's number.
  3. *Caught you* — on a lie, every gear stops, the redundant gear glows red, the magician turns and points at the
     audience, a comic "gasp" from the crowd.
- Zero raster. Rendering: SVG for the poster art, Canvas/WebGL only where it helps (your ADR). 60 fps at
  1920×1080; reduced motion swaps flights for fades and keeps the gears still unless the player turns them.
- **Sound** (WebAudio): stage ambience, a drum roll, cymbal, gear ticks with pitch by gear size, crowd reactions;
  master mute from the kit.
- `demo(seed)` for the Hall: a silent loop of the gears turning behind the magician's silhouette.

## 7. Settings

Hint level (gears visible / on request / off) · number entry style (dials / keypad) · show pacing (full /
brisk) · reduced motion (follows system) · sound · reset The Great Remainder data. The chosen magician variant is
fixed after the owner's choice (not a setting).

## 8. Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Enter numbers | Dials, drag or scroll | Arrows, digits, `Enter` |
| Advance / skip flourish | Click | `Space` |
| Turn the gears | Drag the crank | Hold `←` / `→` |
| Pause | Pause button | `Esc` |
| Results | Buttons | `R` play again, `H` Hall |

## 9. Engineering and tests

- Pure engine in `lib/great-remainder/` (no DOM): the act interface and registry, CRT solver, the Liar's Gear
  detection and correction, Mind Duel generator and optimal-question solver (for hints and for difficulty
  tuning), Daily Riddle generator, the 1978 rules as a separate module. Kit RNG; deterministic.
- `scripts/check-great-remainder.ts` as `check:great-remainder` in `npm run check`: every number 0–104 round-trips
  through Boomerang; Liar's Gear detects every single lie and corrects every single lie with the fifth gear, for
  the moduli and range chosen; every Mind Duel at each difficulty is solvable within its question budget by the
  solver; Daily Riddles have exactly one answer in range.
- 1978 golden tests: delay loop present, 105 → 0, impossible remainders accepted and blamed, negative answers,
  upper-case only.
- Playwright (game-scoped config, port **3215**): each act's Show → Reveal → Apprentice, Mind Duel, Daily, 1978
  mode, by mouse and keyboard-only, every exit path. Add the game's screens to `npm run shots`.

## 10. Staged workflow

1. **Hero frames first**, live, at 1920×1080 in light and dark: (a) **2–3 magician variants** on the poster stage
   for the owner to choose from; (b) the boomerang reveal mid-flight; (c) the curtain opening on the gear machine.
   At least five critique rounds against "would this be the README hero image?"; save to
   `docs/great-remainder/media/hero/`; **stop and wait for the owner** (who picks a magician).
2. Engine, solvers, checks, 1978 module; NOTES.md.  3. Wireframes with full input.  4. Art pass (magician rig,
   stage, gear machine).  5. Acts 1 and 7, Mind Duel, Daily.  6. Sound and feel.  7. Critique loop (≥3 rounds,
   both appearances, both sizes).  8. Hall integration, docs, final checks.

## 11. Documentation (`docs/great-remainder/`, Mermaid only)

ABOUT (the brochure: the 1978 program, Nicomachus and Sunzi, the book of tricks, why play), HOW-TO-PLAY,
ARCHITECTURE (engine, act interface and **how to add an act** for 05b/05c, renderer, where every visual and
sound lives), ORIGINAL-ARCHITECTURE (Mermaid diagram of the program's loop), CHANGES-FROM-ORIGINAL, NOTES. ADRs
for rendering and the act interface. PROGRESS row.

## 12. Content rules

All ages. The magician is warm and funny, never mocking the player. Every line of copy is ours. Mathematics
must be correct and explained without jargon first, with the proper names (Chinese remainder theorem, modulo)
given once the player has seen the idea. Historical claims only as verified, with sources in NOTES.md.

## 13. When you finish, report

What you built; the verified facts (including the attribution question); check results; performance; deviations
and why; kit candidates; what 05b needs from the act interface; commands; tokens and time if your tool shows
them.

## 14. Hall integration

Manifest `great-remainder` (inspiredBy: originalTitle "Nicoma", file `NICOMA.BAS`, publisher "Creative
Computing", year 1978 unless the source verifies otherwise), emblem as SVG path data (a top hat with a gear),
palette, stats (7 tricks · 105 numbers · 1 lie allowed), modes, moons (the seven acts; mark 05b/05c ones as
coming), trivia in our words from verified facts. Achievements through the kit; kit daily with its own epoch;
`demo(seed)`. Add the manifest to `lib/catalog.ts` at the very end, re-reading the file first.

## 15. Parallel rules

Kit owner this wave: **none**; write helpers in `lib/great-remainder/` and list them as kit candidates. May run
alongside prompts that stay in their own game folders (e.g. 04a/04b). Shared dev server http://localhost:3210;
your Playwright uses 3215. Never stop processes you did not start. No commits, no pushes.
