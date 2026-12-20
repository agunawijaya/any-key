# Prompt 07c — Over / Short: the Age of Sail & Napoleon, the 1970s, and the Toy Tabletop eras

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 07b is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/over-short/ARCHITECTURE.md` (the era interface and "how to add an era"), the
Great War era, every play style and mode, 07b's report if the owner pasted it. This whole prompt.

**A session already started this prompt (2026-12-19) and stopped part-way.** Its work is uncommitted in the working
tree: `components/over-short/eras/age-of-sail/` and `eras/seventies/` (begun), changes to `eras/index.ts`,
`eras/types.ts`, `field/FieldSlip.tsx`, `play/FiringScreen.module.css`, `play/ReportSlip.tsx`, and new
`play/TellerPicture.tsx`, `play/telling.ts`, `scene/landscape.ts`, `app/over-short/hero/`. Nothing of the Toy
Tabletop era and no docs yet. Read `git status` and `git diff` first, judge what is there, keep what is good and
continue from it; do not start over and do not repeat work that is done.

## 1. Scope

Three eras behind the existing `Era` interface. Eras are cosmetic: they must not change any physics, mission,
record or daily (existing checks must pass unchanged). All are player preferences in settings, never unlocks. Each
era must cover every play style and mode: Classic, Campaign, Field Artillery, the duel and the Daily (the 1970s
terminals stay terminals). Targets are always equipment and positions, never people.

## 2. Era: Age of Sail & Napoleon

Bronze field guns and coastal batteries; round shot in a visible arc; stone forts, windmills, a harbour with
ships at anchor as targets; the observer is a signaller with flags on a church tower.
- **Light:** a bright day, white smoke clouds hanging over the gun line.
- **Dark:** a harbour at night lit by torches, lanterns on the ships.
- **Signature moment:** a mast toppling on a hit, and the observer's flags spelling the report.

## 3. Era: The 1970s

The decade the program was written: a self-propelled howitzer, a fire direction centre with a green-screen
computer printing the firing solution, a radio observer in a jeep; open plains and a radar mast as targets.
- **Light:** a dusty plain under a wide sky.
- **Dark:** a thermal-camera look (white-hot palette) for the observer's view, with the battlefield at night.
- **Signature moment:** the green screen printing the next correction line by line, then the round landing on the
  thermal view.

## 4. Era: Toy Tabletop

A child's tabletop: toy soldiers and spring cannons that fire marshmallows or foam balls, building-block forts,
a rug as the battlefield, a cat as an occasional obstacle in Field Artillery. The gentlest presentation: things get
knocked over, nothing is destroyed.
- **Light:** sunlit afternoon table, long soft shadows.
- **Dark:** a desk lamp pooling light over the table, the rest of the room dark.
- **Signature moment:** a block fort toppling in slow motion, blocks bouncing off the table edge.

## 5. Quality and tests

Hero frames first at 1920×1080, light and dark, for each era: a shot in flight and a hit. At least five critique
rounds; save to `docs/over-short/media/hero/`; **stop and wait for the owner**. Then the art pass, sound beds per
era, a critique loop (≥3 rounds, both appearances, both sizes), reduced-motion versions, 60 fps at 1920×1080.
Tests: existing checks unchanged; a test that runs the same seeded mission in all four eras and asserts identical
trajectories and results; Playwright on port **3217** switches era mid-mission from settings; add the eras to
`npm run shots`; guardrails pass.

## 6. Docs, parallel rules, report

Update ARCHITECTURE (the three eras, any interface change), ABOUT, NOTES, an ADR if the interface changed, the
manifest's moons at the very end, and the PROGRESS row. Kit owner: none; touch only the game's folders, docs and
manifest (re-reading shared files first). Shared dev server http://localhost:3210; Playwright on 3217. No commits,
no pushes. Report: what you built, proof that results are identical across eras, performance, deviations,
commands, tokens and time if your tool shows them.
