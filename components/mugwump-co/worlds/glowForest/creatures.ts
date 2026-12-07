import type { CreatureId } from "@/lib/mugwump-co/creature";
import { artFor } from "../fieldGuide/art";
import type { CreatureColours, Drawing } from "../fieldGuide/creatures";
import { rgba, type Pt } from "../fieldGuide/ink";
import { paletteFor } from "../fieldGuide/palette";
import { makeSprite, placeSprite, quantise, SpriteCache, type Sprite } from "../shared/sprite";
import type { ForestPalette } from "./palette";

/*
 * The creatures as the Glow Forest shows them: the Field Guide's shapes. By
 * day, soft colour with a cool misty light from above and a gentle line; by
 * night, dark translucent bodies outlined in their own light, eyes shining.
 * A creature that has been found is lit: it glows from within.
 */

const cache = new SpriteCache(64);

function coloursFor(creature: CreatureId, pal: ForestPalette): CreatureColours | null {
  const art = artFor(creature);
  return art ? art.colours(paletteFor(pal.night)) : null;
}

function drawingFor(creature: CreatureId, found: boolean): Drawing | null {
  const art = artFor(creature);
  if (!art) return null;
  return found ? (art.found ?? art.drawing) : art.drawing;
}

export function forestSprite(creature: CreatureId, pal: ForestPalette, scale: number, dpr: number, found = false, lit = 0): Sprite | null {
  const drawing = drawingFor(creature, found);
  const colours = coloursFor(creature, pal);
  if (!drawing || !colours) return null;
  const s = quantise(scale);
  const level = Math.round(lit * 4) / 4;
  return cache.get(`${creature}:${found}:${pal.night}:${s}:${dpr}:${level}`, () => makeSprite(drawing, s, dpr, 30, (ctx) => paint(ctx, drawing, colours, pal, level)));
}

function trace(ctx: CanvasRenderingContext2D, points: Pt[], close = true) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (close) ctx.closePath();
}

/** Paints a drawing in its own units, as the forest shows it. */
function paint(ctx: CanvasRenderingContext2D, drawing: Drawing, colours: CreatureColours, pal: ForestPalette, lit: number) {
  const top = Math.min(...drawing.patches.flatMap((p) => p.shape.map((q) => q.y)));
  const light = pal.night ? colours.furLight : "#ffffff";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  if (pal.night && lit > 0) {
    // Lit from within: a halo of its own colour round the whole body.
    ctx.save();
    ctx.shadowColor = rgba(colours.furLight, 0.95);
    ctx.shadowBlur = 26 * lit;
    drawing.patches.forEach((patch) => {
      ctx.fillStyle = rgba(colours[patch.pigment], 0.9);
      trace(ctx, patch.shape);
      ctx.fill();
    });
    ctx.restore();
  }
  drawing.patches.forEach((patch) => {
    const alpha = pal.night ? 0.5 + 0.45 * lit : Math.min(1, patch.alpha + 0.22);
    ctx.fillStyle = rgba(colours[patch.pigment], alpha);
    trace(ctx, patch.shape);
    ctx.fill();
  });
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  const g = ctx.createLinearGradient(0, top, 0, 8);
  g.addColorStop(0, rgba(light, pal.night ? 0.25 + 0.3 * lit : 0.32));
  g.addColorStop(0.5, rgba(light, 0));
  g.addColorStop(1, rgba(pal.night ? "#000000" : "#1e3a2a", pal.night ? 0.25 * (1 - lit) : 0.3));
  ctx.fillStyle = g;
  ctx.fillRect(-400, top - 20, 800, 400);
  ctx.restore();
  // The line: soft green-grey by day; by night the creature's own light.
  ctx.save();
  if (pal.night) {
    ctx.shadowColor = rgba(colours.furLight, 0.9);
    ctx.shadowBlur = 6 + 10 * lit;
  }
  drawing.strokes.forEach((stroke) => {
    if (stroke.solid) return;
    ctx.strokeStyle = pal.night ? rgba(colours.furLight, stroke.soft ? 0.45 : 0.95) : rgba("#1f3326", stroke.soft ? 0.25 : 0.55);
    ctx.lineWidth = stroke.width * (pal.night ? 0.95 : 0.8);
    trace(ctx, stroke.points, false);
    ctx.stroke();
  });
  ctx.restore();
  drawing.strokes.forEach((stroke) => {
    if (!stroke.solid) return;
    ctx.fillStyle = pal.night ? "#02100c" : "#14201a";
    trace(ctx, stroke.points);
    ctx.fill();
  });
  drawing.blush.forEach((b) => {
    const blush = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 10);
    blush.addColorStop(0, rgba(colours.ear, 0.7));
    blush.addColorStop(1, rgba(colours.ear, 0));
    ctx.fillStyle = blush;
    ctx.fillRect(b.x - 10, b.y - 10, 20, 20);
  });
  ctx.save();
  if (pal.night) {
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 6;
  }
  ctx.fillStyle = "#ffffff";
  drawing.sparkles.forEach((s) => {
    ctx.beginPath();
    ctx.arc(s.at.x, s.at.y, s.r * (pal.night ? 1.15 : 1), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

/** A creature standing on the floor, with a soft contact shadow under it. */
export function drawOnFloor(ctx: CanvasRenderingContext2D, creature: CreatureId, pal: ForestPalette, at: Pt, scale: number, dpr: number, opts: { found?: boolean; lit?: number; flip?: boolean; alpha?: number; rise?: number } = {}) {
  const sprite = forestSprite(creature, pal, scale, dpr, opts.found, opts.lit ?? 0);
  if (!sprite) return;
  const rise = opts.rise ?? 1;
  ctx.save();
  ctx.globalAlpha *= (opts.alpha ?? 1) * Math.min(1, rise * 1.5);
  ctx.fillStyle = rgba(pal.night ? "#000000" : "#2a3a22", pal.night ? 0.5 : 0.3);
  ctx.beginPath();
  ctx.ellipse(at.x + 6 * scale, at.y + 3 * scale, 70 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.save();
  // Coming up out of the moss: clipped at the floor while it rises.
  if (rise < 1) {
    ctx.beginPath();
    ctx.rect(at.x - 400 * scale, at.y - 400 * scale, 800 * scale, 400 * scale + 2 * scale);
    ctx.clip();
  }
  placeSprite(ctx, sprite, { x: at.x, y: at.y + (1 - rise) * 90 * scale }, opts.flip, opts.alpha ?? 1);
  ctx.restore();
}

export const clearForestCache = () => cache.clear();
