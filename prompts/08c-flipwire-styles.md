# Prompt 08c — Flipwire: the Neon Tubes, Paper Lanterns and Glow Sea styles

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 08b is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/flipwire/ARCHITECTURE.md` (the style interface and "how to add a style"), the
Brass Switchboard style, every mode, 08b's report if the owner pasted it. This whole prompt.

## 1. Scope

Three styles behind the existing `Style` interface. Styles are cosmetic: rules, boards, pars and dailies must not
change (existing checks pass unchanged). All are player preferences in settings, never unlocks. Each style must
render every board shape (row, ring, grid, hex, free), hidden/suspected/revealed wires, ghost switches, the echo
wiring, the notebook overlay and the solve celebration. The 1970s terminal stays a terminal.

## 2. Style: Neon Tubes

Hand-bent neon tubes on a brick wall: each switch is a neon glyph that buzzes on and off; wires are thin glowing
lines that appear as they are proven; the ghost is a flickering broken tube.
- **Light:** a daylight brick wall, tubes pale and unlit-looking until on.
- **Dark:** full glow with reflections on a wet floor below.
- **Signature moment:** on solve, every tube flares to full brightness with a rising electrical hum.

## 3. Style: Paper Lanterns

A garden at a festival: each switch is a paper lantern that glows or dims; wires are red threads tied between
lanterns, revealed one by one; the ghost is a lantern hidden among leaves.
- **Light:** a garden by day, lanterns translucent.
- **Dark:** a night garden, lanterns glowing, light dappling through branches.
- **Signature moment:** on solve, all lanterns rise slightly on their strings and sway together.

## 4. Style: Glow Sea

An underwater scene: each switch is a jellyfish that pulses bright or dim; wires are tentacle-like light trails
between them; the ghost is a deep-sea creature that only glows when toggled.
- **Light:** a bright shallow reef with sun rays from above.
- **Dark:** the deep sea, bioluminescence, drifting particles.
- **Signature moment:** on solve, a wave of light ripples through every creature and a shoal of tiny lights swirls.

## 5. Quality and tests

Hero frames first at 1920×1080, light and dark, for each style: a mid-puzzle board with revealed wires, and the
solve moment. At least five critique rounds; save to `docs/flipwire/media/hero/`; **stop and wait for the owner**.
Then the art pass, ambience per style, a critique loop (≥3 rounds, both appearances, both sizes), reduced-motion
versions, 60 fps at 1920×1080. Tests: existing checks unchanged; a test that plays the same seeded board in all four
styles and asserts identical states; Playwright on port **3218** switches style mid-puzzle from settings; add the
styles to `npm run shots`; guardrails pass.

## 6. Docs, parallel rules, report

Update ARCHITECTURE (the styles, any interface change), ABOUT, NOTES, an ADR if the interface changed, the
manifest's moons at the very end, and the PROGRESS row. Kit owner: none; touch only the game's folders, docs and
manifest (re-reading shared files first). Shared dev server http://localhost:3210; Playwright on 3218. No commits,
no pushes. Report: what you built, proof that states are identical across styles, performance, deviations,
commands, tokens and time if your tool shows them.
