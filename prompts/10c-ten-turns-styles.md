# Prompt 10c — Ten Turns in the Pit: the Gladiator Arena, 1970s Graph Paper and Sci-Fi Lab styles

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 10b is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/ten-turns/ARCHITECTURE.md` (the style interface and "how to add a style"), the
Storybook style, all three play styles, 10b's report if the owner pasted it. This whole prompt.

## 1. Scope

Three styles behind the existing `Style` interface. Styles are cosmetic: rules, pits, records and dailies must not
change (existing checks pass unchanged). All are player preferences in settings, never unlocks. Each style must
cover every play style (Classic, Tactics, Arena), every tool, both rabbits' temperaments, the drop, squish, crunch
and release moments. The 1970s terminal stays a terminal.

## 2. Style: Gladiator Arena

The pit is an ancient stone arena with a shadow crowd in the stands; the rabbit is the arena's undefeated champion
in a tiny crested helmet; the player is a nervous challenger with a wooden shield.
- **Light:** blazing midday sun, golden dust, banners.
- **Dark:** torches around the rim, the crowd's eyes catching the light.
- **Signature moment:** release — the crowd erupts, flowers and banners rain down, the champion rabbit throws its
  helmet in disgust.

## 3. Style: 1970s Graph Paper

The game drawn as if by a pen plotter on graph paper: the pit is a plotted circle with coordinate ticks, the rabbit
and player are pen sketches that animate as redrawn strokes, pounces leave dotted trajectory lines with angle
labels, the turn log prints along the margin like a teletype.
- **Light:** cream paper, blue ink, a red pen for the rabbit.
- **Dark:** a green phosphor screen with glow and slight bloom, scanlines optional.
- **Signature moment:** a chained pounce drawn as a plotter frantically sketching arcs, then the paper tearing on a
  crunch.

## 4. Style: Sci-Fi Lab

The pit is a circular test chamber; the rabbit is an escaped lab specimen with glowing markings; the player wears a
lab coat; burrows are vents, carrots are bait capsules, stones are force-field pylons.
- **Light:** a clean white lab, soft panels, observation window with silhouettes.
- **Dark:** emergency lighting, red strobes, the rabbit's markings glowing.
- **Signature moment:** release — the chamber door hisses open in a cloud of vapour as the lights turn green.

## 5. Quality and tests

Hero frames first at 1920×1080, light and dark, for each style: a pounce mid-air and the release. At least five
critique rounds; save to `docs/ten-turns/media/hero/`; **stop and wait for the owner**. Then the art pass, ambience
per style, a critique loop (≥3 rounds, both appearances, both sizes), reduced-motion versions, 60 fps at 1920×1080.
Tests: existing checks unchanged; a test that plays the same seeded Tactics pit in all four styles and asserts
identical states; Playwright on port **3220** switches style mid-game from settings; add the styles to
`npm run shots`; guardrails pass.

## 6. Docs, parallel rules, report

Update ARCHITECTURE (the styles, any interface change), ABOUT, NOTES, an ADR if the interface changed, the
manifest's moons at the very end, and the PROGRESS row. Kit owner: none; touch only the game's folders, docs and
manifest (re-reading shared files first). Shared dev server http://localhost:3210; Playwright on 3220. No commits, no
pushes. Report: what you built, proof that states are identical across styles, performance, deviations, commands,
tokens and time if your tool shows them.
