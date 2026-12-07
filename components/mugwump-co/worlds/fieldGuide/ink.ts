import { noise1, scatter } from "./noise";

/*
 * Pen and brush. Every line on the page goes through `inkLine`, which lets
 * the nib wander a little off the true path and swell and thin as a dip pen
 * does; every patch of colour goes through `wash`, which lays several thin,
 * slightly shifted coats so the edges bleed and the pigment pools at the rim.
 */

export type Pt = { x: number; y: number };

export type Pen = {
  color: string;
  width: number;
  /** How far, in pixels, the nib strays from the true path. */
  wobble?: number;
  seed?: number;
  /** Thin the line at both ends, as a stroke that starts and lifts off. */
  taper?: boolean;
  alpha?: number;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function pathLength(points: Pt[]): number {
  let length = 0;
  for (let i = 1; i < points.length; i++) length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return length;
}

/** The path with a point every `step` pixels, so wobble and width change at an even pace. */
export function resample(points: Pt[], step: number): Pt[] {
  if (points.length < 2) return points.slice();
  const out: Pt[] = [points[0]];
  let carried = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    let at = step - carried;
    while (at <= seg) {
      out.push({ x: lerp(a.x, b.x, at / seg), y: lerp(a.y, b.y, at / seg) });
      at += step;
    }
    carried = seg - (at - step);
  }
  const last = points[points.length - 1];
  const tail = out[out.length - 1];
  if (tail.x !== last.x || tail.y !== last.y) out.push(last);
  return out;
}

/** The first `fraction` of a path by length: a line still being drawn. */
export function partOf(points: Pt[], fraction: number): Pt[] {
  if (fraction >= 1) return points;
  if (fraction <= 0 || points.length < 2) return [];
  const wanted = pathLength(points) * fraction;
  const out: Pt[] = [points[0]];
  let walked = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (walked + seg >= wanted) {
      const t = seg === 0 ? 0 : (wanted - walked) / seg;
      out.push({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) });
      return out;
    }
    walked += seg;
    out.push(b);
  }
  return out;
}

/**
 * Draws one pen stroke as a filled ribbon: the centre line strays by up to
 * `wobble`, and the width breathes along the stroke.
 */
export function inkLine(ctx: CanvasRenderingContext2D, points: Pt[], pen: Pen): void {
  if (points.length < 2) return;
  const seed = pen.seed ?? 1;
  const wobble = pen.wobble ?? 0.8;
  const step = Math.max(1.5, pen.width * 0.9);
  const path = resample(points, step);
  const total = (path.length - 1) * step;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < path.length; i++) {
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    let nx = -(next.y - prev.y);
    let ny = next.x - prev.x;
    const n = Math.hypot(nx, ny) || 1;
    nx /= n;
    ny /= n;
    const s = i * step;
    const drift = noise1(s / 42, seed) * wobble;
    const swell = 0.72 + 0.28 * noise1(s / 23, seed + 9);
    const ends = pen.taper ? Math.min(1, Math.sqrt(Math.min(s, total - s) / Math.max(6, pen.width * 3)) + 0.18) : 1;
    const half = (pen.width * swell * Math.min(1, ends)) / 2;
    const cx = path[i].x + nx * drift;
    const cy = path[i].y + ny * drift;
    left.push({ x: cx + nx * half, y: cy + ny * half });
    right.push({ x: cx - nx * half, y: cy - ny * half });
  }
  ctx.save();
  ctx.globalAlpha *= pen.alpha ?? 1;
  ctx.fillStyle = pen.color;
  ctx.beginPath();
  ctx.moveTo(left[0].x, left[0].y);
  for (const p of left) ctx.lineTo(p.x, p.y);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
  ctx.closePath();
  ctx.fill();
  // Round the nib at both ends.
  const r0 = Math.hypot(left[0].x - right[0].x, left[0].y - right[0].y) / 2;
  const k = left.length - 1;
  const r1 = Math.hypot(left[k].x - right[k].x, left[k].y - right[k].y) / 2;
  ctx.beginPath();
  ctx.arc((left[0].x + right[0].x) / 2, (left[0].y + right[0].y) / 2, r0, 0, Math.PI * 2);
  ctx.arc((left[k].x + right[k].x) / 2, (left[k].y + right[k].y) / 2, r1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------- Shapes ---------- */

export function bezier(p0: Pt, c1: Pt, c2: Pt, p1: Pt, segments = 24): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const u = 1 - t;
    out.push({
      x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p1.x,
      y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p1.y,
    });
  }
  return out;
}

/** An elliptical arc; angles in radians, screen orientation (y down). */
export function arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, segments = 48): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = lerp(from, to, i / segments);
    out.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return out;
}

/** A closed, lumpy loop: ponds, stones, leaves of moss. */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: number, lumpiness = 0.18, segments = 64): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    // Noise sampled round a circle so the loop closes without a seam.
    const k = 1 + lumpiness * noise1(Math.cos(a) * 1.7 + 5 + Math.sin(a) * 1.3, seed) + lumpiness * 0.5 * noise1(a * 3, seed + 3) * Math.sin(a / 2);
    out.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k });
  }
  return out;
}

export function tracePath(ctx: CanvasRenderingContext2D, points: Pt[]): void {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

/* ---------- Washes ---------- */

export type WashOptions = {
  alpha: number;
  /** How far, in pixels, each coat strays from the shape: the bleed. */
  bleed: number;
  seed: number;
  coats?: number;
  /** Extra pigment pooled along the rim, as a fraction of `alpha`. */
  rim?: number;
};

/** Thin coats of transparent colour, each a little off the last, with pigment gathered at the rim. */
export function wash(ctx: CanvasRenderingContext2D, shape: Pt[], color: string, options: WashOptions): void {
  const coats = options.coats ?? 3;
  const rand = scatter(options.seed);
  ctx.save();
  ctx.fillStyle = color;
  for (let c = 0; c < coats; c++) {
    const seed = options.seed + c * 17;
    const shifted = shape.map((p, i) => ({
      x: p.x + noise1(i * 0.21 + c * 3.1, seed) * options.bleed + (rand() - 0.5) * options.bleed * 0.25,
      y: p.y + noise1(i * 0.19 + c * 5.7, seed + 1) * options.bleed + (rand() - 0.5) * options.bleed * 0.25,
    }));
    ctx.globalAlpha = options.alpha / coats;
    tracePath(ctx, shifted);
    ctx.fill();
  }
  const rim = options.rim ?? 0.5;
  if (rim > 0) {
    ctx.globalAlpha = options.alpha * rim;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1, options.bleed * 0.35);
    ctx.lineJoin = "round";
    tracePath(ctx, shape);
    ctx.stroke();
  }
  ctx.restore();
}

/** A hex colour with an alpha, so gradients fade to the same hue rather than to grey. */
export function rgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** A soft round glow, for fireflies, lit cells and glowing ink. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string, alpha: number): void {
  if (radius <= 0 || alpha <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, rgba(color, 1));
  g.addColorStop(0.35, rgba(color, 0.45));
  g.addColorStop(1, rgba(color, 0));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const scratchPool = new Map<string, HTMLCanvasElement>();

/**
 * A cleared offscreen canvas the size of `like`, kept between frames under
 * `name` so effects that need a layer don't allocate one every frame. Its
 * context comes back in the caller's transform.
 */
export function scratchLayer(name: string, like: CanvasRenderingContext2D): CanvasRenderingContext2D {
  let canvas = scratchPool.get(name);
  if (!canvas) {
    canvas = document.createElement("canvas");
    scratchPool.set(name, canvas);
  }
  if (canvas.width !== like.canvas.width || canvas.height !== like.canvas.height) {
    canvas.width = like.canvas.width;
    canvas.height = like.canvas.height;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(like.getTransform());
  return ctx;
}

/** Copies a layer onto `ctx` pixel for pixel. */
export function stamp(ctx: CanvasRenderingContext2D, layer: CanvasRenderingContext2D, alpha = 1) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.drawImage(layer.canvas, 0, 0);
  ctx.restore();
}
