import { arc, bezier, blob, glow, inkLine, partOf, pathLength, wash, type Pt } from "./ink";
import type { FieldPalette } from "./palette";

/*
 * The creatures as a naturalist would draw them: a list of pen strokes in
 * the order the pen makes them, and the washes laid in afterwards. The same
 * drawing serves the map (small, finished), the find moment and the journal,
 * where the strokes are drawn one after another as if by a hand.
 *
 * Coordinates are local: 100 units is about one creature tall, y grows
 * downwards, and (0, 0) is where the creature meets the water or the ground.
 */

export type Stroke = {
  points: Pt[];
  /** Pen width, in local units. */
  width: number;
  soft?: boolean;
  /** Filled solid with ink: eyes and noses. */
  solid?: boolean;
};

export type Patch = { shape: Pt[]; pigment: Pigment; alpha: number };

export type Pigment = "fur" | "furLight" | "ear" | "leaf" | "band" | "water" | "eye";

export type Drawing = {
  strokes: Stroke[];
  patches: Patch[];
  /** Where the cheeks blush, in local units. */
  blush: Pt[];
  /** Highlights in the eyes, painted after the ink. */
  sparkles: { at: Pt; r: number }[];
};

export type CreatureColours = Record<Pigment, string>;

/* ---------- The mugwump: round, mossy, all ears, peeking out of the water ---------- */

function mugwumpDrawing(): Drawing {
  const strokes: Stroke[] = [];
  const patches: Patch[] = [];
  const dome = arc(0, 6, 50, 60, Math.PI, Math.PI * 2, 50);
  const ear = (side: 1 | -1) => {
    const s = (p: Pt) => ({ x: p.x * side, y: p.y });
    const upper = bezier(s({ x: -30, y: -40 }), s({ x: -62, y: -66 }), s({ x: -104, y: -56 }), s({ x: -118, y: -24 }), 20);
    const lower = bezier(s({ x: -118, y: -24 }), s({ x: -98, y: -8 }), s({ x: -66, y: -6 }), s({ x: -44, y: -18 }), 20);
    const innerUp = bezier(s({ x: -38, y: -34 }), s({ x: -62, y: -52 }), s({ x: -94, y: -46 }), s({ x: -106, y: -26 }), 16);
    const innerLow = bezier(s({ x: -106, y: -26 }), s({ x: -90, y: -16 }), s({ x: -66, y: -14 }), s({ x: -46, y: -22 }), 16);
    return { outline: [...upper, ...lower.slice(1)], inner: [...innerUp, ...innerLow.slice(1)] };
  };
  const left = ear(1);
  const right = ear(-1);
  const water = [...dome, { x: 50, y: 6 }, { x: -50, y: 6 }];

  patches.push({ shape: [...left.outline, { x: -40, y: -30 }], pigment: "fur", alpha: 0.75 });
  patches.push({ shape: [...right.outline, { x: 40, y: -30 }], pigment: "fur", alpha: 0.75 });
  patches.push({ shape: left.inner, pigment: "ear", alpha: 0.8 });
  patches.push({ shape: right.inner, pigment: "ear", alpha: 0.8 });
  patches.push({ shape: water, pigment: "fur", alpha: 0.8 });
  patches.push({ shape: blob(0, -8, 30, 26, 5, 0.08, 30), pigment: "furLight", alpha: 0.7 });
  patches.push({ shape: blob(-6, -58, 20, 7, 9, 0.3, 24), pigment: "leaf", alpha: 0.75 });
  patches.push({ shape: blob(12, -55, 14, 6, 11, 0.3, 24), pigment: "leaf", alpha: 0.65 });

  // The order a hand would draw it: head, ears, face, then the details.
  strokes.push({ points: dome, width: 2.6 });
  strokes.push({ points: left.outline, width: 2.4 });
  strokes.push({ points: right.outline, width: 2.4 });
  strokes.push({ points: left.inner, width: 1.3, soft: true });
  strokes.push({ points: right.inner, width: 1.3, soft: true });
  for (const x of [-19, 19]) {
    strokes.push({ points: blob(x, -16, 10.5, 11.5, x + 40, 0.02, 24), width: 1.6, solid: true });
    strokes.push({ points: arc(x, -17, 15, 15, Math.PI * 1.15, Math.PI * 1.85, 12), width: 1.6 });
  }
  strokes.push({ points: blob(0, -2, 5, 3.5, 3, 0.05, 14), width: 1.2, solid: true });
  strokes.push({ points: [...bezier({ x: -7, y: 4 }, { x: -5, y: 8 }, { x: -1, y: 8 }, { x: 0, y: 5 }, 8), ...bezier({ x: 0, y: 5 }, { x: 1, y: 8 }, { x: 5, y: 8 }, { x: 7, y: 4 }, 8)], width: 1.3 });
  // Moss: little scallops along the crown.
  for (let k = 0; k < 7; k++) {
    const a = Math.PI * 1.22 + k * 0.095 * Math.PI;
    const x = Math.cos(a) * 52;
    const y = 6 + Math.sin(a) * 62;
    strokes.push({ points: arc(x, y, 6, 4, a - 1.4, a + 1.4, 10), width: 1.2, soft: true });
  }
  // A sprout: the mugwump's one vanity.
  strokes.push({ points: bezier({ x: 2, y: -54 }, { x: 0, y: -64 }, { x: 6, y: -72 }, { x: 4, y: -80 }, 10), width: 1.5 });
  strokes.push({ points: [...bezier({ x: 4, y: -76 }, { x: -6, y: -86 }, { x: -18, y: -84 }, { x: -20, y: -78 }, 10), ...bezier({ x: -20, y: -78 }, { x: -12, y: -72 }, { x: -2, y: -72 }, { x: 4, y: -76 }, 10)], width: 1.3 });
  strokes.push({ points: [...bezier({ x: 5, y: -78 }, { x: 12, y: -90 }, { x: 24, y: -90 }, { x: 26, y: -84 }, 10), ...bezier({ x: 26, y: -84 }, { x: 18, y: -78 }, { x: 10, y: -76 }, { x: 5, y: -78 }, 10)], width: 1.3 });
  patches.push({ shape: [...bezier({ x: 4, y: -76 }, { x: -6, y: -86 }, { x: -18, y: -84 }, { x: -20, y: -78 }, 10), ...bezier({ x: -20, y: -78 }, { x: -12, y: -72 }, { x: -2, y: -72 }, { x: 4, y: -76 }, 10)], pigment: "leaf", alpha: 0.9 });
  patches.push({ shape: [...bezier({ x: 5, y: -78 }, { x: 12, y: -90 }, { x: 24, y: -90 }, { x: 26, y: -84 }, 10), ...bezier({ x: 26, y: -84 }, { x: 18, y: -78 }, { x: 10, y: -76 }, { x: 5, y: -78 }, 10)], pigment: "leaf", alpha: 0.9 });
  // Paws resting on the surface.
  for (const side of [-1, 1]) {
    const cx = side * 30;
    strokes.push({ points: arc(cx, 6, 10, 8, Math.PI, Math.PI * 2, 14), width: 1.8 });
    for (const t of [-4, 0, 4]) strokes.push({ points: [{ x: cx + t, y: 0 }, { x: cx + t * 1.1, y: 5 }], width: 1, soft: true });
    patches.push({ shape: arc(cx, 6, 10, 8, Math.PI, Math.PI * 2, 14), pigment: "furLight", alpha: 0.8 });
  }
  // Fur along the flanks.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const y = -30 + k * 11;
      const x = side * (40 - k * 1.5);
      strokes.push({ points: bezier({ x, y }, { x: x + side * 4, y: y + 3 }, { x: x + side * 4, y: y + 6 }, { x: x + side * 1, y: y + 9 }, 6), width: 1, soft: true });
    }
  }
  return {
    strokes,
    patches,
    blush: [
      { x: -32, y: -3 },
      { x: 32, y: -3 },
    ],
    sparkles: [
      { at: { x: -15, y: -20 }, r: 3.6 },
      { at: { x: -22, y: -11 }, r: 1.6 },
      { at: { x: 23, y: -20 }, r: 3.6 },
      { at: { x: 16, y: -11 }, r: 1.6 },
    ],
  };
}

/* ---------- The hurkle: a quick, long-tailed burrower with a striped tail ---------- */

function hurkleDrawing(): Drawing {
  const strokes: Stroke[] = [];
  const patches: Patch[] = [];
  const back = bezier({ x: -40, y: -22 }, { x: -30, y: -48 }, { x: 10, y: -52 }, { x: 30, y: -40 }, 20);
  const headTop = bezier({ x: 30, y: -40 }, { x: 40, y: -54 }, { x: 58, y: -48 }, { x: 70, y: -32 }, 16);
  const headLow = bezier({ x: 70, y: -32 }, { x: 62, y: -24 }, { x: 46, y: -22 }, { x: 36, y: -24 }, 12);
  const belly = bezier({ x: 36, y: -24 }, { x: 20, y: -12 }, { x: -20, y: -8 }, { x: -40, y: -22 }, 20);
  const body = [...back, ...headTop.slice(1), ...headLow.slice(1), ...belly.slice(1)];
  patches.push({ shape: body, pigment: "fur", alpha: 0.8 });
  patches.push({ shape: blob(0, -18, 26, 6, 21, 0.1, 24), pigment: "furLight", alpha: 0.7 });

  // The tail: a long sweep up and over, banded light and dark.
  const spine = bezier({ x: -38, y: -26 }, { x: -86, y: -30 }, { x: -110, y: -86 }, { x: -76, y: -108 }, 40);
  const curl = bezier({ x: -76, y: -108 }, { x: -58, y: -118 }, { x: -44, y: -100 }, { x: -56, y: -90 }, 16);
  const centre = [...spine, ...curl.slice(1)];
  const edges = { left: [] as Pt[], right: [] as Pt[] };
  centre.forEach((p, i) => {
    const prev = centre[Math.max(0, i - 1)];
    const next = centre[Math.min(centre.length - 1, i + 1)];
    let nx = -(next.y - prev.y);
    let ny = next.x - prev.x;
    const n = Math.hypot(nx, ny) || 1;
    nx /= n;
    ny /= n;
    const t = i / (centre.length - 1);
    const half = 10 * (1 - 0.6 * t) + 2 * Math.sin(t * Math.PI);
    edges.left.push({ x: p.x + nx * half, y: p.y + ny * half });
    edges.right.push({ x: p.x - nx * half, y: p.y - ny * half });
  });
  patches.push({ shape: [...edges.left, ...edges.right.slice().reverse()], pigment: "furLight", alpha: 0.85 });
  const bands = 7;
  for (let b = 0; b < bands; b++) {
    const from = Math.floor(((b + 0.25) / bands) * (centre.length - 1));
    const to = Math.floor(((b + 0.7) / bands) * (centre.length - 1));
    patches.push({ shape: [...edges.left.slice(from, to + 1), ...edges.right.slice(from, to + 1).reverse()], pigment: "band", alpha: 0.9 });
  }

  strokes.push({ points: back, width: 2.4 });
  strokes.push({ points: [...headTop, ...headLow.slice(1)], width: 2.4 });
  strokes.push({ points: belly, width: 2.2 });
  strokes.push({ points: edges.left, width: 2 });
  strokes.push({ points: edges.right, width: 2 });
  for (let b = 0; b < bands; b++) {
    for (const at of [0.25, 0.7]) {
      const i = Math.floor(((b + at) / bands) * (centre.length - 1));
      strokes.push({ points: [edges.left[i], edges.right[i]], width: 1.1, soft: true });
    }
  }
  // Ear, eye, nose and whiskers.
  strokes.push({ points: arc(40, -46, 7, 8, Math.PI * 0.9, Math.PI * 2.1, 14), width: 1.8 });
  patches.push({ shape: blob(40, -47, 5, 6, 31, 0.05, 14), pigment: "ear", alpha: 0.8 });
  strokes.push({ points: blob(52, -38, 4.2, 4.6, 33, 0.02, 14), width: 1.2, solid: true });
  strokes.push({ points: blob(70, -32, 3, 2.6, 35, 0.02, 10), width: 1, solid: true });
  for (const [dy, len] of [
    [-3, 18],
    [0, 20],
    [3, 16],
  ]) {
    strokes.push({ points: bezier({ x: 64, y: -30 + dy }, { x: 70, y: -31 + dy * 1.5 }, { x: 76, y: -31 + dy * 2 }, { x: 64 + len, y: -30 + dy * 2.6 }, 6), width: 0.8, soft: true });
  }
  // Legs mid-stride: front reaching, back pushing off.
  const leg = (from: Pt, knee: Pt, foot: Pt) => {
    strokes.push({ points: bezier(from, knee, knee, foot, 10), width: 2 });
    strokes.push({ points: [foot, { x: foot.x + 6, y: foot.y + 0.5 }], width: 1.6 });
  };
  leg({ x: 24, y: -18 }, { x: 34, y: -10 }, { x: 40, y: -2 });
  leg({ x: 16, y: -16 }, { x: 18, y: -6 }, { x: 14, y: 0 });
  leg({ x: -26, y: -14 }, { x: -36, y: -8 }, { x: -46, y: -2 });
  leg({ x: -18, y: -12 }, { x: -20, y: -4 }, { x: -14, y: 0 });
  // Speed marks behind it.
  for (const [y, l] of [
    [-34, 16],
    [-24, 22],
    [-14, 12],
  ]) {
    strokes.push({ points: [{ x: -54 - l, y: y + 4 }, { x: -50, y: y + 2 }], width: 0.9, soft: true });
  }
  return {
    strokes,
    patches,
    blush: [{ x: 56, y: -28 }],
    sparkles: [{ at: { x: 53.5, y: -40 }, r: 1.6 }],
  };
}

export const MUGWUMP = mugwumpDrawing();
export const HURKLE = hurkleDrawing();

export function mugwumpColours(palette: FieldPalette): CreatureColours {
  return palette.night
    ? { fur: "#3f8f7a", furLight: "#7fd9b8", ear: "#ff9fb0", leaf: "#7dffb0", band: "#2b2f63", water: palette.water, eye: "#0b0f26" }
    : { fur: "#8aa864", furLight: "#d7dfa6", ear: "#e9a093", leaf: "#5e9b3c", band: "#5a3b2a", water: palette.water, eye: "#1d1712" };
}

export function hurkleColours(palette: FieldPalette): CreatureColours {
  return palette.night
    ? { fur: "#c98a4b", furLight: "#ffd8a0", ear: "#ff9fb0", leaf: "#7dffb0", band: "#44295e", water: palette.water, eye: "#0b0f26" }
    : { fur: "#c98a4b", furLight: "#f1d8a8", ear: "#e9a093", leaf: "#5e9b3c", band: "#5a3523", water: palette.water, eye: "#1d1712" };
}

export type CreaturePose = {
  x: number;
  y: number;
  /** Pixels per local unit. */
  scale: number;
  /** How much of the line work is drawn, by length: 1 is finished. */
  ink?: number;
  /** How much of the colour has bloomed in, 0 to 1. */
  washes?: number;
  /** Hide everything below the waterline (y > 0 locally). */
  peeking?: boolean;
  /** A soft halo behind the creature, for the night page and the find. */
  halo?: number;
  flip?: boolean;
};

/** Draws a creature at a pose: washes first (as far as they have bloomed), then the ink. */
export function drawCreature(ctx: CanvasRenderingContext2D, drawing: Drawing, colours: CreatureColours, palette: FieldPalette, pose: CreaturePose): Pt | null {
  const { x, y, scale } = pose;
  const flip = pose.flip ? -1 : 1;
  const place = (p: Pt) => ({ x: x + p.x * scale * flip, y: y + p.y * scale });
  ctx.save();
  if (pose.peeking) {
    ctx.beginPath();
    ctx.rect(x - 200 * scale, y - 200 * scale, 400 * scale, 200 * scale + 1.5 * scale);
    ctx.clip();
  }
  if (pose.halo) glow(ctx, x, y - 30 * scale, 110 * scale, palette.night ? "#9fffd8" : "#fff2c2", pose.halo);
  const bloom = pose.washes ?? 1;
  if (bloom > 0) {
    drawing.patches.forEach((patch, i) => {
      wash(ctx, patch.shape.map(place), colours[patch.pigment], { alpha: patch.alpha * bloom, bleed: 2.2 * scale, seed: 900 + i, coats: 2, rim: 0.45 });
    });
    drawing.blush.forEach((b) => glow(ctx, place(b).x, place(b).y, 9 * scale, colours.ear, 0.7 * bloom));
  }
  const tip = drawStrokes(ctx, drawing, palette, place, scale, pose.ink ?? 1);
  if ((pose.ink ?? 1) >= 0.45) {
    ctx.fillStyle = palette.night ? "#ffffff" : "#fffdf5";
    drawing.sparkles.forEach((s) => {
      const p = place(s.at);
      ctx.beginPath();
      ctx.arc(p.x, p.y, s.r * scale, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
  return tip;
}

/** The strokes up to a share of their total length; returns where the pen is, if it is still drawing. */
function drawStrokes(ctx: CanvasRenderingContext2D, drawing: Drawing, palette: FieldPalette, place: (p: Pt) => Pt, scale: number, share: number): Pt | null {
  const lengths = drawing.strokes.map((s) => pathLength(s.points));
  const total = lengths.reduce((a, b) => a + b, 0);
  let budget = total * share;
  let tip: Pt | null = null;
  drawing.strokes.forEach((stroke, i) => {
    if (budget <= 0) return;
    const fraction = Math.min(1, budget / lengths[i]);
    budget -= lengths[i];
    const points = partOf(stroke.points, fraction).map(place);
    if (points.length < 2) return;
    if (stroke.solid && fraction >= 1) {
      ctx.fillStyle = palette.night ? "#0b0f26" : palette.ink;
      ctx.beginPath();
      points.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.fill();
    }
    inkLine(ctx, points, {
      color: stroke.soft ? palette.inkSoft : palette.ink,
      width: Math.max(0.7, stroke.width * scale * 1.05),
      wobble: 0.6 * scale,
      seed: 1000 + i,
      taper: !stroke.solid,
    });
    if (fraction < 1) tip = points[points.length - 1];
  });
  return tip;
}
