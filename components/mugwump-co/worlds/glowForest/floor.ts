import type { WorldFonts } from "../../fonts";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import type { PageLayout } from "../fieldGuide/layout";
import { fbm2, noise1, scatter } from "../fieldGuide/noise";
import { laySoft, softSheet } from "../shared/soft";
import type { ForestPalette } from "./palette";

/*
 * The forest floor seen from above, painted once: earth and leaf litter,
 * cushions of moss, roots running out from the trunks at the edges, fallen
 * logs, ferns, stones and clusters of mushrooms. By day pale shafts of dawn
 * light lie across it; by night it is dark and the moss, the roots' veins
 * and the fungi give off their own light. The mushrooms are returned so the
 * live layer can make them pulse.
 *
 * Positions are in scenery units: the hunting ground is 0 to 10 each way
 * (y north), and the floor runs on past it to the canvas edges.
 */

/** `phase` "under" draws only the soft shadows (onto a sheet softened once), "body" draws everything else. */
export type FloorBrush = { ctx: CanvasRenderingContext2D; layout: PageLayout; pal: ForestPalette; u: number; width: number; height: number; fonts: WorldFonts; phase?: "under" | "body" };

export type Mushroom = { at: Pt; r: number; colour: number; phase: number };

/** A scenery point on the page. */
export function floorPoint(layout: PageLayout, gx: number, gy: number): Pt {
  const s = layout.mapSide / 10;
  return { x: layout.mapX + gx * s, y: layout.mapY + (10 - gy) * s };
}

const TRUNKS = [
  { gx: -1.75, gy: 9.3, r: 1.2, seed: 1 },
  { gx: 11.05, gy: -0.85, r: 1.35, seed: 2 },
  { gx: -2.3, gy: 0.4, r: 1.0, seed: 3 },
  { gx: 18.6, gy: 10.6, r: 1.3, seed: 4 },
];

const LOGS = [
  { from: { gx: 0.6, gy: 10.95 }, to: { gx: 8.9, gy: 11.1 }, r: 0.42, seed: 1 },
  { from: { gx: -2.9, gy: 3.0 }, to: { gx: -0.55, gy: 6.1 }, r: 0.38, seed: 2 },
];

const FERNS = [
  { gx: -1.1, gy: 2.6, r: 1.1, seed: 1 },
  { gx: 10.7, gy: 10.7, r: 1.0, seed: 2 },
  { gx: 4.6, gy: -1.0, r: 0.9, seed: 3 },
  { gx: -0.9, gy: 7.2, r: 0.8, seed: 4 },
  { gx: 16.8, gy: 0.2, r: 1.2, seed: 5 },
];

const CLUSTERS = [
  { gx: -0.55, gy: 8.3, n: 7, size: 0.2, seed: 1 },
  { gx: 0.4, gy: 10.45, n: 5, size: 0.16, seed: 2 },
  { gx: 9.95, gy: 0.45, n: 6, size: 0.2, seed: 3 },
  { gx: -1.7, gy: 5.6, n: 5, size: 0.17, seed: 4 },
  { gx: 2.3, gy: 7.65, n: 3, size: 0.09, seed: 5 },
  { gx: 7.75, gy: 3.15, n: 4, size: 0.09, seed: 6 },
  { gx: 6.6, gy: -0.55, n: 5, size: 0.16, seed: 7 },
  { gx: 5.35, gy: 9.35, n: 3, size: 0.08, seed: 8 },
  { gx: 9.4, gy: 10.55, n: 4, size: 0.14, seed: 9 },
];

const STONES = [
  { gx: 8.85, gy: 6.75, r: 0.2 },
  { gx: 1.25, gy: 2.15, r: 0.26 },
  { gx: -2.0, gy: 7.6, r: 0.34 },
  { gx: 3.6, gy: 4.4, r: 0.12 },
];

export function paintFloor(b: FloorBrush, coordinates: boolean, mapOnly: boolean): Mushroom[] {
  const { ctx, pal, width, height } = b;
  ctx.fillStyle = pal.floor;
  ctx.fillRect(0, 0, width, height);
  mottle(b);
  moss(b);
  litter(b);
  // Shadows first, all on one sheet softened once (a blur filter for each costs too much without a graphics card).
  const under = softSheet(ctx);
  const shadows: FloorBrush = { ...b, ctx: under, phase: "under" };
  TRUNKS.forEach((t) => roots(shadows, t));
  STONES.forEach((s) => stone(shadows, s));
  TRUNKS.forEach((t) => trunk(shadows, t));
  LOGS.forEach((l) => log(shadows, l));
  laySoft(ctx, under, Math.max(2, 6 * b.u));
  const body: FloorBrush = { ...b, phase: "body" };
  TRUNKS.forEach((t) => roots(body, t));
  STONES.forEach((s) => stone(body, s));
  TRUNKS.forEach((t) => trunk(body, t));
  LOGS.forEach((l) => log(body, l));
  FERNS.forEach((f) => fern(b, f));
  const mushrooms = CLUSTERS.flatMap((c) => cluster(b, c));
  if (pal.night) nightAir(b);
  else shafts(b);
  depthOfField(b, mapOnly);
  grid(b, coordinates && !mapOnly);
  vignette(b);
  return mushrooms;
}

/* ---------- Earth and moss: soft noise fields painted small and stretched ---------- */

function noiseField(b: FloorBrush, step: number, pixel: (gx: number, gy: number) => [number, number, number, number]) {
  const { ctx, layout, width, height } = b;
  const cols = Math.ceil(width / step) + 1;
  const rows = Math.ceil(height / step) + 1;
  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  const sctx = small.getContext("2d")!;
  const image = sctx.createImageData(cols, rows);
  const s = layout.mapSide / 10;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const gx = (x * step - layout.mapX) / s;
      const gy = 10 - (y * step - layout.mapY) / s;
      const [r, g, bl, a] = pixel(gx, gy);
      const i = (y * cols + x) * 4;
      image.data[i] = r;
      image.data[i + 1] = g;
      image.data[i + 2] = bl;
      image.data[i + 3] = a;
    }
  }
  sctx.putImageData(image, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, 0, 0, cols * step, rows * step);
  ctx.restore();
}

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

function mottle(b: FloorBrush) {
  const { pal, u } = b;
  const deep = rgb(pal.floorDeep);
  const light = rgb(pal.floorLight);
  noiseField(b, Math.max(3, Math.round(5 * u)), (gx, gy) => {
    const n = fbm2(gx * 0.9, gy * 0.9, 11, 4);
    const tone = n > 0 ? light : deep;
    return [...tone, Math.min(255, Math.abs(n) * (pal.night ? 260 : 210))];
  });
}

/** Where moss grows thick, 0 to 1. */
export const mossAt = (gx: number, gy: number) => Math.max(0, Math.min(1, (fbm2(gx * 0.42, gy * 0.42, 21, 4) + 0.12) * 2.4));

function moss(b: FloorBrush) {
  const { ctx, layout, pal, u } = b;
  const deep = rgb(pal.mossDeep);
  const mid = rgb(pal.moss);
  const lit = rgb(pal.mossLit);
  noiseField(b, Math.max(3, Math.round(4 * u)), (gx, gy) => {
    const m = mossAt(gx, gy);
    const shade = 0.5 + 0.5 * fbm2(gx * 1.7, gy * 1.7, 22, 3);
    const c = shade > 0.55 ? lit.map((v, i) => v * (shade - 0.55) * 2.2 + mid[i] * (1 - (shade - 0.55) * 2.2)) : mid.map((v, i) => v * (shade / 0.55) + deep[i] * (1 - shade / 0.55));
    return [c[0], c[1], c[2], Math.round(Math.pow(m, 0.8) * 235)];
  });
  if (pal.night) {
    // The moss's own light, strongest where it grows thickest.
    const g = rgb(pal.mossGlow);
    noiseField(b, Math.max(4, Math.round(6 * u)), (gx, gy) => {
      const m = mossAt(gx, gy);
      const flicker = 0.5 + 0.5 * fbm2(gx * 2.3, gy * 2.3, 24, 2);
      return [g[0], g[1], g[2], Math.round(Math.pow(m, 1.6) * flicker * 95)];
    });
  }
  // Cushions: little round tufts where the moss is thick, lit from the upper left.
  const rand = scatter(pal.night ? 2301 : 2302);
  const s = layout.mapSide / 10;
  const count = Math.round((b.width * b.height) / (260 * u * u));
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * b.width;
    const y = rand() * b.height;
    const gx = (x - layout.mapX) / s;
    const gy = 10 - (y - layout.mapY) / s;
    const m = mossAt(gx, gy);
    if (m < 0.35 || rand() > m) continue;
    const r = (1.2 + rand() * 2.6) * u;
    ctx.fillStyle = rgba(pal.mossDeep, 0.35);
    ctx.beginPath();
    ctx.arc(x + r * 0.35, y + r * 0.35, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(rand() < 0.5 ? pal.mossLit : pal.moss, 0.55 + rand() * 0.35);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (pal.night && rand() < 0.16) glow(ctx, x, y, r * 3.5, rand() < 0.8 ? pal.mossGlow : pal.capGlow[0], 0.55);
  }
  ctx.restore();
}

function litter(b: FloorBrush) {
  const { ctx, layout, pal, u } = b;
  const rand = scatter(pal.night ? 2401 : 2402);
  const s = layout.mapSide / 10;
  const count = Math.round((b.width * b.height) / (2600 * u * u));
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = rand() * b.width;
    const y = rand() * b.height;
    const gx = (x - layout.mapX) / s;
    const gy = 10 - (y - layout.mapY) / s;
    const m = mossAt(gx, gy);
    // Fewer leaves on the hunting ground itself, so the tools read clearly there.
    const onGround = gx > 0 && gx < 10 && gy > 0 && gy < 10;
    if (rand() < m * 1.3 || (onGround && rand() < 0.6)) continue;
    const len = (7 + rand() * 9) * u;
    const turn = rand() * Math.PI * 2;
    const colour = pal.leaf[Math.floor(rand() * pal.leaf.length)];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.fillStyle = rgba(pal.floorDeep, pal.night ? 0.6 : 0.25);
    leafPath(ctx, len, 1.5 * u);
    ctx.fill();
    ctx.fillStyle = rgba(colour, pal.night ? 0.9 : 0.85);
    leafPath(ctx, len, 0);
    ctx.fill();
    ctx.strokeStyle = rgba(pal.night ? "#2a4a3e" : "#5a3a1e", 0.45);
    ctx.lineWidth = 0.7 * u;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function leafPath(ctx: CanvasRenderingContext2D, len: number, shift: number) {
  ctx.beginPath();
  ctx.moveTo(-len + shift, shift);
  ctx.quadraticCurveTo(0 + shift, -len * 0.55 + shift, len + shift, shift);
  ctx.quadraticCurveTo(0 + shift, len * 0.55 + shift, -len + shift, shift);
  ctx.closePath();
}

/* ---------- Trunks, roots, logs ---------- */

type Trunk = (typeof TRUNKS)[number];

function roots(b: FloorBrush, t: Trunk) {
  const { ctx, layout, pal, u } = b;
  const s = layout.mapSide / 10;
  const rand = scatter(2500 + t.seed);
  const count = 6;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + rand() * 0.6;
    const length = (1.8 + rand() * 2.6) * s;
    const start = floorPoint(layout, t.gx, t.gy);
    const points: Pt[] = [];
    let heading = a;
    let p = { x: start.x + Math.cos(a) * t.r * s * 0.7, y: start.y + Math.sin(a) * t.r * s * 0.7 };
    for (let k = 0; k <= 24; k++) {
      points.push(p);
      heading += noise1(k * 0.35, t.seed * 10 + i) * 0.22;
      p = { x: p.x + Math.cos(heading) * (length / 24), y: p.y + Math.sin(heading) * (length / 24) };
    }
    const width = (14 + rand() * 10) * u;
    if (b.phase === "under") {
      ribbon(ctx, points, width, rgba(pal.floorDeep, pal.night ? 0.8 : 0.35), 3 * u, 3 * u);
      // The veins' glow is soft too, so it goes on the same sheet.
      if (pal.vein) ribbon(ctx, points, width * 0.9, rgba(pal.vein, 0.3), 0, 0);
      continue;
    }
    ribbon(ctx, points, width, pal.bark, 0, 0);
    ribbon(ctx, points, width * 0.35, rgba(pal.barkLit, pal.night ? 0.55 : 0.6), -width * 0.18, -width * 0.18);
    if (pal.vein) {
      ribbon(ctx, points, 9 * u, rgba(pal.vein, 0.25), 0, 0);
      ribbon(ctx, points, 3.2 * u, rgba(pal.vein, 0.95), 0, 0);
    }
  }
}

/** A tapering band along a path, optionally nudged sideways (for shadows and highlights). */
function ribbon(ctx: CanvasRenderingContext2D, points: Pt[], width: number, colour: string, dx: number, dy: number) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  points.forEach((p, i) => {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    let nx = -(next.y - prev.y);
    let ny = next.x - prev.x;
    const n = Math.hypot(nx, ny) || 1;
    nx /= n;
    ny /= n;
    const half = (width / 2) * (1 - (i / (points.length - 1)) * 0.88);
    left.push({ x: p.x + nx * half + dx, y: p.y + ny * half + dy });
    right.push({ x: p.x - nx * half + dx, y: p.y - ny * half + dy });
  });
  ctx.save();
  ctx.fillStyle = colour;
  ctx.beginPath();
  [...left, ...right.reverse()].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function trunk(b: FloorBrush, t: Trunk) {
  const { ctx, layout, pal, u } = b;
  const s = layout.mapSide / 10;
  const c = floorPoint(layout, t.gx, t.gy);
  const r = t.r * s;
  if (b.phase === "under") {
    ctx.fillStyle = rgba(pal.floorDeep, pal.night ? 0.9 : 0.55);
    ctx.beginPath();
    ctx.arc(c.x + 10 * u, c.y + 12 * u, r * 1.12, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const g = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.35, r * 0.1, c.x, c.y, r);
  g.addColorStop(0, pal.barkLit);
  g.addColorStop(0.55, pal.bark);
  g.addColorStop(1, pal.barkShade);
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const k = 1 + 0.06 * noise1(a * 3, 2600 + t.seed);
    ctx.lineTo(c.x + Math.cos(a) * r * k, c.y + Math.sin(a) * r * k);
  }
  ctx.closePath();
  ctx.fill();
  // Bark ridges running round it, and moss on the north side.
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = rgba(pal.barkShade, 0.5);
  ctx.lineWidth = 1.6 * u;
  const rand = scatter(2700 + t.seed);
  for (let k = 0; k < 26; k++) {
    const a = rand() * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(c.x, c.y, r * (0.3 + rand() * 0.68), a, a + 0.4 + rand() * 0.9);
    ctx.stroke();
  }
  const mossy = ctx.createRadialGradient(c.x - r * 0.2, c.y - r * 0.6, 0, c.x - r * 0.2, c.y - r * 0.6, r * 0.9);
  mossy.addColorStop(0, rgba(pal.mossLit, pal.night ? 0.5 : 0.75));
  mossy.addColorStop(1, rgba(pal.moss, 0));
  ctx.fillStyle = mossy;
  ctx.fillRect(c.x - r, c.y - r, r * 2, r * 2);
  ctx.restore();
  if (pal.night) {
    for (let k = 0; k < 9; k++) {
      const a = rand() * Math.PI * 2;
      const at = { x: c.x + Math.cos(a) * r * (0.4 + rand() * 0.5), y: c.y + Math.sin(a) * r * (0.4 + rand() * 0.5) };
      glow(ctx, at.x, at.y, (5 + rand() * 7) * u, pal.capGlow[k % pal.capGlow.length], 0.7);
    }
  }
}

type Log = (typeof LOGS)[number];

function log(b: FloorBrush, l: Log) {
  const { ctx, layout, pal, u } = b;
  const s = layout.mapSide / 10;
  const a = floorPoint(layout, l.from.gx, l.from.gy);
  const c = floorPoint(layout, l.to.gx, l.to.gy);
  const angle = Math.atan2(c.y - a.y, c.x - a.x);
  const length = Math.hypot(c.x - a.x, c.y - a.y);
  const r = l.r * s;
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(angle);
  if (b.phase === "under") {
    ctx.fillStyle = rgba(pal.floorDeep, pal.night ? 0.9 : 0.5);
    ctx.beginPath();
    ctx.roundRect(6 * u, -r + 12 * u, length, r * 2, r);
    ctx.fill();
    ctx.restore();
    return;
  }
  // The round of the log: lit along its top, dark underneath.
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, pal.barkLit);
  g.addColorStop(0.4, pal.bark);
  g.addColorStop(1, pal.barkShade);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(0, -r, length, r * 2, r * 0.5);
  ctx.fill();
  ctx.save();
  ctx.clip();
  const rand = scatter(2800 + l.seed);
  ctx.strokeStyle = rgba(pal.barkShade, 0.55);
  ctx.lineWidth = 1.5 * u;
  for (let k = 0; k < 18; k++) {
    const y = -r + rand() * r * 2;
    const x = rand() * length;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (20 + rand() * 60) * u, y + (rand() - 0.5) * 3 * u);
    ctx.stroke();
  }
  // A blanket of moss along the top.
  for (let k = 0; k < length / (5 * u); k++) {
    const x = rand() * length;
    const y = -r * (0.15 + rand() * 0.75);
    ctx.fillStyle = rgba(rand() < 0.5 ? pal.mossLit : pal.moss, 0.85);
    ctx.beginPath();
    ctx.arc(x, y, (2 + rand() * 3.5) * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The sawn end, rings and all.
  ctx.fillStyle = pal.night ? "#1c2e2a" : "#caa77a";
  ctx.beginPath();
  ctx.ellipse(length, 0, r * 0.45, r, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(pal.barkShade, 0.6);
  ctx.lineWidth = 1 * u;
  for (let k = 1; k < 5; k++) {
    ctx.beginPath();
    ctx.ellipse(length, 0, r * 0.45 * (k / 5), r * (k / 5), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Shelf fungi along the shady side.
  for (let k = 0; k < 5; k++) {
    const x = length * (0.15 + 0.17 * k + rand() * 0.05);
    const w = (10 + rand() * 9) * u;
    ctx.fillStyle = pal.night ? pal.capGlow[k % 2 === 0 ? 0 : 3] : k % 2 ? "#d9a35a" : "#efd9a8";
    if (pal.night) {
      ctx.shadowColor = ctx.fillStyle as string;
      ctx.shadowBlur = 14 * u;
    }
    ctx.beginPath();
    ctx.ellipse(x, r * 0.92, w, w * 0.55, 0, 0, Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- Ferns, stones and mushrooms ---------- */

function fern(b: FloorBrush, f: (typeof FERNS)[number]) {
  const { ctx, layout, pal, u } = b;
  const s = layout.mapSide / 10;
  const c = floorPoint(layout, f.gx, f.gy);
  const rand = scatter(2900 + f.seed);
  const fronds = 7;
  for (let i = 0; i < fronds; i++) {
    const a = (i / fronds) * Math.PI * 2 + rand() * 0.5;
    const len = f.r * s * (0.7 + rand() * 0.4);
    const curl = (rand() - 0.5) * 0.6;
    const spine: Pt[] = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const h = a + curl * t * t;
      spine.push({ x: c.x + Math.cos(h) * len * t, y: c.y + Math.sin(h) * len * t });
    }
    ctx.save();
    ctx.strokeStyle = pal.fern;
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    spine.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    // Leaflets on both sides, shrinking to the tip.
    for (let k = 2; k < 16; k++) {
      const p = spine[k];
      const q = spine[k + 1];
      const dir = Math.atan2(q.y - p.y, q.x - p.x);
      const size = (1 - k / 17) * len * 0.22;
      for (const side of [-1, 1]) {
        const tip = { x: p.x + Math.cos(dir + side * 1.1) * size, y: p.y + Math.sin(dir + side * 1.1) * size };
        ctx.fillStyle = (k + (side > 0 ? 1 : 0)) % 3 === 0 ? pal.fernLit : pal.fern;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(p.x + Math.cos(dir + side * 0.5) * size, p.y + Math.sin(dir + side * 0.5) * size, tip.x, tip.y);
        ctx.quadraticCurveTo(p.x + Math.cos(dir + side * 1.6) * size * 0.5, p.y + Math.sin(dir + side * 1.6) * size * 0.5, p.x, p.y);
        ctx.fill();
      }
    }
    if (pal.night) glow(ctx, spine[16].x, spine[16].y, 6 * u, pal.fernLit, 0.8);
    ctx.restore();
  }
}

function stone(b: FloorBrush, st: (typeof STONES)[number]) {
  const { ctx, layout, pal } = b;
  const s = layout.mapSide / 10;
  const c = floorPoint(layout, st.gx, st.gy);
  const r = st.r * s;
  if (b.phase === "under") {
    ctx.fillStyle = rgba(pal.floorDeep, 0.5);
    ctx.beginPath();
    ctx.ellipse(c.x + r * 0.25, c.y + r * 0.3, r, r * 0.8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const g = ctx.createRadialGradient(c.x - r * 0.35, c.y - r * 0.35, 0, c.x, c.y, r);
  g.addColorStop(0, pal.stoneLit);
  g.addColorStop(1, pal.stone);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r, r * 0.82, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(pal.mossLit, 0.6);
  ctx.beginPath();
  ctx.ellipse(c.x - r * 0.25, c.y - r * 0.35, r * 0.45, r * 0.25, 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function cluster(b: FloorBrush, c: (typeof CLUSTERS)[number]): Mushroom[] {
  const { ctx, layout, pal } = b;
  const s = layout.mapSide / 10;
  const rand = scatter(3000 + c.seed);
  const centre = floorPoint(layout, c.gx, c.gy);
  const colour = c.seed % pal.caps.length;
  const out: Mushroom[] = [];
  for (let i = 0; i < c.n; i++) {
    const a = rand() * Math.PI * 2;
    const d = rand() * c.size * s * 1.6;
    const r = c.size * s * (0.45 + rand() * 0.6);
    const at = { x: centre.x + Math.cos(a) * d, y: centre.y + Math.sin(a) * d };
    out.push({ at, r, colour, phase: rand() * Math.PI * 2 });
  }
  // Nearest the light last, so caps overlap from the lower right.
  out.sort((p, q) => p.at.y - q.at.y);
  out.forEach((m) => cap(ctx, pal, m));
  return out;
}

/** A mushroom cap from above, its stem's shadow falling away from the light, white spots on top. */
export function cap(ctx: CanvasRenderingContext2D, pal: ForestPalette, m: Mushroom, lit = 0) {
  const { at, r } = m;
  ctx.save();
  ctx.fillStyle = rgba(pal.floorDeep, pal.night ? 0.7 : 0.4);
  ctx.beginPath();
  ctx.ellipse(at.x + r * 0.3, at.y + r * 0.35, r * 1.05, r * 0.8, 0.4, 0, Math.PI * 2);
  ctx.fill();
  const base = pal.caps[m.colour];
  const glowColour = pal.capGlow[m.colour];
  const g = ctx.createRadialGradient(at.x - r * 0.35, at.y - r * 0.4, r * 0.05, at.x, at.y, r);
  g.addColorStop(0, pal.night ? glowColour : "#ffffff");
  g.addColorStop(pal.night ? 0.25 + lit * 0.4 : 0.15, pal.night ? rgba(glowColour, 0.85) : base);
  g.addColorStop(1, pal.night ? base : shadeOf(base));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(pal.spot, pal.night ? 0.7 : 0.85);
  for (let k = 0; k < 4; k++) {
    const a = m.phase + k * 1.7;
    const d = r * (0.25 + 0.15 * (k % 2));
    ctx.beginPath();
    ctx.arc(at.x + Math.cos(a) * d, at.y + Math.sin(a) * d, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function shadeOf(hex: string) {
  const [r, g, b] = rgb(hex);
  return `rgb(${Math.round(r * 0.72)},${Math.round(g * 0.66)},${Math.round(b * 0.62)})`;
}

/* ---------- Light and air ---------- */

/** Dawn: broad soft shafts of light falling across the floor from the upper left. */
function shafts(b: FloorBrush) {
  const { ctx, pal, width, height, u } = b;
  const rand = scatter(3101);
  // Shade under the canopy first, so the light has something to fall into.
  const shade = ctx.createLinearGradient(0, 0, width, height);
  shade.addColorStop(0, "rgba(20,40,24,0.1)");
  shade.addColorStop(1, "rgba(20,40,24,0.3)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  const beams = softSheet(ctx);
  const tilt = 0.55;
  for (let i = 0; i < 5; i++) {
    const x0 = width * (-0.12 + i * 0.24 + rand() * 0.08);
    const w = (70 + rand() * 110) * u;
    const g = beams.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, rgba(pal.shaft, 0.42 + rand() * 0.15));
    g.addColorStop(1, rgba(pal.shaft, 0.1));
    beams.fillStyle = g;
    beams.beginPath();
    beams.moveTo(x0, -20);
    beams.lineTo(x0 + w, -20);
    beams.lineTo(x0 + w + height * tilt, height + 20);
    beams.lineTo(x0 + height * tilt, height + 20);
    beams.closePath();
    beams.fill();
  }
  laySoft(ctx, beams, Math.max(3, 14 * u), 1, "screen");
  // Where the beams reach the floor: dappled pools of warm light.
  const dapples = softSheet(ctx);
  for (let i = 0; i < 22; i++) {
    dapples.fillStyle = rgba("#fff6c8", 0.25 + rand() * 0.25);
    dapples.beginPath();
    dapples.ellipse(rand() * width, rand() * height, (18 + rand() * 46) * u, (10 + rand() * 22) * u, 0.5, 0, Math.PI * 2);
    dapples.fill();
  }
  laySoft(ctx, dapples, Math.max(3, 10 * u), 1, "screen");
  // Mist lying low in the hollows.
  const mist = softSheet(ctx);
  for (let i = 0; i < 5; i++) {
    mist.fillStyle = rgba(pal.mist, 0.22);
    mist.beginPath();
    mist.ellipse(rand() * width, rand() * height, (180 + rand() * 260) * u, (60 + rand() * 80) * u, (rand() - 0.5) * 0.6, 0, Math.PI * 2);
    mist.fill();
  }
  laySoft(ctx, mist, Math.max(4, 32 * u));
}

/** Night: a faint teal haze where the glow gathers. */
function nightAir(b: FloorBrush) {
  const { ctx, layout, pal, width, height } = b;
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const c = floorPoint(layout, 5, 5);
  glow(ctx, c.x, c.y, Math.max(width, height) * 0.6, pal.mossGlow, 0.06);
  ctx.restore();
}

/** The floor beyond the hunting ground slightly out of focus, as through a lens: the ground itself stays sharp. */
function depthOfField(b: FloorBrush, mapOnly: boolean) {
  const { ctx, layout, u } = b;
  if (mapOnly) return;
  const dpr = ctx.getTransform().a || 1;
  // The floor shrunk and stretched back is the floor out of focus.
  const factor = Math.max(2, 3.5 * u * dpr);
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.round(ctx.canvas.width / factor));
  small.height = Math.max(1, Math.round(ctx.canvas.height / factor));
  const s = small.getContext("2d")!;
  s.imageSmoothingQuality = "high";
  s.drawImage(ctx.canvas, 0, 0, small.width, small.height);
  // Cut the hunting ground out of it, with a feathered edge: a small hole stretched large.
  const hole = document.createElement("canvas");
  hole.width = 64;
  hole.height = 36;
  const h = hole.getContext("2d")!;
  const pad = 30 * u;
  const sx = hole.width / layout.width;
  const sy = hole.height / layout.height;
  h.fillStyle = "#000";
  h.fillRect((layout.mapX - pad) * sx, (layout.mapY - pad) * sy, (layout.mapSide + pad * 2) * sx, (layout.mapSide + pad * 2) * sy);
  s.globalCompositeOperation = "destination-out";
  s.imageSmoothingEnabled = true;
  s.drawImage(hole, 0, 0, small.width, small.height);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(small, 0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

function grid(b: FloorBrush, coordinates: boolean) {
  const { ctx, layout, pal, u, fonts } = b;
  const { mapX, mapY, mapSide, size } = layout;
  const cell = mapSide / size;
  // Each line twice: a dark underline and a light line over it, so the squares read on lit moss and in shade alike.
  ctx.save();
  for (let i = 0; i <= size; i++) {
    const outer = i === 0 || i === size;
    ctx.strokeStyle = rgba(pal.night ? "#000000" : "#ffffff", pal.night ? (outer ? 0.7 : 0.55) : outer ? 0.5 : 0.32);
    ctx.lineWidth = (outer ? 3.4 : 2.6) * u;
    line(ctx, mapX + i * cell, mapY, mapX + i * cell, mapY + mapSide);
    line(ctx, mapX, mapY + i * cell, mapX + mapSide, mapY + i * cell);
    ctx.strokeStyle = rgba(pal.grid, outer ? 0.85 : pal.night ? 0.42 : 0.3);
    ctx.lineWidth = (outer ? 1.8 : 1.1) * u;
    if (pal.night) {
      ctx.shadowColor = rgba(pal.grid, 0.6);
      ctx.shadowBlur = outer ? 8 * u : 3 * u;
    }
    line(ctx, mapX + i * cell, mapY, mapX + i * cell, mapY + mapSide);
    line(ctx, mapX, mapY + i * cell, mapX + mapSide, mapY + i * cell);
  }
  ctx.restore();
  if (!coordinates) return;
  const every = size > 10 ? (size > 15 ? 4 : 2) : 1;
  ctx.save();
  // Numbers in a solid outline of the opposite tone: they read on moss, roots or shade alike.
  ctx.font = `700 ${Math.round(19 * u)}px ${fonts.body}`;
  ctx.fillStyle = pal.label;
  ctx.strokeStyle = pal.night ? "#010806" : "#f4f8ea";
  ctx.lineWidth = 4.5 * u;
  ctx.lineJoin = "round";
  const say = (text: string, x: number, y: number) => {
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  };
  ctx.textAlign = "center";
  for (let i = 0; i < size; i += every) say(String(i), mapX + (i + 0.5) * cell, mapY + mapSide + 26 * u);
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i < size; i += every) say(String(i), mapX - 12 * u, mapY + mapSide - (i + 0.5) * cell);
  ctx.restore();
}

function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function vignette(b: FloorBrush) {
  const { ctx, pal, width, height } = b;
  const v = ctx.createRadialGradient(width * 0.4, height * 0.5, Math.min(width, height) * 0.3, width * 0.45, height * 0.5, Math.max(width, height) * 0.72);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, pal.night ? "rgba(0,4,3,0.7)" : "rgba(40,60,40,0.3)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, width, height);
}
