/*
 * The Gladiator Arena's things on the sand, in screen points like the
 * Storybook's props. A rock in the pit is the stump of a fallen column,
 * fluted and broken off at the top.
 */

import type { ScreenPoint } from "../../scene/camera";
import { softEllipse } from "../storybook/fx";
import type { Look } from "../storybook/look";
import { alpha, hash2, mix, type Pt } from "../storybook/paint";
import { stoneFor } from "./look";

/** A broken column standing in the sand, a little different for every cell. */
export function columnStump(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint, cell: Pt) {
  const stone = stoneFor(look);
  const u = at.scale;
  const w = u * (0.42 + hash2(cell.x, cell.y, 3) * 0.08);
  const h = u * (0.7 + hash2(cell.x, cell.y, 5) * 0.4);
  const ry = w * 0.32;
  const away = { x: -look.lightScreen.x, y: -look.lightScreen.y };
  softEllipse(ctx, { x: at.x + away.x * w * 0.6, y: at.y + u * 0.05 }, w * 1.5, u * 0.22, 0, look.shadow, look.night ? 0.55 : 0.32, 0.6);
  ctx.save();
  ctx.lineJoin = "round";
  // The plinth.
  ctx.fillStyle = stone.stoneShade;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, w * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = Math.max(1, u * 0.04);
  ctx.stroke();
  // The shaft, lit from the sun's side, with a jagged broken top.
  const top = at.y - h;
  const jag = (t: number) => top + Math.sin(t * 11 + cell.x) * ry * 0.5 + (t - 0.5) * ry * 0.8;
  ctx.beginPath();
  ctx.moveTo(at.x - w, at.y - ry * 0.2);
  ctx.lineTo(at.x - w, jag(0));
  for (let i = 1; i <= 8; i++) ctx.lineTo(at.x - w + (2 * w * i) / 8, jag(i / 8));
  ctx.lineTo(at.x + w, at.y - ry * 0.2);
  ctx.ellipse(at.x, at.y - ry * 0.2, w, ry, 0, 0, Math.PI);
  ctx.closePath();
  const body = ctx.createLinearGradient(at.x - w, 0, at.x + w, 0);
  body.addColorStop(0, look.lightScreen.x < 0 ? stone.stoneLit : stone.stoneShade);
  body.addColorStop(0.55, stone.stone);
  body.addColorStop(1, look.lightScreen.x < 0 ? mix(stone.stoneShade, look.ink, 0.2) : stone.stoneLit);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.clip();
  // Flutes.
  ctx.strokeStyle = alpha(stone.mortar, 0.45);
  ctx.lineWidth = Math.max(0.7, u * 0.025);
  for (let i = 1; i < 7; i++) {
    const x = at.x - w + (2 * w * i) / 7;
    const bulge = Math.sqrt(1 - ((x - at.x) / w) ** 2) * ry;
    ctx.beginPath();
    ctx.moveTo(x, at.y - ry * 0.2 + bulge);
    ctx.lineTo(x, top - ry);
    ctx.stroke();
  }
  ctx.restore();
  // The broken face on top, a little lighter.
  ctx.fillStyle = alpha(stone.coping, 0.9);
  ctx.beginPath();
  ctx.moveTo(at.x - w, jag(0));
  for (let i = 1; i <= 8; i++) ctx.lineTo(at.x - w + (2 * w * i) / 8, jag(i / 8));
  ctx.lineTo(at.x + w * 0.7, top - ry * 0.9);
  ctx.lineTo(at.x - w * 0.6, top - ry * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A trapdoor in the sand where a burrow would be: planks round a dark opening; caved in, its planks lie broken across it. */
export function trapdoor(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint, state: "open" | "caved", ribbon: string | null) {
  const u = at.scale;
  const wood = look.night ? { fill: "#6a4a38", shade: "#3a2820" } : { fill: "#a8743e", shade: "#6e4626" };
  ctx.save();
  ctx.lineWidth = Math.max(1, u * 0.035);
  ctx.strokeStyle = look.ink;
  ctx.fillStyle = wood.fill;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, u * 0.46, u * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = state === "open" ? (look.night ? "#05030a" : "#1c120c") : wood.shade;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y + u * 0.01, u * 0.34, u * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (state === "caved") {
    ctx.fillStyle = wood.fill;
    for (const [dx, rot] of [
      [-0.12, 0.3],
      [0.1, -0.25],
    ]) {
      ctx.save();
      ctx.translate(at.x + dx * u, at.y);
      ctx.rotate(rot);
      ctx.fillRect(-u * 0.32, -u * 0.04, u * 0.64, u * 0.08);
      ctx.strokeRect(-u * 0.32, -u * 0.04, u * 0.64, u * 0.08);
      ctx.restore();
    }
  }
  if (ribbon) {
    ctx.fillStyle = ribbon;
    ctx.beginPath();
    ctx.moveTo(at.x + u * 0.42, at.y - u * 0.05);
    ctx.lineTo(at.x + u * 0.44, at.y - u * 0.6);
    ctx.lineTo(at.x + u * 0.72, at.y - u * 0.5);
    ctx.lineTo(at.x + u * 0.44, at.y - u * 0.4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** The player's stone as three round shields stacked against each other. */
export function shieldStack(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint) {
  const u = at.scale;
  const stone = stoneFor(look);
  softEllipse(ctx, { x: at.x + u * 0.12, y: at.y + u * 0.06 }, u * 0.45, u * 0.16, 0, look.shadow, look.night ? 0.5 : 0.3, 0.6);
  ctx.save();
  ctx.lineWidth = Math.max(1, u * 0.04);
  ctx.strokeStyle = look.ink;
  for (const [dx, dy, r, color] of [
    [-0.14, -0.22, 0.24, stone.banners[0].cloth],
    [0.14, -0.24, 0.24, stone.banners[1].cloth],
    [0, -0.36, 0.26, look.night ? "#8a6048" : "#c8894e"],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(at.x + dx * u, at.y + dy * u, r * u * 0.8, r * u, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = stone.banners[0].trim;
    ctx.beginPath();
    ctx.arc(at.x + dx * u, at.y + dy * u, u * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** A wicker basket of carrots where a carrot patch would be. */
export function basket(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint) {
  const u = at.scale;
  const weave = look.night ? { fill: "#7a5a3a", line: "#4a3424" } : { fill: "#c89a5a", line: "#8a6232" };
  softEllipse(ctx, { x: at.x + u * 0.08, y: at.y + u * 0.05 }, u * 0.45, u * 0.15, 0, look.shadow, look.night ? 0.5 : 0.28, 0.6);
  ctx.save();
  ctx.lineWidth = Math.max(1, u * 0.035);
  ctx.strokeStyle = look.ink;
  // Carrot tops poking out, then the basket in front of them.
  ctx.fillStyle = look.night ? "#c8743d" : "#f08a2a";
  for (const dx of [-0.12, 0.02, 0.15]) {
    ctx.beginPath();
    ctx.ellipse(at.x + dx * u, at.y - u * 0.34, u * 0.05, u * 0.1, dx, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = weave.fill;
  ctx.beginPath();
  ctx.moveTo(at.x - u * 0.34, at.y - u * 0.3);
  ctx.lineTo(at.x + u * 0.34, at.y - u * 0.3);
  ctx.lineTo(at.x + u * 0.26, at.y);
  ctx.lineTo(at.x - u * 0.26, at.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = weave.line;
  ctx.lineWidth = Math.max(0.8, u * 0.025);
  for (const y of [-0.2, -0.1]) {
    ctx.beginPath();
    ctx.moveTo(at.x - u * 0.31, at.y + y * u);
    ctx.lineTo(at.x + u * 0.31, at.y + y * u);
    ctx.stroke();
  }
  ctx.restore();
}
