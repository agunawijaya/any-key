"use client";

import type { ReactNode } from "react";
import { clockTime, money, shown } from "@/lib/wombats/numbers";
import type { Diagram as DiagramData } from "@/lib/wombats/types";
import { unitInfo, type UnitId } from "@/lib/wombats/units";
import { Ink, Wash } from "../art/ink";
import styles from "./Book.module.css";
import { Arrow, DIAGRAM_H, DIAGRAM_W, DimensionLine, Label, clamp, lineColour, r1, type Ctx, type Pt } from "./DiagramKit";
import { Chart, Matrix, Tree } from "./DiagramChance";
import { Heat, Pipe, Tank } from "./DiagramFlow";
import { FractionBars, Similar, Solid } from "./DiagramShapes";
import { Graph, Vectors } from "./DiagramGraph";
import { Circuit, Forces } from "./DiagramPhysics";
import { Track, Wave } from "./DiagramWaves";

/*
 * The diagram page: a clean technical drawing in the book's ink, labelled
 * with the problem's numbers. `lit` names the quantities the worked solution
 * is talking about, which glow under a highlighter; `found` gives values the
 * solution has worked out, which replace their question marks.
 */

export { DIAGRAM_H, DIAGRAM_W };

type Props = { diagram: DiagramData; lit?: Set<string>; found?: Record<string, string>; label: string };

export function Diagram({ diagram, lit = new Set(), found = {}, label }: Props) {
  const ctx: Ctx = { lit, found };
  return (
    <svg viewBox={`0 0 ${DIAGRAM_W} ${DIAGRAM_H}`} className={styles.diagram} role="img" aria-label={label}>
      {draw(diagram, ctx)}
    </svg>
  );
}

const unitText = (unit: UnitId) => unitInfo(unit).symbol || "";

function draw(d: DiagramData, ctx: Ctx): ReactNode {
  switch (d.kind) {
    case "bar":
      return <BarModel d={d} ctx={ctx} />;
    case "number-line":
      return <NumberLine d={d} ctx={ctx} />;
    case "clock":
      return <Clocks d={d} />;
    case "coins":
      return <Coins d={d} />;
    case "fraction":
      return d.bars?.length ? <FractionBars d={d} ctx={ctx} /> : <FractionBar d={d} />;
    case "similar":
      return <Similar d={d} ctx={ctx} />;
    case "solid":
      return <Solid d={d} ctx={ctx} />;
    case "tank":
      return <Tank d={d} ctx={ctx} />;
    case "measure":
      return <Measure d={d} />;
    case "pattern":
      return <Pattern d={d} />;
    case "rectangle":
      return <Rectangle d={d} ctx={ctx} />;
    case "triangle":
      return <Triangle d={d} ctx={ctx} />;
    case "box":
      return <Cuboid d={d} ctx={ctx} />;
    case "angle":
      return <Angles d={d} ctx={ctx} />;
    case "ratio":
      return <RatioBars d={d} ctx={ctx} />;
    case "percent":
      return <PercentBar d={d} ctx={ctx} />;
    case "thermometer":
      return <Thermometer d={d} />;
    case "map":
      return <MapScale d={d} />;
    case "circle":
      return <Circle d={d} ctx={ctx} />;
    case "l-shape":
      return <LShape d={d} ctx={ctx} />;
    case "graph":
      return <Graph d={d} ctx={ctx} />;
    case "vectors":
      return <Vectors d={d} ctx={ctx} />;
    case "circuit":
      return <Circuit d={d} ctx={ctx} />;
    case "forces":
      return <Forces d={d} ctx={ctx} />;
    case "heat":
      return <Heat d={d} ctx={ctx} />;
    case "pipe":
      return <Pipe d={d} ctx={ctx} />;
    case "wave":
      return <Wave d={d} ctx={ctx} />;
    case "tree":
      return <Tree d={d} ctx={ctx} />;
    case "chart":
      return <Chart d={d} ctx={ctx} />;
    case "matrix":
      return <Matrix d={d} ctx={ctx} />;
    case "track":
      return <Track d={d} ctx={ctx} />;
  }
}

/* ---------- Bar model ---------- */

function BarModel({ d, ctx }: { d: Extract<DiagramData, { kind: "bar" }>; ctx: Ctx }) {
  const left = 40;
  const width = 440;
  // With a part asked, drawing the parts to size would show the answer, so they share the bar equally.
  const sizes = typeof d.unknown === "number" ? d.parts.map(() => 1) : d.parts.map((p) => p.value);
  const total = typeof d.unknown === "number" ? sizes.length : d.whole?.value ?? sizes.reduce((n, v) => n + v, 0);
  const scale = width / Math.max(total, 1e-9);
  const starts = sizes.map((_, i) => left + sizes.slice(0, i).reduce((n, v) => n + v * scale, 0));
  const colours = ["sky", "rose", "lemon", "sap"] as const;
  return (
    <>
      {d.parts.map((p, i) => {
        const w = sizes[i] * scale;
        const x = starts[i];
        return (
          <g key={i}>
            <Wash color={colours[i % colours.length]} opacity={0.55} d={`M${x} 110h${w}v56H${x}z`} shift={0.8} />
            <Ink d={`M${x} 110h${w}v56H${x}z`} width={1.6} />
            {/* A label too wide for its part hangs under the bar on a short leader, alternate ones a row lower. */}
            {p.label && p.label.length * 20 * 0.44 + 10 > w - 4 ? (
              <>
                <Ink d={`M${r1(x + w / 2)} 168v${i % 2 ? 26 : 8}`} width={1} strokeOpacity={0.55} />
                <Label x={r1(x + w / 2)} y={i % 2 ? 212 : 194} text={p.label} ctx={ctx} refId={p.ref} size={16} halo />
              </>
            ) : (
              (p.label || i === 0) && <Label x={x + w / 2} y={146} text={p.label} ctx={ctx} refId={p.ref} size={20} />
            )}
          </g>
        );
      })}
      {d.whole && (
        <>
          <Ink d={`M${left} 92v-10h${width}v10M${left + width / 2} 82v-10`} width={1.5} />
          <Label x={left + width / 2} y={62} text={d.whole.label} ctx={ctx} refId={d.whole.ref} size={22} />
        </>
      )}
    </>
  );
}

/* ---------- Number line ---------- */

function NumberLine({ d, ctx }: { d: Extract<DiagramData, { kind: "number-line" }>; ctx: Ctx }) {
  const left = 40;
  const width = 440;
  const at = (v: number) => left + ((v - d.from) / (d.to - d.from || 1)) * width;
  return (
    <>
      <Ink d={`M${left - 10} 160H${left + width + 10}M${left + width + 2} 154l8 6-8 6`} width={1.8} />
      {d.marks.map((m, i) => (
        <g key={i}>
          <Ink d={`M${at(m.at)} 152v16`} width={1.6} />
          <Label x={at(m.at)} y={196} text={m.label} ctx={ctx} refId={m.ref} size={17} />
        </g>
      ))}
      {d.jumps.map((j, i) => {
        const a = at(j.from);
        const b = at(j.to);
        const mid = (a + b) / 2;
        const rise = Math.min(70, Math.abs(b - a) * 0.5 + 20);
        return (
          <g key={i}>
            <Ink d={`M${a} 150Q${mid} ${150 - rise * 2} ${b} 150`} width={1.6} />
            <Ink d={`M${b - 7} 141l7 9 3-11`} width={1.4} />
            <Label x={mid} y={150 - rise - 8} text={j.label} ctx={ctx} size={17} />
          </g>
        );
      })}
    </>
  );
}

/* ---------- Clocks ---------- */

function ClockFace({ cx, cy, r, minutes, caption }: { cx: number; cy: number; r: number; minutes: number; caption: string }) {
  const m = minutes % 60;
  const h = (minutes / 60) % 12;
  const hand = (turns: number, length: number) => `M${cx} ${cy}L${cx + Math.sin(turns * 2 * Math.PI) * length} ${cy - Math.cos(turns * 2 * Math.PI) * length}`;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * 2 * Math.PI;
    return `M${cx + Math.sin(a) * r * 0.82} ${cy - Math.cos(a) * r * 0.82}L${cx + Math.sin(a) * r * 0.94} ${cy - Math.cos(a) * r * 0.94}`;
  }).join("");
  return (
    <g>
      <Wash color="white" opacity={0.8} d={`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`} />
      <Ink d={`M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`} width={2} />
      <Ink d={ticks} width={1.4} />
      <Ink d={hand(h / 12, r * 0.5)} width={3} />
      <Ink d={hand(m / 60, r * 0.78)} width={1.8} />
      <text x={cx} y={cy + r + 26} textAnchor="middle" className={styles.diagramText} fontSize={18}>
        {caption}
      </text>
    </g>
  );
}

function Clocks({ d }: { d: Extract<DiagramData, { kind: "clock" }> }) {
  if (d.end === undefined) return <ClockFace cx={260} cy={110} r={80} minutes={d.start} caption={clockTime(d.start)} />;
  return (
    <>
      <ClockFace cx={130} cy={105} r={72} minutes={d.start} caption={clockTime(d.start)} />
      <ClockFace cx={390} cy={105} r={72} minutes={d.end} caption={clockTime(d.end)} />
      <Ink d="M220 100c26-20 54-20 80 0M292 92l8 8-11 3" width={1.6} />
      {d.elapsed && (
        <text x={260} y={66} textAnchor="middle" className={styles.diagramText} fontSize={18}>
          {d.elapsed}
        </text>
      )}
    </>
  );
}

/* ---------- Money ---------- */

function Coins({ d }: { d: Extract<DiagramData, { kind: "coins" }> }) {
  return (
    <>
      <Wash color="sap" opacity={0.4} d="M40 70h200v100H40z" />
      <Ink d="M40 70h200v100H40zM60 90a20 20 0 1 0 .1 0M220 150a20 20 0 1 0 .1 0" width={1.6} />
      <text x={140} y={130} textAnchor="middle" className={styles.diagramText} fontSize={28}>
        {money(d.paid, d.currency, true)}
      </text>
      <text x={140} y={200} textAnchor="middle" className={styles.diagramText} fontSize={17}>
        paid
      </text>
      <Wash color="lemon" opacity={0.6} d="M300 80l140 0 20 40-20 40-140 0z" />
      <Ink d="M300 80h140l20 40-20 40H300zM320 120a6 6 0 1 0 .1 0" width={1.6} />
      <text x={385} y={130} textAnchor="middle" className={styles.diagramText} fontSize={26}>
        {money(d.cost, d.currency, true)}
      </text>
      <text x={385} y={200} textAnchor="middle" className={styles.diagramText} fontSize={17}>
        price
      </text>
    </>
  );
}

/* ---------- Fractions ---------- */

function FractionBar({ d }: { d: Extract<DiagramData, { kind: "fraction" }> }) {
  const left = 50;
  const width = 420;
  const w = width / d.parts;
  return (
    <>
      {Array.from({ length: d.parts }, (_, i) => (
        <g key={i}>
          {i < d.shaded && <Wash color="orange" opacity={0.55} d={`M${left + i * w} 90h${w}v60H${left + i * w}z`} shift={0.6} />}
          <Ink d={`M${left + i * w} 90h${w}v60H${left + i * w}z`} width={1.5} />
        </g>
      ))}
      <text x={260} y={200} textAnchor="middle" className={styles.diagramText} fontSize={22}>
        {d.shaded}/{d.parts}
        {d.of !== undefined ? ` of ${shown(d.of)}` : ""}
      </text>
    </>
  );
}

/* ---------- Measuring ---------- */

function Measure({ d }: { d: Extract<DiagramData, { kind: "measure" }> }) {
  const unit = unitText(d.unit);
  if (d.tool === "ruler") {
    const left = 40;
    const width = 440;
    const steps = 10;
    const ticks = Array.from({ length: steps + 1 }, (_, i) => `M${left + (i * width) / steps} 120v${i % 5 === 0 ? 22 : 12}`).join("");
    const reach = left + (Math.min(d.value, d.max) / d.max) * width;
    return (
      <>
        <Wash color="lemon" opacity={0.55} d={`M${left - 10} 100h${width + 20}v54H${left - 10}z`} />
        <Ink d={`M${left - 10} 100h${width + 20}v54H${left - 10}z${ticks}`} width={1.4} />
        <Wash color="red" opacity={0.6} pool={false} d={`M${left} 80h${reach - left}v10H${left}z`} />
        <text x={(left + reach) / 2} y={70} textAnchor="middle" className={styles.diagramText} fontSize={20}>
          {shown(d.value)} {unit}
        </text>
        <text x={left + width} y={186} textAnchor="end" className={styles.diagramText} fontSize={15}>
          0 to {shown(d.max)} {unit}
        </text>
      </>
    );
  }
  if (d.tool === "jug") {
    const level = 200 - (Math.min(d.value, d.max) / d.max) * 140;
    return (
      <>
        <Wash color="sky" opacity={0.6} d={`M190 ${level}h140v${200 - level}H190z`} />
        <Ink d="M180 50h160v160H180zM340 80c30 0 30 60 0 70M180 50l-14-10" width={1.8} />
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <Ink d={`M180 ${200 - f * 140}h18`} width={1.3} />
            <text x={204} y={205 - f * 140} className={styles.diagramText} fontSize={13}>
              {shown(d.max * f)}
            </text>
          </g>
        ))}
        <text x={260} y={236} textAnchor="middle" className={styles.diagramText} fontSize={18}>
          {shown(d.value)} {unit}
        </text>
      </>
    );
  }
  const angle = (Math.min(d.value, d.max) / d.max) * 270 - 135;
  return (
    <>
      <Wash color="stone" opacity={0.55} d="M170 200h180l-20-40H190z" />
      <Ink d="M170 200h180l-20-40H190zM260 160v-20" width={1.6} />
      <Ink d="M260 70a70 70 0 1 0 .1 0" width={1.8} transform="translate(0 0)" />
      <Ink d={`M260 140L${260 + Math.sin((angle * Math.PI) / 180) * 56} ${140 - Math.cos((angle * Math.PI) / 180) * 56}`} width={2.4} />
      <text x={260} y={236} textAnchor="middle" className={styles.diagramText} fontSize={18}>
        {shown(d.value)} {unit}
      </text>
    </>
  );
}

/* ---------- Patterns ---------- */

function Pattern({ d }: { d: Extract<DiagramData, { kind: "pattern" }> }) {
  const n = d.terms.length;
  const gap = 440 / n;
  return (
    <>
      {d.terms.map((t, i) => (
        <g key={i}>
          <Wash color={t === null ? "lemon" : "sky"} opacity={0.5} d={`M${50 + i * gap} 90h${gap - 16}v56H${50 + i * gap}z`} />
          <Ink d={`M${50 + i * gap} 90h${gap - 16}v56H${50 + i * gap}z`} width={1.5} />
          <text x={50 + i * gap + (gap - 16) / 2} y={126} textAnchor="middle" className={styles.diagramText} fontSize={22}>
            {t === null ? "?" : shown(t)}
          </text>
        </g>
      ))}
      {d.rule && (
        <text x={260} y={196} textAnchor="middle" className={styles.diagramText} fontSize={18}>
          {d.rule}
        </text>
      )}
    </>
  );
}

/* ---------- Shapes ---------- */

/** Fits a w × h shape into the diagram, keeping its proportions within reason. */
function fit(w: number, h: number, maxW = 330, maxH = 160) {
  const ratio = Math.max(0.3, Math.min(3.2, w / h));
  const width = ratio >= maxW / maxH ? maxW : maxH * ratio;
  return { width, height: width / ratio };
}

function Rectangle({ d, ctx }: { d: Extract<DiagramData, { kind: "rectangle" }>; ctx: Ctx }) {
  const { width, height } = fit(d.width, d.height);
  const x = (DIAGRAM_W - width) / 2;
  const y = (DIAGRAM_H - height) / 2 + 4;
  return (
    <>
      <Wash color="sap" opacity={0.4} d={`M${x} ${y}h${width}v${height}H${x}z`} />
      <Ink d={`M${x} ${y}h${width}v${height}H${x}z`} width={2} />
      <Ink d={`M${x} ${y - 14}h${width}M${x} ${y - 19}v10M${x + width} ${y - 19}v10M${x + width + 14} ${y}v${height}M${x + width + 9} ${y}h10M${x + width + 9} ${y + height}h10`} width={1.2} strokeOpacity={0.7} />
      {d.labels.width && <Label x={x + width / 2} y={y - 22} text={d.labels.width} ctx={ctx} refId={d.refs?.width} />}
      {d.labels.height && <Label x={x + width + 24} y={y + height / 2 + 6} text={d.labels.height} ctx={ctx} refId={d.refs?.height} anchor="start" />}
      {d.labels.inside && <Label x={x + width / 2} y={y + height / 2 + 7} text={d.labels.inside} ctx={ctx} refId={d.refs?.inside} size={22} />}
    </>
  );
}

type TriangleData = Extract<DiagramData, { kind: "triangle" }>;

/**
 * Where the corners A, B and C go, in drawing units with y up. Side a is
 * opposite A, b opposite B, c opposite C.
 *
 * A right triangle with no angles marked keeps the old picture: a along the
 * ground, b standing up at the left, the right angle at C between them. With
 * an angle marked (or an angle of depression) it is drawn the way a surveyor sees it: A on the ground at
 * the left, the side opposite it standing up at the right. Any other triangle
 * is built from its real sides and turned so its longest side (or the side
 * `base` names) is along the bottom.
 */
function triangleCorners(d: TriangleData): { A: Pt; B: Pt; C: Pt } {
  const a = Math.max(d.a, 1e-9);
  const b = Math.max(d.b, 1e-9);
  const c = Math.max(d.c, 1e-9);
  // An angle of depression is looked down from B, so it needs the surveyor's picture with B at the top.
  const surveyed = !!d.angles || !!d.depression;
  if (d.right && !surveyed && !d.base) return { C: [0, 0], B: [a, 0], A: [0, b] };
  if (d.right && !d.base) return { A: [0, 0], C: [b, 0], B: [b, a] };
  const sides = { a, b, c };
  const corners = { A: "a", B: "b", C: "c" } as const;
  const baseSide = d.base ?? (["a", "b", "c"] as const).reduce((m, k) => (sides[k] > sides[m] ? k : m), "a");
  // The base side runs from P (left) to Q (right); R, the corner opposite it, stands above.
  const order = { a: ["B", "C", "A"], b: ["C", "A", "B"], c: ["A", "B", "C"] }[baseSide] as ("A" | "B" | "C")[];
  const [P, Q, R] = order;
  const base = sides[baseSide];
  const fromP = sides[corners[Q]];
  const fromQ = sides[corners[P]];
  // A triangle whose sides cannot close is drawn as a gentle one so the page still shows something sensible.
  const across = Math.max(-base, Math.min(base * 2, (base * base + fromP * fromP - fromQ * fromQ) / (2 * base)));
  const up = Math.sqrt(Math.max(fromP * fromP - across * across, (base * 0.3) ** 2));
  const placed: Record<"A" | "B" | "C", Pt> = { A: [0, 0], B: [0, 0], C: [0, 0] };
  placed[P] = [0, 0];
  placed[Q] = [base, 0];
  placed[R] = [across, up];
  return placed;
}

function Triangle({ d, ctx }: { d: TriangleData; ctx: Ctx }) {
  const flat = triangleCorners(d);
  const peak = Math.max(flat.A[1], flat.B[1], flat.C[1]);
  // Upside down, a cone standing on its point: every height measured down from the top instead.
  const raw = d.flip ? { A: [flat.A[0], peak - flat.A[1]] as Pt, B: [flat.B[0], peak - flat.B[1]] as Pt, C: [flat.C[0], peak - flat.C[1]] as Pt } : flat;
  // A flipped right triangle is half a cone cut down its axis (the upright side); its mirror image completes the section.
  const coneTip = d.flip && d.right && !d.base ? (d.angles || d.depression ? "A" : "B") : null;
  const axisX = d.angles || d.depression ? raw.C[0] : 0;
  // The cone's axis is the upright side, whose label becomes the cone's height.
  const axisSide = coneTip === "B" ? "b" : coneTip === "A" ? "a" : null;
  const mirrored: Pt | null = coneTip ? [2 * axisX - raw[coneTip][0], raw[coneTip][1]] : null;
  const all = [raw.A, raw.B, raw.C, ...(mirrored ? [mirrored] : [])];
  const minX = Math.min(...all.map((p) => p[0]));
  const maxX = Math.max(...all.map((p) => p[0]));
  const maxY = Math.max(...all.map((p) => p[1]));
  // A stand gets its share of the height, but never so little it can't be seen nor so much the triangle shrinks away.
  const room = 170;
  const lift = d.stand ? Math.max(d.stand.height, 0) : 0;
  const standPx = d.stand ? clamp((lift / (lift + maxY || 1)) * room, 34, room * 0.45) : 0;
  const { width, height } = fit(maxX - minX, maxY, d.total ? 280 : 300, room - standPx);
  const sx = width / (maxX - minX || 1);
  const sy = height / (maxY || 1);
  const x0 = (DIAGRAM_W - width) / 2 - (d.total ? 30 : 10);
  const ground = 212;
  const y0 = ground - standPx;
  const at = ([x, y]: Pt): Pt => [r1(x0 + (x - minX) * sx), r1(y0 - y * sy)];
  const A = at(raw.A);
  const B = at(raw.B);
  const C = at(raw.C);
  const M = mirrored ? at(mirrored) : null;
  const middle: Pt = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3];
  const path = `M${A[0]} ${A[1]}L${B[0]} ${B[1]}L${C[0]} ${C[1]}z`;
  const outline: Pt[] = M && coneTip ? (coneTip === "B" ? [A, B, M] : [B, A, M]) : [A, B, C];
  const shape = `M${outline.map((p) => `${p[0]} ${p[1]}`).join("L")}z`;
  const rightAt = d.right ? C : null;
  const top = Math.min(A[1], B[1], C[1]);
  const farRight = Math.max(A[0], B[0], C[0]);
  // The whole height is measured beyond the upright side's own label, when it has one.
  const totalX = r1(farRight + (d.labels.a ? 64 : 36));
  const groundFrom = r1(Math.min(A[0], B[0], C[0]) - 70);
  const groundTo = r1(Math.max(farRight + 40, d.total ? totalX + 10 : 0));

  /** A side's label beside its middle, pushed out away from the triangle. */
  const sideLabel = (p: Pt, q: Pt, text: string | undefined, refId: string | undefined) => {
    if (!text) return null;
    const mid: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    let nx = -(q[1] - p[1]) / length;
    let ny = (q[0] - p[0]) / length;
    if ((mid[0] - middle[0]) * nx + (mid[1] - middle[1]) * ny < 0) [nx, ny] = [-nx, -ny];
    const anchor = nx > 0.4 ? "start" : nx < -0.4 ? "end" : "middle";
    // A long label that would run off the page goes inside the side instead, rather than losing letters.
    const lettering = text.length * 20 * 0.46;
    const x = mid[0] + nx * 14;
    const offLeft = anchor === "end" && x - lettering < 6;
    const offRight = anchor === "start" && x + lettering > DIAGRAM_W - 6;
    if (offLeft || offRight) return <Label x={r1(mid[0] - nx * 10)} y={mid[1] + 7} text={text} ctx={ctx} refId={refId} anchor={offLeft ? "start" : "end"} halo />;
    const kept = anchor === "middle" ? clamp(x, 6 + lettering / 2, DIAGRAM_W - 6 - lettering / 2) : x;
    return <Label x={r1(kept)} y={mid[1] + ny * 16 + 7} text={text} ctx={ctx} refId={refId} anchor={anchor} halo />;
  };

  return (
    <>
      {d.stand && <Stand at={A} ground={ground} kind={d.stand.what} />}
      {d.stand && (
        <>
          <Ink d={`M${groundFrom} ${ground}H${groundTo}`} width={1.8} />
          <Ink d={Array.from({ length: Math.floor((groundTo - groundFrom) / 16) }, (_, i) => `M${r1(groundFrom + 12 + i * 16)} ${ground + 2}l-7 8`).join("")} width={1} strokeOpacity={0.4} />
          {[B, C].filter((p) => Math.abs(p[1] - A[1]) < 1).map((p) => (
            <Ink key={p[0]} d={`M${p[0]} ${p[1]}V${ground}`} width={1.1} strokeDasharray="4 4" strokeOpacity={0.55} />
          ))}
          <DimensionLine from={[A[0] - (d.stand.what === "hand" || d.stand.what === "person" ? 44 : 24), ground]} to={[A[0] - (d.stand.what === "hand" || d.stand.what === "person" ? 44 : 24), A[1]]} />
          <Label x={A[0] - (d.stand.what === "hand" || d.stand.what === "person" ? 52 : 32)} y={r1((A[1] + ground) / 2 + 6)} text={d.stand.label} ctx={ctx} refId={d.stand.ref} anchor="end" size={18} halo />
        </>
      )}
      <Wash color="sky" opacity={0.4} d={shape} />
      {d.level && <Liquid outline={outline} level={d.level} bottom={Math.max(...outline.map((p) => p[1]))} top={Math.min(...outline.map((p) => p[1]))} ctx={ctx} />}
      <Ink d={shape} width={2} />
      {M && <Ink d={path} width={1.3} strokeDasharray="5 5" strokeOpacity={0.55} />}
      {rightAt && !M && <RightCorner at={rightAt} a={A} b={B} />}
      {d.angles && (["A", "B", "C"] as const).map((k) => {
        const text = d.angles?.[k];
        if (!text) return null;
        const corner = { A, B, C }[k];
        const [p, q] = { A: [B, C], B: [A, C], C: [A, B] }[k];
        return <AngleMark key={k} at={corner} p={p} q={q} text={text} refId={d.angleRefs?.[k]} ctx={ctx} square={d.right && k === "C"} />;
      })}
      {d.depression && <Depression at={B} toward={A} mark={d.depression} ctx={ctx} />}
      {axisSide !== "a" && sideLabel(B, C, d.labels.a, d.refs?.a)}
      {axisSide !== "b" && sideLabel(A, C, d.labels.b, d.refs?.b)}
      {axisSide && <ConeHeight apex={coneTip === "B" ? A : B} rim={Math.min(...outline.map((p) => p[1]))} left={Math.min(...outline.map((p) => p[0]))} text={d.labels[axisSide]} refId={d.refs?.[axisSide]} ctx={ctx} />}
      {sideLabel(A, B, d.labels.c, d.refs?.c)}
      {d.total && (
        <>
          <Ink d={`M${r1(farRight + 6)} ${top}H${totalX + 4}`} width={1} strokeDasharray="3 4" strokeOpacity={0.55} />
          <DimensionLine from={[totalX, ground]} to={[totalX, top]} />
          <Label x={totalX + 10} y={r1((top + ground) / 2 + 6)} text={d.total.label} ctx={ctx} refId={d.total.ref} anchor="start" size={19} halo />
        </>
      )}
    </>
  );
}

/** A cone's height, measured outside it on the left, from its point up to the rim. */
function ConeHeight({ apex, rim, left, text, refId, ctx }: { apex: Pt; rim: number; left: number; text?: string; refId?: string; ctx: Ctx }) {
  if (!text) return null;
  const x = r1(left - 22);
  return (
    <>
      <Ink d={`M${apex[0]} ${apex[1]}H${x - 4}`} width={1} strokeDasharray="3 4" strokeOpacity={0.55} />
      <DimensionLine from={[x, apex[1]]} to={[x, rim]} />
      <Label x={x - 8} y={r1((apex[1] + rim) / 2 + 6)} text={text} ctx={ctx} refId={refId} anchor="end" size={18} halo />
    </>
  );
}

/** The part of a shape below the screen height `y` (screen y grows downwards), cut straight across. */
function below(shape: Pt[], y: number): Pt[] {
  const out: Pt[] = [];
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length];
    if (p[1] >= y) out.push(p);
    if (p[1] >= y !== q[1] >= y) {
      const t = (y - p[1]) / (q[1] - p[1]);
      out.push([r1(p[0] + (q[0] - p[0]) * t), r1(y)]);
    }
  });
  return out;
}

/** Liquid standing in the shape up to a share of its height, its surface drawn across with the label at the end. */
function Liquid({ outline, level, bottom, top, ctx }: { outline: Pt[]; level: NonNullable<TriangleData["level"]>; bottom: number; top: number; ctx: Ctx }) {
  const y = r1(bottom - (bottom - top) * clamp(level.at, 0, 1));
  const water = below(outline, y);
  if (water.length < 3) return null;
  const across = water.filter((p) => Math.abs(p[1] - y) < 0.2).map((p) => p[0]);
  const left = Math.min(...across);
  const right = Math.max(...across);
  return (
    <>
      <Wash color="blue" opacity={0.45} d={`M${water.map((p) => `${p[0]} ${p[1]}`).join("L")}z`} shift={0} pool={false} />
      <Ink d={`M${left} ${y}H${right}`} width={1.8} stroke={lineColour("blue")} />
      <Ink d={`M${r1(left + (right - left) * 0.3)} ${y + 6}h10M${r1(left + (right - left) * 0.55)} ${y + 6}h8`} width={1} strokeOpacity={0.5} />
      <Label x={r1(right + 12)} y={y + 6} text={level.label} ctx={ctx} refId={level.ref} anchor="start" size={17} halo />
    </>
  );
}

/** An angle of depression: a dashed horizontal out from the top corner, and the angle down from it to the line of sight. */
function Depression({ at, toward, mark, ctx }: { at: Pt; toward: Pt; mark: NonNullable<TriangleData["depression"]>; ctx: Ctx }) {
  const side = toward[0] < at[0] ? -1 : 1;
  const reach = Math.max(60, Math.min(120, Math.abs(toward[0] - at[0]) * 0.75));
  const level: Pt = [r1(at[0] + side * reach), at[1]];
  return (
    <>
      <Ink d={`M${at[0]} ${at[1]}H${level[0]}`} width={1.4} strokeDasharray="6 5" strokeOpacity={0.8} />
      <AngleMark at={at} p={level} q={toward} text={mark.label} refId={mark.ref} ctx={ctx} square={false} />
    </>
  );
}

/** What raises the triangle off the ground under corner A: a lattice tower, a post, someone's eyes or their hand. */
function Stand({ at, ground, kind }: { at: Pt; ground: number; kind: NonNullable<TriangleData["stand"]>["what"] }) {
  const [x, y] = at;
  const h = ground - y;
  if (kind === "tower") {
    let lattice = `M${x - 4} ${y}L${x - 10} ${ground}M${x + 4} ${y}L${x + 10} ${ground}`;
    const rungs = Math.max(3, Math.round(h / 16));
    for (let i = 0; i < rungs; i++) {
      const a = y + (h * i) / rungs;
      const b = y + (h * (i + 1)) / rungs;
      const half = (v: number) => r1(4 + ((v - y) / h) * 6);
      lattice += `M${r1(x - half(a))} ${r1(a)}L${r1(x + half(b))} ${r1(b)}M${r1(x - half(b))} ${r1(b)}H${r1(x + half(b))}`;
    }
    return (
      <>
        <Wash color="grey" opacity={0.45} d={`M${x - 4} ${y}L${x - 10} ${ground}H${x + 10}L${x + 4} ${y}z`} shift={0} pool={false} />
        <Ink d={lattice} width={1.3} />
      </>
    );
  }
  if (kind === "post") {
    return (
      <>
        <Wash color="brown" d={`M${x - 4} ${y}h8V${ground}h-8z`} />
        <Ink d={`M${x - 4} ${y}h8V${ground}h-8z`} width={1.5} />
      </>
    );
  }
  // A person standing just left of the corner: their eyes at it, or (taller) their raised hand holding it.
  const tall = kind === "hand" ? h * 1.6 : h * 1.08;
  const bx = r1(x - (kind === "hand" ? 18 : 7));
  const head = r1(clamp(tall * 0.075, 4, 9));
  const headY = r1(ground - tall + head);
  const shoulder = r1(headY + head * 2);
  const hip = r1(ground - tall * 0.47);
  const arm = kind === "hand" ? `M${bx} ${shoulder}L${x} ${y}` : `M${bx} ${shoulder}l7 ${r1(tall * 0.22)}`;
  return (
    <>
      <Wash color="skin3" d={`M${r1(bx - head)} ${headY}a${head} ${head} 0 1 0 ${head * 2} 0a${head} ${head} 0 1 0 ${-head * 2} 0z`} shift={0} />
      <Ink d={`M${r1(bx - head)} ${headY}a${head} ${head} 0 1 0 ${head * 2} 0a${head} ${head} 0 1 0 ${-head * 2} 0M${bx} ${r1(headY + head)}V${hip}L${r1(bx - 6)} ${ground}M${bx} ${hip}L${r1(bx + 6)} ${ground}${arm}M${bx} ${shoulder}l-7 ${r1(tall * 0.22)}`} width={1.8} />
    </>
  );
}

/** The little square in a right angle at `at`, its sides running towards `a` and `b`. */
function RightCorner({ at, a, b }: { at: Pt; a: Pt; b: Pt }) {
  const toward = (p: Pt): Pt => {
    const length = Math.hypot(p[0] - at[0], p[1] - at[1]) || 1;
    return [((p[0] - at[0]) / length) * 16, ((p[1] - at[1]) / length) * 16];
  };
  const [ax, ay] = toward(a);
  const [bx, by] = toward(b);
  return <Ink d={`M${r1(at[0] + ax)} ${r1(at[1] + ay)}l${r1(bx)} ${r1(by)}l${r1(-ax)} ${r1(-ay)}`} width={1.4} />;
}

/** An angle's arc at a corner between the sides to `p` and `q`, its label in the opening. */
function AngleMark({ at, p, q, text, refId, ctx, square }: { at: Pt; p: Pt; q: Pt; text: string; refId?: string; ctx: Ctx; square: boolean }) {
  const ang = (t: Pt) => Math.atan2(t[1] - at[1], t[0] - at[0]);
  let a1 = ang(p);
  let a2 = ang(q);
  if (a2 - a1 > Math.PI) a1 += 2 * Math.PI;
  else if (a1 - a2 > Math.PI) a2 += 2 * Math.PI;
  const spread = Math.abs(a2 - a1);
  const shortest = Math.min(Math.hypot(p[0] - at[0], p[1] - at[1]), Math.hypot(q[0] - at[0], q[1] - at[1]));
  const r = Math.min(30, shortest * 0.35);
  const point = (t: number, radius: number): Pt => [r1(at[0] + Math.cos(t) * radius), r1(at[1] + Math.sin(t) * radius)];
  const [sx, sy] = point(a1, r);
  const [ex, ey] = point(a2, r);
  const sweep = a2 > a1 ? 1 : 0;
  const mid = (a1 + a2) / 2;
  // Narrow angles push their label further out along the bisector so it clears both sides; in a small triangle
  // there is no room inside, so the label goes outside the corner, on the bisector's far side.
  const cramped = shortest < 90;
  const out = r + 10 + Math.min(40, 9 / Math.max(Math.sin(spread / 2), 0.15));
  const [lx, ly] = cramped ? point(mid + Math.PI, 20) : point(mid, out);
  return (
    <>
      {!square && <Wash color="lemon" opacity={0.6} pool={false} shift={0} d={`M${at[0]} ${at[1]}L${sx} ${sy}A${r1(r)} ${r1(r)} 0 0 ${sweep} ${ex} ${ey}Z`} />}
      {!square && <Ink d={`M${sx} ${sy}A${r1(r)} ${r1(r)} 0 0 ${sweep} ${ex} ${ey}`} width={1.5} />}
      <Label x={lx} y={ly + 6} text={text} ctx={ctx} refId={refId} size={17} halo />
    </>
  );
}

function Cuboid({ d, ctx }: { d: Extract<DiagramData, { kind: "box" }>; ctx: Ctx }) {
  const { width, height } = fit(d.length, d.height, 260, 130);
  const depth = Math.min(70, Math.max(26, (d.width / Math.max(d.length, 1e-9)) * width * 0.5));
  const x = (DIAGRAM_W - width - depth) / 2;
  const y = 200;
  const front = `M${x} ${y}h${width}v${-height}H${x}z`;
  const topFace = `M${x} ${y - height}l${depth} ${-depth * 0.6}h${width}l${-depth} ${depth * 0.6}z`;
  const side = `M${x + width} ${y}l${depth} ${-depth * 0.6}v${-height}l${-depth} ${depth * 0.6}z`;
  return (
    <>
      <Wash color="sky" opacity={0.45} d={front} />
      <Wash color="sky" opacity={0.25} d={topFace} />
      <Wash color="blue" opacity={0.3} d={side} />
      <Ink d={`${front}${topFace}${side}`} width={1.8} />
      {d.labels.length && <Label x={x + width / 2} y={y + 26} text={d.labels.length} ctx={ctx} />}
      {d.labels.height && <Label x={x - 10} y={y - height / 2 + 6} text={d.labels.height} ctx={ctx} anchor="end" />}
      {d.labels.width && <Label x={x + width + depth / 2 + 12} y={y - depth * 0.3 + 10} text={d.labels.width} ctx={ctx} anchor="start" />}
    </>
  );
}

function Angles({ d, ctx }: { d: Extract<DiagramData, { kind: "angle" }>; ctx: Ctx }) {
  const cx = 260;
  const cy = d.around === 360 ? 125 : 190;
  const r = 110;
  const starts = d.parts.map((_, i) => d.parts.slice(0, i).reduce((n, p) => n + p.degrees, 0));
  const colours = ["rose", "sky", "lemon", "sap"] as const;
  return (
    <>
      {d.parts.map((p, i) => {
        const a0 = (starts[i] * Math.PI) / 180;
        const a1 = ((starts[i] + p.degrees) * Math.PI) / 180;
        const end = { x: cx + Math.cos(a1) * r, y: cy - Math.sin(a1) * r };
        const arc = 36 + i * 4;
        const large = p.degrees > 180 ? 1 : 0;
        const mid = (a0 + a1) / 2;
        return (
          <g key={i}>
            <Wash color={colours[i % 4]} opacity={0.5} pool={false} shift={0} d={`M${cx} ${cy}L${cx + Math.cos(a0) * arc} ${cy - Math.sin(a0) * arc}A${arc} ${arc} 0 ${large} 0 ${cx + Math.cos(a1) * arc} ${cy - Math.sin(a1) * arc}z`} />
            <Ink d={`M${cx} ${cy}L${end.x} ${end.y}`} width={1.8} />
            <Label x={cx + Math.cos(mid) * (arc + 30)} y={cy - Math.sin(mid) * (arc + 30) + 6} text={p.label} ctx={ctx} refId={p.ref} size={17} />
          </g>
        );
      })}
      <Ink d={`M${cx} ${cy}L${cx + r} ${cy}`} width={1.8} />
      {d.around === 180 && <Ink d={`M${cx - r - 20} ${cy}H${cx + r + 20}`} width={1.8} />}
    </>
  );
}

function RatioBars({ d, ctx }: { d: Extract<DiagramData, { kind: "ratio" }>; ctx: Ctx }) {
  const most = Math.max(...d.sides.map((s) => s.parts), 1);
  const cell = Math.min(48, 300 / most);
  return (
    <>
      {d.sides.map((s, row) => (
        <g key={row}>
          <text x={150} y={84 + row * 70} textAnchor="end" className={styles.diagramText} fontSize={18}>
            {s.label}
          </text>
          {Array.from({ length: s.parts }, (_, i) => (
            <g key={i}>
              <Wash color={row === 0 ? "rose" : row === 1 ? "sky" : "lemon"} opacity={0.5} d={`M${164 + i * cell} ${60 + row * 70}h${cell - 4}v36H${164 + i * cell}z`} shift={0.6} />
              <Ink d={`M${164 + i * cell} ${60 + row * 70}h${cell - 4}v36H${164 + i * cell}z`} width={1.4} />
            </g>
          ))}
          {s.value && <Label x={172 + s.parts * cell} y={84 + row * 70} text={s.value} ctx={ctx} anchor="start" size={18} />}
        </g>
      ))}
    </>
  );
}

/** The share's own label: inside it when it fits, else just past the cut with a pointer back into it. */
function PercentShare({ text, left, cut, ctx }: { text: string; left: number; cut: number; ctx: Ctx }) {
  if (text.length * 20 * 0.44 + 12 < cut - left) return <Label x={(left + cut) / 2} y={133} text={text} ctx={ctx} size={20} />;
  return (
    <>
      <Arrow from={[cut + 22, 126]} to={[r1((left + cut) / 2 + 2), 126]} width={1.3} head={7} />
      <Label x={cut + 28} y={133} text={text} ctx={ctx} anchor="start" size={19} halo />
    </>
  );
}

function PercentBar({ d, ctx }: { d: Extract<DiagramData, { kind: "percent" }>; ctx: Ctx }) {
  const left = 40;
  const width = 440;
  const cut = left + (Math.min(d.percent, 100) / 100) * width;
  return (
    <>
      <Wash color="orange" opacity={0.55} d={`M${left} 100h${cut - left}v52H${left}z`} />
      <Wash color="stone" opacity={0.35} d={`M${cut} 100h${left + width - cut}v52H${cut}z`} />
      <Ink d={`M${left} 100h${width}v52H${left}zM${cut} 94v64`} width={1.6} />
      <PercentShare text={d.part ? `${shown(d.percent)}% ${d.part}` : `${shown(d.percent)}%`} left={left} cut={cut} ctx={ctx} />
      <Label x={left + width / 2} y={76} text={`100% = ${shown(d.whole)} ${d.label}`} ctx={ctx} size={18} />
      {d.result && <Label x={(left + cut) / 2} y={190} text={d.result} ctx={ctx} size={20} />}
    </>
  );
}

function Thermometer({ d }: { d: Extract<DiagramData, { kind: "thermometer" }> }) {
  const lo = Math.min(d.from, d.to, 0) - 5;
  const hi = Math.max(d.from, d.to, 0) + 5;
  const y = (t: number) => 200 - ((t - lo) / (hi - lo)) * 160;
  return (
    <>
      <Ink d={`M250 30v170a18 18 0 1 0 20 0V30a10 10 0 0 0-20 0`} width={1.8} />
      <Wash color="red" opacity={0.65} d={`M254 ${y(d.to)}v150h12V${y(d.to)}z`} />
      {[d.from, d.to, 0].map((t, i) => (
        <g key={i}>
          <Ink d={`M272 ${y(t)}h14`} width={1.4} />
          <text x={292} y={y(t) + 6} className={styles.diagramText} fontSize={17}>
            {i === 1 && d.toLabel !== undefined ? d.toLabel : `${shown(t)}${unitText(d.unit)}`}
          </text>
        </g>
      ))}
    </>
  );
}

function MapScale({ d }: { d: Extract<DiagramData, { kind: "map" }> }) {
  return (
    <>
      <Wash color="sap" opacity={0.35} d="M60 50c80-20 320-20 400 0v150c-80 20-320 20-400 0z" />
      <Ink d="M60 50c80-20 320-20 400 0v150c-80 20-320 20-400 0z" width={1.6} />
      <Ink d="M110 150c60-50 140 20 200-30s80-20 100-10" width={2} strokeDasharray="6 6" />
      <Ink d="M110 150a5 5 0 1 0 .1 0M410 110a5 5 0 1 0 .1 0" width={2.4} />
      <text x={260} y={190} textAnchor="middle" className={styles.diagramText} fontSize={17}>
        {shown(d.distance)} {unitText(d.unit)} on the map · scale 1 : {shown(d.scale)}
      </text>
    </>
  );
}

/* ---------- Circles and L-shapes ---------- */

type CircleData = Extract<DiagramData, { kind: "circle" }>;

const CIRCLE = { cx: 230, cy: 125, r: 92 };

/** A point on a circle round the centre, `degrees` anticlockwise from the right, as the page draws it. */
function onCircle(degrees: number, radius: number): Pt {
  const a = (degrees * Math.PI) / 180;
  return [r1(CIRCLE.cx + Math.cos(a) * radius), r1(CIRCLE.cy - Math.sin(a) * radius)];
}

function Circle({ d, ctx }: { d: CircleData; ctx: Ctx }) {
  const { cx, cy, r } = CIRCLE;
  const ring = `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const sector = d.sector;
  return (
    <>
      <Wash color="sky" opacity={0.4} d={ring} />
      {sector && <Sector sector={sector} ctx={ctx} />}
      <Ink d={ring} width={2} />
      <circle cx={cx} cy={cy} r={3} fill="var(--wb-ink)" />
      {sector ? <SectorMeasure d={d} sector={sector} ctx={ctx} /> : <PlainMeasure d={d} ctx={ctx} />}
    </>
  );
}

/** The circle's own radius or diameter, its area inside and its circumference on a leader, as they were before slices. */
function PlainMeasure({ d, ctx }: { d: CircleData; ctx: Ctx }) {
  const { cx, cy, r } = CIRCLE;
  // The measure the story gives is drawn as the radius (centre to edge) or the diameter (edge to edge through the centre).
  const measure = d.show === "radius" ? `M${cx} ${cy}H${cx + r}` : `M${cx - r} ${cy}H${cx + r}`;
  return (
    <>
      <Ink d={measure} width={1.8} />
      {d.labels.measure && <Label x={d.show === "radius" ? cx + r / 2 : cx} y={cy - 10} text={d.labels.measure} ctx={ctx} refId={d.refs?.measure} />}
      {d.labels.inside && <Label x={cx} y={cy + 46} text={d.labels.inside} ctx={ctx} refId={d.refs?.inside} size={21} />}
      {d.labels.around && (
        <>
          <Ink d={`M${cx + r * 0.72} ${cy - r * 0.72}l40 -24`} width={1.2} strokeOpacity={0.7} />
          <Label x={cx + r * 0.72 + 46} y={cy - r * 0.72 - 24} text={d.labels.around} ctx={ctx} refId={d.refs?.around} anchor="start" />
        </>
      )}
    </>
  );
}

type SectorData = NonNullable<CircleData["sector"]>;

/** A slice faces up and to the right, where the page has most room for its labels; a segment faces straight up, like an arch. */
const sliceEdges = (sector: SectorData) => {
  const spread = Math.max(1, Math.min(sector.degrees, 359.5));
  // Where the story says the slice begins (a cabin at the bottom of a wheel), it begins there.
  const facing = sector.start !== undefined ? sector.start + spread / 2 : sector.segment ? 90 : 45;
  return { spread, facing, start: facing - spread / 2, end: facing + spread / 2 };
};

/** `p` moved `distance` along the direction `degrees` anticlockwise from the right. */
const nudge = ([x, y]: Pt, degrees: number, distance: number): Pt => [r1(x + Math.cos((degrees * Math.PI) / 180) * distance), r1(y - Math.sin((degrees * Math.PI) / 180) * distance)];

/** Which way a label should hang from a point it is pushed away from, so it grows away from what it labels. */
const anchorFor = (degrees: number) => {
  const c = Math.cos((degrees * Math.PI) / 180);
  return c > 0.3 ? "start" : c < -0.3 ? "end" : "middle";
};

/**
 * The shaded slice (or, for a segment, the part the chord cuts off), its
 * edges, the angle at the centre, the arc picked out in red, the chord across
 * its ends, and the two depths a chord has: its rise to the arc and its
 * distance from the centre.
 */
function Sector({ sector, ctx }: { sector: SectorData; ctx: Ctx }) {
  const { cx, cy, r } = CIRCLE;
  const { spread, facing, start, end } = sliceEdges(sector);
  const [ax, ay] = onCircle(start, r);
  const [bx, by] = onCircle(end, r);
  const large = spread > 180 ? 1 : 0;
  const arc = `M${ax} ${ay}A${r} ${r} 0 ${large} 0 ${bx} ${by}`;
  const shaded = sector.segment ? `${arc}Z` : `M${cx} ${cy}L${ax} ${ay}A${r} ${r} 0 ${large} 0 ${bx} ${by}Z`;
  // How far the chord's middle lies from the centre, towards the arc; past half a circle it lies on the far side.
  const depth = r * Math.cos((spread * Math.PI) / 360);
  const chordMid = onCircle(facing, depth);
  const arcMid = onCircle(facing, r);
  const mark = spread < 30 ? 30 : 22;
  const [mx, my] = onCircle(start, mark);
  const [nx, ny] = onCircle(end, mark);
  const edges = !sector.segment || !!sector.angle;
  // A narrow slice, a middling one with its area to show, or a chord's distance drawn up the middle puts the angle's
  // number just outside, below its first edge; a slice of more than half the circle has room inside for everything.
  const big = spread > 200;
  const angleOutside = !!sector.distance || (!big && (spread < 50 || (!!sector.area && !sector.segment)));
  const angleSpot = angleOutside ? onCircle(start - 14, mark + 22) : onCircle(facing, big ? mark + 16 : mark + 14 + Math.min(30, 9 / Math.sin((spread * Math.PI) / 360)));
  const arcSpot = onCircle(facing, r + 14);
  const areaSpot = sector.segment ? nudge(onCircle(facing, (depth + r) / 2), facing - 90, sector.rise ? 34 : 0) : onCircle(facing, big ? r * 0.68 : r * 0.62);
  const riseFrom = nudge(chordMid, facing + 90, 10);
  const riseTo = nudge(arcMid, facing + 90, 10);
  const riseSpot = nudge([(riseFrom[0] + riseTo[0]) / 2, (riseFrom[1] + riseTo[1]) / 2], facing + 90, 8);
  const distFrom = nudge([cx, cy], facing - 90, 10);
  const distTo = nudge(chordMid, facing - 90, 10);
  const distSpot = nudge([(distFrom[0] + distTo[0]) / 2, (distFrom[1] + distTo[1]) / 2], facing - 90, 8);
  return (
    <>
      <Wash color="orange" opacity={0.5} d={shaded} shift={0.8} />
      {edges && <Ink d={`M${ax} ${ay}L${cx} ${cy}L${bx} ${by}`} width={sector.segment ? 1.2 : 1.8} strokeDasharray={sector.segment ? "4 5" : undefined} />}
      {sector.arc && <path d={arc} fill="none" stroke={lineColour("red")} strokeWidth={3.4} strokeLinecap="round" />}
      {(sector.chord || sector.segment) && <Ink d={`M${ax} ${ay}L${bx} ${by}`} width={sector.segment ? 2 : 1.8} strokeDasharray={sector.segment ? undefined : "7 5"} />}
      {sector.angle && <Ink d={`M${mx} ${my}A${mark} ${mark} 0 ${large} 0 ${nx} ${ny}`} width={1.5} />}
      {sector.rise && <DimensionLine from={riseFrom} to={riseTo} opacity={0.85} />}
      {sector.distance && (
        <>
          <Ink d={`M${cx} ${cy}L${chordMid[0]} ${chordMid[1]}`} width={1} strokeDasharray="3 4" strokeOpacity={0.6} />
          <DimensionLine from={distFrom} to={distTo} opacity={0.85} />
        </>
      )}
      {sector.angle && <Label x={angleSpot[0]} y={angleSpot[1] + 6} text={sector.angle.label} ctx={ctx} refId={sector.angle.ref} size={17} halo />}
      {sector.arc && <Label x={arcSpot[0]} y={arcSpot[1] + 2} text={sector.arc.label} ctx={ctx} refId={sector.arc.ref} anchor={anchorFor(facing)} size={19} halo />}
      {sector.area && <Label x={areaSpot[0]} y={areaSpot[1] + 7} text={sector.area.label} ctx={ctx} refId={sector.area.ref} size={19} halo />}
      {sector.rise && <Label x={riseSpot[0]} y={riseSpot[1] + 6} text={sector.rise.label} ctx={ctx} refId={sector.rise.ref} anchor={anchorFor(facing + 90)} size={18} halo />}
      {sector.distance && <Label x={distSpot[0]} y={distSpot[1] + 6} text={sector.distance.label} ctx={ctx} refId={sector.distance.ref} anchor={anchorFor(facing - 90)} size={18} halo />}
      {sector.chord &&
        (sector.segment ? (
          <Label x={r1(ax + 10)} y={r1(ay + 22)} text={sector.chord.label} ctx={ctx} refId={sector.chord.ref} anchor="start" size={19} halo />
        ) : (
          <>
            <Ink d={`M${chordMid[0]} ${chordMid[1]}L${cx + r + 22} ${cy + 22}`} width={1.2} strokeOpacity={0.7} />
            <Label x={cx + r + 28} y={cy + 30} text={sector.chord.label} ctx={ctx} refId={sector.chord.ref} anchor="start" size={19} />
          </>
        ))}
    </>
  );
}

/**
 * With a slice drawn, the radius runs along the slice's second edge with its
 * label outside it, the diameter's label sits on its far half, and the whole
 * circle's area and circumference move away from the slice.
 */
function SectorMeasure({ d, sector, ctx }: { d: CircleData; sector: SectorData; ctx: Ctx }) {
  const { cx, cy, r } = CIRCLE;
  const { facing, end } = sliceEdges(sector);
  const [ex, ey] = onCircle(end, r / 2);
  const [ox, oy] = onCircle(end + 90, 12);
  const out = [ox - cx, oy - cy];
  const anchor = out[0] > 4 ? "start" : out[0] < -4 ? "end" : "middle";
  const [ix, iy] = onCircle(facing + 180, sector.degrees > 200 ? r * 0.3 : r * 0.5);
  const [rx, ry] = onCircle(240, r);
  // A segment's radius runs away from the chord, down and to the left, so it can't be mistaken for the rise.
  const radiusAngle = sector.segment ? facing + 150 : end;
  const [tx, ty] = onCircle(radiusAngle, r);
  const [sx, sy] = onCircle(radiusAngle, r / 2);
  const [px, py] = onCircle(radiusAngle + 90, 12);
  return (
    <>
      {/* A diameter (the height of a wheel) stands upright, clear of the slice's edges. */}
      {d.show === "diameter" && <Ink d={`M${cx} ${cy - r}V${cy + r}`} width={1.8} />}
      {/* A segment's slice edges are faint or missing, so the radius it measures gets a line of its own. */}
      {d.show === "radius" && sector.segment && d.labels.measure && <Ink d={`M${cx} ${cy}L${tx} ${ty}`} width={1.8} />}
      {d.labels.measure &&
        (d.show === "diameter" ? (
          <Label x={cx - 8} y={r1(cy - r * 0.4)} text={d.labels.measure} ctx={ctx} refId={d.refs?.measure} anchor="end" halo />
        ) : sector.segment ? (
          <Label x={r1(sx + px - cx)} y={r1(sy + py - cy + 6)} text={d.labels.measure} ctx={ctx} refId={d.refs?.measure} anchor={px - cx > 4 ? "start" : px - cx < -4 ? "end" : "middle"} halo />
        ) : (
          <Label x={r1(ex + out[0])} y={r1(ey + out[1] + 6)} text={d.labels.measure} ctx={ctx} refId={d.refs?.measure} anchor={anchor} halo />
        ))}
      {d.labels.inside && <Label x={ix} y={iy + 7} text={d.labels.inside} ctx={ctx} refId={d.refs?.inside} size={21} halo />}
      {d.labels.around && (
        <>
          <Ink d={`M${rx} ${ry}l-36 20`} width={1.2} strokeOpacity={0.7} />
          <Label x={rx - 42} y={ry + 28} text={d.labels.around} ctx={ctx} refId={d.refs?.around} anchor="end" />
        </>
      )}
    </>
  );
}

function LShape({ d, ctx }: { d: Extract<DiagramData, { kind: "l-shape" }>; ctx: Ctx }) {
  const { width, height } = fit(d.width, d.height, 300, 170);
  const cw = (d.cutWidth / d.width) * width;
  const ch = (d.cutHeight / d.height) * height;
  const x = (DIAGRAM_W - width) / 2 - 10;
  const y = (DIAGRAM_H - height) / 2 + 6;
  // The L is the whole rectangle with its top-right corner cut away; the cut is drawn dashed so the subtraction shows.
  const shape = `M${x} ${y}h${width - cw}v${ch}h${cw}v${height - ch}H${x}z`;
  return (
    <>
      <Wash color="sap" opacity={0.4} d={shape} />
      <Ink d={shape} width={2} />
      <Ink d={`M${x + width - cw} ${y}h${cw}v${ch}`} width={1.3} strokeDasharray="5 5" strokeOpacity={0.6} />
      {d.labels.width && <Label x={x + width / 2} y={y + height + 26} text={d.labels.width} ctx={ctx} refId={d.refs?.width} />}
      {d.labels.height && <Label x={x - 10} y={y + height / 2 + 6} text={d.labels.height} ctx={ctx} refId={d.refs?.height} anchor="end" />}
      {d.labels.cutWidth && <Label x={x + width - cw / 2} y={y - 8} text={d.labels.cutWidth} ctx={ctx} size={16} />}
      {d.labels.cutHeight && <Label x={x + width + 8} y={y + ch / 2 + 6} text={d.labels.cutHeight} ctx={ctx} anchor="start" size={16} />}
      {d.labels.inside && <Label x={x + (width - cw) / 2} y={y + height / 2 + 8} text={d.labels.inside} ctx={ctx} refId={d.refs?.inside} size={21} />}
    </>
  );
}
