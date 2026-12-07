import type { Cell } from "@/lib/mugwump-co/grid";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import type { PageLayout } from "../fieldGuide/layout";
import { drawTag } from "../shared/tag";
import type { ForestPalette } from "./palette";

/*
 * What the forest's tools share: shade over the ground a tool has ruled out
 * (deep by night, so the open ground reads at a glance), a faint lift of
 * light over the ground still open, glowing dashed lines and outlines, and
 * the tags that carry numbers and words.
 */

/** `labels`, when given, takes the number tags, so they can be laid over everything drawn later. */
export type ForestStage = { ctx: CanvasRenderingContext2D; layout: PageLayout; pal: ForestPalette; u: number; dpr: number; font: string; labels?: CanvasRenderingContext2D };

export const mapRect = (layout: PageLayout) => ({ x: layout.mapX, y: layout.mapY, w: layout.mapSide, h: layout.mapSide });
export const squareOf = (layout: PageLayout) => layout.mapSide / layout.size;

export function trace(ctx: CanvasRenderingContext2D, points: Pt[]) {
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

export const rectPoints = (r: { x: number; y: number; w: number; h: number }): Pt[] => [
  { x: r.x, y: r.y },
  { x: r.x + r.w, y: r.y },
  { x: r.x + r.w, y: r.y + r.h },
  { x: r.x, y: r.y + r.h },
];

/** Shade over a region of the floor, traced as outlines and cut with the even-odd rule. */
export function shadeFloor(stage: ForestStage, outlines: Pt[][], amount: number) {
  const { ctx, pal } = stage;
  if (amount <= 0) return;
  ctx.save();
  ctx.beginPath();
  outlines.forEach((o) => trace(ctx, o));
  ctx.fillStyle = rgba(pal.veil, (pal.night ? 0.74 : 0.42) * amount);
  ctx.fill("evenodd");
  ctx.restore();
}

/** A faint lift of light over a region still open. */
export function liftFloor(stage: ForestStage, outlines: Pt[][], amount: number) {
  const { ctx, pal } = stage;
  if (amount <= 0) return;
  ctx.save();
  ctx.beginPath();
  outlines.forEach((o) => trace(ctx, o));
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = rgba(pal.night ? pal.mossGlow : "#fff6c8", (pal.night ? 0.09 : 0.12) * amount);
  ctx.fill("evenodd");
  ctx.restore();
}

/** A glowing dashed line between two points; `drawn` is how far along it has got. */
export function glowLine(stage: ForestStage, a: Pt, b: Pt, colour: string, width: number, drawn = 1, dash = 12) {
  const { ctx, pal, u } = stage;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length <= 0 || drawn <= 0) return;
  const end = { x: a.x + (b.x - a.x) * drawn, y: a.y + (b.y - a.y) * drawn };
  ctx.save();
  ctx.lineCap = "round";
  ctx.setLineDash([dash * u, dash * 0.8 * u]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(end.x, end.y);
  // A wide faint stroke under a bright one: the glow, without a blurred shadow.
  ctx.strokeStyle = rgba(colour, pal.night ? 0.3 : 0.18);
  ctx.lineWidth = width * 3.2;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

/** A chevron at the end of a line, pointing along `heading` (screen radians). */
export function chevron(stage: ForestStage, tip: Pt, heading: number, size: number, colour: string) {
  const { ctx, pal, u } = stage;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(tip.x - Math.cos(heading - 0.55) * size, tip.y - Math.sin(heading - 0.55) * size);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(tip.x - Math.cos(heading + 0.55) * size, tip.y - Math.sin(heading + 0.55) * size);
  ctx.strokeStyle = rgba(colour, pal.night ? 0.3 : 0.18);
  ctx.lineWidth = 10 * u;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.4 * u;
  ctx.stroke();
  ctx.restore();
}

/** The squares still in play, outlined with a glowing dashed rectangle. */
export function keepFrame(stage: ForestStage, cells: Cell[], colour: string, alpha: number) {
  if (!cells.length || alpha <= 0) return null;
  const r = keepRect(stage.layout, cells);
  const pts = rectPoints(r);
  stage.ctx.save();
  stage.ctx.globalAlpha *= alpha;
  pts.forEach((p, i) => glowLine(stage, p, pts[(i + 1) % 4], colour, 3 * stage.u));
  stage.ctx.restore();
  return r;
}

export function keepRect(layout: PageLayout, cells: Cell[]) {
  const c = squareOf(layout);
  const xs = cells.map((p) => p.x);
  const ys = cells.map((p) => p.y);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs) + 1;
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys) + 1;
  return { x: layout.mapX + x0 * c, y: layout.mapY + (layout.size - y1) * c, w: (x1 - x0) * c, h: (y1 - y0) * c };
}

/** A tag with a word or number, in the forest's lettering. */
export function forestTag(stage: ForestStage, text: string, at: Pt, colour: string, size = 19, alpha = 1) {
  drawTag(stage.labels ?? stage.ctx, { night: stage.pal.night, u: stage.u, font: stage.font }, text, at, colour, size, alpha);
}

/** A soft flash of light on the floor. */
export function flash(stage: ForestStage, at: Pt, radius: number, colour: string, alpha: number) {
  const { ctx, pal } = stage;
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  glow(ctx, at.x, at.y, radius, colour, alpha);
  ctx.restore();
}
