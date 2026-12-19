# Prompt 11d — Sol y Sombra: Stylized 3D, second pass (real bodies, real light)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 11b is committed. Never at the same time as
> 11c (both touch the 3D style). Can run in parallel with prompts in other game folders. Recommended: Claude Opus 5.5,
> effort xhigh. Estimated cost: $60–100.
> **Owner checkpoint** after the character lab and the new hero frames (stage 1). Stop and wait.

## 0. Why this prompt exists

The owner looked at the Stylized 3D style from 11b and found it ugly: "drawn with simple polygons". He is right, and
the fault starts in 11b's brief, which asked for "a painterly, low-poly look … like a fine wooden diorama". That brief
is withdrawn. Look at `docs/sol-y-sombra/media/hero/stylized3d-*.jpg` next to the poster's `veronica-*.jpg`: the
poster reads as a finished illustration, the 3D reads as a prototype. In the 3D frames:

- **The matador is a stack of tubes.** One 12-sided cylinder per bone (`figures3d.ts`, `Person3D`), faceted
  icosahedron joints, a bare sphere head with no face, ball hands. He stands like a mannequin.
- **The bull is a sausage on sticks.** An elliptical tube along the spine with no hump, no dewlap, no ribcage, no
  haunches; four 8-sided pipes for legs; a cylinder head; horns that are a few short segments.
- **The crowd is coloured boxes.** Hundreds of identical blocks with a ball on top.
- **The light is flat.** No environment reflection (so every material looks like plastic), no ambient occlusion (no
  soft contact where things meet), no bloom (the sequins cannot sparkle), no grading.

The target is what the owner asked for from the start: **people and a bull that move and look like a modern sports
game**, in a stylized, slightly heroic way (think a premium animated film or a high-end sports title, not a tech
demo). Motion is already good; the bodies and the light are not.

## 1. Read first

`CLAUDE.md`, the builder skill, `docs/sol-y-sombra/` (ARCHITECTURE, NOTES, the rig and style interfaces), 11b's report
and NOTES entries, `components/sol-y-sombra/styles/stylized3d/*`, `lib/sol-y-sombra/rig/human.ts` (`Skeleton`),
`lib/sol-y-sombra/rig/bull.ts` (`BullPose`), `render/matadorFigure.ts`, `styles/style.ts` (`Figure`, `RingFrame`).
This whole prompt.

## 2. Scope and hard rules

- **Only the look changes.** The rig, the choreography, the cloth simulation, the director camera, the Arena play
  style and every rule stay as they are. The same seeded corrida must give identical results in every style (the
  existing `check:sol-y-sombra` check). If the rig must expose one more point (a toe, a jaw angle), extend it with an
  ADR and keep the public API backward compatible.
- **Zero raster art still holds.** No image files, no downloaded models, no HDR files. Every mesh is generated in code;
  every texture (sequin normal maps, hide fur, sand ripples, the environment map) is generated in code at load
  (canvas or a render-to-texture shader) and cached.
- **Delete the old low-poly pieces** you replace. One 3D style, not two.
- Light and dark both designed, as before (blazing afternoon; evening under lamps).

## 3. The matador and the crew

One **continuous skinned body** per person, not pieces:
- Build the body by **lofting cross-sections** along each limb and the torso, with anatomical radius curves (calf
  bulge, knee, thigh, seat, waist, ribcage, chest, shoulder cap, upper arm, forearm, wrist), welded at the joints into
  one watertight mesh with smooth normals. Skin it to a `THREE.Skeleton` whose bones you aim every frame from the
  rig's joint positions (pelvis and chest from their quaternions; limbs by aiming each bone at the next joint, with a
  twist taken from the parent so arms don't candy-wrap). Blend weights across each joint so knees and elbows bend
  like flesh, not like a hinge.
- **The suit of lights, as clothing, not paint:** the short *chaquetilla* ending at the waist with raised
  *hombreras* on the shoulders, the gold *alamares* down the sides of the tight *taleguilla* to the knee with the
  tassels the rig already simulates, the *faja* sash, the thin *corbatín*, pink stockings, flat black *zapatillas*
  with a bow. Each garment is its own shell over the body where it should stand off (shoulders, jacket hem, breeches
  knot); the rest follows the skin.
- **Sequins that catch the sun:** a code-generated normal map and a metalness/roughness map of embroidered scrollwork
  and sequins in the gold or silver of each suit, so a turn of the body makes highlights travel across it. Bloom picks
  them up (§5).
- **A head with a face.** A sculpted head (deform a sphere: jaw, cheekbones, brow ridge, nose, eye sockets, ears),
  simple stylized eyes that read at gameplay distance, eyebrows, short dark hair with sideburns, the *coleta*. The
  *montera* with its proper two-lobed shape and the band. Faces must look calm and proud, never uncanny: if a feature
  doesn't read well, simplify it rather than add detail.
- **Hands that grip.** A palm with a thumb and fingers in two or three groups, curled around the cape's stick or the
  cloth where the rig's `grip` points are.
- The crew (*peones*, *banderilleros*) share the body and wear their own colours; the *picadores* keep what 11a/11b
  gave them but get the same quality bar.
- **Proportions:** about seven and a half heads tall, slightly long legs and a narrow waist, so the classic matador
  silhouette (arched back, chest out) reads from the far stands.

## 4. The bull

One **continuous skinned hide**, lofted along the rig's spine, neck and head, with legs welded on:
- **Cross-sections that change shape along the body**, not ellipses: the big *morrillo* (the neck hump) rising behind
  the head, the deep brisket and the dewlap hanging under the neck (the rig gives `dewlap` points), the ribcage, the
  tucked flank, the round haunches and the tail set high. The breath already in `BullPose` swells the barrel.
- **Legs with anatomy:** a muscled forearm and gaskin, a defined knee and hock, slim cannon bones, the fetlock, the
  pastern, and **cloven hooves** with dew claws. Each leg is part of the hide, bending through its joints.
- **A head:** a broad curly forehead (a tuft of short curls in the normal map), the eye ridge with a wet dark eye,
  ears set behind and below the horns, a deep jaw, a soft wet muzzle with nostrils that flare on the breath.
- **Horns** as one smooth tapered curve each, swept forward and up, pale at the base going dark to the tip.
- **The hide:** black with a soft sheen along the ridges where the light rakes it, a fine code-generated fur normal
  map that runs with the hair direction, and a little sweat gloss on the neck and shoulders as the fight goes on.
  Dust settles on the legs and belly.
- The tail: a smooth tapering cord with a **switch** (a tuft) at the end.

## 5. Light, materials and the frame

- **An environment map generated from the scene:** render the sky dome, the stands and the sand once into a PMREM
  cube (and again when day turns to evening), and give it to every standard material. This is what turns plastic into
  felt, silk, gold and wet hide.
- **Ambient occlusion** (GTAO or SAO from three's postprocessing in the repo's three version) on medium and high, so
  feet sit on the sand and armpits, folds and the bull's belly darken naturally. A cheap **contact shadow** blob under
  every figure on low.
- **Bloom** on the sun-side sequins, the lamps and the gate glow; **SMAA** or FXAA on low; a gentle **colour grade**
  (warm highlights, cool shade, slightly lifted blacks) and a soft vignette.
- **The sand:** a code-generated normal map with rake lines and ripples, hoofprints and footprints that stay for the
  rest of the fight (a small decal pool), darker damp sand near the barrera. The sun/shade line across the ring must be
  as crisp as in the poster: that is the game's name.
- **The barrera:** wooden planks with grain and the painted red, the white line, the *burladeros*.

## 6. The crowd

Replace the boxes with **instanced people**: a head, a torso with shoulders, two arms, in a few body shapes and
outfits (shirts, jackets, dresses, hats, fans in summer), coloured per seat from the existing crowd model. The waves,
cheers and thrown flowers that 11a/11b drive must move arms and stand people up (vertex shader animation from
per-instance phase and state). Far rows may use a cheaper version; near rows must hold up in the crowd cut shot.

## 7. Performance

60 fps at 1920×1080 on a mid-range laptop GPU at **medium**; the low/medium/high setting from 11b stays, and decides AO,
bloom, shadow size, crowd detail and pixel ratio. Build meshes once and only move bones per frame (no per-frame
`computeVertexNormals` on the people or the bull); keep draw calls low (instancing for the crowd and the flowers,
merged static plaza geometry). Measure all three settings and record the numbers in NOTES.md.

## 8. Stage 1: the character lab, then stop

1. A **character lab** page in the existing lab (`/sol-y-sombra/lab`): the matador and the bull on a turntable of sand
   under the afternoon sun and under the evening lamps, in their rest poses and looping a veronica, with the camera
   able to go close. Side by side with the 11b pieces until you delete them.
2. New **hero frames** at the same camera positions as 11b's (`stylized3d-veronica`, `stylized3d-crowd`,
   `stylized3d-arena-close`, light and dark) plus a **close-up portrait** of matador and bull at the closest point of a
   pass. Five critique rounds against the poster frames and the brief in §0; each round names what still reads as
   "simple polygons" and fixes it.
3. Stop for the owner with the frames and the lab.

## 9. After approval

Finish every scene in the style (paseíllo, passes, picadores, banderillas, the moment of truth, the Arena play style,
attract mode), then critique (≥3 rounds, both appearances, both sizes). Checks: `check:sol-y-sombra` (identical results
across styles), the Arena bot band unchanged, unit tests for the lofting (watertight, no flipped normals) and the bone
aiming (bone tips land on the rig's joints within 1 mm). Playwright on port **3221**: style switch mid-corrida,
quality switch, every exit path; screens in `npm run shots`. Update ARCHITECTURE, NOTES (with the before/after hero
frames and the performance table), CHANGES-FROM-ORIGINAL if anything visible changed, and the PROGRESS row.

## 10. Parallel rules and report

Kit owner: none. Touch only the game's folders, its docs, manifest and `check:` script (shared files at the very end,
re-reading first). Shared dev server http://localhost:3210; Playwright on 3221. No commits, no pushes. Report as in
11a §13, plus the GPU numbers per quality setting and a short list of what was deleted.
