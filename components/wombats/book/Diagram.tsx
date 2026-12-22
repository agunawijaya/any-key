"use client";

import type { ReactNode } from "react";
import { clockTime, money, shown } from "@/lib/wombats/numbers";
import type { Diagram as DiagramData } from "@/lib/wombats/types";
import { unitInfo, type UnitId } from "@/lib/wombats/units";
import { Ink, Wash } from "../art/ink";
import styles from "./Book.module.css";

/*
 * The diagram page: a clean technical drawing in the book's ink, labelled
 * with the problem's numbers. `lit` names the quantities the worked solution
 * is talking about, which glow under a highlighter; `found` gives values the
 * solution has worked out, which replace their question marks.
 */

export const DIAGRAM_W = 520;
export const DIAGRAM_H = 250;

type Props = { diagram: DiagramData; lit?: Set<string>; found?: Record<string, string>; label: string };

export function Diagram({ diagram, lit = new Set(), found = {}, label }: Props) {
  const ctx: Ctx = { lit, found };
  return (
    <svg viewBox={`0 0 ${DIAGRAM_W} ${DIAGRAM_H}`} className={styles.diagram} role="img" aria-label={label}>
      {draw(diagram, ctx)}
    </svg>
  );
}

type Ctx = { lit: Set<string>; found: Record<string, string> };

/** A label in the hand font; lit labels sit on a highlighter stroke. */
function Label({ x, y, text, ctx, refId, anchor = "middle", size = 20, rotate = 0 }: { x: number; y: number; text: string; ctx: Ctx; refId?: string; anchor?: "start" | "middle" | "end"; size?: number; rotate?: number }) {
  const shownText = refId && ctx.found[refId] ? ctx.found[refId] : text;
  const isLit = !!refId && ctx.lit.has(refId);
  const width = shownText.length * size * 0.5 + 10;
  const left = anchor === "middle" ? x - width / 2 : anchor === "end" ? x - width : x - 5;
  return (
    <g transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined} className={styles.diagramLabel} data-lit={isLit}>
      {isLit && <rect x={left} y={y - size * 0.8} width={width} height={size * 1.05} rx={4} className={styles.highlight} />}
      <text x={x} y={y} textAnchor={anchor} fontSize={size}>
        {shownText}
      </text>
    </g>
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
      return <FractionBar d={d} />;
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
  }
}

/* ---------- Bar model ---------- */

function BarModel({ d, ctx }: { d: Extract<DiagramData, { kind: "bar" }>; ctx: Ctx }) {
  const total = d.whole?.value ?? d.parts.reduce((n, p) => n + p.value, 0);
  const left = 40;
  const width = 440;
  const scale = width / Math.max(total, 1e-9);
  const starts = d.parts.map((_, i) => left + d.parts.slice(0, i).reduce((n, p) => n + p.value * scale, 0));
  const colours = ["sky", "rose", "lemon", "sap"] as const;
  return (
    <>
      {d.parts.map((p, i) => {
        const w = p.value * scale;
        const x = starts[i];
        return (
          <g key={i}>
            <Wash color={colours[i % colours.length]} opacity={0.55} d={`M${x} 110h${w}v56H${x}z`} shift={0.8} />
            <Ink d={`M${x} 110h${w}v56H${x}z`} width={1.6} />
            {(p.label || i === 0) && w > 14 && <Label x={x + w / 2} y={146} text={p.label} ctx={ctx} refId={p.ref} size={w < 34 ? 15 : 20} />}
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

function Triangle({ d, ctx }: { d: Extract<DiagramData, { kind: "triangle" }>; ctx: Ctx }) {
  // a is the base, b the upright, c the slope; drawn with the right angle at the bottom left when there is one.
  const base = Math.max(d.a, 1e-9);
  const up = Math.max(d.b, 1e-9);
  const { width, height } = fit(base, up, 300, 170);
  const x0 = (DIAGRAM_W - width) / 2 - 20;
  const y0 = 212;
  const top = d.right ? x0 : x0 + width * 0.35;
  const path = `M${x0} ${y0}h${width}L${top} ${y0 - height}z`;
  return (
    <>
      <Wash color="sky" opacity={0.4} d={path} />
      <Ink d={path} width={2} />
      {d.right && <Ink d={`M${x0} ${y0 - 16}h16v16`} width={1.4} />}
      {d.labels.a && <Label x={x0 + width / 2} y={y0 + 28} text={d.labels.a} ctx={ctx} refId={d.refs?.a} />}
      {d.labels.b && <Label x={top - 12} y={y0 - height / 2 + 6} text={d.labels.b} ctx={ctx} refId={d.refs?.b} anchor="end" />}
      {d.labels.c && <Label x={(top + x0 + width) / 2 + 16} y={y0 - height / 2 - 6} text={d.labels.c} ctx={ctx} refId={d.refs?.c} anchor="start" />}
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

function PercentBar({ d, ctx }: { d: Extract<DiagramData, { kind: "percent" }>; ctx: Ctx }) {
  const left = 40;
  const width = 440;
  const cut = left + (Math.min(d.percent, 100) / 100) * width;
  return (
    <>
      <Wash color="orange" opacity={0.55} d={`M${left} 100h${cut - left}v52H${left}z`} />
      <Wash color="stone" opacity={0.35} d={`M${cut} 100h${left + width - cut}v52H${cut}z`} />
      <Ink d={`M${left} 100h${width}v52H${left}zM${cut} 94v64`} width={1.6} />
      <Label x={(left + cut) / 2} y={133} text={`${shown(d.percent)}%`} ctx={ctx} size={20} />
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
            {shown(t)}
            {unitText(d.unit)}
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

function Circle({ d, ctx }: { d: Extract<DiagramData, { kind: "circle" }>; ctx: Ctx }) {
  const cx = 230;
  const cy = 125;
  const r = 92;
  const ring = `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  // The measure the story gives is drawn as the radius (centre to edge) or the diameter (edge to edge through the centre).
  const measure = d.show === "radius" ? `M${cx} ${cy}H${cx + r}` : `M${cx - r} ${cy}H${cx + r}`;
  return (
    <>
      <Wash color="sky" opacity={0.4} d={ring} />
      <Ink d={ring} width={2} />
      <Ink d={measure} width={1.8} />
      <circle cx={cx} cy={cy} r={3} fill="var(--wb-ink)" />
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
