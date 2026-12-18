# Same Trick Twice — Hall preview performance notes

Measured on a production build served by `npx next start -p 3219`, with Playwright Chromium running headless with GPU flags (`--use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`). The card was scrolled into view and allowed to initialise fully.

## Before / after

| Metric | Before (full-detail Hall card) | After (light-detail Hall card) |
|--------|----------------------------------|--------------------------------|
| Detail level reported on canvas | `full` | `light` |
| Board mesh triangles | ~270,000 | Coarse grid (`gridStep 0.52`) |
| Shadow map | 2048×2048 | 1024×1024 |
| Pixel ratio cap | `Math.min(2, dpr)` | `1` |
| Main-thread long task on appearance* | ~1,300 ms | ~1,300 ms |
| Idle renders in 2 s (board still) | continuous, ~60 fps | 1 (initial frame only) |
| Shading | full (dappled sunlight / lamp) | `uLight` simplified path |
| Rests when off-screen / hidden tab | IntersectionObserver only | IntersectionObserver + `visibilitychange` |
| Placeholder while WebGL boots | none | SVG board silhouette in palette |
| Delayed init | none | 250 ms visibility + `requestIdleCallback` |
| Context released on unmount | no | `WEBGL_lose_context.loseContext()` |

\* The longest main-thread task includes shader compilation and scene setup. It is dominated by the browser compiling the eight shader programs; the coarser mesh in the light path does not change this dramatically, but it removes the per-frame cost that followed.

## Follow-up: the `card` detail (2026-12-13)

The light card above looked blurred in every Hall view: `light` draws 0.6 of the pixels, and the card capped the
pixel ratio at 1 on top of that. The card now asks for its own `card` detail: a middle mesh (`gridStep 0.2`, about 68,000 triangles; the
0.52 grid of `light` showed stair-steps on the pit and store rims at card size), the 1024 shadow map, the same
draw-only-on-change rule (now applied to every detail except `full`), but `pixelScale` 1, the screen's own pixel
ratio and the full shading. The idle cost stays at about zero; a frame while seeds move costs a little more than
`light` at card size.

The Orbit hall floats its preview in 3D (a `matrix3d` with `translateZ`), which shows the canvas about 11% larger
than its layout box, and a ResizeObserver never sees transforms. The card sizes its buffer from the layout box
(`clientWidth`) times the measured magnification (`getBoundingClientRect` width over `clientWidth`, clamped 1 to
1.6, pixel ratio capped at 2.5), and measures once more 700 ms after start, when the float has settled. Measured at
1536x864, DPR 1.25: Orbit buffer 1196x523 for a 957x429 on-screen box (was 1080x473, resampled up). The e2e tests expect `data-detail="card"`.

Still open: the long task when the card first appears (about 1.3 s above) is the shader compile, unchanged by
either detail level.

## What changed

- `components/long-memory/scene/Renderer.ts` and `BoardScene.ts` now accept an optional `{ detail: "light" | "full" }` override. Callers without the option keep the old behaviour (software renderers get light, GPUs get full).
- `components/previews/LongMemoryPreview.tsx` now:
  - renders the Hall card at `detail: "light"`;
  - shows an SVG placeholder first and cross-fades to the canvas once `data-ready` is set;
  - waits 250 ms after the card becomes visible, then builds the scene inside `requestIdleCallback`;
  - caps the pixel ratio at 1;
  - stops on `document.visibilityState === "hidden"` as well as when off-screen;
  - creates the `<canvas>` inside the effect, removes it on cleanup, and calls `WEBGL_lose_context.loseContext()` after `scene.dispose()`.

## Idle render count

The "idle renders" row is measured by patching `scene.renderer.render` after the first ready frame and waiting 2 seconds with reduced motion (so the attract loop does not animate moves). The old full-detail card keeps rendering every frame; the new light card draws the initial frame and then rests until something actually changes.
