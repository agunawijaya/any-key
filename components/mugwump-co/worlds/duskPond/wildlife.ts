import { glow, rgba, type Pt } from "../fieldGuide/ink";
import { noise1 } from "../fieldGuide/noise";
import type { PondPalette } from "./palette";

/*
 * Small lives over the pond: dragonflies by day, fireflies by night. A few
 * wander the edges of the scene all the time; when the assist is on, more
 * come to hover over the squares a creature could still be in, each in that
 * creature's colour.
 */

export type Flier = { home: Pt; size: number; seed: number; colour: string; arrive: number; from: Pt };

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** A dragonfly seen from a little above: four glassy wings, a slim body, big eyes. */
export function drawDragonfly(ctx: CanvasRenderingContext2D, pal: PondPalette, at: Pt, heading: number, size: number, flap: number, body: string) {
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(heading);
  // Wings first, so the body sits on them.
  const beat = 0.75 + 0.25 * Math.sin(flap);
  ctx.fillStyle = rgba(pal.wing, pal.night ? 0.3 : 0.42);
  ctx.strokeStyle = rgba(pal.night ? "#ffffff" : pal.rim, 0.75);
  ctx.lineWidth = Math.max(0.5, size * 0.03);
  for (const [x, len, tilt] of [
    [0.1, 0.95, 0.35],
    [-0.12, 0.85, 0.22],
  ]) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x * size, side * len * size * 0.5 * beat, len * size * 0.5 * beat, size * 0.12, side * tilt, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(-size * 0.55, 0, size * 0.62, size * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(size * 0.08, 0, size * 0.14, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.night ? "#bff4ff" : "#2b4a5e";
  ctx.beginPath();
  ctx.arc(size * 0.27, -size * 0.06, size * 0.07, 0, Math.PI * 2);
  ctx.arc(size * 0.27, size * 0.06, size * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One hovering flier: darts in from `from`, then hangs over its home with small jinks. */
export function drawHoverer(ctx: CanvasRenderingContext2D, pal: PondPalette, f: Flier, now: number, reduced: boolean) {
  const age = now - f.arrive;
  if (age < 0) return;
  const t = reduced ? 1 : clamp01(age / 0.9);
  const ease = 1 - Math.pow(1 - t, 3);
  const jink = reduced ? { x: 0, y: 0 } : { x: noise1(now * 0.9, f.seed) * f.size * 0.6, y: noise1(now * 0.8, f.seed + 7) * f.size * 0.3 };
  const at = { x: f.from.x + (f.home.x - f.from.x) * ease + jink.x, y: f.from.y + (f.home.y - f.from.y) * ease + jink.y - f.size * 0.9 };
  if (pal.night) {
    const pulse = reduced ? 0.8 : 0.6 + 0.4 * Math.sin(now * 3 + f.seed);
    glow(ctx, at.x, at.y, f.size * 1.6, f.colour, 0.55 * pulse * t);
    glow(ctx, at.x, at.y, f.size * 0.45, pal.firefly, 0.95 * t);
    // Its light on the water below.
    glow(ctx, at.x, f.home.y + f.size * 0.15, f.size * 0.9, f.colour, 0.3 * pulse * t);
    return;
  }
  // A soft shadow on the water, then the dragonfly.
  ctx.save();
  ctx.fillStyle = rgba(pal.trough, 0.25 * t);
  ctx.beginPath();
  ctx.ellipse(at.x, f.home.y + f.size * 0.2, f.size * 0.6, f.size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const heading = reduced || t >= 1 ? -0.3 + noise1(now * 0.4, f.seed + 3) * 0.5 : Math.atan2(f.home.y - f.from.y, f.home.x - f.from.x);
  drawDragonfly(ctx, pal, at, heading, f.size, now * 60 + f.seed, f.colour);
}

/** The pond's own dragonflies (or fireflies), wandering lazy loops over the edges of the scene. */
export function drawWanderers(ctx: CanvasRenderingContext2D, pal: PondPalette, spots: Pt[], size: number, now: number) {
  spots.forEach((spot, i) => {
    const t = now * 0.23 + i * 2.1;
    const at = { x: spot.x + Math.sin(t) * size * 3 + noise1(t * 1.7, 90 + i) * size, y: spot.y + Math.sin(t * 1.9) * size * 1.2 + noise1(t * 1.3, 95 + i) * size * 0.6 };
    if (pal.night) {
      const pulse = 0.5 + 0.5 * Math.sin(now * 2.3 + i * 1.7);
      glow(ctx, at.x, at.y, size * 1.4, pal.firefly, 0.5 * pulse);
      glow(ctx, at.x, at.y, size * 0.35, "#ffffff", 0.8 * pulse);
      return;
    }
    const heading = Math.atan2(Math.cos(t * 1.9) * 2.3, Math.cos(t) * 3);
    drawDragonfly(ctx, pal, at, heading, size, now * 55 + i * 9, pal.dragonfly);
  });
}
