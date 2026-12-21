import { drawBridge, drawRiver, drawTeam } from "../great-war/fieldPieces";
import type { Era } from "../types";
import { powderSmoke, sailHit, strikeFromAfar, turfStrike } from "./effects";
import { drawWagonSide } from "./fieldPieces";
import { drawFlare, drawShell, drawTrail } from "./flight";
import { frontGround, frontProps, frontSky } from "./front";
import { bronzeGunMuzzle, drawBronzeGun } from "./gun";
import { ageOfSailLayers } from "./land";
import { brassTelescope } from "./optics";
import { paletteFor } from "./palette";
import { semaphoreTeller } from "./semaphore";
import { paintSky, skyOverlay } from "./sky";
import { drawTargetSide, drawWagon, NAMES, targetProp, WAGON_SPACING } from "./targets";

/*
 * The Age of Sail and Napoleon: a bronze field gun and its crew on a green
 * coast of windmills, hedgerows and stone forts, the harbour full of ships
 * at anchor. The gunners watch the fall of shot through a brass telescope;
 * the report comes from a signaller with flags on the church tower. A
 * bright marine day with the white powder smoke hanging over the guns; by
 * night the harbour lit by torches and lanterns.
 */

export const ageOfSail: Era = {
  id: "age-of-sail",
  name: "Age of Sail",
  blurb: "Bronze guns and round shot on a coast of windmills and ships at anchor",
  voice: "age-of-sail",
  words: { target: (kind) => NAMES[kind], observer: "Signaller", line: "signal flags" },
  side: { sky: { paint: paintSky, overlay: skyOverlay }, layers: ageOfSailLayers, nightAmbient: paletteFor("night").skyLow },
  front: { ground: frontGround, sky: frontSky, props: frontProps },
  optic: brassTelescope,
  drawGun: drawBronzeGun,
  muzzle: bronzeGunMuzzle,
  drawShell,
  drawTrail,
  drawFlare,
  drawTargetSide,
  targetProp,
  drawMover: drawWagon,
  moverSpacing: WAGON_SPACING,
  effects: { fallOfShot: turfStrike, explosion: strikeFromAfar, muzzle: powderSmoke, hit: sailHit },
  teller: semaphoreTeller,
  field: { drawRiver, drawBridge, drawLorry: drawWagonSide, drawTeam },
};
