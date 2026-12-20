# Prompt 11c — Sol y Sombra: Career play style, the Course Camarguaise and Recortes traditions, Daily

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 11e is committed (d9ae1b6). Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the season plan, the two new traditions' motion pass and hero frames (stage 1).

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/sol-y-sombra/` (all interfaces, NOTES), both styles, Classic and Arena, the
reports of 11b, 11d and 11e in NOTES.md. This whole prompt.

**Since this prompt was written** (11b, 11d, 11e): the Stylized 3D style is a full skinned, lit 3D ring; the Arena
play style is in the game; the barrier is a rule in the rig (`lib/sol-y-sombra/rig/barrier.ts`): the bull never
crosses it except through the open toril. Every new tradition and the Career must keep that rule. Where a tradition
puts people over the barrier (the raseteurs vaulting it in the Course Camarguaise, recortadores escaping), that is
an explicit, animated exception for people only, built on the same rule. A Camargue bull leaping the barrier after a
raseteur is a real and famous moment: include it only as a deliberate, scripted, animated jump into the callejón with
the crowd's reaction, never by loosening the rule.

**First, one small fix the owner asked for (Stylized 3D):** the bull's muzzle reads like a duck's bill in profile
(see `docs/sol-y-sombra/media/hero/stylized3d-barrier-light.jpg`). Re-sculpt the muzzle and the lower face in
`components/sol-y-sombra/styles/stylized3d/bull/bullSculpt.ts`: a broad, deep, squarish muzzle with a soft wet nose
and flared nostrils, a deep jaw under it, the face line from the forehead down to the nose straight or slightly
convex (a fighting bull's profile), never a flat, narrow, upturned bill. Check it from the side, three-quarters and
front, light and dark, re-shoot the `stylized3d-barrier` and `stylized3d-portrait` frames, and note it in NOTES.md.
The owner is satisfied with the matador's face and proportions: do not spend time on them.

## 1. Scope

One play style, two traditions and a daily, behind the existing interfaces, in both styles. Do not change Classic,
Arena or Corrida. Every new animation uses the shared rig.

## 2. Tradition: Course Camarguaise

Verify the rules from reliable sources and record them in NOTES.md. In outline: the raseteurs, in white, try to snatch
a rosette (cocarde) and strings from between the bull's horns with a hooked tool, then sprint and vault the barrier;
the bull is never harmed and is the star, with its own name and following. Gameplay: time the run across the bull's
path, the snatch, and the escape over the barrier; prizes per item; bulls have reputations. New rig motions: the
sprint, the hooked sweep, the barrier vault; the bull's charge into the barrier.

## 3. Tradition: Recortes

Verify from reliable sources. In outline: the recortador meets the charge without a cape and evades with body dodges,
spins and leaps (including vaulting over the charging bull); the bull is not harmed. Gameplay: a combo of dodges and
leaps judged for closeness, style and variety. New rig motions: the quiebro (feint and dodge), the spin, the leap and
the full vault, with landing and recovery.

## 4. Play style: Career

A season: start in village rings, rise to the great arenas. Choose your tradition per event (or specialise), build a
crew whose quality shows (fixing the 1970s inversion for good), take on bulls with names and temperaments, earn
reputation and posters for your wall. About 15 events in 4 tiers; a season poster gallery collects your best moments as
generated poster frames (in the Vintage Poster look whatever style is active). Every event winnable by a bot playing
well; prove it.

## 5. Daily

One event per day (tradition and bull rotate), the same for everyone; kit daily numbering and share, e.g.
`Sol y Sombra · Daily #5 · Recortes · 3 vaults · crowd 92 · lap of honour`.

## 6. Art, sound, achievements

Both styles, light and dark. Signature moments: the cocarde snatched and held high as the raseteur clears the barrier
a hair ahead of the horns; a full vault over the bull in slow motion with the crowd frozen mid-gasp; the season poster
wall. Reduced-motion versions; 60 fps at 1920×1080. Sound: barrier thuds, the Camargue crowd, the tension sting before a
vault. About ten new achievements (e.g. First Cocarde, Over the Barrier, Full Vault, Three Traditions, Season Champion,
Poster Wall, Daily Aficionado).

## 7. Tests, docs, workflow

Stage 1: the season plan (events, tiers, bulls), the motion pass for the two traditions in both styles, and hero frames
(the cocarde snatch, the vault; light and dark; five critique rounds); stop for the owner. Then build and critique (≥3
rounds). Checks in `check:sol-y-sombra`: every Career event and Daily winnable by the bot; identical results across
styles. Playwright on port **3221**: both traditions by mouse and keyboard, Career save and resume, the Daily, every
exit path; screens in `npm run shots`. Update the six docs, the manifest's modes and moons at the very end, and the
PROGRESS row.

## 8. Parallel rules and report

Kit owner: none. Touch only the game's folders, docs, manifest and `check:` script (shared files at the very end,
re-reading first). Shared dev server http://localhost:3210; Playwright on 3221. No commits, no pushes. Report as in 11a
§13.
