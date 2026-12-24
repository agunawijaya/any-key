import { createRng, type Rng } from "@/lib/kit/rng";
import { CELL, COLS, FIELD_H, FIELD_W, ROWS, tileAt, type Arena } from "@/lib/five-tanks/arenas";
import { GROUND } from "./palette";

/*
 * The ground of the model, painted once per field and size: sand with its
 * grain and its paler and darker drifts, patches of grass with tufts, a few
 * pebbles and old craters, and the water with its wet bank. Everything is
 * placed from the arena's own seed, so a field always looks the same.
 */

type Ctx = CanvasRenderingContext2D;

/** A closed wobbly outline round a centre: the shape of a grass patch or a crater. */
function blob(ctx: Ctx, rng: Rng, x: number, y: number, rx: number, ry: number, wobble = 0.22) {
  const points = 28;
  const phase = [rng.float() * 6.28, rng.float() * 6.28, rng.float() * 6.28];
  ctx.beginPath();
  for (let i = 0; i <= points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = 1 + wobble * (0.55 * Math.sin(a * 2 + phase[0]) + 0.3 * Math.sin(a * 3 + phase[1]) + 0.15 * Math.sin(a * 5 + phase[2]));
    const px = x + Math.cos(a) * rx * r;
    const py = y + Math.sin(a) * ry * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** The same colour at no opacity: fading to plain "transparent" drags the edge through grey. */
function clear(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, 0)`;
}

const openAt = (arena: Arena, x: number, y: number) => tileAt(arena, Math.floor(x / CELL), Math.floor(y / CELL)) === "open";

function sand(ctx: Ctx, rng: Rng) {
  ctx.fillStyle = GROUND.sand;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  // Broad drifts of paler and darker sand, so the ground is never one flat colour.
  for (let i = 0; i < 46; i++) {
    const x = rng.float() * FIELD_W;
    const y = rng.float() * FIELD_H;
    const r = 60 + rng.float() * 180;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = rng.float() < 0.5 ? GROUND.sandLight : GROUND.sandDark;
    g.addColorStop(0, tone);
    g.addColorStop(1, clear(tone));
    ctx.globalAlpha = 0.28 + rng.float() * 0.22;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
}

function grain(ctx: Ctx, rng: Rng) {
  for (let i = 0; i < 11000; i++) {
    ctx.fillStyle = GROUND.grain[i % GROUND.grain.length];
    ctx.globalAlpha = 0.12 + rng.float() * 0.22;
    const size = 0.8 + rng.float() * 1.6;
    ctx.fillRect(rng.float() * FIELD_W, rng.float() * FIELD_H, size, size);
  }
  ctx.globalAlpha = 1;
}

function tufts(ctx: Ctx, rng: Rng, x: number, y: number, rx: number, ry: number, count: number) {
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const a = rng.float() * Math.PI * 2;
    const d = Math.sqrt(rng.float());
    const tx = x + Math.cos(a) * rx * d * 0.92;
    const ty = y + Math.sin(a) * ry * d * 0.92;
    const blades = 3 + rng.int(0, 3);
    for (let b = 0; b < blades; b++) {
      const lean = (rng.float() - 0.5) * 1.1;
      const length = 4 + rng.float() * 6;
      ctx.strokeStyle = b % 2 ? GROUND.tuft : GROUND.grassDark;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tx + b * 1.2, ty);
      ctx.lineTo(tx + b * 1.2 + Math.sin(lean) * length, ty - Math.cos(lean) * length);
      ctx.stroke();
    }
  }
}

function grassPatch(ctx: Ctx, rng: Rng, x: number, y: number, rx: number, ry: number) {
  ctx.save();
  ctx.shadowColor = "rgba(80, 60, 20, 0.25)";
  ctx.shadowBlur = 8;
  blob(ctx, rng, x, y, rx, ry, 0.28);
  ctx.fillStyle = GROUND.grass;
  ctx.fill();
  ctx.restore();
  // Lighter lawn in the middle, darker growth round the rim.
  ctx.save();
  blob(ctx, rng, x, y, rx, ry, 0.28);
  ctx.clip();
  for (let i = 0; i < 9; i++) {
    const g = ctx.createRadialGradient(x + (rng.float() - 0.5) * rx, y + (rng.float() - 0.5) * ry, 0, x, y, Math.max(rx, ry) * (0.4 + rng.float() * 0.4));
    const tone = i % 3 === 0 ? GROUND.grassDark : GROUND.grassLight;
    g.addColorStop(0, tone);
    g.addColorStop(1, clear(tone));
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = g;
    ctx.fillRect(x - rx * 1.4, y - ry * 1.4, rx * 2.8, ry * 2.8);
  }
  ctx.globalAlpha = 1;
  tufts(ctx, rng, x, y, rx, ry, Math.round((rx * ry) / 260));
  ctx.restore();
}

/** Grass where it would grow on a model: big drifts along the edges and in corners, smaller ones in between. */
function grass(ctx: Ctx, rng: Rng, arena: Arena) {
  const edges = [
    { x: 0, y: 0 },
    { x: FIELD_W, y: 0 },
    { x: 0, y: FIELD_H },
    { x: FIELD_W, y: FIELD_H },
    { x: FIELD_W * (0.3 + rng.float() * 0.4), y: 0 },
    { x: FIELD_W * (0.3 + rng.float() * 0.4), y: FIELD_H },
  ];
  for (const corner of edges) {
    if (rng.float() < 0.25) continue;
    grassPatch(ctx, rng, corner.x + (rng.float() - 0.5) * 120, corner.y + (rng.float() - 0.5) * 80, 150 + rng.float() * 160, 110 + rng.float() * 110);
  }
  for (let placed = 0, tries = 0; placed < 6 && tries < 60; tries++) {
    const x = 120 + rng.float() * (FIELD_W - 240);
    const y = 100 + rng.float() * (FIELD_H - 200);
    if (!openAt(arena, x, y)) continue;
    grassPatch(ctx, rng, x, y, 40 + rng.float() * 60, 28 + rng.float() * 40);
    placed++;
  }
}

function pebbles(ctx: Ctx, rng: Rng) {
  for (let i = 0; i < 150; i++) {
    const x = rng.float() * FIELD_W;
    const y = rng.float() * FIELD_H;
    const r = 1.2 + rng.float() * 2.6;
    ctx.fillStyle = "rgba(70, 50, 30, 0.25)";
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 1.2, r, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GROUND.pebble;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.75, rng.float(), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GROUND.pebbleLight;
    ctx.beginPath();
    ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** An old shell hole: a raised lip of earth round a shaded bowl. */
export function crater(ctx: Ctx, rng: Rng, x: number, y: number, r: number) {
  ctx.save();
  blob(ctx, rng, x, y, r * 1.25, r * 1.1, 0.2);
  ctx.fillStyle = GROUND.sandLight;
  ctx.globalAlpha = 0.35;
  ctx.fill();
  ctx.globalAlpha = 1;
  const g = ctx.createRadialGradient(x + r * 0.15, y + r * 0.2, r * 0.1, x, y, r);
  g.addColorStop(0, GROUND.craterDark);
  g.addColorStop(0.65, GROUND.crater);
  g.addColorStop(1, "rgba(138, 116, 72, 0)");
  blob(ctx, rng, x, y, r, r * 0.9, 0.18);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

function waterTile(arena: Arena, col: number, row: number) {
  return tileAt(arena, col, row) === "water" && col >= 0 && row >= 0 && col < COLS && row < ROWS;
}

/** The shape of all the water, rounded at its corners: circles on each water cell, bridged to its neighbours. */
export function waterShape(ctx: Ctx, arena: Arena, grow: number) {
  ctx.beginPath();
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      if (!waterTile(arena, col, row)) continue;
      const x = (col + 0.5) * CELL;
      const y = (row + 0.5) * CELL;
      const r = CELL * 0.62 + grow;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (waterTile(arena, col + 1, row)) ctx.rect(x, y - r, CELL, r * 2);
      if (waterTile(arena, col, row + 1)) ctx.rect(x - r, y, r * 2, CELL);
      if (waterTile(arena, col + 1, row + 1) && waterTile(arena, col + 1, row) && waterTile(arena, col, row + 1)) ctx.rect(x, y, CELL, CELL);
    }
}

function water(ctx: Ctx, arena: Arena) {
  if (!arena.tiles.includes("water")) return;
  ctx.save();
  // The wet, darker sand of the bank, then a dark lip where the bank drops into the water.
  ctx.filter = "blur(6px)";
  waterShape(ctx, arena, 14);
  ctx.fillStyle = GROUND.wetSand;
  ctx.fill("nonzero");
  ctx.filter = "none";
  waterShape(ctx, arena, 4);
  ctx.fillStyle = GROUND.bank;
  ctx.fill("nonzero");
  waterShape(ctx, arena, 0);
  ctx.clip("nonzero");
  ctx.fillStyle = GROUND.water;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  ctx.filter = "blur(14px)";
  waterShape(ctx, arena, -16);
  ctx.fillStyle = GROUND.waterDeep;
  ctx.fill("nonzero");
  ctx.filter = "none";
  // Light off the near shore, top-left, where the lamp catches the water.
  ctx.globalCompositeOperation = "source-atop";
  ctx.translate(-5, -6);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(220, 245, 255, 0.35)";
  waterShape(ctx, arena, -2);
  ctx.stroke();
  ctx.restore();
}

/** The whole ground of one field at `scale` pixels to the unit. */
export function paintGround(arena: Arena, scale: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(FIELD_W * scale));
  canvas.height = Math.max(1, Math.round(FIELD_H * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const rng = createRng(`five-tanks/ground/${arena.id}`);
  sand(ctx, rng.fork("sand"));
  grain(ctx, rng.fork("grain"));
  grass(ctx, rng.fork("grass"), arena);
  pebbles(ctx, rng.fork("pebbles"));
  const holes = rng.fork("craters");
  for (let i = 0, tries = 0; i < 3 && tries < 30; tries++) {
    const x = 150 + holes.float() * (FIELD_W - 300);
    const y = 120 + holes.float() * (FIELD_H - 240);
    if (!openAt(arena, x, y)) continue;
    crater(ctx, holes, x, y, 14 + holes.float() * 8);
    i++;
  }
  water(ctx, arena);
  return canvas;
}

/** The ripples on the water, drawn every frame so the pond moves. */
export function ripples(ctx: Ctx, arena: Arena, time: number) {
  if (!arena.tiles.includes("water")) return;
  ctx.save();
  waterShape(ctx, arena, -3);
  ctx.clip("nonzero");
  ctx.strokeStyle = "rgba(220, 245, 255, 0.32)";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) {
      if (!waterTile(arena, col, row) || (col * 7 + row * 3) % 4 !== 0) continue;
      const x = (col + 0.3) * CELL;
      const y = (row + 0.5) * CELL;
      const drift = Math.sin(time * 0.6 + col * 1.7 + row) * 6;
      ctx.beginPath();
      ctx.moveTo(x + drift, y);
      ctx.quadraticCurveTo(x + drift + 12, y - 3, x + drift + 26, y);
      ctx.stroke();
    }
  ctx.restore();
}
