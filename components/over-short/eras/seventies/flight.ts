import { clamp } from "../../scene/noise";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";

/*
 * What flies in the 1970s: a high-explosive shell, olive with a yellow
 * band, far too fast to see, so its path is drawn as the fire direction
 * centre plots it: a thin ruled line with tick marks, the way a pen
 * plotter draws a trajectory, and a short streak of heated air behind the
 * shell. At night the round has a tracer element in its base. Over the
 * plain at night hangs an illumination round under its parachute.
 */

export type TrailPoint = { x: number; y: number };

export function drawTrail(ctx: Ctx, points: TrailPoint[], appearance: Appearance, width: number) {
  if (points.length < 2) return;
  const night = appearance === "night";
  const n = points.length;
  ctx.save();
  ctx.lineCap = "round";
  // The plotted path, fading out behind.
  for (let i = 1; i < n; i++) {
    const age = 1 - i / (n - 1);
    ctx.strokeStyle = night ? `rgb(120 255 150 / ${0.5 * (1 - age) ** 1.4})` : `rgb(60 52 40 / ${0.5 * (1 - age) ** 1.4})`;
    ctx.lineWidth = Math.max(1, width * 0.45);
    ctx.beginPath();
    ctx.moveTo(points[i - 1].x, points[i - 1].y);
    ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }
  // Tick marks across the path at even steps, like a plotter's time marks.
  let travelled = 0;
  let nextTick = 0;
  const spacing = width * 14;
  for (let i = 1; i < n; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    const seg = Math.hypot(dx, dy);
    travelled += seg;
    if (travelled < nextTick || seg === 0) continue;
    nextTick = travelled + spacing;
    const age = 1 - i / (n - 1);
    const nx = (-dy / seg) * width * 1.6;
    const ny = (dx / seg) * width * 1.6;
    ctx.strokeStyle = night ? `rgb(120 255 150 / ${0.6 * (1 - age)})` : `rgb(60 52 40 / ${0.6 * (1 - age)})`;
    ctx.lineWidth = Math.max(1, width * 0.4);
    ctx.beginPath();
    ctx.moveTo(points[i].x - nx, points[i].y - ny);
    ctx.lineTo(points[i].x + nx, points[i].y + ny);
    ctx.stroke();
  }
  // The streak of air just behind the shell; by night the tracer's glow.
  const head = points[n - 1];
  const tail = points[Math.max(0, n - 9)];
  const g = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
  g.addColorStop(0, night ? "rgb(255 120 70 / 0)" : "rgb(255 255 250 / 0)");
  g.addColorStop(1, night ? "rgb(255 150 90 / 0.85)" : "rgb(255 255 250 / 0.8)");
  ctx.strokeStyle = g;
  ctx.lineWidth = width * 1.3;
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(head.x, head.y);
  ctx.stroke();
  ctx.restore();
}

/** The shell: a pointed olive body, a yellow band, a bright fuze; a red tracer in its base at night. */
export function drawShell(ctx: Ctx, x: number, y: number, angle: number, length: number, appearance: Appearance) {
  const night = appearance === "night";
  const w = length * 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const body = ctx.createLinearGradient(0, -w, 0, w);
  body.addColorStop(0, night ? "rgb(70 76 60)" : "rgb(150 156 100)");
  body.addColorStop(1, night ? "rgb(22 24 20)" : "rgb(62 66 40)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-length * 0.5, -w);
  ctx.lineTo(length * 0.1, -w);
  ctx.quadraticCurveTo(length * 0.4, -w * 0.8, length * 0.55, 0);
  ctx.quadraticCurveTo(length * 0.4, w * 0.8, length * 0.1, w);
  ctx.lineTo(-length * 0.5, w);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = night ? "rgb(120 104 40)" : "rgb(232 196 60)";
  ctx.fillRect(-length * 0.12, -w, length * 0.1, w * 2);
  ctx.fillStyle = night ? "rgb(120 110 90)" : "rgb(214 206 180)";
  ctx.beginPath();
  ctx.moveTo(length * 0.38, -w * 0.5);
  ctx.lineTo(length * 0.55, 0);
  ctx.lineTo(length * 0.38, w * 0.5);
  ctx.fill();
  ctx.restore();
  if (night) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    dab(ctx, x - Math.cos(angle) * length * 0.5, y - Math.sin(angle) * length * 0.5, length * 0.55, [255, 110, 70], 0.9);
    ctx.restore();
  }
}

/**
 * An illumination round: a magnesium candle burning white under a small
 * parachute, swinging a little, a thin trail of smoke climbing from it.
 */
export function drawFlare(ctx: Ctx, x: number, y: number, size: number, intensity: number, smokeRise: number) {
  if (intensity <= 0.01) return;
  for (let k = 1; k < 10; k++) {
    const t = k / 10;
    dab(ctx, x + t * size * 1.4, y - size * 3 - t * smokeRise, size * (0.5 + t * 1.4), [170, 174, 184], 0.18 * (1 - t) * intensity, 1);
  }
  // The parachute and its shroud lines.
  ctx.save();
  ctx.strokeStyle = `rgb(200 204 214 / ${0.5 * clamp(intensity)})`;
  ctx.fillStyle = `rgb(214 216 222 / ${0.6 * clamp(intensity)})`;
  ctx.lineWidth = Math.max(0.5, size * 0.08);
  ctx.beginPath();
  ctx.moveTo(x - size * 1.3, y - size * 2.6);
  ctx.lineTo(x, y - size * 0.3);
  ctx.lineTo(x + size * 1.3, y - size * 2.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x, y - size * 2.6, size * 1.3, size * 0.8, 0, Math.PI, 0);
  ctx.fill();
  ctx.globalCompositeOperation = "lighter";
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 6);
  glow.addColorStop(0, `rgb(255 255 255 / ${clamp(intensity)})`);
  glow.addColorStop(0.16, `rgb(226 236 255 / ${0.6 * intensity})`);
  glow.addColorStop(1, "rgb(180 200 255 / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - size * 6, y - size * 6, size * 12, size * 12);
  ctx.restore();
}
