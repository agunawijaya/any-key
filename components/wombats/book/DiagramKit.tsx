import { useId } from "react";
import { PIGMENT, pooled, type Pigment } from "../art/ink";
import styles from "./Book.module.css";

/*
 * What every diagram drawing shares: the page size, the lit and found state
 * the worked solution passes down, the hand-lettered label, and the arrow.
 */

export const DIAGRAM_W = 520;
export const DIAGRAM_H = 250;

export type Ctx = { lit: Set<string>; found: Record<string, string> };

export type Pt = readonly [number, number];

export const r1 = (n: number) => Math.round(n * 10) / 10;

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/**
 * A label in the hand font; lit labels sit on a highlighter stroke. `halo`
 * leaves a rim of bare paper round the letters, for labels that sit on a
 * wash or cross a line.
 */
export function Label({ x, y, text, ctx, refId, anchor = "middle", size = 20, rotate = 0, halo = false }: { x: number; y: number; text: string; ctx: Ctx; refId?: string; anchor?: "start" | "middle" | "end"; size?: number; rotate?: number; halo?: boolean }) {
  const shownText = refId && ctx.found[refId] ? ctx.found[refId] : text;
  const isLit = !!refId && ctx.lit.has(refId);
  // The hand font runs narrow: about 0.44 em a letter, plus a little stroke either side.
  const width = shownText.length * size * 0.44 + 10;
  const left = anchor === "middle" ? x - width / 2 : anchor === "end" ? x - width : x - 5;
  const rim = halo && !isLit ? { stroke: PIGMENT.paper, strokeWidth: 4.5, strokeLinejoin: "round" as const, paintOrder: "stroke" } : {};
  return (
    <g transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined} className={styles.diagramLabel} data-lit={isLit}>
      {isLit && <rect x={left} y={y - size * 0.8} width={width} height={size * 1.05} rx={4} className={styles.highlight} />}
      <text x={x} y={y} textAnchor={anchor} fontSize={size} {...rim}>
        {shownText}
      </text>
    </g>
  );
}

/** The stroke colour of a coloured line: the pigment dried dark enough to read as a line on the paper. */
export const lineColour = (color: Pigment) => (color === "ink" ? PIGMENT.ink : pooled(color));

/**
 * A straight arrow in ink or a dried pigment, its head a filled dart whose
 * back is a little hollow, the way a pen draws one in two strokes.
 */
export function Arrow({ from, to, color = "ink", width = 1.8, head = 10, dashed = false, opacity = 1 }: { from: Pt; to: Pt; color?: Pigment; width?: number; head?: number; dashed?: boolean; opacity?: number }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy);
  if (length < 1) return null;
  const ux = dx / length;
  const uy = dy / length;
  const size = Math.min(head + width, length * 0.6);
  const shaftEnd: Pt = [to[0] - ux * size * 0.7, to[1] - uy * size * 0.7];
  const back: Pt = [to[0] - ux * size, to[1] - uy * size];
  const wing = size * 0.42;
  const left: Pt = [back[0] - uy * wing, back[1] + ux * wing];
  const right: Pt = [back[0] + uy * wing, back[1] - ux * wing];
  const notch: Pt = [to[0] - ux * size * 0.72, to[1] - uy * size * 0.72];
  const stroke = lineColour(color);
  return (
    <g opacity={opacity}>
      <path d={`M${r1(from[0])} ${r1(from[1])}L${r1(shaftEnd[0])} ${r1(shaftEnd[1])}`} fill="none" stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeDasharray={dashed ? "7 6" : undefined} />
      <path d={`M${r1(to[0])} ${r1(to[1])}L${r1(left[0])} ${r1(left[1])}Q${r1(notch[0])} ${r1(notch[1])} ${r1(right[0])} ${r1(right[1])}Z`} fill={stroke} stroke={stroke} strokeWidth={1} strokeLinejoin="round" />
    </g>
  );
}

/** A measuring line with end stops, for a length the drawing marks without a label of its own. */
export function DimensionLine({ from, to, opacity = 0.7 }: { from: Pt; to: Pt; opacity?: number }) {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  const nx = (-dy / length) * 6;
  const ny = (dx / length) * 6;
  const stop = ([x, y]: Pt) => `M${r1(x - nx)} ${r1(y - ny)}l${r1(nx * 2)} ${r1(ny * 2)}`;
  return <path d={`M${r1(from[0])} ${r1(from[1])}L${r1(to[0])} ${r1(to[1])}${stop(from)}${stop(to)}`} fill="none" stroke={PIGMENT.ink} strokeOpacity={opacity} strokeWidth={1.2} strokeLinecap="round" />;
}

/** A gradient stop in a pigment, set through style so the CSS variable resolves in both rooms. */
export function Stop({ at, color, opacity = 1 }: { at: number; color: string; opacity?: number }) {
  // Rounded, so the server and the browser write the same offset (a long float prints differently in each).
  return <stop offset={Number(at.toFixed(4))} style={{ stopColor: color, stopOpacity: opacity }} />;
}

/** An id that is safe inside `url(#…)`, unique to this drawing on the page. */
export function useSvgId(name: string) {
  return `${name}-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

/** Steps of 1, 2 or 5 times a power of ten that cut a span into about `count` pieces. */
export function niceStep(span: number, count = 5) {
  const raw = Math.abs(span) / count || 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const m = raw / power;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * power;
}

/** The multiples of `step` from `from` to `to`, tidied of floating-point dust. */
export function stepsBetween(from: number, to: number, step: number) {
  const out: number[] = [];
  for (let v = Math.ceil(from / step - 1e-9) * step; v <= to + step * 1e-9; v += step) out.push(Number(v.toPrecision(10)));
  return out;
}

/** How far point p lies from the segment a–b. */
export function distanceToSegment(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Points across a label's lettering (left end, middle, right end), for measuring what it would sit on. */
export function labelSpan(x: number, y: number, text: string, size: number, anchor: "start" | "middle" | "end"): Pt[] {
  const width = text.length * size * 0.48;
  const left = anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
  const mid = y - size * 0.32;
  return [[left, mid], [left + width / 2, mid], [left + width, mid]];
}

/**
 * Of several places a label could go, the one with the most room: the
 * furthest from every line in `lines`, losing ground for each letter that
 * would leave the page. Ties go to the earlier, preferred place.
 */
export function roomiest<T extends { x: number; y: number; anchor: "start" | "middle" | "end" }>(choices: T[], text: string, size: number, lines: [Pt, Pt][]): T {
  const score = (c: T) => {
    const span = labelSpan(c.x, c.y, text, size, c.anchor);
    const room = Math.min(...span.flatMap((p) => lines.map(([a, b]) => distanceToSegment(p, a, b))), 60);
    const off = span.some(([x, y]) => x < 4 || x > DIAGRAM_W - 4 || y < 10 || y > DIAGRAM_H - 4) ? 40 : 0;
    return room - off;
  };
  return choices.reduce((best, c) => (score(c) > score(best) + 2 ? c : best));
}

type Spot = { x: number; y: number; anchor: "start" | "middle" | "end" };

/**
 * The first of the places (in order of preference, nearest first) where the
 * label is on the page and clear of every line by `need`; if none is, the
 * roomiest. A label close to what it names beats one with more room further off.
 */
export function nearestRoomy<T extends Spot>(choices: T[], text: string, size: number, lines: [Pt, Pt][], need = size * 0.65): T {
  const onPage = (c: T) => labelSpan(c.x, c.y, text, size, c.anchor).every(([x, y]) => x > 4 && x < DIAGRAM_W - 4 && y > 12 && y < DIAGRAM_H - 4);
  const room = (c: T) => Math.min(Infinity, ...labelSpan(c.x, c.y, text, size, c.anchor).flatMap((p) => lines.map(([a, b]) => distanceToSegment(p, a, b))));
  const fitting = choices.filter(onPage);
  return fitting.find((c) => room(c) >= need) ?? roomiest(fitting.length ? fitting : choices, text, size, lines);
}
