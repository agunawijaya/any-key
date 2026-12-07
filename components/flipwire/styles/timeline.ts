/*
 * Small helpers every style uses to turn the scene clock into motion.
 */

export const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

/** 0 before `start`, 1 after `start + duration`, eased in between. */
export const progress = (time: number, start: number, duration: number) => clamp01((time - start) / duration);

export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Overshoots a little and settles: a lever snapping home. */
export const easeOutBack = (t: number) => {
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** A cubic Bézier, evaluated: for sparks running along a wire. */
export type Cubic = [number, number, number, number, number, number, number, number];

export function pointOn([x0, y0, x1, y1, x2, y2, x3, y3]: Cubic, t: number) {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return { x: a * x0 + b * x1 + c * x2 + d * x3, y: a * y0 + b * y1 + c * y2 + d * y3 };
}

export const cubicPath = ([x0, y0, x1, y1, x2, y2, x3, y3]: Cubic) => `M${x0} ${y0}C${x1} ${y1} ${x2} ${y2} ${x3} ${y3}`;

/**
 * A filament's flicker: a fixed pattern of on and off, so the same moment
 * always looks the same (hero frames, tests).
 */
export function flicker(t: number, seed = 0): number {
  const pattern = [1, 0, 0.7, 0, 0, 1, 0.3, 1, 0, 0.9, 1, 0.6, 1];
  const i = Math.floor(clamp01(t) * (pattern.length - 1) + seed) % pattern.length;
  return pattern[i];
}

/** A slow breathing value between 0 and 1. */
export const breathe = (time: number, period: number, phase = 0) => 0.5 + 0.5 * Math.sin(((time / period) * 2 + phase) * Math.PI);
