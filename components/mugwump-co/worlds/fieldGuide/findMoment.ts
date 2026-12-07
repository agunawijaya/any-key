import { journalEntry } from "@/lib/mugwump-co/journal";
import type { Scene } from "../world";
import { artFor } from "./art";
import { drawCreature } from "./creatures";
import type { FieldPage } from "./FieldPage";
import { arc, inkLine, scratchLayer, stamp, tracePath } from "./ink";
import { bloomShape, drawJournal, drawPen } from "./journal";
import { rule, write, type Writer } from "./notes";

/*
 * The find: the Field Journal opens over the map and an ink line sketches the
 * creature onto the right-hand page, then a wash of colour blooms out from
 * its middle. The left-hand page has its entry. With reduced motion the
 * finished sketch fades in instead.
 */

export const INK_TIME = 3.6;
export const SKETCH_TIME = 5;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

export function drawFindMoment(page: FieldPage, scene: Scene) {
  const sketch = scene.sketch;
  if (!sketch) return;
  const { ctx, layout, palette } = page;
  const u = layout.unit;
  const t = scene.now - sketch.time;
  const art = artFor(sketch.creature);
  const entry = journalEntry(sketch.creature);
  if (!art || !entry) return;
  const open = scene.reduced ? clamp01(t / 0.4) : clamp01(t / 0.35);
  page.dim((palette.night ? 0.45 : 0.3) * open);

  const width = layout.width * 0.8;
  const height = layout.height * 0.84;
  const lift = (1 - open) * 40 * u;
  const spread = { x: (layout.width - width) / 2, y: (layout.height - height) / 2 + 10 * u + lift, width, height, tilt: -0.012 };
  ctx.save();
  ctx.globalAlpha = open;
  drawJournal(ctx, spread, palette, u, (pages) => {
    const w: Writer = { ctx, palette, u };
    entryText(page, w, pages.left, entry.plate, entry.name, entry.latin, entry.notes.join(" "), sketch.note);
    const area = pages.right;
    const centre = { x: area.x + area.w * 0.5, y: area.y + area.h * 0.64 };
    const scale = area.w * 0.0039 * art.marginScale;
    const ink = scene.reduced ? 1 : clamp01(t / INK_TIME);
    const bloom = scene.reduced ? clamp01((t - 0.2) / 0.6) : clamp01((t - 1.5) / 3);
    const colours = art.colours(palette);
    // The colour blooms out from the middle, only as far as it has spread.
    if (bloom > 0) {
      const layer = scratchLayer("find-bloom", ctx);
      drawCreature(layer, art.drawing, colours, palette, { x: centre.x, y: centre.y, scale, ink: 0, washes: 1, peeking: art.peeks });
      layer.globalCompositeOperation = "destination-in";
      layer.filter = `blur(${Math.round(10 * u)}px)`;
      tracePath(layer, bloomShape({ x: centre.x, y: centre.y - 40 * scale }, 200 * scale * bloom, 931));
      layer.fill();
      stamp(ctx, layer, open);
    }
    if (art.peeks) {
      const water = clamp01(ink * 6);
      inkLine(ctx, arc(centre.x, centre.y + 8 * scale, 95 * scale * water, 12 * scale, Math.PI * 0.05, Math.PI * 0.95, 30), { color: palette.inkSoft, width: 1.6 * scale, wobble: 0.6, seed: 940, taper: true });
      inkLine(ctx, arc(centre.x, centre.y + 12 * scale, 122 * scale * water, 20 * scale, Math.PI * 0.12, Math.PI * 0.88, 30), { color: palette.inkSoft, width: 1.2 * scale, wobble: 0.6, seed: 941, taper: true, alpha: 0.7 });
    } else {
      const ground = clamp01(ink * 5);
      inkLine(ctx, [{ x: centre.x - 110 * scale * ground, y: centre.y + 2 * scale }, { x: centre.x + 110 * scale * ground, y: centre.y + 3 * scale }], { color: palette.inkSoft, width: 1.4 * scale, wobble: 0.8, seed: 942, taper: true });
    }
    const tip = drawCreature(ctx, art.drawing, colours, palette, { x: centre.x, y: centre.y, scale, ink, washes: 0, peeking: art.peeks });
    if (tip) drawPen(ctx, tip, palette, u);
    write(w, "Fig. 1", area.x + 90 * u, area.y + 82 * u, { font: page.fonts.plate, size: 40 });
    write(w, sketch.caption, area.x + 90 * u, area.y + 122 * u, { font: page.fonts.hand, size: 30, colour: palette.inkSoft, width: area.w - 330 * u });
    write(w, scene.reduced ? "Space or click to go on" : "Space or click to skip", area.x + area.w / 2, area.y + area.h - 52 * u, { font: page.fonts.hand, size: 27, colour: palette.inkSoft, align: "center" });
  });
  ctx.restore();
}

function entryText(page: FieldPage, w: Writer, area: { x: number; y: number; w: number; h: number }, plate: string, name: string, latin: string, habits: string, note: string) {
  const { palette } = page;
  const u = w.u;
  const x = area.x + 64 * u;
  const width = area.w - 120 * u;
  write(w, `Field Journal  ·  ${plate}`, x, area.y + 70 * u, { font: page.fonts.caps, size: 24, colour: palette.inkSoft });
  let y = write(w, name, x, area.y + 146 * u, { font: page.fonts.plate, size: 76 });
  y = write(w, latin, x, y - 6 * u, { font: page.fonts.plate, italic: true, size: 30, colour: palette.inkSoft });
  rule(w, x, y + 6 * u, width, 950);
  y = write(w, habits, x, y + 58 * u, { font: page.fonts.hand, size: 33, width });
  write(w, note, x, y + 24 * u, { font: page.fonts.hand, size: 33, width, colour: palette.accent });
}
