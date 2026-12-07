# ADR 0026: Mugwump & Co. draws its pages in Canvas 2D, ink and wash made in code

- **Status:** Proposed (prompt 06a)
- **Date:** 2026-12-07

## Context

The Naturalist's Field Guide asks for a living sketchbook page: wobbling ink lines, transparent watercolour that
bleeds at its edges, paper grain, ripples spreading across the page, a vane fading the ground away, fireflies, and a
creature sketched into a journal by a moving pen. ADR 0002 rules out raster art. It must hold 60 fps at 1920×1080.

## Decision

- **Canvas 2D, one canvas** behind every screen, drawn by the chosen world. No SVG for the line work: thousands of
  short variable-width strokes and layered washes are cheaper as canvas paths than as DOM nodes.
- **Ink** is a filled ribbon (`inkLine`): points resampled along the stroke, a centre line that drifts with seeded
  noise and a width that swells and tapers. **Wash** (`wash`) is a few jittered coats of a shape with the pigment
  pooling at the rim. Paper is noise painted into a small canvas and scaled up, plus fibres, specks and foxing.
- **Caching**: the page (paper, marsh, grid, compass) is painted once into a backdrop and copied every frame; the
  tries that have settled are drawn once per try into a second layer; effects that need a layer (the fade, the colour
  bloom) reuse scratch canvases instead of allocating one per frame.
- **Light and dark** are two palettes, not an inversion: a morning page with multiply-blended watercolour, and an
  indigo page where the pigment sits on top and the ink glows.

## Why

- Everything the art direction asks for is strokes, fills, gradients and compositing: Canvas 2D does all of it
  without a WebGL dependency.
- The caches keep the per-frame work to the live effect, the finds and the margin.

## Consequences

- Text on the canvas (the margin) is repeated in the DOM for screen readers: a live status and a field log.
- Fonts must have loaded before the backdrop is cached; the canvas hook redraws when they arrive.
