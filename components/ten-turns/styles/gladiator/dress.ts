/*
 * The costumes of the Gladiator Arena, drawn over the Storybook's figures in
 * their own units: the challenger's leather cap with a bronze brim and their
 * round wooden shield, and the champion rabbit's tiny crested helmet.
 */

import type { KidDress, KidPose } from "../storybook/kid";
import type { Look } from "../storybook/look";
import { alpha } from "../storybook/paint";
import type { RabbitDress } from "../storybook/rabbit";

const bronze = (look: Look) => (look.night ? { fill: "#b98a4a", shade: "#7a5428", shine: "#ffd9a0" } : { fill: "#d9a441", shade: "#a06a1e", shine: "#fff1b8" });
const crest = (look: Look) => (look.night ? { fill: "#b8322a", shade: "#7a1e1a" } : { fill: "#d8322a", shade: "#a01e18" });

function outline(ctx: CanvasRenderingContext2D, look: Look, width: number) {
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.stroke();
}

/** The challenger's cap: a snug leather dome over the hair with a bronze brim band and a stud on top. Brim at y -1.22. */
export function leatherCap(ctx: CanvasRenderingContext2D, look: Look) {
  const leather = look.kid.hat;
  const b = bronze(look);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-0.43, -1.22);
  ctx.bezierCurveTo(-0.45, -1.52, -0.22, -1.66, 0.02, -1.66);
  ctx.bezierCurveTo(0.26, -1.66, 0.45, -1.52, 0.44, -1.22);
  ctx.closePath();
  ctx.fillStyle = leather;
  ctx.fill();
  // Shade on the side away from the sun, and the stitched seams.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = alpha(look.kid.hatShade, 0.9);
  ctx.beginPath();
  ctx.ellipse(0.32, -1.36, 0.22, 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  outline(ctx, look, 0.024);
  ctx.strokeStyle = alpha(look.night ? "#e0c8a0" : "#f2dcb0", 0.7);
  ctx.lineWidth = 0.014;
  ctx.setLineDash([0.03, 0.03]);
  ctx.beginPath();
  ctx.moveTo(0.02, -1.64);
  ctx.quadraticCurveTo(0.04, -1.45, 0.02, -1.3);
  ctx.stroke();
  ctx.setLineDash([]);
  // The bronze brim band.
  ctx.beginPath();
  ctx.roundRect(-0.47, -1.32, 0.94, 0.12, 0.05);
  ctx.fillStyle = b.fill;
  ctx.fill();
  outline(ctx, look, 0.022);
  ctx.fillStyle = alpha(b.shine, 0.8);
  ctx.beginPath();
  ctx.ellipse(-0.22, -1.285, 0.12, 0.02, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0.02, -1.69, 0.05, 0, Math.PI * 2);
  ctx.fillStyle = b.fill;
  ctx.fill();
  outline(ctx, look, 0.018);
  ctx.restore();
}

/**
 * The round wooden shield on the challenger's near arm: planks, a rim of
 * bronze, a boss in the middle. It moves with the near hand; a raised hand
 * lifts it, so a cower hides behind it and a cheer waves it.
 */
function shield(ctx: CanvasRenderingContext2D, look: Look, pose: KidPose) {
  const hand = pose.hands.left;
  const b = bronze(look);
  const wood = look.night ? { fill: "#8a6048", shade: "#5a3c2c", grain: "#3a2418" } : { fill: "#c8894e", shade: "#9a6232", grain: "#7a4a22" };
  const r = 0.34;
  ctx.save();
  ctx.translate(hand.x - 0.05, hand.y + 0.02);
  ctx.scale(0.82, 1);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = wood.fill;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Planks, and the shade of the rounded face away from the light.
  ctx.strokeStyle = alpha(wood.grain, 0.55);
  ctx.lineWidth = 0.014;
  for (const x of [-0.17, 0, 0.17]) {
    ctx.beginPath();
    ctx.moveTo(x, -r);
    ctx.lineTo(x, r);
    ctx.stroke();
  }
  ctx.fillStyle = alpha(wood.shade, 0.6);
  ctx.beginPath();
  ctx.arc(r * 0.35, r * 0.3, r * 0.95, 0, Math.PI * 2);
  ctx.arc(-r * 0.1, -r * 0.1, r * 0.95, 0, Math.PI * 2, true);
  ctx.fill("evenodd");
  ctx.restore();
  // The bronze rim and boss.
  ctx.strokeStyle = b.fill;
  ctx.lineWidth = 0.06;
  ctx.beginPath();
  ctx.arc(0, 0, r - 0.03, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  outline(ctx, look, 0.024);
  ctx.beginPath();
  ctx.arc(0, 0, 0.09, 0, Math.PI * 2);
  ctx.fillStyle = b.fill;
  ctx.fill();
  outline(ctx, look, 0.02);
  ctx.fillStyle = alpha(b.shine, 0.85);
  ctx.beginPath();
  ctx.arc(-0.03, -0.03, 0.03, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export const CHALLENGER: KidDress = { hat: leatherCap, front: shield, lantern: false };

/**
 * The champion's helmet: a bronze bowl between the ears with a cheek guard,
 * a tall red crest of horsehair from front to back, drawn in the rabbit's
 * head units (the head is centred at (0.08, -1.0)).
 */
function helmet(ctx: CanvasRenderingContext2D, look: Look, pose: "sit" | "leap") {
  const b = bronze(look);
  const c = crest(look);
  ctx.save();
  ctx.translate(0.08, -1.18);
  ctx.rotate(pose === "leap" ? 0.15 : -0.05);
  // The crest, fanned along the top.
  ctx.beginPath();
  ctx.moveTo(-0.2, -0.12);
  ctx.bezierCurveTo(-0.38, -0.42, -0.1, -0.62, 0.12, -0.5);
  ctx.bezierCurveTo(0.3, -0.42, 0.34, -0.25, 0.24, -0.12);
  ctx.closePath();
  ctx.fillStyle = c.fill;
  ctx.fill();
  outline(ctx, look, 0.022);
  ctx.strokeStyle = alpha(c.shade, 0.9);
  ctx.lineWidth = 0.016;
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    ctx.beginPath();
    ctx.moveTo(-0.15 + t * 0.35, -0.14);
    ctx.quadraticCurveTo(-0.2 + t * 0.4, -0.35, -0.12 + t * 0.4, -0.46 + Math.sin(t * 3) * 0.04);
    ctx.stroke();
  }
  // The bowl.
  ctx.beginPath();
  ctx.moveTo(-0.3, 0.02);
  ctx.bezierCurveTo(-0.32, -0.2, -0.16, -0.26, 0.02, -0.26);
  ctx.bezierCurveTo(0.2, -0.26, 0.34, -0.18, 0.32, 0.02);
  ctx.closePath();
  ctx.fillStyle = b.fill;
  ctx.fill();
  outline(ctx, look, 0.022);
  ctx.fillStyle = alpha(b.shade, 0.7);
  ctx.beginPath();
  ctx.ellipse(0.2, -0.08, 0.1, 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = alpha(b.shine, 0.85);
  ctx.beginPath();
  ctx.ellipse(-0.14, -0.16, 0.07, 0.03, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // The brim and a cheek guard down the near side.
  ctx.beginPath();
  ctx.roundRect(-0.34, -0.02, 0.7, 0.07, 0.03);
  ctx.fillStyle = b.shade;
  ctx.fill();
  outline(ctx, look, 0.018);
  ctx.beginPath();
  ctx.moveTo(0.26, 0.04);
  ctx.quadraticCurveTo(0.34, 0.16, 0.28, 0.24);
  ctx.lineTo(0.2, 0.2);
  ctx.quadraticCurveTo(0.22, 0.12, 0.18, 0.04);
  ctx.closePath();
  ctx.fillStyle = b.fill;
  ctx.fill();
  outline(ctx, look, 0.016);
  ctx.restore();
}

export const CHAMPION: RabbitDress = { head: (ctx, look, pose) => helmet(ctx, look, pose), snatched: leatherCap };
