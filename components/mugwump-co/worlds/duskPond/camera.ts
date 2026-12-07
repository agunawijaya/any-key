import type { Cell } from "@/lib/mugwump-co/grid";
import type { Pt } from "../fieldGuide/ink";
import type { PageLayout } from "../fieldGuide/layout";

/*
 * The pond seen from a little above its south bank, looking north into the
 * low sun. The hunting ground lies flat on the water as a trapezoid: rows
 * shrink and crowd together as they go away, as through a camera, but only
 * mildly, so the far squares stay easy to point at.
 *
 * Ground points are in scenery units, 0 to 10 across and 0 (the near, south
 * edge) to 10 (the far, north edge), whatever the grid; heights are in the
 * same units. A point at depth `sy` is `z = 1 + k·sy/10` times farther than
 * the near edge, and the screen follows `1/z`.
 */

export type PondCamera = {
  layout: PageLayout;
  size: number;
  /** The screen x of the ground's centre line. */
  cx: number;
  nearY: number;
  farY: number;
  /** How much farther the far edge is than the near one, less one. */
  k: number;
  /** Pixels per unit across, at the near edge. */
  across: number;
  /** The screen y where the ground plane would meet the sky. */
  vanish: number;
  depth: number;
  /** Where the far shore meets the water, on screen. */
  shoreY: number;
  /** The sun by day, the moon by night. */
  orb: Pt;
  /** True when the canvas shows only the hunting ground (the Hall's card). */
  mapOnly: boolean;
};

/**
 * How the ground is tilted for each grid. The classic 10 by 10 is seen at a
 * real slant; the bigger grids are seen more from above (the far rows shrink
 * less and the ground fills more of the height), so their farthest squares
 * stay at least about 70% of the nearest and big enough to point at.
 * `rise` and `wide` are the ground's height and near width over the page's
 * map side; `near` is where its near edge sits, below the map's top.
 */
const TILTS: Record<number, { k: number; rise: number; wide: number; near: number }> = {
  10: { k: 0.4, rise: 0.64, wide: 1.12, near: 0.97 },
  15: { k: 0.2, rise: 0.9, wide: 1.1, near: 0.99 },
  20: { k: 0.12, rise: 1.1, wide: 1.12, near: 1.0 },
};

export function pondCamera(layout: PageLayout, size: number, mapOnly: boolean): PondCamera {
  const side = layout.mapSide;
  const tilt = TILTS[size] ?? TILTS[10];
  const k = tilt.k;
  const nearY = mapOnly ? layout.height * 0.94 : layout.mapY + side * tilt.near;
  const rise = mapOnly ? layout.height * 0.6 : side * tilt.rise;
  const farY = nearY - rise;
  const nearWidth = mapOnly ? Math.min(layout.width * 0.86, rise * 1.75) : side * tilt.wide;
  const cx = mapOnly ? layout.width / 2 : layout.mapX + side * 0.47;
  const depth = (rise * (1 + k)) / k;
  const shoreY = farY - (mapOnly ? layout.height * 0.08 : side * 0.085);
  return {
    layout,
    size,
    cx,
    nearY,
    farY,
    k,
    across: nearWidth / 10,
    vanish: nearY - depth,
    depth,
    shoreY,
    orb: { x: cx - side * 0.07, y: shoreY - side * (mapOnly ? 0.1 : 0.19) },
    mapOnly,
  };
}

const zAt = (cam: PondCamera, sy: number) => 1 + (cam.k * sy) / 10;

/** A ground point (and a height above the water) on the screen. */
export function project(cam: PondCamera, sx: number, sy: number, h = 0): Pt {
  const z = zAt(cam, sy);
  return { x: cam.cx + ((sx - 5) * cam.across) / z, y: cam.vanish + cam.depth / z - (h * cam.across) / z };
}

/** Pixels per scenery unit across, at a depth: how big things are drawn there. */
export const scaleAt = (cam: PondCamera, sy: number) => cam.across / zAt(cam, sy);

/** How flat a circle on the water looks at a depth: its height over its width. */
export const squashAt = (cam: PondCamera, sy: number) => (cam.depth * cam.k) / 10 / (cam.across * zAt(cam, sy));

/** The depth (scenery units) at a screen y. */
export const depthAtY = (cam: PondCamera, y: number) => ((cam.depth / Math.max(1e-3, y - cam.vanish) - 1) * 10) / cam.k;

/** The square under a screen point, or null off the hunting ground. */
export function cellUnder(cam: PondCamera, x: number, y: number): Cell | null {
  if (y <= cam.vanish) return null;
  const g = unproject(cam, x, y);
  const gx = Math.floor((g.sx * cam.size) / 10);
  const gy = Math.floor((g.sy * cam.size) / 10);
  if (gx < 0 || gy < 0 || gx >= cam.size || gy >= cam.size) return null;
  return { x: gx, y: gy };
}

/** The ground point under a screen point (it may lie off the hunting ground). */
export function unproject(cam: PondCamera, x: number, y: number): { sx: number; sy: number } {
  const z = cam.depth / Math.max(1e-3, y - cam.vanish);
  return { sx: 5 + ((x - cam.cx) * z) / cam.across, sy: ((z - 1) * 10) / cam.k };
}

/** A grid line position in scenery units. */
export const toUnits = (cam: PondCamera, g: number) => (g * 10) / cam.size;

/** The centre of a cell, as a ground point. */
export const cellGround = (cam: PondCamera, cell: Cell) => ({ sx: toUnits(cam, cell.x + 0.5), sy: toUnits(cam, cell.y + 0.5) });

/** The centre of a cell on the screen. */
export function cellPoint(cam: PondCamera, cell: Cell, h = 0): Pt {
  const g = cellGround(cam, cell);
  return project(cam, g.sx, g.sy, h);
}

/** A cell's four corners on the screen, clockwise from the near left. */
export function cellQuad(cam: PondCamera, cell: Cell, inset = 0): Pt[] {
  const a = toUnits(cam, cell.x) + inset;
  const b = toUnits(cam, cell.x + 1) - inset;
  const c = toUnits(cam, cell.y) + inset;
  const d = toUnits(cam, cell.y + 1) - inset;
  return [project(cam, a, c), project(cam, a, d), project(cam, b, d), project(cam, b, c)];
}

/** A circle on the water, as points round it. */
export function groundCircle(cam: PondCamera, sx: number, sy: number, r: number, steps = 96, from = 0, to = Math.PI * 2): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    out.push(project(cam, sx + Math.cos(a) * r, sy + Math.sin(a) * r));
  }
  return out;
}

/** The hunting ground's outline on the screen. */
export const groundQuad = (cam: PondCamera): Pt[] => [project(cam, 0, 0), project(cam, 0, 10), project(cam, 10, 10), project(cam, 10, 0)];
