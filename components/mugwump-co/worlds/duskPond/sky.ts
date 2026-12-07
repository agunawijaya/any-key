import type { WorldFonts } from "../../fonts";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import { fbm2, noise1, scatter } from "../fieldGuide/noise";
import { laySoft, softSheet } from "../shared/soft";
import type { PondCamera } from "./camera";
import type { PondPalette } from "./palette";

/*
 * Everything above the water: the sky's gradient, long clouds lit from
 * underneath by the low sun (or edged with moonlight), the stars at night,
 * the sun or the moon with its glow, and the far shore: two hazy hills and a
 * line of trees whose tops catch the light.
 */

export type Brush = { ctx: CanvasRenderingContext2D; cam: PondCamera; pal: PondPalette; u: number; width: number; height: number; fonts: WorldFonts };

export type Star = { at: Pt; r: number; bright: number; phase: number };

/** A blank canvas the same size as the brush's, drawing in the same units. */
export function sheetLike(b: Brush): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");
  canvas.width = b.ctx.canvas.width;
  canvas.height = b.ctx.canvas.height;
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(b.ctx.getTransform());
  return ctx;
}

/** Copies a sheet onto the brush's canvas, pixel for pixel. */
export function lay(ctx: CanvasRenderingContext2D, sheet: CanvasRenderingContext2D, alpha = 1, operation: GlobalCompositeOperation = "source-over", filter = "none") {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = operation;
  ctx.filter = filter;
  ctx.drawImage(sheet.canvas, 0, 0);
  ctx.restore();
}

export function paintSky(b: Brush): Star[] {
  const { ctx, cam, pal, u, width } = b;
  const side = cam.layout.mapSide;
  const g = ctx.createLinearGradient(0, 0, 0, cam.shoreY);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.45, pal.skyMid);
  g.addColorStop(0.8, pal.skyLow);
  g.addColorStop(1, pal.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, cam.shoreY + 4 * u);
  // The orb warms the whole sky round it.
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  glow(ctx, cam.orb.x, cam.orb.y + side * 0.05, side * 1.15, pal.orbGlow, pal.night ? 0.32 : 0.62);
  ctx.restore();
  const stars = pal.night ? paintStars(b) : [];
  paintClouds(b);
  if (!pal.night) paintRays(b);
  paintOrb(b);
  return stars;
}

function paintStars(b: Brush): Star[] {
  const { ctx, cam, u, width } = b;
  const rand = scatter(4101);
  const stars: Star[] = [];
  const count = Math.round((width * cam.shoreY) / (2600 * u * u));
  for (let i = 0; i < count; i++) {
    const y = Math.pow(rand(), 1.4) * (cam.shoreY - 26 * u);
    const at = { x: rand() * width, y };
    // Fewer and fainter near the horizon's glow, none on the moon.
    if (Math.hypot(at.x - cam.orb.x, at.y - cam.orb.y) < 70 * u) continue;
    const bright = Math.pow(rand(), 2.2) * (1 - (y / cam.shoreY) * 0.6);
    stars.push({ at, r: (0.5 + bright * 1.5) * u, bright, phase: rand() * Math.PI * 2 });
  }
  ctx.save();
  stars.forEach((s) => {
    ctx.fillStyle = rgba("#ffffff", 0.35 + 0.65 * s.bright);
    ctx.beginPath();
    ctx.arc(s.at.x, s.at.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    if (s.bright > 0.55) glow(ctx, s.at.x, s.at.y, s.r * 7, "#bcd4ff", 0.35 * s.bright);
  });
  ctx.restore();
  return stars;
}

function paintClouds(b: Brush) {
  const { ctx, cam, pal, u, width } = b;
  const side = cam.layout.mapSide;
  const rand = scatter(pal.night ? 4201 : 4202);
  const count = pal.night ? 5 : 8;
  // Drawn sharp on two sheets (the shaded body, the lit underside), each softened once.
  const shade = softSheet(ctx);
  const lit = softSheet(ctx);
  for (let i = 0; i < count; i++) {
    const y = cam.shoreY * (0.12 + 0.62 * (i / count)) + (rand() - 0.5) * 30 * u;
    const length = side * (0.35 + rand() * 0.55);
    const x = rand() * (width + length * 0.4) - length * 0.3;
    const thick = (8 + rand() * 18) * u * (0.6 + y / cam.shoreY);
    const near = 1 - Math.min(1, Math.abs(x + length / 2 - cam.orb.x) / (side * 1.1));
    const shape = cloudShape(x, y, length, thick, 4300 + i);
    shade.fillStyle = rgba(pal.cloudShade, pal.night ? 0.55 : 0.5);
    fillShape(shade, shape);
    // Lit from below: a brighter copy, nudged down and thinned.
    lit.fillStyle = rgba(pal.cloudLit, (pal.night ? 0.22 : 0.4) + near * (pal.night ? 0.25 : 0.5));
    fillShape(
      lit,
      shape.map((p) => ({ x: p.x, y: p.y + thick * 0.28 + (p.y - y) * -0.25 })),
    );
  }
  laySoft(ctx, shade, Math.max(2, 6 * u));
  laySoft(ctx, lit, Math.max(2, 4 * u), 1, pal.night ? "source-over" : "screen");
}

/** A long cloud: a lumpy band, fat in the middle and thinning out at both ends. */
function cloudShape(x: number, y: number, length: number, thick: number, seed: number): Pt[] {
  const top: Pt[] = [];
  const bottom: Pt[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const body = Math.pow(Math.sin(Math.PI * t), 0.7);
    const lump = 0.65 + 0.35 * noise1(t * 7, seed) + 0.25 * noise1(t * 19, seed + 1);
    const px = x + length * t;
    top.push({ x: px, y: y - thick * body * lump });
    bottom.push({ x: px, y: y + thick * 0.35 * body * (0.8 + 0.2 * noise1(t * 5, seed + 2)) });
  }
  return [...top, ...bottom.reverse()];
}

function fillShape(ctx: CanvasRenderingContext2D, shape: Pt[]) {
  ctx.beginPath();
  shape.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
}

/** Long, faint shafts of light fanning up from the sun. */
function paintRays(b: Brush) {
  const { ctx, cam, pal } = b;
  const side = cam.layout.mapSide;
  const rand = scatter(4401);
  const sheet = softSheet(ctx);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * (0.12 + 0.76 * (i / 8)) + (rand() - 0.5) * 0.12;
    const reach = side * (0.9 + rand() * 0.7);
    const spread = 0.025 + rand() * 0.03;
    const g = sheet.createLinearGradient(cam.orb.x, cam.orb.y, cam.orb.x + Math.cos(a) * reach, cam.orb.y + Math.sin(a) * reach);
    g.addColorStop(0, rgba(pal.orb, 0.16));
    g.addColorStop(1, rgba(pal.orb, 0));
    sheet.fillStyle = g;
    sheet.beginPath();
    sheet.moveTo(cam.orb.x, cam.orb.y);
    sheet.lineTo(cam.orb.x + Math.cos(a - spread) * reach, cam.orb.y + Math.sin(a - spread) * reach);
    sheet.lineTo(cam.orb.x + Math.cos(a + spread) * reach, cam.orb.y + Math.sin(a + spread) * reach);
    sheet.closePath();
    sheet.fill();
  }
  laySoft(ctx, sheet, Math.max(3, side * 0.012), 1, "screen");
}

function paintOrb(b: Brush) {
  const { ctx, cam, pal, u } = b;
  const { x, y } = cam.orb;
  if (pal.night) {
    glow(ctx, x, y, 150 * u, pal.orbGlow, 0.35);
    glow(ctx, x, y, 48 * u, "#ffffff", 0.35);
    const r = 23 * u;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, "#fffef6");
    g.addColorStop(1, "#e2dcc4");
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // A few soft seas on its face.
    ctx.clip();
    ctx.filter = `blur(${Math.round(2 * u)}px)`;
    ctx.fillStyle = "rgba(140,140,120,0.18)";
    for (const [dx, dy, s] of [
      [-0.3, -0.2, 0.32],
      [0.25, 0.1, 0.26],
      [-0.05, 0.4, 0.2],
    ]) {
      ctx.beginPath();
      ctx.ellipse(x + dx * r, y + dy * r, s * r, s * r * 0.8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  glow(ctx, x, y, 260 * u, pal.orbGlow, 0.75);
  glow(ctx, x, y, 95 * u, "#fff0c0", 0.9);
  ctx.restore();
  const r = 31 * u;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.25);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.6, pal.orb);
  g.addColorStop(0.8, rgba(pal.orb, 0.85));
  g.addColorStop(1, rgba(pal.orb, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.25, 0, Math.PI * 2);
  ctx.fill();
}

/* ---------- The far shore ---------- */

/** The hills and trees of the far shore, painted on their own sheet so the water can mirror them. */
export function paintShore(b: Brush): CanvasRenderingContext2D {
  const sheet = sheetLike(b);
  const s = { ...b, ctx: sheet };
  const { cam, pal, width } = b;
  const side = cam.layout.mapSide;
  ridge(s, cam.shoreY - side * 0.095, side * 0.04, 0.0021, 4501, pal.hillFar);
  ridge(s, cam.shoreY - side * 0.045, side * 0.025, 0.0034, 4502, pal.hillNear);
  // Haze between the hills and the trees.
  const haze = sheet.createLinearGradient(0, cam.shoreY - side * 0.13, 0, cam.shoreY);
  haze.addColorStop(0, rgba(pal.horizon, 0));
  haze.addColorStop(1, rgba(pal.horizon, pal.night ? 0.12 : 0.28));
  sheet.save();
  sheet.globalCompositeOperation = "source-atop";
  sheet.fillStyle = haze;
  sheet.fillRect(0, cam.shoreY - side * 0.2, width, side * 0.2);
  sheet.restore();
  treeline(s, 4601);
  return sheet;
}

function ridge(b: Brush, base: number, amplitude: number, frequency: number, seed: number, colour: string) {
  const { ctx, cam, width } = b;
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, cam.shoreY + 2);
  for (let x = 0; x <= width + 8; x += 8) ctx.lineTo(x, base - amplitude * (0.5 + 0.5 * fbm2(x * frequency, 0.5, seed, 3)));
  ctx.lineTo(width, cam.shoreY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * The trees of the far shore as one silhouette: a far, paler row of low
 * crowns, then a nearer, darker row with the odd tall poplar. Each row is a
 * skyline of summed bumps, so it reads as foliage rather than as circles,
 * and the near row's top edge is rimmed with light, brightest by the orb.
 */
function treeline(b: Brush, seed: number) {
  const { ctx, cam, pal, u } = b;
  const side = cam.layout.mapSide;
  const far = skyline(b, seed, side * 0.028, 0.6);
  const near = skyline(b, seed + 50, side * 0.05, 1);
  fillSkyline(ctx, far, cam.shoreY, pal.treeFar);
  fillSkyline(ctx, near, cam.shoreY, pal.treeNear);
  // The rim: the near row's edge again, one bright line brightest by the orb (a gradient along it), a fainter wide one under it for softness.
  const base = pal.night ? 0.18 : 0.22;
  const peak = base + (pal.night ? 0.45 : 0.75);
  const along = ctx.createLinearGradient(0, 0, b.width, 0);
  const at = (x: number) => Math.max(0, Math.min(1, x / b.width));
  along.addColorStop(0, rgba(pal.rim, base));
  along.addColorStop(at(cam.orb.x - side * 0.85), rgba(pal.rim, base));
  along.addColorStop(at(cam.orb.x), rgba(pal.rim, peak));
  along.addColorStop(at(cam.orb.x + side * 0.85), rgba(pal.rim, base));
  along.addColorStop(1, rgba(pal.rim, base));
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.strokeStyle = along;
  ctx.lineJoin = "round";
  ctx.beginPath();
  near.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y + 1.2 * u) : ctx.moveTo(p.x, p.y + 1.2 * u)));
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 5 * u;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2 * u;
  ctx.stroke();
  ctx.restore();
}

/** A row of trees as a height line across the canvas: crowns of many sizes, leafy texture, a gap under the orb. */
function skyline(b: Brush, seed: number, tallest: number, poplars: number): { x: number; y: number }[] {
  const { cam, u, width } = b;
  const side = cam.layout.mapSide;
  const rand = scatter(seed);
  type Crown = { x: number; r: number; h: number };
  const crowns: Crown[] = [];
  for (let x = -30 * u; x < width + 30 * u; x += (9 + rand() * 16) * u) {
    const gap = Math.min(1, Math.abs(x - cam.orb.x) / (side * 0.14));
    const swell = 0.5 + 0.5 * fbm2(x * 0.003, 2.5, seed, 3);
    const poplar = poplars > 0 && rand() < 0.035 * poplars && gap > 0.9;
    const r = poplar ? (13 + rand() * 5) * u : (12 + rand() * 18) * u;
    const h = poplar ? tallest * (1.35 + rand() * 0.5) : tallest * (0.4 + 0.6 * swell) * (0.4 + 0.6 * gap);
    crowns.push({ x, r, h });
  }
  // A few big broad trees in the near row, standing well clear of the orb.
  if (poplars > 0) {
    for (const [at, wide, tall] of [
      [0.06, 62, 2.3],
      [0.2, 40, 1.7],
      [0.66, 52, 2.0],
      [0.93, 70, 2.5],
    ]) {
      const x = width * at;
      if (Math.abs(x - cam.orb.x) > side * 0.25) crowns.push({ x, r: wide * u, h: tallest * tall });
    }
  }
  const line: { x: number; y: number }[] = [];
  for (let x = -4 * u; x <= width + 4 * u; x += 2 * u) {
    // A low hedge everywhere, crowns rising out of it.
    let top = tallest * 0.22 * (0.6 + 0.4 * Math.min(1, Math.abs(x - cam.orb.x) / (side * 0.14)));
    crowns.forEach((c) => {
      const d = Math.abs(x - c.x) / c.r;
      // Poplars come to a point; broad trees are round.
      const broad = c.r > 30 * u;
      // Broad crowns are clumps of foliage: a dome with lumps along its edge.
      const clumps = broad ? 1 + 0.05 * noise1(x / (16 * u), seed + 7) + 0.025 * noise1(x / (7 * u), seed + 8) : 1;
      if (d < 1) top = Math.max(top, broad ? c.h * Math.pow(1 - d * d, 0.42) * clumps : c.h > tallest * 1.2 ? c.h * Math.pow(1 - Math.pow(d, 1.7), 0.75) : c.h * Math.pow(1 - d * d, 0.55));
    });
    const leaves = (noise1(x / (3 * u), seed + 3) * 0.5 + noise1(x / (7 * u), seed + 4)) * 1.6 * u;
    line.push({ x, y: cam.shoreY - 3 * u - top - leaves * Math.min(1, top / (8 * u)) });
  }
  return line;
}

function fillSkyline(ctx: CanvasRenderingContext2D, line: { x: number; y: number }[], base: number, colour: string) {
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(line[0].x, base + 2);
  line.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(line[line.length - 1].x, base + 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
