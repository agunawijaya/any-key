# ADR 0036: Sol y Sombra's Stylized 3D style and the Arena in the game

- **Status:** Accepted
- **Date:** 2026-12-19
- **Decided in:** prompts 11b (Stylized 3D, Arena) and 11d (Stylized 3D second pass), approved by the owner at the
  stage-one checkpoints of both

## Context

Sol y Sombra was built in three layers that know nothing of the layer above them:

- the **engine** (`lib/sol-y-sombra/`) decides;
- the **rig** (`lib/sol-y-sombra/rig/`) acts the decision out;
- a **style** draws what the rig holds.

The Vintage Poster was the only style. Classic was the only play style.

Prompts 11b and 11d add two things:

- **The Stylized 3D style.** It is WebGL, through three.js. The people and the bull have sculpted, skinned bodies
  with faces and anatomy. The light is real: an environment map, occlusion, bloom and a grade.
- **The Arena play style.** It is real time: the player holds the cape out and sweeps it as the horns arrive.

Both had to leave the rules alone. The same seeded corrida must give the same results in every style, and the Arena
must roll on Classic's own odds.

Three things did not fit the old contract:

1. **The canvas.** A style was made once, on one canvas, when the game opened. A canvas that has drawn in 2D can
   never draw WebGL, and the 3D style needs a few seconds to load three.js and sculpt its meshes.
2. **The rig plans a pass whole the moment it begins.** That includes the outcome the engine rolled before the pass
   started: the line the bull takes, whether the matador is thrown. In the Arena the outcome is only known when the
   player sweeps the cape, part-way through the charge.
3. **Only the look may change** (11d). The rig's public API must stay as it was.

## Decision

1. **Styles are made asynchronously and can be swapped.**
   - `createStyle(id, canvas, quality)` returns a promise. It loads the 3D style only when it is chosen, and waits for
     its sculpting.
   - `CorridaStage.setStyle` swaps the painter and keeps the ring, the bull, the crowd and the afternoon.
   - Each style gets a fresh canvas element, keyed by style and quality.
   - Where WebGL 2 is missing, the 3D choice falls back to the poster.
   - The player can switch style mid-afternoon from the pause menu.
2. **The camera belongs to the style's director, never to the rig.**
   - The poster keeps its `Director`.
   - The 3D style uses the `CinematicDirector` (establishing, tracking, orbiting, crowd shots). It holds the steady
     gameplay camera when reduced motion is on.
   - During an Arena pass both use the `ArenaCamera`: behind the matador's shoulder, still.
3. **The rig gains one additive method, nothing else changes.**
   - `Pass.amendToGoring` and `Ring.amendPass("gored")` turn the matador's pass in play from clean into a goring,
     while the horns are still coming.
   - The bull keeps its line. Its head hooks as it reaches him, the footwork still to come is dropped
     (`Footwork.clearAfter`), and he is thrown exactly as a planned goring throws him. The crew run in as for any
     goring.
   - Past the moment of contact it refuses.
   - `PassAct.until` became a getter, so a lengthened pass ends when it should.
   - Every existing call behaves as before. Classic never amends.
4. **The Arena judges on the rig's clock and rolls with Classic's odds.**
   - The pass is planned clean. The best moment to sweep is 0.35 s before the horns pass closest.
   - The window round that moment is the Arena engine's for the pass number (`paceFor`, `ARENA_MOVES`).
   - The sweep is judged early, good, late or none. `timingFor` turns it into a multiplier on the move's goring odds,
     and `Corrida.makePass(move, timing, nerve)` rolls once.
   - A goring is applied through `amendPass`. The last moment to sweep is just before contact, so a goring can always
     still be played.
   - How long the cape was held out and how still the hand was become the nerve that adds to bravery.
   - The finish is the Arena engine's two presses (`stepTruth`). Their quality scales `tryFinish`.
   - The slower pace runs the whole ring at 0.78 and widens the window by 1.3. Slow motion round the closest moment is
     off in the Arena: the ring is the player's clock.
5. **3D bodies are sculpted, not modelled.**
   - The people and the bull are distance fields built from lofted anatomical cross-sections. Surface nets mesh them
     in parallel Web Workers when the page loads.
   - The meshes are skinned to bones aimed every frame from the rig's joints, using the same recipe that gives the
     bind pose.
   - Every mesh, texture and environment map is made in code. No asset files are added.

## Consequences

- `check:sol-y-sombra` plays one seeded afternoon's passes through the stage with each style standing in. The
  corrida's results, and where everyone stands after every beat, must match to the micrometre.
- The check also holds the Arena's bot band: a bot with a person's reaction time comes through 76–92% of afternoons
  at either pace.
- Unit tests prove the following:
  - every sculpted mesh is closed and faces outward;
  - every bone's tip lands on its joint within a millimetre through a programme of passes;
  - `amendPass` throws the matador while there is time, and refuses after.
- An Arena goring follows the bull's clean line, so the horn's last few centimetres to the hip are implied by the
  head's hook rather than drawn, as they are in Classic. At the Arena's camera it reads as a hit.
- The Arena's difficulty grows with the pass number through the window. The bull's speed is the rig's own for each
  move, unlike the stand-alone Arena engine, whose bull also speeds up.
- Sculpting takes about a second in workers on a mid-range machine, once per visit. The poster stays the default.
