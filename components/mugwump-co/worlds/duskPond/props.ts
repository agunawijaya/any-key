import { rgba, type Pt } from "../fieldGuide/ink";
import { noise1, scatter } from "../fieldGuide/noise";
import { laySoft, softSheet } from "../shared/soft";
import { project, scaleAt, squashAt, toUnits, type PondCamera } from "./camera";
import type { Brush } from "./sky";

/*
 * What stands on and round the water: lily pads (a few in flower), clumps of
 * reeds and bulrushes, the old jetty running out from the left bank, the near
 * bank in the foreground, then the squares of the hunting ground and their
 * numbers, a band of haze over the far water and a soft vignette. All lit
 * from behind by the low orb, so tops and far edges catch the light and
 * reflections and shadows fall towards us.
 */

type Pad = { sx: number; sy: number; r: number; turn: number; flower: boolean };

/** Where the pads float, in scenery units; kept off the middle of the orb's path. */
const PADS: Pad[] = [
  { sx: 1.55, sy: 7.35, r: 0.42, turn: 0.4, flower: true },
  { sx: 2.35, sy: 7.95, r: 0.28, turn: 2.2, flower: false },
  { sx: 7.85, sy: 2.15, r: 0.5, turn: 4.1, flower: true },
  { sx: 8.7, sy: 2.85, r: 0.33, turn: 1.3, flower: false },
  { sx: 7.2, sy: 1.45, r: 0.24, turn: 5.3, flower: false },
  { sx: 6.65, sy: 8.6, r: 0.36, turn: 3.0, flower: false },
  { sx: 2.35, sy: 1.55, r: 0.44, turn: 0.9, flower: false },
  { sx: 1.45, sy: 2.25, r: 0.27, turn: 3.6, flower: false },
  { sx: 9.15, sy: 6.6, r: 0.4, turn: 2.6, flower: true },
  { sx: 0.75, sy: 4.6, r: 0.36, turn: 4.6, flower: false },
  { sx: 8.25, sy: 8.95, r: 0.3, turn: 0.2, flower: false },
  { sx: 6.9, sy: 5.15, r: 0.26, turn: 1.9, flower: false },
  { sx: -1.45, sy: 8.9, r: 0.5, turn: 2.9, flower: false },
  { sx: -1.05, sy: 6.6, r: 0.34, turn: 0.6, flower: true },
  { sx: 11, sy: 4.2, r: 0.5, turn: 5.0, flower: false },
  { sx: 10.9, sy: 9.4, r: 0.42, turn: 1.1, flower: true },
  { sx: -0.7, sy: 0.9, r: 0.45, turn: 3.3, flower: false },
];

/** Where a foot finds something to stand on: a lily pad, or the shallows along the near bank. */
export function footingAt(sx: number, sy: number): boolean {
  return sy < 0.6 || PADS.some((p) => Math.hypot(sx - p.sx, sy - p.sy) < p.r * 0.85);
}

type Clump = { sx: number; sy: number; blades: number; height: number; seed: number };

const REEDS: Clump[] = [
  { sx: -0.85, sy: 9.6, blades: 16, height: 1.3, seed: 1 },
  { sx: 10.75, sy: 8.1, blades: 14, height: 1.2, seed: 2 },
  { sx: -1.0, sy: 5.3, blades: 12, height: 1.1, seed: 3 },
  { sx: 10.9, sy: 5.6, blades: 12, height: 1.15, seed: 4 },
  { sx: 11.2, sy: 1.5, blades: 16, height: 1.4, seed: 5 },
  { sx: -0.9, sy: 2.2, blades: 14, height: 1.35, seed: 6 },
];

/** The jetty's deck, in scenery units: from off the near bank out to its end. */
export const JETTY = { left: -2.55, right: -1.6, from: -2.6, to: 6.1, height: 0.16 };

export function paintProps(b: Brush) {
  // Every shadow and reflection first, on one sheet softened once; then the things themselves.
  const soft = softSheet(b.ctx);
  const under = { ...b, ctx: soft };
  PADS.forEach((pad) => padShadow(under, pad, 1));
  REEDS.forEach((clump) => reedsUnder(under, clump));
  jettyUnder(under);
  laySoft(b.ctx, soft, Math.max(2, 3 * b.u));
  const items: { sy: number; draw: () => void }[] = [];
  PADS.forEach((pad) => items.push({ sy: pad.sy, draw: () => drawPad(b, pad, b.ctx, false) }));
  REEDS.forEach((clump) => items.push({ sy: clump.sy, draw: () => drawReeds(b, clump) }));
  // Far things first, so nearer ones overlap them.
  items.sort((a, c) => c.sy - a.sy).forEach((item) => item.draw());
  drawJetty(b);
}

/* ---------- Lily pads ---------- */

/** A lily pad's outline on the water: a round leaf with its notch. */
export function padShape(cam: PondCamera, sx: number, sy: number, r: number, turn: number): Pt[] {
  const points: Pt[] = [project(cam, sx, sy)];
  const notch = 0.32;
  for (let i = 0; i <= 40; i++) {
    const a = turn + notch / 2 + ((Math.PI * 2 - notch) * i) / 40;
    const wobble = 1 + 0.04 * noise1(a * 2.3, Math.round(sx * 10 + sy * 100));
    points.push(project(cam, sx + Math.cos(a) * r * wobble, sy + Math.sin(a) * r * wobble));
  }
  return points;
}

/** A pad's shadow and reflection, falling towards us. */
function padShadow(b: Brush, pad: Pad, strength: number) {
  const { ctx, cam, pal } = b;
  const shape = padShape(cam, pad.sx, pad.sy, pad.r, pad.turn);
  ctx.save();
  ctx.translate(0, pad.r * scaleAt(cam, pad.sy) * 0.16);
  ctx.fillStyle = rgba(pal.trough, (pal.night ? 0.55 : 0.4) * strength);
  trace(ctx, shape);
  ctx.fill();
  ctx.restore();
}

/** A lily pad; `shadowed` draws its shadow under it too (a pad painted on its own, not with the scenery). */
export function drawPad(b: Brush, pad: Pad, ctx = b.ctx, shadowed = true) {
  const { cam, pal, u } = b;
  const shape = padShape(cam, pad.sx, pad.sy, pad.r, pad.turn);
  const centre = shape[0];
  const across = pad.r * scaleAt(cam, pad.sy);
  if (shadowed) padShadow({ ...b, ctx }, pad, 0.7);
  const g = ctx.createLinearGradient(0, centre.y - across * squashAt(cam, pad.sy), 0, centre.y + across * squashAt(cam, pad.sy));
  g.addColorStop(0, pal.padLit);
  g.addColorStop(0.45, pal.pad);
  g.addColorStop(1, pal.padShade);
  ctx.save();
  ctx.fillStyle = g;
  trace(ctx, shape);
  ctx.fill();
  ctx.clip();
  // Veins from the middle, and the far rim catching the light.
  ctx.strokeStyle = rgba(pal.padShade, 0.45);
  ctx.lineWidth = Math.max(0.6, 0.9 * u);
  for (let i = 1; i < shape.length; i += 5) {
    ctx.beginPath();
    ctx.moveTo(centre.x, centre.y);
    ctx.lineTo(shape[i].x, shape[i].y);
    ctx.stroke();
  }
  ctx.strokeStyle = rgba(pal.rim, pal.night ? 0.6 : 0.85);
  ctx.lineWidth = 2.4 * u;
  ctx.beginPath();
  shape.slice(1).forEach((p, i) => (p.y < centre.y ? (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
  if (pad.flower) drawBloom(ctx, b, project(cam, pad.sx + pad.r * 0.15, pad.sy - pad.r * 0.1), across * 0.55);
}

/** A water lily seen from a little above: two rings of pointed petals round a gold heart. */
export function drawBloom(ctx: CanvasRenderingContext2D, b: Pick<Brush, "pal" | "u">, at: Pt, size: number) {
  const { pal } = b;
  ctx.save();
  if (pal.night) {
    const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, size * 3);
    g.addColorStop(0, rgba(pal.bloom, 0.45));
    g.addColorStop(1, rgba(pal.bloom, 0));
    ctx.fillStyle = g;
    ctx.fillRect(at.x - size * 3, at.y - size * 3, size * 6, size * 6);
  }
  for (const ring of [0, 1]) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.4;
      const len = size * (ring ? 0.62 : 0.95);
      const tip = { x: at.x + Math.cos(a) * len, y: at.y + Math.sin(a) * len * 0.5 - size * (ring ? 0.32 : 0.12) };
      const side = { x: -Math.sin(a) * size * 0.2, y: Math.cos(a) * size * 0.1 };
      const g = ctx.createLinearGradient(at.x, at.y, tip.x, tip.y);
      g.addColorStop(0, ring ? "#ffffff" : pal.bloom);
      g.addColorStop(1, ring ? rgba(pal.bloom, 0.95) : rgba(pal.bloom, 0.85));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(at.x, at.y - size * 0.1);
      ctx.quadraticCurveTo(at.x + side.x + (tip.x - at.x) * 0.5, at.y + side.y + (tip.y - at.y) * 0.5, tip.x, tip.y);
      ctx.quadraticCurveTo(at.x - side.x + (tip.x - at.x) * 0.5, at.y - side.y + (tip.y - at.y) * 0.5, at.x, at.y - size * 0.1);
      ctx.fill();
    }
  }
  ctx.fillStyle = pal.bloomCore;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y - size * 0.3, size * 0.22, size * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------- Reeds ---------- */

/** A clump's blades, the same every time it is asked for. */
function bladesOf(b: Brush, clump: Clump) {
  const { cam, u } = b;
  const rand = scatter(5100 + clump.seed);
  const scale = scaleAt(cam, clump.sy);
  const blades: { base: Pt; height: number; lean: number; width: number; cattail: boolean }[] = [];
  for (let i = 0; i < clump.blades; i++) {
    const base = project(cam, clump.sx + (rand() - 0.5) * 0.7, clump.sy + (rand() - 0.5) * 0.25);
    blades.push({ base, height: clump.height * scale * (0.55 + rand() * 0.6), lean: (rand() - 0.45) * scale * 0.4, width: (2.2 + rand() * 1.6) * u * (scale / cam.across), cattail: rand() < 0.3 });
  }
  return blades;
}

/** Under a clump: the long shadow the low sun throws towards us, and the reflections, cut short. */
function reedsUnder(b: Brush, clump: Clump) {
  const { ctx, cam, pal } = b;
  const scale = scaleAt(cam, clump.sy);
  if (!pal.night) longShadow(ctx, b, project(cam, clump.sx, clump.sy), scale * 0.5, scale * clump.height * 1.6);
  ctx.save();
  ctx.globalAlpha = pal.night ? 0.5 : 0.35;
  bladesOf(b, clump).forEach((bl) => {
    ctx.save();
    ctx.translate(0, bl.base.y);
    ctx.scale(1, -0.6);
    ctx.translate(0, -bl.base.y);
    blade(ctx, bl.base, bl.height, bl.lean, bl.width, pal.trough, null);
    ctx.restore();
  });
  ctx.restore();
}

function drawReeds(b: Brush, clump: Clump) {
  const { ctx, pal } = b;
  bladesOf(b, clump).forEach((bl) => {
    blade(ctx, bl.base, bl.height, bl.lean, bl.width, pal.reed, pal.reedLit);
    if (bl.cattail) cattail(ctx, b, bl);
  });
}

/** A soft dark streak from a foot point towards the viewer: a long evening shadow on the water. */
export function longShadow(ctx: CanvasRenderingContext2D, b: Pick<Brush, "pal" | "u">, foot: Pt, width: number, length: number) {
  const g = ctx.createLinearGradient(foot.x, foot.y, foot.x + length * 0.25, foot.y + length);
  g.addColorStop(0, rgba(b.pal.trough, 0.3));
  g.addColorStop(1, rgba(b.pal.trough, 0));
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(foot.x - width / 2, foot.y);
  ctx.lineTo(foot.x + width / 2, foot.y);
  ctx.lineTo(foot.x + length * 0.25 + width * 0.9, foot.y + length);
  ctx.lineTo(foot.x + length * 0.25 - width * 0.9, foot.y + length);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A reed blade: a tapering curve from its base, its lit edge picked out. */
export function blade(ctx: CanvasRenderingContext2D, base: Pt, height: number, lean: number, width: number, colour: string, rim: string | null, rimAlpha = 0.75) {
  const tip = { x: base.x + lean, y: base.y - height };
  const bend = { x: base.x + lean * 0.15, y: base.y - height * 0.55 };
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const x = (1 - t) * (1 - t) * base.x + 2 * (1 - t) * t * bend.x + t * t * tip.x;
    const y = (1 - t) * (1 - t) * base.y + 2 * (1 - t) * t * bend.y + t * t * tip.y;
    const w = (width / 2) * (1 - t * 0.92);
    left.push({ x: x - w, y });
    right.push({ x: x + w, y });
  }
  ctx.fillStyle = colour;
  ctx.beginPath();
  [...left, ...right.reverse()].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  if (!rim) return;
  ctx.save();
  ctx.strokeStyle = rgba(rim, rimAlpha);
  ctx.lineWidth = Math.max(0.7, width * 0.32);
  ctx.beginPath();
  right.reverse();
  right.slice(4).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

function cattail(ctx: CanvasRenderingContext2D, b: Brush, bl: { base: Pt; height: number; lean: number; width: number }) {
  const { pal } = b;
  const t = 0.78;
  const x = bl.base.x + bl.lean * t * t + bl.lean * 0.15 * 2 * (1 - t) * t;
  const y = bl.base.y - bl.height * (0.55 * 2 * (1 - t) * t + t * t);
  const w = bl.width * 1.5;
  const h = bl.height * 0.15;
  ctx.save();
  ctx.fillStyle = pal.cattail;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, bl.lean / bl.height, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(pal.reedLit, 0.7);
  ctx.lineWidth = Math.max(0.7, w * 0.35);
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, bl.lean / bl.height, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();
}

/* ---------- The jetty ---------- */

/** The jetty's posts and deck mirrored in the water, and its long shadow towards us. */
function jettyUnder(b: Brush) {
  const { ctx, cam, pal } = b;
  const { left, right, from, to } = JETTY;
  ctx.save();
  ctx.fillStyle = rgba(pal.woodShade, pal.night ? 0.7 : 0.5);
  jettyPosts().forEach((p) => {
    const base = project(cam, p.sx, p.sy);
    const w = 0.12 * scaleAt(cam, p.sy);
    ctx.fillRect(base.x - w / 2, base.y, w, 0.55 * scaleAt(cam, p.sy));
  });
  quad(ctx, [project(cam, left, from), project(cam, left, to), project(cam, right, to), project(cam, right, from)].map((p) => ({ x: p.x, y: p.y + 0.12 * cam.across })));
  ctx.fill();
  if (!pal.night) {
    ctx.fillStyle = rgba(pal.trough, 0.28);
    quad(ctx, [project(cam, right, from), project(cam, right, to), project(cam, right + 0.9, to - 1.2), project(cam, right + 0.9, from - 1.2)]);
    ctx.fill();
  }
  ctx.restore();
}

/** The jetty's posts, two by two along its sides. */
function jettyPosts() {
  const { left, right, from, to } = JETTY;
  const posts: { sx: number; sy: number }[] = [];
  for (let sy = from + 0.4; sy <= to + 0.01; sy += 1.35) posts.push({ sx: left - 0.04, sy }, { sx: right + 0.04, sy });
  posts.push({ sx: left - 0.04, sy: to }, { sx: right + 0.04, sy: to });
  return posts;
}

function drawJetty(b: Brush) {
  const { ctx, cam, pal, u } = b;
  const { left, right, from, to, height } = JETTY;
  const posts = jettyPosts();
  // The deck: planks across, darker gaps between, the far edge of each catching the light.
  const step = 0.21;
  for (let sy = to; sy > from; sy -= step) {
    const a = Math.max(from, sy - step + 0.025);
    const corners = [project(cam, left, a, height), project(cam, left, sy, height), project(cam, right, sy, height), project(cam, right, a, height)];
    const shade = 0.75 + 0.25 * noise1(sy * 3.1, 5301);
    ctx.fillStyle = mix(pal.woodShade, pal.wood, shade);
    quad(ctx, corners);
    ctx.fill();
    ctx.strokeStyle = rgba(pal.woodLit, pal.night ? 0.45 : 0.7);
    ctx.lineWidth = Math.max(0.6, 1.1 * u * (scaleAt(cam, sy) / cam.across));
    ctx.beginPath();
    ctx.moveTo(corners[1].x, corners[1].y);
    ctx.lineTo(corners[2].x, corners[2].y);
    ctx.stroke();
  }
  // The side beam facing us.
  ctx.fillStyle = pal.woodShade;
  quad(ctx, [project(cam, right, from, height), project(cam, right, to, height), project(cam, right, to, 0.02), project(cam, right, from, 0.02)]);
  ctx.fill();
  posts
    .slice()
    .sort((p, q) => q.sy - p.sy)
    .forEach((p) => drawPost(ctx, b, p.sx, p.sy, 0.55, 0.12));
}

/** A round wooden post standing in the water, its top and sun side lit. */
export function drawPost(ctx: CanvasRenderingContext2D, b: Pick<Brush, "cam" | "pal" | "u">, sx: number, sy: number, tall: number, thick: number) {
  const { cam, pal, u } = b;
  const base = project(cam, sx, sy);
  const top = project(cam, sx, sy, tall);
  const w = thick * scaleAt(cam, sy);
  const g = ctx.createLinearGradient(base.x - w / 2, 0, base.x + w / 2, 0);
  g.addColorStop(0, pal.woodLit);
  g.addColorStop(0.35, pal.wood);
  g.addColorStop(1, pal.woodShade);
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
  ctx.fillStyle = pal.woodLit;
  ctx.beginPath();
  ctx.ellipse(top.x, top.y, w / 2, w * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Where the water laps it.
  ctx.strokeStyle = rgba(pal.crest, 0.55);
  ctx.lineWidth = Math.max(0.6, 1.2 * u);
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, w * 0.8, w * 0.22, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

/* ---------- The near bank ---------- */

export function paintBank(b: Brush) {
  const { ctx, cam, pal, u, width, height } = b;
  const edge = (x: number) => cam.nearY + 20 * u + 10 * u * noise1(x / (60 * u), 5401) + 26 * u * Math.max(0, Math.abs(x - cam.cx) / (cam.across * 7) - 0.55);
  const g = ctx.createLinearGradient(0, cam.nearY, 0, height);
  g.addColorStop(0, pal.bankLit);
  g.addColorStop(0.25, pal.bank);
  g.addColorStop(1, pal.bank);
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, height);
  for (let x = 0; x <= width + 6; x += 6) ctx.lineTo(x, edge(x));
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
  // The waterline glints along the bank.
  ctx.strokeStyle = rgba(pal.crest, pal.night ? 0.35 : 0.55);
  ctx.lineWidth = 1.4 * u;
  ctx.beginPath();
  ctx.moveTo(0, edge(0) - 1.5 * u);
  for (let x = 6; x <= width + 6; x += 6) ctx.lineTo(x, edge(x) - 1.5 * u);
  ctx.stroke();
  ctx.restore();
  // Light raking across the turf, and short strokes of grass.
  const turf = scatter(5502);
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < width / (3 * u); i++) {
    const x = turf() * width;
    const y = edge(x) + 8 * u + Math.pow(turf(), 1.6) * (height - edge(x));
    const len = (5 + turf() * 12) * u;
    ctx.strokeStyle = rgba(turf() < 0.5 ? pal.bankLit : pal.rim, (pal.night ? 0.12 : 0.18) * (1 - (y - cam.nearY) / (height - cam.nearY + 1)));
    ctx.lineWidth = (1 + turf()) * u;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (turf() - 0.5) * len * 0.6, y - len);
    ctx.stroke();
  }
  ctx.restore();
  // Grass along the bank: low in the middle, tall at the sides.
  const rand = scatter(5501);
  for (let x = -10 * u; x < width + 10 * u; x += (2.5 + rand() * 5) * u) {
    const sideways = Math.max(0, Math.abs(x - cam.cx) / (cam.across * 6.2) - 0.5);
    const tall = (10 + rand() * 18) * u * (1 + sideways * 7);
    blade(ctx, { x, y: edge(x) + 6 * u }, tall, (rand() - 0.5) * tall * 0.5, (1.8 + rand() * 2.2) * u, pal.bank, pal.rim, pal.night ? 0.45 : 0.7);
  }
  // A few big bulrushes at the corners, framing the view.
  for (const [x0, lean] of [
    [cam.cx - cam.across * 7.4, 1],
    [cam.cx + cam.across * 6.3, -1],
  ]) {
    for (let i = 0; i < 9; i++) {
      const x = x0 + (rand() - 0.5) * 50 * u;
      const tall = (110 + rand() * 120) * u;
      const bl = { base: { x, y: height + 10 * u }, height: tall, lean: lean * (rand() * 0.25) * tall, width: (4 + rand() * 3) * u };
      blade(ctx, bl.base, bl.height, bl.lean, bl.width, pal.bank, pal.rim, pal.night ? 0.5 : 0.8);
      if (rand() < 0.45) cattail(ctx, b, bl);
    }
  }
}

/* ---------- The squares and their numbers ---------- */

export function paintGrid(b: Brush) {
  const { ctx, cam, pal, u } = b;
  const n = cam.size;
  const line = (a: Pt, c: Pt, outer: boolean) => {
    ctx.strokeStyle = rgba(pal.trough, outer ? 0.45 : 0.26);
    ctx.lineWidth = (outer ? 3.2 : 2.2) * u;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
    ctx.strokeStyle = rgba(pal.grid, outer ? 0.7 : pal.night ? 0.3 : 0.42);
    ctx.lineWidth = (outer ? 1.5 : 1) * u;
    ctx.stroke();
  };
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i <= n; i++) {
    const s = toUnits(cam, i);
    line(project(cam, s, 0), project(cam, s, 10), i === 0 || i === n);
    line(project(cam, 0, s), project(cam, 10, s), i === 0 || i === n);
  }
  ctx.restore();
}

/** The squares' numbers: along the near bank and up the left side. */
export function paintLabels(b: Brush, coordinates: boolean) {
  const { ctx, cam, pal, u } = b;
  const n = cam.size;
  if (!coordinates || cam.mapOnly) return;
  const every = n > 10 ? (n > 15 ? 4 : 2) : 1;
  ctx.save();
  // Pale numbers in a solid dark outline: they read on water, reeds or bank alike.
  ctx.font = `700 ${Math.round(19 * u)}px ${b.fonts.body}`;
  ctx.fillStyle = pal.label;
  ctx.strokeStyle = pal.night ? "#040818" : "#3a2430";
  ctx.lineWidth = 4.5 * u;
  ctx.lineJoin = "round";
  const say = (text: string, x: number, y: number) => {
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  };
  ctx.textAlign = "center";
  for (let i = 0; i < n; i += every) {
    const p = project(cam, toUnits(cam, i + 0.5), 0);
    say(String(i), p.x, p.y + 30 * u);
  }
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i < n; i += every) {
    const p = project(cam, 0, toUnits(cam, i + 0.5));
    say(String(i), p.x - 12 * u * (scaleAt(cam, toUnits(cam, i + 0.5)) / cam.across), p.y);
  }
  ctx.restore();
}

/* ---------- Air and light ---------- */

export function paintAir(b: Brush) {
  const { ctx, cam, pal, width, height } = b;
  const side = cam.layout.mapSide;
  const haze = ctx.createLinearGradient(0, cam.shoreY - side * 0.06, 0, cam.shoreY + side * 0.12);
  haze.addColorStop(0, rgba(pal.haze, 0));
  haze.addColorStop(0.45, rgba(pal.haze, pal.night ? 0.12 : 0.3));
  haze.addColorStop(1, rgba(pal.haze, 0));
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.fillStyle = haze;
  ctx.fillRect(0, cam.shoreY - side * 0.06, width, side * 0.18);
  ctx.restore();
  const v = ctx.createRadialGradient(width / 2, height * 0.45, Math.min(width, height) * 0.35, width / 2, height * 0.5, Math.max(width, height) * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, pal.night ? "rgba(0,0,8,0.5)" : "rgba(60,22,40,0.32)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, width, height);
}

/* ---------- Bits ---------- */

function trace(ctx: CanvasRenderingContext2D, points: Pt[]) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

const quad = trace;

/** Two hex colours mixed, as hex: 0 is the first, 1 the second. */
export function mix(a: string, c: string, t: number): string {
  const p = parseInt(a.slice(1), 16);
  const q = parseInt(c.slice(1), 16);
  const ch = (shift: number) => Math.round(((p >> shift) & 255) * (1 - t) + ((q >> shift) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, "0")}`;
}

