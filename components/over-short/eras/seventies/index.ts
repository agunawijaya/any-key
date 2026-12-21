import type { Era } from "../types";
import { burstFromAfar, dustBurst, muzzleBlast, seventiesHit } from "./effects";
import { drawBridge, drawCarrier, drawRiver } from "./fieldPieces";
import { drawFlare, drawShell, drawTrail } from "./flight";
import { frontGround, frontProps, frontSky } from "./front";
import { drawHowitzer, howitzerMuzzle } from "./gun";
import { seventiesLayers } from "./land";
import { observerSight } from "./optics";
import { paletteFor } from "./palette";
import { greenScreenTeller } from "./screen";
import { paintSky, skyOverlay } from "./sky";
import { drawTargetSide, drawTruck, drawTruckSide, NAMES, targetProp, TRUCK_SPACING } from "./targets";

/*
 * The 1970s, the decade the program was written: a self-propelled
 * howitzer on a wide dusty plain under a big sky, mesas on the horizon, a
 * power line marching across the range. The forward observer watches from
 * a jeep, by day through a rangefinder and by night through a thermal
 * sight, white-hot; his report comes over the radio and prints on the fire
 * direction centre's green screen.
 */

export const seventies: Era = {
  id: "seventies",
  name: "The 1970s",
  blurb: "A self-propelled howitzer on a dusty plain, a thermal sight at night, a green screen for the report",
  voice: "seventies",
  words: { target: (kind) => NAMES[kind], observer: "Forward observer", line: "radio" },
  side: { sky: { paint: paintSky, overlay: skyOverlay }, layers: seventiesLayers, nightAmbient: paletteFor("night").skyLow },
  front: { ground: frontGround, sky: frontSky, props: frontProps },
  optic: observerSight,
  drawGun: drawHowitzer,
  muzzle: howitzerMuzzle,
  drawShell,
  drawTrail,
  drawFlare,
  drawTargetSide,
  targetProp,
  drawMover: drawTruck,
  moverSpacing: TRUCK_SPACING,
  effects: { fallOfShot: dustBurst, explosion: burstFromAfar, muzzle: muzzleBlast, hit: seventiesHit },
  teller: greenScreenTeller,
  field: { drawRiver, drawBridge, drawLorry: drawTruckSide, drawTeam: drawCarrier },
};
