import type { ReactNode } from "react";
import type { WorldId } from "@/lib/wombats/worlds";
import { Ink, Wash, type Pigment } from "./ink";

/*
 * The places behind a story picture: a loose wash of sky or wall, a floor or
 * ground, and two or three things that say where we are (an oven's arch, a
 * crane's jib, a big top's stripes). Drawn lightly, so the counted objects
 * in front stay the clearest thing on the page. Every backdrop fills a
 * 600 × 300 box; the floor line sits at y = 236.
 */

export const BACKDROP_W = 600;
export const BACKDROP_H = 300;
export const FLOOR_Y = 236;
/** How far the sky reaches above the box, for pages that give the picture more height. */
export const SKY_TOP = -110;

type Place = { sky: Pigment; skyOpacity: number; floor: Pigment; floorOpacity: number; props: () => ReactNode };

const hills = "M0 210c60-24 120-30 190-18 60 10 110 8 170-10 70-20 150-18 240 6v48H0z";

const PLACES: Record<WorldId, Place> = {
  bakery: {
    sky: "ochre",
    skyOpacity: 0.22,
    floor: "sienna",
    floorOpacity: 0.3,
    props: () => (
      <>
        {/* The oven: a brick arch with the glow inside. */}
        <Wash color="sienna" opacity={0.5} d="M410 236V130c0-40 30-66 70-66s70 26 70 66v106z" />
        <Wash color="orange" opacity={0.55} d="M440 236v-82c0-26 18-42 40-42s40 16 40 42v82z" />
        <Ink d="M410 236V130c0-40 30-66 70-66s70 26 70 66v106M440 236v-82c0-26 18-42 40-42s40 16 40 42v82" width={1.4} strokeOpacity={0.6} />
        <Ink d="M418 150h-8M552 150h-8M424 110l-7-4M536 110l7-4M480 72v-8" width={1.2} strokeOpacity={0.5} />
        {/* A shelf of loaves. */}
        <Ink d="M40 120h170" width={1.6} strokeOpacity={0.55} />
        <Wash color="ochre" opacity={0.6} d="M52 120c0-12 10-18 22-18s22 6 22 18zM104 120c0-12 10-18 22-18s22 6 22 18zM156 120c0-12 10-18 22-18s22 6 22 18z" />
      </>
    ),
  },
  construction: {
    sky: "sky",
    skyOpacity: 0.35,
    floor: "ochre",
    floorOpacity: 0.3,
    props: () => (
      <>
        {/* A tower crane: mast, jib, a hook on its line. */}
        <Ink d="M470 236V40M486 236V40M470 60l16 20M486 80l-16 20M470 100l16 20M486 120l-16 20M470 140l16 20M486 160l-16 20M470 180l16 20M486 200l-16 20M380 40h180M478 22l-98 18M478 22l82 18M420 40v60" width={1.4} strokeOpacity={0.6} />
        <Wash color="lemon" opacity={0.5} pool={false} d="M380 36h180v8H380z" />
        <Ink d="M414 100h12l-6 8z" width={1.4} strokeOpacity={0.6} />
        {/* Scaffolding on a half-built wall. */}
        <Wash color="sienna" opacity={0.35} d="M40 236V140h180v96z" />
        <Ink d="M40 236V130M120 236V130M200 236V130M30 160h200M30 200h200" width={1.3} strokeOpacity={0.55} />
      </>
    ),
  },
  farm: {
    sky: "sky",
    skyOpacity: 0.35,
    floor: "green",
    floorOpacity: 0.35,
    props: () => (
      <>
        <Wash color="sap" opacity={0.35} pool={false} d={hills} />
        {/* The red barn with its white cross-braced door. */}
        <Wash color="red" opacity={0.55} d="M420 236v-90l60-44 60 44v90z" />
        <Wash color="white" opacity={0.6} pool={false} d="M462 236v-52h36v52z" />
        <Ink d="M420 236v-90l60-44 60 44v90M462 236v-52h36v52M462 184l36 52M498 184l-36 52M410 154l70-60 70 60" width={1.4} strokeOpacity={0.6} />
        {/* A fence along the field. */}
        <Ink d="M20 224h160M20 208h160M30 236v-38M70 236v-38M110 236v-38M150 236v-38" width={1.4} strokeOpacity={0.5} />
        <Wash color="lemon" opacity={0.55} pool={false} d="M80 50a22 22 0 1 0 0.1 0z" />
      </>
    ),
  },
  "space-station": {
    sky: "violet",
    skyOpacity: 0.32,
    floor: "grey",
    floorOpacity: 0.3,
    props: () => (
      <>
        {/* A round window onto the earth and the stars. */}
        <Wash color="blue" opacity={0.5} d="M480 120a70 70 0 1 0 0.1 0z" transform="translate(0 -70)" />
        <Wash color="green" opacity={0.5} pool={false} d="M440 92c14-14 40-18 56-6 10 8 4 22-10 24-16 2-26 10-34 2-8-6-18-12-12-20z" />
        <Ink d="M480 50a70 70 0 1 0 0.1 0M480 40a80 80 0 1 0 0.1 0" width={1.5} strokeOpacity={0.6} />
        <Ink d="M80 40l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM200 80l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5zM320 30l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" width={1.2} strokeOpacity={0.6} />
        {/* Panels and handrails along the wall. */}
        <Ink d="M20 180h560M20 196h560M140 180v56M300 180v56" width={1.2} strokeOpacity={0.45} />
      </>
    ),
  },
  school: {
    sky: "lemon",
    skyOpacity: 0.18,
    floor: "ochre",
    floorOpacity: 0.28,
    props: () => (
      <>
        {/* The blackboard with a sum chalked up. */}
        <Wash color="teal" opacity={0.55} d="M60 40h250v130H60z" />
        <Ink d="M60 40h250v130H60zM60 180h250" width={1.6} strokeOpacity={0.6} />
        <Ink d="M90 80h16M98 72v16M124 80h18M160 76h16M160 84h16M196 70c10-4 16 4 8 12l-10 10h16" width={1.4} stroke="var(--wb-white)" strokeOpacity={0.75} />
        {/* A window and a clock. */}
        <Wash color="sky" opacity={0.45} d="M400 50h140v110H400z" />
        <Ink d="M400 50h140v110H400zM470 50v110M400 105h140" width={1.4} strokeOpacity={0.55} />
        <Ink d="M360 40a16 16 0 1 0 0.1 0M360 48v8l6 4" width={1.3} strokeOpacity={0.6} transform="translate(0 0)" />
      </>
    ),
  },
  hospital: {
    sky: "teal",
    skyOpacity: 0.16,
    floor: "sky",
    floorOpacity: 0.25,
    props: () => (
      <>
        {/* A bed with a striped blanket and a big window. */}
        <Wash color="white" opacity={0.7} d="M380 236v-60h180v60z" />
        <Wash color="rose" opacity={0.45} pool={false} d="M410 176h150v26H410z" />
        <Ink d="M370 236v-96M380 176h180v60M560 236v-70" width={1.5} strokeOpacity={0.6} />
        <Wash color="sky" opacity={0.4} d="M70 50h160v110H70z" />
        <Ink d="M70 50h160v110H70zM150 50v110" width={1.4} strokeOpacity={0.55} />
        {/* The cross on the wall. */}
        <Wash color="red" opacity={0.55} d="M300 60h14v14h14v14h-14v14h-14V88h-14V74h14z" />
      </>
    ),
  },
  harbour: {
    sky: "sky",
    skyOpacity: 0.4,
    floor: "stone",
    floorOpacity: 0.35,
    props: () => (
      <>
        <Wash color="blue" opacity={0.35} pool={false} d="M0 190c40-6 80 6 120 0s80-6 120 0 80 6 120 0 80-6 120 0 80 6 120 0v46H0z" />
        {/* The lighthouse, red and white. */}
        <Wash color="white" opacity={0.75} d="M490 190l10-130h30l10 130z" />
        <Wash color="red" opacity={0.6} pool={false} d="M495 130h40l2 20h-44zM492 166h46l2 20h-50z" />
        <Ink d="M490 190l10-130h30l10 130M496 60h38v-14h-38zM506 46c0-10 18-10 18 0" width={1.4} strokeOpacity={0.6} />
        {/* Gulls. */}
        <Ink d="M120 60c6-6 10-6 14 0 4-6 8-6 14 0M200 40c5-5 8-5 11 0 3-5 6-5 11 0" width={1.3} strokeOpacity={0.55} />
      </>
    ),
  },
  "music-hall": {
    sky: "red",
    skyOpacity: 0.2,
    floor: "brown",
    floorOpacity: 0.35,
    props: () => (
      <>
        {/* Swagged curtains framing the stage. */}
        <Wash color="red" opacity={0.6} d="M0 -110h90c-14 110-4 240 10 346H0zM600 -110H510c14 110 4 240-10 346h100z" />
        <Wash color="red" opacity={0.5} pool={false} d="M0 -110h600v116c-50 16-100 16-150 0-50 16-100 16-150 0-50 16-100 16-150 0-50 16-100 16-150 0z" />
        <Ink d="M90 -110c-14 110-4 240 10 346M510 -110c14 110 4 240-10 346M0 6c50 16 100 16 150 0 50 16 100 16 150 0 50 16 100 16 150 0 50 16 100 16 150 0" width={1.5} strokeOpacity={0.55} />
        {/* A spotlight's pool. */}
        <Wash color="lemon" opacity={0.25} pool={false} d="M220 236l60-200h40l60 200z" />
        <Ink d="M250 60c6-10 14-10 16 0v18M266 60c6-10 14-10 16 0v18" width={1.3} strokeOpacity={0.5} />
      </>
    ),
  },
  kitchen: {
    sky: "lemon",
    skyOpacity: 0.2,
    floor: "teal",
    floorOpacity: 0.22,
    props: () => (
      <>
        {/* Tiles, a window with a plant, a hanging pan. */}
        <Ink d="M0 150h600M0 120h600M60 120v30M140 120v30M220 120v30M300 120v30M380 120v30M460 120v30M540 120v30" width={1} strokeOpacity={0.3} />
        <Wash color="sky" opacity={0.45} d="M380 30h140v80H380z" />
        <Ink d="M380 30h140v80H380zM450 30v80" width={1.4} strokeOpacity={0.55} />
        <Wash color="green" opacity={0.55} d="M410 110c-6-14 0-26 10-22 2-12 14-12 14 0 10-4 14 10 6 22z" />
        <Ink d="M120 20v40M100 60h40c0 18-8 26-20 26s-20-8-20-26z" width={1.4} strokeOpacity={0.55} />
        <Wash color="grey" opacity={0.45} pool={false} d="M100 60h40c0 18-8 26-20 26s-20-8-20-26z" />
      </>
    ),
  },
  garage: {
    sky: "grey",
    skyOpacity: 0.22,
    floor: "stone",
    floorOpacity: 0.35,
    props: () => (
      <>
        {/* A pegboard of tools and a roller door. */}
        <Wash color="ochre" opacity={0.35} d="M40 40h200v110H40z" />
        <Ink d="M40 40h200v110H40zM80 60v40M70 60h20M130 56l10 50M180 60c10 0 10 14 0 14v30" width={1.4} strokeOpacity={0.55} />
        <Ink d="M360 236V40h220v196M360 60h220M360 80h220M360 100h220M360 120h220M360 140h220" width={1.2} strokeOpacity={0.45} />
        <Wash color="lemon" opacity={0.5} pool={false} d="M360 226h220v10H360z" />
      </>
    ),
  },
  rainforest: {
    sky: "green",
    skyOpacity: 0.22,
    floor: "sap",
    floorOpacity: 0.4,
    props: () => (
      <>
        {/* Big leaves leaning in from both sides, and hanging vines. */}
        <Wash color="green" opacity={0.55} d="M0 60c40-10 90 10 110 50-40 10-90 0-110-20zM0 150c30-20 80-16 100 14-30 14-80 10-100-4zM600 40c-40-6-90 16-104 54 40 8 86-6 104-26zM600 140c-36-14-84-6-100 26 34 10 80 2 100-12z" />
        <Ink d="M0 60c40-10 90 10 110 50M0 150c30-20 80-16 100 14M600 40c-40-6-90 16-104 54M600 140c-36-14-84-6-100 26" width={1.4} strokeOpacity={0.55} />
        <Ink d="M200 0c4 40-6 70 2 110M260 0c-6 30 4 50-2 80M380 0c4 30-4 60 4 90" width={1.2} strokeOpacity={0.45} />
        <Wash color="sky" opacity={0.3} pool={false} d="M300 236c20-10 60-10 80 0z" />
      </>
    ),
  },
  football: {
    sky: "sky",
    skyOpacity: 0.4,
    floor: "green",
    floorOpacity: 0.45,
    props: () => (
      <>
        {/* A goal with its net, the stand behind. */}
        <Wash color="stone" opacity={0.3} d="M0 150h600v40H0z" />
        <Ink d="M0 150h600M0 170h600M0 190h600" width={1} strokeOpacity={0.35} />
        <Ink d="M400 236V120h170v116" width={2.4} stroke="var(--wb-white)" strokeOpacity={0.9} />
        <Ink d="M400 120l20 20h130l20-20M420 140v96M550 140v96M430 140v96M445 140v96M460 140v96M475 140v96M490 140v96M505 140v96M520 140v96M535 140v96M420 160h130M420 180h130M420 200h130M420 220h130" width={0.9} strokeOpacity={0.4} />
        <Ink d="M0 236c80-8 160-8 240 0" width={2} stroke="var(--wb-white)" strokeOpacity={0.7} />
      </>
    ),
  },
  market: {
    sky: "sky",
    skyOpacity: 0.3,
    floor: "stone",
    floorOpacity: 0.32,
    props: () => (
      <>
        {/* A striped awning over a stall of crates. */}
        <Wash color="red" opacity={0.55} d="M360 60h220v30c-12 10-24 10-36 0-12 10-24 10-36 0-12 10-24 10-36 0-12 10-24 10-36 0-12 10-24 10-36 0-12 10-28 10-40 0z" />
        <Wash color="white" opacity={0.7} pool={false} d="M396 60h36v30c-12 10-24 10-36 0zM468 60h36v30c-12 10-24 10-36 0zM540 60h36v30c-12 10-24 10-36 0z" />
        <Ink d="M360 60h220M370 90v146M570 90v146M360 180h220" width={1.4} strokeOpacity={0.55} />
        {/* Bunting across the sky. */}
        <Ink d="M0 30c100 30 200 30 300 0" width={1} strokeOpacity={0.5} />
        <Wash color="lemon" opacity={0.6} pool={false} d="M40 39l10 16 8-14zM100 48l8 16 10-14zM160 50l8 16 10-15zM220 46l8 15 10-14z" />
      </>
    ),
  },
  laboratory: {
    sky: "teal",
    skyOpacity: 0.18,
    floor: "grey",
    floorOpacity: 0.26,
    props: () => (
      <>
        {/* Shelves of flasks, a chart on the wall. */}
        <Ink d="M40 90h220M40 150h220" width={1.6} strokeOpacity={0.55} />
        <Wash color="green" opacity={0.5} d="M60 90l10-24v-14h10v14l10 24zM120 90v-34h14v34zM170 150l12-26v-16h10v16l12 26z" />
        <Wash color="violet" opacity={0.45} d="M210 90c0-14 8-22 16-22s16 8 16 22zM80 150v-30h14v30z" />
        <Wash color="white" opacity={0.6} d="M380 40h170v120H380z" />
        <Ink d="M380 40h170v120H380zM400 140l30-40 30 20 40-60 30 24" width={1.4} strokeOpacity={0.55} />
      </>
    ),
  },
  circus: {
    sky: "violet",
    skyOpacity: 0.2,
    floor: "ochre",
    floorOpacity: 0.32,
    props: () => (
      <>
        {/* The big top's striped canvas, rising to its pole. */}
        <Wash color="red" opacity={0.5} d="M300 6L40 150h520z" />
        <Wash color="white" opacity={0.7} pool={false} d="M300 6L110 150h60zM300 6l20 144h60zM300 6l170 144h60z" />
        <Ink d="M300 6L40 150h520zM300 6v-6M300 0l16 6-16 6" width={1.4} strokeOpacity={0.6} />
        <Wash color="lemon" opacity={0.55} pool={false} d="M300 -2l14 5-14 5z" />
        {/* The ring's edge. */}
        <Ink d="M60 236c60-22 420-22 480 0" width={2} strokeOpacity={0.5} />
      </>
    ),
  },
};

/** A world's place, drawn behind the story picture. */
export function Backdrop({ world }: { world: WorldId }) {
  const place = PLACES[world];
  return (
    <g aria-hidden="true">
      <Wash color={place.sky} opacity={place.skyOpacity} pool={false} shift={0} d={`M0 ${SKY_TOP}h${BACKDROP_W}v${FLOOR_Y - SKY_TOP}H0z`} />
      {place.props()}
      <Wash color={place.floor} opacity={place.floorOpacity} pool={false} shift={0} d={`M0 ${FLOOR_Y}c120-4 240 3 360-1 90-3 170 0 240 2v${BACKDROP_H - FLOOR_Y + 2}H0z`} />
      <Ink d={`M0 ${FLOOR_Y}c120-4 240 3 360-1 90-3 170 0 240 2`} width={1.2} strokeOpacity={0.35} />
    </g>
  );
}
