import type { Era } from "../types";
import { knock, landingFromAfar, marshmallowLands, springPoof, sprinkleRain, sugarHaze } from "./effects";
import { drawBridge, drawRiver, drawTeam, drawToyTruckSide } from "./fieldPieces";
import { drawFlare, drawShell, drawTrail } from "./flight";
import { frontGround, frontProps, frontSky } from "./front";
import { drawSpringCannon, springCannonMuzzle } from "./gun";
import { toyTabletopLayers } from "./land";
import { cardboardTube } from "./optics";
import { ROOM_DARK } from "./palette";
import { paintRoom, roomOverlay } from "./room";
import { drawTargetSide, drawTruck, NAMES, targetProp, TRUCK_SPACING } from "./targets";

/*
 * The Toy Tabletop: a child's play table on a sunny afternoon. A spring
 * cannon with a crew of peg soldiers fires marshmallows down a felt play
 * mat at forts and towers built of blocks; the lookout watches down a
 * cardboard tube and reports over a tin-can telephone. The gentlest era:
 * a hit knocks the target over in a slow tumble of blocks and a puff of
 * icing sugar, and nothing is ever destroyed. In the evening a desk lamp
 * pools light over the table and the rest of the room is dark.
 */

export const toyTabletop: Era = {
  id: "toy-tabletop",
  name: "Toy Tabletop",
  blurb: "A spring cannon, marshmallows and block forts on a play mat",
  voice: "toy-tabletop",
  words: { target: (kind) => NAMES[kind], observer: "Lookout", line: "tin-can telephone", finished: { stamp: "Knocked over", says: "Over it goes." } },
  side: { sky: { paint: paintRoom, overlay: roomOverlay }, layers: toyTabletopLayers, nightAmbient: ROOM_DARK },
  front: { ground: frontGround, sky: frontSky, props: frontProps },
  optic: cardboardTube,
  drawGun: drawSpringCannon,
  muzzle: springCannonMuzzle,
  drawShell,
  drawTrail,
  drawFlare,
  drawTargetSide,
  targetProp,
  drawMover: drawTruck,
  moverSpacing: TRUCK_SPACING,
  effects: { fallOfShot: marshmallowLands, explosion: landingFromAfar, muzzle: springPoof, hit: knock, pall: sugarHaze, rain: sprinkleRain },
  field: { drawRiver, drawBridge, drawLorry: drawToyTruckSide, drawTeam },
};
