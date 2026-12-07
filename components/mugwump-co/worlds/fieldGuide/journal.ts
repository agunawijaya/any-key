import { blob, glow, inkLine, rgba, tracePath, type Pt } from "./ink";
import { scatter } from "./noise";
import type { FieldPalette } from "./palette";

/*
 * The Field Journal as a real book: a cloth-bound cover, two pages with the
 * gutter shading where they dip into the spine, page edges, a ribbon. The
 * same book in every world; only its paper follows the appearance.
 */

export type Spread = { x: number; y: number; width: number; height: number; tilt: number };

export type JournalPages = { left: { x: number; y: number; w: number; h: number }; right: { x: number; y: number; w: number; h: number } };

export function journalCover(palette: FieldPalette) {
  return palette.night ? { cloth: "#1f2a5c", edge: "#0d1336", ribbon: "#ff7a6b", page: "#1a2149", pageShade: "#0e1433" } : { cloth: "#2e5446", edge: "#1d362c", ribbon: "#b83a2e", page: "#f7efdc", pageShade: "#d9c7a0" };
}

/** Draws the open book; the caller then draws onto the pages inside `withPages`, in the book's own tilted frame. */
export function drawJournal(ctx: CanvasRenderingContext2D, spread: Spread, palette: FieldPalette, u: number, withPages: (pages: JournalPages) => void) {
  const cover = journalCover(palette);
  const { width: w, height: h } = spread;
  ctx.save();
  ctx.translate(spread.x + w / 2, spread.y + h / 2);
  ctx.rotate(spread.tilt);
  ctx.translate(-w / 2, -h / 2);

  // The shadow the book throws on the map.
  ctx.save();
  ctx.shadowColor = palette.night ? "rgba(0,0,0,0.7)" : "rgba(60,40,20,0.45)";
  ctx.shadowBlur = 50 * u;
  ctx.shadowOffsetY = 22 * u;
  ctx.fillStyle = cover.cloth;
  roundRect(ctx, 0, 0, w, h, 18 * u);
  ctx.fill();
  ctx.restore();
  // Cloth weave.
  const rand = scatter(501);
  ctx.save();
  roundRect(ctx, 0, 0, w, h, 18 * u);
  ctx.clip();
  ctx.strokeStyle = cover.edge;
  ctx.lineWidth = 1 * u;
  ctx.globalAlpha = 0.35;
  for (let y = 0; y < h; y += 4 * u) {
    ctx.beginPath();
    ctx.moveTo(0, y + rand() * u);
    ctx.lineTo(w, y + rand() * u);
    ctx.stroke();
  }
  ctx.restore();

  const inset = 22 * u;
  const pageW = w / 2 - inset;
  const pageH = h - inset * 2;
  const left = { x: inset, y: inset, w: pageW, h: pageH };
  const right = { x: w / 2, y: inset, w: pageW, h: pageH };
  // Stacked page edges peeking out under each page.
  for (let k = 4; k >= 1; k--) {
    ctx.fillStyle = k % 2 ? cover.pageShade : cover.page;
    ctx.fillRect(left.x - k * 2.2 * u, left.y + k * 1.6 * u, pageW, pageH);
    ctx.fillRect(right.x + k * 2.2 * u, right.y + k * 1.6 * u, pageW, pageH);
  }
  drawPage(ctx, left, cover, palette, "left");
  drawPage(ctx, right, cover, palette, "right");
  withPages({ left, right });

  // The ribbon, lying across the right page and out past the bottom.
  ctx.save();
  ctx.fillStyle = cover.ribbon;
  const r0 = { x: w / 2 - 9 * u, y: inset };
  ctx.beginPath();
  ctx.moveTo(r0.x, r0.y);
  ctx.bezierCurveTo(r0.x, h * 0.4, r0.x - 2 * u, h * 0.8, r0.x - 6 * u, h + 40 * u);
  ctx.lineTo(r0.x + 3 * u, h + 52 * u);
  ctx.lineTo(r0.x + 12 * u, h + 38 * u);
  ctx.bezierCurveTo(r0.x + 16 * u, h * 0.8, r0.x + 18 * u, h * 0.4, r0.x + 18 * u, r0.y);
  ctx.closePath();
  ctx.globalAlpha = 0.95;
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawPage(ctx: CanvasRenderingContext2D, page: { x: number; y: number; w: number; h: number }, cover: ReturnType<typeof journalCover>, palette: FieldPalette, side: "left" | "right") {
  ctx.save();
  ctx.fillStyle = cover.page;
  ctx.fillRect(page.x, page.y, page.w, page.h);
  // The gutter: the page curves down into the spine.
  const gutterX = side === "left" ? page.x + page.w : page.x;
  const g = ctx.createLinearGradient(gutterX, 0, gutterX + (side === "left" ? -page.w * 0.16 : page.w * 0.16), 0);
  g.addColorStop(0, rgba(palette.night ? "#000000" : "#6b4f2a", palette.night ? 0.55 : 0.32));
  g.addColorStop(1, rgba(palette.night ? "#000000" : "#6b4f2a", 0));
  ctx.fillStyle = g;
  ctx.fillRect(page.x, page.y, page.w, page.h);
  // Light falling off towards the outer edge.
  const outer = side === "left" ? page.x : page.x + page.w;
  const o = ctx.createLinearGradient(outer, 0, outer + (side === "left" ? page.w * 0.1 : -page.w * 0.1), 0);
  o.addColorStop(0, rgba(cover.pageShade, 0.5));
  o.addColorStop(1, rgba(cover.pageShade, 0));
  ctx.fillStyle = o;
  ctx.fillRect(page.x, page.y, page.w, page.h);
  // Specks in the paper.
  const rand = scatter(side === "left" ? 511 : 512);
  ctx.fillStyle = palette.grain;
  for (let i = 0; i < 500; i++) {
    ctx.globalAlpha = 0.06 + rand() * 0.1;
    ctx.fillRect(page.x + rand() * page.w, page.y + rand() * page.h, 1, 1);
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A dip pen whose nib touches the page at `tip`, its holder running off up and to the right. */
export function drawPen(ctx: CanvasRenderingContext2D, tip: Pt, palette: FieldPalette, u: number) {
  const angle = -0.95;
  const dir = { x: Math.cos(angle), y: Math.sin(angle) };
  const n = { x: -dir.y, y: dir.x };
  const along = (d: number, side = 0): Pt => ({ x: tip.x + dir.x * d * u + n.x * side * u, y: tip.y + dir.y * d * u + n.y * side * u });
  ctx.save();
  // Its shadow on the page.
  ctx.globalAlpha = palette.night ? 0.35 : 0.12;
  ctx.filter = `blur(${Math.round(5 * u)}px)`;
  ctx.fillStyle = "#000";
  ctx.beginPath();
  const s = { x: 26 * u, y: 30 * u };
  ctx.moveTo(tip.x + s.x * 0.1, tip.y + s.y * 0.1);
  ctx.lineTo(along(300, -9).x + s.x, along(300, -9).y + s.y);
  ctx.lineTo(along(300, 9).x + s.x, along(300, 9).y + s.y);
  ctx.closePath();
  ctx.fill();
  ctx.filter = "none";
  ctx.globalAlpha = 1;
  // The holder.
  const holder = [along(70, -8), along(300, -10), along(300, 10), along(70, 8)];
  ctx.fillStyle = palette.night ? "#3a2b52" : "#3b2a1e";
  tracePath(ctx, holder);
  ctx.fill();
  ctx.strokeStyle = palette.night ? "#8a7ab8" : "#6d5442";
  ctx.lineWidth = 1.2 * u;
  ctx.beginPath();
  ctx.moveTo(along(80, -4).x, along(80, -4).y);
  ctx.lineTo(along(292, -5).x, along(292, -5).y);
  ctx.stroke();
  // The ferrule.
  const ferrule = [along(52, -9), along(74, -9), along(74, 9), along(52, 9)];
  ctx.fillStyle = palette.night ? "#c9b98a" : "#b08d3c";
  tracePath(ctx, ferrule);
  ctx.fill();
  // The nib.
  const nib = [tip, along(26, -6), along(56, -8), along(56, 8), along(26, 6)];
  ctx.fillStyle = palette.night ? "#9fb3d9" : "#8f949b";
  tracePath(ctx, nib);
  ctx.fill();
  inkLine(ctx, [...nib, tip], { color: palette.night ? "#e8f0ff" : "#33291f", width: 1.2 * u, wobble: 0.1, seed: 521 });
  inkLine(ctx, [along(4), along(30)], { color: palette.night ? "#e8f0ff" : "#33291f", width: 1 * u, wobble: 0.1, seed: 522 });
  ctx.fillStyle = palette.night ? "#e8f0ff" : "#33291f";
  ctx.beginPath();
  ctx.arc(along(30).x, along(30).y, 2 * u, 0, Math.PI * 2);
  ctx.fill();
  // A bead of wet ink at the point.
  ctx.fillStyle = palette.ink;
  ctx.beginPath();
  ctx.arc(tip.x, tip.y, 2.6 * u, 0, Math.PI * 2);
  ctx.fill();
  if (palette.night) glow(ctx, tip.x, tip.y, 18 * u, palette.inkGlow ?? "#ffffff", 0.8);
  ctx.restore();
}

/** A noisy disc for the colour blooming out from the middle of a sketch. */
export function bloomShape(centre: Pt, radius: number, seed: number): Pt[] {
  return blob(centre.x, centre.y, radius, radius, seed, 0.22, 60);
}
