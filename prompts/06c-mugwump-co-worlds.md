# Prompt 06c — Mugwump & Co.: the Dusk Pond and the Glow Forest worlds

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 06b is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/mugwump-co/ARCHITECTURE.md` (the world interface and "how to add a
world"), the Naturalist's Field Guide world, every creature and tool, 06b's report if the owner pasted it. This
whole prompt.

## 1. Scope

Two worlds behind the existing `World` interface. Worlds are cosmetic: they must not change any clue, rule,
layout or daily (the existing checks must pass unchanged). Both are player preferences in settings, selectable at
any time, never unlocks. Each world must render all five creatures and all five tools. The Field Journal stays
the same book in every world.

## 2. World: Dusk Pond

A single wide pond at golden hour seen from slightly above: lily pads, reeds, a wooden jetty, dragonflies. Soft
painterly digital style with warm light.
- **Light:** late afternoon gold, long shadows, glittering water.
- **Dark:** moonlight and stars mirrored in the water.
- **Tools:** the pebble's ripples are real water ripples with reflections; the weathervane stands on the jetty
  post; the lantern floats on a lily pad; the thermometer is a wading stick; the footsteps are wet prints on the
  bank. Creatures surface, swim and dive.
- **Signature moment:** a pebble's ripples crossing the reflected sunset and breaking it into rings of gold.

## 3. World: Glow Forest

A night-and-mist forest floor with mosses, mushrooms, roots and fallen logs, cinematic soft neon.
- **Light:** a misty dawn forest, pale green light through the trees.
- **Dark:** bioluminescent everything: mushrooms pulse, moss glows where the player has searched.
- **Tools:** ripples become pulses of light through the moss; the weathervane is a glowing seed pod that turns;
  the lantern is a firefly swarm forming a ring; the thermometer is a glowing fungus that brightens or dims; the
  footsteps light up the roots.
- **Signature moment:** a found creature lighting up and a wave of glow spreading outwards through the forest.

## 4. Quality and tests

Hero frames first at 1920×1080, light and dark, for each world: one tool in action and a find moment. At least
five critique rounds; save to `docs/mugwump-co/media/hero/`; **stop and wait for the owner**. Then the art pass,
sound beds, a critique loop (≥3 rounds, both appearances, both sizes), reduced-motion versions, 60 fps at
1920×1080. Tests: existing checks unchanged; a test that plays the same seeded Mixed Safari in all three worlds
and asserts identical clues and results; Playwright on port **3216** switches world mid-hunt from settings; add
both worlds to `npm run shots`; guardrails pass.

## 5. Docs, parallel rules, report

Update ARCHITECTURE (the two worlds, any interface change), ABOUT, NOTES, an ADR if the interface changed, and
the PROGRESS row. Kit owner: none; touch only the game's folders, docs and manifest (at the very end, re-reading
first). Shared dev server http://localhost:3210; Playwright on 3216. No commits, no pushes. Report: what you
built, proof that clues and results are identical across worlds, performance, deviations, commands, tokens and
time if your tool shows them.
