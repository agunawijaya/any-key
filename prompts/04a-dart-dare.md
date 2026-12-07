# Prompt 04a — Dart Dare: engine, throw meter, all modes, Lantern Festival venue (inspired by "Bullseye", Creative Computing)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 03 is committed. Runs alone, or in
> parallel with polish prompts that stay in their own game folders (§15). Recommended: Claude Opus 5.5, effort
> xhigh. **Owner checkpoint** after the meter prototype and hero frames (§10, stage 1). Stop there and wait.
> Prompt 04b adds two more venues afterwards; build the venue layer so they plug in without engine changes.

## 0. Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`, `docs/ARCHITECTURE.md` (kit,
   manifest, shell, Keyring, folder map, "Adding a game"), `docs/NAVIGATION.md`, `docs/adr/`, `docs/templates/`.
2. Two Humps as the most recent example of a game built on the kit (`lib/two-humps`, `components/two-humps`,
   its manifest, its 1982 mode). Study it; never import from another game's folder.
3. The original, READ-ONLY, outside the repo: `E:\Projects\BASIC Programs\Porting\src\bullseye.bas`. Describe
   its behaviour in your own words; never copy its messages.
4. This whole prompt. §14 (Hall integration) overrides earlier sections.

One id everywhere: `dart-dare` → `app/dart-dare/`, `lib/dart-dare/`, `components/dart-dare/`, `docs/dart-dare/`.

## 1. The pitch

The 1978 program lets up to twenty players throw darts at a four-ring target (10/20/30/40) until someone
reaches 200. You pick one of three throws. Its source hides an elegant design: **all three throws average
exactly 18 points**. The choice was never which throw is best; it is how much risk you can stomach. Behind when
the others are close to 200? Go fast. Ahead? Play it safe. And one of the three throws never worked at all.

- **Title:** Dart Dare. **Tagline:** "Same average. Different nerve."
- **Teaser:** Three throws, one average, a lot of nerve. Throw at a lantern-lit festival, a 1978 rec room or a
  space station, with friends on one screen or against rivals who each have their own idea of risk.
- **Category:** Party / skill. **Players:** 1–8 (1978 mode up to 20). **Session:** 3–10 minutes.

## 2. What the original does (verify every point; record in NOTES.md)

| Topic | Behaviour to verify |
|---|---|
| Throws and odds | Fast overarm: 35% 40, 10% 30, 5% 20, 0% 10, 50% miss. Controlled overarm: 1% 40, 22% 30, 34% 20, 42% 10, 1% miss. Underarm (as written on line 220): 5% 40, 20% 30, 30% 20, 40% 10, 5% miss |
| Equal averages | All three average 18 points per throw; compute and state it |
| The lost throw | `ON T GOTO 200, 210, 200` sends throw 3 to the fast-overarm odds; line 220 is never reached |
| Never ten | The fast throw's thresholds for 20 and 10 are equal, so it can never score 10 |
| Input | 0 is accepted and behaves as the fast throw; only below 0 or above 3 is refused |
| Rounds | Every player throws in every round; winners are checked only at the end of the round; everyone at or above 200 is announced, whatever their score |
| Limits | More than 10 simultaneous winners overflow `W(10)`; 0 players loops forever; more than 20 players is not checked |
| Lineage | Creative Computing, Morristown NJ; verify author and the book it appeared in, and say what you could not |

Simulate: average throws to 200 for each pure strategy and for a "clutch" policy (risky when behind), and the
win rate of each against the others in 2- and 4-player games.

## 3. Game design

### 3.1 The throw: pick a style, then the meter

1. **Pick a throw** (keys `1`–`3` or click): Fast, Controlled, Underarm (the lost throw, restored as the 1978
   author meant it). Each card shows its odds as a small ring chart and the honest line "average 18".
2. **The meter.** Each style has its own meter character, mapped from the original odds:

| Throw | Needle | Zones | Feel |
|---|---|---|---|
| Fast | Very fast sweep | A narrow gold zone; outside it mostly misses | Bullseye or nothing |
| Controlled | Slow sweep | Wide zones for 30/20/10, a tiny gold zone | Almost always on the board |
| Underarm | Medium speed with an irregular wobble | Medium zones | Anything can happen |

3. **Meter type is a game setting:** *One-click* (default: stop the needle) or *Pro two-click*, golf style:
   the first click sets power (too weak drops low, too strong flies high), the second sets accuracy.
4. **Fairness rule.** Zone widths are tuned by simulation so that a player with *average* timing (model:
   release error drawn from a calibrated distribution) gets each style's original odds within ±2 points per
   ring and an average of 18 ± 0.5. A skilled player can do better, but no style may become strictly better
   than another at any skill level: each keeps its character (Fast stays the high-variance throw). Document the
   model and the numbers in NOTES.md and lock them as tests.
5. **Accessibility setting "Steady hands":** the meter auto-stops with average timing; the player only chooses
   the style (this is exactly the 1978 game). Reduced motion slows the needle.

### 3.2 Rules

First to 200 wins; every round is played to the end, so the last thrower always gets a turn. If several
players cross 200 in the same round, the highest score wins; equal scores share the win (as in 1978, where
everyone over 200 was announced). One dart per turn, as in the original.

### 3.3 Modes

| Mode | What |
|---|---|
| Party | 2–8 players on one screen. Names and a colour each; a "pass the dart" handover screen between turns; a running standings rail |
| Vs CPU | 1–3 rivals: **Daredevil** (always Fast), **Steady** (always Controlled), **Wildcard** (loves Underarm), **Clutch** (risky when behind, safe when ahead, by the numbers). Each has a drawn face, a short reaction line per outcome, and timing that matches the average model |
| Solo Sprint | Reach 200 in as few throws as possible; a ladder of par targets with medals |
| Daily | Same seed for everyone: same needle phases and the same CPU field. Kit daily numbering and share |
| 1978 mode | A terminal that plays the original turn for turn: up to 20 players, typed names, throws 1–3 (0 accepted), the lost underarm, never-ten. When more than 10 players win in one round, show a playful "SUBSCRIPT OUT OF RANGE" glitch screen instead of crashing, then announce them all. Every line written fresh. Default venue: the 1978 rec room once 04b exists (the festival until then) |

Daily share example (emoji only in the share string, never in the UI):

```
Dart Dare · Daily #3
🎯🎯⚪🎯🔴🎯🎯  200 in 9 throws
Fast 4 · Controlled 4 · Underarm 1 · beat Clutch by 20
```

### 3.4 Achievements (~12, routed to the Keyring)

Examples, rename freely: First to 200; The Lost Throw (win using Underarm at least three times); Nerve of
Steel (win with Fast only); Slow and Steady (win with Controlled only); Comeback (win after trailing by 60+);
Clutch Beater (beat Clutch); Full House (an 8-player party); Throw Zero (secret: type 0 in the 1978 terminal
and watch it throw anyway); Sprint par on every ladder step; Pro Meter win; Three Bullseyes in a Row; 1978 Survivor (finish a 20-player 1978 game).


## 4. Interaction

- Throw cards: click or `1`–`3`. The meter: click, `Space` or `Enter` to release (twice in Pro mode).
- Party handover: a full-screen "Pass the dart to Rina" card; the next player presses any key or clicks.
- Feedback within one frame of release; the flight takes under 1.2 s (skippable with a second press) so a
  4-player round stays brisk. Turbo setting for CPU turns.
- Illegal inputs (throwing during a flight, Pro click out of order) are ignored quietly.

## 5. Screens

Game menu (inside GameShell) with a live venue behind it · player setup (party names and colours, CPU rival
pick, Sprint ladder) · the throw screen · pass-the-dart card · round summary (standings rail animates) ·
results (winner celebration, then the standard Results actions) · 1978 terminal · records · settings.

## 6. Art direction — the venue layer and the Lantern Festival

**Venue layer.** Separate the game from its surroundings: `components/dart-dare/venues/<venue>/` each export a
background scene, a board skin, lighting, ambient sound and celebration effects behind one `Venue` interface.
The engine, the meter and the odds never depend on the venue (hard rule for fairness and dailies). The venue
is a **player preference in settings** (not an unlock, not tied to levels), remembered per player profile.
This prompt builds the interface plus the **Lantern Festival**; 04b adds the 1978 rec room and the space
station.

**The throw screen.** First person: the throwing hand and dart at the bottom, the target ahead with real depth
(three.js lazy-loaded, or Canvas 2D with layered lighting — your ADR). The meter is built into the scene: an
arc that follows the swing of the arm, not a bar in a corner. The four rings use the original's values
(10/20/30/40); design the target as our own concentric board, not a pub dartboard.

**Lantern Festival.** Light: a bright daytime fair, striped awnings, bunting, crowds as soft silhouettes, sun
glare on the board. Dark: hundreds of paper lanterns bobbing on strings, a spotlight on the board, warm bokeh,
a night-market hum. The board hangs in a game booth with a hand-lettered sign "Dart Dare".

**Signature moments (spend the effort here):**
1. *The throw* — on release the camera follows the dart in slow motion with a light trail, then snaps back as
   it lands; the board shudders; the dart quivers with a thunk.
2. *Bullseye* — a ring of light ripples out from the centre, the lanterns sway, a burst of paper confetti.
3. *The win* — fireworks over the festival (dark) or a cascade of streamers and balloons (light); the
   winner's colour floods the booth sign.
4. *A miss* — the dart bounces off the booth frame and clatters to the floor; the crowd goes "ooh".

Everything drawn in code (zero raster). 60 fps at 1920×1080; reduced motion removes the slow-motion follow,
camera shake and fireworks, keeping clear cuts and a gentle glow.

**Sound** (WebAudio synthesis): swing whoosh, thunk by ring, miss clatter, crowd reactions, lantern-wind bed,
fireworks; master mute from the kit.

`demo(seed)` for the Hall: a silent loop of CPU rivals throwing at the festival booth.

## 7. Settings

Venue (Lantern Festival now; more in 04b) · meter type (One-click / Pro two-click) · Steady hands · turbo CPU
turns · flight camera (follow / fixed) · reduced motion (follows system) · sound · reset Dart Dare data.

## 8. Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Choose throw | Click card | `1` `2` `3` |
| Release (Pro: power, then accuracy) | Click | `Space` / `Enter` |
| Skip flight | Click | `Space` |
| Pause | Pause button | `Esc` |
| Results | Buttons | `R` play again, `H` Hall |

## 9. Engineering and tests

- Pure engine in `lib/dart-dare/` (no DOM): players, rounds, rules, outcomes from (style, release error), CPU
  policies, daily seeding; the 1978 rules as a separate module. Kit RNG; deterministic.
- **Meter calibration** script (`scripts/check-dart-dare.ts`, wired into `npm run check` as `check:dart-dare`):
  simulate the average-timing model for each style and meter type; assert the original odds (±2 points per ring)
  and the 18 ± 0.5 average; assert Fast keeps the highest variance at every skill level; assert no style
  dominates another across the skill range.
- 1978 golden tests: lost underarm, 0 accepted, never-ten, end-of-round winners, the >10-winners path.
- CPU tests: Clutch beats each pure strategy over many 2-player games; report win rates in NOTES.md.
- Playwright (game-scoped config, port **3214**): every mode by mouse and keyboard-only, both meter types,
  Steady hands, party handover with 8 players, every exit path. Add the game's screens to `npm run shots`.

## 10. Staged workflow

1. **Meter prototype and hero frames first.** A playable meter for all three styles in both meter types on a
   plain board (owner tries the feel), plus live hero frames at 1920×1080 in light and dark: (a) the
   slow-motion flight at the festival at night; (b) a bullseye ripple by day; (c) the win fireworks. At least
   five critique rounds against "would this be the README hero image?"; save to `docs/dart-dare/media/hero/`;
   **stop and wait for the owner.**
2. Engine, calibration, CPU policies, 1978 module; NOTES.md.  3. Wireframes with full input.  4. Venue layer
   and the Lantern Festival art pass.  5. Modes, party flow, Sprint ladder, daily.  6. Sound and feel.
7. Critique loop (≥3 rounds, both appearances, both sizes).  8. Hall integration, docs, final checks.

## 11. Documentation (`docs/dart-dare/`, Mermaid only)

ABOUT (the brochure: the 1978 program, the equal averages, the lost throw, the venues, why play), HOW-TO-PLAY,
ARCHITECTURE (engine, meter model and calibration, venue interface and how to add a venue, where every visual
and sound lives), ORIGINAL-ARCHITECTURE (with a Mermaid diagram of the round loop and the `ON T GOTO`), CHANGES-
FROM-ORIGINAL, NOTES. ADRs for the rendering choice and the venue interface. PROGRESS row.

## 12. Content rules

All ages; a festival, never a pub; no gambling language (no bets, odds shown as chances, not payouts). Every
line of copy is ours. CPU rivals are friendly characters, no stereotypes.

## 13. When you finish, report

What you built; the verified facts about the original; calibration and CPU results; performance; deviations and
why; kit candidates; what 04b needs from the venue interface; commands; tokens and time if your tool shows them.

## 14. Hall integration

Manifest `dart-dare` (inspiredBy: originalTitle "Bullseye", file `BULLSEYE.BAS`, publisher "Creative
Computing", year 1978 unless the source verifies otherwise), emblem as SVG path data (a dart in a ring),
palette, stats (3 throws · 18 average · 200 to win), modes, moons (the venues: list all three; mark the two from
04b as coming), trivia in our words from verified facts. Achievements through the kit; kit daily with its own
epoch; `demo(seed)`. Add the manifest to `lib/catalog.ts` at the very end, re-reading the file first.

## 15. Parallel rules

Kit owner this wave: **none**; write helpers in `lib/dart-dare/` and list them as kit candidates. May run
alongside polish prompts that stay in their own game folders. Shared dev server http://localhost:3210; your
Playwright uses 3214. Never stop processes you did not start. No commits, no pushes.
