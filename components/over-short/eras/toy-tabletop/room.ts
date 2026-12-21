import { prefersReducedMotion } from "@/lib/kit/appearance";
import { createRng } from "@/lib/kit/rng";
import { css, mix, shade, type Rgb } from "../../scene/color";
import { hash1 } from "../../scene/noise";
import { applyGrain, dab, type Ctx } from "../../scene/paint";
import type { Appearance, SideFrameInfo } from "../../scene/side";
import { drawPiece } from "./blocks";
import { ERA_ID, PAINT, paletteFor, toyLight, type Palette } from "./palette";

/*
 * The room behind the table, which is this era's sky: striped wallpaper, a
 * big window with its curtains, a shelf of toys, a child's drawing in a
 * frame and a string of paper bunting. In the afternoon the sun comes in
 * through the window and lies across the wall in a warm slab; in the
 * evening the room is dark, the moon is in the window and the stars stuck
 * to the wall glow faintly.
 */

/** Where the wall meets the table's far edge, as a share of the view's height. */
const HORIZON = 0.6;

export function paintRoom(ctx: Ctx, width: number, height: number, appearance: Appearance, horizonShare = HORIZON) {
  const pal = paletteFor(appearance);
  const night = appearance === "night";
  const r = createRng(`${ERA_ID}/room/${appearance}`).float;
  const floor = height * horizonShare;

  const wall = ctx.createLinearGradient(0, 0, 0, floor);
  wall.addColorStop(0, css(pal.wallTop));
  wall.addColorStop(1, css(pal.wallLow));
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, height);
  wallpaper(ctx, width, floor, pal, night);
  wainscot(ctx, width, floor, pal);
  windowAt(ctx, width * 0.13, floor * 0.1, width * 0.25, floor * 0.6, pal, night, r);
  drawingAt(ctx, width * 0.47, floor * 0.3, floor * 0.2, pal, night);
  shelfAt(ctx, width * 0.62, floor * 0.5, width * 0.27, floor, appearance);
  bunting(ctx, width, floor, appearance);
  if (night) {
    glowStars(ctx, width, floor, r);
    // The lamp on the table lights the foot of the wall a little; the corners stay dark.
    dab(ctx, width * 0.5, floor, width * 0.6, [255, 190, 120], 0.2, 0.42);
    const corners = ctx.createRadialGradient(width / 2, floor, width * 0.2, width / 2, floor, width * 0.8);
    corners.addColorStop(0, "rgb(6 4 14 / 0)");
    corners.addColorStop(1, "rgb(6 4 14 / 0.6)");
    ctx.fillStyle = corners;
    ctx.fillRect(0, 0, width, height);
  } else sunOnWall(ctx, width, floor);
  applyGrain(ctx, 0, 0, width, height, 0.2, 3);
}

/** Broad stripes with a small sprig printed between them. */
function wallpaper(ctx: Ctx, width: number, floor: number, pal: Palette, night: boolean) {
  const stripe = floor * 0.09;
  ctx.fillStyle = css(pal.wallStripe, night ? 0.9 : 0.7);
  for (let x = stripe * 0.5; x < width; x += stripe * 2) ctx.fillRect(x, 0, stripe, floor);
  ctx.fillStyle = css(night ? shade(pal.wallStripe, 1.5) : mix(pal.wallStripe, PAINT.orange, 0.3), night ? 0.5 : 0.55);
  for (let x = stripe * 2; x < width; x += stripe * 2) {
    for (let y = stripe * 0.6; y < floor; y += stripe * 1.3) {
      ctx.beginPath();
      ctx.arc(x - stripe * 0.5, y + ((x / stripe) % 4 < 2 ? 0 : stripe * 0.65), stripe * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The panelling along the foot of the wall, with its rail. */
function wainscot(ctx: Ctx, width: number, floor: number, pal: Palette) {
  const top = floor * 0.8;
  const g = ctx.createLinearGradient(0, top, 0, floor);
  g.addColorStop(0, css(pal.trim));
  g.addColorStop(1, css(shade(pal.trim, 0.86)));
  ctx.fillStyle = g;
  ctx.fillRect(0, top, width, floor - top + 4);
  ctx.fillStyle = css(shade(pal.trim, 0.78));
  ctx.fillRect(0, top, width, floor * 0.012);
  ctx.strokeStyle = css(shade(pal.trim, 0.8), 0.7);
  ctx.lineWidth = Math.max(1, floor * 0.004);
  const panel = floor * 0.34;
  for (let x = panel * 0.2; x < width; x += panel) ctx.strokeRect(x, top + floor * 0.04, panel * 0.84, floor * 0.14);
}

/** The window: what is outside, the glazing bars, the sill, and a curtain drawn back on each side. */
function windowAt(ctx: Ctx, x: number, y: number, w: number, h: number, pal: Palette, night: boolean, r: () => number) {
  const frame = h * 0.035;
  const outside = ctx.createLinearGradient(0, y, 0, y + h);
  outside.addColorStop(0, css(pal.windowHigh));
  outside.addColorStop(1, css(pal.windowLow));
  ctx.fillStyle = outside;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (night) {
    for (let k = 0; k < 40; k++) {
      ctx.fillStyle = `rgb(230 236 255 / ${0.3 + r() * 0.6})`;
      ctx.fillRect(x + r() * w, y + r() * h * 0.7, 1.4, 1.4);
    }
    dab(ctx, x + w * 0.7, y + h * 0.28, h * 0.5, [150, 176, 230], 0.4);
    ctx.fillStyle = "rgb(240 240 226)";
    ctx.beginPath();
    ctx.arc(x + w * 0.7, y + h * 0.28, h * 0.085, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let k = 0; k < 4; k++) dab(ctx, x + w * (0.2 + k * 0.22), y + h * (0.24 + (k % 2) * 0.12), h * 0.16, [255, 255, 255], 0.85, 0.5);
    dab(ctx, x + w * 0.85, y + h * 0.1, h * 0.6, [255, 246, 200], 0.6);
  }
  // The garden: a hedge and a tree's crown below the sky.
  const leaf: Rgb = night ? [22, 34, 52] : [112, 168, 104];
  for (let k = 0; k < 9; k++) dab(ctx, x + (k / 8) * w, y + h * (0.94 - (k % 3) * 0.05), h * 0.2, leaf, 0.95, 0.7);
  dab(ctx, x + w * 0.22, y + h * 0.66, h * 0.3, leaf, 0.95);
  ctx.restore();
  ctx.strokeStyle = css(pal.trim);
  ctx.lineWidth = frame;
  ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = frame * 0.6;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h * 0.45);
  ctx.lineTo(x + w, y + h * 0.45);
  ctx.stroke();
  ctx.fillStyle = css(shade(pal.trim, 0.92));
  ctx.fillRect(x - frame * 2, y + h, w + frame * 4, frame * 1.4);
  for (const side of [-1, 1]) curtain(ctx, side < 0 ? x - w * 0.09 : x + w * 0.83, y - frame * 2, w * 0.26, h * 1.12, pal, side);
  ctx.fillStyle = css(shade(pal.curtain, 0.7));
  ctx.fillRect(x - w * 0.12, y - frame * 3, w * 1.24, frame * 1.2);
}

/** A curtain gathered to one side: folds as light and dark bands, narrowing to its tie-back. */
function curtain(ctx: Ctx, x: number, y: number, w: number, h: number, pal: Palette, side: number) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.quadraticCurveTo(x + w * (side < 0 ? 0.9 : 0.5), y + h * 0.5, x + w * (side < 0 ? 0.42 : 0.9), y + h * 0.66);
  ctx.quadraticCurveTo(x + w * (side < 0 ? 0.7 : 1), y + h * 0.85, x + w * (side < 0 ? 0.74 : 1), y + h);
  ctx.lineTo(x + w * (side < 0 ? 0 : 0.26), y + h);
  ctx.quadraticCurveTo(x + w * (side < 0 ? 0 : 0.3), y + h * 0.85, x + w * (side < 0 ? 0.1 : 0.58), y + h * 0.66);
  ctx.quadraticCurveTo(x + w * (side < 0 ? 0.1 : 0.5), y + h * 0.5, x, y);
  ctx.closePath();
  ctx.fillStyle = css(pal.curtain);
  ctx.fill();
  ctx.clip();
  for (let k = 0; k < 6; k++) {
    ctx.fillStyle = css(shade(pal.curtain, k % 2 ? 1.18 : 0.8), 0.5);
    ctx.fillRect(x + (k / 6) * w, y, w / 14, h);
  }
  ctx.restore();
}

/** A child's drawing in a frame: a house, a sun, a scribble of grass. */
function drawingAt(ctx: Ctx, x: number, y: number, size: number, pal: Palette, night: boolean) {
  const k = night ? 0.3 : 1;
  ctx.fillStyle = css(shade(PAINT.plain, k));
  ctx.fillRect(x - size * 0.08, y - size * 0.08, size * 1.36, size * 1.16);
  ctx.fillStyle = css(shade([252, 250, 240], k));
  ctx.fillRect(x, y, size * 1.2, size);
  ctx.lineWidth = size * 0.03;
  ctx.lineCap = "round";
  ctx.strokeStyle = css(shade(PAINT.red, k));
  ctx.strokeRect(x + size * 0.3, y + size * 0.5, size * 0.4, size * 0.34);
  ctx.beginPath();
  ctx.moveTo(x + size * 0.24, y + size * 0.5);
  ctx.lineTo(x + size * 0.5, y + size * 0.26);
  ctx.lineTo(x + size * 0.76, y + size * 0.5);
  ctx.stroke();
  ctx.strokeStyle = css(shade(PAINT.yellow, k));
  ctx.beginPath();
  ctx.arc(x + size * 0.96, y + size * 0.22, size * 0.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = css(shade(PAINT.green, k));
  ctx.beginPath();
  for (let i = 0; i < 9; i++) ctx.lineTo(x + size * (0.08 + i * 0.13), y + size * (i % 2 ? 0.84 : 0.92));
  ctx.stroke();
  ctx.fillStyle = css(pal.shadow, 0.12);
  ctx.fillRect(x - size * 0.08, y + size * 1.08, size * 1.36, size * 0.04);
}

/** A shelf on its brackets with a row of books, a ball, a rocket and a wooden tree. */
function shelfAt(ctx: Ctx, x: number, y: number, w: number, floor: number, appearance: Appearance) {
  const pal = paletteFor(appearance);
  const light = toyLight(appearance, "ambient", appearance === "night" ? 0.42 : 1);
  const unit = floor * 0.022;
  const r = createRng(`${ERA_ID}/shelf`).float;
  ctx.fillStyle = css(pal.shadow, appearance === "night" ? 0.3 : 0.14);
  ctx.fillRect(x + unit, y + unit * 0.8, w, unit * 1.2);
  let bx = x + unit * 1.5;
  const spines = [PAINT.blue, PAINT.red, PAINT.green, PAINT.yellow, PAINT.purple, PAINT.orange, PAINT.cream];
  for (let k = 0; k < 9; k++) {
    const bw = unit * (0.9 + r() * 0.8);
    const bh = unit * (4.4 + r() * 2.4);
    drawPiece(ctx, { shape: "block", w: bw / unit, h: bh / unit, color: spines[k % spines.length], mark: k % 3 === 0 ? "stripes" : undefined, trim: PAINT.cream, angle: k === 8 ? 0.2 : 0 }, bx + bw / 2 + (k === 8 ? unit * 0.6 : 0), y, unit, light);
    bx += bw;
  }
  drawPiece(ctx, { shape: "wheel", w: 4.4, h: 4.4, color: PAINT.red, trim: PAINT.yellow }, x + w * 0.56, y, unit, light);
  drawPiece(ctx, { shape: "tree", w: 3.2, h: 6.2, color: PAINT.green }, x + w * 0.7, y, unit, light);
  drawPiece(ctx, { shape: "block", w: 2, h: 5, color: PAINT.cream, mark: "dot", trim: PAINT.red }, x + w * 0.84, y, unit, light);
  drawPiece(ctx, { shape: "roof", w: 2, h: 2.4, color: PAINT.red }, x + w * 0.84, y - unit * 5, unit, light);
  const board = appearance === "night" ? shade(pal.woodDark, 0.4) : pal.wood;
  ctx.fillStyle = css(board);
  ctx.fillRect(x, y, w, unit * 0.8);
  ctx.fillStyle = css(shade(board, 0.7));
  for (const bracket of [0.12, 0.88]) {
    ctx.beginPath();
    ctx.moveTo(x + w * bracket - unit * 0.3, y + unit * 0.8);
    ctx.lineTo(x + w * bracket + unit * 0.3, y + unit * 0.8);
    ctx.lineTo(x + w * bracket, y + unit * 3);
    ctx.closePath();
    ctx.fill();
  }
}

/** Paper flags on a string looped across the top of the wall. */
function bunting(ctx: Ctx, width: number, floor: number, appearance: Appearance) {
  const k = appearance === "night" ? 0.32 : 1;
  const colors = [PAINT.red, PAINT.yellow, PAINT.blue, PAINT.green, PAINT.orange, PAINT.pink];
  const sag = (x: number) => floor * (0.035 + 0.05 * Math.abs(Math.sin((x / width) * Math.PI * 3)));
  ctx.strokeStyle = css(shade([150, 130, 110], k), 0.8);
  ctx.lineWidth = Math.max(1, floor * 0.003);
  ctx.beginPath();
  for (let x = 0; x <= width; x += 8) ctx.lineTo(x, sag(x));
  ctx.stroke();
  const flag = floor * 0.05;
  for (let x = flag * 0.6, n = 0; x < width; x += flag * 1.25, n++) {
    ctx.fillStyle = css(shade(colors[n % colors.length], k));
    ctx.beginPath();
    ctx.moveTo(x - flag * 0.42, sag(x - flag * 0.42));
    ctx.lineTo(x + flag * 0.42, sag(x + flag * 0.42));
    ctx.lineTo(x, sag(x) + flag * 0.95);
    ctx.closePath();
    ctx.fill();
  }
}

/** The afternoon sun through the window: a slab of light slanting across the wall, crossed by the glazing bars. */
function sunOnWall(ctx: Ctx, width: number, floor: number) {
  ctx.save();
  ctx.globalCompositeOperation = "soft-light";
  for (const [x0, x1] of [
    [0.42, 0.53],
    [0.55, 0.66],
  ] as const) {
    const g = ctx.createLinearGradient(0, floor * 0.3, 0, floor);
    g.addColorStop(0, "rgb(255 244 200 / 0)");
    g.addColorStop(0.3, "rgb(255 244 200 / 0.75)");
    g.addColorStop(1, "rgb(255 236 180 / 0.9)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(width * x0, floor * 0.3);
    ctx.lineTo(width * x1, floor * 0.3);
    ctx.lineTo(width * (x1 + 0.16), floor);
    ctx.lineTo(width * (x0 + 0.16), floor);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  dab(ctx, width * 0.3, floor * 0.4, width * 0.3, [255, 246, 210], 0.22, 0.8);
}

/** Glow-in-the-dark stars stuck to the wall, pale green. */
function glowStars(ctx: Ctx, width: number, floor: number, r: () => number) {
  for (let k = 0; k < 26; k++) {
    const x = width * (0.42 + r() * 0.56);
    const y = floor * (0.06 + r() * 0.36);
    const size = floor * (0.008 + r() * 0.012);
    dab(ctx, x, y, size * 3, [170, 240, 190], 0.22);
    star(ctx, x, y, size, r() * Math.PI, "rgb(196 246 206 / 0.85)");
  }
}

export function star(ctx: Ctx, x: number, y: number, size: number, turn: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = turn + (k * Math.PI) / 5;
    const radius = size * (k % 2 ? 0.45 : 1);
    ctx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
  }
  ctx.closePath();
  ctx.fill();
}

/** Per frame: dust drifting in the sunbeam by day; by night the stuck-on stars breathing a little. */
export function roomOverlay(ctx: Ctx, view: SideFrameInfo) {
  const { width, height } = view;
  // With less motion asked for, the dust hangs still and the stars hold their glow.
  const time = prefersReducedMotion() ? 0 : view.time;
  const floor = height * HORIZON;
  if (view.appearance === "night") {
    for (let k = 0; k < 5; k++) dab(ctx, width * (0.46 + hash1(k, 31) * 0.5), floor * (0.08 + hash1(k, 32) * 0.3), floor * 0.03, [170, 240, 190], 0.1 + 0.08 * Math.sin(time * 0.8 + k * 2));
    return;
  }
  for (let k = 0; k < 46; k++) {
    const drift = time * (0.004 + hash1(k, 21) * 0.006);
    const x = width * (0.4 + ((hash1(k, 22) + drift) % 1) * 0.4);
    const y = floor * (0.32 + ((hash1(k, 23) + drift * 0.6 + Math.sin(time * 0.3 + k) * 0.01 + 1) % 1) * 0.62);
    const twinkle = 0.35 + 0.35 * Math.sin(time * (0.7 + hash1(k, 24)) + k);
    dab(ctx, x, y, height * (0.0016 + hash1(k, 25) * 0.002), [255, 250, 226], twinkle);
  }
}
