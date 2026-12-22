import type { ReactNode } from "react";
import { Dot, Ground, Ink, Shine, Wash, PIGMENT, type Pigment } from "../ink";
import type { ObjectArtMap } from "./types";

/*
 * The 1981 objects (the eight a story could name and the four a story fell
 * back on) and the first six worlds' things: the bakery, the building site,
 * the farm, the space station, the school and the hospital. Same hand as
 * core.tsx: wash first, ink over it, highlights last, each standing on y = 94.
 */

/*
 * Turns a group about its own point. The sprite styles give every <g> a
 * transform-origin at the object's foot, which would also move a rotate()
 * written in the transform attribute, so the origin is reset here.
 */
function Tilt({ deg, cx, cy, children }: { deg: number; cx: number; cy: number; children: ReactNode }) {
  return (
    <g transform={`rotate(${deg} ${cx} ${cy})`} style={{ transformOrigin: "0 0" }}>
      {children}
    </g>
  );
}

/** Grows a drawing about a point, for a shape first drawn too small for its box; same origin reset as Tilt. */
function Grow({ by, cx, cy, children }: { by: number; cx: number; cy: number; children: ReactNode }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${by}) translate(${-cx} ${-cy})`} style={{ transformOrigin: "0 0" }}>
      {children}
    </g>
  );
}

/** A round band with an ink edge on both sides: a ribbon, a rubber tube, a twist of dough. */
function Tube({ d, color, width, linecap = "round" }: { d: string; color: Pigment; width: number; linecap?: "round" | "butt" }) {
  return (
    <>
      <path d={d} fill="none" stroke={PIGMENT.ink} strokeWidth={width + 2.8} strokeLinecap={linecap} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={PIGMENT[color]} strokeWidth={width} strokeLinecap={linecap} strokeLinejoin="round" />
    </>
  );
}

const round1 = (n: number) => Math.round(n * 10) / 10;

const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180;
  return [round1(cx + r * Math.cos(a)), round1(cy + r * Math.sin(a))] as const;
};

/** The spines of the sea urchin: a fan over the top half, alternately long and short, as real ones grow. */
const URCHIN_SPINES = Array.from({ length: 23 }, (_, i) => {
  const deg = 172 + i * 9.0;
  const [x1, y1] = polar(50, 72, 19, deg);
  const [x2, y2] = polar(50, 72, i % 2 === 0 ? 39 : 31, deg + (i % 3) - 1);
  return `M${x1} ${y1}L${x2} ${y2}`;
}).join("");

/** A five-armed star with soft tips: the outline of a star fruit cut across. */
function starFruitOutline(cx: number, cy: number, outer: number, inner: number) {
  const tips = Array.from({ length: 5 }, (_, i) => polar(cx, cy, outer, -90 + i * 72));
  const valleys = Array.from({ length: 5 }, (_, i) => polar(cx, cy, inner, -90 + 36 + i * 72));
  const toward = (from: readonly number[], to: readonly number[], t: number) => `${round1(from[0] + (to[0] - from[0]) * t)} ${round1(from[1] + (to[1] - from[1]) * t)}`;
  let d = `M${toward(valleys[4], tips[0], 0.25)}`;
  tips.forEach((tip, i) => {
    const before = valleys[(i + 4) % 5];
    const after = valleys[i];
    d += `L${toward(before, tip, 0.78)}Q${tip[0]} ${tip[1]} ${toward(after, tip, 0.78)}`;
    const next = tips[(i + 1) % 5];
    d += `L${toward(tip, after, 0.75)}Q${after[0]} ${after[1]} ${toward(next, after, 0.75)}`;
  });
  return `${d}Z`;
}

const STAR_FRUIT_FACE = starFruitOutline(50, 56, 38, 21);
const STAR_FRUIT_ARMS = Array.from({ length: 5 }, (_, i) => {
  const [x, y] = polar(50, 56, 27, -90 + i * 72);
  return `M50 56L${x} ${y}`;
}).join("");
const STAR_FRUIT_SEEDS = Array.from({ length: 5 }, (_, i) => polar(50, 56, 15, -90 + i * 72));

const SPRINKLES: { d: string; color: Pigment }[] = [
  { d: "M30 56l4-1.5", color: "lemon" },
  { d: "M44 52l3 2", color: "sky" },
  { d: "M60 55l4-1", color: "green" },
  { d: "M70 58l2.5 2.5", color: "violet" },
  { d: "M38 44l3-1.5", color: "violet" },
  { d: "M54 42l3 1.5", color: "lemon" },
  { d: "M47 32l2.5-2", color: "sky" },
];

const DOUGHNUT_SPRINKLES: { d: string; color: Pigment }[] = [
  { d: "M24 56l4-2", color: "lemon" },
  { d: "M34 49l3 2", color: "sky" },
  { d: "M47 47l4 0", color: "green" },
  { d: "M63 49l3 2.5", color: "lemon" },
  { d: "M74 55l2-3.5", color: "violet" },
  { d: "M28 66l3.5 1", color: "violet" },
  { d: "M70 66l-3.5 1.5", color: "sky" },
  { d: "M44 72l4-1", color: "lemon" },
  { d: "M57 71l3 2", color: "green" },
  { d: "M78 62l3 1", color: "green" },
];

export const SET_A: ObjectArtMap = {
  /* ---------- The eight things a 1981 story could name ---------- */

  peanut: () => (
    <>
      <Ground rx={34} />
      {/* Two lobes pinched at the waist, lying a little uphill so it reads as a shell, not a bean. */}
      <Wash color="ochre" d="M48 55C42 50 28 50 19 57C10 64 10 80 20 86C28 91 40 90 47 84C52 79 56 77 62 76C74 77 86 72 88 61C90 50 82 41 70 40C60 39 54 45 52 50C51 53 50 54 48 55Z" />
      <Wash color="sienna" opacity={0.4} pool={false} d="M14 76C18 86 34 90 46 82C52 77 58 75 66 75C76 75 84 70 87 64C80 72 70 70 62 72C54 74 50 78 44 82C34 87 22 85 14 76Z" />
      <Ink d="M48 55C42 50 28 50 19 57C10 64 10 80 20 86C28 91 40 90 47 84C52 79 56 77 62 76C74 77 86 72 88 61C90 50 82 41 70 40C60 39 54 45 52 50C51 53 50 54 48 55" />
      {/* The netted shell: long ridges along each lobe, and the little pits between them. */}
      <Ink d="M17 66C24 61 34 60 44 62M15 75C24 71 36 71 46 73M20 83C28 81 36 81 43 82M58 47C66 44 76 45 84 50M56 57C66 54 78 55 88 59M60 67C68 65 78 65 85 67" width={1} strokeOpacity={0.55} />
      <Ink d="M26 60l1 4M34 59l-.5 4M29 69l.5 4M38 68l-.5 4M23 77l1 4M32 77l.5 4M64 47l.5 4M73 47l-.5 4M66 57l.5 4M76 57l-.5 4M70 66l.5 4" width={1} strokeOpacity={0.45} />
      {/* The tip where the shell grew from its stalk, a tiny curl. */}
      <Ink d="M88 60c3-1 6-3 6-7" width={1.4} />
      <Shine d="M66 44c5-1 10 0 13 2" />
      <Shine d="M22 60c3-2 7-3 10-3" opacity={0.55} />
    </>
  ),

  "wing-nut": () => (
    <>
      <Ground rx={28} />
      {/* Two flat wings flaring up from the hub, made for turning by thumb and finger. */}
      <Wash color="grey" d="M39 84C28 82 18 70 14 52C12 42 18 36 25 40C31 46 35 60 39 76Z" />
      <Wash color="grey" d="M61 84C72 82 82 70 86 52C88 42 82 36 75 40C69 46 65 60 61 76Z" />
      <Wash color="sky" opacity={0.4} pool={false} d="M20 46C22 58 28 70 37 78C33 66 30 54 25 44Z" />
      <Wash color="sky" opacity={0.4} pool={false} d="M80 46C78 58 72 70 63 78C67 66 70 54 75 44Z" />
      <Ink d="M39 84C28 82 18 70 14 52C12 42 18 36 25 40C31 46 35 60 39 76M61 84C72 82 82 70 86 52C88 42 82 36 75 40C69 46 65 60 61 76" />
      {/* The thickness of each wing, seen along its top edge. */}
      <Ink d="M25 40c-3 1-4 3-4 5M75 40c3 1 4 3 4 5" width={1.2} />
      {/* The hub: a short drum with a threaded hole down its middle. */}
      <Wash color="stone" d="M38 74V87C38 92 62 92 62 87V74Z" />
      <Wash color="grey" opacity={0.5} pool={false} d="M52 75V90C57 89.5 61 88.5 61 87V75Z" />
      <Wash color="stone" d="M38 74C38 69 62 69 62 74C62 79 38 79 38 74Z" />
      <Ink d="M38 74V87C38 92 62 92 62 87V74M38 74C38 69 62 69 62 74C62 79 38 79 38 74Z" />
      <Wash color="ink" opacity={0.75} pool={false} shift={0} d="M44 74C44 71.5 56 71.5 56 74C56 76.5 44 76.5 44 74Z" />
      <Ink d="M45.5 73.4c3 1.4 6 1.4 9 0" width={0.9} strokeOpacity={0.7} />
      <Ink d="M41 80l2 3M45 81l2 3M49 81.5l2 3M53 81l2 3M57 80l2 3" width={0.9} strokeOpacity={0.5} />
      <Shine d="M18 48c1 6 4 13 8 18" />
      <Shine d="M82 48c-1 4-2 7-4 10" opacity={0.5} />
      <Shine d="M41 82c0 2 1 4 2 5" opacity={0.6} />
    </>
  ),

  "ballet-slipper": () => (
    <>
      <Ground rx={40} />
      {/* The shoe itself, low and soft, toe to the right. */}
      <Wash color="rose" d="M12 82C12 74 20 70 30 70L56 72C70 72 82 70 90 76C96 80 94 90 86 92H22C14 92 12 88 12 82Z" />
      <Wash color="white" opacity={0.45} pool={false} d="M30 74C44 76 62 76 78 73C84 74 88 76 90 79C76 79 50 80 28 78Z" />
      <Ink d="M12 82C12 74 20 70 30 70L56 72C70 72 82 70 90 76C96 80 94 90 86 92H22C14 92 12 88 12 82Z" />
      {/* The opening, with its pale lining and the drawstring tied in a little bow. */}
      <Wash color="skin1" opacity={0.9} shift={0.6} d="M24 72C32 66 50 66 60 72C50 76 34 76 24 72Z" />
      <Ink d="M24 72C32 66 50 66 60 72C50 76 34 76 24 72Z" width={1.4} />
      <Ink d="M58 72c-3-4-8-4-7-1 1 2 5 1 7 1zM58 72c2-4 7-5 7-2 0 2-4 2-7 2zM58 72c-1 3-2 5-4 6M58 72c1 3 3 5 5 6" width={1.1} />
      {/* The satin ribbons, just untied, spilling out of the heel onto the floor. */}
      <Tube color="rose" width={3.2} d="M28 71C20 62 10 62 8 70C6 77 11 82 17 80" />
      <Tube color="rose" width={3.2} d="M32 73C26 80 18 88 8 91" />
      {/* The gathers where the satin bunches round the toe, and the thin suede sole. */}
      <Ink d="M80 74c-2 4-2 9 0 14M85 76c-1.5 3-1.5 8 0 12M75 73c-1.5 4-1.5 10 0 15" width={1} strokeOpacity={0.5} />
      <Wash color="sienna" opacity={0.7} pool={false} shift={0} d="M18 90C24 92 70 92 86 91.5C82 93 30 93.5 18 90Z" />
      <Shine d="M66 78c6 0 12 0 16 2" />
      <Shine d="M18 78c1-3 4-5 7-5" opacity={0.5} />
    </>
  ),

  "sharp-pencil": () => (
    <>
      <Ground rx={34} x={48} />
      <g transform="translate(4 6)">
        <Tilt deg={-28} cx={50} cy={66}>
          {/* The rubber, the crimped ferrule, then six painted sides. */}
          <Wash color="rose" d="M9 54C6 54 5 56 5 60C5 64 6 66 9 66H15V54Z" />
          <Ink d="M15 54H9C6 54 5 56 5 60C5 64 6 66 9 66H15" />
          <Wash color="stone" d="M15 53.5H22V66.5H15Z" />
          <Ink d="M15 53.5H22V66.5H15ZM17.4 54v12M19.7 54v12" width={1.2} />
          <Wash color="lemon" d="M22 54H70V66H22Z" />
          <Wash color="ochre" opacity={0.5} pool={false} shift={0} d="M22 61.8H70V66H22Z" />
          <Ink d="M22 54H70M22 66H70M22 58H70M22 62H70" width={1} />
          <Ink d="M22 54H70M22 66H70" />
          {/* The shaved wood, its scalloped edge where the blade met the paint, and a long fine point. */}
          <Wash color="skin1" d="M70 54L81 57.3C81.5 59 81.5 61 81 62.7L70 66C71.5 64 70.5 62 72 60C70.5 58 71.5 56 70 54Z" />
          <Ink d="M70 54C71.5 56 70.5 58 72 60C70.5 62 71.5 64 70 66M70 54L81 57.3M70 66L81 62.7" />
          <Wash color="grey" opacity={0.95} shift={0.3} d="M81 57.3L89.5 60L81 62.7C81.6 61 81.6 59 81 57.3Z" />
          <Ink d="M81 57.3L89.5 60L81 62.7" width={1.4} />
          <Ink d="M74 57.5c1 1.5 1 3.5 0 5" width={0.9} strokeOpacity={0.5} />
          <Shine d="M26 55.8H66" opacity={0.85} />
          {/* A glint off the point, because this pencil was sharpened just now. */}
          <Ink d="M93 56l3-3M94 60h4.5M93 64l3 3" width={1.2} strokeOpacity={0.7} />
        </Tilt>
      </g>
    </>
  ),

  "red-flower": () => (
    <>
      <Ground rx={20} />
      {/* A tuft of grass the stem grows out of. */}
      <Wash color="sap" opacity={0.7} pool={false} d="M34 93C36 86 40 84 42 86C43 80 47 78 49 84C51 78 56 79 56 85C59 82 64 84 66 93Z" />
      <Ink d="M36 93c1-4 3-7 6-7M44 93c0-6 2-11 5-13M56 93c0-4 2-8 6-9M50 93c1-5 3-8 6-8" width={1.2} />
      {/* A gently bowing stem with two leaves, one on each side. */}
      <Ink d="M50 40C48 56 53 72 50 92" width={2.8} stroke={PIGMENT.green} />
      <Ink d="M50 40C48 56 53 72 50 92" width={1} />
      <Wash color="green" d="M50 72C42 62 28 62 22 68C30 76 42 77 50 72Z" />
      <Ink d="M50 72C42 62 28 62 22 68C30 76 42 77 50 72ZM48 71C40 68 32 67 26 68" width={1.4} />
      <Wash color="green" d="M51 60C58 50 72 48 78 52C72 61 60 64 51 60Z" />
      <Ink d="M51 60C58 50 72 48 78 52C72 61 60 64 51 60ZM53 59C60 56 68 54 74 53" width={1.4} />
      {/* Five round petals, each painted on its own, so they overlap darker where they meet. */}
      <g transform="translate(51 33)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <Tilt key={deg} deg={deg + 8} cx={0} cy={0}>
            <Wash color="red" d="M0 1C-12-6-14-20-5-24C-2-25.5 2-25.5 5-24C14-20 12-6 0 1Z" />
            <Ink d="M0 1C-12-6-14-20-5-24C-2-25.5 2-25.5 5-24C14-20 12-6 0 1" width={1.5} />
            <Ink d="M0-5V-15M-3-7l-2-7M3-7l2-7" width={0.8} strokeOpacity={0.4} />
          </Tilt>
        ))}
        <Wash color="rose" opacity={0.45} pool={false} shift={0} d="M-9 0C-9-6-4-9 0-9C5-9 9-5 9 0C9 5 5 9 0 9C-5 9-9 5-9 0Z" />
        <Wash color="lemon" d="M-5 0C-5-3-3-5.5 0-5.5C3-5.5 5.5-3 5.5 0C5.5 3 3 5.5 0 5.5C-3 5.5-5 3-5 0Z" />
        <Ink d="M-5 0C-5-3-3-5.5 0-5.5C3-5.5 5.5-3 5.5 0C5.5 3 3 5.5 0 5.5C-3 5.5-5 3-5 0Z" width={1.3} />
        <Dot x={-1.5} y={-1.5} r={0.9} color="sienna" />
        <Dot x={2} y={-0.5} r={0.9} color="sienna" />
        <Dot x={0} y={2.2} r={0.9} color="sienna" />
        <Shine d="M-12-16c2-3 5-5 8-5" opacity={0.6} />
      </g>
    </>
  ),

  "sea-urchin": () => (
    <>
      <Ground rx={36} />
      {/* The spines first, so the round test sits in front of their roots. */}
      <path d={URCHIN_SPINES} stroke={PIGMENT.violet} strokeWidth={3.4} strokeLinecap="round" fill="none" />
      <Ink d={URCHIN_SPINES} width={1.1} />
      {/* The test: a low dome, flat where it rests on the sea floor. */}
      <Wash color="violet" d="M28 90C24 84 26 64 34 58C42 51 58 51 66 58C74 64 76 84 72 90Z" />
      <Wash color="rose" opacity={0.45} pool={false} d="M36 62C44 56 58 56 64 62C58 60 44 60 36 66Z" />
      <Ink d="M28 90C24 84 26 64 34 58C42 51 58 51 66 58C74 64 76 84 72 90Z" />
      {/* Rows of little bumps the spines grow from, running pole to rim like a melon's. */}
      <Ink d="M50 55V89M40 57C36 66 35 80 37 89M60 57C64 66 65 80 63 89M32 63C29 72 29 82 31 89M68 63C71 72 71 82 69 89" width={0.9} strokeOpacity={0.4} />
      <Dot x={45} y={62} r={1.1} color="white" />
      <Dot x={55} y={62} r={1.1} color="white" />
      <Dot x={44} y={72} r={1.1} color="white" />
      <Dot x={56} y={72} r={1.1} color="white" />
      <Dot x={36} y={74} r={1} color="white" />
      <Dot x={64} y={74} r={1} color="white" />
      <Dot x={44} y={82} r={1} color="white" />
      <Dot x={56} y={82} r={1} color="white" />
      <Shine d="M38 62c3-3 7-4 10-4" />
      {/* A small pebble beside it, for scale and a bit of sea floor. */}
      <Wash color="stone" d="M76 93C76 89 80 87 84 88C88 88 90 91 89 93Z" />
      <Ink d="M76 93C76 89 80 87 84 88C88 88 90 91 89 93" width={1.3} />
    </>
  ),

  "door-knob": () => (
    <>
      <Ground rx={34} x={54} />
      {/* The rose plate fixed to the door, seen edge-on and a little turned, with its keyhole below. */}
      <Wash color="ochre" d="M34 30C40 30 44 44 44 60C44 76 40 90 34 90C28 90 24 76 24 60C24 44 28 30 34 30Z" />
      <Wash color="sienna" opacity={0.35} pool={false} d="M26 70C27 80 30 88 34 88C31 84 29 78 28 70Z" />
      <Ink d="M34 30C40 30 44 44 44 60C44 76 40 90 34 90C28 90 24 76 24 60C24 44 28 30 34 30Z" />
      <Ink d="M34 34C38 36 40 46 40 60C40 74 38 84 34 86" width={1} strokeOpacity={0.5} />
      <Wash color="ink" opacity={0.8} pool={false} shift={0} d="M31.5 76C31.5 74.5 32.5 73.5 33.5 73.5C34.5 73.5 35.5 74.5 35.5 76C35.5 77 35 77.5 34.5 78L35.3 82H31.7L32.5 78C32 77.5 31.5 77 31.5 76Z" />
      <Dot x={33} y={39} r={1.3} />
      {/* The neck, flaring as it leaves the plate. */}
      <Wash color="ochre" d="M40 52C44 54 48 55 50 55V65C48 65 44 66 40 68Z" />
      <Ink d="M40 52C44 54 48 55 50 55M40 68C44 66 48 65 50 65" />
      {/* The knob, a big polished ball: brass in the wash, the window's light in the shine. */}
      <Wash color="ochre" d="M66 39C78 39 87 48 87 60C87 72 78 81 66 81C54 81 46 72 46 60C46 48 54 39 66 39Z" />
      <Wash color="lemon" opacity={0.6} pool={false} d="M54 46C60 40 72 40 78 46C72 44 62 45 56 52Z" />
      <Wash color="sienna" opacity={0.4} pool={false} d="M50 68C54 78 66 82 76 78C82 74 85 68 86 63C82 72 74 77 64 77C58 77 53 74 50 68Z" />
      <Ink d="M66 39C78 39 87 48 87 60C87 72 78 81 66 81C54 81 46 72 46 60C46 48 54 39 66 39Z" />
      <Shine d="M54 50c3-4 7-6 11-6" />
      <Shine d="M75 47c1 0 2 1 2.5 2" opacity={0.9} />
      <Ink d="M48 61c-1-4 0-8 2-11" width={0.9} strokeOpacity={0.5} />
    </>
  ),

  "doll-shoe": () => (
    <>
      <Ground rx={38} />
      {/* A tiny patent Mary Jane: rounded toe to the right, a heel block, the strap across the instep. */}
      <Wash color="red" d="M14 84C12 74 16 62 26 58C32 56 36 60 40 64C48 70 60 66 72 66C86 66 94 76 92 86C91 90 88 91 84 91H22C17 91 14 89 14 84Z" />
      <Wash color="rose" opacity={0.5} pool={false} d="M70 70C80 70 88 74 90 80C84 76 76 74 70 74Z" />
      <Ink d="M14 84C12 74 16 62 26 58C32 56 36 60 40 64C48 70 60 66 72 66C86 66 94 76 92 86C91 90 88 91 84 91H22C17 91 14 89 14 84Z" />
      {/* The opening, its lining showing, and a row of stitching round the toe. */}
      <Wash color="skin1" shift={0.5} d="M27 60C32 59 36 62 40 66C46 71 56 71 64 68C56 74 44 76 34 72C28 70 26 64 27 60Z" />
      <Ink d="M27 60C32 59 36 62 40 66C46 71 56 71 64 68C56 74 44 76 34 72C28 70 26 64 27 60Z" width={1.3} />
      <Ink d="M68 72c8-1 16 2 20 7M66 76c10-1 18 2 22 8" width={0.9} strokeOpacity={0.45} strokeDasharray="1.6 2" />
      {/* The strap, buckled with a pearl button on the near side. */}
      <Tube color="red" width={3.6} d="M38 67C42 60 52 59 57 67" />
      <circle cx={39} cy={66} r={2.4} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.1} />
      {/* The sole and the little stacked heel. */}
      <Wash color="brown" pool={false} shift={0} d="M16 88C30 90 70 90 90 87.5C89 90.5 87 91.5 84 91.5H22C19 91.5 17 90 16 88Z" />
      <Wash color="brown" shift={0.4} d="M16 86H30V93H18C17 93 16 92 16 91Z" />
      <Ink d="M16 86H30V93H18C17 93 16 92 16 91ZM30 91H86" width={1.3} />
      <Shine d="M76 72c5 0 9 2 11 5" />
      <Shine d="M20 70c0-3 2-6 4-8" opacity={0.55} />
    </>
  ),

  /* ---------- The four a 1981 story fell back on ---------- */

  bookend: () => (
    <>
      <Ground rx={36} />
      {/* The foot plate the books stand on, which keeps the whole thing from tipping. */}
      <Wash color="stone" d="M18 88H82V93H18Z" />
      <Ink d="M18 88H82V93H18Z" width={1.4} />
      {/* A leaning book, tired of standing up straight, and an upright one against the end. */}
      <Tilt deg={14} cx={24} cy={88}>
        <Wash color="rose" d="M24 44H37V88H24Z" />
        <Ink d="M24 44H37V88H24ZM24 51H37M24 81H37" width={1.5} />
        <Ink d="M28 62h5M28 66h5" width={1} strokeOpacity={0.6} />
      </Tilt>
      <Wash color="blue" d="M46 34H62V88H46Z" />
      <Ink d="M46 34H62V88H46ZM46 41H62M46 80H62" width={1.5} />
      <Wash color="lemon" opacity={0.8} pool={false} shift={0} d="M49 52H59V62H49Z" />
      <Ink d="M49 52H59V62H49Z" width={1} />
      {/* The end itself: a wooden slab with an arched top and a heart cut through it. */}
      <Wash color="sienna" d="M62 92V34C62 24 66 18 72 18C78 18 82 24 82 34V92Z" />
      <Wash color="ochre" opacity={0.45} pool={false} d="M66 88V34C66 27 68 22 72 21C69 25 69 30 69 34V88Z" />
      <Ink d="M62 92V34C62 24 66 18 72 18C78 18 82 24 82 34V92" />
      <Wash color="paper" opacity={0.95} pool={false} shift={0} d="M72 46C70 42 65 43 66 47C67 50 70 52 72 55C74 52 77 50 78 47C79 43 74 42 72 46Z" />
      <Ink d="M72 46C70 42 65 43 66 47C67 50 70 52 72 55C74 52 77 50 78 47C79 43 74 42 72 46Z" width={1.3} />
      {/* Grain, a knot, and the wear where fingers move it along the shelf. */}
      <Ink d="M66 62c1 6 0 14 1 22M77 60c-1 8 1 14 0 24M75 30c1 4 1 7 0 10" width={0.9} strokeOpacity={0.45} />
      <Ink d="M72 70c-2 0-3 1.5-3 3s1.5 2.5 3 2.5 3-1 3-2.5-1-3-3-3z" width={0.9} strokeOpacity={0.55} />
      <Shine d="M65 34c0-6 2-10 5-12" />
    </>
  ),

  "wood-stove": () => (
    <>
      <Ground rx={34} />
      {/* The stovepipe, with its damper handle, and a curl of smoke going up. */}
      <Ink d="M52 8c-4-3-2-7 2-7M48 14c-3-2-2-5 1-6" width={1.2} strokeOpacity={0.5} className="wb-sway-slow" />
      <Wash color="grey" d="M44 16H56V38H44Z" />
      <Ink d="M44 16H56V38M44 16V38M43 16h14" />
      <Ink d="M42 26H58M58 26h3" width={1.4} />
      {/* A square-shouldered iron stove on curved legs, a rim round its top. */}
      <Wash color="grey" d="M18 36H82C84 36 85 38 84 40L82 42H18L16 40C15 38 16 36 18 36Z" />
      <Ink d="M18 36H82C84 36 85 38 84 40L82 42H18L16 40C15 38 16 36 18 36Z" />
      <Wash color="grey" d="M22 42H78V80C78 82 77 83 75 83H25C23 83 22 82 22 80Z" />
      <Wash color="stone" opacity={0.4} pool={false} d="M25 44H34V80H25Z" />
      <Ink d="M22 42V80C22 82 23 83 25 83H75C77 83 78 82 78 80V42" />
      <Ink d="M24 76H76" width={1} strokeOpacity={0.5} />
      <Wash color="grey" d="M26 83C24 87 22 90 18 92H24C27 90 30 87 31 83ZM74 83C76 87 78 90 82 92H76C73 90 70 87 69 83Z" />
      <Ink d="M26 83C24 87 22 90 18 92H24C27 90 30 87 31 83M74 83C76 87 78 90 82 92H76C73 90 70 87 69 83" width={1.4} />
      {/* The door, its window lit by the fire inside. */}
      <Wash color="stone" d="M32 50H68V72H32Z" />
      <Wash color="orange" shift={0.4} d="M36 54H64V69H36Z" />
      <Wash color="lemon" opacity={0.9} pool={false} shift={0} d="M40 69C38 64 42 61 44 58C45 62 47 62 48 60C49 56 51 55 53 56C52 60 56 62 58 60C60 63 62 66 60 69Z" />
      <Ink d="M32 50H68V72H32ZM36 54H64V69H36Z" width={1.4} />
      <Ink d="M42 66c2-2 4-1 6 1 2-2 5-2 7 0" width={1} strokeOpacity={0.6} />
      <Ink d="M64 61h6" width={2.4} />
      {/* Rivets, and the warm glow the fire throws on the floor. */}
      <Dot x={26} y={46} r={1.1} />
      <Dot x={74} y={46} r={1.1} />
      <Dot x={26} y={78} r={1.1} />
      <Dot x={74} y={78} r={1.1} />
      <ellipse cx={50} cy={90} rx={14} ry={2.2} fill={PIGMENT.orange} fillOpacity={0.3} />
      <Shine d="M47 18v16" opacity={0.5} />
      <Shine d="M27 46v12" opacity={0.45} />
    </>
  ),

  "rocking-chair": () => (
    <>
      <Ground rx={40} />
      {/* The rockers, long and curved, with a little scroll at the back so the chair can't tip over. */}
      <Wash color="sienna" d="M8 78C28 92 68 92 92 82L93 86C68 97 28 97 8 82Z" />
      <Ink d="M8 78C28 92 68 92 92 82L93 86C68 97 28 97 8 82C5 80 5 76 8 76C10 76 10 78 8 78" />
      {/* A ladder back, leaning a little, three rails across. */}
      <Wash color="brown" d="M22 87L12 14C12 11 15 10 16 12L28 88Z" />
      <Wash color="brown" d="M34 87L24 14C24 11 27 10 28 12L40 88Z" />
      <Ink d="M22 87L12 14C12 11 15 10 16 12L28 88M34 87L24 14C24 11 27 10 28 12L40 88" />
      <Wash color="sienna" d="M15 22H27V26H15.6ZM16.8 34H28.6V38H17.4ZM18.4 46H30.4V50H19Z" />
      <Ink d="M15 22H27M15.6 26H27.6M16.8 34H28.6M17.4 38H29.2M18.4 46H30.4M19 50H31" width={1.2} />
      {/* The seat with a soft cushion, the arm, and the front leg. */}
      <Wash color="brown" d="M70 62L74 88H68L64 62Z" />
      <Ink d="M70 62L74 88M64 62L68 88" />
      <Wash color="brown" d="M24 58L74 56L75 62L25 64Z" />
      <Ink d="M24 58L74 56L75 62L25 64Z" />
      <Wash color="rose" d="M28 57C30 50 66 48 72 54C72 56 70 57 68 57L30 58C29 58 28 58 28 57Z" />
      <Ink d="M28 57C30 50 66 48 72 54C72 56 70 57 68 57L30 58" width={1.4} />
      <Ink d="M48 51l1 5" width={1} strokeOpacity={0.5} />
      <Wash color="brown" d="M28 40C40 38 62 38 74 40C76 41 76 43 74 44C62 43 40 43 29 44Z" />
      <Ink d="M28 40C40 38 62 38 74 40C76 41 76 43 74 44C62 43 40 43 29 44" />
      <Ink d="M68 44L67 56M58 44V56" width={2.2} />
      <Ink d="M68 44L67 56M58 44V56" width={1} stroke={PIGMENT.sienna} />
      <Shine d="M30 40.5C42 39.5 58 39.5 70 40.5" opacity={0.55} />
      <Shine d="M15 20L13 15" opacity={0.6} />
    </>
  ),

  tractor: () => (
    <>
      <Ground rx={42} />
      {/* The exhaust stack, puffing. */}
      <Wash color="grey" d="M70 58V36H74V58Z" />
      <Ink d="M70 58V36H74V58M69 36h6" width={1.4} />
      <g className="wb-sway-slow">
        <Wash color="stone" opacity={0.55} pool={false} d="M70 30C66 30 66 24 70 24C70 20 76 20 77 23C81 22 83 27 80 29C80 32 74 32 72 30C71 31 70 31 70 30Z" />
        <Ink d="M70 30C66 30 66 24 70 24C70 20 76 20 77 23C81 22 83 27 80 29C80 32 74 32 72 30" width={1.1} />
      </g>
      {/* The cab: a roof on posts, a big window, the seat inside. */}
      <Wash color="red" d="M14 16H60V21H14Z" />
      <Ink d="M14 16H60V21H14Z" width={1.5} />
      <Wash color="sky" opacity={0.55} d="M24 21H54V50H24Z" />
      <Ink d="M24 21V52M54 21V58M28 21V52" width={1.6} />
      <Shine d="M36 26l8 8M44 26l4 4" opacity={0.7} />
      {/* The body: a long hood with a grille at the front. */}
      <Wash color="red" d="M20 52H54V58H86C90 58 92 61 92 65V76H20Z" />
      <Wash color="rose" opacity={0.4} pool={false} d="M56 60H86C88 60 89 61 89 63H56Z" />
      <Ink d="M20 52H54V58H86C90 58 92 61 92 65V76H20Z" />
      <Ink d="M86 62v12M89 63v11M54 58v18" width={1.1} />
      <Wash color="lemon" pool={false} shift={0} d="M84 66C84 64 87 64 87 66C87 68 84 68 84 66Z" />
      {/* The mudguard over the big back wheel. */}
      <Wash color="red" d="M6 72C6 44 54 44 54 72H49C49 52 11 52 11 72Z" />
      <Ink d="M6 72C6 44 54 44 54 72H49C49 52 11 52 11 72Z" />
      {/* A big back wheel and a small front one, tyres treaded, hubs painted yellow. */}
      <Wash color="ink" opacity={0.78} pool={false} shift={0} d="M30 50C42 50 51 59 51 71C51 83 42 92 30 92C18 92 9 83 9 71C9 59 18 50 30 50Z" />
      <Ink d="M30 50C42 50 51 59 51 71C51 83 42 92 30 92C18 92 9 83 9 71C9 59 18 50 30 50Z" />
      <Wash color="lemon" d="M30 60C36 60 41 65 41 71C41 77 36 82 30 82C24 82 19 77 19 71C19 65 24 60 30 60Z" />
      <Ink d="M30 60C36 60 41 65 41 71C41 77 36 82 30 82C24 82 19 77 19 71C19 65 24 60 30 60Z" width={1.4} />
      <Ink d="M30 64V78M23 71H37M25 66l10 10M35 66L25 76" width={1} strokeOpacity={0.5} />
      <Dot x={30} y={71} r={2.4} color="ochre" />
      <Wash color="ink" opacity={0.78} pool={false} shift={0} d="M78 70C84 70 89 75 89 81C89 87 84 92 78 92C72 92 67 87 67 81C67 75 72 70 78 70Z" />
      <Ink d="M78 70C84 70 89 75 89 81C89 87 84 92 78 92C72 92 67 87 67 81C67 75 72 70 78 70Z" />
      <Wash color="lemon" d="M78 76C81 76 83 78 83 81C83 84 81 86 78 86C75 86 73 84 73 81C73 78 75 76 78 76Z" />
      <Ink d="M78 76C81 76 83 78 83 81C83 84 81 86 78 86C75 86 73 84 73 81C73 78 75 76 78 76Z" width={1.2} />
      <Shine d="M14 62c2-5 6-8 10-9" opacity={0.4} />
      <Shine d="M24 50c4 0 8 0 12 0" opacity={0.6} />
    </>
  ),

  /* ---------- The bakery ---------- */

  loaf: () => (
    <>
      <Ground rx={40} />
      {/* A tin loaf seen from the end: a domed crust and the pale cut face. */}
      <Wash color="ochre" d="M12 88C10 76 12 60 20 52C30 42 64 40 78 46C88 52 92 70 90 88C90 91 88 92 85 92H16C13 92 12 90 12 88Z" />
      <Wash color="sienna" opacity={0.55} pool={false} d="M18 56C26 46 50 42 66 44C54 46 36 50 26 58C20 64 18 76 18 88H14C12 76 14 62 18 56Z" />
      <Ink d="M12 88C10 76 12 60 20 52C30 42 64 40 78 46C88 52 92 70 90 88C90 91 88 92 85 92H16C13 92 12 90 12 88Z" />
      <Wash color="skin1" shift={0.5} d="M70 90C68 76 70 58 78 50C86 54 90 70 88 88C88 90 87 90 86 90Z" />
      <Ink d="M70 90C68 76 70 58 78 50C86 54 90 70 88 88" width={1.4} />
      {/* The baker's slashes, opened up pale in the oven. */}
      <Wash color="lemon" pool={false} shift={0} d="M20 62C24 54 32 48 40 47C38 52 30 58 22 64ZM34 56C38 48 48 44 56 44C54 49 44 54 36 58ZM50 51C54 45 62 43 70 44C68 48 60 51 52 53Z" />
      <Ink d="M20 62C24 54 32 48 40 47C38 52 30 58 22 64M34 56C38 48 48 44 56 44C54 49 44 54 36 58M50 51C54 45 62 43 70 44C68 48 60 51 52 53" width={1.3} />
      {/* Holes in the crumb, and a dusting of flour. */}
      <Ink d="M76 62c1 1 2 1 2 0M80 72c1 1 2 1 2-.5M75 80c1 1 2 1 2 0M82 82c1 .8 2 .8 2-.4M79 56c.8.8 1.6.8 1.6 0" width={1} strokeOpacity={0.55} />
      <Dot x={30} y={62} r={0.8} color="white" />
      <Dot x={44} y={58} r={0.8} color="white" />
      <Dot x={58} y={56} r={0.8} color="white" />
      <Dot x={36} y={70} r={0.7} color="white" />
      <Shine d="M30 50c8-4 18-6 26-6" opacity={0.6} />
    </>
  ),

  cupcake: () => (
    <>
      <Ground rx={24} />
      {/* The pleated paper case. */}
      <Wash color="sky" d="M24 62H76L69 91C69 92 68 93 66 93H34C32 93 31 92 31 91Z" />
      <Ink d="M24 62H76L69 91C69 92 68 93 66 93H34C32 93 31 92 31 91Z" />
      <Ink d="M31 64l4 28M38 64l2.5 28.5M45 64l1 29M52 64l-.5 29M59 64l-2 29M66 64l-3.5 28.5" width={1} strokeOpacity={0.55} />
      {/* Three rolls of frosting, the bottom one spilling over the case. */}
      <Wash color="rose" d="M18 62C14 54 22 48 30 50C36 46 64 46 70 50C78 48 86 54 82 62C72 68 28 68 18 62Z" />
      <Ink d="M18 62C14 54 22 48 30 50C36 46 64 46 70 50C78 48 86 54 82 62C72 68 28 68 18 62Z" />
      <Wash color="rose" d="M28 50C24 42 32 36 40 38C44 34 58 34 62 38C70 36 76 42 72 50C66 54 34 54 28 50Z" />
      <Ink d="M28 50C24 42 32 36 40 38C44 34 58 34 62 38C70 36 76 42 72 50C66 54 34 54 28 50Z" />
      <Wash color="rose" d="M38 38C36 30 44 26 50 27C56 26 64 30 62 38C58 41 42 41 38 38Z" />
      <Ink d="M38 38C36 30 44 26 50 27C56 26 64 30 62 38C58 41 42 41 38 38ZM50 27C50 22 53 19 57 20" />
      <Wash color="white" opacity={0.5} pool={false} d="M22 56C26 52 32 52 36 54C30 54 26 56 22 58ZM32 44C36 40 42 40 44 42C40 42 36 44 33 46Z" />
      {/* Sprinkles, and a cherry on top. */}
      {SPRINKLES.map((sprinkle) => (
        <path key={sprinkle.d} d={sprinkle.d} stroke={PIGMENT[sprinkle.color]} strokeWidth={2.2} strokeLinecap="round" />
      ))}
      <Ink d="M58 18C60 12 64 8 70 6" width={1.4} />
      <Wash color="red" d="M58 13C63 13 66 16 66 20C66 24 63 26 59 26C55 26 52 24 52 20C52 16 54 13 58 13Z" />
      <Ink d="M58 13C63 13 66 16 66 20C66 24 63 26 59 26C55 26 52 24 52 20C52 16 54 13 58 13Z" width={1.5} />
      <Shine d="M55 17c1-1 2-1.5 3-1.5" opacity={0.9} />
    </>
  ),

  croissant: () => (
    <>
      <Ground rx={38} />
      <Grow by={1.16} cx={50} cy={86}>
        {/* A crescent, plump in the middle, tapering to two curled-in horns. */}
        <Wash color="ochre" d="M10 82C8 70 16 58 28 52C36 40 64 40 72 52C84 58 92 70 90 82C86 86 80 84 76 78C70 72 62 72 56 74C52 76 48 76 44 74C38 72 30 72 24 78C20 84 14 86 10 82Z" />
        {/* The rolled layers: each band browned on its lower half, golden where it bulges. */}
        <Wash color="sienna" opacity={0.5} pool={false} d="M40 44C46 54 46 66 44 74C50 76 52 76 56 74C54 66 54 54 60 44C54 52 46 52 40 44Z" />
        <Wash color="sienna" opacity={0.45} pool={false} d="M28 52C34 60 34 70 30 74C26 74 24 76 22 78C24 70 22 60 18 62C20 58 24 54 28 52ZM72 52C66 60 66 70 70 74C74 74 76 76 78 78C76 70 78 60 82 62C80 58 76 54 72 52Z" />
        <Wash color="lemon" opacity={0.55} pool={false} d="M44 46C48 44 52 44 56 46C54 50 46 50 44 46ZM30 54C32 52 36 50 38 50C38 54 34 56 31 57ZM70 54C68 52 64 50 62 50C62 54 66 56 69 57Z" />
        <Ink d="M10 82C8 70 16 58 28 52C36 40 64 40 72 52C84 58 92 70 90 82C86 86 80 84 76 78C70 72 62 72 56 74C52 76 48 76 44 74C38 72 30 72 24 78C20 84 14 86 10 82Z" />
        <Ink d="M40 44C46 54 46 66 44 74M60 44C54 54 54 66 56 74M28 52C34 60 34 70 30 73M72 52C66 60 66 70 70 73M18 62C22 68 22 74 20 80M82 62C78 68 78 74 80 80" width={1.4} />
        {/* Flaky crumbs and a glaze that catches the light. */}
        <Ink d="M47 56c2 1 4 1 6 0M34 62c1 1 2 2 4 2M62 62c-1 1-2 2-4 2" width={0.9} strokeOpacity={0.45} />
        <Shine d="M44 47c4-2 8-2 12 0" />
        <Shine d="M24 60c2-2 4-4 6-5" opacity={0.6} />
        <Shine d="M70 56c2 1 4 3 5 5" opacity={0.6} />
      </Grow>
      <Dot x={30} y={90} r={0.9} color="ochre" />
      <Dot x={66} y={91} r={0.8} color="ochre" />
    </>
  ),

  pretzel: () => (
    <>
      <Ground rx={38} />
      {/* One rope of dough: a big loop below, two lobes above, the ends twisted once and pressed down. */}
      <Tube color="sienna" width={10} d="M30 76C38 66 44 62 50 56C58 48 70 40 72 30C74 20 86 18 90 30C94 44 92 70 78 82C68 90 32 90 22 82C8 70 6 44 10 30C14 18 26 20 28 30C30 40 42 48 50 56C56 62 62 66 70 76" />
      {/* The strand that crosses on top at the twist, painted again so it sits over the other. */}
      <Tube color="sienna" width={10} linecap="butt" d="M35 70C40 64 45 60 52 54" />
      <path d="M30 76C38 66 44 62 50 56C58 48 70 40 72 30C74 20 86 18 90 30C94 44 92 70 78 82C68 90 32 90 22 82C8 70 6 44 10 30C14 18 26 20 28 30" fill="none" stroke={PIGMENT.ochre} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" transform="translate(-1.6 -1.6)" />
      <path d="M36 69C41 63 45 60 51 55" fill="none" stroke={PIGMENT.ochre} strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" transform="translate(-1.6 -1.6)" />
      {/* Coarse salt. */}
      {[
        [80, 22],
        [92, 40],
        [88, 62],
        [70, 86],
        [46, 89],
        [24, 85],
        [9, 60],
        [12, 36],
        [20, 21],
        [62, 46],
        [40, 46],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x - 1.2} y={y - 1.2} width={2.4} height={2.4} rx={0.5} fill={PIGMENT.white} transform={`rotate(${(x * 7) % 40} ${x} ${y})`} />
      ))}
    </>
  ),

  doughnut: () => (
    <>
      <Ground rx={38} />
      {/* A ring of dough, its hole a real hole so the page shows through. */}
      <Wash color="ochre" fillRule="evenodd" d="M12 68C12 52 30 44 50 44C70 44 88 52 88 68C88 82 70 92 50 92C30 92 12 82 12 68ZM38 62C38 58 44 56 50 56C56 56 62 58 62 62C62 66 56 68 50 68C44 68 38 66 38 62Z" />
      <Ink d="M12 68C12 52 30 44 50 44C70 44 88 52 88 68C88 82 70 92 50 92C30 92 12 82 12 68Z" />
      <Wash color="lemon" opacity={0.5} pool={false} d="M18 76C24 84 36 88 50 88C64 88 76 84 82 76C76 82 64 86 50 86C36 86 24 82 18 76Z" />
      {/* Pink icing poured over the top, running down in drips. */}
      <Wash color="rose" fillRule="evenodd" opacity={0.92} d="M14 64C14 50 30 42 50 42C70 42 86 50 86 64C86 68 84 70 82 68C80 74 76 76 74 72C70 78 64 78 62 74C56 80 46 80 42 74C38 78 30 78 28 72C24 76 18 74 18 68C16 70 14 68 14 64ZM36 61C36 56 43 54 50 54C57 54 64 56 64 61C64 66 57 68 50 68C43 68 36 66 36 61Z" />
      <Ink d="M14 64C14 50 30 42 50 42C70 42 86 50 86 64C86 68 84 70 82 68C80 74 76 76 74 72C70 78 64 78 62 74C56 80 46 80 42 74C38 78 30 78 28 72C24 76 18 74 18 68C16 70 14 68 14 64ZM36 61C36 56 43 54 50 54C57 54 64 56 64 61C64 66 57 68 50 68C43 68 36 66 36 61Z" />
      {/* The inside wall of the hole, catching a little shadow. */}
      <Wash color="ochre" pool={false} shift={0} d="M37 61C40 57 60 57 63 61C58 59 42 59 37 61Z" />
      {DOUGHNUT_SPRINKLES.map((sprinkle) => (
        <path key={sprinkle.d} d={sprinkle.d} stroke={PIGMENT[sprinkle.color]} strokeWidth={2.2} strokeLinecap="round" />
      ))}
      <Shine d="M24 52c6-4 14-6 20-6" />
    </>
  ),

  /* ---------- The building site ---------- */

  brick: () => (
    <>
      <Ground rx={40} x={52} />
      {/* A fat clay brick seen from a corner: front, top and end. */}
      <Wash color="red" d="M12 59H72V91H12Z" />
      <Wash color="orange" opacity={0.75} d="M12 59L30 43H90L72 59Z" />
      <Wash color="sienna" d="M72 59L90 43V75L72 91Z" />
      <Ink d="M12 59H72V91H12ZM12 59L30 43H90L72 59M90 43V75L72 91" />
      {/* Three holes through it, the way bricks are pressed to dry evenly. */}
      <Wash color="ink" opacity={0.7} pool={false} shift={0} d="M33 51C33 49 39 49 39 51C39 53 33 53 33 51ZM48 51C48 49 54 49 54 51C54 53 48 53 48 51ZM63 51C63 49 69 49 69 51C69 53 63 53 63 51Z" />
      {/* A chipped corner, and the speckle of sand in the clay. */}
      <Wash color="skin2" pool={false} shift={0} d="M12 86L16 91H12Z" />
      <Ink d="M12 86L16 91" width={1.2} />
      <Dot x={22} y={68} r={0.8} color="ink" />
      <Dot x={34} y={80} r={0.7} color="ink" />
      <Dot x={48} y={66} r={0.8} color="ink" />
      <Dot x={60} y={82} r={0.7} color="ink" />
      <Dot x={28} y={74} r={0.6} color="lemon" />
      <Dot x={54} y={74} r={0.7} color="lemon" />
      <Dot x={80} y={62} r={0.7} color="ink" />
      <Dot x={84} y={70} r={0.6} color="lemon" />
      <Ink d="M18 64h8M40 86h10M76 70l6-6" width={0.9} strokeOpacity={0.4} />
      <Shine d="M16 62h20" opacity={0.4} />
    </>
  ),

  "hard-hat": () => (
    <>
      <Ground rx={42} />
      {/* The dome, high and smooth, with a raised ridge running front to back. */}
      <Wash color="lemon" d="M18 78C16 52 32 30 54 30C74 30 88 48 86 76Z" />
      <Wash color="ochre" opacity={0.55} pool={false} d="M70 36C80 44 86 58 86 76H76C78 60 76 46 70 36Z" />
      <Ink d="M18 78C16 52 32 30 54 30C74 30 88 48 86 76" />
      <Wash color="lemon" pool={false} shift={0} d="M30 42C40 32 62 30 74 40L72 44C62 36 42 36 32 46Z" />
      <Ink d="M30 42C40 32 62 30 74 40M32 46C42 36 62 36 72 44" width={1.4} />
      {/* The brim: all the way round, wider over the eyes at the front. */}
      <Wash color="lemon" d="M6 80C6 74 28 72 50 72C74 72 96 74 96 82C96 86 88 88 50 88C14 88 6 86 6 80Z" />
      <Wash color="ochre" opacity={0.6} pool={false} d="M8 82C16 85 30 86 50 86C70 86 88 85 94 83C90 87 74 88 50 88C28 88 12 86 8 82Z" />
      <Ink d="M6 80C6 74 28 72 50 72C74 72 96 74 96 82C96 86 88 88 50 88C14 88 6 86 6 80Z" />
      <Ink d="M18 78C30 80 70 80 86 77" width={1.2} strokeOpacity={0.6} />
      {/* A sticker, a star for good safety, and the sun on the shell. */}
      <Wash color="red" pool={false} shift={0} d="M52 52L54.4 57.2L60 57.6L55.8 61.2L57.2 66.6L52 63.6L46.8 66.6L48.2 61.2L44 57.6L49.6 57.2Z" />
      <Ink d="M52 52L54.4 57.2L60 57.6L55.8 61.2L57.2 66.6L52 63.6L46.8 66.6L48.2 61.2L44 57.6L49.6 57.2Z" width={1} />
      <Shine d="M28 52c2-6 6-10 10-13" />
      <Shine d="M24 64c0-2 0-4 1-6" opacity={0.6} />
    </>
  ),

  "traffic-cone": () => (
    <>
      <Ground rx={42} />
      {/* A square rubber base, seen from a little above. */}
      <Wash color="grey" d="M14 82H86L93 90V93H7V90Z" />
      <Ink d="M14 82H86L93 90V93H7V90ZM7 90H93" />
      {/* The cone, rounded at the tip, with two bands of reflective white. */}
      <Wash color="orange" d="M44 14C46 11 54 11 56 14L74 84C64 87 36 87 26 84Z" />
      <Wash color="sienna" opacity={0.35} pool={false} d="M54 14L72 84C68 85 64 86 62 86L52 14Z" />
      <Wash color="white" opacity={0.95} pool={false} shift={0.4} d="M38.2 36C44 38 56 38 61.8 36L63.9 44C56 46.5 44 46.5 36.1 44ZM32.4 58C42 61 58 61 67.6 58L69.8 66C58 69.5 42 69.5 30.2 66Z" />
      <Ink d="M38.2 36C44 38 56 38 61.8 36M36.1 44C44 46.5 56 46.5 63.9 44M32.4 58C42 61 58 61 67.6 58M30.2 66C42 69.5 58 69.5 69.8 66" width={1.2} />
      <Ink d="M44 14C46 11 54 11 56 14L74 84C64 87 36 87 26 84Z" />
      <Shine d="M44 18L36 70" opacity={0.55} />
      <Shine d="M40 40l-1 3" opacity={0.9} />
    </>
  ),

  plank: () => (
    <>
      <Ground rx={40} />
      <g transform="translate(0 5)">
        <Tilt deg={-22} cx={50} cy={62}>
          {/* A long board: its face, its sawn edge underneath, and the end grain where it was cut. */}
          <Wash color="ochre" d="M6 52H94V66H6Z" />
          <Wash color="sienna" d="M6 66H94V71H6Z" />
          <Ink d="M6 52H94V71H6ZM6 66H94" />
          {/* Grain that runs the length and swerves round a knot. */}
          <Ink d="M10 56C24 55 34 57 44 56C50 55 54 54 58 56C64 59 74 57 90 57M10 61C20 60 30 62 40 61C46 60 50 62 52 60M64 62C72 61 80 62 90 61" width={1} strokeOpacity={0.5} />
          <Wash color="sienna" opacity={0.7} pool={false} shift={0} d="M54 59C54 57.5 56 57 57.5 57.5C59 58 59.5 60 58.5 61C57 62 54 61 54 59Z" />
          <Ink d="M52.5 59C52.5 56 56 55.5 58.5 56.5C61 57.5 61 61 59 62.5C56 64 52.5 62 52.5 59Z" width={0.9} strokeOpacity={0.55} />
          <Ink d="M90 54c1 3 1 9 0 15M86 66l1 5M20 66l-1 5M48 66l1 5" width={0.9} strokeOpacity={0.45} />
          {/* Two nails left in it, one hammered down, one still proud. */}
          <Ink d="M24 52V40M22 40h4" width={1.6} />
          <Dot x={74} y={58} r={1.3} color="grey" />
          <Shine d="M10 53.5H84" opacity={0.6} />
        </Tilt>
      </g>
    </>
  ),

  bucket: () => (
    <>
      <Ground rx={30} />
      {/* The wire handle, standing up. */}
      <Ink d="M23 44C20 6 80 6 77 44" width={1.6} />
      <Wash color="stone" d="M44 13H56V17H44Z" pool={false} shift={0} />
      <Ink d="M44 13H56V17H44Z" width={1.2} />
      {/* A tapered pail with rolled ridges, and sand heaped inside. */}
      <Wash color="blue" d="M22 40L30 89C30 93 70 93 70 89L78 40Z" />
      <Wash color="sky" opacity={0.5} pool={false} d="M26 46L32 86C34 88 38 89 40 89L34 46Z" />
      <Ink d="M22 40L30 89C30 93 70 93 70 89L78 40" />
      <Ink d="M24.5 54C34 57 66 57 75.5 54M27.5 74C36 77 64 77 72.5 74" width={1.3} />
      <Wash color="sky" d="M22 40C22 34 78 34 78 40C78 46 22 46 22 40Z" />
      <Wash color="ochre" pool={false} shift={0} d="M26 40C30 32 42 30 50 33C58 30 70 33 74 40C66 44 34 44 26 40Z" />
      <Ink d="M22 40C22 34 78 34 78 40C78 46 22 46 22 40Z" />
      <Ink d="M30 38c4-3 10-4 14-2M56 36c4-1 9 0 12 2" width={1} strokeOpacity={0.5} />
      <Dot x={40} y={37} r={0.7} color="sienna" />
      <Dot x={60} y={38} r={0.7} color="sienna" />
      {/* The lugs the handle hooks into. */}
      <circle cx={23.5} cy={45} r={2.4} fill={PIGMENT.stone} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <circle cx={76.5} cy={45} r={2.4} fill={PIGMENT.stone} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <Shine d="M30 50l4 30" opacity={0.55} />
    </>
  ),

  /* ---------- The farm ---------- */

  egg: () => (
    <>
      <Ground rx={26} />
      {/* A bed of straw so the egg doesn't roll off the page. */}
      <Ink d="M20 92c8-4 18-5 26-3M54 90c8-2 18-1 26 2M28 89l-8-3M72 89l8-4M36 91l-4-5M64 91l6-5" width={1.3} stroke={PIGMENT.ochre} />
      {/* A brown hen's egg: narrow at the top, broad and heavy at the bottom. */}
      <Wash color="skin2" d="M50 14C32 14 22 44 22 62C22 80 34 90 50 90C66 90 78 80 78 62C78 44 68 14 50 14Z" />
      <Wash color="skin3" opacity={0.45} pool={false} d="M66 26C74 38 78 52 78 62C78 78 68 88 54 90C66 82 72 70 72 58C72 46 70 34 66 26Z" />
      <Ink d="M50 14C32 14 22 44 22 62C22 80 34 90 50 90C66 90 78 80 78 62C78 44 68 14 50 14Z" />
      <Dot x={58} y={40} r={0.8} color="skin4" />
      <Dot x={62} y={60} r={0.9} color="skin4" />
      <Dot x={44} y={74} r={0.7} color="skin4" />
      <Dot x={66} y={72} r={0.7} color="skin4" />
      <Shine d="M34 38c3-8 7-14 12-16" />
      <Shine d="M30 50c0-1 0-2 .5-3" opacity={0.9} />
      <Ink d="M24 92c10 1 18 1 24 0M56 92c8 1 16 0 22-1" width={1.3} stroke={PIGMENT.ochre} />
    </>
  ),

  chicken: () => (
    <>
      <Ground rx={30} x={52} />
      {/* Two thin legs with three toes each. */}
      <Ink d="M46 82V92M58 82V92M42 93h8M45 93l-2-2M54 93h8M57 93l-2-2" width={1.8} stroke={PIGMENT.orange} />
      {/* A round hen: tail up behind, a puffed breast, the neck rising to a small head. */}
      <Wash color="ochre" d="M14 36C22 40 28 46 34 50C44 54 54 52 60 44C62 34 64 24 72 22C80 20 86 26 84 34C83 40 80 44 80 50C84 62 80 76 66 82C54 88 34 88 24 80C14 72 10 56 14 36Z" />
      <Wash color="lemon" opacity={0.5} pool={false} d="M72 50C78 58 78 70 70 78C74 68 74 58 72 50Z" />
      <Ink d="M14 36C22 40 28 46 34 50C44 54 54 52 60 44C62 34 64 24 72 22C80 20 86 26 84 34C83 40 80 44 80 50C84 62 80 76 66 82C54 88 34 88 24 80C14 72 10 56 14 36Z" />
      {/* Darker tail feathers, cocked up behind. */}
      <Wash color="sienna" opacity={0.55} pool={false} d="M14 36C22 40 28 46 34 50C28 56 20 58 15 56C13 50 13 42 14 36Z" />
      <Ink d="M15 40c5 4 9 7 15 10M14.5 47c4 3 8 5 13 6" width={1.1} strokeOpacity={0.6} />
      {/* The comb and wattle, red, and a short beak. */}
      <Wash color="red" d="M68 23C67 17 71 15 73 19C74 13 79 13 79 18C82 14 86 17 84 23C80 21 72 21 68 23Z" />
      <Ink d="M68 23C67 17 71 15 73 19C74 13 79 13 79 18C82 14 86 17 84 23" width={1.4} />
      <Wash color="red" d="M82 39C80 42 81 46 83 46C85 46 86 42 84 39Z" />
      <Ink d="M82 39C80 42 81 46 83 46C85 46 86 42 84 39" width={1.2} />
      <Wash color="orange" d="M84 31L92 34.5L84 38Z" />
      <Ink d="M84 31L92 34.5L84 38" width={1.4} />
      <g className="wb-blink">
        <Dot x={77} y={30} r={1.7} />
      </g>
      {/* A folded wing, its feathers in scallops. */}
      <Wash color="sienna" d="M34 62C42 54 58 54 64 62C60 72 46 76 34 62Z" />
      <Ink d="M34 62C42 54 58 54 64 62C60 72 46 76 34 62Z" width={1.5} />
      <Ink d="M40 66c3 2 5 2 7 0 2 2 5 2 7 0 2 1 4 1 6-1" width={1} strokeOpacity={0.6} />
      <Shine d="M64 30c1-3 3-5 5-5" opacity={0.6} />
    </>
  ),

  pumpkin: () => (
    <>
      <Ground rx={40} />
      {/* A squat, wide pumpkin in ribbed lobes. */}
      <Wash color="orange" d="M50 36C34 32 14 38 10 60C8 78 22 92 38 90C44 92 56 92 62 90C78 92 92 78 90 60C86 38 66 32 50 36Z" />
      <Wash color="sienna" opacity={0.35} pool={false} d="M50 38C44 54 44 76 50 90C46 90 42 90 38 90C30 80 28 54 34 38C40 36 46 36 50 38Z" />
      <Wash color="lemon" opacity={0.4} pool={false} d="M68 42C74 50 76 62 74 74C80 66 80 54 76 46C74 44 72 42 68 42Z" />
      <Ink d="M50 36C34 32 14 38 10 60C8 78 22 92 38 90C44 92 56 92 62 90C78 92 92 78 90 60C86 38 66 32 50 36Z" />
      <Ink d="M50 38C44 54 44 76 50 90M50 38C56 54 56 76 50 90M34 38C24 54 26 80 38 90M66 38C76 54 74 80 62 90" width={1.4} />
      {/* A curved woody stem, a leaf and a curling tendril. */}
      <Wash color="sap" d="M45 38C45 30 44 24 41 19L48 16C51 22 54 30 54 38Z" />
      <Ink d="M45 38C45 30 44 24 41 19L48 16C51 22 54 30 54 38M46 22l3 14" width={1.5} />
      <Wash color="green" d="M54 34C60 22 74 20 80 26C74 34 64 38 54 34Z" />
      <Ink d="M54 34C60 22 74 20 80 26C74 34 64 38 54 34ZM56 33C64 30 70 28 77 26" width={1.4} />
      <Ink d="M43 26C36 22 30 26 32 31C34 35 39 31 37 28" width={1.2} />
      <Shine d="M62 44c4 3 7 8 8 12" />
    </>
  ),

  carrot: () => (
    <>
      <Ground rx={34} x={48} />
      {/* Feathery green tops, fanned out from the shoulder. */}
      <g className="wb-sway-slow">
        <Wash color="green" d="M64 40C56 30 54 18 60 8C66 16 68 30 66 40Z" />
        <Wash color="sap" d="M68 40C70 28 78 18 90 16C88 28 80 36 70 42Z" />
        <Wash color="green" d="M70 44C78 38 90 38 96 44C88 50 78 50 70 46Z" />
        <Ink d="M64 40C56 30 54 18 60 8C66 16 68 30 66 40M68 40C70 28 78 18 90 16C88 28 80 36 70 42M70 44C78 38 90 38 96 44C88 50 78 50 70 46" width={1.4} />
        <Ink d="M65 38C62 28 60 20 60 12M69 40C74 30 80 24 87 19M71 45C80 43 88 43 93 44" width={1} strokeOpacity={0.6} />
        <Ink d="M58 22l4 2M57 16l4 3M76 28l2 4M82 22l2 4M80 41l1 4M87 41l0 4" width={0.9} strokeOpacity={0.5} />
      </g>
      {/* A long taper of a root, lying with its tip on the ground. */}
      <Wash color="orange" d="M12 92C22 80 40 60 54 42C58 36 68 34 74 40C78 46 76 52 70 56C54 70 32 84 12 92Z" />
      <Wash color="lemon" opacity={0.4} pool={false} d="M22 82C34 70 46 56 56 44C52 52 42 64 30 76Z" />
      <Ink d="M12 92C22 80 40 60 54 42C58 36 68 34 74 40C78 46 76 52 70 56C54 70 32 84 12 92Z" />
      {/* The little rings a carrot grows, ink across its width. */}
      <Ink d="M58 44c3 1 6 4 7 7M46 56c2 1 4 3 5 5M36 66c2 1 3 2 4 4M27 76c1 1 2 2 3 3M62 50l3 3" width={1.1} strokeOpacity={0.6} />
      <Shine d="M28 76c6-6 12-12 18-20" opacity={0.6} />
    </>
  ),

  sheep: () => (
    <>
      <Ground rx={36} />
      {/* Four short dark legs. */}
      <Ink d="M30 74V92M38 76V92M58 76V92M66 74V92" width={4.2} stroke={PIGMENT.brown} />
      <Ink d="M28.5 92h4M36.5 92h4M56.5 92h4M64.5 92h4" width={1.6} />
      {/* A cloud of wool, bumpy all round. */}
      <Wash color="white" d="M20 64C12 62 10 50 18 46C18 36 30 32 36 38C40 30 52 30 56 36C62 30 74 34 74 42C82 44 84 56 78 62C82 70 74 78 66 74C62 80 50 82 46 76C40 82 28 80 26 74C18 76 14 68 20 64Z" />
      <Wash color="stone" opacity={0.5} pool={false} d="M20 66C26 72 38 74 50 74C62 74 70 70 76 64C76 70 70 74 66 72C60 78 52 79 46 74C40 79 30 78 26 72C22 72 19 70 20 66Z" />
      <Ink d="M20 64C12 62 10 50 18 46C18 36 30 32 36 38C40 30 52 30 56 36C62 30 74 34 74 42C82 44 84 56 78 62C82 70 74 78 66 74C62 80 50 82 46 76C40 82 28 80 26 74C18 76 14 68 20 64Z" />
      <Ink d="M30 48c2-2 4-1 4 1M44 44c2-2 4-1 4 1M38 58c2-2 4-1 4 1M54 54c2-2 4-1 4 1M26 58c1.5-2 3.5-1 3.5 1M60 44c2-2 4-1 4 1" width={1} strokeOpacity={0.5} />
      {/* A dark face with a wool cap, a floppy ear, and a soft pink nose. */}
      <Wash color="brown" d="M74 42C76 36 84 34 88 38C94 42 94 54 90 58C86 62 78 60 76 56C72 52 72 46 74 42Z" />
      <Ink d="M74 42C76 36 84 34 88 38C94 42 94 54 90 58C86 62 78 60 76 56C72 52 72 46 74 42Z" />
      <Wash color="brown" d="M75 44C70 42 64 44 64 47C68 49 72 48 75 47Z" />
      <Ink d="M75 44C70 42 64 44 64 47C68 49 72 48 75 47" width={1.4} />
      <Wash color="white" d="M74 40C74 34 80 30 84 32C88 30 92 34 90 38C86 36 80 36 74 40Z" />
      <Ink d="M74 40C74 34 80 30 84 32C88 30 92 34 90 38" width={1.4} />
      <Wash color="rose" pool={false} shift={0} d="M88 54C88 52 92 52 92 54C92 56 88 56 88 54Z" />
      <g className="wb-blink">
        <Dot x={84} y={45} r={1.9} color="white" />
        <Dot x={84.4} y={45.3} r={1} />
      </g>
    </>
  ),

  /* ---------- The space station ---------- */

  rocket: () => (
    <>
      <Ground rx={34} />
      {/* Three fins to stand on, the near one seen edge-on. */}
      <Wash color="red" d="M34 60C24 64 17 76 17 92L34 84ZM66 60C76 64 83 76 83 92L66 84Z" />
      <Ink d="M34 60C24 64 17 76 17 92L34 84M66 60C76 64 83 76 83 92L66 84" />
      {/* The nozzle. */}
      <Wash color="grey" d="M40 82H60L63 89H37Z" />
      <Ink d="M40 82H60L63 89H37Z" width={1.4} />
      {/* A tall body with a pointed red nose and a round porthole. */}
      <Wash color="white" d="M50 8C62 18 68 34 68 56L66 82H34L32 56C32 34 38 18 50 8Z" />
      <Wash color="stone" opacity={0.55} pool={false} d="M58 18C64 28 67 42 67 56L65 82H58C61 62 62 38 58 18Z" />
      <Wash color="red" d="M50 8C56 13 60 20 63 28C55 25 45 25 37 28C40 20 44 13 50 8Z" />
      <Ink d="M50 8C62 18 68 34 68 56L66 82H34L32 56C32 34 38 18 50 8ZM37 28C45 25 55 25 63 28" />
      <Wash color="red" pool={false} shift={0} d="M33 70C44 72 56 72 67 70L66.6 75C56 77 44 77 33.4 75Z" />
      <Ink d="M33 70C44 72 56 72 67 70M33.4 75C44 77 56 77 66.6 75" width={1.2} />
      <Wash color="sky" d="M50 38C55 38 58 41 58 46C58 51 55 54 50 54C45 54 42 51 42 46C42 41 45 38 50 38Z" />
      <circle cx={50} cy={46} r={10} fill="none" stroke={PIGMENT.grey} strokeWidth={2.6} />
      <circle cx={50} cy={46} r={11.4} fill="none" stroke={PIGMENT.ink} strokeWidth={1.4} />
      <circle cx={50} cy={46} r={8.6} fill="none" stroke={PIGMENT.ink} strokeWidth={1.1} />
      <Shine d="M45 43c1-2 3-3 5-3" />
      {/* The near fin, edge-on down the middle. */}
      <Wash color="red" d="M48 72H52V92H48Z" />
      <Ink d="M48 72H52V92H48Z" width={1.4} />
      <Dot x={38} y={62} r={0.9} />
      <Dot x={62} y={62} r={0.9} />
      <Shine d="M40 30c-2 6-3 14-3 22" opacity={0.6} />
    </>
  ),

  "moon-rock": () => (
    <>
      <Ground rx={38} />
      {/* A lumpy rock, pitted with tiny craters of its own. */}
      <Wash color="grey" d="M14 84C10 72 16 58 26 52C32 40 50 36 62 42C74 40 88 50 88 64C92 74 88 86 80 90H20C16 90 14 88 14 84Z" />
      <Wash color="violet" opacity={0.3} pool={false} d="M60 46C72 46 84 54 86 66C88 76 84 84 78 88C82 76 80 62 74 54C70 50 66 48 60 46Z" />
      <Wash color="stone" opacity={0.6} pool={false} d="M28 54C34 44 48 40 58 44C48 44 38 48 32 56Z" />
      <Ink d="M14 84C10 72 16 58 26 52C32 40 50 36 62 42C74 40 88 50 88 64C92 74 88 86 80 90H20C16 90 14 88 14 84Z" />
      {/* Each crater has a shadowed rim on one side and a bright lip on the other. */}
      {[
        { cx: 36, cy: 64, rx: 8, ry: 5 },
        { cx: 62, cy: 56, rx: 6, ry: 3.6 },
        { cx: 66, cy: 76, rx: 9, ry: 5 },
        { cx: 40, cy: 81, rx: 5, ry: 2.8 },
        { cx: 78, cy: 62, rx: 3.5, ry: 2.2 },
      ].map(({ cx, cy, rx, ry }) => (
        <g key={`${cx}-${cy}`}>
          <ellipse cx={cx + 0.6} cy={cy + 0.6} rx={rx} ry={ry} fill={PIGMENT.ink} fillOpacity={0.22} />
          <path d={`M${cx - rx} ${cy}A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`} fill="none" stroke={PIGMENT.ink} strokeWidth={1.1} strokeLinecap="round" />
          <path d={`M${cx - rx + 1} ${cy + 1}A${rx} ${ry} 0 0 0 ${cx + rx - 1} ${cy + 1}`} fill="none" stroke={PIGMENT.white} strokeOpacity={0.7} strokeWidth={1.4} strokeLinecap="round" />
        </g>
      ))}
      <Dot x={52} y={68} r={0.8} />
      <Dot x={24} y={72} r={0.7} />
      <Dot x={56} y={86} r={0.7} />
      {/* A twinkle, because it came from somewhere far away. */}
      <path d="M86 30C87 35 88 36 93 37C88 38 87 39 86 44C85 39 84 38 79 37C84 36 85 35 86 30Z" fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1} strokeLinejoin="round" className="wb-blink" />
    </>
  ),

  "space-helmet": () => (
    <>
      <Ground rx={30} />
      {/* The neck ring the helmet locks onto. */}
      <Wash color="stone" d="M26 82C26 78 74 78 74 82V88C74 92 26 92 26 88Z" />
      <Ink d="M26 82C26 78 74 78 74 82V88C74 92 26 92 26 88ZM26 84C34 87 66 87 74 84" />
      {/* A round white shell. */}
      <Wash color="white" d="M50 12C70 12 86 28 86 48C86 64 78 76 68 82H32C22 76 14 64 14 48C14 28 30 12 50 12Z" />
      <Wash color="stone" opacity={0.5} pool={false} d="M18 52C18 66 26 76 34 80H40C30 72 24 62 22 50Z" />
      <Ink d="M50 12C70 12 86 28 86 48C86 64 78 76 68 82H32C22 76 14 64 14 48C14 28 30 12 50 12Z" />
      {/* The visor, turned toward the right, with the stars reflected in it. */}
      <Wash color="blue" d="M32 44C32 32 50 28 66 30C76 32 82 38 82 48C82 62 72 70 58 70C42 70 32 60 32 44Z" />
      <Wash color="violet" opacity={0.55} pool={false} d="M36 54C40 64 50 70 62 69C70 68 78 62 81 54C74 62 64 66 54 64C46 62 40 58 36 54Z" />
      <Ink d="M32 44C32 32 50 28 66 30C76 32 82 38 82 48C82 62 72 70 58 70C42 70 32 60 32 44Z" />
      <Shine d="M40 38c6-4 14-5 20-4" />
      <Shine d="M74 40c2 2 3 4 3 6" opacity={0.6} />
      <Dot x={58} y={48} r={0.9} color="white" />
      <Dot x={68} y={56} r={0.7} color="white" />
      <Dot x={48} y={58} r={0.6} color="white" />
      {/* An ear disc on the side and a short antenna with a light on top. */}
      <Wash color="ochre" d="M14 46C18 46 21 49 21 53C21 57 18 60 14 60C11 58 10 48 14 46Z" />
      <Ink d="M14 46C18 46 21 49 21 53C21 57 18 60 14 60" width={1.4} />
      <Ink d="M30 20L24 8" width={1.5} />
      <circle cx={23.5} cy={7} r={3} fill={PIGMENT.red} stroke={PIGMENT.ink} strokeWidth={1.2} className="wb-blink" />
    </>
  ),

  satellite: () => (
    <>
      <Ground rx={24} />
      <Tilt deg={-12} cx={50} cy={52}>
        {/* Struts out to two wings of solar panels, gridded in cells. */}
        <Ink d="M34 52H40M60 52H66" width={2.2} />
        <Wash color="blue" d="M6 42H34V62H6Z" />
        <Wash color="blue" d="M66 42H94V62H66Z" />
        <Ink d="M6 42H34V62H6ZM66 42H94V62H66Z" />
        <Ink d="M13 42V62M20 42V62M27 42V62M6 52H34M73 42V62M80 42V62M87 42V62M66 52H94" width={0.9} strokeOpacity={0.7} />
        <Shine d="M8 44l6 6M68 44l6 6" opacity={0.5} />
        {/* The body, wrapped in gold foil, crinkled. */}
        <Wash color="ochre" d="M40 40H60V66H40Z" />
        <Wash color="lemon" opacity={0.6} pool={false} d="M42 42L48 48L44 56L50 62L42 64Z" />
        <Ink d="M40 40H60V66H40Z" />
        <Ink d="M44 44l5 5-3 6 6 5M54 42l-2 6 5 4" width={0.9} strokeOpacity={0.5} />
        {/* A dish on top, listening, and a whip antenna underneath. */}
        <Ink d="M50 40V34" width={1.6} />
        <Wash color="white" d="M38 30C42 38 58 38 64 26C56 30 46 30 38 30Z" />
        <Ink d="M38 30C42 38 58 38 64 26C56 30 46 30 38 30ZM51 32L56 22" width={1.4} />
        <Dot x={56} y={21.5} r={1.4} color="red" />
        <Ink d="M50 66V78" width={1.2} />
        <circle cx={50} cy={79.5} r={1.8} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1} className="wb-blink" />
      </Tilt>
    </>
  ),

  "star-fruit": () => (
    <>
      <Ground rx={30} />
      {/* A thick slice cut across the fruit, so it shows its star; the cut edge first, then the face. */}
      <g transform="translate(2.6 3)">
        <Wash color="ochre" d={STAR_FRUIT_FACE} />
        <Ink d={STAR_FRUIT_FACE} />
      </g>
      <Wash color="lemon" d={STAR_FRUIT_FACE} />
      <path d={STAR_FRUIT_FACE} fill="none" stroke={PIGMENT.sap} strokeWidth={2.4} strokeLinejoin="round" strokeOpacity={0.85} />
      <Ink d={STAR_FRUIT_FACE} />
      {/* Pale veins from the core to each tip, and a seed in each arm. */}
      <Ink d={STAR_FRUIT_ARMS} width={1} strokeOpacity={0.45} />
      <path d="M50 51L54.8 54.5L53 60L47 60L45.2 54.5Z" fill={PIGMENT.white} fillOpacity={0.6} stroke={PIGMENT.ink} strokeOpacity={0.5} strokeWidth={0.9} strokeLinejoin="round" />
      {STAR_FRUIT_SEEDS.map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={1.4} ry={2.4} fill={PIGMENT.brown} transform={`rotate(${round1((Math.atan2(y - 56, x - 50) * 180) / Math.PI + 90)} ${x} ${y})`} />
      ))}
      <Shine d="M34 46c2-1 5-1 7 0" />
      <Shine d="M50 26v6" opacity={0.6} />
    </>
  ),

  /* ---------- The school ---------- */

  book: () => (
    <>
      <Ground rx={34} />
      {/* A hardback standing up, turned so the page edges show on the right. */}
      <Wash color="paper" d="M66 16L80 22V86L66 90Z" />
      <Ink d="M66 16L80 22V86L66 90" />
      <Ink d="M69 18V88.5M72 19V88M75 20V87M78 21V86.5" width={0.8} strokeOpacity={0.4} />
      <Wash color="green" d="M16 18L66 14V90L16 94Z" />
      <Wash color="sap" opacity={0.5} pool={false} d="M16 18L24 17.4V93.4L16 94Z" />
      <Ink d="M16 18L66 14V90L16 94ZM24 17.4V93.4" />
      {/* A label with a title in squiggles, and an apple for the teacher. */}
      <Wash color="paper" pool={false} shift={0} d="M32 30L58 28V48L32 50Z" />
      <Ink d="M32 30L58 28V48L32 50Z" width={1.3} />
      <Ink d="M36 36c3-1 5 1 8 0s5-1 8-1M36 42c3-1 5 1 8 0" width={1.2} strokeOpacity={0.7} />
      <Wash color="red" d="M44 62C40 59 34 62 35 68C36 74 40 76 44 75C48 76 52 74 53 68C54 62 48 59 44 62Z" />
      <Ink d="M44 62C40 59 34 62 35 68C36 74 40 76 44 75C48 76 52 74 53 68C54 62 48 59 44 62ZM44 62c0-2 1-4 2-5" width={1.3} />
      <Wash color="green" pool={false} shift={0} d="M46 59C48 56 51 56 52 57C50 59 48 60 46 59Z" />
      {/* The ribbon bookmark hanging out at the bottom. */}
      <Tube color="red" width={2.6} linecap="butt" d="M74 87C74 90 73 93 75 96" />
      <Shine d="M20 22V60" opacity={0.45} />
    </>
  ),

  crayon: () => (
    <>
      <Ground rx={32} />
      <g transform="translate(0 4)">
        <Tilt deg={-34} cx={50} cy={62}>
          {/* A fat wax crayon in its paper wrapper, the tip worn a little flat from colouring. */}
          <Wash color="violet" d="M14 53H72V71H14C12 71 11 69 11 62C11 55 12 53 14 53Z" />
          <Ink d="M72 53H14C12 53 11 55 11 62C11 69 12 71 14 71H72" />
          <Wash color="violet" d="M72 53L84 58.5C86 59 88 60 88 62C88 64 86 65 84 65.5L72 71Z" />
          <Wash color="white" opacity={0.5} pool={false} shift={0} d="M84 58.5C86 59 88 60 88 62C86 61 85 60 84 60Z" />
          <Ink d="M72 53L84 58.5C86 59 88 60 88 62C88 64 86 65 84 65.5L72 71M84 58.5C85 61 85 63 84 65.5" />
          {/* The wrapper's two dark bands and its wavy stripe, the way crayons are dressed. */}
          <Wash color="ink" opacity={0.65} pool={false} shift={0} d="M20 53H25V71H20ZM60 53H65V71H60Z" />
          <Ink d="M18 53V71M68 53V71" width={1.1} />
          <Ink d="M28 62c3-4 5-4 8 0s5 4 8 0 5-4 8 0 5 4 8 0" width={1.3} stroke={PIGMENT.white} />
          <Shine d="M16 55.5H70" opacity={0.6} />
        </Tilt>
      </g>
      {/* A scribble it has just made. */}
      <path d="M14 90c4-4 6 2 10-2s6 2 10-1" fill="none" stroke={PIGMENT.violet} strokeWidth={2} strokeLinecap="round" strokeOpacity={0.75} />
    </>
  ),

  eraser: () => (
    <>
      <Ground rx={38} />
      {/* A two-tone block, rubbery at the corners, seen from above and to one side. */}
      <Wash color="rose" d="M14 64C14 61 15 60 17 60H44V88H17C15 88 14 87 14 85Z" />
      <Wash color="sky" d="M44 60H70V88H44Z" />
      <Wash color="rose" opacity={0.7} d="M17 60L32 47H58L44 60Z" />
      <Wash color="sky" opacity={0.7} d="M44 60L58 47H86L70 60Z" />
      <Wash color="blue" opacity={0.6} d="M70 60L86 47V73C86 75 85 76 84 77L70 88Z" />
      <Ink d="M17 60C15 60 14 61 14 64V85C14 87 15 88 17 88H70V60H17ZM17 60L32 47H84C86 47 86 48 86 49V73C86 75 85 76 84 77L70 88M70 60L86 47M44 60V88M44 60L58 47" />
      {/* The rubbed-down corner where it's been used, and the crumbs it left. */}
      <Wash color="white" opacity={0.55} pool={false} shift={0} d="M14 70C16 66 20 62 26 60H17C15 60 14 61 14 64Z" />
      <Ink d="M10 92c1-1 3-1 3 1M18 93c1-2 4-1 3 0M24 91c1-1 2 0 2 1" width={1.2} stroke={PIGMENT.rose} />
      <Ink d="M10 92c1-1 3-1 3 1M18 93c1-2 4-1 3 0" width={0.6} />
      <Shine d="M22 52l8-4M56 52l8-4" opacity={0.6} />
    </>
  ),

  ruler: () => (
    <>
      <Ground rx={40} />
      <g transform="translate(0 2)">
        <Tilt deg={-16} cx={50} cy={64}>
          {/* A wooden ruler with a brass edge, a hole at one end to hang it up by. */}
          <Wash color="ochre" d="M4 54H96V72H4Z" />
          <Wash color="lemon" opacity={0.45} pool={false} d="M6 56H94V60H6Z" />
          <Wash color="stone" pool={false} shift={0} d="M4 52.5H96V55H4Z" />
          <Ink d="M4 52.5H96V72H4ZM4 55H96" />
          <circle cx={90} cy={66} r={2.2} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.2} />
          {/* Ticks: tall at each whole unit, half-height at the halves, short in between. */}
          <Ink d={Array.from({ length: 33 }, (_, i) => `M${8 + i * 2.5} 55v${i % 4 === 0 ? 7 : i % 2 === 0 ? 4.5 : 2.6}`).join("")} width={0.9} />
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <text key={n} x={8 + n * 10} y={68.5} fontSize={4.6} textAnchor="middle" fill={PIGMENT.ink} style={{ fontFamily: "var(--wb-hand), cursive" }}>
              {n}
            </text>
          ))}
          <Ink d="M12 69c6 1 14 0 20 1M46 70c8-1 14 0 20-1" width={0.8} strokeOpacity={0.35} />
        </Tilt>
      </g>
    </>
  ),

  backpack: () => (
    <>
      <Ground rx={34} />
      {/* The shoulder straps, peeking round the sides from the back. */}
      <Tube color="ochre" width={4} d="M20 34C12 42 12 70 20 82" />
      <Tube color="ochre" width={4} d="M80 34C88 42 88 70 80 82" />
      {/* The carry loop. */}
      <Tube color="teal" width={3} d="M42 18C42 8 58 8 58 18" />
      {/* A round-shouldered body. */}
      <Wash color="teal" d="M24 92C20 92 18 88 18 82V40C18 24 32 16 50 16C68 16 82 24 82 40V82C82 88 80 92 76 92Z" />
      <Wash color="sky" opacity={0.35} pool={false} d="M22 40C22 28 30 21 40 19C32 24 28 32 28 42V84H22Z" />
      <Ink d="M24 92C20 92 18 88 18 82V40C18 24 32 16 50 16C68 16 82 24 82 40V82C82 88 80 92 76 92Z" />
      {/* The top flap with two buckled straps. */}
      <Wash color="teal" d="M26 32C26 24 74 24 74 32V48C74 52 72 54 68 54H32C28 54 26 52 26 48Z" />
      <Ink d="M26 32C26 24 74 24 74 32V48C74 52 72 54 68 54H32C28 54 26 52 26 48Z" />
      <Wash color="ochre" pool={false} shift={0} d="M35 46H41V66H35ZM59 46H65V66H59Z" />
      <Ink d="M35 46H41V66H35ZM59 46H65V66H59Z" width={1.2} />
      <rect x={34} y={57} width={8} height={5} rx={1} fill="none" stroke={PIGMENT.grey} strokeWidth={1.6} />
      <rect x={58} y={57} width={8} height={5} rx={1} fill="none" stroke={PIGMENT.grey} strokeWidth={1.6} />
      {/* The front pocket, zipped, with a pull tab and a sewn-on star. */}
      <Wash color="lemon" d="M28 64H72V82C72 86 70 88 66 88H34C30 88 28 86 28 82Z" />
      <Ink d="M28 64H72V82C72 86 70 88 66 88H34C30 88 28 86 28 82Z" />
      <Ink d="M31 69H69" width={1} strokeDasharray="1.4 1.4" />
      <Ink d="M64 69v6" width={1.4} />
      <circle cx={64} cy={76.5} r={1.8} fill={PIGMENT.red} stroke={PIGMENT.ink} strokeWidth={1} />
      <path d="M40 75l1.4 2.8 3 .3-2.3 2 .7 3-2.8-1.6-2.8 1.6.7-3-2.3-2 3-.3z" fill={PIGMENT.red} stroke={PIGMENT.ink} strokeWidth={0.9} strokeLinejoin="round" />
      <Shine d="M30 30c4-2 10-3 16-3" opacity={0.55} />
    </>
  ),

  /* ---------- The hospital ---------- */

  bandage: () => (
    <>
      <Ground rx={36} />
      <g transform="translate(0 6)">
        <Tilt deg={-24} cx={50} cy={60}>
          {/* A sticking plaster: rounded ends, a soft pad in the middle, breathing holes in rows. */}
          <Wash color="skin2" d="M18 49H82C88 49 92 54 92 60C92 66 88 71 82 71H18C12 71 8 66 8 60C8 54 12 49 18 49Z" />
          <Wash color="skin1" opacity={0.6} pool={false} d="M14 52H86C88 52 90 54 90 55H10C10 54 12 52 14 52Z" />
          <Ink d="M18 49H82C88 49 92 54 92 60C92 66 88 71 82 71H18C12 71 8 66 8 60C8 54 12 49 18 49Z" />
          <Wash color="white" shift={0.5} d="M38 52H62V68H38Z" />
          <Ink d="M38 52H62V68H38Z" width={1.3} />
          <Ink d="M41 55h1M46 55h1M51 55h1M56 55h1M43.5 59h1M48.5 59h1M53.5 59h1M58.5 59h1M41 63h1M46 63h1M51 63h1M56 63h1M43.5 66h1M48.5 66h1M53.5 66h1" width={1} strokeOpacity={0.4} />
          {[16, 22, 28, 72, 78, 84].flatMap((x) => [55, 60, 65].map((y) => <Dot key={`${x}-${y}`} x={x} y={y} r={0.75} color="skin4" />))}
        </Tilt>
      </g>
    </>
  ),

  "teddy-bear": () => (
    <>
      <Ground rx={34} />
      {/* Sitting with legs out in front, as teddies do. */}
      <Wash color="brown" d="M34 50C24 56 22 76 28 86C34 92 66 92 72 86C78 76 76 56 66 50C58 46 42 46 34 50Z" />
      <Wash color="skin1" opacity={0.7} pool={false} d="M40 62C40 56 60 56 60 62C62 72 58 82 50 82C42 82 38 72 40 62Z" />
      <Ink d="M34 50C24 56 22 76 28 86C34 92 66 92 72 86C78 76 76 56 66 50C58 46 42 46 34 50Z" />
      <Ink d="M50 60V80" width={1} strokeOpacity={0.45} strokeDasharray="1.6 1.6" />
      {/* Arms resting on the tummy, legs with round paw pads. */}
      <Wash color="brown" d="M30 56C22 60 20 70 24 74C28 76 32 72 34 66Z" />
      <Wash color="brown" d="M70 56C78 60 80 70 76 74C72 76 68 72 66 66Z" />
      <Ink d="M30 56C22 60 20 70 24 74C28 76 32 72 34 66M70 56C78 60 80 70 76 74C72 76 68 72 66 66" />
      <Wash color="brown" d="M22 82C16 82 12 86 14 91C16 94 26 94 34 90C34 86 30 82 22 82Z" />
      <Wash color="brown" d="M78 82C84 82 88 86 86 91C84 94 74 94 66 90C66 86 70 82 78 82Z" />
      <Ink d="M22 82C16 82 12 86 14 91C16 94 26 94 34 90C34 86 30 82 22 82ZM78 82C84 82 88 86 86 91C84 94 74 94 66 90C66 86 70 82 78 82Z" />
      <Wash color="skin1" pool={false} shift={0} d="M15 88C15 85 19 84 21 86C22 88 21 91 18 91C16 91 15 90 15 88ZM85 88C85 85 81 84 79 86C78 88 79 91 82 91C84 91 85 90 85 88Z" />
      {/* Round ears, a big head, and a muzzle with a stitched smile. */}
      <Wash color="brown" d="M28 22C24 16 30 8 36 12C40 14 40 18 38 22ZM72 22C76 16 70 8 64 12C60 14 60 18 62 22Z" />
      <Wash color="rose" opacity={0.6} pool={false} shift={0} d="M30 19C28 16 32 12 34 14C36 15 36 17 35 19ZM70 19C72 16 68 12 66 14C64 15 64 17 65 19Z" />
      <Ink d="M28 22C24 16 30 8 36 12C40 14 40 18 38 22M72 22C76 16 70 8 64 12C60 14 60 18 62 22" />
      <Wash color="brown" d="M50 12C64 12 72 20 72 32C72 44 62 52 50 52C38 52 28 44 28 32C28 20 36 12 50 12Z" />
      <Ink d="M50 12C64 12 72 20 72 32C72 44 62 52 50 52C38 52 28 44 28 32C28 20 36 12 50 12Z" />
      <Wash color="skin1" d="M50 34C56 34 60 37 60 41C60 46 56 48 50 48C44 48 40 46 40 41C40 37 44 34 50 34Z" />
      <Ink d="M50 34C56 34 60 37 60 41C60 46 56 48 50 48C44 48 40 46 40 41C40 37 44 34 50 34Z" width={1.3} />
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M46 38C46 36 54 36 54 38C54 40 52 41 50 41C48 41 46 40 46 38Z" />
      <Ink d="M50 41v3M46 44c2 2 6 2 8 0" width={1.2} />
      <g className="wb-blink">
        <Dot x={42} y={29} r={2} />
        <Dot x={58} y={29} r={2} />
      </g>
      <Wash color="rose" opacity={0.4} pool={false} shift={0} d="M33 38C33 36 37 36 37 38C37 40 33 40 33 38ZM63 38C63 36 67 36 67 38C67 40 63 40 63 38Z" />
      {/* A red bow at the neck. */}
      <Wash color="red" d="M50 53C44 47 37 49 38 54C39 59 46 57 50 53ZM50 53C56 47 63 49 62 54C61 59 54 57 50 53Z" />
      <Ink d="M50 53C44 47 37 49 38 54C39 59 46 57 50 53ZM50 53C56 47 63 49 62 54C61 59 54 57 50 53Z" width={1.3} />
      <circle cx={50} cy={53} r={2.4} fill={PIGMENT.red} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <Shine d="M36 20c3-4 7-6 12-6" opacity={0.4} />
    </>
  ),

  "pill-bottle": () => (
    <>
      <Ground rx={34} />
      {/* An amber bottle, the pills inside just showing through. */}
      <Wash color="orange" opacity={0.62} d="M28 34H72V86C72 90 70 92 66 92H34C30 92 28 90 28 86Z" />
      <Wash color="lemon" opacity={0.55} pool={false} shift={0} d="M34 84C34 80 40 80 40 84C40 88 34 88 34 84ZM42 86C44 82 50 82 50 86C50 89 42 89 42 86ZM56 84C56 80 64 80 64 84C64 88 56 88 56 84Z" />
      <Ink d="M28 34H72V86C72 90 70 92 66 92H34C30 92 28 90 28 86Z" />
      {/* A paper label with a heart and lines of small print. */}
      <Wash color="paper" pool={false} shift={0} d="M28 50H72V76H28Z" />
      <Ink d="M28 50H72M28 76H72" width={1.3} />
      <Wash color="red" pool={false} shift={0} d="M38 58C36 55 32 56 33 59C34 61 36 62 38 64C40 62 42 61 43 59C44 56 40 55 38 58Z" />
      <Ink d="M48 58h18M48 63h14M34 69h30" width={1.2} strokeOpacity={0.6} />
      {/* A white child-proof cap, ridged for grip. */}
      <Wash color="white" d="M24 20C24 18 25 17 27 17H73C75 17 76 18 76 20V34H24Z" />
      <Wash color="stone" opacity={0.6} pool={false} d="M66 18H75V33H66Z" />
      <Ink d="M24 20C24 18 25 17 27 17H73C75 17 76 18 76 20V34H24Z" />
      <Ink d="M30 20V32M35 20V32M40 20V32M45 20V32M50 20V32M55 20V32M60 20V32M65 20V32M70 20V32" width={0.9} strokeOpacity={0.45} />
      <Shine d="M33 38v10M33 80v4" opacity={0.6} />
      {/* One capsule that rolled out. */}
      <Wash color="rose" pool={false} d="M84 87H88C90 87 91 88.5 91 90C91 91.5 90 93 88 93H84Z" />
      <Wash color="white" pool={false} d="M84 87H80C78 87 77 88.5 77 90C77 91.5 78 93 80 93H84Z" />
      <Ink d="M80 87H88C90 87 91 88.5 91 90C91 91.5 90 93 88 93H80C78 93 77 91.5 77 90C77 88.5 78 87 80 87ZM84 87V93" width={1.1} />
    </>
  ),

  stethoscope: () => (
    <>
      <Ground rx={30} x={56} />
      {/* Metal ear tubes in a U, the soft ear tips at the top. */}
      <Tube color="stone" width={2.4} d="M34 16C30 26 32 40 46 50M66 16C70 26 68 40 54 50" />
      <Wash color="ink" opacity={0.8} pool={false} shift={0} d="M31 14C31 11 37 11 37 14C37 17 31 17 31 14ZM63 14C63 11 69 11 69 14C69 17 63 17 63 14Z" />
      {/* The rubber tube: joined at the Y, looping once, down to the chest piece. */}
      <Tube color="blue" width={4.6} d="M46 50C48 52 52 52 54 50M50 51C50 64 46 74 34 80C24 84 14 80 16 72C18 64 30 62 42 68C52 73 58 78 66 78" />
      <Wash color="grey" d="M48 48H52V54H48Z" pool={false} shift={0} />
      {/* The chest piece: a round drum with its bell rim. */}
      <Wash color="stone" d="M78 70C84 70 89 75 89 81C89 87 84 92 78 92C72 92 67 87 67 81C67 75 72 70 78 70Z" />
      <Ink d="M78 70C84 70 89 75 89 81C89 87 84 92 78 92C72 92 67 87 67 81C67 75 72 70 78 70Z" />
      <Wash color="white" pool={false} shift={0} d="M78 74C82 74 85 77 85 81C85 85 82 88 78 88C74 88 71 85 71 81C71 77 74 74 78 74Z" />
      <Ink d="M78 74C82 74 85 77 85 81C85 85 82 88 78 88C74 88 71 85 71 81C71 77 74 74 78 74Z" width={1.1} />
      <Shine d="M73 77c1-1.5 2.5-2.5 4-2.5" />
      <Shine d="M33 22c-1 5 0 10 2 14" opacity={0.5} />
    </>
  ),

  "get-well-card": () => (
    <>
      <Ground rx={34} />
      {/* A folded card standing open; the inside page shows at the right. */}
      <Wash color="stone" opacity={0.6} d="M72 14L90 22V86L74 90Z" />
      <Ink d="M72 14L90 22V86L74 90" />
      <Ink d="M78 34c4 0 6 1 8 2M78 42c3 0 5 1 8 2M78 50c4 0 6 1 6 1" width={0.9} strokeOpacity={0.5} />
      <Wash color="paper" d="M20 18L72 14L74 90L22 94Z" />
      <Wash color="sky" opacity={0.35} pool={false} d="M23 70L73 67L74 90L22 94Z" />
      <Ink d="M20 18L72 14L74 90L22 94Z" />
      {/* On the front: a smiling sun over a flower in a pot, and a big heart. */}
      <Wash color="lemon" d="M36 26C41 26 44 29 44 34C44 39 41 42 36 42C31 42 28 39 28 34C28 29 31 26 36 26Z" />
      <Ink d="M36 26C41 26 44 29 44 34C44 39 41 42 36 42C31 42 28 39 28 34C28 29 31 26 36 26Z" width={1.3} />
      <Ink d="M36 21v2.5M36 45v2.5M23 34h2.5M47 34h2.5M27 25l2 2M45 25l-2 2M27 43l2-2M45 43l-2-2" width={1.2} stroke={PIGMENT.ochre} />
      <Ink d="M33 33h.1M39 33h.1M33 37c2 1.5 4 1.5 6 0" width={1.3} />
      <Ink d="M56 52v18" width={1.4} stroke={PIGMENT.green} />
      <Wash color="green" pool={false} shift={0} d="M56 62C52 58 48 60 48 62C52 64 54 64 56 62Z" />
      <Wash color="rose" d="M56 42C59 42 61 44 62 46C64 48 62 51 60 52C60 55 57 56 55 55C52 56 50 54 50 52C48 50 49 47 51 46C52 44 54 42 56 42Z" />
      <Ink d="M56 42C59 42 61 44 62 46C64 48 62 51 60 52C60 55 57 56 55 55C52 56 50 54 50 52C48 50 49 47 51 46C52 44 54 42 56 42Z" width={1.2} />
      <Dot x={56} y={49} r={1.8} color="lemon" />
      <Wash color="sienna" d="M50 70H62L60 80H52Z" />
      <Ink d="M50 70H62L60 80H52Z" width={1.2} />
      <Wash color="red" d="M34 64C31 59 25 60 26 66C27 70 31 73 34 76C37 73 41 70 42 66C43 60 37 59 34 64Z" />
      <Ink d="M34 64C31 59 25 60 26 66C27 70 31 73 34 76C37 73 41 70 42 66C43 60 37 59 34 64Z" width={1.3} />
      <Shine d="M29 64c0-1 1-2 2-2" opacity={0.9} />
      {/* Handwriting along the bottom, too loopy to read. */}
      <Ink d="M28 86c2-3 3 1 5-1s2-3 4 0 3 1 5-1 3 2 5 0M52 84c2-2 3 1 5-1s3 1 5-1" width={1.1} strokeOpacity={0.7} />
    </>
  ),
};
