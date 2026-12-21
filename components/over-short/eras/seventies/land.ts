import { css, mix, shade } from "../../scene/color";
import { cellRandom, cellsFor, fillGround, groundAt, H, hollowMist, insideGround, lightPatches, metreAt, rimGround, rolling, tileRandom, veil } from "../../scene/landscape";
import { fbm1 } from "../../scene/noise";
import { applyGrain, dab, scumble } from "../../scene/paint";
import type { SideLayer, TileRequest } from "../../scene/side";
import { farmstead, mesa, pylon, sandbagRun, scrub, telephonePole, waterTower, wireFence } from "./features";
import { ERA_ID, paletteFor } from "./palette";

/*
 * The plain side-on, in five layers from the horizon to the dry grass at
 * the viewer's feet:
 *
 *   far      mesas standing out of the heat haze
 *   country  range land: a power line marching across it, a farmstead, a water tower
 *   field    the plain the rounds land on: dust, scrub, vehicle tracks, a road and its poles
 *   near     the battery's berm: sandbags, ammunition boxes, a wire fence
 *   front    dry grass and sage, dark against everything
 */

const flare = (tile: TileRequest) => tile.lighting === "flare";
const night = (tile: TileRequest) => tile.appearance === "night";
const dark = (tile: TileRequest) => night(tile) && !flare(tile);

/* ---------- far: mesas in the haze ---------- */

function paintFar(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  const haze = night(tile) ? pal.skyLow : pal.haze;
  fillGround(tile, mix(pal.far, haze, 0.35), mix(pal.country, haze, 0.2), 0.07);
  // Two ranks of mesas: the further paler and smaller, as the air eats them.
  for (const rank of [0, 1]) {
    const every = rank ? 1500 : 1100;
    for (const cell of cellsFor(tile, every, 900)) {
      const r = cellRandom(ERA_ID, `mesa-${rank}`, cell);
      if (r() < 0.3) continue;
      const x = tile.tileX(cell * every + r() * every * 0.7);
      const h = H(tile, rank ? 0.03 + r() * 0.035 : 0.018 + r() * 0.02);
      const w = h * (3.5 + r() * 5);
      mesa(ctx, x, groundAt(tile, x) + 2, w, h, pal, r, mix(pal.far, haze, rank ? 0.25 : 0.55));
    }
  }
  veil(tile, haze, night(tile) ? 0.2 : 0.3);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.2, 5);
}

/* ---------- country: range land and the power line ---------- */

const PYLON_EVERY = 430;
const pylonAt = (cell: number) => cell * PYLON_EVERY + 120;

function paintCountry(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.country, pal.countryDark, 0.09);
  insideGround(tile, () => {
    // Sage flats and bare pans lying along the range in long patches.
    for (const cell of cellsFor(tile, 80, 200)) {
      const r = cellRandom(ERA_ID, "country-pans", cell);
      const x = tile.tileX(cell * 80 + r() * 80);
      dab(ctx, x, groundAt(tile, x) + H(tile, 0.008 + r() * 0.05), H(tile, 0.06 + r() * 0.1), r() < 0.45 ? mix(pal.country, pal.scrub, 0.5) : mix(pal.country, pal.dustLight, 0.5), 0.4, 0.09);
    }
    // A dirt road crossing the range.
    ctx.strokeStyle = css(mix(pal.dustLight, pal.country, 0.3), 0.7);
    ctx.lineWidth = H(tile, 0.0028);
    ctx.beginPath();
    for (let x = -4; x <= tile.width + 4; x += 6) {
      const y = groundAt(tile, x) + H(tile, 0.03 + fbm1(metreAt(tile, x) / 700, 71, 2) * 0.012);
      if (x === -4) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });
  lightPatches(tile, night(tile) ? pal.rim : mix(pal.rim, pal.dustLight, 0.5), shade(pal.countryDark, 0.82), 23, 620, night(tile) ? 0.12 : 0.3);
  for (const cell of cellsFor(tile, 60, 30)) {
    const r = cellRandom(ERA_ID, "country-scrub", cell);
    if (r() < 0.45) continue;
    const x = tile.tileX(cell * 60 + r() * 60);
    scrub(ctx, x, groundAt(tile, x) + H(tile, 0.002 + r() * 0.02), H(tile, 0.005 + r() * 0.006), pal, r, mix(pal.scrub, pal.country, 0.3));
  }
  for (const cell of cellsFor(tile, 2100, 260)) {
    const r = cellRandom(ERA_ID, "country-farm", cell);
    if (r() < 0.4) continue;
    const x = tile.tileX(cell * 2100 + r() * 1500);
    farmstead(ctx, x, groundAt(tile, x) + 1, H(tile, 0.022 + r() * 0.006), pal, r, dark(tile));
  }
  for (const cell of cellsFor(tile, 1700, 100)) {
    const r = cellRandom(ERA_ID, "country-tower", cell);
    if (r() < 0.5) continue;
    const x = tile.tileX(cell * 1700 + 300 + r() * 1000);
    waterTower(ctx, x, groundAt(tile, x) + 1, H(tile, 0.045), mix(pal.metal, pal.concrete, 0.5));
  }
  powerLine(tile);
  veil(tile, tile.appearance === "day" ? pal.haze : pal.skyLow, tile.appearance === "day" ? 0.16 : 0.08);
  hollowMist(tile, ERA_ID, tile.appearance === "day" ? [236, 222, 196] : [26, 30, 40], 37, tile.appearance === "day" ? 0.3 : 0.18);
  rimGround(tile, pal.rim, flare(tile) ? 0.55 : 0.22);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.26, 7);
}

/** The power line: a pylon in every cell and three wires slung to the next, so it never breaks at a tile's edge. */
function powerLine(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  const steel = dark(tile) ? shade(pal.metal, 0.7) : shade(pal.metal, 0.62);
  const height = H(tile, 0.062);
  const foot = (cell: number) => {
    const x = tile.tileX(pylonAt(cell));
    return { x, y: groundAt(tile, x) + 1 };
  };
  for (const cell of cellsFor(tile, PYLON_EVERY, PYLON_EVERY)) {
    const a = foot(cell);
    const b = foot(cell + 1);
    ctx.strokeStyle = css(steel, 0.7);
    ctx.lineWidth = Math.max(0.5, height * 0.012);
    for (const [at, half] of [
      [0.68, 0.28],
      [0.86, 0.2],
    ] as const) {
      for (const side of [-1, 1]) {
        const x0 = a.x + side * height * half;
        const x1 = b.x + side * height * half;
        ctx.beginPath();
        ctx.moveTo(x0, a.y - height * at);
        ctx.quadraticCurveTo((x0 + x1) / 2, (a.y + b.y) / 2 - height * (at - 0.16), x1, b.y - height * at);
        ctx.stroke();
      }
    }
    pylon(ctx, a.x, a.y, height, steel);
    if (dark(tile)) dab(ctx, a.x, a.y - height, height * 0.06, [255, 60, 50], 0.9);
  }
}

/* ---------- field: the plain the rounds land on ---------- */

const POLE_EVERY = 95;

function paintField(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.dust, pal.dustDark, 0.13);
  const r0 = tileRandom(ERA_ID, "field-texture", tile);
  insideGround(tile, () => {
    scumble(ctx, { x: 0, y: 0, w: tile.width, h: tile.height }, [pal.dust, pal.dustLight, pal.dustDark, pal.country], r0, {
      count: 1200,
      length: H(tile, 0.016),
      width: H(tile, 0.0024),
      alpha: 0.3,
      angle: 0,
      spread: 0.1,
    });
    // Tracked vehicles have been this way: pairs of ruts wandering along the plain.
    for (const [seed, depth] of [
      [31, 0.045],
      [57, 0.085],
    ] as const) {
      for (const offset of [0, 0.007]) {
        ctx.strokeStyle = css(pal.track, 0.5);
        ctx.lineWidth = H(tile, 0.0026);
        ctx.beginPath();
        for (let x = -4; x <= tile.width + 4; x += 6) {
          const y = groundAt(tile, x) + H(tile, depth + offset + fbm1(metreAt(tile, x) / 600, seed, 2) * 0.016);
          if (x === -4) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    // Pebbles and pale stones scattered over the dust.
    for (let i = 0; i < 180; i++) {
      const x = r0() * tile.width;
      ctx.fillStyle = css(r0() < 0.5 ? pal.dustLight : pal.dustDark, 0.6);
      ctx.fillRect(x, groundAt(tile, x) + H(tile, 0.008 + r0() * 0.11), 1.6, 1.2);
    }
  });
  lightPatches(tile, night(tile) ? pal.rim : mix(pal.rim, [255, 236, 190], 0.3), shade(pal.dustDark, 0.8), 29, 420, night(tile) ? 0.12 : 0.3);
  for (const cell of cellsFor(tile, 46, 20)) {
    const r = cellRandom(ERA_ID, "field-scrub", cell);
    if (r() < 0.5) continue;
    const x = tile.tileX(cell * 46 + r() * 46);
    scrub(ctx, x, groundAt(tile, x) + H(tile, 0.004 + r() * r() * 0.09), H(tile, 0.007 + r() * 0.012), pal, r);
  }
  roadsidePoles(tile);
  if (tile.appearance === "day") {
    // Dust hanging where the wind lifts it off the plain.
    for (let x = -60; x < tile.width + 60; x += 26) {
      const u = metreAt(tile, x);
      const k = Math.max(0, fbm1(u / 800, 43, 3) - 0.1);
      if (k > 0) dab(ctx, x, groundAt(tile, x) - H(tile, 0.006), H(tile, 0.045), pal.dustLight, 0.3 * k, 0.3);
    }
  }
  rimGround(tile, pal.rim, flare(tile) ? 0.75 : 0.3);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.3, 11);
}

/** Telephone poles along the plain's road, one every so many metres, a wire sagging from each to the next. */
function roadsidePoles(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  const wood = dark(tile) ? shade(pal.track, 0.8) : shade(pal.track, 0.7);
  const h = H(tile, 0.034);
  const foot = (cell: number) => {
    const x = tile.tileX(cell * POLE_EVERY + 30);
    return { x, y: groundAt(tile, x) + H(tile, 0.014) };
  };
  for (const cell of cellsFor(tile, POLE_EVERY, POLE_EVERY)) {
    const a = foot(cell);
    const b = foot(cell + 1);
    ctx.strokeStyle = css(wood, 0.6);
    ctx.lineWidth = Math.max(0.5, h * 0.018);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - h * 0.9);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - h * 0.74, b.x, b.y - h * 0.9);
    ctx.stroke();
    telephonePole(ctx, a.x, a.y, h, wood);
  }
}

/* ---------- near: the battery's berm ---------- */

const POST_EVERY = 34;

function paintNear(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.near, pal.nearDark, 0.08);
  const r0 = tileRandom(ERA_ID, "near-texture", tile);
  insideGround(tile, () => {
    scumble(ctx, { x: 0, y: 0, w: tile.width, h: tile.height }, [pal.near, pal.dust, pal.nearDark, pal.track], r0, {
      count: 650,
      length: H(tile, 0.024),
      width: H(tile, 0.004),
      alpha: 0.4,
      angle: -0.15,
      spread: 0.3,
    });
  });
  lightPatches(tile, night(tile) ? pal.rim : pal.dustLight, pal.nearDark, 33, 220, night(tile) ? 0.1 : 0.24);
  for (const cell of cellsFor(tile, 110, 60)) {
    const r = cellRandom(ERA_ID, "near-bags", cell);
    if (r() < 0.6) continue;
    const x0 = tile.tileX(cell * 110 + r() * 40);
    const bag = H(tile, 0.02);
    sandbagRun(ctx, x0, x0 + bag * (4 + Math.floor(r() * 5)), (x) => groundAt(tile, x) + H(tile, 0.012), bag, 2 + Math.floor(r() * 2), pal, r);
    if (r() < 0.6) ammunitionBoxes(tile, x0 - bag * 2.6, bag * 0.9, r);
  }
  const posts = cellsFor(tile, POST_EVERY, POST_EVERY).map((cell) => tile.tileX(cell * POST_EVERY));
  wireFence(ctx, posts, (x) => groundAt(tile, x) + H(tile, 0.03), H(tile, 0.03), shade(pal.metal, dark(tile) ? 0.6 : 0.5));
  rimGround(tile, pal.rim, flare(tile) ? 0.6 : 0.2);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.32, 13);
}

/** A stack of olive ammunition boxes with their stencilled bands, beside the bags. */
function ammunitionBoxes(tile: TileRequest, x: number, box: number, r: () => number) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  const y = groundAt(tile, x) + H(tile, 0.014);
  for (let row = 0; row < 2; row++) {
    for (let k = 0; k < 2 - row; k++) {
      const bx = x + (k + row * 0.5) * box * 1.55;
      const by = y - (row + 1) * box * 0.62;
      ctx.fillStyle = css(shade(pal.olive, 0.85 + r() * 0.2));
      ctx.fillRect(bx, by, box * 1.5, box * 0.6);
      ctx.fillStyle = css(mix(pal.olive, pal.rim, 0.3));
      ctx.fillRect(bx, by, box * 1.5, box * 0.1);
      ctx.fillStyle = css(mix(pal.olive, [226, 196, 80], dark(tile) ? 0.15 : 0.6));
      ctx.fillRect(bx + box * 0.2, by + box * 0.26, box * 0.5, box * 0.1);
    }
  }
}

/* ---------- front: dry grass ---------- */

function paintFront(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.foreground, pal.foreground, 0.05);
  const r0 = tileRandom(ERA_ID, "front-grass", tile);
  ctx.strokeStyle = css(pal.foreground);
  for (let i = 0; i < 300; i++) {
    const x = r0() * tile.width;
    const y = groundAt(tile, x) + 3;
    const h = H(tile, 0.01 + r0() * r0() * 0.05);
    ctx.lineWidth = 1 + r0() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (r0() - 0.4) * h * 0.5, y - h * 0.6, x + (r0() - 0.2) * h * 0.8, y - h);
    ctx.stroke();
  }
  // Sage bushes: low rounded clumps of twigs.
  for (let i = 0; i < 7; i++) {
    const x = r0() * tile.width;
    const y = groundAt(tile, x) + 4;
    const h = H(tile, 0.025 + r0() * 0.03);
    ctx.fillStyle = css(pal.foreground);
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.35, h * 0.9, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 14; k++) {
      const a = -Math.PI * (0.1 + r0() * 0.8);
      ctx.beginPath();
      ctx.moveTo(x, y - h * 0.2);
      ctx.lineTo(x + Math.cos(a) * h * (0.8 + r0() * 0.5), y - h * 0.2 + Math.sin(a) * h * (0.7 + r0() * 0.5));
      ctx.stroke();
    }
  }
  rimGround(tile, pal.rim, flare(tile) ? 0.35 : 0.06);
}

export const seventiesLayers: SideLayer[] = [
  { id: "far", parallax: 0.12, baseline: 0.6, headroom: 0.09, contour: (u) => fbm1(u / 1200, 3, 2) * 0.003, paint: paintFar },
  { id: "country", parallax: 0.32, baseline: 0.648, headroom: 0.1, contour: rolling(5, 620, 0.012), paint: paintCountry },
  { id: "field", parallax: 1, baseline: 0.738, headroom: 0.08, contour: rolling(7, 520, 0.007), paint: paintField },
  { id: "near", parallax: 1.75, baseline: 0.868, headroom: 0.07, contour: rolling(9, 200, 0.012), paint: paintNear, front: true },
  { id: "front", parallax: 2.7, baseline: 0.97, headroom: 0.12, contour: rolling(11, 70, 0.016), paint: paintFront, front: true },
];
