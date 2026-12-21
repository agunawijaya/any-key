import { mix } from "../../scene/color";
import { clamp, hash1 } from "../../scene/noise";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";

/*
 * What flies in the Age of Sail: an iron ball, which leaves no smoke of
 * its own, so its arc is drawn the way an engraver would show it, as a
 * string of fading ghosts of the ball along the path, over a hair-thin
 * line of powder smoke. By night the fuse of a shell spits sparks behind
 * it. Over the field at night hangs a light ball: a burning carcass that
 * drips fire as it falls.
 */

export type TrailPoint = { x: number; y: number };

export function drawTrail(ctx: Ctx, points: TrailPoint[], appearance: Appearance, width: number) {
  if (points.length < 2) return;
  const night = appearance === "night";
  ctx.save();
  ctx.strokeStyle = night ? "rgb(220 170 120 / 0.18)" : "rgb(250 250 246 / 0.55)";
  ctx.lineWidth = Math.max(1, width * 0.5);
  ctx.setLineDash([width * 2.5, width * 2]);
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
  // Ghosts of the ball at even steps along the path, fainter the older they are.
  const n = points.length;
  let travelled = 0;
  let nextGhost = 0;
  const spacing = width * 9;
  for (let i = 1; i < n; i++) {
    const seg = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    travelled += seg;
    if (travelled < nextGhost) continue;
    nextGhost = travelled + spacing;
    const age = 1 - i / (n - 1);
    const r = width * (1.1 - age * 0.4);
    if (night) {
      dab(ctx, points[i].x, points[i].y, r * 2.2, [255, 150, 70], 0.35 * (1 - age));
    } else {
      ctx.fillStyle = `rgb(40 38 36 / ${0.42 * (1 - age) ** 1.5})`;
      ctx.beginPath();
      ctx.arc(points[i].x, points[i].y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (night) {
    // The fuse's sparks, scattered just behind the ball.
    const head = points[n - 1];
    const prev = points[Math.max(0, n - 6)];
    for (let k = 0; k < 10; k++) {
      const t = hash1(k + n, 3);
      const x = head.x + (prev.x - head.x) * t + (hash1(k, 4) - 0.5) * width * 3;
      const y = head.y + (prev.y - head.y) * t + (hash1(k, 5) - 0.5) * width * 3;
      dab(ctx, x, y, width * 0.9, [255, 210, 140], 0.8 * (1 - t));
    }
  }
}

/** The ball itself: iron black, a soft highlight on top, a little blur behind. */
export function drawShell(ctx: Ctx, x: number, y: number, angle: number, length: number, appearance: Appearance) {
  const night = appearance === "night";
  const r = length * 0.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const blur = ctx.createLinearGradient(-length * 1.6, 0, 0, 0);
  blur.addColorStop(0, night ? "rgb(255 150 70 / 0)" : "rgb(40 38 36 / 0)");
  blur.addColorStop(1, night ? "rgb(255 170 90 / 0.4)" : "rgb(40 38 36 / 0.3)");
  ctx.fillStyle = blur;
  ctx.fillRect(-length * 1.6, -r * 0.8, length * 1.6, r * 1.6);
  ctx.restore();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, night ? "rgb(120 110 110)" : "rgb(150 146 140)");
  g.addColorStop(0.45, night ? "rgb(36 34 36)" : "rgb(46 44 42)");
  g.addColorStop(1, night ? "rgb(12 12 14)" : "rgb(18 18 18)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (night) dab(ctx, x - Math.cos(angle) * r, y - Math.sin(angle) * r, r * 1.4, [255, 180, 90], 0.7);
}

/**
 * A light ball: a ball of burning pitch and saltpetre, hanging bright,
 * with gobbets of fire dripping off it and its smoke rising above.
 */
export function drawFlare(ctx: Ctx, x: number, y: number, size: number, intensity: number, smokeRise: number) {
  if (intensity <= 0.01) return;
  for (let k = 1; k < 12; k++) {
    const t = k / 12;
    dab(ctx, x - t * size * 1.6, y - size * 0.8 - t * smokeRise, size * (0.6 + t * 1.8), mix([200, 190, 170], [60, 58, 60], t), 0.24 * (1 - t) * intensity, 1);
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let k = 0; k < 6; k++) {
    const fall = ((k * 0.37) % 1) * size * 6;
    dab(ctx, x + (hash1(k, 8) - 0.5) * size * 1.5, y + size + fall, size * 0.5 * (1 - fall / (size * 6)), [255, 180, 90], 0.8 * intensity);
  }
  const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 5);
  glow.addColorStop(0, `rgb(255 250 230 / ${clamp(intensity)})`);
  glow.addColorStop(0.2, `rgb(255 226 170 / ${0.6 * intensity})`);
  glow.addColorStop(1, "rgb(255 190 120 / 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - size * 5, y - size * 5, size * 10, size * 10);
  ctx.restore();
}
