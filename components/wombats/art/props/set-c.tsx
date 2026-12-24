import { useId } from "react";
import { Dot, Ink, Shine, Wash, PIGMENT, type Pigment } from "../ink";
import type { PropArtMap } from "./types";

/*
 * The third set of story props, for High School and University: the harbour
 * quay, heat (a welded plate, a bar, a heat sink, a cooling cup of tea, a
 * radiator, a kettle), flow (a pipe cut open, a hose, tanks), electricity and
 * waves, motion and forces, growth, the calculus chalkboard and the village
 * sign. Same box as the others (300 × 200, standing on y = 190, centred on
 * x = 150) and the same hand: wash first, ink over it, highlights last.
 */

const HAND = { fontFamily: "var(--wb-hand), cursive" };

const r1 = (n: number) => Math.round(n * 10) / 10;

/** The story's note, hand-lettered and shrunk to its room, with a rim of bare paper so it reads over a wash. */
function Note({ text, x, y, size = 18, room = 110, anchor = "middle", color = "ink", angle = 0, halo = true }: {
  text?: string; x: number; y: number; size?: number; room?: number; anchor?: "start" | "middle" | "end"; color?: Pigment | "chalk"; angle?: number; halo?: boolean;
}) {
  if (!text) return null;
  const fitted = Math.min(size, room / (Math.max(text.length, 1) * 0.5));
  const fill = color === "chalk" ? PIGMENT.white : PIGMENT[color];
  return (
    <text
      x={r1(x)}
      y={r1(y)}
      fontSize={r1(fitted)}
      textAnchor={anchor}
      dominantBaseline="central"
      fill={fill}
      stroke={halo ? PIGMENT.paper : undefined}
      strokeWidth={halo ? 4.5 : undefined}
      strokeLinejoin="round"
      paintOrder="stroke"
      transform={angle ? `rotate(${angle} ${r1(x)} ${r1(y)})` : undefined}
      style={{ ...HAND, transformOrigin: "0 0" }}
    >
      {text}
    </text>
  );
}

/** The soft shadow a prop stands in, on the prop's own ground line. */
function Shadow({ x = 150, rx = 110 }: { x?: number; rx?: number }) {
  return <ellipse cx={x} cy={190} rx={rx} ry={r1(rx * 0.07)} fill={PIGMENT.ink} fillOpacity={0.12} />;
}

/** A band with an ink edge on both sides: a pipe, a hose, a cable. */
function Tube({ d, color, width, opacity = 1 }: { d: string; color: Pigment; width: number; opacity?: number }) {
  return (
    <g opacity={opacity}>
      <path d={d} fill="none" stroke={PIGMENT.ink} strokeWidth={width + 2.6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={PIGMENT[color]} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** A measuring line with end stops. */
function Dim({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const nx = r1(((y1 - y2) / length) * 5);
  const ny = r1(((x2 - x1) / length) * 5);
  return <Ink d={`M${x1} ${y1}L${x2} ${y2}M${x1 - nx} ${y1 - ny}l${nx * 2} ${ny * 2}M${x2 - nx} ${y2 - ny}l${nx * 2} ${ny * 2}`} width={1.1} strokeOpacity={0.75} />;
}

/** A wavy wisp of heat or steam rising from (x, y). */
const wisp = (x: number, y: number, height: number, lean = 0) =>
  `M${x} ${y}c-6 ${r1(-height * 0.17)} 6 ${r1(-height * 0.33)} ${r1(lean / 2)} ${r1(-height * 0.5)}s6 ${r1(-height * 0.33)} ${r1(lean / 2)} ${r1(-height * 0.5)}`;

/** Grass tufts: three short strokes fanning up from each point. */
function Tufts({ at }: { at: readonly (readonly [number, number])[] }) {
  return <Ink d={at.map(([x, y]) => `M${x - 3} ${y}l-1.5-4.5M${x} ${y}v-6M${x + 3} ${y}l1.6-4.5`).join("")} width={1} strokeOpacity={0.55} />;
}

/** A gradient id safe inside url(#…), unique to this copy of the drawing. */
const useGradientId = (name: string) => `${name}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

/** A gradient stop in a pigment, through style so the CSS variable resolves in both rooms. */
const stop = (offset: number, color: string, opacity = 1) => <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />;

const COOL = "color-mix(in oklab, var(--wb-sky) 55%, var(--wb-grey))";

/* ---------- The harbour ---------- */

function QuayWall({ label }: { label?: string }) {
  const coping = Array.from({ length: 12 }, (_, i) => `M${18 + i * 24} 92v6`).join("");
  let blocks = "";
  [112, 126, 140].forEach((y, row) => {
    blocks += `M6 ${y}H294`;
    for (let x = row % 2 ? 24 : 42; x < 290; x += 36) blocks += `M${x} ${y - 14}V${y}`;
  });
  for (let x = 30; x < 290; x += 36) blocks += `M${x} 140V150`;
  return (
    <>
      {/* The quay's top: paving running back to a warehouse wall. */}
      <Wash color="sienna" opacity={0.45} d="M24 44h96v26H24z" />
      <Ink d="M24 70V44h96v26M40 70V54h18v16M84 50h22v10H84z" width={1.3} />
      <Wash color="stone" d="M6 92H294L280 70H20z" />
      <Ink d="M6 92H294L280 70H20zM70 92l4-22M140 92l1-22M210 92l-2-22M13 81h274" width={1.1} strokeOpacity={0.5} />
      {/* The coping stones along the edge, and the wall face of dressed blocks running down into the water. */}
      <Wash color="grey" opacity={0.75} d="M6 92h288v6H6z" />
      <Wash color="stone" opacity={0.9} d="M6 98h288v52H6z" />
      <Wash color="grey" opacity={0.3} pool={false} shift={0} d="M6 126h288v24H6z" />
      <Ink d={`M6 92h288v6H6z${coping}`} width={1.3} />
      <Ink d={blocks} width={1.1} strokeOpacity={0.6} />
      <Wash color="green" opacity={0.6} pool={false} shift={0} d="M6 144c20 3 40-2 60 1s50-3 80 0 60 2 90-1 40 2 58 0v6H6z" />
      {/* The water: deep blue, with a lighter shimmer and a few ripples. */}
      <Wash color="blue" opacity={0.75} d="M6 150h288v40H6z" />
      <Wash color="sky" opacity={0.6} pool={false} shift={0} d="M6 150h288v6c-30 3-60-2-90 1s-60-3-90 0-80 2-108-1z" />
      <Ink d="M20 166c6-3 12 3 18 0M70 178c6-3 12 3 18 0M150 172c6-3 12 3 18 0M30 184c6-3 12 3 18 0" width={1.1} strokeOpacity={0.5} />
      {/* An iron ladder down the face. */}
      <Ink d="M118 94v84M134 94v84" width={2.4} />
      <Ink d="M118 106h16M118 118h16M118 130h16M118 142h16M118 154h16M118 166h16" width={1.6} />
      {/* Two bollards, a mooring rope and the little boat on the end of it. */}
      {[64, 204].map((x) => (
        <g key={x}>
          <Wash color="grey" d={`M${x - 7} 84v-10c-4 0-6-2-6-4s5-4 13-4 13 2 13 4-2 4-6 4v10z`} />
          <Ink d={`M${x - 7} 84v-10c-4 0-6-2-6-4s5-4 13-4 13 2 13 4-2 4-6 4v10M${x - 10} 84h20`} width={1.6} />
          <Shine d={`M${x - 3} 82v-8`} opacity={0.5} />
        </g>
      ))}
      <Ink d="M208 74c10 2 14 30 30 86" width={1.5} />
      <Ink d="M201 72c4 3 10 3 14 0" width={1.5} />
      <Wash color="red" d="M206 158c30 8 60 8 84 0l-8 14c-24 6-46 6-68 0z" />
      <Ink d="M206 158c30 8 60 8 84 0l-8 14c-24 6-46 6-68 0zM212 160c24 6 52 6 72 0" width={1.5} />
      <Ink d="M214 176c24 5 44 5 64 0" width={1} strokeOpacity={0.45} />
      {/* A lamp post at the quay's edge. */}
      <Ink d="M262 82V34M256 34h12l-2-8h-8z" width={1.8} />
      <Wash color="lemon" opacity={0.85} pool={false} d="M258 34h8l-1 5h-6z" />
      {label && (
        <>
          <Dim x1={34} y1={98} x2={34} y2={150} />
          <Note text={label} x={42} y={124} anchor="start" room={70} />
        </>
      )}
    </>
  );
}

/* ---------- Heat ---------- */

function WeldedPlate({ label }: { label?: string }) {
  const id = useGradientId("weld");
  const plate = "M64 128H196L214 116H82z";
  return (
    <>
      <Shadow rx={124} />
      <defs>
        <radialGradient id={id} cx={64} cy={129} r={150} gradientUnits="userSpaceOnUse">
          {stop(0, PIGMENT.lemon)}
          {stop(0.08, PIGMENT.orange)}
          {stop(0.25, PIGMENT.red, 0.85)}
          {stop(0.6, PIGMENT.rose, 0.25)}
          {stop(1, COOL, 0)}
        </radialGradient>
      </defs>
      {/* The workbench: a thick top and four square legs. */}
      <Wash color="ochre" d="M24 134H276L258 112H42z" />
      <Wash color="brown" opacity={0.8} d="M24 134h252v9H24z" />
      <Ink d="M24 134H276L258 112H42zM24 134v9h252v-9" />
      <Ink d="M60 112l-14 22M120 112l-6 22M190 112l4 22" width={0.9} strokeOpacity={0.35} />
      <Wash color="brown" opacity={0.85} d="M32 143h11v47H32zM257 143h11v47h-11zM52 143h7v34h-7zM242 143h7v34h-7z" />
      <Ink d="M32 143h11v47H32zM257 143h11v47h-11zM52 143v34h7v-34M242 143v34h7v-34" width={1.5} />
      {/* The steel plate, its thin front edge, and the heat spreading out from the welded corner. */}
      <Wash color="grey" opacity={1} d={plate} />
      <path d={plate} fill={`url(#${id})`} />
      <Wash color="grey" d="M64 128h132v4H64z" shift={0} />
      <Ink d={`${plate}M64 128v4h132v-4M196 132l18-12v-4`} width={1.8} />
      <Shine d="M140 119h60" opacity={0.7} />
      {/* The torch: a red handle, a copper neck, its hose running away to the left. */}
      <Tube d="M4 30C20 40 6 64 26 60" color="grey" width={3} />
      <Tube d="M26 60L46 100" color="red" width={8} />
      <Tube d="M46 100L60 124" color="ochre" width={3.4} />
      <Ink d="M30 66l5-2M34 74l5-2M38 82l5-2" width={1.2} strokeOpacity={0.6} />
      {/* The glow at the weld, and a few sparks. */}
      <circle cx={63} cy={128} r={17} fill={PIGMENT.lemon} fillOpacity={0.45} />
      <circle cx={63} cy={128} r={7} fill={PIGMENT.white} fillOpacity={0.9} />
      <Ink d="M74 120l9-7M78 128l12-1M70 136l8 6M54 136l-7 8M81 113l3-3M93 128h3" width={1.3} stroke={PIGMENT.orange} />
      <Note text={label} x={164} y={98} room={120} />
    </>
  );
}

function MetalBar({ label }: { label?: string }) {
  const id = useGradientId("bar");
  return (
    <>
      <Shadow rx={124} />
      <defs>
        <linearGradient id={id} x1={40} x2={266} y1={0} y2={0} gradientUnits="userSpaceOnUse">
          {stop(0, PIGMENT.red)}
          {stop(0.22, PIGMENT.orange)}
          {stop(0.55, "color-mix(in oklab, var(--wb-rose) 40%, var(--wb-grey))")}
          {stop(1, COOL)}
        </linearGradient>
      </defs>
      {/* Two clamp stands hold the bar level. */}
      {[124, 236].map((x) => (
        <g key={x}>
          <Wash color="grey" d={`M${x - 26} 182h52v8h-52z`} />
          <Ink d={`M${x - 26} 182h52v8h-52zM${x} 182V96`} width={1.6} />
          <Wash color="ochre" d={`M${x - 6} 98h12v18h-12z`} />
          <Ink d={`M${x - 6} 98h12v18h-12zM${x + 6} 107h8`} width={1.4} />
        </g>
      ))}
      {/* The bar, hot at the flame end, cooling along its length. */}
      <path d="M40 100h226a6 6 0 0 1 0 14H40a6 6 0 0 1 0-14z" fill={`url(#${id})`} />
      <Ink d="M40 100h226a6 6 0 0 1 0 14H40a6 6 0 0 1 0-14z" width={1.7} />
      <Shine d="M46 103h210" opacity={0.55} />
      <Ink d={wisp(48, 94, 26) + wisp(64, 92, 30) + wisp(80, 94, 22)} width={1.3} strokeOpacity={0.6} />
      {/* The burner under the left end, its flame licking the bar. */}
      <Wash color="grey" d="M38 182h36v8H38z" />
      <Wash color="sky" opacity={0.8} d="M51 182v-46h10v46z" />
      <Ink d="M38 182h36v8H38zM51 182v-46h10v46M48 136h16M44 166h-8" width={1.5} />
      <Wash color="orange" opacity={0.85} pool={false} d="M56 134c-10-8-8-18 0-22 8 4 10 14 0 22z" />
      <Wash color="blue" opacity={0.8} pool={false} d="M56 134c-5-5-4-10 0-13 4 3 5 8 0 13z" />
      <Ink d="M56 134c-10-8-8-18 0-22 8 4 10 14 0 22z" width={1.1} strokeOpacity={0.6} />
      {label && (
        <>
          <Dim x1={40} y1={130} x2={266} y2={130} />
          <Note text={label} x={180} y={146} room={90} />
        </>
      )}
    </>
  );
}

function HeatSink({ label }: { label?: string }) {
  const fins = Array.from({ length: 9 }, (_, i) => 92 + i * 13);
  return (
    <>
      <Shadow rx={120} />
      {/* The circuit board it sits on, with its gold tracks. */}
      <Wash color="green" d="M30 176H270L250 154H50z" />
      <Wash color="green" opacity={0.9} d="M30 176h240v7H30z" />
      <Ink d="M30 176H270L250 154H50zM30 176v7h240v-7" width={1.5} />
      <Ink d="M56 170h30l8-8M220 170h-26l-6-6M240 164h-18M64 162h20" width={1.3} stroke={PIGMENT.lemon} strokeOpacity={0.9} />
      <Dot x={86} y={170} r={2} color="lemon" />
      <Dot x={194} y={170} r={2} color="lemon" />
      {/* The base block, then the fins from back to front, each a thin plate with a lit top edge. */}
      <Wash color="grey" d="M84 158h132v-12H84z" />
      <Wash color="stone" d="M84 146l12-8h132l-12 8z" />
      <Ink d="M84 158h132v-12H84zM84 146l12-8h132l-12 8M216 158l12-8v-12" width={1.5} />
      {fins.map((x, i) => (
        <g key={x}>
          <Wash color={i % 2 ? "stone" : "grey"} opacity={0.85} d={`M${x + 4} 142l10-8V56l-10 8z`} shift={0} />
          <Wash color="white" opacity={0.85} d={`M${x} 64h4l10-8h-4z`} shift={0} />
          <Wash color="grey" d={`M${x} 64h4v78h-4z`} shift={0} />
          <Ink d={`M${x} 142V64h4l10-8V134M${x + 4} 64v78M${x} 64l10-8h4`} width={1.2} />
        </g>
      ))}
      <Ink d={wisp(110, 48, 26) + wisp(140, 46, 32) + wisp(170, 48, 26) + wisp(200, 46, 24)} width={1.3} strokeOpacity={0.55} />
      {label && (
        <>
          <Dim x1={232} y1={64} x2={232} y2={142} />
          <Note text={label} x={240} y={102} anchor="start" room={56} />
        </>
      )}
    </>
  );
}

function Teacup({ label }: { label?: string }) {
  return (
    <>
      <Shadow rx={92} />
      {/* The saucer, the cup on it and the tea, steam curling up. */}
      <Wash color="white" d="M66 176c0-9 38-16 84-16s84 7 84 16-38 14-84 14-84-5-84-14z" />
      <Ink d="M66 176c0-9 38-16 84-16s84 7 84 16-38 14-84 14-84-5-84-14zM104 172c10 4 82 4 92 0" width={1.6} />
      <Wash color="white" d="M98 108c2 40 20 62 52 62s50-22 52-62z" />
      <Wash color="sky" opacity={0.75} pool={false} shift={0} d="M100 128c14 6 86 6 100 0l-2 10c-16 6-80 6-96 0z" />
      <Ink d="M106 134a3 3 0 1 0 .1 0M128 138a3 3 0 1 0 .1 0M150 139a3 3 0 1 0 .1 0M172 138a3 3 0 1 0 .1 0M194 134a3 3 0 1 0 .1 0" width={1.2} stroke={PIGMENT.blue} />
      <Ink d="M98 108c2 40 20 62 52 62s50-22 52-62" width={1.8} />
      <Wash color="sienna" d="M101 108c0-6 22-10 49-10s49 4 49 10-22 9-49 9-49-3-49-9z" />
      <Wash color="ochre" opacity={0.5} pool={false} shift={0} d="M120 106c10-3 50-3 60 0-10 2-50 2-60 0z" />
      <Ink d="M98 108c0-8 23-13 52-13s52 5 52 13-23 11-52 11-52-3-52-11z" width={1.8} />
      <path d="M200 118c22-6 34 4 30 18s-18 18-32 14" fill="none" stroke={PIGMENT.ink} strokeWidth={9} strokeLinecap="round" />
      <path d="M200 118c22-6 34 4 30 18s-18 18-32 14" fill="none" stroke={PIGMENT.white} strokeWidth={5.5} strokeLinecap="round" />
      <Shine d="M110 122c2 14 8 26 16 34" />
      <Ink d={wisp(126, 90, 50, -4) + wisp(150, 86, 58, 4) + wisp(174, 90, 46, -2)} width={1.6} strokeOpacity={0.45} />
      <Note text={label} x={232} y={64} room={110} />
    </>
  );
}

function Radiator({ label }: { label?: string }) {
  const columns = Array.from({ length: 10 }, (_, i) => 62 + i * 18);
  return (
    <>
      {/* The wall and its skirting board. */}
      <Wash color="rose" opacity={0.16} pool={false} shift={0} d="M20 174c-6-50 4-110-2-150 40 6 90-4 130 2s90-6 132-2c-6 50 4 100-2 150z" />
      <Ink d="M64 44v16M64 104v16M150 30v14M236 44v16M236 104v16" width={1} strokeOpacity={0.15} />
      <Wash color="white" d="M4 174h292v10H4z" />
      <Ink d="M4 174h292M4 184h292" width={1.3} />
      <Shadow rx={110} />
      {/* The pipes up from the floor and the valves either side. */}
      <Tube d="M48 190v-30h12" color="white" width={5} />
      <Tube d="M252 190v-30h-12" color="white" width={5} />
      <Wash color="red" d="M40 156h16v-10H40z" />
      <Ink d="M40 156h16v-10H40zM44 146v-6h8v6" width={1.4} />
      <Wash color="white" d="M244 156h12v-8h-12z" />
      <Ink d="M244 156h12v-8h-12z" width={1.4} />
      {/* The radiator: a row of rounded columns joined top and bottom. */}
      {columns.map((x) => (
        <g key={x}>
          <Wash color="white" d={`M${x} 84c0-6 16-6 16 0v74c0 6-16 6-16 0z`} />
          <Wash color="sky" opacity={0.35} pool={false} shift={0} d={`M${x + 10} 84c0-4 6-4 6 0v74c0 4-6 4-6 0z`} />
          <Ink d={`M${x} 84c0-6 16-6 16 0v74c0 6-16 6-16 0z`} width={1.4} />
        </g>
      ))}
      <Ink d="M60 92h182M60 150h182" width={1.2} strokeOpacity={0.6} />
      <Ink d="M70 162v6M232 162v6" width={2.4} />
      <Ink d={wisp(84, 72, 34) + wisp(122, 70, 40) + wisp(160, 72, 34) + wisp(198, 70, 40) + wisp(232, 72, 30)} width={1.4} strokeOpacity={0.5} />
      <Note text={label} x={150} y={26} room={140} />
    </>
  );
}

function Kettle({ label }: { label?: string }) {
  return (
    <>
      <Shadow rx={110} />
      {/* The cooker top and the gas ring's blue flames. */}
      <Wash color="grey" d="M40 176h220v14H40z" />
      <Ink d="M40 176h220v14H40zM60 183a3 3 0 1 0 .1 0M240 183a3 3 0 1 0 .1 0" width={1.5} />
      <Ink d="M104 172h92" width={3} />
      {[110, 124, 138, 152, 166, 180, 194].map((x) => (
        <Wash key={x} color="blue" opacity={0.85} pool={false} shift={0} d={`M${x - 3} 172c0-4 3-8 3-10 0 2 3 6 3 10z`} />
      ))}
      {/* The kettle: a red enamel dome, a black handle, the spout and its whistle. */}
      <Wash color="red" d="M96 168c-6-40 12-74 54-76 42 2 60 36 54 76z" />
      <Wash color="white" opacity={0.5} pool={false} shift={0} d="M112 150c-2-24 8-44 26-50-12 12-18 30-16 50z" />
      <Ink d="M96 168c-6-40 12-74 54-76 42 2 60 36 54 76zM94 168h112" width={1.8} />
      <Wash color="grey" d="M132 94c4-8 32-8 36 0z" />
      <Ink d="M132 94c4-8 32-8 36 0M146 87v-5h8v5" width={1.6} />
      <path d="M116 100C108 54 192 54 184 100" fill="none" stroke={PIGMENT.ink} strokeWidth={9} strokeLinecap="round" />
      <path d="M116 100C108 54 192 54 184 100" fill="none" stroke={PIGMENT.grey} strokeWidth={4} strokeLinecap="round" />
      <Wash color="red" d="M100 140l-34-34 6-6 38 26z" />
      <Ink d="M100 140l-34-34 6-6 38 26" width={1.7} />
      <Wash color="grey" d="M62 104l8-8 6 4-8 8z" />
      <Ink d="M62 104l8-8 6 4-8 8z" width={1.4} />
      <Ink d={`M60 94c-12-6-4-16-14-22s-2-16-10-22M50 98c-14-2-12-12-22-14`} width={1.6} strokeOpacity={0.45} />
      <Shine d="M180 118c6 12 8 26 6 40" />
      <Note text={label} x={236} y={70} room={110} />
    </>
  );
}

/* ---------- Flow ---------- */

function PipeSection({ label }: { label?: string }) {
  const arrow = (x: number, y: number, length: number) => `M${x} ${y}h${length}M${x + length - 6} ${y - 4}l6 4-6 4`;
  return (
    <>
      <Shadow rx={124} />
      {/* Two saddles hold the pipe off the ground. */}
      {[66, 246].map((x) => (
        <g key={x}>
          <Wash color="brown" d={`M${x - 4} 150h8v40h-8z`} />
          <Ink d={`M${x - 4} 150v40h8v-40M${x - 14} 150c4 6 24 6 28 0`} width={1.5} />
        </g>
      ))}
      {/* The pipe: closed at the ends, its front cut away in the middle to show the water racing through. */}
      <Wash color="grey" d="M40 84h56v68H40zM226 84h58v68h-58z" />
      <Wash color="blue" opacity={0.85} d="M96 88h130v60H96z" />
      <Wash color="grey" opacity={0.6} pool={false} shift={0} d="M96 84h130v6H96z" />
      <Wash color="sky" opacity={0.7} pool={false} shift={0} d="M96 94c30 4 100 4 130 0v8c-30 4-100 4-130 0z" />
      <Ink d={arrow(108, 104, 40) + arrow(160, 104, 40) + arrow(118, 120, 52) + arrow(178, 120, 40) + arrow(106, 136, 40) + arrow(162, 136, 40)} width={1.7} stroke={PIGMENT.white} />
      <Ink d="M96 84c-8 6-8 62 0 68M226 84c-8 6-8 62 0 68" width={1.6} />
      <Ink d="M40 84h244M40 152h244M284 84v68" width={1.8} />
      <Shine d="M46 92h44M232 92h44" opacity={0.55} />
      {/* The open end, showing the pipe's wall and the water filling it. */}
      <Wash color="grey" d="M40 84c-12 0-12 68 0 68s12-68 0-68z" shift={0} />
      <Wash color="blue" opacity={0.85} d="M40 89c-9 0-9 58 0 58s9-58 0-58z" shift={0} />
      <Ink d="M40 84c-12 0-12 68 0 68s12-68 0-68zM40 89c-9 0-9 58 0 58s9-58 0-58z" width={1.5} />
      {label && (
        <>
          <Dim x1={18} y1={84} x2={18} y2={152} />
          <Note text={label} x={60} y={68} room={110} anchor="start" />
        </>
      )}
    </>
  );
}

function GardenHose({ label }: { label?: string }) {
  const droplets = [[262, 98], [276, 112], [284, 132], [290, 152], [286, 170], [270, 104]] as const;
  return (
    <>
      <Shadow rx={128} />
      <Ink d="M10 190.4c80-1 180 1 280-.2" width={1.3} strokeOpacity={0.7} />
      <Tufts at={[[20, 190], [100, 190], [200, 190], [250, 190]]} />
      {/* The garden tap on its post. */}
      <Wash color="brown" d="M24 104h16v86H24z" />
      <Ink d="M24 190v-86h16v86M24 104l8-6 8 6" width={1.5} />
      <Tube d="M40 118h14v8" color="ochre" width={5} />
      <Ink d="M46 112v-8M40 104h12" width={2.4} />
      {/* The hose lying in loops across the grass, up to the spray nozzle. */}
      <Tube d="M54 128c2 30-10 56 26 58 40 2 66-14 46-24s-28 22 18 22c44 0 66-6 82-36" color="green" width={5.5} />
      <Shine d="M70 184c20 2 40-2 56-10" opacity={0.4} />
      <Wash color="ochre" d="M222 152l14-18 8 6-12 16z" />
      <Ink d="M222 152l14-18 8 6-12 16zM230 154l-2 12 6 2" width={1.6} />
      {/* The jet: a curve of water breaking into drops as it falls. */}
      <path d="M244 136c8-26 30-38 44-14" fill="none" stroke={PIGMENT.blue} strokeWidth={4} strokeLinecap="round" strokeOpacity={0.75} />
      <path d="M244 136c8-26 30-38 44-14" fill="none" stroke={PIGMENT.sky} strokeWidth={1.6} strokeLinecap="round" />
      {droplets.map(([x, y]) => (
        <Wash key={`${x}-${y}`} color="sky" opacity={0.9} d={`M${x} ${y - 4}c2 3 3 5 0 6-3-1-2-3 0-6z`} shift={0} />
      ))}
      <Note text={label} x={142} y={146} room={110} />
    </>
  );
}

function DrainingTank({ label }: { label?: string }) {
  return (
    <>
      <Shadow rx={110} />
      {/* The legs, then the glass tank with its water. */}
      <Ink d="M90 150v40M190 150v40M108 156v28M172 156v28" width={3} />
      <Wash color="sky" opacity={0.3} d="M80 52h120v98H80z" />
      <Wash color="blue" opacity={0.7} d="M80 96h120v54H80z" />
      <Wash color="sky" opacity={0.85} pool={false} shift={0} d="M80 96c0-6 120-6 120 0 0 6-120 6-120 0z" />
      <Ink d="M80 52v98M200 52v98M80 150c0 10 120 10 120 0" width={1.8} />
      <Ink d="M80 52c0-10 120-10 120 0s-120 10-120 0" width={1.8} />
      <Ink d="M80 96c0 6 120 6 120 0" width={1.2} strokeOpacity={0.6} />
      <Ink d="M186 66h8M186 80h8M186 94h8M186 108h8M186 122h8M186 136h8" width={1.1} strokeOpacity={0.6} />
      <Shine d="M88 60v80" opacity={0.6} />
      {/* The outlet near the bottom and the stream falling into a bucket. */}
      <Tube d="M200 140h22" color="grey" width={6} />
      <Ink d="M212 132v-6M206 126h12" width={2} />
      <path d="M224 140c10 0 18 12 20 34" fill="none" stroke={PIGMENT.blue} strokeWidth={4} strokeLinecap="round" strokeOpacity={0.8} />
      <Wash color="grey" d="M226 170h40l-4 20h-32z" />
      <Ink d="M226 170h40l-4 20h-32zM226 170c4-6 36-6 40 0" width={1.6} />
      {label && (
        <>
          <Ink d="M62 96h18" width={1.1} strokeDasharray="3 3" strokeOpacity={0.7} />
          <Dim x1={66} y1={96} x2={66} y2={140} />
          <Note text={label} x={58} y={118} anchor="end" room={54} />
        </>
      )}
    </>
  );
}

function ConeTank({ label }: { label?: string }) {
  return (
    <>
      <Shadow rx={100} />
      {/* The frame: four legs and a ring halfway down. */}
      <Ink d="M84 60L70 190M216 60l14 130M110 66l-6 124M190 66l6 124M80 124h140" width={2.6} />
      {/* The cone, point down, part full of water. */}
      <Wash color="sky" opacity={0.3} d="M80 60h140l-70 110z" />
      <Wash color="blue" opacity={0.75} d="M118 120h64l-32 50z" />
      <Wash color="sky" opacity={0.9} pool={false} shift={0} d="M118 120c0-4 64-4 64 0s-64 4-64 0z" />
      <Ink d="M80 60L150 170 220 60" width={1.8} />
      <Ink d="M80 60c0-10 140-10 140 0s-140 10-140 0" width={1.8} />
      <Ink d="M118 120c0 5 64 5 64 0" width={1.2} strokeOpacity={0.7} />
      {/* The pipe filling it from above, and the stream into the cone. */}
      <Tube d="M10 30h124v14" color="grey" width={7} />
      <path d="M134 48v68" fill="none" stroke={PIGMENT.blue} strokeWidth={3.4} strokeLinecap="round" strokeOpacity={0.8} />
      <Ink d="M128 118c2-3 10-3 12 0" width={1.2} strokeOpacity={0.6} />
      {label && (
        <>
          <Dim x1={200} y1={120} x2={200} y2={170} />
          <Ink d="M182 120h22M150 170h54" width={1} strokeDasharray="3 3" strokeOpacity={0.6} />
          <Note text={label} x={240} y={150} anchor="start" room={56} />
        </>
      )}
    </>
  );
}

/* ---------- Electricity and waves ---------- */

function BatteryCircuit({ label }: { label?: string }) {
  return (
    <>
      <Shadow rx={124} />
      {/* The wooden board. */}
      <Wash color="ochre" d="M30 178H270L252 148H48z" />
      <Wash color="brown" opacity={0.7} d="M30 178h240v8H30z" />
      <Ink d="M30 178H270L252 148H48zM30 178v8h240v-8" width={1.5} />
      {/* Wires: red from the + end through the switch to the lamp, black back from the lamp to the − end. */}
      <Tube d="M140 146c14 0 20 6 26 16" color="red" width={2.2} />
      <Tube d="M182 160c8-4 10-14 22-18" color="red" width={2.2} />
      <Tube d="M52 140c-14 0-14-30 30-34 60-6 112 0 134 22" color="ink" width={2.2} />
      {/* The battery: a cylinder lying on its side, a brass cap at the + end. */}
      <Wash color="ink" opacity={0.85} d="M56 130h76v24H56z" />
      <Wash color="orange" d="M80 130h52v24H80z" />
      <Wash color="ochre" d="M132 134h8v16h-8z" />
      <Ink d="M56 130h76v24H56zM80 130v24M132 134h8v16h-8z" width={1.6} />
      <Ink d="M56 130c-5 0-5 24 0 24" width={1.6} />
      <Ink d="M120 138v8M116 142h8" width={1.4} stroke={PIGMENT.white} />
      <Shine d="M60 134h66" opacity={0.5} />
      {/* The switch, closed. */}
      <Wash color="grey" d="M158 160h30v8h-30z" />
      <Ink d="M158 160h30v8h-30zM166 160l20-6" width={1.5} />
      <Dot x={166} y={160} r={2.4} />
      {/* The lamp in its holder, glowing. */}
      <circle cx={214} cy={106} r={34} fill={PIGMENT.lemon} fillOpacity={0.3} />
      <Wash color="grey" d="M200 152h28v-14h-28z" />
      <Wash color="ochre" d="M204 138h20v-12h-20z" />
      <Wash color="lemon" opacity={0.9} d="M214 82c-14 0-20 12-14 26 4 8 4 12 4 18h20c0-6 0-10 4-18 6-14 0-26-14-26z" />
      <Ink d="M214 82c-14 0-20 12-14 26 4 8 4 12 4 18h20c0-6 0-10 4-18 6-14 0-26-14-26zM204 138h20v-12h-20zM200 152h28v-14h-28zM204 130h20M204 134h20" width={1.5} />
      <Ink d="M208 124l2-18 2 4 2-4 2 4 2-4 2 18" width={1.2} />
      <Shine d="M206 92c-3 4-4 8-3 12" />
      <Note text={label} x={106} y={142} room={46} size={15} color="white" halo={false} />
    </>
  );
}

function GuitarString({ label }: { label?: string }) {
  const strings = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5];
  return (
    <>
      <Shadow rx={120} />
      <g transform="translate(150 112) rotate(-24) translate(-150 -112)">
        {/* The body: a figure of eight, a dark sound hole, a bridge. */}
        <Wash color="ochre" d="M8 112c0-30 20-46 46-46 18 0 26 10 40 10s20-8 32-8c20 0 32 18 32 44s-12 44-32 44c-12 0-18-8-32-8s-22 10-40 10c-26 0-46-16-46-46z" />
        <Wash color="sienna" opacity={0.35} pool={false} shift={0} d="M16 130c6 18 22 26 38 26 18 0 26-10 40-10s20 8 32 8c12 0 22-8 28-22-10 8-18 10-28 10-12 0-18-6-32-6s-22 8-40 8c-16 0-30-6-38-14z" />
        <Ink d="M8 112c0-30 20-46 46-46 18 0 26 10 40 10s20-8 32-8c20 0 32 18 32 44s-12 44-32 44c-12 0-18-8-32-8s-22 10-40 10c-26 0-46-16-46-46z" width={1.8} />
        <circle cx={112} cy={112} r={15} fill={PIGMENT.ink} fillOpacity={0.85} />
        <circle cx={112} cy={112} r={19} fill="none" stroke={PIGMENT.ink} strokeWidth={1.2} />
        <Wash color="brown" d="M38 100h10v24H38z" />
        <Ink d="M38 100h10v24H38z" width={1.4} />
        {/* The neck with its frets, and the head with six pegs. */}
        <Wash color="brown" d="M150 104h112v16H150z" />
        <Ink d="M150 104h112v16H150zM166 104v16M180 104v16M193 104v16M205 104v16M216 104v16M226 104v16M235 104v16M244 104v16M253 104v16" width={1.2} />
        <Wash color="sienna" d="M262 102h32l4 4v12l-4 4h-32z" />
        <Ink d="M262 102h32l4 4v12l-4 4h-32zM262 102v20" width={1.4} />
        {[268, 278, 288].map((x) => (
          <g key={x}>
            <Dot x={x} y={98} r={2.6} />
            <Dot x={x} y={126} r={2.6} />
          </g>
        ))}
        {/* The strings, the thickest one plucked and blurred into a long thin eye. */}
        <Ink d={strings.slice(0, 5).map((s) => `M43 ${112 + s}H262`).join("")} width={0.8} strokeOpacity={0.8} />
        <path d="M43 119.5Q152 127 262 119.5Q152 112 43 119.5z" fill={PIGMENT.ink} fillOpacity={0.12} stroke={PIGMENT.ink} strokeWidth={0.9} />
      </g>
      <Note text={label} x={204} y={44} room={110} angle={-24} />
    </>
  );
}

function Loudspeaker({ label }: { label?: string }) {
  return (
    <>
      <Shadow x={124} rx={70} />
      {/* The cabinet: a wooden box seen a little from the side. */}
      <Wash color="brown" opacity={0.7} d="M160 40l18-12v144l-18 12z" />
      <Wash color="brown" d="M68 40h92v144H68z" />
      <Ink d="M68 40h92v144H68zM160 40l18-12H86L68 40M178 28v144l-18 12" width={1.7} />
      {/* The big woofer and the small tweeter above it. */}
      <Wash color="ink" opacity={0.7} d="M82 138a32 32 0 1 0 64 0a32 32 0 1 0-64 0z" shift={0} />
      <Wash color="grey" d="M90 138a24 24 0 1 0 48 0a24 24 0 1 0-48 0z" shift={0} />
      <Wash color="ink" opacity={0.75} d="M106 138a8 8 0 1 0 16 0a8 8 0 1 0-16 0z" shift={0} />
      <Ink d="M82 138a32 32 0 1 0 64 0a32 32 0 1 0-64 0M90 138a24 24 0 1 0 48 0a24 24 0 1 0-48 0" width={1.5} />
      <Wash color="ink" opacity={0.7} d="M100 74a14 14 0 1 0 28 0a14 14 0 1 0-28 0z" shift={0} />
      <Wash color="grey" d="M107 74a7 7 0 1 0 14 0a7 7 0 1 0-14 0z" shift={0} />
      <Ink d="M100 74a14 14 0 1 0 28 0a14 14 0 1 0-28 0" width={1.5} />
      <Dot x={76} y={48} r={1.6} />
      <Dot x={152} y={48} r={1.6} />
      <Dot x={76} y={176} r={1.6} />
      <Dot x={152} y={176} r={1.6} />
      {/* Sound going out in rings. */}
      {[52, 76, 100].map((r, i) => {
        const a = (34 * Math.PI) / 180;
        return <Ink key={r} d={`M${r1(114 + r * Math.cos(a))} ${r1(138 - r * Math.sin(a))}A${r} ${r} 0 0 1 ${r1(114 + r * Math.cos(a))} ${r1(138 + r * Math.sin(a))}`} width={2} strokeOpacity={0.75 - i * 0.18} transform="translate(46 0)" />;
      })}
      <Note text={label} x={250} y={52} room={90} />
    </>
  );
}

/* ---------- Motion and forces ---------- */

/** A coil spring hanging from `top` to `bottom`: a helix seen from the side, its back turns fainter. */
function springPath(x: number, top: number, bottom: number, turns: number, radius: number) {
  let front = "";
  let back = "";
  const steps = turns * 24;
  for (let i = 0; i < steps; i++) {
    const t0 = (i / 24) * 2 * Math.PI;
    const t1 = ((i + 1) / 24) * 2 * Math.PI;
    const p = (t: number) => `${r1(x + radius * Math.sin(t))} ${r1(top + ((bottom - top) * t) / (turns * 2 * Math.PI) - 3 * Math.cos(t))}`;
    const piece = `M${p(t0)}L${p(t1)}`;
    if (Math.cos((t0 + t1) / 2) > 0) back += piece;
    else front += piece;
  }
  return { front, back };
}

const SPRING = springPath(124, 34, 108, 9, 14);

function SpringMass({ label }: { label?: string }) {
  let rulerTicks = "";
  for (let y = 30, i = 0; y <= 180; y += 6, i++) rulerTicks += `M206 ${y}h${i % 5 ? 5 : 9}`;
  return (
    <>
      <Shadow rx={100} />
      {/* The stand: a base, a rod and an arm out over the spring. */}
      <Wash color="grey" d="M30 182h80v8H30z" />
      <Ink d="M30 182h80v8H30z" width={1.5} />
      <Tube d="M52 182V22h84" color="grey" width={4} />
      <Ink d="M124 24v10" width={2} />
      {/* The spring, its far turns faint behind its near ones. */}
      <path d={SPRING.back} fill="none" stroke={PIGMENT.ink} strokeOpacity={0.4} strokeWidth={1.6} strokeLinecap="round" />
      <path d={SPRING.front} fill="none" stroke={PIGMENT.ink} strokeWidth={2.2} strokeLinecap="round" />
      <Ink d="M124 106v10" width={2} />
      {/* A hanger of slotted brass masses. */}
      {[118, 130, 142, 154].map((y) => (
        <g key={y}>
          <Wash color="ochre" d={`M100 ${y}h48v12h-48z`} shift={0.6} />
          <Ink d={`M100 ${y}h48v12h-48z`} width={1.4} />
        </g>
      ))}
      <Shine d="M104 121h20M104 133h20" opacity={0.6} />
      {/* The ruler alongside, and the bounce: up and down from rest. */}
      <Wash color="lemon" d="M200 26h22v158h-22z" />
      <Ink d={`M200 26h22v158h-22z${rulerTicks}`} width={1.2} />
      <Ink d="M150 118H200" width={1.1} strokeDasharray="4 4" strokeOpacity={0.7} />
      <Ink d="M80 104v62M74 112l6-8 6 8M74 158l6 8 6-8" width={1.6} />
      <Note text={label} x={72} y={135} anchor="end" room={60} />
    </>
  );
}

const PENDULUM = { pivot: [150, 26] as const, length: 128, swing: 28 };

function Pendulum({ label }: { label?: string }) {
  const { pivot, length, swing } = PENDULUM;
  const a = (swing * Math.PI) / 180;
  const bob = [r1(pivot[0] + length * Math.sin(a)), r1(pivot[1] + length * Math.cos(a))] as const;
  const ghost = [r1(pivot[0] - length * Math.sin(a)), bob[1]] as const;
  const mid = [(pivot[0] + bob[0]) / 2, (pivot[1] + bob[1]) / 2] as const;
  return (
    <>
      <Shadow rx={110} />
      {/* The frame: an upright post, an arm out to the pivot and a brace. */}
      <Wash color="brown" d="M34 190V20h10v170z" />
      <Wash color="brown" d="M34 20h146v10H34z" />
      <Ink d="M34 190V20h146v10H44v160M44 62l38-32M24 190h30" width={1.5} />
      <Ink d={`M${pivot[0] - 6} 30l6 -4 6 4`} width={1.6} />
      {/* Where it rests, the arc it swings along, and a faint copy at the far end of its swing. */}
      <Ink d={`M${pivot[0]} ${pivot[1]}V${pivot[1] + length + 18}`} width={1.1} strokeDasharray="4 4" strokeOpacity={0.6} />
      <Ink d={`M${ghost[0]} ${ghost[1]}A${length} ${length} 0 0 0 ${bob[0]} ${bob[1]}`} width={1.2} strokeDasharray="2 5" strokeOpacity={0.6} />
      <g opacity={0.3}>
        <Ink d={`M${pivot[0]} ${pivot[1]}L${ghost[0]} ${ghost[1]}`} width={1.2} />
        <Wash color="red" d={`M${ghost[0] - 12} ${ghost[1]}a12 12 0 1 0 24 0a12 12 0 1 0-24 0z`} />
      </g>
      <Ink d={`M${pivot[0]} ${pivot[1]}L${bob[0]} ${bob[1]}`} width={1.4} />
      <Ink d={`M${pivot[0]} ${pivot[1] + 30}A30 30 0 0 0 ${r1(pivot[0] + 30 * Math.sin(a))} ${r1(pivot[1] + 30 * Math.cos(a))}`} width={1.2} />
      <Wash color="red" d={`M${bob[0] - 13} ${bob[1]}a13 13 0 1 0 26 0a13 13 0 1 0-26 0z`} />
      <Ink d={`M${bob[0] - 13} ${bob[1]}a13 13 0 1 0 26 0a13 13 0 1 0-26 0z`} width={1.7} />
      <Shine d={`M${bob[0] - 7} ${bob[1] - 5}c2-3 5-4 7-4`} />
      <Dot x={pivot[0]} y={pivot[1]} r={3} />
      <Note text={label} x={mid[0] + 14} y={mid[1] - 6} angle={-(90 - swing)} room={80} />
    </>
  );
}

function Rocket({ label }: { label?: string }) {
  let lattice = "";
  for (let y = 40; y < 172; y += 14) lattice += `M70 ${y}l16 14M86 ${y}l-16 14`;
  return (
    <>
      {/* Smoke billowing out from under the pad. */}
      <Wash color="white" d="M40 190c-14 0-16-18-2-20 0-12 16-16 24-8 6-10 24-8 26 4 10-2 16 8 12 14 8 0 10 10 4 10z" />
      <Wash color="white" d="M200 190c-6-10 2-20 12-16 2-12 20-12 24-2 10-6 24 2 20 12 10 0 12 6 8 6z" />
      <Ink d="M40 190c-14 0-16-18-2-20 0-12 16-16 24-8 6-10 24-8 26 4 10-2 16 8 12 14M200 190c-6-10 2-20 12-16 2-12 20-12 24-2 10-6 24 2 20 12 10 0 12 6 8 6" width={1.3} strokeOpacity={0.6} />
      {/* The launch tower and the pad. */}
      <Ink d={`M70 172V40M86 172V40${lattice}M86 60h20M86 100h20`} width={1.3} />
      <Wash color="grey" d="M90 172h120v8H90z" />
      <Ink d="M90 172h120v8H90zM100 180v10M200 180v10" width={1.6} />
      {/* The flame. */}
      <Wash color="orange" d="M140 130c-4 18-2 32 10 44 12-12 14-26 10-44z" pool={false} />
      <Wash color="lemon" d="M144 130c-2 12 0 22 6 30 6-8 8-18 6-30z" pool={false} />
      {/* The rocket: a white body, red nose and fins, a round window. */}
      <Wash color="red" d="M136 112l-16 22v-30l16-10zM164 112l16 22v-30l-16-10z" />
      <Ink d="M136 112l-16 22v-30l16-10M164 112l16 22v-30l-16-10" width={1.6} />
      <Wash color="white" d="M136 56h28v74h-28z" />
      <Wash color="red" d="M136 56c0-18 6-30 14-40 8 10 14 22 14 40z" />
      <Ink d="M136 56c0-18 6-30 14-40 8 10 14 22 14 40M136 56v74h28V56M136 56h28M140 130h20" width={1.7} />
      <Wash color="sky" d="M143 80a7 7 0 1 0 14 0a7 7 0 1 0-14 0z" shift={0} />
      <Ink d="M143 80a7 7 0 1 0 14 0a7 7 0 1 0-14 0" width={1.5} />
      <Shine d="M140 62v56" opacity={0.55} />
      <Ink d="M196 120V44M190 52l6-8 6 8" width={1.3} strokeDasharray="4 4" strokeOpacity={0.6} />
      <Note text={label} x={206} y={84} anchor="start" room={84} />
    </>
  );
}

function LaunchedBall({ label }: { label?: string }) {
  // A parabola from the launcher's mouth to where it lands, drawn as dots.
  const start = [62, 160] as const;
  const end = [272, 184] as const;
  const top = 40;
  const dots = Array.from({ length: 23 }, (_, i) => {
    const t = i / 22;
    const x = start[0] + (end[0] - start[0]) * t;
    const lineY = start[1] + (end[1] - start[1]) * t;
    const y = lineY - 4 * (lineY - top - 6) * t * (1 - t) * 1.04;
    return [r1(x), r1(y)] as const;
  });
  const apex = dots.reduce((a, b) => (b[1] < a[1] ? b : a));
  return (
    <>
      <Shadow rx={130} />
      <Ink d="M10 190.4c80-1 180 1 280-.2" width={1.3} strokeOpacity={0.7} />
      <Tufts at={[[110, 190], [190, 190], [240, 190]]} />
      {dots.slice(1, -1).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.9} fill={PIGMENT.ink} fillOpacity={0.7} />
      ))}
      <Ink d={`M${apex[0]} ${apex[1] + 12}V186`} width={1.1} strokeDasharray="4 4" strokeOpacity={0.55} />
      {/* The launcher: a little cannon on two wheels. */}
      <Wash color="blue" d="M30 170l28-22 8 10-28 20z" />
      <Ink d="M30 170l28-22 8 10-28 20zM56 146l12 14" width={1.6} />
      <Wash color="brown" d="M26 180a10 10 0 1 0 20 0a10 10 0 1 0-20 0z" />
      <Ink d="M26 180a10 10 0 1 0 20 0a10 10 0 1 0-20 0" width={1.5} />
      <Dot x={36} y={180} r={2} />
      {/* The ball near the top of its flight, with a couple of speed strokes. */}
      <Wash color="lemon" d={`M${apex[0] + 18} ${apex[1] + 4}a9 9 0 1 0 18 0a9 9 0 1 0-18 0z`} />
      <Ink d={`M${apex[0] + 18} ${apex[1] + 4}a9 9 0 1 0 18 0a9 9 0 1 0-18 0M${apex[0] + 20} ${apex[1]}c4 4 4 8 0 12`} width={1.5} />
      <Ink d={`M${apex[0] + 2} ${apex[1] - 2}h10M${apex[0] + 4} ${apex[1] + 6}h8`} width={1.2} strokeOpacity={0.6} />
      {/* Where it lands. */}
      <Ink d={`M${end[0] - 5} ${end[1] - 1}l10 6M${end[0] + 5} ${end[1] - 1}l-10 6`} width={1.8} />
      <Note text={label} x={apex[0] - 8} y={apex[1] + 40} anchor="end" room={90} />
    </>
  );
}

/** The zigzag bracing of a lattice girder between two rails. */
function lattice(x1: number, x2: number, top: number, bottom: number, step: number) {
  let d = `M${x1} ${top}H${x2}M${x1} ${bottom}H${x2}`;
  for (let x = x1, up = true; x < x2; x += step, up = !up) d += `M${x} ${up ? bottom : top}L${Math.min(x + step, x2)} ${up ? top : bottom}`;
  return d;
}

function CraneLoad({ label }: { label?: string }) {
  let mast = "M74 186V44M92 186V44";
  for (let y = 186; y > 50; y -= 14) mast += `M74 ${y}L92 ${y - 14}M74 ${y}h18`;
  return (
    <>
      <Shadow x={110} rx={100} />
      <Wash color="stone" d="M60 182h46v8H60z" />
      <Ink d="M60 182h46v8H60z" width={1.4} />
      {/* The mast and jib in yellow lattice, ties from the peak, a concrete counterweight. */}
      <Wash color="lemon" opacity={0.6} pool={false} shift={0} d="M74 186V44h18v142zM92 34h190v10H92zM24 34h50v10H24z" />
      <Ink d={mast} width={1.3} />
      <Ink d={lattice(92, 282, 34, 44, 10) + lattice(24, 74, 34, 44, 10)} width={1.2} />
      <Ink d="M74 34L83 12l9 22M83 12L282 34M83 12L24 34" width={1.2} />
      <Wash color="grey" d="M26 44h28v20H26z" />
      <Ink d="M26 44h28v20H26zM26 54h28" width={1.4} />
      <Wash color="sky" d="M92 44h18v14H92z" />
      <Ink d="M92 44h18v14H92z" width={1.4} />
      {/* The trolley, its cable, the hook and the load slung under it. */}
      <Ink d="M214 44h16v5h-16z" width={1.4} />
      <Ink d="M222 49V112" width={1.3} />
      <Ink d="M222 112c0 6-6 8-8 4" width={2} />
      <Ink d="M220 116L198 130M224 116L246 130" width={1.2} />
      <Wash color="ochre" d="M194 130h56v32h-56z" />
      <Wash color="brown" opacity={0.25} pool={false} shift={0} d="M194 130h56v6h-56zM194 156h56v6h-56z" />
      <Ink d="M194 130h56v32h-56zM194 136h56M194 156h56M202 136v20M242 136v20M202 156l40-20" width={1.4} />
      <Note text={label} x={222} y={178} room={96} />
    </>
  );
}

function SledSlope({ label }: { label?: string }) {
  const slope = Math.atan2(176 - 56, 250 - 10);
  const deg = (slope * 180) / Math.PI;
  return (
    <>
      {/* A snowy hillside falling to the flat, a pine or two on it. */}
      <Wash color="sky" opacity={0.45} d="M10 56L250 176h40v14H10z" />
      <Wash color="white" opacity={0.85} pool={false} shift={0} d="M10 62L238 176h-30L10 84z" />
      <Wash color="blue" opacity={0.25} pool={false} shift={0} d="M10 140c60 10 120 30 200 46H10z" />
      <Ink d="M10 56L250 176h40" width={1.8} />
      {[[38, 72], [64, 84], [272, 178]].map(([x, y]) => (
        <g key={x}>
          <Wash color="green" d={`M${x} ${y - 34}l-12 22h6l-9 14h30l-9-14h6z`} />
          <Ink d={`M${x} ${y - 34}l-12 22h6l-9 14h30l-9-14h6zM${x} ${y + 2}v-4`} width={1.4} />
          <Wash color="white" pool={false} shift={0} d={`M${x - 4} ${y - 24}l4-6 4 6c-3 2-5 2-8 0z`} />
        </g>
      ))}
      <Ink d="M100 130l3 1M180 160l3 1M70 150l3 1M150 172l3 1" width={2} stroke={PIGMENT.sky} />
      {/* The sled riding down, turned to the slope. */}
      <g transform={`rotate(${r1(deg)} 150 106)`}>
        <Wash color="red" d="M118 96h56v10h-56z" />
        <Ink d="M118 96h56v10h-56zM132 96v10M146 96v10M160 96v10" width={1.4} />
        <Ink d="M124 106v6M168 106v6" width={2} />
        <Ink d="M112 112h66c8 0 10-10 4-12" width={2.6} />
        <Ink d="M118 96c-10-4-14 2-22-2" width={1.1} strokeOpacity={0.7} />
      </g>
      {/* The angle at the foot of the slope. */}
      <Ink d="M250 176H196" width={1.1} strokeDasharray="4 4" strokeOpacity={0.6} />
      <Ink d={`M220 176A30 30 0 0 1 ${r1(250 - 30 * Math.cos(slope))} ${r1(176 - 30 * Math.sin(slope))}`} width={1.3} />
      <Note text={label} x={150} y={80} angle={r1(deg)} room={90} />
    </>
  );
}

function SpeedCamera({ label }: { label?: string }) {
  return (
    <>
      {/* The road with its centre line, and a verge. */}
      <Wash color="sap" opacity={0.5} d="M4 154h292v8H4z" />
      <Wash color="grey" opacity={0.75} d="M4 162h292v28H4z" />
      <Ink d="M4 162h292M4 190h292" width={1.5} />
      <Ink d="M14 177h24M60 177h24M106 177h24M152 177h24M198 177h24M244 177h24" width={2.4} stroke={PIGMENT.white} />
      {/* A car speeding past, its motion lines streaming behind. */}
      <Wash color="sky" d="M60 166v-14c0-4 3-6 8-6h12l12-14h34l12 14h12c4 0 7 3 7 7v13z" />
      <Wash color="white" opacity={0.9} pool={false} d="M84 146l9-11h12v11zM110 146v-11h12l10 11z" />
      <Ink d="M60 166v-14c0-4 3-6 8-6h12l12-14h34l12 14h12c4 0 7 3 7 7v13zM84 146l9-11h12v11zM110 146v-11h12l10 11z" width={1.6} />
      {[76, 140].map((x) => (
        <g key={x}>
          <Wash color="grey" d={`M${x - 9} 166a9 9 0 1 0 18 0a9 9 0 1 0-18 0z`} shift={0} />
          <Ink d={`M${x - 9} 166a9 9 0 1 0 18 0a9 9 0 1 0-18 0`} width={1.6} />
        </g>
      ))}
      <Ink d="M20 144h28M12 154h36M26 134h22" width={1.3} strokeOpacity={0.5} />
      {/* The camera on its pole, its flash going off. */}
      <Ink d="M234 158V82" width={4} />
      <Wash color="lemon" d="M208 50h50v34h-50z" />
      <Wash color="ink" opacity={0.25} pool={false} shift={0} d="M208 50h50v4h-50zM208 64h50v4h-50z" />
      <Ink d="M208 50h50v34h-50z" width={1.7} />
      <Wash color="ink" opacity={0.7} d="M198 62h10v14h-10z" shift={0} />
      <Ink d="M198 62h10v14h-10z" width={1.5} />
      <Wash color="white" opacity={0.95} d="M216 72a5 5 0 1 0 10 0a5 5 0 1 0-10 0z" shift={0} />
      <Ink d="M190 58l-12-8M188 70h-14M190 82l-12 8" width={1.6} stroke={PIGMENT.orange} />
      {label && (
        <>
          <Wash color="white" d="M212 92h44v18h-44z" />
          <Ink d="M212 92h44v18h-44z" width={1.3} />
          <Note text={label} x={234} y={101} room={38} size={15} halo={false} />
        </>
      )}
    </>
  );
}

/* ---------- Growth, the chalkboard and the village ---------- */

const COLONIES = [[100, 146, 5], [122, 138, 3], [150, 150, 7], [176, 140, 4], [196, 152, 5], [132, 160, 4], [168, 162, 3], [90, 156, 3], [210, 144, 3], [146, 136, 2.5], [186, 160, 2.5], [112, 152, 2]] as const;

function PetriDish({ label }: { label?: string }) {
  return (
    <>
      <Shadow rx={120} />
      <Ink d="M10 190.4c80-1 180 1 280-.2" width={1.1} strokeOpacity={0.5} />
      {/* The lid leaning at the back, glassy. */}
      <Wash color="sky" opacity={0.3} d="M168 128c-6-30 32-58 70-52s50 40 30 60z" />
      <Ink d="M168 128c-6-30 32-58 70-52s50 40 30 60" width={1.5} strokeOpacity={0.7} />
      <Shine d="M206 86c14-4 28 0 38 8" opacity={0.6} />
      {/* The dish: a glass rim, a bed of jelly and the colonies growing on it. */}
      <Wash color="sky" opacity={0.3} d="M58 150c0-16 40-28 92-28s92 12 92 28v12c0 16-40 26-92 26s-92-10-92-26z" />
      <Wash color="lemon" opacity={0.75} d="M64 152c0-14 38-24 86-24s86 10 86 24-38 24-86 24-86-10-86-24z" />
      {COLONIES.map(([x, y, r]) => (
        <g key={`${x}-${y}`}>
          <ellipse cx={x} cy={y} rx={r * 1.5} ry={r} fill={PIGMENT.white} fillOpacity={0.95} />
          <ellipse cx={x} cy={y} rx={r * 1.5} ry={r} fill="none" stroke={PIGMENT.ochre} strokeWidth={1} />
        </g>
      ))}
      <ellipse cx={128} cy={146} rx={8} ry={5} fill={PIGMENT.rose} fillOpacity={0.8} />
      <Ink d="M58 150c0-16 40-28 92-28s92 12 92 28-40 26-92 26-92-10-92-26zM58 150v12c0 16 40 26 92 26s92-10 92-26v-12" width={1.6} />
      <Shine d="M74 146c10-8 30-14 50-16" opacity={0.6} />
      {label && (
        <>
          <Wash color="white" d="M118 166h64v16h-64z" shift={0} />
          <Ink d="M118 166h64v16h-64z" width={1.1} />
          <Note text={label} x={150} y={174} room={58} size={14} halo={false} />
        </>
      )}
    </>
  );
}

const CHALKBOARD = "color-mix(in oklab, var(--wb-green) 38%, #1d2620)";

function ChalkboardGraph({ label }: { label?: string }) {
  return (
    <>
      <Shadow rx={104} />
      {/* The easel's legs behind and in front of the board. */}
      <Ink d="M150 18L150 182" width={3} strokeOpacity={0.5} />
      <Tube d="M110 18L66 190M190 18l44 172" color="brown" width={4} />
      {/* The board in its wooden frame. */}
      <rect x={44} y={28} width={212} height={124} rx={3} fill={PIGMENT.ochre} />
      <rect x={52} y={36} width={196} height={108} fill={CHALKBOARD} />
      <Ink d="M44 28h212v124H44zM52 36h196v108H52z" width={1.5} />
      <Wash color="brown" d="M40 152h220v8H40z" />
      <Ink d="M40 152h220v8H40z" width={1.4} />
      <Wash color="white" d="M200 148h18v5h-18z" shift={0} />
      <Wash color="stone" d="M70 145h26v8H70z" shift={0} />
      {/* The chalk drawing: axes, a curve rising and levelling, a tangent touching it. */}
      <g stroke={PIGMENT.white} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.92}>
        <path d="M70 130H234M228 126l7 4-7 4M74 134V46M70 52l4-7 4 7" strokeWidth={1.8} />
        <path d="M76 126C110 124 130 108 150 84S200 56 226 54" strokeWidth={2.4} />
        <path d="M118 120L182 64" strokeWidth={1.4} strokeDasharray="5 4" />
        <path d="M150 84m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0" strokeWidth={1.6} />
        <path d="M150 84V130" strokeWidth={1} strokeDasharray="2 4" />
      </g>
      <Wash color="white" opacity={0.08} pool={false} shift={0} d="M60 120c40-20 100-30 170-60v20c-60 20-120 40-170 50z" />
      <Note text={label} x={196} y={104} room={86} color="chalk" halo={false} />
    </>
  );
}

function FencePlot({ label }: { label?: string }) {
  const posts = (x1: number, y1: number, x2: number, y2: number, n: number, h1: number, h2: number) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n;
      return [r1(x1 + (x2 - x1) * t), r1(y1 + (y2 - y1) * t), r1(h1 + (h2 - h1) * t)] as const;
    });
  const run = (points: readonly (readonly [number, number, number])[]) => {
    const upright = points.map(([x, y, h]) => `M${x} ${y}v-${h}`).join("");
    const rail = (k: number) => points.map(([x, y, h], i) => `${i ? "L" : "M"}${x} ${r1(y - h * k)}`).join("");
    return upright + rail(0.85) + rail(0.45);
  };
  const left = posts(54, 70, 30, 170, 4, 12, 22);
  const right = posts(246, 70, 270, 170, 4, 12, 22);
  const front = posts(30, 170, 270, 170, 6, 22, 22);
  return (
    <>
      {/* The river along the far side, so only three sides need fencing. */}
      <Wash color="blue" opacity={0.75} d="M24 70c40-4 80 4 126 0s90-4 126 0l-10-24c-40 4-76-4-116 0s-80-4-116 0z" />
      <Ink d="M24 70c40-4 80 4 126 0s90-4 126 0M34 46c40 4 76-4 116 0s80-4 116 0" width={1.4} />
      <Ink d="M70 58c6-3 12 3 18 0M150 54c6-3 12 3 18 0M210 60c6-3 12 3 18 0" width={1.1} strokeOpacity={0.5} stroke={PIGMENT.white} />
      <Ink d="M20 70l-2-12M24 70l2-14M280 70l-2-12M284 70l3-12" width={1.2} stroke={PIGMENT.green} />
      {/* The field and its fence of posts and two rails. */}
      <Wash color="sap" d="M30 170H270L246 70H54z" />
      <Wash color="green" opacity={0.3} pool={false} shift={0} d="M46 150h210l-6-24H54zM60 106h182l-4-18H64z" />
      <Ink d="M30 170H270L246 70H54z" width={1.4} strokeOpacity={0.6} />
      <Tufts at={[[90, 130], [160, 110], [200, 150], [120, 156], [220, 100]]} />
      <Ink d={run(left) + run(right)} width={1.6} />
      <Ink d={run(front)} width={1.8} />
      <Note text={label} x={150} y={182} room={110} />
    </>
  );
}

function PopulationSign({ label }: { label?: string }) {
  return (
    <>
      {/* The village behind: a green rise, a few roofs, a steeple. */}
      <Wash color="sap" opacity={0.7} d="M4 150c40-30 100-40 150-30s100 0 142-14v84H4z" />
      {[[30, 136], [52, 130], [234, 118], [258, 114]].map(([x, y]) => (
        <g key={x}>
          <Wash color="white" d={`M${x} ${y}h16v12h-16z`} />
          <Wash color="red" d={`M${x - 2} ${y}l10-8 10 8z`} />
          <Ink d={`M${x} ${y}h16v12h-16zM${x - 2} ${y}l10-8 10 8`} width={1.1} />
        </g>
      ))}
      <Wash color="stone" d="M276 112V86l6-14 6 14v26z" />
      <Ink d="M276 112V86l6-14 6 14v26M282 72v-8M279 67h6" width={1.2} />
      <Shadow rx={80} />
      {/* The two posts and the two boards: the welcome and the head count. */}
      <Wash color="grey" d="M94 190V52h8v138zM198 190V52h8v138z" />
      <Ink d="M94 190V52h8v138M198 190V52h8v138" width={1.4} />
      <Wash color="white" opacity={1} d="M78 42h144v54H78z" />
      <Ink d="M78 42h144v54H78zM84 48h132v42H84z" width={1.6} />
      <Wash color="sap" opacity={0.85} d="M100 78l12-12 12 12zM104 78v8h16v-8" shift={0} />
      <Ink d="M100 78l12-12 12 12M104 78v8h16v-8" width={1.2} />
      <Note text="Welcome" x={166} y={70} size={22} room={84} halo={false} />
      <Wash color="white" opacity={1} d="M104 106h92v30h-92z" />
      <Ink d="M104 106h92v30h-92z" width={1.6} />
      <Note text="pop." x={110} y={121} anchor="start" size={15} halo={false} />
      <Note text={label} x={186} y={121} anchor="end" size={19} room={46} halo={false} />
      <Tufts at={[[90, 190], [110, 190], [194, 190], [212, 190]]} />
    </>
  );
}

export const PROPS_C: PropArtMap = {
  "quay-wall": QuayWall,
  "welded-plate": WeldedPlate,
  "metal-bar": MetalBar,
  "heat-sink": HeatSink,
  teacup: Teacup,
  radiator: Radiator,
  kettle: Kettle,
  "pipe-section": PipeSection,
  "garden-hose": GardenHose,
  "draining-tank": DrainingTank,
  "cone-tank": ConeTank,
  "battery-circuit": BatteryCircuit,
  "guitar-string": GuitarString,
  loudspeaker: Loudspeaker,
  "spring-mass": SpringMass,
  pendulum: Pendulum,
  rocket: Rocket,
  "launched-ball": LaunchedBall,
  "crane-load": CraneLoad,
  "sled-slope": SledSlope,
  "speed-camera": SpeedCamera,
  "petri-dish": PetriDish,
  "chalkboard-graph": ChalkboardGraph,
  "fence-plot": FencePlot,
  "population-sign": PopulationSign,
};
