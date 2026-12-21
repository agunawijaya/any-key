import { css, mix, shade, type Rgb } from "../../scene/color";
import type { Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";
import type { BridgeGeometry, RiverGeometry, TeamPose } from "../types";
import { paletteFor } from "./palette";

/*
 * What Field Artillery adds to the 1970s' side view and is its own. A
 * self-propelled gun needs no team to move it: what comes up when the
 * battery shifts is its tracked ammunition carrier, which closes up behind
 * it for the move. The river is a slow brown one in a dry wash, and the
 * bridge over it a steel truss on concrete piers.
 */

/** The river in its wash: silty water, pale where the sky lies on it, with the lights that shine on it at night. */
export function drawRiver(ctx: Ctx, river: RiverGeometry, appearance: Appearance) {
  const { left, right, surface, bed, bankY, lights, time, moonlit } = river;
  const night = appearance === "night";
  const pal = paletteFor(appearance);
  const depth = bed - surface;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(left, bed);
  for (let x = left; x <= right; x += 3) ctx.lineTo(x, Math.max(surface, bankY(x)));
  ctx.lineTo(right, bed);
  ctx.closePath();
  ctx.clip();
  const silt: Rgb = [122, 108, 82];
  const g = ctx.createLinearGradient(0, surface, 0, bed);
  g.addColorStop(0, night ? css(mix(pal.dustDark, pal.rim, moonlit ? 0.4 : 0.2)) : css(mix(silt, pal.skyLow, 0.45)));
  g.addColorStop(1, night ? css(shade(pal.dustDark, 0.45)) : css(shade(silt, 0.7)));
  ctx.fillStyle = g;
  ctx.fillRect(left, surface - 2, right - left, depth + 2);
  // Slow ripples, and a pale sandbar or two showing through.
  ctx.fillStyle = css(night ? pal.rim : [236, 226, 200], night ? 0.12 : 0.3);
  for (let k = 0; k < 7; k++) {
    const y = surface + depth * (0.12 + k * 0.12);
    const drift = Math.sin(time * 0.5 + k * 1.9) * depth * 0.4;
    const x = left + (right - left) * ((k * 0.37) % 1) + drift;
    ctx.fillRect(x, y, (right - left) * 0.16, Math.max(1, depth * 0.03));
  }
  ctx.globalCompositeOperation = "lighter";
  for (const light of lights) {
    for (let k = 0; k < 10; k++) {
      const y = surface + 1 + k * (depth / 10);
      const reach = depth * (0.8 + k * 0.45) * (0.7 + 0.3 * Math.sin(time * 2.1 + k * 2.3));
      ctx.fillStyle = `rgb(226 236 255 / ${(night ? 0.4 : 0.15) * light.intensity * (1 - k / 11)})`;
      ctx.fillRect(light.x - reach, y, reach * 2, Math.max(1, depth * 0.06));
    }
  }
  ctx.restore();
}

const SPANS = 3;

/**
 * A steel truss bridge across the wash: three spans of girders on concrete
 * piers, a flat deck. Damaged, the middle span sags with a scorch on it;
 * destroyed, it has dropped into the river at one end.
 */
export function drawBridge(ctx: Ctx, bridge: BridgeGeometry, appearance: Appearance) {
  const { x0, x1, deckY, footY, scale, light, state } = bridge;
  const night = appearance === "night";
  const steel: Rgb = night ? mix([22, 30, 42], [150, 160, 172], light * 0.8) : [112, 96, 82];
  const concrete: Rgb = night ? mix([52, 62, 76], [190, 194, 198], light * 0.8) : [196, 188, 170];
  const span = (x1 - x0) / SPANS;
  const truss = scale * 0.03;
  const deck = Math.max(1.5, scale * 0.006);
  ctx.save();
  ctx.lineCap = "round";
  for (let k = 0; k <= SPANS; k++) pierUnder(ctx, x0 + k * span, deckY + deck, footY(x0 + k * span), scale * 0.011, concrete);
  for (let k = 0; k < SPANS; k++) {
    const middle = k === 1;
    const drop = middle ? (state === "destroyed" ? scale * 0.05 : state === "damaged" ? scale * 0.008 : 0) : 0;
    ctx.save();
    ctx.translate(x0 + k * span, deckY);
    // The broken span hangs from its left pier, its far end in the water.
    ctx.rotate(Math.atan2(drop, span));
    trussSpan(ctx, span, truss, deck, steel, middle && state !== "intact" ? shade(steel, 0.5) : steel);
    ctx.restore();
  }
  ctx.restore();
}

/** A concrete pier from the deck down to the slope or the river bed, wider at its cap. */
function pierUnder(ctx: Ctx, x: number, top: number, foot: number, width: number, concrete: Rgb) {
  const g = ctx.createLinearGradient(x - width, 0, x + width, 0);
  g.addColorStop(0, css(shade(concrete, 1.08)));
  g.addColorStop(1, css(shade(concrete, 0.7)));
  ctx.fillStyle = g;
  ctx.fillRect(x - width * 0.6, top, width * 1.2, Math.max(0, foot - top) + 2);
  ctx.fillRect(x - width, top, width * 2, width * 0.7);
}

/** One span from (0, 0): the deck, the top chord, and the zigzag of diagonals between them. */
function trussSpan(ctx: Ctx, span: number, height: number, deck: number, steel: Rgb, web: Rgb) {
  const panels = 6;
  const inset = span * 0.08;
  ctx.fillStyle = css(shade(steel, 0.75));
  ctx.fillRect(0, 0, span, deck);
  ctx.fillStyle = css(shade(steel, 1.25));
  ctx.fillRect(0, 0, span, deck * 0.35);
  ctx.strokeStyle = css(web);
  ctx.lineWidth = Math.max(1, height * 0.07);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(inset, -height);
  ctx.lineTo(span - inset, -height);
  ctx.lineTo(span, 0);
  // Posts at every panel point, and diagonals leaning in towards the middle of the span.
  for (let k = 1; k < panels; k++) {
    const x = (span * k) / panels;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, -height);
    const towards = k < panels / 2 ? 1 : -1;
    if (k !== panels / 2) ctx.lineTo(x + (towards * span) / panels, 0);
  }
  ctx.stroke();
}

/**
 * The ammunition carrier, its tow hook at (x, y), facing right, at the scale
 * of a gun whose unit is `unit` pixels: a low tracked box with a cab forward
 * and a canvas over its load. Its tracks run while `pose.step` advances.
 */
export function drawCarrier(ctx: Ctx, x: number, y: number, unit: number, pose: TeamPose, appearance: Appearance) {
  const night = appearance === "night";
  const olive: Rgb = night ? [48, 62, 66] : [90, 96, 58];
  const dark: Rgb = night ? [14, 18, 24] : [48, 46, 40];
  const u = unit;
  // The hook is under the howitzer's hull, which runs a unit further back: the carrier stands clear of it.
  const left = x - u * 5.5;
  // A little pitch as it rolls over the ground.
  const bob = Math.sin(pose.step * Math.PI * 2) * u * 0.015;
  ctx.fillStyle = css(dark);
  ctx.beginPath();
  ctx.roundRect(left, y - u * 0.6, u * 3.4, u * 0.6, u * 0.28);
  ctx.fill();
  for (let k = 0; k < 5; k++) {
    const wx = left + u * 0.42 + k * u * 0.64;
    ctx.fillStyle = css(shade(olive, 0.6));
    ctx.beginPath();
    ctx.arc(wx, y - u * 0.28, u * 0.23, 0, Math.PI * 2);
    ctx.fill();
    // One spoke per wheel, so the turning shows.
    ctx.strokeStyle = css(dark);
    ctx.lineWidth = Math.max(0.6, u * 0.04);
    ctx.beginPath();
    ctx.moveTo(wx, y - u * 0.28);
    ctx.lineTo(wx + Math.cos(pose.wheelTurn) * u * 0.2, y - u * 0.28 + Math.sin(pose.wheelTurn) * u * 0.2);
    ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, y - u * 1.5, 0, y - u * 0.55);
  g.addColorStop(0, css(shade(olive, 1.3)));
  g.addColorStop(1, css(shade(olive, 0.75)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(left - u * 0.05, y - u * 0.55 + bob);
  ctx.lineTo(left - u * 0.05, y - u * 1.3 + bob);
  ctx.quadraticCurveTo(left + u * 1.1, y - u * 1.6 + bob, left + u * 2.2, y - u * 1.3 + bob);
  ctx.lineTo(left + u * 2.3, y - u * 1.45 + bob);
  ctx.lineTo(left + u * 3.1, y - u * 1.45 + bob);
  ctx.lineTo(left + u * 3.5, y - u * 0.95 + bob);
  ctx.lineTo(left + u * 3.5, y - u * 0.55 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(night ? [40, 48, 56] : [150, 176, 190]);
  ctx.fillRect(left + u * 2.5, y - u * 1.36 + bob, u * 0.55, u * 0.3);
  // The tow bar back to the hook.
  ctx.strokeStyle = css(dark);
  ctx.lineWidth = Math.max(1, u * 0.06);
  ctx.beginPath();
  ctx.moveTo(left + u * 3.5, y - u * 0.5);
  ctx.lineTo(x - u * 0.85, y - u * 0.5);
  ctx.stroke();
}
