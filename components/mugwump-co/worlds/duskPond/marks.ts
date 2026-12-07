import type { Cell } from "@/lib/mugwump-co/grid";
import { rgba, type Pt } from "../fieldGuide/ink";
import { drawTag } from "../shared/tag";
import { project, scaleAt, toUnits, type PondCamera } from "./camera";
import type { PondStage } from "./pebble";

/*
 * Small things the pond's tools share: a rounded tag with a word or number
 * on it, shade laid over part of the water, the outline of the ground still
 * in play, and dashed lines drawn along the water.
 */

export type GroundPt = { sx: number; sy: number };

/** A word on a rounded tag, centred on `at`, in the colour of what it speaks for. */
export function pill(stage: Pick<PondStage, "ctx" | "pal" | "u" | "fonts" | "labels">, text: string, at: Pt, colour: string, size = 19, alpha = 1) {
  drawTag(stage.labels ?? stage.ctx, { night: stage.pal.night, u: stage.u, font: stage.fonts.body }, text, at, colour, size, alpha);
}

/** A rectangle of the ground, in scenery units, as screen points. */
export const groundRect = (cam: PondCamera, x0: number, y0: number, x1: number, y1: number): Pt[] => [project(cam, x0, y0), project(cam, x0, y1), project(cam, x1, y1), project(cam, x1, y0)];

/** The smallest rectangle of squares holding all of `cells`, in scenery units. */
export function keepBox(cam: PondCamera, cells: Cell[]) {
  if (!cells.length) return null;
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  return { x0: toUnits(cam, Math.min(...xs)), y0: toUnits(cam, Math.min(...ys)), x1: toUnits(cam, Math.max(...xs) + 1), y1: toUnits(cam, Math.max(...ys) + 1) };
}

export function tracePoints(ctx: CanvasRenderingContext2D, points: Pt[]) {
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/**
 * Shade over part of the water: the ground the tool has ruled out sinks into
 * cool shadow. `outline` traces the shaded region; holes are traced as more
 * outlines and cut with the even-odd rule.
 */
export function shadeWater(stage: Pick<PondStage, "ctx" | "pal">, outlines: Pt[][], amount: number) {
  const { ctx, pal } = stage;
  if (amount <= 0) return;
  ctx.save();
  ctx.beginPath();
  outlines.forEach((o) => tracePoints(ctx, o));
  ctx.fillStyle = pal.night ? `rgba(2,4,16,${0.55 * amount})` : `rgba(38,44,78,${0.4 * amount})`;
  ctx.fill("evenodd");
  ctx.restore();
}

/** A dashed line on the water between two ground points, its dashes shrinking with distance; `drawn` is how far along it has got. */
export function dashedOnWater(stage: Pick<PondStage, "ctx" | "cam" | "u">, a: GroundPt, b: GroundPt, colour: string, width: number, drawn = 1, glowing = false) {
  const { ctx, cam } = stage;
  const length = Math.hypot(b.sx - a.sx, b.sy - a.sy);
  if (length <= 0 || drawn <= 0) return;
  const dash = 0.16;
  ctx.save();
  ctx.lineCap = "round";
  // A glowing line is drawn twice: wide and faint, then thin and bright.
  for (const pass of glowing ? [3.2, 1] : [1]) {
    ctx.strokeStyle = pass > 1 ? rgba(colour, 0.22) : colour;
    for (let s = 0; s < length * drawn; s += dash * 1.8) {
      const e = Math.min(length * drawn, s + dash);
      const p = project(cam, a.sx + ((b.sx - a.sx) * s) / length, a.sy + ((b.sy - a.sy) * s) / length);
      const q = project(cam, a.sx + ((b.sx - a.sx) * e) / length, a.sy + ((b.sy - a.sy) * e) / length);
      ctx.lineWidth = Math.max(0.8, (pass * width * scaleAt(cam, a.sy + ((b.sy - a.sy) * s) / length)) / cam.across);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The outline of the ground still in play: a dashed rectangle on the water. */
export function keepOutline(stage: Pick<PondStage, "ctx" | "cam" | "u">, box: { x0: number; y0: number; x1: number; y1: number }, colour: string, alpha: number) {
  if (alpha <= 0) return;
  const corners: GroundPt[] = [
    { sx: box.x0, sy: box.y0 },
    { sx: box.x0, sy: box.y1 },
    { sx: box.x1, sy: box.y1 },
    { sx: box.x1, sy: box.y0 },
  ];
  stage.ctx.save();
  stage.ctx.globalAlpha *= alpha;
  corners.forEach((c, i) => dashedOnWater(stage, c, corners[(i + 1) % 4], colour, 3 * stage.u, 1, true));
  stage.ctx.restore();
}
