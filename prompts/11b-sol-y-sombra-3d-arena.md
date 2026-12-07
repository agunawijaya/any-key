# Prompt 11b — Sol y Sombra: the Stylized 3D style and the real-time Arena play style

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 11a is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the 3D motion pass, the Arena feel prototype and hero frames (stage 1). Stop and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/sol-y-sombra/` (rig, cloth, play-style, tradition and style interfaces, NOTES),
the Vintage Poster style, Classic Corrida, 11a's report if the owner pasted it. This whole prompt.

## 1. Scope

A second style and a second play style behind the existing interfaces. Do not change Classic or the rig's public API
(extend it if needed, with an ADR). The style stays cosmetic: the same seeded Classic corrida must give identical
results in both styles.

## 2. Style: Stylized 3D

A full 3D bullring in three.js (lazy-loaded), every mesh built procedurally in code: a painterly, low-poly look with
soft gradients, rim light and long shadows; slightly caricatured proportions like a fine wooden diorama; the shared
rig skinned onto procedural meshes for the matador (suit of lights with procedural sequins that catch the light), the
crew and the bull (muscular mass, glossy black with subtle sheen). The cloth cape runs on the same verlet simulation,
rendered as a double-sided mesh with soft folds.
- **Camera:** a cinematic director: wide establishing shots, a low tracking shot along the charge, a slow orbit at the
  closest point of a pass, the crowd cut; the player can lock a gameplay camera.
- **Light:** the sun side blazing gold, the shade side cool, dust in god rays. **Dark:** an evening ring under lamps
  with warm pools of light and a starry sky above the stands.
- **Signature moments:** the low tracking shot as the bull passes inches from the cape; the camera orbit through
  flying sand; the stands rising as a single wave seen from the sand.

## 3. Play style: Arena (real time)

The player directly controls the cape: hold to present it, move it with the mouse (or keys), and sweep it at the right
moment as the bull commits. Closeness and stillness earn bravery; sweeping too early or late risks a goring.
- **Reading the bull:** tells from 11a (hooks left, charges late) appear as body language, not icons, plus a subtle
  optional assist ring.
- **Rounds:** a corrida of 6–10 passes with rising difficulty, the moment of truth as a timed two-step input, the same
  verdict meter as Classic.
- **Feel:** input to cape response under one frame; tune by bot with human-like reaction time and record in NOTES.md.
- Accessibility: a slower game-speed setting and the assist ring.

## 4. Tests, docs, workflow

Stage 1: the 3D motion pass (the three passes in 3D with cloth and the director camera), an Arena feel prototype, and
hero frames (3D veronica, 3D crowd wave, an Arena close pass; light and dark; five critique rounds); stop for the
owner. Then build, sound for 3D, critique (≥3 rounds, both appearances, both sizes). 60 fps at 1920×1080 on a mid-range
laptop GPU with a quality setting (low/medium/high). Checks in `check:sol-y-sombra`: identical Classic results across
styles; Arena bot survival rates within a justified band. Playwright on port **3221**: style switch mid-corrida, Arena
by mouse and keyboard, every exit path; screens in `npm run shots`. Update the docs, the manifest at the very end, and
the PROGRESS row.

## 5. Parallel rules and report

Kit owner: none. Touch only the game's folders, docs, manifest and `check:` script (shared files at the very end,
re-reading first). Shared dev server http://localhost:3210; Playwright on 3221. No commits, no pushes. Report as in
11a §13, plus GPU performance numbers per quality setting.
