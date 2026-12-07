import { compassAngle, type Cell, type Compass } from "@/lib/mugwump-co/grid";
import type { ProbeMark, Scene } from "../world";
import { hurkleColours } from "./creatures";
import { drawFade, drawGroundArrow, drawKeepOutline, drawVane, type Rect } from "./effects";
import type { FieldPage } from "./FieldPage";
import { arc, inkLine, wash, type Pt } from "./ink";
import { cellCentre, toPage, type PageLayout } from "./layout";

/*
 * The weathervane, as the Field Guide draws it: planted on a square, it
 * spins, runs down, wobbles and settles towards the hurkle; then the ground
 * it rules out fades to pale wash from the vane outwards, as if erased, and
 * a dashed outline marks what is left.
 */

export const PLANT = 0.35;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

/** Seconds from planting until the fade is done. */
export const VANE_SETTLE = PLANT + 2.6;

/** How far the pointer is from its final heading, τ seconds after it was let go: a spin that runs down, then a wobble. */
function vaneOffset(tau: number): number {
  if (tau <= 0) return Math.PI * 7;
  return Math.PI * 7 * Math.exp(-2.4 * tau) + 0.55 * Math.exp(-1.4 * tau) * Math.sin(7 * tau);
}

/** The smallest rectangle of cells holding all of `cells`, on the page. */
export function keepRect(layout: PageLayout, cells: Cell[]): Rect {
  if (!cells.length) return { x: layout.mapX, y: layout.mapY, w: 0, h: 0 };
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  const a = toPage(layout, Math.min(...xs), Math.max(...ys) + 1);
  const b = toPage(layout, Math.max(...xs) + 1, Math.min(...ys));
  return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
}

const mapRect = (layout: PageLayout): Rect => ({ x: layout.mapX, y: layout.mapY, w: layout.mapSide, h: layout.mapSide });

/** A vane from an earlier try, left standing small with its number. */
export function drawOldVane(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, hurkle = 0) {
  const { layout, palette, fonts } = page;
  const u = layout.unit;
  const scale = layout.mapSide / 10;
  const p = cellCentre(layout, probe.at.x, probe.at.y);
  const top = { x: p.x, y: p.y - scale * 0.55 };
  inkLine(ctx, [p, top], { color: palette.ink, width: 2 * u, wobble: 0.3, seed: 860 + probe.number });
  const mark = probe.marks[hurkle];
  const points = mark?.kind === "clue" ? (mark.value as Compass | null) : null;
  if (points) {
    const heading = compassAngle(points);
    const d = { x: Math.cos(heading) * scale * 0.32, y: -Math.sin(heading) * scale * 0.32 * 0.42 };
    inkLine(ctx, [{ x: top.x - d.x, y: top.y - d.y }, { x: top.x + d.x, y: top.y + d.y }], { color: palette.ink, width: 2 * u, wobble: 0.3, seed: 870 + probe.number });
    const flag = [top, { x: top.x - d.x * 0.6, y: top.y - d.y * 0.6 - 9 * u }, { x: top.x - d.x, y: top.y - d.y - 4 * u }, { x: top.x - d.x, y: top.y - d.y }];
    wash(ctx, flag, palette.rings[0], { alpha: 0.9, bleed: 0.4 * u, seed: 862, coats: 1, rim: 0.3 });
  }
  ctx.save();
  ctx.font = `${Math.round(24 * u)}px ${fonts.hand}`;
  ctx.fillStyle = palette.inkSoft;
  ctx.fillText(String(probe.number), p.x + 10 * u, p.y + 22 * u);
  ctx.restore();
}

/** The latest vane, live: the drop, the spin, the creak, the fade and the arrow. */
export function drawLiveVane(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, scene: Scene, before: Cell[], after: Cell[]) {
  const { layout, palette, fonts } = page;
  const u = layout.unit;
  const scale = layout.mapSide / 10;
  const t = scene.now - probe.time;
  const tau = scene.reduced ? 3 : t - PLANT;
  const mark = probe.marks[scene.members ? Math.max(0, scene.members.indexOf("hurkle")) : 0];
  const points = mark?.kind === "clue" ? (mark.value as Compass | null) : null;
  const base = cellCentre(layout, probe.at.x, probe.at.y);
  const fade = scene.reduced ? clamp01(t / 0.5) : clamp01((tau - 1.1) / 1.4);

  // The fade runs even for the try that finds it: the ground closes in on the hurkle's square.
  // A safari's map is shared, so there the vane only points; the hurkle's ground is outlined, not faded.
  const keepBefore = keepRect(layout, before);
  const keep = keepRect(layout, after);
  if (!scene.members) {
    drawFade(ctx, mapRect(layout), keepBefore, fade > 0 ? keep : keepBefore, base, fade, palette, u);
    drawKeepOutline(ctx, keepBefore, palette, u, palette.inkSoft, 0.5 * (1 - fade));
  }
  if (points) drawKeepOutline(ctx, keep, palette, u, palette.accent, scene.reduced ? fade : easeOut((fade - 0.3) / 0.6) * 0.9);
  // The try that finds it: the hurkle pops up where the vane would go, and the vane is not needed.
  if (mark?.kind === "found") return;
  const heading = points ? compassAngle(points) : Math.PI / 2;
  const offset = points ? vaneOffset(tau) : 0;
  if (points) drawGroundArrow(ctx, base, heading, scale * 2.2, scene.reduced ? fade : easeOut((tau - 1.0) / 0.5), palette, u, palette.accent);
  const spin = scene.reduced ? 0 : (vaneOffset(tau - 0.016) - offset) / 0.016;
  const drop = scene.reduced ? 1 : easeOut(t / PLANT);
  const tail = hurkleColours(palette);
  drawVane(ctx, { base: { x: base.x, y: base.y - (1 - drop) * scale * 0.6 }, heading: heading + offset, spin: points ? spin : 0, cell: scale }, palette, u, fonts.caps, { light: tail.furLight, band: tail.band });
  if (!scene.reduced && tau > 0 && tau < 1.2 && points) creak(ctx, page, base, tau);
}

/** Little curved ticks round the pivot: the creak of a turning vane. */
function creak(ctx: CanvasRenderingContext2D, page: FieldPage, base: Pt, tau: number) {
  const { layout, palette } = page;
  const u = layout.unit;
  const scale = layout.mapSide / 10;
  const pivot = { x: base.x, y: base.y - scale * 2.5 };
  const alpha = clamp01(1 - tau / 1.2);
  for (let k = 0; k < 3; k++) {
    const r = scale * (0.95 + k * 0.12);
    inkLine(ctx, arc(pivot.x, pivot.y, r, r * 0.55, -0.5 + k * 0.08, 0.1 + k * 0.08, 10), { color: palette.inkSoft, width: 1.6 * u, wobble: 0.3, seed: 870 + k, taper: true, alpha });
    inkLine(ctx, arc(pivot.x, pivot.y, r, r * 0.55, Math.PI - 0.1 - k * 0.08, Math.PI + 0.5 - k * 0.08, 10), { color: palette.inkSoft, width: 1.6 * u, wobble: 0.3, seed: 880 + k, taper: true, alpha });
  }
}

/** The live reading for the margin while the vane still turns. */
export function vaneReading(scene: Scene, probe: ProbeMark): string | null {
  if (scene.reduced) return null;
  const tau = scene.now - probe.time - PLANT;
  const offset = Math.abs(vaneOffset(tau));
  return offset < 0.2 ? null : offset < 1.2 ? "settling…" : "spinning…";
}
