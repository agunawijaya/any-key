import type { FieldPage } from "../worlds/fieldGuide/FieldPage";
import type { PageLayout } from "../worlds/fieldGuide/layout";
import { rule, write, type Writer } from "../worlds/fieldGuide/notes";

/*
 * Pieces every hero frame's margin shares: the running head, the key line at
 * the foot, and a clip that keeps effects on the map.
 */

export function writerOf(page: FieldPage): Writer {
  return { ctx: page.ctx, palette: page.palette, u: page.layout.unit };
}

export function runningHead(w: Writer, page: FieldPage, label: string) {
  const { notesX, notesY, notesWidth } = page.layout;
  write(w, `Mugwump & Co.  ·  ${label}`, notesX, notesY + 18 * w.u, { font: page.fonts.caps, size: 24, colour: w.palette.inkSoft });
  rule(w, notesX, notesY + 34 * w.u, notesWidth, 801, 0.8);
}

export function keyHints(w: Writer, page: FieldPage, hints: string) {
  const { notesX, mapY, mapSide, notesWidth } = page.layout;
  rule(w, notesX, mapY + mapSide - 46 * w.u, notesWidth, 802, 0.5);
  write(w, hints, notesX, mapY + mapSide - 14 * w.u, { font: page.fonts.hand, size: 25, colour: w.palette.inkSoft, width: notesWidth });
}

export function clipToMap(ctx: CanvasRenderingContext2D, layout: PageLayout) {
  const pad = 9 * layout.unit;
  ctx.beginPath();
  ctx.rect(layout.mapX - pad, layout.mapY - pad, layout.mapSide + pad * 2, layout.mapSide + pad * 2);
  ctx.clip();
}
