import type { CreatureId } from "@/lib/mugwump-co/creature";
import { artFor } from "../fieldGuide/art";
import type { CreatureColours, Drawing } from "../fieldGuide/creatures";
import { rgba, type Pt } from "../fieldGuide/ink";
import { paletteFor } from "../fieldGuide/palette";
import { makeSprite, placeSprite, quantise, SpriteCache, type Sprite } from "../shared/sprite";
import { mix } from "./props";
import type { PondPalette } from "./palette";

/*
 * The creatures as the Dusk Pond paints them: the Field Guide's shapes laid
 * in as soft, solid colour, shaded towards the water, rimmed with gold where
 * the low sun catches their tops (silver by moonlight), with only a whisper
 * of an outline. Each comes with its reflection, painted once alongside it.
 */

const cache = new SpriteCache(64);

/** The creature's colours on this pond: the guide's pigments, warmed by the hour. */
function coloursFor(creature: CreatureId, pal: PondPalette): CreatureColours | null {
  const art = artFor(creature);
  if (!art) return null;
  const base = art.colours(paletteFor(pal.night));
  if (pal.night) return base;
  const warm = (c: string) => mix(c, "#ffb070", 0.12);
  return { ...base, fur: warm(base.fur), furLight: warm(base.furLight) };
}

export function drawingFor(creature: CreatureId, found = false): Drawing | null {
  const art = artFor(creature);
  if (!art) return null;
  return found ? (art.found ?? art.drawing) : art.drawing;
}

/** The painted creature, `scale` pixels to a drawing unit. */
export function creatureSprite(creature: CreatureId, pal: PondPalette, scale: number, dpr: number, found = false, lit = 0): Sprite | null {
  const drawing = drawingFor(creature, found);
  const colours = coloursFor(creature, pal);
  if (!drawing || !colours) return null;
  const s = quantise(scale);
  const glowLevel = Math.round(lit * 4) / 4;
  return cache.get(`${creature}:${found}:${pal.night}:${s}:${dpr}:${glowLevel}`, () => makeSprite(drawing, s, dpr, 14, (ctx) => paintCreature(ctx, drawing, colours, pal, glowLevel)));
}

/** The same creature upside down, darker and softer: its reflection in the water. */
export function reflectionSprite(creature: CreatureId, pal: PondPalette, scale: number, dpr: number, found = false): Sprite | null {
  const body = creatureSprite(creature, pal, scale, dpr, found);
  if (!body) return null;
  return cache.get(`r:${creature}:${found}:${pal.night}:${quantise(scale)}:${dpr}`, () => {
    // Rows above the waterline, turned over and squashed a little, as still water gives them back.
    const above = body.origin.y * dpr;
    const canvas = document.createElement("canvas");
    canvas.width = body.canvas.width;
    canvas.height = Math.max(1, Math.ceil(above * 0.85) + 4);
    const ctx = canvas.getContext("2d")!;
    ctx.translate(0, above * 0.85);
    ctx.scale(1, -0.85);
    ctx.filter = `blur(${Math.max(1, Math.round(1.2 * dpr))}px)`;
    ctx.drawImage(body.canvas, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.filter = "none";
    ctx.globalCompositeOperation = "source-atop";
    const fade = ctx.createLinearGradient(0, 0, 0, canvas.height);
    fade.addColorStop(0, rgba(pal.trough, pal.night ? 0.45 : 0.35));
    fade.addColorStop(1, rgba(pal.trough, 0.9));
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return { canvas, origin: { x: body.origin.x, y: 0 }, scale: body.scale, dpr };
  });
}

function trace(ctx: CanvasRenderingContext2D, points: Pt[], close = true) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (close) ctx.closePath();
}

/** Paints a drawing in its own units: colour, shading, rim light, a soft line, eyes. */
export function paintCreature(ctx: CanvasRenderingContext2D, drawing: Drawing, colours: CreatureColours, pal: PondPalette, lit: number) {
  const top = Math.min(...drawing.patches.flatMap((p) => p.shape.map((q) => q.y)));
  const shade = pal.night ? "#03061a" : "#3a1c2c";
  // Solid colour, a touch translucent at the edges of each patch.
  drawing.patches.forEach((patch) => {
    ctx.fillStyle = rgba(colours[patch.pigment], Math.min(1, patch.alpha + 0.22));
    trace(ctx, patch.shape);
    ctx.fill();
  });
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  // Shaded towards the water; warmed or cooled from above.
  const g = ctx.createLinearGradient(0, top, 0, 8);
  g.addColorStop(0, rgba(pal.rim, pal.night ? 0.18 : 0.28));
  g.addColorStop(0.45, rgba(pal.rim, 0));
  g.addColorStop(1, rgba(shade, pal.night ? 0.5 : 0.38));
  ctx.fillStyle = g;
  ctx.fillRect(-400, top - 20, 800, 400);
  // Rim light: the outline again, nudged up, only where it falls inside the creature.
  const rim = ctx.createLinearGradient(0, top, 0, top + (8 - top) * 0.6);
  rim.addColorStop(0, rgba(pal.rim, 0.95));
  rim.addColorStop(1, rgba(pal.rim, 0));
  ctx.strokeStyle = rim;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.translate(0, 2.2);
  drawing.strokes.forEach((stroke) => {
    if (stroke.soft || stroke.solid) return;
    ctx.lineWidth = stroke.width * 1.9;
    trace(ctx, stroke.points, false);
    ctx.stroke();
  });
  ctx.restore();
  // A soft line, the colour of shadow rather than ink.
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  drawing.strokes.forEach((stroke) => {
    if (stroke.solid) return;
    ctx.strokeStyle = rgba(shade, stroke.soft ? 0.28 : 0.5);
    ctx.lineWidth = stroke.width * (stroke.soft ? 0.7 : 0.8);
    trace(ctx, stroke.points, false);
    ctx.stroke();
  });
  drawing.strokes.forEach((stroke) => {
    if (!stroke.solid) return;
    ctx.fillStyle = pal.night ? "#081028" : "#221420";
    trace(ctx, stroke.points);
    ctx.fill();
  });
  drawing.blush.forEach((b) => {
    const r = 10;
    const blush = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r);
    blush.addColorStop(0, rgba(colours.ear, 0.75));
    blush.addColorStop(1, rgba(colours.ear, 0));
    ctx.fillStyle = blush;
    ctx.fillRect(b.x - r, b.y - r, r * 2, r * 2);
  });
  drawing.sparkles.forEach((s, i) => {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s.at.x, s.at.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (i % 2 === 0) {
      ctx.fillStyle = rgba(pal.rim, 0.9);
      ctx.beginPath();
      ctx.arc(s.at.x + s.r * 1.6, s.at.y + s.r * 1.4, s.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  if (lit > 0) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = rgba(pal.rim, 0.12 * lit);
    ctx.fillRect(-400, -400, 800, 800);
  }
  ctx.restore();
}

/** A creature on the water: the part above the waterline, its reflection below, the water's ring where they meet. */
export function drawAtWaterline(ctx: CanvasRenderingContext2D, creature: CreatureId, pal: PondPalette, at: Pt, scale: number, dpr: number, opts: { sink?: number; flip?: boolean; found?: boolean; lit?: number; squash: number; alpha?: number; mirror?: number }) {
  const body = creatureSprite(creature, pal, scale, dpr, opts.found, opts.lit ?? 0);
  const mirror = reflectionSprite(creature, pal, scale, dpr, opts.found);
  if (!body || !mirror) return;
  const sink = opts.sink ?? 0;
  const alpha = opts.alpha ?? 1;
  ctx.save();
  ctx.beginPath();
  ctx.rect(at.x - 300 * scale, at.y, 600 * scale, 300 * scale * (opts.mirror ?? 1));
  ctx.clip();
  placeSprite(ctx, mirror, { x: at.x, y: at.y - sink * 0.6 }, opts.flip, 0.85 * alpha * (1 - Math.min(1, sink / (60 * scale)) * 0.6));
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(at.x - 300 * scale, at.y - 400 * scale, 600 * scale, 400 * scale + 1.2 * scale);
  ctx.clip();
  placeSprite(ctx, body, { x: at.x, y: at.y + sink }, opts.flip, alpha);
  ctx.restore();
  // Where the water meets fur: a bright lip and a darker ring just outside it.
  const w = 64 * scale;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineWidth = Math.max(1, 3 * scale);
  ctx.strokeStyle = rgba(pal.trough, 0.4);
  ctx.beginPath();
  ctx.ellipse(at.x, at.y + 2 * scale, w * 1.12, w * 1.12 * opts.squash * 0.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = rgba(pal.crest, pal.night ? 0.65 : 0.85);
  ctx.lineWidth = Math.max(1, 2.2 * scale);
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, w, w * opts.squash * 0.5, 0, 0.05 * Math.PI, 0.95 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** The creature standing clear of the water, for the notes and the find card. */
export function drawPortrait(ctx: CanvasRenderingContext2D, creature: CreatureId, pal: PondPalette, at: Pt, scale: number, dpr: number, lit = 0) {
  const sprite = creatureSprite(creature, pal, scale, dpr, false, lit);
  if (sprite) placeSprite(ctx, sprite, at);
}

export const clearCreatureCache = () => cache.clear();
