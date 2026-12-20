# Prompt 11e — Sol y Sombra: the barrier holds, the toril opens, and the 3D polish 11d left

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 11d is committed (56b181d). Never at the same
> time as 11c. Can run in parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort high.
> Estimated cost: $20–35. No owner checkpoint: finish, verify, report.

## 0. What the owner saw

1. **The bull goes through the barrier.** In play, the bull can run straight through the red wooden fence round the
   sand. It must never leave the sand except through the open toril (in) and, at the end, the way the rig already takes
   it out. When its line meets the barrier it has to be **forced to turn**: brake, swing its head and shoulders along
   the boards, and run on round the wall, maybe hooking at the boards or a burladero as it goes. A real bull does this
   every afternoon; it is a good moment, not a fault to hide.
2. **The bull comes in through a closed door.** When the bull enters the ring, the 3D style shows no door opening, so it
   looks as if it walks through the wall.
3. **The 3D polish from the owner's round-2 review of 11d was not carried out** (§3).

## 1. Read first

`CLAUDE.md`, the builder skill, `docs/sol-y-sombra/` (ARCHITECTURE, NOTES), `lib/sol-y-sombra/plaza.ts` (`PLAZA.ring`
is the barrier's radius, 20 m; `torilAzimuth`, `torilWidth`, `inToril`), `lib/sol-y-sombra/rig/bull.ts` (the bull's
motion: as far as the architect could see it has **no limit at the barrier at all**), `lib/sol-y-sombra/rig/ring.ts`
(targets are pulled inside with `inside()` and `toBarrier()`, but a bull carrying its speed past a pass, or one chasing
a target near the wall, is not), `lib/sol-y-sombra/arena.ts` and `arenaBot.ts` (the real-time play style, where the
player's cape can lead the bull anywhere), `components/sol-y-sombra/scene/stage.ts` (it already works out `torilOpen`
for the frame), the poster's `plazaPainter.ts` (`paintTorilOpen` / `paintTorilShut`: the poster opens the door), and
the 3D `plaza3d.ts` (the door is one static plane that never opens). Confirm or correct these readings before changing
anything, and write what you find in NOTES.md.

## 2. The barrier and the toril

**The rule, in one place.** The sand is the disc inside `PLAZA.ring` minus a margin for the bull's body (its half
length and half width at its current heading, not a point). Nothing of the bull's body may cross the barrier, in any
play style (Classic, Arena), any tradition, any camera, at any game speed. The only exceptions are the toril gap while
the door is open (the bull coming in or going back out) and whatever exit the rig already scripts.

**The behaviour, in the rig, not in the renderer.** Put the steering in the bull's motion (`bull.ts`) or the ring
logic that drives it, so every style and every play style gets it, and so seeded results stay deterministic:
- **Look ahead.** At the bull's speed, find where its line meets the barrier. Inside a braking distance, it starts to
  turn away along the wall (the side it already leans to, or the side its "hooks left/right" trait from 11a says),
  slows, and runs on round the boards in a curve, then comes back to the cape or the man it was after.
- **A hard stop as a last resort.** If it still reaches the margin (a sharp cape lure in the Arena, a lag spike), slide
  it along the wall: remove the outward part of its velocity, never teleport it.
- **The moment itself.** A short scrape of hooves and a sand spray at the boards, a thud and the boards shaking when it
  comes in fast, a hook of the horns at the planks or at a burladero now and then. The crowd reacts to a hard one.
  Sound for it in the same style as the game's existing sounds.
- **People too.** Check the matador and the crew against the same barrier (they may stand close to it, never in it);
  the crew still goes behind the burladeros, as the rig already scripts.
- **Results stay identical** for a seeded Classic corrida across styles (`check:sol-y-sombra`). If the steering
  changes results compared to the committed build, that is expected: record it, and keep the Arena bot's survival band
  inside the band 11b justified (re-tune if needed and say how).

**The toril in 3D.** Build the bulls' door in `plaza3d.ts` as a real door: two leaves (or one, as the poster draws it)
hinged at the gap's edges, in the barrier's planks and paint, with the dark passage behind it. Drive it from the same
`torilOpen` the poster uses: it swings open as the bull comes, stays open while the bull is in the gap, and closes after
it, with a creak and a bang. The opening must read from every camera the director uses for the bull's entrance. In the
evening, a little warm light from the passage.

## 3. The 3D polish 11d left (owner's round-2 notes)

1. **Matador face and body.** Shorten the chin and the nose so the face reads calm and proud, not caricatured. Reduce
   the seat; give the thighs and calves more mass.
2. **Bull head.** A clearly visible wet eye with a highlight in the portrait shot; the fur normal map readable at
   portrait distance, running with the hair.
3. **Crowd near rows.** Visibly more variety in build, pose, jackets, fans and mantillas, so the near rows stop reading
   as rows of pegs in `stylized3d-portrait` and `stylized3d-veronica`.

## 4. Proof

- **Unit tests** for the barrier: a bull driven straight at the wall at walk, trot and gallop never crosses the margin
  and ends up running along it; a bull aimed at the toril with the door open goes through, with it shut does not;
  seeded corridas and Arena bot runs over many seeds never have the bull's body outside the sand except through the
  open toril. Report the closest any part of the bull came to the barrier.
- **Playwright** on port **3221**: lure the bull into the barrier in the Arena by mouse, in both styles; the bull's
  entrance in 3D with the door visibly open (a screenshot mid-entrance).
- **Frames:** re-shoot the eight `stylized3d-*` hero frames, plus two new ones: the bull turned along the barrier
  (`stylized3d-barrier-light/dark`) and the bull coming in through the open toril (`stylized3d-toril-light/dark`).
  Put before and after side by side in NOTES.md.
- `check:sol-y-sombra`, the unit tests, lint, `tsc`, and the Sol y Sombra e2e suite all pass.
- Update ARCHITECTURE (where the barrier rule lives) and NOTES; the PROGRESS row's last prompt.

## 5. Parallel rules and report

Kit owner: none. Touch only the game's folders, its docs, manifest and `check:` script (shared files at the very end,
re-reading first). Shared dev server http://localhost:3210; Playwright on 3221. No commits, no pushes. Report: what
caused the bull to cross the barrier, where the rule now lives, the closest-approach numbers, any change to seeded
results or the Arena band, and the new frames.
