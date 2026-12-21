import { prefersReducedMotion } from "@/lib/kit/appearance";
import { createRng } from "@/lib/kit/rng";
import { css, mix, type Rgb } from "../../scene/color";
import { fbm1, hash1, smoothstep } from "../../scene/noise";
import { applyGrain, dab, type Ctx } from "../../scene/paint";
import { puff, PUFF_VARIANTS } from "../../scene/particles";
import type { Appearance, SideFrameInfo } from "../../scene/side";
import { LIGHTHOUSE_CELL, lighthouseAt } from "./land";
import { ERA_ID, paletteFor, type Palette } from "./palette";

/*
 * The sky over the coast. By day a high cobalt sky with fair-weather
 * cumulus sailing over the downs, flat-bottomed and bright on top, the sun
 * high on the left, gulls wheeling. By night a deep blue dark with a full
 * moon over the sea, stars, the glow of the harbour's torches low down, and
 * the lighthouse beam sweeping round.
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
  g.addColorStop(0.6, css(pal.skyMid));
  g.addColorStop(1, css(pal.skyLow));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  if (night) {
    stars(ctx, width, horizon * 0.85, r);
    moon(ctx, width * 0.74, horizon * 0.26, height * 0.034, pal);
  } else {
    // The sun high on the left, out of the frame: a warm bloom in the corner of the sky.
    dab(ctx, width * 0.12, -height * 0.05, width * 0.55, [255, 246, 214], 0.55, 0.6);
    dab(ctx, width * 0.12, -height * 0.02, width * 0.18, [255, 252, 236], 0.5, 0.7);
  }

  const bands = [
    { y: 0.16, size: 0.075, density: 0.7 },
    { y: 0.33, size: 0.05, density: 0.65 },
    { y: 0.48, size: 0.028, density: 0.6 },
  ];
  bands.forEach((band, i) => cumulusBand(ctx, width, height, band.y * k, band.size, band.density, pal, night, r, i));

  // Haze over the sea at the horizon; at night the warm glow of the harbour's fires along it.
  const haze = ctx.createLinearGradient(0, horizon - height * 0.16, 0, horizon + height * 0.02);
  haze.addColorStop(0, css(pal.haze, 0));
  haze.addColorStop(1, css(night ? mix(pal.haze, pal.torch, 0.25) : pal.haze, night ? 0.6 : 0.7));
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizon - height * 0.16, width, height * 0.2);
  applyGrain(ctx, 0, 0, width, height, night ? 0.2 : 0.22, 3);
}

/** One billow of cloud: the puff sprite stretched and laid at a given strength. */
function billow(ctx: Ctx, x: number, y: number, w: number, h: number, color: Rgb, alpha: number, variant: number, lit?: "above" | "below") {
  if (alpha <= 0.005) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(puff(variant % PUFF_VARIANTS, color, lit), x - w / 2, y - h / 2, w, h);
  ctx.globalAlpha = 1;
}

/**
 * A band of fair-weather cumulus: each cloud a heap of soft white masses
 * over a flat, faintly blue-grey base, whiter the higher they climb, the
 * crowns catching the sun (or edged by the moon at night).
 */
function cumulusBand(ctx: Ctx, width: number, height: number, y: number, size: number, density: number, pal: Palette, night: boolean, r: () => number, band: number) {
  let x = -width * 0.12 + r() * width * 0.1;
  let v = band * 5;
  while (x < width * 1.1) {
    const n = fbm1(x / (width * 0.3) + band * 7.3, 60 + band, 3);
    const mass = smoothstep(0, 0.55, n) * density;
    const s = width * size * (0.8 + mass * 1.2);
    if (mass > 0.1) {
      const base = height * y + s * 0.3;
      const shadow: Rgb = night ? pal.cloudShadow : mix(pal.cloudShadow, pal.cloudMid, 0.45);
      billow(ctx, x, base + s * 0.02, s * 2.6, s * 0.38, shadow, (night ? 0.5 : 0.45) * mass, v++);
      const heaps = 4 + Math.floor(mass * 6);
      for (let h = 0; h < heaps; h++) {
        const k = h / (heaps - 1);
        const dome = Math.sin(k * Math.PI);
        const hx = x + (k - 0.5) * s * 1.9 + (r() - 0.5) * s * 0.25;
        const lift = dome * s * (0.45 + mass * 0.4) + r() * s * 0.12;
        const hs = s * (0.45 + dome * 0.5) * (0.8 + r() * 0.35);
        const body = mix(pal.cloudMid, pal.cloudLight, 0.3 + (lift / s) * 0.6);
        billow(ctx, hx, base - lift * 0.55, hs * 1.4, hs * 1.0, body, (night ? 0.45 : 0.85) * mass, v++);
        billow(ctx, hx - hs * 0.15, base - lift - hs * 0.12, hs * 1.05, hs * 0.85, pal.cloudLight, (night ? 0.28 : 0.95) * mass, v++);
      }
      if (!night) dab(ctx, x - s * 0.4, base - s * 0.75, s * 0.7, [255, 255, 252], 0.35 * mass, 0.7);
    }
    x += s * (1.6 + r() * 2.2);
  }
}

function stars(ctx: Ctx, width: number, height: number, r: () => number) {
  for (let i = 0; i < 220; i++) {
    const x = r() * width;
    const y = r() * r() * height;
    ctx.fillStyle = `rgb(226 232 255 / ${0.25 + r() * 0.65})`;
    ctx.fillRect(x, y, r() < 0.08 ? 2 : 1, r() < 0.08 ? 2 : 1);
  }
}

/** A full moon with its halo, a little mottled. */
function moon(ctx: Ctx, x: number, y: number, radius: number, pal: Palette) {
  dab(ctx, x, y, radius * 9, mix(pal.skyMid, [150, 170, 200], 0.4), 0.35);
  dab(ctx, x, y, radius * 3, [200, 214, 236], 0.25);
  ctx.save();
  ctx.fillStyle = "rgb(236 238 228)";
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  const r = createRng(`${ERA_ID}/moon`).float;
  for (let i = 0; i < 6; i++) dab(ctx, x + (r() - 0.55) * radius * 1.1, y + (r() - 0.5) * radius * 1.1, radius * (0.12 + r() * 0.22), [196, 200, 198], 0.4);
  ctx.restore();
}

/* ---------- What moves in the sky ---------- */

/** Per frame: gulls wheeling by day; by night the lighthouse beam sweeping over the sea. */
export function skyOverlay(ctx: Ctx, frame: SideFrameInfo) {
  // With less motion the sky holds still: whatever crosses it stays where it was.
  const view = prefersReducedMotion() ? { ...frame, time: 0 } : frame;
  if (view.appearance === "night") lighthouseBeams(ctx, view);
  else gulls(ctx, view);
}

function gulls(ctx: Ctx, view: SideFrameInfo) {
  const { width, height, time } = view;
  ctx.save();
  ctx.strokeStyle = "rgb(58 62 70 / 0.7)";
  ctx.lineCap = "round";
  for (let k = 0; k < 5; k++) {
    const speed = 14 + hash1(k, 3) * 10;
    const x = ((hash1(k, 1) * width * 1.4 + time * speed) % (width * 1.4)) - width * 0.2;
    const y = height * (0.22 + hash1(k, 2) * 0.22) + Math.sin(time * 0.6 + k) * height * 0.012;
    const s = height * (0.006 + hash1(k, 4) * 0.004);
    const flap = Math.sin(time * (5 + hash1(k, 5) * 2) + k) * 0.6;
    ctx.lineWidth = Math.max(1, s * 0.28);
    ctx.beginPath();
    ctx.moveTo(x - s * 1.6, y - s * (0.2 + flap * 0.6));
    ctx.quadraticCurveTo(x - s * 0.7, y - s * (0.9 + flap * 0.3), x, y);
    ctx.quadraticCurveTo(x + s * 0.7, y - s * (0.9 + flap * 0.3), x + s * 1.6, y - s * (0.2 + flap * 0.6));
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * The beam of each lighthouse in view: a soft wedge of light turning round,
 * long and bright as it swings towards us, a short stub as it points away.
 */
function lighthouseBeams(ctx: Ctx, view: SideFrameInfo) {
  const { width, height, time, cameraX, scale } = view;
  const u = cameraX * LIGHTHOUSE_PARALLAX;
  const half = width / 2 / scale;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let cell = Math.floor((u - half) / LIGHTHOUSE_CELL) - 1; cell <= Math.floor((u + half) / LIGHTHOUSE_CELL) + 1; cell++) {
    const house = lighthouseAt(cell);
    if (!house) continue;
    const x = width / 2 + (house.u - u) * scale;
    const lampY = height * house.lamp;
    const turn = time * 0.45 + cell * 1.9;
    // Seen side-on the beam swings out to one side and back through us to the other.
    const side = Math.sin(turn);
    const towards = Math.max(0, Math.cos(turn));
    const reach = width * (0.04 + Math.abs(side) * 0.2);
    const dir = side >= 0 ? 1 : -1;
    const spread = height * (0.006 + towards * 0.03);
    const strength = 0.08 + towards * 0.18;
    const g = ctx.createLinearGradient(x, lampY, x + dir * reach, lampY);
    g.addColorStop(0, `rgb(255 236 190 / ${strength})`);
    g.addColorStop(1, "rgb(255 236 190 / 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, lampY - height * 0.002);
    ctx.lineTo(x + dir * reach, lampY - spread);
    ctx.lineTo(x + dir * reach, lampY + spread * 0.7);
    ctx.lineTo(x, lampY + height * 0.002);
    ctx.closePath();
    ctx.fill();
    const glow = ctx.createRadialGradient(x, lampY, 0, x, lampY, height * (0.012 + towards * 0.035));
    glow.addColorStop(0, `rgb(255 244 210 / ${0.45 + towards * 0.55})`);
    glow.addColorStop(1, "rgb(255 200 120 / 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - height * 0.05, lampY - height * 0.05, height * 0.1, height * 0.1);
  }
  ctx.restore();
}

/** The far layer's parallax, where the lighthouses stand. */
export const LIGHTHOUSE_PARALLAX = 0.12;
