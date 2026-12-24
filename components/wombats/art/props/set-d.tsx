import { useId } from "react";
import { Dot, Ink, Shine, Wash, PIGMENT, type Pigment } from "../ink";
import type { PropArtMap } from "./types";

/*
 * The fourth set of story props, for High School's later topics and
 * University: waves and sound (a radio mast, a buoy on the swell, a tuning
 * fork), energy (a roller coaster, a wind turbine, a solar panel, a lift in
 * its shaft, a bouncing ball, a conveyor belt), circles (a Ferris wheel, an
 * arched window), sequences (rows of seats), chance (a crossroads, flasks),
 * the floodlight and fire hose that turn up in quadratics, and a tin, a silo
 * and a globe for volumes and surfaces; a skier, a cello and a cake. Same box as
 * the others (300 × 200, standing on y = 190, centred on x = 150) and the same
 * hand: wash first, ink over it, highlights last.
 */

const HAND = { fontFamily: "var(--wb-hand), cursive" };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The story's note, hand-lettered and shrunk to its room, with a rim of bare paper so it reads over a wash. */
function Note({ text, x, y, size = 18, room = 110, anchor = "middle", angle = 0 }: {
  text?: string; x: number; y: number; size?: number; room?: number; anchor?: "start" | "middle" | "end"; angle?: number;
}) {
  if (!text) return null;
  const fitted = Math.min(size, room / (Math.max(text.length, 1) * 0.5));
  return (
    <text
      x={r1(x)}
      y={r1(y)}
      fontSize={r1(fitted)}
      textAnchor={anchor}
      dominantBaseline="central"
      fill={PIGMENT.ink}
      stroke={PIGMENT.paper}
      strokeWidth={4.5}
      strokeLinejoin="round"
      paintOrder="stroke"
      transform={angle ? `rotate(${angle} ${r1(x)} ${r1(y)})` : undefined}
      style={HAND}
    >
      {text}
    </text>
  );
}

/** The soft shadow a prop stands in, on the prop's own ground line. */
function Shadow({ x = 150, rx = 110 }: { x?: number; rx?: number }) {
  return <ellipse cx={x} cy={190} rx={rx} ry={r1(rx * 0.07)} fill={PIGMENT.ink} fillOpacity={0.12} />;
}

/** A band with an ink edge on both sides: a hose, a cable, a rope. */
function Tube({ d, color, width }: { d: string; color: Pigment; width: number }) {
  return (
    <>
      <path d={d} fill="none" stroke={PIGMENT.ink} strokeWidth={width + 2.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={PIGMENT[color]} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** A measuring line with end stops. */
function Dim({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = r1(((y1 - y2) / length) * 5);
  const ny = r1(((x2 - x1) / length) * 5);
  return <Ink d={`M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}M${r1(x1 - nx)} ${r1(y1 - ny)}l${nx * 2} ${ny * 2}M${r1(x2 - nx)} ${r1(y2 - ny)}l${nx * 2} ${ny * 2}`} width={1.1} strokeOpacity={0.75} />;
}

/** Grass tufts: three short strokes fanning up from each point. */
function Tufts({ at }: { at: readonly (readonly [number, number])[] }) {
  return <Ink d={at.map(([x, y]) => `M${x - 3} ${y}l-1.5-4.5M${x} ${y}v-6M${x + 3} ${y}l1.6-4.5`).join("")} width={1} strokeOpacity={0.55} />;
}

/** A circle as a path, for washes and ink alike. */
const ring = (cx: number, cy: number, r: number) => `M${r1(cx - r)} ${r1(cy)}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;

/** Arcs of sound or radio spreading from (cx, cy), facing `facing` degrees (0 to the right), `spread` degrees wide. */
function spreading(cx: number, cy: number, radii: number[], facing: number, spread: number) {
  const a1 = ((facing - spread / 2) * Math.PI) / 180;
  const a2 = ((facing + spread / 2) * Math.PI) / 180;
  return radii
    .map((r) => `M${r1(cx + r * Math.cos(a1))} ${r1(cy - r * Math.sin(a1))}A${r} ${r} 0 0 0 ${r1(cx + r * Math.cos(a2))} ${r1(cy - r * Math.sin(a2))}`)
    .join("");
}

/** A gradient id safe inside url(#…), unique to this copy of the drawing. */
const useGradientId = (name: string) => `${name}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

/** A gradient stop in a pigment, through style so the CSS variable resolves in both rooms. */
const stop = (offset: number, color: string, opacity = 1) => <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />;

/** A wavy line sampled every few pixels: y = f(x) from x1 to x2. */
function sampled(f: (x: number) => number, x1: number, x2: number, step = 3) {
  let d = "";
  for (let x = x1; x <= x2 + 0.01; x += step) d += `${d ? "L" : "M"}${r1(x)} ${r1(f(x))}`;
  return d;
}

/* ---------- Waves and sound ---------- */

/** Half the width of the mast's lattice at height y: narrow at the top, splayed at the foot. */
const mastHalf = (y: number) => r1(4 + ((y - 34) / 152) * 12);

function RadioMast({ label }: { label?: string }) {
  const bands = [34, 64, 94, 124, 155, 186];
  const side = (y: number, s: 1 | -1) => `${r1(150 + s * mastHalf(y))} ${y}`;
  const band = (top: number, bottom: number) => `M${side(top, -1)}L${side(top, 1)}L${side(bottom, 1)}L${side(bottom, -1)}z`;
  let lattice = `M${side(34, -1)}L${side(186, -1)}M${side(34, 1)}L${side(186, 1)}`;
  for (let y = 34, i = 0; y < 186; y += 19, i++) {
    const next = Math.min(y + 19, 186);
    lattice += `M${side(y, i % 2 ? 1 : -1)}L${side(next, i % 2 ? -1 : 1)}M${side(next, -1)}L${side(next, 1)}`;
  }
  return (
    <>
      <Shadow rx={120} />
      {/* The guy wires, staked to the ground either side. */}
      <Ink d="M146 62L40 186M154 62L260 186M147 118L78 186M153 118L222 186" width={0.9} strokeOpacity={0.55} />
      <Wash color="stone" d="M34 184h12v6H34zM254 184h12v6h-12zM72 184h12v6H72zM216 184h12v6h-12z" shift={0.6} />
      {/* The lattice tower, painted in red and white bands so aircraft see it. */}
      {bands.slice(1).map((bottom, i) => (
        <Wash key={bottom} color={i % 2 ? "white" : "red"} opacity={i % 2 ? 0.9 : 0.78} d={band(bands[i], bottom)} pool={false} shift={0} />
      ))}
      <Ink d={lattice} width={1.1} />
      <Wash color="grey" d="M128 184h44v6h-44z" shift={0.6} />
      <Ink d="M128 184h44v6h-44z" width={1.3} />
      {/* The aerial on top, its warning lamp, and the signal going out both ways. */}
      <Ink d="M150 34V12M144 24h12" width={1.6} />
      <circle cx={150} cy={11} r={7} fill={PIGMENT.red} fillOpacity={0.25} />
      <Dot x={150} y={11} r={3} color="red" />
      <Ink d={spreading(150, 16, [18, 30, 42], 0, 70)} width={1.6} strokeOpacity={0.7} />
      <Ink d={spreading(150, 16, [18, 30, 42], 180, 70)} width={1.6} strokeOpacity={0.7} />
      <Tufts at={[[100, 190], [196, 190], [240, 190]]} />
      {label && (
        <>
          <Ink d="M26 11h116" width={1} strokeDasharray="3 4" strokeOpacity={0.5} />
          <Dim x1={30} y1={11} x2={30} y2={188} />
          <Note text={label} x={20} y={110} angle={-90} room={90} />
        </>
      )}
    </>
  );
}

/** The sea's surface: a swell 120 wide and 12 deep, a crest at x = 150. */
const swell = (x: number) => 130 - 12 * Math.cos((2 * Math.PI * (x - 150)) / 120);
const SEA = sampled(swell, 6, 294);
// The lighter water just under the surface: along the swell, then back along a copy of it a little lower.
const SEA_SHIMMER = `${SEA}${Array.from({ length: 97 }, (_, i) => 294 - i * 3).map((x) => `L${x} ${r1(swell(x) + 9)}`).join("")}z`;

function WaveBuoy({ label }: { label?: string }) {
  return (
    <>
      {/* A gull far off, and the swell rolling in behind. */}
      <Ink d="M58 46c4-5 9-5 11 0c2-5 7-5 11 0M228 30c3-3 6-3 8 0c2-3 5-3 7 0" width={1.3} strokeOpacity={0.75} />
      <Ink d={sampled((x) => 112 - 4 * Math.cos((2 * Math.PI * (x - 90)) / 90), 10, 290, 5)} width={1} strokeOpacity={0.3} />
      {/* The buoy rides a crest, tipped a little as it rocks: a red can with a white band, a cage and a lamp. */}
      <g transform="translate(116 0) rotate(-7 150 118)">
        <Wash color="red" d="M132 104h36l-4 26h-28z" />
        <Wash color="white" opacity={0.95} d="M133 110h34l-1 6h-32z" pool={false} shift={0} />
        <Ink d="M132 104h36l-4 26h-28zM133 110h34M132 116h35" width={1.5} />
        <Ink d="M138 104L146 70M162 104L154 70M150 104V70M141 90h18M144 78h12" width={1.3} />
        <Wash color="ink" opacity={0.7} d="M144 70h12v-4h-12z" shift={0} />
        <circle cx={150} cy={60} r={9} fill={PIGMENT.lemon} fillOpacity={0.35} />
        <Wash color="lemon" opacity={0.95} d="M146 66v-9a4 4 0 0 1 8 0v9z" shift={0} />
        <Ink d="M146 66v-9a4 4 0 0 1 8 0v9" width={1.3} />
      </g>
      {/* The sea, washed over the buoy's foot so it sits in the water rather than on it. */}
      <Wash color="blue" opacity={0.72} d={`${SEA}L294 190H6z`} />
      <Wash color="sky" opacity={0.55} pool={false} shift={0} d={SEA_SHIMMER} />
      <Ink d={SEA} width={1.6} />
      <Shine d="M24 120c4-3 8-4 12-4M144 120c4-3 8-4 12-4M264 120c4-3 8-4 12-4" opacity={0.8} />
      <Ink d="M30 160c6-3 12 3 18 0M110 176c6-3 12 3 18 0M200 158c6-3 12 3 18 0M250 178c6-3 12 3 18 0" width={1.1} strokeOpacity={0.45} />
      {label && (
        <>
          <Ink d="M30 116V92M150 116V92" width={1} strokeDasharray="3 4" strokeOpacity={0.6} />
          <Dim x1={30} y1={96} x2={150} y2={96} />
          <Note text={label} x={90} y={84} room={80} />
        </>
      )}
    </>
  );
}

function TuningFork({ label }: { label?: string }) {
  return (
    <>
      <Shadow rx={100} />
      {/* The wooden sounding box the fork stands on, open at one end. */}
      <Wash color="ochre" opacity={0.75} d="M80 150l16-14h126l-16 14z" />
      <Wash color="ochre" d="M80 150h126v36H80z" />
      <Wash color="brown" opacity={0.85} d="M206 150l16-14v36l-16 14z" />
      <Ink d="M80 150h126v36H80zM80 150l16-14h126l-16 14M222 136v36l-16 14" width={1.6} />
      <Ink d="M92 160c30 2 70-2 102 1M90 174c34 2 70-1 106 0" width={0.9} strokeOpacity={0.35} />
      <Wash color="ink" opacity={0.75} d="M210 160l8-7v18l-8 7z" shift={0} />
      {/* The fork: a steel stem in the box, and two long prongs. */}
      <Tube d="M150 144V118" color="grey" width={6} />
      <Tube d="M138 28V104a12 12 0 0 0 24 0V28" color="grey" width={7} />
      <Shine d="M136 36V96" opacity={0.6} />
      <Wash color="grey" d="M143 140h14v6h-14z" shift={0} />
      <Ink d="M143 140h14v6h-14z" width={1.2} />
      {/* Ringing: the prongs shiver, and the note comes out of the box. */}
      <Ink d="M124 40c-4 8-4 16 0 24M118 46c-3 6-3 12 0 18M176 40c4 8 4 16 0 24M182 46c3 6 3 12 0 18" width={1.4} strokeOpacity={0.7} />
      <Ink d={spreading(222, 162, [16, 28, 40], 0, 70)} width={1.7} strokeOpacity={0.7} />
      {/* The rubber-headed beater lying by the box. */}
      <Ink d="M30 184l40-10" width={2.4} />
      <Wash color="red" d="M24 178a8 7 0 1 0 12 10a8 7 0 1 0-12-10z" shift={0.6} />
      <Ink d="M24 178a8 7 0 1 0 12 10a8 7 0 1 0-12-10z" width={1.4} />
      <Note text={label} x={240} y={84} room={100} />
    </>
  );
}

/* ---------- Energy ---------- */

/** The coaster's track height at x: eased between its peaks and dips, flat at each so the cart can sit level on top. */
const COASTER_KNOTS = [[0, 172], [120, 40], [200, 160], [255, 104], [300, 150]] as const;
function coasterY(x: number) {
  const i = Math.max(0, COASTER_KNOTS.findIndex(([kx], k) => x >= kx && x <= (COASTER_KNOTS[k + 1]?.[0] ?? kx)));
  const [x0, y0] = COASTER_KNOTS[i];
  const [x1, y1] = COASTER_KNOTS[Math.min(i + 1, COASTER_KNOTS.length - 1)];
  const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
  return y0 + (y1 - y0) * (1 - Math.cos(Math.PI * t)) / 2;
}
const COASTER_TRACK = sampled(coasterY, 4, 296, 4);
const COASTER_POSTS = Array.from({ length: 14 }, (_, i) => 20 + i * 20);

function RollerCoaster({ label }: { label?: string }) {
  const posts = COASTER_POSTS.map((x) => `M${x} ${r1(coasterY(x) + 6)}V190`).join("");
  const braces = COASTER_POSTS.slice(1)
    .map((x, i) => {
      const top = Math.max(coasterY(x), coasterY(COASTER_POSTS[i])) + 14;
      return top < 176 ? `M${COASTER_POSTS[i]} ${r1(top)}L${x} 186M${x} ${r1(top)}L${COASTER_POSTS[i]} 186` : "";
    })
    .join("");
  return (
    <>
      <Shadow rx={140} />
      {/* The timber trestle under the track: posts down to the ground, cross-braced. */}
      <Ink d={posts} width={1.4} stroke={PIGMENT.brown} />
      <Ink d={braces} width={0.8} strokeOpacity={0.35} />
      {/* The track: a pair of rails, the near one in red. */}
      <path d={COASTER_TRACK} fill="none" stroke={PIGMENT.ink} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 4)" />
      <path d={COASTER_TRACK} fill="none" stroke={PIGMENT.grey} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" transform="translate(0 4)" />
      <Tube d={COASTER_TRACK} color="red" width={3.2} />
      {/* The cart, level on the summit, two riders with their arms up. */}
      <Wash color="sky" d="M100 38V24q0-4 4-4h36l4 4v14z" />
      <Ink d="M100 38V24q0-4 4-4h36l4 4v14zM104 28h36" width={1.6} />
      <Wash color="skin2" d="M112 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0z" shift={0} />
      <Wash color="skin4" d="M128 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0z" shift={0} />
      <Ink d="M112 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0M128 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0M114 20l-6-12M120 20l4-12M130 20l-4-12M136 20l6-12" width={1.3} />
      <Ink d="M106 40a3 3 0 1 0 .1 0M136 40a3 3 0 1 0 .1 0" width={2} />
      {label && (
        <>
          <Ink d="M60 40H98" width={1} strokeDasharray="3 4" strokeOpacity={0.55} />
          <Dim x1={60} y1={40} x2={60} y2={188} />
          <Note text={label} x={54} y={92} anchor="end" room={50} />
        </>
      )}
    </>
  );
}

/** One turbine blade drawn pointing straight up from the hub at (0, 0). */
const BLADE = "M-3 -4C-9 -22 -5 -48 0 -66C3 -48 4 -22 3 -4z";

function WindTurbine({ label }: { label?: string }) {
  const angles = [60, 180, 300];
  // The measured blade points up and to the right; its dimension runs alongside, just above it.
  const along = (d: number, off: number) => [r1(150 + d * 0.866 - off * 0.5), r1(56 - d * 0.5 - off * 0.866)] as const;
  const [from, to, mid] = [along(10, 10), along(66, 10), along(38, 22)];
  return (
    <>
      {/* Rolling hills, a smaller turbine further off. */}
      <Wash color="sap" opacity={0.55} d="M0 190c40-30 90-36 140-26s100 4 160-18v44H0z" />
      <Ink d="M0 190c40-30 90-36 140-26s100 4 160-18" width={1.2} strokeOpacity={0.5} />
      <g opacity={0.45} transform="translate(46 92) scale(0.48)">
        <Ink d="M-3 0L-2 160M3 0l2 160" width={2} />
        {angles.map((a) => (
          <path key={a} d={BLADE} transform={`rotate(${a + 20})`} fill={PIGMENT.white} stroke={PIGMENT.ink} strokeWidth={2.4} />
        ))}
      </g>
      {/* The tower, the nacelle and the three long blades. */}
      <Wash color="white" opacity={0.95} d="M144 188L147 58h6l3 130z" />
      <Ink d="M144 188L147 58M156 188L153 58M140 188h20" width={1.5} />
      <Wash color="white" opacity={0.95} d="M144 50h28q4 0 4 5v2q0 5-4 5h-28z" />
      <Ink d="M144 50h28q4 0 4 5v2q0 5-4 5h-28z" width={1.5} />
      {angles.map((a) => (
        <g key={a} transform={`translate(150 56) rotate(${a})`}>
          <Wash d={BLADE} color="white" opacity={0.95} shift={0.6} />
          <Ink d={BLADE} width={1.5} />
        </g>
      ))}
      <Wash color="grey" d="M142 56a8 8 0 1 0 16 0a8 8 0 1 0-16 0z" shift={0} />
      <Ink d="M142 56a8 8 0 1 0 16 0a8 8 0 1 0-16 0z" width={1.5} />
      <Ink d="M188 74c3 6 3 12 0 18M198 68c4 8 4 18 0 26" width={1.2} strokeOpacity={0.5} />
      <Tufts at={[[60, 186], [230, 168], [262, 162]]} />
      {label && (
        <>
          <Dim x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} />
          <Note text={label} x={mid[0]} y={mid[1]} angle={-30} room={60} />
        </>
      )}
    </>
  );
}

/** A point across the solar panel: u from its left edge to its right, v from its bottom edge to its top. */
function onPanel(u: number, v: number) {
  const x = 52 + u * 160 + v * 40;
  const y = 160 - v * 76;
  return `${r1(x)} ${r1(y)}`;
}

function SolarPanel({ label }: { label?: string }) {
  const cols = 6;
  const rows = 3;
  let grid = "";
  for (let c = 1; c < cols; c++) grid += `M${onPanel(c / cols, 0)}L${onPanel(c / cols, 1)}`;
  for (let r = 1; r < rows; r++) grid += `M${onPanel(0, r / rows)}L${onPanel(1, r / rows)}`;
  const outline = `M${onPanel(0, 0)}L${onPanel(1, 0)}L${onPanel(1, 1)}L${onPanel(0, 1)}z`;
  return (
    <>
      <Shadow rx={120} />
      {/* The sun it faces. */}
      <circle cx={40} cy={36} r={24} fill={PIGMENT.lemon} fillOpacity={0.25} />
      <Wash color="lemon" opacity={0.95} d={ring(40, 36, 14)} />
      <Ink d={ring(40, 36, 14)} width={1.4} />
      <Ink d="M40 12v-6M40 60v6M16 36h-6M64 36h6M23 19l-4-4M57 53l4 4M57 19l4-4M23 53l-4 4" width={1.4} strokeOpacity={0.8} />
      {/* The frame: short legs at the front, long ones at the back propping it up. */}
      <Ink d="M66 160v30M198 160v30M104 84v106M236 84v106M104 150l-38 40M236 150l-38 40" width={2} stroke={PIGMENT.grey} />
      <Ink d="M58 190h16M190 190h16M96 190h16M228 190h16" width={2.2} />
      {/* The panel: dark blue cells in a silver rim, the sky shining off it. */}
      <Wash color="blue" opacity={0.85} d={outline} />
      <path d={`M${onPanel(0.08, 0.15)}L${onPanel(0.4, 0.15)}L${onPanel(0.55, 0.9)}L${onPanel(0.3, 0.9)}z`} fill={PIGMENT.sky} fillOpacity={0.35} />
      <Ink d={grid} width={1} stroke={PIGMENT.white} strokeOpacity={0.7} />
      <Ink d={outline} width={2.2} />
      <Shine d={`M${onPanel(0.62, 0.2)}L${onPanel(0.72, 0.55)}`} opacity={0.6} />
      {/* A cable down to a little box on the ground. */}
      <Ink d="M212 160c6 12 20 18 30 22" width={1.3} />
      <Wash color="grey" d="M240 174h20v16h-20z" shift={0.6} />
      <Ink d="M240 174h20v16h-20z" width={1.3} />
      <Tufts at={[[30, 190], [150, 190], [276, 190]]} />
      {label && (
        <>
          <Dim x1={222} y1={164} x2={262} y2={88} />
          <Note text={label} x={250} y={136} anchor="start" room={48} />
        </>
      )}
    </>
  );
}

function LiftCar({ label }: { label?: string }) {
  const floors = [56, 124, 190];
  return (
    <>
      {/* The shaft: dark between its concrete walls, the floors it serves reaching in from either side. */}
      <Wash color="grey" opacity={0.35} d="M100 14h100v176H100z" pool={false} shift={0} />
      <Wash color="stone" d="M86 14h14v176H86zM200 14h14v176h-14z" />
      <Ink d="M86 14v176M100 14v176M200 14v176M214 14v176" width={1.4} />
      {floors.slice(0, 2).map((y) => (
        <g key={y}>
          <Wash color="stone" opacity={0.9} d={`M30 ${y}h56v8H30zM214 ${y}h56v8h-56z`} />
          <Ink d={`M30 ${y}h56M214 ${y}h56M30 ${y + 8}h56M214 ${y + 8}h56`} width={1.3} />
        </g>
      ))}
      <Ink d="M30 190h56M214 190h56" width={1.4} />
      {/* The machine at the top: a beam, a pulley, the cables down to the car. */}
      <Wash color="brown" d="M86 6h128v10H86z" />
      <Ink d="M86 6h128v10H86z" width={1.5} />
      <Wash color="grey" d={ring(150, 26, 10)} shift={0} />
      <Ink d={`${ring(150, 26, 10)}M150 16v10`} width={1.4} />
      <Ink d="M144 30V74M150 36V74M156 30V74" width={1.1} />
      {/* Guide rails on the shaft walls. */}
      <Ink d="M106 18v172M194 18v172" width={1} strokeOpacity={0.45} />
      {/* The car: a cabin with a lamp, a window and closed doors. */}
      <Wash color="ochre" d="M112 74h76v84h-76z" />
      <Ink d="M112 74h76v84h-76zM112 84h76M150 92v66M118 92h64v66" width={1.5} />
      <Wash color="sky" opacity={0.6} d="M126 100h18v14h-18zM156 100h18v14h-18z" pool={false} shift={0} />
      <Ink d="M126 100h18v14h-18zM156 100h18v14h-18z" width={1.1} />
      <Dot x={150} y={79} r={2.4} color="lemon" />
      <Ink d="M120 158l-4 8h68l-4-8" width={1.3} />
      {/* A call button on the landing. */}
      <Wash color="white" d="M66 36h10v12H66z" shift={0} />
      <Ink d="M66 36h10v12H66z" width={1.1} />
      <Dot x={71} y={42} r={2} color="orange" />
      {label && (
        <>
          <Dim x1={252} y1={64} x2={252} y2={124} />
          <Note text={label} x={262} y={94} anchor="start" room={34} />
        </>
      )}
    </>
  );
}

const WHEEL = { cx: 150, cy: 92, r: 72 };
const CABIN_COLOURS: Pigment[] = ["red", "sky", "lemon", "sap", "orange", "violet", "rose", "teal"];

function FerrisWheel({ label }: { label?: string }) {
  const { cx, cy, r } = WHEEL;
  const rim = Array.from({ length: 8 }, (_, i) => {
    const a = ((i * 45 + 22.5) * Math.PI) / 180;
    return [r1(cx + r * Math.cos(a)), r1(cy - r * Math.sin(a))] as const;
  });
  const spokes = Array.from({ length: 16 }, (_, i) => {
    const a = (i * 22.5 * Math.PI) / 180;
    return `M${cx} ${cy}L${r1(cx + r * Math.cos(a))} ${r1(cy - r * Math.sin(a))}`;
  }).join("");
  return (
    <>
      <Shadow rx={100} />
      {/* The A-frame legs and the platform you board from. */}
      <Ink d={`M${cx} ${cy}L104 188M${cx} ${cy}L196 188M118 150h64`} width={3.4} stroke={PIGMENT.grey} />
      <Ink d={`M${cx} ${cy}L104 188M${cx} ${cy}L196 188`} width={1} />
      <Wash color="stone" d="M110 180h80v10h-80z" />
      <Ink d="M110 180h80v10h-80z" width={1.3} />
      {/* The wheel: a double rim, its spokes and a row of lamps. */}
      <Ink d={spokes} width={0.9} strokeOpacity={0.7} />
      <Ink d={`${ring(cx, cy, r)}${ring(cx, cy, r - 7)}`} width={1.7} />
      {Array.from({ length: 16 }, (_, i) => {
        const a = ((i * 22.5 + 11.25) * Math.PI) / 180;
        return <Dot key={i} x={r1(cx + (r - 3.5) * Math.cos(a))} y={r1(cy - (r - 3.5) * Math.sin(a))} r={1.7} color="lemon" />;
      })}
      <Wash color="grey" d={ring(cx, cy, 9)} shift={0} />
      <Ink d={ring(cx, cy, 9)} width={1.5} />
      {/* The cabins, hanging level from the rim whatever its turn. */}
      {rim.map(([x, y], i) => (
        <g key={i}>
          <Ink d={`M${x} ${y}v6`} width={1.3} />
          <Wash color={CABIN_COLOURS[i]} d={`M${x - 9} ${y + 6}h18l-2 13q0 3-3 3h-8q-3 0-3-3z`} shift={0.6} />
          <Ink d={`M${x - 9} ${y + 6}h18l-2 13q0 3-3 3h-8q-3 0-3-3zM${x - 10} ${y + 6}h20`} width={1.3} />
        </g>
      ))}
      {label && (
        <>
          <Ink d={`M${cx} ${cy}L${r1(cx - r * 0.707)} ${r1(cy - r * 0.707)}`} width={2} stroke={PIGMENT.red} />
          <Note text={label} x={cx - r * 0.38 - 8} y={cy - r * 0.38 + 8} angle={45} room={56} />
        </>
      )}
    </>
  );
}

/* ---------- Circles and seats ---------- */

function ArchedWindow({ label }: { label?: string }) {
  let bricks = "";
  for (let y = 18, row = 0; y < 178; y += 14, row++) {
    bricks += `M24 ${y}H276`;
    for (let x = row % 2 ? 40 : 58; x < 276; x += 36) bricks += `M${x} ${y}v14`;
  }
  const arch = "M100 150V70a50 50 0 0 1 100 0v80z";
  return (
    <>
      {/* The brick wall the window is set in. */}
      <Wash color="sienna" opacity={0.45} d="M24 18h252v160H24z" />
      <Ink d={bricks} width={0.9} strokeOpacity={0.25} />
      {/* A stone surround, the glass, and the glazing bars: one down the middle, one across, three fanning in the arch. */}
      <Wash color="stone" opacity={0.95} d="M90 152V70a60 60 0 0 1 120 0v82z" />
      <Ink d="M90 152V70a60 60 0 0 1 120 0v82" width={1.6} />
      <Ink d="M114 18l2 8M150 10v10M186 18l-2 8" width={1.2} strokeOpacity={0.6} />
      <Wash color="sky" opacity={0.75} d={arch} />
      <path d="M108 150l40-80h20l-40 80z" fill={PIGMENT.white} fillOpacity={0.25} />
      <Ink d={`${arch}M150 20v130M100 108h100M100 70h100M150 70l-35-35M150 70l35-35`} width={1.8} />
      <Shine d="M112 84l10-18M172 128l10-14" opacity={0.6} />
      {/* The sill, and a pot of something red on it. */}
      <Wash color="stone" d="M84 150h132v8H84z" />
      <Ink d="M84 150h132v8H84z" width={1.5} />
      <Wash color="sienna" d="M168 136h18l-2 14h-14z" />
      <Ink d="M168 136h18l-2 14h-14z" width={1.2} />
      <Wash color="green" d="M170 136c-6-10 2-14 6-8c0-8 8-8 8 0c4-6 10-2 4 8z" shift={0.4} />
      <Dot x={172} y={128} r={2.4} color="red" />
      <Dot x={182} y={126} r={2.4} color="red" />
      {label && (
        <>
          <Dim x1={100} y1={168} x2={200} y2={168} />
          <Note text={label} x={150} y={182} room={90} />
        </>
      )}
    </>
  );
}

/** Each row of seats: its front edge's height and how far in from the sides, the back rows smaller with distance. */
const SEAT_ROWS = Array.from({ length: 6 }, (_, i) => ({ y: 178 - i * 26, inset: 26 + i * 8, seat: r1(16 - i * 0.9) }));

function SeatingRows({ label }: { label?: string }) {
  return (
    <>
      {/* The steps the rows sit on, rising away from us. */}
      {SEAT_ROWS.map(({ y, inset }, i) => (
        <g key={y}>
          <Wash color="stone" opacity={0.75 - i * 0.06} d={`M${inset} ${y}h${300 - inset * 2 - 40}v10H${inset}z`} />
          <Ink d={`M${inset} ${y}h${300 - inset * 2 - 40}M${inset} ${y + 10}h${300 - inset * 2 - 40}`} width={1.1} strokeOpacity={0.7} />
        </g>
      ))}
      {/* The seats: an aisle down the middle, and a few people already sitting. */}
      {SEAT_ROWS.map(({ y, inset, seat }, row) => {
        const width = 300 - inset * 2 - 40;
        const count = Math.floor(width / (seat + 3));
        const pitch = width / count;
        return Array.from({ length: count }, (_, i) => {
          const x = r1(inset + i * pitch + 1.5);
          if (Math.abs(i - (count - 1) / 2) < 0.6) return null;
          const taken = (row * 7 + i * 5) % 11 === 0;
          return (
            <g key={`${row}-${i}`}>
              {taken && <Wash color={row % 2 ? "skin3" : "skin2"} d={ring(x + seat / 2, y - seat - 3, seat * 0.3)} shift={0} />}
              <Wash color="red" opacity={0.85} d={`M${x} ${y}v${-seat}q0-3 3-3h${r1(seat - 6)}q3 0 3 3v${seat}z`} shift={0.5} />
              <Ink d={`M${x} ${y}v${-seat}q0-3 3-3h${r1(seat - 6)}q3 0 3 3v${seat}`} width={1} />
            </g>
          );
        });
      })}
      {label && (
        <>
          <Dim x1={262} y1={188} x2={262} y2={48} />
          <Note text={label} x={276} y={118} angle={-90} room={80} />
        </>
      )}
    </>
  );
}

/** Where the ball touches down, and how high (above the floor) it rises between each pair of bounces. */
const BOUNCES = [[56, 82, 148], [82, 168, 92], [168, 232, 56], [232, 278, 34]] as const;
const FLOOR = 176;

function BouncingBall({ label }: { label?: string }) {
  // The first piece is half a hop: dropped from rest at its top, so it starts there.
  const path = BOUNCES.map(([a, b, rise], i) => {
    const top = FLOOR - 10 - rise;
    return i === 0 ? `M${a} ${top}Q${b} ${top} ${b} ${FLOOR - 10}` : `Q${(a + b) / 2} ${top * 2 - (FLOOR - 10)} ${b} ${FLOOR - 10}`;
  }).join("");
  const peaks = BOUNCES.slice(1).map(([a, b, rise]) => [(a + b) / 2, FLOOR - 10 - rise] as const);
  return (
    <>
      {/* The floor: a wooden gym floor, boards running away. */}
      <Wash color="ochre" opacity={0.6} d={`M6 ${FLOOR}h288v14H6z`} />
      <Ink d={`M6 ${FLOOR}h288M60 ${FLOOR}l-4 14M140 ${FLOOR}l-2 14M220 ${FLOOR}l2 14`} width={1.3} />
      {/* The path it took, the marks where it landed, and a faint ball at the top of each later hop. */}
      <Ink d={path} width={1.3} strokeDasharray="4 5" strokeOpacity={0.65} />
      {BOUNCES.map(([, b]) => (
        <ellipse key={b} cx={b} cy={FLOOR + 1} rx={9} ry={2} fill={PIGMENT.ink} fillOpacity={0.18} />
      ))}
      {peaks.map(([x, y], i) => (
        <g key={x} opacity={0.5 - i * 0.1}>
          <Wash color="orange" d={ring(x, y, 10)} shift={0} />
          <Ink d={ring(x, y, 10)} width={1.2} />
        </g>
      ))}
      {/* The ball itself, about to drop. */}
      <Wash color="orange" d={ring(56, FLOOR - 10 - 148, 11)} />
      <Ink d={`${ring(56, FLOOR - 10 - 148, 11)}M45 ${FLOOR - 158}c6 4 16 4 22 0M56 ${FLOOR - 169}c-5 6-5 16 0 22`} width={1.5} />
      <Shine d={`M50 ${FLOOR - 163}c2-2 4-3 6-3`} />
      <Ink d="M80 150l4 4M84 146l6 2M76 154l2 6" width={1.1} strokeOpacity={0.55} />
      {label && (
        <>
          <Ink d={`M28 ${FLOOR - 158}H42`} width={1} strokeDasharray="3 4" strokeOpacity={0.55} />
          <Dim x1={30} y1={FLOOR - 158} x2={30} y2={FLOOR} />
          <Note text={label} x={18} y={98} angle={-90} room={90} />
        </>
      )}
    </>
  );
}

function ConveyorBelt({ label }: { label?: string }) {
  const rollers = [40, 260];
  const idlers = [84, 128, 172, 216];
  const box = (x: number, w: number, h: number) => `M${x} 108h${w}v${-h}H${x}z`;
  return (
    <>
      <Shadow rx={130} />
      {/* Legs and a cross bar. */}
      <Ink d="M70 138v52M230 138v52M70 170h160" width={3} stroke={PIGMENT.grey} />
      <Ink d="M62 190h16M222 190h16" width={2.2} />
      {/* The belt round its two end rollers, small rollers carrying it between. */}
      <Wash color="ink" opacity={0.7} d="M40 110H260a14 14 0 0 1 0 28H40a14 14 0 0 1 0-28z" />
      <Wash color="lemon" opacity={0.9} d="M40 117h220v14H40z" pool={false} shift={0} />
      <Ink d="M40 110H260a14 14 0 0 1 0 28H40a14 14 0 0 1 0-28zM40 117h220M40 131h220" width={1.5} />
      {rollers.map((x) => (
        <g key={x}>
          <Wash color="grey" d={ring(x, 124, 9)} shift={0} />
          <Ink d={`${ring(x, 124, 9)}M${x - 6} 124h12M${x} 118v12`} width={1.3} />
        </g>
      ))}
      {idlers.map((x) => (
        <Ink key={x} d={ring(x, 124, 4)} width={1.2} />
      ))}
      <Ink d="M100 124l5-3-5-3M156 124l5-3-5-3M206 124l5-3-5-3" width={1.2} transform="translate(0 3)" />
      {/* What it carries: two cartons and a crate, all going right. */}
      <Wash color="ochre" d={box(58, 34, 26)} />
      <Ink d={`${box(58, 34, 26)}M75 82v8`} width={1.4} />
      <Wash color="sienna" opacity={0.75} d={box(128, 40, 32)} />
      <Ink d={`${box(128, 40, 32)}M128 92h40M148 76v16`} width={1.4} />
      <Wash color="ochre" d={box(200, 30, 22)} />
      <Ink d={`${box(200, 30, 22)}M215 86v7`} width={1.4} />
      <Ink d="M30 92h14M26 100h14M114 88h8" width={1.2} strokeOpacity={0.5} />
      {label && (
        <>
          <Dim x1={26} y1={154} x2={274} y2={154} />
          <Note text={label} x={150} y={154} room={80} />
        </>
      )}
    </>
  );
}

/* ---------- Chance and the lab ---------- */

/** A car seen from above, its nose to the right, centred on (0, 0). */
function TopCar({ color }: { color: Pigment }) {
  return (
    <>
      <Wash d="M-14 -7h24q5 0 5 5v4q0 5-5 5h-24q-3 0-3-3v-8q0-3 3-3z" color={color} shift={0.5} />
      <Ink d="M-14 -7h24q5 0 5 5v4q0 5-5 5h-24q-3 0-3-3v-8q0-3 3-3zM3 -6l3 3v6l-3 3M-9 -6l-2 3v6l2 3" width={1.2} />
      <path d="M3 -5l3 2v6l-3 2zM-9 -5l-2 2v6l2 2z" fill={PIGMENT.sky} fillOpacity={0.7} />
    </>
  );
}

function TrafficJunction({ label }: { label?: string }) {
  const zebra = (x: number, y: number, across: boolean) =>
    Array.from({ length: 6 }, (_, i) => (across ? `M${x + 4 + i * 7.6} ${y}v8` : `M${x} ${y + 4 + i * 7}h8`)).join("");
  return (
    <>
      {/* Grass in the four corners, with trees and a rooftop. */}
      <Wash color="sap" opacity={0.6} d="M20 10h260v178H20z" />
      <Wash color="sienna" opacity={0.6} d="M196 18h60v46h-60z" />
      <Ink d="M196 18h60v46h-60zM196 18l30 23 30-23M226 41v23" width={1.2} />
      {[[52, 40, 13], [86, 30, 10], [226, 156, 14], [62, 160, 11]].map(([x, y, r]) => (
        <g key={x}>
          <Wash color="green" d={ring(x, y, r)} />
          <Ink d={ring(x, y, r)} width={1.2} />
          <Ink d={`M${x - r * 0.4} ${y - r * 0.2}c2-3 5-4 8-3`} width={1} strokeOpacity={0.5} />
        </g>
      ))}
      {/* The two roads crossing, a dashed line down each, zebra crossings on all four sides. */}
      <Wash color="grey" opacity={0.85} d="M20 76h260v48H20zM126 10h48v178h-48z" pool={false} shift={0} />
      <Ink d="M20 76h106V10M174 10v66h106M20 124h106v64M174 188v-64h106" width={1.6} />
      <Ink d="M24 100h90M186 100h90M150 14v50M150 136v50" width={1.4} stroke={PIGMENT.white} strokeDasharray="9 7" />
      <Ink d={`${zebra(126, 64, true)}${zebra(126, 128, true)}${zebra(114, 78, false)}${zebra(178, 78, false)}`} width={3} stroke={PIGMENT.white} strokeOpacity={0.9} strokeLinecap="butt" />
      {/* Cars in their lanes, each going its own way. */}
      <g transform="translate(64 112)"><TopCar color="red" /></g>
      <g transform="translate(232 88) rotate(180)"><TopCar color="sky" /></g>
      <g transform="translate(162 158) rotate(-90)"><TopCar color="lemon" /></g>
      <g transform="translate(138 36) rotate(90)"><TopCar color="violet" /></g>
      {/* A traffic light on one corner. */}
      <Wash color="ink" opacity={0.8} d="M182 130h8v20h-8z" shift={0} />
      <Dot x={186} y={134} r={2} color="red" />
      <Dot x={186} y={140} r={2} color="ochre" />
      <Dot x={186} y={146} r={2} color="green" />
      <Note text={label} x={98} y={160} room={60} />
    </>
  );
}

function Flasks({ label }: { label?: string }) {
  const conical = "M92 60h16v40l36 64q2 6-4 6H60q-6 0-4-6l36-64z";
  return (
    <>
      {/* The bench. */}
      <Wash color="brown" opacity={0.75} d="M10 170h280v8H10z" />
      <Ink d="M10 170h280v8H10zM24 178v12M276 178v12" width={1.5} />
      {/* A conical flask of green, bubbling. */}
      <Wash color="white" opacity={0.35} d={conical} pool={false} shift={0} />
      <Wash color="sap" opacity={0.85} d="M76.3 128h47.4L144 164q2 6-4 6H60q-6 0-4-6z" />
      <Ink d={`${conical}M88 60h24`} width={1.7} />
      <Ink d="M70 128h8M70 146h6" width={1} strokeOpacity={0.55} />
      {[[96, 148, 3], [106, 138, 2], [100, 120, 2.5], [104, 104, 2], [98, 86, 1.6]].map(([x, y, r]) => (
        <circle key={y} cx={x} cy={y} r={r} fill="none" stroke={PIGMENT.ink} strokeWidth={1} strokeOpacity={0.6} />
      ))}
      <Shine d="M96 76v18M82 140l-6 12" opacity={0.7} />
      {/* A beaker of blue with its marks up the side. */}
      <Wash color="white" opacity={0.35} d="M164 96h52v70q0 4-4 4h-44q-4 0-4-4z" pool={false} shift={0} />
      <Wash color="sky" opacity={0.85} d="M164 128h52v38q0 4-4 4h-44q-4 0-4-4z" />
      <Ink d="M164 96l-6-4M164 96v70q0 4 4 4h44q4 0 4-4V96" width={1.7} />
      <Ink d="M166 112h10M166 128h14M166 144h10M166 160h14" width={1} strokeOpacity={0.6} />
      <Shine d="M206 104v54" opacity={0.6} />
      {/* A rack of test tubes: rose, lemon and violet. */}
      {(["rose", "lemon", "violet"] as const).map((c, i) => {
        const x = 242 + i * 16;
        return (
          <g key={c}>
            <Wash color={c} opacity={0.85} d={`M${x - 4} ${118 + i * 6}h8v38a4 4 0 0 1-8 0z`} shift={0} />
            <Ink d={`M${x - 4} 96v60a4 4 0 0 0 8 0V96M${x - 6} 96h12`} width={1.3} />
          </g>
        );
      })}
      <Wash color="ochre" d="M230 132h56v8h-56zM230 160h56v10h-56z" />
      <Ink d="M230 132h56v8h-56zM230 160h56v10h-56zM234 140v20M282 140v20" width={1.3} />
      <Note text={label} x={190} y={80} room={90} />
    </>
  );
}

function Floodlight({ label }: { label?: string }) {
  const beam = useGradientId("beam");
  return (
    <>
      <defs>
        <linearGradient id={beam} x1={200} y1={40} x2={90} y2={190} gradientUnits="userSpaceOnUse">
          {stop(0, PIGMENT.lemon, 0.75)}
          {stop(1, PIGMENT.lemon, 0.08)}
        </linearGradient>
      </defs>
      {/* The pitch below: grass in stripes and a white line. */}
      <Wash color="sap" opacity={0.75} d="M0 150h300v40H0z" />
      <path d="M0 150h60v40H0zM120 150h60v40h-60zM240 150h60v40h-60z" fill={PIGMENT.green} fillOpacity={0.2} />
      <Ink d="M0 150h300" width={1.2} strokeOpacity={0.6} />
      <Ink d="M10 172h170M120 150l-30 40" width={2} stroke={PIGMENT.white} strokeOpacity={0.85} />
      {/* The light falling on it. */}
      <path d="M186 44L216 52L180 190H16z" fill={`url(#${beam})`} />
      {/* The pole, its ladder, and the head of lamps tipped down at the pitch. */}
      <Wash color="grey" d="M206 190l2-150h6l2 150z" />
      <Ink d="M206 190l2-150M216 190l-2-150M198 190h26" width={1.5} />
      <Ink d="M220 60v120M226 60v120" width={0.9} strokeOpacity={0.55} />
      <Ink d={Array.from({ length: 12 }, (_, i) => `M220 ${66 + i * 10}h6`).join("")} width={0.9} strokeOpacity={0.55} />
      <g transform="rotate(16 200 30)">
        <Wash color="grey" d="M170 12h62v36h-62z" />
        <Ink d="M170 12h62v36h-62z" width={1.6} />
        {[0, 1, 2, 3].flatMap((c) =>
          [0, 1].map((r) => {
            const x = 178 + c * 15;
            const y = 22 + r * 16;
            return (
              <g key={`${c}${r}`}>
                <circle cx={x + 1} cy={y + 1} r={6} fill={PIGMENT.lemon} fillOpacity={0.95} />
                <circle cx={x} cy={y} r={6} fill="none" stroke={PIGMENT.ink} strokeWidth={1.1} />
                <circle cx={x - 1.5} cy={y - 1.5} r={1.6} fill={PIGMENT.white} />
              </g>
            );
          }),
        )}
      </g>
      {label && (
        <>
          <Ink d="M236 40h22" width={1} strokeDasharray="3 4" strokeOpacity={0.55} />
          <Dim x1={256} y1={40} x2={256} y2={188} />
          <Note text={label} x={264} y={110} anchor="start" room={34} />
        </>
      )}
    </>
  );
}

function FireHose({ label }: { label?: string }) {
  const coil = [[56, 20], [44, 15], [32, 10]] as const;
  return (
    <>
      <Shadow x={110} rx={110} />
      {/* The hose lying coiled on the ground, its loose end running to the nozzle. */}
      {coil.map(([rx, ry]) => (
        <Tube key={rx} d={`M${90 - rx} 168a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0`} color="red" width={6} />
      ))}
      <Tube d="M146 168C186 172 170 132 196 122" color="red" width={6} />
      <Shine d="M50 160c14-6 40-8 60-4" opacity={0.45} />
      {/* The brass nozzle and its coupling ring. */}
      <g transform="translate(196 122) rotate(-34)">
        <Wash color="ochre" d="M0 -6h26l8 3v6l-8 3H0z" shift={0.5} />
        <Ink d="M0 -6h26l8 3v6l-8 3H0zM8 -6v12M26 -6v12" width={1.4} />
        <Wash color="lemon" opacity={0.7} d="M-4 -8h6v16h-6z" shift={0} />
        <Ink d="M-4 -8h6v16h-6z" width={1.3} />
        <Shine d="M10 -3h14" opacity={0.65} />
      </g>
      {/* The jet: a fat arc of water breaking into drops as it falls. */}
      <Tube d="M226 102Q256 52 286 100" color="sky" width={5} />
      <Shine d="M234 88q10-16 20-22" opacity={0.8} />
      {[[284, 112], [290, 122], [280, 126], [292, 136], [286, 144]].map(([x, y]) => (
        <path key={y} d={`M${x} ${y - 3}q3 4 0 6q-3-2 0-6z`} fill={PIGMENT.sky} stroke={PIGMENT.ink} strokeWidth={0.9} />
      ))}
      <Note text={label} x={250} y={40} room={90} />
    </>
  );
}

/* ---------- Round things for volume and surface ---------- */

function TinCan({ label }: { label?: string }) {
  const [left, right, top, bottom] = [104, 196, 46, 182];
  const rx = (right - left) / 2;
  const cx = (left + right) / 2;
  return (
    <>
      <Shadow rx={70} />
      {/* The tin: a steel cylinder, ridged top and bottom, a paper label wrapped round its middle. */}
      <Wash color="grey" d={`M${left} ${top}V${bottom}a${rx} 10 0 0 0 ${rx * 2} 0V${top}z`} />
      <Wash color="red" opacity={0.88} d={`M${left} 74V156a${rx} 10 0 0 0 ${rx * 2} 0V74a${rx} 10 0 0 1 ${-rx * 2} 0z`} />
      <Wash color="white" opacity={0.95} d={`M${cx - 26} 112a26 18 0 1 0 52 0a26 18 0 1 0-52 0z`} shift={0} />
      <Wash color="orange" d={`M${cx - 10} 114a10 9 0 1 0 20 0a10 9 0 1 0-20 0z`} shift={0} />
      <Wash color="green" d={`M${cx - 2} 105c-6-6-12-4-12-2c4 2 8 4 12 2zM${cx} 105c4-6 10-6 12-4c-4 3-8 4-12 4z`} shift={0} />
      <Ink d={`M${cx - 26} 112a26 18 0 1 0 52 0a26 18 0 1 0-52 0M${cx - 10} 114a10 9 0 1 0 20 0a10 9 0 1 0-20 0`} width={1.2} />
      <Ink d={`M${left} 84a${rx} 10 0 0 0 ${rx * 2} 0M${left} 146a${rx} 10 0 0 0 ${rx * 2} 0`} width={1} stroke={PIGMENT.white} strokeOpacity={0.7} />
      <Ink d={`M${left} 74a${rx} 10 0 0 0 ${rx * 2} 0M${left} 156a${rx} 10 0 0 0 ${rx * 2} 0`} width={1.3} />
      <Ink d={`M${left} ${top}V${bottom}a${rx} 10 0 0 0 ${rx * 2} 0V${top}M${left} ${bottom - 8}a${rx} 10 0 0 0 ${rx * 2} 0`} width={1.8} />
      <Wash color="grey" opacity={0.9} d={`M${left} ${top}a${rx} 10 0 1 0 ${rx * 2} 0a${rx} 10 0 1 0 ${-rx * 2} 0z`} shift={0} />
      <Ink d={`M${left} ${top}a${rx} 10 0 1 0 ${rx * 2} 0a${rx} 10 0 1 0 ${-rx * 2} 0zM${left + 8} ${top}a${rx - 8} 6 0 1 0 ${(rx - 8) * 2} 0a${rx - 8} 6 0 1 0 ${-(rx - 8) * 2} 0`} width={1.4} />
      <Shine d={`M${left + 10} 62v12M${left + 10} 162v10`} opacity={0.7} />
      {label && (
        <>
          <Dim x1={216} y1={top} x2={216} y2={bottom + 8} />
          <Note text={label} x={226} y={116} anchor="start" room={66} />
        </>
      )}
    </>
  );
}

function Silo({ label }: { label?: string }) {
  const [left, right, eaves] = [150, 212, 64];
  const cx = (left + right) / 2;
  let ribs = "";
  for (let x = left + 8; x < right; x += 9) ribs += `M${x} ${eaves + 4}V190`;
  return (
    <>
      <Shadow x={150} rx={120} />
      {/* The barn beside it, for size. */}
      <Wash color="red" d="M40 190V136l38-26 38 26v54z" />
      <Ink d="M40 190V136l38-26 38 26v54zM34 140l44-32 44 32M66 190v-28h24v28M66 162l24 28M90 162l-24 28" width={1.5} />
      {/* The silo: a ribbed steel drum, a conical roof, a ladder up its side. */}
      <Wash color="stone" d={`M${left} ${eaves}V190H${right}V${eaves}z`} />
      <Ink d={ribs} width={0.9} strokeOpacity={0.35} />
      <Ink d={`M${left} ${eaves}V190M${right} ${eaves}V190M${left} 120a${(right - left) / 2} 6 0 0 0 ${right - left} 0`} width={1.6} />
      <Wash color="grey" d={`M${left - 4} ${eaves}L${cx} 26L${right + 4} ${eaves}a${(right - left) / 2 + 4} 7 0 0 1 ${-(right - left) - 8} 0z`} />
      <Ink d={`M${left - 4} ${eaves}L${cx} 26L${right + 4} ${eaves}a${(right - left) / 2 + 4} 7 0 0 1 ${-(right - left) - 8} 0M${cx} 26v-6`} width={1.6} />
      <Ink d={`M${right - 10} 72V190M${right - 2} 72V190${Array.from({ length: 13 }, (_, i) => `M${right - 10} ${80 + i * 9}h8`).join("")}`} width={1} />
      <Shine d={`M${left + 8} 74v40`} opacity={0.5} />
      <Tufts at={[[24, 190], [130, 190], [240, 190], [270, 190]]} />
      {label && (
        <>
          <Dim x1={236} y1={26} x2={236} y2={190} />
          <Note text={label} x={246} y={108} anchor="start" room={50} />
        </>
      )}
    </>
  );
}

function Globe({ label }: { label?: string }) {
  const [cx, cy, r] = [150, 92, 62];
  const tilt = 23;
  return (
    <>
      <Shadow rx={60} />
      {/* The stand: a round foot, a stem, and the brass half-ring holding the globe on its tilted axis. */}
      <Wash color="brown" d="M108 186a42 8 0 1 0 84 0a42 8 0 1 0-84 0z" />
      <Ink d="M108 186a42 8 0 1 0 84 0a42 8 0 1 0-84 0zM150 178v-6q0-10 -27-14" width={1.8} />
      {/* The globe: sea, two patches of land, lines of latitude, all turned on the tilt. */}
      <g transform={`rotate(${tilt} ${cx} ${cy})`}>
        <Wash color="blue" opacity={0.75} d={`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`} />
        <Wash color="sap" opacity={0.95} d={`M${cx - 30} ${cy - 40}c14-10 34-6 36 8s-14 16-10 30-16 22-26 12-18-38 0-50z`} shift={0.4} />
        <Wash color="sap" opacity={0.95} d={`M${cx + 22} ${cy + 4}c12-4 24 4 22 16s-12 22-24 16-10-28 2-32z`} shift={0.4} />
        <Ink d={`M${cx - r} ${cy}a${r} 12 0 0 0 ${r * 2} 0M${cx - r + 10} ${cy - 30}a${r - 10} 9 0 0 0 ${(r - 10) * 2} 0M${cx - r + 10} ${cy + 30}a${r - 10} 9 0 0 0 ${(r - 10) * 2} 0M${cx} ${cy - r}a24 ${r} 0 0 0 0 ${r * 2}`} width={0.9} strokeOpacity={0.45} />
        <Ink d={`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`} width={1.8} />
        <path d={`M${cx} ${cy - r - 10}a${r + 10} ${r + 10} 0 0 1 0 ${(r + 10) * 2}`} fill="none" stroke={PIGMENT.ochre} strokeWidth={4} />
        <Ink d={`M${cx} ${cy - r - 10}a${r + 10} ${r + 10} 0 0 1 0 ${(r + 10) * 2}M${cx} ${cy - r - 16}v8M${cx} ${cy + r + 8}v8`} width={1.3} />
      </g>
      <Shine d={`M${cx - 40} ${cy - 30}c6-12 16-20 28-24`} opacity={0.6} />
      <Note text={label} x={250} y={60} room={90} />
    </>
  );
}

/* ---------- A skier, a cello, a cake ---------- */

function SkierSlope({ label }: { label?: string }) {
  return (
    <>
      {/* The snowy slope running down to the right, pines along its top edge. */}
      <Wash color="white" opacity={0.95} d="M6 70L294 168V190H6z" />
      <Wash color="sky" opacity={0.35} pool={false} shift={0} d="M6 70L294 168v8L6 82z" />
      <Ink d="M6 70L294 168" width={1.8} />
      {[[30, 66], [54, 74], [262, 150]].map(([x, y]) => (
        <g key={x}>
          <Wash color="green" d={`M${x} ${y}l-10 18h20zM${x} ${y - 10}l-8 14h16z`} shift={0.4} />
          <Ink d={`M${x} ${y}l-10 18h20zM${x} ${y - 10}l-8 14h16zM${x} ${y + 18}v6`} width={1.2} />
        </g>
      ))}
      <Ink d="M80 102c20 4 40 12 60 18M96 112c14 4 28 9 40 13" width={1} strokeOpacity={0.4} />
      {/* The skier in a tuck, skis along the slope, poles tucked under the arms. */}
      <g transform="rotate(19 168 124)">
        <Ink d="M130 132h74q6 0 8-6" width={3} stroke={PIGMENT.blue} />
        <Wash color="red" d="M150 108q4-16 22-16l10 6-4 14-22 6z" />
        <Ink d="M150 108q4-16 22-16l10 6-4 14-22 6zM160 118l-4 14M174 116l8 16M160 104l-28 24M172 100l-26 30" width={1.5} />
        <Wash color="skin3" d="M180 90a8 8 0 1 0 16 0a8 8 0 1 0-16 0z" shift={0} />
        <Ink d="M180 90a8 8 0 1 0 16 0a8 8 0 1 0-16 0z" width={1.4} />
        <Ink d="M180 86q8-10 16 0" width={3.4} stroke={PIGMENT.lemon} />
      </g>
      <Ink d="M118 110c-10-2-20-6-30-10M114 118c-12-2-22-6-32-12" width={1.1} strokeOpacity={0.45} />
      <Note text={label} x={230} y={70} room={100} />
    </>
  );
}

function Cello({ label }: { label?: string }) {
  const body = "M130 92c-24 0-34 18-26 36c4 10-6 14-6 24c0 22 20 34 52 34s52-12 52-34c0-10-10-14-6-24c8-18-2-36-26-36c-8 0-12 4-20 4s-12-4-20-4z";
  return (
    <>
      <Shadow rx={70} />
      {/* The neck and scroll, then the body on its spike. */}
      <Wash color="brown" opacity={0.95} d="M144 96V34h12v62z" />
      <Ink d="M144 96V34h12v62M146 34c-6-4-6-14 4-16c10 2 10 12 4 16M142 44h-6M158 44h6M142 52h-6M158 52h6" width={1.5} />
      <Wash color="sienna" d={body} />
      <Ink d={body} width={1.8} />
      <Ink d="M124 128c4 6 4 14 0 20M176 128c-4 6-4 14 0 20" width={1.6} />
      <Wash color="ink" opacity={0.75} d="M138 150h24l-3 14h-18z" shift={0} />
      <Ink d="M146 34V150M150 34V150M154 34V150M138 132h24" width={0.8} strokeOpacity={0.7} />
      <Ink d="M150 186v8" width={2.2} />
      <Shine d="M114 150c0 12 6 22 16 26" opacity={0.5} />
      {/* The bow, leaning across. */}
      <Ink d="M196 64L106 162" width={2} stroke={PIGMENT.brown} />
      <Ink d="M200 68L110 166" width={1} strokeOpacity={0.6} />
      <Wash color="ink" opacity={0.8} d="M192 60l10 6-4 6-10-6z" shift={0} />
      <Note text={label} x={240} y={60} room={90} />
    </>
  );
}

function Cake({ label }: { label?: string }) {
  const [cx, rx, ry, top, bottom] = [150, 86, 26, 92, 150];
  // The slice cut out faces us, a wedge from the centre to the near rim.
  const a = Math.PI * 0.32;
  const b = Math.PI * 0.68;
  const rim = (t: number, y: number): readonly [number, number] => [r1(cx + Math.cos(t) * rx), r1(y + Math.sin(t) * ry)];
  const [ax, ay] = rim(a, top);
  const [bx, by] = rim(b, top);
  const topFace = `M${cx} ${top}L${ax} ${ay}A${rx} ${ry} 0 1 0 ${bx} ${by}z`;
  return (
    <>
      <Shadow rx={110} />
      {/* The plate. */}
      <Wash color="white" opacity={0.95} d={`M${cx - 110} ${bottom + 8}a110 24 0 1 0 220 0a110 24 0 1 0-220 0z`} />
      <Ink d={`M${cx - 110} ${bottom + 8}a110 24 0 1 0 220 0a110 24 0 1 0-220 0z`} width={1.4} />
      {/* The cake's side in two sponge layers with cream between, and the cut faces of the missing slice. */}
      <Wash color="ochre" d={`M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${bx} ${r1(by + bottom - top)}V${by}L${cx} ${top}L${ax} ${ay}V${r1(ay + bottom - top)}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}z`} />
      <Wash color="rose" opacity={0.75} d={`M${cx} ${top}L${bx} ${by}V${r1(by + bottom - top)}L${cx} ${bottom}zM${cx} ${top}L${ax} ${ay}V${r1(ay + bottom - top)}L${cx} ${bottom}z`} />
      <Ink d={`M${cx - rx} ${top + 28}A${rx} ${ry} 0 0 0 ${bx} ${r1(by + 28)}L${cx} ${top + 28}L${ax} ${r1(ay + 28)}A${rx} ${ry} 0 0 0 ${cx + rx} ${top + 28}`} width={3} stroke={PIGMENT.white} />
      <Wash color="white" opacity={0.95} d={topFace} />
      <Ink d={`${topFace}M${cx - rx} ${top}V${bottom}A${rx} ${ry} 0 0 0 ${bx} ${r1(by + bottom - top)}V${by}M${ax} ${ay}V${r1(ay + bottom - top)}A${rx} ${ry} 0 0 0 ${cx + rx} ${bottom}V${top}M${cx} ${top}V${bottom}L${bx} ${r1(by + bottom - top)}M${cx} ${bottom}L${ax} ${r1(ay + bottom - top)}`} width={1.6} />
      {/* Cherries round the top. */}
      {[0.9, 1.4, 1.9, 2.4, 2.9, 3.4, 3.9, 4.4, 4.9, 5.4].map((t) => {
        const [x, y] = rim(t + Math.PI * 0.35, top);
        return <Dot key={t} x={r1(cx + (x - cx) * 0.78)} y={r1(top + (y - top) * 0.78 - 2)} r={4} color="red" />;
      })}
      <Note text={label} x={256} y={60} room={80} />
    </>
  );
}

export const PROPS_D: PropArtMap = {
  "radio-mast": RadioMast,
  "wave-buoy": WaveBuoy,
  "tuning-fork": TuningFork,
  "roller-coaster": RollerCoaster,
  "wind-turbine": WindTurbine,
  "solar-panel": SolarPanel,
  "lift-car": LiftCar,
  "ferris-wheel": FerrisWheel,
  "arched-window": ArchedWindow,
  "seating-rows": SeatingRows,
  "bouncing-ball": BouncingBall,
  "conveyor-belt": ConveyorBelt,
  "traffic-junction": TrafficJunction,
  flasks: Flasks,
  floodlight: Floodlight,
  "fire-hose": FireHose,
  "tin-can": TinCan,
  silo: Silo,
  globe: Globe,
  "skier-slope": SkierSlope,
  cello: Cello,
  cake: Cake,
};
