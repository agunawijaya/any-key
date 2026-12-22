import type { CSSProperties, ReactNode } from "react";
import { Dot, Ground, Ink, Shine, Wash, PIGMENT, type Pigment } from "../ink";
import type { ObjectArtMap } from "./types";

/*
 * The story worlds' things: the harbour, the music hall, the kitchen, the
 * garage, the rainforest, the football pitch, the market, the laboratory, the
 * circus, and a drawer of odds and ends. Same hand as the core set: wash
 * first, ink over it, highlights last, every drawing standing on y = 94.
 */

/*
 * The sprite's stylesheet gives every <g> inside an object a transform origin
 * at the object's foot, so its idle motion pivots there. A group that turns or
 * mirrors its own drawing, or blinks, must name its own origin or it would
 * swing around that foot instead.
 */
const FROM_BOX_CORNER: CSSProperties = { transformBox: "view-box", transformOrigin: "0 0" };
const FROM_OWN_CENTRE: CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };
const FROM_OWN_CORNER: CSSProperties = { transformBox: "fill-box", transformOrigin: "0 0" };
const FROM_OWN_FOOT: CSSProperties = { transformBox: "fill-box", transformOrigin: "50% 100%" };

/** An eye (or a pair) that blinks now and then. */
const Blink = ({ children }: { children: ReactNode }) => (
  <g className="wb-blink" style={FROM_OWN_CENTRE}>
    {children}
  </g>
);

/** A flag or a tail that flutters from its top-left corner. */
const Flutter = ({ children }: { children: ReactNode }) => (
  <g className="wb-sway" style={FROM_OWN_CORNER}>
    {children}
  </g>
);

/** A flame or a wisp of steam that leans gently from its foot. */
const Flicker = ({ children }: { children: ReactNode }) => (
  <g className="wb-sway-slow" style={FROM_OWN_FOOT}>
    {children}
  </g>
);

/** Turns a drawing about a point, for things that look better leaning than standing to attention. */
const Turned = ({ angle, x, y, children }: { angle: number; x: number; y: number; children: ReactNode }) => (
  <g transform={`rotate(${angle} ${x} ${y})`} style={FROM_BOX_CORNER}>
    {children}
  </g>
);

/** Draws its children reflected across the box's centre line, for things that match on both sides. */
const Mirrored = ({ children }: { children: ReactNode }) => (
  <g transform="matrix(-1 0 0 1 100 0)" style={FROM_BOX_CORNER}>
    {children}
  </g>
);

/** A pigment as it looks laid on paper, for strokes that must hide the ink beneath them. */
const onPaper = (color: Pigment) => `color-mix(in oklab, ${PIGMENT[color]} 84%, ${PIGMENT.paper})`;

/** A rod, pipe, cord or wire: an ink line with a pigment line inside it, so bent tubing reads as one solid piece. */
function Tube({ d, color, width = 5 }: { d: string; color: Pigment; width?: number }) {
  return (
    <>
      <path d={d} fill="none" stroke={PIGMENT.ink} strokeWidth={width + 2.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={onPaper(color)} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const pointAt = (cx: number, cy: number, radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return [round1(cx + radius * Math.cos(angle)), round1(cy + radius * Math.sin(angle))] as const;
};

/*
 * A hand never closes a circle perfectly. Round things are traced through
 * eight points whose distance from the centre drifts by a percent or two,
 * then smoothed into curves; `drift` picks a different wobble per object.
 */
const WOBBLE = [0.014, -0.012, 0.02, -0.018, 0.008, 0.016, -0.02, 0.004];

function roughRound(cx: number, cy: number, rx: number, ry = rx, drift = 0): string {
  const points = WOBBLE.map((_, i) => {
    const swell = 1 + WOBBLE[(i + drift) % WOBBLE.length];
    const angle = (i / WOBBLE.length) * Math.PI * 2;
    return [cx + rx * swell * Math.cos(angle), cy + ry * swell * Math.sin(angle)];
  });
  const at = (i: number) => points[(i + points.length) % points.length];
  let d = `M${round1(points[0][0])} ${round1(points[0][1])}`;
  for (let i = 0; i < points.length; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${round1(c1[0])} ${round1(c1[1])} ${round1(c2[0])} ${round1(c2[1])} ${round1(p2[0])} ${round1(p2[1])}`;
  }
  return `${d}Z`;
}

/** Spokes from a hub out to a rim, for wheels. */
function spokes(cx: number, cy: number, inner: number, outer: number, count: number, offset = 0): string {
  return Array.from({ length: count }, (_, i) => {
    const degrees = offset + (360 / count) * i;
    const [x1, y1] = pointAt(cx, cy, inner, degrees);
    const [x2, y2] = pointAt(cx, cy, outer, degrees);
    return `M${x1} ${y1}L${x2} ${y2}`;
  }).join("");
}

/*
 * The football's panels, worked out from the real ball: a black pentagon in
 * the middle, a seam running out from each of its corners to the next
 * pentagon, and a seam joining neighbouring pentagons across the white
 * hexagons between them.
 */
const FOOTBALL = (() => {
  const centre = { x: 50, y: 59 };
  const corners = (cx: number, cy: number, radius: number, firstDegrees: number) =>
    Array.from({ length: 5 }, (_, i) => pointAt(cx, cy, radius, firstDegrees + 72 * i));
  const outline = (points: readonly (readonly [number, number])[]) => `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;

  const middle = corners(centre.x, centre.y, 10, -90);
  const outer = middle.map((_, k) => {
    const towards = -90 + 72 * k;
    const [ox, oy] = pointAt(centre.x, centre.y, 26.5, towards);
    return corners(ox, oy, 7.5, towards + 180);
  });
  const radials = middle.map(([x, y], k) => `M${x} ${y}L${outer[k][0][0]} ${outer[k][0][1]}`).join("");
  const joins = outer.map((pentagon, k) => {
    const next = outer[(k + 1) % 5];
    return `M${pentagon[4][0]} ${pentagon[4][1]}L${next[1][0]} ${next[1][1]}`;
  });
  return { panels: [outline(middle), ...outer.map(outline)].join(""), seams: radials + joins.join("") };
})();

/*
 * The scallop's fan: a row of shallow bumps along an arc, with a rib running
 * from every dip between them down to the hinge.
 */
const SCALLOP = (() => {
  const bumps = 9;
  const [from, to] = [194, 346];
  const step = (to - from) / bumps;
  const dips = Array.from({ length: bumps + 1 }, (_, i) => pointAt(50, 64, 35, from + step * i));
  let edge = `M45 86L${dips[0][0]} ${dips[0][1]}`;
  for (let i = 0; i < bumps; i++) {
    const [qx, qy] = pointAt(50, 64, 42, from + step * (i + 0.5));
    edge += `Q${qx} ${qy} ${dips[i + 1][0]} ${dips[i + 1][1]}`;
  }
  const ribs = dips
    .slice(1, -1)
    .map(([x, y]) => `M50 86L${x} ${y}`)
    .join("");
  return { edge: `${edge}L55 86Z`, ribs };
})();

/** A tyre's tread: short notches all the way round its outer edge. */
const TREAD = spokes(50, 56, 32.5, 37.5, 28, 4);

export const SET_B: ObjectArtMap = {
  /* ---------------- The harbour ---------------- */

  boat: () => (
    <>
      <Ground rx={38} />
      <Ink d="M6 93c4-3 8-3 12 0s8 3 12 0M68 93c4-3 8-3 12 0s8 3 12 0" width={1.2} strokeOpacity={0.55} />
      {/* The mainsail fills out behind the mast, the jib in front of it, both bellied by a following wind. */}
      <Wash color="white" d="M46 12c-12 16-21 34-26 56h26z" />
      <Wash color="red" opacity={0.7} pool={false} d="M23 56h23v7H21.5z" />
      <Ink d="M46 12c-12 16-21 34-26 56h26M30 40c5 1 10 1 16 0" />
      <Wash color="white" d="M52 20c10 12 18 28 22 46H52z" />
      <Ink d="M52 20c10 12 18 28 22 46H52" />
      <Ink d="M49 8v64" width={2.6} />
      <Flutter>
        <Wash color="red" shift={0.6} d="M50 8l11 3-11 4z" />
        <Ink d="M50 8l11 3-11 4" width={1.2} />
      </Flutter>
      {/* The hull: a red belly with a cream stripe and round portholes. */}
      <Wash color="red" d="M8 70h84c-2 11-10 20-23 21H31C19 90 11 82 8 70z" />
      <Wash color="white" pool={false} d="M10 76h80c-.6 2-1.4 4-2.2 6H12.4c-1-2-1.8-4-2.4-6z" />
      <Ink d="M8 70h84c-2 11-10 20-23 21H31C19 90 11 82 8 70zM10.5 76.5h79" />
      <circle cx={38} cy={84} r={2.3} fill={PIGMENT.sky} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <circle cx={50} cy={84.5} r={2.3} fill={PIGMENT.sky} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <circle cx={62} cy={84} r={2.3} fill={PIGMENT.sky} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <Shine d="M70 86c6-1 11-5 14-10" />
    </>
  ),

  anchor: () => (
    <>
      <Ground rx={30} />
      {/* A ring to tie it by, a crossbar near the top, and the curved arms with their arrowhead flukes. */}
      <Wash color="grey" fillRule="evenodd" d="M50 5c5 0 8.5 3.5 8.5 8s-3.5 8.5-8.5 8.5-8.5-3.5-8.5-8.5S45 5 50 5zm0 4c-2.5 0-4.5 2-4.5 4.5S47.5 18 50 18s4.5-2 4.5-4.5S52.5 9 50 9z" />
      <Wash color="grey" d="M46.5 21h7v64h-7z" />
      <Wash color="grey" d="M31 28h38c2 0 3 1.4 3 3.2S71 34.5 69 34.5H31c-2 0-3-1.4-3-3.3S29 28 31 28z" />
      <Wash color="grey" d="M15 60c1 20 17 33 35 33s34-13 35-33l-7 3c-2 14-14 22-28 22S24 77 22 63z" />
      <Wash color="grey" d="M8 67l7-16 10 13zM92 67l-7-16-10 13z" />
      <Ink d="M50 5c5 0 8.5 3.5 8.5 8s-3.5 8.5-8.5 8.5-8.5-3.5-8.5-8.5S45 5 50 5zM50 9c-2.5 0-4.5 2-4.5 4.5S47.5 18 50 18s4.5-2 4.5-4.5S52.5 9 50 9z" width={1.5} />
      <Ink d="M46.5 21.5v6.5M53.5 21.5v6.5M46.5 34.5V84M53.5 34.5V84" />
      <Ink d="M31 28h38c2 0 3 1.4 3 3.2S71 34.5 69 34.5H31c-2 0-3-1.4-3-3.3S29 28 31 28z" />
      <Ink d="M22 63c2 14 14 22 28 22s26-8 28-22M15 60c1 20 17 33 35 33s34-13 35-33M8 67l7-16 10 13-3-1M92 67l-7-16-10 13 3-1M15 60l-7 7M85 60l7 7" />
      {/* A bit of rope still knotted through the ring, as if it has just come up from the seabed. */}
      <Tube color="ochre" width={2.2} d="M45 15c-8 4-12 12-10 20 2 6-2 10-8 12" />
      <Shine d="M52 40v30" opacity={0.6} />
      <Shine d="M27 76c5 6 11 10 18 11" opacity={0.5} />
    </>
  ),

  crab: () => (
    <>
      <Ground rx={36} />
      {/* Three legs a side, bent at the knee, on tiptoe. */}
      <Tube color="red" width={3} d="M30 74l-13 3-7 12M32 79l-9 8-4 7M37 82l-5 6-1 6" />
      <Mirrored>
        <Tube color="red" width={3} d="M30 74l-13 3-7 12M32 79l-9 8-4 7M37 82l-5 6-1 6" />
      </Mirrored>
      {/* Arms raised and big pincers open, the crab's whole personality. */}
      <Tube color="red" width={4} d="M32 66c-6-4-10-10-11-18" />
      <Mirrored>
        <Tube color="red" width={4} d="M32 66c-6-4-10-10-11-18" />
      </Mirrored>
      <Wash color="red" d="M9 39c-2-9 4-16 12-16 4 0 7 2 9 5l-8 5 9 1c0 7-5 11-12 11-5 0-9-2-10-6z" />
      <Ink d="M9 39c-2-9 4-16 12-16 4 0 7 2 9 5l-8 5 9 1c0 7-5 11-12 11-5 0-9-2-10-6z" />
      <Mirrored>
        <Wash color="red" d="M9 39c-2-9 4-16 12-16 4 0 7 2 9 5l-8 5 9 1c0 7-5 11-12 11-5 0-9-2-10-6z" />
        <Ink d="M9 39c-2-9 4-16 12-16 4 0 7 2 9 5l-8 5 9 1c0 7-5 11-12 11-5 0-9-2-10-6z" />
      </Mirrored>
      {/* The shell: wide and shallow, a little paler on top where the sun catches it. */}
      <Wash color="red" d="M19 71c0-12 13-21 31-21s31 9 31 21c0 10-13 16-31 16S19 81 19 71z" />
      <Wash color="orange" opacity={0.55} pool={false} d="M27 64c5-6 13-9 23-9s18 3 23 9c-6-2-14-3-23-3s-17 1-23 3z" />
      <Ink d="M19 71c0-12 13-21 31-21s31 9 31 21c0 10-13 16-31 16S19 81 19 71z" />
      <Ink d="M44 51l-3-10M56 51l3-10" width={1.6} />
      <circle cx={41} cy={39} r={4.6} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.4} />
      <circle cx={59} cy={39} r={4.6} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.4} />
      <Blink>
        <Dot x={42} y={39.5} r={2.1} />
        <Dot x={60} y={39.5} r={2.1} />
      </Blink>
      <Ink d="M44 72c4 4 8 4 12 0" width={1.5} />
      <Wash color="rose" opacity={0.6} pool={false} shift={0} d="M31 70a3.5 2.2 0 1 0 7 0 3.5 2.2 0 1 0-7 0zM62 70a3.5 2.2 0 1 0 7 0 3.5 2.2 0 1 0-7 0z" />
    </>
  ),

  fish: () => (
    <>
      <Ground rx={32} />
      {/* A forked tail and a fin on its back, so it reads as a fish even as a tiny shape. */}
      <Wash color="orange" d="M22 66L5 51c3 6 4 10 3 15 1 5 0 9-3 15z" />
      <Ink d="M22 66L5 51c3 6 4 10 3 15 1 5 0 9-3 15z" />
      <Wash color="orange" d="M38 52c3-9 14-15 26-13-2 4-3 8-2 12" />
      <Ink d="M38 52c3-9 14-15 26-13-2 4-3 8-2 12M44 48c3-3 7-5 11-6" />
      <Wash color="blue" d="M19 66c10-15 32-23 52-16 9 3 16 9 22 16-6 7-13 13-22 16-20 7-42-1-52-16z" />
      <Wash color="sky" opacity={0.75} pool={false} d="M24 70c14 9 36 13 58 5-4 4-8 6-11 7-20 6-36 0-47-12z" />
      <Ink d="M19 66c10-15 32-23 52-16 9 3 16 9 22 16-6 7-13 13-22 16-20 7-42-1-52-16z" />
      {/* Scales as little rows of arcs; the gill line where the head starts. */}
      <Ink d="M34 60c2 2 2 5 0 7M42 57c2 2 2 5 0 7M50 56c2 2 2 5 0 7M58 57c2 2 2 5 0 7M38 67c2 2 2 5 0 7M46 66c2 2 2 5 0 7M54 66c2 2 2 5 0 7M62 65c2 2 2 5 0 7" width={1} strokeOpacity={0.5} />
      <Ink d="M71 54c-4 6-4 18 0 25" width={1.4} />
      <Wash color="orange" d="M56 73c5 2 9 7 8 12-5-1-9-6-9-11z" />
      <Ink d="M56 73c5 2 9 7 8 12-5-1-9-6-9-11z" width={1.3} />
      <circle cx={80} cy={62} r={4.2} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.3} />
      <Blink>
        <Dot x={81} y={62.3} r={2.1} />
      </Blink>
      <Ink d="M93 67c-2 1-4 1-6 0" width={1.4} />
      <Shine d="M44 51c7-3 15-3 21-1" />
    </>
  ),

  seashell: () => (
    <>
      <Ground rx={34} />
      {/* A scallop: a fan of ribs ending in a wavy edge, and two small ears at the hinge. */}
      <Wash color="rose" d={SCALLOP.edge} />
      <Wash color="orange" opacity={0.45} pool={false} d="M50 84L22 50c8-10 18-15 28-15s20 5 28 15z" />
      <Ink d={SCALLOP.edge} />
      <Ink d={SCALLOP.ribs} width={1.2} strokeOpacity={0.7} />
      <Wash color="rose" d="M34 82h32l-3 10H37z" />
      <Ink d="M34 82h32l-3 10H37zM45 82v10M55 82v10" width={1.5} />
      <Ink d="M24 50c2 2 4 2 6 1M40 39c2 2 4 2 6 1M60 40c2 2 4 2 6 1M71 52c2 2 4 2 6 1" width={1} strokeOpacity={0.45} />
      <Shine d="M30 46c5-6 11-9 17-10" />
    </>
  ),

  /* ---------------- The music hall ---------------- */

  drum: () => (
    <>
      <Ground rx={36} />
      {/* A side drum: red shell, gold hoops, cords zigzagging between them, a pale skin on top. */}
      <Wash color="red" d="M16 40v40c0 7 15 12 34 12s34-5 34-12V40c0 7-15 12-34 12S16 47 16 40z" />
      <Tube color="white" width={1.6} d="M21 52l7 26 7-24 8 25 7-25 7 25 8-25 7 24 7-26" />
      <Wash color="ochre" d="M16 40v5c0 7 15 12 34 12s34-5 34-12v-5c0 7-15 12-34 12S16 47 16 40z" />
      <Wash color="ochre" d="M16 76v4c0 7 15 12 34 12s34-5 34-12v-4c0 7-15 12-34 12S16 83 16 76z" />
      <Wash color="white" d="M16 40c0-7 15-12 34-12s34 5 34 12-15 12-34 12S16 47 16 40z" />
      <Ink d="M16 40v40c0 7 15 12 34 12s34-5 34-12V40M16 40c0-7 15-12 34-12s34 5 34 12-15 12-34 12S16 47 16 40zM16 45c0 7 15 12 34 12s34-5 34-12M16 76c0 7 15 12 34 12s34-5 34-12" />
      {/* Two sticks crossed on the skin, waiting for the next beat. */}
      <Tube color="ochre" width={3} d="M28 42L64 10M72 42L38 9" />
      <circle cx={64.5} cy={9.5} r={3.4} fill={PIGMENT.ochre} stroke={PIGMENT.ink} strokeWidth={1.4} />
      <circle cx={37.5} cy={8.5} r={3.4} fill={PIGMENT.ochre} stroke={PIGMENT.ink} strokeWidth={1.4} />
      <Shine d="M22 60v14" />
    </>
  ),

  trumpet: () => (
    <>
      <Ground rx={38} />
      {/* The tubing loops back under the valves before it flares into the bell. */}
      <Tube color="ochre" width={5} d="M60 64c7 0 7 15-1 15H31c-8 0-8-15 0-15" />
      <Tube color="ochre" width={6} d="M13 61H62" />
      <Wash color="ochre" d="M34 47h6v30h-6zM42 47h6v30h-6zM50 47h6v30h-6z" />
      <Ink d="M34 47h6v30h-6zM42 47h6v30h-6zM50 47h6v30h-6z" width={1.4} />
      <Wash color="lemon" d="M33 43h8v4h-8zM41 43h8v4h-8zM49 43h8v4h-8z" />
      <Ink d="M33 43h8v4h-8zM41 43h8v4h-8zM49 43h8v4h-8z" width={1.3} />
      <circle cx={37} cy={40} r={2.6} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.3} />
      <circle cx={45} cy={40} r={2.6} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.3} />
      <circle cx={53} cy={40} r={2.6} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={1.3} />
      {/* The bell, wide and bright, its open mouth facing right. */}
      <Wash color="ochre" d="M58 58c12 0 22-6 30-15 2 8 2 32 0 40-8-9-18-15-30-15z" />
      <Ink d="M58 58c12 0 22-6 30-15M58 64c12 0 22 6 30 15" />
      <Wash color="lemon" d="M88 42c3 0 5 9 5 20s-2 20-5 20-4-9-4-20 1-20 4-20z" />
      <Wash color="sienna" opacity={0.6} pool={false} shift={0} d="M88.5 50c1.5 0 2.5 5 2.5 12s-1 12-2.5 12-2-5-2-12 .5-12 2-12z" />
      <Ink d="M88 42c3 0 5 9 5 20s-2 20-5 20-4-9-4-20 1-20 4-20z" />
      <Wash color="grey" d="M6 57c3 0 5 2 7 3v3c-2 1-4 3-7 3z" />
      <Ink d="M6 57c3 0 5 2 7 3v3c-2 1-4 3-7 3z" width={1.4} />
      <Shine d="M66 57c7-1 13-4 18-8" />
      <Shine d="M18 59h12" opacity={0.6} />
    </>
  ),

  guitar: () => (
    <>
      <Ground rx={26} />
      <Turned angle={14} x={50} y={92}>
        {/* Headstock with tuning pegs, then the long neck with its frets. */}
        <Wash color="sienna" d="M44.5 2h11l-1.5 12h-8z" />
        <Ink d="M44.5 2h11l-1.5 12h-8z" width={1.4} />
        <Ink d="M44.5 5h-3M44.8 9.5h-3M55.5 5h3M55.2 9.5h3" width={2.2} />
        <Wash color="brown" d="M46.5 14h7l.5 30h-8z" />
        <Ink d="M46.5 14h7l.5 30h-8zM46.4 20h7.2M46.3 26h7.4M46.2 32h7.6M46.1 38h7.8" width={1.2} />
        {/* The body: two round bouts pinched at the waist, with the sound hole between them. */}
        <Wash color="ochre" d="M50 36c-10 0-17 5-17 13 0 5 3 8 3 11 0 3-6 6-6 15 0 11 9 18 20 18s20-7 20-18c0-9-6-12-6-15 0-3 3-6 3-11 0-8-7-13-17-13z" />
        <Wash color="sienna" opacity={0.35} pool={false} d="M57 66c4 3 7 8 6 15-1 5-5 8-9 10 4-6 5-15 3-25z" />
        <Ink d="M50 36c-10 0-17 5-17 13 0 5 3 8 3 11 0 3-6 6-6 15 0 11 9 18 20 18s20-7 20-18c0-9-6-12-6-15 0-3 3-6 3-11 0-8-7-13-17-13z" />
        <Wash color="brown" d="M46 40h8v11h-8z" />
        <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M50 52.5a6 6 0 1 0 .1 0z" />
        <Ink d="M50 50.5a8 8 0 1 0 .1 0z" width={1.1} />
        <Wash color="brown" d="M41 78h18v4H41z" />
        <Ink d="M41 78h18v4H41z" width={1.3} />
        <Ink d="M48.5 13v66M50 13v66M51.5 13v66" width={0.55} strokeOpacity={0.85} />
        <Shine d="M36 70c-1 6 1 12 5 15" />
      </Turned>
    </>
  ),

  violin: () => (
    <>
      <Ground rx={24} />
      <Turned angle={-12} x={50} y={90}>
        {/* The scroll curled at the very top, pegs sticking out of the pegbox. */}
        <Wash color="sienna" d="M50 2c3 0 5 2 5 4.5S53 11 50 11s-5-2-5-4.5S47 2 50 2z" />
        <Ink d="M50 2c3 0 5 2 5 4.5S53 11 50 11s-5-2-5-4.5S47 2 50 2zM50 6.5c0-1.5 1.5-1.5 1.5 0S50 8 49 7" width={1.2} />
        <Wash color="sienna" d="M46.5 10h7v8h-7z" />
        <Ink d="M46.5 10h7v8h-7zM46.5 12.5h-4M53.5 15.5h4M46.5 15.5h-4M53.5 12.5h4" width={1.4} />
        <Wash color="sienna" d="M47.5 18h5v12h-5z" />
        {/* The body: a narrow upper bout, the C-shaped waist, a broad lower bout. */}
        <Wash color="orange" d="M50 30C40 30 34 33 34 39 34 44 37 46 40 48 40 50 38 52 41 54 38 57 40 58 40 60 35 62 32 67 32 74 32 83 40 89 50 89 60 89 68 83 68 74 68 67 65 62 60 60 60 58 62 57 59 54 62 52 60 50 60 48 63 46 66 44 66 39 66 33 60 30 50 30Z" />
        <Wash color="sienna" opacity={0.4} pool={false} d="M58 64c5 3 7 7 7 11 0 6-4 10-9 12 3-7 4-15 2-23z" />
        <Ink d="M50 30C40 30 34 33 34 39 34 44 37 46 40 48 40 50 38 52 41 54 38 57 40 58 40 60 35 62 32 67 32 74 32 83 40 89 50 89 60 89 68 83 68 74 68 67 65 62 60 60 60 58 62 57 59 54 62 52 60 50 60 48 63 46 66 44 66 39 66 33 60 30 50 30Z" />
        <Ink d="M47.5 18h5v12h-5" width={1.4} />
        {/* A dark fingerboard, the two f-holes either side of the bridge, the tailpiece below. */}
        <Wash color="ink" opacity={0.78} pool={false} shift={0.5} d="M47.5 22h5l1.2 40h-7.4z" />
        <Ink d="M42.5 56c-2 3 2 6 0 9s-2 6 0 8M57.5 56c2 3-2 6 0 9s2 6 0 8" width={1.4} />
        <Dot x={42.5} y={55.5} r={1.1} />
        <Dot x={42.5} y={73.5} r={1.1} />
        <Dot x={57.5} y={55.5} r={1.1} />
        <Dot x={57.5} y={73.5} r={1.1} />
        <Ink d="M44.5 67c4-1.6 7-1.6 11 0" width={1.6} />
        <Wash color="ink" opacity={0.8} pool={false} shift={0.5} d="M46.5 75h7l-1 11h-5z" />
        <Ink d="M48.8 18v58M51.2 18v58" width={0.55} strokeOpacity={0.8} />
        <Shine d="M37 68c-1 6 1 11 5 14" />
        <Shine d="M38 37c2-3 5-4 8-4" opacity={0.6} />
      </Turned>
    </>
  ),

  maracas: () => (
    <>
      <Ground rx={24} />
      {/* Little lines of shake beside the head. */}
      <Ink d="M70 18c4 3 6 8 6 13M77 14c3 3 5 7 5 11M8 52c-2 4-2 8 0 12" width={1.3} strokeOpacity={0.55} />
      <Turned angle={-24} x={52} y={92}>
        <Wash color="ochre" d="M46.5 60h7l1 28c0 3-2 5-4.5 5s-4.5-2-4.5-5z" />
        <Ink d="M46.5 60h7l1 28c0 3-2 5-4.5 5s-4.5-2-4.5-5zM46.2 80h8.6" width={1.5} />
        {/* An egg of a head painted with a zigzag band and dots, like a market-stall maraca. */}
        <Wash color="red" d="M50 8c-13 0-22 12-22 27s9 27 22 27 22-12 22-27S63 8 50 8z" />
        <Wash color="lemon" pool={false} d="M29 32l6 6 7-6 8 6 8-6 7 6 6-6v7l-6 6-7-6-8 6-8-6-7 6-6-6z" />
        <Ink d="M50 8c-13 0-22 12-22 27s9 27 22 27 22-12 22-27S63 8 50 8z" />
        <Ink d="M29 32l6 6 7-6 8 6 8-6 7 6 6-6M29.5 40l5.5 5 7-6 8 6 8-6 7 6 5.5-5" width={1.1} />
        <Dot x={40} y={21} r={2} color="teal" />
        <Dot x={51} y={17} r={2} color="teal" />
        <Dot x={61} y={22} r={2} color="teal" />
        <Dot x={44} y={53} r={2} color="teal" />
        <Dot x={56} y={53} r={2} color="teal" />
        <Shine d="M35 22c2-5 6-8 10-9" />
      </Turned>
    </>
  ),

  /* ---------------- The kitchen ---------------- */

  teacup: () => (
    <>
      <Ground rx={40} />
      <Flicker>
        <Ink d="M40 32c-4-5 4-8 0-14M52 30c-4-6 4-9 0-16" width={1.4} strokeOpacity={0.45} />
      </Flicker>
      {/* The saucer first, the cup sitting in its hollow. */}
      <Wash color="sky" d="M10 86c0-4 18-7 40-7s40 3 40 7-18 8-40 8-40-4-40-8z" />
      <Ink d="M10 86c0-4 18-7 40-7s40 3 40 7-18 8-40 8-40-4-40-8zM28 85c6 2 14 3 22 3s16-1 22-3" width={1.5} />
      <Tube color="white" width={4} d="M75 54c9-3 14 2 12 9-1 6-7 9-13 9" />
      <Wash color="white" d="M20 46c0 20 11 38 28 38s28-18 28-38z" />
      <Wash color="sky" opacity={0.85} pool={false} d="M21 55h54c-.6 3-1.4 6-2.4 8H23.4c-1-2-1.8-5-2.4-8z" />
      <Dot x={30} y={59} r={1.4} color="rose" />
      <Dot x={40} y={59.5} r={1.4} color="rose" />
      <Dot x={50} y={59.6} r={1.4} color="rose" />
      <Dot x={60} y={59.5} r={1.4} color="rose" />
      <Dot x={69} y={59} r={1.4} color="rose" />
      <Ink d="M20 46c0 20 11 38 28 38s28-18 28-38" />
      {/* Tea right up to the rim. */}
      <Wash color="white" d="M20 46c0-4 13-7 28-7s28 3 28 7-13 7-28 7-28-3-28-7z" />
      <Wash color="sienna" pool={false} shift={0} d="M23 47c0-3 11-5 25-5s25 2 25 5-11 5-25 5-25-2-25-5z" />
      <Ink d="M20 46c0-4 13-7 28-7s28 3 28 7-13 7-28 7-28-3-28-7z" />
      <Shine d="M26 64c2 6 5 11 9 14" />
    </>
  ),

  spoon: () => (
    <>
      <Ground rx={30} />
      <Turned angle={40} x={50} y={52}>
        {/* A wooden spoon: a deep oval bowl, a long handle with a hole to hang it by. */}
        <Wash color="ochre" d="M50 3c-9 0-15 9-15 20s6 19 12 21l.5 52c0 2 1 3 2.5 3s2.5-1 2.5-3l.5-52c6-2 12-10 12-21S59 3 50 3z" />
        <Wash color="sienna" opacity={0.45} pool={false} shift={0.5} d="M50 8c-6 0-10 7-10 15s4 14 10 14 10-6 10-14-4-15-10-15z" />
        <Ink d="M50 3c-9 0-15 9-15 20s6 19 12 21l.5 52c0 2 1 3 2.5 3s2.5-1 2.5-3l.5-52c6-2 12-10 12-21S59 3 50 3z" />
        <Ink d="M50 8c-6 0-10 7-10 15s4 14 10 14 10-6 10-14-4-15-10-15z" width={1.2} />
        <circle cx={50} cy={90} r={1.4} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1} />
        <Ink d="M49 50c.5 8-.5 16 .4 24M51 56c.3 6 0 12 .3 18" width={0.9} strokeOpacity={0.5} />
        <Shine d="M44 14c-2 4-2 9 0 13" />
      </Turned>
    </>
  ),

  "frying-pan": () => (
    <>
      <Ground rx={40} />
      {/* The handle reaches out to the right, with a hole to hang it on its hook. */}
      <Wash color="brown" d="M72 70l22-13c2-1 4 0 4 2s-1 3-2 4L76 78z" />
      <Ink d="M72 70l22-13c2-1 4 0 4 2s-1 3-2 4L76 78" />
      <circle cx={93.2} cy={59.5} r={1.4} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1} />
      {/* The pan seen from above and a little to the side: a dark rim, the walls, the flat floor. */}
      <Wash color="grey" d="M8 70v6c0 7 15 13 34 13s34-6 34-13v-6c0 7-15 13-34 13S8 77 8 70z" />
      <Wash color="ink" opacity={0.7} d="M8 70c0-7 15-12 34-12s34 5 34 12-15 12-34 12S8 77 8 70z" />
      <Wash color="grey" opacity={0.75} pool={false} d="M14 71c0-5 12-9 28-9s28 4 28 9-12 9-28 9-28-4-28-9z" />
      <Ink d="M8 70v6c0 7 15 13 34 13s34-6 34-13v-6M8 70c0-7 15-12 34-12s34 5 34 12-15 12-34 12S8 77 8 70z" />
      {/* An egg frying in it, the yolk sitting up proud. */}
      <Wash color="white" pool={false} shift={0.4} d="M24 71c-2-5 6-8 12-7 4-3 12-3 16 1 6 0 10 4 6 8-2 4-10 5-16 4-8 2-18 0-18-6z" />
      <Ink d="M24 71c-2-5 6-8 12-7 4-3 12-3 16 1 6 0 10 4 6 8-2 4-10 5-16 4-8 2-18 0-18-6z" width={1.2} />
      <Wash color="lemon" shift={0.3} d="M42 70a5 4 0 1 0 .1 0z" />
      <Ink d="M42 70a5 4 0 1 0 .1 0z" width={1.2} />
      <Shine d="M39.5 71.5c.8-1 2-1.5 3-1.5" opacity={0.9} />
      <Ink d="M30 54c-1-3 1-5 0-8M50 52c-1-3 1-5 0-8M66 55c-1-3 1-5 0-8" width={1.1} strokeOpacity={0.4} />
    </>
  ),

  lemon: () => (
    <>
      <Ground rx={34} />
      <Turned angle={-12} x={50} y={64}>
        {/* Fat in the middle, a little nub at each end: the shape that makes it a lemon and not an egg. */}
        <Wash color="lemon" d="M7 64c2-3 5-4 7-3 5-12 18-19 36-19s31 7 36 19c2-1 5 0 7 3-2 3-5 4-7 3-5 12-18 19-36 19S19 79 14 67c-2 1-5 0-7-3z" />
        <Wash color="ochre" opacity={0.4} pool={false} d="M24 76c8 6 18 8 28 8s20-3 26-9c-8 3-17 4-26 4s-20-1-28-3z" />
        <Ink d="M7 64c2-3 5-4 7-3 5-12 18-19 36-19s31 7 36 19c2-1 5 0 7 3-2 3-5 4-7 3-5 12-18 19-36 19S19 79 14 67c-2 1-5 0-7-3z" />
        <Dot x={34} y={58} r={0.8} color="ochre" />
        <Dot x={46} y={54} r={0.8} color="ochre" />
        <Dot x={58} y={57} r={0.8} color="ochre" />
        <Dot x={66} y={66} r={0.8} color="ochre" />
        <Dot x={40} y={70} r={0.8} color="ochre" />
        <Dot x={54} y={73} r={0.8} color="ochre" />
        <Dot x={28} y={67} r={0.8} color="ochre" />
        <Shine d="M30 52c6-4 13-5 20-5" />
      </Turned>
      <Wash color="green" d="M89 52c-1-9-9-15-18-14 1 8 9 14 18 14z" />
      <Ink d="M89 52c-1-9-9-15-18-14 1 8 9 14 18 14zM87 50c-4-4-8-7-13-9" width={1.4} />
    </>
  ),

  cookie: () => (
    <>
      <Ground rx={32} />
      {/* A round cookie with a bite taken out of its shoulder. */}
      <Wash color="ochre" d="M61 29C42 24 20 34 17 56 15 76 30 93 50 93 70 93 85 78 83 60 83 57 83 54 82 51c-6 1-10-3-9-8-5 0-8-4-7-8-4-1-6-4-5-6z" />
      <Wash color="sienna" opacity={0.35} pool={false} d="M22 70c4 12 14 20 28 20 10 0 18-4 24-12-8 6-18 8-28 6-10-2-18-7-24-14z" />
      <Ink d="M61 29C42 24 20 34 17 56 15 76 30 93 50 93 70 93 85 78 83 60 83 57 83 54 82 51c-6 1-10-3-9-8-5 0-8-4-7-8-4-1-6-4-5-6z" />
      {/* Chocolate chips scattered unevenly, a couple of cracks, crumbs where the bite was. */}
      <Wash color="brown" opacity={0.95} shift={0.4} d="M32 46l4-2 3 3-2 4-4-1zM52 40l4-1 2 3-3 3-4-2zM28 64l4-2 3 3-2 4-4 0zM46 58l5-1 2 4-3 3-4-2zM64 62l4-1 2 4-3 2-4-2zM40 78l4-1 2 3-3 3-4-1zM58 80l4-2 3 3-2 3-4 0zM70 46l3-1 2 3-2 2-3-1z" />
      <Ink d="M24 56l4 2M56 50l3 3M52 70l-3 3" width={1} strokeOpacity={0.5} />
      <Dot x={87} y={44} r={1.1} color="ochre" />
      <Dot x={81} y={38} r={0.8} color="ochre" />
      <Dot x={90} y={52} r={0.9} color="ochre" />
    </>
  ),

  /* ---------------- The garage ---------------- */

  tyre: () => (
    <>
      <Ground rx={34} />
      {/* A chunky rubber tyre round a silver wheel, notched with tread all the way round. */}
      <Wash color="ink" opacity={0.78} fillRule="evenodd" d={`${roughRound(50, 56, 37, 37, 2)}${roughRound(50, 56, 19, 19, 5)}`} />
      <Ink d={roughRound(50, 56, 37, 37, 2)} />
      <Ink d={TREAD} width={1.3} stroke={PIGMENT.stone} strokeOpacity={0.55} />
      <Ink d={roughRound(50, 56, 27, 27, 1)} width={1} stroke={PIGMENT.stone} strokeOpacity={0.5} />
      <Wash color="grey" d={roughRound(50, 56, 19, 19, 5)} />
      <Wash color="stone" pool={false} d={roughRound(50, 56, 9, 9, 3)} />
      <Ink d={`${roughRound(50, 56, 19, 19, 5)}${roughRound(50, 56, 9, 9, 3)}`} width={1.5} />
      <Dot x={50} y={51} r={1.5} />
      <Dot x={54.8} y={54.5} r={1.5} />
      <Dot x={53} y={60} r={1.5} />
      <Dot x={47} y={60} r={1.5} />
      <Dot x={45.2} y={54.5} r={1.5} />
      <Shine d="M24 40c5-9 13-15 23-17" opacity={0.5} />
    </>
  ),

  spanner: () => (
    <>
      <Ground rx={34} />
      <Turned angle={-35} x={50} y={64}>
        {/* An open jaw at one end, a closed ring with a six-sided hole at the other. */}
        <Wash color="grey" d="M26 60.5h48c1 0 2 1.5 2 3.5s-1 3.5-2 3.5H26c-1 0-2-1.5-2-3.5s1-3.5 2-3.5z" />
        <Wash color="grey" d="M73 58c3-6 9-9 15-8 4 1 7 3 8 6l-9 4.5v7l9 4.5c-1 3-4 5-8 6-6 1-12-2-15-8z" />
        <Wash color="grey" fillRule="evenodd" d="M28 58c-3-5-8-8-13-7-6 1-10 7-9 13s7 10 13 9c5-1 8-4 9-9zM12 64l2.5-4.3h5l2.5 4.3-2.5 4.3h-5z" />
        <Ink d="M28 60.5h45M28 67.5h45M73 58c3-6 9-9 15-8 4 1 7 3 8 6l-9 4.5v7l9 4.5c-1 3-4 5-8 6-6 1-12-2-15-8M28 58c-3-5-8-8-13-7-6 1-10 7-9 13s7 10 13 9c5-1 8-4 9-9M12 64l2.5-4.3h5l2.5 4.3-2.5 4.3h-5z" />
        <Ink d="M32 64h36" width={1} strokeOpacity={0.45} />
        <Shine d="M34 62h30" opacity={0.6} />
        <Shine d="M78 55c2-2 5-3 8-3" opacity={0.6} />
      </Turned>
    </>
  ),

  "toy-car": () => (
    <>
      <Ground rx={40} />
      {/* A wind-up key in the roof, because this one is a toy. */}
      <Ink d="M56 49v-6" width={2} />
      <Wash color="ochre" shift={0.6} d="M56 43c-6-1-9-7-4-9 3-1 4 4 4 9zM56 43c6-1 9-7 4-9-3-1-4 4-4 9z" />
      <Ink d="M56 43c-6-1-9-7-4-9 3-1 4 4 4 9zM56 43c6-1 9-7 4-9-3-1-4 4-4 9z" width={1.3} />
      {/* A round little body with a bubble cabin and two big wheels. */}
      <Wash color="red" d="M8 80c0-8 4-13 12-14l12-2c5-10 12-15 22-15h12c9 0 15 6 19 14l7 1c6 1 9 6 9 12v5c0 2-1 3-3 3H11c-2 0-3-1-3-3z" />
      <Wash color="sky" d="M37 64c3-6 8-10 16-10h6v10zM62 54h4c5 0 9 4 12 10H62z" />
      <Ink d="M8 80c0-8 4-13 12-14l12-2c5-10 12-15 22-15h12c9 0 15 6 19 14l7 1c6 1 9 6 9 12v5c0 2-1 3-3 3H11c-2 0-3-1-3-3z" />
      <Ink d="M37 64c3-6 8-10 16-10h6v10zM62 54h4c5 0 9 4 12 10H62zM60 64v18M64 69h4" width={1.4} />
      <Wash color="lemon" shift={0.4} d="M90 70c2 0 3 1.5 3 3.5S92 77 90 77z" />
      <Ink d="M90 70c2 0 3 1.5 3 3.5S92 77 90 77" width={1.2} />
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d={`${roughRound(28, 84, 10)}${roughRound(74, 84, 10, 10, 3)}`} />
      <Wash color="stone" pool={false} shift={0} d={`${roughRound(28, 84, 4)}${roughRound(74, 84, 4, 4, 3)}`} />
      <Ink d={`${roughRound(28, 84, 10)}${roughRound(74, 84, 10, 10, 3)}${roughRound(28, 84, 4)}${roughRound(74, 84, 4, 4, 3)}`} width={1.4} />
      <Shine d="M16 71c4-2 9-3 14-3" />
    </>
  ),

  "oil-can": () => (
    <>
      <Ground rx={34} />
      {/* The long thin spout is the whole story: it rises from the top of the can, a drop of oil at its tip. */}
      <Wash color="grey" d="M51 40L88 10c1.5-1 3 .5 2 2L56 45z" />
      <Ink d="M51 40L88 10c1.5-1 3 .5 2 2L56 45" />
      <Wash color="ochre" opacity={0.9} shift={0.3} d="M90 17c1.5 2.5 3 4.5 3 6a3 3 0 0 1-6 0c0-1.5 1.5-3.5 3-6z" />
      <Ink d="M90 17c1.5 2.5 3 4.5 3 6a3 3 0 0 1-6 0c0-1.5 1.5-3.5 3-6z" width={1.2} />
      {/* A looped handle at the back, with the thumb pump on top of it. */}
      <Tube color="grey" width={4} d="M30 60c-13-5-20 6-15 16 2 4 6 6 11 6" />
      <Ink d="M22 57c0-5 4-8 8-8" width={2} />
      <Dot x={21.5} y={57.5} r={2.4} color="grey" />
      {/* A squat cone of a can, red with a brass band, on a broad grey foot. */}
      <Wash color="red" d="M22 90c-1-10 2-20 10-28 6-6 10-12 12-20h12c2 8 6 14 12 20 8 8 11 18 10 28z" />
      <Wash color="ochre" pool={false} d="M23.4 75h53.2l.8 6H22.6z" />
      <Ink d="M22 90c-1-10 2-20 10-28 6-6 10-12 12-20h12c2 8 6 14 12 20 8 8 11 18 10 28M23.4 75h53.2M22.6 81h54.8" />
      <Wash color="grey" d="M16 88h68c1 0 2 1 2 2.5S85 93 84 93H16c-1 0-2-1-2-2.5S15 88 16 88z" />
      <Ink d="M16 88h68c1 0 2 1 2 2.5S85 93 84 93H16c-1 0-2-1-2-2.5S15 88 16 88z" width={1.5} />
      <Wash color="grey" d="M42 43l1-5h14l1 5z" />
      <Ink d="M42 43l1-5h14l1 5z" width={1.5} />
      <Shine d="M32 70c2-5 6-9 10-12" />
    </>
  ),

  bicycle: () => (
    <>
      <Ground rx={44} />
      {/* Two big spoked wheels. */}
      <Ink d={`${spokes(24, 74, 2, 15, 10)}${spokes(76, 74, 2, 15, 10, 18)}`} width={0.6} strokeOpacity={0.6} />
      <Ink d={`${roughRound(24, 74, 17)}${roughRound(76, 74, 17, 17, 4)}`} width={3.2} />
      <Ink d={`${roughRound(24, 74, 14)}${roughRound(76, 74, 14, 14, 4)}`} width={0.9} strokeOpacity={0.5} />
      {/* The diamond frame, the fork, and the chain running back to the rear hub. */}
      <Ink d="M24 72.5L46 71M24 76L46 80.5" width={0.9} strokeOpacity={0.55} />
      <Tube color="teal" width={3.2} d="M24 74L42 50 46 76zM42 50L69 47 46 76M69 47L76 74" />
      <Ink d={roughRound(46, 76, 5, 5, 2)} width={1.4} />
      <Ink d="M46 76l7 7M46 76l-7-7" width={2} />
      <Ink d="M50 83h6M36 69h6" width={2.6} />
      <Dot x={24} y={74} r={2} />
      <Dot x={76} y={74} r={2} />
      <Ink d="M42 50l-2-6M69 47l-2-8" width={2.2} />
      <Wash color="brown" d="M31 43c4-2.5 10-2.5 14 0 0 2-2 3-6 3h-6c-2 0-3-1-2-3z" />
      <Ink d="M31 43c4-2.5 10-2.5 14 0 0 2-2 3-6 3h-6c-2 0-3-1-2-3z" width={1.4} />
      <Ink d="M63 39c3-2 7-2 10-1" width={2.2} />
      <Tube color="brown" width={2.6} d="M60.5 39.5h3" />
      {/* A bell on the handlebars. */}
      <Wash color="lemon" shift={0.4} d="M71 38a3 3 0 1 0 .1 0z" />
      <Ink d="M71 38a3 3 0 1 0 .1 0z" width={1.1} />
      <Shine d="M34 54l-6 8" opacity={0.6} />
    </>
  ),

  /* ---------------- The rainforest ---------------- */

  frog: () => (
    <>
      <Ground rx={38} />
      {/* A squat body, big folded back leg, and eyes that sit up on top of the head like two domes. */}
      <Wash color="green" d={roughRound(60, 45, 7.5, 7.5, 2)} />
      <Ink d="M52.5 45a7.5 7.5 0 0 1 15 0" />
      <Wash color="green" d="M14 86c-6-14 0-30 14-38 12-7 30-8 44-4 12 4 20 12 20 22 0 10-6 16-16 20-6 2-12 2-18 2H22c-4 0-7-1-8-2z" />
      <Wash color="lemon" opacity={0.6} pool={false} d="M58 74c8 6 20 6 28-2-2 8-10 12-22 14-4-3-6-7-6-12z" />
      <Ink d="M14 86c-6-14 0-30 14-38 12-7 30-8 44-4 12 4 20 12 20 22 0 10-6 16-16 20-6 2-12 2-18 2H22c-4 0-7-1-8-2z" />
      <Wash color="brown" opacity={0.45} pool={false} shift={0} d="M30 56a3 2.2 0 1 0 6 0 3 2.2 0 1 0-6 0zM42 50a2.5 1.8 0 1 0 5 0 2.5 1.8 0 1 0-5 0zM24 66a2.4 1.8 0 1 0 4.8 0 2.4 1.8 0 1 0-4.8 0z" />
      <Wash color="green" d="M11 80c0-12 10-19 22-17 10 2 15 10 13 18-2 8-10 11-20 11-9 0-15-4-15-12z" />
      <Ink d="M11 80c0-12 10-19 22-17 10 2 15 10 13 18-2 8-10 11-20 11-9 0-15-4-15-12z" />
      <Wash color="green" d="M20 90c6-2 18-3 28-1 3 1 4 3 2 4H20c-2 0-2-2 0-3z" />
      <Ink d="M20 90c6-2 18-3 28-1 3 1 4 3 2 4H20M40 93l3-2M45 93l3-1.5" width={1.4} />
      <Wash color="green" d="M64 76c2 6 3 11 2 16h-4c0-4-1-8-3-12z" />
      <Ink d="M64 76c2 6 3 11 2 16M59 80c2 4 3 8 3 12M58 93.5l4-1.5 4 1.5 4-1" width={1.4} />
      <Wash color="green" d={roughRound(73, 43, 8.5, 8.5, 5)} />
      <Ink d="M64.5 43a8.5 8.5 0 0 1 17 0" />
      <circle cx={60} cy={44} r={4} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1.2} />
      <circle cx={73} cy={42} r={4.8} fill={PIGMENT.lemon} stroke={PIGMENT.ink} strokeWidth={1.3} />
      <Blink>
        <ellipse cx={61} cy={44} rx={2.4} ry={1.5} fill={PIGMENT.ink} />
        <ellipse cx={74} cy={42} rx={2.8} ry={1.7} fill={PIGMENT.ink} />
      </Blink>
      <Ink d="M68 62c7 4 15 4 22-1" />
      <Dot x={88} y={54} r={1} />
      <Wash color="rose" opacity={0.55} pool={false} shift={0} d="M76 66a3.5 2.2 0 1 0 7 0 3.5 2.2 0 1 0-7 0z" />
      <Shine d="M30 50c6-3 12-4 18-4" />
    </>
  ),

  parrot: () => (
    <>
      <Ground rx={36} />
      {/* A long two-coloured tail hanging down behind the perch. */}
      <Wash color="blue" d="M44 68L28 92l5 2 15-22z" />
      <Wash color="red" d="M49 70L40 94h5l8-22z" />
      <Ink d="M44 68L28 92l5 2 15-22M49 70L40 94h5l8-22" width={1.4} />
      {/* The perch. */}
      <Wash color="brown" d="M6 84c22-2 62-3 88-1 2 1 2 4 0 5-26 1-66 1-88-1-2-1-2-3 0-3z" />
      <Ink d="M6 84c22-2 62-3 88-1 2 1 2 4 0 5-26 1-66 1-88-1-2-1-2-3 0-3zM20 85.5h8M58 85h10" width={1.4} />
      {/* A scarlet body with a blue wing banded in yellow, sitting tall. */}
      <Wash color="red" d="M60 10c-10 0-16 8-16 18 0 4 1 7 1 9-5 5-8 12-8 19 0 10 6 17 15 17 10 0 17-8 19-18 2-9 0-16-3-21 3-4 5-8 5-12 0-7-5-12-13-12z" />
      <Ink d="M60 10c-10 0-16 8-16 18 0 4 1 7 1 9-5 5-8 12-8 19 0 10 6 17 15 17 10 0 17-8 19-18 2-9 0-16-3-21 3-4 5-8 5-12 0-7-5-12-13-12z" />
      <Wash color="blue" d="M47 40c11 2 17 11 16 23-1 8-6 13-13 16-5-10-7-26-3-39z" />
      <Wash color="lemon" pool={false} d="M48 40c6 0 11 3 13 9-5 0-10-2-13-5z" />
      <Ink d="M47 40c11 2 17 11 16 23-1 8-6 13-13 16-5-10-7-26-3-39zM50 52c4 2 7 6 8 11M50 62c3 2 5 5 6 9" width={1.4} />
      <Wash color="white" pool={false} shift={0.3} d="M62 18c5 0 9 3 10 8-3 2-8 2-11 0-1-3-1-6 1-8z" />
      <circle cx={65.5} cy={22.5} r={3.2} fill="none" stroke={PIGMENT.ink} strokeWidth={0.8} />
      <Blink>
        <Dot x={66} y={22.5} r={1.9} />
      </Blink>
      {/* The hooked beak, pale above and dark below. */}
      <Wash color="stone" d="M72 20c6-1 10 3 10 9 0 4-2 7-4 8 0-3-1-5-4-5h-3c0-5 0-9 1-12z" />
      <Wash color="ink" opacity={0.8} pool={false} shift={0.2} d="M72 32h2.5c2 0 3.5 1.5 3.5 4-2 1-4 0-6-1z" />
      <Ink d="M72 20c6-1 10 3 10 9 0 4-2 7-4 8 0-3-1-5-4-5h-3" width={1.5} />
      <Ink d="M50 73v9c-2 1-3 2-3 3M57 72v10c2 1 3 2 3 3" width={1.8} />
      <Shine d="M52 18c2-3 4-4 7-5" opacity={0.6} />
    </>
  ),

  banana: () => (
    <>
      <Ground rx={34} />
      {/* A curved crescent, ridged along its length, green-tipped stalk at one end, a dark nub at the other. */}
      <Wash color="lemon" d="M14 42C16 70 36 88 58 86 74 84 86 72 90 56L84 52C78 64 68 71 56 71 38 71 24 60 19 40z" />
      <Wash color="ochre" opacity={0.45} pool={false} d="M20 52c6 18 20 30 38 31 14 0 24-8 29-20-6 9-16 15-29 15-16 0-30-10-38-26z" />
      <Ink d="M14 42C16 70 36 88 58 86 74 84 86 72 90 56L84 52C78 64 68 71 56 71 38 71 24 60 19 40z" />
      <Ink d="M18 46C26 66 40 78 57 79 70 79 81 71 87 58" width={1.1} strokeOpacity={0.55} />
      <Wash color="green" shift={0.5} d="M84 52l5-10 4 2-3 12z" />
      <Ink d="M84 52l5-10 4 2-3 12" width={1.5} />
      <Wash color="ink" opacity={0.75} pool={false} shift={0} d="M14 42l5-2 .5 3-4.5 2z" />
      <Dot x={40} y={78} r={0.9} color="brown" />
      <Dot x={50} y={82} r={1.1} color="brown" />
      <Dot x={31} y={70} r={0.8} color="brown" />
      <Dot x={66} y={80} r={0.8} color="brown" />
      <Shine d="M30 60c6 8 14 12 22 13" />
    </>
  ),

  coconut: () => (
    <>
      <Ground rx={40} />
      {/* Cracked in half and lying open: a hairy brown bowl with thick white flesh inside. */}
      <Wash color="brown" d="M8 58c0 21 18 35 42 35s42-14 42-35z" />
      <Ink d="M8 58c0 21 18 35 42 35s42-14 42-35" />
      <Ink d="M14 70l5-2M20 78l5-1M30 84l4-2M42 88l5-1M56 88l4 0M68 84l5-1M78 77l4-3M86 68l3-3M18 64l3 2M36 78l3 3M62 80l3 2M74 70l3 2" width={1.1} strokeOpacity={0.6} />
      <Wash color="sienna" d="M8 58c0-9 19-16 42-16s42 7 42 16-19 16-42 16S8 67 8 58z" />
      <Wash color="white" pool={false} shift={0.3} d="M12 58c0-7 17-13 38-13s38 6 38 13-17 13-38 13-38-6-38-13z" />
      <Wash color="stone" opacity={0.55} pool={false} shift={0.3} d="M20 58.5c0-5 13-9 30-9s30 4 30 9-13 9-30 9-30-4-30-9z" />
      <Ink d="M8 58c0-9 19-16 42-16s42 7 42 16-19 16-42 16S8 67 8 58z" />
      <Ink d="M12 58c0-7 17-13 38-13s38 6 38 13-17 13-38 13-38-6-38-13zM20 58.5c0-5 13-9 30-9s30 4 30 9-13 9-30 9-30-4-30-9z" width={1.1} />
      <Shine d="M28 52c6-2 13-3 20-3" />
    </>
  ),

  butterfly: () => (
    <>
      <Ground rx={16} />
      <g transform="translate(0 6)">
        {/* Upper wings big, lower wings smaller, dark edges spotted with white. */}
        <Wash color="orange" d="M50 46c6-17 20-29 34-27 9 1 11 9 7 17-4 8-14 13-41 10z" />
        <Wash color="orange" d="M50 50c11 0 23 4 27 12 3 7-1 14-8 14-9 0-17-10-19-26z" />
        <Wash color="lemon" opacity={0.75} pool={false} d="M54 42c6-10 15-16 24-15-3 7-10 13-24 15zM55 53c7 1 13 4 15 9-6 0-11-4-15-9z" />
        <Ink d="M50 46c6-17 20-29 34-27 9 1 11 9 7 17-4 8-14 13-41 10zM50 50c11 0 23 4 27 12 3 7-1 14-8 14-9 0-17-10-19-26z" />
        <Ink d="M51 45l26-18M51 45l35-6M51 51l20 12" width={1} strokeOpacity={0.55} />
        <Dot x={86} y={24} r={1.4} color="white" />
        <Dot x={90} y={31} r={1.3} color="white" />
        <Dot x={72} y={72} r={1.2} color="white" />
        <Mirrored>
          <Wash color="orange" d="M50 46c6-17 20-29 34-27 9 1 11 9 7 17-4 8-14 13-41 10z" />
          <Wash color="orange" d="M50 50c11 0 23 4 27 12 3 7-1 14-8 14-9 0-17-10-19-26z" />
          <Wash color="lemon" opacity={0.75} pool={false} d="M54 42c6-10 15-16 24-15-3 7-10 13-24 15zM55 53c7 1 13 4 15 9-6 0-11-4-15-9z" />
          <Ink d="M50 46c6-17 20-29 34-27 9 1 11 9 7 17-4 8-14 13-41 10zM50 50c11 0 23 4 27 12 3 7-1 14-8 14-9 0-17-10-19-26z" />
          <Ink d="M51 45l26-18M51 45l35-6M51 51l20 12" width={1} strokeOpacity={0.55} />
          <Dot x={86} y={24} r={1.4} color="white" />
          <Dot x={90} y={31} r={1.3} color="white" />
          <Dot x={72} y={72} r={1.2} color="white" />
        </Mirrored>
        {/* A furry little body and a round face with curled feelers. */}
        <Wash color="brown" d="M47.5 42c0-3 5-3 5 0v28c0 3-5 3-5 0z" />
        <Ink d="M47.5 42c0-3 5-3 5 0v28c0 3-5 3-5 0zM47.8 50h4.4M47.8 56h4.4M47.8 62h4.4" width={1.3} />
        <Wash color="brown" d="M50 30a5.5 5.5 0 1 0 .1 0z" />
        <Ink d="M50 30a5.5 5.5 0 1 0 .1 0zM48 31c-2-7-6-11-10-11-2 0-3 2-1 3M52 31c2-7 6-11 10-11 2 0 3 2 1 3" width={1.4} />
        <Blink>
          <Dot x={48} y={35} r={1.1} color="white" />
          <Dot x={52} y={35} r={1.1} color="white" />
        </Blink>
      </g>
    </>
  ),

  sloth: () => (
    <>
      <Ground rx={22} />
      {/* A branch to hang from, a few leaves at its ends. */}
      <Wash color="green" d="M4 18c-2-6 2-10 8-10-1 5-3 8-8 10zM90 24c4 4 4 9 0 12-2-4-2-8 0-12z" />
      <Ink d="M4 18c-2-6 2-10 8-10-1 5-3 8-8 10zM90 24c4 4 4 9 0 12-2-4-2-8 0-12z" width={1.3} />
      <Wash color="brown" d="M2 18c30-3 64-3 96 0 1 2 1 5 0 6-32 2-64 2-96 0-1-1-1-4 0-6z" />
      <Ink d="M2 18c30-3 64-3 96 0 1 2 1 5 0 6-32 2-64 2-96 0-1-1-1-4 0-6zM24 20h10M66 21h8" width={1.5} />
      {/* Long arms reaching up, hooked claws over the branch: the sloth's whole way of life. */}
      <Wash color="stone" d="M28 54c-4-10-4-22 0-32h9c2 10 2 22 0 32zM72 54c4-10 4-22 0-32h-9c-2 10-2 22 0 32z" />
      <Ink d="M28 54c-4-10-4-22 0-32M37 22c2 10 2 22 0 32M72 54c4-10 4-22 0-32M63 22c-2 10-2 22 0 32" />
      <Ink d="M29 19c0-4 2-6 4-6M32.5 19c0-4 2-6 4-6M63 19c0-4 2-6 4-6M66.5 19c0-4 2-6 4-6" width={1.6} />
      <Wash color="stone" d="M24 60c0-13 11-22 26-22s26 9 26 22c0 15-11 29-26 29S24 75 24 60z" />
      <Wash color="brown" opacity={0.35} pool={false} d="M60 72c-4 8-10 14-18 15 12 2 24-6 28-18z" />
      <Wash color="stone" d="M32 80c-2 5-2 9 0 13h7c0-4 0-8-1-11zM68 80c2 5 2 9 0 13h-7c0-4 0-8 1-11z" />
      <Ink d="M24 60c0-13 11-22 26-22s26 9 26 22c0 15-11 29-26 29S24 75 24 60zM32 80c-2 5-2 9 0 13h7M68 80c2 5 2 9 0 13h-7" />
      <Ink d="M34 92l-1 2M37 92l0 2M66 92l1 2M63 92l0 2" width={1.2} />
      {/* The pale face with dark patches running down and out from the eyes: a sleepy, permanent smile. */}
      <Wash color="white" pool={false} d="M37 54c0-8 6-13 13-13s13 5 13 13-6 13-13 13-13-5-13-13z" />
      <Ink d="M37 54c0-8 6-13 13-13s13 5 13 13-6 13-13 13-13-5-13-13z" width={1.3} />
      <Wash color="brown" pool={false} shift={0.3} d="M39 52c2-3 7-3 9 0l-1 4c-3 2-7 1-8-4zM61 52c-2-3-7-3-9 0l1 4c3 2 7 1 8-4z" />
      <Blink>
        <Dot x={44} y={53} r={1.6} />
        <Dot x={56} y={53} r={1.6} />
      </Blink>
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M47.5 58h5c0 2-1 3.5-2.5 3.5s-2.5-1.5-2.5-3.5z" />
      <Ink d="M45 62c3 3 7 3 10 0" width={1.3} />
      <Ink d="M30 48l2 2M28 62l2 1M70 48l-2 2M72 62l-2 1M40 76l1 2M60 76l-1 2M48 80l1 2" width={1} strokeOpacity={0.5} />
    </>
  ),

  /* ---------------- The football pitch ---------------- */

  football: () => (
    <>
      <Ground rx={30} />
      {/* Black pentagons and white hexagons, the panels every child draws a football with. */}
      <Wash color="white" d={roughRound(50, 59, 34, 34, 1)} />
      <Wash color="ink" opacity={0.82} pool={false} shift={0.2} d={FOOTBALL.panels} />
      <Ink d={FOOTBALL.seams} width={1.2} />
      <Ink d={roughRound(50, 59, 34, 34, 1)} />
      <Shine d="M28 42c4-6 9-10 15-12" opacity={0.9} />
      <Ink d="M16 93c1-3 2-5 4-6M20 93c0-3 1-5 3-7M80 93c-1-3-2-5-4-6M84 93c0-3-1-5-3-7" width={1.2} stroke={PIGMENT.green} />
    </>
  ),

  "football-boot": () => (
    <>
      <Ground rx={42} />
      {/* Studs underneath, a toe pointing right, the ankle opening at the back. */}
      <Wash color="grey" d="M19 85h6l-1 7h-4zM32 85h6l-1 7h-4zM60 85h6l-1 7h-4zM72 85h6l-1 7h-4zM84 85h6l-1 7h-4z" />
      <Ink d="M19 85h6l-1 7h-4zM32 85h6l-1 7h-4zM60 85h6l-1 7h-4zM72 85h6l-1 7h-4zM84 85h6l-1 7h-4z" width={1.2} />
      <Wash color="blue" d="M18 38c0-3 3-5 6-5h18c3 0 5 2 5 5v9c10 2 22 6 32 10 9 4 15 10 15 18v5H17c-3 0-5-3-5-6l3-24c0-4 1-8 3-12z" />
      <Wash color="lemon" pool={false} d="M50 55l9 20h4l-9-21zM58 58l8 17h4l-8-18zM66 61l7 14h4l-7-15z" />
      <Ink d="M18 38c0-3 3-5 6-5h18c3 0 5 2 5 5v9c10 2 22 6 32 10 9 4 15 10 15 18v5H17c-3 0-5-3-5-6l3-24c0-4 1-8 3-12z" />
      <Wash color="ink" opacity={0.85} pool={false} shift={0.3} d="M12 80h82c0 3-2 5-4 5H16c-2 0-4-2-4-5z" />
      <Ink d="M12 80h82c0 3-2 5-4 5H16c-2 0-4-2-4-5z" width={1.4} />
      <Ink d="M21 37c6 3 15 3 22 0" width={1.4} />
      {/* White laces criss-crossing the instep. */}
      <Tube color="white" width={1.4} d="M49 49l5 6M54 50l-5 5M56 52l5 6M61 53l-5 5M63 55l5 6M68 56l-5 5" />
      <Ink d="M22 46c-2 8-3 16-3 26" width={1.1} strokeOpacity={0.5} />
      <Shine d="M76 64c5 2 9 5 11 9" />
    </>
  ),

  whistle: () => (
    <>
      <Ground rx={32} />
      {/* A red cord tied through the ring, trailing off. */}
      <Flutter>
        <Tube color="red" width={2} d="M38 84c-9 2-19-3-24-12-4-7-2-14 3-18" />
      </Flutter>
      {/* The mouthpiece, then the round chamber the pea rattles in. */}
      <Wash color="grey" d="M9 44h44v16H11c-2 0-3-1-3-3V47c0-2 1-3 1-3z" />
      <Ink d="M53 44H9c0 0-1 1-1 3v10c0 2 1 3 3 3h42" />
      <Ink d="M12 47v10" width={1.1} strokeOpacity={0.5} />
      <Wash color="grey" d={roughRound(63, 66, 24, 24, 2)} />
      <Wash color="white" opacity={0.35} pool={false} d="M47 56c4-8 12-12 20-12-8 4-14 10-16 18z" />
      <Ink d={roughRound(63, 66, 24, 24, 2)} />
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M48 43h10l-2 6h-6z" />
      <Ink d="M48 43h10l-2 6h-6z" width={1.2} />
      <Ink d="M40 84a4 4 0 1 0 .1 0z" width={2} />
      <Shine d="M70 50c6 2 10 7 12 13" />
      <Shine d="M16 48h24" opacity={0.55} />
    </>
  ),

  trophy: () => (
    <>
      <Ground rx={30} />
      {/* Two looping handles, a deep cup, a short stem, and a dark block to stand on. */}
      <Tube color="ochre" width={4} d="M30 24c-12-2-18 4-16 12 2 7 9 10 18 11" />
      <Mirrored>
        <Tube color="ochre" width={4} d="M30 24c-12-2-18 4-16 12 2 7 9 10 18 11" />
      </Mirrored>
      <Wash color="ochre" d="M27 18h46c0 24-9 38-23 38S27 42 27 18z" />
      <Wash color="lemon" opacity={0.6} pool={false} d="M33 24c0 14 5 24 13 28-4-8-6-17-6-28z" />
      <Ink d="M27 18c0 24 9 38 23 38s23-14 23-38" />
      <Wash color="lemon" d="M27 18c0-3 10-5 23-5s23 2 23 5-10 5-23 5-23-2-23-5z" />
      <Ink d="M27 18c0-3 10-5 23-5s23 2 23 5-10 5-23 5-23-2-23-5z" />
      <Wash color="lemon" shift={0.4} d="M50 27l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" />
      <Ink d="M50 27l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" width={1.2} />
      <Wash color="ochre" d="M46 55h8l1 13h-10z" />
      <Wash color="ochre" d="M44 61c0-1.5 3-2.5 6-2.5s6 1 6 2.5-3 2.5-6 2.5-6-1-6-2.5z" />
      <Ink d="M46 55l-1 13M54 55l1 13M44 61c0-1.5 3-2.5 6-2.5s6 1 6 2.5-3 2.5-6 2.5-6-1-6-2.5z" width={1.5} />
      <Wash color="ochre" d="M37 68h26l4 9H33z" />
      <Ink d="M37 68h26l4 9H33z" width={1.5} />
      <Wash color="brown" d="M29 77h42v16H29z" />
      <Wash color="stone" pool={false} shift={0.3} d="M40 81h20v8H40z" />
      <Ink d="M29 77h42v16H29zM40 81h20v8H40zM43 85h14" width={1.4} />
      <Shine d="M33 26c1 10 4 18 9 23" />
    </>
  ),

  "corner-flag": () => (
    <>
      <Ground rx={28} />
      {/* The chalk arc of the corner and a tuft of grass at the foot of the pole. */}
      <path d="M8 93c6-6 18-9 32-9s26 3 32 9" fill="none" stroke={PIGMENT.white} strokeWidth={2.6} strokeLinecap="round" />
      <Ink d="M8 93c6-6 18-9 32-9s26 3 32 9" width={0.8} strokeOpacity={0.4} />
      <Ink d="M34 93c0-3-1-6-3-8M37 93c0-4 0-6-1-9M44 93c0-3 1-6 3-8" width={1.3} stroke={PIGMENT.green} />
      <Tube color="white" width={3.2} d="M40 92V9" />
      <path d="M40 22v7M40 40v7M40 58v7M40 76v7" stroke={PIGMENT.red} strokeWidth={3.2} />
      <Flutter>
        <Wash color="red" shift={0.6} d="M41.5 9c10 2 20 0 32 4-2 8-2 14 0 22-12-4-22-2-32-4z" />
        <Wash color="lemon" pool={false} shift={0.6} d="M41.5 9c5 1 10 1.2 16 1.2v11c-6 0-11-.2-16-1.2zM57.5 21.2c6 0 11 .6 15.8 2.2-.6 4-.6 7.8.2 11.6-5.4-1.7-10.6-2.4-16-2.5z" />
        <Ink d="M41.5 9c10 2 20 0 32 4-2 8-2 14 0 22-12-4-22-2-32-4" />
      </Flutter>
      <Dot x={40} y={8} r={2.4} color="lemon" />
      <Ink d="M40 8m-2.4 0a2.4 2.4 0 1 0 4.8 0 2.4 2.4 0 1 0-4.8 0" width={1.1} />
    </>
  ),

  /* ---------------- The market ---------------- */

  watermelon: () => (
    <>
      <Ground rx={38} />
      {/* A wedge cut from the melon: red flesh, a pale band, then the striped green rind round the curve. */}
      <Wash color="green" d="M50 12L11 70c8 14 22 23 39 23s31-9 39-23z" />
      <Wash color="white" pool={false} d="M50 15L14.5 69c8 12 21 19.5 35.5 19.5S77.5 81 85.5 69z" />
      <Wash color="red" d="M50 17L18 68c7 10 19 17 32 17s25-7 32-17z" />
      <Ink d="M50 12L11 70c8 14 22 23 39 23s31-9 39-23z" />
      <Ink d="M18 68c7 10 19 17 32 17s25-7 32-17" width={1.2} />
      <Ink d="M20 78c2 2 4 3 6 4M36 87c2 1 4 1 6 2M58 89c2-1 4-1 6-2M74 82c2-1 4-2 6-4" width={1.4} strokeOpacity={0.5} />
      {/* Seeds in loose rows. */}
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M50 36c1 1.5 1 3 0 4-1-1-1-2.5 0-4zM42 50c1 1.5 1 3 0 4-1-1-1-2.5 0-4zM58 50c1 1.5 1 3 0 4-1-1-1-2.5 0-4zM34 63c1 1.5 1 3 0 4-1-1-1-2.5 0-4zM50 63c1 1.5 1 3 0 4-1-1-1-2.5 0-4zM66 63c1 1.5 1 3 0 4-1-1-1-2.5 0-4zM42 73c1 1.5 1 3 0 4-1-1-1-2.5 0-4zM58 73c1 1.5 1 3 0 4-1-1-1-2.5 0-4z" />
      <Shine d="M44 26l-8 13" opacity={0.6} />
    </>
  ),

  orange: () => (
    <>
      <Ground rx={30} />
      {/* Round and dimpled all over, with a pair of glossy leaves at the stalk. */}
      <Wash color="orange" d={roughRound(50, 61, 32, 31, 3)} />
      <Wash color="sienna" opacity={0.3} pool={false} d="M70 48c6 10 6 24-2 34-6 6-14 9-22 9 14-6 24-24 24-43z" />
      <Ink d={roughRound(50, 61, 32, 31, 3)} />
      <Dot x={36} y={50} r={0.8} color="sienna" />
      <Dot x={46} y={44} r={0.8} color="sienna" />
      <Dot x={60} y={48} r={0.8} color="sienna" />
      <Dot x={30} y={64} r={0.8} color="sienna" />
      <Dot x={42} y={60} r={0.8} color="sienna" />
      <Dot x={56} y={62} r={0.8} color="sienna" />
      <Dot x={68} y={64} r={0.8} color="sienna" />
      <Dot x={38} y={76} r={0.8} color="sienna" />
      <Dot x={52} y={78} r={0.8} color="sienna" />
      <Dot x={64} y={77} r={0.8} color="sienna" />
      <Ink d="M50 31l-2-4M50 31l3-3M50 31l-3 1M50 31l3 2" width={1.2} />
      <Wash color="green" d="M52 28c4-9 14-13 23-11-3 9-13 13-23 11z" />
      <Wash color="green" d="M50 28c-4-7-12-10-18-8 2 7 10 10 18 8z" />
      <Ink d="M52 28c4-9 14-13 23-11-3 9-13 13-23 11zM50 28c-4-7-12-10-18-8 2 7 10 10 18 8zM54 26c6-3 11-5 16-6M48 26c-4-2-8-4-12-5" width={1.4} />
      <Shine d="M31 50c3-7 8-11 14-13" />
    </>
  ),

  cheese: () => (
    <>
      <Ground rx={40} />
      {/* A round wheel with a wedge cut out of the front, so the pale holey inside shows. */}
      <Wash color="lemon" d="M50 50L87 52v30L50 80z" />
      <Wash color="ochre" opacity={0.7} pool={false} shift={0.2} d="M60 60a3 2.4 0 1 0 .1 0zM74 66a2.4 2 0 1 0 .1 0zM66 74a2 1.6 0 1 0 .1 0zM80 58a1.8 1.5 0 1 0 .1 0z" />
      <Wash color="lemon" d="M50 50L87 52A38 12 0 1 0 63 61Z" />
      <Wash color="ochre" opacity={0.6} pool={false} shift={0.2} d="M30 46a4 1.6 0 1 0 .1 0zM58 43a3 1.2 0 1 0 .1 0zM40 54a2.4 1 0 1 0 .1 0z" />
      <Wash color="ochre" d="M12 50A38 12 0 0 0 63 61V91A38 12 0 0 1 12 80Z" />
      <Wash color="ochre" d="M88 50A38 12 0 0 1 87 52V82A38 12 0 0 0 88 80Z" />
      <Ink d="M50 50L87 52A38 12 0 1 0 63 61ZM12 50V80A38 12 0 0 0 63 91V61M87 52V82L50 80V50M87 82A38 12 0 0 0 88 80V50" />
      <Ink d="M14 56c8 6 24 9 40 9" width={1} strokeOpacity={0.4} />
      <Shine d="M20 70c6 6 16 10 26 11" opacity={0.6} />
    </>
  ),

  basket: () => (
    <>
      <Ground rx={38} />
      {/* A round wicker handle arching over the top. */}
      <Tube color="ochre" width={4.5} d="M20 54C20 24 34 12 50 12s30 12 30 42" />
      <Ink d="M24 36l4 2M30 24l3 3M40 16l2 3M50 14v3M60 16l-2 3M70 24l-3 3M76 36l-4 2" width={1} strokeOpacity={0.5} />
      <Wash color="ochre" d="M12 54h76l-7 34c-1 3-3 5-6 5H25c-3 0-5-2-6-5z" />
      <Ink d="M12 54h76l-7 34c-1 3-3 5-6 5H25c-3 0-5-2-6-5z" />
      {/* The weave: rows of short strokes, each row offset from the last, like real wicker. */}
      <Ink d="M15 64c22 2 48 2 70 0M17 74c20 2 46 2 66 0M19 84c18 1.5 44 1.5 62 0" width={1.1} strokeOpacity={0.55} />
      <Ink d="M22 57v6M32 57v6M42 57v6M52 57v6M62 57v6M72 57v6M82 57v6M27 67v6M37 67v6M47 67v6M57 67v6M67 67v6M77 67v6M24 77v6M34 77v6M44 77v6M54 77v6M64 77v6M74 77v6M30 86v5M40 86v5M50 86v5M60 86v5M70 86v5" width={1} strokeOpacity={0.45} />
      <Wash color="sienna" d="M10 50h80c1 0 2 1 2 3s-1 3-2 3H10c-1 0-2-1-2-3s1-3 2-3z" />
      <Ink d="M10 50h80c1 0 2 1 2 3s-1 3-2 3H10c-1 0-2-1-2-3s1-3 2-3zM16 50l3 6M26 50l3 6M36 50l3 6M46 50l3 6M56 50l3 6M66 50l3 6M76 50l3 6M86 50l3 6" width={1.3} />
      {/* A checked cloth peeking over the rim. */}
      <Wash color="red" d="M18 52c4-8 14-10 24-8l-3 16c-6-2-12-1-17 2z" />
      <Ink d="M18 52c4-8 14-10 24-8l-3 16c-6-2-12-1-17 2z" width={1.4} />
      <path d="M24 47l-2 12M31 45l-2 14M37 45l-2 14M20 53c6-2 13-3 20-2M21 57c5-1 11-2 18-1" fill="none" stroke={PIGMENT.white} strokeWidth={1.6} strokeOpacity={0.8} />
    </>
  ),

  "sun-hat": () => (
    <>
      <Ground rx={42} />
      {/* A wide floppy straw brim, a rounded crown, a ribbon tied in a bow with a flower tucked in. */}
      <Wash color="ochre" d="M6 74c0-8 20-14 44-14s44 6 44 14-20 14-44 14S6 82 6 74z" />
      <Ink d="M6 74c0-8 20-14 44-14s44 6 44 14-20 14-44 14S6 82 6 74z" />
      <Ink d="M14 78c12 6 60 6 72 0M22 82c10 3 46 3 56 0" width={1} strokeOpacity={0.4} />
      <Wash color="ochre" d="M28 70c-2-16 6-30 22-30s24 14 22 30c-6 3-14 4-22 4s-16-1-22-4z" />
      <Ink d="M28 70c-2-16 6-30 22-30s24 14 22 30" />
      <Ink d="M34 50c4 1 8 1 10 0M50 46c4 1 8 1 10 0M38 56c4 1 8 1 10 0M54 56c4 1 8 1 10 0" width={1} strokeOpacity={0.4} />
      <Wash color="teal" d="M27.5 63c6 3 14 4 22.5 4s16.5-1 22.5-4v7c-6 3-14 4-22.5 4S33.5 73 27.5 70z" />
      <Ink d="M27.5 63c6 3 14 4 22.5 4s16.5-1 22.5-4M27.5 70c6 3 14 4 22.5 4s16.5-1 22.5-4" width={1.4} />
      <Flutter>
        <Wash color="teal" d="M70 68c6 4 9 10 9 16l-5-2c-1-5-3-9-6-12zM70 68c8 1 13 5 16 10l-5 1c-3-4-6-7-11-9z" />
        <Ink d="M70 68c6 4 9 10 9 16l-5-2c-1-5-3-9-6-12zM70 68c8 1 13 5 16 10l-5 1c-3-4-6-7-11-9z" width={1.3} />
      </Flutter>
      <Wash color="rose" d="M64 60c2-3 6-3 6 0 3 0 4 4 1 5 1 3-3 5-5 3-2 2-6 0-5-3-3-1-2-5 1-5 0-2 1-2 2 0z" />
      <Ink d="M64 60c2-3 6-3 6 0 3 0 4 4 1 5 1 3-3 5-5 3-2 2-6 0-5-3-3-1-2-5 1-5" width={1.2} />
      <Dot x={66} y={63.5} r={1.6} color="lemon" />
      <Shine d="M36 48c3-4 7-6 11-6" opacity={0.6} />
    </>
  ),

  /* ---------------- The laboratory ---------------- */

  "test-tube": () => (
    <>
      <Ground rx={36} />
      {/* A little wooden stand holds the tube upright. */}
      <Wash color="brown" d="M14 88h72c1 0 2 1 2 2.5S87 93 86 93H14c-1 0-2-1-2-2.5S13 88 14 88z" />
      <Tube color="brown" width={3} d="M22 76v12M78 76v12" />
      <Ink d="M14 88h72c1 0 2 1 2 2.5S87 93 86 93H14c-1 0-2-1-2-2.5S13 88 14 88z" width={1.5} />
      <Wash color="brown" d="M16 66h68v10H16z" />
      <Ink d="M16 66h68v10H16z" width={1.5} />
      {/* Bubbling green liquid in a round-bottomed glass tube, fizzing out of the top. */}
      <Wash color="sky" opacity={0.3} pool={false} d="M40 12v66c0 6 4 10 10 10s10-4 10-10V12z" />
      <Wash color="green" d="M40.5 46c3-2 6.5-2 9.5 0s6.5 2 9.5 0v32c0 5.5-4 9.5-9.5 9.5S40.5 83.5 40.5 78z" />
      <Ink d="M40 12v66c0 6 4 10 10 10s10-4 10-10V12" />
      <Wash color="white" d="M37 8h26c1 0 2 1 2 2s-1 2-2 2H37c-1 0-2-1-2-2s1-2 2-2z" />
      <Ink d="M37 8h26c1 0 2 1 2 2s-1 2-2 2H37c-1 0-2-1-2-2s1-2 2-2z" width={1.4} />
      <circle cx={46} cy={56} r={1.8} fill="none" stroke={PIGMENT.ink} strokeWidth={1} />
      <circle cx={53} cy={50} r={1.3} fill="none" stroke={PIGMENT.ink} strokeWidth={1} />
      <circle cx={52} cy={82} r={1.5} fill="none" stroke={PIGMENT.ink} strokeWidth={1} />
      <circle cx={48} cy={38} r={2} fill="none" stroke={PIGMENT.ink} strokeWidth={1} strokeOpacity={0.6} />
      <circle cx={54} cy={28} r={1.5} fill="none" stroke={PIGMENT.ink} strokeWidth={1} strokeOpacity={0.6} />
      <circle cx={47} cy={3} r={1.8} fill="none" stroke={PIGMENT.green} strokeWidth={1.3} />
      <circle cx={55} cy={2.5} r={1.2} fill="none" stroke={PIGMENT.green} strokeWidth={1.3} />
      <Shine d="M44 16v44" />
    </>
  ),

  magnet: () => (
    <>
      <Ground rx={30} />
      {/* A red horseshoe with silver tips, and a crackle of pull above each pole. */}
      <Wash color="red" d="M16 16h22v42c0 8 5 13 12 13s12-5 12-13V16h22v42c0 20-15 35-34 35S16 78 16 58z" />
      <Wash color="stone" d="M16 16h22v13H16zM62 16h22v13H62z" />
      <Ink d="M16 16h22v42c0 8 5 13 12 13s12-5 12-13V16h22v42c0 20-15 35-34 35S16 78 16 58zM16 29h22M62 29h22" />
      <Ink d="M27 10V4M20 11l-3-4M34 11l3-4M73 10V4M66 11l-3-4M80 11l3-4" width={1.5} strokeOpacity={0.6} />
      <Shine d="M22 34v22c0 12 6 22 14 27" />
      <Shine d="M19 20h6" opacity={0.6} />
    </>
  ),

  "light-bulb": () => (
    <>
      <Ground rx={20} />
      {/* Switched on: a warm glow behind it and a few rays. */}
      <circle cx={50} cy={34} r={32} fill={PIGMENT.lemon} fillOpacity={0.2} />
      <Ink d="M50 4V0M20 12l-3-3M80 12l3-3M12 36H8M88 36h4M20 58l-3 3M80 58l3 3" width={1.6} stroke={PIGMENT.ochre} />
      <Wash color="lemon" opacity={0.5} d="M50 9c-14 0-25 10-25 24 0 10 5 16 10 22 3 4 4 8 4 13h22c0-5 1-9 4-13 5-6 10-12 10-22 0-14-11-24-25-24z" />
      <Ink d="M50 9c-14 0-25 10-25 24 0 10 5 16 10 22 3 4 4 8 4 13h22c0-5 1-9 4-13 5-6 10-12 10-22 0-14-11-24-25-24z" />
      {/* The glowing filament inside, on two wire supports. */}
      <Ink d="M45 68V50l-3-6M55 68V50l3-6" width={1.1} strokeOpacity={0.7} />
      <Ink d="M42 44c2-3 3 3 5 0s3 3 5 0 3 3 5 0 1 0 1 0" width={1.4} stroke={PIGMENT.orange} />
      {/* The screw base: ridged grey bands and a dark contact at the bottom. */}
      <Wash color="grey" d="M39 68h22v16H39z" />
      <Ink d="M39 68h22v16H39zM39 72l22 2M39 77l22 2M39 82l22 1" width={1.3} />
      <Wash color="ink" opacity={0.8} pool={false} shift={0.3} d="M44 84h12c0 4-2.5 7-6 7s-6-3-6-7z" />
      <Ink d="M44 84h12c0 4-2.5 7-6 7s-6-3-6-7z" width={1.3} />
      <Shine d="M33 26c2-6 6-10 12-12" />
    </>
  ),

  crystal: () => (
    <>
      <Ground rx={36} />
      {/* A cluster of six-sided points growing out of a lump of rock, one tall in the middle. */}
      <Wash color="sky" d="M22 82L17 48l8-10 9 9 4 35z" />
      <Ink d="M22 82L17 48l8-10 9 9 4 35M25 38l2 44" width={1.5} />
      <Wash color="sky" d="M64 82l3-32 10-8 8 11-6 29z" />
      <Ink d="M64 82l3-32 10-8 8 11-6 29M77 42l-4 40" width={1.5} />
      <Wash color="violet" d="M37 84L35 30l13-23 13 23-2 54z" />
      <Wash color="white" opacity={0.35} pool={false} d="M37 84L35 30l13-23-1 77z" />
      <Ink d="M37 84L35 30l13-23 13 23-2 54M48 7l-1 77M35 30l12 4 14-4" />
      <Wash color="stone" d="M12 93c-2-8 4-14 12-16 8-6 20-8 30-6 10 0 22 4 28 10 6 4 6 10 4 12z" />
      <Ink d="M12 93c-2-8 4-14 12-16 8-6 20-8 30-6 10 0 22 4 28 10 6 4 6 10 4 12M30 84l4 3M60 82l-3 4" />
      <Wash color="white" pool={false} shift={0} d="M75 15c1 4 2 5 6 6-4 1-5 2-6 6-1-4-2-5-6-6 4-1 5-2 6-6zM23 22c.7 2.6 1.4 3.3 4 4-2.6.7-3.3 1.4-4 4-.7-2.6-1.4-3.3-4-4 2.6-.7 3.3-1.4 4-4z" />
      <Ink d="M75 15c1 4 2 5 6 6-4 1-5 2-6 6-1-4-2-5-6-6 4-1 5-2 6-6z" width={1} />
      <Shine d="M40 34l1 26" opacity={0.7} />
    </>
  ),

  beaker: () => (
    <>
      <Ground rx={32} />
      {/* A straight-sided glass with a pouring lip, measuring marks, and something violet bubbling in it. */}
      <Wash color="sky" opacity={0.25} pool={false} d="M24 18h52v66c0 5-3 8-8 8H32c-5 0-8-3-8-8z" />
      <Wash color="violet" d="M25 52c8 3 16-3 25 0s17 3 25 0v32c0 4-3 7-7 7H32c-4 0-7-3-7-7z" />
      <Ink d="M17 13c4 1 6 3 7 5v66c0 5 3 8 8 8h36c5 0 8-3 8-8V16c1-1 2-2 3-2" />
      <Ink d="M17 13h62" width={1.2} />
      <Ink d="M64 28h10M68 36h6M64 44h10M68 52h6M64 60h10M68 68h6M64 76h10" width={1.1} />
      <circle cx={40} cy={66} r={2} fill="none" stroke={PIGMENT.white} strokeWidth={1.2} />
      <circle cx={48} cy={76} r={1.5} fill="none" stroke={PIGMENT.white} strokeWidth={1.2} />
      <circle cx={36} cy={80} r={1.3} fill="none" stroke={PIGMENT.white} strokeWidth={1.2} />
      <circle cx={44} cy={40} r={2.2} fill="none" stroke={PIGMENT.violet} strokeWidth={1.3} />
      <circle cx={52} cy={30} r={1.6} fill="none" stroke={PIGMENT.violet} strokeWidth={1.3} />
      <circle cx={46} cy={20} r={1.2} fill="none" stroke={PIGMENT.violet} strokeWidth={1.3} />
      <Shine d="M30 24v52" />
    </>
  ),

  /* ---------------- The circus ---------------- */

  balloon: () => (
    <>
      <Ground rx={12} />
      <Ink d="M50 66c-4 6 4 10 0 15s4 9 0 13" width={1.1} />
      {/* Fuller at the top than the bottom, tied off with a little knot. */}
      <Wash color="red" d="M50 6c-17 0-27 13-27 28 0 16 13 28 27 30 14-2 27-14 27-30 0-15-10-28-27-28z" />
      <Wash color="rose" opacity={0.45} pool={false} d="M66 40c-2 10-8 17-16 20 10 0 18-6 22-16z" />
      <Ink d="M50 6c-17 0-27 13-27 28 0 16 13 28 27 30 14-2 27-14 27-30 0-15-10-28-27-28z" />
      <Wash color="red" d="M47 66l3-2.5 3 2.5-1 2.5h-4z" />
      <Ink d="M47 66l3-2.5 3 2.5-1 2.5h-4z" width={1.3} />
      <Shine d="M33 22c3-6 8-9 13-10" />
      <Dot x={33} y={30} r={1.3} color="white" />
    </>
  ),

  "juggling-ball": () => (
    <>
      <Ground rx={28} />
      {/* The arc it was just thrown along. */}
      <Ink d="M14 30C22 12 60 6 78 20" width={1.3} strokeOpacity={0.45} strokeDasharray="3 4" />
      <Ink d="M74 15l4 5-6 1" width={1.3} strokeOpacity={0.45} />
      {/* A stitched beanbag ball in three bright panels. */}
      <Wash color="red" d={roughRound(50, 63, 30, 29, 4)} />
      <Wash color="lemon" pool={false} d="M21 55c8-6 18-8 29-8s21 2 29 8c-4-12-15-21-29-21S25 43 21 55z" />
      <Wash color="blue" pool={false} d="M24 76c6 5 15 8 26 8s20-3 26-8c-4 9-14 16-26 16S28 85 24 76z" />
      <Ink d={roughRound(50, 63, 30, 29, 4)} />
      <Ink d="M21 55c8-6 18-8 29-8s21 2 29 8M24 76c6 5 15 8 26 8s20-3 26-8" width={1.2} />
      <Ink d="M23 58c8-5 17-7 27-7s19 2 27 7M26 73c6 4 14 6 24 6s18-2 24-6" width={0.9} strokeDasharray="1.6 2.4" strokeOpacity={0.6} />
      <Shine d="M30 44c4-4 8-6 13-7" />
    </>
  ),

  unicycle: () => (
    <>
      <Ground rx={24} />
      {/* One wheel, a single straight post, a saddle on top. */}
      <Ink d={spokes(50, 72, 2, 17, 10)} width={0.6} strokeOpacity={0.6} />
      <Ink d={roughRound(50, 72, 21, 21, 2)} width={3.4} />
      <Ink d={roughRound(50, 72, 18, 18, 2)} width={1} strokeOpacity={0.5} />
      <Tube color="red" width={3.4} d="M44.5 72L46 40h8l1.5 32" />
      <Tube color="red" width={3.4} d="M50 40V22" />
      <Ink d="M50 72l9 9M50 72l-9-9" width={2.2} />
      <Ink d="M54 82h9M37 62h9" width={2.8} />
      <Dot x={50} y={72} r={2.4} />
      <Wash color="ink" opacity={0.85} d="M34 16c4-4 24-5 30-1 3 2 1 6-4 7H40c-5 0-8-3-6-6z" />
      <Ink d="M34 16c4-4 24-5 30-1 3 2 1 6-4 7H40c-5 0-8-3-6-6z" width={1.4} />
      <Shine d="M40 15c4-1 9-2 13-1.5" opacity={0.55} />
    </>
  ),

  "clown-nose": () => (
    <>
      <Ground rx={26} />
      {/* The elastic that goes round your head, stretched out in a ring behind the nose. */}
      <Ink d="M21 60C9 58 3 53 6 47c5-8 28-12 44-12s39 4 44 12c3 6-3 11-15 13" width={1.4} strokeOpacity={0.8} />
      {/* A shiny red foam ball, a touch squashed, with a big highlight. */}
      <Wash color="red" d={roughRound(50, 64, 30, 28, 6)} />
      <Wash color="rose" opacity={0.5} pool={false} d="M30 58c2-10 10-18 20-19-8 4-14 12-14 22z" />
      <Ink d={roughRound(50, 64, 30, 28, 6)} />
      <Dot x={21.5} y={59} r={1.4} />
      <Dot x={78.5} y={59} r={1.4} />
      <Shine d="M33 52c3-7 9-11 16-12" opacity={0.9} />
      <Dot x={36} y={60} r={1.8} color="white" />
    </>
  ),

  ticket: () => (
    <>
      <Ground rx={36} />
      <Turned angle={-10} x={50} y={72}>
        {/* A ticket with notched sides and a perforated stub to tear off at the door. */}
        <Wash color="rose" d="M14 52H66a3 3 0 0 0 6 0H86c2 0 4 2 4 4v8a4 4 0 0 0 0 8v12c0 2-2 4-4 4H72a3 3 0 0 0-6 0H14c-2 0-4-2-4-4V72a4 4 0 0 0 0-8v-8c0-2 2-4 4-4z" />
        <Ink d="M14 52H66a3 3 0 0 0 6 0H86c2 0 4 2 4 4v8a4 4 0 0 0 0 8v12c0 2-2 4-4 4H72a3 3 0 0 0-6 0H14c-2 0-4-2-4-4V72a4 4 0 0 0 0-8v-8c0-2 2-4 4-4z" />
        <Ink d="M17 57h45v26H17z" width={1} strokeOpacity={0.6} />
        <Ink d="M69 56v28" width={1.3} strokeDasharray="1.8 2.2" />
        <Wash color="lemon" shift={0.4} d="M40 59l3.1 6.4 7 1-5.1 4.9 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-4.9 7-1z" />
        <Ink d="M40 59l3.1 6.4 7 1-5.1 4.9 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-4.9 7-1z" width={1.2} />
        <Ink d="M75 62h9M75 68h11M75 74h7M75 80h10" width={1.3} strokeOpacity={0.6} />
      </Turned>
    </>
  ),

  /* ---------------- Odds and ends ---------------- */

  sock: () => (
    <>
      <Ground rx={34} />
      {/* A long striped sock, its heel and toe in a different colour, lying with its foot to the right. */}
      <Wash color="sky" d="M28 10H58V54C58 58 61 61 65 62L82 66C90 68 94 74 93 80 92 87 85 92 77 92H40C30 92 26 86 26 78L28 10Z" />
      <Wash color="red" pool={false} d="M27.6 26h30.4v7H27.4zM27.2 42h30.8v7H27z" />
      <Wash color="red" pool={false} d="M26.2 74c6 0 12 2 14 6s1 9-1 12h-1C30 92 26 86 26 78z" />
      <Wash color="red" pool={false} d="M80 65.5l2 .5C90 68 94 74 93 80 92 87 85 92 77 92c-2-6-2-18 3-26.5z" />
      <Ink d="M28 10H58V54C58 58 61 61 65 62L82 66C90 68 94 74 93 80 92 87 85 92 77 92H40C30 92 26 86 26 78L28 10Z" />
      <Wash color="white" pool={false} d="M28 10H58v9H27.8z" />
      <Ink d="M27.8 19H58M32 11v7M37 11v7M42 11v7M47 11v7M52 11v7" width={1.1} strokeOpacity={0.6} />
      <Ink d="M26.5 74c6 0 12 2 14 6s1 9-1 12M80 66c-4 8-5 18-3 26" width={1.2} />
      <Shine d="M33 56v14" opacity={0.6} />
    </>
  ),

  umbrella: () => (
    <>
      <Ground rx={30} />
      {/* Raindrops bouncing off. */}
      <Wash color="sky" pool={false} shift={0} d="M14 6c1.5 2.5 2.5 4 2.5 5a2.5 2.5 0 0 1-5 0c0-1 1-2.5 2.5-5zM84 4c1.5 2.5 2.5 4 2.5 5a2.5 2.5 0 0 1-5 0c0-1 1-2.5 2.5-5zM92 20c1 2 2 3 2 4a2 2 0 0 1-4 0c0-1 1-2 2-4z" />
      {/* A domed canopy in alternating red and yellow panels, scalloped between the ribs. */}
      <Wash color="red" d="M8 52C8 28 28 12 50 12s42 16 42 40Q81.5 44 71 52Q60.5 44 50 52Q39.5 44 29 52Q18.5 44 8 52z" />
      <Wash color="lemon" pool={false} d="M50 12Q32 28 29 52Q39.5 44 50 52zM50 12C72 12 92 28 92 52Q81.5 44 71 52Q68 28 50 12z" />
      <Ink d="M8 52C8 28 28 12 50 12s42 16 42 40Q81.5 44 71 52Q60.5 44 50 52Q39.5 44 29 52Q18.5 44 8 52z" />
      <Ink d="M50 12Q32 28 29 52M50 12Q68 28 71 52" width={1.3} />
      <Ink d="M50 12V5" width={2.2} />
      <Ink d="M50 12V86" width={2.2} />
      <Tube color="brown" width={3.4} d="M50 80v6c0 6-9 8-11 2" />
      <Shine d="M20 38c4-10 12-17 21-20" />
    </>
  ),

  kite: () => (
    <>
      <Ground rx={20} />
      {/* A tail of little bows trailing down to the ground. */}
      <Ink d="M62 62c-4 8-14 10-16 18s-12 10-22 12" width={1.2} />
      <Wash color="teal" shift={0.4} d="M50 72l-5-4v7zM50 72l5 3v-7zM36 86l-5-3v7zM36 86l5 3v-7z" />
      <Ink d="M50 72l-5-4v7zM50 72l5 3v-7zM36 86l-5-3v7zM36 86l5 3v-7z" width={1.1} />
      {/* The diamond in four panels, bowed a little by the wind, with its two crossed spars. */}
      <Wash color="red" d="M60 6Q46 16 34 28L61 27z" />
      <Wash color="lemon" d="M60 6Q75 14 88 26L61 27z" />
      <Wash color="lemon" d="M34 28Q47 46 62 62L61 27z" />
      <Wash color="red" d="M88 26Q77 46 62 62L61 27z" />
      <Ink d="M60 6Q46 16 34 28Q47 46 62 62Q77 46 88 26Q75 14 60 6z" />
      <Ink d="M60 6L62 62M34 28L88 26" width={1.4} />
      <Ink d="M46 24l3 2M70 40l-3 2" width={1} strokeOpacity={0.4} />
    </>
  ),

  key: () => (
    <>
      <Ground rx={36} />
      <Turned angle={-18} x={50} y={68}>
        {/* An old brass key: a round bow to hold, a long shank, and a toothed bit at the end. */}
        <Wash color="ochre" fillRule="evenodd" d={`${roughRound(24, 66, 15, 15, 3)}${roughRound(24, 66, 6.5, 6.5, 1)}`} />
        <Ink d={`${roughRound(24, 66, 15, 15, 3)}${roughRound(24, 66, 6.5, 6.5, 1)}`} />
        <Wash color="ochre" d="M38 63h50c1 0 2 1 2 3s-1 3-2 3H38z" />
        <Wash color="ochre" d="M76 69h12v13h-3v-5h-3v5h-3v-3h-3z" />
        <Ink d="M39 63h49c1 0 2 1 2 3s-1 3-2 3H39M76 69v11h3v3h3v-5h3v5h3V69" />
        <Ink d="M43 62v8M47 62v8" width={1.4} />
        <Shine d="M50 64.5h24" opacity={0.7} />
        <Shine d="M15 60c2-4 5-6 9-6" />
      </Turned>
      {/* A ribbon tied through the bow so it doesn't get lost. */}
      <Wash color="red" shift={0.4} d="M12 72c-4 4-6 10-4 16l4-1c-1-5 0-9 3-12zM14 72c2 6 6 10 11 12l1-4c-4-2-7-5-8-9z" />
      <Ink d="M12 72c-4 4-6 10-4 16l4-1c-1-5 0-9 3-12M14 72c2 6 6 10 11 12l1-4c-4-2-7-5-8-9" width={1.2} />
    </>
  ),

  button: () => (
    <>
      <Ground rx={28} />
      {/* A sewing button: raised rim, dished middle, four holes and a cross of thread. */}
      <Wash color="teal" d={roughRound(50, 61, 32, 31, 2)} />
      <Wash color="ink" opacity={0.12} pool={false} d={roughRound(50, 61, 24, 23, 5)} />
      <Ink d={roughRound(50, 61, 32, 31, 2)} />
      <Ink d={roughRound(50, 61, 24, 23, 5)} width={1.2} />
      <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M43 50a3.4 3.4 0 1 0 .1 0zM57 50a3.4 3.4 0 1 0 .1 0zM43 64a3.4 3.4 0 1 0 .1 0zM57 64a3.4 3.4 0 1 0 .1 0z" />
      <Tube color="red" width={2} d="M43 54L57 68M57 54L43 68" />
      <Shine d="M28 46c4-7 10-11 17-13" />
    </>
  ),

  marble: () => (
    <>
      <Ground rx={24} />
      {/* Clear glass with a twist of colour caught inside, and a bright window of light on top. */}
      <Wash color="sky" opacity={0.4} d={roughRound(50, 65, 28, 28, 3)} />
      <Wash color="red" opacity={0.85} pool={false} shift={0} d="M32 70c4-12 16-18 26-12-8-1-15 3-18 10 2 7 10 11 20 9-10 7-24 4-28-7z" />
      <Wash color="lemon" opacity={0.9} pool={false} shift={0} d="M68 58c-2 10-12 17-22 14 7-2 12-6 14-12-3-6-10-9-18-8 8-5 22-4 26 6z" />
      <Ink d={roughRound(50, 65, 28, 28, 3)} />
      <Shine d="M33 52c3-7 9-11 16-12" opacity={0.95} />
      <Dot x={36} y={58} r={1.6} color="white" />
      <Dot x={66} y={82} r={1.3} color="white" />
    </>
  ),

  candle: () => (
    <>
      <Ground rx={36} />
      <circle cx={50} cy={20} r={18} fill={PIGMENT.lemon} fillOpacity={0.18} />
      {/* The flame, gold outside and orange at its heart, leaning a little as it flickers. */}
      <Flicker>
        <Wash color="lemon" shift={0.3} d="M50 5c4 6 7 10 7 14 0 4-3 7-7 7s-7-3-7-7c0-4 3-8 7-14z" />
        <Wash color="orange" pool={false} shift={0} d="M50 13c2 3 3 5 3 7s-1.5 3-3 3-3-1-3-3 1-4 3-7z" />
        <Ink d="M50 5c4 6 7 10 7 14 0 4-3 7-7 7s-7-3-7-7c0-4 3-8 7-14z" width={1.3} />
      </Flicker>
      <Ink d="M50 26v6" width={1.6} />
      {/* A pale wax candle with drips running down from its melted top. */}
      <Wash color="white" d="M38 33c4-2 20-2 24 0v50H38z" />
      <Wash color="stone" opacity={0.45} pool={false} d="M55 36h5v46h-5z" />
      <Ink d="M38 33c4-2 20-2 24 0v50M38 33v50" />
      <Wash color="white" d="M38 33c2 2 3 4 3 10 0 2 3 2 3 0 0-4 1-7 3-8M56 34c0 4 1 6 1 12 0 2 3 2 3 0V34" />
      <Ink d="M38 33c2 2 3 4 3 10 0 2 3 2 3 0 0-4 1-7 3-8M56 34c0 4 1 6 1 12 0 2 3 2 3 0V34" width={1.3} />
      {/* A little brass holder with a finger ring. */}
      <Tube color="ochre" width={3} d="M80 86c8-1 12 3 9 7" />
      <Wash color="ochre" d="M12 87c0-4 17-7 38-7s38 3 38 7-17 6-38 6-38-2-38-6z" />
      <Ink d="M12 87c0-4 17-7 38-7s38 3 38 7-17 6-38 6-38-2-38-6z" />
      <Wash color="ochre" d="M35 78h30v6H35z" />
      <Ink d="M35 78h30v6H35z" width={1.5} />
      <Shine d="M41 50v24" opacity={0.6} />
    </>
  ),

  sandwich: () => (
    <>
      <Ground rx={42} />
      {/* Stacked from the bottom: bread, ham, a drooping slice of cheese, tomato, frilly lettuce, the top slice. */}
      <Wash color="ochre" d="M12 80c0-4 2-6 6-6h64c4 0 6 2 6 6v6c0 3-2 5-5 5H17c-3 0-5-2-5-5z" />
      <Wash color="white" opacity={0.5} pool={false} d="M16 78h68v4H16z" />
      <Ink d="M12 80c0-4 2-6 6-6h64c4 0 6 2 6 6v6c0 3-2 5-5 5H17c-3 0-5-2-5-5z" />
      <Wash color="rose" d="M10 71c10 2 20-2 30 0s20 3 30 0 14-2 20 0v4H10z" />
      <Ink d="M10 71c10 2 20-2 30 0s20 3 30 0 14-2 20 0" width={1.4} />
      <Wash color="lemon" d="M12 63h76l-2 8H62l-4 13-4-13H12z" />
      <Ink d="M12 63h76l-2 8H62l-4 13-4-13H12z" width={1.4} />
      <Wash color="ochre" opacity={0.7} pool={false} shift={0} d="M24 66a2 1.3 0 1 0 .1 0zM70 66a1.6 1.1 0 1 0 .1 0zM57.5 76a1.4 1.4 0 1 0 .1 0z" />
      <Wash color="red" d="M16 57h68c2 0 3 2 2 4.5H14c-1-2.5 0-4.5 2-4.5z" />
      <Ink d="M16 57h68c2 0 3 2 2 4.5H14c-1-2.5 0-4.5 2-4.5z" width={1.3} />
      <Wash color="green" d="M6 56c4-4 8 4 12 0s8 4 12 0 8 4 12 0 8 4 12 0 8 4 12 0 8 4 12 0 6 3 10 3v2H6z" />
      <Ink d="M6 56c4-4 8 4 12 0s8 4 12 0 8 4 12 0 8 4 12 0 8 4 12 0 8 4 12 0 6 3 10 3" width={1.4} />
      <Wash color="ochre" d="M12 52c0-14 14-22 38-22s38 8 38 22c0 3-2 4-4 4H16c-2 0-4-1-4-4z" />
      <Wash color="sienna" opacity={0.4} pool={false} d="M14 50c2-10 16-17 36-17s34 7 36 17c-6-8-18-12-36-12s-30 4-36 12z" />
      <Ink d="M12 52c0-14 14-22 38-22s38 8 38 22c0 3-2 4-4 4H16c-2 0-4-1-4-4z" />
      {/* A cocktail stick through the middle with an olive on top. */}
      <Tube color="ochre" width={1.6} d="M50 18v26" />
      <Wash color="green" shift={0.4} d="M50 11.5a5 4.5 0 1 0 .1 0z" />
      <Ink d="M50 11.5a5 4.5 0 1 0 .1 0z" width={1.3} />
      <Dot x={50} y={15.5} r={1.6} color="red" />
      <Ink d="M30 38l2 1M42 34l2 .5M60 35l2-.5M70 40l2-1" width={1.6} stroke={PIGMENT.white} strokeOpacity={0.8} />
    </>
  ),
};
