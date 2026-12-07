import { planeTransform, vec, type Camera, type Vec3 } from "../scene/camera";

/*
 * Drawing helpers the rec room and the space station share. A polygon traced
 * through its projected corners is exact in perspective (straight edges stay
 * straight); only what is painted inside a plane with `inPlane` is the
 * plane's affine approximation, so planes drawn that way are kept small.
 */

export type Ctx = CanvasRenderingContext2D;

/** Trace a path through world points, closed unless told otherwise. */
export function trace(ctx: Ctx, camera: Camera, points: readonly Vec3[], close = true) {
  ctx.beginPath();
  points.forEach((p, i) => {
    const q = camera.project(p);
    if (i === 0) ctx.moveTo(q.x, q.y);
    else ctx.lineTo(q.x, q.y);
  });
  if (close) ctx.closePath();
}

/** Fill a world polygon in one colour or gradient. */
export function fillPoly(ctx: Ctx, camera: Camera, points: readonly Vec3[], fill: string | CanvasGradient) {
  trace(ctx, camera, points);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** A rectangle standing upright and facing the thrower, at depth `z`. */
export const facing = (x0: number, y0: number, x1: number, y1: number, z: number): Vec3[] => [vec(x0, y0, z), vec(x1, y0, z), vec(x1, y1, z), vec(x0, y1, z)];

/** A level rectangle (a shelf, a ceiling) at height `y`. */
export const level = (x0: number, z0: number, x1: number, z1: number, y: number): Vec3[] => [vec(x0, y, z0), vec(x1, y, z0), vec(x1, y, z1), vec(x0, y, z1)];

/** A rectangle in a side wall at `x`, running back from `z0` to `z1`. */
export const sideways = (z0: number, y0: number, z1: number, y1: number, x: number): Vec3[] => [vec(x, y0, z0), vec(x, y0, z1), vec(x, y1, z1), vec(x, y1, z0)];

/**
 * Draw in a small plane's own units, metres: `draw` gets canvas x along
 * `axisX` and canvas y down `axisY` (so +y on the canvas is down the wall).
 */
export function inPlane(ctx: Ctx, camera: Camera, dpr: number, centre: Vec3, draw: () => void, axisX: Vec3 = vec(1, 0, 0), axisY: Vec3 = vec(0, 1, 0)) {
  ctx.save();
  planeTransform(ctx, camera, centre, axisX, axisY, dpr);
  draw();
  ctx.restore();
}

/** A soft round glow, added to what is underneath. `rgb` is "r,g,b". */
export function glow(ctx: Ctx, x: number, y: number, radius: number, rgb: string, alpha: number) {
  if (radius <= 0.5 || alpha <= 0.002) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.35, `rgba(${rgb},${alpha * 0.4})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

const channels = (hex: string) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Blend two #rrggbb colours; t = 0 is `a`, 1 is `b`. */
export function mixHex(a: string, b: string, t: number): string {
  const ca = channels(a);
  const cb = channels(b);
  const k = Math.max(0, Math.min(1, t));
  return `#${ca.map((c, i) => Math.round(c + (cb[i] - c) * k).toString(16).padStart(2, "0")).join("")}`;
}

/** A #rrggbb colour as "r,g,b", for `glow` and rgba() strings. */
export const rgbOf = (hex: string) => channels(hex).join(",");

/** A repeatable number in [0, 1) for any number: the same seed gives the same speck, plank or star every frame. */
export function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** 0 to 1 and back, smoothly, as x runs from a to b. */
export function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** A canvas of its own, for a sprite or a texture drawn once and reused. */
export function offscreen(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d")!];
}

type Point = { x: number; y: number };

/** The convex hull of points on the screen (monotone chain). */
export function convexHull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const turn = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: Point[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && turn(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: Point[] = [];
  for (const p of sorted.reverse()) {
    while (upper.length >= 2 && turn(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
