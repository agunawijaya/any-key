import { arc, bezier, blob, glow, inkLine, rgba, tracePath, wash, type Pt } from "./ink";
import { toPage, type PageLayout } from "./layout";
import { noise1, noise2, scatter } from "./noise";
import type { FieldPalette } from "./palette";

/*
 * The marsh on the explorer's page: a meadow wash, a pond with lily pads, a
 * stream with stepping stones, an old tree, reeds and tufts of grass. Shapes
 * are laid out in cell units (x east, y north) so the page can grow and the
 * marsh grows with it; the creatures read `inPond` to know where to swim.
 */

type GridPt = { gx: number; gy: number };

const POND = { gx: 6.35, gy: 6.05, rx: 2.55, ry: 2.05, seed: 41 };
const STREAM: GridPt[] = [
  { gx: 6.9, gy: 4.4 },
  { gx: 7.25, gy: 3.4 },
  { gx: 7.55, gy: 2.45 },
  { gx: 8.15, gy: 1.4 },
  { gx: 8.6, gy: 0.5 },
  { gx: 8.9, gy: -0.25 },
];
const TREE = { gx: 1.55, gy: 7.05 };
const STONES: GridPt[] = [
  { gx: 6.75, gy: 2.62 },
  { gx: 7.45, gy: 2.38 },
  { gx: 8.18, gy: 2.2 },
];
const ROCKS = { gx: 2.35, gy: 1.35 };

/** True where a creature would be in water rather than in a burrow. */
export function inPond(gx: number, gy: number): boolean {
  const dx = (gx - POND.gx) / POND.rx;
  const dy = (gy - POND.gy) / POND.ry;
  return dx * dx + dy * dy < 0.82;
}

const page = (layout: PageLayout, p: GridPt): Pt => toPage(layout, p.gx, p.gy);

function pondOutline(layout: PageLayout, grow = 0): Pt[] {
  const c = page(layout, POND);
  return blob(c.x, c.y, (POND.rx + grow) * layout.cell, (POND.ry + grow) * layout.cell, POND.seed, 0.1, 90);
}

function smoothLine(points: Pt[], segments = 10): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < segments; s++) {
      const t = s / segments;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** The pond and the stream as outlines on the page, for effects that treat water differently from land. */
export function waterOutlines(layout: PageLayout): Pt[][] {
  const { left, right } = streamBanks(layout);
  return [pondOutline(layout, 0.06), [...left, ...right.slice().reverse()]];
}

function streamBanks(layout: PageLayout): { left: Pt[]; right: Pt[] } {
  const centre = smoothLine(STREAM.map((p) => page(layout, p)), 14);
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
    const t = i / (centre.length - 1);
    const half = layout.cell * (0.3 - 0.06 * t + 0.05 * noise1(i * 0.15, 5));
    left.push({ x: p.x + nx * half, y: p.y + ny * half });
    right.push({ x: p.x - nx * half, y: p.y - ny * half });
  });
  return { left, right };
}

/** Sets the pen up for the page: at night the ink carries a faint glow. */
function inkMode(ctx: CanvasRenderingContext2D, palette: FieldPalette, layout: PageLayout) {
  if (palette.inkGlow) {
    ctx.shadowColor = rgba(palette.inkGlow, 0.7);
    ctx.shadowBlur = 5 * layout.unit;
  } else {
    ctx.shadowBlur = 0;
  }
}

/* ---------- Washes ---------- */

function paintMeadow(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette) {
  const { mapX, mapY, mapSide, cell } = layout;
  const cx = mapX + mapSide / 2;
  const cy = mapY + mapSide / 2;
  const field = blob(cx, cy, mapSide * 0.56, mapSide * 0.55, 7, 0.07, 120).map((p) => ({
    x: Math.max(mapX - cell * 0.2, Math.min(mapX + mapSide + cell * 0.2, p.x)),
    y: Math.max(mapY - cell * 0.2, Math.min(mapY + mapSide + cell * 0.2, p.y)),
  }));
  wash(ctx, field, palette.meadow, { alpha: palette.night ? 0.55 : 0.42, bleed: cell * 0.18, seed: 12, coats: 4, rim: 0.35 });
  // A drier stretch in the south-west and a lusher one around the water.
  const dry = page(layout, { gx: 2.4, gy: 2.2 });
  wash(ctx, blob(dry.x, dry.y, cell * 2.6, cell * 2.0, 19, 0.22), palette.meadowDry, { alpha: 0.35, bleed: cell * 0.2, seed: 13, coats: 4, rim: 0.3 });
  const lush = page(layout, { gx: 6.2, gy: 6.2 });
  wash(ctx, blob(lush.x, lush.y, cell * 3.4, cell * 2.9, 23, 0.16), palette.moss, { alpha: 0.28, bleed: cell * 0.25, seed: 14, coats: 4, rim: 0.2 });
  const shade = page(layout, { gx: 1.8, gy: 7.0 });
  wash(ctx, blob(shade.x, shade.y, cell * 1.7, cell * 0.8, 29, 0.15), palette.leaf, { alpha: 0.3, bleed: cell * 0.12, seed: 15, coats: 3, rim: 0.3 });
}

function paintWater(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette) {
  const { cell } = layout;
  wash(ctx, pondOutline(layout, 0.06), palette.water, { alpha: palette.night ? 0.8 : 0.55, bleed: cell * 0.08, seed: 31, coats: 4, rim: 0.8 });
  const deep = page(layout, { gx: POND.gx + 0.2, gy: POND.gy + 0.15 });
  wash(ctx, blob(deep.x, deep.y, cell * 1.5, cell * 1.05, 33, 0.18), palette.waterDeep, { alpha: palette.night ? 0.55 : 0.32, bleed: cell * 0.16, seed: 34, coats: 4, rim: 0 });
  const { left, right } = streamBanks(layout);
  wash(ctx, [...left, ...right.slice().reverse()], palette.water, { alpha: palette.night ? 0.75 : 0.5, bleed: cell * 0.05, seed: 35, coats: 3, rim: 0.6 });
  // Sky caught on the water: a pale streak.
  if (!palette.night) {
    const shine = page(layout, { gx: POND.gx - 0.8, gy: POND.gy + 0.9 });
    ctx.save();
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = palette.paper;
    tracePath(ctx, blob(shine.x, shine.y, cell * 0.9, cell * 0.16, 36, 0.2, 40));
    ctx.fill();
    ctx.restore();
  } else {
    const moon = page(layout, { gx: POND.gx - 0.7, gy: POND.gy + 0.7 });
    glow(ctx, moon.x, moon.y, cell * 1.1, "#9fc6ff", 0.35);
  }
}

/* ---------- Ink ---------- */

function inkPond(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette) {
  const u = layout.unit;
  const outline = pondOutline(layout);
  inkLine(ctx, outline, { color: palette.ink, width: 2.3 * u, wobble: 1.4 * u, seed: 51, taper: false });
  // A second, broken shore line just inside, as a quick pen would add.
  const inner = pondOutline(layout, -0.16);
  for (let k = 0; k < 6; k++) {
    const from = Math.floor((k / 6) * inner.length + 4);
    const to = Math.min(inner.length - 1, from + 9);
    inkLine(ctx, inner.slice(from, to), { color: palette.inkSoft, width: 1.2 * u, wobble: 0.6 * u, seed: 52 + k, taper: true });
  }
  // Water hatching: short level strokes, denser towards the middle.
  const rand = scatter(57);
  const c = page(layout, POND);
  for (let i = 0; i < 46; i++) {
    const gx = POND.gx + (rand() - 0.5) * POND.rx * 1.6;
    const gy = POND.gy + (rand() - 0.5) * POND.ry * 1.5;
    if (!inPond(gx, gy)) continue;
    const p = toPage(layout, gx, gy);
    const len = layout.cell * (0.18 + rand() * 0.35) * (1 - Math.hypot(p.x - c.x, p.y - c.y) / (POND.rx * layout.cell * 1.4));
    if (len < 3) continue;
    inkLine(ctx, [{ x: p.x - len / 2, y: p.y }, { x: p.x + len / 2, y: p.y + rand() * 0.6 }], {
      color: palette.inkSoft,
      width: 1 * u,
      wobble: 0.3,
      seed: 60 + i,
      taper: true,
      alpha: 0.65,
    });
  }
}

function paintLilyPads(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette) {
  const pads: { gx: number; gy: number; r: number; turn: number }[] = [
    { gx: 5.0, gy: 6.9, r: 0.26, turn: 0.4 },
    { gx: 5.4, gy: 7.25, r: 0.18, turn: 2.2 },
    { gx: 7.85, gy: 5.25, r: 0.3, turn: 4.0 },
    { gx: 7.45, gy: 4.95, r: 0.17, turn: 1.1 },
    { gx: 6.0, gy: 5.0, r: 0.22, turn: 5.2 },
    { gx: 7.9, gy: 7.3, r: 0.2, turn: 3.1 },
  ];
  const u = layout.unit;
  pads.forEach((pad, i) => {
    const c = page(layout, pad);
    const r = pad.r * layout.cell;
    const notch = 0.5;
    const shape = [c, ...arc(c.x, c.y, r, r * 0.72, pad.turn + notch / 2, pad.turn + Math.PI * 2 - notch / 2, 30), c];
    wash(ctx, shape, palette.leaf, { alpha: palette.night ? 0.8 : 0.6, bleed: 1.5 * u, seed: 70 + i, coats: 2, rim: 0.6 });
    inkLine(ctx, shape, { color: palette.ink, width: 1.3 * u, wobble: 0.5 * u, seed: 80 + i });
    if (i === 2) {
      // A single white flower on the biggest pad.
      const f = { x: c.x + r * 0.2, y: c.y - r * 0.15 };
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const tip = { x: f.x + Math.cos(a) * r * 0.45, y: f.y + Math.sin(a) * r * 0.32 - r * 0.1 };
        const petal = [f, { x: (f.x + tip.x) / 2 + Math.sin(a) * r * 0.12, y: (f.y + tip.y) / 2 - Math.cos(a) * r * 0.1 }, tip, { x: (f.x + tip.x) / 2 - Math.sin(a) * r * 0.12, y: (f.y + tip.y) / 2 + Math.cos(a) * r * 0.1 }, f];
        wash(ctx, petal, palette.night ? "#f2e8ff" : "#fffaf0", { alpha: 0.95, bleed: 0.5, seed: 90 + k, coats: 1, rim: 0 });
        inkLine(ctx, petal, { color: palette.inkSoft, width: 0.8 * u, wobble: 0.2, seed: 95 + k });
      }
      glow(ctx, f.x, f.y - r * 0.08, r * 0.25, palette.flower[1], 0.9);
    }
  });
}

function paintStream(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette) {
  const u = layout.unit;
  const { left, right } = streamBanks(layout);
  inkLine(ctx, left, { color: palette.ink, width: 1.9 * u, wobble: 1.1 * u, seed: 101, taper: true });
  inkLine(ctx, right, { color: palette.ink, width: 1.9 * u, wobble: 1.1 * u, seed: 102, taper: true });
  // Current lines down the middle.
  for (let k = 0; k < 5; k++) {
    const from = 6 + k * 13;
    const strip = left.slice(from, from + 7).map((p, i) => {
      const q = right[from + i] ?? p;
      return { x: p.x * 0.45 + q.x * 0.55, y: p.y * 0.45 + q.y * 0.55 };
    });
    inkLine(ctx, strip, { color: palette.inkSoft, width: 0.9 * u, wobble: 0.5, seed: 110 + k, taper: true, alpha: 0.7 });
  }
  STONES.forEach((s, i) => {
    const c = page(layout, s);
    const stone = blob(c.x, c.y, layout.cell * (0.24 + 0.04 * (i % 2)), layout.cell * 0.15, 120 + i, 0.14, 36);
    wash(ctx, stone, palette.stone, { alpha: 0.85, bleed: 1.2 * u, seed: 125 + i, coats: 2, rim: 0.5 });
    inkLine(ctx, stone, { color: palette.ink, width: 1.6 * u, wobble: 0.6 * u, seed: 130 + i });
    // Shade on the lower edge.
    const shadeArc = arc(c.x, c.y + 1 * u, layout.cell * 0.2, layout.cell * 0.12, 0.3, Math.PI - 0.3, 14);
    inkLine(ctx, shadeArc, { color: palette.ink, width: 1.1 * u, wobble: 0.3, seed: 135 + i, taper: true, alpha: 0.6 });
  });
}

function paintTree(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette) {
  const u = layout.unit;
  const cell = layout.cell;
  const base = page(layout, TREE);
  // Shadow pooled on the ground, cast away from the morning light.
  wash(ctx, blob(base.x + cell * 0.35, base.y + cell * 0.05, cell * 1.0, cell * 0.28, 141, 0.2, 40), palette.night ? "#05081a" : "#5e6b4a", {
    alpha: 0.35,
    bleed: 2 * u,
    seed: 142,
    coats: 3,
    rim: 0,
  });
  const trunkTop = { x: base.x - cell * 0.05, y: base.y - cell * 1.25 };
  const trunkL = bezier({ x: base.x - cell * 0.22, y: base.y }, { x: base.x - cell * 0.1, y: base.y - cell * 0.4 }, { x: trunkTop.x - cell * 0.14, y: trunkTop.y + cell * 0.5 }, { x: trunkTop.x - cell * 0.12, y: trunkTop.y });
  const trunkR = bezier({ x: base.x + cell * 0.2, y: base.y }, { x: base.x + cell * 0.08, y: base.y - cell * 0.45 }, { x: trunkTop.x + cell * 0.16, y: trunkTop.y + cell * 0.45 }, { x: trunkTop.x + cell * 0.12, y: trunkTop.y });
  wash(ctx, [...trunkL, ...trunkR.slice().reverse()], palette.bark, { alpha: 0.75, bleed: 1.2 * u, seed: 143, coats: 2, rim: 0.5 });
  // Canopy: overlapping washes, then scalloped ink loops round the outside.
  const crown = { x: trunkTop.x, y: trunkTop.y - cell * 0.55 };
  const lobes = [
    { dx: -0.6, dy: 0.12, r: 0.66 },
    { dx: 0.6, dy: 0.15, r: 0.64 },
    { dx: 0.0, dy: -0.4, r: 0.78 },
    { dx: -0.3, dy: 0.45, r: 0.5 },
    { dx: 0.35, dy: 0.45, r: 0.5 },
  ];
  lobes.forEach((l, i) => {
    wash(ctx, blob(crown.x + l.dx * cell, crown.y + l.dy * cell, l.r * cell, l.r * cell * 0.85, 150 + i, 0.16, 40), palette.leaf, {
      alpha: palette.night ? 0.7 : 0.5,
      bleed: 2.5 * u,
      seed: 155 + i,
      coats: 3,
      rim: 0.6,
    });
  });
  const branches = [
    bezier(trunkTop, { x: trunkTop.x - cell * 0.2, y: trunkTop.y - cell * 0.2 }, { x: trunkTop.x - cell * 0.4, y: trunkTop.y - cell * 0.25 }, { x: trunkTop.x - cell * 0.6, y: trunkTop.y - cell * 0.45 }),
    bezier(trunkTop, { x: trunkTop.x + cell * 0.15, y: trunkTop.y - cell * 0.25 }, { x: trunkTop.x + cell * 0.35, y: trunkTop.y - cell * 0.3 }, { x: trunkTop.x + cell * 0.55, y: trunkTop.y - cell * 0.5 }),
    bezier(trunkTop, { x: trunkTop.x, y: trunkTop.y - cell * 0.3 }, { x: trunkTop.x + cell * 0.05, y: trunkTop.y - cell * 0.5 }, { x: trunkTop.x - cell * 0.05, y: trunkTop.y - cell * 0.8 }),
  ];
  inkLine(ctx, trunkL, { color: palette.ink, width: 2.4 * u, wobble: 1 * u, seed: 160 });
  inkLine(ctx, trunkR, { color: palette.ink, width: 2.4 * u, wobble: 1 * u, seed: 161 });
  branches.forEach((b, i) => inkLine(ctx, b, { color: palette.ink, width: 1.8 * u, wobble: 0.8 * u, seed: 162 + i, taper: true }));
  // Bark lines.
  for (let k = 0; k < 4; k++) {
    const x = base.x + (k - 1.5) * cell * 0.07;
    inkLine(ctx, [{ x, y: base.y - cell * 0.1 }, { x: x + cell * 0.02, y: base.y - cell * (0.5 + 0.15 * (k % 2)) }], { color: palette.inkSoft, width: 1 * u, wobble: 0.6, seed: 170 + k, taper: true });
  }
  // Roots.
  [-1, 1, -0.4, 0.5].forEach((side, k) => {
    inkLine(ctx, bezier({ x: base.x + side * cell * 0.15, y: base.y - 2 }, { x: base.x + side * cell * 0.3, y: base.y + 2 }, { x: base.x + side * cell * 0.4, y: base.y + cell * 0.08 }, { x: base.x + side * cell * 0.55, y: base.y + cell * (0.06 + 0.04 * k) }), {
      color: palette.ink,
      width: 1.6 * u,
      wobble: 0.5,
      seed: 175 + k,
      taper: true,
    });
  });
  // Scalloped crown edge.
  const rand = scatter(180);
  const ring = blob(crown.x, crown.y + cell * 0.08, cell * 1.12, cell * 0.98, 181, 0.12, 22);
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i];
    const b = ring[i + 1];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const out = { x: mid.x + (mid.x - crown.x) * 0.12, y: mid.y + (mid.y - crown.y) * 0.12 };
    inkLine(ctx, bezier(a, out, out, b, 8), { color: palette.ink, width: (1.3 + rand() * 0.7) * u, wobble: 0.5, seed: 185 + i, taper: true });
  }
  // A few leaf ticks inside for texture.
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * cell * 0.85;
    const p = { x: crown.x + Math.cos(a) * r, y: crown.y + Math.sin(a) * r * 0.85 };
    inkLine(ctx, arc(p.x, p.y, cell * 0.07, cell * 0.05, 0.2, Math.PI - 0.2, 6), { color: palette.inkSoft, width: 0.9 * u, wobble: 0.2, seed: 210 + i, taper: true, alpha: 0.8 });
  }
}

function paintReeds(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette, frame: number) {
  const u = layout.unit;
  const cell = layout.cell;
  const clumps = [
    { angle: 3.4, count: 7 },
    { angle: 2.5, count: 5 },
    { angle: 0.35, count: 6 },
    { angle: 5.2, count: 6 },
    { angle: 4.3, count: 4 },
  ];
  const rand = scatter(230);
  clumps.forEach((clump, ci) => {
    const base = toPage(layout, POND.gx + Math.cos(clump.angle) * POND.rx * 0.98, POND.gy + Math.sin(clump.angle) * POND.ry * 0.98);
    for (let i = 0; i < clump.count; i++) {
      const bx = base.x + (i - clump.count / 2) * cell * 0.07 + (rand() - 0.5) * cell * 0.05;
      const by = base.y + (rand() - 0.5) * cell * 0.08;
      const h = cell * (0.45 + rand() * 0.45);
      const lean = (rand() - 0.5) * cell * 0.25 + Math.sin(frame * 0.8 + ci + i) * cell * 0.02;
      const stalk = bezier({ x: bx, y: by }, { x: bx, y: by - h * 0.5 }, { x: bx + lean * 0.4, y: by - h * 0.8 }, { x: bx + lean, y: by - h }, 10);
      inkLine(ctx, stalk, { color: palette.night ? palette.reed : palette.ink, width: 1.3 * u, wobble: 0.3, seed: 240 + ci * 10 + i, taper: true });
      if (i % 2 === 0) {
        // A cattail head on every other stalk.
        const top = stalk[stalk.length - 3];
        const head = blob(top.x, top.y, cell * 0.035, cell * 0.09, 260 + i, 0.05, 16);
        if (palette.night) glow(ctx, top.x, top.y, cell * 0.22, palette.reed, 0.55);
        wash(ctx, head, palette.night ? palette.reed : palette.bark, { alpha: 0.95, bleed: 0.4, seed: 270 + i, coats: 1, rim: 0 });
        inkLine(ctx, head, { color: palette.ink, width: 0.9 * u, wobble: 0.2, seed: 280 + i });
      } else {
        // A long leaf curling away.
        const leaf = bezier({ x: bx, y: by - h * 0.15 }, { x: bx - lean, y: by - h * 0.5 }, { x: bx - lean * 1.6, y: by - h * 0.6 }, { x: bx - lean * 2.2, y: by - h * 0.45 }, 10);
        inkLine(ctx, leaf, { color: palette.night ? palette.reed : palette.inkSoft, width: 1.1 * u, wobble: 0.3, seed: 290 + i, taper: true });
      }
    }
  });
}

function paintMeadowDetail(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette) {
  const u = layout.unit;
  const cell = layout.cell;
  const rand = scatter(300);
  const clearOf = (gx: number, gy: number) => {
    if (inPond(gx, gy) || Math.hypot(gx - TREE.gx, gy - (TREE.gy + 1.2)) < 1.5) return false;
    if (STREAM.some((s) => Math.hypot(gx - s.gx, gy - s.gy) < 0.7)) return false;
    return true;
  };
  for (let i = 0; i < 120; i++) {
    const gx = 0.2 + rand() * 9.6;
    const gy = 0.2 + rand() * 9.6;
    if (!clearOf(gx, gy)) continue;
    // Clumped rather than even: skip spots where the noise says the grass is short.
    if (noise2(gx * 0.7, gy * 0.7, 9) < -0.15) continue;
    const p = toPage(layout, gx, gy);
    const blades = 3 + Math.floor(rand() * 3);
    for (let b = 0; b < blades; b++) {
      const a = -Math.PI / 2 + (b - (blades - 1) / 2) * 0.35 + (rand() - 0.5) * 0.2;
      const l = cell * (0.1 + rand() * 0.08);
      inkLine(ctx, [{ x: p.x + (b - blades / 2) * 1.5 * u, y: p.y }, { x: p.x + Math.cos(a) * l, y: p.y + Math.sin(a) * l }], {
        color: palette.inkSoft,
        width: 1 * u,
        wobble: 0.2,
        seed: 400 + i * 7 + b,
        taper: true,
        alpha: 0.85,
      });
    }
  }
  for (let i = 0; i < 40; i++) {
    const gx = 0.3 + rand() * 9.4;
    const gy = 0.3 + rand() * 9.4;
    if (!clearOf(gx, gy)) continue;
    const p = toPage(layout, gx, gy);
    const color = palette.flower[Math.floor(rand() * palette.flower.length)];
    if (palette.night) glow(ctx, p.x, p.y, cell * 0.12, color, 0.5);
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.9;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + i;
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * 2.2 * u, p.y + Math.sin(a) * 2.2 * u, 2 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = palette.ink;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1 * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Boulders in the dry corner.
  const r = page(layout, ROCKS);
  [
    { dx: 0, dy: 0, rx: 0.42, ry: 0.3 },
    { dx: 0.48, dy: 0.12, rx: 0.26, ry: 0.2 },
    { dx: -0.36, dy: 0.18, rx: 0.2, ry: 0.15 },
  ].forEach((b, i) => {
    const c = { x: r.x + b.dx * cell, y: r.y + b.dy * cell };
    const shape = blob(c.x, c.y, b.rx * cell, b.ry * cell, 500 + i, 0.15, 30).map((p) => (p.y > c.y ? { x: p.x, y: c.y + (p.y - c.y) * 0.5 } : p));
    wash(ctx, shape, palette.stone, { alpha: 0.75, bleed: 1.5 * u, seed: 505 + i, coats: 2, rim: 0.5 });
    inkLine(ctx, shape, { color: palette.ink, width: 1.8 * u, wobble: 0.7 * u, seed: 510 + i });
    for (let h = 0; h < 4; h++) {
      const x = c.x + b.rx * cell * (0.2 + h * 0.16);
      inkLine(ctx, [{ x, y: c.y - b.ry * cell * 0.3 }, { x: x - 3 * u, y: c.y + b.ry * cell * 0.4 }], { color: palette.inkSoft, width: 0.9 * u, wobble: 0.2, seed: 515 + h + i * 5, taper: true, alpha: 0.7 });
    }
  });
  // A footpath wandering in from the west to the tree, in dots.
  const path = smoothLine(
    [
      { gx: -0.2, gy: 3.1 },
      { gx: 0.9, gy: 3.8 },
      { gx: 1.4, gy: 5.0 },
      { gx: 1.75, gy: 6.4 },
    ].map((p) => page(layout, p)),
    20,
  );
  ctx.save();
  ctx.fillStyle = palette.inkSoft;
  for (let i = 0; i < path.length; i += 3) {
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(path[i].x + noise1(i, 3) * 2, path[i].y + noise1(i, 4) * 2, 1.4 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ---------- The grid, its frame and the compass ---------- */

export function paintGrid(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette, hand: string, showCoordinates: boolean) {
  const { mapX, mapY, mapSide, cell, size, unit: u } = layout;
  ctx.save();
  ctx.shadowBlur = 0;
  for (let i = 0; i <= size; i++) {
    const edge = i === 0 || i === size;
    const pen = { color: edge ? palette.ink : palette.pencil, width: (edge ? 2 : 1) * u, wobble: 0.5 * u, seed: 600 + i, alpha: edge ? 0.9 : palette.night ? 0.55 : 0.45 };
    inkLine(ctx, [{ x: mapX + i * cell, y: mapY - (edge ? 0 : 2 * u) }, { x: mapX + i * cell, y: mapY + mapSide + (edge ? 0 : 2 * u) }], pen);
    inkLine(ctx, [{ x: mapX - (edge ? 0 : 2 * u), y: mapY + i * cell }, { x: mapX + mapSide + (edge ? 0 : 2 * u), y: mapY + i * cell }], { ...pen, seed: 650 + i });
  }
  // An outer rule, a little away from the grid, like the frame of a printed plate.
  const pad = 9 * u;
  const corners = [
    { x: mapX - pad, y: mapY - pad },
    { x: mapX + mapSide + pad, y: mapY - pad },
    { x: mapX + mapSide + pad, y: mapY + mapSide + pad },
    { x: mapX - pad, y: mapY + mapSide + pad },
  ];
  inkMode(ctx, palette, layout);
  inkLine(ctx, [...corners, corners[0]], { color: palette.ink, width: 1.2 * u, wobble: 0.6 * u, seed: 700 });
  ctx.restore();
  if (!showCoordinates) return;
  ctx.save();
  ctx.fillStyle = palette.inkSoft;
  ctx.font = `${Math.round(26 * u)}px ${hand}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < size; i++) {
    ctx.fillText(String(i), mapX + (i + 0.5) * cell, mapY + mapSide + 30 * u);
    ctx.fillText(String(i), mapX - 30 * u, mapY + mapSide - (i + 0.5) * cell);
  }
  ctx.restore();
}

export function paintCompassRose(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, palette: FieldPalette, serif: string, u: number) {
  ctx.save();
  if (palette.inkGlow) {
    ctx.shadowColor = rgba(palette.inkGlow, 0.6);
    ctx.shadowBlur = 5 * u;
  }
  inkLine(ctx, arc(x, y, radius * 0.62, radius * 0.62, 0, Math.PI * 2, 60), { color: palette.ink, width: 1.2 * u, wobble: 0.3, seed: 720 });
  inkLine(ctx, arc(x, y, radius * 0.5, radius * 0.5, 0, Math.PI * 2, 60), { color: palette.inkSoft, width: 0.8 * u, wobble: 0.3, seed: 721 });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
    const long = k % 2 === 0;
    const r = radius * (long ? 1 : 0.55);
    const tip = { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
    const side = radius * (long ? 0.13 : 0.09);
    const l = { x: x + Math.cos(a - Math.PI / 2) * side, y: y + Math.sin(a - Math.PI / 2) * side };
    const rr = { x: x + Math.cos(a + Math.PI / 2) * side, y: y + Math.sin(a + Math.PI / 2) * side };
    ctx.fillStyle = palette.ink;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(l.x, l.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    inkLine(ctx, [{ x, y }, rr, tip, l, { x, y }], { color: palette.ink, width: 1 * u, wobble: 0.2, seed: 730 + k });
  }
  ctx.fillStyle = palette.ink;
  ctx.font = `${Math.round(radius * 0.42)}px ${serif}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", x, y - radius * 1.28);
  ctx.restore();
}

/* ---------- The whole marsh ---------- */

/** Paints the marsh onto a page that already has paper on it. `frame` sways the reeds in the live version. */
export function paintMarsh(ctx: CanvasRenderingContext2D, layout: PageLayout, palette: FieldPalette, frame = 0) {
  const washes = document.createElement("canvas");
  washes.width = ctx.canvas.width;
  washes.height = ctx.canvas.height;
  const wctx = washes.getContext("2d")!;
  wctx.setTransform(ctx.getTransform());
  paintMeadow(wctx, layout, palette);
  paintWater(wctx, layout, palette);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Watercolour darkens what is under it; on the night page the pigment sits on top.
  ctx.globalCompositeOperation = palette.night ? "source-over" : "multiply";
  ctx.drawImage(washes, 0, 0);
  ctx.restore();

  ctx.save();
  inkMode(ctx, palette, layout);
  paintMeadowDetail(ctx, layout, palette);
  inkPond(ctx, layout, palette);
  paintLilyPads(ctx, layout, palette);
  paintStream(ctx, layout, palette);
  paintReeds(ctx, layout, palette, frame);
  paintTree(ctx, layout, palette);
  ctx.restore();
}
