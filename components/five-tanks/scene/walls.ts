import { createRng, type Rng } from "@/lib/kit/rng";
import { CELL, COLS, FIELD_H, FIELD_W, ROWS, tileAt, type Arena } from "@/lib/five-tanks/arenas";
import { BRICK_HP } from "@/lib/five-tanks/world";
import { BUSH, SHADOW_OFFSET, WALL } from "./palette";

/*
 * The brick walls and the bushes, each on its own layer. Walls are painted
 * again whenever a brick cracks or falls; bushes never change, and sit above
 * the tanks so a tank can hide in one.
 */

type Ctx = CanvasRenderingContext2D;

const COURSES = 4;
const COURSE_H = CELL / COURSES;
const BRICK_W = CELL / 2;

function newLayer(scale: number) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(FIELD_W * scale));
  canvas.height = Math.max(1, Math.round(FIELD_H * scale));
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return { canvas, ctx };
}

const standing = (bricks: readonly number[], arena: Arena, col: number, row: number) =>
  col >= 0 && row >= 0 && col < COLS && row < ROWS && tileAt(arena, col, row) === "brick" && bricks[row * COLS + col] > 0;

/** The jagged dark lines of a cracked block: one for the first hit, more for the second. */
function cracks(ctx: Ctx, rng: Rng, x: number, y: number, hits: number) {
  ctx.strokeStyle = WALL.crack;
  ctx.lineWidth = 1.6;
  ctx.lineJoin = "round";
  for (let i = 0; i < hits * 2; i++) {
    let px = x + CELL * (0.2 + rng.float() * 0.6);
    let py = y + CELL * (0.2 + rng.float() * 0.6);
    ctx.beginPath();
    ctx.moveTo(px, py);
    for (let s = 0; s < 4; s++) {
      px += (rng.float() - 0.5) * 16;
      py += (rng.float() - 0.5) * 16;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  if (hits >= 2) {
    // A chipped corner where a chunk has gone.
    ctx.fillStyle = "rgba(60, 25, 12, 0.55)";
    ctx.beginPath();
    const cx = x + (rng.float() < 0.5 ? 6 : CELL - 6);
    const cy = y + (rng.float() < 0.5 ? 6 : CELL - 6);
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function block(ctx: Ctx, rng: Rng, bricks: readonly number[], arena: Arena, col: number, row: number) {
  const x = col * CELL;
  const y = row * CELL;
  for (let course = 0; course < COURSES; course++) {
    const shift = course % 2 ? BRICK_W / 2 : 0;
    for (let b = -1; b < 3; b++) {
      const bx = x + b * BRICK_W + shift;
      const left = Math.max(x, bx);
      const right = Math.min(x + CELL, bx + BRICK_W);
      if (right <= left) continue;
      ctx.fillStyle = WALL.brick[(col * 5 + row * 3 + course * 7 + b * 11 + 40) % WALL.brick.length];
      ctx.fillRect(left, y + course * COURSE_H, right - left, COURSE_H);
      // The top edge of each brick catches the light.
      ctx.fillStyle = "rgba(255, 220, 190, 0.18)";
      ctx.fillRect(left, y + course * COURSE_H, right - left, 2);
    }
  }
  ctx.strokeStyle = WALL.mortar;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let course = 1; course < COURSES; course++) {
    ctx.moveTo(x, y + course * COURSE_H);
    ctx.lineTo(x + CELL, y + course * COURSE_H);
  }
  for (let course = 0; course < COURSES; course++) {
    const shift = course % 2 ? BRICK_W / 2 : 0;
    for (let b = 0; b < 3; b++) {
      const bx = x + b * BRICK_W + shift;
      if (bx <= x || bx >= x + CELL) continue;
      ctx.moveTo(bx, y + course * COURSE_H);
      ctx.lineTo(bx, y + (course + 1) * COURSE_H);
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Bevels only on the wall's outer faces, so joined blocks read as one wall.
  ctx.lineWidth = 3;
  if (!standing(bricks, arena, col, row - 1)) edge(ctx, x, y + 1.5, x + CELL, y + 1.5, WALL.brickTop);
  if (!standing(bricks, arena, col - 1, row)) edge(ctx, x + 1.5, y, x + 1.5, y + CELL, WALL.brickTop);
  if (!standing(bricks, arena, col, row + 1)) edge(ctx, x, y + CELL - 1.5, x + CELL, y + CELL - 1.5, WALL.brickEdge);
  if (!standing(bricks, arena, col + 1, row)) edge(ctx, x + CELL - 1.5, y, x + CELL - 1.5, y + CELL, WALL.brickEdge);
  const hp = bricks[row * COLS + col];
  if (hp < BRICK_HP) cracks(ctx, rng, x, y, BRICK_HP - hp);
}

function edge(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string) {
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Every standing wall, with the shadow it throws on the sand. */
export function paintWalls(arena: Arena, bricks: readonly number[], scale: number): HTMLCanvasElement {
  const { canvas, ctx } = newLayer(scale);
  ctx.save();
  ctx.filter = `blur(${Math.max(1, 3 * scale)}px)`;
  ctx.fillStyle = WALL.shadow;
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) if (standing(bricks, arena, col, row)) ctx.fillRect(col * CELL + SHADOW_OFFSET.x * 1.6, row * CELL + SHADOW_OFFSET.y * 1.6, CELL, CELL);
  ctx.restore();
  for (let row = 0; row < ROWS; row++)
    for (let col = 0; col < COLS; col++) if (standing(bricks, arena, col, row)) block(ctx, createRng(`brick/${col}/${row}/${bricks[row * COLS + col]}`), bricks, arena, col, row);
  return canvas;
}

/** A clump of shrub: a dark base, mid leaves and lit tops, from its own seed. */
function clump(ctx: Ctx, rng: Rng, x: number, y: number, size: number) {
  const parts = Array.from({ length: 4 + rng.int(0, 2) }, () => ({ x: x + (rng.float() - 0.5) * size * 0.9, y: y + (rng.float() - 0.5) * size * 0.9, r: size * (0.32 + rng.float() * 0.18) }));
  ctx.fillStyle = BUSH.dark;
  for (const p of parts) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = BUSH.mid;
  for (const p of parts) {
    ctx.beginPath();
    ctx.arc(p.x - p.r * 0.15, p.y - p.r * 0.18, p.r * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = BUSH.light;
  for (const p of parts) {
    ctx.beginPath();
    ctx.arc(p.x - p.r * 0.32, p.y - p.r * 0.36, p.r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = BUSH.spark;
  for (const p of parts) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(p.x - p.r * 0.5 + rng.float() * p.r * 0.5, p.y - p.r * 0.55 + rng.float() * p.r * 0.4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** The bushes and their shadows, above the tanks. */
export function paintBushes(arena: Arena, scale: number): HTMLCanvasElement {
  const { canvas, ctx } = newLayer(scale);
  const cells: { col: number; row: number }[] = [];
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) if (tileAt(arena, col, row) === "bush") cells.push({ col, row });
  ctx.save();
  ctx.filter = `blur(${Math.max(1, 4 * scale)}px)`;
  ctx.fillStyle = BUSH.shadow;
  for (const { col, row } of cells) {
    ctx.beginPath();
    ctx.arc((col + 0.5) * CELL + SHADOW_OFFSET.x * 1.4, (row + 0.5) * CELL + SHADOW_OFFSET.y * 1.4, CELL * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  for (const { col, row } of cells) clump(ctx, createRng(`bush/${arena.id}/${col}/${row}`), (col + 0.5) * CELL, (row + 0.5) * CELL, CELL * 1.05);
  return canvas;
}
