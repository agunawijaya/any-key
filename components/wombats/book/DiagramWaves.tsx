import type { Diagram as DiagramData } from "@/lib/wombats/types";
import { Dot, Ink, PIGMENT, Shine, Wash } from "../art/ink";
import { Arrow, DIAGRAM_H, DimensionLine, Label, labelSpan, lineColour, nearestRoomy, r1, type Ctx, type Pt } from "./DiagramKit";

/*
 * Waves and tracks: the diagrams for High School's waves and energy. A wave is
 * drawn on whatever carries it (a string between two pegs, a rope shaken by a
 * hand, the sea, the air in front of a speaker, the air round a radio mast)
 * with one wavelength and the amplitude measured on it; a string can stand in
 * loops, and a pulse can go out to a cliff, a wall or the seabed and echo back. A track is drawn through its own heights, so a
 * steeper drop in the story is a steeper drop on the page.
 */

type WaveData = Extract<DiagramData, { kind: "wave" }>;
type TrackData = Extract<DiagramData, { kind: "track" }>;

/** The y of a point every few pixels along x, joined into a path. */
function sampled(f: (x: number) => number, x1: number, x2: number, step = 3) {
  const n = Math.max(1, Math.round(Math.abs(x2 - x1) / step));
  return Array.from({ length: n + 1 }, (_, i) => {
    const x = x1 + ((x2 - x1) * i) / n;
    return `${i ? "L" : "M"}${r1(x)} ${r1(f(x))}`;
  }).join("");
}

/* ---------- Waves ---------- */

const WAVE = { rest: 118, amp: 38 };

export function Wave({ d, ctx }: { d: WaveData; ctx: Ctx }) {
  if (d.echo) return <EchoScene d={d} echo={d.echo} ctx={ctx} />;
  const cycles = Math.max(0.5, Math.min(d.cycles, 6));
  // Room on the right for the amplitude's measure and its label, when there is one.
  const x0 = d.medium === "sound" ? 104 : 74;
  const x1 = d.amplitude ? 386 : 456;
  const length = (x1 - x0) / cycles;
  const { rest, amp } = WAVE;
  const y = (x: number) => rest - amp * Math.sin((2 * Math.PI * (x - x0)) / length);
  const crest = (n: number) => x0 + length * (n + 0.25);
  // A standing wave has a loop every half wavelength; its widest point is the last loop's middle.
  const standing = !!d.standing;
  const loops = Math.max(1, Math.round(cycles * 2));
  const peakX = standing ? x1 - (x1 - x0) / loops / 2 : crest(Math.floor(cycles - 0.25));
  // One wavelength: crest to crest where two crests fit, node to node (two loops) on a standing wave, or else
  // from the start a wavelength on, as far as the page allows.
  const [wa, wb] = standing ? [x0, Math.min(x1, x0 + (2 * (x1 - x0)) / loops)] : cycles >= 1.25 ? [crest(0), crest(1)] : [x0, Math.min(x1, x0 + length)];
  const top = (x: number) => (standing ? rest : y(x));
  const dimY = rest - amp - 22;
  return (
    <>
      {d.medium === "water" && <Water x0={x0} x1={x1} y={y} />}
      {d.medium === "sound" && <Sound x0={x0} x1={x1} length={length} fork={d.source === "fork"} />}
      {standing && <StandingString x0={x0} x1={x1} loops={loops} />}
      {!standing && (d.medium === "string" || d.medium === "rope") && <StringOrRope rope={d.medium === "rope"} x0={x0} x1={x1} y={y} />}
      {!standing && d.medium === "radio" && (
        <>
          <RadioMast x={x0 - 30} y={rest} />
          <path d={sampled(y, x0, x1)} fill="none" stroke={lineColour("violet")} strokeWidth={2.4} strokeLinecap="round" />
        </>
      )}

      {/* The rest line the wave swings about. */}
      <Ink d={`M${x0 - 8} ${rest}H${x1 + 8}`} width={1.1} strokeDasharray="4 5" strokeOpacity={0.5} />
      {d.medium === "sound" && d.amplitude && <Ink d={sampled(y, x0, x1)} width={1.4} strokeDasharray="6 5" strokeOpacity={0.7} />}

      {d.wavelength && (
        <>
          <Ink d={`M${r1(wa)} ${r1(top(wa) - 6)}V${dimY - 6}M${r1(wb)} ${r1(top(wb) - 6)}V${dimY - 6}`} width={1} strokeDasharray="3 4" strokeOpacity={0.55} />
          <DimensionLine from={[wa, dimY]} to={[wb, dimY]} />
          <Label x={r1((wa + wb) / 2)} y={dimY - 9} text={d.wavelength.label} ctx={ctx} refId={d.wavelength.ref} size={18} halo />
        </>
      )}
      {d.amplitude && (
        <>
          <Ink d={`M${r1(peakX)} ${rest - amp}H${x1 + 24}`} width={1} strokeDasharray="3 4" strokeOpacity={0.55} />
          <DimensionLine from={[x1 + 20, rest]} to={[x1 + 20, rest - amp]} />
          <Label x={x1 + 32} y={rest - amp / 2 + 6} text={d.amplitude.label} ctx={ctx} refId={d.amplitude.ref} anchor="start" size={18} halo />
        </>
      )}
      {d.speed && (
        <>
          <Arrow from={[300, 214]} to={[380, 214]} color="red" width={2.2} />
          <Label x={390} y={220} text={d.speed.label} ctx={ctx} refId={d.speed.ref} anchor="start" size={18} halo />
        </>
      )}
      {d.frequency && <Label x={x0} y={220} text={d.frequency.label} ctx={ctx} refId={d.frequency.ref} anchor="start" size={18} halo />}
    </>
  );
}

/** A radio mast at the left: a narrow lattice, the aerial on top, the signal spreading from it. */
function RadioMast({ x, y }: { x: number; y: number }) {
  const top = y - 64;
  return (
    <>
      <Ink d={`M${x - 12} ${y + 60}L${x} ${top}L${x + 12} ${y + 60}M${x - 9} ${y + 40}L${x + 7} ${y + 10}M${x + 9} ${y + 40}L${x - 7} ${y + 10}M${x - 5} ${y - 4}L${x + 3} ${y - 34}M${x + 5} ${y - 4}L${x - 3} ${y - 34}M${x - 16} ${y + 60}h32`} width={1.5} />
      <Dot x={x} y={top - 3} r={3.2} color="red" />
      <Ink d={`M${x + 10} ${top - 12}a14 14 0 0 1 0 18M${x + 16} ${top - 18}a22 22 0 0 1 0 30`} width={1.5} strokeOpacity={0.7} />
    </>
  );
}

/** A string fixed at both ends, vibrating in loops: the envelope as two mirrored curves, nodes and antinodes marked. */
function StandingString({ x0, x1, loops }: { x0: number; x1: number; loops: number }) {
  const { rest, amp } = WAVE;
  const loop = (x1 - x0) / loops;
  const upper = sampled((x) => rest - amp * Math.sin((Math.PI * (x - x0)) / loop), x0, x1);
  const lower = sampled((x) => rest + amp * Math.sin((Math.PI * (x - x0)) / loop), x0, x1);
  const nodes = Array.from({ length: Math.round(loops) + 1 }, (_, i) => r1(x0 + i * loop));
  return (
    <>
      <Wash color="rose" opacity={0.28} pool={false} shift={0} d={`${upper}${sampled((x) => rest + amp * Math.sin((Math.PI * (x - x0)) / loop), x1, x0).replace("M", "L")}z`} />
      <path d={upper} fill="none" stroke={lineColour("red")} strokeWidth={2.4} strokeLinecap="round" />
      <path d={lower} fill="none" stroke={lineColour("red")} strokeWidth={1.6} strokeDasharray="6 5" strokeLinecap="round" strokeOpacity={0.75} />
      {[x0, x1].map((x, i) => (
        <g key={x}>
          <Wash color="brown" d={`M${x + (i ? 0 : -14)} ${rest - 54}h14v108h-14z`} />
          <Ink d={`M${x + (i ? 0 : -14)} ${rest - 54}h14v108h-14z`} width={1.6} />
        </g>
      ))}
      {nodes.map((x) => (
        <Dot key={x} x={x} y={rest} r={3.6} />
      ))}
    </>
  );
}

/* ---------- Echoes ---------- */

type Echo = NonNullable<WaveData["echo"]>;

/** Someone calling out, standing on the ground at (x, y). */
function Caller({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(1.6)`}>
      <Wash color="teal" d="M-8 -14l2-22h12l2 22z" shift={0.5} />
      <Ink d="M-8 -14l2-22h12l2 22zM-4 -14v14M4 -14v14M6 -32l10 -6M-6 -32l-6 10" width={1.5} />
      <Wash color="skin3" d="M-7 -45a7 7 0 1 0 14 0a7 7 0 1 0-14 0z" shift={0} />
      <Ink d="M-7 -45a7 7 0 1 0 14 0a7 7 0 1 0-14 0zM5 -43l3 1" width={1.4} />
    </g>
  );
}

/** A pulse out to a surface and back (or, from a storm, one way to the listener), with the distance and the time. */
function EchoScene({ d, echo, ctx }: { d: WaveData; echo: Echo; ctx: Ctx }) {
  if (echo.surface === "seabed") return <SeabedEcho d={d} echo={echo} ctx={ctx} />;
  const storm = echo.surface === "storm";
  const ground = 200;
  const near = storm ? 130 : 96;
  const speed = echo.speed ?? d.speed;
  const far = storm ? 446 : 430;
  return (
    <>
      <Ink d={`M20 ${ground}H500`} width={1.6} />
      <Ink d={Array.from({ length: 30 }, (_, i) => `M${24 + i * 16} ${ground + 2}l-8 9`).join("")} width={1} strokeOpacity={0.35} />
      {echo.surface === "cliff" && (
        <>
          <Wash color="stone" d={`M${far} ${ground}L${far + 6} 150L${far - 4} 110L${far + 8} 70L${far + 2} 34H506V${ground}z`} />
          <Wash color="sap" opacity={0.8} d={`M${far} 34h76v8h-76z`} pool={false} shift={0} />
          <Ink d={`M${far} ${ground}L${far + 6} 150L${far - 4} 110L${far + 8} 70L${far + 2} 34H506M${far + 20} 90l14 8M${far + 14} 140l18-4M${far + 30} 60l10 10`} width={1.6} />
        </>
      )}
      {echo.surface === "wall" && (
        <>
          <Wash color="sienna" opacity={0.6} d={`M${far} 40h34v${ground - 40}h-34z`} />
          <Ink d={`M${far} 40h34v${ground - 40}h-34z${Array.from({ length: 11 }, (_, i) => `M${far} ${54 + i * 14}h34M${far + (i % 2 ? 11 : 22)} ${40 + i * 14}v14`).join("")}`} width={1.2} />
        </>
      )}
      {storm ? (
        <>
          {/* A hill with a mast on top, struck by the bolt from the cloud: the sound starts at the mast. */}
          <Wash color="sap" opacity={0.6} d={`M20 ${ground}C50 168 76 156 100 156S160 172 196 ${ground}z`} />
          <Ink d={`M20 ${ground}C50 168 76 156 100 156S160 172 196 ${ground}`} width={1.6} />
          <Ink d="M94 156L100 84L106 156M96 136h8M97 116h6M98 100h4" width={1.5} />
          <Dot x={100} y={82} r={3} color="red" />
          <Wash color="grey" opacity={0.85} d="M54 44c-14 0-18-18-4-22c0-16 22-22 32-10c8-14 34-12 38 4c16-2 22 20 8 28z" />
          <Ink d="M54 44c-14 0-18-18-4-22c0-16 22-22 32-10c8-14 34-12 38 4c16-2 22 20 8 28z" width={1.6} />
          <Wash color="lemon" opacity={0.95} d="M92 46l-8 16h8l-6 18 18-24h-8l6-10z" shift={0.4} />
          <Ink d="M92 46l-8 16h8l-6 18 18-24h-8l6-10z" width={1.3} />
          <Caller x={far + 22} y={ground} />
          <Arrow from={[112, 92]} to={[far, 160]} color="red" width={2.2} />
          <Ink d={spreadingArcs(far + 4, 160, 180)} width={1.4} strokeOpacity={0.6} />
        </>
      ) : (
        <>
          <Caller x={near - 30} y={ground} />
          <Ink d={spreadingArcs(near - 12, 126, 0)} width={1.5} strokeOpacity={0.7} />
          <Arrow from={[near + 4, 122]} to={[far - 10, 122]} color="red" width={2.2} />
          <Arrow from={[far - 10, 154]} to={[near + 4, 154]} color="blue" width={2.2} dashed />
          <Label x={r1((near + far) / 2)} y={114} text="out" ctx={ctx} size={15} />
          <Label x={r1((near + far) / 2)} y={176} text="back" ctx={ctx} size={15} />
        </>
      )}
      {echo.distance && (
        <>
          <DimensionLine from={[near - 30, ground + 18]} to={[far, ground + 18]} />
          <Label x={r1((near - 30 + far) / 2)} y={ground + 40} text={echo.distance.label} ctx={ctx} refId={echo.distance.ref} size={18} halo />
        </>
      )}
      {echo.time && <Label x={storm ? 300 : r1((near + far) / 2)} y={storm ? 100 : 76} text={echo.time.label} ctx={ctx} refId={echo.time.ref} size={19} halo />}
      {speed && <Label x={storm ? 310 : r1((near + far) / 2)} y={storm ? 184 : 46} text={speed.label} ctx={ctx} refId={speed.ref} size={17} halo />}
    </>
  );
}

/** Three short arcs of sound leaving (x, y), facing right (0) or left (180). */
const spreadingArcs = (x: number, y: number, facing: 0 | 180) =>
  [8, 14, 20].map((r) => (facing === 0 ? `M${x + r * 0.6} ${y - r * 0.8}a${r} ${r} 0 0 1 0 ${r * 1.6}` : `M${x - r * 0.6} ${y - r * 0.8}a${r} ${r} 0 0 0 0 ${r * 1.6}`)).join("");

/** A ship sounding the depth: the pulse goes down through the water to the seabed and back up. */
function SeabedEcho({ d, echo, ctx }: { d: WaveData; echo: Echo; ctx: Ctx }) {
  const surface = 62;
  const bed = 206;
  const x = 220;
  return (
    <>
      <Wash color="blue" opacity={0.42} d={`M40 ${surface}H480V${bed}H40z`} pool={false} shift={0} />
      <Wash color="sienna" opacity={0.65} d={`M40 ${bed}c40-8 80 6 120 0s80-8 120 0 80 6 120 0 60-4 80 0V240H40z`} />
      <Ink d={`M40 ${surface}H480M40 ${bed}c40-8 80 6 120 0s80-8 120 0 80 6 120 0 60-4 80 0`} width={1.6} />
      <Ink d="M80 228c4-3 8 3 12 0M300 230c4-3 8 3 12 0M420 226c4-3 8 3 12 0" width={1.1} strokeOpacity={0.5} />
      {/* The ship. */}
      <Wash color="red" d={`M${x - 46} ${surface - 14}h92l-12 20h-68z`} />
      <Ink d={`M${x - 46} ${surface - 14}h92l-12 20h-68z`} width={1.6} />
      <Wash color="white" opacity={0.95} d={`M${x - 20} ${surface - 14}v-18h34v18z`} />
      <Ink d={`M${x - 20} ${surface - 14}v-18h34v18M${x - 14} ${surface - 26}h6M${x} ${surface - 26}h6`} width={1.4} />
      <Arrow from={[x - 14, surface + 12]} to={[x - 14, bed - 8]} color="red" width={2.2} />
      <Arrow from={[x + 14, bed - 8]} to={[x + 14, surface + 12]} color="blue" width={2.2} dashed />
      {echo.distance && (
        <>
          <DimensionLine from={[120, surface]} to={[120, bed - 2]} />
          <Label x={110} y={r1((surface + bed) / 2 + 6)} text={echo.distance.label} ctx={ctx} refId={echo.distance.ref} anchor="end" size={18} halo />
        </>
      )}
      {echo.time && <Label x={x + 34} y={r1((surface + bed) / 2 + 6)} text={echo.time.label} ctx={ctx} refId={echo.time.ref} anchor="start" size={19} halo />}
      {(echo.speed ?? d.speed) && <Label x={x + 34} y={r1((surface + bed) / 2 + 34)} text={(echo.speed ?? d.speed)?.label ?? ""} ctx={ctx} refId={(echo.speed ?? d.speed)?.ref} anchor="start" size={17} halo />}
    </>
  );
}

/** A string between two pegs, or a rope shaken by a hand at the left and tied to a post at the right. */
function StringOrRope({ rope, x0, x1, y }: { rope: boolean; x0: number; x1: number; y: (x: number) => number }) {
  const line = sampled(y, x0, x1);
  const { rest } = WAVE;
  return (
    <>
      {rope ? (
        <>
          <path d={line} fill="none" stroke={PIGMENT.ink} strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" />
          <path d={line} fill="none" stroke={PIGMENT.ochre} strokeWidth={4.6} strokeLinecap="round" strokeLinejoin="round" />
          <path d={line} fill="none" stroke={PIGMENT.ink} strokeOpacity={0.35} strokeWidth={4.6} strokeDasharray="2 5" />
          <Hand x={x0} y={y(x0)} />
          <Wash color="brown" d={`M${x1 + 2} ${rest - 70}h12v138h-12z`} />
          <Ink d={`M${x1 + 2} ${rest - 70}h12v138h-12zM${x1 - 6} ${rest + 68}h28`} width={1.6} />
          <Ink d={`M${x1 - 2} ${r1(y(x1) - 5)}c6 0 10 2 16 2M${x1 - 2} ${r1(y(x1) + 5)}c6 0 10-2 16-2`} width={1.4} />
        </>
      ) : (
        <>
          <path d={line} fill="none" stroke={lineColour("red")} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
          {[x0, x1].map((x, i) => (
            <g key={x}>
              <Wash color="brown" d={`M${x + (i ? 0 : -14)} ${rest - 54}h14v108h-14z`} />
              <Ink d={`M${x + (i ? 0 : -14)} ${rest - 54}h14v108h-14z`} width={1.6} />
              <Dot x={x} y={rest} r={3.4} />
            </g>
          ))}
        </>
      )}
    </>
  );
}

/** A fist round the rope's end, the arm going off the page to the left. */
function Hand({ x, y }: { x: number; y: number }) {
  const hx = r1(x - 14);
  const hy = r1(y);
  return (
    <g transform={`translate(${hx} ${hy})`}>
      <Wash color="sky" d="M-60 -9h44v18h-44z" />
      <Ink d="M-60 -9h44M-60 9h44" width={1.5} />
      <Wash color="skin3" d="M-18 -11q12-4 24 0q6 2 6 7v10q0 6-6 7q-12 3-24-1z" shift={0.6} />
      <Ink d="M-18 -11q12-4 24 0q6 2 6 7v10q0 6-6 7q-12 3-24-1zM-6 -11v4M2 -11v4M6 -4h6M6 3h6" width={1.4} />
    </g>
  );
}

/** A slice of the sea: the wave as its surface, deep water below, and a buoy riding the last trough. */
function Water({ x0, x1, y }: { x0: number; x1: number; y: (x: number) => number }) {
  const surface = sampled(y, x0, x1);
  const { rest, amp } = WAVE;
  const floor = rest + amp + 42;
  const span = x1 - x0;
  const troughX = x0 + span * 0.72;
  const bx = r1(troughX);
  const by = r1(y(troughX));
  return (
    <>
      <Wash color="blue" opacity={0.5} d={`${surface}L${x1} ${floor}H${x0}z`} />
      <Wash color="sky" opacity={0.5} pool={false} shift={0} d={`${surface}${sampled((x) => y(x) + 10, x1, x0).replace("M", "L")}z`} />
      <Ink d={surface} width={2.2} />
      <Ink d={`M${x0} ${r1(y(x0))}V${floor}M${x1} ${r1(y(x1))}V${floor}`} width={1} strokeOpacity={0.35} />
      <Ink d={`M${x0 + 20} ${floor - 14}c6-3 12 3 18 0M${x0 + span * 0.4} ${floor - 22}c6-3 12 3 18 0M${x1 - 50} ${floor - 10}c6-3 12 3 18 0`} width={1.1} strokeOpacity={0.4} />
      <g transform={`translate(${bx} ${by}) scale(1.3)`}>
        <Wash color="red" d="M-9 2h18l-2-16h-14z" />
        <Ink d="M-9 2h18l-2-16h-14zM0 -14v-12M-4 -26h8" width={1.5} />
        <Dot x={0} y={-28} r={2.6} color="lemon" />
      </g>
    </>
  );
}

/** Sound in the air: a speaker at the left, the air bunched into compressions and spread into rarefactions. */
function Sound({ x0, x1, length, fork }: { x0: number; x1: number; length: number; fork: boolean }) {
  const { rest } = WAVE;
  const perWave = 14;
  const count = Math.round(((x1 - x0) / length) * perWave);
  // Each layer of air is pushed along from its even place, so the layers crowd together a quarter of a wave in
  // (where the pressure curve has its crests) and spread apart three quarters in.
  const k = (2 * Math.PI) / length;
  const layers = Array.from({ length: count + 1 }, (_, i) => {
    const home = x0 + ((x1 - x0) * i) / count;
    return r1(home + (0.75 / k) * Math.cos(k * (home - x0)));
  });
  const centres = Array.from({ length: Math.ceil((x1 - x0) / length) }, (_, n) => x0 + length * (n + 0.25)).filter((x) => x < x1);
  return (
    <>
      {centres.map((x) => (
        <Wash key={x} color="lemon" opacity={0.45} pool={false} shift={0} d={`M${r1(x - length * 0.18)} ${rest - 52}h${r1(length * 0.36)}v104h${r1(-length * 0.36)}z`} />
      ))}
      <Ink d={layers.map((x) => `M${x} ${rest - 48}V${rest + 48}`).join("")} width={1.3} strokeOpacity={0.8} />
      {fork ? (
        <>
          {/* A tuning fork, struck and ringing: two prongs, a stem, a little wooden block. */}
          <path d={`M46 ${rest - 50}V${rest + 6}a10 10 0 0 0 20 0V${rest - 50}M56 ${rest + 16}V${rest + 46}`} fill="none" stroke={PIGMENT.ink} strokeWidth={8} strokeLinecap="round" />
          <path d={`M46 ${rest - 50}V${rest + 6}a10 10 0 0 0 20 0V${rest - 50}M56 ${rest + 16}V${rest + 46}`} fill="none" stroke={PIGMENT.grey} strokeWidth={5} strokeLinecap="round" />
          <Wash color="ochre" d={`M36 ${rest + 46}h40v12H36z`} />
          <Ink d={`M36 ${rest + 46}h40v12H36z`} width={1.5} />
          <Ink d={`M34 ${rest - 44}c-4 8-4 16 0 24M78 ${rest - 44}c4 8 4 16 0 24M28 ${rest - 38}c-3 6-3 12 0 16M84 ${rest - 38}c3 6 3 12 0 16`} width={1.3} strokeOpacity={0.7} />
          <Shine d={`M44 ${rest - 44}v30`} opacity={0.5} />
        </>
      ) : (
        <>
          {/* The speaker: a box with its cone facing the air. */}
          <Wash color="brown" d={`M26 ${rest - 44}h40v88H26z`} />
          <Ink d={`M26 ${rest - 44}h40v88H26z`} width={1.6} />
          <Wash color="grey" d={`M66 ${rest - 26}l16-12v76l-16-12z`} shift={0.6} />
          <Ink d={`M66 ${rest - 26}l16-12v76l-16-12zM60 ${rest}a8 8 0 1 0-.1 0`} width={1.5} />
          <Shine d={`M70 ${rest - 18}v12`} opacity={0.5} />
        </>
      )}
    </>
  );
}

/* ---------- Tracks ---------- */

const TRACK = { left: 64, right: 470, ground: 214, top: 46 };

type Piece = [Pt, Pt, Pt, Pt];

/**
 * A smooth track through the points that never overshoots them: level at
 * every peak, dip and flat stretch and at both ends, so a run that ends on the
 * ground stays on it and a body on a summit or a start sits level. Each piece
 * is one cubic curve.
 */
function smoothPieces(pts: Pt[]): Piece[] {
  const slopes = pts.slice(1).map((q, i) => (q[1] - pts[i][1]) / (q[0] - pts[i][0] || 1));
  const tangents = pts.map((_, i) => {
    if (i === 0 || i === pts.length - 1) return 0;
    const [a, b] = [slopes[i - 1], slopes[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return slopes.map((_, i): Piece => {
    const [p, q] = [pts[i], pts[i + 1]];
    const third = (q[0] - p[0]) / 3;
    return [p, [p[0] + third, p[1] + tangents[i] * third], [q[0] - third, q[1] - tangents[i + 1] * third], q];
  });
}

const piecesPath = (pieces: Piece[]) =>
  pieces.length ? `M${r1(pieces[0][0][0])} ${r1(pieces[0][0][1])}` + pieces.map(([, a, b, q]) => `C${r1(a[0])} ${r1(a[1])} ${r1(b[0])} ${r1(b[1])} ${r1(q[0])} ${r1(q[1])}`).join("") : "";

/** A point on a piece at u (0 to 1), and the slope there in degrees. */
function alongPiece([p, a, b, q]: Piece, u: number): { at: Pt; degrees: number } {
  const v = 1 - u;
  const at: Pt = [v * v * v * p[0] + 3 * v * v * u * a[0] + 3 * v * u * u * b[0] + u * u * u * q[0], v * v * v * p[1] + 3 * v * v * u * a[1] + 3 * v * u * u * b[1] + u * u * u * q[1]];
  const dx = 3 * v * v * (a[0] - p[0]) + 6 * v * u * (b[0] - a[0]) + 3 * u * u * (q[0] - b[0]);
  const dy = 3 * v * v * (a[1] - p[1]) + 6 * v * u * (b[1] - a[1]) + 3 * u * u * (q[1] - b[1]);
  return { at, degrees: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/**
 * Where the body sits at point i: on the point itself, tipped to the track.
 * The track is level at both ends, so a body there sits level, moved half its
 * length inwards so it never hangs off the end.
 */
function bodyPlace(pieces: Piece[], i: number): { at: Pt; degrees: number } {
  if (!pieces.length) return { at: [TRACK.left, TRACK.ground], degrees: 0 };
  if (i === 0) return { at: [pieces[0][0][0] + 12, pieces[0][0][1]], degrees: 0 };
  if (i >= pieces.length) return { at: [pieces[pieces.length - 1][3][0] - 12, pieces[pieces.length - 1][3][1]], degrees: 0 };
  return alongPiece(pieces[i], 0);
}

export function Track({ d, ctx }: { d: TrackData; ctx: Ctx }) {
  const xs = d.points.map((p) => p.x);
  const minX = Math.min(...xs);
  const spanX = Math.max(...xs) - minX || 1;
  const maxH = Math.max(...d.points.map((p) => p.height), 1e-9);
  const pts: Pt[] = d.points.map((p) => [
    TRACK.left + ((p.x - minX) / spanX) * (TRACK.right - TRACK.left),
    TRACK.ground - (Math.max(p.height, 0) / maxH) * (TRACK.ground - TRACK.top),
  ]);
  const pieces = smoothPieces(pts);
  const line = piecesPath(pieces);
  const body = bodyPlace(pieces, Math.max(0, Math.min(pts.length - 1, d.at)));
  // The curve as short straight pieces, for keeping labels off it.
  const curvePts = pieces.flatMap((piece, i) => Array.from({ length: i ? 8 : 9 }, (_, k) => alongPiece(piece, (k + (i ? 1 : 0)) / 8).at));
  const segments: [Pt, Pt][] = curvePts.slice(1).map((q, i) => [curvePts[i], q]);
  const dims: [Pt, Pt][] = d.points.flatMap((p, i) => (p.label && TRACK.ground - pts[i][1] > 8 ? [[[pts[i][0], TRACK.ground], pts[i]] as [Pt, Pt]] : []));
  const asked = d.asked && d.asked.at >= 0 && d.asked.at < pts.length ? d.asked : undefined;
  const askedSpot = asked ? spotFor(pts[asked.at], ctx.found[asked.ref ?? ""] ?? asked.label, 18, [...segments, ...dims], 24) : null;
  const askedBox: [Pt, Pt][] = askedSpot && asked ? [spanEnds(askedSpot, ctx.found[asked.ref ?? ""] ?? asked.label, 18), ...ringBox(pts[asked.at])] : [];
  return (
    <>
      {/* The ground under the track, washed, with a hatched edge. */}
      <Wash color="sap" opacity={0.32} d={`${line}L${r1(pts[pts.length - 1][0])} ${TRACK.ground}H${r1(pts[0][0])}z`} pool={false} shift={0} />
      <Ink d={`M${TRACK.left - 30} ${TRACK.ground}H${TRACK.right + 30}`} width={1.8} />
      <Ink d={Array.from({ length: 30 }, (_, i) => `M${TRACK.left - 26 + i * 16} ${TRACK.ground + 2}l-8 9`).join("")} width={1} strokeOpacity={0.4} />

      {d.points.map((p, i) => {
        if (!p.label) return null;
        const [px, py] = pts[i];
        const tall = TRACK.ground - py > 8;
        const spot = tall
          ? nearestRoomy(
              [
                { x: px + 9, y: (py + TRACK.ground) / 2 + 6, anchor: "start" as const },
                { x: px - 9, y: (py + TRACK.ground) / 2 + 6, anchor: "end" as const },
                { x: px, y: py - 16, anchor: "middle" as const },
              ],
              ctx.found[p.ref ?? ""] ?? p.label,
              17,
              [...segments, ...dims.filter(([, top]) => top !== pts[i]), ...askedBox],
            )
          : { x: px, y: TRACK.ground + 26, anchor: "middle" as const };
        return (
          <g key={i}>
            {tall && <DimensionLine from={[px, TRACK.ground]} to={[px, py]} opacity={0.6} />}
            <Label x={r1(spot.x)} y={r1(spot.y)} text={p.label} ctx={ctx} refId={p.ref} anchor={spot.anchor} size={17} halo />
          </g>
        );
      })}

      <path d={line} fill="none" stroke={PIGMENT.ink} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
      {pts.map(([x, y], i) => (
        <circle key={i} cx={r1(x)} cy={r1(y)} r={3} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.4} />
      ))}

      <g transform={`translate(${r1(body.at[0])} ${r1(body.at[1] - 1.6)}) rotate(${r1(body.degrees)})`}>
        <Body kind={d.body} />
      </g>

      {asked && askedSpot && (
        <>
          <circle cx={r1(pts[asked.at][0])} cy={r1(pts[asked.at][1])} r={13} fill="none" stroke={lineColour("red")} strokeWidth={2} strokeDasharray="5 4" />
          <Label x={r1(askedSpot.x)} y={r1(askedSpot.y)} text={asked.label} ctx={ctx} refId={asked.ref} anchor={askedSpot.anchor} size={18} halo />
        </>
      )}
    </>
  );
}


/** The left and right ends of a label's lettering, as a line other labels keep off. */
function spanEnds(spot: { x: number; y: number; anchor: "start" | "middle" | "end" }, text: string, size: number): [Pt, Pt] {
  const [left, , right] = labelSpan(spot.x, spot.y, text, size, spot.anchor);
  return [left, right];
}

/** The square round the asked point's ring, as four sides. */
const ringBox = ([x, y]: Pt): [Pt, Pt][] => [
  [[x - 14, y - 14], [x + 14, y - 14]],
  [[x + 14, y - 14], [x + 14, y + 14]],
  [[x + 14, y + 14], [x - 14, y + 14]],
  [[x - 14, y + 14], [x - 14, y - 14]],
];

/** Of the places round a point a label could go, the nearest with room. */
function spotFor(p: Pt, text: string, size: number, lines: [Pt, Pt][], reach: number) {
  return nearestRoomy(
    [
      { x: p[0], y: p[1] - reach - 4, anchor: "middle" as const },
      { x: p[0] + reach * 0.8, y: p[1] - reach * 0.6, anchor: "start" as const },
      { x: p[0] - reach * 0.8, y: p[1] - reach * 0.6, anchor: "end" as const },
      { x: p[0] + 6, y: p[1] - reach * 2, anchor: "end" as const },
      { x: p[0] - 6, y: p[1] - reach * 2, anchor: "start" as const },
      { x: p[0] + 6, y: p[1] - reach * 2.8, anchor: "end" as const },
      { x: p[0] + 6, y: p[1] - reach * 3.8, anchor: "end" as const },
      { x: p[0] + 6, y: p[1] - reach * 4.8, anchor: "end" as const },
      { x: p[0], y: Math.min(p[1] + reach + 14, DIAGRAM_H - 6), anchor: "middle" as const },
    ],
    text,
    size,
    lines,
  );
}

/** The body riding the track, drawn standing on (0, 0) with the track running left to right under it. */
function Body({ kind }: { kind: TrackData["body"] }) {
  switch (kind) {
    case "cart":
      return (
        <>
          <Wash color="red" d="M-17 -6v-14q0-3 3-3h28l3 4v13z" />
          <Ink d="M-17 -6v-14q0-3 3-3h28l3 4v13zM-14 -16h28" width={1.6} />
          <Wash color="skin2" d="M-9 -29a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" shift={0} />
          <Ink d="M-9 -29a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0zM-2 -24l6-10" width={1.3} />
          <circle cx={-10} cy={-3} r={3.4} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.8} />
          <circle cx={10} cy={-3} r={3.4} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.8} />
        </>
      );
    case "skier":
      return (
        <>
          <Ink d="M-18 -2h34q4 0 6-4" width={2.4} stroke={lineColour("blue")} />
          <Ink d="M-6 -2l4-10l-6-8M-2 -12l8 -4M-8 -20l10-6" width={2.2} stroke={lineColour("violet")} />
          <Wash color="red" d="M-10 -21l4-9l9 2l-3 10z" shift={0.4} />
          <Wash color="skin3" d="M2 -36a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0z" shift={0} />
          <Ink d="M-10 -21l4-9l9 2l-3 10zM2 -36a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M0 -26l-14 22M6 -24l12 20" width={1.3} />
          <Ink d="M1 -39q5-6 10-1" width={2.6} stroke={lineColour("lemon")} />
        </>
      );
    case "ball":
      return (
        <>
          <Wash color="orange" d="M-11 -11a11 11 0 1 0 22 0a11 11 0 1 0-22 0z" />
          <Ink d="M-11 -11a11 11 0 1 0 22 0a11 11 0 1 0-22 0zM-11 -11c6 4 16 4 22 0M0 -22c-5 6-5 16 0 22" width={1.5} />
          <Shine d="M-6 -16c2-2 4-3 6-3" />
        </>
      );
    case "box":
      return (
        <>
          <Wash color="ochre" d="M-13 0v-24h26v24z" />
          <Ink d="M-13 0v-24h26v24zM-13 -24l26 24M13 -24l-26 24" width={1.5} />
        </>
      );
  }
}
