import type { CreatureColours, Drawing, Patch, Stroke } from "./creatures";
import { arc, bezier, blob, type Pt } from "./ink";
import type { FieldPalette } from "./palette";

/*
 * The three creatures that joined the guide after the mugwump and the
 * hurkle, drawn the same way: pen strokes in the order a hand makes them,
 * then the washes. Local units as in `creatures.ts`: about 100 to a
 * creature, y growing downwards, (0, 0) where it meets the ground.
 */

const join = (...parts: Pt[][]) => parts.reduce<Pt[]>((all, part) => (all.length ? [...all, ...part.slice(1)] : [...part]), []);

/** A strip of fur along a centre line, wide at the root and thinning out: tails. */
function strip(centre: Pt[], width: (t: number) => number): { left: Pt[]; right: Pt[]; shape: Pt[] } {
  const left: Pt[] = [];
  const right: Pt[] = [];
  centre.forEach((p, i) => {
    const prev = centre[Math.max(0, i - 1)];
    const next = centre[Math.min(centre.length - 1, i + 1)];
    let nx = -(next.y - prev.y);
    let ny = next.x - prev.x;
    const n = Math.hypot(nx, ny) || 1;
    nx /= n;
    ny /= n;
    const half = width(i / (centre.length - 1)) / 2;
    left.push({ x: p.x + nx * half, y: p.y + ny * half });
    right.push({ x: p.x - nx * half, y: p.y - ny * half });
  });
  return { left, right, shape: [...left, ...right.slice().reverse()] };
}

/* ---------- The snark: long, low and slinky, with a dark mask it can hide behind ---------- */

function snarkDrawing(squinting: boolean): Drawing {
  const strokes: Stroke[] = [];
  const patches: Patch[] = [];
  const back = bezier({ x: -56, y: -26 }, { x: -40, y: -60 }, { x: 8, y: -64 }, { x: 30, y: -47 }, 24);
  const crown = bezier({ x: 30, y: -47 }, { x: 37, y: -60 }, { x: 52, y: -68 }, { x: 65, y: -61 }, 14);
  const snout = bezier({ x: 65, y: -61 }, { x: 74, y: -57 }, { x: 84, y: -51 }, { x: 90, y: -45 }, 10);
  const jaw = bezier({ x: 90, y: -45 }, { x: 82, y: -38 }, { x: 66, y: -35 }, { x: 53, y: -37 }, 10);
  const chest = bezier({ x: 53, y: -37 }, { x: 47, y: -28 }, { x: 42, y: -19 }, { x: 35, y: -14 }, 10);
  const belly = bezier({ x: 35, y: -14 }, { x: 10, y: -7 }, { x: -30, y: -7 }, { x: -50, y: -13 }, 20);
  const rump = bezier({ x: -50, y: -13 }, { x: -58, y: -17 }, { x: -60, y: -22 }, { x: -56, y: -26 }, 6);
  const body = join(back, crown, snout, jaw, chest, belly, rump);

  // The tail, longer than the rest of it, sweeping back and curling up.
  const tailLine = join(bezier({ x: -46, y: -24 }, { x: -96, y: -16 }, { x: -130, y: -48 }, { x: -118, y: -86 }, 30), bezier({ x: -118, y: -86 }, { x: -112, y: -104 }, { x: -92, y: -108 }, { x: -86, y: -94 }, 12));
  const tail = strip(tailLine, (t) => 17 * (1 - 0.45 * t) + 11 * Math.sin(t * Math.PI));
  const tipFrom = Math.floor(tailLine.length * 0.72);
  const tip = [...tail.left.slice(tipFrom), ...tail.right.slice(tipFrom).reverse()];

  patches.push({ shape: tail.shape, pigment: "fur", alpha: 0.8 });
  patches.push({ shape: tip, pigment: "furLight", alpha: 0.95 });
  patches.push({ shape: body, pigment: "fur", alpha: 0.82 });
  patches.push({ shape: join(bezier({ x: 50, y: -36 }, { x: 30, y: -20 }, { x: -10, y: -12 }, { x: -40, y: -16 }, 16), bezier({ x: -40, y: -16 }, { x: -10, y: -8 }, { x: 20, y: -9 }, { x: 36, y: -15 }, 12), bezier({ x: 36, y: -15 }, { x: 44, y: -22 }, { x: 52, y: -32 }, { x: 50, y: -36 }, 6)), pigment: "furLight", alpha: 0.75 });
  // The mask: a dark band across the eyes, from the ear to the snout.
  const mask = join(bezier({ x: 50, y: -58 }, { x: 58, y: -62 }, { x: 70, y: -58 }, { x: 80, y: -51 }, 10), bezier({ x: 80, y: -51 }, { x: 74, y: -46 }, { x: 62, y: -45 }, { x: 52, y: -49 }, 10));
  patches.push({ shape: mask, pigment: "band", alpha: 0.9 });

  strokes.push({ points: back, width: 2.4 });
  strokes.push({ points: join(crown, snout), width: 2.4 });
  strokes.push({ points: join(jaw, chest), width: 2.2 });
  strokes.push({ points: belly, width: 2 });
  strokes.push({ points: tail.left, width: 2 });
  strokes.push({ points: tail.right, width: 2 });
  // Fluff along both edges of the tail.
  for (const edge of [tail.left, tail.right]) {
    for (let k = 4; k < tailLine.length - 4; k += 4) {
      const a = edge[k];
      const b = edge[k + 3];
      const out = { x: (a.x + b.x) / 2 + (a.x - tailLine[k].x) * 0.25, y: (a.y + b.y) / 2 + (a.y - tailLine[k].y) * 0.25 };
      strokes.push({ points: bezier(a, out, out, b, 6), width: 0.9, soft: true });
    }
  }
  strokes.push({ points: [tail.left[tipFrom], tail.right[tipFrom]], width: 1, soft: true });
  // Ears: two small rounds on the crown.
  for (const [x, y, r] of [
    [46, -62, 7],
    [55, -66, 6.5],
  ] as const) {
    const ear = arc(x, y, r, r * 1.1, Math.PI * 0.95, Math.PI * 2.05, 14);
    strokes.push({ points: ear, width: 1.8 });
    patches.push({ shape: blob(x, y - 1, r * 0.55, r * 0.6, x, 0.05, 12), pigment: "ear", alpha: 0.85 });
  }
  strokes.push({ points: mask, width: 1, soft: true });
  if (squinting) {
    // Screwed shut against the light, with creases at the corner.
    strokes.push({ points: bezier({ x: 59, y: -53 }, { x: 62, y: -50 }, { x: 67, y: -50 }, { x: 70, y: -53 }, 8), width: 1.9 });
    strokes.push({ points: [{ x: 57, y: -56 }, { x: 53, y: -58 }], width: 1, soft: true });
    strokes.push({ points: [{ x: 57, y: -52 }, { x: 52.5, y: -52 }], width: 1, soft: true });
    strokes.push({ points: [{ x: 57, y: -49 }, { x: 53, y: -47 }], width: 1, soft: true });
  } else {
    strokes.push({ points: blob(65, -53, 5.6, 6, 61, 0.02, 16), width: 1.4, solid: true });
  }
  strokes.push({ points: blob(89, -46, 3.4, 2.8, 63, 0.03, 12), width: 1.2, solid: true });
  strokes.push({ points: bezier({ x: 84, y: -40 }, { x: 80, y: -38 }, { x: 76, y: -38 }, { x: 73, y: -40 }, 6), width: 1 });
  for (const [dy, len] of [
    [-3, 20],
    [0, 23],
    [3, 18],
  ] as const) {
    strokes.push({ points: bezier({ x: 82, y: -44 + dy }, { x: 90, y: -46 + dy * 1.6 }, { x: 96, y: -46 + dy * 2.2 }, { x: 82 + len, y: -44 + dy * 3 }, 6), width: 0.8, soft: true });
  }
  // Four short, soft legs: it pours along the ground rather than walking.
  const leg = (top: Pt, foot: Pt, far: boolean) => {
    const shape = join(bezier({ x: top.x - 6, y: top.y }, { x: top.x - 6, y: top.y + 8 }, { x: foot.x - 6, y: foot.y - 8 }, { x: foot.x - 5, y: foot.y }, 8), bezier({ x: foot.x - 5, y: foot.y }, { x: foot.x, y: foot.y + 1.5 }, { x: foot.x + 7, y: foot.y + 1 }, { x: foot.x + 8, y: foot.y - 2 }, 6), bezier({ x: foot.x + 8, y: foot.y - 2 }, { x: foot.x + 4, y: foot.y - 4 }, { x: top.x + 6, y: top.y + 8 }, { x: top.x + 6, y: top.y }, 8));
    patches.push({ shape, pigment: "fur", alpha: far ? 1 : 0.85 });
    strokes.push({ points: shape, width: 1.7 });
  };
  leg({ x: 26, y: -13 }, { x: 24, y: 0 }, true);
  leg({ x: -22, y: -10 }, { x: -20, y: 0 }, true);
  leg({ x: 40, y: -18 }, { x: 44, y: 0 }, false);
  leg({ x: -38, y: -12 }, { x: -42, y: 0 }, false);
  // Fur along the arch of the back.
  for (let k = 4; k < back.length - 3; k += 4) {
    const p = back[k];
    strokes.push({ points: [{ x: p.x - 2, y: p.y + 3 }, { x: p.x + 4, y: p.y + 8 }], width: 0.9, soft: true });
  }
  return {
    strokes,
    patches,
    blush: [{ x: 70, y: -42 }],
    sparkles: squinting ? [] : [
      { at: { x: 66.5, y: -55.5 }, r: 2 },
      { at: { x: 63, y: -51 }, r: 0.9 },
    ],
  };
}

/* ---------- The muffle: a warm ball of ginger fur, asleep inside its own tail ---------- */

function muffleDrawing(): Drawing {
  const strokes: Stroke[] = [];
  const patches: Patch[] = [];
  // A nest of dry grass under it.
  const nest = blob(0, -3, 62, 11, 71, 0.12, 40);
  patches.push({ shape: nest, pigment: "leaf", alpha: 0.75 });

  // The body: a fluffy ball, scalloped where the fur sticks out.
  const ball = blob(-4, -40, 47, 40, 73, 0.04, 60);
  patches.push({ shape: ball, pigment: "fur", alpha: 0.82 });
  patches.push({ shape: blob(-14, -30, 26, 18, 74, 0.1, 30), pigment: "furLight", alpha: 0.35 });
  const fluff: Pt[][] = [];
  for (let k = 0; k < 10; k++) {
    const a = Math.PI * 0.84 + (k / 9) * Math.PI * 1.06;
    const cx = -4 + Math.cos(a) * 46;
    const cy = -40 + Math.sin(a) * 39;
    fluff.push(arc(cx, cy, 9, 4.2, a - 1.5, a + 1.5, 12));
  }

  // The tail, wrapped round the front like a scarf, banded darker.
  const tailLine = join(
    bezier({ x: -46, y: -26 }, { x: -50, y: -6 }, { x: -24, y: -1 }, { x: 4, y: -3 }, 20),
    bezier({ x: 4, y: -3 }, { x: 30, y: -5 }, { x: 52, y: -12 }, { x: 54, y: -28 }, 16),
    bezier({ x: 54, y: -28 }, { x: 55, y: -38 }, { x: 46, y: -42 }, { x: 38, y: -36 }, 10),
  );
  const tail = strip(tailLine, (t) => 26 - 8 * t + 4 * Math.sin(t * Math.PI));
  patches.push({ shape: tail.shape, pigment: "fur", alpha: 0.85 });
  for (let b = 0; b < 4; b++) {
    const from = Math.floor(((b + 0.35) / 4.4) * (tailLine.length - 1));
    const to = Math.floor(((b + 0.7) / 4.4) * (tailLine.length - 1));
    patches.push({ shape: [...tail.left.slice(from, to + 1), ...tail.right.slice(from, to + 1).reverse()], pigment: "band", alpha: 0.75 });
  }
  const tipFrom = Math.floor(tailLine.length * 0.86);
  patches.push({ shape: [...tail.left.slice(tipFrom), ...tail.right.slice(tipFrom).reverse()], pigment: "furLight", alpha: 0.9 });

  // The face, tucked against the tail: pale cheeks, ears up, eyes shut.
  const face = blob(22, -50, 21, 17, 75, 0.06, 30);
  patches.push({ shape: face, pigment: "furLight", alpha: 0.9 });
  const earOf = (base: Pt, tipAt: Pt, side: number) => join(bezier({ x: base.x - 8 * side, y: base.y }, { x: base.x - 9 * side, y: base.y - 9 }, { x: tipAt.x - 4 * side, y: tipAt.y }, tipAt, 8), bezier(tipAt, { x: tipAt.x + 4 * side, y: tipAt.y + 2 }, { x: base.x + 7 * side, y: base.y - 6 }, { x: base.x + 8 * side, y: base.y }, 8));
  const leftEar = earOf({ x: 10, y: -63 }, { x: 4, y: -80 }, 1);
  const rightEar = earOf({ x: 33, y: -63 }, { x: 40, y: -79 }, -1);
  patches.push({ shape: leftEar, pigment: "fur", alpha: 0.9 });
  patches.push({ shape: rightEar, pigment: "fur", alpha: 0.9 });
  patches.push({ shape: blob(8, -68, 3.5, 5.5, 76, 0.05, 12), pigment: "ear", alpha: 0.85 });
  patches.push({ shape: blob(35, -68, 3.5, 5.5, 77, 0.05, 12), pigment: "ear", alpha: 0.85 });

  strokes.push({ points: fluff.flat(), width: 2.2 });
  strokes.push({ points: bezier({ x: -50, y: -30 }, { x: -48, y: -16 }, { x: -40, y: -6 }, { x: -30, y: -2 }, 10), width: 2 });
  strokes.push({ points: tail.left, width: 2.2 });
  strokes.push({ points: tail.right, width: 2.2 });
  for (let b = 0; b < 4; b++) {
    for (const at of [0.35, 0.7]) {
      const i = Math.floor(((b + at) / 4.4) * (tailLine.length - 1));
      strokes.push({ points: [tail.left[i], tail.right[i]], width: 1, soft: true });
    }
  }
  strokes.push({ points: leftEar, width: 2 });
  strokes.push({ points: rightEar, width: 2 });
  strokes.push({ points: arc(22, -48, 21, 18, Math.PI * 0.95, Math.PI * 2.05, 24), width: 1.4, soft: true });
  // Shut eyes, curved like a contented smile; a pink nose; a little mouth.
  strokes.push({ points: arc(14, -52, 5.2, 3.6, Math.PI * 0.1, Math.PI * 0.9, 10), width: 1.8 });
  strokes.push({ points: arc(30, -52, 5.2, 3.6, Math.PI * 0.1, Math.PI * 0.9, 10), width: 1.8 });
  strokes.push({ points: blob(22, -44, 3.2, 2.4, 78, 0.03, 12), width: 1.1, solid: true });
  strokes.push({ points: join(bezier({ x: 18, y: -40 }, { x: 19, y: -37.5 }, { x: 21, y: -37.5 }, { x: 22, y: -40 }, 6), bezier({ x: 22, y: -40 }, { x: 23, y: -37.5 }, { x: 25, y: -37.5 }, { x: 26, y: -40 }, 6)), width: 1 });
  // A paw, tucked under the chin.
  strokes.push({ points: arc(38, -28, 7, 5, Math.PI * 1.05, Math.PI * 2.1, 10), width: 1.6 });
  patches.push({ shape: blob(38, -27, 6.5, 4.5, 79, 0.05, 12), pigment: "furLight", alpha: 0.9 });
  // Straw in the nest.
  for (let k = 0; k < 9; k++) {
    const x = -54 + k * 13.5;
    const tilt = (k % 3) - 1;
    strokes.push({ points: bezier({ x, y: 2 }, { x: x + 6, y: -3 + tilt }, { x: x + 12, y: -4 }, { x: x + 18 + tilt * 3, y: -1 + tilt * 2 }, 6), width: 1, soft: true });
  }
  return {
    strokes,
    patches,
    blush: [
      { x: 8, y: -45 },
      { x: 36, y: -45 },
    ],
    sparkles: [],
  };
}

/* ---------- The rootle: velvet, spade-handed, with a pink star for a nose ---------- */

function rootleDrawing(): Drawing {
  const strokes: Stroke[] = [];
  const patches: Patch[] = [];
  // The molehill it pushes up through.
  const hill = join(bezier({ x: -70, y: 2 }, { x: -52, y: -26 }, { x: 52, y: -28 }, { x: 70, y: 2 }, 30));
  patches.push({ shape: [...hill, { x: 70, y: 3 }, { x: -70, y: 3 }], pigment: "leaf", alpha: 0.85 });
  patches.push({ shape: blob(-14, -12, 30, 7, 81, 0.2, 24), pigment: "band", alpha: 0.35 });

  // A plump velvet body coming up out of the earth.
  const body = join(
    bezier({ x: -34, y: -16 }, { x: -40, y: -46 }, { x: -30, y: -86 }, { x: 3, y: -86 }, 22),
    bezier({ x: 3, y: -86 }, { x: 36, y: -86 }, { x: 46, y: -46 }, { x: 38, y: -16 }, 22),
  );
  patches.push({ shape: [...body, { x: 34, y: -14 }, { x: -30, y: -14 }], pigment: "fur", alpha: 0.88 });
  patches.push({ shape: blob(4, -34, 20, 16, 83, 0.1, 24), pigment: "furLight", alpha: 0.22 });

  // The star: eleven soft pink fingers round the snout.
  const star: Pt = { x: 3, y: -54 };
  const rays: Pt[][] = [];
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2 - Math.PI / 2;
    const len = k % 2 ? 11 : 13;
    const tipAt = { x: star.x + Math.cos(a) * (4 + len), y: star.y + Math.sin(a) * (4 + len) * 0.9 };
    rays.push(join(bezier({ x: star.x + Math.cos(a - 0.22) * 4, y: star.y + Math.sin(a - 0.22) * 3.6 }, { x: star.x + Math.cos(a - 0.12) * 9, y: star.y + Math.sin(a - 0.12) * 8 }, { x: tipAt.x - Math.cos(a) * 2, y: tipAt.y - Math.sin(a) * 2 }, tipAt, 6), bezier(tipAt, { x: tipAt.x - Math.cos(a) * 2, y: tipAt.y - Math.sin(a) * 2 }, { x: star.x + Math.cos(a + 0.12) * 9, y: star.y + Math.sin(a + 0.12) * 8 }, { x: star.x + Math.cos(a + 0.22) * 4, y: star.y + Math.sin(a + 0.22) * 3.6 }, 6)));
  }
  rays.forEach((ray) => patches.push({ shape: ray, pigment: "ear", alpha: 0.95 }));

  // Spade hands, palms out, resting on the rim of the hill.
  const hand = (cx: number, cy: number, side: number) => {
    const palm = blob(cx, cy, 13, 10, 85 + side, 0.06, 24);
    patches.push({ shape: palm, pigment: "ear", alpha: 0.9 });
    strokes.push({ points: palm, width: 1.8 });
    for (let k = 0; k < 5; k++) {
      const a = -Math.PI / 2 + side * (0.15 + k * 0.36);
      const from = { x: cx + Math.cos(a) * 11, y: cy + Math.sin(a) * 8 };
      const to = { x: cx + Math.cos(a) * 24, y: cy + Math.sin(a) * 17 };
      const claw = join(bezier({ x: from.x - 2.2, y: from.y }, { x: from.x - 2, y: from.y + (to.y - from.y) * 0.5 }, { x: to.x - Math.cos(a) * 3, y: to.y }, to, 6), bezier(to, { x: to.x + Math.cos(a) * 1, y: to.y + 3 }, { x: from.x + 2, y: from.y + (to.y - from.y) * 0.4 }, { x: from.x + 2.2, y: from.y }, 6));
      patches.push({ shape: claw, pigment: "furLight", alpha: 0.95 });
      strokes.push({ points: claw, width: 1.1 });
    }
  };

  strokes.push({ points: body, width: 2.5 });
  strokes.push({ points: hill, width: 2.2 });
  rays.forEach((ray) => strokes.push({ points: ray, width: 1.1 }));
  strokes.push({ points: blob(star.x, star.y, 3.2, 2.8, 87, 0.03, 10), width: 1, solid: true });
  // Eyes so small they are nearly lost in the fur.
  strokes.push({ points: blob(-9, -68, 1.9, 1.7, 88, 0.02, 8), width: 0.8, solid: true });
  strokes.push({ points: blob(15, -68, 1.9, 1.7, 89, 0.02, 8), width: 0.8, solid: true });
  hand(-30, -20, -1);
  hand(36, -20, 1);
  // Velvet: short soft strokes all lying the same way.
  for (const [x, y] of [
    [-20, -74],
    [-4, -78],
    [14, -76],
    [26, -66],
    [-26, -50],
    [28, -44],
    [-22, -34],
    [22, -30],
  ] as const) {
    strokes.push({ points: [{ x, y }, { x: x + 3, y: y + 5 }], width: 0.9, soft: true });
  }
  // Crumbs of earth thrown up round the hole.
  for (const [x, y, r] of [
    [-50, -8, 3],
    [-40, -18, 2.4],
    [48, -10, 2.8],
    [56, -4, 2],
    [-58, -2, 2.2],
    [12, -16, 2],
  ] as const) {
    const crumb = blob(x, y, r, r * 0.8, 90 + x, 0.2, 10);
    patches.push({ shape: crumb, pigment: "band", alpha: 0.85 });
    strokes.push({ points: crumb, width: 0.9, soft: true });
  }
  return {
    strokes,
    patches,
    blush: [
      { x: -14, y: -50 },
      { x: 20, y: -50 },
    ],
    sparkles: [
      { at: { x: -8.4, y: -68.6 }, r: 0.7 },
      { at: { x: 15.6, y: -68.6 }, r: 0.7 },
    ],
  };
}

export const SNARK = snarkDrawing(false);
export const SNARK_SQUINTING = snarkDrawing(true);
export const MUFFLE = muffleDrawing();
export const ROOTLE = rootleDrawing();

export function snarkColours(palette: FieldPalette): CreatureColours {
  return palette.night
    ? { fur: "#8c7fc4", furLight: "#e6dcff", ear: "#ff9fb0", leaf: "#7dffb0", band: "#2a2150", water: palette.water, eye: "#0b0f26" }
    : { fur: "#857597", furLight: "#efe6f2", ear: "#e3a0a0", leaf: "#5e9b3c", band: "#3b3047", water: palette.water, eye: "#1d1712" };
}

export function muffleColours(palette: FieldPalette): CreatureColours {
  return palette.night
    ? { fur: "#f08a4b", furLight: "#ffe0bd", ear: "#ff9fb0", leaf: "#7f6a8f", band: "#b04a2a", water: palette.water, eye: "#0b0f26" }
    : { fur: "#df8b48", furLight: "#f8e3c2", ear: "#ec9a90", leaf: "#d9bb72", band: "#a9532b", water: palette.water, eye: "#1d1712" };
}

export function rootleColours(palette: FieldPalette): CreatureColours {
  return palette.night
    ? { fur: "#6e66a8", furLight: "#efe8ff", ear: "#ff9fb8", leaf: "#4a3f6e", band: "#2b2450", water: palette.water, eye: "#0b0f26" }
    : { fur: "#4f4559", furLight: "#f3e8d2", ear: "#f0a0aa", leaf: "#a5805a", band: "#6d5139", water: palette.water, eye: "#1d1712" };
}
