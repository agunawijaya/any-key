# Prompt 04b — Dart Dare: the 1978 Rec Room and the Space Station venues

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 04a is committed. Runs alone, or in
> parallel with polish prompts that stay in their own folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/dart-dare/ARCHITECTURE.md` (the venue interface and "how to add a
venue"), `docs/dart-dare/NOTES.md`, the Lantern Festival venue in `components/dart-dare/venues/`, and 04a's
final report if the owner pasted it into this session. This whole prompt.

## 1. Scope

Add two venues behind the existing `Venue` interface. Do **not** touch the engine, the meter, the odds, the
CPU policies or the daily: venues are cosmetic and must not change any outcome (the calibration and daily
tests must pass unchanged). If the interface is missing something, extend it minimally and say so in the ADR.

Both venues are player preferences in settings, selectable at any time, never unlocked by levels. After this
prompt, the 1978 mode defaults to the Rec Room (still changeable). Update the manifest's moons/venues list.

## 2. Venue: 1978 Rec Room

A basement rec room in 1978: wood panelling, a shag rug, a beanbag, a lava lamp, a stack of magazines, and in
the corner a home computer with a CRT showing the 1978 program's title in green. The target hangs on a cork
board covered in pinned score sheets.

- **Light:** afternoon sun through a small high window, dust motes in the beam.
- **Dark:** a desk lamp pooling warm light on the board, the CRT glowing, the lava lamp moving.
- **Signature moments:** a bullseye makes the CRT flicker and print a cheer in block letters; the win drops a
  paper banner and the lava lamp speeds up; a miss thuds into the panelling and the record player skips.
- **Sound:** room tone, a vinyl crackle bed, the CRT whine, panelling thunk.

## 3. Venue: Space Station

A cupola-style module in orbit: the target is mounted on a padded bulkhead, handholds and floating cables
around it, and a big window with Earth turning slowly below.

- **Light:** the day side of Earth, bright blue and white, sunlight sweeping across the module.
- **Dark:** the night side, city lights and lightning flashes on Earth, the module lit by panel glow.
- **The dart drifts** in a gentle, floaty arc and the thrower's tether sways. This is visual only: the landing
  point and score are exactly what the engine decided.
- **Signature moments:** a bullseye sets off a ring of status lights and a soft chime; the win makes the crew's
  mascot (our own design, a small plush) tumble past the window in zero-g; a miss pings off the bulkhead and
  floats away slowly.
- **Sound:** air-handling hum, soft beeps, muffled thunk.

## 4. Quality and tests

Hero frames first at 1920×1080, light and dark, for each venue: the throw in flight and the win moment. At
least five critique rounds against "would this be the README hero image?"; save to
`docs/dart-dare/media/hero/`; **stop and wait for the owner**. Then the art pass, sound, a critique loop
(≥3 rounds, both appearances, both sizes), reduced-motion versions, 60 fps at 1920×1080.

Tests: the existing calibration, CPU, daily and 1978 tests pass unchanged; a test that runs the same seeded game
in all three venues and asserts identical outcomes; Playwright (port **3214**) switches venue mid-game from
settings; add both venues to `npm run shots`. Guardrails pass (zero raster, no emoji in the UI).

## 5. Docs

Update `docs/dart-dare/` ARCHITECTURE (the two venues, any interface change), ABOUT (the venues), NOTES, an ADR
if the interface changed, and the PROGRESS row. Mermaid only.

## 6. Parallel rules

Kit owner: none. Touch only `components/dart-dare/venues/`, `lib/dart-dare/` venue settings, the game's docs
and its manifest (at the very end, re-reading first). Shared dev server http://localhost:3210; Playwright on
3214. No commits, no pushes.

## 7. When you finish, report

What you built; proof that outcomes are identical across venues; performance; deviations and why; commands;
tokens and time if your tool shows them.
