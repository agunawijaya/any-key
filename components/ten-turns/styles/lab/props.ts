/*
 * The Sci-Fi Lab's things on the chamber floor, in screen points like the
 * Storybook's props. A rock is a steel equipment crate with a hazard band
 * and a status light.
 */

import type { ScreenPoint } from "../../scene/camera";
import { softEllipse } from "../storybook/fx";
import type { Look } from "../storybook/look";
import { alpha, hash2, type Pt } from "../storybook/paint";
import { chamberFor } from "./look";

export function crate(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint, cell: Pt) {
  const c = chamberFor(look);
  const u = at.scale;
  const w = u * (0.46 + hash2(cell.x, cell.y, 3) * 0.08);
  const d = w * 0.42;
  const h = u * (0.5 + hash2(cell.x, cell.y, 5) * 0.2);
  softEllipse(ctx, { x: at.x, y: at.y + u * 0.04 }, w * 1.4, u * 0.2, 0, look.shadow, look.night ? 0.6 : 0.25, 0.6);
  const base = at.y + d * 0.5;
  const front = [
    { x: at.x - w, y: base - h },
    { x: at.x + w, y: base - h },
    { x: at.x + w, y: base },
    { x: at.x - w, y: base },
  ];
  const top = [
    { x: at.x - w, y: base - h },
    { x: at.x + w, y: base - h },
    { x: at.x + w * 0.85, y: base - h - d },
    { x: at.x - w * 0.85, y: base - h - d },
  ];
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(1, u * 0.04);
  ctx.strokeStyle = look.ink;
  const face = (pts: Pt[], fill: string) => {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  face(front, look.night ? "#4a4e5a" : "#c2ccd4");
  face(top, look.night ? "#5e6270" : "#e6ecf0");
  // A hazard band across the front and a status light.
  ctx.save();
  ctx.beginPath();
  ctx.rect(at.x - w, base - h * 0.45, w * 2, h * 0.18);
  ctx.clip();
  for (let i = -6; i < 10; i++) {
    ctx.fillStyle = c.hazard[i & 1];
    ctx.beginPath();
    const x = at.x - w + i * w * 0.18;
    ctx.moveTo(x, base - h * 0.27);
    ctx.lineTo(x + w * 0.18, base - h * 0.27);
    ctx.lineTo(x + w * 0.36, base - h * 0.45);
    ctx.lineTo(x + w * 0.18, base - h * 0.45);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = alpha(look.ink, 0.5);
  ctx.strokeRect(at.x - w, base - h * 0.45, w * 2, h * 0.18);
  const light = { x: at.x + w * 0.7, y: base - h * 0.75 };
  ctx.fillStyle = look.night ? c.beacon : c.screen;
  ctx.shadowColor = ctx.fillStyle;
  ctx.shadowBlur = u * 0.3;
  ctx.beginPath();
  ctx.arc(light.x, light.y, u * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A floor vent where a burrow would be: a round grate over the dark; sealed with a hazard cross once it caves in. Tunnel ends carry a coloured ring. */
export function vent(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint, state: "open" | "caved", ribbon: string | null) {
  const c = chamberFor(look);
  const u = at.scale;
  ctx.save();
  ctx.lineWidth = Math.max(1, u * 0.035);
  ctx.strokeStyle = look.ink;
  // The collar.
  ctx.fillStyle = look.night ? "#4a4e5a" : "#b8c4ce";
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, u * 0.46, u * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = state === "open" ? (look.night ? "#05060a" : "#1a2028") : look.night ? "#3a3e48" : "#9aa7b2";
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, u * 0.36, u * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = look.night ? "#5a5e6a" : "#7a8894";
  ctx.lineWidth = Math.max(1, u * 0.04);
  for (let k = -3; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(at.x + k * u * 0.1, at.y - u * 0.2);
    ctx.lineTo(at.x + k * u * 0.1, at.y + u * 0.2);
    ctx.stroke();
  }
  if (state === "caved") {
    ctx.strokeStyle = c.hazard[0];
    ctx.lineWidth = Math.max(2, u * 0.08);
    ctx.beginPath();
    ctx.moveTo(at.x - u * 0.3, at.y - u * 0.12);
    ctx.lineTo(at.x + u * 0.3, at.y + u * 0.12);
    ctx.moveTo(at.x + u * 0.3, at.y - u * 0.12);
    ctx.lineTo(at.x - u * 0.3, at.y + u * 0.12);
    ctx.stroke();
  }
  ctx.restore();
  if (ribbon) {
    ctx.strokeStyle = ribbon;
    ctx.lineWidth = Math.max(2, u * 0.07);
    ctx.beginPath();
    ctx.ellipse(at.x, at.y, u * 0.46, u * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A bait capsule where a carrot would be: a glowing pill, half clear and half orange. */
export function capsule(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint, lift = 0, spin = 0.3) {
  const u = at.scale;
  ctx.save();
  if (lift < 0.05) softEllipse(ctx, { x: at.x, y: at.y + u * 0.04 }, u * 0.34, u * 0.1, 0, look.shadow, look.night ? 0.45 : 0.25, 0.6);
  ctx.translate(at.x, at.y - u * 0.1);
  ctx.rotate(spin);
  ctx.lineWidth = Math.max(1, u * 0.035);
  ctx.strokeStyle = look.ink;
  ctx.fillStyle = look.night ? "#ff9a4a" : "#ff8a2a";
  ctx.shadowColor = "#ffb060";
  ctx.shadowBlur = look.night ? u * 0.5 : u * 0.2;
  ctx.beginPath();
  ctx.roundRect(-u * 0.28, -u * 0.1, u * 0.28, u * 0.2, [u * 0.1, 0, 0, u * 0.1]);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.stroke();
  ctx.fillStyle = alpha(look.night ? "#c8e8f0" : "#e8f6fa", 0.9);
  ctx.beginPath();
  ctx.roundRect(0, -u * 0.1, u * 0.28, u * 0.2, [0, u * 0.1, u * 0.1, 0]);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = alpha("#ffffff", 0.8);
  ctx.fillRect(-u * 0.2, -u * 0.06, u * 0.36, u * 0.03);
  ctx.restore();
}

/** A bait dispenser where a carrot patch would be: a low pod with a capsule waiting in its cup. */
export function dispenser(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint, time: number) {
  const u = at.scale;
  const c = chamberFor(look);
  ctx.save();
  ctx.lineWidth = Math.max(1, u * 0.035);
  ctx.strokeStyle = look.ink;
  ctx.fillStyle = look.night ? "#4a4e5a" : "#d8e0e6";
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, u * 0.4, u * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(at.x - u * 0.3, at.y);
  ctx.lineTo(at.x - u * 0.22, at.y - u * 0.22);
  ctx.lineTo(at.x + u * 0.22, at.y - u * 0.22);
  ctx.lineTo(at.x + u * 0.3, at.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = c.screen;
  ctx.fillRect(at.x - u * 0.12, at.y - u * 0.15, u * 0.24, u * 0.04);
  ctx.restore();
  capsule(ctx, look, { ...at, y: at.y - u * 0.18 }, 1, -0.2 + Math.sin(time * 2) * 0.05);
}

/** A force-field pylon where the player's stone would be: a short post with a glowing ring humming round it. */
export function pylon(ctx: CanvasRenderingContext2D, look: Look, at: ScreenPoint) {
  const u = at.scale;
  const c = chamberFor(look);
  softEllipse(ctx, { x: at.x + u * 0.1, y: at.y + u * 0.05 }, u * 0.4, u * 0.15, 0, look.shadow, look.night ? 0.5 : 0.25, 0.6);
  ctx.save();
  ctx.lineWidth = Math.max(1, u * 0.035);
  ctx.strokeStyle = look.ink;
  ctx.fillStyle = look.night ? "#5a5e6a" : "#c8d2da";
  ctx.beginPath();
  ctx.roundRect(at.x - u * 0.12, at.y - u * 0.62, u * 0.24, u * 0.62, u * 0.04);
  ctx.fill();
  ctx.stroke();
  for (const y of [-0.5, -0.3]) {
    ctx.save();
    ctx.strokeStyle = c.marking;
    ctx.shadowColor = c.markingGlow;
    ctx.shadowBlur = u * 0.4;
    ctx.lineWidth = Math.max(1.5, u * 0.05);
    ctx.beginPath();
    ctx.ellipse(at.x, at.y + y * u, u * 0.26, u * 0.08, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
