# Prompts

Prompts for Claude Code sessions that work on Any Key. Each prompt names its own files, the shared files it must
leave alone, who owns the kit, and which dev-server port to use. Every session reads `CLAUDE.md` and
`.claude/skills/retro-reborn-builder/SKILL.md` first.

## Run order

| # | Prompt | What it does | Runs | Owner checkpoint | Status |
|---|---|---|---|---|---|
| 01 | [01-stickler-handfuls.md](01-stickler-handfuls.md) | Stickler: Handfuls mode | Wave 1 (2026-09-30) | None | Done (commit c2aa7f3) |
| 02 | [02-dont-crater-free-flight.md](02-dont-crater-free-flight.md) | Don't Crater: Free Flight | Wave 1 (2026-09-30) | Physics prototype + hero frames | Done (commit ed44764) |
| 00 | [00-retrofit.md](00-retrofit.md) | Foundation retrofit: kit, game contract, navigation standard, Keyring, docs set, Playwright, guardrails | **Alone** | After Stage 3 (shell + Keyring hero frames) | Done (commit 0dac548) |
| 03 | [03-two-humps.md](03-two-humps.md) | Two Humps (new game, from `desert.bas`): three pursuers, the camel that keeps running, Expedition, Daily, 1982 mode | After 00 is committed | Hero frames | Done (commit c8e8e13) |
| 04a | [04a-dart-dare.md](04a-dart-dare.md) | Dart Dare (from `bullseye.bas`): engine, throw meter (one-click / Pro two-click), Party, Vs CPU, Solo Sprint, Daily, 1978 mode, Lantern Festival venue | After 03 is committed | Meter prototype + hero frames | Done (commit bff3e31) |
| 04b | [04b-dart-dare-venues.md](04b-dart-dare-venues.md) | Dart Dare: 1978 Rec Room and Space Station venues (cosmetic only) | After 04a is committed | Hero frames | Done (commit cc736fc) |
| 05a | [05a-great-remainder.md](05a-great-remainder.md) | The Great Remainder (from `nicoma.bas`): stage, gear machine, Boomerang, The Liar's Gear, Mind Duel, Daily Riddle, 1978 mode | Any time (own folder) | Hero frames + choose the magician from 2-3 variants | Done (commit 936d527) |
| 05b | [05b-great-remainder-acts.md](05b-great-remainder-acts.md) | The Great Remainder: Mind Cards, The Undo Machine (from `chief.bas`), 21 Cards, Speed Apprentice, Perform | After 05a is committed | Hero frames | Done (commit b933ed6) |
| 05c | [05c-great-remainder-acts.md](05c-great-remainder-acts.md) | The Great Remainder: Always 1089, Doomsday | After 05b is committed | Hero frames | Done (commit 75b4afe) |
| 06a | [06a-mugwump-co.md](06a-mugwump-co.md) | Mugwump & Co. (from `mugwump.bas`, `hurkle.bas`, `snark.bas`): engine, creature and world layers, Naturalist's Field Guide world, Mugwump, Hurkle, Field Journal | Any time (own folder) | Hero frames | Done (commit fda7adc) |
| 06b | [06b-mugwump-co-safari.md](06b-mugwump-co-safari.md) | Mugwump & Co.: Snark, two original creatures, Mixed Safari, Daily Hunt, 1970s mode | After 06a is committed | Hero frames | Done (commit 299d410) |
| 06c | [06c-mugwump-co-worlds.md](06c-mugwump-co-worlds.md) | Mugwump & Co.: Dusk Pond and Glow Forest worlds (cosmetic only) | After 06b is committed | Hero frames | Done (commit 1a903b7) |
| 07a | [07a-over-short.md](07a-over-short.md) | Over / Short (from `gunner.bas` + `cannon.bas`): ballistics engine, play-style and era layers, Great War era, Classic and Campaign | Any time (own folder) | Hero frames | Done |
| 07b | [07b-over-short-field.md](07b-over-short-field.md) | Over / Short: Field Artillery play style, Counter-Battery Duel, Daily Barrage, 1970s mode (Gunner + Cannoneer) | After 07a is committed | Hero frames | Done (2026-10-11) |
| 07c | [07c-over-short-eras.md](07c-over-short-eras.md) | Over / Short: Age of Sail & Napoleon, 1970s, Toy Tabletop eras (cosmetic only) | After 07b is committed | Hero frames | Done (2026-12-21) |
| 08a | [08a-flipwire.md](08a-flipwire.md) | Flipwire (from `flipflop.bas`): engine and GF(2) solver, style layer, Brass Switchboard style, Classic Wiring, Light Boards, Daily Wiring, 1970s mode | Any time (own folder) | Hero frames | Done (commit 62a4a2b) |
| 08b | [08b-flipwire-circuits.md](08b-flipwire-circuits.md) | Flipwire: Hidden Circuits campaign (6 chapters, ~30 boards) | After 08a is committed | Chapter plan + hero frames | Done (commit 62a4a2b) |
| 08c | [08c-flipwire-styles.md](08c-flipwire-styles.md) | Flipwire: Neon Tubes, Paper Lanterns, Glow Sea styles (cosmetic only) | After 08b is committed | Hero frames | Done (commit 62a4a2b) |
| 09 | [09-long-memory.md](09-long-memory.md) | Long Memory (working title, from `awari.bas`): the learning opponent with a visible memory, 1978 Awari, Oware, Kalah, Daily Endgame, 1970s mode | Any time (own folder) | Hero frames + title check | Done (shipped as Same Trick Twice) |
| 09a | [09a-long-memory-light-preview.md](09a-long-memory-light-preview.md) | Same Trick Twice: a light Hall card preview (light detail, deferred build with an SVG placeholder, frame cap, GPU context released); audit of all previews | Any time; commit the Hall/Orbit work first | None (numbers in the report) | Done (Kimi), then a sharp `card` detail by Claude |
| 10a | [10a-ten-turns.md](10a-ten-turns.md) | Ten Turns in the Pit (from `rabbit.bas`, tokenized): detokenizer, engine, style layer, Spooky Storybook style, Classic and Tactics play styles, Daily Pit, 1970s mode | Any time (own folder) | Hero frames + title check | Done |
| 10b | [10b-ten-turns-arena.md](10b-ten-turns-arena.md) | Ten Turns in the Pit: real-time Arena play style | After 10a is committed | Feel prototype + hero frames | Done (commit 790e4c7) |
| 10c | [10c-ten-turns-styles.md](10c-ten-turns-styles.md) | Ten Turns in the Pit: Gladiator Arena, 1970s Graph Paper, Sci-Fi Lab styles (cosmetic only) | After 10b is committed | Hero frames | Done |
| 10d | [10d-ten-turns-lifeline.md](10d-ten-turns-lifeline.md) | Ten Turns in the Pit: Lifeline play style (reach a rope held by a nervous friend walking the rim; rabbits that must land exactly two away, visible danger tiles, nips, Knight and Long-ear rabbits, 15-pit campaign) | After 10a is committed; never at the same time as 10b or 10c | Rules prototype + sim numbers + hero frames | Done (commit d371874) |
| 11a | [11a-sol-y-sombra.md](11a-sol-y-sombra.md) | Sol y Sombra (from `bullfght.bas`): procedural rig and cloth cape, engine, Vintage Poster style, Classic play style, Corrida tradition, 1970s mode | Any time (own folder) | Motion prototype, then hero frames + title check | Done |
| 11b | [11b-sol-y-sombra-3d-arena.md](11b-sol-y-sombra-3d-arena.md) | Sol y Sombra: Stylized 3D style (three.js), real-time Arena play style | After 11a is committed | 3D motion + Arena feel + hero frames | Done (stage 1 committed as 706cc95; the rest finished in 11d) |
| 11c | [11c-sol-y-sombra-career.md](11c-sol-y-sombra-career.md) | Sol y Sombra: Career play style, Course Camarguaise and Recortes traditions, Daily | After 11e is committed | Season plan + motion + hero frames | Done |
| 11d | [11d-sol-y-sombra-3d-figures.md](11d-sol-y-sombra-3d-figures.md) | Sol y Sombra: Stylized 3D second pass: skinned, lofted matador and bull with faces, hands and anatomy; suit of lights as clothing; instanced crowd people; scene environment map, AO, bloom, grading | After 11b is committed; never at the same time as 11c | Character lab + hero frames | Done (commit 56b181d) |
| 11e | [11e-sol-y-sombra-barrier-and-polish.md](11e-sol-y-sombra-barrier-and-polish.md) | Sol y Sombra: the bull can no longer pass through the barrier (turned along the boards instead), the toril opens in 3D, and the 3D polish left from 11d (matador face and proportions, bull eye and fur, crowd variety) | After 11d is committed; never at the same time as 11c | None (frames in the report) | Done |
| 12 | [12-bopbox-encore.md](12-bopbox-encore.md) | Bop Box polish: "Sirih Kuning" song, Reggae and Keroncong genres, six new breakdance power-moves | Any time (own folder) | Breakdance move screenshots | Done |
| 12a | [12a-bopbox-reggae-lead.md](12a-bopbox-reggae-lead.md) | Bop Box reggae: horn section (trumpet, tenor sax, trombone) carries the tune instead of a flute; red-gold-green stage and clothes; every player in locs or a rasta tam | After 12 is committed | None (screenshots in the report) | Done |
| 13 | [13-bopbox-three-tunes.md](13-bopbox-three-tunes.md) | Bop Box: three more tunes from `wmtell.bas`, `magdalen.bas` and `menuet.bas` (William Tell Overture finale, Minuet in G, Musette in D) in every style, Original Score for all three, a GW-BASIC `PLAY` interpreter and "The listings" to hear the three programs as they ran | Any time (own folder); can run beside 11c | None (screenshots in the report) | Done ("The listings" part withdrawn in 13a) |
| 13a | [13a-bopbox-cleanup-and-live-review.md](13a-bopbox-cleanup-and-live-review.md) | Bop Box: remove "The listings" (not wanted), widen the styles panel (no horizontal scroll), a full review of every Live performer (joint limits, one body, draw order, hand contacts, a checker) | After 13 is committed | None (contact sheets in the report) | Done |
| 13b | [13b-bopbox-ai-screen.md](13b-bopbox-ai-screen.md) | Bop Box: the AI Remix robot's screen shows the remix being made, step by step, from the real arrangement data (listening, choosing a genre, reshaping the melody, the beat, harmony, mixing) | After 13a is committed | None (contact sheets in the report) | Done |
| 13c | [13c-bopbox-laptop-dancer.md](13c-bopbox-laptop-dancer.md) | Bop Box: an original dancing music-note character on the AI Remix robot's laptop screen, drawn behind the robot's hands | After 13b is committed | None (two stills in the report) | Done |
| 14 | [14-hold-the-hill.md](14-hold-the-hill.md) | Hold the Hill (from `artill.bas`, Portland IBM PC Club, 1982): a separate game reusing Over / Short's scene, wind, commanders and terminal; the 1982 duel, The Long War, Daily Hill, 1982 mode | Any time (own folders; reads Over / Short, never writes it) | Hero frames | Done (2026-12-21) |
| 15 | [15-wombats.md](15-wombats.md) | Wombats & Other Problems (from `wombat.bas`, Creative Computing 1981): a storybook that writes maths word problems with the player; generator engine, story worlds, hints, guided walk, worked solutions, mistake diagnosis; Primary and Middle School; Story Time, Practice, Daily Story, Sticker Album, 1981 mode | Any time (own folders) | Hero frames + 20 sample problems | Done |
| 15b | [15b-wombats-high-school-university.md](15b-wombats-high-school-university.md) | Wombats & Other Problems: High School and University (algebra, geometry, physics, calculus, fluids, heat transfer), independently checked, reviewed by a second agent | After 15 is committed | Hero frames + 20 sample problems + reviewer's report | Done |
| 16 | [16-polish-backlog.md](16-polish-backlog.md) | Clearing the backlog: BL-004 two-colour flags (Don't Crater); fair restarts and dailies in Don't Crater, Outta Here and Stickler; Bop Box mute and keycap; Hall and Keyring at small sizes; leftovers of Orbit and Book | Alone | None (report in `_review/16`) | Done (2027-01-02, one commit per section from 33a9399; report in `_review/16/REPORT.md`) |
| 16b | [16b-streak-restart-rings.md](16b-streak-restart-rings.md) | The daily streak counts finished Dailies only; every restart that would lose progress asks (Don't Crater's pause menu); a full Keyring grows more rings, thirty caps to a ring | Alone | None (report in `_review/16b`) | Done (2027-01-02, one commit per section from b4edcb4; report in `_review/16b/REPORT.md`) |

Polish prompts for the four existing games follow after 00, based on the architect's visual review.

## How to run a prompt

1. Commit the current state first (the owner commits; sessions never do).
2. Open a new Claude Code session in `E:\Projects\BASIC Programs\Porting\web`.
3. Paste: `Read prompts/00-retrofit.md and carry it out.`
4. The dev server runs at http://localhost:3210. Playwright uses its own port, 3211.
5. When the session stops at its checkpoint, send the hero frames to the architect chat for review.
