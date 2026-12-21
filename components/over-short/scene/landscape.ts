import { createRng } from "@/lib/kit/rng";
import { css, type Rgb } from "./color";
import { fbm1, hash1, smoothstep } from "./noise";
import { dab } from "./paint";
import type { TileRequest } from "./side";

/*
 * Geometry every era's side-view land needs: which cells of a layer reach
 * into a tile, where the ground line is, the land's outline, and fills that
 * follow it. Every feature is placed from a hash of its cell, so a tile
 * paints the same things wherever and whenever it is painted.
 */

/** The random stream for one cell of one layer of one era: same cell, same feature. */
export const cellRandom = (era: string, layer: string, cell: number) => createRng(`${era}/${layer}/${cell}`).float;

/** A random stream for a whole tile, for texture that need not join across tiles. */
export const tileRandom = (era: string, layer: string, tile: TileRequest) => createRng(`${era}/${layer}/${Math.round(tile.u0)}`).float;

/** Every cell of `size` metres that can reach into the tile, with `margin` metres of overhang. */
export function cellsFor(tile: TileRequest, size: number, margin: number) {
  const cells: number[] = [];
  for (let c = Math.floor((tile.u0 - margin) / size); c <= Math.floor((tile.u1 + margin) / size); c++) cells.push(c);
  return cells;
}

/** Tile y of the ground line at tile x. */
export const groundAt = (tile: TileRequest, x: number) => tile.contourY(tile.u0 + x / tile.scale) - tile.top;

/** A share of the view's height in pixels. */
export const H = (tile: TileRequest, share: number) => tile.viewHeight * share;

/** Layer metre at tile x. */
export const metreAt = (tile: TileRequest, x: number) => tile.u0 + x / tile.scale;

/** The land's outline as a path: the ground line across the tile, closed along the bottom. */
export function groundPath(tile: TileRequest, lift = 0) {
  const path = new Path2D();
  path.moveTo(-4, tile.height + 4);
  for (let x = -4; x <= tile.width + 4; x += 3) path.lineTo(x, groundAt(tile, x) - lift);
  path.lineTo(tile.width + 4, tile.height + 4);
  path.closePath();
  return path;
}

/** Paints inside the land only: whatever `paint` draws is clipped to below the ground line. */
export function insideGround(tile: TileRequest, paint: () => void) {
  tile.ctx.save();
  tile.ctx.clip(groundPath(tile));
  paint();
  tile.ctx.restore();
}

/** World-aligned columns `pixels` wide: calls `each` with a column's number and its tile x, `margin` pixels past both edges. */
export function columns(tile: TileRequest, pixels: number, margin: number, each: (column: number, x: number) => void) {
  const step = pixels / tile.scale;
  const first = Math.floor((tile.u0 - margin / tile.scale) / step);
  const last = Math.ceil((tile.u1 + margin / tile.scale) / step);
  for (let column = first; column <= last; column++) each(column, tile.tileX(column * step));
}

/**
 * The land's body: lit at the top and darker `depth` of the view below it,
 * following the ground line column by column. The columns are counted from
 * the world, not from the tile, so two tiles side by side agree to the pixel.
 */
export function fillGround(tile: TileRequest, top: Rgb, bottom: Rgb, depth = 0.12) {
  const { ctx } = tile;
  const width = 6;
  insideGround(tile, () => {
    columns(tile, width, width, (_, x) => {
      const crest = groundAt(tile, x + width / 2) - H(tile, 0.02);
      const g = ctx.createLinearGradient(0, crest, 0, crest + H(tile, depth));
      g.addColorStop(0, css(top));
      g.addColorStop(1, css(bottom));
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, width + 0.6, tile.height);
    });
  });
}

/** A thin line of light (or of shadow) along the top of the land. */
export function rimGround(tile: TileRequest, color: Rgb, alpha: number, width = 1.2) {
  const { ctx } = tile;
  ctx.save();
  ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = width;
  ctx.beginPath();
  for (let x = -2; x <= tile.width + 2; x += 3) {
    const y = groundAt(tile, x) + width / 2;
    if (x === -2) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** A veil of colour over everything already painted in the tile, so a distant layer sits back towards the sky. */
export function veil(tile: TileRequest, color: Rgb, alpha: number) {
  const { ctx } = tile;
  ctx.save();
  ctx.fillStyle = css(color, alpha);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillRect(0, 0, tile.width, tile.height);
  ctx.restore();
}

/** Broad soft patches of light and shade lying across the land, locked to the world so tiles agree. */
export function lightPatches(tile: TileRequest, light: Rgb, shadow: Rgb, seed: number, length: number, strength: number) {
  const { ctx } = tile;
  insideGround(tile, () => {
    columns(tile, 36, 120, (_, x) => {
      const u = metreAt(tile, x);
      const n = fbm1(u / length, seed, 3);
      const y = groundAt(tile, x) + H(tile, 0.012 + (fbm1(u / (length * 0.6), seed + 9, 2) * 0.5 + 0.5) * 0.04);
      if (n > 0.15) dab(ctx, x, y, H(tile, 0.07), light, strength * smoothstep(0.15, 0.6, n), 0.22);
      else if (n < -0.15) dab(ctx, x, y, H(tile, 0.08), shadow, strength * 0.9 * smoothstep(-0.15, -0.6, n), 0.22);
    });
  });
}

/**
 * Low mist (or smoke, or dust) lying in the hollow at the foot of a layer,
 * thick in some stretches and gone in others. `era` keeps one era's mist
 * from lying exactly where another's does.
 */
export function hollowMist(tile: TileRequest, era: string, color: Rgb, seed: number, alpha: number) {
  const { ctx } = tile;
  const shift = createRng(`${era}/mist/${seed}`).float() * 4000;
  insideGround(tile, () => {
    columns(tile, 48, 160, (column, x) => {
      const thick = smoothstep(-0.1, 0.5, fbm1((metreAt(tile, x) + shift) / 500, seed, 3));
      if (thick < 0.05) return;
      dab(ctx, x, groundAt(tile, x) + H(tile, 0.045 + hash1(column, seed) * 0.03), H(tile, 0.09 + hash1(column, seed + 1) * 0.08), color, alpha * thick, 0.16);
    });
  });
}

/** A gently rolling contour for a layer: fractal noise, `amplitude` a share of the view's height. */
export const rolling = (seed: number, length: number, amplitude: number) => (u: number) => fbm1(u / length, seed, 4) * amplitude;
