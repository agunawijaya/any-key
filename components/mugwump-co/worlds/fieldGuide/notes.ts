import { arc, blob, inkLine, rgba, wash, type Pt } from "./ink";
import type { FieldPalette } from "./palette";

/*
 * Writing in the margins: printed heads, handwritten notes that wrap to the
 * column, the pebble pouch and the small rules a naturalist draws between
 * entries.
 */

export type Writer = { ctx: CanvasRenderingContext2D; palette: FieldPalette; u: number };

/** Writes text, wrapping it to `width`; returns the y below the last line. */
export function write(w: Writer, text: string, x: number, y: number, options: { font: string; size: number; italic?: boolean; width?: number; colour?: string; lineHeight?: number; align?: CanvasTextAlign; glow?: boolean }): number {
  const { ctx, palette, u } = w;
  const size = options.size * u;
  ctx.save();
  ctx.font = `${options.italic ? "italic " : ""}${Math.round(size)}px ${options.font}`;
  ctx.fillStyle = options.colour ?? palette.notes;
  ctx.textAlign = options.align ?? "left";
  ctx.textBaseline = "alphabetic";
  if (palette.night && options.glow !== false) {
    ctx.shadowColor = rgba(palette.inkGlow ?? "#ffffff", 0.55);
    ctx.shadowBlur = 6 * u;
  }
  const lineHeight = size * (options.lineHeight ?? 1.18);
  const lines = options.width ? wrap(ctx, text, options.width) : [text];
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  ctx.restore();
  return y + lines.length * lineHeight;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > width && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** A hand-drawn rule across the column. */
export function rule(w: Writer, x: number, y: number, width: number, seed: number, alpha = 0.6) {
  inkLine(w.ctx, [{ x, y }, { x: x + width, y: y + 1.5 * w.u }], { color: w.palette.inkSoft, width: 1.2 * w.u, wobble: 1 * w.u, seed, taper: true, alpha });
}

/** The pouch: one pebble per throw, the used ones left as empty outlines. */
export function pebblePouch(w: Writer, x: number, y: number, total: number, used: number, gap: number) {
  const { ctx, palette, u } = w;
  for (let i = 0; i < total; i++) {
    const c = { x: x + i * gap, y };
    const shape = blob(c.x, c.y, 11 * u, 8 * u, 60 + i, 0.14, 20);
    if (i >= used) wash(ctx, shape, palette.stone, { alpha: 0.95, bleed: 0.6 * u, seed: 70 + i, coats: 2, rim: 0.4 });
    inkLine(ctx, shape, { color: i >= used ? palette.ink : palette.inkSoft, width: 1.5 * u, wobble: 0.3, seed: 80 + i, alpha: i >= used ? 1 : 0.6 });
    if (i >= used) inkLine(ctx, arc(c.x - 3 * u, c.y - 2 * u, 4 * u, 2.4 * u, Math.PI * 1.1, Math.PI * 1.6, 6), { color: palette.night ? "#ffffff" : "#fffaf0", width: 1.4 * u, wobble: 0.1, seed: 90 + i });
  }
}

/** A dab of a mugwump's ink colour, used as its key in the notes. */
export function swatch(w: Writer, at: Pt, colour: string, seed: number) {
  const { ctx, palette, u } = w;
  if (palette.night) {
    ctx.save();
    ctx.shadowColor = rgba(colour, 0.9);
    ctx.shadowBlur = 8 * w.u;
  }
  inkLine(ctx, arc(at.x, at.y, 11 * u, 11 * u, seed, seed + Math.PI * 2.1, 30), { color: colour, width: 3 * u, wobble: 0.6 * u, seed });
  if (palette.night) ctx.restore();
}

/** A ticked box: drawn by hand, with the tick overshooting. */
export function tick(w: Writer, at: Pt, seed: number, colour?: string) {
  const { ctx, palette, u } = w;
  inkLine(ctx, [{ x: at.x - 9 * u, y: at.y }, { x: at.x - 2 * u, y: at.y + 8 * u }, { x: at.x + 13 * u, y: at.y - 12 * u }], { color: colour ?? palette.accent, width: 3 * u, wobble: 0.4, seed, taper: true });
}
