import { css, mix, shade, type Rgb } from "../../scene/color";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";
import type { BridgeGeometry, RiverGeometry, TeamPose } from "../types";
import { lit, PAINT, toyLight } from "./palette";
import { drawTruckSide } from "./targets";

/*
 * What Field Artillery adds to the table: a river cut from blue felt with
 * a stitched edge, a bridge of blocks across it, wind-up trucks, and the
 * pull-along horse on wheels that tows the cannon to its new place. All
 * drawn as large as the cannon so they read across the whole table.
 */

/** A strip of blue felt lying in the valley, darker towards its bed, with running stitches along the top edge and the night-light shining on it. */
export function drawRiver(ctx: Ctx, river: RiverGeometry, appearance: Appearance) {
  const { left, right, surface, bed, bankY, lights, moonlit } = river;
  const night = appearance === "night";
  const felt: Rgb = night ? (moonlit ? [70, 104, 150] : [44, 66, 104]) : [104, 170, 220];
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left, bed);
  for (let x = left; x <= right; x += 3) ctx.lineTo(x, Math.max(surface, bankY(x)));
  ctx.lineTo(right, bed);
  ctx.closePath();
  ctx.clip();
  const g = ctx.createLinearGradient(0, surface, 0, bed);
  g.addColorStop(0, css(shade(felt, 1.12)));
  g.addColorStop(1, css(shade(felt, 0.72)));
  ctx.fillStyle = g;
  ctx.fillRect(left, surface - 2, right - left, bed - surface + 2);
  ctx.strokeStyle = css(mix(felt, [255, 255, 255], 0.7), 0.8);
  ctx.lineWidth = Math.max(1, (bed - surface) * 0.07);
  ctx.setLineDash([(bed - surface) * 0.4, (bed - surface) * 0.3]);
  ctx.beginPath();
  ctx.moveTo(left, surface + (bed - surface) * 0.22);
  ctx.lineTo(right, surface + (bed - surface) * 0.22);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const light of lights) dab(ctx, light.x, surface + (bed - surface) * 0.5, (bed - surface) * 3, [226, 236, 255], (night ? 0.4 : 0.15) * light.intensity, 0.3);
  ctx.restore();
}

/**
 * A bridge of blocks from rim to rim: piers of stacked blocks standing on
 * the slopes and in the felt, long planks laid across them. Knocked once,
 * a plank sits askew; knocked over, the middle planks are down in the
 * river and the piers that held them are a block shorter.
 */
export function drawBridge(ctx: Ctx, bridge: BridgeGeometry, appearance: Appearance) {
  const { x0, x1, deckY, footY, light, state } = bridge;
  const toy = toyLight(appearance, "ambient", appearance === "night" ? 0.5 + light * 0.7 : 1);
  const piers = 6;
  const span = (x1 - x0) / (piers - 1);
  const size = bridge.scale * 0.013;
  const colors = [PAINT.blue, PAINT.yellow, PAINT.red, PAINT.green];
  const down = (k: number) => state === "destroyed" && (k === 2 || k === 3);
  for (let k = 0; k < piers; k++) {
    const x = x0 + k * span;
    const foot = footY(x);
    const top = deckY + size * 0.5 + (down(k) ? size * 1.4 : 0);
    let n = 0;
    for (let y = foot; y > top; y -= size * 1.4) {
      ctx.fillStyle = css(lit(colors[(k + n++) % colors.length], toy));
      ctx.beginPath();
      ctx.roundRect(x - size * 0.9, Math.max(top, y - size * 1.4), size * 1.8, Math.min(size * 1.4, y - top) - 0.5, size * 0.12);
      ctx.fill();
      ctx.fillStyle = css(lit([255, 255, 255], toy), 0.22);
      ctx.fillRect(x - size * 0.9, Math.max(top, y - size * 1.4), size * 1.8, size * 0.2);
    }
  }
  const plank = lit(PAINT.plain, toy);
  for (let k = 0; k < piers - 1; k++) {
    const gone = state === "destroyed" && k === 2;
    const askew = (state === "damaged" && k === 2) || (state === "destroyed" && (k === 1 || k === 3));
    const cx = x0 + (k + 0.5) * span;
    ctx.save();
    ctx.translate(cx, gone ? footY(cx) - size * 0.5 : deckY + size * 0.25);
    ctx.rotate(gone ? 0.14 : askew ? (k === 1 ? 0.07 : -0.07) : 0);
    ctx.fillStyle = css(plank);
    ctx.beginPath();
    ctx.roundRect(-span * 0.52, -size * 0.25, span * 1.04, size * 0.55, size * 0.1);
    ctx.fill();
    ctx.fillStyle = css(shade(plank, 1.2));
    ctx.fillRect(-span * 0.5, -size * 0.25, span, size * 0.12);
    ctx.restore();
  }
}

/** A wind-up truck at (x, road), facing left (−1) or right, `scale` pixels a metre, lit 0–1 at night. */
export function drawToyTruckSide(ctx: Ctx, x: number, roadY: number, scale: number, facing: 1 | -1, appearance: Appearance, light: number, wrecked: boolean) {
  drawTruckSide(ctx, x, roadY, scale * 0.95, facing, toyLight(appearance, "ambient", appearance === "night" ? 0.5 + light * 0.7 : 1), wrecked);
}

/**
 * The pull-along horse: a dappled wooden horse on a board with four red
 * wheels, a string from the board to the cannon's trail at (x, y). It
 * rocks a little on its board as it rolls.
 */
export function drawTeam(ctx: Ctx, x: number, y: number, wheel: number, pose: TeamPose, appearance: Appearance) {
  const toy = toyLight(appearance, "ambient", appearance === "night" ? 1.1 : 1);
  const u = wheel * 0.5;
  const rock = Math.sin(pose.step * Math.PI * 2) * 0.05;
  ctx.save();
  ctx.translate(x - wheel * 2.6, y);
  dab(ctx, 0, 0, u * 4, [36, 24, 48], toy.night ? 0.4 : 0.24, 0.14);
  ctx.strokeStyle = css(lit(PAINT.cream, toy));
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.beginPath();
  ctx.moveTo(-u * 2.2, -u * 0.7);
  ctx.quadraticCurveTo(wheel * 1.2, -u * 0.2, wheel * 2.6, -u * 0.3);
  ctx.stroke();
  ctx.fillStyle = css(lit(PAINT.green, toy));
  ctx.beginPath();
  ctx.roundRect(-u * 2.4, -u * 0.85, u * 4.8, u * 0.4, u * 0.1);
  ctx.fill();
  for (const wx of [-1.6, 1.6]) {
    ctx.fillStyle = css(lit(PAINT.red, toy));
    ctx.beginPath();
    ctx.arc(wx * u, -u * 0.42, u * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = css(lit(PAINT.yellow, toy));
    ctx.lineWidth = Math.max(1, u * 0.1);
    ctx.beginPath();
    ctx.moveTo(wx * u, -u * 0.42);
    ctx.lineTo(wx * u + Math.cos(pose.wheelTurn) * u * 0.34, -u * 0.42 + Math.sin(pose.wheelTurn) * u * 0.34);
    ctx.stroke();
  }
  ctx.translate(0, -u * 0.85);
  ctx.rotate(rock);
  const coat = lit([236, 224, 204], toy);
  ctx.fillStyle = css(coat);
  for (const lx of [-1.3, -0.9, 0.9, 1.3]) ctx.fillRect(lx * u - u * 0.16, -u * 1.5, u * 0.32, u * 1.5);
  ctx.beginPath();
  ctx.ellipse(0, -u * 1.9, u * 1.7, u * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Neck and head, facing the way it pulls: to the left.
  ctx.beginPath();
  ctx.moveTo(-u * 1.0, -u * 2.3);
  ctx.lineTo(-u * 1.9, -u * 3.7);
  ctx.lineTo(-u * 2.9, -u * 3.2);
  ctx.lineTo(-u * 2.7, -u * 2.8);
  ctx.lineTo(-u * 2.0, -u * 2.9);
  ctx.lineTo(-u * 1.5, -u * 1.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shade(coat, 0.72));
  for (const [dx, dy] of [
    [0.4, -2.1],
    [-0.5, -1.7],
    [1.0, -1.7],
  ] as const) {
    ctx.beginPath();
    ctx.arc(dx * u, dy * u, u * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = css(lit(PAINT.black, toy));
  ctx.beginPath();
  ctx.arc(-u * 2.3, -u * 3.3, u * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css(lit(PAINT.red, toy));
  ctx.lineWidth = Math.max(1, u * 0.2);
  ctx.beginPath();
  ctx.moveTo(-u * 1.1, -u * 2.5);
  ctx.lineTo(-u * 1.8, -u * 3.6);
  ctx.moveTo(u * 1.6, -u * 2.1);
  ctx.quadraticCurveTo(u * 2.4, -u * 1.9, u * 2.2, -u * 0.9);
  ctx.stroke();
  ctx.fillStyle = css(lit(PAINT.red, toy));
  ctx.beginPath();
  ctx.roundRect(-u * 0.5, -u * 2.75, u * 1, u * 0.5, u * 0.1);
  ctx.fill();
  ctx.restore();
}
