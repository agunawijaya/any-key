import { css } from "../../scene/color";
import { clamp } from "../../scene/noise";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";
import { PAINT } from "./palette";
import { star } from "./room";

/*
 * What flies over the table: a marshmallow, tumbling end over end. Its
 * path is drawn the way a child would draw it, a dotted arc in wax crayon,
 * each dash a different colour. The light in the sky at night is a paper
 * star lantern on a thread.
 */

const CRAYONS = [PAINT.red, PAINT.orange, PAINT.yellow, PAINT.green, PAINT.blue, PAINT.purple];

/** The crayon arc: short dashes at even steps along the path, each from the next crayon in the box, the newest boldest. */
export function drawTrail(ctx: Ctx, points: { x: number; y: number }[], appearance: Appearance, width: number) {
  if (points.length < 2) return;
  const dash = width * 3.4;
  const period = dash + width * 3.2;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineWidth = width * 0.95;
  let travelled = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length <= 0) continue;
    const age = 1 - i / (points.length - 1);
    // Every dash that begins on this stretch of the path, clipped to the stretch.
    for (let n = Math.floor(travelled / period); n * period < travelled + length; n++) {
      const from = Math.max(0, (n * period - travelled) / length);
      const to = Math.min(1, (n * period + dash - travelled) / length);
      if (to <= from) continue;
      ctx.strokeStyle = css(CRAYONS[n % CRAYONS.length], (appearance === "night" ? 0.8 : 0.9) * (1 - age * 0.6));
      ctx.beginPath();
      ctx.moveTo(a.x + (b.x - a.x) * from, a.y + (b.y - a.y) * from);
      ctx.lineTo(a.x + (b.x - a.x) * to, a.y + (b.y - a.y) * to);
      ctx.stroke();
    }
    travelled += length;
  }
  ctx.restore();
}

/** The marshmallow: a soft white drum with pink ends, turning as it goes; how far it has turned follows where it is. */
export function drawShell(ctx: Ctx, x: number, y: number, angle: number, length: number, appearance: Appearance) {
  const night = appearance === "night";
  const w = length * 0.62;
  const h = length * 0.5;
  if (night) dab(ctx, x, y, length * 0.9, [255, 226, 180], 0.35);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + x * 0.045);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  g.addColorStop(0, night ? "rgb(255 240 220)" : "rgb(255 255 255)");
  g.addColorStop(1, night ? "rgb(206 176 170)" : "rgb(232 220 224)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.32);
  ctx.fill();
  ctx.fillStyle = night ? "rgb(232 150 160 / 0.8)" : "rgb(248 170 186 / 0.9)";
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w * 0.2, h, [h * 0.32, 0, 0, h * 0.32]);
  ctx.roundRect(w * 0.3, -h / 2, w * 0.2, h, [0, h * 0.32, h * 0.32, 0]);
  ctx.fill();
  ctx.strokeStyle = night ? "rgb(120 90 100 / 0.7)" : "rgb(170 140 150 / 0.7)";
  ctx.lineWidth = Math.max(0.8, length * 0.03);
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, h * 0.32);
  ctx.stroke();
  ctx.restore();
}

/** A paper star lantern hanging on a thread, glowing from inside; `smokeRise` is how much thread shows above it. */
export function drawFlare(ctx: Ctx, x: number, y: number, size: number, intensity: number, smokeRise: number) {
  if (intensity <= 0.01) return;
  ctx.save();
  ctx.strokeStyle = `rgb(230 226 240 / ${0.35 * intensity})`;
  ctx.lineWidth = Math.max(0.6, size * 0.12);
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x, y - size - smokeRise);
  ctx.stroke();
  ctx.globalCompositeOperation = "lighter";
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 6);
  glow.addColorStop(0, `rgb(240 246 255 / ${0.7 * clamp(intensity)})`);
  glow.addColorStop(0.25, `rgb(206 226 255 / ${0.3 * intensity})`);
  glow.addColorStop(1, "rgb(190 214 255 / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - size * 6, y - size * 6, size * 12, size * 12);
  ctx.restore();
  star(ctx, x, y, size * 1.7, -Math.PI / 2, `rgb(255 250 226 / ${clamp(0.4 + intensity * 0.6)})`);
  star(ctx, x, y, size * 0.9, -Math.PI / 2, `rgb(255 255 255 / ${clamp(intensity)})`);
}
