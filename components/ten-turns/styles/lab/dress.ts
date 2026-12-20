/*
 * The Sci-Fi Lab's costumes over the Storybook's figures: the kid's blue
 * lab cap with goggles pushed up on it and a clipboard in hand; the
 * specimen's glowing markings, chevrons down its back and a stripe on its
 * brow, brighter when it means business and brightest in the dark.
 */

import type { KidDress, KidPose } from "../storybook/kid";
import type { Look } from "../storybook/look";
import { alpha } from "../storybook/paint";
import type { RabbitDress } from "../storybook/rabbit";
import { chamberFor } from "./look";

function inked(ctx: CanvasRenderingContext2D, look: Look, width: number) {
  ctx.strokeStyle = look.ink;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.stroke();
}

/** A soft lab cap with a pair of goggles pushed up on it. Brim at y -1.22. */
export function labCap(ctx: CanvasRenderingContext2D, look: Look) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-0.44, -1.22);
  ctx.bezierCurveTo(-0.48, -1.55, -0.22, -1.7, 0.03, -1.68);
  ctx.bezierCurveTo(0.3, -1.66, 0.48, -1.5, 0.45, -1.22);
  ctx.quadraticCurveTo(0, -1.18, -0.44, -1.22);
  ctx.closePath();
  ctx.fillStyle = look.kid.hat;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = alpha(look.kid.hatShade, 0.85);
  ctx.beginPath();
  ctx.ellipse(0.34, -1.38, 0.2, 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  inked(ctx, look, 0.024);
  // The goggles: a strap round the cap and two round lenses on the front.
  ctx.strokeStyle = look.night ? "#2a2e36" : "#3a4250";
  ctx.lineWidth = 0.06;
  ctx.beginPath();
  ctx.moveTo(-0.45, -1.38);
  ctx.quadraticCurveTo(0, -1.46, 0.46, -1.38);
  ctx.stroke();
  const lens = look.night ? "#3a8a8a" : "#8fe0f0";
  for (const x of [-0.15, 0.17]) {
    ctx.beginPath();
    ctx.ellipse(x, -1.42, 0.13, 0.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = look.night ? "#5a5e6a" : "#c8d2da";
    ctx.fill();
    inked(ctx, look, 0.02);
    ctx.beginPath();
    ctx.ellipse(x, -1.42, 0.09, 0.065, 0, 0, Math.PI * 2);
    ctx.fillStyle = lens;
    ctx.fill();
    ctx.fillStyle = alpha("#ffffff", 0.8);
    ctx.beginPath();
    ctx.ellipse(x - 0.03, -1.445, 0.03, 0.015, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A clipboard held up in the near hand, with a sheet of notes and a pen clipped on. */
function clipboard(ctx: CanvasRenderingContext2D, look: Look, pose: KidPose) {
  const hand = pose.hands.left;
  ctx.save();
  ctx.translate(hand.x - 0.02, hand.y - 0.06);
  ctx.rotate(-0.18);
  ctx.beginPath();
  ctx.roundRect(-0.16, -0.22, 0.32, 0.42, 0.03);
  ctx.fillStyle = look.night ? "#6a5a4a" : "#b8875a";
  ctx.fill();
  inked(ctx, look, 0.02);
  ctx.fillStyle = look.night ? "#c8c8c0" : "#fbfbf6";
  ctx.fillRect(-0.12, -0.16, 0.24, 0.32);
  ctx.strokeStyle = alpha(look.night ? "#6a7a8a" : "#7a9ab8", 0.9);
  ctx.lineWidth = 0.014;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(-0.09, -0.1 + i * 0.055);
    ctx.lineTo(0.09 - (i % 2) * 0.05, -0.1 + i * 0.055);
    ctx.stroke();
  }
  ctx.fillStyle = look.night ? "#8a8e96" : "#c8d0d8";
  ctx.beginPath();
  ctx.roundRect(-0.07, -0.25, 0.14, 0.06, 0.02);
  ctx.fill();
  inked(ctx, look, 0.016);
  ctx.restore();
}

export const SCIENTIST: KidDress = { hat: labCap, front: clipboard, lantern: false };

/** Glowing marks drawn with a halo: brighter with menace, and much brighter by night. */
function glow(ctx: CanvasRenderingContext2D, look: Look, menace: number, draw: () => void) {
  const c = chamberFor(look);
  const strength = (look.night ? 0.75 : 0.45) + menace * 0.35;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = c.markingGlow;
  ctx.shadowBlur = look.night ? 14 : 6;
  ctx.strokeStyle = alpha(c.marking, Math.min(1, strength));
  ctx.lineWidth = 0.05;
  draw();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = alpha("#ffffff", look.night ? 0.8 : 0.55);
  ctx.lineWidth = 0.016;
  draw();
  ctx.restore();
}

function markings(ctx: CanvasRenderingContext2D, look: Look, pose: "sit" | "leap", menace: number) {
  glow(ctx, look, menace, () => {
    // Three chevrons down the back, pointing at the head.
    const marks = pose === "sit" ? [{ x: -0.32, y: -0.66 }, { x: -0.14, y: -0.84 }, { x: 0.06, y: -0.92 }] : [{ x: -0.36, y: -0.2 }, { x: -0.12, y: -0.26 }, { x: 0.12, y: -0.28 }];
    for (const m of marks) {
      ctx.beginPath();
      ctx.moveTo(m.x - 0.07, m.y + 0.08);
      ctx.lineTo(m.x + 0.05, m.y);
      ctx.lineTo(m.x - 0.07, m.y - 0.08);
      ctx.stroke();
    }
  });
}

function browStripe(ctx: CanvasRenderingContext2D, look: Look, _pose: "sit" | "leap", menace: number) {
  glow(ctx, look, menace, () => {
    ctx.beginPath();
    ctx.moveTo(0.02, -1.3);
    ctx.lineTo(0.1, -1.22);
    ctx.lineTo(0.04, -1.16);
    ctx.lineTo(0.12, -1.08);
    ctx.stroke();
  });
}

export const SPECIMEN: RabbitDress = { head: browStripe, body: markings, snatched: labCap };
