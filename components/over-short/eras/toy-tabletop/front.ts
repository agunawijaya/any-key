import { createRng } from "@/lib/kit/rng";
import { css, mix, shade, type Rgb } from "../../scene/color";
import type { FrontCamera, FrontProp } from "../../scene/front";
import { hash2, smoothstep } from "../../scene/noise";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance, Lighting } from "../../scene/side";
import { castShadow, drawPiece } from "./blocks";
import { BLOCK_PAINTS, ERA_ID, PAINT, paletteFor, ROOM_DARK, toyLight, type ToyLight } from "./palette";

/*
 * The table from where the lookout stands: the play mat running away in
 * big printed squares, a road looping across it, a felt pond, and past its
 * far border the bare boards and the foot of the wall. Everything is
 * placed in metres (across, away) so a marshmallow lands exactly where it
 * came down. By day the window's light lies on the mat in slabs; in the
 * evening the lamp's pool is where the target stands and the rest goes
 * off into the dark.
 */

/** Where the mat ends and the boards begin. */
const MAT_ENDS = 5200;
/**
 * The mat's printed squares, in metres. The lookout's tube shows about a
 * hundred and fifty metres across at the target and looks along the mat
 * from low down, so the print is drawn much longer than it is wide: seen
 * that flat, it comes out as squares again.
 */
const SQUARE = 52;
const SQUARE_LONG = 380;

/** The printed road winds along the mat to one side of the line of fire. */
const roadAcross = (away: number) => -74 + Math.sin(away / 700) * 16;

/** The felt pond lies to the right of the line of fire, wherever the lookout is watching from: one every so often. */
function pondDistance(across: number, away: number) {
  const along = away - Math.round(away / 1500) * 1500;
  return Math.hypot(across - 84, along / 7);
}

/** How much of the afternoon sun reaches the mat here, 0 in a glazing bar's shadow to 1 in a slab of light. */
function sunlight(across: number, away: number) {
  const along = (across * 0.9 + away * 0.09 + 900) / 300;
  const f = along - Math.floor(along);
  const slab = smoothstep(0.04, 0.12, f) * smoothstep(0.66, 0.58, f);
  const bar = smoothstep(0.31, 0.335, f) * smoothstep(0.385, 0.36, f);
  return slab * (1 - bar * 0.8);
}

/** How much of the lamp's pool reaches the mat here: a long pool down the line of fire, dark to either side and far off. */
function lamplight(across: number, away: number) {
  const a = (across - 8) / (70 + away * 0.07);
  return Math.exp(-a * a) * smoothstep(3400, 900, away);
}

export function frontGround(across: number, away: number, appearance: Appearance, lighting: Lighting): Rgb {
  const pal = paletteFor(appearance, lighting);
  let c: Rgb;
  if (away > MAT_ENDS) {
    // The boards beyond the mat, their joints running away from us.
    const board = Math.floor((across + 4000) / 260);
    c = shade(pal.wood, 0.92 + hash2(board, 3, 5) * 0.14);
    if (Math.abs(((across + 4000) % 260) - 130) > 126) c = shade(c, 0.8);
  } else {
    const sx = Math.floor((across + 5600) / SQUARE);
    const sy = Math.floor(away / SQUARE_LONG);
    const fx = (across + 5600) / SQUARE - sx;
    const fy = away / SQUARE_LONG - sy;
    const odd = (sx + sy) % 2 === 0;
    const plain = mix(pal.rug, pal.rugLight, 0.25);
    c = odd ? pal.rug : mix(pal.rug, pal.rugLight, 0.5);
    // A diamond printed in every other square, a small one inside it.
    const diamond = Math.abs(fx - 0.5) + Math.abs(fy - 0.5);
    if (odd && diamond < 0.24) c = diamond < 0.08 ? pal.rugCoral : diamond < 0.18 ? pal.rugCream : pal.rugCoral;
    // The felt pond, with a cream edge.
    const pond = pondDistance(across, away);
    if (pond < 30) c = pond < 27 ? mix([112, 176, 222], pal.rug, 0.1) : pal.rugCream;
    // The road: grey, with a cream edge and a dashed line down its middle.
    const road = Math.abs(across - roadAcross(away));
    if (road < 9) c = road > 7.6 ? pal.rugCream : road < 0.6 && away % 110 < 60 ? pal.rugCream : pal.road;
    // Far off the print is too fine to see: it runs together into the felt's own green.
    c = mix(c, plain, smoothstep(1500, 4200, away));
    // The border along the far edge.
    if (away > MAT_ENDS - 150) c = away > MAT_ENDS - 60 ? pal.rugCream : pal.rugCoral;
    // The nap of the felt.
    c = shade(c, 0.965 + hash2(Math.floor(across * 1.6), Math.floor(away * 0.8), 9) * 0.07);
  }
  if (appearance === "day") c = shade(mix(c, [255, 240, 196], sunlight(across, away) * 0.14), 0.84 + sunlight(across, away) * 0.26);
  else if (lighting === "ambient") c = mix(mix(c, ROOM_DARK, 0.9), c, 0.08 + 0.92 * lamplight(across, away));
  const far = 1 - Math.exp(-away / 7000);
  return mix(c, appearance === "day" ? pal.haze : ROOM_DARK, far * (appearance === "day" ? 0.45 : 0.6));
}

/** The foot of the far wall above the table's edge: panelling, a window's light, books left standing. */
export function frontSky(ctx: Ctx, width: number, height: number, horizonY: number, appearance: Appearance) {
  const pal = paletteFor(appearance);
  const night = appearance === "night";
  const wall = ctx.createLinearGradient(0, 0, 0, horizonY);
  wall.addColorStop(0, css(pal.wallTop));
  wall.addColorStop(1, css(pal.wallLow));
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, height);
  const stripe = horizonY * 0.5;
  ctx.fillStyle = css(pal.wallStripe, 0.7);
  for (let x = stripe / 2; x < width; x += stripe * 2) ctx.fillRect(x, 0, stripe, horizonY);
  ctx.fillStyle = css(pal.trim);
  ctx.fillRect(0, horizonY * 0.62, width, horizonY * 0.4);
  ctx.fillStyle = css(shade(pal.trim, 0.8));
  ctx.fillRect(0, horizonY * 0.62, width, horizonY * 0.05);
  // The window, cut off by the top of the view, and its light on the wall.
  const g = ctx.createLinearGradient(0, 0, 0, horizonY * 0.5);
  g.addColorStop(0, css(pal.windowHigh));
  g.addColorStop(1, css(pal.windowLow));
  ctx.fillStyle = g;
  ctx.fillRect(width * 0.16, 0, width * 0.2, horizonY * 0.46);
  ctx.strokeStyle = css(pal.trim);
  ctx.lineWidth = horizonY * 0.05;
  ctx.strokeRect(width * 0.16, -horizonY * 0.1, width * 0.2, horizonY * 0.56);
  ctx.strokeRect(width * 0.26, -horizonY * 0.1, 0.01, horizonY * 0.56);
  if (night) dab(ctx, width * 0.5, horizonY, width * 0.4, pal.lamp, 0.22, 0.2);
  else dab(ctx, width * 0.3, horizonY * 0.4, width * 0.3, [255, 246, 210], 0.4, 0.3);
  // Books and toys standing against the wall at the back of the table.
  const r = createRng(`${ERA_ID}/front-wall`).float;
  const light = toyLight(appearance, "ambient", night ? 0.5 : 0.92);
  const unit = horizonY * 0.07;
  for (let x = width * 0.02; x < width; x += unit * (6 + r() * 16)) {
    const count = 1 + Math.floor(r() * 4);
    for (let k = 0; k < count; k++) drawPiece(ctx, { shape: "block", w: 1 + r(), h: 3 + r() * 3.4, color: BLOCK_PAINTS[Math.floor(r() * BLOCK_PAINTS.length)], mark: "stripes", trim: PAINT.cream }, x + k * unit * 1.7, horizonY + 1, unit, light);
  }
  ctx.fillStyle = css(night ? ROOM_DARK : pal.haze, night ? 0.45 : 0.3);
  ctx.fillRect(0, 0, width, horizonY + 2);
}

/** Wooden trees, towers of blocks, houses and dominoes about the mat, for this camera's view. */
export function frontProps(camera: FrontCamera, aspect: number): FrontProp[] {
  const props: FrontProp[] = [];
  const halfWidth = aspect / 2 / camera.focal;
  const nearest = (camera.height / (1 - camera.horizon)) * camera.focal * 0.95;
  for (let j = Math.floor(nearest / 26); j < 2600 / 26; j++) {
    for (let i = -60; i <= 60; i++) {
      const away = (j + hash2(i, j, 81)) * 26;
      const across = (i + hash2(i, j, 82)) * 24;
      if (Math.abs(across) > away * halfWidth + 20) continue;
      // The line of sight to the target stays open, the road and the pond stay clear.
      if (Math.abs(across) < 46 || away < 150) continue;
      if (Math.abs(across - roadAcross(away)) < 14 || pondDistance(across, away) < 36) continue;
      const pick = hash2(i, j, 83);
      if (pick > 0.14) continue;
      const seed = i * 1000 + j;
      props.push({ across, away, draw: (ctx, x, y, scale, appearance, lighting) => toy(ctx, x, y, scale * 2.1, pick / 0.14, seed, lightAt(across, away, appearance, lighting)) });
    }
  }
  return props;
}

/** A toy on the mat is lit as the mat under it is: in the lamp's pool or out in the dark. */
function lightAt(across: number, away: number, appearance: Appearance, lighting: Lighting): ToyLight {
  if (appearance === "day") return toyLight(appearance, lighting, 0.9 + sunlight(across, away) * 0.14);
  if (lighting === "flare") return toyLight(appearance, lighting);
  return toyLight(appearance, lighting, 0.16 + 1.05 * lamplight(across, away));
}

function toy(ctx: Ctx, x: number, y: number, unit: number, pick: number, seed: number, light: ToyLight) {
  const r = createRng(`${ERA_ID}/front-toy/${seed}`).float;
  if (pick < 0.55) {
    castShadow(ctx, x, y, unit * 2, light);
    drawPiece(ctx, { shape: "tree", w: 2.4 + r(), h: 4 + r() * 2.4, color: mix(PAINT.green, r() < 0.3 ? PAINT.yellow : [44, 130, 84], 0.3 + r() * 0.3) }, x, y, unit, light);
  } else if (pick < 0.75) {
    const count = 2 + Math.floor(r() * 3);
    castShadow(ctx, x, y, unit * 2.2, light, 1 + count * 0.3);
    for (let k = 0; k < count; k++) drawPiece(ctx, { shape: "block", w: 1.8, h: 1.7, color: BLOCK_PAINTS[Math.floor(r() * BLOCK_PAINTS.length)], mark: r() < 0.3 ? "star" : undefined, trim: PAINT.cream, angle: (r() - 0.5) * 0.08 }, x, y - k * unit * 1.7, unit, light);
  } else if (pick < 0.9) {
    castShadow(ctx, x, y, unit * 3, light);
    drawPiece(ctx, { shape: "block", w: 2.8, h: 2.2, color: BLOCK_PAINTS[Math.floor(r() * BLOCK_PAINTS.length)], mark: "window", trim: PAINT.cream }, x, y, unit, light);
    drawPiece(ctx, { shape: "roof", w: 3.4, h: 1.8, color: PAINT.red }, x, y - unit * 2.2, unit, light);
  } else {
    for (let k = 0; k < 5; k++) drawPiece(ctx, { shape: "block", w: 0.5, h: 2, color: PAINT.black, mark: "dot", trim: PAINT.cream }, x + k * unit * 1.2, y, unit, light);
  }
}
