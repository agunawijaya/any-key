import { createRng } from "@/lib/kit/rng";
import { add, vec, type Camera } from "../../scene/camera";
import type { FestivalPalette } from "./palette";

/*
 * Above and beyond the fair: the sky, the sun or the stars, a few clouds, the
 * town's roofline far off and a big wheel turning at the edge of the grounds.
 */

const stars = (() => {
  const rng = createRng("festival/stars");
  return Array.from({ length: 220 }, () => ({
    az: (rng.float() - 0.5) * 2.4,
    el: 0.08 + rng.float() ** 0.8 * 1.0,
    size: 0.4 + rng.float() ** 3 * 1.6,
    phase: rng.float() * Math.PI * 2,
  }));
})();

const roofline = (() => {
  const rng = createRng("festival/roofs");
  const roofs: { x0: number; x1: number; h: number; peak: boolean; windows: number }[] = [];
  let x = -120;
  while (x < 120) {
    const w = 6 + rng.float() * 14;
    roofs.push({ x0: x, x1: x + w, h: 4 + rng.float() * 9, peak: rng.float() < 0.45, windows: rng.int(0, 4) });
    x += w + rng.float() * 3;
  }
  return roofs;
})();

const clouds = (() => {
  const rng = createRng("festival/clouds");
  return Array.from({ length: 7 }, () => ({ x: (rng.float() - 0.5) * 360, y: 50 + rng.float() * 70, w: 30 + rng.float() * 50, puffs: rng.int(4, 7), seed: rng.float() }));
})();

export function paintSky(ctx: CanvasRenderingContext2D, camera: Camera, pal: FestivalPalette, dark: boolean, time: number) {
  const { width, height } = camera;
  const horizon = camera.project(add(camera.eye, vec(0, 0, 1000))).y;
  const sky = ctx.createLinearGradient(0, horizon - height * 1.1, 0, horizon);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.55, pal.skyMid);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, Math.max(0, horizon + 2));

  if (dark) paintStars(ctx, camera, time);
  else paintSun(ctx, camera);
  paintClouds(ctx, camera, dark, time);
  paintRoofline(ctx, camera, dark);
  // The fair's own glow on the low sky at night; dust and heat haze by day.
  const glow = ctx.createLinearGradient(0, horizon - height * 0.35, 0, horizon + 4);
  glow.addColorStop(0, "rgba(0,0,0,0)");
  glow.addColorStop(1, pal.haze);
  ctx.fillStyle = glow;
  ctx.fillRect(0, horizon - height * 0.35, width, height * 0.35 + 4);
}

function paintStars(ctx: CanvasRenderingContext2D, camera: Camera, time: number) {
  for (const s of stars) {
    const dir = vec(Math.sin(s.az) * Math.cos(s.el), Math.sin(s.el), Math.cos(s.az) * Math.cos(s.el));
    const p = camera.project(add(camera.eye, vec(dir.x * 1000, dir.y * 1000, dir.z * 1000)));
    if (p.depth <= 0 || p.x < -4 || p.x > camera.width + 4 || p.y < -4 || p.y > camera.height) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + s.phase);
    ctx.fillStyle = `rgba(255,246,226,${0.25 + 0.6 * twinkle * Math.min(1, s.el * 3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // A thin moon high on the right.
  const moon = camera.project(add(camera.eye, vec(380, 520, 900)));
  if (moon.depth > 0) {
    const r = Math.max(10, camera.height * 0.024);
    const halo = ctx.createRadialGradient(moon.x, moon.y, r * 0.5, moon.x, moon.y, r * 5);
    halo.addColorStop(0, "rgba(255,240,210,0.22)");
    halo.addColorStop(1, "rgba(255,240,210,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(moon.x - r * 5, moon.y - r * 5, r * 10, r * 10);
    ctx.save();
    ctx.beginPath();
    ctx.arc(moon.x, moon.y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = "#fff4dc";
    ctx.fill();
    ctx.fillStyle = "rgba(20,18,50,0.96)";
    ctx.beginPath();
    ctx.arc(moon.x - r * 0.45, moon.y - r * 0.2, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function sunPosition(camera: Camera) {
  return camera.project(add(camera.eye, vec(-330, 520, 800)));
}

function paintSun(ctx: CanvasRenderingContext2D, camera: Camera) {
  const sun = sunPosition(camera);
  const r = camera.height * 0.05;
  const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, camera.height * 0.9);
  glow.addColorStop(0, "rgba(255,252,235,0.95)");
  glow.addColorStop(0.06, "rgba(255,246,210,0.75)");
  glow.addColorStop(0.25, "rgba(255,236,190,0.25)");
  glow.addColorStop(1, "rgba(255,236,190,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - camera.height, sun.y - camera.height, camera.height * 2, camera.height * 2);
  ctx.fillStyle = "#fffdf2";
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, r * 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function paintClouds(ctx: CanvasRenderingContext2D, camera: Camera, dark: boolean, time: number) {
  for (const c of clouds) {
    const drift = ((c.x + time * 1.2 + 540) % 720) - 360;
    const p = camera.project(vec(drift, c.y, 420));
    if (p.depth <= 0) continue;
    const w = c.w * p.scale;
    if (p.x < -w || p.x > camera.width + w) continue;
    ctx.fillStyle = dark ? "rgba(70,50,90,0.28)" : "rgba(255,255,255,0.75)";
    for (let i = 0; i < c.puffs; i++) {
      const t = i / (c.puffs - 1) - 0.5;
      const r = w * (0.16 + 0.12 * Math.cos(t * Math.PI) + 0.04 * Math.sin(i * 7.3 + c.seed * 10));
      ctx.beginPath();
      ctx.ellipse(p.x + t * w, p.y - r * 0.35, r * 1.3, r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!dark) {
      ctx.fillStyle = "rgba(170,200,230,0.35)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + w * 0.02, w * 0.55, w * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintRoofline(ctx: CanvasRenderingContext2D, camera: Camera, dark: boolean) {
  const z = 140;
  ctx.fillStyle = dark ? "#170f22" : "#a9b9c9";
  ctx.beginPath();
  const base = camera.project(vec(0, 0, z)).y;
  ctx.moveTo(0, base + 2);
  for (const r of roofline) {
    const a = camera.project(vec(r.x0, r.h, z));
    const b = camera.project(vec(r.x1, r.h, z));
    ctx.lineTo(a.x, a.y);
    if (r.peak) {
      const m = camera.project(vec((r.x0 + r.x1) / 2, r.h + 3.2, z));
      ctx.lineTo(m.x, m.y);
    }
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(b.x, base);
  }
  ctx.lineTo(camera.width, base + 2);
  ctx.closePath();
  ctx.fill();
  if (dark) {
    // A few lit windows in town.
    ctx.fillStyle = "rgba(255,200,120,0.55)";
    for (const r of roofline) {
      for (let k = 0; k < r.windows; k++) {
        const w = camera.project(vec(r.x0 + 1.5 + k * 2.6, r.h * 0.45, z));
        ctx.fillRect(w.x, w.y, Math.max(1, 0.9 * w.scale), Math.max(1, 1.1 * w.scale));
      }
    }
  }
}

/** The big wheel at the far edge of the grounds, turning slowly; its bulbs chase at night. */
export function paintWheel(ctx: CanvasRenderingContext2D, camera: Camera, pal: FestivalPalette, dark: boolean, time: number) {
  const centre = vec(-17, 15, 62);
  const radius = 11.5;
  const c = camera.project(centre);
  if (c.depth <= 0) return;
  const k = c.scale;
  const R = radius * k;
  const groundY = camera.project(vec(centre.x, 0, centre.z)).y;
  const turn = time * 0.06;

  ctx.save();
  ctx.lineCap = "round";
  // Legs.
  ctx.strokeStyle = pal.wheel;
  ctx.lineWidth = Math.max(1, 0.5 * k);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + side * R * 0.55, groundY);
    ctx.stroke();
  }
  // Rims and spokes.
  ctx.lineWidth = Math.max(1, 0.32 * k);
  for (const r of [R, R * 0.93]) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const spokes = 18;
  ctx.lineWidth = Math.max(0.6, 0.14 * k);
  for (let i = 0; i < spokes; i++) {
    const a = turn + (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R);
    ctx.stroke();
  }
  // Cars hang level whatever the wheel's angle.
  for (let i = 0; i < spokes; i++) {
    const a = turn + (i / spokes) * Math.PI * 2;
    const x = c.x + Math.cos(a) * R;
    const y = c.y + Math.sin(a) * R;
    ctx.fillStyle = dark ? "#2c2034" : pal.lanterns[i % pal.lanterns.length];
    ctx.beginPath();
    ctx.roundRect(x - 0.7 * k, y + 0.25 * k, 1.4 * k, 1.2 * k, 0.35 * k);
    ctx.fill();
    if (dark) {
      ctx.fillStyle = "rgba(255,210,140,0.6)";
      ctx.fillRect(x - 0.45 * k, y + 0.45 * k, 0.9 * k, 0.4 * k);
    }
  }
  if (dark) {
    // Bulbs along the rim and the spokes, a colour chase running round.
    ctx.globalCompositeOperation = "lighter";
    const bulbs = 72;
    for (let i = 0; i < bulbs; i++) {
      const a = turn + (i / bulbs) * Math.PI * 2;
      const on = Math.sin(i * 0.5 - time * 4) > -0.2;
      ctx.fillStyle = on ? (i % 3 === 0 ? "rgba(255,120,90,0.95)" : i % 3 === 1 ? "rgba(255,210,110,0.95)" : "rgba(130,220,255,0.9)") : "rgba(255,200,140,0.25)";
      ctx.beginPath();
      ctx.arc(c.x + Math.cos(a) * R, c.y + Math.sin(a) * R, Math.max(1, 0.22 * k), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < spokes; i++) {
      const a = turn + (i / spokes) * Math.PI * 2;
      for (let j = 1; j < 6; j++) {
        const f = j / 6;
        ctx.fillStyle = `rgba(255,220,150,${0.35 + 0.4 * Math.max(0, Math.sin(time * 3 + j - i * 0.3))})`;
        ctx.beginPath();
        ctx.arc(c.x + Math.cos(a) * R * f, c.y + Math.sin(a) * R * f, Math.max(0.8, 0.14 * k), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const hub = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R * 1.3);
    hub.addColorStop(0, "rgba(255,170,90,0.18)");
    hub.addColorStop(1, "rgba(255,170,90,0)");
    ctx.fillStyle = hub;
    ctx.fillRect(c.x - R * 1.3, c.y - R * 1.3, R * 2.6, R * 2.6);
  }
  ctx.restore();
}
