import type { Cell } from "@/lib/mugwump-co/grid";
import { rgba, type Pt } from "../fieldGuide/ink";
import type { PageLayout } from "../fieldGuide/layout";
import { fbm2, noise1, scatter } from "../fieldGuide/noise";
import type { Mushroom } from "./floor";
import type { ForestPalette } from "./palette";

/*
 * What lives and moves on the forest floor every frame: fireflies (and, by
 * day, motes in the shafts of light), mushrooms breathing their light in and
 * out, the moss glowing where the player has searched, and slow mist
 * drifting across. Fireflies are drawn from small cached pictures, so a
 * swarm of a hundred costs little.
 */

const sprites = new Map<string, HTMLCanvasElement>();

/** A firefly: a hot core in a soft halo of its colour, `size` pixels across the halo. */
function fireflyPicture(colour: string, core: string, size: number, dpr: number): HTMLCanvasElement {
  const px = Math.max(4, Math.round(size * dpr));
  const key = `${colour}:${core}:${px}`;
  const found = sprites.get(key);
  if (found) return found;
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d")!;
  const r = px / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, rgba(core, 1));
  g.addColorStop(0.14, rgba(core, 0.95));
  g.addColorStop(0.26, rgba(colour, 0.8));
  g.addColorStop(0.55, rgba(colour, 0.22));
  g.addColorStop(1, rgba(colour, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, px, px);
  if (sprites.size > 80) sprites.delete(sprites.keys().next().value as string);
  sprites.set(key, canvas);
  return canvas;
}

const dots = new Map<string, HTMLCanvasElement>();

/**
 * A soft round light, like `glow` but drawn from a cached picture: the
 * forest throws hundreds of small lights a frame, and a gradient for each
 * costs too much without a graphics card. Sizes are rounded so a handful of
 * pictures serve every light.
 */
export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, colour: string, alpha: number, dpr: number) {
  if (alpha <= 0.01 || radius <= 0.5) return;
  const px = Math.max(4, Math.ceil((radius * 2 * dpr) / 4) * 4);
  const key = `${colour}:${px}`;
  let picture = dots.get(key);
  if (!picture) {
    picture = document.createElement("canvas");
    picture.width = px;
    picture.height = px;
    const c = picture.getContext("2d")!;
    const g = c.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
    g.addColorStop(0, rgba(colour, 1));
    g.addColorStop(0.35, rgba(colour, 0.45));
    g.addColorStop(1, rgba(colour, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, px, px);
    if (dots.size > 160) dots.delete(dots.keys().next().value as string);
    dots.set(key, picture);
  }
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.drawImage(picture, x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

export function drawFirefly(ctx: CanvasRenderingContext2D, at: Pt, size: number, colour: string, core: string, alpha: number, dpr: number) {
  if (alpha <= 0.01) return;
  const picture = fireflyPicture(colour, core, Math.round(size / 2) * 2, dpr);
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.globalCompositeOperation = "lighter";
  ctx.drawImage(picture, at.x - size / 2, at.y - size / 2, size, size);
  ctx.restore();
}

/** Fireflies wandering over the floor at night; by day, motes turning in the light. */
export function drawWanderers(ctx: CanvasRenderingContext2D, pal: ForestPalette, layout: PageLayout, now: number, dpr: number) {
  const u = layout.unit;
  const rand = scatter(pal.night ? 3201 : 3202);
  const count = pal.night ? 26 : 34;
  for (let i = 0; i < count; i++) {
    const home = { x: rand() * layout.width, y: rand() * layout.height };
    const t = now * (0.12 + rand() * 0.1) + i * 3.7;
    const at = { x: home.x + noise1(t, 40 + i) * 70 * u, y: home.y + noise1(t * 1.1, 70 + i) * 50 * u };
    if (pal.night) {
      const blink = Math.max(0, Math.sin(now * (0.9 + rand()) + i * 2.3));
      drawFirefly(ctx, at, 26 * u, pal.firefly, pal.fireflyCore, 0.25 + 0.75 * blink * blink, dpr);
    } else {
      drawFirefly(ctx, at, 9 * u, pal.shaft, "#ffffff", 0.35 + 0.35 * Math.sin(now * 0.7 + i), dpr);
    }
  }
}

/** Mushrooms breathing light; `boost` adds light to a cap (the find's wave passing). */
export function drawMushroomLight(ctx: CanvasRenderingContext2D, pal: ForestPalette, mushrooms: Mushroom[], now: number, reduced: boolean, boost: (at: Pt) => number, dpr: number) {
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  mushrooms.forEach((m) => {
    const breathe = reduced ? 0.7 : 0.55 + 0.45 * Math.sin(now * 1.25 + m.phase);
    const extra = boost(m.at);
    const strength = pal.night ? 0.32 * breathe + 0.9 * extra : 0.75 * extra;
    if (strength <= 0.01) return;
    dot(ctx, m.at.x, m.at.y, m.r * (pal.night ? 3.4 : 2.6) * (1 + extra * 0.6), pal.capGlow[m.colour], Math.min(1, strength), dpr);
  });
  ctx.restore();
}

/** The moss glows where the player has searched: a pool of light on each square tried, freshest brightest. */
export function drawSearchedMoss(ctx: CanvasRenderingContext2D, pal: ForestPalette, layout: PageLayout, cells: { at: Cell; time: number }[], now: number, reduced: boolean, dpr: number) {
  const cell = layout.mapSide / layout.size;
  const u = layout.unit;
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  cells.forEach(({ at, time }, k) => {
    const age = Math.max(0, now - time);
    const bloom = reduced ? 1 : Math.min(1, age / 0.6);
    const c = { x: layout.mapX + (at.x + 0.5) * cell, y: layout.mapY + (layout.size - at.y - 0.5) * cell };
    const breathe = reduced ? 1 : 0.85 + 0.15 * Math.sin(now * 0.9 + k);
    dot(ctx, c.x, c.y, cell * 0.95, pal.mossGlow, (pal.night ? 0.32 : 0.35) * bloom * breathe, dpr);
    // Specks in the moss itself.
    const rand = scatter(3300 + at.x * 31 + at.y * 7);
    for (let i = 0; i < 9; i++) {
      const p = { x: c.x + (rand() - 0.5) * cell * 0.9, y: c.y + (rand() - 0.5) * cell * 0.9 };
      const twinkle = reduced ? 0.8 : 0.5 + 0.5 * Math.sin(now * 2 + i * 1.3 + k);
      dot(ctx, p.x, p.y, (3 + rand() * 4) * u, pal.night ? pal.mossGlow : "#ffffff", 0.7 * bloom * twinkle, dpr);
    }
  });
  ctx.restore();
}

/** Slow mist, painted once as a soft texture and slid across the floor. */
export function mistTexture(layout: PageLayout, pal: ForestPalette): HTMLCanvasElement {
  const cols = Math.ceil(layout.width / 8);
  const rows = Math.ceil(layout.height / 8);
  const canvas = document.createElement("canvas");
  canvas.width = cols * 2;
  canvas.height = rows;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(cols * 2, rows);
  const n = parseInt(pal.mist.slice(1), 16);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols * 2; x++) {
      // Wraps sideways so it can slide forever.
      const a = (x / (cols * 2)) * Math.PI * 2;
      const v = fbm2(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + y / 24, 3401, 4);
      const i = (y * cols * 2 + x) * 4;
      image.data[i] = (n >> 16) & 255;
      image.data[i + 1] = (n >> 8) & 255;
      image.data[i + 2] = n & 255;
      image.data[i + 3] = Math.max(0, Math.min(255, (v + 0.1) * 330));
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

export function drawMist(ctx: CanvasRenderingContext2D, mist: HTMLCanvasElement, layout: PageLayout, pal: ForestPalette, now: number) {
  const w = layout.width * 2;
  const shift = ((now * 9 * layout.unit) % layout.width) - layout.width;
  ctx.save();
  ctx.globalAlpha = pal.night ? 0.14 : 0.16;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(mist, shift, 0, w, layout.height);
  ctx.globalAlpha = pal.night ? 0.08 : 0.1;
  ctx.drawImage(mist, -shift * 0.6 - layout.width * 0.7, layout.height * 0.1, w, layout.height);
  ctx.restore();
}
