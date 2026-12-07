# ADR 0029: The Great Remainder draws its theatre in SVG

- **Status:** Proposed (prompt 05a)
- **Date:** 2026-12-07

## Context

The Great Remainder is a magic show in the style of an early-1900s lithograph poster: flat colour, ink outlines,
ornamental lettering, a magician who acts, and a brass gear machine that is meant to be the collection's showpiece
for "drawn in code". Most of the screen is still most of the time. What moves is a handful of things: a figure
easing between poses, gears turning, a number in flight with its dust, a curtain. Everything has to work in light
and dark, at 1280 × 720 to 2560 × 1440, with full keyboard play and screen-reader labels, and with no raster art.

## Decision

The theatre is SVG, drawn by React components on a fixed 1920 × 1080 poster sheet (`components/great-remainder/art/`)
and cropped to the screen with `preserveAspectRatio="xMidYMid slice"`. Text (title, ribbon, numerals on the gears,
cards and dials) is real SVG text in the game's own fonts.

- **The stage** (`Stage.tsx`) is a fixed stack of layers with slots for what changes (`upstage`, `performer`, `air`,
  the curtain's opening, the light). The layers that never move are memoised, so an animation frame re-renders only
  the slots and the light.
- **The gear machine** (`GearMachine.tsx`) cuts true involute tooth profiles and works out each gear's phase along
  the train so teeth meet gaps. Highlights are painted in the cabinet's frame and clipped by each rotating gear.
- **The magician** is a forward-kinematics rig (`magician/rig.ts`) with poses as angle sets; `theatre/motion.ts`
  blends them. Three costume-and-face variants share the rig.
- **The theatre renders after hydration.** Its paths are computed with trigonometry, whose last digit can differ
  between Node and the browser; drawing it only in the browser avoids hydration mismatches.
- No Canvas or WebGL. Nothing here needs per-pixel effects or thousands of moving objects; the most crowded moment,
  the flight, has about 450 small circles.

## Why

- **Crisp at every size.** A poster made of vectors stays sharp from a 400-pixel Hall card to a 2560-pixel monitor,
  and the hero frames are the same components at 1920 × 1080.
- **Accessible and testable.** The stage has a label that describes what is on it; controls stay in HTML beside it;
  Playwright reads the playbill's text.
- **Readable art code.** A gear, a hand or a curtain is a component with named parts, which is what makes the art
  changeable by the next prompt (05b and 05c add acts on the same stage).
- **Fast enough.** With the static layers memoised, a frame changes a few hundred elements; the scenes run smoothly
  at 1920 × 1080 in Chromium on a mid-range laptop.

## Consequences

- Very dense particle effects would need a Canvas layer; none is planned.
- Every new scene must be checked with all three magicians, in both appearances.
- The theatre is blank in the server-rendered HTML; the playbill (all the words and controls) is not.
