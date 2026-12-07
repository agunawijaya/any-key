# Prompt 07a — Over / Short: ballistics engine, era layer, the Great War era, Classic and Campaign play styles (inspired by "Gunner", Creative Computing, and its IBM PC remake "Cannoneer")

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Runs alone, or in parallel with prompts that
> stay in their own game folders (§15). Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (§10, stage 1). Stop there and wait.
> 07b adds the Field Artillery play style, the counter-battery duel, the Daily and the 1970s mode; 07c adds three
> more eras. Build the play-style and era layers so they plug in without engine changes.

## 0. Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`, `docs/ARCHITECTURE.md` (kit,
   manifest, shell, Keyring, folder map, "Adding a game"), `docs/NAVIGATION.md`, `docs/adr/`, `docs/templates/`.
2. Two Humps as the latest example on the kit; Don't Crater for a physics game with a "1979 mode". Never import
   from another game's folder.
3. The originals, READ-ONLY, outside the repo: `E:\Projects\BASIC Programs\Porting\src\gunner.bas` and
   `cannon.bas`. Describe behaviour in your own words; never copy their messages.
4. This whole prompt. §14 (Hall integration) overrides earlier sections.

One id everywhere: `over-short` → `app/over-short/`, `lib/over-short/`, `components/over-short/`,
`docs/over-short/`.

## 1. The pitch

Gunner (1973, credited to Tom Kloos) is one of the first artillery games, an ancestor of Artillery, Scorched
Earth and Worms. You are told the gun's maximum range and the distance to the target, you call an elevation, and
a forward observer reports "over" or "short". Its physics is the textbook vacuum formula, so a player with a
calculator hits with the first shot every time. We keep the observer's report at the heart of the game and give
players three ways to play: the classic drill, a full artillery game, and a campaign that keeps breaking the
perfect formula so there is always something new to work out.

- **Title:** Over / Short. **Tagline:** "Call the angle. Trust the observer."
- **Teaser:** One of the first artillery games ever written, reborn: bracket the target, read the observer's
  reports, and outthink wind, hills, moving convoys and an enemy battery hunting you back. Play it in the Great
  War, the age of sail, the 1970s or on a toy-soldier tabletop.
- **Category:** Strategy / physics. **Players:** 1 (2-player duel in 07b). **Session:** 3–15 minutes.

## 2. What the originals do (verify every point; record in NOTES.md)

| Topic | Behaviour to verify |
|---|---|
| Relationship | Cannon ("CANNONEER") is an IBM PC remake of Gunner: same logic and line structure; metric (metres, range 10,000–14,000) instead of yards (20,000–60,000); PC-speaker sound effects; lower-case input accepted |
| Physics | Impact = maximum range × sin(2 × elevation), with degrees converted using 57.3; no air, wind or height. Complementary angles (e.g. 30° and 60°) land at the same point |
| Perfect first shot | Fractional elevations are accepted and the maximum range is given, so ½·asin(distance ÷ max range) always hits first time |
| Hit and reports | A hit is within 100 (|error| < 100). The direction test only checks `> 100`, so a round exactly 100 short is reported as **over**; verify, including how `INT` truncates negative errors |
| Ammunition | The sixth round at one target means the enemy destroys you; five targets per game; more than 18 rounds in total earns the "back to Fort Sill" line |
| Targets | Always 10–90% of maximum range |
| Inputs | Elevation outside 1–89 is refused without costing a round |
| Lineage | Verify Tom Kloos and where Gunner first appeared (Wikipedia credits him and dates it 1973), its place in *BASIC Computer Games*, and what you can find about the Cannoneer remake. Say plainly what you could not verify |

Simulate: rounds needed by a bracketing player (halving the correction each time) and by a naive player; how
often the 18-round standard is met.

## 3. Game design

### 3.1 Play styles (a game setting; 07a builds Classic and Campaign)

| Play style | What | Prompt |
|---|---|---|
| **Classic** | The 1973 drill with new visuals: max range and distance given, call an elevation, the observer reports, 5 targets, 5 rounds each, the 18-round standard | 07a |
| **Campaign** | Deduction that keeps getting harder: each mission adds something that breaks the perfect formula | 07a |
| **Field Artillery** | Full physics: wind, terrain, moving targets, an enemy battery firing back | 07b |

Each play style keeps its own records. Behind the scenes, one ballistics engine with switchable models: vacuum
(Classic), vacuum plus modifiers (Campaign), full point-mass with drag and wind (Field Artillery).

### 3.2 Classic

As in 1973, with honest fixes: the exactly-100 report is correct (the 1970s mode keeps the original), elevations
may be fractional. The observer's report appears as a radio message and a marker on the observer's map.

### 3.3 Campaign (about 20 missions in 5 chapters; design the exact list)

| Chapter | What breaks the formula | What the player learns |
|---|---|---|
| 1. Drill | Nothing; the observer only says over/short (no distance) | Bracketing: one over, one short, then halve |
| 2. Unknown gun | The maximum range is not given; the first rounds must find it | Estimating from your own fall of shot |
| 3. Hills and wind | Targets above or below the gun; a steady head- or tailwind | Corrections; why the formula is only a start |
| 4. Real air | Air resistance: the 45° maximum moves lower, complementary angles no longer match; a firing table the player fills in as they shoot | Building your own range table |
| 5. Pressure | Moving convoys, limited ammunition, a time-of-flight delay, and the finale: an enemy battery bracketing **you** (its rounds land closer each turn; relocate or win the race) | Speed and nerve |

Medals per mission by rounds used; a chapter's last mission unlocks the next (story pacing, not levelling).
Every mission is solvable within its ammunition by a bracketing player; prove it by simulation.

### 3.4 Achievements for 07a (~10, through the Keyring)

Examples, rename freely: First Bracket; One Round (a Classic first-shot hit); Under Eighteen; Two Roads (hit the
same target with complementary angles); Range Finder; Into the Wind; Table Maker (complete a firing table);
Moving Target; Counter-Battery (win the chapter 5 finale); Fort Sill Graduate (gold on every Campaign mission).

## 4. Interaction

- Elevation by dragging the barrel, a dial, the mouse wheel, arrow keys (Shift for 0.1°) or typing; `Enter`
  or `Space` fires. A lanyard pull animation on fire.
- The observer's map: a top-down sketch where every fall of shot is plotted with its round number, so bracketing
  is visible. Campaign chapter 4's firing table is filled in automatically as you shoot and can be consulted.
- Feedback within one frame; flights can be fast-forwarded with a second press.

## 5. Screens

Game menu (inside GameShell) over the live battlefield · play-style pick (also in settings) · Classic briefing ·
Campaign map of missions · the firing screen (side view of the gun and the long arc, with an inset of the
observer's view of the target) · observer's map · results (standard actions) · records · settings.

## 6. Art direction — the era layer and the Great War

**Era layer.** `components/over-short/eras/<era>/` each export the gun, crew, terrain, sky, target types, the
observer (and how their report is delivered), the fall-of-shot and hit effects, and the ambience, behind one
`Era` interface. Eras are cosmetic: the engine, the physics and the missions never depend on the era (records
and dailies stay fair). The era is a **player preference in settings**, not an unlock. 07a builds the interface and
the **Great War** era (the default); 07c adds the age of sail and Napoleon, the 1970s, and the toy tabletop.

**The Great War.** A Western Front field gun with its crew, sandbags and ammunition boxes; a long side-on landscape
of fields, shell-scarred woods, a ruined farm, a church spire; an observation balloon and a spotter biplane; the
observer in a forward trench with a field telephone. Painterly, muted palette with strong light.
- **Light:** a pale, overcast day, wet fields, distant smoke.
- **Dark:** a night barrage: star shells drifting on parachutes and lighting the land in white, muzzle flashes on
  the horizon.
- **Targets** are equipment and positions (guns, supply dumps, a bridge, a rail yard, convoys), never people;
  hits destroy them with fire, smoke and debris, no casualties shown.

**Signature moments (spend the effort here):**
1. *The shot* — recoil, a blast ring through the smoke, the camera following the shell along its long arc, the
   landscape scrolling beneath it in parallax, the whistle rising.
2. *The fall of shot* — the camera cuts to the observer's binoculars view: the round lands in a fountain of earth
   beyond or before the target, and the report crackles over the telephone.
3. *Target destroyed* — a direct hit on a supply dump: a chain of secondary explosions, a towering column of smoke,
   the observer's cheer.
4. *Counter-battery* — enemy rounds walking closer to your gun each turn, earth raining on the crew.

Zero raster. Canvas 2D or WebGL (your ADR). 60 fps at 1920×1080; reduced motion: no camera follow or shake,
simple cuts.

**Sound** (WebAudio synthesis): gun report and echo, shell whistle (Doppler), distant impact, telephone crackle,
crew calls, birds between barrages; master mute from the kit.

`demo(seed)` for the Hall: a silent loop of the gun firing and the arc crossing the landscape.

## 7. Settings

Play style · era (Great War now; more in 07c) · units (metres / yards) · elevation input precision · flight camera
(follow / fixed) · show trajectory hint (Campaign assist) · reduced motion · sound · reset Over / Short data.

## 8. Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Set elevation | Drag barrel or dial, wheel | `↑`/`↓` (Shift: fine), or type |
| Fire | Fire button | `Enter` / `Space` |
| Skip flight | Click | `Space` |
| Observer's map / firing table | Tabs | `M` / `T` |
| Pause | Pause button | `Esc` |
| Results | Buttons | `R` play again, `H` Hall |

## 9. Engineering and tests

- Pure engine in `lib/over-short/` (no DOM): ballistic models (vacuum, modifiers, point-mass with drag and wind,
  numerically integrated with a fixed step and validated against the vacuum formula when drag and wind are zero),
  missions as data, the bracketing bot, the play-style interface. Kit RNG; deterministic.
- `scripts/check-over-short.ts` as `check:over-short` in `npm run check`: vacuum model matches the 1973 formula;
  complementary angles in vacuum; drag lowers the best angle below 45°; every Campaign mission solvable within its
  ammunition by the bracketing bot; simulation numbers from §2 within tolerance.
- Playwright (game-scoped config, port **3217**): Classic and Campaign by mouse and keyboard-only, settings,
  every exit path. Add the game's screens to `npm run shots`.

## 10. Staged workflow

1. **Hero frames first**, live, at 1920×1080 in light and dark: (a) the shell mid-arc over the Great War
   landscape; (b) the observer's binoculars view of a fall of shot; (c) a supply dump going up at night under star
   shells. At least five critique rounds against "would this be the README hero image?"; save to
   `docs/over-short/media/hero/`; **stop and wait for the owner.**
2. Engine, models, bot, checks; NOTES.md.  3. Wireframes with full input.  4. Era layer and Great War art.
5. Classic, Campaign, observer's map, firing table.  6. Sound and feel.  7. Critique loop (≥3 rounds, both
   appearances, both sizes).  8. Hall integration, docs, final checks.

## 11. Documentation (`docs/over-short/`, Mermaid only)

ABOUT (the brochure: Gunner and its place at the root of the artillery genre, the Cannoneer remake, the three
play styles, the eras, why play), HOW-TO-PLAY (including how to bracket), ARCHITECTURE (engine and models,
play-style and era interfaces and **how to add one**, where every visual and sound lives), ORIGINAL-ARCHITECTURE
(both programs, Mermaid diagram of the loop, the differences between them), CHANGES-FROM-ORIGINAL, NOTES. ADRs for
rendering, the ballistic models and the era interface. PROGRESS row.

## 12. Content rules

A war setting is fine and intended; keep it free of gore: targets are equipment and positions, no casualties are
shown, the player's own defeat is shown as the gun position being hit and the crew falling back. The tone is a
crew doing a hard job well. Every line of copy is ours. Historical details only as verified.

## 13. When you finish, report

What you built; the verified facts about both originals; model validation and simulation results; performance;
deviations and why; kit candidates; what 07b and 07c need from the interfaces; commands; tokens and time if your
tool shows them.

## 14. Hall integration

Manifest `over-short` (inspiredBy: originalTitle "Gunner", file `GUNNER.BAS`, author Tom Kloos as verified,
publisher "Creative Computing", year 1973 as verified; mention Cannoneer in the docs and trivia), emblem as SVG
path data (an arc over a gun), palette, stats (1973 · 5 targets · 18 rounds), modes, moons (the eras; mark 07c
ones as coming), trivia in our words from verified facts. Achievements through the kit; `demo(seed)`. Add the
manifest to `lib/catalog.ts` at the very end, re-reading the file first.

## 15. Parallel rules

Kit owner this wave: **none**; write helpers in `lib/over-short/` and list them as kit candidates. May run
alongside prompts in other game folders. Shared files (`lib/catalog.ts`, `package.json` scripts) only at the very
end, re-reading them first. Shared dev server http://localhost:3210; your Playwright uses 3217. Never stop
processes you did not start. No commits, no pushes.
