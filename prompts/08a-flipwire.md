# Prompt 08a — Flipwire: engine and solver, style layer, the Brass Switchboard style, Classic Wiring, Light Boards, Daily Wiring, 1970s mode (inspired by "Flipflop", Michael Cass, Creative Computing)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Runs alone, or in parallel with prompts that
> stay in their own game folders (§15). Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (§10, stage 1). Stop there and wait.
> 08b adds the Hidden Circuits campaign; 08c adds three more visual styles. Build the board, rule and style layers
> so they plug in without engine changes.

## 0. Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`, `docs/ARCHITECTURE.md` (kit,
   manifest, shell, Keyring, folder map, "Adding a game"), `docs/NAVIGATION.md`, `docs/adr/`, `docs/templates/`.
2. Two Humps as the latest example on the kit. Never import from another game's folder.
3. The original, READ-ONLY, outside the repo: `E:\Projects\BASIC Programs\Porting\src\flipflop.bas`. Describe its
   behaviour in your own words; never copy its messages.
4. This whole prompt. §14 (Hall integration) overrides earlier sections.

One id everywhere: `flipwire` → `app/flipwire/`, `lib/flipwire/`, `components/flipwire/`, `docs/flipwire/`.

## 1. The pitch

Flipflop looks like a ten-switch toy: turn a row of X's into O's. Its source hides the real game: every switch is
secretly wired to a partner that flips with it, the wiring is drawn from a trigonometric formula re-seeded every
puzzle, pressing the same switch twice in a row uses a second, different wiring, and some switches are wired to an
eleventh switch that the program never shows. Flipwire is about discovering hidden wiring, with the wires appearing
behind the glass as you work them out.

- **Title:** Flipwire. **Tagline:** "Every switch is wired to a secret."
- **Teaser:** A row of switches, a tangle of hidden wires, and one switch nobody can see. Work out the wiring,
  light every lamp, then take on classic light-switch boards and a daily circuit for everyone.
- **Category:** Logic puzzle. **Players:** 1. **Session:** 2–10 minutes.

## 2. What the original does (verify every point; record in NOTES.md)

| Topic | Behaviour to verify |
|---|---|
| Goal | Turn positions 1–10 from X to O; 12 presses or fewer earns praise |
| Hidden partner | Pressing N toggles N and a partner computed from N and the puzzle's random seed Q by a trigonometric formula (`TAN`, `SIN`, `336*SIN(8*N)`), reduced to 0–9 |
| The eleventh switch | Partner 0 is a real array slot that is never displayed: those presses appear to change only one position |
| Position 10 | Can never be anyone's partner (partners are 0–9) |
| Second wiring | Pressing the same number twice in a row uses a different formula (`1/TAN…`, `COS`), i.e. a second hidden wiring |
| Self-partner | What happens when a partner equals the pressed switch (trace the `GOTO 420/530` loops) |
| Reset (0) | Restores the X's but keeps the press count and the "last pressed" memory, so the second wiring can trigger right after a reset |
| New puzzle (11) | New seed, count reset |
| Inputs | Non-integers rejected; above 11 rejected; negative numbers are not checked and crash with a subscript error |
| Solvability | As toggles over GF(2), decide whether every seeded puzzle is solvable and find minimum presses |
| Author | "Created by Michael Cass"; verify where it was published (*BASIC Computer Games* / Creative Computing) |

Simulate: across many seeds, the distribution of partner maps (how often the ghost slot appears, self-partners),
minimum solution lengths, and how often a player meets the 12-press standard with a sensible strategy.

## 3. Game design

### 3.1 The layers

- **Board:** a set of switches with positions (row, ring, grid, free shapes), some possibly hidden (ghosts).
- **Rule:** what a press toggles. Visible rules (Lights Out: self plus neighbours) or hidden wiring (each switch
  has one or more secret partners; optional "repeat wiring" used when the same switch is pressed twice in a row).
- **Solver:** linear algebra over GF(2) for minimum solutions, solvability and hints; for repeat wiring, a search
  over the small state space. Every board the game shows must be solvable.
- **Style:** how switches, wires, lamps and the board are drawn (§6).

### 3.2 Modes (08a builds these four; 08b adds Hidden Circuits)

| Mode | What |
|---|---|
| **Classic Wiring** | Ten switches in a row with hidden wiring, one ghost switch, the repeat wiring, the 12-press standard. As a press reveals a pair, the wire **appears behind the glass**; a notebook panel logs every press and what changed, and the player can pin their own guesses ("I think 3 is wired to 7") |
| **Light Boards** (Lights Out-style) | Visible-rule boards: the classic 5×5, rows, rings, hexes, irregular shapes; minimum-press par and medals; hint button that reveals one press of a minimal solution |
| **Daily Wiring** | One hidden-wiring board per day, the same for everyone; kit daily numbering and share |
| **1970s mode** | A terminal playing the original turn for turn with every quirk (the formulas, the invisible slot, the second wiring, reset keeping the count, the 12-press verdict); negative input shows a playful "SUBSCRIPT OUT OF RANGE" instead of crashing. Every line written fresh |

Daily share example (emoji only in the share string):

```
Flipwire · Daily Wiring #7
💡💡💡💡💡💡💡💡💡💡 in 9 presses (par 8) · ghost found 👻
```

### 3.3 Achievements for 08a (~8, through the Keyring)

Examples, rename freely: First Light; Under Twelve; Ghost Hunter (find the eleventh switch); Double Back (trigger
the repeat wiring knowingly); Par Excellence (solve a Light Board at par); Full Grid (every Light Board);
Daily Electrician (7 dailies); Subscript (the 1970s crash joke — secret).

## 4. Interaction

- Click a switch or press its key (`1`–`9`, `0` for 10 in Classic; arrows + `Enter` on grids). `R` resets the board
  (with confirmation if it costs a medal), `N` new board, `Z` undo (not in Daily or 1970s).
- The notebook: every press is logged with before/after; the player can drag a line between two switches to mark
  a suspected wire (drawn as a pencil line until proven).
- Feedback within one frame; flip animations under 300 ms.

## 5. Screens

Game menu (inside GameShell) over a live board · mode pick · board · notebook panel · results (standard actions) ·
board select for Light Boards · records · settings.

## 6. Art direction — the style layer and the Brass Switchboard

**Style layer.** `components/flipwire/styles/<style>/` each export the board surface, switch/lamp states, wires
(hidden, suspected, revealed), the ghost switch, the solve celebration and ambience, behind one `Style` interface.
Styles are cosmetic: rules, boards and dailies never depend on them. The style is a **player preference in
settings**, not an unlock. 08a builds the interface and the **Brass Switchboard** (default); 08c adds Neon Tubes,
Paper Lanterns and Glow Sea.

**Brass Switchboard.** A 19th-century telegraph and switchboard panel: polished walnut, brass toggle levers with
porcelain knobs, glass-domed filament bulbs above each switch, an engraved nameplate. Behind a frosted glass panel
the hidden copper wires wait: when a pair is discovered, the glass clears along that path and the wire glows. The
ghost switch is a dim, unlabelled bulb at the end of the panel, almost invisible, that flickers when it is toggled.
- **Light:** a bright workshop, warm wood, brass highlights.
- **Dark:** a dark room, filaments glowing amber, revealed wires carrying a soft travelling glow.

**Signature moments (spend the effort here):**
1. *A wire revealed* — the frost melts away along the path and the copper wire lights up from end to end with a
   travelling spark.
2. *The ghost appears* — the first time the player catches the eleventh switch, the hidden bulb flickers, then lights
   fully as its nameplate engraves itself.
3. *Solved* — every bulb lights in sequence, the whole panel hums, and the revealed wiring diagram glows as one
   circuit.

Zero raster. SVG for the panel and wires, Canvas/WebGL for glow and glass where it helps (your ADR). 60 fps at
1920×1080; reduced motion: no travelling sparks or flicker, simple fades.

**Sound** (WebAudio): lever clack, relay click, filament hum, glass shimmer on reveal, a chord on solve; master
mute from the kit.

`demo(seed)` for the Hall: a silent loop of wires revealing behind the glass.

## 7. Settings

Style (Brass Switchboard now; more in 08c) · notebook auto-marking (off / reveal proven wires / also suggest) ·
undo allowed (casual modes) · reduced motion · sound · reset Flipwire data.

## 8. Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Press a switch | Click | `1`–`9`, `0` (Classic); arrows + `Enter` (grids) |
| Mark a suspected wire | Drag between switches | `M` then two keys |
| Undo / reset / new | Buttons | `Z` / `R` / `N` |
| Notebook | Panel | `J` |
| Pause | Pause button | `Esc` |
| Results | Buttons | `R` play again, `H` Hall |

## 9. Engineering and tests

- Pure engine in `lib/flipwire/` (no DOM): boards, rules, hidden wiring generators (our own seeded generator for
  the modern modes; the 1973 formulas only in the 1970s module), the GF(2) solver and the repeat-wiring search, the
  board generator for Light Boards and Daily. Kit RNG; deterministic.
- `scripts/check-flipwire.ts` as `check:flipwire` in `npm run check`: every shipped Light Board and a large
  sample of generated and daily boards are solvable, with verified minimum solutions; the 1970s module reproduces
  the original's partner maps for given seeds; simulation numbers from §2 within tolerance.
- Playwright (game-scoped config, port **3218**): every mode by mouse and keyboard-only, notebook marking, undo,
  every exit path. Add the game's screens to `npm run shots`.

## 10. Staged workflow

1. **Hero frames first**, live, at 1920×1080 in light and dark: (a) the Brass Switchboard mid-puzzle with two
   wires revealed behind the glass; (b) the ghost switch flickering into view; (c) the solved panel fully lit. At
   least five critique rounds against "would this be the README hero image?"; save to `docs/flipwire/media/hero/`;
   **stop and wait for the owner.**
2. Engine, solver, checks; NOTES.md.  3. Wireframes with full input.  4. Style layer and Brass Switchboard art.
5. Classic Wiring, notebook, Light Boards, Daily, 1970s.  6. Sound and feel.  7. Critique loop (≥3 rounds,
   both appearances, both sizes).  8. Hall integration, docs, final checks.

## 11. Documentation (`docs/flipwire/`, Mermaid only)

ABOUT (the brochure: Michael Cass's puzzle, the hidden wiring, the eleventh switch, Lights Out's family, why
play), HOW-TO-PLAY (including how to deduce wiring), ARCHITECTURE (engine, solver, board/rule/style interfaces and
**how to add a style**, where every visual and sound lives), ORIGINAL-ARCHITECTURE (Mermaid diagram of the press
logic and both formulas), CHANGES-FROM-ORIGINAL, NOTES. ADRs for rendering, the solver and the style interface.
PROGRESS row.

## 12. Content rules

All ages. Every line of copy is ours. Explain the mathematics (toggles, parity) without jargon first, naming it
once the player has seen the idea. "Lights Out" is a trademark of its maker: use it only as a description in the
docs ("a Lights Out-style puzzle"), never as a mode or UI title — call the mode **Light Boards** in the UI.

## 13. When you finish, report

What you built; the verified facts; solver and simulation results; performance; deviations and why; kit
candidates; what 08b and 08c need from the interfaces; commands; tokens and time if your tool shows them.

## 14. Hall integration

Manifest `flipwire` (inspiredBy: originalTitle "Flipflop", file `FLIPFLOP.BAS`, author Michael Cass, publisher
"Creative Computing", year as verified), emblem as SVG path data (a toggle with a wire), palette, stats (10
switches · 1 ghost · 12 presses), modes, moons (the styles; mark 08c ones as coming), trivia in our words from
verified facts. Achievements through the kit; `demo(seed)`. Add the manifest to `lib/catalog.ts` at the very end,
re-reading the file first.

## 15. Parallel rules

Kit owner this wave: **none**; write helpers in `lib/flipwire/` and list them as kit candidates. May run alongside
prompts in other game folders. Shared files (`lib/catalog.ts`, `package.json` scripts) only at the very end,
re-reading them first. Shared dev server http://localhost:3210; your Playwright uses 3218. Never stop processes you
did not start. No commits, no pushes.
