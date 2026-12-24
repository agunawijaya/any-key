import { evaluate, shown } from "@/lib/wombats/numbers";
import type { Diagram as DiagramData } from "@/lib/wombats/types";
import { Dot, Ink, PIGMENT, Wash, type Pigment } from "../art/ink";
import { Arrow, DIAGRAM_H, DIAGRAM_W, Label, clamp, distanceToSegment, lineColour, nearestRoomy, niceStep, r1, labelSpan, roomiest, stepsBetween, useSvgId, type Ctx, type Pt } from "./DiagramKit";
import styles from "./Book.module.css";

/*
 * Graphs and vectors: the two diagrams drawn on squared paper. A graph plots
 * the problem's own expressions, so the curve on the page is the curve the
 * steps talk about; vectors are drawn to scale on a faint grid.
 */

type GraphData = Extract<DiagramData, { kind: "graph" }>;
type VectorsData = Extract<DiagramData, { kind: "vectors" }>;

const PLOT = { left: 62, right: 466, top: 30, bottom: 206 };

/** Curve colours in order: the first in ink, the others in dried blue and sienna so two curves never read as one. */
const CURVE_COLOURS: Pigment[] = ["ink", "blue", "sienna", "violet"];

/** A curve as a function of x; a value the expression cannot give comes back as NaN and breaks the line there. */
function curveOf(expr: string) {
  return (x: number) => {
    try {
      return evaluate(expr, { x });
    } catch {
      return Number.NaN;
    }
  };
}

type Frame = { px: (x: number) => number; py: (y: number) => number; x0: number; x1: number; y0: number; y1: number };

/** The path of y = f(x) from `from` to `to`, lifting the pen wherever the curve has no value. */
function plotPath(f: (x: number) => number, from: number, to: number, frame: Frame, samples = 200) {
  let d = "";
  let penDown = false;
  for (let i = 0; i <= samples; i++) {
    const x = from + ((to - from) * i) / samples;
    const y = f(x);
    if (!Number.isFinite(y)) {
      penDown = false;
      continue;
    }
    // Far off the page the clip hides the line anyway; holding it near keeps the path numbers small.
    const sy = clamp(frame.py(y), PLOT.top - 300, PLOT.bottom + 300);
    d += `${penDown ? "L" : "M"}${r1(frame.px(x))} ${r1(sy)}`;
    penDown = true;
  }
  return d;
}

/** The band between two curves from `from` to `to`, as a closed path: along the top, back along the bottom. */
function bandPath(top: (x: number) => number, bottom: (x: number) => number, from: number, to: number, frame: Frame, samples = 120) {
  const xs = Array.from({ length: samples + 1 }, (_, i) => from + ((to - from) * i) / samples);
  const at = (f: (x: number) => number, x: number) => clamp(frame.py(Number.isFinite(f(x)) ? f(x) : 0), PLOT.top - 2, PLOT.bottom + 2);
  const upper = xs.map((x, i) => `${i ? "L" : "M"}${r1(frame.px(x))} ${r1(at(top, x))}`).join("");
  const lower = [...xs].reverse().map((x) => `L${r1(frame.px(x))} ${r1(at(bottom, x))}`).join("");
  return `${upper}${lower}Z`;
}

export function Graph({ d, ctx }: { d: GraphData; ctx: Ctx }) {
  const clipId = useSvgId("plot");
  const x0 = d.x.from;
  const x1 = d.x.to;
  // A solid of revolution needs the mirror image under the axis, so the y range is opened out to show it.
  const y1 = d.y.to;
  const y0 = d.revolve ? Math.min(d.y.from, -Math.abs(d.y.to)) : d.y.from;
  const frame: Frame = {
    x0,
    x1,
    y0,
    y1,
    px: (x) => PLOT.left + ((x - x0) / (x1 - x0 || 1)) * (PLOT.right - PLOT.left),
    py: (y) => PLOT.bottom - ((y - y0) / (y1 - y0 || 1)) * (PLOT.bottom - PLOT.top),
  };
  const curves = d.curves.map((c) => curveOf(c.expr));
  const axisY = frame.py(clamp(0, y0, y1));
  const axisX = frame.px(clamp(0, x0, x1));
  const xTicks = stepsBetween(x0, x1, niceStep(x1 - x0, 6)).filter((v) => Math.abs(frame.px(v) - axisX) > 4);
  const yTicks = stepsBetween(y0, y1, niceStep(y1 - y0, 4)).filter((v) => Math.abs(frame.py(v) - axisY) > 4);
  const originShown = x0 <= 0 && x1 >= 0 && y0 <= 0 && y1 >= 0;
  const zero = () => 0;
  // The curves as short straight pieces on the page, for keeping labels off them.
  const curveLinesOf: [Pt, Pt][][] = curves.map((f) => {
    const pts: Pt[] = Array.from({ length: 61 }, (_, i) => x0 + ((x1 - x0) * i) / 60)
      .map((x): Pt => [frame.px(x), frame.py(f(x))])
      .filter(([, y]) => Number.isFinite(y) && y > PLOT.top - 20 && y < PLOT.bottom + 20);
    return pts.slice(1).map((q, i): [Pt, Pt] => [pts[i], q]);
  });
  const curveLines = curveLinesOf.flat();

  const shade = d.shade ?? (d.revolve ? { from: x0, to: x1, curve: 0 } : undefined);
  const shadeTop = shade ? curves[shade.curve] ?? curves[0] : undefined;
  const shadeBottom = shade && shade.down !== undefined ? curves[shade.down] ?? zero : zero;
  const shadeSpot = shade && shadeTop ? shadeLabelSpot(shadeTop, d.revolve ? zero : shadeBottom, shade.from, shade.to, frame) : null;
  // Everything a label must keep off: the curves (and a solid's mirror image), the axes and the shaded area's name.
  const mirrorLines: [Pt, Pt][] = d.revolve ? curveLines.map(([a, b]): [Pt, Pt] => [[a[0], 2 * axisY - a[1]], [b[0], 2 * axisY - b[1]]]) : [];
  const shadeWidth = (shade?.label?.length ?? 0) * 9;
  // The tick numbers, as lines along their lettering, so no label lands on an axis number.
  const xTickY = d.revolve ? PLOT.bottom + 20 : axisY + 20;
  const tickLines: [Pt, Pt][] = [
    ...xTicks.map((v): [Pt, Pt] => {
      const half = shown(v).length * 3.6;
      return [[frame.px(v) - half, xTickY - 5], [frame.px(v) + half, xTickY - 5]];
    }),
    ...yTicks.map((v): [Pt, Pt] => [[axisX - 9 - shown(v).length * 7.2, frame.py(v)], [axisX - 9, frame.py(v)]]),
  ];
  // A solid's end face on the right, which a curve's name would otherwise cross.
  const endFace: [Pt, Pt][] = [];
  if (d.revolve && shade && shadeTop) {
    const cx = frame.px(shade.to);
    const r = Math.abs(frame.py(Math.abs(shadeTop(shade.to))) - axisY);
    const rx = Math.max(5, r * 0.26);
    if (Number.isFinite(r)) endFace.push([[cx - rx, axisY - r], [cx - rx, axisY + r]], [[cx + rx, axisY - r], [cx + rx, axisY + r]], [[cx - rx, axisY - r], [cx + rx, axisY - r]]);
  }
  const obstacles: [Pt, Pt][] = [
    ...tickLines,
    ...endFace,
    ...curveLines,
    ...mirrorLines,
    [[PLOT.left, axisY], [PLOT.right, axisY]],
    [[axisX, PLOT.top], [axisX, PLOT.bottom]],
    ...(shadeSpot && shade?.label ? [[[shadeSpot[0] - shadeWidth / 2, shadeSpot[1] - 6], [shadeSpot[0] + shadeWidth / 2, shadeSpot[1] - 6]] as [Pt, Pt]] : []),
  ];
  // Marked points are labelled first. Every point's dashed guides are known before any label goes down, and each
  // label then keeps off the ones placed before it. Two points closer than a label's height share one label.
  const points = d.points ?? [];
  const screen = points.map((p): Pt => [frame.px(p.x), frame.py(p.y)]);
  const leaderOf = screen.map((s, i) => screen.findIndex((t, j) => j < i && Math.hypot(t[0] - s[0], t[1] - s[1]) < 20));
  const guides: [Pt, Pt][] = screen.flatMap(([sx, sy]): [Pt, Pt][] => [[[sx - 4, sy], [sx + 4, sy]], [[sx, sy], [sx, axisY]], [[sx, sy], [axisX, sy]]]);
  const placedPointLabels: [Pt, Pt][] = [];
  const pointMarks = points.map((p, i) => {
    const [sx, sy] = screen[i];
    const followers = points.filter((_, j) => leaderOf[j] === i);
    const text = [p, ...followers].map((q) => ctx.found[q.ref ?? ""] ?? q.label).join(" · ");
    if (leaderOf[i] >= 0) return { sx, sy, spot: null, text, refId: undefined as string | undefined };
    const onYAxis = Math.abs(sx - axisX) < 4;
    const onXAxis = Math.abs(sy - axisY) < 4;
    // Above the point first; a point on an axis looks up and away from that axis's numbers.
    const choices = onXAxis
      ? [
          { x: sx + 9, y: sy - 26, anchor: "start" as const },
          { x: sx - 14, y: sy - 34, anchor: "end" as const },
          { x: sx + 9, y: sy - 10, anchor: "start" as const },
          { x: sx - 9, y: sy - 10, anchor: "end" as const },
        ]
      : onYAxis
        ? [
            { x: sx + 9, y: sy - 10, anchor: "start" as const },
            { x: sx + 9, y: sy - 26, anchor: "start" as const },
            { x: sx + 12, y: sy + 6, anchor: "start" as const },
            ...(sy <= axisY - 30 ? [{ x: sx + 9, y: sy + 22, anchor: "start" as const }] : []),
          ]
        : [
            { x: sx + 9, y: sy - 10, anchor: "start" as const },
            { x: sx - 9, y: sy - 10, anchor: "end" as const },
            { x: sx + 9, y: sy + 22, anchor: "start" as const },
            { x: sx - 9, y: sy + 22, anchor: "end" as const },
            { x: sx + 12, y: sy + 6, anchor: "start" as const },
            { x: sx + 9, y: sy - 30, anchor: "start" as const },
            { x: sx - 9, y: sy - 30, anchor: "end" as const },
            { x: sx + 9, y: sy + 42, anchor: "start" as const },
          ];
    const spot = nearestRoomy(choices, text, 17, [...obstacles, ...curveLines, ...guides, ...placedPointLabels]);
    const [left, , right] = labelSpan(spot.x, spot.y, text, 17, spot.anchor);
    placedPointLabels.push([left, right]);
    // A merged label carries the asked point's ref, the one the solution will light.
    const refId = [p, ...followers].reverse().find((q) => q.ref)?.ref;
    return { sx, sy, spot, text, refId };
  });
  const pointLines: [Pt, Pt][] = [...guides, ...placedPointLabels];
  // Straight pieces between two points (a path, a ramp, a zip wire), and the place each one's name goes.
  const segments = (d.segments ?? []).map((seg) => {
    const a: Pt = [frame.px(seg.from[0]), frame.py(seg.from[1])];
    const b: Pt = [frame.px(seg.to[0]), frame.py(seg.to[1])];
    // Lettering reads left to right, so the name is turned with the piece but never upside down.
    const [p, q] = a[0] <= b[0] ? [a, b] : [b, a];
    const degrees = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const normal: Pt = [(q[1] - p[1]) / length, -(q[0] - p[0]) / length];
    const along = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    return { seg, a, b, degrees, normal, along };
  });
  const segmentLines: [Pt, Pt][] = segments.map(({ a, b }) => [a, b]);
  // The curves' names, each placed clear of those already placed.
  const placedNames: [Pt, Pt][] = [];
  const curveNames = d.curves.map((c, i) => {
    if (!c.label) return null;
    const text = ctx.found[c.ref ?? ""] ?? c.label;
    // Above the curve first, then below; a name must sit nearer its own curve than any other, or it labels the wrong one.
    const nearest = (pt: Pt, lines: [Pt, Pt][]) => Math.min(Infinity, ...lines.map(([a, b]) => distanceToSegment(pt, a, b)));
    const others = curveLinesOf.filter((_, j) => j !== i).flat();
    const choices = [-12, 24].flatMap((dy) =>
      [0.62, 0.78, 0.46, 0.88, 0.3, 0.95].flatMap((share) => {
        const x = x0 + (x1 - x0) * share;
        const y = frame.py(curves[i](x));
        if (!Number.isFinite(y) || y < PLOT.top - 2 || y > PLOT.bottom + 2) return [];
        // The label's own place must be on the plot, not just the curve under it.
        const spot = { x: frame.px(x) + 6, y: y + dy, anchor: "start" as const };
        if (spot.y < PLOT.top + 12 || spot.y > PLOT.bottom - 4) return [];
        const middle = labelSpan(spot.x, spot.y, text, 17, "start")[1];
        return nearest(middle, curveLinesOf[i]) < nearest(middle, others) ? [spot] : [];
      }),
    );
    if (!choices.length) return null;
    const spot = nearestRoomy(choices, text, 17, [...obstacles, ...pointLines, ...segmentLines, ...placedNames]);
    const [left, , right] = labelSpan(spot.x, spot.y, text, 17, spot.anchor);
    placedNames.push([left, right]);
    return spot;
  });
  // Each piece's name sits along it, near the middle if there is room, on whichever side is clearer of everything placed so far.
  const segmentNames = segments.map(({ seg, along, normal, degrees }, i) => {
    if (!seg.label) return null;
    const text = ctx.found[seg.ref ?? ""] ?? seg.label;
    const sides = [0.5, 0.32, 0.68, 0.22, 0.78].flatMap((t) => {
      const [mx, my] = along(t);
      return [1, -1].map((side) => ({ x: mx + normal[0] * 12 * side, y: my + normal[1] * 12 * side + (side > 0 ? 0 : 10), anchor: "middle" as const }));
    });
    const others = [...obstacles, ...pointLines, ...placedNames, ...segmentLines.filter((_, j) => j !== i)];
    const spot = roomiest(sides, text, 17, others);
    const [left, , right] = labelSpan(spot.x, spot.y, text, 17, "middle");
    placedNames.push([left, right]);
    return { ...spot, degrees };
  });

  return (
    <>
      <defs>
        <clipPath id={clipId}>
          <rect x={PLOT.left} y={PLOT.top - 6} width={PLOT.right - PLOT.left + 4} height={PLOT.bottom - PLOT.top + 12} />
        </clipPath>
      </defs>

      {/* The squared paper behind the plot, very faint, one line per tick. */}
      <Ink d={xTicks.map((v) => `M${r1(frame.px(v))} ${PLOT.top}V${PLOT.bottom}`).join("") + yTicks.map((v) => `M${PLOT.left} ${r1(frame.py(v))}H${PLOT.right}`).join("")} width={0.8} strokeOpacity={0.12} />

      <g clipPath={`url(#${clipId})`}>
        {shade && shadeTop && !d.revolve && <ShadedArea top={shadeTop} bottom={shadeBottom} from={shade.from} to={shade.to} frame={frame} />}
        {shade && shadeTop && d.revolve && <Solid top={shadeTop} bottom={shade.down !== undefined ? shadeBottom : undefined} from={shade.from} to={shade.to} frame={frame} axisY={axisY} />}
        {curves.map((f, i) => (
          <path key={i} d={plotPath(f, x0, x1, frame)} fill="none" stroke={lineColour(CURVE_COLOURS[i % CURVE_COLOURS.length])} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={d.curves[i].dashed ? "8 6" : undefined} />
        ))}
        {d.tangent && curves[d.tangent.curve] && <Tangent f={curves[d.tangent.curve]} at={d.tangent.at} frame={frame} />}
      </g>

      {/* Axes with arrowheads, ticks and their numbers. */}
      <Arrow from={[PLOT.left - 6, axisY]} to={[PLOT.right + 14, axisY]} width={1.6} head={8} />
      <Arrow from={[axisX, PLOT.bottom + 6]} to={[axisX, PLOT.top - 16]} width={1.6} head={8} />
      <Ink d={xTicks.map((v) => `M${r1(frame.px(v))} ${r1(axisY - 4)}v8`).join("") + yTicks.map((v) => `M${r1(axisX - 4)} ${r1(frame.py(v))}h8`).join("")} width={1.2} />
      {xTicks.map((v) => (
        <text key={`x${v}`} x={r1(frame.px(v))} y={r1(d.revolve ? PLOT.bottom + 20 : axisY + 20)} textAnchor="middle" fontSize={14} className={styles.diagramText} opacity={0.8}>
          {shown(v)}
        </text>
      ))}
      {yTicks.map((v) => (
        <text key={`y${v}`} x={r1(axisX - 9)} y={r1(frame.py(v) + 5)} textAnchor="end" fontSize={14} className={styles.diagramText} opacity={0.8}>
          {shown(v)}
        </text>
      ))}
      {originShown && !d.revolve && (
        <text x={r1(axisX - 8)} y={r1(axisY + 18)} textAnchor="end" fontSize={14} className={styles.diagramText} opacity={0.8}>
          0
        </text>
      )}
      {/* The x axis is named under its numbers at the far end, where points and curves seldom reach. */}
      <Label x={PLOT.right + 14} y={(d.revolve ? PLOT.bottom : axisY) + 38} text={d.x.label} ctx={ctx} anchor="end" size={16} halo />
      <Label x={axisX + 12} y={PLOT.top - 10} text={d.y.label} ctx={ctx} anchor="start" size={17} halo />

      {shadeSpot && shade?.label && <Label x={shadeSpot[0]} y={shadeSpot[1]} text={shade.label} ctx={ctx} refId={shade.ref} size={18} halo />}

      {d.curves.map((c, i) => {
        const spot = curveNames[i];
        if (!spot || !c.label) return null;
        return <Label key={i} x={r1(spot.x)} y={r1(spot.y)} text={c.label} ctx={ctx} refId={c.ref} anchor="start" size={17} halo />;
      })}

      {segments.map(({ seg, a, b }, i) => (
        <g key={`s${i}`}>
          <path d={`M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`} fill="none" stroke={PIGMENT.ink} strokeWidth={2.2} strokeLinecap="round" strokeDasharray={seg.dashed ? "8 6" : undefined} />
          <Dot x={r1(a[0])} y={r1(a[1])} r={3.6} />
          <Dot x={r1(b[0])} y={r1(b[1])} r={3.6} />
        </g>
      ))}
      {segmentNames.map((spot, i) => {
        const seg = segments[i].seg;
        if (!spot || !seg.label) return null;
        return <Label key={`sn${i}`} x={r1(spot.x)} y={r1(spot.y)} text={seg.label} ctx={ctx} refId={seg.ref} size={17} rotate={r1(spot.degrees)} halo />;
      })}

      {d.tangent && curves[d.tangent.curve] && <TangentMark f={curves[d.tangent.curve]} t={d.tangent} frame={frame} ctx={ctx} lines={[...obstacles, ...curveLines, ...pointLines, ...placedNames]} />}

      {pointMarks.map(({ sx, sy, spot, text, refId }, i) => (
        <g key={i}>
          <Ink d={`M${r1(sx)} ${r1(sy)}V${r1(axisY)}M${r1(sx)} ${r1(sy)}H${r1(axisX)}`} width={1.1} strokeDasharray="3 4" strokeOpacity={0.55} />
          <circle cx={r1(sx)} cy={r1(sy)} r={4.2} fill={PIGMENT.paper} stroke={PIGMENT.ink} strokeWidth={1.8} />
          {/* A label lifted well clear of its point gets a short leader back to it. */}
          {spot && Math.abs(spot.y - 6 - sy) > 18 && <Ink d={`M${r1(sx)} ${r1(sy - 5)}L${r1(spot.x + (spot.anchor === "end" ? 2 : -2))} ${r1(spot.y + 2)}`} width={0.9} strokeOpacity={0.5} />}
          {spot && <Label x={r1(spot.x)} y={r1(spot.y)} text={text} ctx={ctx} refId={refId} anchor={spot.anchor} size={17} halo />}
        </g>
      ))}
    </>
  );
}

function ShadedArea({ top, bottom, from, to, frame }: { top: (x: number) => number; bottom: (x: number) => number; from: number; to: number; frame: Frame }) {
  const band = bandPath(top, bottom, from, to, frame);
  const edge = (x: number) => `M${r1(frame.px(x))} ${r1(clamp(frame.py(bottom(x)), PLOT.top, PLOT.bottom))}V${r1(clamp(frame.py(top(x)), PLOT.top, PLOT.bottom))}`;
  return (
    <>
      <Wash color="sky" opacity={0.5} d={band} shift={0.6} />
      {/* A few light hatch strokes, the way an area is marked by hand. */}
      <Ink d={hatch(top, bottom, from, to, frame)} width={0.9} strokeOpacity={0.28} />
      <Ink d={edge(from) + edge(to)} width={1.2} strokeDasharray="4 4" strokeOpacity={0.7} />
    </>
  );
}

/** Slanted hatch strokes across the band between two curves. */
function hatch(top: (x: number) => number, bottom: (x: number) => number, from: number, to: number, frame: Frame) {
  const left = frame.px(from);
  const right = frame.px(to);
  let d = "";
  for (let sx = left + 9; sx < right - 4; sx += 13) {
    const x = frame.x0 + ((sx - PLOT.left) / (PLOT.right - PLOT.left)) * (frame.x1 - frame.x0);
    const a = clamp(frame.py(top(x)), PLOT.top, PLOT.bottom);
    const b = clamp(frame.py(bottom(x)), PLOT.top, PLOT.bottom);
    const hi = Math.min(a, b) + 3;
    const lo = Math.max(a, b) - 3;
    if (lo - hi > 8) d += `M${r1(sx - 4)} ${r1(lo)}L${r1(sx + 4)} ${r1(hi)}`;
  }
  return d;
}

/**
 * The solid the shaded area sweeps turning about the x axis: the curve and its
 * mirror image, a washed body, an end face we look into on the right and the
 * far end on the left with its hidden half dashed. A `bottom` curve makes it a
 * washer, its hole drawn dashed inside.
 */
function Solid({ top, bottom, from, to, frame, axisY }: { top: (x: number) => number; bottom?: (x: number) => number; from: number; to: number; frame: Frame; axisY: number }) {
  const outer = (x: number) => Math.abs(top(x));
  const mirror = (x: number) => -outer(x);
  const body = bandPath(outer, mirror, from, to, frame);
  const radius = (x: number) => Math.abs(frame.py(outer(x)) - axisY);
  const end = (x: number, r: number) => {
    const cx = frame.px(x);
    const rx = Math.max(5, r * 0.26);
    return { cx, rx, full: `M${r1(cx)} ${r1(axisY - r)}A${r1(rx)} ${r1(r)} 0 1 1 ${r1(cx)} ${r1(axisY + r)}A${r1(rx)} ${r1(r)} 0 1 1 ${r1(cx)} ${r1(axisY - r)}Z`, near: `M${r1(cx)} ${r1(axisY - r)}A${r1(rx)} ${r1(r)} 0 0 0 ${r1(cx)} ${r1(axisY + r)}`, far: `M${r1(cx)} ${r1(axisY - r)}A${r1(rx)} ${r1(r)} 0 0 1 ${r1(cx)} ${r1(axisY + r)}` };
  };
  const left = end(from, radius(from));
  const right = end(to, radius(to));
  const inner = bottom ? (x: number) => Math.abs(bottom(x)) : undefined;
  return (
    <>
      <Wash color="sky" opacity={0.42} d={body} shift={0.6} />
      {/* Shading bands along the body so it reads as round, darker towards its lower edge. */}
      <Wash color="blue" opacity={0.16} pool={false} shift={0} d={bandPath((x) => -outer(x) * 0.35, mirror, from, to, frame)} />
      <Wash color="white" opacity={0.35} pool={false} shift={0} d={bandPath((x) => outer(x) * 0.72, (x) => outer(x) * 0.45, from, to, frame)} />
      <path d={plotPath(mirror, from, to, frame)} fill="none" stroke={PIGMENT.ink} strokeWidth={1.8} strokeLinecap="round" />
      {inner && (
        <>
          <path d={plotPath(inner, from, to, frame)} fill="none" stroke={PIGMENT.ink} strokeWidth={1.2} strokeDasharray="5 4" strokeOpacity={0.7} />
          <path d={plotPath((x) => -inner(x), from, to, frame)} fill="none" stroke={PIGMENT.ink} strokeWidth={1.2} strokeDasharray="5 4" strokeOpacity={0.7} />
        </>
      )}
      {radius(from) > 2 && (
        <>
          <Ink d={left.near} width={1.6} />
          <Ink d={left.far} width={1.2} strokeDasharray="4 4" strokeOpacity={0.6} />
        </>
      )}
      {radius(to) > 2 && (
        <>
          <Wash color="sky" opacity={0.55} d={right.full} shift={0} />
          <Ink d={right.full} width={1.7} />
        </>
      )}
      {/* The axis it turns about, with a curled arrow for the turning. */}
      <Ink d={`M${r1(right.cx + right.rx + 14)} ${r1(axisY - 12)}a8 12 0 1 1 0 24`} width={1.4} />
      <Ink d={`M${r1(right.cx + right.rx + 14)} ${r1(axisY + 12)}l-6 -2M${r1(right.cx + right.rx + 14)} ${r1(axisY + 12)}l-3 5`} width={1.4} />
    </>
  );
}

/** Where the shaded area's name goes: in the middle of the area when there is room, else just above it. */
function shadeLabelSpot(top: (x: number) => number, bottom: (x: number) => number, from: number, to: number, frame: Frame): Pt {
  const mid = (from + to) / 2;
  const a = clamp(frame.py(top(mid)), PLOT.top, PLOT.bottom);
  const b = clamp(frame.py(bottom(mid)), PLOT.top, PLOT.bottom);
  return [frame.px(mid), Math.abs(b - a) > 30 ? (a + b) / 2 + 6 : Math.min(a, b) - 12];
}

/** The slope of f at x, read off two close points either side. */
function slopeAt(f: (x: number) => number, x: number, span: number) {
  const h = span * 1e-4 || 1e-4;
  return (f(x + h) - f(x - h)) / (2 * h);
}

function tangentEnds(f: (x: number) => number, at: number, frame: Frame) {
  const span = frame.x1 - frame.x0;
  const m = slopeAt(f, at, span);
  const y = f(at);
  // A third of the plot each way, shortened where the line would leave the top or bottom.
  const reach = span * 0.3;
  const ends = [at - reach, at + reach].map((x): Pt => [x, y + m * (x - at)]);
  return { point: [at, y] as Pt, ends };
}

function Tangent({ f, at, frame }: { f: (x: number) => number; at: number; frame: Frame }) {
  const { ends } = tangentEnds(f, at, frame);
  const [a, b] = ends.map(([x, y]) => [frame.px(x), frame.py(y)]);
  return <path d={`M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`} stroke={lineColour("red")} strokeWidth={1.9} strokeLinecap="round" strokeDasharray="10 5" fill="none" />;
}

function TangentMark({ f, t, frame, ctx, lines }: { f: (x: number) => number; t: NonNullable<GraphData["tangent"]>; frame: Frame; ctx: Ctx; lines: [Pt, Pt][] }) {
  const { point, ends } = tangentEnds(f, t.at, frame);
  const sx = frame.px(point[0]);
  const sy = frame.py(point[1]);
  const text = ctx.found[t.ref ?? ""] ?? t.label ?? "";
  // The label goes by one end of the tangent, beyond the point, wherever it is clear of the curve and the axes;
  // the far end of the right half first, then the left, then partway along either half.
  const along = (k: number, share: number): Pt => [sx + (frame.px(ends[k][0]) - sx) * share, sy + (frame.py(ends[k][1]) - sy) * share];
  type Spot = { x: number; y: number; anchor: "start" | "end" };
  // Either side of the line at several places along each half, beyond the point first.
  const choices = [1, 0.8, 0.6, 0.4].flatMap((share) =>
    [1, 0].flatMap((k): Spot[] => {
      const [x, y] = along(k, share);
      const outward: Spot[] = k ? [{ x: x + 8, y: y + 6, anchor: "start" }, { x: x + 4, y: y - 10, anchor: "start" }] : [{ x: x - 8, y: y + 6, anchor: "end" }, { x: x - 4, y: y - 10, anchor: "end" }];
      const across: Spot[] = k ? [{ x: x - 8, y: y + 6, anchor: "end" }, { x: x - 4, y: y + 22, anchor: "end" }] : [{ x: x + 10, y: y + 6, anchor: "start" }, { x: x + 4, y: y + 22, anchor: "start" }];
      return [...outward, ...across];
    }),
  ).filter((c) => c.y > PLOT.top + 10 && c.y < PLOT.bottom - 4);
  const spot = t.label && choices.length ? nearestRoomy(choices, text, 17, lines) : null;
  return (
    <>
      <circle cx={r1(sx)} cy={r1(sy)} r={4.4} fill={PIGMENT.paper} stroke={lineColour("red")} strokeWidth={2} />
      {spot && t.label && <Label x={r1(spot.x)} y={r1(spot.y)} text={t.label} ctx={ctx} refId={t.ref} anchor={spot.anchor} size={17} halo />}
    </>
  );
}

/* ---------- Vectors ---------- */

const VECTOR_COLOURS: Pigment[] = ["blue", "green", "violet", "sienna"];

export function Vectors({ d, ctx }: { d: VectorsData; ctx: Ctx }) {
  const points: Pt[] = d.arrows.flatMap((a) => [a.from, a.to]);
  if (d.angle) points.push(d.angle.at);
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-9);
  const pad = span * 0.08;
  const minX = Math.min(...xs) - pad;
  const maxX = Math.max(...xs) + pad;
  const minY = Math.min(...ys) - pad;
  const maxY = Math.max(...ys) + pad;
  const scale = Math.min((DIAGRAM_W - 150) / (maxX - minX), (DIAGRAM_H - 64) / (maxY - minY));
  const offsetX = (DIAGRAM_W - (maxX - minX) * scale) / 2;
  const offsetY = (DIAGRAM_H - (maxY - minY) * scale) / 2;
  const at = ([x, y]: Pt): Pt => [offsetX + (x - minX) * scale, DIAGRAM_H - offsetY - (y - minY) * scale];

  // The squared paper: grid lines every nice step, out to the page edge.
  const step = niceStep(maxX - minX > maxY - minY ? maxX - minX : maxY - minY, 7) * scale;
  const origin = at([0, 0]);
  let grid = "";
  for (let x = origin[0] - Math.ceil(origin[0] / step) * step; x < DIAGRAM_W; x += step) if (x > 12) grid += `M${r1(x)} 8V${DIAGRAM_H - 8}`;
  for (let y = origin[1] - Math.ceil(origin[1] / step) * step; y < DIAGRAM_H; y += step) if (y > 6) grid += `M12 ${r1(y)}H${DIAGRAM_W - 12}`;

  // Each label sits beside its arrow, at the middle or a little either way, on whichever side has the most room
  // from the other arrows and the labels already placed.
  const segments: [Pt, Pt][] = d.arrows.map((a) => [at(a.from), at(a.to)]);
  // The angle's name is placed first, so the arrows' labels keep off it.
  const placed: [Pt, Pt][] = [];
  const angleSpot = d.angle ? angleLabelSpot(d.angle, at) : null;
  if (angleSpot && d.angle) {
    const [left, , right] = labelSpan(angleSpot[0], angleSpot[1] + 6, d.angle.label, 17, "middle");
    placed.push([left, right]);
  }
  const labelSpots = d.arrows.map((a, i) => {
    const [p, q] = segments[i];
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const nx = -(q[1] - p[1]) / length;
    const ny = (q[0] - p[0]) / length;
    const text = ctx.found[a.ref ?? ""] ?? a.label;
    const choices = [0.5, 0.35, 0.65].flatMap((t) =>
      [1, -1].map((side) => {
        const x = p[0] + (q[0] - p[0]) * t + nx * side * 15;
        const y = p[1] + (q[1] - p[1]) * t + ny * side * 15 + 6 + ny * side * 4;
        const ax = nx * side;
        return { x, y, anchor: (ax > 0.35 ? "start" : ax < -0.35 ? "end" : "middle") as "start" | "middle" | "end" };
      }),
    );
    // A label must sit nearer its own arrow than any other, or it reads as naming the wrong one.
    const nearest = (pt: Pt, lines: [Pt, Pt][]) => Math.min(Infinity, ...lines.map(([s, e]) => distanceToSegment(pt, s, e)));
    const others = segments.filter((_, j) => j !== i);
    const own = choices.filter((c) => {
      const middle = labelSpan(c.x, c.y, text, 18, c.anchor)[1];
      return nearest(middle, [segments[i]]) < nearest(middle, others);
    });
    const spot = roomiest(own.length ? own : choices, text, 18, [...segments, ...placed]);
    const width = text.length * 9;
    const left = spot.anchor === "start" ? spot.x : spot.anchor === "end" ? spot.x - width : spot.x - width / 2;
    placed.push([[left, spot.y - 6], [left + width, spot.y - 6]]);
    return spot;
  });

  let colourIndex = 0;
  return (
    <>
      <Ink d={grid} width={0.8} strokeOpacity={0.13} />
      {d.angle && <AngleArc a={d.angle} at={at} ctx={ctx} />}
      {d.arrows.map((a, i) => {
        const color: Pigment = a.resultant ? "red" : VECTOR_COLOURS[colourIndex++ % VECTOR_COLOURS.length];
        return <Arrow key={i} from={at(a.from)} to={at(a.to)} color={color} width={a.resultant ? 3.2 : 2.3} head={a.resultant ? 12 : 10} dashed={a.dashed} opacity={a.dashed ? 0.8 : 1} />;
      })}
      {labelSpots.map((spot, i) => (
        <Label key={i} x={spot.x} y={spot.y} text={d.arrows[i].label} ctx={ctx} refId={d.arrows[i].ref} anchor={spot.anchor} size={d.arrows[i].resultant ? 19 : 18} halo />
      ))}
      {points.length > 0 && <circle cx={r1(at(d.arrows[0]?.from ?? points[0])[0])} cy={r1(at(d.arrows[0]?.from ?? points[0])[1])} r={3.4} fill={PIGMENT.ink} />}
    </>
  );
}

/** Where an angle's name sits: in its mouth, further out along the middle when the angle is narrow. */
function angleLabelSpot(a: NonNullable<VectorsData["angle"]>, at: (p: Pt) => Pt): Pt {
  const [cx, cy] = at(a.at);
  const sweep = a.to - a.from;
  const mid = (((a.from + a.to) / 2) * Math.PI) / 180;
  const reach = 34 + 22 + Math.max(0, 30 - Math.abs(sweep)) * 1.4;
  return [cx + Math.cos(mid) * reach, cy - Math.sin(mid) * reach];
}

function AngleArc({ a, at, ctx }: { a: NonNullable<VectorsData["angle"]>; at: (p: Pt) => Pt; ctx: Ctx }) {
  const [cx, cy] = at(a.at);
  const r = 34;
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const point = (deg: number, radius: number): Pt => [cx + Math.cos(rad(deg)) * radius, cy - Math.sin(rad(deg)) * radius];
  const sweep = a.to - a.from;
  const [sx, sy] = point(a.from, r);
  const [ex, ey] = point(a.to, r);
  const large = Math.abs(sweep) > 180 ? 1 : 0;
  // Counter-clockwise on paper is the negative sweep direction once y points down.
  const flag = sweep > 0 ? 0 : 1;
  const arc = `M${r1(sx)} ${r1(sy)}A${r} ${r} 0 ${large} ${flag} ${r1(ex)} ${r1(ey)}`;
  const [lx, ly] = angleLabelSpot(a, at);
  const [fx, fy] = point(a.from, r + 26);
  return (
    <>
      <Wash color="lemon" opacity={0.55} pool={false} shift={0} d={`M${r1(cx)} ${r1(cy)}L${r1(sx)} ${r1(sy)}A${r} ${r} 0 ${large} ${flag} ${r1(ex)} ${r1(ey)}Z`} />
      <Ink d={`M${r1(cx)} ${r1(cy)}L${r1(fx)} ${r1(fy)}`} width={1.2} strokeDasharray="4 4" strokeOpacity={0.6} />
      <Ink d={arc} width={1.5} />
      <Label x={lx} y={ly + 6} text={a.label} ctx={ctx} refId={a.ref} size={17} halo />
    </>
  );
}
