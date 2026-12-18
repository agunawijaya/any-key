# Prompt 09a — Same Trick Twice: a light Hall preview

> Run from `E:\Projects\BASIC Programs\Porting\web`. Small, single-purpose fix; any capable coding agent can run it.
> Commit the current state first (the owner commits; this session never does). Dev server 3210, Playwright 3211 via
> `playwright.long-memory.config.ts`. No owner checkpoint: report with numbers when done.

## 0. Read first

1. `CLAUDE.md` and `AGENTS.md` (the hard rules apply whoever runs this prompt: zero raster, humanized code, stay in
   your lane, no commits).
2. In full: `components/previews/LongMemoryPreview.tsx`, `components/long-memory/scene/BoardScene.ts`,
   `components/long-memory/scene/Renderer.ts`, `components/long-memory/scene/gl.ts`,
   `components/long-memory/useBoardScene.ts`, `components/previews/ProgramPreview.tsx`.

## 1. The problem (owner report, confirmed by reading the code)

Whenever the Same Trick Twice (mancala / congklak) card preview is on screen in the Hall, in any Hall view, the
computer bogs down: a heavy stall when it appears, then sustained load while it shows. Everything is normal again
once the preview leaves the screen.

Why: the Hall card runs the game's full renderer at full detail.
- On mount it creates a new WebGL2 context (antialias on), compiles 8 shader programs and builds the carved board
  mesh: about 270,000 triangles at `"full"` detail. That is the stall.
- While visible it renders at 60 fps: the 270k-triangle board twice per frame (shadow pass + main pass), a
  2048×2048 shadow map, at up to 2× device pixel ratio, every frame, whether or not anything moved. That is the
  sustained load.
- `Renderer` picks `"light"` detail only when WebGL runs in software (`drawsInSoftware`), so on a machine with a
  graphics card the small card always gets `"full"`.
- On unmount the GPU objects are deleted but the context is not released, so repeated visits keep GPU memory
  around until garbage collection.

## 2. What to change (the Hall card only; the game itself must stay exactly as it is)

1. **Let the caller choose the detail.** Add an optional detail override to `BoardScene` and `BoardRenderer`
   (e.g. `new BoardScene(canvas, { detail: "light" })`). Without the option, behaviour is unchanged
   (software → light, otherwise full). The game screens keep calling it without the option.
2. **The preview uses `"light"`.** That brings the coarse mesh (`gridStep 0.52`), the 1024 shadow map, the reduced
   pixel scale, and BoardScene's existing rule for light boards: draw only when something changed, at most about
   32 times a second. Also cap the preview's pixel ratio at 1 instead of `Math.min(2, devicePixelRatio)`. Check that
   the light board still looks good at card size in light and dark; if the light shading (`uLight`, no dapple) looks
   noticeably worse on the card, you may add a `"card"` detail that keeps the coarse mesh, small shadow map and
   frame cap but the full shading. Say which you chose and why.
3. **No stall when the card appears.**
   - Show a code-drawn placeholder first: a simple SVG of the board silhouette in the board's palette (light and
     dark), no images (zero raster rule).
   - Build the scene only after the card has been visible for about 250 ms (so an orbit passing by or a quick
     scroll never pays for it), and inside `requestIdleCallback` where available (fallback: `setTimeout`).
   - Cross-fade from the placeholder to the canvas once the first frame is drawn (the scene already marks this with
     `data-ready`). Reduced motion: swap without the fade.
4. **Release the GPU on unmount.** After `scene.dispose()`, release the context with
   `WEBGL_lose_context.loseContext()`. Note the comment in `Renderer.dispose()`: React Strict Mode mounts effects
   twice on the same canvas, and a lost context cannot be reused. So in the preview, create the `<canvas>` element
   inside the effect (append it to a container div, remove it on cleanup). Each effect run then owns its own canvas
   and losing its context is safe. Keep the canvas's `role="img"` and aria-label.
5. **Stop when hidden.** Keep the existing IntersectionObserver start/stop, and also stop while
   `document.visibilityState` is hidden.

## 3. Also check the other previews (audit, report; fix only an obvious copy of this problem)

Look through every file in `components/previews/`. For each, note: does it run a continuous animation loop, does it
use WebGL, does it rest when off screen, and what is its rough cost per frame. If another preview mounts a full
game renderer the same way, apply the same pattern; otherwise only report. Do not touch the Hall views themselves
(`components/hall/`, `app/page.tsx`), which have uncommitted work from another session.

## 4. Tests and measurements

1. Unit or e2e test (game-scoped, `playwright.long-memory.config.ts`):
   - the Hall card's canvas reports `data-detail="light"` (or `"card"`);
   - the game screen still reports `"full"` where it did before;
   - the card mounts no canvas until it has been visible for the delay;
   - leaving the card releases its context (e.g. the canvas is removed from the DOM and a test hook confirms
     `loseContext` ran).
2. Measure before and after, with a real GPU (headed Chromium, or headless with GPU flags such as
   `--use-angle=d3d11`; plain headless uses SwiftShader and would hide the problem):
   - the main-thread stall when the card appears (longest task, in ms);
   - GPU/CPU time per frame while the card is idle and while seeds move;
   - frames drawn per second while nothing moves (should drop to about 0).

   Put the before/after table in `docs/long-memory/NOTES.md`.
3. `npm run check` must pass before you report.

## 5. Docs and report

Update `docs/long-memory/ARCHITECTURE.md` (how the card preview differs from the game renderer) and the Same
Trick Twice line in `docs/PROGRESS.md` (re-read the file first, change only that row and its polish list).

Report: what you changed (files), which detail the card uses and why, the before/after numbers, the preview audit
(one line per preview), and anything left for later. No commits, no pushes.
