import { createRng } from "@/lib/kit/rng";
import { vec, type Camera, type Vec3 } from "../../scene/camera";
import type { FestivalPalette } from "./palette";

/*
 * The lanterns: several hundred paper globes on strings across the grounds,
 * and a few hanging close to the thrower, out of focus. Each one is a sprite
 * drawn once per colour, per lit or unlit, per blur level, so the whole sky
 * of them costs a few hundred image draws a frame.
 */

const SPRITE_W = 96;
const SPRITE_H = 136;
/** Where the lantern hangs from in the sprite, and its body's radius in sprite pixels. */
const HOOK = { x: 48, y: 10 };
const BODY_R = 40;
const BLUR_LEVELS = [0, 2, 4, 8, 14];

/** Lantern body radius in metres. */
const LANTERN_RADIUS = 0.2;
/** Focus is on the board; things far from it go soft. */
const FOCUS = 4.3;
const APERTURE = 0.032;

type Hanging = { anchor: Vec3; colour: number; phase: number; size: number };
type Strand = { points: Vec3[]; lanterns: Hanging[] };

function sag(a: Vec3, b: Vec3, depth: number, t: number): Vec3 {
  return vec(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - depth * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
}

/** The strands across the grounds, far to near, all from one seed. */
const STRANDS: Strand[] = (() => {
  const rng = createRng("festival/lanterns");
  const strands: Strand[] = [];
  const depths = [52, 44, 37, 31, 26, 21.5, 17.5, 14.5, 12, 9.8, 8, 6.4, 5.2];
  for (const z of depths) {
    const a = vec(-18 - rng.float() * 4, 5.4 + rng.float() * 0.8, z + (rng.float() - 0.5) * 1.5);
    const b = vec(18 + rng.float() * 4, 5.4 + rng.float() * 0.8, z + (rng.float() - 0.5) * 1.5);
    const dip = 1.1 + rng.float() * 0.5;
    const count = Math.round((b.x - a.x) / 0.78);
    const lanterns: Hanging[] = [];
    for (let i = 1; i < count; i++) {
      lanterns.push({ anchor: sag(a, b, dip, i / count), colour: rng.int(0, 5), phase: rng.float() * Math.PI * 2, size: 0.85 + rng.float() * 0.3 });
    }
    strands.push({ points: Array.from({ length: 25 }, (_, i) => sag(a, b, dip, i / 24)), lanterns });
  }
  return strands;
})();

/** A handful close to the thrower, framing the top of the picture. */
const NEAR: Strand[] = [
  { from: vec(-3.8, 3.1, 1.1), to: vec(-1.7, 3.9, 3.2), dip: 0.7, n: 3 },
  { from: vec(3.9, 3.2, 1.2), to: vec(1.8, 3.9, 3.3), dip: 0.7, n: 3 },
].map((s, k) => {
  const rng = createRng(`festival/near/${k}`);
  const lanterns: Hanging[] = [];
  for (let i = 1; i <= s.n; i++) {
    lanterns.push({ anchor: sag(s.from, s.to, s.dip, i / (s.n + 1)), colour: rng.int(0, 5), phase: rng.float() * 6, size: 1 + rng.float() * 0.2 });
  }
  return { points: Array.from({ length: 13 }, (_, i) => sag(s.from, s.to, s.dip, i / 12)), lanterns };
});

/* ---------- Sprites ---------- */

const sprites = new Map<string, HTMLCanvasElement>();
let haloSprite: HTMLCanvasElement | null = null;

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function drawLantern(ctx: CanvasRenderingContext2D, colour: string, lit: boolean) {
  const cx = HOOK.x;
  const cy = HOOK.y + 52;
  const rx = BODY_R;
  const ry = BODY_R * 0.86;
  // The hanging cord and the top cap.
  ctx.strokeStyle = lit ? "rgba(60,30,20,0.9)" : "rgba(50,40,35,0.9)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(HOOK.x, HOOK.y - 10);
  ctx.lineTo(HOOK.x, cy - ry);
  ctx.stroke();

  const body = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.2, rx * 0.05, cx, cy, rx * 1.05);
  if (lit) {
    body.addColorStop(0, "#fff7d6");
    body.addColorStop(0.35, mixColour(colour, "#ffe7a0", 0.45));
    body.addColorStop(0.8, colour);
    body.addColorStop(1, mixColour(colour, "#3a0a00", 0.45));
  } else {
    body.addColorStop(0, mixColour(colour, "#ffffff", 0.45));
    body.addColorStop(0.45, colour);
    body.addColorStop(1, mixColour(colour, "#20100a", 0.4));
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bamboo ribs: meridians that bunch up at the sides, and a few latitudes.
  ctx.strokeStyle = lit ? "rgba(120,40,10,0.35)" : "rgba(0,0,0,0.2)";
  ctx.lineWidth = 1.2;
  for (let i = -3; i <= 3; i++) {
    const k = Math.sin((i / 4) * (Math.PI / 2));
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.abs(k) * rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const f of [-0.55, 0, 0.55]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy + f * ry, rx * Math.sqrt(1 - f * f), 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Caps top and bottom.
  ctx.fillStyle = lit ? "#3b1d12" : "#2d2420";
  ctx.beginPath();
  ctx.roundRect(cx - rx * 0.42, cy - ry - 5, rx * 0.84, 9, 3);
  ctx.roundRect(cx - rx * 0.36, cy + ry - 4, rx * 0.72, 8, 3);
  ctx.fill();
  ctx.fillStyle = "rgba(230,180,80,0.8)";
  ctx.fillRect(cx - rx * 0.42, cy - ry - 1, rx * 0.84, 1.5);
  // The tassel.
  ctx.strokeStyle = lit ? mixColour(colour, "#ffd080", 0.3) : colour;
  ctx.lineWidth = 1.4;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx + i * 0.8, cy + ry + 4);
    ctx.lineTo(cx + i * 1.6, cy + ry + 26);
    ctx.stroke();
  }
  ctx.fillStyle = "#e6b24a";
  ctx.beginPath();
  ctx.arc(cx, cy + ry + 5, 2.6, 0, Math.PI * 2);
  ctx.fill();
}

function spriteFor(colour: string, lit: boolean, blur: number): HTMLCanvasElement {
  const key = `${colour}/${lit}/${blur}`;
  const known = sprites.get(key);
  if (known) return known;
  const pad = 18;
  const sharp = makeCanvas(SPRITE_W, SPRITE_H);
  drawLantern(sharp.getContext("2d")!, colour, lit);
  let sprite = sharp;
  if (blur > 0) {
    sprite = makeCanvas(SPRITE_W + pad * 2, SPRITE_H + pad * 2);
    const ctx = sprite.getContext("2d")!;
    ctx.filter = `blur(${blur}px)`;
    ctx.drawImage(sharp, pad, pad);
  } else {
    sprite = makeCanvas(SPRITE_W + pad * 2, SPRITE_H + pad * 2);
    sprite.getContext("2d")!.drawImage(sharp, pad, pad);
  }
  sprites.set(key, sprite);
  return sprite;
}

function halo(): HTMLCanvasElement {
  if (haloSprite) return haloSprite;
  haloSprite = makeCanvas(128, 128);
  const ctx = haloSprite.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,190,110,0.55)");
  g.addColorStop(0.3, "rgba(255,150,70,0.2)");
  g.addColorStop(1, "rgba(255,120,50,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return haloSprite;
}

/* ---------- Painting ---------- */

export type LanternMood = { time: number; dark: boolean; excitement: number; reducedMotion: boolean };

function paintStrand(ctx: CanvasRenderingContext2D, camera: Camera, strand: Strand, pal: FestivalPalette, mood: LanternMood) {
  ctx.strokeStyle = mood.dark ? "rgba(255,200,140,0.18)" : "rgba(60,45,40,0.45)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  let started = false;
  for (const p of strand.points) {
    const q = camera.project(p);
    if (q.depth <= camera.near) {
      started = false;
      continue;
    }
    if (!started) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
    started = true;
  }
  ctx.stroke();

  const swayAmount = mood.reducedMotion ? 0.02 : 0.05 + 0.3 * mood.excitement;
  const haloImage = mood.dark ? halo() : null;
  for (const l of strand.lanterns) {
    const swing = Math.sin(mood.time * (1.1 + mood.excitement * 1.5) + l.phase) * swayAmount;
    const q = camera.project(l.anchor);
    if (q.depth <= camera.near) continue;
    const size = LANTERN_RADIUS * l.size * q.scale;
    if (size < 0.6) continue;
    const drawScale = size / BODY_R;
    if (q.x < -size * 4 || q.x > camera.width + size * 4 || q.y < -size * 6 || q.y > camera.height + size * 2) continue;
    const blurPx = APERTURE * Math.abs(1 / Math.max(q.depth, 0.3) - 1 / FOCUS) * camera.height;
    const blurInSprite = blurPx / drawScale;
    const level = BLUR_LEVELS.reduce((best, b) => (Math.abs(b - blurInSprite) < Math.abs(best - blurInSprite) ? b : best), 0);
    const colour = pal.lanterns[l.colour];
    if (haloImage) {
      const h = size * 5.5;
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = 0.75;
      ctx.drawImage(haloImage, q.x + Math.sin(swing) * size * 1.3 - h / 2, q.y + size * 1.3 - h / 2, h, h);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
    const sprite = spriteFor(colour, mood.dark, level);
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.rotate(swing);
    ctx.scale(drawScale, drawScale);
    ctx.drawImage(sprite, -HOOK.x - 18, -HOOK.y - 18);
    ctx.restore();
  }
}

/** Every strand behind the booth's front, far to near. */
export function paintFarLanterns(ctx: CanvasRenderingContext2D, camera: Camera, pal: FestivalPalette, mood: LanternMood) {
  for (const strand of STRANDS) paintStrand(ctx, camera, strand, pal, mood);
}

/** The lanterns hanging close to the thrower, soft and large. */
export function paintNearLanterns(ctx: CanvasRenderingContext2D, camera: Camera, pal: FestivalPalette, mood: LanternMood) {
  for (const strand of NEAR) paintStrand(ctx, camera, strand, pal, mood);
}

/** Where the lantern light pools on the ground at night: one soft patch under each strand. */
export function strandFootprints(): { x0: number; x1: number; z: number }[] {
  return STRANDS.map((s) => ({ x0: s.points[0].x, x1: s.points[s.points.length - 1].x, z: s.points[12].z }));
}

/** Blend two #rrggbb colours. */
export function mixColour(a: string, b: string, t: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (shift: number) => Math.round(((pa >> shift) & 255) * (1 - t) + ((pb >> shift) & 255) * t);
  return `#${[16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("")}`;
}

/** One lantern hung at a point, for the booth's own pair. */
export function paintLanternAt(ctx: CanvasRenderingContext2D, camera: Camera, anchor: Vec3, colour: string, sizeScale: number, mood: LanternMood, phase: number) {
  const q = camera.project(anchor);
  if (q.depth <= camera.near) return;
  const size = LANTERN_RADIUS * sizeScale * q.scale;
  const drawScale = size / BODY_R;
  const swing = Math.sin(mood.time * (1.1 + mood.excitement * 1.5) + phase) * (mood.reducedMotion ? 0.02 : 0.04 + 0.25 * mood.excitement);
  if (mood.dark) {
    const h = size * 6;
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(halo(), q.x - h / 2, q.y + size * 1.3 - h / 2, h, h);
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(swing);
  ctx.scale(drawScale, drawScale);
  ctx.drawImage(spriteFor(colour, mood.dark, 0), -HOOK.x - 18, -HOOK.y - 18);
  ctx.restore();
}
