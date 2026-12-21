import { prefersReducedMotion } from "@/lib/kit/appearance";
import { createRng } from "@/lib/kit/rng";
import { css, mix, type Rgb } from "../../scene/color";
import { fbm1, smoothstep } from "../../scene/noise";
import { applyGrain, dab, type Ctx } from "../../scene/paint";
import { puff, PUFF_VARIANTS } from "../../scene/particles";
import type { Appearance, SideFrameInfo } from "../../scene/side";
import { ERA_ID, paletteFor, type Palette } from "./palette";

/*
 * The sky over the plain: very wide and high, cirrus combed out across the
 * top, a few small fair-weather clouds low down, a jet's contrail ruled
 * across it and the heat haze thickening to the horizon. By night a clear
 * black sky full of stars, the glow of a town far off, and a helicopter's
 * lights crossing.
 */

const HORIZON = 0.6;

export function paintSky(ctx: Ctx, width: number, height: number, appearance: Appearance, horizonShare = HORIZON) {
  const pal = paletteFor(appearance);
  const night = appearance === "night";
  const r = createRng(`${ERA_ID}/sky/${appearance}`).float;
  const horizon = height * horizonShare;
  const k = horizonShare / HORIZON;

  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, css(pal.skyTop));
  g.addColorStop(0.62, css(pal.skyMid));
  g.addColorStop(1, css(pal.skyLow));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  if (night) {
    stars(ctx, width, horizon * 0.92, r);
    moon(ctx, width * 0.7, horizon * 0.24, height * 0.03);
    // A town's glow far off to the left, and the moon's light pooled along the whole horizon.
    dab(ctx, width * 0.18, horizon, width * 0.25, [150, 118, 84], 0.22, 0.25);
    dab(ctx, width * 0.62, horizon, width * 0.6, [120, 150, 190], 0.22, 0.22);
    nightClouds(ctx, width, horizon, height, pal, r);
  } else {
    dab(ctx, width * 0.82, horizon * 0.18, width * 0.4, [255, 250, 230], 0.45, 0.7);
    cirrus(ctx, width, horizon * 0.42 * k, pal, r);
    contrail(ctx, width, height * 0.16 * k, r);
    smallClouds(ctx, width, horizon - height * 0.07, height, pal, r);
  }
  const haze = ctx.createLinearGradient(0, horizon - height * 0.18, 0, horizon + height * 0.02);
  haze.addColorStop(0, css(pal.haze, 0));
  haze.addColorStop(1, css(pal.haze, night ? 0.7 : 0.85));
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizon - height * 0.18, width, height * 0.22);
  applyGrain(ctx, 0, 0, width, height, night ? 0.18 : 0.2, 3);
}

/** Mares' tails: long thin wisps combed across the upper sky. */
function cirrus(ctx: Ctx, width: number, bottom: number, pal: Palette, r: () => number) {
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const y = bottom * (0.15 + r() * 0.85);
    const x = r() * width;
    const len = width * (0.08 + r() * 0.2);
    const density = smoothstep(-0.2, 0.5, fbm1(x / (width * 0.4), 17, 2));
    if (density < 0.1) continue;
    ctx.strokeStyle = css(pal.cloudLight, (0.1 + r() * 0.22) * density);
    ctx.lineWidth = 1 + r() * 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y - len * 0.05, x + len, y + len * (r() - 0.3) * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

/** A jet's contrail ruled across the sky, spreading and breaking up at its old end. */
function contrail(ctx: Ctx, width: number, y: number, r: () => number) {
  const x0 = width * 0.05;
  const x1 = width * (0.55 + r() * 0.2);
  for (let k = 0; k < 40; k++) {
    const t = k / 39;
    const x = x0 + (x1 - x0) * t;
    const yy = y + t * width * 0.03;
    const spread = 1.5 + (1 - t) * 9;
    const broken = Math.sin(t * 40) > 0.6 && t < 0.4 ? 0.3 : 1;
    dab(ctx, x, yy, spread * 2, [255, 255, 255], (0.12 + t * 0.3) * broken, 0.45);
  }
}

/** A few small flat-bottomed clouds sitting low over the far haze. */
function smallClouds(ctx: Ctx, width: number, base: number, height: number, pal: Palette, r: () => number) {
  for (let i = 0; i < 9; i++) {
    const x = r() * width;
    const s = height * (0.02 + r() * 0.025);
    for (let h = 0; h < 4; h++) {
      const variant = (i * 4 + h) % PUFF_VARIANTS;
      ctx.globalAlpha = 0.75;
      ctx.drawImage(puff(variant, h === 0 ? mix(pal.cloudShadow, pal.cloudLight, 0.5) : pal.cloudLight), x + (h - 1.5) * s * 0.8 - s, base - s * (0.4 + Math.sin((h / 3) * Math.PI) * 0.5) - s * 0.6, s * 2, s * 1.4);
    }
    ctx.globalAlpha = 1;
  }
}

function stars(ctx: Ctx, width: number, height: number, r: () => number) {
  for (let i = 0; i < 340; i++) {
    const x = r() * width;
    const y = r() * r() * height;
    ctx.fillStyle = `rgb(230 236 255 / ${0.2 + r() * 0.7})`;
    ctx.fillRect(x, y, r() < 0.07 ? 2 : 1, r() < 0.07 ? 2 : 1);
  }
  // The Milky Way: a faint band of dust and light across the dark.
  for (let i = 0; i < 60; i++) {
    const t = i / 59;
    dab(ctx, width * t, height * (0.15 + t * 0.5), height * 0.12, [150, 160, 190], 0.035, 0.6);
  }
}

/** A gibbous moon with its halo: the light the whole night plain is painted by. */
function moon(ctx: Ctx, x: number, y: number, radius: number) {
  dab(ctx, x, y, radius * 12, [90, 120, 170], 0.3);
  dab(ctx, x, y, radius * 3.4, [190, 208, 236], 0.3);
  ctx.save();
  ctx.fillStyle = "rgb(238 240 230)";
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  const r = createRng(`${ERA_ID}/moon`).float;
  for (let i = 0; i < 7; i++) dab(ctx, x + (r() - 0.5) * radius * 1.3, y + (r() - 0.5) * radius * 1.3, radius * (0.12 + r() * 0.2), [198, 202, 200], 0.4);
  // The unlit limb, so it is not quite full.
  dab(ctx, x + radius * 1.25, y - radius * 0.3, radius * 1.1, [19, 35, 59], 0.9);
  ctx.restore();
}

/** A few long bars of cloud low down, edged by the moon. */
function nightClouds(ctx: Ctx, width: number, horizon: number, height: number, pal: Palette, r: () => number) {
  for (let i = 0; i < 9; i++) {
    const x = r() * width;
    const y = horizon - height * (0.05 + r() * 0.2);
    const w = width * (0.1 + r() * 0.16);
    dab(ctx, x, y, w, pal.cloudShadow, 0.35, 0.07);
    dab(ctx, x, y - height * 0.006, w * 0.8, pal.cloudLight, 0.3, 0.035);
  }
}

/* ---------- What moves in the sky ---------- */

/** A helicopter crossing far off: by day a dark shape with its rotor's blur, by night only its blinking lights. */
export function skyOverlay(ctx: Ctx, frame: SideFrameInfo) {
  // With less motion the sky holds still: whatever crosses it stays where it was.
  const view = prefersReducedMotion() ? { ...frame, time: 0 } : frame;
  const { width, height, time } = view;
  const night = view.appearance === "night";
  const x = width + 160 - ((time * 34) % (width + 320));
  const y = height * 0.27 + Math.sin(time * 0.7) * height * 0.006;
  const s = height * 0.012;
  if (night) {
    if (Math.sin(time * 6) > 0.6) dab(ctx, x - s, y + s * 0.3, s * 1.2, [255, 70, 60], 0.9);
    if (Math.sin(time * 6 + 2.2) > 0.85) dab(ctx, x + s * 1.4, y, s, [240, 248, 255], 0.9);
    return;
  }
  helicopter(ctx, x, y, s, time, [70, 74, 66]);
}

/** A utility helicopter side-on, nose left: the cabin, the tail boom, the skids and two blurred rotors. */
function helicopter(ctx: Ctx, x: number, y: number, s: number, time: number, color: Rgb) {
  ctx.save();
  ctx.fillStyle = css(color, 0.85);
  ctx.beginPath();
  ctx.ellipse(x, y, s * 1.4, s * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + s * 0.6, y - s * 0.2, s * 2.8, s * 0.3);
  ctx.fillRect(x + s * 3.2, y - s * 0.7, s * 0.25, s * 0.7);
  ctx.strokeStyle = css(color, 0.85);
  ctx.lineWidth = Math.max(1, s * 0.12);
  ctx.beginPath();
  ctx.moveTo(x - s * 1.2, y + s * 1.05);
  ctx.lineTo(x + s * 1.2, y + s * 1.05);
  ctx.moveTo(x - s * 0.6, y + s * 0.7);
  ctx.lineTo(x - s * 0.6, y + s * 1.05);
  ctx.moveTo(x + s * 0.6, y + s * 0.7);
  ctx.lineTo(x + s * 0.6, y + s * 1.05);
  ctx.stroke();
  // The rotor: a thin blurred disc seen edge on, flickering.
  ctx.strokeStyle = css(color, 0.35 + Math.abs(Math.sin(time * 40)) * 0.25);
  ctx.lineWidth = Math.max(1, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(x - s * 3, y - s * 0.95);
  ctx.lineTo(x + s * 3, y - s * 0.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + s * 3.3, y - s * 0.4, s * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
