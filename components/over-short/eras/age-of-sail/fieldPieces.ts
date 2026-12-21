import { css, mix, shade, type Rgb } from "../../scene/color";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";

/*
 * What Field Artillery adds to the Age of Sail's side view and is its own:
 * a covered supply wagon side-on, drawn as large as the gun so it reads
 * across kilometres. The river, the stone bridge and the team of horses
 * are the same in this century as in the Great War's, and come from there.
 */

/** A covered wagon at (x, road), facing left (−1) or right, `s` pixels a metre, lit 0–1 at night. */
export function drawWagonSide(ctx: Ctx, x: number, roadY: number, s: number, facing: 1 | -1, appearance: Appearance, light: number, wrecked: boolean) {
  const night = appearance === "night";
  const k = night ? 0.3 + light * 0.7 : 1;
  const wood: Rgb = wrecked ? [34, 30, 26] : shade([116, 86, 56], k);
  const tilt: Rgb = wrecked ? [60, 56, 50] : shade([232, 222, 196], k);
  ctx.save();
  ctx.translate(x, roadY);
  ctx.scale(facing, 1);
  if (wrecked) ctx.rotate(0.12);
  // The bed and the wheels: big at the back, smaller at the front.
  ctx.fillStyle = css(wood);
  ctx.fillRect(-s * 2.4, -s * 1.5, s * 4.6, s * 0.5);
  for (const [wx, wr] of [
    [-1.6, 0.75],
    [1.5, 0.6],
  ] as const) {
    ctx.strokeStyle = css(shade(wood, 0.6));
    ctx.lineWidth = Math.max(1, s * 0.12);
    ctx.beginPath();
    ctx.arc(wx * s, -wr * s, wr * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = Math.max(0.6, s * 0.05);
    for (let a = 0; a < 6; a++) {
      ctx.beginPath();
      ctx.moveTo(wx * s, -wr * s);
      ctx.lineTo(wx * s + Math.cos(a) * wr * s, -wr * s + Math.sin(a) * wr * s);
      ctx.stroke();
    }
  }
  // The tilt over its hoops.
  const g = ctx.createLinearGradient(0, -s * 3.4, 0, -s * 1.5);
  g.addColorStop(0, css(shade(tilt, 1.05)));
  g.addColorStop(1, css(shade(tilt, 0.78)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-s * 2.5, -s * 1.5);
  ctx.quadraticCurveTo(-s * 2.7, -s * 3.2, -s * 1.6, -s * 3.3);
  ctx.lineTo(s * 1.4, -s * 3.3);
  ctx.quadraticCurveTo(s * 2.5, -s * 3.2, s * 2.3, -s * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(shade(tilt, 0.6), 0.6);
  ctx.lineWidth = Math.max(0.6, s * 0.05);
  for (const hx of [-1.4, -0.2, 1]) {
    ctx.beginPath();
    ctx.moveTo(hx * s, -s * 1.5);
    ctx.lineTo(hx * s, -s * 3.3);
    ctx.stroke();
  }
  // The pole running forward to where the team would be.
  ctx.strokeStyle = css(shade(wood, 0.8));
  ctx.lineWidth = Math.max(0.8, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(-s * 2.4, -s * 1.1);
  ctx.lineTo(-s * 4, -s * 0.9);
  ctx.stroke();
  ctx.restore();
  if (night && !wrecked) dab(ctx, x - facing * s * 2.6, roadY - s * 1.8, s * 0.9, mix([255, 190, 110], [255, 230, 180], 0.3), 0.7);
}
