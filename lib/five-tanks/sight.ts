import { CELL, COLS, FIELD_H, FIELD_W, ROWS, tileAt, type Point } from "./arenas";
import { blocksTank, brickStanding, SHELL_RADIUS, TANK_RADIUS, type World } from "./world";

/*
 * What a commander can work out about the field: whether one point can see
 * another, where a shell fired from here would go (glancing off brick as the
 * rules allow), and the way across the field by road. The commanders use
 * these; so do the tests.
 */

/** True when nothing that stops a shell (standing brick, a burning wreck) lies between the two points. Water and bushes don't. */
export function clearLine(world: World, from: Point, to: Point): boolean {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.ceil(distance / 12);
  for (let i = 1; i < steps; i++) {
    const x = from.x + ((to.x - from.x) * i) / steps;
    const y = from.y + ((to.y - from.y) * i) / steps;
    if (brickStanding(world, Math.floor(x / CELL), Math.floor(y / CELL))) return false;
    for (const wreck of world.wrecks) if (wreck.burning > 0 && Math.hypot(x - wreck.x, y - wreck.y) < 20) return false;
  }
  return true;
}

export const inBush = (world: World, p: Point) => tileAt(world.arena, Math.floor(p.x / CELL), Math.floor(p.y / CELL)) === "bush";

export type ShotPath = { points: Point[]; bounced: boolean };

/**
 * Follows a shell fired from `from` along `heading` and reports how close it
 * comes to `target` before it is spent, and whether it had glanced off
 * something by then. Bricks are taken as they stand now: a crack that would
 * break is not foreseen.
 */
export function traceShot(world: World, from: Point, heading: number, target: Point): { miss: number; bounced: boolean; selfRisk: boolean; path: Point[] } {
  let x = from.x;
  let y = from.y;
  let vx = Math.cos(heading) * 10;
  let vy = Math.sin(heading) * 10;
  let bounces = 0;
  let best = Infinity;
  let bouncedAtBest = false;
  let selfRisk = false;
  const path: Point[] = [{ x, y }];
  for (let travelled = 0; travelled < 2300; travelled += 10) {
    const fromX = x;
    const fromY = y;
    x += vx;
    y += vy;
    const outside = x < 0 || x > FIELD_W || y < 0 || y > FIELD_H;
    const col = Math.floor(x / CELL);
    const row = Math.floor(y / CELL);
    if (outside || brickStanding(world, col, row)) {
      const edge = outside;
      if (bounces >= world.rules.bounces || (edge && world.rules.edges === "stop")) break;
      bounces++;
      path.push({ x: fromX, y: fromY });
      if (edge) {
        if (x < 0 || x > FIELD_W) vx = -vx;
        if (y < 0 || y > FIELD_H) vy = -vy;
      } else {
        const fromCol = Math.floor(fromX / CELL);
        const fromRow = Math.floor(fromY / CELL);
        let flipped = false;
        if (fromCol !== col && !brickStanding(world, col, fromRow)) {
          vx = -vx;
          flipped = true;
        }
        if (fromRow !== row && !brickStanding(world, fromCol, row)) {
          vy = -vy;
          flipped = true;
        }
        if (!flipped) {
          vx = -vx;
          vy = -vy;
        }
      }
      x = fromX;
      y = fromY;
      continue;
    }
    if (world.wrecks.some((w) => w.burning > 0 && Math.hypot(x - w.x, y - w.y) < 22)) break;
    const miss = Math.hypot(x - target.x, y - target.y);
    if (miss < best) {
      best = miss;
      bouncedAtBest = bounces > 0;
    }
    if (bounces > 0 && Math.hypot(x - from.x, y - from.y) < TANK_RADIUS + SHELL_RADIUS) selfRisk = true;
    // Once it has passed the target and is drawing away, nothing later matters.
    if (miss > best + 60 && best < 200) break;
  }
  path.push({ x, y });
  return { miss: best, bounced: bouncedAtBest, selfRisk, path };
}

/* ---------- The way by road ---------- */

const cellIndex = (col: number, row: number) => row * COLS + col;

/** Cells a tank cannot use right now: standing brick, water, and cells a burning wreck sits in. */
function blockedCells(world: World): Uint8Array {
  const blocked = new Uint8Array(COLS * ROWS);
  for (let row = 0; row < ROWS; row++) for (let col = 0; col < COLS; col++) if (blocksTank(world, col, row)) blocked[cellIndex(col, row)] = 1;
  for (const wreck of world.wrecks) if (wreck.burning > 0) blocked[cellIndex(Math.floor(wreck.x / CELL), Math.floor(wreck.y / CELL))] = 1;
  return blocked;
}

const STEPS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
] as const;

/** Distances in cells from one cell to every cell it can reach, corners cut only where both sides are open. */
export function roadDistances(world: World, from: Point): Int16Array {
  const blocked = blockedCells(world);
  const distance = new Int16Array(COLS * ROWS).fill(-1);
  const startCol = Math.min(COLS - 1, Math.max(0, Math.floor(from.x / CELL)));
  const startRow = Math.min(ROWS - 1, Math.max(0, Math.floor(from.y / CELL)));
  const queue = [cellIndex(startCol, startRow)];
  distance[queue[0]] = 0;
  for (let head = 0; head < queue.length; head++) {
    const at = queue[head];
    const col = at % COLS;
    const row = (at - col) / COLS;
    for (const [dc, dr] of STEPS) {
      const c = col + dc;
      const r = row + dr;
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
      const next = cellIndex(c, r);
      if (blocked[next] || distance[next] >= 0) continue;
      if (dc && dr && (blocked[cellIndex(col + dc, row)] || blocked[cellIndex(col, row + dr)])) continue;
      distance[next] = distance[at] + 1;
      queue.push(next);
    }
  }
  return distance;
}

/** The next cell centre on the road from `from` towards a goal, read off distances measured from the goal. */
export function nextStep(fromGoal: Int16Array, from: Point): Point | null {
  const col = Math.floor(from.x / CELL);
  const row = Math.floor(from.y / CELL);
  const here = fromGoal[cellIndex(col, row)];
  if (here <= 0) return null;
  let best: Point | null = null;
  let bestDistance = here;
  for (const [dc, dr] of STEPS) {
    const c = col + dc;
    const r = row + dr;
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
    const d = fromGoal[cellIndex(c, r)];
    if (d >= 0 && d < bestDistance) {
      bestDistance = d;
      best = { x: (c + 0.5) * CELL, y: (r + 0.5) * CELL };
    }
  }
  return best;
}

export const cellCentre = (col: number, row: number): Point => ({ x: (col + 0.5) * CELL, y: (row + 0.5) * CELL });
