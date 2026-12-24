import type { Diagram as DiagramData } from "@/lib/wombats/types";
import { Dot, Ink, PIGMENT, Shine, Wash } from "../art/ink";
import { Arrow, DIAGRAM_W, DimensionLine, Label, Stop, clamp, r1, useSvgId, type Ctx, type Pt } from "./DiagramKit";

/*
 * Heat through solids and water through pipes. Temperature is painted, not
 * plotted: a wash that runs from the hot orange-red of the source to the cool
 * blue-grey far away, in the book's own pigments so it changes with the room.
 */

type HeatData = Extract<DiagramData, { kind: "heat" }>;
type PipeData = Extract<DiagramData, { kind: "pipe" }>;

/** The far, cool end of every heat wash: sky dulled with grey. */
const COOL = "color-mix(in oklab, var(--wb-sky) 55%, var(--wb-grey))";
const WARM = "color-mix(in oklab, var(--wb-rose) 45%, var(--wb-stone))";

/**
 * Gradient stops from the source outwards. `decay` above 1 pulls the change
 * in close to the source, as a fin's does. A cold source (a quench, dry ice)
 * runs the other way: icy blue at the source, warming to the far side.
 */
function HeatStops({ decay = 1, chilled = false }: { decay?: number; chilled?: boolean }) {
  const at = (t: number) => 1 - (1 - t) ** (1 / decay);
  if (chilled)
    return (
      <>
        <Stop at={0} color={PIGMENT.white} />
        <Stop at={at(0.05)} color={PIGMENT.sky} />
        <Stop at={at(0.2)} color={PIGMENT.blue} />
        <Stop at={at(0.5)} color={COOL} />
        <Stop at={1} color={PIGMENT.orange} />
      </>
    );
  return (
    <>
      <Stop at={0} color={PIGMENT.lemon} />
      <Stop at={at(0.05)} color={PIGMENT.orange} />
      <Stop at={at(0.2)} color={PIGMENT.red} />
      <Stop at={at(0.5)} color={WARM} />
      <Stop at={1} color={COOL} />
    </>
  );
}

/** The first number in a label ("−78 °C", "wall 90 °C"), or NaN when it has none ("?"). */
function firstNumber(text?: string) {
  const match = text?.replace(/−/g, "-").match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : Number.NaN;
}

/** Whether the "hot" side is really the colder one: a body cooled at its surface rather than heated. */
const isChilled = (d: HeatData) => firstNumber(d.hot.label) < firstNumber(d.cold?.label);

export function Heat({ d, ctx }: { d: HeatData; ctx: Ctx }) {
  switch (d.shape) {
    case "plate":
      return <Plate d={d} ctx={ctx} />;
    case "bar":
      return <Bar d={d} ctx={ctx} />;
    case "fin":
      return <Fin d={d} ctx={ctx} />;
    case "wall":
      return d.layers?.length ? <LayeredWall d={d} layers={d.layers} ctx={ctx} /> : <Wall d={d} ctx={ctx} />;
  }
}

/** A ring and a dot: the place where the temperature is asked. */
function PointMark({ at }: { at: Pt }) {
  return (
    <>
      <circle cx={r1(at[0])} cy={r1(at[1])} r={7} fill="none" stroke={PIGMENT.paper} strokeWidth={4} />
      <circle cx={r1(at[0])} cy={r1(at[1])} r={7} fill="none" stroke={PIGMENT.ink} strokeWidth={1.6} />
      <Dot x={r1(at[0])} y={r1(at[1])} r={2.6} />
    </>
  );
}

/** A wavy line rising off a warm surface: heat leaving into the air. */
const shimmer = (x: number, y: number, height: number) => `M${x} ${y}c-5 ${-height * 0.17} 5 ${-height * 0.33} 0 ${-height * 0.5}s5 ${-height * 0.33} 0 ${-height * 0.5}`;

/** The heat flowing in from the hot end: a fat red arrow laid along the solid, its label beside it. */
function FlowIn({ from, to, label, anchor = "middle", ctx, flow }: { from: Pt; to: Pt; label: Pt; anchor?: "start" | "middle" | "end"; ctx: Ctx; flow: NonNullable<HeatData["flow"]> }) {
  return (
    <>
      <Arrow from={from} to={to} color="red" width={3.4} head={12} />
      <Label x={label[0]} y={label[1]} text={flow.label} ctx={ctx} refId={flow.ref} anchor={anchor} size={18} halo />
    </>
  );
}

/** How far along the point is: a short dimension from the hot end, with the distance written over it when given. */
function AlongMark({ from, to, y, labelY, d, ctx }: { from: number; to: number; y: number; labelY: number; d: HeatData; ctx: Ctx }) {
  const along = d.point?.along;
  return (
    <>
      <DimensionLine from={[from, y]} to={[to, y]} opacity={along ? 0.75 : 0.6} />
      {along && <Label x={r1((from + to) / 2)} y={labelY} text={along.label} ctx={ctx} refId={along.ref} size={16} halo />}
    </>
  );
}

/** Lagging over a solid: a pale wrap with diagonal stitching, so no heat-loss wisps are wanted. */
function Lagging({ d, from, to, y1, y2 }: { d: string; from: number; to: number; y1: number; y2: number }) {
  let stitches = "";
  for (let x = from + 8; x < to; x += 12) stitches += `M${x} ${y2}L${x + (y2 - y1) * 0.5} ${y1}`;
  const clip = useSvgId("lagging");
  return (
    <>
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={PIGMENT.stone} fillOpacity={0.45} />
      <Ink d={stitches} width={1} strokeOpacity={0.35} clipPath={`url(#${clip})`} />
    </>
  );
}

/* ---------- A flat strip welded across one end ---------- */

/**
 * The welded strip, seen from a little above: the post it is welded to on the
 * left, the weld bead running the whole width of that end, the strip reaching
 * out to its free tip on the right, and its length measured along it.
 */
function Plate({ d, ctx }: { d: HeatData; ctx: Ctx }) {
  const id = useSvgId("plate");
  const root = 120;
  const tip = 420;
  const front = 146;
  const thick = 9;
  // The far edge of the strip's top face, up and to the right of the near edge.
  const skew: Pt = [26, -40];
  const top = `M${root} ${front}H${tip}l${skew[0]} ${skew[1]}H${root + skew[0]}z`;
  const side = `M${root} ${front}H${tip}v${thick}H${root}zM${tip} ${front}l${skew[0]} ${skew[1]}v${thick}l${-skew[0]} ${-skew[1]}z`;
  const centre = (at: number): Pt => [root + skew[0] / 2 + (tip - root) * clamp(at, 0, 1), front + skew[1] / 2];
  const tipMid = centre(1);
  const point = d.point ? centre(d.point.at) : null;
  const pointAtTip = !!d.point && d.point.at > 0.93;
  // The weld bead: a row of overlapping ripples along the welded end.
  let bead = "";
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const bx = root + skew[0] * t;
    const by = front + skew[1] * t;
    bead += `M${r1(bx - 2)} ${r1(by + 1)}c3 -6 9 -6 ${r1(skew[0] / 6 + 2)} ${r1(skew[1] / 6 - 1)}`;
  }
  // Heat rising off the strip, kept clear of the point and of the flow's label by the weld; none at all when lagged.
  const rising = d.lagged ? [] : [170, 230, 290, 350].filter((x) => (!point || Math.abs(x - point[0]) > 26) && (!d.flow || x > root + 120));
  return (
    <>
      <defs>
        <linearGradient id={id} x1={root} x2={tip + skew[0]} y1={0} y2={0} gradientUnits="userSpaceOnUse">
          <HeatStops decay={1.6} chilled={isChilled(d)} />
        </linearGradient>
      </defs>
      {/* The post the strip is welded to. */}
      <Wash color="grey" opacity={0.75} d={`M66 40H${root - 4}V214H66z`} />
      <Ink d={`M66 40H${root - 4}V214H66zM66 70H${root - 4}M66 184H${root - 4}`} width={1.9} />
      {rising.map((x) => {
        const strength = 1 - (x - root) / (tip - root);
        return <Ink key={x} d={shimmer(x + 12, front + skew[1] - 8, 18 + strength * 20)} width={1.3} strokeOpacity={0.3 + strength * 0.45} />;
      })}
      <Wash color="grey" opacity={0.65} d={side} shift={0} />
      <path d={top} fill={`url(#${id})`} fillOpacity={0.9} />
      {d.lagged && <Lagging d={top} from={root} to={tip + skew[0]} y1={front + skew[1]} y2={front + thick} />}
      <Ink d={top + side} width={1.9} />
      <Shine d={`M${root + skew[0] + 10} ${front + skew[1] + 6}H${tip + skew[0] - 16}`} opacity={0.45} />
      {/* The weld along the whole end, glowing. */}
      <Ink d={`M${root} ${front + thick}l${skew[0]} ${skew[1]}`} width={9} strokeOpacity={0.18} />
      <Ink d={bead} width={1.6} />
      <Label x={root - 8} y={30} text={d.hot.label} ctx={ctx} refId={d.hot.ref} size={19} />
      <Ink d={`M${root - 6} 36L${root + 8} ${front + skew[1] / 2 - 4}`} width={1} strokeOpacity={0.5} />
      {d.air && <Label x={500} y={34} text={d.air.label} ctx={ctx} refId={d.air.ref} anchor="end" size={17} />}
      {d.cold && <Label x={tip + skew[0] + 10} y={tipMid[1] - 18} text={d.cold.label} ctx={ctx} refId={d.cold.ref} anchor="start" size={18} halo />}
      {d.length && (
        <>
          <DimensionLine from={[root, 186]} to={[tip, 186]} />
          <Ink d={`M${tip} ${front + thick + 4}V192`} width={1} strokeOpacity={0.4} />
          <Label x={(root + tip) / 2} y={212} text={d.length.label} ctx={ctx} refId={d.length.ref} size={18} />
        </>
      )}
      {d.flow && <FlowIn from={[root + 22, front + skew[1] / 2]} to={[root + 96, front + skew[1] / 2]} label={[root + 30, front + skew[1] - 10]} anchor="start" ctx={ctx} flow={d.flow} />}
      {d.section && <Label x={tip + 6} y={front + thick + 20} text={d.section.label} ctx={ctx} refId={d.section.ref} anchor="start" size={15} halo />}
      {point && d.point && !pointAtTip && <AlongMark from={root} to={point[0] - skew[0] / 2} y={172} labelY={168} d={d} ctx={ctx} />}
      {point && d.point && (
        <>
          <PointMark at={point} />
          {pointAtTip ? (
            <Label x={point[0] + 16} y={point[1] + 6} text={d.point.label} ctx={ctx} refId={d.point.ref} anchor="start" size={19} halo />
          ) : (
            <>
              <Ink d={`M${point[0]} ${point[1] - 8}V${front + skew[1] - 28}`} width={1} strokeOpacity={0.55} />
              <Label x={point[0]} y={front + skew[1] - 34} text={d.point.label} ctx={ctx} refId={d.point.ref} size={18} halo />
            </>
          )}
        </>
      )}
    </>
  );
}

/* ---------- A bar between a hot block and a cold one ---------- */

function Bar({ d, ctx }: { d: HeatData; ctx: Ctx }) {
  const id = useSvgId("bar");
  const left = 110;
  const right = 410;
  const top = 106;
  const bottom = 138;
  const px = d.point ? left + (right - left) * clamp(d.point.at, 0, 1) : 0;
  const bar = `M${left} ${top}H${right}V${bottom}H${left}z`;
  const chilled = isChilled(d);
  return (
    <>
      <defs>
        <linearGradient id={id} x1={left} x2={right} y1={0} y2={0} gradientUnits="userSpaceOnUse">
          <Stop at={0} color={chilled ? PIGMENT.blue : PIGMENT.red} />
          <Stop at={0.3} color={chilled ? PIGMENT.sky : PIGMENT.orange} />
          <Stop at={0.62} color={chilled ? COOL : WARM} />
          <Stop at={1} color={chilled ? PIGMENT.orange : COOL} />
        </linearGradient>
      </defs>
      {/* The hot block, with heat shimmering off it. */}
      <Wash color={chilled ? "sky" : "red"} opacity={0.8} d="M52 74h58v98H52z" />
      <Ink d="M52 74h58v98H52zM60 172v8M102 172v8" width={1.9} />
      <Ink d={shimmer(68, 70, 18) + shimmer(81, 68, 20) + shimmer(94, 70, 18)} width={1.4} strokeOpacity={0.75} />
      {d.coldEnd === "air" ? (
        /* The far end left in the air: a free end with a little warmth wavering off it. */
        <Ink d={`M424 104c10 -6 20 6 30 0s20 6 30 0M424 140c10 -6 20 6 30 0s20 6 30 0${shimmer(right - 14, top - 6, 16)}`} width={1.1} strokeOpacity={0.5} />
      ) : (
        <>
          {/* The cold block, frost on its edges. */}
          <Wash color={chilled ? "orange" : "sky"} opacity={0.85} d="M410 74h58v98h-58z" />
          <Wash color="white" opacity={0.7} pool={false} shift={0} d="M410 74h58v7c-8 4-12-2-20 3s-14-2-22 2-10-2-16 1z" />
          <Ink d="M410 74h58v98h-58zM418 172v8M460 172v8" width={1.9} />
          <Ink d="M439 110v20M430 115l18 10M430 125l18 -10" width={1.3} strokeOpacity={0.7} />
        </>
      )}
      {/* The bar, painted hot to cold, with a lagging band each end. */}
      <path d={bar} fill={`url(#${id})`} fillOpacity={0.9} />
      <Ink d={bar} width={1.9} />
      <Shine d={`M${left + 8} ${top + 6}H${right - 8}`} opacity={0.4} />
      <Label x={81} y={40} text={d.hot.label} ctx={ctx} refId={d.hot.ref} size={19} />
      {d.cold && <Label x={439} y={40} text={d.cold.label} ctx={ctx} refId={d.cold.ref} size={19} />}
      {d.flow && <FlowIn from={[left + 4, (top + bottom) / 2]} to={[left + 66, (top + bottom) / 2]} label={[left + 4, bottom + 22]} anchor="start" ctx={ctx} flow={d.flow} />}
      {d.section && <Label x={right - 4} y={bottom + 20} text={d.section.label} ctx={ctx} refId={d.section.ref} anchor="end" size={15} halo />}
      {d.length && (
        <>
          <DimensionLine from={[left, 196]} to={[right, 196]} />
          <Ink d={`M${left} ${bottom + 4}V202M${right} ${bottom + 4}V202`} width={1} strokeOpacity={0.4} />
          <Label x={(left + right) / 2} y={222} text={d.length.label} ctx={ctx} refId={d.length.ref} size={18} />
        </>
      )}
      {d.point && (
        <>
          {/* How far along: a short dimension from the hot end to the point, above the bar. */}
          <AlongMark from={left} to={px} y={90} labelY={84} d={d} ctx={ctx} />
          <PointMark at={[px, (top + bottom) / 2]} />
          <Ink d={`M${px} ${top - 4}V84`} width={1} strokeOpacity={0.5} />
          <Label x={px} y={170} text={d.point.label} ctx={ctx} refId={d.point.ref} size={18} />
        </>
      )}
    </>
  );
}

/* ---------- A fin: a rod out of a hot wall, cooling into the air ---------- */

function Fin({ d, ctx }: { d: HeatData; ctx: Ctx }) {
  const id = useSvgId("fin");
  const root = 92;
  const tip = 412;
  const top = 112;
  const bottom = 136;
  const px = d.point ? root + (tip - root) * clamp(d.point.at, 0, 1) : -100;
  const rod = `M${root} ${top}H${tip - 4}c5 0 5 ${bottom - top} 0 ${bottom - top}H${root}z`;
  let bricks = "";
  for (let y = 46, row = 0; y < 204; y += 16, row++) bricks += `M40 ${y}H${root}` + (row % 2 ? `M66 ${y}v16` : `M53 ${y}v16M79 ${y}v16`);
  // Air rising off the rod: strong near the wall, fainter towards the cool tip, kept clear of the point's label.
  const rising = d.lagged ? [] : [128, 176, 224, 272, 320, 368].filter((x) => Math.abs(x - px) > 22);
  return (
    <>
      <defs>
        <linearGradient id={id} x1={root} x2={tip} y1={0} y2={0} gradientUnits="userSpaceOnUse">
          <HeatStops decay={1.8} chilled={isChilled(d)} />
        </linearGradient>
      </defs>
      <Wash color={isChilled(d) ? "sky" : "red"} opacity={0.8} d={`M40 46H${root}V204H40z`} />
      <Ink d={bricks} width={1} strokeOpacity={0.45} />
      <Ink d={`M40 46H${root}V204H40`} width={1.9} />
      <Label x={66} y={36} text={d.hot.label} ctx={ctx} refId={d.hot.ref} size={19} />
      {rising.map((x) => {
        const strength = 1 - (x - root) / (tip - root);
        return <Ink key={x} d={shimmer(x, top - 8, 22 + strength * 22)} width={1.3} strokeOpacity={0.3 + strength * 0.5} />;
      })}
      <path d={rod} fill={`url(#${id})`} fillOpacity={0.92} />
      {d.lagged && <Lagging d={rod} from={root} to={tip} y1={top} y2={bottom} />}
      <Ink d={rod} width={1.9} />
      <Shine d={`M${root + 6} ${top + 5}H${tip - 14}`} opacity={0.45} />
      {d.air && <Label x={478} y={40} text={d.air.label} ctx={ctx} refId={d.air.ref} anchor="end" size={18} />}
      {d.air && <Ink d="M420 62c10 -6 20 6 30 0s20 6 30 0M420 74c10 -6 20 6 30 0s20 6 30 0" width={1.1} strokeOpacity={0.5} />}
      {d.cold && <Label x={tip + 10} y={(top + bottom) / 2 + 7} text={d.cold.label} ctx={ctx} refId={d.cold.ref} anchor="start" size={18} />}
      {d.length && (
        <>
          <DimensionLine from={[root, 166]} to={[tip, 166]} />
          <Label x={(root + tip) / 2} y={192} text={d.length.label} ctx={ctx} refId={d.length.ref} size={18} />
        </>
      )}
      {d.flow && <FlowIn from={[root + 4, (top + bottom) / 2]} to={[root + 60, (top + bottom) / 2]} label={[root + 4, bottom + 20]} anchor="start" ctx={ctx} flow={d.flow} />}
      {d.section && <Label x={tip} y={bottom + 20} text={d.section.label} ctx={ctx} refId={d.section.ref} anchor="end" size={15} halo />}
      {d.point?.along && <AlongMark from={root} to={px} y={208} labelY={234} d={d} ctx={ctx} />}
      {d.point && (
        <>
          <PointMark at={[px, (top + bottom) / 2]} />
          <Ink d={`M${px} ${top - 6}V86`} width={1} strokeOpacity={0.55} />
          <Label x={px} y={78} text={d.point.label} ctx={ctx} refId={d.point.ref} size={18} halo />
        </>
      )}
    </>
  );
}

/* ---------- A wall heated on one face ---------- */

function Wall({ d, ctx }: { d: HeatData; ctx: Ctx }) {
  const id = useSvgId("wall");
  const face = 178;
  const back = 470;
  const top = 40;
  const bottom = 190;
  // Temperature runs up the page: the face starts high and falls into the wall, or low and rises for a chilled face.
  const chilled = isChilled(d);
  const hotY = chilled ? 158 : 62;
  const coldY = chilled ? 62 : 158;
  const depth = face + (back - face) * clamp(d.point?.at ?? 0.4, 0, 1);
  // The temperature inside falls off with depth; drawn as a smooth curve from the hot face towards the cold.
  const profile = (x: number) => coldY - (coldY - hotY) * Math.exp(-((x - face) / (back - face)) * 3.2);
  let curve = "";
  for (let x = face; x <= back; x += 6) curve += `${x === face ? "M" : "L"}${x} ${r1(profile(x))}`;
  let stipple = "";
  // Grit in the masonry, scattered by a fixed shuffle so it is the same on every visit.
  for (let i = 0; i < 70; i++) {
    const sx = face + 8 + ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * (back - face - 16);
    const sy = top + 8 + ((Math.sin(i * 78.233) * 12345.6789) % 1 + 1) % 1 * (bottom - top - 16);
    stipple += `M${r1(sx)} ${r1(sy)}h1.4`;
  }
  return (
    <>
      <defs>
        <linearGradient id={id} x1={face} x2={back} y1={0} y2={0} gradientUnits="userSpaceOnUse">
          <HeatStops decay={2.2} chilled={chilled} />
        </linearGradient>
      </defs>
      {/* The heat arriving at the face from the left. */}
      {[78, 118, 158].map((y) => (
        <g key={y}>
          <path d={`M44 ${y}c12 -8 18 8 30 0s18 8 30 0s18 8 30 0`} fill="none" stroke={chilled ? PIGMENT.blue : PIGMENT.red} strokeOpacity={0.75} strokeWidth={2.2} strokeLinecap="round" />
          <Arrow from={[134, y]} to={[166, y]} color={chilled ? "blue" : "red"} width={2.2} head={9} />
        </g>
      ))}
      <Label x={96} y={40} text={d.hot.label} ctx={ctx} refId={d.hot.ref} size={19} />
      {d.flow && <Label x={104} y={200} text={d.flow.label} ctx={ctx} refId={d.flow.ref} size={18} halo />}
      <path d={`M${face} ${top}H${back}V${bottom}H${face}z`} fill={`url(#${id})`} fillOpacity={0.85} />
      <Ink d={stipple} width={1.6} strokeOpacity={0.35} />
      <Ink d={`M${face} ${top}H${back + 10}M${face} ${bottom}H${back + 10}M${face} ${top}V${bottom}`} width={1.9} />
      <Ink d={`M${back + 10} ${top}l-6 8 6 8-6 8M${back + 10} ${bottom}l-6 -8 6 -8-6 -8`} width={1.2} strokeOpacity={0.6} />
      {/* How hot it is at each depth, drawn over the wall, settling to the cold far side. */}
      <Ink d={`M${face} ${coldY}H${back}`} width={1.1} strokeDasharray="4 5" strokeOpacity={0.55} />
      <path d={curve} fill="none" stroke={PIGMENT.ink} strokeWidth={2.4} strokeLinecap="round" />
      {d.cold && <Label x={back - 16} y={coldY + (chilled ? -10 : 18)} text={d.cold.label} ctx={ctx} refId={d.cold.ref} anchor="end" size={17} halo />}
      {d.point && (
        <>
          <Ink d={`M${r1(depth)} ${top}V${bottom + 6}`} width={1.2} strokeDasharray="5 4" strokeOpacity={0.7} />
          <PointMark at={[depth, profile(depth)]} />
          <Label x={depth + 12} y={profile(depth) - 12} text={d.point.label} ctx={ctx} refId={d.point.ref} anchor="start" size={18} halo />
        </>
      )}
      {d.length && (
        <>
          <DimensionLine from={[face, 206]} to={[d.point ? depth : back, 206]} />
          <Label x={(face + (d.point ? depth : back)) / 2} y={232} text={d.length.label} ctx={ctx} refId={d.length.ref} size={18} />
        </>
      )}
    </>
  );
}

/* ---------- Pipes ---------- */

export function Pipe({ d, ctx }: { d: PipeData; ctx: Ctx }) {
  if (d.view === "profile") return <Profile d={d} ctx={ctx} />;
  return d.upright ? <Funnel d={d} ctx={ctx} /> : <Narrowing d={d} ctx={ctx} />;
}

/** A pipe wall seen cut through: a band of metal with hatching. */
function wallHatch(x1: number, x2: number, y: number, thick: number) {
  let d = "";
  for (let x = x1 + 6; x < x2; x += 9) d += `M${x} ${y + thick}l${thick} ${-thick}`;
  return d;
}

function Profile({ d, ctx }: { d: PipeData; ctx: Ctx }) {
  const left = 74;
  const right = 478;
  const top = 58;
  const bottom = 192;
  const wall = 11;
  const centreY = (top + bottom) / 2;
  const radius = (bottom - top) / 2;
  const start = 150;
  const longest = 196;
  const speed = (y: number) => longest * (1 - ((y - centreY) / radius) ** 2);
  const rows = Array.from({ length: 11 }, (_, i) => top + ((i + 1) * (bottom - top)) / 12);
  let envelope = "";
  for (let y = top; y <= bottom + 0.1; y += 3) envelope += `${y === top ? "M" : "L"}${r1(start + speed(y))} ${r1(y)}`;
  const pointY = d.point ? centreY - clamp(d.point.at, 0, 1) * radius : null;
  const meanX = start + longest / 2;
  return (
    <>
      <Wash color="sky" opacity={0.35} pool={false} shift={0} d={`M${left} ${top}H${right}V${bottom}H${left}z`} />
      <Wash color="grey" opacity={0.75} d={`M${left} ${top - wall}H${right}V${top}H${left}zM${left} ${bottom}H${right}V${bottom + wall}H${left}z`} shift={0} />
      <Ink d={wallHatch(left, right, top - wall, wall) + wallHatch(left, right, bottom, wall)} width={0.9} strokeOpacity={0.5} />
      <Ink d={`M${left} ${top - wall}H${right}M${left} ${top}H${right}M${left} ${bottom}H${right}M${left} ${bottom + wall}H${right}`} width={1.9} />
      <Ink d={`M${left} ${top - wall}c-6 ${wall / 2} 6 ${wall / 2} 0 ${wall}M${right} ${top - wall}c-6 ${wall / 2} 6 ${wall / 2} 0 ${wall}M${left} ${bottom}c-6 ${wall / 2} 6 ${wall / 2} 0 ${wall}M${right} ${bottom}c-6 ${wall / 2} 6 ${wall / 2} 0 ${wall}`} width={1.2} />
      <Ink d={`M${left + 4} ${centreY}H${right - 4}`} width={1} strokeDasharray="14 4 2 4" strokeOpacity={0.45} />
      {/* The speed across the pipe: an arrow per layer, longest at the centre, nothing at the wall. */}
      <Ink d={`M${start} ${top}V${bottom}`} width={1.6} />
      <Wash color="sky" opacity={0.45} pool={false} shift={0} d={`${envelope}L${start} ${bottom}L${start} ${top}Z`} />
      {rows.map((y) => (
        <Arrow key={y} from={[start, y]} to={[start + speed(y), y]} color="blue" width={y === centreY ? 2.6 : 1.7} head={y === centreY ? 10 : 8} />
      ))}
      <path d={envelope} fill="none" stroke={PIGMENT.ink} strokeWidth={1.6} strokeDasharray="2 3" />
      {d.mean && (
        <>
          <Ink d={`M${meanX} ${top + 2}V${bottom - 2}`} width={1.7} strokeDasharray="7 5" />
          <Label x={meanX} y={top - wall - 8} text={d.mean.label} ctx={ctx} refId={d.mean.ref} size={18} />
        </>
      )}
      {d.centre && <Label x={start + longest + 14} y={centreY + 7} text={d.centre.label} ctx={ctx} refId={d.centre.ref} anchor="start" size={18} halo />}
      {pointY !== null && d.point && (
        <>
          <Arrow from={[start, pointY]} to={[start + speed(pointY), pointY]} color="red" width={2.8} head={10} />
          <Label x={start + speed(pointY) + 12} y={pointY + 6} text={d.point.label} ctx={ctx} refId={d.point.ref} anchor="start" size={18} halo />
          <DimensionLine from={[start - 16, centreY]} to={[start - 16, pointY]} opacity={0.6} />
        </>
      )}
      {d.flow && (
        <>
          <Arrow from={[right - 34, bottom + wall + 16]} to={[right + 14, bottom + wall + 16]} color="blue" width={2.4} />
          <Label x={right - 42} y={bottom + wall + 22} text={d.flow.label} ctx={ctx} refId={d.flow.ref} anchor="end" size={18} halo />
        </>
      )}
      {d.diameter && (
        <>
          <DimensionLine from={[48, top]} to={[48, bottom]} />
          <Label x={36} y={centreY} text={d.diameter.label} ctx={ctx} refId={d.diameter.ref} rotate={-90} size={18} />
        </>
      )}
    </>
  );
}

/** Which of a section's two texts the solution means by its ref: the one still unknown, else the speed. */
function refSlot(s: { label: string; speed?: string }) {
  if (s.label.includes("?")) return "label";
  return s.speed !== undefined ? "speed" : "label";
}

function Narrowing({ d, ctx }: { d: PipeData; ctx: Ctx }) {
  const wall = 10;
  const wide = { from: 56, to: 248, half: 58 };
  const narrow = { from: 292, to: 470, half: 26 };
  const centreY = 124;
  const outline = (sign: 1 | -1, inset: number) => {
    const y = (half: number) => centreY + sign * (half + inset);
    return `M${wide.from} ${y(wide.half)}H${wide.to}C${wide.to + 24} ${y(wide.half)} ${narrow.from - 24} ${y(narrow.half)} ${narrow.from} ${y(narrow.half)}H${narrow.to}`;
  };
  const water = `M${wide.from} ${centreY - wide.half}H${wide.to}C${wide.to + 24} ${centreY - wide.half} ${narrow.from - 24} ${centreY - narrow.half} ${narrow.from} ${centreY - narrow.half}H${narrow.to}V${centreY + narrow.half}H${narrow.from}C${narrow.from - 24} ${centreY + narrow.half} ${wide.to + 24} ${centreY + wide.half} ${wide.to} ${centreY + wide.half}H${wide.from}Z`;
  const [first, second] = d.sections ?? [{ label: "" }, { label: "" }];
  const wideRows = [-36, 0, 36];
  const narrowRows = [-12, 12];
  return (
    <>
      <Wash color="sky" opacity={0.4} pool={false} shift={0} d={water} />
      {/* The pipe's metal, a band along each side following the step. */}
      <path d={outline(-1, wall / 2) + outline(1, wall / 2)} fill="none" stroke={PIGMENT.grey} strokeOpacity={0.75} strokeWidth={wall} />
      <Ink d={outline(-1, 0) + outline(-1, wall) + outline(1, 0) + outline(1, wall)} width={1.9} />
      <Ink d={`M${wide.from} ${centreY - wide.half - wall}v${wall}M${wide.from} ${centreY + wide.half}v${wall}M${narrow.to} ${centreY - narrow.half - wall}v${wall}M${narrow.to} ${centreY + narrow.half}v${wall}`} width={1.2} />
      {/* Slow and broad in the wide part, fast in the narrow part: the same water, squeezed. */}
      {wideRows.map((dy) => (
        <Arrow key={`w${dy}`} from={[112, centreY + dy]} to={[160, centreY + dy]} color="blue" width={2} head={9} />
      ))}
      {narrowRows.map((dy) => (
        <Arrow key={`n${dy}`} from={[330, centreY + dy]} to={[430, centreY + dy]} color="blue" width={2.4} head={10} />
      ))}
      <DimensionLine from={[76, centreY - wide.half + 3]} to={[76, centreY + wide.half - 3]} opacity={0.6} />
      <DimensionLine from={[452, centreY - narrow.half + 3]} to={[452, centreY + narrow.half - 3]} opacity={0.6} />
      <Section s={first} x={152} labelY={centreY - wide.half - wall - 10} speedY={centreY + wide.half + wall + 26} ctx={ctx} refId={first.ref} />
      <Section s={second} x={381} labelY={centreY - narrow.half - wall - 10} speedY={centreY + narrow.half + wall + 26} ctx={ctx} refId={second.ref} />
      <Shine d={`M${wide.from + 10} ${centreY - wide.half - wall + 4}H${wide.to - 20}`} opacity={0.35} />
      {d.flow && (
        <>
          <Arrow from={[narrow.to + 2, centreY]} to={[narrow.to + 36, centreY]} color="blue" width={2.4} />
          <Label x={DIAGRAM_W - 6} y={centreY + narrow.half + wall + 54} text={d.flow.label} ctx={ctx} refId={d.flow.ref} anchor="end" size={18} halo />
        </>
      )}
    </>
  );
}

/**
 * A narrowing stood on end: a funnel or tank, open at the top, whose water
 * surface falls (the arrow over it) as the water runs out through the narrow
 * stem below. The first section is the open top, the second the stem.
 */
function Funnel({ d, ctx }: { d: PipeData; ctx: Ctx }) {
  const cx = 236;
  const wide = { top: 44, bottom: 118, half: 78 };
  const stem = { top: 170, bottom: 236, half: 13 };
  const surface = 66;
  const wall = 7;
  const side = (sign: 1 | -1, out: number) =>
    `M${cx + sign * (wide.half + out)} ${wide.top}V${wide.bottom}L${cx + sign * (stem.half + out)} ${stem.top}V${stem.bottom}`;
  const water = `M${cx - wide.half} ${surface}H${cx + wide.half}V${wide.bottom}L${cx + stem.half} ${stem.top}V${stem.bottom}H${cx - stem.half}V${stem.top}L${cx - wide.half} ${wide.bottom}z`;
  const [first, second] = d.sections ?? [{ label: "" }, { label: "" }];
  return (
    <>
      <Wash color="sky" opacity={0.45} pool={false} shift={0} d={water} />
      <path d={side(-1, wall / 2) + side(1, wall / 2)} fill="none" stroke={PIGMENT.grey} strokeOpacity={0.75} strokeWidth={wall} />
      <Ink d={side(-1, 0) + side(-1, wall) + side(1, 0) + side(1, wall)} width={1.8} />
      <Ink d={`M${cx - wide.half - wall} ${wide.top}h${wall}M${cx + wide.half} ${wide.top}h${wall}`} width={1.4} />
      {/* The open surface, rippling a little, falling as the funnel empties. */}
      <Ink d={`M${cx - wide.half} ${surface}c12 -4 24 4 36 0s24 4 36 0 24 4 36 0 24 4 36 0 12 2 12 0`} width={1.6} />
      <Arrow from={[cx, 14]} to={[cx, surface - 6]} color="blue" width={2.6} head={10} />
      <Arrow from={[cx, stem.top + 6]} to={[cx, stem.bottom - 4]} color="blue" width={2.4} head={10} />
      <DimensionLine from={[cx - wide.half + 3, 98]} to={[cx + wide.half - 3, 98]} opacity={0.6} />
      <DimensionLine from={[cx - stem.half + 2, 222]} to={[cx + stem.half - 2, 222]} opacity={0.6} />
      <Section s={first} x={cx + wide.half + wall + 14} labelY={104} speedY={34} speedX={cx + 14} anchor="start" ctx={ctx} refId={first.ref} />
      <Section s={second} x={cx + stem.half + wall + 12} labelY={228} speedY={206} speedX={cx - stem.half - wall - 12} speedAnchor="end" anchor="start" ctx={ctx} refId={second.ref} />
      {d.flow && <Label x={cx - wide.half - wall - 14} y={104} text={d.flow.label} ctx={ctx} refId={d.flow.ref} anchor="end" size={18} halo />}
    </>
  );
}

function Section({ s, x, labelY, speedY, speedX = x, anchor = "middle", speedAnchor = anchor, ctx, refId }: {
  s: { label: string; speed?: string }; x: number; labelY: number; speedY: number; speedX?: number; anchor?: "start" | "middle" | "end"; speedAnchor?: "start" | "middle" | "end"; ctx: Ctx; refId?: string;
}) {
  const slot = refSlot(s);
  return (
    <>
      {s.label && <Label x={x} y={labelY} text={s.label} ctx={ctx} refId={slot === "label" ? refId : undefined} anchor={anchor} size={18} halo />}
      {s.speed && <Label x={speedX} y={speedY} text={s.speed} ctx={ctx} refId={slot === "speed" ? refId : undefined} anchor={speedAnchor} size={18} halo />}
    </>
  );
}

/* ---------- A wall of several layers ---------- */

type LayerTexture = NonNullable<NonNullable<HeatData["layers"]>[number]["texture"]>;

/** Each material's look: masonry in brick courses, board speckled, insulation in soft waves, metal in plain sheets. */
const LAYER_LOOKS: { color: "sienna" | "stone" | "lemon" | "grey"; texture: (x: number, w: number, top: number, bottom: number) => string }[] = [
  {
    color: "sienna",
    texture: (x, w, top, bottom) => {
      let d = "";
      for (let y = top + 14, row = 0; y < bottom; y += 14, row++) {
        d += `M${x} ${y}h${w}`;
        for (let bx = x + (row % 2 ? 6 : 16); bx < x + w; bx += 20) d += `M${r1(bx)} ${y - 14}v14`;
      }
      return d;
    },
  },
  {
    color: "stone",
    texture: (x, w, top, bottom) => {
      let d = "";
      for (let i = 0; i < 40; i++) d += `M${r1(x + 4 + ((i * 37) % 97) / 97 * (w - 8))} ${r1(top + 6 + ((i * 53) % 89) / 89 * (bottom - top - 12))}h1.4`;
      return d;
    },
  },
  {
    color: "lemon",
    texture: (x, w, top, bottom) => {
      let d = "";
      for (let y = top + 10; y < bottom - 4; y += 12) d += `M${x + 3} ${y}c${r1(w / 6)} -6 ${r1(w / 3)} 6 ${r1(w / 2)} 0s${r1(w / 3)} 6 ${r1(w / 2 - 6)} 0`;
      return d;
    },
  },
  { color: "grey", texture: (x, w, top, bottom) => `M${r1(x + w / 3)} ${top}V${bottom}M${r1(x + (2 * w) / 3)} ${top}V${bottom}` },
];

const LOOK_OF: Record<LayerTexture, number> = { masonry: 0, board: 1, insulation: 2, metal: 3 };

/** A layer's material: as the data says, else guessed from its name, else by its place in the wall. */
function layerLook(layer: NonNullable<HeatData["layers"]>[number], index: number) {
  if (layer.texture) return LAYER_LOOKS[LOOK_OF[layer.texture]];
  const name = layer.label.toLowerCase();
  if (/brick|concrete|block|stone|masonry/.test(name)) return LAYER_LOOKS[0];
  if (/foam|wool|fibre|fiber|insulat|polyurethane|polystyrene|cork|felt/.test(name)) return LAYER_LOOKS[2];
  if (/steel|alumin|metal|iron|copper|skin/.test(name)) return LAYER_LOOKS[3];
  if (/plaster|gypsum|board|wood|ply|timber/.test(name)) return LAYER_LOOKS[1];
  return LAYER_LOOKS[index % LAYER_LOOKS.length];
}

/**
 * A wall built of layers, inside (hot) to outside: each band in its own
 * texture with its name over it and its thickness on it, and the temperature
 * falling straight across each layer, more across a thicker one, the joints
 * dotted so the reader sees where one layer gives way to the next.
 */
function LayeredWall({ d, layers, ctx }: { d: HeatData; layers: NonNullable<HeatData["layers"]>; ctx: Ctx }) {
  const face = 150;
  // Room on the right for the outside temperature.
  const back = 420;
  const top = 50;
  const bottom = 190;
  const n = layers.length;
  const width = (back - face) / n;
  const hotY = 66;
  const coldY = 170;
  // Thicker layers take more of the fall when every thickness has a number; otherwise each takes an equal share.
  const thick = layers.map((l) => firstNumber(l.thickness?.label));
  const weights = thick.every((t) => Number.isFinite(t) && t > 0) ? thick : layers.map(() => 1);
  const sum = weights.reduce((a, b) => a + b, 0);
  const joints = [hotY];
  weights.forEach((w) => joints.push(joints[joints.length - 1] + ((coldY - hotY) * w) / sum));
  const xs = Array.from({ length: n + 1 }, (_, i) => r1(face + i * width));
  const joint = d.point ? clamp(Math.round(d.point.at * n), 0, n) : -1;
  // Names wider than their bands take turns on two rows.
  const crowded = layers.some((l) => l.label.length * 15 * 0.46 > width - 8);
  return (
    <>
      {[84, 124, 164].map((y) => (
        <g key={y}>
          <path d={`M30 ${y}c10 -7 16 7 26 0s16 7 26 0`} fill="none" stroke={PIGMENT.red} strokeOpacity={0.75} strokeWidth={2.2} strokeLinecap="round" />
          <Arrow from={[100, y]} to={[140, y]} color="red" width={2.2} head={9} />
        </g>
      ))}
      <Label x={76} y={46} text={d.hot.label} ctx={ctx} refId={d.hot.ref} size={19} />
      {d.flow && <Label x={80} y={208} text={d.flow.label} ctx={ctx} refId={d.flow.ref} size={18} halo />}
      {layers.map((layer, i) => {
        const look = layerLook(layer, i);
        const x = xs[i];
        return (
          <g key={i}>
            <Wash color={look.color} opacity={0.55} d={`M${x} ${top}h${r1(width)}V${bottom}H${x}z`} shift={0} />
            <Ink d={look.texture(x, width, top, bottom)} width={1} strokeOpacity={0.35} />
            <Label x={r1(x + width / 2)} y={crowded && i % 2 ? top - 26 : top - 8} text={layer.label} ctx={ctx} size={crowded || n > 3 ? 14 : 16} />
            {layer.thickness && <Label x={r1(x + width / 2)} y={bottom - 10} text={layer.thickness.label} ctx={ctx} refId={layer.thickness.ref} size={15} halo />}
          </g>
        );
      })}
      <Ink d={`M${face} ${top}H${back}V${bottom}H${face}z${xs.slice(1, -1).map((x) => `M${x} ${top}V${bottom}`).join("")}`} width={1.8} />
      <path d={`M${xs.map((x, i) => `${x} ${r1(joints[i])}`).join("L")}`} fill="none" stroke={PIGMENT.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      {xs.map((x, i) => (i === joint ? null : <circle key={x} cx={x} cy={r1(joints[i])} r={3} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.5} />))}
      {d.cold && <Label x={back + 8} y={r1(coldY + 6)} text={d.cold.label} ctx={ctx} refId={d.cold.ref} anchor="start" size={17} halo />}
      {d.point && joint >= 0 && (
        <>
          <PointMark at={[xs[joint], joints[joint]]} />
          <Label x={xs[joint] + 10} y={r1(joints[joint] - 12)} text={d.point.label} ctx={ctx} refId={d.point.ref} anchor="start" size={18} halo />
        </>
      )}
      {d.length && (
        <>
          <DimensionLine from={[face, 210]} to={[back, 210]} />
          <Label x={(face + back) / 2} y={234} text={d.length.label} ctx={ctx} refId={d.length.ref} size={18} />
        </>
      )}
    </>
  );
}

/* ---------- A tank with a hole in its side ---------- */

type TankData = Extract<DiagramData, { kind: "tank" }>;

/**
 * A tank in section on a stand, water inside, a small hole low in its right
 * wall and the jet arcing out of it to the ground. Torricelli's problems:
 * the depth over the hole sets the jet's speed, the hole's height its fall.
 */
export function Tank({ d, ctx }: { d: TankData; ctx: Ctx }) {
  const left = 74;
  const right = 210;
  const rim = 40;
  const floor = 180;
  const ground = 214;
  const surface = 70;
  const hole: Pt = [right, 166];
  const land = 438;
  const jet = (x: number) => hole[1] + (ground - hole[1]) * ((x - hole[0]) / (land - hole[0])) ** 2;
  let jetPath = "";
  for (let x = hole[0]; x <= land; x += 6) jetPath += `${jetPath ? "L" : "M"}${x} ${r1(jet(x))}`;
  const round = d.shape === "round";
  const ry = 10;
  const water = round
    ? `M${left} ${surface}H${right}V${floor}A${(right - left) / 2} ${ry} 0 0 1 ${left} ${floor}z`
    : `M${left} ${surface}H${right}V${floor}H${left}z`;
  const shell = round
    ? `M${left} ${rim}V${floor}A${(right - left) / 2} ${ry} 0 0 0 ${right} ${floor}V${rim}`
    : `M${left} ${rim}V${floor}H${right}V${rim}`;
  const dimX = right + 18;
  return (
    <>
      <Ink d={`M20 ${ground}H506`} width={1.8} />
      <Ink d={Array.from({ length: 30 }, (_, i) => `M${24 + i * 16} ${ground + 2}l-7 8`).join("")} width={1} strokeOpacity={0.35} />
      {/* The stand. */}
      <Ink d={`M${left + 12} ${floor + 6}L${left + 4} ${ground}M${right - 12} ${floor + 6}L${right - 4} ${ground}M${left + 8} ${floor + 22}H${right - 8}`} width={2.4} stroke={PIGMENT.brown} />
      <Wash color="sky" opacity={0.55} d={water} pool={false} shift={0} />
      <Ink d={`M${left} ${surface}c14 -4 26 4 40 0s26 4 40 0 26 4 40 0 12 2 16 0`} width={1.5} stroke={PIGMENT.blue} />
      {round && <Ink d={`M${left} ${rim}A${(right - left) / 2} ${ry} 0 0 1 ${right} ${rim}A${(right - left) / 2} ${ry} 0 0 1 ${left} ${rim}`} width={1.6} />}
      <path d={shell} fill="none" stroke={PIGMENT.grey} strokeWidth={8} strokeOpacity={0.6} strokeLinejoin="round" />
      <Ink d={shell} width={2} />
      {/* The hole, and the jet arcing out of it, breaking into drops where it lands. */}
      <path d={jetPath} fill="none" stroke={PIGMENT.ink} strokeWidth={6.4} strokeLinecap="round" />
      <path d={jetPath} fill="none" stroke={PIGMENT.sky} strokeWidth={4} strokeLinecap="round" />
      <Shine d={`M${hole[0] + 8} ${hole[1] - 1}q20 1 40 4`} opacity={0.7} />
      <Ink d={`M${land - 6} ${ground - 4}l-4 -5M${land + 4} ${ground - 5}l3 -6M${land + 10} ${ground - 3}l6 -3`} width={1.3} stroke={PIGMENT.blue} />
      <Dot x={hole[0]} y={hole[1]} r={3.4} />
      {d.level && (
        <>
          <Ink d={`M${left + 4} 124H${right - 4}`} width={1.4} strokeDasharray="6 5" />
          <Label x={(left + right) / 2} y={118} text={d.level.label} ctx={ctx} refId={d.level.ref} size={17} halo />
        </>
      )}
      {d.depth && (
        <>
          <Ink d={`M${right + 2} ${surface}H${dimX + 4}`} width={1} strokeDasharray="3 4" strokeOpacity={0.5} />
          <DimensionLine from={[dimX, surface]} to={[dimX, hole[1] - 6]} />
          <Label x={dimX + 10} y={r1((surface + hole[1]) / 2 + 6)} text={d.depth.label} ctx={ctx} refId={d.depth.ref} anchor="start" size={18} halo />
        </>
      )}
      {d.surface && (
        <>
          <Ink d={`M${left - 2} ${surface}H${left - 22}`} width={1} strokeDasharray="3 4" strokeOpacity={0.5} />
          <DimensionLine from={[left - 18, ground]} to={[left - 18, surface]} />
          <Label x={left - 28} y={r1((surface + ground) / 2)} text={d.surface.label} ctx={ctx} refId={d.surface.ref} size={17} rotate={-90} halo />
        </>
      )}
      {d.holeHeight && (
        <>
          <DimensionLine from={[dimX, hole[1] + 8]} to={[dimX, ground]} />
          <Label x={dimX + 10} y={r1((hole[1] + ground) / 2 + 10)} text={d.holeHeight.label} ctx={ctx} refId={d.holeHeight.ref} anchor="start" size={17} halo />
        </>
      )}
      {d.hole && (
        <>
          <Ink d={`M${hole[0] - 4} ${hole[1] + 3}L${left + 70} ${floor - 4}`} width={1} strokeOpacity={0.6} />
          <Label x={left + 64} y={floor - 8} text={d.hole.label} ctx={ctx} refId={d.hole.ref} anchor="end" size={17} halo />
        </>
      )}
      {d.jet?.speed && <Label x={hole[0] + 72} y={hole[1] - 14} text={d.jet.speed.label} ctx={ctx} refId={d.jet.speed.ref} anchor="start" size={18} halo />}
      {d.jet?.range && (
        <>
          <DimensionLine from={[right, ground + 14]} to={[land, ground + 14]} />
          <Label x={r1((right + land) / 2)} y={ground + 32} text={d.jet.range.label} ctx={ctx} refId={d.jet.range.ref} size={17} halo />
        </>
      )}
      {d.flow && <Label x={land - 20} y={r1(jet(land - 20) - 22)} text={d.flow.label} ctx={ctx} refId={d.flow.ref} anchor="middle" size={18} halo />}
      {d.asked && <Label x={DIAGRAM_W - 14} y={40} text={d.asked.label} ctx={ctx} refId={d.asked.ref} anchor="end" size={20} />}
    </>
  );
}
