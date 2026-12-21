import { createRng } from "@/lib/kit/rng";
import { css, mix, type Rgb } from "@/components/over-short/scene/color";
import { clamp, fbm1, fbm2, smoothstep } from "@/components/over-short/scene/noise";
import { applyGrain, context, dab, makeCanvas, type Ctx } from "@/components/over-short/scene/paint";
import type { Palette } from "./palette";
import type { HillView } from "./view";

/*
 * Everything behind the battlefield: the sky's gradient, the sun low on the
 * left ridge (or the moon and stars), two ranges of far hills fading into
 * the haze, and clouds that drift with the battle's wind. The still parts
 * are painted once per size and theme; the clouds are painted once each and
 * slid across every frame.
 */

/** Paints the sky, the sun or moon, the stars and the far ranges into `ctx`, which covers the view in device pixels. */
export function paintBackdrop(ctx: Ctx, view: HillView, palette: Palette, seed: string, ratio: number) {
  const w = view.width * ratio;
  const h = view.height * ratio;
  const [top, upper, lower, horizon] = palette.sky;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, css(top));
  sky.addColorStop(0.42, css(upper));
  sky.addColorStop(0.74, css(lower));
  sky.addColorStop(1, css(horizon));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const random = createRng(`${seed}/sky`).float;
  if (palette.stars) paintStars(ctx, w, h, palette.stars, random);

  // The light source: a wide glow first, then the disc itself.
  const { orb } = palette;
  const ox = orb.x * w;
  const oy = orb.y * h;
  const r = orb.radius * Math.min(w, h * 1.6);
  dab(ctx, ox, oy, r * (palette.night ? 9 : 14), orb.glow, palette.night ? 0.22 : 0.55);
  dab(ctx, ox, oy, r * 3, orb.glow, palette.night ? 0.25 : 0.5);
  ctx.fillStyle = css(orb.color);
  ctx.beginPath();
  ctx.arc(ox, oy, r, 0, Math.PI * 2);
  ctx.fill();
  if (palette.night) paintMoonFace(ctx, ox, oy, r, random);
  else {
    // Long rays fanning out over the ridge, the way haze catches a low sun.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < 7; i++) {
      const a = -0.3 + i * 0.1 + (random() - 0.5) * 0.04;
      const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(a) * w, oy + Math.sin(a) * w);
      g.addColorStop(0, css(orb.glow, 0.035));
      g.addColorStop(1, css(orb.glow, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(a - 0.04) * w * 1.2, oy + Math.sin(a - 0.04) * w * 1.2);
      ctx.lineTo(ox + Math.cos(a + 0.04) * w * 1.2, oy + Math.sin(a + 0.04) * w * 1.2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Two far ranges low on the horizon, the farther paler and closer to the sky's colour, so they never compete with the hill.
  paintRange(ctx, view, ratio, mix(palette.farHills[0], horizon, 0.35), mix(palette.farHills[0], horizon, 0.65), seed, 11, 44, 16, 0.85);
  paintRange(ctx, view, ratio, mix(palette.farHills[1], lower, 0.15), mix(palette.farHills[1], horizon, 0.45), seed, 23, 24, 11, 0.9);
  applyGrain(ctx, 0, 0, w, h, palette.night ? 0.12 : 0.14, 7, ratio);
}

function paintStars(ctx: Ctx, w: number, h: number, count: number, random: () => number) {
  for (let i = 0; i < count; i++) {
    const x = random() * w;
    // More stars high up, where the sky is darkest.
    const y = random() ** 1.6 * h * 0.8;
    const bright = random() ** 3;
    const size = 0.5 + bright * 1.6;
    ctx.fillStyle = `rgb(235 238 255 / ${(0.35 + bright * 0.65).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
    if (bright > 0.75) dab(ctx, x, y, size * 6, [190, 205, 255], 0.18);
  }
}

/** The moon's seas: a few soft grey patches on the disc. */
function paintMoonFace(ctx: Ctx, x: number, y: number, r: number, random: () => number) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 7; i++) dab(ctx, x + (random() - 0.4) * r * 1.2, y + (random() - 0.5) * r * 1.1, r * (0.25 + random() * 0.35), [150, 152, 168], 0.45);
  ctx.restore();
}

/** One range of far hills: a soft ridgeline from noise, lit along its top edge and fading into haze at its foot. */
function paintRange(ctx: Ctx, view: HillView, ratio: number, color: Rgb, haze: Rgb, seed: string, salt: number, base: number, amplitude: number, alpha: number) {
  const w = view.width * ratio;
  const n = Number.parseInt(seed.replace(/\D/g, "").slice(0, 6) || "1", 10) + salt;
  const ridge = (px: number) => view.y(base + fbm1(px / (w * 0.11), n, 5) * amplitude + fbm1(px / (w * 0.5), n + 3, 2) * amplitude * 0.8) * ratio;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(0, view.height * ratio);
  for (let px = 0; px <= w; px += 3) ctx.lineTo(px, ridge(px));
  ctx.lineTo(w, view.height * ratio);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, view.y(base + amplitude) * ratio, 0, view.y(base - amplitude * 2) * ratio);
  g.addColorStop(0, css(color));
  g.addColorStop(1, css(haze));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

/** A cloud painted once into its own canvas; `width` and `height` are its size on screen in CSS pixels. */
export type Cloud = { canvas: HTMLCanvasElement; width: number; height: number; x: number; y: number; speed: number };

/** Clouds are painted at the screen's resolution: the camera comes in close enough to show anything less. */
const CLOUD_DETAIL = 1;

/** The clouds for the view: two or three heaped clouds low in the sky, long thin streaks in a higher, slower layer. */
export function makeClouds(view: HillView, palette: Palette, seed: string, ratio: number): Cloud[] {
  const random = createRng(`${seed}/clouds`).float;
  const clouds: Cloud[] = [];
  const streaks = palette.night ? 2 : 3;
  for (let i = 0; i < streaks; i++) {
    const width = view.width * (0.22 + random() * 0.18);
    const height = width * 0.12 * 1.4;
    clouds.push({ canvas: paintCloud(width, height, "streak", palette, random, ratio * CLOUD_DETAIL), width, height, x: random() * view.width * 1.3, y: view.height * (0.04 + random() * 0.14), speed: 0.35 + random() * 0.2 });
  }
  const heaps = palette.night ? 2 : 3;
  for (let i = 0; i < heaps; i++) {
    const width = view.width * (0.13 + random() * 0.09);
    const height = width * 0.5 * 1.4;
    clouds.push({ canvas: paintCloud(width, height, "heap", palette, random, ratio * CLOUD_DETAIL), width, height, x: random() * view.width * 1.3, y: view.height * (0.14 + random() * 0.22), speed: 0.7 + random() * 0.5 });
  }
  return clouds;
}

type Billow = { x: number; y: number; rx: number; ry: number; weight: number };

/**
 * One cloud, painted pixel by pixel from a soft density: billows piled on a
 * flat base for a heaped cloud, long thin wisps for a streak, worn ragged at
 * the edges by noise. Each point is lit by how much cloud lies between it
 * and the light, so the side facing the sun is bright with a glowing rim and
 * the underside falls into shadow.
 */
function paintCloud(width: number, height: number, kind: "heap" | "streak", palette: Palette, random: () => number, ratio: number) {
  const w = Math.max(8, Math.round(width * ratio));
  const h = Math.max(8, Math.round(height * ratio));
  const canvas = makeCanvas(w, h);
  const ctx = context(canvas);
  const billows = kind === "heap" ? heapBillows(random) : streakBillows(random);
  const seed = Math.floor(random() * 1000);
  const base = kind === "heap" ? 0.8 : 0.75;
  const density = (u: number, v: number) => {
    let d = 0;
    for (const b of billows) {
      const dx = (u - b.x) / b.rx;
      const dy = (v - b.y) / b.ry;
      d += b.weight * Math.exp(-(dx * dx + dy * dy) * 2.2);
    }
    // Ragged edges, and a softly flattened base where the air stops rising.
    d *= 0.72 + 0.56 * fbm2(u * (kind === "heap" ? 7 : 12), v * 5, seed, 4);
    return d * smoothstep(base + 0.12, base - 0.08, v);
  };
  // Towards the light, in the cloud's own proportions.
  const toLight = palette.night ? { u: 0.06, v: -0.1 } : { u: palette.lightFrom * 0.07, v: -0.07 };
  const image = ctx.createImageData(w, h);
  const data = image.data;
  const { lit, shade: shadow, rim } = palette.cloud;
  for (let py = 0; py < h; py++) {
    const v = py / h;
    for (let px = 0; px < w; px++) {
      const u = px / w;
      const d = density(u, v);
      const alpha = smoothstep(0.12, 0.55, d);
      if (alpha <= 0.003) continue;
      const ahead = density(u + toLight.u, v + toLight.v);
      const light = clamp(0.62 + (d - ahead) * 0.9 - (v - 0.45) * 0.5);
      let color = mix(shadow, lit, light);
      // A bright rim where the cloud thins out on the side facing the light.
      color = mix(color, rim, clamp((1 - alpha) * 1.6 * smoothstep(0.55, 0.85, light)) * 0.6);
      const i = (py * w + px) * 4;
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = alpha * 255 * (kind === "streak" ? 0.7 : 0.97);
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** A heaped cloud: a broad body along the base, rounded heads rising from it, highest a little off centre. */
function heapBillows(random: () => number): Billow[] {
  const billows: Billow[] = [];
  for (let i = 0; i < 5; i++) billows.push({ x: 0.15 + i * 0.175 + (random() - 0.5) * 0.05, y: 0.66, rx: 0.17, ry: 0.13, weight: 0.75 });
  const crest = 0.35 + random() * 0.3;
  for (let i = 0; i < 7; i++) {
    const x = 0.18 + random() * 0.64;
    const rise = 1 - Math.abs(x - crest) * 1.6;
    billows.push({ x, y: 0.5 - rise * 0.22 * (0.6 + random() * 0.4), rx: 0.09 + random() * 0.07, ry: 0.11 + random() * 0.08, weight: 0.8 + random() * 0.3 });
  }
  return billows;
}

/** A streak: a few long, thin wisps drawn out along the wind. */
function streakBillows(random: () => number): Billow[] {
  const billows: Billow[] = [];
  for (let i = 0; i < 6; i++) billows.push({ x: 0.1 + random() * 0.8, y: 0.45 + (random() - 0.5) * 0.25, rx: 0.12 + random() * 0.16, ry: 0.16 + random() * 0.1, weight: 0.45 + random() * 0.35 });
  return billows;
}

/** Slides each cloud with the wind (positive is to the right) and draws it, wrapping round the edges. `ctx` is in CSS pixels. */
export function drawClouds(ctx: Ctx, view: HillView, clouds: Cloud[], wind: number, seconds: number, night: number) {
  const span = view.width * 1.6;
  for (const cloud of clouds) {
    const drift = seconds * wind * 0.18 * cloud.speed;
    const x = ((((cloud.x + drift) % span) + span) % span) - view.width * 0.3;
    ctx.globalAlpha = night ? 0.6 : 0.95;
    ctx.drawImage(cloud.canvas, x, cloud.y, cloud.width, cloud.height);
    ctx.globalAlpha = 1;
  }
}
