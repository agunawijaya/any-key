import { css, mix, shade, type Rgb } from "../../scene/color";
import { cellRandom, cellsFor, fillGround, groundAt, H, insideGround, metreAt, rimGround, tileRandom, veil } from "../../scene/landscape";
import { fbm1 } from "../../scene/noise";
import { applyGrain, dab, type Ctx } from "../../scene/paint";
import type { SideLayer, TileRequest } from "../../scene/side";
import { castShadow, drawPiece } from "./blocks";
import { BLOCK_PAINTS, ERA_ID, lit, PAINT, paletteFor, ROOM_DARK, toyLight, type Palette, type ToyLight } from "./palette";

/*
 * The table side-on, in five layers from the wall to the viewer's chin:
 *
 *   far      the back of the table: picture books standing up, a globe, a jar of crayons, a drum
 *   country  bare wood with stacks of books for hills, toy houses and wooden trees
 *   field    the play mat the shots land on: its border, its printed roads, dominoes and trees
 *   near     the mat's near border and fringe, crayons and marbles on the wood
 *   front    the table's edge, with toys close to the eye and out of focus
 *
 * By day the window's light lies across the mat in long slabs and every
 * toy throws a long soft shadow. In the evening desk lamps stand along the
 * back of the mat and each pools warm light under itself; between them the
 * table falls away into the dark of the room.
 */

const flare = (tile: TileRequest) => tile.lighting === "flare";
const night = (tile: TileRequest) => tile.appearance === "night";
/** Night with only the lamps on. */
const lamplit = (tile: TileRequest) => night(tile) && !flare(tile);

const lightOf = (tile: TileRequest, k = 1): ToyLight => toyLight(tile.appearance, tile.lighting, k);

/** A flat table: the faintest wander, so the edge is not ruled. */
const level = (seed: number) => (u: number) => fbm1(u / 700, seed, 2) * 0.0015;

/* ---------- The desk lamps ---------- */

const LAMP_EVERY = 2300;
const LAMP_REACH = 760;
/** The middle of each lamp's pool on the mat; the first is where the cannon stands. */
const lampMetre = (cell: number) => cell * LAMP_EVERY + 120;

/**
 * How much lamplight falls at layer metre u, 0 to 1. A layer that slides
 * slower than the mat is further from the eye, so the same pool lies at
 * `parallax` times the mat's metres there and is a little narrower: with
 * the camera on a lamp, its light lines up on every layer.
 */
function lampLight(u: number, parallax = 1) {
  const every = LAMP_EVERY * parallax;
  const first = 120 * parallax;
  const cell = Math.round((u - first) / every);
  const d = (u - (cell * every + first)) / (LAMP_REACH * Math.pow(parallax, 0.6));
  return Math.exp(-d * d);
}

/**
 * The lamp's pool and the dark of the room beyond it, laid over a layer in
 * narrow strips so it follows the light smoothly: `dark` is how black the
 * room gets where no lamp reaches.
 */
function lamplight(tile: TileRequest, parallax: number, dark: number, pal: Palette) {
  if (!lamplit(tile)) return;
  const { ctx } = tile;
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  for (let x = 0; x < tile.width; x += 6) {
    const light = lampLight(metreAt(tile, x + 3), parallax);
    ctx.fillStyle = css(ROOM_DARK, dark * (1 - light));
    ctx.fillRect(x, 0, 6.5, tile.height);
    ctx.fillStyle = css(pal.lamp, 0.16 * light);
    ctx.fillRect(x, 0, 6.5, tile.height);
  }
  ctx.restore();
}

/** A desk lamp standing at (x, y), `h` pixels tall: a weighted base, a jointed arm, a shade tipped over the mat. */
function deskLamp(ctx: Ctx, x: number, y: number, h: number, on: boolean, pal: Palette, light: ToyLight) {
  const metal = shade(mix(PAINT.red, light.tint, light.tinted), light.k);
  const elbow = { x: x - h * 0.22, y: y - h * 0.55 };
  const head = { x: x + h * 0.2, y: y - h * 0.86 };
  if (on) {
    // The cone of light under the shade and its pool on the mat.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const cone = ctx.createLinearGradient(0, head.y, 0, y + h * 0.3);
    cone.addColorStop(0, css(pal.lamp, 0.5));
    cone.addColorStop(1, css(pal.lamp, 0));
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(head.x - h * 0.08, head.y + h * 0.1);
    ctx.lineTo(head.x + h * 0.2, head.y + h * 0.04);
    ctx.lineTo(head.x + h * 2.6, y + h * 0.3);
    ctx.lineTo(head.x - h * 0.7, y + h * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = css(shade(metal, 0.7));
  ctx.lineWidth = Math.max(1.4, h * 0.035);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.06);
  ctx.lineTo(elbow.x, elbow.y);
  ctx.lineTo(head.x, head.y);
  ctx.stroke();
  ctx.fillStyle = css(metal);
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.03, h * 0.16, h * 0.045, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(elbow.x, elbow.y, h * 0.03, 0, Math.PI * 2);
  ctx.fill();
  // The shade: a cone, open end down and a little towards the mat.
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(-0.3);
  ctx.beginPath();
  ctx.moveTo(-h * 0.05, -h * 0.07);
  ctx.lineTo(h * 0.07, -h * 0.07);
  ctx.lineTo(h * 0.17, h * 0.1);
  ctx.lineTo(-h * 0.15, h * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = on ? css(pal.lamp) : css(shade(metal, 0.5));
  ctx.beginPath();
  ctx.ellipse(h * 0.01, h * 0.1, h * 0.16, h * 0.03, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (on) {
    dab(ctx, head.x + h * 0.03, head.y + h * 0.1, h * 0.55, pal.lamp, 0.8);
    dab(ctx, head.x + h * 0.03, head.y + h * 0.1, h * 0.14, [255, 250, 232], 0.95);
  }
}

/* ---------- Things that stand on the table ---------- */

/** A stack of books lying flat, widest at the bottom, each with its pages showing: a hill on this table. */
function bookStack(ctx: Ctx, x: number, y: number, unit: number, count: number, r: () => number, light: ToyLight) {
  const covers = [PAINT.blue, PAINT.red, PAINT.green, PAINT.purple, PAINT.orange, [62, 132, 138] as Rgb];
  let top = y;
  let width = unit * (7 + r() * 3);
  castShadow(ctx, x, y, width, light, 0.5);
  for (let k = 0; k < count; k++) {
    const thick = unit * (0.9 + r() * 0.7);
    const shift = (r() - 0.5) * unit * 1.2;
    const cover = mix(covers[Math.floor(r() * covers.length)], light.tint, light.tinted);
    ctx.fillStyle = css(shade(cover, light.k));
    ctx.beginPath();
    ctx.roundRect(x - width / 2 + shift, top - thick, width, thick, unit * 0.12);
    ctx.fill();
    ctx.fillStyle = css(shade(mix(PAINT.cream, light.tint, light.tinted), light.k * 0.96));
    ctx.fillRect(x - width / 2 + shift + unit * 0.3, top - thick * 0.8, width - unit * 0.42, thick * 0.6);
    ctx.fillStyle = css(shade(cover, light.k * 1.2));
    ctx.fillRect(x - width / 2 + shift + unit * 0.1, top - thick, width - unit * 0.2, Math.max(1, thick * 0.12));
    top -= thick;
    width *= 0.78 + r() * 0.16;
  }
  return top;
}

/** A toy house: a block with a window and a door, a roof block on top. */
function toyHouse(ctx: Ctx, x: number, y: number, unit: number, r: () => number, light: ToyLight) {
  const wall = BLOCK_PAINTS[Math.floor(r() * BLOCK_PAINTS.length)];
  const w = 2.2 + r() * 0.8;
  castShadow(ctx, x, y, w * unit, light);
  drawPiece(ctx, { shape: "block", w, h: 2, color: wall, mark: "window", trim: PAINT.cream }, x, y, unit, light);
  drawPiece(ctx, { shape: "roof", w: w + 0.5, h: 1.5, color: r() < 0.5 ? PAINT.red : PAINT.blue }, x, y - unit * 2, unit, light);
}

function woodenTree(ctx: Ctx, x: number, y: number, unit: number, r: () => number, light: ToyLight) {
  const h = 3.4 + r() * 2;
  castShadow(ctx, x, y, unit * 1.6, light);
  drawPiece(ctx, { shape: "tree", w: 2.2 + r() * 0.6, h, color: mix(PAINT.green, r() < 0.3 ? PAINT.yellow : [44, 130, 84], 0.3 + r() * 0.3) }, x, y, unit, light);
}

/** A little tower of blocks, sometimes with a roof. */
function blockTower(ctx: Ctx, x: number, y: number, unit: number, r: () => number, light: ToyLight) {
  const count = 2 + Math.floor(r() * 3);
  castShadow(ctx, x, y, unit * 2, light, 1 + count * 0.3);
  for (let k = 0; k < count; k++) drawPiece(ctx, { shape: "block", w: 1.7, h: 1.6, color: BLOCK_PAINTS[Math.floor(r() * BLOCK_PAINTS.length)], mark: r() < 0.3 ? "star" : undefined, trim: PAINT.cream, angle: (r() - 0.5) * 0.08 }, x + (r() - 0.5) * unit * 0.3, y - k * unit * 1.6, unit, light);
  if (r() < 0.5) drawPiece(ctx, { shape: "roof", w: 2, h: 1.4, color: PAINT.red }, x, y - count * unit * 1.6, unit, light);
}

/** A run of dominoes standing on end, one or two already down. */
function dominoRun(ctx: Ctx, x: number, ground: (x: number) => number, unit: number, count: number, r: () => number, light: ToyLight) {
  for (let k = 0; k < count; k++) {
    const dx = x + k * unit * 1.1;
    const fallen = k >= count - 1 && r() < 0.6;
    drawPiece(ctx, { shape: "block", w: 0.5, h: 2, color: PAINT.black, mark: "dot", trim: PAINT.cream, angle: fallen ? 1.2 : 0 }, dx + (fallen ? unit * 0.5 : 0), ground(dx) + (fallen ? unit * 0.2 : 0), unit, light);
  }
}

/** A picture book standing with its cover to us, or a jar of crayons, a globe, a drum, a teddy: what lines the back of the table. */
function backOfTable(ctx: Ctx, x: number, y: number, unit: number, r: () => number, light: ToyLight) {
  const pick = r();
  if (pick < 0.4) {
    const count = 2 + Math.floor(r() * 4);
    let bx = x;
    for (let k = 0; k < count; k++) {
      const w = 1 + r() * 0.9;
      const h = 6 + r() * 4;
      const lean = k === count - 1 ? 0.16 + r() * 0.1 : 0;
      drawPiece(ctx, { shape: "block", w, h, color: BLOCK_PAINTS[Math.floor(r() * BLOCK_PAINTS.length)], mark: r() < 0.5 ? "stripes" : "dot", trim: PAINT.cream, angle: lean }, bx + (lean ? unit * 0.8 : 0), y, unit, light);
      bx += w * unit;
    }
  } else if (pick < 0.58) {
    // A jar of crayons.
    for (let k = 0; k < 6; k++) drawPiece(ctx, { shape: "block", w: 0.5, h: 5 + r() * 1.6, color: BLOCK_PAINTS[k % BLOCK_PAINTS.length], angle: (k - 2.5) * 0.07 }, x + (k - 2.5) * unit * 0.55, y - unit * 0.4, unit, light);
    ctx.fillStyle = css(shade(mix([206, 226, 236], light.tint, light.tinted), light.k), 0.7);
    ctx.beginPath();
    ctx.roundRect(x - unit * 2, y - unit * 4, unit * 4, unit * 4, unit * 0.5);
    ctx.fill();
  } else if (pick < 0.74) {
    // A globe on its stand.
    drawPiece(ctx, { shape: "block", w: 2.6, h: 0.6, color: PAINT.plain }, x, y, unit, light);
    drawPiece(ctx, { shape: "block", w: 0.5, h: 2, color: PAINT.plain }, x, y - unit * 0.6, unit, light);
    drawPiece(ctx, { shape: "wheel", w: 6, h: 6, color: PAINT.blue, trim: PAINT.green }, x, y - unit * 2.2, unit, light);
    dab(ctx, x - unit * 0.6, y - unit * 5.4, unit * 1.6, shade(PAINT.green, light.k), 0.9, 0.7);
  } else if (pick < 0.84) {
    // A toy drum.
    drawPiece(ctx, { shape: "tin", w: 6, h: 4, color: PAINT.red, trim: PAINT.yellow }, x, y, unit, light);
  } else if (pick < 0.92) sleepingCat(ctx, x, y, unit, light);
  else {
    // A teddy bear sitting with his back to the wall.
    const fur = shade(mix([186, 136, 84], light.tint, light.tinted), light.k);
    ctx.fillStyle = css(fur);
    for (const [ex, ey, er] of [
      [0, -2.4, 2.6],
      [0, -6, 1.9],
      [-1.5, -7.6, 0.7],
      [1.5, -7.6, 0.7],
      [-2.4, -0.8, 1.1],
      [2.4, -0.8, 1.1],
      [-2.6, -3.4, 0.8],
      [2.6, -3.4, 0.8],
    ] as const) {
      ctx.beginPath();
      ctx.arc(x + ex * unit, y + ey * unit, er * unit, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = css(shade(fur, 1.25));
    ctx.beginPath();
    ctx.ellipse(x, y - unit * 5.5, unit * 0.9, unit * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = css(shade(PAINT.black, light.k));
    for (const ex of [-0.7, 0.7]) {
      ctx.beginPath();
      ctx.arc(x + ex * unit, y - unit * 6.5, unit * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The cat, asleep at the back of the table where the sun (or the lamp) is warm: curled round, one ear up, tail over her nose. */
function sleepingCat(ctx: Ctx, x: number, y: number, unit: number, light: ToyLight) {
  const fur = shade(mix([226, 150, 78], light.tint, light.tinted), light.k);
  ctx.fillStyle = css(fur);
  ctx.beginPath();
  ctx.ellipse(x, y - unit * 1.9, unit * 4.6, unit * 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x - unit * 3.2, y - unit * 1.7, unit * 1.5, 0, Math.PI * 2);
  ctx.fill();
  for (const ear of [-4.1, -2.7]) {
    ctx.beginPath();
    ctx.moveTo(x + (ear - 0.5) * unit, y - unit * 2.7);
    ctx.lineTo(x + ear * unit, y - unit * 3.9);
    ctx.lineTo(x + (ear + 0.6) * unit, y - unit * 2.8);
    ctx.closePath();
    ctx.fill();
  }
  // Stripes over her back, and the tail brought round in front.
  ctx.strokeStyle = css(shade(fur, 0.72));
  ctx.lineWidth = Math.max(1, unit * 0.36);
  ctx.lineCap = "round";
  for (const sx of [-0.6, 0.8, 2.2]) {
    ctx.beginPath();
    ctx.moveTo(x + sx * unit, y - unit * 3.8);
    ctx.quadraticCurveTo(x + (sx + 0.5) * unit, y - unit * 3, x + (sx + 0.3) * unit, y - unit * 2.3);
    ctx.stroke();
  }
  ctx.strokeStyle = css(shade(fur, 0.86));
  ctx.lineWidth = Math.max(1.5, unit * 0.8);
  ctx.beginPath();
  ctx.moveTo(x + unit * 4.2, y - unit * 1.2);
  ctx.quadraticCurveTo(x + unit * 1, y + unit * 0.4, x - unit * 2.6, y - unit * 0.6);
  ctx.stroke();
  ctx.strokeStyle = css(shade(PAINT.black, light.k), 0.8);
  ctx.lineWidth = Math.max(0.8, unit * 0.16);
  ctx.beginPath();
  ctx.arc(x - unit * 3.6, y - unit * 1.7, unit * 0.34, 0.2, Math.PI - 0.2);
  ctx.stroke();
}

/* ---------- far: the back of the table ---------- */

/** The grain of the table top: long streaks along the boards. */
function woodGrain(tile: TileRequest, pal: Palette, seed: number, lines: number) {
  const { ctx } = tile;
  const r = tileRandom(ERA_ID, `grain-${seed}`, tile);
  insideGround(tile, () => {
    ctx.lineCap = "round";
    for (let k = 0; k < lines; k++) {
      const x = r() * tile.width;
      const y = groundAt(tile, x) + H(tile, 0.004 + r() * 0.1);
      ctx.strokeStyle = css(r() < 0.5 ? pal.woodLight : pal.woodDark, 0.16 + r() * 0.2);
      ctx.lineWidth = 0.8 + r() * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + H(tile, 0.04 + r() * 0.12), y + (r() - 0.5) * 2);
      ctx.stroke();
    }
  });
}

function paintFar(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, mix(pal.wood, pal.haze, 0.3), pal.wood, 0.08);
  const light = lightOf(tile, 0.94);
  for (const cell of cellsFor(tile, 520, 300)) {
    const r = cellRandom(ERA_ID, "far-things", cell);
    if (r() < 0.3) continue;
    const x = tile.tileX(cell * 520 + r() * 380);
    const unit = H(tile, 0.0085 + r() * 0.002);
    castShadow(ctx, x, groundAt(tile, x) + H(tile, 0.004), unit * 5, light, 0.7);
    backOfTable(ctx, x, groundAt(tile, x) + H(tile, 0.003), unit, r, light);
  }
  // Far things sit back in the room's air: paler by day, darker at night.
  veil(tile, tile.appearance === "day" ? pal.haze : ROOM_DARK, tile.appearance === "day" ? 0.22 : 0.25);
  lamplight(tile, 0.12, 0.78, pal);
  rimGround(tile, pal.rim, night(tile) ? 0.1 : 0.5);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.2, 5);
}

/* ---------- country: bare wood, hills of books ---------- */

/** How far below the country's own edge the play mat's far border lies, as a share of the height. */
const MAT_BEGINS = 0.04;

function paintCountry(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.woodLight, pal.wood, 0.1);
  woodGrain(tile, pal, 1, 260);
  // The far part of the mat: plain felt behind the gun line, its cream border where it meets the boards.
  insideGround(tile, () => {
    band(tile, MAT_BEGINS, 0.3, pal.rug);
    band(tile, MAT_BEGINS, MAT_BEGINS + 0.007, pal.rugCream);
    band(tile, MAT_BEGINS + 0.007, MAT_BEGINS + 0.011, pal.rugCoral);
    band(tile, MAT_BEGINS - 0.004, MAT_BEGINS, pal.shadow, 0.16);
  });
  const light = lightOf(tile);
  for (const cell of cellsFor(tile, 460, 260)) {
    const r = cellRandom(ERA_ID, "country-books", cell);
    if (r() < 0.38) continue;
    const x = tile.tileX(cell * 460 + r() * 300);
    const unit = H(tile, 0.0075);
    const top = bookStack(ctx, x, groundAt(tile, x) + H(tile, 0.004), unit, 2 + Math.floor(r() * 4), r, light);
    if (r() < 0.6) toyHouse(ctx, x + (r() - 0.5) * unit * 2, top, unit * 0.9, r, light);
    else if (r() < 0.6) woodenTree(ctx, x, top, unit * 0.9, r, light);
  }
  for (const cell of cellsFor(tile, 150, 60)) {
    const r = cellRandom(ERA_ID, "country-toys", cell);
    const pick = r();
    if (pick < 0.6) continue;
    const x = tile.tileX(cell * 150 + r() * 150);
    const y = groundAt(tile, x) + H(tile, 0.006 + r() * 0.01);
    const unit = H(tile, 0.0062);
    if (pick < 0.8) woodenTree(ctx, x, y, unit, r, light);
    else if (pick < 0.92) blockTower(ctx, x, y, unit, r, light);
    else toyHouse(ctx, x, y, unit, r, light);
  }
  veil(tile, tile.appearance === "day" ? pal.haze : ROOM_DARK, tile.appearance === "day" ? 0.08 : 0.12);
  lamplight(tile, 0.32, 0.9, pal);
  rimGround(tile, pal.rim, night(tile) ? 0.12 : 0.55);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.24, 7);
}

/* ---------- field: the play mat ---------- */

/** One band of the mat's weave, `from` to `to` below its far edge as shares of the height. */
function band(tile: TileRequest, from: number, to: number, color: Rgb, alpha = 1) {
  const { ctx } = tile;
  ctx.fillStyle = css(color, alpha);
  ctx.beginPath();
  for (let x = -4; x <= tile.width + 4; x += 8) ctx.lineTo(x, groundAt(tile, x) + H(tile, from));
  for (let x = tile.width + 4; x >= -4; x -= 8) ctx.lineTo(x, groundAt(tile, x) + H(tile, to));
  ctx.closePath();
  ctx.fill();
}

/** The mat's print: a row of diamonds, a road with its centre line, a second row of leaves. */
function matPattern(tile: TileRequest, pal: Palette) {
  const { ctx } = tile;
  for (const cell of cellsFor(tile, 120, 60)) {
    const x = tile.tileX(cell * 120 + 60);
    const y = groundAt(tile, x) + H(tile, 0.033);
    ctx.fillStyle = css(cell % 2 ? pal.rugCoral : pal.rugCream, 0.9);
    ctx.beginPath();
    ctx.moveTo(x - H(tile, 0.02), y);
    ctx.lineTo(x, y - H(tile, 0.007));
    ctx.lineTo(x + H(tile, 0.02), y);
    ctx.lineTo(x, y + H(tile, 0.007));
    ctx.closePath();
    ctx.fill();
  }
  band(tile, 0.052, 0.074, pal.road);
  band(tile, 0.052, 0.0545, pal.rugCream, 0.8);
  band(tile, 0.0715, 0.074, pal.rugCream, 0.8);
  for (const cell of cellsFor(tile, 90, 30)) {
    const x = tile.tileX(cell * 90);
    ctx.fillStyle = css(pal.rugCream, 0.9);
    ctx.fillRect(x, groundAt(tile, x) + H(tile, 0.0615), 42 * tile.scale, H(tile, 0.0028));
  }
  for (const cell of cellsFor(tile, 170, 60)) {
    const x = tile.tileX(cell * 170 + 85);
    const y = groundAt(tile, x) + H(tile, 0.098);
    ctx.fillStyle = css(cell % 3 ? pal.rugLight : pal.rugCoral, 0.85);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + side * H(tile, 0.012), y, H(tile, 0.012), H(tile, 0.004), side * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The window's light on the mat: long pale slabs lying aslant, with the shadow of a glazing bar across each. */
function sunSlabs(tile: TileRequest) {
  const { ctx } = tile;
  insideGround(tile, () => {
    ctx.save();
    ctx.globalCompositeOperation = "soft-light";
    for (const cell of cellsFor(tile, 1500, 900)) {
      const r = cellRandom(ERA_ID, "sun-slabs", cell);
      const x0 = tile.tileX(cell * 1500 + r() * 500);
      const w = (420 + r() * 260) * tile.scale;
      const skew = H(tile, 0.16);
      for (const [a, b] of [
        [0, 0.46],
        [0.54, 1],
      ] as const) {
        ctx.fillStyle = "rgb(255 246 200 / 0.62)";
        ctx.beginPath();
        ctx.moveTo(x0 + w * a, groundAt(tile, x0));
        ctx.lineTo(x0 + w * b, groundAt(tile, x0));
        ctx.lineTo(x0 + w * b + skew, groundAt(tile, x0) + H(tile, 0.14));
        ctx.lineTo(x0 + w * a + skew, groundAt(tile, x0) + H(tile, 0.14));
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  });
}

/**
 * Where Field Artillery's ground rises into a crest, the crest is the cat:
 * she sleeps stretched along the top of the rise under the mat's fold, and
 * her back is the line a marshmallow has to clear. The ground's own outline
 * is never changed, only what it is painted as, so what the round must
 * clear is exactly what is drawn. On level ground there is no crest and no cat.
 */
function crestCat(tile: TileRequest, light: ToyLight): { head: number; rump: number } | null {
  const { ctx } = tile;
  const yAt = (u: number) => tile.contourY(u) - tile.top;
  // The same sweep of the whole table from every tile, so every tile finds the same cat.
  let peak = 0;
  let low = -Infinity;
  for (let u = -1000; u <= 16000; u += 50) {
    if (yAt(u) < yAt(peak)) peak = u;
    low = Math.max(low, yAt(u));
  }
  const rise = low - yAt(peak);
  if (rise < H(tile, 0.03)) return null;
  const back = yAt(peak) + rise * 0.3;
  let head = peak;
  let rump = peak;
  while (yAt(head) < back && peak - head < 900) head -= 20;
  while (yAt(rump) < back && rump - peak < 900) rump += 20;
  const x0 = tile.tileX(head);
  const x1 = tile.tileX(rump);
  if (x1 < -H(tile, 0.1) || x0 > tile.width + H(tile, 0.1)) return { head, rump };
  const fur = lit([226, 150, 78], light);
  const dark = lit([226, 150, 78], light, 0.72);
  const size = Math.min(H(tile, 0.026), rise * 0.4);
  insideGround(tile, () => {
    // Her body under the ground line, from head to rump, the belly sagging onto the mat.
    ctx.fillStyle = css(fur);
    ctx.beginPath();
    ctx.moveTo(x0, back - rise);
    ctx.lineTo(x1, back - rise);
    ctx.lineTo(x1, back);
    ctx.quadraticCurveTo((x0 + x1) / 2, back + rise * 0.22, x0, back);
    ctx.closePath();
    ctx.fill();
    // Tabby stripes across her back, a stride apart in the table's own metres.
    ctx.strokeStyle = css(dark);
    ctx.lineWidth = Math.max(1.5, size * 0.22);
    ctx.lineCap = "round";
    for (let u = Math.ceil(head / 60) * 60 + 60; u < rump - 30; u += 60) {
      const x = tile.tileX(u);
      const y = yAt(u);
      ctx.beginPath();
      ctx.moveTo(x, y - 2);
      ctx.quadraticCurveTo(x + size * 0.3, y + size * 0.5, x + size * 0.1, y + size * 0.9);
      ctx.stroke();
    }
  });
  // Her head resting on the mat at the near end, below the top of the rise; her tail lying down the far slope.
  ctx.strokeStyle = css(dark);
  ctx.lineWidth = Math.max(2, size * 0.42);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1 - size * 0.4, back + size * 0.2);
  ctx.quadraticCurveTo(x1 + size * 1.6, back + size * 0.1, x1 + size * 2.6, yAt(rump + (size * 2.6) / tile.scale) + size * 0.5);
  ctx.stroke();
  const hx = x0 - size * 0.2;
  const hy = back + size * 0.75;
  ctx.fillStyle = css(fur);
  ctx.beginPath();
  ctx.ellipse(hx, hy, size * 1.05, size * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const ear of [-0.7, 0.35]) {
    ctx.beginPath();
    ctx.moveTo(hx + (ear - 0.35) * size, hy - size * 0.6);
    ctx.lineTo(hx + ear * size, hy - size * 1.45);
    ctx.lineTo(hx + (ear + 0.45) * size, hy - size * 0.65);
    ctx.closePath();
    ctx.fill();
  }
  // Eyes shut, a pink nose, whiskers.
  ctx.strokeStyle = css(lit(PAINT.black, light), 0.85);
  ctx.lineWidth = Math.max(1, size * 0.1);
  for (const eye of [-0.55, 0.15]) {
    ctx.beginPath();
    ctx.arc(hx + eye * size, hy - size * 0.08, size * 0.2, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(hx - size * 0.2 + side * size * 0.3, hy + size * 0.38);
    ctx.lineTo(hx - size * 0.2 + side * size * 1.2, hy + size * (0.3 + side * 0.05));
  }
  ctx.stroke();
  ctx.fillStyle = css(lit(PAINT.pink, light));
  ctx.beginPath();
  ctx.ellipse(hx - size * 0.2, hy + size * 0.3, size * 0.13, size * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  return { head, rump };
}

function paintField(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.rug, pal.rugDark, 0.14);
  insideGround(tile, () => {
    matPattern(tile, pal);
    // The felt's nap: fine flecks, lighter and darker.
    const r = tileRandom(ERA_ID, "felt", tile);
    for (let k = 0; k < 900; k++) {
      const x = r() * tile.width;
      ctx.fillStyle = css(r() < 0.5 ? pal.rugLight : pal.rugDark, 0.2 + r() * 0.2);
      ctx.fillRect(x, groundAt(tile, x) + H(tile, r() * 0.13), 1 + r() * 2.4, 1);
    }
  });
  if (tile.appearance === "day") sunSlabs(tile);
  const light = lightOf(tile);
  const cat = crestCat(tile, light);
  const ground = (x: number) => groundAt(tile, x) + H(tile, 0.026);
  for (const cell of cellsFor(tile, 210, 70)) {
    const r = cellRandom(ERA_ID, "field-toys", cell);
    const pick = r();
    const u = cell * 210 + r() * 210;
    // Nothing stands where the cannon and its crew do, nor on the cat.
    if (pick < 0.45 || Math.abs(u + 40) < 300) continue;
    if (cat && u > cat.head - 120 && u < cat.rump + 160) continue;
    const x = tile.tileX(u);
    const unit = H(tile, 0.0082);
    if (pick < 0.72) woodenTree(ctx, x, ground(x), unit, r, light);
    else if (pick < 0.84) dominoRun(ctx, x, ground, unit, 3 + Math.floor(r() * 4), r, light);
    else if (pick < 0.93) blockTower(ctx, x, ground(x), unit, r, light);
    else toyHouse(ctx, x, ground(x), unit, r, light);
  }
  lamplight(tile, 1, 0.88, pal);
  if (night(tile)) {
    for (const cell of cellsFor(tile, LAMP_EVERY, 1200)) {
      // The lamp stands to the left of its pool, its shade tipped over the mat.
      const x = tile.tileX(lampMetre(cell) - 620);
      const pool = tile.tileX(lampMetre(cell));
      if (!flare(tile)) insideGround(tile, () => dab(ctx, pool, groundAt(tile, pool) + H(tile, 0.05), LAMP_REACH * 0.9 * tile.scale, pal.lamp, 0.3, 0.22));
      deskLamp(ctx, x, groundAt(tile, x) + H(tile, 0.004), H(tile, 0.19), !flare(tile), pal, toyLight("night", tile.lighting, 1.1));
    }
  }
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.3, 11);
}

/* ---------- near: the mat's near border, and the wood in front of it ---------- */

const MAT_ENDS = 0.03;

function paintNear(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.rugDark, shade(pal.rugDark, 0.9), 0.05);
  insideGround(tile, () => {
    band(tile, MAT_ENDS - 0.018, MAT_ENDS - 0.012, pal.rugCoral);
    band(tile, MAT_ENDS - 0.012, MAT_ENDS, pal.rugCream);
    band(tile, MAT_ENDS, 0.3, pal.wood);
    band(tile, MAT_ENDS, MAT_ENDS + 0.006, pal.shadow, 0.22);
    // The fringe: short cream threads lying on the wood.
    ctx.strokeStyle = css(pal.rugCream, 0.9);
    ctx.lineWidth = Math.max(1, H(tile, 0.0018));
    for (const cell of cellsFor(tile, 7, 4)) {
      const x = tile.tileX(cell * 7);
      const y = groundAt(tile, x) + H(tile, MAT_ENDS);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + H(tile, 0.003) * Math.sin(cell * 1.7), y + H(tile, 0.012));
      ctx.stroke();
    }
  });
  woodGrain(tile, pal, 2, 60);
  const light = lightOf(tile);
  for (const cell of cellsFor(tile, 120, 60)) {
    const r = cellRandom(ERA_ID, "near-things", cell);
    const pick = r();
    if (pick < 0.5) continue;
    const x = tile.tileX(cell * 120 + r() * 120);
    const y = groundAt(tile, x) + H(tile, MAT_ENDS + 0.024 + r() * 0.012);
    const unit = H(tile, 0.011);
    castShadow(ctx, x, y, unit * 2, light, 0.6);
    if (pick < 0.72) {
      // A crayon lying on the wood: paper wrapper, a worn tip.
      const paint = BLOCK_PAINTS[Math.floor(r() * 5)];
      drawPiece(ctx, { shape: "block", w: 5, h: 0.7, color: paint, mark: "stripes", trim: PAINT.cream, angle: (r() - 0.5) * 0.2 }, x, y, unit, light);
    } else if (pick < 0.88) {
      // A marble.
      drawPiece(ctx, { shape: "wheel", w: 1.3, h: 1.3, color: BLOCK_PAINTS[Math.floor(r() * 4)], trim: PAINT.cream }, x, y, unit, light);
    } else drawPiece(ctx, { shape: "block", w: 1.6, h: 1.6, color: BLOCK_PAINTS[Math.floor(r() * BLOCK_PAINTS.length)], mark: "star", trim: PAINT.cream, angle: (r() - 0.5) * 0.3 }, x, y, unit, light);
  }
  lamplight(tile, 1.75, 0.8, pal);
  rimGround(tile, pal.rim, night(tile) ? 0.08 : 0.18);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.3, 13);
}

/* ---------- front: the table's edge, toys out of focus ---------- */

/** A toy close to the eye, standing behind the table's edge at (x, y), `s` pixels tall: `paint` tints one colour for this light. */
type NearToy = (ctx: Ctx, x: number, y: number, s: number, paint: (c: Rgb, k?: number) => string, r: () => number) => void;

/** A toy car side-on: a rounded body, a cab with a window, two fat wheels. */
const toyCar: NearToy = (ctx, x, y, s, paint, r) => {
  const body = BLOCK_PAINTS[Math.floor(r() * 4)];
  ctx.fillStyle = paint(body);
  ctx.beginPath();
  ctx.roundRect(x - s * 0.9, y - s * 0.62, s * 1.8, s * 0.42, s * 0.14);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x - s * 0.5, y - s * 0.95, s * 0.95, s * 0.45, s * 0.16);
  ctx.fill();
  ctx.fillStyle = paint([214, 232, 244]);
  ctx.beginPath();
  ctx.roundRect(x - s * 0.36, y - s * 0.86, s * 0.68, s * 0.24, s * 0.08);
  ctx.fill();
  for (const wx of [-0.52, 0.55]) {
    ctx.fillStyle = paint(PAINT.black);
    ctx.beginPath();
    ctx.arc(x + wx * s, y - s * 0.22, s * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = paint(PAINT.cream);
    ctx.beginPath();
    ctx.arc(x + wx * s, y - s * 0.22, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
};

/** A beach ball: a sphere in three painted gores with a shine. */
const beachBall: NearToy = (ctx, x, y, s, paint) => {
  const radius = s * 0.55;
  const cy = y - radius * 0.9;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  [PAINT.red, PAINT.cream, PAINT.blue, PAINT.yellow].forEach((gore, k) => {
    ctx.fillStyle = paint(gore);
    ctx.beginPath();
    ctx.ellipse(x - radius * 1.2 + k * radius * 0.8, cy, radius * 0.62, radius * 1.2, 0.25, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = paint([255, 255, 255], 1.1);
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.35, cy - radius * 0.45, radius * 0.22, radius * 0.13, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
};

/** A pot of crayons: a striped pot, the crayons fanned out of it with their tips up. */
const crayonPot: NearToy = (ctx, x, y, s, paint) => {
  for (let k = 0; k < 5; k++) {
    const lean = (k - 2) * 0.14;
    ctx.save();
    ctx.translate(x + (k - 2) * s * 0.13, y - s * 0.55);
    ctx.rotate(lean);
    ctx.fillStyle = paint(BLOCK_PAINTS[(k * 2) % 5]);
    ctx.fillRect(-s * 0.06, -s * 0.62, s * 0.12, s * 0.62);
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, -s * 0.62);
    ctx.lineTo(0, -s * 0.8);
    ctx.lineTo(s * 0.06, -s * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = paint(PAINT.cream);
  ctx.beginPath();
  ctx.roundRect(x - s * 0.4, y - s * 0.62, s * 0.8, s * 0.7, s * 0.06);
  ctx.fill();
  ctx.fillStyle = paint(PAINT.blue);
  ctx.fillRect(x - s * 0.4, y - s * 0.46, s * 0.8, s * 0.1);
};

/** The teddy looking over the table's edge: head, round ears, eyes and muzzle. */
const teddyHead: NearToy = (ctx, x, y, s, paint) => {
  const fur: Rgb = [186, 136, 84];
  ctx.fillStyle = paint(fur);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * s * 0.42, y - s * 0.92, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y - s * 0.5, s * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = paint(fur, 1.25);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * s * 0.42, y - s * 0.92, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.36, s * 0.24, s * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = paint(PAINT.black);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(x + side * s * 0.2, y - s * 0.6, s * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.42, s * 0.07, s * 0.05, 0, 0, Math.PI * 2);
  ctx.fill();
};

/** A stacking tower: rings on a peg, widest at the bottom. */
const stackingRings: NearToy = (ctx, x, y, s, paint) => {
  [PAINT.red, PAINT.orange, PAINT.yellow, PAINT.green, PAINT.blue].forEach((ring, k) => {
    const w = s * (0.9 - k * 0.14);
    ctx.fillStyle = paint(ring);
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - s * 0.2 * (k + 1) - s * 0.02, w, s * 0.19, s * 0.09);
    ctx.fill();
  });
  ctx.fillStyle = paint(PAINT.plain);
  ctx.beginPath();
  ctx.arc(x, y - s * 1.08, s * 0.09, 0, Math.PI * 2);
  ctx.fill();
};

const NEAR_TOYS: readonly NearToy[] = [toyCar, beachBall, crayonPot, teddyHead, stackingRings];

function paintFront(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  const dark = lamplit(tile);
  // A few toys close to the eye, a touch out of focus but each plainly what it is; in the evening they keep a little of their paint.
  const paint = (c: Rgb, k = 1) => css(shade(mix(c, pal.foreground, dark ? 0.62 : 0.12), (dark ? 0.8 : 0.9) * k));
  ctx.save();
  ctx.filter = `blur(${Math.max(0.6, H(tile, 0.0016)).toFixed(2)}px)`;
  for (const cell of cellsFor(tile, 330, 120)) {
    const r = cellRandom(ERA_ID, "front-toys", cell);
    if (r() < 0.5) continue;
    const x = tile.tileX(cell * 330 + 60 + r() * 210);
    const toy = NEAR_TOYS[Math.floor(r() * NEAR_TOYS.length)];
    toy(ctx, x, groundAt(tile, x) + H(tile, 0.012), H(tile, 0.075 + r() * 0.02), paint, r);
  }
  ctx.restore();
  const edge = dark ? shade(pal.woodDark, 0.28) : pal.woodDark;
  fillGround(tile, edge, shade(edge, 0.6), 0.05);
  rimGround(tile, dark ? pal.woodDark : pal.woodLight, dark ? 0.5 : 0.8, Math.max(2, H(tile, 0.004)));
}

export const toyTabletopLayers: SideLayer[] = [
  { id: "far", parallax: 0.12, baseline: 0.596, headroom: 0.12, contour: level(3), paint: paintFar },
  { id: "country", parallax: 0.32, baseline: 0.652, headroom: 0.12, contour: level(5), paint: paintCountry },
  { id: "field", parallax: 1, baseline: 0.738, headroom: 0.23, contour: level(7), paint: paintField },
  { id: "near", parallax: 1.75, baseline: 0.868, headroom: 0.06, contour: level(9), paint: paintNear, front: true },
  { id: "front", parallax: 2.7, baseline: 0.972, headroom: 0.14, contour: level(11), paint: paintFront, front: true },
];
