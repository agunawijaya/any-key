import type { ReactNode } from "react";
import { Dot, Ground, Ink, Shine, Wash, PIGMENT, type Pigment } from "../ink";
import type { PropArtMap } from "./types";

/*
 * Story props, first half: the leaning and stretching things (ladders,
 * ropes, slopes), grounds seen from above, rooms and surfaces, round things,
 * roofs and sails, and the containers. Each is drawn in a 300 × 200 box
 * standing on y = 190, in the same hand as the objects: wash first, ink over
 * it, highlights last. Where the maths needs a right angle, its little
 * square corner is inked in, so a reader sees the triangle the story means.
 */

type Pt = readonly [number, number];
/** A flat shape seen in gentle three-quarter view: front-left, front-right, back-right, back-left. */
type Quad = readonly [Pt, Pt, Pt, Pt];

const round1 = (n: number) => Math.round(n * 10) / 10;

const polar = (cx: number, cy: number, rx: number, ry: number, deg: number): Pt => {
  const a = (deg * Math.PI) / 180;
  return [round1(cx + rx * Math.cos(a)), round1(cy + ry * Math.sin(a))];
};

const polygon = (points: readonly Pt[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("") + "Z";
const segment = (a: Pt, b: Pt) => `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
const lerp = (a: Pt, b: Pt, t: number): Pt => [round1(a[0] + (b[0] - a[0]) * t), round1(a[1] + (b[1] - a[1]) * t)];

/**
 * A point on a flat quad, u across (left to right) and v into the distance.
 * Rows further back are squeezed a little, the way a lawn or a floor
 * shortens as it goes away from the eye.
 */
function onQuad(q: Quad, u: number, v: number): Pt {
  const depth = (v * 1.4) / (1 + 0.4 * v);
  return lerp(lerp(q[0], q[1], u), lerp(q[3], q[2], u), depth);
}

/** A band with an ink edge on both sides: a ladder rail, a pipe, a path. */
function Tube({ d, color, width, linecap = "round" }: { d: string; color: Pigment; width: number; linecap?: "round" | "butt" | "square" }) {
  return (
    <>
      <path d={d} fill="none" stroke={PIGMENT.ink} strokeWidth={width + 2.6} strokeLinecap={linecap} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={PIGMENT[color]} strokeWidth={width} strokeLinecap={linecap} strokeLinejoin="round" />
    </>
  );
}

/** Turns a group about a point; the origin is reset so no stylesheet transform-origin moves it. */
function Turn({ deg, x, y, children }: { deg: number; x: number; y: number; children: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${deg})`} style={{ transformOrigin: "0 0" }}>
      {children}
    </g>
  );
}

/* ---------- Labels and marks ---------- */

/**
 * The story's note, hand-lettered. A paper-coloured halo keeps it readable
 * where it has to cross a line, as if the painter left the paper bare there.
 */
function Label({ x, y, text, deg = 0, size = 18 }: { x: number; y: number; text: string; deg?: number; size?: number }) {
  const shown = text.length > 14 ? `${text.slice(0, 13)}…` : text;
  return (
    <text
      x={round1(x)}
      y={round1(y)}
      fontSize={size}
      textAnchor="middle"
      dominantBaseline="central"
      fill={PIGMENT.ink}
      stroke={PIGMENT.paper}
      strokeWidth={4.5}
      strokeLinejoin="round"
      paintOrder="stroke"
      transform={deg ? `rotate(${round1(deg)} ${round1(x)} ${round1(y)})` : undefined}
      style={{ fontFamily: "var(--wb-hand), cursive" }}
    >
      {shown}
    </text>
  );
}

/**
 * A label lying along a line (a ladder, a rope, a slope), turned to its
 * angle and never upside down. A negative offset sets it above the line.
 */
function LabelAlong({ from, to, text, offset = -14, size }: { from: Pt; to: Pt; text?: string; offset?: number; size?: number }) {
  if (!text) return null;
  const [a, b] = to[0] < from[0] ? [to, from] : [from, to];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy);
  const x = (a[0] + b[0]) / 2 - (dy / length) * offset;
  const y = (a[1] + b[1]) / 2 + (dx / length) * offset;
  return <Label x={x} y={y} text={text} deg={(Math.atan2(dy, dx) * 180) / Math.PI} size={size} />;
}

/** A measuring line with little end stops, its label sitting in a gap at the middle. Drawn only when there is a label. */
function Dimension({ from, to, text, size = 17 }: { from: Pt; to: Pt; text?: string; size?: number }) {
  if (!text) return null;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy);
  const nx = round1((-dy / length) * 5);
  const ny = round1((dx / length) * 5);
  const stop = ([x, y]: Pt) => `M${round1(x - nx)} ${round1(y - ny)}l${round1(nx * 2)} ${round1(ny * 2)}`;
  return (
    <>
      <Ink d={segment(from, to) + stop(from) + stop(to)} width={1.1} strokeOpacity={0.75} />
      <LabelAlong from={from} to={to} text={text} offset={0} size={size} />
    </>
  );
}

/** The small square that marks a right angle at `at`, its sides running towards `a` and `b`. */
function Corner({ at, a, b, size = 11 }: { at: Pt; a: Pt; b: Pt; size?: number }) {
  const toward = (p: Pt): Pt => {
    const length = Math.hypot(p[0] - at[0], p[1] - at[1]);
    return [((p[0] - at[0]) / length) * size, ((p[1] - at[1]) / length) * size];
  };
  const [ax, ay] = toward(a);
  const [bx, by] = toward(b);
  const p1: Pt = [round1(at[0] + ax), round1(at[1] + ay)];
  const p2: Pt = [round1(p1[0] + bx), round1(p1[1] + by)];
  const p3: Pt = [round1(at[0] + bx), round1(at[1] + by)];
  return <Ink d={`M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}L${p3[0]} ${p3[1]}`} width={1.3} strokeOpacity={0.85} />;
}

/** A dashed guide line: a height, a radius, the way across. */
function Guide({ d, width = 1.3 }: { d: string; width?: number }) {
  return <Ink d={d} width={width} strokeDasharray="5 5" strokeOpacity={0.7} />;
}

/* ---------- Shared scenery ---------- */

/** The ground line a prop stands on, with a wobble so it isn't ruled. */
function GroundLine({ from = 16, to = 284 }: { from?: number; to?: number }) {
  const third = (to - from) / 3;
  return <Ink d={`M${from} 190.4c${round1(third * 0.5)}-1.2 ${round1(third)}.8 ${round1(third)}-.3s${round1(third)}.9 ${round1(third)}-.2s${round1(third)}.6 ${round1(third)}.1`} width={1.3} strokeOpacity={0.7} />;
}

/** Grass tufts: three short strokes fanning up from each point. */
function Tufts({ at }: { at: readonly Pt[] }) {
  const d = at.map(([x, y]) => `M${x - 3} ${y}l-1.5-4.5M${x} ${y}v-6M${x + 3} ${y}l1.6-4.5`).join("");
  return <Ink d={d} width={1} strokeOpacity={0.55} />;
}

/** A lawn, floor or paving lifted a little off the ground, so a plan seen from above still sits on the page. */
function Slab({ q, top, side = "brown", depth = 8 }: { q: Quad; top: Pigment; side?: Pigment; depth?: number }) {
  const [fl, fr] = q;
  return (
    <>
      <Wash color={side} opacity={0.7} d={polygon([fl, fr, [fr[0], fr[1] + depth], [fl[0], fl[1] + depth]])} />
      <Wash color={top} d={polygon(q)} />
      <Ink d={polygon(q)} />
      <Ink d={`M${fl[0]} ${fl[1]}v${depth}H${fr[0]}v${-depth}`} />
    </>
  );
}

/** A round thing with a rim: its top ellipse and the front of its edge, `depth` deep. */
function Disc({ cx, cy, rx, ry, depth, top, side, topOpacity }: { cx: number; cy: number; rx: number; ry: number; depth: number; top: Pigment; side: Pigment; topOpacity?: number }) {
  const edge = `M${cx - rx} ${cy}v${depth}A${rx} ${ry} 0 0 0 ${cx + rx} ${cy + depth}V${cy}A${rx} ${ry} 0 0 1 ${cx - rx} ${cy}Z`;
  const ellipse = `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
  return (
    <>
      {depth > 0 && <Wash color={side} d={edge} />}
      <Wash color={top} d={ellipse} opacity={topOpacity} />
      {depth > 0 && <Ink d={edge} />}
      <Ink d={ellipse} />
    </>
  );
}

/** A round tree seen from the side: a trunk and a lumpy crown. */
function RoundTree({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  const s = (n: number) => round1(n * size);
  const crown = `M${x - s(14)} ${y - s(20)}c${s(-6)}-${s(8)} ${s(2)}-${s(18)} ${s(10)}-${s(17)} ${s(2)}-${s(8)} ${s(14)}-${s(8)} ${s(16)}-${s(1)} ${s(8)} ${s(-1)} ${s(14)} ${s(6)} ${s(10)} ${s(14)} ${s(6)} ${s(4)} ${s(2)} ${s(12)}-${s(6)} ${s(13)}H${x - s(9)}c-${s(6)} 0-${s(9)}-${s(5)}-${s(5)}-${s(9)}z`;
  return (
    <>
      <Ink d={`M${x} ${y}v-${s(14)}`} width={round1(3 * size)} />
      <Wash color="green" d={crown} />
      <Wash color="sap" opacity={0.6} pool={false} d={`M${x - s(8)} ${y - s(30)}c${s(4)}-${s(4)} ${s(10)}-${s(4)} ${s(13)} 0-${s(4)} ${s(3)}-${s(9)} ${s(3)}-${s(13)} 0z`} />
      <Ink d={crown} width={1.4} />
    </>
  );
}

/** A brick wall's mortar: courses 13 high, the joints staggered half a brick each row. */
function brickJoints(x0: number, x1: number, top: number, bottom: number) {
  const course = 13;
  const brick = 26;
  let d = "";
  for (let row = 0, y = bottom; y > top; row++, y -= course) {
    const upper = Math.max(top, y - course);
    if (upper > top) d += `M${x0} ${upper}H${x1}`;
    for (let x = x0 + (row % 2 ? brick / 2 : brick); x < x1 - 2; x += brick) d += `M${x} ${y}V${upper}`;
  }
  return d;
}

/* ---------- The ladder: two rails resting on the ground and on the wall face ---------- */

const LADDER_FOOT: Pt = [76, 190];
const LADDER_TOP: Pt = [192, 34];
const LADDER_SPREAD = 22;

/** Rails and rungs of a ladder leaning on the wall; the back rail meets the wall a little lower, as a leaning ladder's does. */
const LADDER = (() => {
  const slope = (LADDER_TOP[1] - LADDER_FOOT[1]) / (LADDER_TOP[0] - LADDER_FOOT[0]);
  const backFoot: Pt = [LADDER_FOOT[0] + LADDER_SPREAD, LADDER_FOOT[1]];
  const backTop: Pt = [LADDER_TOP[0], round1(LADDER_FOOT[1] + slope * (LADDER_TOP[0] - backFoot[0]))];
  const length = Math.hypot(LADDER_TOP[0] - LADDER_FOOT[0], LADDER_TOP[1] - LADDER_FOOT[1]);
  const along: Pt = [(LADDER_TOP[0] - LADDER_FOOT[0]) / length, (LADDER_TOP[1] - LADDER_FOOT[1]) / length];
  const across: Pt = [-along[1], along[0]];
  const width = LADDER_SPREAD * Math.abs(along[1]);
  let rungs = "";
  for (let s = 14; ; s += 17) {
    const start: Pt = [LADDER_FOOT[0] + along[0] * s, LADDER_FOOT[1] + along[1] * s];
    const end: Pt = [start[0] + across[0] * width, start[1] + across[1] * width];
    if (end[1] < backTop[1] + 6) break;
    rungs += segment([round1(start[0]), round1(start[1])], [round1(end[0]), round1(end[1])]);
  }
  return { front: segment(LADDER_FOOT, LADDER_TOP), back: segment(backFoot, backTop), rungs, backFoot };
})();

const WALL_MORTAR = brickJoints(192, 268, 22, 190);

/* ---------- Plans on the ground ---------- */

const FIELD: Quad = [[24, 172], [276, 172], [250, 50], [50, 50]];
const PARK: Quad = [[20, 172], [280, 172], [254, 52], [46, 52]];
const LAKE_LAWN: Quad = [[16, 174], [284, 174], [258, 56], [42, 56]];
const PADDOCK: Quad = [[24, 160], [276, 160], [252, 64], [48, 64]];
const PATIO: Quad = [[28, 164], [272, 164], [246, 66], [54, 66]];
const FLOOR: Quad = [[26, 164], [274, 164], [238, 88], [62, 88]];
const RUG: Quad = [[36, 166], [264, 166], [236, 94], [64, 94]];
const TILES: Quad = [[26, 164], [274, 164], [248, 68], [52, 68]];
const YOGA_MAT: Quad = [[26, 168], [206, 168], [194, 104], [50, 104]];
const PLACEMAT: Quad = [[18, 182], [282, 182], [256, 108], [44, 108]];

/** The lines of a grid laid on a quad: `across` columns and `deep` rows. */
function gridLines(q: Quad, across: number, deep: number) {
  let d = "";
  for (let i = 1; i < across; i++) d += segment(onQuad(q, i / across, 0), onQuad(q, i / across, 1));
  for (let j = 1; j < deep; j++) d += segment(onQuad(q, 0, j / deep), onQuad(q, 1, j / deep));
  return d;
}

/** One cell of a grid on a quad, as a closed path. */
const gridCell = (q: Quad, across: number, deep: number, i: number, j: number) =>
  polygon([onQuad(q, i / across, j / deep), onQuad(q, (i + 1) / across, j / deep), onQuad(q, (i + 1) / across, (j + 1) / deep), onQuad(q, i / across, (j + 1) / deep)]);

/** A strip along a line on a quad, from (u1, v1) to (u2, v2): a path or a fence line. */
const quadLine = (q: Quad, u1: number, v1: number, u2: number, v2: number) => segment(onQuad(q, u1, v1), onQuad(q, u2, v2));

/** The posts and two rails of a fence along one edge of the paddock; posts further back are drawn shorter. */
function fenceRun(from: Pt, to: Pt, nearHeight: number, farHeight: number, posts: number) {
  let postsPath = "";
  let rails = "";
  const tops: Pt[] = [];
  const mids: Pt[] = [];
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    const [x, y] = lerp(from, to, t);
    const h = round1(nearHeight + (farHeight - nearHeight) * t);
    postsPath += `M${x} ${y}v-${h}`;
    tops.push([x, round1(y - h * 0.86)]);
    mids.push([x, round1(y - h * 0.45)]);
  }
  rails += tops.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
  rails += mids.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join("");
  return { postsPath, rails };
}

const PADDOCK_FENCE = {
  back: fenceRun(onQuad(PADDOCK, 0, 1), onQuad(PADDOCK, 1, 1), 13, 13, 5),
  left: fenceRun(onQuad(PADDOCK, 0, 1), onQuad(PADDOCK, 0, 0), 13, 24, 3),
  right: fenceRun(onQuad(PADDOCK, 1, 1), onQuad(PADDOCK, 1, 0), 13, 24, 3),
  frontLeft: fenceRun(onQuad(PADDOCK, 0, 0), onQuad(PADDOCK, 0.4, 0), 24, 24, 2),
  frontRight: fenceRun(onQuad(PADDOCK, 0.6, 0), onQuad(PADDOCK, 1, 0), 24, 24, 2),
};

/* ---------- The running track: a stadium shape squashed into three-quarter view ---------- */

const TRACK = { cx: 150, cy: 124, straight: 62, squash: 0.56 };

/** A stadium (two straights joined by half circles) of turn radius `r`, centred on the track. */
function stadium(r: number, drop = 0) {
  const { cx, straight, squash } = TRACK;
  const cy = TRACK.cy + drop;
  const ry = round1(r * squash);
  return `M${cx - straight} ${cy + ry}H${cx + straight}A${r} ${ry} 0 0 0 ${cx + straight} ${cy - ry}H${cx - straight}A${r} ${ry} 0 0 0 ${cx - straight} ${cy + ry}Z`;
}

/** The near half of a stadium's edge, from the left end round the front to the right end. */
function stadiumFront(r: number, drop: number) {
  const { cx, straight, squash } = TRACK;
  const cy = TRACK.cy + drop;
  const ry = round1(r * squash);
  return `M${cx - straight - r} ${cy}A${r} ${ry} 0 0 0 ${cx - straight} ${cy + ry}H${cx + straight}A${r} ${ry} 0 0 0 ${cx + straight + r} ${cy}`;
}

/* ---------- Round things ---------- */

/** Pieces of a round edge between two angles, for painting a band in stripes. */
function rimPiece(cx: number, cy: number, rx: number, ry: number, depth: number, from: number, to: number) {
  const [x1, y1] = polar(cx, cy, rx, ry, from);
  const [x2, y2] = polar(cx, cy, rx, ry, to);
  return `M${x1} ${y1}A${rx} ${ry} 0 0 1 ${x2} ${y2}v${depth}A${rx} ${ry} 0 0 0 ${x1} ${y1 + depth}Z`;
}

/** A wedge of an ellipse from its centre, for painted segments and pizza slices. */
function wedge(cx: number, cy: number, rx: number, ry: number, from: number, to: number) {
  const [x1, y1] = polar(cx, cy, rx, ry, from);
  const [x2, y2] = polar(cx, cy, rx, ry, to);
  return `M${cx} ${cy}L${x1} ${y1}A${rx} ${ry} 0 0 1 ${x2} ${y2}Z`;
}

const POND = { cx: 150, cy: 128, rx: 108, ry: 36 };
const POND_STONES = Array.from({ length: 26 }, (_, i) => polar(POND.cx, POND.cy, POND.rx + 4, POND.ry + 2, i * (360 / 26) + 4));

const ROUNDABOUT = { cx: 150, cy: 122, rx: 124, ry: 36 };
const ROUNDABOUT_COLOURS: Pigment[] = ["red", "lemon", "blue", "green"];
const ROUNDABOUT_RAILS = [70, 160, 250, 340].map((deg) => {
  const [x, y] = polar(ROUNDABOUT.cx, ROUNDABOUT.cy, ROUNDABOUT.rx * 0.84, ROUNDABOUT.ry * 0.84, deg);
  return { deg, d: `M${x} ${y}v-32L${ROUNDABOUT.cx} ${ROUNDABOUT.cy - 58}` };
});

const PIZZA = { cx: 150, cy: 132, rx: 112, ry: 40 };
const PEPPERONI: Pt[] = [[104, 122], [140, 112], [186, 118], [214, 136], [170, 146], [120, 150], [80, 138], [156, 128], [228, 124], [92, 124]];
const BASIL: Pt[] = [[126, 132], [200, 128], [150, 152], [104, 142]];

const WHEEL = { cx: 124, cy: 114, r: 74 };
const WHEEL_SPOKES = Array.from({ length: 12 }, (_, i) => {
  const [x1, y1] = polar(WHEEL.cx, WHEEL.cy, 14, 14, i * 30 + 8);
  const [x2, y2] = polar(WHEEL.cx, WHEEL.cy, WHEEL.r - 10, WHEEL.r - 10, i * 30 + 8);
  return `M${x1} ${y1}L${x2} ${y2}`;
}).join("");

const CLOCK = { cx: 150, cy: 96, r: 56 };
const CLOCK_TICKS = Array.from({ length: 60 }, (_, i) => {
  const long = i % 5 === 0;
  const [x1, y1] = polar(CLOCK.cx, CLOCK.cy, CLOCK.r - (long ? 9 : 4), CLOCK.r - (long ? 9 : 4), i * 6);
  const [x2, y2] = polar(CLOCK.cx, CLOCK.cy, CLOCK.r - 1.5, CLOCK.r - 1.5, i * 6);
  return { long, d: `M${x1} ${y1}L${x2} ${y2}` };
});

/** The hands' angles for a time like "9:30 am"; with no time given the clock rests at ten past ten. */
function clockHands(label?: string) {
  const time = label?.match(/(\d{1,2})[:.](\d{2})/);
  const hour = time ? Number(time[1]) % 12 : 10;
  const minute = time ? Number(time[2]) % 60 : 10;
  return { hour: (hour + minute / 60) * 30 - 90, minute: minute * 6 - 90 };
}

const POOL = { cx: 150, cy: 120, rx: 124, ry: 40, depth: 34 };
const POOL_STRIPES = Array.from({ length: 10 }, (_, i) => ({ from: i * 18, to: (i + 1) * 18, colour: (i % 2 ? "white" : "blue") as Pigment }));

/* ---------- The drawings ---------- */

export const PROPS_A: PropArtMap = {
  "ladder-wall": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={132} />
      {/* The wall: brick courses up to a coping stone; its face is where the ladder rests. */}
      <Wash color="sienna" opacity={0.75} d="M192 22h76v168h-76z" />
      <Wash color="red" opacity={0.3} pool={false} d="M218 164h26v13h-26zM192 112h13v13h-13zM231 73h26v13h-26zM205 47h26v13h-26zM244 138h24v13h-24z" />
      <Ink d={WALL_MORTAR} width={0.9} strokeOpacity={0.5} />
      <Ink d="M192 22v168M268 22v168" />
      <Wash color="stone" d="M186 13h88v9h-88z" />
      <Ink d="M186 13.5c30-1 58 .6 88-.4v9h-88z" />
      <GroundLine />
      <Tufts at={[[40, 190], [150, 190], [178, 190], [284, 190]]} />
      {/* The ladder: the back rail first so the front rail crosses over the rungs' ends. */}
      <Tube d={LADDER.back} color="ochre" width={4.2} linecap="butt" />
      <Tube d={LADDER.rungs} color="ochre" width={2.6} linecap="butt" />
      <Tube d={LADDER.front} color="ochre" width={4.6} linecap="butt" />
      <Shine d="M86 174l40-55" opacity={0.5} />
      <Dot x={LADDER_FOOT[0]} y={189} r={3} />
      <Dot x={LADDER.backFoot[0]} y={189} r={3} />
      {/* Where the wall meets the ground: the right angle the sum is built on. */}
      <Corner at={[192, 190]} a={[170, 190]} b={[192, 160]} />
      <LabelAlong from={LADDER_FOOT} to={LADDER_TOP} text={label} offset={-18} />
    </>
  ),

  ramp: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={134} />
      {/* The house wall and its door at the top of the ramp. */}
      <Wash color="stone" opacity={0.7} d="M206 26h80v94h-80z" />
      <Ink d="M206 120V26h80v94" />
      <Wash color="blue" d="M226 44c0-4 3-6 7-6h22c4 0 7 2 7 6v76h-36z" />
      <Ink d="M226 120V44c0-4 3-6 7-6h22c4 0 7 2 7 6v76M231 50h26v28h-26zM231 86h26v28h-26z" width={1.3} />
      <Dot x={256} y={84} r={2.2} />
      {/* The landing: a stone step block the ramp climbs to. */}
      <Wash color="grey" opacity={0.55} d="M200 120h88v70h-88z" />
      <Ink d="M200 190v-70h88v70M200 146h88M200 168h88M236 120v26M258 146v22M226 168v22" width={1.2} />
      {/* The ramp: a wooden wedge, planks running up its side, grip strips across the top. */}
      <Wash color="ochre" d="M26 190L200 120v70z" />
      <Wash color="brown" opacity={0.35} pool={false} d="M120 190l80-32v32z" />
      <Ink d="M26 190L200 120v70" />
      <Ink d="M70 190l130-52M120 190l80-32M164 190l36-14" width={1} strokeOpacity={0.5} />
      <Ink d="M64 172.4l2.4 5.6M98 158.7l2.4 5.6M132 145l2.4 5.6M166 131.3l2.4 5.6" width={1.4} strokeOpacity={0.7} />
      <GroundLine />
      <Corner at={[200, 190]} a={[180, 190]} b={[200, 170]} />
      <Wash color="green" d="M268 120c-6-10-2-18 4-20 4 6 4 14 0 20zM274 120c2-12 10-16 16-14-2 8-8 14-16 14z" />
      <LabelAlong from={[26, 190]} to={[200, 120]} text={label} offset={-16} />
    </>
  ),

  slide: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={132} />
      {/* The steps up: two posts and their rungs, standing straight up from the ground. */}
      <Tube d="M232 190V30c0-6 4-9 10-8" color="blue" width={4.6} />
      <Tube d="M208 190V30c0-6-4-9-10-8" color="blue" width={4.6} />
      <Tube d="M208 172h24M208 154h24M208 136h24M208 118h24M208 100h24M208 82h24" color="sky" width={3} linecap="butt" />
      <Wash color="ochre" d="M194 58h50v8h-50z" />
      <Ink d="M194 58h50v8h-50z" width={1.4} />
      {/* The chute: one long red slope from the platform to a flat run-out near the ground. */}
      <Tube d="M112 132v58" color="blue" width={3.6} />
      <Wash color="red" d="M198 60L62 160c-12 9-22 13-40 13v9c20 0 32-4 44-13L204 68z" />
      <Ink d="M198 60L62 160c-12 9-22 13-40 13v9c20 0 32-4 44-13L204 68" />
      <Ink d="M196 52L58 154c-12 9-22 12-38 12" width={2.2} />
      <Ink d="M196 52v8M20 166v7" width={1.6} />
      <Shine d="M176 80L90 143" opacity={0.6} />
      <GroundLine />
      <Corner at={[208, 190]} a={[188, 190]} b={[208, 170]} />
      <LabelAlong from={[22, 173]} to={[198, 52]} text={label} offset={-16} />
    </>
  ),

  "tent-rope": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={134} />
      {/* The tent's long side running back, then the front with its door tied open. */}
      <Wash color="orange" opacity={0.7} d="M116 50L58 42 10 168l26 22z" />
      <Ink d="M116 50L58 42 10 168l26 22" width={1.4} />
      <Ink d="M100 48L44 162M84 46L28 158" width={1} strokeOpacity={0.4} />
      <Wash color="orange" d="M116 50l84 140H36z" />
      <Wash color="ochre" opacity={0.75} d="M116 76l28 114H90z" />
      <Ink d="M116 50l84 140H36z" />
      <Ink d="M116 76c-6 40-14 80-26 114M116 76c8 40 16 80 28 114" width={1.4} />
      <Wash color="orange" opacity={0.9} d="M90 190c4-30 14-60 26-114-14 28-30 66-40 114zM144 190c-4-34-12-70-28-114 16 30 34 70 42 114z" />
      {/* The pole stands straight up through the door and pokes out at the peak. */}
      <Tube d="M116 190V40" color="brown" width={3.2} linecap="butt" />
      <Dot x={116} y={38} r={3} />
      {/* The guy rope, pegged out on the right. */}
      <Ink d="M116 42c50 44 100 92 154 146" width={1.4} />
      <Wash color="brown" d="M266 182l9 8h-5l-8-6z" />
      <Ink d="M262 182l10 9M268 186l6-4" width={1.6} />
      <GroundLine />
      <Corner at={[116, 190]} a={[136, 190]} b={[116, 170]} size={10} />
      <LabelAlong from={[116, 42]} to={[270, 188]} text={label} offset={-14} />
    </>
  ),

  "flagpole-rope": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={130} />
      {/* The flag: a sun on green, flying out to the right. */}
      <g className="wb-sway">
        <Wash color="green" d="M200 24c22-6 40 6 70 0v44c-30 6-48-6-70 0z" />
        <Wash color="lemon" pool={false} d="M228 46a8 8 0 1 0 16 0a8 8 0 1 0-16 0z" />
        <Ink d="M200 24c22-6 40 6 70 0v44c-30 6-48-6-70 0" />
        <Ink d="M226 46a10 10 0 1 0 20 0a10 10 0 1 0-20 0" width={1.2} />
      </g>
      {/* The pole, straight up, with its halyard and a gilt ball on top. */}
      <Tube d="M196 190V20" color="grey" width={4} linecap="butt" />
      <Wash color="lemon" d="M192 16a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" />
      <Ink d="M192 16a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0" width={1.3} />
      <Ink d="M200 24v120M200 70l-2 2" width={0.9} strokeOpacity={0.6} />
      <Shine d="M195 40v120" opacity={0.45} />
      <Wash color="sap" opacity={0.6} pool={false} d="M182 190c4-6 22-6 28 0z" />
      {/* The guy rope from the top of the pole to a peg far out on the left. */}
      <Ink d="M196 26C150 74 92 132 34 188" width={1.4} />
      <Wash color="brown" d="M36 182l-9 8h5l8-6z" />
      <Ink d="M40 182l-10 9M32 186l-6-4" width={1.6} />
      <GroundLine />
      <Tufts at={[[70, 190], [250, 190]]} />
      <Corner at={[196, 190]} a={[176, 190]} b={[196, 170]} />
      <LabelAlong from={[196, 26]} to={[34, 188]} text={label} offset={-14} />
    </>
  ),

  "kite-string": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={128} />
      {/* How high the kite flies: a dashed drop straight down to the ground. */}
      <Guide d="M232 60V190" />
      {/* The kite: a diamond of red and lemon, with crossed spars and a ribbon tail. */}
      <Ink d="M232 78c10 10 26 10 32 22s-4 22 6 32 22 6 24 14" width={1.2} />
      <Wash color="lemon" d="M270 96l7 4-7 4-4-4zM260 126l8 2-5 6-5-4zM284 140l8 2-4 6-6-4z" pool={false} />
      <Wash color="red" d="M232 10l26 34-26 34z" />
      <Wash color="lemon" d="M232 10l-26 34 26 34z" />
      <Ink d="M232 10l26 34-26 34-26-34z" />
      <Ink d="M232 10v68M206 44h52" width={1.2} />
      <Shine d="M222 26l-8 12" opacity={0.6} />
      {/* The string, held on a reel staked into the grass. */}
      <Ink d="M232 52C170 98 110 140 56 174" width={1.2} />
      <Tube d="M52 190v-20" color="brown" width={3} linecap="butt" />
      <Wash color="ochre" d="M44 168h16v8H44z" />
      <Ink d="M42 166h20M42 178h20M46 166v12M58 166v12" width={1.4} />
      <GroundLine />
      <Tufts at={[[90, 190], [150, 190], [270, 190]]} />
      <Corner at={[232, 190]} a={[212, 190]} b={[232, 170]} />
      <LabelAlong from={[56, 174]} to={[232, 52]} text={label} offset={-14} />
    </>
  ),

  zipwire: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={134} />
      {/* The tower: two posts braced with a cross, a deck and a hand rail. */}
      <Tube d="M34 190V36M74 190V36" color="brown" width={4} linecap="butt" />
      <Tube d="M34 180L74 100M74 180L34 100" color="ochre" width={2.4} linecap="butt" />
      <Tube d="M34 40h40" color="ochre" width={2.4} linecap="butt" />
      <Wash color="ochre" d="M26 58h56v8H26z" />
      <Ink d="M26 58h56v8H26z" width={1.4} />
      {/* The wire, running down to a short landing post. */}
      <Ink d="M76 40C140 76 210 114 270 140" width={1.5} />
      <Tube d="M270 190v-54" color="brown" width={4} linecap="butt" />
      <Wash color="red" d="M262 146h14v6h-14z" />
      <Ink d="M262 146h14v6h-14z" width={1.1} />
      {/* The trolley riding the wire, its handle bar hanging below. */}
      <Wash color="grey" d="M150 76l14 6-3 6-14-6z" />
      <Ink d="M150 76l14 6-3 6-14-6z" width={1.2} />
      <Ink d="M155 85v28M146 113h18" width={1.6} />
      <Wash color="lemon" pool={false} d="M146 111h18v4h-18z" />
      <GroundLine />
      <Tufts at={[[120, 190], [200, 190]]} />
      <Corner at={[74, 190]} a={[94, 190]} b={[74, 170]} />
      <LabelAlong from={[76, 40]} to={[270, 140]} text={label} offset={-14} />
    </>
  ),

  "mast-rope": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      {/* The water the boat sits in. */}
      <Wash color="sky" opacity={0.6} d="M14 172c20-4 40 4 60 0s40-4 60 0 40 4 60 0 40-4 60 0 26 2 34 0v18H14z" />
      <Ink d="M14 172c20-4 40 4 60 0s40-4 60 0 40 4 60 0 40-4 60 0 26 2 34 0" width={1.2} strokeOpacity={0.6} />
      {/* The mast, straight up from the deck, and a furled sail on the boom behind it. */}
      <Tube d="M128 148V20" color="brown" width={4} linecap="butt" />
      <Tube d="M128 126L56 130" color="brown" width={3} />
      <Wash color="white" d="M60 124c20-6 46-8 66-6v8c-20-2-46 0-66 4z" />
      <Ink d="M60 124c20-6 46-8 66-6v8c-20-2-46 0-66 4zM78 120l-2 8M98 118l-1 8" width={1.2} />
      <Wash color="red" pool={false} d="M128 18l14 4-14 4z" />
      {/* The hull: white with a teal stripe, its bow lifting on the right. */}
      <Wash color="white" d="M40 148l210-4c-6 20-24 34-50 36H86c-26-2-40-16-46-32z" />
      <Wash color="teal" pool={false} d="M48 160c60 2 130 2 192-2-2 4-4 6-8 8-60 4-120 4-178 2-2-2-4-4-6-8z" />
      <Ink d="M40 148l210-4c-6 20-24 34-50 36H86c-26-2-40-16-46-32z" />
      {/* The forestay: a straight rope from the masthead down to the bow. */}
      <Ink d="M128 22L248 144" width={1.4} />
      <Corner at={[128, 148]} a={[148, 148]} b={[128, 128]} size={10} />
      <LabelAlong from={[128, 22]} to={[248, 144]} text={label} offset={-14} />
    </>
  ),

  "toboggan-slope": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      {/* The hill: snow on a straight slope, steep at the back. */}
      <Wash color="white" d="M10 190C10 130 22 72 42 50c4-5 10-6 14-2L280 190z" />
      <Wash color="sky" opacity={0.4} pool={false} d="M12 190c2-50 12-100 30-126-6 30-4 80 8 126z" />
      <Ink d="M10 190C10 130 22 72 42 50c4-5 10-6 14-2L280 190" />
      {/* Two small pines on the brow. */}
      <Wash color="green" d="M28 74l8-22 8 22zM24 100l8-20 8 20z" />
      <Ink d="M28 74l8-22 8 22zM24 100l8-20 8 20zM36 74v6M32 100v6" width={1.2} />
      {/* How high and how far: a dashed drop at the top, square to the ground. */}
      <Guide d="M50 50V190" />
      <Ink d="M120 98l70 44M124 104l66 42" width={0.9} strokeOpacity={0.4} />
      {/* The toboggan sliding down, turned to the slope. */}
      <Turn deg={32.6} x={212} y={146}>
        <g transform="scale(1.35)">
        <Wash color="red" d="M-26-12h44c4 0 6 2 6 5v3h-50z" />
        <Ink d="M-26-12h44c4 0 6 2 6 5v3h-50zM-14-12v8M0-12v8" width={1.3} />
        <Ink d="M-30-1h50c8 0 12-4 12-10M-22-4v3M10-4v3" width={1.8} />
        </g>
      </Turn>
      <Corner at={[50, 190]} a={[70, 190]} b={[50, 170]} />
      <LabelAlong from={[56, 48]} to={[230, 158]} text={label} offset={-16} />
    </>
  ),

  "field-paths": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={140} />
      <Slab q={FIELD} top="sap" />
      {/* A hedge along the far side and a tree in the corner. */}
      <Wash color="green" d="M50 50c4-8 12-8 16-2 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-4 12 2z" />
      <Ink d="M50 50c4-8 12-8 16-2 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-6 16 0 4-6 12-4 12 2" width={1.2} />
      <RoundTree x={246} y={64} size={1.1} />
      {/* The paths along two sides of the field, and the worn shortcut straight across it. */}
      <Tube d={quadLine(FIELD, 0.04, 0.07, 1, 0.07) + quadLine(FIELD, 0.04, 0.07, 0.04, 1)} color="ochre" width={8} linecap="butt" />
      <path d={segment(onQuad(FIELD, 0.98, 0.07), onQuad(FIELD, 0.04, 0.98))} fill="none" stroke={PIGMENT.brown} strokeWidth={4} strokeDasharray="7 6" strokeLinecap="round" />
      <Tufts at={[[110, 130], [180, 100], [210, 150], [90, 80], [140, 70]]} />
      <Corner at={onQuad(FIELD, 0.04, 0.07)} a={onQuad(FIELD, 0.2, 0.07)} b={onQuad(FIELD, 0.04, 0.3)} size={13} />
      <LabelAlong from={onQuad(FIELD, 0.98, 0.07)} to={onQuad(FIELD, 0.04, 0.98)} text={label} offset={-14} />
    </>
  ),

  "park-paths": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={140} />
      <Slab q={PARK} top="green" />
      {/* Round trees above the shortcut, a duck pond below it. */}
      <Wash color="sky" d="M182 140c0-6 12-10 26-10s24 4 24 10-10 10-24 10-26-4-26-10z" />
      <Ink d="M182 140c0-6 12-10 26-10s24 4 24 10-10 10-24 10-26-4-26-10z" width={1.3} />
      <RoundTree x={60} y={96} size={0.9} />
      <RoundTree x={100} y={70} size={0.8} />
      <RoundTree x={150} y={64} size={0.75} />
      {/* Paved paths along the front and up the right side, meeting square at the lamp. */}
      <Tube d={quadLine(PARK, 0.02, 0.08, 0.94, 0.08) + quadLine(PARK, 0.94, 0.08, 0.94, 1)} color="stone" width={9} linecap="butt" />
      <path d={segment(onQuad(PARK, 0.03, 0.08), onQuad(PARK, 0.94, 0.98))} fill="none" stroke={PIGMENT.brown} strokeWidth={3.6} strokeDasharray="7 6" strokeLinecap="round" />
      <Ink d="M262 158v-28" width={2} />
      <Wash color="lemon" d="M257 124h10l-2 7h-6z" />
      <Ink d="M257 124h10l-2 7h-6zM259 124l3-4 3 4" width={1.2} />
      {/* A bench by the front path. */}
      <Ink d="M120 152h30M120 147h30M123 152v6M147 152v6" width={1.8} />
      <Corner at={onQuad(PARK, 0.94, 0.08)} a={onQuad(PARK, 0.78, 0.08)} b={onQuad(PARK, 0.94, 0.3)} size={13} />
      <LabelAlong from={onQuad(PARK, 0.03, 0.08)} to={onQuad(PARK, 0.94, 0.98)} text={label} offset={-14} />
    </>
  ),

  "lake-shore": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={140} />
      <Slab q={LAKE_LAWN} top="sap" />
      {/* The lake with its sandy shore. */}
      <path d="M56 118c-4-24 20-42 54-44 22-2 34 8 56 4 30-6 64-2 72 18 8 18-6 34-24 42-24 10-52 12-80 14-36 2-74-10-78-34z" fill="none" stroke={PIGMENT.ochre} strokeOpacity={0.8} strokeWidth={10} strokeLinejoin="round" />
      <Wash color="blue" opacity={0.75} d="M56 118c-4-24 20-42 54-44 22-2 34 8 56 4 30-6 64-2 72 18 8 18-6 34-24 42-24 10-52 12-80 14-36 2-74-10-78-34z" />
      <Ink d="M56 118c-4-24 20-42 54-44 22-2 34 8 56 4 30-6 64-2 72 18 8 18-6 34-24 42-24 10-52 12-80 14-36 2-74-10-78-34z" />
      <Shine d="M96 94c10-3 22-3 30 0M170 100c12-2 22 0 30 3M120 140c12 2 24 2 34 0" opacity={0.55} />
      {/* Reeds on the near shore, a jetty and a rowing boat. */}
      <Ink d="M66 150c-2-10-1-18 2-24M72 152c0-10 2-16 6-22M60 148c-4-8-6-14-6-20" width={1.4} />
      <Wash color="brown" d="M64 128a2 5 0 1 0 4 0a2 5 0 1 0-4 0zM74 128a2 5 0 1 0 4 0a2 5 0 1 0-4 0z" pool={false} />
      <Wash color="ochre" d="M144 170l2-30h12l2 30z" />
      <Ink d="M144 170l2-30h12l2 30zM145 160h14M145.5 150h13" width={1.2} />
      <Wash color="red" d="M198 138c10-4 26-4 34 0-4 6-28 6-34 0z" />
      <Ink d="M198 138c10-4 26-4 34 0-4 6-28 6-34 0z" width={1.3} />
      {/* The straight way across, from the tree on one shore to the post on the other. */}
      <RoundTree x={44} y={106} size={0.75} />
      <Ink d="M258 104v-20" width={2.4} />
      <Wash color="red" pool={false} d="M258 84l10 3-10 3z" />
      <Guide d="M52 102L256 98" width={1.5} />
      <LabelAlong from={[52, 102]} to={[256, 98]} text={label} offset={-12} />
    </>
  ),

  "garden-bed": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={132} />
      {/* A raised bed of boards: the far side, the soil, then the near boards. */}
      <Wash color="brown" opacity={0.6} d="M246 140l28-30v40l-28 32z" />
      <Wash color="sienna" opacity={0.7} d="M50 140h196l28-30H78z" />
      <Wash color="brown" opacity={0.7} pool={false} d="M58 136h182l18-20H82z" />
      <Ink d="M50 140h196l28-30H78zM246 140l28-30v40l-28 32" />
      <Ink d="M58 136h182l18-20H82zM246 160l28-30" width={1.1} strokeOpacity={0.6} />
      <Wash color="ochre" d="M50 140h196v42H50z" />
      <Ink d="M50 140h196v42H50zM50 161h196M120 140v21M190 161v21" />
      <Ink d="M60 150c10 1 20-1 30 0M150 172c12 1 22-1 32 0" width={0.9} strokeOpacity={0.45} />
      {/* Three rows of seedlings, smaller towards the back. */}
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3, 4, 5, 6].map((col) => {
          const x = round1(82 + col * 26 + row * 7 + (row === 0 ? -4 : 0));
          const y = round1(132 - row * 7);
          const s = round1(1 - row * 0.18);
          return (
            <g key={`${row}-${col}`}>
              <Wash color="green" pool={false} d={`M${x} ${y}c${round1(-8 * s)}-${round1(2 * s)}-${round1(10 * s)}-${round1(8 * s)}-${round1(8 * s)}-${round1(12 * s)} ${round1(5 * s)} 0 ${round1(8 * s)} ${round1(5 * s)} ${round1(8 * s)} ${round1(12 * s)}zM${x} ${y}c${round1(8 * s)}-${round1(2 * s)} ${round1(10 * s)}-${round1(8 * s)} ${round1(8 * s)}-${round1(12 * s)}-${round1(5 * s)} 0-${round1(8 * s)} ${round1(5 * s)}-${round1(8 * s)} ${round1(12 * s)}z`} />
              <Ink d={`M${x} ${y}v-${round1(9 * s)}`} width={1.1} />
            </g>
          );
        }),
      )}
      <Dimension from={[58, 172]} to={[238, 172]} text={label} />
    </>
  ),

  "paddock-fence": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={140} />
      <Slab q={PADDOCK} top="sap" depth={9} />
      <Tufts at={[[100, 120], [170, 100], [210, 130], [80, 90], [140, 140], [230, 90]]} />
      {/* A water trough inside. */}
      <Wash color="grey" d="M190 112h34l-3 10h-28z" />
      <Wash color="sky" pool={false} d="M192 113h30v3h-30z" />
      <Ink d="M190 112h34l-3 10h-28z" width={1.2} />
      {/* The fence, far side first, then the sides, then the near side with its gate. */}
      {[PADDOCK_FENCE.back, PADDOCK_FENCE.left, PADDOCK_FENCE.right].map((run, i) => (
        <g key={i}>
          <Ink d={run.rails} width={1.6} />
          <Tube d={run.postsPath} color="brown" width={2.4} linecap="butt" />
        </g>
      ))}
      {[PADDOCK_FENCE.frontLeft, PADDOCK_FENCE.frontRight].map((run, i) => (
        <g key={i}>
          <Tube d={run.rails} color="ochre" width={2} />
          <Tube d={run.postsPath} color="brown" width={3.6} linecap="butt" />
        </g>
      ))}
      <Tube d="M131 158.5v-20M169 158.5v-20M131 156h38M131 147.5h38M131 140h38M131 156l38-16" color="lemon" width={1.8} />
      <Dimension from={[24, 182]} to={[276, 182]} text={label} />
    </>
  ),

  "running-track": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={142} />
      {/* A grass base, the red track and the green infield. */}
      <Wash color="brown" opacity={0.6} d={stadium(84, 8)} />
      <Ink d={stadiumFront(84, 8)} />
      <Ink d={`M${TRACK.cx - TRACK.straight - 84} ${TRACK.cy}v8M${TRACK.cx + TRACK.straight + 84} ${TRACK.cy}v8`} />
      <Wash color="sap" d={stadium(84)} />
      <Ink d={stadium(84)} />
      <Wash color="sienna" d={stadium(74)} />
      <Wash color="green" opacity={0.85} d={stadium(46)} />
      <Ink d={stadium(74) + stadium(46)} width={1.4} />
      {/* Lane lines, and the start line across the near straight. */}
      <path d={stadium(53) + stadium(60) + stadium(67)} fill="none" stroke={PIGMENT.white} strokeOpacity={0.85} strokeWidth={1.2} />
      <path d={`M120 ${TRACK.cy + 46 * TRACK.squash}V${TRACK.cy + 74 * TRACK.squash}`} stroke={PIGMENT.white} strokeWidth={2.6} />
      <Ink d={`M122 ${TRACK.cy + 46 * TRACK.squash}V${TRACK.cy + 74 * TRACK.squash}`} width={0.8} strokeOpacity={0.6} />
      <Tufts at={[[130, 126], [170, 118]]} />
      <Dimension from={[TRACK.cx - TRACK.straight, 182]} to={[TRACK.cx + TRACK.straight, 182]} text={label} />
    </>
  ),

  patio: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      <Slab q={PATIO} top="stone" side="grey" />
      {/* Square paving slabs, a few laid in a slightly different stone. */}
      {[[0, 0], [2, 1], [4, 0], [1, 2], [3, 3], [0, 3], [4, 2]].map(([i, j]) => (
        <Wash key={`${i}-${j}`} color="grey" opacity={0.35} pool={false} shift={0} d={gridCell(PATIO, 5, 4, i, j)} />
      ))}
      <Ink d={gridLines(PATIO, 5, 4)} width={1.2} strokeOpacity={0.7} />
      {/* A pot of flowers in the far corner. */}
      <Wash color="sienna" d="M58 70h22l-3 18h-16z" />
      <Ink d="M58 70h22l-3 18h-16zM57 70h24" width={1.3} />
      <Wash color="green" d="M62 70c-6-8-4-16 2-18 2 6 4 12 4 18zM70 70c0-10 4-18 10-18 0 8-4 14-10 18z" />
      <Wash color="rose" pool={false} d="M63 50a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM76 50a3 3 0 1 0 6 0a3 3 0 1 0-6 0z" />
      <Dimension from={[28, 182]} to={[272, 182]} text={label} />
    </>
  ),

  "room-floor": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={138} />
      {/* The back wall with a window, and the left wall cut away to see in. */}
      <Wash color="lemon" opacity={0.55} d="M62 18h176v70H62z" />
      <Wash color="rose" opacity={0.5} d="M26 164l36-76V18L26 60z" />
      <Ink d="M26 164V60l36-42h176v70M62 18v70" />
      <Wash color="sky" d="M124 30h52v38h-52z" />
      <Ink d="M124 30h52v38h-52zM150 30v38M124 49h52" width={1.3} />
      <Ink d="M62 82h176M26 156l36-70" width={1.1} strokeOpacity={0.6} />
      {/* The floorboards, running away from us. */}
      <Slab q={FLOOR} top="ochre" side="brown" depth={7} />
      <Ink d={gridLines(FLOOR, 9, 1)} width={1} strokeOpacity={0.55} />
      <Ink d="M44 140h8M110 120h8M190 150h8M220 110h6M150 100h6" width={1} strokeOpacity={0.45} />
      <Dimension from={[26, 182]} to={[274, 182]} text={label} />
    </>
  ),

  carpet: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      {/* The rug's thickness, then its field, border and centre medallion. */}
      <Wash color="red" opacity={0.9} d={polygon([RUG[0], RUG[1], [RUG[1][0], RUG[1][1] + 4], [RUG[0][0], RUG[0][1] + 4]])} />
      <Wash color="red" d={polygon(RUG)} />
      <Wash color="ochre" pool={false} shift={0} d={polygon([onQuad(RUG, 0.05, 0.08), onQuad(RUG, 0.95, 0.08), onQuad(RUG, 0.95, 0.9), onQuad(RUG, 0.05, 0.9)])} />
      <Wash color="red" pool={false} shift={0} d={polygon([onQuad(RUG, 0.1, 0.18), onQuad(RUG, 0.9, 0.18), onQuad(RUG, 0.9, 0.8), onQuad(RUG, 0.1, 0.8)])} />
      <Wash color="blue" d={polygon([onQuad(RUG, 0.5, 0.26), onQuad(RUG, 0.7, 0.5), onQuad(RUG, 0.5, 0.74), onQuad(RUG, 0.3, 0.5)])} />
      <Wash color="lemon" pool={false} d={polygon([onQuad(RUG, 0.5, 0.4), onQuad(RUG, 0.57, 0.5), onQuad(RUG, 0.5, 0.6), onQuad(RUG, 0.43, 0.5)])} />
      <Ink d={polygon(RUG) + `M${RUG[0][0]} ${RUG[0][1]}v4H${RUG[1][0]}v-4`} />
      <Ink d={polygon([onQuad(RUG, 0.05, 0.08), onQuad(RUG, 0.95, 0.08), onQuad(RUG, 0.95, 0.9), onQuad(RUG, 0.05, 0.9)]) + polygon([onQuad(RUG, 0.1, 0.18), onQuad(RUG, 0.9, 0.18), onQuad(RUG, 0.9, 0.8), onQuad(RUG, 0.1, 0.8)])} width={1.1} />
      <Ink d={polygon([onQuad(RUG, 0.5, 0.26), onQuad(RUG, 0.7, 0.5), onQuad(RUG, 0.5, 0.74), onQuad(RUG, 0.3, 0.5)])} width={1.3} />
      {/* Corner motifs and a fringe at both ends. */}
      {[[0.16, 0.3], [0.84, 0.3], [0.16, 0.68], [0.84, 0.68]].map(([u, v]) => {
        const [x, y] = onQuad(RUG, u, v);
        return <Dot key={`${u}-${v}`} x={x} y={y} r={3} color="lemon" />;
      })}
      <Ink d={Array.from({ length: 11 }, (_, i) => { const [x, y] = onQuad(RUG, 0, i / 10); return `M${x} ${y}h-6`; }).join("")} width={1} />
      <Ink d={Array.from({ length: 11 }, (_, i) => { const [x, y] = onQuad(RUG, 1, i / 10); return `M${x} ${y}h6`; }).join("")} width={1} />
      <Dimension from={[36, 182]} to={[264, 182]} text={label} />
    </>
  ),

  "tiled-floor": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={138} />
      <Slab q={TILES} top="white" side="grey" />
      {/* Teal and white tiles in a chequer; three at the back are still to be laid. */}
      {Array.from({ length: 7 * 5 }, (_, n) => {
        const i = n % 7;
        const j = Math.floor(n / 7);
        const unlaid = (i === 6 && j >= 3) || (i === 5 && j === 4);
        if (unlaid) return <Wash key={n} color="stone" opacity={0.9} pool={false} shift={0} d={gridCell(TILES, 7, 5, i, j)} />;
        return (i + j) % 2 === 0 ? <Wash key={n} color="teal" opacity={0.75} pool={false} shift={0} d={gridCell(TILES, 7, 5, i, j)} /> : null;
      })}
      <Ink d={gridLines(TILES, 7, 5)} width={1.1} strokeOpacity={0.7} />
      {/* The stack of tiles waiting by the gap. */}
      <Wash color="teal" d="M226 64l20-6 18 6-20 6z" />
      <Wash color="white" d="M226 64v8l18 6v-8zM244 70v8l20-6v-8z" />
      <Ink d="M226 64l20-6 18 6-20 6zM226 64v8l18 6 20-6v-8M244 70v8M226 68l18 6 20-6" width={1.2} />
      <Dimension from={[26, 182]} to={[274, 182]} text={label} />
    </>
  ),

  "wall-paint": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      {/* The wall: bare plaster on the right, fresh teal on the left with roller stripes. */}
      <Wash color="stone" opacity={0.55} d="M34 30h212v152H34z" />
      <Wash color="teal" d="M34 30h118c-4 18 6 38 0 60-5 24 4 46-2 70-1 8 0 16 2 22H34z" />
      <Wash color="sky" opacity={0.25} pool={false} d="M50 34h16v144H50zM90 34h16v144H90zM128 34h12v144h-12z" />
      <Ink d="M34 182V30h212v152" />
      <Wash color="white" d="M30 182h220v8H30z" />
      <Ink d="M30 182h220v8H30z" width={1.3} />
      {/* The roller resting at the wet edge, its pole down to the floor. */}
      <Tube d="M164 98l52 88" color="brown" width={3.2} />
      <Wash color="teal" d="M146 82h30c3 0 4 2 4 4v8c0 2-1 4-4 4h-30c-3 0-4-2-4-4v-8c0-2 1-4 4-4z" />
      <Ink d="M146 82h30c3 0 4 2 4 4v8c0 2-1 4-4 4h-30c-3 0-4-2-4-4v-8c0-2 1-4 4-4zM164 98v6" width={1.4} />
      {/* The tin and the tray. */}
      <Wash color="grey" d="M256 150h30v40h-30z" />
      <Wash color="teal" pool={false} d="M256 150h30v5h-30z" />
      <Ink d="M256 150h30v40h-30zM258 150c0-10 26-10 26 0" width={1.4} />
      <Ink d="M266 168h10" width={1.2} />
      <Dimension from={[34, 18]} to={[246, 18]} text={label} />
    </>
  ),

  "picture-frame": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={110} />
      {/* The easel's legs, the back one first. */}
      <Tube d="M150 70l20 118" color="brown" width={3} />
      <Tube d="M146 48L96 190M154 48l50 142" color="ochre" width={4} />
      <Tube d="M82 148h136" color="ochre" width={4} linecap="butt" />
      {/* The frame, gilt with corner knots, and a little landscape in it. */}
      <Wash color="ochre" d="M72 44h156v100H72z" />
      <Wash color="sky" pool={false} shift={0} d="M88 58h124v72H88z" />
      <Wash color="sap" pool={false} d="M88 108c22-14 42-16 62-6 20-12 42-12 62-2v30H88z" />
      <Wash color="green" pool={false} d="M88 118c30-8 70-6 124 4v8H88z" />
      <Wash color="lemon" pool={false} d="M180 76a10 10 0 1 0 20 0a10 10 0 1 0-20 0z" />
      <Ink d="M118 112v-14M110 100c0-10 16-10 16 0s-16 8-16 0z" width={1.2} />
      <Ink d="M72 44h156v100H72zM88 58h124v72H88zM72 44l16 14M228 44l-16 14M72 144l16-14M228 144l-16-14" />
      <Dot x={76} y={48} r={2} color="lemon" />
      <Dot x={224} y={48} r={2} color="lemon" />
      <Dot x={76} y={140} r={2} color="lemon" />
      <Dot x={224} y={140} r={2} color="lemon" />
      <Dimension from={[72, 30]} to={[228, 30]} text={label} />
    </>
  ),

  banner: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      {/* Two poles and the cloth tied between them. */}
      <Tube d="M34 190V24M266 190V24" color="brown" width={4} linecap="butt" />
      <Dot x={34} y={22} r={4} />
      <Dot x={266} y={22} r={4} />
      <Wash color="lemon" d="M42 38c70 6 146 6 216 0v58c-70 6-146 6-216 0z" />
      <Wash color="red" pool={false} d="M42 38c70 6 146 6 216 0v8c-70 6-146 6-216 0zM42 88c70 6 146 6 216 0v8c-70 6-146 6-216 0z" />
      <Ink d="M42 38c70 6 146 6 216 0v58c-70 6-146 6-216 0z" />
      {/* Three stars across the middle. */}
      {[[96, 68, 0.8], [150, 68, 1.1], [204, 68, 0.8]].map(([x, y, s]) => {
        const star = Array.from({ length: 10 }, (_, i) => polar(x, y, i % 2 ? 5 * s : 12 * s, i % 2 ? 5 * s : 12 * s, i * 36 - 90));
        return (
          <g key={x}>
            <Wash color="blue" d={polygon(star)} />
            <Ink d={polygon(star)} width={1.2} />
          </g>
        );
      })}
      <Ink d="M34 34l8 4M34 100l8-4M266 34l-8 4M266 100l-8-4" width={1.2} />
      <GroundLine />
      <Dimension from={[42, 118]} to={[258, 118]} text={label} />
    </>
  ),

  mat: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={132} />
      {/* An exercise mat lying flat, its far end still rolled up. */}
      <Wash color="violet" opacity={0.9} d={polygon([YOGA_MAT[0], YOGA_MAT[1], [YOGA_MAT[1][0], YOGA_MAT[1][1] + 4], [YOGA_MAT[0][0], YOGA_MAT[0][1] + 4]])} />
      <Wash color="violet" d={polygon(YOGA_MAT)} />
      <Ink d={polygon(YOGA_MAT) + `M${YOGA_MAT[0][0]} ${YOGA_MAT[0][1]}v4H${YOGA_MAT[1][0]}v-4`} />
      <Ink d={quadLine(YOGA_MAT, 0, 0.12, 1, 0.12) + quadLine(YOGA_MAT, 0, 0.88, 1, 0.88)} width={1} strokeOpacity={0.5} />
      <Wash color="violet" d="M206 172c14 0 24-4 24-14l-12-58c-2-8-10-10-24-4l12 60c2 10-4 16 0 16z" />
      <Ink d="M206 172c14 0 24-4 24-14l-12-58c-2-8-10-10-24-4" />
      <Wash color="rose" opacity={0.6} d="M204 158a13 12 0 1 0 26 0a13 12 0 1 0-26 0z" />
      <Ink d="M204 158a13 12 0 1 0 26 0a13 12 0 1 0-26 0M217 158c0-3 4-3 4 0s-7 5-8 0 4-8 9-6" width={1.3} />
      <Dimension from={[26, 182]} to={[230, 182]} text={label} />
    </>
  ),

  "round-pond": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={140} />
      <Wash color="sap" opacity={0.6} d="M14 132c0-30 62-52 136-52s136 22 136 52-62 50-136 50S14 162 14 132z" />
      {/* Reeds at the back, behind the stones. */}
      <Ink d="M70 98c-2-16 0-28 4-38M78 98c2-14 6-24 10-30M62 98c-4-12-6-22-4-32" width={1.4} />
      <Wash color="brown" pool={false} d="M72 62a2.5 7 0 1 0 5 0a2.5 7 0 1 0-5 0zM86 70a2.5 7 0 1 0 5 0a2.5 7 0 1 0-5 0z" />
      {/* The water, round and still, ringed with stones. */}
      <Wash color="blue" opacity={0.75} d={`M${POND.cx - POND.rx} ${POND.cy}a${POND.rx} ${POND.ry} 0 1 0 ${POND.rx * 2} 0a${POND.rx} ${POND.ry} 0 1 0 -${POND.rx * 2} 0z`} />
      <Shine d="M90 116c18-6 40-8 60-6M170 140c18 0 34-4 44-8" opacity={0.5} />
      {POND_STONES.map(([x, y], i) => (
        <g key={i}>
          <Wash color={i % 3 ? "stone" : "grey"} shift={0.6} d={`M${x - 9} ${y}c0-4 4-6 9-6s9 2 9 6-4 5-9 5-9-1-9-5z`} />
          <Ink d={`M${x - 9} ${y}c0-4 4-6 9-6s9 2 9 6-4 5-9 5-9-1-9-5z`} width={1.1} />
        </g>
      ))}
      {/* Lily pads, a flower and a fish under the surface. */}
      <Wash color="green" d="M94 136c0-5 8-8 16-7l-6 5 8 2c-2 4-8 5-12 5-4 0-6-2-6-5z" />
      <Wash color="green" d="M196 108c0-4 7-6 13-5l-5 4 7 2c-2 3-7 4-10 4-3 0-5-2-5-5z" />
      <Wash color="rose" pool={false} d="M102 130l3-6 3 6 4-4-1 6h-12l-1-6z" />
      <Wash color="orange" opacity={0.7} pool={false} d="M170 148c6-5 14-5 18 0-4 5-12 5-18 0zm0 0l-6-4v8z" />
      <Dot x={POND.cx} y={POND.cy} r={2.6} />
      <Guide d={`M${POND.cx} ${POND.cy}H${POND.cx + POND.rx}`} width={1.5} />
      {label && <Label x={POND.cx + POND.rx / 2} y={POND.cy - 12} text={label} />}
    </>
  ),

  "round-table": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={84} />
      {/* A single pedestal on three splayed feet. */}
      <Tube d="M150 186l-54 2M150 186l54 2M150 186l-6-10" color="brown" width={4} />
      <Tube d="M150 100v84" color="brown" width={12} linecap="butt" />
      <Shine d="M146 106v70" opacity={0.4} />
      {/* The round top, its grain in loose rings. */}
      <Disc cx={150} cy={70} rx={122} ry={32} depth={10} top="ochre" side="brown" />
      <Ink d="M80 66c20-10 60-14 100-12M110 82c30 4 70 2 100-6" width={1} strokeOpacity={0.4} />
      {/* A jar of flowers set to the back. */}
      <Wash color="sky" d="M84 56c-2-6-2-12 0-16h10c2 4 2 10 0 16z" />
      <Ink d="M84 56c-2-6-2-12 0-16h10c2 4 2 10 0 16zM89 40V28M86 40l-6-10M92 40l6-9" width={1.2} />
      <Wash color="red" pool={false} d="M86 26a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM76 28a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM95 29a3 3 0 1 0 6 0a3 3 0 1 0-6 0z" />
      {label && <Guide d="M28 70H272" width={1.5} />}
      {label && <Label x={150} y={74} text={label} />}
    </>
  ),

  pizza: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={132} />
      {/* The wooden board with its handle. */}
      <Wash color="brown" d="M262 128h22c4 0 6 2 6 5s-2 5-6 5h-22z" />
      <Ink d="M262 128h22c4 0 6 2 6 5s-2 5-6 5h-22" width={1.3} />
      <Disc cx={150} cy={134} rx={128} ry={46} depth={8} top="ochre" side="brown" />
      {/* Crust, then the sauce and cheese, then the slices and toppings. */}
      <Wash color="sienna" d={`M${PIZZA.cx - PIZZA.rx} ${PIZZA.cy}a${PIZZA.rx} ${PIZZA.ry} 0 1 0 ${PIZZA.rx * 2} 0a${PIZZA.rx} ${PIZZA.ry} 0 1 0 -${PIZZA.rx * 2} 0z`} />
      <Wash color="lemon" pool={false} d={`M${PIZZA.cx - PIZZA.rx + 10} ${PIZZA.cy}a${PIZZA.rx - 10} ${PIZZA.ry - 5} 0 1 0 ${(PIZZA.rx - 10) * 2} 0a${PIZZA.rx - 10} ${PIZZA.ry - 5} 0 1 0 -${(PIZZA.rx - 10) * 2} 0z`} />
      <Wash color="orange" opacity={0.4} pool={false} d="M70 128c20-8 40 6 60-2s40-8 60 0 30 4 40 2c-10 14-60 22-90 20-30 0-60-8-70-20z" />
      <Ink d={`M${PIZZA.cx - PIZZA.rx} ${PIZZA.cy}a${PIZZA.rx} ${PIZZA.ry} 0 1 0 ${PIZZA.rx * 2} 0a${PIZZA.rx} ${PIZZA.ry} 0 1 0 -${PIZZA.rx * 2} 0z`} />
      <Ink d={`M${PIZZA.cx - PIZZA.rx + 10} ${PIZZA.cy}a${PIZZA.rx - 10} ${PIZZA.ry - 5} 0 1 0 ${(PIZZA.rx - 10) * 2} 0a${PIZZA.rx - 10} ${PIZZA.ry - 5} 0 1 0 -${(PIZZA.rx - 10) * 2} 0`} width={1.1} strokeOpacity={0.6} />
      {PEPPERONI.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <Wash color="red" shift={0.5} d={`M${x - 8} ${y}c0-3 4-5 8-5s8 2 8 5-4 4-8 4-8-1-8-4z`} />
          <Ink d={`M${x - 8} ${y}c0-3 4-5 8-5s8 2 8 5-4 4-8 4-8-1-8-4z`} width={1.1} />
        </g>
      ))}
      {BASIL.map(([x, y]) => (
        <Wash key={`${x}-${y}`} color="green" shift={0.4} d={`M${x - 6} ${y}c3-4 9-4 12 0-3 3-9 3-12 0z`} />
      ))}
      <Ink d={[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => segment([PIZZA.cx, PIZZA.cy], polar(PIZZA.cx, PIZZA.cy, PIZZA.rx - 8, PIZZA.ry - 4, deg))).join("")} width={1.2} strokeOpacity={0.75} />
      <Dimension from={[PIZZA.cx - PIZZA.rx, 72]} to={[PIZZA.cx + PIZZA.rx, 72]} text={label} />
    </>
  ),

  wheel: ({ label }) => (
    <>
      <Ground x={WHEEL.cx} y={190} rx={70} />
      {/* One turn of the wheel rolled out along the ground. */}
      <Guide d={`M${WHEEL.cx} 190H282`} width={1.6} />
      <Ink d="M276 185l8 5-8 5" width={1.6} />
      <Ink d={`M${WHEEL.cx} 185v10`} width={2} />
      {/* The wheel: iron tyre, wooden rim, twelve spokes and a hub. */}
      <circle cx={WHEEL.cx} cy={WHEEL.cy} r={WHEEL.r - 5} fill="none" stroke={PIGMENT.brown} strokeWidth={10} />
      <circle cx={WHEEL.cx} cy={WHEEL.cy} r={WHEEL.r - 0.5} fill="none" stroke={PIGMENT.grey} strokeWidth={3} />
      <Tube d={WHEEL_SPOKES} color="ochre" width={3.4} linecap="butt" />
      <Ink d={`M${WHEEL.cx - WHEEL.r} ${WHEEL.cy}a${WHEEL.r} ${WHEEL.r} 0 1 0 ${WHEEL.r * 2} 0a${WHEEL.r} ${WHEEL.r} 0 1 0 -${WHEEL.r * 2} 0M${WHEEL.cx - WHEEL.r + 10} ${WHEEL.cy}a${WHEEL.r - 10} ${WHEEL.r - 10} 0 1 0 ${(WHEEL.r - 10) * 2} 0a${WHEEL.r - 10} ${WHEEL.r - 10} 0 1 0 -${(WHEEL.r - 10) * 2} 0`} />
      <Wash color="brown" d={`M${WHEEL.cx - 15} ${WHEEL.cy}a15 15 0 1 0 30 0a15 15 0 1 0-30 0z`} />
      <Ink d={`M${WHEEL.cx - 15} ${WHEEL.cy}a15 15 0 1 0 30 0a15 15 0 1 0-30 0zM${WHEEL.cx - 5} ${WHEEL.cy}a5 5 0 1 0 10 0a5 5 0 1 0-10 0z`} />
      <Shine d={`M${WHEEL.cx - 52} ${WHEEL.cy - 40}c10-12 24-20 38-24`} opacity={0.5} />
      {/* A chalk mark where the roll starts. */}
      <Ink d={`M${WHEEL.cx} ${WHEEL.cy + WHEEL.r - 9}v8`} width={3} stroke={PIGMENT.red} />
      {label && <Label x={226} y={176} text={label} />}
    </>
  ),

  roundabout: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      <Wash color="grey" d="M126 160h48v24h-48z" />
      <Ink d="M126 160v24h48v-24" width={1.4} />
      {/* The spinning disc, painted in four colours round and round. */}
      <Disc cx={ROUNDABOUT.cx} cy={ROUNDABOUT.cy} rx={ROUNDABOUT.rx} ry={ROUNDABOUT.ry} depth={10} top="grey" side="blue" />
      {Array.from({ length: 8 }, (_, i) => (
        <Wash key={i} color={ROUNDABOUT_COLOURS[i % 4]} pool={false} shift={0} d={wedge(ROUNDABOUT.cx, ROUNDABOUT.cy, ROUNDABOUT.rx - 2, ROUNDABOUT.ry - 1, i * 45, (i + 1) * 45)} />
      ))}
      <Ink d={Array.from({ length: 8 }, (_, i) => segment([ROUNDABOUT.cx, ROUNDABOUT.cy], polar(ROUNDABOUT.cx, ROUNDABOUT.cy, ROUNDABOUT.rx, ROUNDABOUT.ry, i * 45))).join("")} width={1} strokeOpacity={0.5} />
      {/* Hand rails rising from the edge to the centre post. */}
      {ROUNDABOUT_RAILS.filter((rail) => rail.deg > 180).map((rail) => <Tube key={rail.deg} d={rail.d} color="lemon" width={2.6} />)}
      <Tube d={`M${ROUNDABOUT.cx} ${ROUNDABOUT.cy}V${ROUNDABOUT.cy - 62}`} color="red" width={5} linecap="butt" />
      <Wash color="red" d={`M${ROUNDABOUT.cx - 8} ${ROUNDABOUT.cy - 62}a8 4 0 1 0 16 0a8 4 0 1 0-16 0z`} />
      <Ink d={`M${ROUNDABOUT.cx - 8} ${ROUNDABOUT.cy - 62}a8 4 0 1 0 16 0a8 4 0 1 0-16 0z`} width={1.3} />
      {ROUNDABOUT_RAILS.filter((rail) => rail.deg < 180).map((rail) => <Tube key={rail.deg} d={rail.d} color="lemon" width={2.6} />)}
      {label && <Guide d={`M${ROUNDABOUT.cx} ${ROUNDABOUT.cy}H${ROUNDABOUT.cx + ROUNDABOUT.rx}`} width={1.6} />}
      {label && <Label x={ROUNDABOUT.cx + ROUNDABOUT.rx * 0.62} y={ROUNDABOUT.cy - 11} text={label} />}
    </>
  ),

  "clock-face": ({ label }) => {
    const hands = clockHands(label);
    const hourTip = polar(CLOCK.cx, CLOCK.cy, CLOCK.r * 0.52, CLOCK.r * 0.52, hands.hour);
    const minuteTip = polar(CLOCK.cx, CLOCK.cy, CLOCK.r * 0.8, CLOCK.r * 0.8, hands.minute);
    return (
      <>
        <Ground x={150} y={190} rx={100} />
        {/* A mantel clock: an arched wooden case on two little feet. */}
        <Wash color="brown" d="M66 182V96c0-50 38-78 84-78s84 28 84 78v86z" />
        <Ink d="M66 182V96c0-50 38-78 84-78s84 28 84 78v86z" />
        <Wash color="ink" opacity={0.85} pool={false} shift={0} d="M76 182h18v8H76zM206 182h18v8h-18z" />
        <Ink d="M62 182h176" width={2.2} />
        {/* The face: a brass bezel, minute ticks, and the four quarter numbers. */}
        <Wash color="ochre" d={`M${CLOCK.cx - CLOCK.r - 7} ${CLOCK.cy}a${CLOCK.r + 7} ${CLOCK.r + 7} 0 1 0 ${(CLOCK.r + 7) * 2} 0a${CLOCK.r + 7} ${CLOCK.r + 7} 0 1 0 -${(CLOCK.r + 7) * 2} 0z`} />
        <circle cx={CLOCK.cx} cy={CLOCK.cy} r={CLOCK.r} fill={PIGMENT.white} />
        <Ink d={`M${CLOCK.cx - CLOCK.r - 7} ${CLOCK.cy}a${CLOCK.r + 7} ${CLOCK.r + 7} 0 1 0 ${(CLOCK.r + 7) * 2} 0a${CLOCK.r + 7} ${CLOCK.r + 7} 0 1 0 -${(CLOCK.r + 7) * 2} 0M${CLOCK.cx - CLOCK.r} ${CLOCK.cy}a${CLOCK.r} ${CLOCK.r} 0 1 0 ${CLOCK.r * 2} 0a${CLOCK.r} ${CLOCK.r} 0 1 0 -${CLOCK.r * 2} 0`} />
        <Ink d={CLOCK_TICKS.filter((t) => !t.long).map((t) => t.d).join("")} width={0.8} strokeOpacity={0.6} />
        <Ink d={CLOCK_TICKS.filter((t) => t.long).map((t) => t.d).join("")} width={1.8} />
        {[["12", 0], ["3", 90], ["6", 180], ["9", 270]].map(([text, deg]) => {
          const [x, y] = polar(CLOCK.cx, CLOCK.cy, CLOCK.r - 19, CLOCK.r - 19, Number(deg) - 90);
          return (
            <text key={text} x={x} y={y} fontSize={15} textAnchor="middle" dominantBaseline="central" fill={PIGMENT.ink} style={{ fontFamily: "var(--wb-hand), cursive" }}>
              {text}
            </text>
          );
        })}
        <Ink d={`M${CLOCK.cx} ${CLOCK.cy}L${hourTip[0]} ${hourTip[1]}`} width={4} />
        <Ink d={`M${CLOCK.cx} ${CLOCK.cy}L${minuteTip[0]} ${minuteTip[1]}`} width={2.4} />
        <Dot x={CLOCK.cx} y={CLOCK.cy} r={3.4} color="red" />
        <Shine d={`M${CLOCK.cx - 40} ${CLOCK.cy - 26}c6-10 14-18 24-22`} opacity={0.6} />
        {/* A brass plate under the face carries the time in words. */}
        {label && (
          <>
            <Wash color="ochre" d="M110 160h80v18h-80z" />
            <Ink d="M110 160h80v18h-80z" width={1.2} />
            <Label x={150} y={169.5} text={label} size={15} />
          </>
        )}
      </>
    );
  },

  sail: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      <Wash color="sky" opacity={0.6} d="M14 174c20-4 40 4 60 0s40-4 60 0 40 4 60 0 40-4 60 0 26 2 34 0v16H14z" />
      <Ink d="M14 174c20-4 40 4 60 0s40-4 60 0 40 4 60 0 40-4 60 0 26 2 34 0" width={1.2} strokeOpacity={0.6} />
      {/* The mainsail: a right triangle between the mast and the boom, with its seams. */}
      <Wash color="white" d="M116 18v116h128C206 100 160 60 116 18z" />
      <Ink d="M116 18v116h128C206 100 160 60 116 18z" />
      <Ink d="M116 50h34M116 80h66M116 108h96" width={1} strokeOpacity={0.45} />
      <Tube d="M112 154V12" color="brown" width={4} linecap="butt" />
      <Tube d="M112 138H248" color="brown" width={3.4} />
      <Wash color="red" pool={false} d="M112 10l14 4-14 4z" />
      {/* The hull, bow to the left. */}
      <Wash color="blue" d="M30 150l230 4c-4 16-22 26-48 28H96c-30-2-56-14-66-32z" />
      <Wash color="white" opacity={0.6} pool={false} d="M40 158c70 4 140 4 212 2-2 4-6 6-10 8-64 2-130 2-192-2-4-2-8-4-10-8z" />
      <Ink d="M30 150l230 4c-4 16-22 26-48 28H96c-30-2-56-14-66-32z" />
      <Corner at={[116, 134]} a={[136, 134]} b={[116, 114]} />
      <LabelAlong from={[116, 18]} to={[244, 134]} text={label} offset={-14} />
    </>
  ),

  "gable-roof": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      {/* The side wall and the long roof slope running back, then the gable end facing us. */}
      <Wash color="stone" opacity={0.7} d="M236 104l30-16v88l-30 14z" />
      <Ink d="M236 104l30-16v88l-30 14" />
      <Wash color="red" d="M150 22l30-14 108 86-30 14z" />
      <Ink d="M150 22l30-14 108 86-30 14zM170 38l30-14M194 57l30-14M218 76l30-14" width={1.2} strokeOpacity={0.7} />
      <Wash color="sienna" d="M238 52h12v-26h-12z" />
      <Ink d="M238 66V26h12v34M236 26h16" width={1.4} />
      <Wash color="lemon" opacity={0.7} d="M64 104h172v86H64z" />
      <Wash color="lemon" opacity={0.7} d="M64 104l86-80 86 80z" />
      <Ink d="M64 190v-86h172v86" />
      {/* The barge boards along both slopes. */}
      <Tube d="M42 110L150 22l108 86" color="red" width={6} />
      {/* Door and windows. */}
      <Wash color="blue" d="M136 190v-38c0-6 4-10 14-10s14 4 14 10v38z" />
      <Ink d="M136 190v-38c0-6 4-10 14-10s14 4 14 10v38" width={1.4} />
      <Dot x={159} y={170} r={1.8} />
      <Wash color="sky" d="M84 126h30v26H84zM186 126h30v26h-30z" />
      <Ink d="M84 126h30v26H84zM186 126h30v26h-30zM99 126v26M201 126v26M84 139h30M186 139h30" width={1.3} />
      {/* The roof's height: a dashed drop from the ridge, square to the ceiling line. */}
      <Guide d="M150 30v74" />
      <Ink d="M68 104h164" width={1.1} strokeOpacity={0.6} />
      <Corner at={[150, 104]} a={[170, 104]} b={[150, 84]} size={10} />
      <LabelAlong from={[42, 110]} to={[150, 22]} text={label} offset={-14} />
    </>
  ),

  pennant: ({ label }) => (
    <>
      <Ground x={60} y={190} rx={40} />
      <Wash color="sap" opacity={0.6} pool={false} d="M40 190c6-8 34-8 40 0z" />
      <Tube d="M56 190V22" color="brown" width={4} linecap="butt" />
      <Dot x={56} y={20} r={4} color="lemon" />
      <Ink d="M52 20a4 4 0 1 0 8 0a4 4 0 1 0-8 0" width={1.2} />
      {/* The pennant: a long triangle with a pale band at the pole and a star on its body. */}
      <g className="wb-sway">
        <Wash color="red" d="M60 28c70 8 140 20 212 32-72 10-142 20-212 32z" />
        <Wash color="white" pool={false} d="M60 28c6 1 12 2 18 3v59c-6 1-12 2-18 2z" />
        <Ink d="M60 28c70 8 140 20 212 32-72 10-142 20-212 32zM78 31v59" />
        <Wash color="lemon" d={polygon(Array.from({ length: 10 }, (_, i) => polar(122, 60, i % 2 ? 6 : 14, i % 2 ? 6 : 14, i * 36 - 90)))} />
        <Ink d={polygon(Array.from({ length: 10 }, (_, i) => polar(122, 60, i % 2 ? 6 : 14, i % 2 ? 6 : 14, i * 36 - 90)))} width={1.2} />
        <LabelAlong from={[78, 31]} to={[272, 60]} text={label} offset={-12} />
      </g>
      <GroundLine from={20} to={100} />
    </>
  ),

  "fish-tank": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={128} />
      {/* The tank's far glass: the back edge and right side seen through the water. */}
      <Ink d="M74 34h182v120M256 34l-34 26" width={1.2} strokeOpacity={0.5} />
      {/* The water and the gravel bed. */}
      <Wash color="sky" opacity={0.5} d="M42 76l34-24h178l-32 24z" />
      <Wash color="blue" opacity={0.45} d="M42 76h180v102H42z" />
      <Wash color="teal" opacity={0.3} pool={false} d="M222 76l32-24v100l-32 26z" />
      <Wash color="ochre" d="M42 162c40-6 100-6 180 0v16H42z" />
      <Ink d="M52 170h2M70 168h2M94 172h2M120 167h2M150 171h2M180 168h2M204 172h2" width={2.2} strokeOpacity={0.5} />
      {/* Waving weed and two fish. */}
      <Wash color="green" d="M64 164c-8-20 8-30-2-52 14 16 2 30 10 52zM196 164c8-18-6-30 4-48-14 12 0 30-10 48zM208 164c4-12-2-20 4-30-8 8-2 20-10 30z" />
      <Ink d="M64 164c-8-20 8-30-2-52M196 164c8-18-6-30 4-48" width={1.1} />
      <Wash color="orange" d="M96 138c10-10 26-10 34 0-8 10-24 10-34 0zm0 0l-10-7v14z" />
      <Ink d="M96 138c10-10 26-10 34 0-8 10-24 10-34 0zm0 0l-10-7v14z" width={1.3} />
      <Dot x={123} y={136} r={1.6} />
      <Wash color="lemon" d="M178 118c-8-8-20-8-26 0 6 8 18 8 26 0zm0 0l8-6v12z" />
      <Ink d="M178 118c-8-8-20-8-26 0 6 8 18 8 26 0zm0 0l8-6v12z" width={1.3} />
      <Dot x={158} y={116} r={1.5} />
      <Ink d="M146 108a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M142 96a2 2 0 1 0 4 0a2 2 0 1 0-4 0M147 86a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0-3.2 0" width={1} strokeOpacity={0.7} />
      {/* The near glass and its dark frame. */}
      <Ink d="M40 62h184v116H40zM40 62l34-28h182l-32 28M224 178l32-26V34" />
      <Wash color="ink" opacity={0.8} pool={false} shift={0} d="M36 178h192v12H36zM228 178l30-24v12l-30 24z" />
      <Shine d="M50 72v50M56 72v20" opacity={0.6} />
      <Dimension from={[44, 90]} to={[220, 90]} text={label} />
    </>
  ),

  "paddling-pool": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={140} />
      {/* The blow-up ring: blue and white stripes round the front, two tubes high. */}
      {POOL_STRIPES.map((stripe) => (
        <Wash key={stripe.from} color={stripe.colour} pool={false} shift={0} d={rimPiece(POOL.cx, POOL.cy, POOL.rx, POOL.ry, POOL.depth, stripe.from, stripe.to)} />
      ))}
      <Wash color="blue" opacity={0.9} d={`M${POOL.cx - POOL.rx} ${POOL.cy}a${POOL.rx} ${POOL.ry} 0 1 0 ${POOL.rx * 2} 0a${POOL.rx} ${POOL.ry} 0 1 0 -${POOL.rx * 2} 0z`} />
      {/* The water inside, with a rubber duck. */}
      <Wash color="sky" d={`M${POOL.cx - POOL.rx + 14} ${POOL.cy + 3}a${POOL.rx - 14} ${POOL.ry - 8} 0 1 0 ${(POOL.rx - 14) * 2} 0a${POOL.rx - 14} ${POOL.ry - 8} 0 1 0 -${(POOL.rx - 14) * 2} 0z`} />
      <Shine d="M70 118c14-6 30-8 44-8M180 128c14 0 28-2 38-6" opacity={0.6} />
      <Ink d={`M${POOL.cx - POOL.rx} ${POOL.cy}a${POOL.rx} ${POOL.ry} 0 1 0 ${POOL.rx * 2} 0a${POOL.rx} ${POOL.ry} 0 1 0 -${POOL.rx * 2} 0M${POOL.cx - POOL.rx + 14} ${POOL.cy + 3}a${POOL.rx - 14} ${POOL.ry - 8} 0 1 0 ${(POOL.rx - 14) * 2} 0a${POOL.rx - 14} ${POOL.ry - 8} 0 1 0 -${(POOL.rx - 14) * 2} 0`} />
      <Ink d={`M${POOL.cx - POOL.rx} ${POOL.cy}v${POOL.depth}A${POOL.rx} ${POOL.ry} 0 0 0 ${POOL.cx + POOL.rx} ${POOL.cy + POOL.depth}V${POOL.cy}`} />
      <Ink d={`M${POOL.cx - POOL.rx} ${POOL.cy + POOL.depth / 2}A${POOL.rx} ${POOL.ry} 0 0 0 ${POOL.cx + POOL.rx} ${POOL.cy + POOL.depth / 2}`} width={1.2} strokeOpacity={0.7} />
      <Wash color="lemon" d="M206 124c0-6 6-10 14-9 4-6 12-5 13 1 1 4-2 6-5 7 2 2 2 6 0 7-6 3-16 3-20 0-2-2-2-4-2-6z" />
      <Ink d="M206 124c0-6 6-10 14-9 4-6 12-5 13 1 1 4-2 6-5 7 2 2 2 6 0 7-6 3-16 3-20 0-2-2-2-4-2-6z" width={1.3} />
      <Wash color="orange" pool={false} shift={0} d="M233 116l6 1-5 3z" />
      <Dot x={228} y={114} r={1.3} />
      {label && <Guide d={`M${POOL.cx - POOL.rx + 14} ${POOL.cy + 3}H${POOL.cx + POOL.rx - 14}`} width={1.5} />}
      {label && <Label x={POOL.cx - 20} y={POOL.cy - 8} text={label} />}
    </>
  ),

  skip: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={128} />
      {/* The rubble heaped inside, showing over the rim. */}
      <Wash color="sienna" d="M70 92l4-14 18 4-4 14zM96 90l10-10 12 12-10 8zM170 92l6-16 16 6-6 14zM120 92c4-10 14-14 24-12 8 2 14 8 16 12z" />
      <Ink d="M70 92l4-14 18 4-4 14zM96 90l10-10 12 12-10 8zM170 92l6-16 16 6-6 14zM120 92c4-10 14-14 24-12 8 2 14 8 16 12" width={1.3} />
      <Tube d="M196 90l50-46" color="brown" width={5} linecap="butt" />
      <Tube d="M60 92l-16-30" color="grey" width={4} />
      {/* The skip: a tub wider at the top, ribbed down its side, with lifting lugs at the ends. */}
      <Wash color="lemon" d="M36 90h228l-36 94H72z" />
      <Wash color="ochre" opacity={0.7} pool={false} d="M36 90h228l-4 10H40z" />
      <Ink d="M36 90h228l-36 94H72zM40 100h220" />
      <Ink d="M76 100l20 84M120 100l8 84M180 100l-8 84M224 100l-20 84" width={1.4} strokeOpacity={0.7} />
      <Wash color="grey" d="M30 118h14v10H30zM256 118h14v10h-14z" />
      <Ink d="M30 118h14v10H30zM256 118h14v10h-14z" width={1.3} />
      <Ink d="M70 176l6 8M230 176l-6 8" width={2} />
      <Dimension from={[62, 150]} to={[238, 150]} text={label} />
    </>
  ),

  "delivery-van": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      {/* The van, facing right: a tall box behind, the cab and bonnet in front. */}
      <Wash color="white" d="M22 168V58c0-6 4-10 10-10h164c6 0 10 3 12 8l8 18h20c8 0 14 4 18 10l16 28c10 2 16 8 16 16v34c0 4-2 6-6 6H28c-4 0-6-2-6-6z" />
      <Wash color="teal" pool={false} d="M22 128h252v14H22z" />
      <Ink d="M22 168V58c0-6 4-10 10-10h164c6 0 10 3 12 8l8 18h20c8 0 14 4 18 10l16 28c10 2 16 8 16 16v34c0 4-2 6-6 6H28c-4 0-6-2-6-6z" />
      <Ink d="M196 48v126M150 56v112M22 128h252M22 142h252" width={1.2} strokeOpacity={0.7} />
      {/* The cab window and the headlamp. */}
      <Wash color="sky" d="M216 80h18c4 0 8 2 10 6l12 22h-40z" />
      <Ink d="M216 80h18c4 0 8 2 10 6l12 22h-40z" width={1.4} />
      <Wash color="lemon" d="M272 116h10v8h-10z" />
      <Ink d="M272 116h10v8h-10zM144 104v12M202 112h8" width={1.3} />
      {/* Wheels in their arches. */}
      {[72, 232].map((x) => (
        <g key={x}>
          <path d={`M${x - 24} 170c0-14 10-24 24-24s24 10 24 24`} fill={PIGMENT.paper} stroke="none" />
          <Ink d={`M${x - 24} 170c0-14 10-24 24-24s24 10 24 24`} width={1.4} />
          <circle cx={x} cy={172} r={18} fill={PIGMENT.ink} fillOpacity={0.85} />
          <circle cx={x} cy={172} r={8} fill={PIGMENT.grey} />
          <Ink d={`M${x - 3} 172a3 3 0 1 0 6 0a3 3 0 1 0-6 0`} width={1} />
        </g>
      ))}
      <Shine d="M36 62h90" opacity={0.6} />
      <Dimension from={[30, 92]} to={[190, 92]} text={label} />
    </>
  ),

  freezer: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={124} />
      {/* A chest freezer: the lid on top, the long front and the end panel. */}
      <Wash color="sky" opacity={0.55} d="M232 100l32-28v86l-32 28z" />
      <Wash color="white" d="M46 88l32-28h186l-32 28z" />
      <Wash color="white" d="M46 88h186v98H46z" />
      <Ink d="M46 88l32-28h186l-32 28zM232 186l32-28V60M46 88h186v98H46z" />
      <Ink d="M46 100h186M232 100l32-28" width={1.2} />
      {/* The handle, the vent grille and a little green light. */}
      <Wash color="grey" d="M124 100h30v6h-30z" />
      <Ink d="M124 100h30v6h-30z" width={1.2} />
      <Ink d="M60 168h50M60 173h50M60 178h50" width={1.1} strokeOpacity={0.6} />
      <Dot x={214} y={114} r={2.6} color="green" />
      {/* Frost curling off the lid. */}
      <Ink d="M100 70c-4-6 4-8 0-14M150 70c-4-6 4-8 0-14M200 70c-4-6 4-8 0-14" width={1.1} strokeOpacity={0.4} />
      <Shine d="M60 112v40" opacity={0.6} />
      <Dimension from={[54, 140]} to={[224, 140]} text={label} />
    </>
  ),

  cupboard: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={110} />
      {/* The case and its top moulding. */}
      <Wash color="sienna" d="M84 24h132v158H84z" />
      <Ink d="M84 24h132v158H84z" />
      <Wash color="brown" d="M78 16h144v10H78z" />
      <Ink d="M78 16h144v10H78z" />
      <Ink d="M90 182v8M210 182v8" width={3} />
      {/* Inside the open right half: three shelves of jars and plates. */}
      <Wash color="ochre" opacity={0.6} pool={false} d="M152 32h58v144h-58z" />
      <Ink d="M152 76h58M152 120h58M152 160h58" width={1.6} />
      <Wash color="red" d="M158 56h12v20h-12zM174 60h10v16h-10zM188 54h14v22h-14z" />
      <Wash color="lemon" pool={false} d="M158 52h12v5h-12zM188 50h14v5h-14z" />
      <Ink d="M158 56h12v20h-12zM174 60h10v16h-10zM188 54h14v22h-14z" width={1.1} />
      <Wash color="white" d="M160 116h40v4h-40zM160 111h40v5h-40zM160 106h40v5h-40z" />
      <Ink d="M160 106h40v14h-40zM160 111h40M160 116h40" width={1} />
      <Wash color="green" d="M164 140h14v20h-14zM186 146h18v14h-18z" />
      <Ink d="M164 140h14v20h-14zM186 146h18v14h-18z" width={1.1} />
      {/* The closed left door with its panel and knob, and the right door swung open. */}
      <Ink d="M150 30v148M96 40h44v126H96z" width={1.3} />
      <Dot x={144} y={104} r={2.4} />
      <Wash color="sienna" d="M212 30l40 12v128l-40 8z" />
      <Ink d="M212 30l40 12v128l-40 8zM220 46l24 6v104l-24 6z" width={1.4} />
      <Dot x={246} y={104} r={2.2} />
      {label && <LabelAlong from={[62, 190]} to={[62, 16]} text={label} offset={0} />}
      {label && <Ink d="M62 16v52M62 138v52M56 16h12M56 190h12" width={1.1} strokeOpacity={0.75} />}
    </>
  ),

  "shipping-crate": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={128} />
      {/* A slatted crate: top and end first, then the front with its battens and brace. */}
      <Wash color="ochre" d="M36 86l42-32h182l-42 32z" />
      <Ink d="M36 86l42-32h182l-42 32zM82 86l42-32M128 86l42-32M174 86l42-32" width={1.2} />
      <Wash color="brown" opacity={0.55} d="M218 86l42-32v100l-42 32z" />
      <Ink d="M218 111l42-32M218 136l42-32M218 161l42-32" width={1} strokeOpacity={0.6} />
      <Wash color="ochre" d="M36 86h182v100H36z" />
      <Ink d="M36 111h182M36 136h182M36 161h182" width={1} strokeOpacity={0.6} />
      <Tube d="M42 92h170M42 180h170M42 92v88M212 92v88" color="brown" width={6} linecap="square" />
      <Tube d="M48 176L206 96" color="brown" width={6} linecap="butt" />
      <Ink d="M36 86h182v100H36zM218 186l42-32V54" />
      {/* "This way up" arrows on the end panel, and nail heads. */}
      <Ink d="M232 140v-22M226 126l6-8 6 8M246 130v-22M240 116l6-8 6 8" width={1.6} />
      <Ink d="M42 98h.1M212 98h.1M42 174h.1M212 174h.1" width={3} />
      <Dimension from={[56, 112]} to={[160, 112]} text={label} />
    </>
  ),

  "water-pipe": ({ label }) => (
    <>
      <Ground x={150} y={190} rx={136} />
      {/* The pipe rises out of the ground, runs along on two posts and ends at a tap. */}
      <Wash color="grey" opacity={0.6} d="M26 182h32v8H26z" />
      <Ink d="M26 190v-8h32v8" width={1.3} />
      <Tube d="M110 190v-96M190 190v-96" color="brown" width={4} linecap="butt" />
      <Tube d="M42 182V100c0-8 6-14 14-14h178c8 0 14 6 14 14v10" color="ochre" width={11} linecap="butt" />
      <Shine d="M60 82h170M38 110v60" opacity={0.6} />
      {/* Couplings where the lengths join, and the clips on the posts. */}
      <Wash color="sienna" d="M144 78h8v16h-8zM78 78h8v16h-8z" />
      <Ink d="M144 78h8v16h-8zM78 78h8v16h-8z" width={1.2} />
      <Ink d="M104 93h12M184 93h12M106 93v-10M114 93v-10M186 93v-10M194 93v-10" width={2} />
      {/* The tap: a valve wheel on top and a spout dripping into a bucket. */}
      <Wash color="grey" d="M240 110h16v12h-16z" />
      <Ink d="M240 110h16v12h-16zM248 110v-6M240 104h16" width={1.6} />
      <Ink d="M244 122v8h8v-8" width={1.4} />
      <Wash color="sky" pool={false} d="M248 140c-2 3-2 5 0 6 2-1 2-3 0-6z" />
      <Wash color="red" d="M226 154h44l-6 36h-32z" />
      <Wash color="sky" pool={false} d="M230 158h36v4h-36z" />
      <Ink d="M226 154h44l-6 36h-32zM228 154c0-14 40-14 40 0" width={1.4} />
      <LabelAlong from={[56, 80]} to={[234, 80]} text={label} offset={-12} />
    </>
  ),

  plate: ({ label }) => (
    <>
      <Ground x={150} y={190} rx={140} />
      {/* A checked place mat under the plate. */}
      <Wash color="sky" opacity={0.5} d={polygon(PLACEMAT)} />
      <Ink d={gridLines(PLACEMAT, 12, 5)} width={1} strokeOpacity={0.25} />
      <Ink d={polygon(PLACEMAT)} width={1.3} />
      {/* Fork on the left, knife on the right. */}
      <Ink d="M34 174l6-52M30 124l2-14M36 124l1-14M42 124l1-14M30 124c2 6 10 6 12 0" width={1.6} />
      <Wash color="grey" pool={false} d="M262 176l4-38c1-10 8-14 10-14l-4 52z" />
      <Ink d="M262 176l4-38c1-10 8-14 10-14l-4 52z" width={1.4} />
      {/* The plate: a deep well and a wide rim with a blue band. */}
      <Disc cx={150} cy={144} rx={104} ry={34} depth={6} top="white" side="stone" />
      <ellipse cx={150} cy={144} rx={90} ry={29} fill="none" stroke={PIGMENT.blue} strokeWidth={3} strokeDasharray="10 5" strokeOpacity={0.8} />
      <Ink d="M78 146a72 22 0 1 0 144 0a72 22 0 1 0-144 0" width={1.2} strokeOpacity={0.6} />
      <Shine d="M90 128c16-6 34-8 50-8" opacity={0.7} />
      <Dimension from={[46, 96]} to={[254, 96]} text={label} />
    </>
  ),
};
