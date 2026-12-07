import { glow, rgba, type Pt } from "../fieldGuide/ink";
import type { PageLayout } from "../fieldGuide/layout";
import { scatter } from "../fieldGuide/noise";
import { dot } from "./lights";
import type { ForestPalette } from "./palette";

/*
 * The find: the creature lights up from within, and a wave of glow runs out
 * from it through the whole forest. The front is a soft bright band with
 * motes thrown up off it; behind it the floor keeps a little of the light
 * for a while. Mushrooms flare as the front passes them (see `waveBoost`).
 */

/** How far the wave has run, in pixels, `age` seconds after it set off. */
export const waveRadius = (layout: PageLayout, age: number) => (layout.mapSide / 10) * (age * 2.8 + age * age * 0.7);

/** How long the wave takes to leave the canvas. */
export const WAVE_TIME = 3.4;

/** The light the front adds to a point, 0 to 1. */
export function waveBoost(layout: PageLayout, origin: Pt, age: number, at: Pt): number {
  if (age <= 0 || age > WAVE_TIME) return 0;
  const d = Math.hypot(at.x - origin.x, at.y - origin.y);
  const band = (layout.mapSide / 10) * 0.9;
  const off = (d - waveRadius(layout, age)) / band;
  const fading = 1 - age / WAVE_TIME;
  return Math.exp(-off * off) * fading + (d < waveRadius(layout, age) ? 0.15 * fading : 0);
}

export function drawGlowWave(ctx: CanvasRenderingContext2D, layout: PageLayout, pal: ForestPalette, origin: Pt, age: number, dpr: number) {
  if (age <= 0 || age > WAVE_TIME) return;
  const u = layout.unit;
  const R = waveRadius(layout, age);
  const band = (layout.mapSide / 10) * 0.9;
  const fading = Math.pow(1 - age / WAVE_TIME, 0.8);
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  // The band: a ring of light with soft edges, and the faint afterglow inside it.
  const inner = Math.max(0, R - band * 1.6);
  const g = ctx.createRadialGradient(origin.x, origin.y, inner, origin.x, origin.y, R + band);
  const t = (R - inner) / (R + band - inner);
  g.addColorStop(0, rgba(pal.wave, 0));
  g.addColorStop(Math.max(0, t - 0.3), rgba(pal.wave, 0.3 * fading));
  g.addColorStop(t, rgba(pal.wave, (pal.night ? 0.75 : 0.95) * fading));
  g.addColorStop(1, rgba(pal.wave, 0));
  // Painted as one wide ring rather than a filled square: the same light, a fraction of the pixels.
  ctx.strokeStyle = g;
  ctx.lineWidth = R + band - inner;
  ctx.beginPath();
  ctx.arc(origin.x, origin.y, (R + band + inner) / 2, 0, Math.PI * 2);
  ctx.stroke();
  // The leading edge: a thin bright line.
  ctx.beginPath();
  ctx.arc(origin.x, origin.y, R, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(pal.wave, 0.35 * fading);
  ctx.lineWidth = 12 * u;
  ctx.stroke();
  ctx.strokeStyle = rgba("#ffffff", 0.55 * fading);
  ctx.lineWidth = 2.5 * u;
  ctx.stroke();
  // Motes thrown up off the front.
  const rand = scatter(3501);
  for (let i = 0; i < (pal.night ? 90 : 140); i++) {
    const a = rand() * Math.PI * 2;
    const lag = rand() * band * 1.4;
    const lift = rand() * 26 * u * age;
    const p = { x: origin.x + Math.cos(a) * (R - lag), y: origin.y + Math.sin(a) * (R - lag) - lift };
    dot(ctx, p.x, p.y, (3 + rand() * 5) * u, i % 3 ? pal.wave : "#ffffff", 0.9 * fading * (1 - lag / (band * 1.4)), dpr);
  }
  ctx.restore();
}

/** The flash where the creature is, as it lights up. */
export function drawKindling(ctx: CanvasRenderingContext2D, layout: PageLayout, pal: ForestPalette, at: Pt, age: number) {
  const s = layout.mapSide / 10;
  if (age < 0) return;
  const flash = Math.max(0, 1 - age / 0.8);
  const steady = Math.min(1, age / 0.4);
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  glow(ctx, at.x, at.y - s * 0.3, s * (1.4 + flash * 1.2), pal.wave, (pal.night ? 0.45 : 0.5) * steady + 0.5 * flash);
  glow(ctx, at.x, at.y - s * 0.3, s * 0.5, "#ffffff", 0.7 * flash);
  ctx.restore();
}
