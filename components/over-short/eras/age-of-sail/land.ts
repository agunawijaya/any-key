import { hash1, fbm1, smoothstep } from "../../scene/noise";
import { css, mix, shade } from "../../scene/color";
import { applyGrain, dab, scumble } from "../../scene/paint";
import { cellRandom, cellsFor, columns, fillGround, groundAt, H, hollowMist, insideGround, lightPatches, metreAt, rimGround, rolling, tileRandom, veil } from "../../scene/landscape";
import type { SideLayer, TileRequest } from "../../scene/side";
import { churchTower, cottage, distantShip, gabion, lighthouse, railFence, roundTree, starFort, stoneWall, torchGlow, torchPool, windmill } from "./features";
import { ERA_ID, paletteFor } from "./palette";

/*
 * The coast side-on, in five layers from the horizon to the grass at the
 * viewer's feet:
 *
 *   far      the sea, with headlands, a lighthouse and ships under sail
 *   country  green downs: hedgerows, windmills, a town round its church, a star fort
 *   field    the meadow the shot lands on, stone walls, the powder smoke of the guns
 *   near     the gun line's bank: gabions and a post-and-rail fence
 *   front    long grass and reeds, dark against everything
 */

const flare = (tile: TileRequest) => tile.lighting === "flare";
const night = (tile: TileRequest) => tile.appearance === "night";

/* ---------- far: the sea and its headlands ---------- */

const FAR_BASELINE = 0.594;
const farContour = (u: number) => fbm1(u / 900, 3, 2) * 0.002;

/** Headlands stand out into the sea every so often; some carry a lighthouse. */
export const LIGHTHOUSE_CELL = 1300;
type Headland = { u: number; half: number; rise: number; light: boolean };

function headlandAt(cell: number): Headland | null {
  const r = cellRandom(ERA_ID, "headland", cell);
  if (r() < 0.42) return null;
  return { u: cell * LIGHTHOUSE_CELL + 200 + r() * 800, half: 160 + r() * 300, rise: 0.018 + r() * 0.03, light: r() < 0.45 };
}

/** How far a headland lifts the land above the sea at layer metre u, as a share of the height: a cliff on its seaward side. */
function headlandLift(h: Headland, u: number) {
  const d = (u - h.u) / h.half;
  if (Math.abs(d) >= 1) return 0;
  const steep = d > 0 ? Math.pow(1 - d, 0.45) : Math.pow(1 + d, 1.6);
  return h.rise * steep * (0.9 + fbm1(u / 60, 9, 2) * 0.1);
}

/** Where a lighthouse's lamp is, for the sky's beam: its layer metre and screen y as a share of the height. */
export function lighthouseAt(cell: number) {
  const h = headlandAt(cell);
  if (!h || !h.light) return null;
  const u = h.u + h.half * 0.35;
  return { u, lamp: FAR_BASELINE + farContour(u) - headlandLift(h, u) - LIGHTHOUSE_HEIGHT * 0.94 };
}

const LIGHTHOUSE_HEIGHT = 0.034;

function paintFar(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  // The sea, from the horizon down: paler far off, darker near.
  insideGround(tile, () => {
    // Measured from the layer's own baseline, which every tile shares, so the sea's shading has no step between tiles.
    const top = H(tile, FAR_BASELINE) - tile.top;
    const g = ctx.createLinearGradient(0, top, 0, top + H(tile, 0.07));
    g.addColorStop(0, css(mix(pal.sea, pal.haze, 0.45)));
    g.addColorStop(1, css(pal.sea));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, tile.width, tile.height);
    const r = tileRandom(ERA_ID, "sea-glints", tile);
    ctx.lineCap = "round";
    for (let i = 0; i < 260; i++) {
      const x = r() * tile.width;
      const depth = r();
      const y = top + H(tile, 0.002 + depth * depth * 0.06);
      ctx.strokeStyle = css(night(tile) ? mix(pal.seaLight, [230, 236, 250], 0.3) : pal.seaLight, (0.18 + r() * 0.4) * (night(tile) ? 0.75 : 1));
      ctx.lineWidth = 0.6 + depth;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + H(tile, 0.004 + depth * 0.01), y);
      ctx.stroke();
    }
    if (night(tile) && !flare(tile)) moonGlitter(tile, top);
  });
  for (const cell of cellsFor(tile, 900, 120)) {
    const r = cellRandom(ERA_ID, "far-ships", cell);
    if (r() < 0.5) continue;
    const x = tile.tileX(cell * 900 + r() * 700);
    distantShip(ctx, x, groundAt(tile, x) + H(tile, 0.004 + r() * 0.01), H(tile, 0.016 + r() * 0.016), pal, r, night(tile), r() < 0.5 ? 1 : -1);
  }
  for (const cell of cellsFor(tile, LIGHTHOUSE_CELL, 600)) {
    const head = headlandAt(cell);
    if (!head) continue;
    const r = cellRandom(ERA_ID, "headland-paint", cell);
    const path = new Path2D();
    const x0 = tile.tileX(head.u - head.half);
    const x1 = tile.tileX(head.u + head.half);
    path.moveTo(x0, groundAt(tile, x0) + 2);
    for (let x = x0; x <= x1; x += 2) path.lineTo(x, groundAt(tile, x) - H(tile, headlandLift(head, metreAt(tile, x))));
    path.lineTo(x1, groundAt(tile, x1) + 2);
    path.closePath();
    const g = ctx.createLinearGradient(0, groundAt(tile, tile.tileX(head.u)) - H(tile, head.rise), 0, groundAt(tile, tile.tileX(head.u)));
    g.addColorStop(0, css(pal.far));
    g.addColorStop(1, css(shade(pal.farDetail, 0.9)));
    ctx.fillStyle = g;
    ctx.fill(path);
    // The chalk of the cliff face on its seaward side.
    const cliff = tile.tileX(head.u + head.half * 0.75);
    ctx.save();
    ctx.clip(path);
    dab(ctx, cliff, groundAt(tile, cliff) - H(tile, head.rise * 0.2), H(tile, head.rise * 0.7), night(tile) ? pal.stoneDark : mix(pal.stone, pal.haze, 0.3), 0.7, 1.4);
    ctx.restore();
    if (r() < 0.6) {
      const tx = tile.tileX(head.u - head.half * 0.3);
      roundTree(ctx, tx, groundAt(tile, tx) - H(tile, headlandLift(head, head.u - head.half * 0.3)) + 1, H(tile, 0.012), pal, r, pal.farDetail);
    }
    if (head.light) {
      const lu = head.u + head.half * 0.35;
      const lx = tile.tileX(lu);
      lighthouse(ctx, lx, groundAt(tile, lx) - H(tile, headlandLift(head, lu)) + 1, H(tile, LIGHTHOUSE_HEIGHT), pal, night(tile));
    }
  }
  veil(tile, tile.appearance === "day" ? pal.haze : pal.skyLow, tile.appearance === "day" ? 0.22 : 0.16);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.22, 5);
}

/**
 * The moon on the water: short bright dashes, thick along the horizon and
 * thinning towards the shore, gathered in broad lanes that come and go along
 * the coast, so the night sea has a surface.
 */
function moonGlitter(tile: TileRequest, top: number) {
  const { ctx } = tile;
  ctx.lineCap = "round";
  columns(tile, 5, 20, (column, x) => {
    const lane = smoothstep(-0.05, 0.5, fbm1(metreAt(tile, x) / 1100, 71, 2));
    for (let k = 0; k < 3; k++) {
      const depth = hash1(column, 80 + k) ** 2;
      if (hash1(column, 90 + k) > 0.25 + lane * 0.6) continue;
      const y = top + H(tile, 0.0015 + depth * 0.05);
      ctx.strokeStyle = css([206, 220, 240], (0.65 - depth * 0.4) * (0.35 + lane * 0.65));
      ctx.lineWidth = 0.7 + depth * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + H(tile, 0.003 + depth * 0.01), y);
      ctx.stroke();
    }
  });
}

/* ---------- country: the downs ---------- */

function paintCountry(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.country, pal.countryDark, 0.09);
  insideGround(tile, () => {
    // Fields lying along the downs in patches of hay and pasture, hedges between them.
    for (const cell of cellsFor(tile, 70, 160)) {
      const r = cellRandom(ERA_ID, "country-fields", cell);
      const x = tile.tileX(cell * 70 + r() * 70);
      dab(ctx, x, groundAt(tile, x) + H(tile, 0.006 + r() * 0.05), H(tile, 0.07 + r() * 0.1), mix(pal.country, r() < 0.4 ? pal.grassLight : pal.grass, 0.55), 0.4, 0.1);
    }
    ctx.strokeStyle = css(pal.hedge, 0.7);
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let x = -4; x <= tile.width + 4; x += 6) {
        const y = groundAt(tile, x) + H(tile, 0.014 + i * 0.016 + fbm1(metreAt(tile, x) / 300, 60 + i, 2) * 0.006);
        if (x === -4) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
  lightPatches(tile, night(tile) ? pal.rim : mix(pal.rim, pal.grassLight, 0.4), shade(pal.countryDark, 0.85), 23, 520, night(tile) ? 0.15 : 0.32);
  for (const cell of cellsFor(tile, 240, 60)) {
    const r = cellRandom(ERA_ID, "country-trees", cell);
    if (r() < 0.35) continue;
    const start = cell * 240 + r() * 120;
    const count = 1 + Math.floor(r() * 5);
    for (let i = 0; i < count; i++) {
      const x = tile.tileX(start + i * (12 + r() * 10));
      roundTree(ctx, x, groundAt(tile, x) + H(tile, 0.003), H(tile, 0.022 + r() * 0.016), pal, r, mix(pal.hedge, pal.country, r() * 0.25));
    }
  }
  for (const cell of cellsFor(tile, 1700, 200)) {
    const r = cellRandom(ERA_ID, "country-town", cell);
    if (r() < 0.45) continue;
    const x = tile.tileX(cell * 1700 + r() * 1100);
    const houses = 4 + Math.floor(r() * 6);
    for (let i = 0; i < houses; i++) {
      const hx = x + (r() - 0.3) * H(tile, 0.12);
      cottage(ctx, hx, groundAt(tile, hx) + 1, H(tile, 0.012 + r() * 0.008), pal, r, mix(pal.stone, pal.country, r() * 0.25));
    }
    churchTower(ctx, x, groundAt(tile, x) + 1, H(tile, 0.055 + r() * 0.015), pal, r);
    if (night(tile)) for (let i = 0; i < 5; i++) torchGlow(ctx, x + (r() - 0.3) * H(tile, 0.12), groundAt(tile, x) - H(tile, 0.006), H(tile, 0.0016), pal.torch, 0.7);
  }
  for (const cell of cellsFor(tile, 820, 80)) {
    const r = cellRandom(ERA_ID, "country-mills", cell);
    if (r() < 0.5) continue;
    const x = tile.tileX(cell * 820 + r() * 600);
    windmill(ctx, x, groundAt(tile, x) + H(tile, 0.003), H(tile, 0.05 + r() * 0.015), pal, r() * Math.PI);
  }
  for (const cell of cellsFor(tile, 2300, 160)) {
    const r = cellRandom(ERA_ID, "country-fort", cell);
    if (r() < 0.6) continue;
    const x = tile.tileX(cell * 2300 + r() * 1500);
    starFort(ctx, x, groundAt(tile, x) + H(tile, 0.004), H(tile, 0.02), pal, r);
  }
  veil(tile, tile.appearance === "day" ? pal.haze : pal.skyLow, tile.appearance === "day" ? 0.12 : 0.06);
  hollowMist(tile, ERA_ID, tile.appearance === "day" ? [238, 240, 236] : [30, 44, 60], 37, tile.appearance === "day" ? 0.25 : 0.2);
  rimGround(tile, pal.rim, flare(tile) ? 0.55 : 0.25);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.26, 7);
}

/* ---------- field: the meadow the shot lands on ---------- */

/** Where the powder smoke of other batteries hangs over the field: banks that come and go along the line. */
const smokeBank = (u: number) => smoothstep(0.05, 0.55, fbm1(u / 700, 43, 3));

function paintField(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.grass, pal.grassDark, 0.12);
  const r0 = tileRandom(ERA_ID, "field-texture", tile);
  insideGround(tile, () => {
    scumble(ctx, { x: 0, y: 0, w: tile.width, h: tile.height }, [pal.grass, pal.grassLight, pal.grassDark, pal.earth], r0, {
      count: 1300,
      length: H(tile, 0.014),
      width: H(tile, 0.0024),
      alpha: 0.3,
      angle: 0,
      spread: 0.12,
    });
    // A cart track along the field, and the trampled earth of the gun lines.
    ctx.strokeStyle = css(mix(pal.earth, pal.grass, 0.35), 0.55);
    ctx.lineWidth = H(tile, 0.006);
    ctx.beginPath();
    for (let x = -4; x <= tile.width + 4; x += 6) {
      const y = groundAt(tile, x) + H(tile, 0.05 + fbm1(metreAt(tile, x) / 500, 31, 2) * 0.012);
      if (x === -4) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    if (tile.appearance === "day") {
      // Wild flowers in the grass.
      for (let i = 0; i < 160; i++) {
        const x = r0() * tile.width;
        ctx.fillStyle = css(r0() < 0.5 ? [240, 226, 120] : [244, 244, 236], 0.55);
        ctx.fillRect(x, groundAt(tile, x) + H(tile, 0.01 + r0() * 0.1), 1.4, 1.4);
      }
    }
  });
  lightPatches(tile, night(tile) ? pal.rim : mix(pal.rim, [255, 240, 190], 0.3), shade(pal.grassDark, 0.8), 29, 340, night(tile) ? 0.15 : 0.32);
  for (const cell of cellsFor(tile, 380, 60)) {
    const r = cellRandom(ERA_ID, "field-walls", cell);
    if (r() < 0.45) continue;
    const x0 = tile.tileX(cell * 380 + r() * 100);
    const x1 = x0 + (80 + r() * 200) * tile.scale;
    stoneWall(ctx, x0, x1, (x) => groundAt(tile, x) + H(tile, 0.022), H(tile, 0.006), pal, r);
  }
  for (const cell of cellsFor(tile, 160, 40)) {
    const r = cellRandom(ERA_ID, "field-trees", cell);
    if (r() < 0.72) continue;
    const x = tile.tileX(cell * 160 + r() * 160);
    roundTree(ctx, x, groundAt(tile, x) + 2, H(tile, 0.04 + r() * 0.03), pal, r);
  }
  if (tile.appearance === "day") {
    // The powder smoke of the line hanging low over the field in white banks.
    columns(tile, 22, 90, (column, x) => {
      const k = smokeBank(metreAt(tile, x));
      if (k < 0.05) return;
      dab(ctx, x, groundAt(tile, x) - H(tile, 0.012 + hash1(column, 4) * 0.02), H(tile, 0.04 + hash1(column, 5) * 0.03), [250, 250, 246], 0.32 * k, 0.45);
    });
  } else if (!flare(tile)) {
    for (const cell of cellsFor(tile, 240, 40)) {
      const r = cellRandom(ERA_ID, "field-torches", cell);
      if (r() < 0.55) continue;
      const x = tile.tileX(cell * 240 + r() * 240);
      torchPool(ctx, x, groundAt(tile, x) + H(tile, 0.012 + r() * 0.05), H(tile, 0.0026), pal.torch, 0.8 + r() * 0.4);
    }
  }
  rimGround(tile, pal.rim, flare(tile) ? 0.75 : 0.28);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.3, 11);
}

/* ---------- near: the gun line's bank ---------- */

function paintNear(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.near, pal.nearDark, 0.08);
  const r0 = tileRandom(ERA_ID, "near-texture", tile);
  insideGround(tile, () => {
    scumble(ctx, { x: 0, y: 0, w: tile.width, h: tile.height }, [pal.near, pal.grass, pal.nearDark, pal.grassDark], r0, {
      count: 650,
      length: H(tile, 0.024),
      width: H(tile, 0.004),
      alpha: 0.4,
      angle: -0.2,
      spread: 0.3,
    });
  });
  lightPatches(tile, night(tile) ? pal.rim : pal.grassLight, pal.nearDark, 33, 200, night(tile) ? 0.12 : 0.26);
  for (const cell of cellsFor(tile, 90, 40)) {
    const r = cellRandom(ERA_ID, "near-gabions", cell);
    if (r() < 0.72) continue;
    const start = tile.tileX(cell * 90 + r() * 40);
    const count = 2 + Math.floor(r() * 3);
    const h = H(tile, 0.026 + r() * 0.008);
    for (let k = 0; k < count; k++) {
      const x = start + k * h * 0.66;
      gabion(ctx, x, groundAt(tile, x) + H(tile, 0.006), h, pal, r);
    }
  }
  railFence(ctx, -20, tile.width + 20, (x) => groundAt(tile, x) + H(tile, 0.018), H(tile, 0.024), shade(pal.wicker, 0.55), H(tile, 0.07));
  if (night(tile) && !flare(tile)) {
    for (const cell of cellsFor(tile, 140, 30)) {
      const r = cellRandom(ERA_ID, "near-lanterns", cell);
      if (r() < 0.65) continue;
      const x = tile.tileX(cell * 140 + r() * 140);
      torchPool(ctx, x, groundAt(tile, x) - H(tile, 0.004), H(tile, 0.0038), pal.torch, 1);
    }
  }
  rimGround(tile, pal.rim, flare(tile) ? 0.6 : 0.2);
  applyGrain(ctx, 0, 0, tile.width, tile.height, 0.32, 13);
}

/* ---------- front: long grass ---------- */

function paintFront(tile: TileRequest) {
  const pal = paletteFor(tile.appearance, tile.lighting);
  const { ctx } = tile;
  fillGround(tile, pal.foreground, pal.foreground, 0.05);
  const r0 = tileRandom(ERA_ID, "front-grass", tile);
  ctx.strokeStyle = css(pal.foreground);
  for (let i = 0; i < 420; i++) {
    const x = r0() * tile.width;
    const y = groundAt(tile, x) + 3;
    const h = H(tile, 0.012 + r0() * r0() * 0.06);
    ctx.lineWidth = 1 + r0() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + (r0() - 0.3) * h * 0.4, y - h * 0.6, x + (r0() - 0.1) * h * 0.6, y - h);
    ctx.stroke();
  }
  // Seed heads of the tallest grasses, catching the light.
  for (let i = 0; i < 40; i++) {
    const x = r0() * tile.width;
    const h = H(tile, 0.04 + r0() * 0.04);
    const y = groundAt(tile, x) - h;
    ctx.fillStyle = css(shade(pal.foreground, 1.6));
    ctx.beginPath();
    ctx.ellipse(x, y, h * 0.04, h * 0.13, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = css(pal.foreground);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.1);
    ctx.lineTo(x - h * 0.05, y + h + 4);
    ctx.stroke();
  }
  rimGround(tile, pal.rim, flare(tile) ? 0.35 : 0.06);
}

export const ageOfSailLayers: SideLayer[] = [
  { id: "far", parallax: 0.12, baseline: FAR_BASELINE, headroom: 0.1, contour: farContour, paint: paintFar },
  { id: "country", parallax: 0.32, baseline: 0.652, headroom: 0.11, contour: rolling(5, 420, 0.02), paint: paintCountry },
  { id: "field", parallax: 1, baseline: 0.738, headroom: 0.11, contour: rolling(7, 380, 0.012), paint: paintField },
  { id: "near", parallax: 1.75, baseline: 0.868, headroom: 0.07, contour: rolling(9, 160, 0.016), paint: paintNear, front: true },
  { id: "front", parallax: 2.7, baseline: 0.97, headroom: 0.14, contour: rolling(11, 60, 0.02), paint: paintFront, front: true },
];
