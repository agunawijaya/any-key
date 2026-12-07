# Prompt 11a — Sol y Sombra: motion prototype, engine, the Vintage Poster style, Classic play style, the Corrida tradition, 1970s mode (inspired by "Bull", Creative Computing)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Runs alone, or in parallel with prompts that
> stay in their own game folders (§15). Recommended: Claude Opus 5.5, effort xhigh.
> **Two owner checkpoints:** (1) the motion prototype (§10, stage 1); (2) the hero frames and title check
> (§10, stage 2). Stop at each and wait.
> 11b adds the Stylized 3D style and the Arena play style; 11c adds the Career play style, the Course Camarguaise
> and Recortes traditions and the Daily. Build the rig, play-style, tradition and style layers so they plug in
> without engine changes. Full quality bar: the movement of the people and the bull is the showpiece.

## 0. Read first

1. `CLAUDE.md`, `AGENTS.md`, `.claude/skills/retro-reborn-builder/SKILL.md`, `docs/ARCHITECTURE.md` (kit,
   manifest, shell, Keyring, folder map, "Adding a game"), `docs/NAVIGATION.md`, `docs/adr/`, `docs/templates/`.
2. The Great Remainder's poster style (if it exists yet) and Two Humps' procedural camel as references. Never import
   from another game's folder.
3. The original, READ-ONLY, outside the repo: `E:\Projects\BASIC Programs\Porting\src\bullfght.bas`. Describe its
   behaviour in your own words; never copy its messages.
4. This whole prompt. §14 (Hall integration) overrides earlier sections.

One id everywhere: `sol-y-sombra` → `app/sol-y-sombra/`, `lib/sol-y-sombra/`, `components/sol-y-sombra/`,
`docs/sol-y-sombra/`.

## 1. The pitch

Creative Computing's *Bull* puts you in the ring as a matador: you draw a bull of uncertain quality, your
picadores and toreadores do their work, then pass after pass you choose a cape move, trading safety for bravery,
until you try the moment of truth. The crowd judges your courage. Its source says the opposite of what it means
about your assistants, ignores which of the two finishing moves you choose, and rolls the crowd's verdict three
times. We keep the tension of the pass and the judgement of the crowd, and make the cape and the bull move like
nothing else in the collection.

- **Title:** Sol y Sombra (the sunny and shaded sides of the stands). **Tagline:** "One cape. One charge. Hold still."
- **Teaser:** Stand in the ring with a red cape and half a tonne of bull coming at you. Choose how close to let it
  pass, read the crowd, and earn your place on the poster. Play the classic corrida, or the bloodless traditions
  where the bull is the star.
- **Category:** Tension / skill. **Players:** 1. **Session:** 3–10 minutes.

## 2. What the original does (verify every point; record in NOTES.md)

| Topic | Behaviour to verify |
|---|---|
| Bull draw | Quality 1–5 (superb … awful) drawn at random; messages for the best and worst draws |
| Assistants | Picadores and toreadores each get a rating C from 0.1 to 0.5 drawn with `3/A*RND`, printed as superb … awful; poor and awful jobs report casualties (the horse lines are effectively unreachable: line 1790 jumps before them) |
| The inversion | The instructions say better assistants improve your chances; in the risk formula `F` and the kill formula `K` a **larger** C (a worse job) increases the denominator and so makes you safer and kills more likely. Prove it numerically |
| Cape moves | 0 veronica (M=3), 1 outside (M=2), 2 swirl (M=0.5); bravery L accumulates M; risk F=(6−A+M/10)·RND/((D1+D2+pass/10)·5), gored when F ≥ 0.51 |
| Passes | Passes 1–2 ask "kill?", later passes the same with different wording; the pass number makes later passes safer and kills likelier, hence the advice to wait until the seventh pass |
| Gored | 50% death; 50% alive, then "run" (coward, the crowd boos) or stay (brave: 50% carry on with a bonus, 50% gored again) |
| The two kills | Over the horns (4) and in the chest (5) are meant to differ, but line 1240 tests `J`, which is never set: both use the same threshold |
| Crowd verdict | `FNC` re-rolls `RND` on each of the three comparisons, so the award tiers are tested with three different dice; awards are given even posthumously |
| Inputs | Cape move must be 0–2 integer; answers must be exactly YES or NO (upper case) |

Simulate: the distributions of outcomes and awards for always-veronica, always-swirl and "wait for pass seven"
strategies; the effect of the inversion and of the three re-rolls; and the same with the bugs fixed.

## 3. Game design

### 3.1 Layers

- **Play styles** (a setting, own records each): **Classic** (11a), **Arena** real-time (11b), **Career** season (11c).
- **Traditions** (a setting): **Corrida** (11a), **Course Camarguaise** and **Recortes** (11c). A tradition changes
  the goal and the finale; the rig, the ring and the controls stay the same.
- **Styles** (a cosmetic setting): **Vintage Poster** (11a), **Stylized 3D** (11b). Rules never depend on style.

### 3.2 Classic, Corrida

- **Before the bull:** a short paseo (entrance) of the matador and crew; the bull is drawn and its temperament is
  shown on a poster card (quality, plus two visible tells of our own design such as "hooks left", "charges late").
- **The assistants' work** is shown as a quick, bloodless vignette (capes, the crew working the bull), with an honest
  card of what their rating does to your odds (we fix the inversion: better work helps you, and say so).
- **Each pass:** choose a cape move (veronica, outside pass, swirl) — the card shows bravery gain and risk honestly.
  The bull charges, the matador performs the move, and the result is a clean pass, a close call (bravery bonus) or a
  goring.
- **Gored:** the matador is knocked down and the crew rush in; the player chooses to retire (the crowd's verdict
  suffers) or to continue (a bravery bonus, higher risk). No death is shown: a serious goring ends the corrida with the
  matador carried off, alive, to a sympathetic crowd.
- **The moment of truth:** two distinct finishing approaches that now really differ (our fix of the `J` bug: one
  riskier with a bigger reward). Shown without blood: the bull's charge, the matador's lunge, a cut to the crowd
  rising, the bull resting on the sand as the music swells. No wounds, no gore, no carcass.
- **The crowd's verdict:** one honest roll from a visible meter built during the corrida (bravery, artistry, the
  bull's quality, risk taken), awarded in our own tiers (applause, a lap of honour, carried out on shoulders) — not
  the original's ear trophies.

### 3.3 Modes (11a)

| Mode | What |
|---|---|
| Play | Classic, Corrida (Arena and Career arrive in 11b/11c) |
| 1970s mode | A terminal that plays the original turn for turn with every quirk (the inversion, the ignored kill choice, the triple re-roll, posthumous awards, upper-case YES/NO), every line written fresh, in a neutral tone |

### 3.4 Achievements for 11a (~8, through the Keyring)

Examples, rename freely: First Paseo; Seven Passes; All Veronicas; Close Call; Back on Your Feet (continue after a
goring); Lap of Honour; On Their Shoulders; The Inversion (win the 1970s mode with awful assistants — secret).

## 4. Interaction

- Cape move cards: click or `1`–`3`; `K` for the moment of truth (with confirmation on early passes); `Space` to
  advance a cinematic beat.
- The Arena timing controls are specified in 11b; the Classic input must stay keyboard- and mouse-complete.

## 5. Screens

Game menu (inside GameShell) over a live ring · play-style and tradition pick (also in settings) · bull draw poster ·
the ring · pass result · crowd verdict · results (standard actions) · 1970s terminal · records · settings.

## 6. Movement — the showpiece

All motion is code: a procedural **skeletal rig** shared by every style (the style only decides how the bones are
dressed and drawn). Build it as `lib/sol-y-sombra/rig/` and make it good enough to be the README's selling point.

| Element | Requirement |
|---|---|
| Human rig | Pelvis, three-segment spine, neck, head, shoulders, elbows, wrists, hips, knees, ankles; two-bone **IK** for arms and legs; feet planted on the sand without sliding; weight shifts visible in the hips |
| Matador motion | Paseo walk, the planted waiting stance (feet together), the veronica (cape swept at waist height as the torso turns with the horns), the outside pass, the swirl, a stumble, getting up, the moment-of-truth lunge, the bow; blended with eased transitions, never popping |
| Bull rig | Quadruped with spine, neck, head and horns, four legs with IK, tail; gaits: stand, paw the sand, walk, trot, charge (gallop), brake with front legs, turn on the hindquarters, toss the head |
| Anticipation | The bull lowers its head and paws before a charge; the matador's body arcs with the horns' path |
| Cape cloth | A **verlet cloth** simulation of the cape (pinned at the hands), reacting to swings, wind and the bull's passage; the cape's red is the visual centre of every frame |
| Secondary motion | Tassels and fringes, the bull's tail and dewlap, sand dust kicked up, banners in the stands |
| Crowd | Thousands of instanced figures with cheap procedural motion (stand, wave, throw flowers), reacting to the meter |

Performance: 60 fps at 1920×1080 with crowd and cloth; reduced motion freezes the crowd and uses short cuts.

## 7. Art direction — style layer and the Vintage Poster

**Style layer.** `components/sol-y-sombra/styles/<style>/` each dress the shared rig and draw the ring, stands, sky,
crowd, cape, effects and UI accents, behind one `Style` interface. Cosmetic only; a player preference in settings.

**Vintage Poster.** Early-1900s bullring lithograph posters come alive: flat bold colour with limited gradients,
strong ink outlines, the ring split into a golden sun side and a cool shade side (sol y sombra), ornamental
lettering banners that announce each pass, a poster frame that the action breaks out of at big moments. Our own
designs; no copied posters.
- **Light:** the afternoon corrida, hard sun, deep shadow line across the sand.
- **Dark:** an evening festival, lamps around the ring, the shade side deep blue.

**Signature moments (spend the effort here):**
1. *The veronica* — the bull thunders past at waist height while the cape blooms around the matador, slow motion at
   the closest point, sand and dust trailing.
2. *The crowd rises* — a wave sweeps the stands, flowers and hats rain onto the sand, the poster's headline letters
   stamp in with the matador's name.
3. *Carried out on shoulders* — through the great gate into the evening light.

Zero raster. Rendering per your ADR (Canvas 2D/SVG for the poster look over the shared rig). **Sound** (WebAudio):
crowd swells and "olé" chants synthesised from noise and formants (not words), hooves, the bull's breath, cape
snaps, a trumpet-like fanfare; master mute from the kit.

`demo(seed)` for the Hall: a silent loop of a veronica in poster style.

## 8. Settings and controls

Settings: play style · tradition · style (Vintage Poster now; Stylized 3D in 11b) · cinematic slow motion on/off ·
crowd density · reduced motion · sound · reset Sol y Sombra data.

| Action | Mouse | Keyboard |
|---|---|---|
| Cape move | Cards | `1`–`3` |
| Moment of truth | Button | `K` |
| Advance / skip | Click | `Space` |
| Pause | Pause button | `Esc` |
| Results | Buttons | `R` play again, `H` Hall |

## 9. Engineering and tests

- Pure engine in `lib/sol-y-sombra/` (no DOM): bull and crew draws, pass resolution, the verdict meter, the tradition
  and play-style interfaces; the 1970s rules as a separate module. Kit RNG; deterministic. The rig and cloth live in
  `lib/sol-y-sombra/rig/`, independent of rendering, with unit tests (IK reach, foot planting, cloth stability).
- `scripts/check-sol-y-sombra.ts` as `check:sol-y-sombra` in `npm run check`: the 1970s module reproduces the
  original's formulas, the inversion, the ignored kill choice and the triple re-roll; the modern odds shown on cards
  match the engine; simulation numbers from §2 within tolerance.
- Playwright (game-scoped config, port **3221**): Classic Corrida by mouse and keyboard-only, goring and retire, the
  terminal, settings, every exit path. Add all screens to `npm run shots` (1280×720 and 1920×1080, both appearances).

## 10. Staged workflow

1. **Motion prototype first (owner checkpoint).** A plain ring with the rig only: the matador performs the veronica,
   the outside pass and the swirl against a charging bull, with the cloth cape, viewable from two camera angles, plus
   a short recording (a sequence of frames or a WebM made in the browser) saved to
   `docs/sol-y-sombra/media/motion/`. Critique the motion in at least five rounds (foot sliding, popping, weight,
   cape behaviour) before showing it. **Stop and wait for the owner.**
2. **Hero frames and title check (owner checkpoint).** Live at 1920×1080 in light and dark, Vintage Poster: (a) the
   veronica at its closest point; (b) the crowd rising; (c) the exit on shoulders. At least **five** critique rounds
   against "would this be the README hero image?"; save to `docs/sol-y-sombra/media/hero/`. Search for games already
   called "Sol y Sombra" and propose two alternatives if it is taken. **Stop and wait for the owner.**
3. Engine, 1970s module, checks; NOTES.md.  4. Wireframes with full input.  5. Style layer and Vintage Poster art.
6. Classic Corrida, verdict, terminal.  7. Sound and feel.  8. Critique loop (≥3 rounds, both appearances, both
   sizes).  9. Hall integration, docs, final checks.

## 11. Documentation (`docs/sol-y-sombra/`, Mermaid only)

ABOUT (the 1970s program and its inversions, the three traditions, the rig, why play), HOW-TO-PLAY, ARCHITECTURE
(engine, rig and cloth, play-style, tradition and style interfaces and **how to add one**, where every visual and
sound lives), ORIGINAL-ARCHITECTURE (Mermaid diagram of the pass loop and the crowd verdict), CHANGES-FROM-ORIGINAL,
NOTES. ADRs for rendering, the rig and the style interface. PROGRESS row.

## 12. Content rules

The corrida is kept as the original's heritage and shown without blood, wounds or death on screen, for people or
animals; the bull is powerful and dignified, never mocked. The traditions are described accurately and respectfully,
with sources in NOTES.md; no national stereotypes in characters or copy. Crowd chants are wordless. Every line of copy
is ours (no "bloodlovers", no gendered award line from 1970s).

## 13. When you finish, report

What you built; the verified facts (with the inversion and re-roll numbers); motion and performance numbers; deviations
and why; kit candidates (the rig and cloth may be); what 11b and 11c need; commands; tokens and time if your tool shows
them.

## 14. Hall integration

Manifest `sol-y-sombra` (inspiredBy: originalTitle "Bull", file `BULLFGHT.BAS`, publisher "Creative Computing",
author and year as verified), emblem as SVG path data (a cape sweep with horns), palette (sun gold, shade blue, cape
red), stats (3 cape moves · 3 traditions · 1 moment of truth), modes, moons (the traditions; mark 11c ones as coming),
trivia in our words from verified facts. Achievements through the kit; `demo(seed)`. Add the manifest to
`lib/catalog.ts` at the very end, re-reading the file first.

## 15. Parallel rules

Kit owner: **none**; write helpers in `lib/sol-y-sombra/` and list them as kit candidates. May run alongside prompts in
other game folders. Shared files (`lib/catalog.ts`, `package.json` scripts) only at the very end, re-reading them first.
Shared dev server http://localhost:3210; your Playwright uses 3221. Never stop processes you did not start. No commits,
no pushes.
